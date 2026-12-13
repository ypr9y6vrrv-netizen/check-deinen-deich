// Battle-Modus: Rennen gegen Freunde (eigener Modus neben der freien Fahrt)
//
// Ablauf eines Rennens (Phasen im Raumzustand des Gastgebers):
//   lobby → grid (alle teleportieren zum Start, Welt laden, Startaufstellung) → go (Countdown, Rennen)
//   → res (Ergebnis) → lobby …
// Jeder Spieler misst seine Zeit selbst ab seinem „LOS!“ und meldet sie bei der Zieldurchfahrt.
// Gastgeber ist, wer am längsten im Raum ist; verlässt er ihn, übernimmt der Nächste mit dem letzten Stand.
import { PROTO, makeCode, cleanCode, cleanText, cleanColor, COLORS } from './protocol.js';
import { ServerLink, ArtifactLink, artifactRoom, detectServer, serverInfo, isLocalHost, isTailnetHost } from './net.js';
import { RemoteCars, packState } from './remote.js';
import { BattleUI } from './ui.js';
import { carById } from '../vehicles/specs.js';
import { OFFLINE, inRegion } from '../offline.js';
import { startPlaces, fmtTime, escHtml } from './common.js';

const STORE = 'weltfahrt.battle.v1';
const PHASES = ['lobby', 'grid', 'go', 'res'];
const num = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
const rid8 = () => Math.random().toString(36).slice(2, 10);

