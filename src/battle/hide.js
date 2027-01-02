// Versteckspiel (Hide and Seek) in einem Online-Raum
//
// Ablauf: Drei zufällige Städte stehen zur Wahl, die Mehrheit der Stimmen entscheidet → alle starten in der Stadtmitte →
// der Sucher wird ausgelost → 5 Minuten verstecken (der Sucher sieht solange nichts) → suchen, bis alle gefunden sind.
//  • Verstecker dürfen auch während der Suche weiterfahren, aber nur im Spielgebiet (Kreis um die Stadtmitte).
//  • In jedem 5-Minuten-Abschnitt der Suche werden einmal, zu einem zufälligen Zeitpunkt, alle angezeigt: Verstecker rot, Sucher blau.
//  • Nach 30 Minuten Suche wird das Spielgebiet laufend kleiner, bis nur noch ein kleiner Kreis übrig ist.
//  • Gefunden ist, wem ein Sucher kurz ganz nahe kommt. Gefundene suchen auf Wunsch mit.
//
// Der Gastgeber entscheidet (Los, gefunden, Ende) und veröffentlicht den Stand im Raumzustand (hs). Uhrzeit, Zone und Anzeige
// rechnet jeder daraus selbst aus; dafür gilt die gemeinsame Raumuhr (battle.clock()).
import { cleanColor, cleanText } from './protocol.js';
import { drawCities } from './cities.js';
import { HideView } from './hideview.js';
import { lonLatToMerc, RAD } from '../shared/geo.js';
import { OFFLINE, inRegion } from '../offline.js';
import { escHtml } from './common.js';

// Zeiten in Sekunden: verstecken · Zone schrumpft ab · so lange · Abschnitt der Anzeige · Dauer der Anzeige
export const RULES = { hide: 300, zone: 1800, shrink: 1200, win: 300, show: 20 };
const DRAW = 6.5, KNOWN = 2, LOAD = 60;       // Auslosung (s), davon der Name schon sichtbar, höchstens auf Nachzügler warten
const R_END = 40, NEAR = 10, HOLD = 0.6;      // kleinste Zone (m) · so nah (m) und so lange (s) muss ein Sucher sein
const OUT_MAX = 60, OUT_SHOW = 15, EDGE = 8;  // außerhalb: nach 60 s gefunden, nach 15 s für alle sichtbar · Spielraum am Rand (m)
const AWAY = 20;                              // s ohne Verbindung: gilt als ausgestiegen
export const AREAS = [[1500, 'Klein (1,5 km um die Mitte)'], [3000, 'Mittel (3 km um die Mitte)'], [5000, 'Groß (5 km um die Mitte)']];
export const RED = '#ff3b30', BLUE = '#2f8dff', GREY = '#8e8e93';

const num = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const id = (x) => (typeof x === 'string' ? x.slice(0, 16) : '');
const ll = (a) => (Array.isArray(a) && isFinite(a[0]) && isFinite(a[1]) ? [num(a[0], -85, 85, 0), num(a[1], -180, 180, 0)] : null);
export const mmss = (s) => { const t = Math.max(0, Math.ceil(s)), h = Math.floor(t / 3600); return (h ? h + ':' + String(Math.floor(t / 60) % 60).padStart(2, '0') : Math.floor(t / 60)) + ':' + String(t % 60).padStart(2, '0'); };

// Städte zur Wahl und Spielregeln aus der Einrichtung (fremde Daten prüfen)
export function cleanCities(a) {
  return (Array.isArray(a) ? a : []).filter(x => Array.isArray(x) && ll([x[2], x[3]])).slice(0, 3).map(x => [cleanText(x[0], 40), cleanText(x[1], 30), ...ll([x[2], x[3]])]);
}
export function cleanHide(H) {
  if (!H || typeof H !== 'object') return null;
  const c = ll(H.c); if (!c) return null;
  const T = Array.isArray(H.T) ? H.T : [], D = [RULES.hide, RULES.zone, RULES.shrink, RULES.win, RULES.show];
  const rows = (a) => (Array.isArray(a) ? a : []).filter(Array.isArray).slice(0, 24);
  return {
    st: H.st ? 1 : 0, c, e: ll(H.e) || c, r: num(H.r, 200, 20000, 3000), sd: Math.round(num(H.sd, 0, 4294967295, 1)), T: D.map((d, i) => num(T[i], 1, 1e5, d)),
    t1: num(H.t1, 0, 1e14, 0), t2: num(H.t2, 0, 1e14, 0), te: num(H.te, 0, 1e14, 0), jo: H.jo === 0 ? 0 : 1, ns: Math.round(num(H.ns, 0, 8, 0)),
    pl: rows(H.pl).map(p => [id(p[0]), cleanText(p[1], 16) || 'Spieler', cleanColor(p[2])]),
    sk: (Array.isArray(H.sk) ? H.sk : []).filter(x => typeof x === 'string').slice(0, 24).map(id),
    fd: rows(H.fd).map(f => [id(f[0]), Math.round(num(f[1], 0, 1e6, 0)), id(f[2])]),
  };
}

