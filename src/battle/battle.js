// Battle-Modus: Rennen gegen Freunde (eigener Modus neben der freien Fahrt)
//
// Ablauf eines Rennens (Phasen im Raumzustand des Gastgebers):
//   lobby → grid (alle teleportieren zum Start, Welt laden, Startaufstellung) → go (Countdown, Rennen)
//   → res (Ergebnis) → lobby …
// Jeder Spieler misst seine Zeit selbst ab seinem „LOS!“ und meldet sie bei der Zieldurchfahrt.
// Gastgeber ist, wer am längsten im Raum ist; verlässt er ihn, übernimmt der Nächste mit dem letzten Stand.
import { PROTO, makeCode, cleanCode, cleanText, cleanColor, COLORS } from './protocol.js';
import { ServerLink, ArtifactLink, artifactRoom, detectServer, serverInfo, isLocalHost } from './net.js';
import { RemoteCars, packState } from './remote.js';
import { Shared } from './shared.js';
import { bandScale, RAD } from '../shared/geo.js';
import { BattleUI } from './ui.js';
import { carById } from '../vehicles/specs.js';
import { OFFLINE, inRegion } from '../offline.js';
import { startPlaces, fmtTime, escHtml, WEATHER } from './common.js';
import { Hide, cleanCities, cleanHide } from './hide.js';

