// Polizei im realistischen Modus: Streifenwagen mit Blaulicht fahren über das Straßennetz zum Spieler und folgen dann genau
// seiner Spur (deshalb nie durch Häuser). Wer anhält, bekommt die Rechnung; wer lange genug außer Sicht bleibt, ist entkommen.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = (a) => a - Math.round(a / 6.283185) * 6.283185;
const TOP = [0, 64, 72, 80], CARS = [0, 1, 2, 4], LOSE = [0, 20, 30, 42];   // je Stufe: Höchsttempo (m/s), Wagen, Sekunden außer Sicht bis zum Entkommen
const SIDE = [0, -2.2, 2.2, -3.5, 3.5];

// Fahrspur als Punktfolge mit Weglänge; vorn wird angehängt, hinten abgeschnitten
export class Path {
  constructor(pts) { this.X = []; this.Y = []; this.Z = []; this.C = []; this.i = 0; this.hx = 0; this.hz = 1; for (const p of pts) this.add(p[0], p[1], p[2]); }
  get end() { return this.C[this.C.length - 1]; }
  add(x, y, z) { const n = this.X.length; if (n) { const d = Math.hypot(x - this.X[n - 1], z - this.Z[n - 1]); if (d < 0.05) return; this.hx = (x - this.X[n - 1]) / d; this.hz = (z - this.Z[n - 1]) / d; this.C.push(this.C[n - 1] + d); } else this.C.push(0); this.X.push(x); this.Y.push(y); this.Z.push(z); }
  // Punkt und Richtung bei s; hinter dem Ende geradeaus weiter
  at(s, o = {}) {
    const C = this.C, n = C.length; if (n < 2 || s >= C[n - 1]) { const d = n < 2 ? 0 : s - C[n - 1]; o.x = this.X[n - 1] + this.hx * d; o.z = this.Z[n - 1] + this.hz * d; o.y = this.Y[n - 1]; o.tx = this.hx; o.tz = this.hz; return o; }
    let i = this.i; while (i > 0 && C[i] > s) i--; while (i < n - 2 && C[i + 1] <= s) i++; this.i = i; const l = C[i + 1] - C[i], t = (s - C[i]) / l, dx = this.X[i + 1] - this.X[i], dz = this.Z[i + 1] - this.Z[i];
    o.x = this.X[i] + dx * t; o.z = this.Z[i] + dz * t; o.y = this.Y[i] + (this.Y[i + 1] - this.Y[i]) * t; o.tx = dx / l; o.tz = dz / l; return o;
  }
  // geglättete Richtung um s (über w Meter)
  dir(s, w = 5) { const a = this.at(s - w / 2, this._a || (this._a = {})), ax = a.x, az = a.z, b = this.at(s + w / 2, this._b || (this._b = {})); return Math.atan2(-(b.z - az), b.x - ax); }
  // höchstes Tempo, mit dem alle Kurven voraus zu schaffen sind (grip: Querbeschleunigung, brk: Bremsen)
  limit(s, v, grip = 8.5, brk = 7) {
    let m = 99, p = this.dir(s); const reach = 12 + v * v / (2 * brk); for (let d = 5; d <= reach; d += 5 + d * 0.06) { const q = this.dir(s + d), k = Math.abs(wrap(q - p)) / (5 + (d - 5) * 0.06); p = q; if (k > 0.004) { const c = Math.sqrt(grip / k); m = Math.min(m, Math.sqrt(c * c + 2 * brk * Math.max(0, d - 6))); } } return m;
  }
  // Kommt die Strecke weiter vorn wieder nah an (x, z) vorbei? Dann dort weiterfahren (Spieler hat gewendet)
  skip(s, x, z, r = 7) { const C = this.C; let b = -1; for (let i = C.length - 1; i > 0 && C[i] > s + 25; i -= 2) if (Math.hypot(this.X[i] - x, this.Z[i] - z) < r) { b = C[i]; break; } return b; }
  trim(s) { const C = this.C; if (C.length < 260 || C[120] > s - 40) return; for (const k of ['X', 'Y', 'Z', 'C']) this[k].splice(0, 120); this.i = Math.max(0, this.i - 120); }
}
// Ecken abrunden (Chaikin)
export function soften(P, n = 2) { for (let q = 0; q < n && P.length > 2; q++) { const o = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25, a[2] * 0.75 + b[2] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75, a[2] * 0.25 + b[2] * 0.75]); } o.push(P[P.length - 1]); P = o; } return P; }