// ---------------------------------------------------------------- Uhrzeit → Abschnitt, Spielgebiet, Anzeige (für alle gleich)
export const phaseOf = (H, now) => (!H.st ? 'load' : now < H.t1 ? 'draw' : now < H.t2 ? 'hide' : 'seek');
// Spielgebiet: Kreis um die Stadtmitte c; nach T[1] Sekunden Suche zieht er sich in T[2] Sekunden auf R_END m um den Punkt e zusammen
export function zoneOf(H, now) {
  const f = H.st ? clamp(((now - H.t2) / 1000 - H.T[1]) / H.T[2], 0, 1) : 0;
  return { lat: H.c[0] + (H.e[0] - H.c[0]) * f, lon: H.c[1] + (H.e[1] - H.c[1]) * f, r: H.r + (R_END - H.r) * f, f, start: H.T[1] - (now - H.t2) / 1000 };
}
const rnd = (sd, k) => { let a = (sd + Math.imul(k + 1, 0x9e3779b1)) | 0; a = Math.imul(a ^ (a >>> 15), a | 1); a ^= a + Math.imul(a ^ (a >>> 7), a | 61); return ((a ^ (a >>> 14)) >>> 0) / 4294967296; };
// Anzeige aller Spieler: je Abschnitt von T[3] Sekunden einmal für T[4] Sekunden an zufälliger Stelle
export function revealOf(H, now) {
  const t = (now - H.t2) / 1000; if (!H.st || t < 0) return { on: false, k: -1, left: 0, done: false, end: 0 };
  const W = H.T[3], S = Math.min(H.T[4], W), k = Math.floor(t / W), a = k * W + rnd(H.sd, k) * (W - S);
  return { on: t >= a && t < a + S, k, left: a + S - t, done: t >= a + S, end: (k + 1) * W - t };
}
// s Sucher · h Verstecker · f gefunden (sucht nicht mit) · z Zuschauer
export const roleOf = (H, u) => (H.sk.includes(u) ? 's' : H.fd.some(f => f[0] === u) ? 'f' : H.pl.some(p => p[0] === u) ? 'h' : 'z');
export const hidersOf = (H) => H.pl.filter(p => roleOf(H, p[0]) === 'h');

export class Hide {
  constructor(app, battle) {
    this.app = app; this.battle = battle; this.view = new HideView(app);
    this.near = new Map(); this.out = new Map(); this.gone = new Map(); this.void = new Map();   // Gastgeber: u → Sekunden
    this.outs = new Map(); this._reset();
  }
  _reset() { this.ph = ''; this.role = ''; this.nf = 0; this.k = -1; this.on = false; this.myOut = 0; this.outs.clear(); this.covered = false; this.beep = 0; this.zoned = false; this.marks = []; this.rev = null; this.zone = null; }

  get S() { const R = this.battle.room; return R && R.hs; }
  get running() { const B = this.battle; return B.active && B.race.phase === 'hide' && !!this.S; }
  // Rolle eines Spielers, wie sie schon bekannt sein darf (während der Auslosung noch geheim)
  roleFor(u, now = this.battle.clock()) { const H = this.S; return !H || !H.st || now < H.t1 - KNOWN * 1000 ? '' : roleOf(H, u); }