const STORE = 'weltfahrt.battle.v1';
const FOUND_STORE = 'weltfahrt.found.v1';   // Orte, die du schon entdeckt hast (Open World)
const PHASES = ['lobby', 'grid', 'go', 'res', 'free', 'hide'];
// Ein Ort gilt als entdeckt, wenn du näher als dieser Radius (m) an ihm bist – je nach Ortsart
const FIND_R = { city: 3500, town: 1800, suburb: 1200, quarter: 800, village: 900, hamlet: 450, neighbourhood: 500, isolated_dwelling: 250 };
const MAX_FOUND = 3000, MAX_DL = 24;
const compass = (dx, dz) => (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360;   // 0 = Norden, wie bei den Startorten
const num = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
const rid8 = () => Math.random().toString(36).slice(2, 10);

// Raumzustand aus fremder Quelle prüfen
function cleanRoom(R) {
  if (!R || typeof R !== 'object') return null;
  const S = R.set && typeof R.set === 'object' ? R.set : {};
  const ll = (a) => Array.isArray(a) && isFinite(a[0]) && isFinite(a[1]) ? [num(a[0], -85, 85, 0), num(a[1], -180, 180, 0), num(a[2], 0, 360, 0)] : null;
  return {
    rid: Math.round(num(R.rid, 0, 1e9, 0)), n: num(R.n, 0, 1e14, 0),
    ph: PHASES.includes(R.ph) ? R.ph : 'lobby',
    t: num(R.t, 0, 1e14, 0), ft: num(R.ft, 0, 1e14, 0),
    grid: Array.isArray(R.grid) ? R.grid.filter(x => typeof x === 'string').slice(0, 16).map(x => x.slice(0, 16)) : [],
    res: Array.isArray(R.res) ? R.res.slice(0, 16).filter(Array.isArray).map(r => [String(r[0]).slice(0, 16), cleanText(r[1], 16), cleanColor(r[2]), String(r[3] || '').slice(0, 24), num(r[4], -1, 1e9, 0)]) : [],
    meet: R.meet && typeof R.meet === 'object' && isFinite(R.meet.lat) && isFinite(R.meet.lon)
      ? { i: Math.round(num(R.meet.i, 0, 1e9, 0)), lat: num(R.meet.lat, -85, 85, 0), lon: num(R.meet.lon, -180, 180, 0), hd: num(R.meet.hd, 0, 360, 0), nm: cleanText(R.meet.nm, 40) } : null,
    set: {
      mode: ['free', 'hide'].includes(S.mode) ? S.mode : 'race',
      s: ll(S.s), sn: cleanText(S.sn, 60), road: ['motorway', 'trunk', 'primary', 'any', 'raceway'].includes(S.road) ? S.road : 'any',
      d: ll(S.d), dn: cleanText(S.dn, 60), dk: cleanText(S.dk, 24),
      len: num(S.len, 0, 2e6, 0), dur: num(S.dur, 0, 1e6, 0), h: num(S.h, 0, 24, 24),
      w: WEATHER.some(x => x[0] === S.w) ? S.w : 'leicht', tr: S.tr ? 1 : 0, col: S.col === 0 ? 0 : 1,
      calc: S.calc ? 1 : 0, err: cleanText(S.err, 120),
      ci: cleanCities(S.ci), r: num(S.r, 200, 20000, 3000), ns: Math.round(num(S.ns, 0, 8, 0)), jo: S.jo === 0 ? 0 : 1,   // Versteckspiel
    },
    hs: cleanHide(R.hs),
  };
}

export class Battle {
  constructor(app) {
    this.app = app;
    this.active = false;
    this.link = null; this.code = '';
    this.cfg = this._load();
    this.u = rid8();
    this.peers = [];
    this.room = null; this.isHost = false;
    this.race = { phase: 'idle', rid: -1 };
    this.hold = false;
    this.remote = new RemoteCars(app);
    this.traffic = new Shared(app, this);   // gemeinsamer Verkehr: einer rechnet, die anderen zeigen an
    this.hide = new Hide(app, this);        // Versteckspiel
    this.remote.tagOf = (u) => (this.race.phase === 'hide' ? this.hide.mark(u) || null : undefined);   // dort nur Schilder, die man sehen darf
    this.clkOff = 0; this.clkD = []; this.clkN = 0;
    this.chat = []; this.chatSeen = new Map(); this.chatSeq = 0;
    this.known = new Map();   // u → Name (für Beitritt/Verlassen-Meldungen)
    this.finCache = new Map(); // u → letzter Stand im Rennen (bleibt, auch wenn jemand geht)
    this.sendT = 0; this.hostT = 0; this.uiT = 0; this.planSeq = 0;
    this.ui = new BattleUI(this);
    this.found = this._loadFound();   // Open World: persönlich entdeckte Orte (bleiben gespeichert)
    this.sessionFound = [];           // in dieser Open-World-Runde von dir entdeckt (wird mit den Freunden geteilt)
    this.shared = new Map();          // Name → { u, n, c }: gemeinsam entdeckt in dieser Runde
    this.lastMeet = 0; this.findT = 0; this.lastPl = ''; this.syncAt = 0; this.sessionN = 0;
    this.detected = null;
    this.netInfo = null;   // vom eigenen Battle-Server: { lan, ts, port, public, tunnel, via }
    this.artifactNs = null;
    if (typeof window !== 'undefined' && window.claude) artifactRoom().then(ns => { this.artifactNs = ns; if (this.active) this.ui.refresh(); });
  }

  _load() {
    let c = {};
    try { c = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { void e; }
    return { name: cleanText(c.name, 16), color: cleanColor(c.color || COLORS[Math.floor(Math.random() * COLORS.length)]), server: cleanText(c.server, 200) };
  }
  _loadFound() {
    try { const a = JSON.parse(localStorage.getItem(FOUND_STORE) || '[]'); return new Set(Array.isArray(a) ? a.filter(x => typeof x === 'string').slice(-MAX_FOUND) : []); } catch (e) { return new Set(); }
  }
  _saveFound() { try { localStorage.setItem(FOUND_STORE, JSON.stringify([...this.found].slice(-MAX_FOUND))); } catch (e) { void e; } }
  saveCfg() { try { localStorage.setItem(STORE, JSON.stringify(this.cfg)); } catch (e) { void e; } }

  // ------------------------------------------------------------ Modus betreten / verlassen
  async enter(opts = {}) {
    const a = this.app;
    if (!this.active) {
      a.save.autosave();
      this.freeState = a.save.snapshot() || a.save.loadAuto();
      this.wasStarted = a.started;
      this.active = true;
      if (carById(a.carId).truck) a.selectCar('chiron-ss', true);
      a.navi.cancel(true);
    }
    a.menu.close();
    this._pause(true);
    this.ui.open(this.link ? 'lobby' : 'connect');
    if (this.detected === null) {
      this.detected = detectServer() || '';
      if (this.detected) this.cfg.server = this.detected;
      this.ui.refresh();
    }
    if (this.detected) this._pollInfo();
    if (opts.join && !this.link) this.ui.prefillJoin(cleanCode(opts.join));
  }

  // Gemeinsame Uhr des Raums in ms. Mit eigenem Server ist es die Serveruhr; im claude.ai-Raum gilt die Uhr des Gastgebers,
  // geschätzt aus der Zeitangabe in seinem Raumzustand (kleinster Abstand der letzten Meldungen)
  clock() { return this.link ? this.link.now() - this.clkOff : Date.now(); }
  _setClock(R) {
    if (!this.link || this.link.kind !== 'artifact' || !R.n || R.n === this.clkN) return;
    this.clkN = R.n; this.clkD.push(this.link.now() - R.n); if (this.clkD.length > 12) this.clkD.shift(); this.clkOff = Math.min(...this.clkD);
  }

  // Adressen für Freunde (Heimnetz, Internet-Tunnel) vom Server holen; solange der Tunnel startet, öfter nachsehen
  async _pollInfo() {
    clearTimeout(this._infoT);
    if (!this.active || !this.detected) return;
    try { this.netInfo = await serverInfo(); } catch (e) { void e; }
    if (!this.active) return;
    this.ui.refresh(true);
    const st = this.netInfo && this.netInfo.tunnel;
    if (st === 'starting' || st === 'up') this._infoT = setTimeout(() => this._pollInfo(), st === 'starting' ? 2500 : 30000);
  }

  // Ob dieses Spiel auf dem Rechner des Servers selbst läuft (dann kann der Spieler den Server auch anders starten)
  get onServerHost() { return typeof location !== 'undefined' && isLocalHost(location.hostname); }

  // Links für Freunde (mit Raumcode oder nur zum Battle): net = über das Internet (Tunnel/Funnel), ts = im Tailscale-Netz,
  // lan = im selben WLAN. Die Adresse, über die man selbst gerade hier ist, ist der passende Link dieser Art.
  friendLinks(code) {
    const N = this.netInfo, q = '/?battle' + (code ? '=' + code : '');
    const out = { net: N && N.public ? N.public + q : null, lan: null };
    if (!this.detected || typeof location === 'undefined') return out;
    const here = location.origin + q, host = location.hostname;
    if (!isLocalHost(host)) {   // auf dem eigenen Rechner kommen die Adressen vom Server
      if (location.protocol === 'https:') out.net = out.net || here;
      else out.lan = here;
    }
    if (N && !out.lan && N.lan[0]) out.lan = `http://${N.lan[0]}:${N.port || location.port || 8092}${q}`;
    return out;
  }

  exit() {
    const a = this.app;
    this._leaveRoom();
    this.active = false;
    clearTimeout(this._infoT);
    this.ui.close();
    this.hold = false;
    a.navi.cancel(true);
    if (this.freeState) a.save.apply(this.freeState);
    if (a.started) { this._pause(false); a.toast('Zurück in der freien Fahrt'); }
    else a.openMenu('car');
  }

  _pause(p) {
    const a = this.app;
    a.paused = p; a.input.enabled = !p;
    if (p) { a.audio.suspend(); a.hud.setVisible(false); }
    else { a.audio.start(); a.audio.resume(); a.audio.setVolume(a.settings.volume); a.hud.setVisible(a.settings.hud); a.last = performance.now(); }
  }

  // Overlay ein/aus (Esc im Battle-Modus)
  toggleOverlay() {
    if (this.hide.covered) return;   // der Sucher sieht nichts, solange sich die anderen verstecken
    if (this.ui.isOpen) { if (this.app.started && this.link && this.race.phase !== 'idle') { this.ui.close(); this._pause(false); } }
    else { this._pause(true); this.ui.open(this.roaming ? this.race.phase : this.race.phase !== 'idle' ? 'race' : this.link ? 'lobby' : 'connect'); }
  }

  resume() { this.ui.close(); this._pause(false); }

  // ------------------------------------------------------------ Verbindung
  async connect(how, code) {
    this.cfg.name = cleanText(this.cfg.name, 16) || 'Fahrer ' + Math.floor(Math.random() * 90 + 10);
    this.saveCfg();
    let link;
    if (how === 'artifact') {
      if (!this.artifactNs) throw new Error('Der Echtzeit-Raum von claude.ai ist hier nicht verfügbar');
      link = new ArtifactLink(this.artifactNs);
    } else link = new ServerLink(this.cfg.server);
    await link.connect();
    this.saveCfg();
    return link;
  }

  async listRooms(how) {
    const link = await this.connect(how);
    try { return await link.rooms(); } finally { if (link.kind === 'server') link.leave(); }
  }

  async join(how, code, create) {
    code = create ? makeCode() : cleanCode(code);
    if (!code) throw new Error('Bitte einen gültigen Raumcode eingeben');
    const link = await this.connect(how);
    this.joinT = Date.now();
    this.link = link; this.code = code;
    this.peers = []; this.room = null; this.isHost = false; this.chat = []; this.known.clear(); this.finCache.clear(); this.chatSeen.clear(); this.lastKey = ''; this.clkOff = 0; this.clkD = []; this.clkN = 0;
    this.race = { phase: 'idle', rid: -1 };
    link.onChange = () => this._onPeers();
    link.onStatus = (s, t) => this._onStatus(s, t);
    link.onData = (kind, bytes, from) => this.traffic.onData(kind, bytes, from);
    await link.join(code, this._presence());
    if (create) { this.room = { rid: 0, ph: 'lobby', t: this.clock(), ft: 0, grid: [], res: [], set: this._defaultSetup() }; this.isHost = true; this._publishRoom(); this.planRoute(); }
    this._onPeers();
    if (!this.roaming) this.ui.open('lobby');
    this.app.toast(create ? 'Raum ' + code.toUpperCase() + ' erstellt – lade Freunde ein' : 'Raum ' + code.toUpperCase() + ' beigetreten');
  }

  _presence() {
    const p = { v: PROTO, u: this.u, n: this.cfg.name, c: this.cfg.color, car: this.app.carId, j: this.joinT, rd: 0 };
    if (OFFLINE) p.off = [OFFLINE.bbox.s, OFFLINE.bbox.w, OFFLINE.bbox.n, OFFLINE.bbox.e];
    return p;
  }

  setPresence(patch) { if (this.link) this.link.setPresence(patch); }

  _leaveRoom() {
    this.traffic.stop();
    if (this.link) { this.link.onChange = null; this.link.onStatus = null; this.link.onData = null; this.link.leave(); }
    this.link = null; this.code = ''; this.peers = []; this.room = null; this.isHost = false;
    this.remote.clear();
    if (this.race.phase !== 'idle') this._endRace();
  }

  leaveRoom() { this._leaveRoom(); this.ui.open('connect'); }

  _onStatus(s, text) {
    if (s === 'warn') { this.app.toast(text); return; }
    if (s === 'closed') { this._leaveRoom(); this.ui.open('connect'); this.ui.error(text || 'Verbindung getrennt'); this._pause(true); }
    this.ui.refresh();
  }

  // ------------------------------------------------------------ Teilnehmer und Raumzustand
  _valid(p) { return p && p.p && p.p.v === PROTO && typeof p.p.u === 'string'; }

  _onPeers() {
    if (!this.link) return;
    this.peers = this.link.peers().filter(p => this._valid(p));
    // Gastgeber: am frühesten beigetreten
    const sorted = [...this.peers].sort((a, b) => (a.order - b.order) || (a.id < b.id ? -1 : 1));
    const host = sorted[0];
    const wasHost = this.isHost;
    this.isHost = !!host && host.me;
    if (!this.isHost && host && host.p.room) {
      const R = cleanRoom(host.p.room);
      if (R && (!this.room || R.rid >= this.room.rid)) { this.room = R; this._setClock(R); }
    }
    if (this.isHost && !wasHost) {
      if (!this.room) this.room = { rid: 0, ph: 'lobby', t: this.clock(), ft: 0, grid: [], res: [], set: this._defaultSetup() };
      this._publishRoom();
      if (this.peers.length > 1) this.app.toast('Du bist jetzt Gastgeber');
      if (!this.room.set.len && !this.room.set.calc) this.planRoute();
    }
    // Beitritt/Verlassen melden, Chat einsammeln, Zielzeiten merken
    const now = new Map(this.peers.map(p => [p.p.u, cleanText(p.p.n, 16) || 'Spieler']));
    for (const [u, n] of now) if (!this.known.has(u) && u !== this.u && this.known.size) this.app.toast(`${escHtml(n)} ist beigetreten`);
    for (const [u, n] of this.known) if (!now.has(u)) this.app.toast(`${escHtml(n)} hat den Raum verlassen`);
    this.known = now;
    this._syncShared();
    for (const p of this.peers) {
      const c = p.p.chat && typeof p.p.chat === 'object' && typeof p.p.chat.m === 'string' ? p.p.chat : null;
      if (!this.chatSeen.has(p.p.u)) this.chatSeen.set(p.p.u, p.me || !c ? null : c.i);   // ältere Nachricht beim Beitritt nicht wiederholen
      if (c && c.i !== this.chatSeen.get(p.p.u)) {
        this.chatSeen.set(p.p.u, c.i);
        this._addChat(cleanText(p.p.n, 16), cleanColor(p.p.c), cleanText(c.m, 200));
      }
      if (this.room && p.p.rid === this.room.rid && (p.p.fin > 0 || p.p.dnf)) this.finCache.set(p.p.u, { n: cleanText(p.p.n, 16), c: cleanColor(p.p.c), car: String(p.p.car || ''), fin: p.p.fin > 0 ? +p.p.fin : -1 });
    }
    if (this.link.kind === 'artifact' && this.isHost) this.link.advertise({ code: this.code, host: this.cfg.name, n: this.peers.length, ph: this.room ? this.room.ph : 'lobby' });
    this._follow();
    this.ui.refresh();
  }

  _publishRoom() { if (this.isHost && this.room) { this.room.n = this.clock(); this.pubT = performance.now(); this.setPresence({ room: this.room }); } }
  _setRoom(part) { Object.assign(this.room, part); this._publishRoom(); this._follow(); this.ui.refresh(); }

  peerByU(u) { return this.peers.find(p => p.p.u === u); }
  me() { return this.peers.find(p => p.me); }

  // ------------------------------------------------------------ Gastgeber: Strecke einrichten
  _defaultSetup() {
    const st = startPlaces()[0];
    return { mode: 'race', s: [st.lat, st.lon, st.heading || 0], sn: st.name, road: st.road || 'any', d: null, dn: '', dk: 'rand:5000', len: 0, dur: 0, h: 24, w: 'leicht', tr: 0, col: 1, calc: 0, err: '' };
  }

  setSetup(part, replan) {
    if (!this.isHost || !this.room || this.room.ph !== 'lobby') return;
    this.room.set = { ...this.room.set, ...part };
    this._publishRoom(); this.ui.refresh();
    if (replan) this.planRoute();
  }

  // Ziel festlegen und Route berechnen (Zielpunkt = Ende der Route, für alle gleich)
  async planRoute() {
    if (!this.isHost || !this.room) return;
    const seq = ++this.planSeq;
    const S = this.room.set;
    if (!S.s) return;
    this.setSetup({ calc: 1, err: '', len: 0, dur: 0 });
    const from = { lat: S.s[0], lon: S.s[1], heading: S.s[2] };
    let best = null, err = '';
    const tries = S.dk.startsWith('rand:') ? 7 : 1;
    for (let i = 0; i < tries && !best; i++) {
      let to, name = S.dn;
      if (S.dk.startsWith('rand:')) {
        const D = +S.dk.slice(5) * (0.85 + Math.random() * 0.3), b = Math.random() * Math.PI * 2;
        to = { lat: from.lat + Math.cos(b) * D / 111320, lon: from.lon + Math.sin(b) * D / (111320 * Math.cos(from.lat * Math.PI / 180)) };
        if (OFFLINE && !inRegion(to.lat, to.lon, -0.004)) continue;
        name = 'Zufallsziel';
      } else if (S.d) to = { lat: S.d[0], lon: S.d[1] };
      else { err = 'Bitte ein Ziel wählen'; break; }
      try {
        const r = await this.app.navi.probe(from, to);
        if (seq !== this.planSeq) return;
        const air = Math.hypot((to.lat - from.lat) * 111320, (to.lon - from.lon) * 111320 * Math.cos(from.lat * Math.PI / 180));
        if (r.length < 300) { err = 'Start und Ziel liegen zu nah beieinander'; continue; }
        if (S.dk.startsWith('rand:') && r.length > air * 3.5 + 2000) { err = 'Umweg zu groß'; continue; }
        best = { d: [r.end.lat, r.end.lon, 0], len: r.length, dur: r.duration, dn: name };
      } catch (e) { err = e.message; }
    }
    if (seq !== this.planSeq) return;
    if (best) this.setSetup({ ...best, calc: 0, err: '' });
    else this.setSetup({ calc: 0, err: err || 'Keine Strecke gefunden' });
  }

  startRace() {
    if (!this.isHost || !this.room) return;
    const S = this.room.set;
    if (!S.d || !S.len || S.calc) { this.app.toast('Die Strecke ist noch nicht fertig berechnet'); return; }
    const grid = [...this.peers].sort((a, b) => (b.p.rd || 0) - (a.p.rd || 0) || a.order - b.order).map(p => p.p.u).slice(0, 16);
    this.finCache.clear();
    this._setRoom({ rid: this.room.rid + 1, ph: 'grid', t: this.clock(), ft: 0, grid, res: [] });
  }

  backToLobby() { if (this.isHost && this.room) this._setRoom({ ph: 'lobby', t: this.clock() }); }
  endRaceNow() { if (this.isHost && this.room && this.room.ph === 'go') this._setRoom({ ph: 'res', t: this.clock(), res: this._results() }); }

  // ------------------------------------------------------------ Open World: alle fahren frei und entdecken gemeinsam Orte
  setMode(mode) {
    if (!this.isHost || !this.room || this.room.ph !== 'lobby') return;
    const S = this.room.set, was = S.mode;
    this.setSetup({ mode: mode === 'free' || mode === 'hide' ? mode : 'race', ...(mode === 'hide' && was !== 'hide' ? { tr: 1, ...(S.ci && S.ci.length ? {} : { ci: this.hide.draw(), r: 3000, ns: 0, jo: 1 }) } : {}) });
    if (mode === 'race' && !this.room.set.len && !this.room.set.calc) this.planRoute();
  }
  // Fährt man gerade frei durch die Welt (Navi und Weltkarte erlaubt)?
  get roaming() { return this.race.phase === 'free' || this.race.phase === 'hide'; }
  endHide() { if (this.isHost && this.room && this.room.ph === 'hide') this._setRoom({ ph: 'res', t: this.clock(), res: [] }); }
  newHide() { if (this.isHost && this.room) this._setRoom({ ph: 'lobby', t: this.clock(), set: { ...this.room.set, ci: this.hide.draw() } }); }

  startFree() {
    if (!this.isHost || !this.room || this.room.ph !== 'lobby' || !this.room.set.s) return;
    this._setRoom({ rid: this.room.rid + 1, ph: 'free', t: this.clock(), ft: 0, grid: [], res: [], meet: null });
  }

  endFree() { if (this.isHost && this.room && this.room.ph === 'free') this._setRoom({ ph: 'lobby', t: this.clock() }); }

  // Treffpunkt: alle springen zum Standort des Gastgebers
  gather() {
    const a = this.app;
    if (!this.isHost || this.race.phase !== 'free' || !a.started || a.pending) return;
    const ll = a.world.toLonLat(a.car.x, a.car.z);
    const i = (this.room.meet ? this.room.meet.i : 0) + 1;
    this.lastMeet = i;
    this._setRoom({ meet: { i, lat: ll.lat, lon: ll.lon, hd: compass(a.car.fx, a.car.fz), nm: a.cache.place || 'Treffpunkt' } });
    a.toast('📍 Treffpunkt gesetzt – deine Freunde springen zu dir');
  }

  // Gastgeber: alle zu einem bestimmten Ort holen – auch sich selbst dorthin teleportieren
  sendAllTo(p) {
    const a = this.app;
    if (!this.isHost || this.race.phase !== 'free' || !a.started || a.pending) return false;
    if (OFFLINE && !inRegion(p.lat, p.lon)) { a.toast(`${escHtml(p.name)} liegt außerhalb deines Kartenausschnitts ${OFFLINE.name}`); return false; }
    const i = (this.room.meet ? this.room.meet.i : 0) + 1;
    const hd = isFinite(p.heading) ? ((p.heading % 360) + 360) % 360 : 0;
    this.lastMeet = i;
    this._setRoom({ meet: { i, lat: p.lat, lon: p.lon, hd, nm: String(p.name || 'Treffpunkt').slice(0, 40) } });
    this._goTo({ name: p.name, lat: p.lat, lon: p.lon, hd: p.heading ?? hd }, null);
    a.toast('📍 Alle werden zu ' + escHtml(p.name) + ' geholt');
    return true;
  }

  // Maßstab eines Mitspielers nahe einem Ort (bis 40 km): Nur bei gleichem Maßstab sehen beide denselben Verkehr. undefined = keiner in der Nähe
  bandNear(lat, lon, km = 40) {
    if (!this.link || this.race.phase === 'idle' || !this.room) return undefined; let best = null; const s = this.app.world.s || 1;
    for (const p of this.peers) {
      const b = p.p.b, st = p.p.s; if (p.me || p.p.rid !== this.room.rid || !Number.isInteger(b) || !Array.isArray(st) || Math.abs(Math.cos(lat * RAD) / bandScale(b) - 1) > 0.028) continue;
      const g = this.app.world.toLonLat(st[0] * s, st[1] * s), d = Math.hypot((g.lat - lat) * 111.3, (g.lon - lon) * 111.3 * Math.cos(lat * RAD)); if (d < km && (!best || p.order < best.order)) best = p;
    } return best ? best.p.b : undefined;
  }
  // Mitspieler ganz in der Nähe mit anderem Maßstab (getrennt losgefahren): Der spätere Teilnehmer wechselt in die Welt des früheren
  _joinBand() {
    const a = this.app, me = this.me(); if (!me || !a.cache.lat) return; const s = a.world.s;
    for (const p of this.peers) {
      const b = p.p.b, st = p.p.s; if (p.me || p.order > me.order || p.p.rid !== this.race.rid || !Number.isInteger(b) || b === a.world.band || !Array.isArray(st)) continue;
      if (Math.hypot(st[0] * s - a.car.x, st[1] * s - a.car.z) < 1800 && Math.abs(Math.cos(a.cache.lat * RAD) / bandScale(b) - 1) < 0.028) { a._reloadRegion('Gemeinsame Welt wird geladen …', b); return; }
    }
  }

  _slot() { return Math.max(0, [...this.peers].sort((x, y) => x.order - y.order).findIndex(p => p.me)); }

  // Position eines Freundes in der Welt (aus seinem Zustand): { name, lat, lon, hd } – mit u ein bestimmter, sonst der erste in der Welt
  _friendPos(u) {
    const a = this.app, s = a.world.s || 1;
    const cand = this.peers.filter(p => !p.me && this._valid(p) && this.room && p.p.rid === this.room.rid && (!u || p.p.u === u) && Array.isArray(p.p.s)).sort((x, y) => x.order - y.order);
    for (const p of cand) {
      const st = p.p.s.map(Number);
      if (!st.slice(0, 4).every(isFinite) || Math.abs(st[0]) > 4.2e7 || Math.abs(st[1]) > 4.2e7) continue;
      const ll = a.world.toLonLat(st[0] * s, st[1] * s);
      if (!isFinite(ll.lat) || !isFinite(ll.lon)) continue;
      return { name: cleanText(p.p.n, 16) || 'Freund', lat: ll.lat, lon: ll.lon, hd: (Math.atan2(Math.cos(st[3]), Math.sin(st[3])) * 180 / Math.PI + 360) % 360 };
    }
    return null;
  }

  _prepareFree(R) {
    const a = this.app, S = R.set;
    this.hold = false;
    this.shared.clear(); this.sessionFound = []; this.sessionN = 0;
    this.lastMeet = R.meet ? R.meet.i : 0; this.lastPl = ''; this.findT = 1;
    this.syncAt = performance.now() + 2500;   // was die Freunde schon entdeckt haben, erscheint ohne Meldungen
    if (!S.s || (OFFLINE && !inRegion(S.s[0], S.s[1]))) {
      this.race = { phase: 'idle', rid: R.rid };
      a.toast(S.s ? 'Der Startort liegt außerhalb deines Kartenausschnitts ' + OFFLINE.name + ' – du fährst in dieser Runde nicht mit' : 'Kein Startort gewählt');
      return;
    }
    this.race = { phase: 'free', rid: R.rid, placed: false, off: { slot: this._slot() } };
    this._ndKey = ''; this.setPresence({ rid: R.rid, ld: null, fin: null, dnf: null, rem: null, s: null, dl: [], pl: null, nd: null });
    a.setTime(S.h >= 24 ? { now: true } : { held: true, hour: (((S.h + (this.clock() - R.t) / 3.6e6) % 24) + 24) % 24, timeScale: 1 });
    a.setWeather(S.w, true);
    a.traffic.enabled = !!S.tr; a.traffic.spawnTimer = 0;
    a.lightsMode = 'auto';
    a.navi.cancel(true);
    this.ui.close(); this._pause(false);
    // Wer später dazukommt, startet neben einem Freund; alle anderen am Startort des Gastgebers
    const ref = this._friendPos();
    if (ref && !(OFFLINE && !inRegion(ref.lat, ref.lon))) { this.race.off = { back: 10, side: 0 }; a.teleport({ name: ref.name, lat: ref.lat, lon: ref.lon, heading: ref.hd, road: 'any' }); }
    else a.teleport({ name: S.sn, lat: S.s[0], lon: S.s[1], heading: S.s[2], road: S.road || 'any' });
    a.toast('🌍 Open World – mit Esc öffnest du das Menü (Freunde, Entdeckungen, Chat)', 7000);
  }

  // Nach dem Laden der Welt: ein Stück hinter bzw. neben das Ziel setzen, damit sich die Autos nicht überlappen
  _placeFree() {
    const a = this.app, c = a.car, o = this.race.off || {};
    let back = o.back || 0, side = o.side || 0;
    if (o.slot !== undefined) { back = 9 * Math.floor(o.slot / 2); side = o.slot % 2 ? (a.traffic.lht ? 3.2 : -3.2) : 0; }
    this.race.placed = true;
    if (!back && !side) return;
    const fx = c.fx, fz = c.fz, rx = -fz, rz = fx;
    const x = c.x - fx * back + rx * side, z = c.z - fz * back + rz * side;
    const g = a.world.groundAt(x, z, c.y + 4, {});
    c.reset(x, z, g.known ? g.h : c.y, c.theta);
    a._syncModel(0); a.rig.snap();
  }

  // Zu einem Punkt der Welt springen (Freund, Treffpunkt)
  _goTo(t, off) {
    const a = this.app;
    if (OFFLINE && !inRegion(t.lat, t.lon)) { a.toast(`${escHtml(t.name)} ist außerhalb deines Kartenausschnitts ${OFFLINE.name}`); return false; }
    this.race.placed = false; this.race.off = off || { back: 10, side: 0 };
    this.resume();
    a.teleport({ name: t.name, lat: t.lat, lon: t.lon, heading: t.hd, road: 'any' });
    return true;
  }

  // Eigenes Navi-Ziel mit den anderen teilen (Presence „nd“); ohne Ziel wird es gelöscht
  _syncDest() {
    const N = this.app.navi, D = N.dest;
    const nd = D ? { la: Math.round(D.lat * 1e5) / 1e5, lo: Math.round(D.lon * 1e5) / 1e5, n: cleanText(D.name, 40) } : null;
    const key = nd ? nd.la + ',' + nd.lo + ',' + nd.n : '';
    if (key === this._ndKey) return;
    this._ndKey = key;
    this.setPresence({ nd });
  }

  // Ziele der anderen (für die Weltkarte und die Freundesliste)
  friendDests() {
    const out = []; if (this.race.phase === 'hide') return out;
    for (const p of this.peers) {
      if (p.me || !this._valid(p) || !this.room || p.p.rid !== this.room.rid) continue;
      const nd = p.p.nd;
      if (!nd || typeof nd !== 'object' || !isFinite(nd.la) || !isFinite(nd.lo)) continue;
      out.push({ u: p.p.u, n: cleanText(p.p.n, 16) || 'Spieler', c: cleanColor(p.p.c), lat: Math.max(-85, Math.min(85, +nd.la)), lon: Math.max(-180, Math.min(180, +nd.lo)), name: cleanText(nd.n, 40) || 'Ziel' });
    }
    return out;
  }

  // Eigene Farbe auf dem Stadtplan beim Verstecken (Sucher blau, Verstecker rot), sonst null
  mapColor() { return this.active && this.race.phase === 'hide' ? this.hide.color : null; }

  // Die anderen als Punkte für die Weltkarte (Längen-/Breitengrad)
  mapFriends() {
    const W = this.app.world;
    if (!W.s) return [];
    return this.hudMarkers().map(m => { const ll = W.toLonLat(m.x, m.z); return { u: m.u, n: m.n, c: m.c, lat: ll.lat, lon: ll.lon }; });
  }

  // Das Ziel eines Freundes als eigenes Navi-Ziel übernehmen
  useFriendDest(u) {
    const d = this.friendDests().find(x => x.u === u);
    if (!d) { this.app.toast('Dieses Ziel ist nicht mehr gesetzt'); return; }
    if (this.app.navi.setDestination({ name: d.name, lat: d.lat, lon: d.lon })) this.app.toast(`🧭 Navi zu ${escHtml(d.name)} (Ziel von ${escHtml(d.n)})`, 4000);
  }

  jumpToFriend(u) {
    if (this.race.phase !== 'free') return;
    const t = this._friendPos(u);
    if (!t) { this.app.toast('Diesen Freund finde ich gerade nicht'); return; }
    if (this._goTo(t)) this.app.toast(`🚗 Du bist bei ${escHtml(t.name)}`);
  }

  // Die anderen in der Welt: Entfernung, Richtung relativ zu deiner Fahrtrichtung (0° = geradeaus), Ort, Zahl der Entdeckungen
  friends() {
    const a = this.app, c = a.car, s = a.world.s, out = [];
    const first = [...this.peers].sort((x, y) => x.order - y.order)[0];
    for (const p of this.peers) {
      if (p.me || !this._valid(p) || !this.room || p.p.rid !== this.room.rid) continue;
      const e = this.remote.cars.get(p.p.u), st = Array.isArray(p.p.s) ? p.p.s : null;
      let x = NaN, z = NaN;
      if (e && e.pose) { x = e.pose.x; z = e.pose.z; }
      else if (st && isFinite(st[0]) && isFinite(st[1]) && s) { x = st[0] * s; z = st[1] * s; }
      const known = isFinite(x) && isFinite(z) && a.started;
      out.push({
        u: p.p.u, n: cleanText(p.p.n, 16) || 'Spieler', c: cleanColor(p.p.c), car: String(p.p.car || ''), host: p === first,
        d: known ? Math.hypot(x - c.x, z - c.z) : null,
        rel: known ? (compass(x - c.x, z - c.z) - compass(c.fx, c.fz) + 360) % 360 : null,
        pl: cleanText(p.p.pl, 24), nf: Array.isArray(p.p.dl) ? Math.min(p.p.dl.length, MAX_DL) : 0,
        dn: p.p.nd && typeof p.p.nd === 'object' && isFinite(p.p.nd.la) && isFinite(p.p.nd.lo) ? cleanText(p.p.nd.n, 40) || 'Ziel' : '',
      });
    }
    return out.sort((x, y) => (x.d ?? 1e12) - (y.d ?? 1e12));
  }

  sharedList() { return [...this.shared].reverse().map(([name, v]) => ({ name, n: v.n, c: v.c, me: v.u === this.u })); }
  discoverStats() { return { group: this.shared.size, mine: this.sessionN || 0, total: this.found.size }; }

  // Jede Sekunde: aktuellen Ort melden, neuen Ort entdecken
  _checkFind() {
    const a = this.app, c = a.car;
    const place = cleanText(a.cache.place, 24);
    if (place !== this.lastPl) { this.lastPl = place; this.setPresence({ pl: place || null }); }
    const p = a.world.placeNear(c.x, c.z);
    const name = p ? cleanText(p.name, 24) : '';
    if (name && p.d <= (FIND_R[p.cls] || 400) && !this.found.has(name)) this._discover(name);
  }

  _discover(name) {
    this.found.add(name); this._saveFound();
    this.sessionFound.push(name); this.sessionN = (this.sessionN || 0) + 1;
    if (this.sessionFound.length > MAX_DL) this.sessionFound.shift();
    this.setPresence({ dl: [...this.sessionFound] });
    this.shared.set(name, { u: this.u, n: this.cfg.name, c: this.cfg.color });
    this.app.toast(`🧭 Neuer Ort entdeckt: <b>${escHtml(name)}</b> (${this.found.size} insgesamt)`, 5000);
    this.ui.refresh();
  }

  // Entdeckungen der Freunde einsammeln (jeder veröffentlicht seine Liste der Runde)
  _syncShared() {
    if (this.race.phase !== 'free') return;
    const quiet = performance.now() < this.syncAt;
    for (const p of this.peers) {
      if (!this._valid(p) || !Array.isArray(p.p.dl)) continue;
      for (const raw of p.p.dl.slice(0, MAX_DL)) {
        const name = cleanText(raw, 24);
        if (!name || this.shared.has(name) || this.shared.size >= 500) continue;
        this.shared.set(name, { u: p.p.u, n: cleanText(p.p.n, 16) || 'Spieler', c: cleanColor(p.p.c) });
        if (!p.me && !quiet) this.app.toast(`🧭 <b>${escHtml(cleanText(p.p.n, 16))}</b> hat <b>${escHtml(name)}</b> entdeckt`, 4500);
      }
    }
  }

  _hostTick(dt) {
    const R = this.room;
    if (!R) return;
    const now = this.clock();
    if (R.ph === 'hide') { this.hide.tick(dt, now); if (this.link.kind === 'artifact' && performance.now() - this.pubT > 2500) this._publishRoom(); return; }
    const racers = R.grid.map(u => this.peerByU(u)).filter(Boolean);
    if (R.ph === 'grid') {
      if (!racers.length) { this._setRoom({ ph: 'lobby', t: now }); return; }
      const loaded = racers.filter(p => p.p.ld === R.rid).length;
      if (loaded === racers.length || now - R.t > 60000) this._setRoom({ ph: 'go', t: now });
    } else if (R.ph === 'go') {
      const done = racers.filter(p => p.p.rid === R.rid && (p.p.fin > 0 || p.p.dnf));
      if (!R.ft && done.some(p => p.p.fin > 0)) this._setRoom({ ft: now });
      if (!racers.length || done.length === racers.length || (R.ft && now - R.ft > 120000) || now - R.t > 3600000) this._setRoom({ ph: 'res', t: now, res: this._results() });
    }
  }

  // Wertung: Zielzeit aufsteigend, dann ohne Zeit (−1 = aufgegeben, 0 = nicht im Ziel)
  _results() {
    const R = this.room, out = [];
    for (const u of R.grid) {
      const p = this.peerByU(u), c = this.finCache.get(u);
      const fin = p && p.p.rid === R.rid ? (p.p.fin > 0 ? +p.p.fin : p.p.dnf ? -1 : 0) : c ? c.fin : 0;
      const n = p ? cleanText(p.p.n, 16) : c ? c.n : '?';
      out.push([u, n, p ? cleanColor(p.p.c) : c ? c.c : '#888888', p ? String(p.p.car || '') : c ? c.car : '', fin]);
    }
    return out.sort((a, b) => (a[4] > 0 ? a[4] : 1e12 - a[4]) - (b[4] > 0 ? b[4] : 1e12 - b[4]));
  }

  // Live-Rangliste während des Rennens
  standings() {
    const R = this.room;
    if (!R) return [];
    const rows = [];
    for (const u of R.grid) {
      const p = this.peerByU(u);
      if (!p) { const c = this.finCache.get(u); if (c) rows.push({ u, n: c.n, c: c.c, fin: c.fin, rem: 0, gone: true }); continue; }
      const q = p.p, same = q.rid === R.rid;
      rows.push({ u, n: cleanText(q.n, 16), c: cleanColor(q.c), me: p.me, fin: same ? (q.fin > 0 ? +q.fin : q.dnf ? -1 : 0) : 0, rem: same && isFinite(q.rem) ? +q.rem : 1e9 });
    }
    rows.sort((a, b) => {
      const ka = a.fin > 0 ? a.fin : a.fin < 0 ? 2e12 : 1e12 + a.rem, kb = b.fin > 0 ? b.fin : b.fin < 0 ? 2e12 : 1e12 + b.rem;
      return ka - kb;
    });
    return rows;
  }

  // ------------------------------------------------------------ eigenes Rennen
  _follow() {
    const R = this.room;
    if (!R || !this.link) return;
    const key = R.rid + ':' + R.ph;
    if (key === this.lastKey) return;
    this.lastKey = key;
    const mine = R.grid.includes(this.u);
    if (R.ph === 'lobby') { if (this.race.phase !== 'idle') this._endRace(); if (this.active) { this._pause(true); this.ui.open('lobby'); } }
    else if (R.ph === 'grid') { if (mine && this.race.rid !== R.rid) this._prepare(R); else if (!mine) this.ui.open('lobby'); }
    else if (R.ph === 'go') { if (mine && this.race.rid !== R.rid) this._prepare(R); }
    else if (R.ph === 'free') { if (this.race.phase !== 'free' || this.race.rid !== R.rid) this._prepareFree(R); }
    else if (R.ph === 'hide') { if (this.race.phase !== 'hide' || this.race.rid !== R.rid) this.hide.prepare(R); }
    else if (R.ph === 'res') {
      if (this.race.phase !== 'idle') {
        if (this.race.phase !== 'done' && this.race.rid === R.rid) this.setPresence({ dnf: 1 });
        this._endRace();
      }
      this._pause(true); this.ui.open('results');
    }
  }

  _prepare(R) {
    const a = this.app, S = R.set;
    this.race = { phase: 'grid', rid: R.rid, slot: Math.max(0, R.grid.indexOf(this.u)), placed: false, set: S, t0: 0, fin: 0, countEnd: 0 };
    this.setPresence({ rid: R.rid, ld: null, fin: null, dnf: null, rem: null, s: null });
    if (!S.s || !S.d) { this.setPresence({ dnf: 1 }); this.race.phase = 'done'; return; }
    if (OFFLINE && (!inRegion(S.s[0], S.s[1]) || !inRegion(S.d[0], S.d[1]))) {
      this.app.toast('Start oder Ziel liegt außerhalb deines Kartenausschnitts ' + OFFLINE.name + ' – du setzt dieses Rennen aus');
      this.setPresence({ dnf: 1 }); this.race.phase = 'done'; return;
    }
    a.setTime(S.h >= 24 ? { now: true } : { held: true, hour: S.h, timeScale: 1 });
    a.setWeather(S.w, true);
    a.traffic.enabled = !!S.tr; a.traffic.spawnTimer = 0;
    a.lightsMode = 'auto';
    a.navi.cancel(true);
    this.hold = true;
    this.ui.close(); this._pause(false);
    a.teleport({ name: S.sn, lat: S.s[0], lon: S.s[1], heading: S.s[2], road: S.road || 'any' });
  }

  // Startaufstellung: zwei Reihen, je Reihe 9 m zurück, zweite Spalte eine Spur zur Mitte hin
  _placeOnGrid() {
    const a = this.app, c = a.car, W = a.world, i = this.race.slot;
    const back = 9 * Math.floor(i / 2), side = i % 2 ? (a.traffic.lht ? 3.2 : -3.2) : 0;
    const fx = c.fx, fz = c.fz, rx = -fz, rz = fx;
    const x = c.x - fx * back + rx * side, z = c.z - fz * back + rz * side;
    const g = W.groundAt(x, z, c.y + 4, {});
    c.reset(x, z, g.known ? g.h : c.y, c.theta);
    a._syncModel(0); a.rig.snap();
    this.race.placed = true;
    const S = this.race.set;
    a.navi.setDestination({ name: S.dn || 'Ziel', lat: S.d[0], lon: S.d[1] }, { temp: true });
    this.setPresence({ ld: this.race.rid });
  }

  _endRace() {
    if (this.race.phase === 'hide') this.hide.stop();
    this.hold = false;
    this.race = { phase: 'idle', rid: this.race.rid };
    this.app.navi.cancel(true);
    this._ndKey = ''; this.setPresence({ s: null, rem: null, pl: null, dl: null, nd: null, ld: null });
    this.ui.countdown(null);
  }

  giveUp() {
    if (this.race.phase === 'race' || this.race.phase === 'count' || this.race.phase === 'grid') {
      this.setPresence({ dnf: 1 });
      this.race.phase = 'done'; this.hold = false;
      this.app.toast('Rennen aufgegeben');
    }
  }

  sendChat(text) {
    const m = cleanText(text, 200);
    if (!m || !this.link) return;
    this.setPresence({ chat: { i: ++this.chatSeq + ':' + this.u.slice(0, 3), m } });
  }
  _addChat(n, c, m) {
    this.chat.push({ n, c, m, t: Date.now() });
    if (this.chat.length > 60) this.chat.shift();
    if (this.active && !this.ui.isOpen) this.app.toast(`<b>${escHtml(n)}:</b> ${escHtml(m)}`, 5000);
    this.ui.refreshChat();
  }

  setReady(v) { this.setPresence({ rd: v ? 1 : 0 }); this.ui.refresh(); }
  setCar(id) {
    const spec = carById(id);
    if (spec.truck) return;
    this.app.selectCar(spec.id, true);
    this.setPresence({ car: spec.id });
  }
  setColor(c) { this.cfg.color = cleanColor(c); this.saveCfg(); this.setPresence({ c: this.cfg.color }); this.ui.refresh(); }
  setName(n) { this.cfg.name = cleanText(n, 16); this.saveCfg(); if (this.link && this.cfg.name) this.setPresence({ n: this.cfg.name }); }

  // ------------------------------------------------------------ jede Bildschirmaktualisierung
  update(dt) {
    if (!this.active || !this.link) return;
    const a = this.app, now = performance.now();
    if (this.isHost && (this.hostT -= dt) <= 0) { const t = Math.min(2, (now - (this.tickT || now)) / 1000); this.tickT = now; this.hostT = this.room && this.room.ph === 'hide' ? 0.1 : 0.3; this._hostTick(t); }
    const R = this.race;
    // Startaufstellung, sobald die Welt am Start geladen ist
    if (R.phase === 'grid' && !R.placed && a.started && !a.pending && !a.freeze) this._placeOnGrid();
    if (R.phase === 'free' && a.started && !a.pending && !a.freeze) {
      if (!R.placed) this._placeFree();
      const m = this.room && this.room.rid === R.rid ? this.room.meet : null;
      if (m && m.i > this.lastMeet) {   // der Gastgeber hat einen Treffpunkt gesetzt
        this.lastMeet = m.i;
        if (!this.isHost) { const slot = this._slot(); this._goTo({ name: m.nm || 'Treffpunkt', lat: m.lat, lon: m.lon, hd: m.hd }, { slot }); a.toast('📍 Treffpunkt: ' + escHtml(m.nm || 'beim Gastgeber')); }
      }
      if (R.placed && (this.findT -= dt) <= 0) { this.findT = 1; this._checkFind(); this._syncDest(); this._joinBand(); }
    }
    if (R.phase === 'hide' && a.started && !a.pending && !a.freeze && !R.placed) { this._placeFree(); this.hide.placed(); }
    if (R.phase === 'grid' && R.placed && this.room && this.room.ph === 'go' && this.room.rid === R.rid) { R.phase = 'count'; R.countEnd = now + 3000; }
    if (R.phase === 'count') {
      const left = (R.countEnd - now) / 1000;
      if (left <= 0) { R.phase = 'race'; R.t0 = now; this.hold = false; this.ui.countdown('LOS!', true); setTimeout(() => this.ui.countdown(null), 900); }
      else this.ui.countdown(String(Math.ceil(left)));
    }
    if (R.phase === 'race') {
      const S = R.set, c = a.car;
      const f = a.world.fromLonLat(S.d[1], S.d[0]);
      const dist = Math.hypot(c.x - f.x, c.z - f.z);
      if (dist < 25 || (a.navi.status === 'arrived' && a.navi.dest && Math.abs(a.navi.dest.lat - S.d[0]) < 1e-6)) {
        R.fin = Math.round(now - R.t0); R.phase = 'done';
        this.setPresence({ fin: R.fin, rem: 0 });
        const place = this.standings().filter(r => r.fin > 0).length + (this.standings().some(r => r.me && r.fin > 0) ? 0 : 1);
        a.toast(`🏁 Im Ziel! ${fmtTime(R.fin)} – Platz ${place}`, 6000);
      }
    }
    // Eigenen Zustand senden (im Rennen 10× je Sekunde)
    this.sendT -= dt;
    if (this.sendT <= 0 && R.phase !== 'idle' && a.started && !a.pending) {
      this.sendT = 0.1;
      const p = { s: packState(a) };
      if (R.phase === 'race' || R.phase === 'count') p.rem = Math.round(a.navi.R && a.navi.status === 'active' ? Math.max(0, a.navi.R.len - a.navi.pd) : this._airTo());
      this.setPresence(p);
    }
    // Mitspieler
    const list = [];
    if (R.phase !== 'idle') for (const p of this.peers) if (!p.me && p.p.rid === R.rid && p.p.s) list.push(p.p);
    this.remote.sync(list);
    this.remote.update(dt);
    if (R.phase === 'hide' || this.hide.ph) this.hide.update(dt);
    const colOn = this.roaming ? !!(this.room && this.room.set.col) : !!(R.set && R.set.col);
    if ((R.phase === 'race' || R.phase === 'done' || this.roaming) && colOn && a.started) {
      for (const h of this.remote.collide(a.car)) if (h.v > 1.5) { a.audio.event({ type: 'crash', v: h.v }); a.rig.shake = Math.max(a.rig.shake, h.v * 0.02); }
    }
    if ((this.uiT -= dt) <= 0) { this.uiT = 0.1; this.ui.hud(); if (this.roaming && this.ui.isOpen && this.ui.view === R.phase) this.ui.refresh(); }
  }

  _airTo() {
    const a = this.app, S = this.race.set;
    if (!S || !S.d) return 0;
    const f = a.world.fromLonLat(S.d[1], S.d[0]);
    return Math.hypot(a.car.x - f.x, a.car.z - f.z);
  }

  raceTime() { return this.race.phase === 'race' ? performance.now() - this.race.t0 : this.race.fin || 0; }
  // Versteckspiel: nur, wen man gerade sehen darf (Verstecker rot, Sucher blau)
  hudZone() { return this.active && this.race.phase === 'hide' ? this.hide.zone : null; }
  hudMarkers() { return !this.active ? null : this.race.phase === 'hide' ? this.hide.marks || [] : this.remote.markers(); }
}