export class Police {
  constructor(real) { this.real = real; this.app = real.app; this.cars = []; this.active = false; this.reset(); }

  reset() { this.active = false; this.lvl = 0; this.t = 0; this.seenT = 0; this.away = 0; this.stopT = 0; this.spawnT = 0; this.flee = 0; this.near = Infinity; }
  // Alles weg (Teleport, neue Region, Modus aus)
  clear() { this.reset(); this.cars.length = 0; this._sync(); this.app.audio.siren(0); }
  _sync() { const E = this.app.traffic.extra; E.length = 0; for (const c of this.cars) E.push(c.v); }
  get lose() { return LOSE[this.lvl] || LOSE[1]; }
  get chasing() { return this.cars.filter(c => c.mode === 'chase'); }

  start() {
    if (this.active) return; this.reset(); this.active = true; this.lvl = 1; this.spawnT = 0; const w = this.witness();
    if (w && !this.app.traffic.puppets && this._spawn(w)) w.dead = true; this.app.toast('🚨 Polizei! Halte an – oder versuche zu entkommen', 5000); this.app.audio.event({ type: 'signal', k: 'alarm' });
  }

  // Streifenwagen aus dem normalen Verkehr, der den Spieler gerade sieht
  witness() { const c = this.app.car; let b = null, bd = 110; for (const v of this.app.traffic.vehicles) { const n = v.set && v.set.name; if (n !== 'polizei' && n !== 'police') continue; const d = Math.hypot(v.x - c.x, v.z - c.z); if (d < bd) { bd = d; b = v; } } return b; }

  // Strecke auf dem Straßennetz rückwärts vom Spieler aus suchen: Startpunkt min … max Meter entfernt (want: von genau dieser Kante)
  _search(min, max, want) {
    const W = this.app.world, P = this.P, T = this.app.traffic, ok = (e) => e.traffic > 0 || e.rank >= 5, n = W.nearestRoad(P.x, P.z, 160, ok); if (!n) return null;
    const e0 = n.e, s0 = n.along, q = e0.sample(s0, {}), fwd = P.hx * q.tx + P.hz * q.tz >= 0 ? 1 : -1, open = [], best = new Map(), hits = [], o = {};
    const push = (node, cost, len, seg, next) => { if (!node || len > max) return; const b = best.get(node); if (b && b.cost <= cost) return; const r = { node, cost, len, seg, next, done: false }; best.set(node, r); open.push(r); };
    // entgegen der Fahrtrichtung des Spielers ist teurer: von hinten kommen sieht natürlicher aus
    const tryAt = (e, dir, p, len, next) => {
      const g = e.sample(dir > 0 ? p : e.len - p, o), dx = g.x - P.x, dz = g.z - P.z, d = Math.hypot(dx, dz), front = dx * P.hx + dz * P.hz > 0.25 * d; if (!want && (d < min * 0.5 || (front && d < 230))) return;
      hits.push({ e, dir, p, len, next, w: (front ? 0 : 2) + e.rank * 0.15 + Math.random() });
    };
    push(e0.nodeA, s0 + (fwd > 0 ? 0 : 300), s0, { e: e0, dir: 1, p0: 0, p1: s0 }, null); push(e0.nodeB, e0.len - s0 + (fwd > 0 ? 300 : 0), e0.len - s0, { e: e0, dir: -1, p0: 0, p1: e0.len - s0 }, null);
    if (want && want.e === e0) { const p = want.dir > 0 ? want.s : e0.len - want.s, t = want.dir > 0 ? s0 : e0.len - s0; if (t - p > 8) return this._line([{ e: e0, dir: want.dir, p0: p, p1: t }]); }
    for (let i = 0; i < 900 && open.length && hits.length < 14; i++) {
      let k = 0; for (let j = 1; j < open.length; j++) if (open[j].cost < open[k].cost) k = j; const r = open.splice(k, 1)[0]; if (r.done) continue; r.done = true;
      for (const l of r.node.links) {
        const e = l.e, dir = l.atStart ? -1 : 1; if (e === r.seg.e || !ok(e) || (e.oneway && e.oneway !== dir) || e.dead) continue; const len = r.len + e.len;
        if (want) { if (e === want.e && dir === want.dir) { hits.length = 0; hits.push({ e, dir, p: dir > 0 ? want.s : e.len - want.s, len, next: r, w: 1 }); i = 1e9; break; } } else if (len > min) { const D = clamp(min + Math.random() * (max - min), Math.max(min, r.len), Math.min(max, len)); tryAt(e, dir, len - D, D, r); }
        push(l.atStart ? e.nodeB : e.nodeA, r.cost + e.len, len, { e, dir, p0: 0, p1: e.len }, r);
      }
    }
    if (!hits.length) return null; hits.sort((a, b) => b.w - a.w); const h = hits[0], segs = [{ e: h.e, dir: h.dir, p0: clamp(h.p, 0, h.e.len - 1), p1: h.e.len }]; for (let r = h.next; r; r = r.next) segs.push(r.seg); void T; return this._line(segs);
  }
  // Teilstücke → Punktfolge auf der rechten (bzw. linken) Spur, Ecken gerundet
  _line(segs) {
    const T = this.app.traffic, out = [], o = {}; segs.forEach((g, i) => {
      const e = g.e, L = e.len, cut = Math.min(7, L * 0.3), a = g.p0 + (i ? cut : 0), b = g.p1 - (i < segs.length - 1 ? cut : 0), lat = T._laneOff(e, 0) * g.dir, n = Math.max(1, Math.ceil((b - a) / 5)); if (b <= a) return;
      for (let k = 0; k <= n; k++) { const p = a + (b - a) * k / n, q = e.sample(g.dir > 0 ? p : L - p, o); out.push([q.x + q.rx * lat, q.y, q.z + q.rz * lat]); }
    });
    return out.length > 1 ? { pts: soften(out), e: segs[0].e, dir: segs[0].dir, s: segs[0].dir > 0 ? segs[0].p0 : segs[0].e.len - segs[0].p0 } : null;
  }