  // ------------------------------------------------------------ Lobby: Städte ziehen, abstimmen
  region() { const p = this.battle.peers.find(q => Array.isArray(q.p.off) && q.p.off.length === 4 && q.p.off.every(isFinite)); return OFFLINE ? OFFLINE.bbox : p ? { s: +p.p.off[0], w: +p.p.off[1], n: +p.p.off[2], e: +p.p.off[3] } : null; }
  draw() { const S = this.battle.room.set, old = (S.ci || []).map(c => c[0]); return drawCities(this.region(), old).map(c => [c.n, c.l, c.lat, c.lon]); }
  vote(name) { const B = this.battle, me = B.me(); B.setPresence({ vt: me && me.p.vt === name ? null : name }); B.ui.refresh(true); }
  votes() { const B = this.battle, S = B.room && B.room.set; return ((S && S.ci) || []).map(c => B.peers.filter(p => p.p.vt === c[0])); }

  start() {
    const B = this.battle; if (!B.isHost || !B.room || B.room.ph !== 'lobby') return;
    const S = B.room.set, V = this.votes().map(v => v.length); if (!S.ci || !S.ci.length) return;
    if (B.peers.length < 2) { this.app.toast('Zum Verstecken braucht es mindestens zwei Spieler'); return; }
    // meiste Stimmen, bei Gleichstand das Los
    const top = Math.max(...V), tie = S.ci.filter((c, i) => V[i] === top), c = tie[Math.floor(Math.random() * tie.length)], G = this.region(), now = B.clock();
    let r = S.r || 3000;
    if (G) { const k = 111320 * Math.cos(c[2] * RAD); r = Math.max(400, Math.min(r, (c[2] - G.s) * 111320, (G.n - c[2]) * 111320, (c[3] - G.w) * k, (G.e - c[3]) * k)); }
    this.near.clear(); this.out.clear(); this.gone.clear(); this.void.clear();
    const hs = {
      st: 0, c: [c[2], c[3]], e: [c[2], c[3]], r: Math.round(r), sd: Math.floor(Math.random() * 4294967295), T: [RULES.hide, RULES.zone, RULES.shrink, RULES.win, RULES.show], t1: 0, t2: 0, te: 0,
      jo: S.jo === 0 ? 0 : 1, ns: S.ns || 0, pl: this._entries(B.peers), sk: [], fd: [],
    };
    B.finCache.clear();
    B._setRoom({ rid: B.room.rid + 1, ph: 'hide', t: now, ft: 0, grid: [], res: [], meet: null, hs, set: { ...S, s: [c[2], c[3], 0], sn: c[0], road: 'any' } });
    this._target(B.room.rid, hs);
  }
  _entries(peers) { return [...peers].sort((a, b) => a.order - b.order).slice(0, 24).map(p => [p.p.u, cleanText(p.p.n, 16) || 'Spieler', cleanColor(p.p.c)]); }

  // Mitte der schrumpfenden Zone: ein zufälliger Punkt auf einer Straße; findet sich keiner, bleibt es die Stadtmitte
  async _target(rid, hs) {
    const B = this.battle, k = 111320, w = Math.random() * 2 * Math.PI, d = hs.r * (0.15 + 0.4 * Math.random()), lat = hs.c[0] + Math.cos(w) * d / k, lon = hs.c[1] + Math.sin(w) * d / (k * Math.cos(hs.c[0] * RAD));
    if (OFFLINE && !inRegion(lat, lon)) return;
    try {
      const r = await this.app.navi.probe({ lat: hs.c[0], lon: hs.c[1] }, { lat, lon }), e = r.end;
      const dist = Math.hypot((e.lat - hs.c[0]) * k, (e.lon - hs.c[1]) * k * Math.cos(hs.c[0] * RAD));
      if (B.isHost && B.room && B.room.rid === rid && B.room.ph === 'hide' && dist < hs.r * 0.8) B._setRoom({ hs: { ...B.room.hs, e: [e.lat, e.lon] } });
    } catch (e) { void e; }
  }

  // ------------------------------------------------------------ Gastgeber: Los, gefunden, Ende
  _pos(p, k) { const s = p.p.s; if (p.p.rid !== this.battle.room.rid || !Array.isArray(s) || ![0, 1, 2].every(i => isFinite(s[i]))) return null; return { x: +s[0] * k, z: +s[1] * k, y: +s[2] }; }
  _end(now) { this.battle._setRoom({ ph: 'res', t: now, res: [] }); }