// Raumzustand aus fremder Quelle prüfen
function cleanRoom(R) {
  if (!R || typeof R !== 'object') return null;
  const S = R.set && typeof R.set === 'object' ? R.set : {};
  const ll = (a) => Array.isArray(a) && isFinite(a[0]) && isFinite(a[1]) ? [num(a[0], -85, 85, 0), num(a[1], -180, 180, 0), num(a[2], 0, 360, 0)] : null;
  return {
    rid: Math.round(num(R.rid, 0, 1e9, 0)),
    ph: PHASES.includes(R.ph) ? R.ph : 'lobby',
    t: num(R.t, 0, 1e14, 0), ft: num(R.ft, 0, 1e14, 0),
    grid: Array.isArray(R.grid) ? R.grid.filter(x => typeof x === 'string').slice(0, 16).map(x => x.slice(0, 16)) : [],
    res: Array.isArray(R.res) ? R.res.slice(0, 16).filter(Array.isArray).map(r => [String(r[0]).slice(0, 16), cleanText(r[1], 16), cleanColor(r[2]), String(r[3] || '').slice(0, 24), num(r[4], -1, 1e9, 0)]) : [],
    set: {
      s: ll(S.s), sn: cleanText(S.sn, 60), road: ['motorway', 'trunk', 'primary', 'any', 'raceway'].includes(S.road) ? S.road : 'any',
      d: ll(S.d), dn: cleanText(S.dn, 60), dk: cleanText(S.dk, 24),
      len: num(S.len, 0, 2e6, 0), dur: num(S.dur, 0, 1e6, 0), h: num(S.h, 0, 24, 13),
      w: ['klar', 'leicht', 'bewoelkt', 'dunst'].includes(S.w) ? S.w : 'leicht', tr: S.tr ? 1 : 0, col: S.col === 0 ? 0 : 1,
      calc: S.calc ? 1 : 0, err: cleanText(S.err, 120),
    },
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
    this.chat = []; this.chatSeen = new Map(); this.chatSeq = 0;
    this.known = new Map();   // u → Name (für Beitritt/Verlassen-Meldungen)
    this.finCache = new Map(); // u → letzter Stand im Rennen (bleibt, auch wenn jemand geht)
    this.sendT = 0; this.hostT = 0; this.uiT = 0; this.planSeq = 0;
    this.ui = new BattleUI(this);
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
    const out = { net: N && N.public ? N.public + q : null, ts: null, lan: null };
    if (!this.detected || typeof location === 'undefined') return out;
    const here = location.origin + q, host = location.hostname;
    if (!isLocalHost(host)) {   // auf dem eigenen Rechner kommen die Adressen vom Server
      if (location.protocol === 'https:') out.net = out.net || here;
      else if (isTailnetHost(host)) out.ts = here;
      else out.lan = here;
    }
    if (N) {
      const port = N.port || location.port || 8090;
      if (!out.lan && N.lan[0]) out.lan = `http://${N.lan[0]}:${port}${q}`;
      if (!out.ts && N.ts[0]) out.ts = `http://${N.ts[0]}:${port}${q}`;
    }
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
    if (this.ui.isOpen) { if (this.app.started && this.link && this.race.phase !== 'idle') { this.ui.close(); this._pause(false); } }
    else { this._pause(true); this.ui.open(this.race.phase !== 'idle' ? 'race' : this.link ? 'lobby' : 'connect'); }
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
    this.peers = []; this.room = null; this.isHost = false; this.chat = []; this.known.clear(); this.finCache.clear(); this.chatSeen.clear(); this.lastKey = '';
    this.race = { phase: 'idle', rid: -1 };
    link.onChange = () => this._onPeers();
    link.onStatus = (s, t) => this._onStatus(s, t);
    await link.join(code, this._presence());
    if (create) { this.room = { rid: 0, ph: 'lobby', t: Date.now(), ft: 0, grid: [], res: [], set: this._defaultSetup() }; this.isHost = true; this._publishRoom(); this.planRoute(); }
    this._onPeers();
    this.ui.open('lobby');
    this.app.toast(create ? 'Raum ' + code.toUpperCase() + ' erstellt – lade Freunde ein' : 'Raum ' + code.toUpperCase() + ' beigetreten');
  }

  _presence() {
    const p = { v: PROTO, u: this.u, n: this.cfg.name, c: this.cfg.color, car: this.app.carId, j: this.joinT, rd: 0 };
    if (OFFLINE) p.off = [OFFLINE.bbox.s, OFFLINE.bbox.w, OFFLINE.bbox.n, OFFLINE.bbox.e];
    return p;
  }

  setPresence(patch) { if (this.link) this.link.setPresence(patch); }

  _leaveRoom() {
    if (this.link) { this.link.onChange = null; this.link.onStatus = null; this.link.leave(); }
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
      if (R && (!this.room || R.rid >= this.room.rid)) this.room = R;
    }
    if (this.isHost && !wasHost) {
      if (!this.room) this.room = { rid: 0, ph: 'lobby', t: Date.now(), ft: 0, grid: [], res: [], set: this._defaultSetup() };
      this._publishRoom();
      if (this.peers.length > 1) this.app.toast('Du bist jetzt Gastgeber');
      if (!this.room.set.len && !this.room.set.calc) this.planRoute();
    }
    // Beitritt/Verlassen melden, Chat einsammeln, Zielzeiten merken
    const now = new Map(this.peers.map(p => [p.p.u, cleanText(p.p.n, 16) || 'Spieler']));
    for (const [u, n] of now) if (!this.known.has(u) && u !== this.u && this.known.size) this.app.toast(`${escHtml(n)} ist beigetreten`);
    for (const [u, n] of this.known) if (!now.has(u)) this.app.toast(`${escHtml(n)} hat den Raum verlassen`);
    this.known = now;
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

  _publishRoom() { if (this.isHost && this.room) this.setPresence({ room: this.room }); }
  _setRoom(part) { Object.assign(this.room, part); this._publishRoom(); this._follow(); this.ui.refresh(); }

  peerByU(u) { return this.peers.find(p => p.p.u === u); }
  me() { return this.peers.find(p => p.me); }

  // ------------------------------------------------------------ Gastgeber: Strecke einrichten
  _defaultSetup() {
    const st = startPlaces()[0];
    return { s: [st.lat, st.lon, st.heading || 0], sn: st.name, road: st.road || 'any', d: null, dn: '', dk: 'rand:5000', len: 0, dur: 0, h: 13, w: 'leicht', tr: 0, col: 1, calc: 0, err: '' };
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
    this._setRoom({ rid: this.room.rid + 1, ph: 'grid', t: Date.now(), ft: 0, grid, res: [] });
  }

  backToLobby() { if (this.isHost && this.room) this._setRoom({ ph: 'lobby', t: Date.now() }); }
  endRaceNow() { if (this.isHost && this.room && this.room.ph === 'go') this._setRoom({ ph: 'res', t: Date.now(), res: this._results() }); }

  _hostTick() {
    const R = this.room;
    if (!R) return;
    const now = Date.now();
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
    a.setTime({ hour: S.h, timeScale: 1 });
    a.setWeather(S.w);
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
    this.hold = false;
    this.race = { phase: 'idle', rid: this.race.rid };
    this.app.navi.cancel(true);
    this.setPresence({ s: null, rem: null });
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
    if (this.isHost && (this.hostT -= dt) <= 0) { this.hostT = 0.3; this._hostTick(); }
    const R = this.race;
    // Startaufstellung, sobald die Welt am Start geladen ist
    if (R.phase === 'grid' && !R.placed && a.started && !a.pending && !a.freeze) this._placeOnGrid();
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
    if ((R.phase === 'race' || R.phase === 'done') && R.set && R.set.col && a.started) {
      for (const h of this.remote.collide(a.car)) if (h.v > 1.5) { a.audio.event({ type: 'crash', v: h.v }); a.rig.shake = Math.max(a.rig.shake, h.v * 0.02); }
    }
    if ((this.uiT -= dt) <= 0) { this.uiT = 0.1; this.ui.hud(); }
  }

  _airTo() {
    const a = this.app, S = this.race.set;
    if (!S || !S.d) return 0;
    const f = a.world.fromLonLat(S.d[1], S.d[0]);
    return Math.hypot(a.car.x - f.x, a.car.z - f.z);
  }

  raceTime() { return this.race.phase === 'race' ? performance.now() - this.race.t0 : this.race.fin || 0; }
  hudMarkers() { return this.active ? this.remote.markers() : null; }
}