  _type() { const c = this.app.car, t = this.app.world.tileAt(c.x, c.z), name = t && t.land === 'us' ? 'police' : 'polizei'; return { name, color: name === 'police' ? '#101112' : '#cfd2d5' }; }
  // Das Modell der Streife gleich nach dem Einschalten bauen, sonst ruckelt es genau dann, wenn die Verfolgung beginnt
  prepare() { const q = this._type(); if (this.ready !== q.name && this.app.traffic._set('car', q)) this.ready = q.name; }

  _spawn(want) {
    const a = this.app, T = a.traffic, P = this.P, q = this._type(), set = want ? want.set : T._set('car', q); if (!set) return false; const fast = this.real.fastRoad, L = this._search(fast ? 260 : 170, fast ? 620 : 420, want); if (!L) return false;
    const v = T._make(set, 'car', q, L.e, L.dir, L.s, 0); v.chase = true; v.blue = true; v.drl = 0.9; const path = new Path(L.pts); path.add(P.x, a.car.y, P.z); const vp = Math.abs(a.car.u); v.v = want ? want.v : clamp(vp * 0.8, 14, 45);
    const c = { v, path, s: 1.5, lat: 0, latT: 0, th: path.dir(4), mode: 'chase', tick: Math.random() * 0.1, far: 0, skipT: 0, role: '', free: 99, d: 999 }; this.cars.push(c); this._pose(c, 0); this._sync(); return true;
  }

  // Abziehen: der Straße nach weiterfahren und verschwinden, sobald niemand hinsieht
  _leave(c, slow) {
    const W = this.app.world, v = c.v, n = W.nearestRoad(v.x, v.z, 25, e => e.traffic > 0 || e.rank >= 5); c.mode = 'leave'; c.role = ''; v.blue = false; c.age = 0; c.vt = slow ? 9 : 15; if (!n) return;
    let e = n.e, q = e.sample(n.along, {}), dir = q.tx * v.hx + q.tz * v.hz >= 0 ? 1 : -1, left = 420; if (e.oneway && e.oneway !== dir) dir = e.oneway; const segs = [{ e, dir, p0: dir > 0 ? n.along : e.len - n.along, p1: e.len }]; left -= e.len - segs[0].p0;
    while (left > 0 && segs.length < 14) { const X = W.graph.exits(e, dir > 0).filter(x => x.e.traffic > 0 && x.e !== e); if (!X.length) break; const d = e.sample(dir > 0 ? e.len : 0, {}), ax = d.tx * dir, az = d.tz * dir; let b = null, bc = -2; for (const x of X) { const f = x.e.sample(x.dir > 0 ? 0 : x.e.len, q), k = (f.tx * ax + f.tz * az) * x.dir + x.e.rank * 0.03; if (k > bc) { bc = k; b = x; } } if (!b || bc < -0.4) break; e = b.e; dir = b.dir; segs.push({ e, dir, p0: 0, p1: e.len }); left -= e.len; }
    const L = this._line(segs); if (!L) return; const p = new Path([[v.fx, v.y, v.fz]]); for (const x of L.pts) if ((x[0] - v.fx) * v.hx + (x[2] - v.fz) * v.hz > 4 || p.X.length > 1) p.add(x[0], x[1], x[2]); if (p.X.length > 2) { c.path = p; c.s = 0.1; c.lat = c.latT = 0; }
  }

