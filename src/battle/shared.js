// Gemeinsamer Verkehr im Online-Modus: Autos, Lkw, Busse, Züge, Bahnschranken und Ampeltakt rechnet nur ein Rechner – der Gastgeber –,
// alle anderen zeigen genau diese Fahrzeuge an. Sind die Spieler weit verstreut, rechnet er rund um jeden mit (world.foci).
//
// Wer rechnet: der am frühesten beigetretene Spieler in derselben Gegend (gleicher Weltmaßstab, geo.js). Fällt er aus, übernimmt der Nächste
// und lässt die angezeigten Fahrzeuge einfach weiterfahren (gleiche Nummern, gleiche Orte); kommt er zurück, übernimmt er sie ebenso wieder.
// Eigene Zusammenstöße mit diesen Fahrzeugen meldet jeder dem Gastgeber, der sie dort bremsen lässt.
import { KIND, Writer, readSnap, packHits, readHits } from './wire.js';
import { lookOf } from '../traffic/mix.js';

const RATE = 8, SLOW_RATE = 5;                // Schnappschüsse je Sekunde (eigener Server bzw. claude.ai-Raum)
const VIEW = 1250, GROUP = 340;               // Umkreis der Fahrzeuge für einen Gast; so nah beieinander bekommen Gäste dieselbe Nachricht (m)
const FAST_MAX = 46000, SLOW_MAX = 2850;      // größte Nachricht (Bytes)
const FRESH = 1500, LOST = 3500, GONE = 1300; // ms: Sender gilt als da · Gastgeber gilt als weg · Fahrzeug ohne Nachricht verschwindet
const T2 = 2 * Math.PI, wrap = (a) => a - Math.round(a / T2) * T2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Shared {
  constructor(app, battle) {
    this.app = app; this.battle = battle; this.mode = 'off';   // off · wait (auf den Gastgeber warten) · sim (selbst rechnen und senden) · show (anzeigen)
    this.w = null; this._reset();
  }
  _reset() {
    this.cars = new Map(); this.trains = new Map(); this.heard = new Map(); this.src = null; this.since = 0; this.pickT = 0; this.sendT = 0; this.seq = 0; this.foci = [];
    this.off = []; this.play = 0; this.delay = 200; this.last = null; this.hits = []; this.hitT = 0; this.seen = performance.now(); this.built = false; this.tick = 0;
  }
  get on() { return this.mode !== 'off'; }

  // ------------------------------------------------------------ Wer rechnet?
  // Teilnehmer derselben Runde in derselben Gegend, der früheste zuerst
  _same() {
    const B = this.battle, band = this.app.world.band; return B.peers.filter(p => p.me || (p.p.rid === B.race.rid && p.p.b === band && Array.isArray(p.p.s))).sort((a, b) => (a.order - b.order) || (a.id < b.id ? -1 : 1));
  }
  _running() { const a = this.app, B = this.battle; return !!(B.active && B.link && B.race.phase !== 'idle' && a.started && !a.pending && !a.freeze && a.world.s); }

  _pick(now) {
    const S = this.same = this._same(), me = S.findIndex(p => p.me), rank = Math.max(0, me); this.rank = rank;
    for (const [id, h] of this.heard) if (now - h.t > 30000 || !S.some(p => p.id === id)) this.heard.delete(id);
    // Bester Sender: der früheste, von dem gerade Daten kommen
    let best = null; for (const p of S) if (!p.me) { const h = this.heard.get(p.id); if (h && now - h.t < FRESH) { best = p; break; } }
    const ahead = best && S.indexOf(best) < rank;
    if (this.mode === 'sim') { if (ahead) this._follow(best.id, now); return; }
    if (this.mode === 'show') {
      if (best && best.id !== this.src) { this._follow(best.id, now); return; }
      if (!best && now - this.seen > (S.some(p => p.id === this.src) ? LOST : 150) + rank * 700) { this._lead(now); return; }   // hat er den Raum verlassen, geht es sofort weiter
      // Ich bin der Früheste, aber ein anderer rechnet noch: übernehmen, sobald das Straßennetz um alle Mitspieler geladen ist
      if (best && !ahead && now - this.since > 1500 && (this.app.world.netOpen === 0 || !this.app.world.foci.length) && (this.lack < 4 || now - this.since > 15000)) this._lead(now);
      return;
    }
    if (best) { this._follow(best.id, now); return; }
    // Noch nichts gehört: kurz warten, dann rechnet der Früheste (die anderen erst, wenn er ausbleibt)
    if (S.length < 2 || now - this.since > (rank ? LOST + rank * 700 : 900)) this._lead(now);
  }

  _lead(now) {
    const a = this.app, T = a.traffic, R = a.transit, was = this.mode; this.mode = 'sim'; this.since = now; this.src = null; this.sent = false; T.puppets = R.puppets = null;
    if (was === 'show') this._adopt();
    this.cars.clear(); this.trains.clear();
  }
  _follow(id, now) {
    const a = this.app, T = a.traffic, R = a.transit, was = this.mode; this.mode = 'show'; this.src = id; this.since = now; this.seen = now; this.off.length = 0; this.fresh = true;
    if (was !== 'show') {
      this.old = new Map(T.vehicles.map(v => [v.id & 65535, v])); this.oldR = new Map(R.trains.map(t => [t.id & 65535, t])); T.vehicles = []; R.clear(); R.trains = []; this.cars.clear(); this.trains.clear();
      T.puppets = (dt) => this._showCars(dt); R.puppets = (dt) => this._showTrains(dt); if (!this.built) { this.built = true; T.build = Math.max(T.build, 14); }   // beim Einstieg mehrere Bauarten auf einmal
    }
  }

  // Runde zu Ende oder Welt wird neu geladen
  stop() {
    if (this.mode === 'off') return; const a = this.app, show = this.mode === 'show'; this.mode = 'off'; a.traffic.puppets = a.transit.puppets = null; a.traffic.others = []; a.transit.others = []; a.world.foci = [];
    if (show) { a.traffic.clear(); a.transit.clear(); } this._reset(); this.battle.setPresence({ b: null }); this.pub = null;
  }

  // ------------------------------------------------------------ je Bild, vor Verkehr und Bahn
  before(dt) {
    if (!this._running()) { this.stop(); return; }
    const a = this.app, W = a.world, now = performance.now(), gap = this.tick ? now - this.tick : 0; this.tick = now;
    // Stand dieser Rechner selbst kurz still (Laden, Fenster gewechselt), liegen die Nachrichten noch ungelesen bereit: Niemand ist deshalb weg
    if (gap > 700) { const g = gap - 100; this.seen += g; this.since += g; for (const h of this.heard.values()) h.t += g; for (const e of this.battle.remote.cars.values()) e.recv += g; }
    if (this.mode === 'off') { this._reset(); this.mode = 'wait'; this.since = now; a.traffic.puppets = a.transit.puppets = () => {}; a.traffic.vehicles = []; a.transit.clear(); }
    if (this.pub !== W.band) { this.pub = W.band; this.battle.setPresence({ b: W.band }); }
    if ((this.pickT -= dt) <= 0) { this.pickT = 0.2; this._pick(now); const L = this.battle.link; if (L.listen && this.same.length > 1) L.listen(); }   // claude.ai: Datenraum betreten
    // Mitspieler, um die herum gerechnet wird; auch der Nächste in der Reihe hält ihr Straßennetz bereit, damit er sofort übernehmen kann
    this.foci = this.mode === 'sim' || (this.mode === 'show' && this.rank < 2) ? this._others(now) : [];
    if (this.foci.length && !W.foci.length) W.netOpen = -1; W.foci = this.foci; a.traffic.others = a.transit.others = this.mode === 'sim' ? this.foci : [];
    if (this.mode === 'show') this._clock(dt, now);
  }
  // Autos der Mitspieler, auf jetzt vorausgeschätzt
  _others(now) {
    const s = this.app.world.s, out = []; for (const p of this.same || []) {
      if (p.me) continue; const e = this.battle.remote.cars.get(p.p.u), q = e && e.samples[e.samples.length - 1]; if (!q || now - e.recv > 4000) continue;
      const hx = Math.cos(q.th), hz = -Math.sin(q.th), k = q.v * Math.min(0.4, (now - e.recv) / 1000 + 0.05), old = this.foci.find(f => f.id === p.id) || {};
      out.push(Object.assign(old, { id: p.id, x: q.mx * s + hx * k, z: q.my * s + hz * k, y: q.y, hx, hz, speed: q.v, len: e.spec.dims.L, w: e.spec.dims.W }));
    } return out;
  }

  // je Bild, nach Verkehr und Bahn
  after(dt) {
    const now = performance.now(); if (this.mode === 'sim') this._send(dt, now); else if (this.mode === 'show') this._report(now);
  }

  // ------------------------------------------------------------ Gastgeber: senden
  _send(dt, now) {
    const fast = this.battle.link.fast; if ((this.sendT -= dt) > 0) return; this.sendT = Math.max(0, this.sendT + 1 / (fast ? RATE : SLOW_RATE));
    const F = this.foci; if (!F.length) return; if (!this.sent && this.app.world.netOpen !== 0 && now - this.since < 12000) return; this.sent = true;   // erst senden, wenn um alle herum gerechnet werden kann
    this.seq = (this.seq + 1) & 255; const groups = []; for (const f of F) { const g = groups.find(q => Math.hypot(q[0].x - f.x, q[0].z - f.z) < GROUP); if (g) g.push(f); else groups.push([f]); }
    if (!fast) { this.battle.link.cast(KIND.SNAP, this._snap(groups.map(g => g[0]), now, SLOW_MAX)); return; }
    const next = this.same.find(p => !p.me);   // der Nächste in der Reihe bekommt ab und zu auch die Fahrzeuge der anderen Gruppen, damit er sie notfalls übernehmen kann
    for (const g of groups) { const b = this._snap(g, now, FAST_MAX); if (next && this.seq % 5 === 0 && !g.some(f => f.id === next.id)) this.battle.link.send(KIND.SNAP, this._snap(g, now, FAST_MAX, true), next.id); if (groups.length === 1 && F.length === this.battle.peers.length - 1) this.battle.link.send(KIND.SNAP, b, null); else for (const f of g) this.battle.link.send(KIND.SNAP, b, f.id); }
  }
  // Schnappschuss für eine Gruppe von Gästen. Nahes jedes Mal, Entferntes reihum; reicht der Platz nicht, zählt die Entfernung.
  _snap(G, now, max, extra = false) {
    const a = this.app, T = a.traffic, R = a.transit, tight = max < 10000, W = !this.w || this.w.max !== max ? (this.w = new Writer(max)) : this.w, c = G[0], seq = this.seq;
    W.begin({ seq, t: now, phase: a.signals.t, x: c.x, y: c.y || 0, z: c.z, traffic: T.enabled, transit: R.enabled, extra });
    const near = (x, z) => { let d = Infinity; for (const g of G) d = Math.min(d, Math.hypot(x - g.x, z - g.z)); return d; }, L = [], Q = [];
    if (R.enabled) for (const t of R.trains) { const d = Math.max(0, near(t.headX, t.headZ) - t.len); if (d < 1400 && t.def && Math.hypot(t.headX - c.x, t.headZ - c.z) < 3000) Q.push([d, t]); } Q.sort((p, q) => p[0] - q[0]);
    if (T.enabled) for (const v of T.vehicles) { const d = near(v.x, v.z); if (d < VIEW && Math.hypot(v.x - c.x, v.z - c.z) < VIEW + GROUP && (extra || d < (tight ? 160 : 350) || (v.id + seq) % (tight ? 4 : 3) === 0)) L.push([d, v]); }
    if (tight) L.sort((p, q) => p[0] - q[0]); if (tight) Q.length = Math.min(Q.length, 9);
    const room = W.max; W.max -= Math.min(tight ? 760 : 14000, Q.length * (tight ? 85 : 260)) + 60; for (const q of L) if (!W.car(q[1])) break; W.max = room - 60;
    for (const [, t] of Q) { const all = Math.ceil(t.trail.length / 14) || 1, k = (seq + t.id) % 4, ok = tight ? (k ? W.train(t, 0, 3) : W.train(t, ((seq + t.id >> 2) % all) * 14, 15)) : W.train(t, 0, k ? 3 : 250); if (!ok) break; }
    W.max = room; for (const g of R.closed) if (near(g.x, g.z) < 1600) W.gate(g); return W.end();
  }

  // ------------------------------------------------------------ Empfang
  onData(kind, bytes, from) {
    if (this.mode === 'off') return; const p = this.battle.peers.find(q => q.id === from || q.p.u === from); if (!p || p.me || p.p.b !== this.app.world.band) return;
    if (kind === KIND.HITS) { if (this.mode === 'sim') this._onHits(p, readHits(bytes)); return; } if (kind !== KIND.SNAP) return;
    const S = readSnap(bytes), now = performance.now(); if (!S) return; const h = this.heard.get(p.id); if (h && ((S.t - h.s) | 0) < (S.extra ? -900 : 1) && now - h.t < 10000) return;   // verspätete Nachricht
    if (S.extra) { if (h && this.mode === 'show' && p.id === this.src && this.last && !this.fresh) this._store(S); return; }
    this.heard.set(p.id, { t: now, s: S.t }); if (this.mode !== 'show' || p.id !== this.src) this._pick(now); if (this.mode === 'show' && p.id === this.src) this._take(S, now);
  }

  // Uhr des Gastgebers: aus den schnellsten Nachrichten geschätzt, die Wiedergabe läuft etwas dahinter
  _take(S, now) {
    this.seen = now; const o = now - S.t; this.off.push(o); if (this.off.length > 40) this.off.shift(); const min = Math.min(...this.off), late = [...this.off].sort((a, b) => a - b)[Math.floor(this.off.length * 0.9)] - min;
    this.base = min; this.want = 1000 / (this.battle.link.fast ? RATE : SLOW_RATE) + 25 + clamp(late, 0, 350);
    if (this.fresh) {   // neuer Gastgeber mit anderer Uhr: bisherige Stände umrechnen, dann läuft alles ohne Sprung weiter
      this.fresh = false; const play = S.t - this.want * 0.8, d = play - this.play; for (const M of [this.cars, this.trains]) for (const c of M.values()) for (const q of c.S) q.t += d; this.play = play; this.delay = this.want;
    }
    this.last = S; this._store(S); this.old = this.oldR = null;
    // Bahnübergänge
    const R = this.app.transit; R.closed.length = 0; for (const c of R.crossings) { c.shut = S.gates.some(g => Math.abs(g.x - c.x) < 3 && Math.abs(g.z - c.z) < 3); if (c.shut) R.closed.push(c); }
  }
  // Stände der Fahrzeuge und Züge ablegen
  _store(S) {
    for (const q of S.cars) {
      const key = q.look.join(); let c = this.cars.get(q.id); if (c && c.key !== key) { this.cars.delete(q.id); c = null; }
      if (!c) { const K = lookOf(q.look); if (!K) continue; c = { id: q.id, key, K, v: null, S: [], ex: 0, ez: 0, ey: 0, eh: 0 }; this.cars.set(q.id, c); }
      q.t = S.t; if (c.S.length && c.S[c.S.length - 1].t >= S.t) continue; const p = c.S.length ? this._at(c, this.play) : null; c.S.push(q); if (c.S.length > 6) c.S.shift();
      if (p) { const n = this._at(c, this.play); c.ex += p.x - n.x; c.ez += p.z - n.z; c.ey += p.y - n.y; c.eh += wrap(p.th - n.th); if (Math.hypot(c.ex, c.ez) > 25) c.ex = c.ez = c.ey = c.eh = 0; }
      else if (this.old) { const v = this.old.get(q.id); if (v && v.look.join() === key && Math.hypot(v.parts[0].x - q.x, v.parts[0].z - q.z) < 20) { c.v = v; c.K.set = v.set; v.e = null; v.dead = false; v.push = (dx, dz) => this._hit(c, dx, dz); c.ex = v.parts[0].x - q.x; c.ez = v.parts[0].z - q.z; c.ey = v.parts[0].y - q.y; } }   // bisher selbst gerechnet: weich übernehmen
    }
    for (const q of S.trains) {
      let c = this.trains.get(q.id); if (c && (c.def.seed !== q.def.seed || c.def.la !== q.def.la || c.def.lo !== q.def.lo || c.def.kind !== q.def.kind || c.def.fl !== q.def.fl)) { this.trains.delete(q.id); c = null; }
      if (!c) { c = this._newTrain(q); if (!c) continue; this.trains.set(q.id, c); const o = this.oldR && this.oldR.get(q.id); if (o && o.def && o.def.seed === q.def.seed) for (let i = 0; i < o.trail.length; i++) c.P.set(Math.round(o.mark / o.step) - i, o.trail[i]); }
      if (c.S.length && c.S[c.S.length - 1].t >= S.t) continue; const p = c.S.length ? this._way(c, this.play) : null; q.t = S.t; c.S.push(q); if (c.S.length > 6) c.S.shift(); if (p !== null) { c.eD += p - this._way(c, this.play); if (Math.abs(c.eD) > 30) c.eD = 0; }
      q.trail.forEach((w, i) => c.P.set(q.first - i, w)); c.top = Math.max(c.top, q.mark);
      const low = Math.floor((q.D - c.t.len) / c.step) - 10; if (c.P.size > c.t.len / c.step + 30) for (const k of c.P.keys()) if (k < low) c.P.delete(k);
    }
  }
  _clock(dt, now) {
    if (!this.last) return; this.delay += clamp(this.want - this.delay, -80 * dt, 260 * dt); const want = now - this.base - this.delay, e = want - this.play - dt * 1000;
    if (Math.abs(e) > 900) this.play = want; else this.play += dt * 1000 + e * Math.min(1, dt * 3);
    const G = this.app.signals; if (G) G.t = this.last.phase + (this.play - this.last.t) / 1000 - dt;   // signals.update zählt dt dazu
  }

  // ------------------------------------------------------------ Fahrzeuge anzeigen
  // Lage zur Wiedergabezeit: zwischen zwei Ständen auf einer Kurve, danach kurz vorausgeschätzt
  _at(c, t) {
    const S = c.S, n = S.length, b = S[n - 1], o = this._o || (this._o = {}); let i = n - 1; while (i > 0 && S[i].t > t) i--; const a = S[i];
    if (i < n - 1 && t >= a.t) {
      const q = S[i + 1], D = (q.t - a.t) / 1000, u = (t - a.t) / (q.t - a.t), u2 = u * u, u3 = u2 * u, dth = wrap(q.th - a.th), chord = Math.hypot(q.x - a.x, q.z - a.z), k = Math.min(1, chord / Math.max(0.05, (a.v + q.v) / 2 * D)) * D, h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = 3 * u2 - 2 * u3, h3 = u3 - u2;
      o.x = h0 * a.x + h1 * Math.cos(a.th) * a.v * k + h2 * q.x + h3 * Math.cos(q.th) * q.v * k; o.z = h0 * a.z + h1 * Math.sin(a.th) * a.v * k + h2 * q.z + h3 * Math.sin(q.th) * q.v * k;
      o.y = a.y + (q.y - a.y) * u; o.th = a.th + dth * u; o.v = a.v + (q.v - a.v) * u; o.sl = a.sl + (q.sl - a.sl) * u; o.a = a; o.b = q; o.u = u; return o;
    }
    if (t <= a.t) { o.x = a.x; o.z = a.z; o.y = a.y; o.th = a.th; o.v = a.v; o.sl = a.sl; o.a = o.b = a; o.u = 0; return o; }
    const d = Math.min(0.9, (t - b.t) / 1000), p = n > 1 ? S[n - 2] : null, D = p ? (b.t - p.t) / 1000 : 0, acc = D > 0.05 ? clamp((b.v - p.v) / D, -8, 2.5) : 0, w = D > 0.05 && D < 0.6 ? wrap(b.th - p.th) / D : 0, te = acc < 0 ? Math.min(d, b.v / -acc) : d, s = b.v * te + acc * te * te / 2, th = b.th + w * d * 0.35;
    o.x = b.x + Math.cos(th) * s; o.z = b.z + Math.sin(th) * s; o.y = b.y + b.sl * s; o.th = b.th + w * d * 0.7; o.v = t - b.t > 900 ? 0 : Math.max(0, b.v + acc * te); o.sl = b.sl; o.a = o.b = b; o.u = 0; return o;
  }
  _showCars(dt) {
    const T = this.app.traffic, list = [], S = this.last, me = this.app.car, k = Math.exp(-dt * 5), t = this.play; if (!S || !S.traffic) { this.cars.clear(); T.vehicles = list; return; }
    let want = null, wd = Infinity, lack = 0;
    for (const [id, c] of this.cars) {
      const N = c.S[c.S.length - 1]; if (S.t - N.t > GONE) { this.cars.delete(id); continue; } const p = this._at(c, t); c.ex *= k; c.ez *= k; c.ey *= k; c.eh *= k;
      // Bauart: erst einmal eine vorhandene, dann nach Entfernung die richtige
      if (!c.K.set) {
        const X = T.sets.get(T._key(c.K.kind, c.K.q)); if (X) { c.K.set = X; if (!c.v || c.v.set !== X) this._dress(c, X); }
        else { lack++; const d = (p.x - me.x) * (p.x - me.x) + (p.z - me.z) * (p.z - me.z); if (d < wd) { wd = d; want = c; } if (!c.v) { const Y = T._anySet(c.K.kind); if (!Y) continue; this._dress(c, Y); } }
      }
      const v = c.v, P = v.type.parts, a = v.parts[0]; let x = p.x + c.ex, z = p.z + c.ez, y = p.y + c.ey, th = p.th + c.eh, sp = p.v;
      if (c.hit) {   // eigener Zusammenstoß: sofort wegstoßen und ausrollen, bis der Stand des Gastgebers ankommt
        const h = c.hit; h.t += dt; h.v = Math.max(0, h.v - 7 * dt); h.x += (Math.cos(h.th) * h.v + h.px) * dt; h.z += (Math.sin(h.th) * h.v + h.pz) * dt; h.px *= Math.exp(-dt * 6); h.pz *= Math.exp(-dt * 6);
        if (h.t > 0.7) { c.ex = h.x - p.x; c.ez = h.z - p.z; c.eh = wrap(h.th - p.th); if (Math.hypot(c.ex, c.ez) > 12) c.ex = c.ez = c.eh = 0; c.hit = null; } else { x = h.x; z = h.z; th = h.th; sp = h.v; }
      }
      a.x = x; a.y = y; a.z = z; a.hx = Math.cos(th); a.hz = Math.sin(th); a.sl = p.sl;
      for (let i = 1; i < P.length; i++) {
        const F = P[i - 1], f = v.parts[i - 1], q = v.parts[i], A = p.a.parts, B = p.b.parts, j = i * 2 - 2, wa = A[j] || 0, wb = B[j] || 0, ang = th + wa + wrap(wb - wa) * p.u, sl = (A[j + 1] || 0) + ((B[j + 1] || 0) - (A[j + 1] || 0)) * p.u, zA = P[i].zA;
        q.hx = Math.cos(ang); q.hz = Math.sin(ang); q.sl = sl; q.x = f.x - f.hx * F.zH + q.hx * zA; q.z = f.z - f.hz * F.zH + q.hz * zA; q.y = f.y - f.sl * F.zH + sl * zA;
      }
      T._ends(v); v.v = sp; v.a = N.brake || c.hit ? -2 : 0; v.sig = N.sig; v.crashed = N.crash || c.hit ? 1 : 0; v.blue = N.blue; v.drl = N.drl ? 0.45 : 0; v.dwell = N.dwell ? 1 : 0; v.nick = 0; list.push(v);
    }
    if (want) T._set(want.K.kind, want.K.q);   // bauen, sobald erlaubt
    this.lack = lack; T.vehicles = list;
  }
  _dress(c, set) {
    const T = this.app.traffic, K = c.K, t = set.type, P = t.parts[0], fo = P.zA - P.z0; c.v = {
      id: c.id, set, type: t, kind: K.kind, truck: K.kind !== 'car', bus: K.kind === 'bus', e: null, len: t.L, w: t.W, fo, back: t.L - fo, parts: t.parts.map(() => ({ x: 0, y: 0, z: 0, rx: 0, rz: 0, hx: 0, hz: 1, sl: 0 })), look: c.S[c.S.length - 1].look,
      color: T._color(K.q.color), color2: T._color(K.kind === 'bus' ? K.q.color : K.q.color2 || K.q.color), v: 0, a: 0, sig: 0, crashed: 0, dwell: 0, nick: 0, ph: (c.id * 0.37) % 1, drl: 0, blue: false, dead: false, push: null,
    };
    c.v.push = (dx, dz) => this._hit(c, dx, dz);
  }
  _hit(c, dx, dz) {
    const v = c.v, a = v.parts[0]; if (!c.hit) { c.hit = { t: 0, x: a.x, z: a.z, th: Math.atan2(a.hz, a.hx), v: v.v, px: dx, pz: dz }; this.hits.push({ train: false, id: c.id, dx, dz }); } else { c.hit.v = Math.min(c.hit.v, v.v); c.hit.px = clamp(c.hit.px + dx, -12, 12); c.hit.pz = clamp(c.hit.pz + dz, -12, 12); }
  }

  // ------------------------------------------------------------ Züge anzeigen
  _newTrain(q) {
    const R = this.app.transit; let D = null; try { D = R._draw(q.def); } catch (e) { return null; } const C = D && D.list && D.list.length ? R._cars(D.list) : null; if (!C) return null;
    const t = { id: q.id, model: D.model, kind: D.model.kind, cars: C.cars, len: C.len, segs: [], v: 0, hitT: 0, headX: 0, headZ: 0, dead: false, pseudo: { type: { name: 'zug' }, hx: 0, hz: 1, v: 0, crashed: 0, train: null } }; t.pseudo.train = t;
    return { id: q.id, def: q.def, step: q.step, t, S: [], P: new Map(), top: -1e9, eD: 0, hitT: 0 };
  }
  // Gefahrener Weg zur Wiedergabezeit
  _way(c, t) {
    const S = c.S, n = S.length, b = S[n - 1]; let i = n - 1; while (i > 0 && S[i].t > t) i--; const a = S[i];
    if (i < n - 1 && t >= a.t) { const q = S[i + 1], u = (t - a.t) / (q.t - a.t); c.v = a.v + (q.v - a.v) * u; return a.D + (q.D - a.D) * u; }
    if (t <= a.t) { c.v = a.v; return a.D; } const d = Math.min(1, (t - b.t) / 1000); c.v = b.v; return b.D + b.v * d;
  }
  // Punkt der Spur beim Weg D; false, wenn das Stück noch fehlt
  _spot(c, D, o) {
    const g = D / c.step, i = Math.floor(g), a = c.P.get(i), N = c.S[c.S.length - 1]; if (!a) { if (i > c.top) { const h = c.P.get(c.top); if (h) return this._head(c, h, c.top * c.step, N, D, o); } return false; }
    const b = c.P.get(i + 1); if (!b) return i >= c.top ? this._head(c, a, i * c.step, N, D, o) : false;
    const u = g - i; o.x = a.x + (b.x - a.x) * u; o.y = a.y + (b.y - a.y) * u; o.z = a.z + (b.z - a.z) * u; return this._dir(a, b, o);
  }
  _head(c, a, d0, N, D, o) {   // zwischen dem letzten Punkt der Spur und der Zugspitze bzw. etwas darüber hinaus
    const L = N.D - d0; if (L < 0.8) { const b = c.P.get(Math.round(d0 / c.step) - 1); if (!b) return false; const u = (D - d0) / c.step; o.x = a.x + (a.x - b.x) * u; o.y = a.y + (a.y - b.y) * u; o.z = a.z + (a.z - b.z) * u; return this._dir(b, a, o); }
    const u = (D - d0) / L; o.x = a.x + (N.x - a.x) * u; o.y = a.y + (N.y - a.y) * u; o.z = a.z + (N.z - a.z) * u; return this._dir(a, N, o);
  }
  _dir(a, b, o) { const x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1; o.tx = x / l; o.tz = z / l; return true; }
  _showTrains(dt) {
    const R = this.app.transit, list = [], S = this.last, A = R._smp, B = R._smp2, k = Math.exp(-dt * 4); if (!S || !S.transit) { this.trains.clear(); R.trains = list; return; }
    for (const [id, c] of this.trains) {
      const N = c.S[c.S.length - 1], t = c.t; if (S.t - N.t > GONE) { this.trains.delete(id); continue; } c.eD *= k; const D = this._way(c, this.play) + c.eD; let ok = this._spot(c, D, A) !== false; if (!ok) continue; t.headX = A.x; t.headY = A.y; t.headZ = A.z;
      for (const w of t.cars) { if (!(ok = this._spot(c, D - w.c + w.pv, A) && this._spot(c, D - w.c - w.pv, B))) break; R._bogies(w, A, B); } if (!ok) continue;   // Spur noch nicht vollständig
      t.v = c.v; const h = t.cars[0]; t.pseudo.hx = h.hx; t.pseudo.hz = h.hz; t.pseudo.v = t.v; list.push(t);
    }
    R.trains = list;
  }

  // Eigene Zusammenstöße gesammelt melden
  _report(now) {
    for (const c of this.trains.values()) if (c.t.hitT > 0) { c.t.hitT = 0; if (now - c.hitT > 700) { c.hitT = now; this.hits.push({ train: true, id: c.id, dx: 0, dz: 0 }); } }
    if (!this.hits.length || now - this.hitT < 60) return; this.hitT = now; const b = packHits(this.hits), L = this.battle.link; this.hits.length = 0; if (L.fast) L.send(KIND.HITS, b, this.src); else L.cast(KIND.HITS, b);
  }
  _onHits(p, L) {
    const f = this.foci.find(q => q.id === p.id); if (!f) return; const a = this.app;
    for (const h of L) {
      if (h.train) { const t = a.transit.trains.find(q => (q.id & 65535) === h.id); if (t && t.cars.some(c => Math.hypot(c.x - f.x, c.z - f.z) < 60)) t.hitT = 6; continue; }
      const v = a.traffic.vehicles.find(q => (q.id & 65535) === h.id); if (v && Math.hypot(v.x - f.x, v.z - f.z) < 60 + v.len) { v.crashed = 5; v.v = clamp(v.v + h.dx * v.hx + h.dz * v.hz, 0, 60); }
    }
  }

  // ------------------------------------------------------------ Angezeigte Fahrzeuge selbst weiterfahren lassen (neuer Gastgeber)
  _adopt() {
    const a = this.app, T = a.traffic, R = a.transit, out = []; let top = 0;
    for (const c of this.cars.values()) {
      const p = c.v; if (!p) continue; const A = p.parts[0], zA = p.type.parts[0].zA, x = A.x - A.hx * zA, z = A.z - A.hz * zA, r = this._edgeAt(a.world.roadTiles(), (t) => t.edges, x, z, A.y, A.hx, A.hz, 6, (e) => e.traffic); if (!r) continue;
      const { e, dir, s, lat } = r; let lane = 0, bd = 1e9; for (let i = 0; i < e.lanes; i++) { const d = Math.abs(T._laneOff(e, i) - lat); if (d < bd) { bd = d; lane = i; } } if (bd > 4) continue;
      const v = T._make(p.set, c.K.kind, c.K.q, e, dir, s, lane); v.id = c.id; top = Math.max(top, c.id); v.lat = lat; v.look = p.look; v.v = p.v; v.drl = p.drl; v.blue = p.blue; v.ph = p.ph; v.v0 = T._desired(e, v.truck, v.bus) * (v.blue ? 1.15 : 1); if (c.S[c.S.length - 1].crash) v.crashed = 3;
      T._pose(v, true); v.parts.forEach((q, i) => { const o = p.parts[i], K = v.type.parts[i]; if (!i) return; q.hx = o.hx; q.hz = o.hz; q.rx = o.x - o.hx * K.zB; q.rz = o.z - o.hz * K.zB; }); T._pose(v); T._extend(v); out.push(v);
    }
    T.vehicles = out; T.used(top);
    const trains = []; for (const c of this.trains.values()) {
      const p = c.t; if (!R.trains.includes(p)) continue; const h = p.cars[0], r = this._edgeAt(R.tiles.values(), (q) => q.edges, p.headX, p.headZ, p.headY, h.hx, h.hz, 4, (e) => !e.service); if (!r) continue;
      const t = R._makeTrain(p.model, r.e, r.s, r.dir, p.cars.map(q => ({ t: q.t, flip: q.flip })), c.def); if (!t) continue; const D = this._way(c, this.play) + c.eD; t.id = c.id; R._id = Math.max(R._id || 0, c.id); t.v = p.v;
      t.dist = D; t.mark = Math.floor(D / t.step) * t.step; t.trail = t.trail.map((q, i) => { const w = c.P.get(Math.floor(D / t.step) - i); return w || R._mark(t, D - t.mark + i * t.step); }); R._advance(t); R._pose(t); trains.push(t);
    }
    R.trains = trains; R._buildOcc();
  }
  // Nächste Kante unter einem Punkt in Fahrtrichtung (hx, hz): { e, dir, s (Weg in Fahrtrichtung), lat (Versatz nach rechts) }
  _edgeAt(tiles, edges, x, z, y, hx, hz, max, ok) {
    let best = null, bd = max; for (const t of tiles) {
      const q = t.tile || t; if (x < q.ox - 30 || x > q.ox + q.size + 30 || z < q.oz - 30 || z > q.oz + q.size + 30) continue;
      for (const e of edges(t)) {
        if (!ok(e)) continue; const p = e.pts; for (let i = 0; i < e.n - 1; i++) {
          const ax = p[i * 3], az = p[i * 3 + 2], dx = p[i * 3 + 3] - ax, dz = p[i * 3 + 5] - az, l2 = dx * dx + dz * dz; if (l2 < 1e-6) continue; const l = Math.sqrt(l2), u = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), d = Math.hypot(ax + dx * u - x, az + dz * u - z), c = (dx * hx + dz * hz) / l;
          if (d > max + e.width / 2 || Math.abs(c) < 0.8 || (e.oneway && Math.sign(c) !== e.oneway) || (e.rule && Math.sign(c) !== e.rule)) continue; if (Math.abs(p[i * 3 + 1] + (p[i * 3 + 4] - p[i * 3 + 1]) * u - y) > 2.5) continue;
          const q2 = Math.max(0, d - (e.width || 0) / 2) + (1 - Math.abs(c)) * 6 + d * 0.05; if (q2 < bd) { const dir = c > 0 ? 1 : -1, along = e.cum[i] + l * u, lat = (-(dz / l) * (x - ax - dx * u) + dx / l * (z - az - dz * u)) * dir; bd = q2; best = { e, dir, s: dir > 0 ? along : e.len - along, lat }; }
        }
      }
    } return best;
  }
}