  tick(dt, now) {
    const B = this.battle, R = B.room; let H = R.hs; if (!H) { B._setRoom({ ph: 'lobby', t: now }); return; }
    const here = new Map(B.peers.map(p => [p.p.u, p])), set = (part) => { H = { ...H, ...part }; B._setRoom({ hs: H }); }, sec = Math.max(0, (now - H.t2) / 1000);
    if (H.te) { if (now - H.te > 5000) this._end(now); return; }
    // Wer erst jetzt in den Raum kommt: versteckt sich noch mit oder sucht gleich mit
    const fresh = B.peers.filter(p => p.p.rid === R.rid && !H.pl.some(q => q[0] === p.p.u));
    if (fresh.length && H.pl.length < 24) {
      const late = H.st && now > H.t2 - 60000;
      if (!late || H.jo) set({ pl: [...H.pl, ...this._entries(fresh)].slice(0, 24), sk: late ? [...H.sk, ...fresh.map(p => p.p.u)] : H.sk });
    }
    // Wer länger weg ist, scheidet aus
    const lost = [];
    for (const [u] of H.pl) { const g = here.has(u) ? 0 : (this.gone.get(u) || 0) + dt; this.gone.set(u, g); if (g > AWAY) lost.push(u); }
    const present = H.pl.filter(p => here.has(p[0]) && here.get(p[0]).p.nt !== R.rid);
    if (!H.st) {
      const wait = (now - R.t) / 1000, ready = present.filter(p => here.get(p[0]).p.ld === R.rid);
      if (present.length < 2) { if (wait > AWAY) { this.app.toast('Zum Verstecken braucht es mindestens zwei Spieler'); B._setRoom({ ph: 'lobby', t: now }); } return; }
      if (ready.length === present.length || (wait > LOAD && ready.length > 1) || wait > LOAD * 2.5) this._drawSeekers(ready.length > 1 ? ready : present, now, set, lost);
      return;
    }
    const left = lost.filter(u => (roleOf(H, u) === 'h') || H.sk.includes(u));
    if (left.length) set({ sk: H.sk.filter(u => !left.includes(u)), fd: [...H.fd, ...left.filter(u => roleOf(H, u) === 'h').map(u => [u, Math.round(sec), 'x'])] });
    if (now < H.t1) return;
    let hiders = hidersOf(H).filter(p => here.has(p[0])), seekers = H.sk.filter(u => here.has(u));
    // Der letzte Sucher ist gegangen: neu auslosen, solange noch zwei Spieler da sind
    if (!H.sk.some(u => here.has(u) || (this.gone.get(u) || 0) <= AWAY)) {
      if (hiders.length < 2) { set({ te: now }); return; }
      const u = hiders[Math.floor(Math.random() * hiders.length)][0]; set({ sk: [...H.sk, u] }); this.near.clear(); return;
    }
    if (!hidersOf(H).length) { set({ te: now }); return; }
    if (now < H.t2) return;
    const k = Math.cos(H.c[0] * RAD), Z = zoneOf(H, now), m = lonLatToMerc(Z.lon, Z.lat), cx = m.x * k, cz = m.y * k, found = [];
    const S = seekers.map(u => [u, this._pos(here.get(u), k)]).filter(s => s[1]);
    for (const [u] of hiders) {
      const p = this._pos(here.get(u), k), v = p ? 0 : (this.void.get(u) || 0) + dt; this.void.set(u, v); if (!p) { if (v > 90) found.push([u, Math.round(sec), 'x']); continue; }   // nie in der Welt angekommen
      let best = null, bd = NEAR; for (const [q, s] of S) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < bd && Math.abs(s.y - p.y) < 4) { bd = d; best = q; } }
      const n = best ? (this.near.get(u) || 0) + dt : Math.max(0, (this.near.get(u) || 0) - dt * 0.5); this.near.set(u, n);
      const o = Math.hypot(p.x - cx, p.z - cz) > Z.r + EDGE ? (this.out.get(u) || 0) + dt : 0; this.out.set(u, o);
      if (best && n >= HOLD) found.push([u, Math.round(sec), best]); else if (o > OUT_MAX) found.push([u, Math.round(sec), 'z']);
    }
    if (found.length) set({ fd: [...H.fd, ...found], sk: H.jo ? [...H.sk, ...found.map(f => f[0])] : H.sk });
  }

  _drawSeekers(ready, now, set, lost) {
    const n = Math.min(ready.length - 1, this.S.ns || (ready.length > 10 ? 3 : ready.length > 5 ? 2 : 1)), pool = [...ready], sk = [];
    while (sk.length < n) sk.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0][0]);
    const out = (u) => { const q = this.battle.peerByU(u); return lost.includes(u) || (q && q.p.nt === this.battle.room.rid); }, t1 = now + DRAW * 1000;
    set({ st: 1, sk, pl: this.S.pl.filter(p => !out(p[0])), t1, t2: t1 + this.S.T[0] * 1000 });
  }

  // Wertung: wer sich am längsten versteckt hat, zuerst; danach die Sucher
  results() {
    const H = this.S; if (!H) return [];
    const row = ([u, n, c]) => { const f = H.fd.find(x => x[0] === u), by = f && H.pl.find(p => p[0] === f[2]), k = H.fd.filter(x => x[2] === u).length; return { u, n, c, me: u === this.battle.u, hid: !!f || roleOf(H, u) === 'h', t: f ? f[1] : null, by: f ? (f[2] === 'z' ? 'von der Zone' : f[2] === 'x' ? 'ausgestiegen' : by ? 'von ' + by[1] : '') : '', k }; };
    return H.pl.map(row).sort((a, b) => (b.hid - a.hid) || ((b.t ?? 1e9) - (a.t ?? 1e9)) || (b.k - a.k));
  }

  // ------------------------------------------------------------ Mitspieler: vorbereiten, anzeigen
  prepare(R) {
    const B = this.battle, a = this.app, S = R.set, H = R.hs; this.stop();
    if (!H || (OFFLINE && !inRegion(H.c[0], H.c[1]))) { B.race = { phase: 'idle', rid: R.rid }; B.setPresence({ nt: R.rid }); a.toast('Die Stadt liegt außerhalb deines Kartenausschnitts ' + (OFFLINE ? OFFLINE.name : '') + ' – du setzt diese Runde aus'); return; }
    B.race = { phase: 'hide', rid: R.rid, placed: false, off: { slot: B._slot() } };
    B._ndKey = ''; B.setPresence({ rid: R.rid, ld: null, fin: null, dnf: null, rem: null, s: null, dl: null, pl: null, nd: null, vt: null });
    a.setTime(S.h >= 24 ? { now: true } : { held: true, hour: (((S.h + (B.clock() - R.t) / 3.6e6) % 24) + 24) % 24, timeScale: 1 }); a.setWeather(S.w, true);
    a.traffic.enabled = !!S.tr; a.traffic.spawnTimer = 0; a.lightsMode = 'auto'; a.secret = 0; a.navi.cancel(true);
    B.ui.close(); B._pause(false);
    const Z = zoneOf(H, B.clock()), late = H.st && Z.f > 0; a.teleport({ name: S.sn, lat: late ? Z.lat : H.c[0], lon: late ? Z.lon : H.c[1], heading: 0, road: 'any' });
  }
  placed() { this.battle.setPresence({ ld: this.battle.race.rid }); }

  stop() { this.view.clear(); if (this.covered) this._cover(false); this.battle.ui.hideClear(); this._reset(); }

  _cover(on) {
    const B = this.battle; if (on === this.covered) return; this.covered = on;
    if (on) { if (this.app.menu.isOpen) this.app.menu.close(); B._pause(true); B.ui.open('hide'); }
    else { this.app.menu.closeMapIfOpen(); if (B.ui.isOpen && B.ui.view === 'hide') B.ui.close(); B._pause(false); }
    B.ui.cover(on);
  }

  _sound(k) { const A = this.app.audio; if (A.ctx && !A.muted) A.event({ type: 'signal', k }); }
  name(u) { const H = this.S, p = H && H.pl.find(q => q[0] === u); return p ? p[1] : '?'; }

  update(dt) {
    const B = this.battle, a = this.app, ui = B.ui, H = this.S;
    if (!this.running) { if (this.ph) this.stop(); return; }
    if (H.te && this.ph === 'end') return;
    const now = B.clock(), me = B.u, ph = H.te ? 'end' : phaseOf(H, now), role = this.roleFor(me, now), sec = (now - H.t2) / 1000;
    this.now = now; B.hold = B.race.placed && (ph === 'load' || ph === 'draw' || (ph === 'hide' && role === 's'));
    // Auslosung: Die Namen laufen durch und bleiben beim Sucher stehen
    if (ph === 'draw') {
      const t = DRAW - (H.t1 - now) / 1000, T = DRAW - KNOWN, N = H.pl.length, hit = H.sk.map(u => H.pl.findIndex(p => p[0] === u)), K = 22 + hit[0], f = clamp(t / T, 0, 1), i = Math.floor(K * (1 - (1 - f) ** 2.4) + 1e-6);
      if (f < 1) { const q = H.pl[(((i - K + hit[0]) % N) + N) % N]; ui.lot(q[1], q[2], false); if (i !== this.beep) { this.beep = i; this._sound('tick'); } }
      else if (this.beep !== -1) { this.beep = -1; ui.lot(H.sk.map(u => this.name(u)).join(' & '), BLUE, true, H.sk.includes(me) ? (H.sk.length > 1 ? 'Ihr sucht!' : 'Du suchst!') : H.sk.length > 1 ? 'suchen!' : 'sucht!'); this._sound('go'); }
    }
    if (ph !== this.ph) {
      const was = this.ph; this.ph = ph; if (ph !== 'draw') ui.lot(null);
      if (ph === 'hide' && role === 'h') { ui.announce('VERSTECK DICH!', `Du hast ${mmss(H.T[0])} Minuten`, RED); this._sound('go'); }
      if (ph === 'seek') { if (was) { ui.announce(role === 's' ? 'SUCHE LÄUFT!' : 'DU WIRST GESUCHT!', role === 's' ? `Finde alle ${hidersOf(H).length} Verstecker` : role === 'h' ? 'Du darfst weiterfahren – bleib im Spielgebiet' : '', role === 's' ? BLUE : RED); this._sound('go'); } }
      if (ph === 'end') { ui.announce('ALLE GEFUNDEN!', 'Die Runde ist zu Ende', '#ffd60a', 4500); this._sound('go'); }
    }
    this._cover(ph === 'hide' && role === 's');
    if (ph === 'hide' && H.t2 - now < 10000) { const n = Math.ceil((H.t2 - now) / 1000); if (n !== this.beep) { this.beep = n; this._sound('tick'); if (role !== 's') ui.countdown(String(n)); } } else if (this.beep > 0 && ph === 'seek') { this.beep = 0; ui.countdown(null); }
    // Gefunden-Meldungen
    if (H.fd.length !== this.nf || role !== this.role) {
      for (const f of H.fd.slice(this.role ? this.nf : H.fd.length)) {
        const rest = hidersOf(H).length, tail = rest ? ` – noch ${rest} versteckt` : '';
        if (f[0] === me) { ui.announce(f[2] === 'z' ? 'AUS!' : 'GEFUNDEN!', (f[2] === 'z' ? 'Du warst zu lange außerhalb des Spielgebiets' : `von ${this.name(f[2])} nach ${mmss(f[1])}`) + (H.jo && rest ? ' · du suchst jetzt mit' : ''), BLUE); this._sound('found'); }
        else if (f[2] === 'x') a.toast(`${escHtml(this.name(f[0]))} ist ausgestiegen${tail}`, 5000);
        else { a.toast(f[2] === 'z' ? `Die Zone hat <b>${escHtml(this.name(f[0]))}</b> erwischt${tail}` : `🔎 <b>${escHtml(this.name(f[2]))}</b> hat <b>${escHtml(this.name(f[0]))}</b> gefunden${tail}`, 6000); this._sound('found'); }
      }
      if (this.role === 'h' && role === 's' && !H.fd.some(f => f[0] === me)) { ui.announce('DU SUCHST JETZT!', 'Der Sucher ist ausgestiegen, das Los fiel auf dich', BLUE); this._sound('go'); }
      this.nf = H.fd.length; this.role = role;
    }
    if (!a.started || a.pending) { this.view.clear(); return; }
    // Spielgebiet
    const Z = zoneOf(H, now), W = a.world, c = W.fromLonLat(Z.lon, Z.lat), z = this.zone = { x: c.x, z: c.z, r: Z.r, f: Z.f, lat: Z.lat, lon: Z.lon };
    if (Z.f > 0 && !this.zoned) { this.zoned = true; ui.announce('DIE ZONE SCHRUMPFT!', 'Ab jetzt wird das Spielgebiet laufend kleiner', '#bf5af2'); this._sound('zone'); }
    const isOut = (x, y) => Math.hypot(x - z.x, y - z.z) > z.r + EDGE;
    this.view.zone(z);
    this.myOut = isOut(a.car.x, a.car.z) ? this.myOut + dt : 0;
    if (ph === 'seek' && role === 'h' && this.myOut > 0) ui.warn(`⚠ Zurück ins Spielgebiet! ${mmss(OUT_MAX - this.myOut)}`); else if (role && this.myOut > 1) ui.warn('⚠ Du bist außerhalb des Spielgebiets'); else ui.warn(null);
    // Anzeige: Verstecker rot, Sucher blau
    const V = this.rev = ph === 'seek' ? revealOf(H, now) : { on: false };
    if (V.on && !this.on) { ui.announce('📡 ALLE SICHTBAR!', 'Verstecker rot · Sucher blau', role === 'h' ? RED : BLUE, 2600); this._sound('radar'); }
    this.on = V.on;
    const marks = []; for (const [u, e] of B.remote.cars) {
      if (!e.pose) { this.outs.delete(u); continue; } const r = this.roleFor(u, now); if (!r) continue;
      const o = r === 'h' && isOut(e.pose.x, e.pose.z) ? (this.outs.get(u) || 0) + dt : 0; this.outs.set(u, o);
      if (this.sees(u, r, role, ph, o)) marks.push({ u, x: e.pose.x, y: e.pose.y, z: e.pose.z, th: e.pose.th, c: r === 's' ? BLUE : r === 'h' ? RED : GREY, n: e.name, far: (r === 's' || r === 'h') && (V.on || o > OUT_SHOW) });
    }
    this.marks = marks; this.view.beacons(marks.filter(m => m.far)); this.view.update(dt);
  }

  // Darf ich diesen Spieler auf Karte, Minikarte und als Namensschild sehen? Sucher sehen einander immer, alle anderen nur bei der Anzeige;
  // wer länger außerhalb des Spielgebiets ist, wird ebenfalls sichtbar. Gefundene, die nicht mitsuchen, sehen alles.
  sees(u, r, mine, ph, out) { return (this.rev && this.rev.on) || (r === 's' && mine === 's') || (mine === 'f' || mine === 'z') || r === 'f' || (ph === 'seek' && out > OUT_SHOW); }
  get color() { const r = this.roleFor(this.battle.u); return r === 's' ? BLUE : r === 'h' ? RED : r ? GREY : null; }   // eigene Farbe auf dem Stadtplan
  mark(u) { return this.running && this.marks ? this.marks.find(m => m.u === u) : null; }

  // Stand als Zeilen (Anzeige im Spiel, Esc-Menü)
  rows() {
    const H = this.S; if (!H) return []; const now = this.battle.clock(), here = new Set(this.battle.peers.map(p => p.p.u));
    return H.pl.map(([u, n, c]) => { const r = this.roleFor(u, now), f = H.fd.find(x => x[0] === u); return { u, n, c, me: u === this.battle.u, r, dot: !r ? c : r === 's' ? BLUE : r === 'h' ? RED : GREY, t: f ? f[1] : null, x: f && f[2] === 'x', gone: !here.has(u) }; }).sort((a, b) => 'shfz'.indexOf(a.r) - 'shfz'.indexOf(b.r));
  }
  // Kopfzeilen der Anzeige: [groß, klein]
  lines() {
    const H = this.S, now = this.battle.clock(), ph = phaseOf(H, now), role = this.roleFor(this.battle.u, now), n = hidersOf(H).length, V = revealOf(H, now), Z = zoneOf(H, now);
    if (ph === 'load') return ['🙈 Verstecken', this.battle.race.placed ? 'Warte auf alle Spieler …' : 'Lade die Stadt …'];
    if (ph === 'draw') return ['🎲 Auslosung', 'Wer sucht?'];
    if (ph === 'hide') return ['🙈 ' + mmss((H.t2 - now) / 1000), role === 'h' ? 'Versteck dich!' : role === 's' ? 'Augen zu!' : 'Verstecken läuft'];
    const zone = Z.f >= 1 ? `Zone: ${Math.round(Z.r)} m` : Z.f > 0 ? `Zone schrumpft: ${Math.round(Z.r)} m` : `Zone schrumpft in ${mmss(Z.start)}`;
    return ['🔎 ' + mmss((now - H.t2) / 1000), `${role === 's' ? 'Du suchst' : role === 'h' ? 'Du bist versteckt' : 'Du schaust zu'} · noch ${n} versteckt\n📡 ${V.on ? `Anzeige läuft: ${Math.ceil(V.left)} s` : V.done ? `nächste Anzeige frühestens in ${mmss(V.end)}` : 'Anzeige jederzeit möglich'}\n⭕ ${zone}`];
  }
}