  // Ende der Verfolgung: caught = angehalten, sonst entkommen
  finish(caught) {
    const R = this.real, flee = this.flee; this.reset(); this.app.audio.siren(0);
    for (const c of this.cars) if (c.mode === 'chase') { if (caught) { c.mode = 'halt'; c.role = ''; c.v.v = 0; } else this._leave(c); }
    if (caught) R.caught(flee); else R.escaped();
  }
  // Nach der Kontrolle fahren die Streifenwagen weiter
  release() { for (const c of this.cars) if (c.mode === 'halt') this._leave(c, true); }

  update(dt) {
    const a = this.app, car = a.car, vp = Math.abs(car.u); this.P = a._playerBox(); const P = this.P; if (this.active) this._pursuit(dt, vp);
    let siren = null; for (const c of this.cars) {
      if (c.mode === 'chase') { const p = c.path, n = p.X.length - 1; if (Math.hypot(P.x - p.X[n], P.z - p.Z[n]) > 2) p.add(P.x, car.y, P.z); p.trim(c.s); if (!siren || c.d < siren.d) siren = c; }
      this._drive(c, dt, vp);
    }
    const n = this.cars.length; if (n) this.cars = this.cars.filter(c => !c.gone); if (n !== this.cars.length || a.traffic.extra.length !== this.cars.length) this._sync();
    if (siren) { const v = siren.v, dx = P.x - v.x, dz = P.z - v.z, d = Math.hypot(dx, dz) || 1, close = ((v.hx * v.v - car.vx) * dx + (v.hz * v.v - car.vz) * dz) / d; a.audio.siren(Math.pow(clamp(1 - d / 480, 0, 1), 2), 1 + clamp(close, -60, 60) / 340); } else if (n) a.audio.siren(0);
  }

  _pursuit(dt, vp) {
    const P = this.P, C = this.chasing, see = this.real.fastRoad ? 330 : 190; let near = Infinity; for (const c of C) { c.d = Math.hypot(c.v.x - P.x, c.v.z - P.z); near = Math.min(near, c.d); }
    this.near = near; this.t += dt; this.spawnT -= dt; const seen = near < see || (this.witT = (this.witT || 0) - dt, this.witT <= 0 && (this.witT = 0.4, this.wit = !!this.witness()), this.wit);
    if (seen) { this.away = 0; this.seenT += dt; if (near < 70) this.flee += dt; } else this.away += dt * (this.real.watch.rate > 8 ? 0.6 : 1);
    this.lvl = this.seenT > 80 ? 3 : this.seenT > 28 ? 2 : 1;
    // Verstärkung kommt nur, solange jemand den Spieler im Blick hat: Wer sich einen Vorsprung herausfährt, soll auch entkommen können
    const max = Math.min(CARS[this.lvl], this.app.settings.perf ? 2 : 4); if (C.length < max && this.spawnT <= 0 && (near < see * 1.4 || !C.length && this.t < 12)) this.spawnT = this._spawn() ? 8 + Math.random() * 6 : 0.7;
    // Aufgaben: der erste bleibt dahinter, der zweite setzt sich bei langsamer Fahrt davor, die übrigen daneben und dahinter
    C.sort((x, y) => (y.role === 'front') - (x.role === 'front') || x.d - y.d); const box = vp < 22 && this.lvl > 1; let k = 0; for (const c of C) { if (box && C.length > 1 && !C.some(o => o !== c && o.role === 'front') && (c.role === 'front' || c.d < 45)) c.role = 'front'; else { if (c.role === 'front') c.role = ''; c.k = k++; } if (!box && c.role === 'front') c.role = ''; }
    for (const c of C) { c.far = c.d > (this.real.fastRoad ? 900 : 620) ? c.far + dt : 0; if (c.far > 4) c.gone = true; }
    this.stopT = vp < 1.7 && near < 15 ? this.stopT + dt : Math.max(0, this.stopT - dt * 2); if (this.stopT > 2) this.finish(true); else if (this.away > this.lose) this.finish(false);
  }

  // Ein Streifenwagen einen Schritt weiter: Tempo aus Abstand, Kurven und Hindernissen, dann die Lage auf der Strecke
  _drive(c, dt, vp) {
    const v = c.v, p = c.path, P = this.P; let vt = 0;
    if (c.mode === 'chase') {
      const n = p.X.length - 1, end = p.end + Math.hypot(P.x - p.X[n], P.z - p.Z[n]), top = TOP[this.lvl] || TOP[1]; p.hx += (P.hx - p.hx) * Math.min(1, dt * 4); p.hz += (P.hz - p.hz) * Math.min(1, dt * 4);
      if (c.role === 'front') { const want = end + P.len / 2 + v.back + 3.2, d = want - c.s; vt = d > 0 ? vp + clamp(d * 0.7, 0, 9) : Math.max(0, vp - 2.5 + d * 0.3); c.latT = d > 5 ? c.latT : 0; }
      else { const gap = end - c.s - v.fo - P.len / 2, hold = 4 + (c.k || 0) * 8 + Math.min(16, vp * 0.32); vt = gap > hold ? Math.min(top, Math.sqrt(vp * vp + 12 * (gap - hold))) : Math.max(0, vp - (hold - gap) * 0.8); if (vp < 1 && gap < hold + 1) vt = 0; }
      if ((c.skipT -= dt) <= 0) { c.skipT = 0.3; if (end - c.s > 60) { const q = p.skip(c.s, v.fx, v.fz); if (q > 0) c.s = q; } }
    } else if (c.mode === 'leave') { c.age += dt; vt = c.vt; const d = Math.hypot(v.x - P.x, v.z - P.z), dx = v.x - P.x, dz = v.z - P.z; if (c.s > p.end - 3 || d > 260 || (c.age > 14 && (d > 120 || dx * P.hx + dz * P.hz < -12))) c.gone = true; if (c.s > p.end - 8) vt = 2; }
    if (vt > 0.05) vt = Math.min(vt, p.limit(c.s, v.v)); if ((c.tick -= dt) <= 0) { c.tick = 0.1; this._avoid(c, vp); } vt = Math.min(vt, c.free);
    const turn = wrap(p.dir(c.s + 1, 4) - c.th); if (Math.abs(turn) > 0.7) vt = Math.min(vt, 5);
    const acc = clamp((vt - v.v) / 0.35, -9.5, Math.min(7.5, 210 / Math.max(v.v, 1))); v.a = acc; v.v = Math.max(0, v.v + acc * dt); if (v.v < 0.05 && vt < 0.05) v.v = 0; c.s += v.v * dt;
    const r = Math.min(4.2, v.v * 0.35), dl = clamp(c.latT - c.lat, -r * dt, r * dt); c.lat += dl; c.th = wrap(c.th + clamp(turn, -(1.2 + v.v * 0.16) * dt, (1.2 + v.v * 0.16) * dt)); this._pose(c, dt > 0 && v.v > 2 ? dl / dt / v.v : 0);
  }

  // Lage aus Strecke, Querversatz und Richtung; drift: Schrägstellung beim Spurwechsel
  _pose(c, drift) {
    const v = c.v, p = c.path, o = p.at(c.s, this._o || (this._o = {})), th = c.th - Math.atan(drift || 0) * 0.8, hx = Math.cos(th), hz = -Math.sin(th), T = v.type.parts[0], q = v.parts[0], L = T.zB - T.zA; v.fx = o.x - o.tz * c.lat; v.fz = o.z + o.tx * c.lat; const y0 = o.y, g = this._h || (this._h = {}), W = this.app.world, on = (x, z, y) => { const k = W.groundAt(x, z, y + 1, g); return k.known && Math.abs(k.h - y) < 1.5 ? k.h : y; }, ay = on(v.fx, v.fz, y0), ry = on(v.fx - hx * L, v.fz - hz * L, p.at(Math.max(0, c.s - L), o).y);   // Räder auf der Fahrbahn, auch wo die Strecke zwischen zwei Punkten etwas darüber oder darunter liegt
    q.hx = hx; q.hz = hz; q.rx = v.fx - hx * L; q.rz = v.fz - hz * L; q.sl = clamp((ay - ry) / L, -0.3, 0.3); q.x = q.rx + hx * T.zB; q.z = q.rz + hz * T.zB; q.y = ry + q.sl * T.zB; v.tx = hx; v.tz = hz; this.app.traffic._ends(v); v.nick += (clamp(-v.a * 0.0022, -0.006, 0.016) - v.nick) * 0.12;
  }

  // Hindernisse voraus (Verkehr, andere Streifen, geschlossene Bahnübergänge): Seite wählen, sonst bremsen → c.latT, c.free
  _avoid(c, vp) {
    const a = this.app, v = c.v, p = c.path, reach = 16 + v.v * 1.8, S = this._S || (this._S = []), n = Math.min(24, Math.ceil(reach / 6) + 1), B = []; for (let k = -1; k <= n; k++) { const q = S[k + 1] || (S[k + 1] = {}); p.at(Math.max(0, c.s + k * 6), q); }
    const put = (x, z, w, sp) => { let b = -1, bd = 1e9; for (let k = 0; k <= n + 1; k++) { const d = (S[k].x - x) * (S[k].x - x) + (S[k].z - z) * (S[k].z - z); if (d < bd) { bd = d; b = k; } } const q = S[b], dx = x - q.x, dz = z - q.z, al = (b - 1) * 6 + dx * q.tx + dz * q.tz, lat = -dx * q.tz + dz * q.tx; if (al > -v.back - 1 && Math.abs(lat) < 8) B.push({ al, lat, w: (w + v.w) / 2 + 0.35, v: sp(q) }); };
    const car = (o) => { if (o === v || Math.abs(o.x - v.x) > reach + 12 || Math.abs(o.z - v.z) > reach + 12 || Math.abs((o.y || 0) - v.y) > 4) return; const sp = (q) => (o.hx * q.tx + o.hz * q.tz) * (o.v || 0); put(o.x, o.z, o.w, sp); if (o.nx !== undefined) { put(o.nx, o.nz, o.w, sp); put(o.ex, o.ez, o.w, sp); } };
    for (const o of a.traffic.vehicles) if (!o.dead) car(o); for (const o of this.cars) if (o !== c && (c.role === 'front' || o.mode !== 'chase' || o.s < c.s + 30)) car(o.v); if (c.role === 'front' || c.mode === 'leave') { const P = this.P; for (const f of [-0.45, 0, 0.45]) put(P.x + P.hx * P.len * f, P.z + P.hz * P.len * f, P.w, () => vp); }
    let best = c.latT, score = -1e9, bf = 200, bv = 0; const g = this._g || (this._g = {}), W = a.world, ref = S[Math.min(n + 1, 1 + Math.round(clamp(v.v * 0.12, 1, 4)))], list = c.role === 'front' ? [0, -3, 3] : SIDE;
    for (const o of list) {
      let free = 200, sp = 0; for (const b of B) if (Math.abs(b.lat - o) < b.w || (b.al < v.fo + 1.5 && (b.lat - o) * (b.lat - c.lat) < 0)) { const f = b.al - v.fo - 1.2; if (f < free) { free = Math.max(0, f); sp = Math.max(0, b.v); } }
      let sc = Math.min(free + sp * 1.6, 60 + v.v) - Math.abs(o) * 2.2 - Math.abs(o - c.latT) * 1.4; if (o && c.mode !== 'halt') { const x = ref.x - ref.tz * o, z = ref.z + ref.tx * o, q = W.groundAt(x, z, ref.y, g); if (!q.known || !(q.edge || q.paved) || (q.edge && Math.abs(q.lateral) > q.edge.width / 2 + 1.2)) sc -= 45; }
      if (sc > score) { score = sc; best = o; bf = free; bv = sp; }
    }
    if (c.mode !== 'halt') c.latT = best; c.free = bf > 150 ? 99 : Math.sqrt(bv * bv + 13 * Math.max(0, bf - 2.5));
    for (const x of a.transit.closed || []) for (let k = 1; k <= n + 1; k++) if (Math.hypot(S[k].x - x.x, S[k].z - x.z) < (x.w || 4) + 4) { c.free = Math.min(c.free, Math.sqrt(11 * Math.max(0, (k - 1) * 6 - v.fo - 6))); break; }
  }
}
