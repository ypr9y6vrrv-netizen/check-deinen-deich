// Fußgänger: laufen nur auf den Gehlinien des Workers (Gehwege, Fußwege, Plätze, Bahnsteige), nie über eine Fahrbahn.
// An Ecken folgen sie den Übergängen des Wegenetzes, sonst kehren sie um. Vor dem Auto springen sie zur Seite.
import * as THREE from 'three';
import { FIGS, FIG_NAMES, figure, pedMaterial, pedDepth, umbrella, umbrellaMaterial } from './figure.js';
import { contactList } from '../vehicles/instances.js';

const hx = (s) => parseInt(s, 16), pick = (a) => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const SKIN = { eu: 'f0c9a8 e6b896 e9c0a0 dcae8a d8a27c c99672 9c6b4a 6b452f', us: 'f0c9a8 e6b896 d8a27c b98560 9c6b4a 7d5238 5a3a28', as: 'efcba6 e4bb92 dcb088 f1d2b0 d0a078', af: '6b452f 5a3a28 7d5238 4a2f20 8c5f43' }, TOPS = '30425e 26303f 3b3d40 1f2226 7b2d2d 5f6b4a c9b48a 8c8f94 e6e4de b5495b 47637f 6d5a48 a9512f 3f5a4c d8c9b0 5a4a6b 222c44', LEGS = '2c3545 3a3a3c 5a5346 1f2023 44546b 6f6455 8a8172 24303f 303030', HAIRS = '3b2a1e 1c1613 5b3d27 7a5230 a87f4a c39a5c 8d3f22', GREY = '8d8d8d b9b6b0 d8d6d0 6d6a66', ACCS = 'a8322d 2f5d8c 3a3a3a 7a5b3a c8a23a 4b6b45 8a4a6a 1f1f22 d8d2c4', SHOES = '232323 e8e8e6 4a3422 2f2f33 6b4a30 c9c9c9';
const P = (s) => s.split(' ').map(hx), S = { eu: P(SKIN.eu), us: P(SKIN.us), as: P(SKIN.as), af: P(SKIN.af), top: P(TOPS), leg: P(LEGS), hair: P(HAIRS), dark: P('1c1613 241a14 2b2018'), grey: P(GREY), acc: P(ACCS), shoe: P(SHOES), warm: P('e6e4de d8c9b0 7fa3c2 e0a05a c95b5b f2efe6 9db88a 3d6ea0 efc94c'), umb: P('1f1f22 1f1f22 2b3a55 7b2d2d 3f5a4c c8a23a 9a9ca0') };
// Belebtheit über den Tag (0 … 23 Uhr)
const DAY = [0.1, 0.06, 0.05, 0.05, 0.08, 0.16, 0.36, 0.72, 0.95, 0.9, 0.95, 1, 1.05, 1, 0.98, 1, 1.05, 1.1, 1, 0.8, 0.6, 0.45, 0.3, 0.18];

export class Peds {
  constructor(scene, world) {
    this.world = world; this.enabled = true; this.density = 1; this.cap = 130; this.range = 150; this.near = 26; this.shadow = 40; this.list = []; this.chunks = []; this.cum = []; this.at = { x: 1e9, z: 1e9 }; this.dirty = true; this.first = true; this.t = 0; this.cars = null;
    this.group = new THREE.Group(); scene.add(this.group); this.mat = pedMaterial(); this.depth = pedDepth(); this.L = {}; this.umb = null; this.shadows = contactList(this.group); this.grid = new Map(); this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(); this._up = new THREE.Vector3(0, 1, 0); this._e = new THREE.Vector3(); this._o = {};
    world.on('tileAdded', () => { this.dirty = true; }); world.on('tileRemoved', (t) => { this.dirty = true; this._drop(t); });
  }
  clear() { this.list.length = 0; this.first = true; this.dirty = true; }
  _drop(t) { const L = this.list; for (let i = L.length - 1; i >= 0; i--) if (L[i].t === t) { L[i] = L[L.length - 1]; L.pop(); } if (t) t._pw = null; }

  // ---------------------------------------------------------------- Wegenetz einer Kachel (bei Bedarf aufbereitet)
  _net(t) {
    if (t._pw || !t.walks) return t._pw || null; const W = t.walks, n = W.meta.length / 2, cum = new Float32Array(W.pts.length / 3), len = new Float32Array(n);
    for (let l = 0; l < n; l++) { let s = 0; for (let i = W.off[l] + 1; i < W.off[l + 1]; i++) { s += Math.hypot(W.pts[i * 3] - W.pts[i * 3 - 3], W.pts[i * 3 + 2] - W.pts[i * 3 - 1]); cum[i] = s; } len[l] = s; }
    const K = W.links || new Float32Array(0), at = new Map(), br = new Map();
    for (let i = 0; i < K.length; i += 4) { const a = K[i] * 2 + K[i + 1]; let q = at.get(a); if (!q) at.set(a, q = []); q.push([K[i + 2], K[i + 3]]); if (K[i + 3] > 1 && K[i + 3] < len[K[i + 2]] - 1) { let b = br.get(K[i + 2]); if (!b) br.set(K[i + 2], b = []); b.push([K[i + 3], K[i], K[i + 1]]); } }
    // Linienenden am Kachelrand: Anschluss in der Nachbarkachel
    const rim = []; for (let l = 0; l < n; l++) for (const e of [0, 1]) { const i = (e ? W.off[l + 1] - 1 : W.off[l]) * 3, x = W.pts[i], z = W.pts[i + 2]; if (x < 1.5 || z < 1.5 || x > t.size - 1.5 || z > t.size - 1.5) rim.push(l, e, x, W.pts[i + 1], z); }
    return t._pw = { W, n, cum, len, at, br, rim };
  }
  // Punkt auf einer Linie bei s Metern; o: { x, y, z (Welt), tx, tz }
  _sample(t, l, s, o) {
    const N = t._pw, W = N.W; let a = W.off[l], b = W.off[l + 1] - 1; while (b - a > 1) { const m = (a + b) >> 1; if (N.cum[m] <= s) a = m; else b = m; } const p = W.pts, i = a * 3, j = b * 3, d = N.cum[b] - N.cum[a] || 1, u = clamp((s - N.cum[a]) / d, 0, 1);
    o.x = t.ox + p[i] + (p[j] - p[i]) * u; o.y = p[i + 1] + (p[j + 1] - p[i + 1]) * u; o.z = t.oz + p[i + 2] + (p[j + 2] - p[i + 2]) * u; o.tx = (p[j] - p[i]) / d; o.tz = (p[j + 2] - p[i + 2]) / d; return o;
  }

  // Abschnitte rund um den Spieler, gewichtet nach Länge und Belebtheit
  _gather(x, z) {
    const R = this.range, C = [], cum = []; let sum = 0; this.at.x = x; this.at.z = z; this.dirty = false;
    for (const t of this.world.tiles.values()) {
      if (t.state !== 'ready' || !t.walks || x < t.ox - R || z < t.oz - R || x > t.ox + t.size + R || z > t.oz + t.size + R) continue;
      const N = this._net(t), W = N.W, lx = x - t.ox, lz = z - t.oz;
      for (let l = 0; l < N.n; l++) {
        const g = W.meta[l * 2 + 1], L = N.len[l]; if (L < 3 || g <= 0) continue; const i0 = W.off[l] * 3, dx = W.pts[i0] - lx, dz = W.pts[i0 + 2] - lz; if (dx * dx + dz * dz > (R + L) * (R + L)) continue;
        const m = Math.max(1, Math.round(L / 24)); for (let q = 0; q < m; q++) { const o = this._sample(t, l, (q + 0.5) * L / m, this._o), d = Math.hypot(o.x - x, o.z - z); if (d > R) continue; const w = Math.min(4, g) * L / m; sum += w; C.push({ t, l, s0: q * L / m, s1: (q + 1) * L / m, d }); cum.push(sum); }
      }
      // Wartende an Haltestellen und Bahnsteigen
      const V = W.wait; if (V) for (let i = 0; i < V.length; i += 5) { const d = Math.hypot(V[i] - lx, V[i + 2] - lz); if (d > R) continue; const w = V[i + 4] * 14; sum += w; C.push({ t, w: i, d }); cum.push(sum); }
    }
    this.chunks = C; this.cum = cum; this.sum = sum;
  }

  // ---------------------------------------------------------------- Neue Leute
  _look(tc) {
    const mo = tc.month ?? 5, north = (tc.lat ?? 50) >= 0, cold = north ? mo <= 2 || mo >= 10 : mo >= 4 && mo <= 8, hot = Math.abs(tc.lat ?? 50) < 24 || (north ? mo >= 4 && mo <= 8 : mo <= 2 || mo >= 10), lo = tc.lon ?? 10, la = tc.lat ?? 50;
    let sum = 0; const F = []; for (const n of FIG_NAMES) { const f = FIGS[n], w = f.w * (f.s === 1 ? (hot && !tc.rain ? 1.4 : 0) : f.s === 2 ? (cold ? 1.6 : 0) : 1) * (f.kid && (tc.hour < 7 || tc.hour > 20) ? 0.1 : 1); sum += w; F.push([n, sum]); } const r = Math.random() * sum, n = F.find(q => r <= q[1])[0], f = FIGS[n];
    const sk = lo < -30 ? S.us : lo > 60 && la > -10 ? S.as : la < 32 && lo > -20 && lo < 52 ? S.af : S.eu, skin = Math.random() < 0.72 ? sk[Math.floor(Math.random() * Math.min(5, sk.length))] : pick(sk), dark = sk === S.as || sk === S.af || (skin >> 16) < 0xb0;
    return { fig: n, f, h: (f.h[0] + Math.random() * (f.h[1] - f.h[0])) / 1.75, ca: [skin, n === 'anzug' ? pick([0x1f2226, 0x26303f, 0x3b3d40]) : f.s === 1 ? pick(S.warm) : pick(S.top), n === 'anzug' ? 0x24262b : pick(S.leg), pick(S.shoe)], cb: [f.old ? pick(S.grey) : dark ? pick(S.dark) : Math.random() < 0.12 ? pick(S.grey) : pick(S.hair), f.o.hat || f.o.pack || f.o.bag || f.o.scarf || f.o.tie ? pick(S.acc) : 0x9a4a44], umb: 0, umbC: !f.kid && Math.random() < 0.62 ? pick(S.umb) : 0, umbAt: 0.1 + Math.random() * 0.2 };
  }
  _make(tc, c, first) {
    const L = this._look(tc), p = Object.assign(L, { t: c.t, l: c.l, s: 0, dir: 1, off: 0, offT: 0, v0: L.f.v * (0.85 + Math.random() * 0.3) * (tc.rain > 0.3 ? 1.12 : 1), v: 0, ph: Math.random() * 6.28, amp: 0, x: 0, y: 0, z: 0, hx: 0, hz: 1, jx: 0, jz: 0, jvx: 0, jvz: 0, scare: 0, pause: 0, pose: 0, head: 0, headT: 0, tick: Math.random() * 3, mate: null, born: this.t });
    p.pose = L.f.o.bag ? 5 : Math.random() < 0.1 ? 1 : Math.random() < 0.12 && !L.f.o.coat ? 4 : 0; p.pose0 = p.pose;
    if (c.w !== undefined) { const V = c.t.walks.wait, i = c.w; p.wait = i; p.x = c.t.ox + V[i] + (Math.random() - 0.5) * 1.6; p.y = V[i + 1]; p.z = c.t.oz + V[i + 2] + (Math.random() - 0.5) * 0.5; const a = V[i + 3] + (Math.random() - 0.5) * 1.1; p.hx = -Math.sin(a); p.hz = -Math.cos(a); p.life = 40 + Math.random() * 160; if (Math.random() < 0.4) p.pose = 1; this._rain(p, tc); return p; }
    this._rain(p, tc);
    p.s = c.s0 + Math.random() * (c.s1 - c.s0); p.dir = Math.random() < 0.5 ? 1 : -1; this._side(p); p.off = p.offT; const o = this._sample(p.t, p.l, p.s, this._o); p.x = o.x - o.tz * p.off; p.z = o.z + o.tx * p.off; p.y = o.y; p.hx = o.tx * p.dir; p.hz = o.tz * p.dir; p.v = p.v0; return p;
  }
  // Schirm auf und zu
  _rain(p, tc) { p.umb = (tc.rain || 0) > p.umbAt ? p.umbC : 0; }
  // Seite auf dem Weg: rechts halten, auf breiten Flächen irgendwo
  _side(p) { const w = p.t.walks.meta[p.l * 2] / 2 - 0.32, r = w > 1.1 ? Math.random() * 1.7 - 0.7 : 0.25 + Math.random() * 0.75; p.offT = w > 0.05 ? p.dir * w * clamp(r, -1, 1) : 0; p.w = Math.max(0, w); }
  _spawn(tc, x, z, cam) {
    const n = this.chunks.length; if (!n) return; const r = Math.random() * this.sum; let a = 0, b = n - 1; while (a < b) { const m = (a + b) >> 1; if (this.cum[m] < r) a = m + 1; else b = m; } const c = this.chunks[a];
    if (!this.first && (c.d < 32 || (c.d < this.range * 0.62 && this._seen(c, cam)))) return;
    if (c.w !== undefined && this.list.some(p => p.wait === c.w && p.t === c.t && p.life > 0)) return;
    const p = this._make(tc, c); this.list.push(p);
    // Paare und Gruppen: gehen nebeneinander
    if (c.w === undefined && p.w > 0.45 && !p.umb && Math.random() < 0.3) { const m = this._make(tc, c), side = p.offT > 0 ? -1 : 1; m.mate = p; m.gap = side * (0.6 + Math.random() * 0.1) * (m.f.kid || p.f.kid ? 0.85 : 1); m.s = p.s; m.dir = p.dir; m.v0 = p.v0 = Math.min(p.v0, m.v0); m.x = p.x; m.z = p.z; m.y = p.y; m.off = p.off + m.gap; m.hx = p.hx; m.hz = p.hz; this.list.push(m); }
  }
  _seen(c, cam) { if (!cam) return true; const o = c.w !== undefined ? { x: c.t.ox + c.t.walks.wait[c.w], z: c.t.oz + c.t.walks.wait[c.w + 2] } : this._sample(c.t, c.l, (c.s0 + c.s1) / 2, this._o), dx = o.x - cam.x, dz = o.z - cam.z, l = Math.hypot(dx, dz) || 1; return (dx * cam.dx + dz * cam.dz) / l > 0.45; }

  // ---------------------------------------------------------------- Weiterlaufen
  _turn(p) {
    const N = p.t._pw, e = p.dir > 0 ? 1 : 0, L = N.at.get(p.l * 2 + e), O = []; let sum = 0;
    if (L) for (const [j, s] of L) for (const d of [-1, 1]) { const rest = d > 0 ? N.len[j] - s : s; if (rest < 1.5) continue; const o = this._sample(p.t, j, clamp(s + d * 0.4, 0, N.len[j]), this._o), c = (o.tx * p.hx + o.tz * p.hz) * d, w = Math.exp(2.4 * c) * (0.4 + Math.min(2, p.t.walks.meta[j * 2 + 1])); sum += w; O.push([j, s, d, sum]); }
    if (O.length && Math.random() < 0.96) { const r = Math.random() * sum, q = O.find(v => r <= v[3]) || O[0]; p.l = q[0]; p.s = q[1]; p.dir = q[2]; this._side(p); return; }
    // Kachelgrenze: gleiche Stelle in der Nachbarkachel suchen
    const i = (e ? N.W.off[p.l + 1] - 1 : N.W.off[p.l]) * 3, lx = N.W.pts[i], lz = N.W.pts[i + 2], T = p.t.size; if (lx < 1.5 || lz < 1.5 || lx > T - 1.5 || lz > T - 1.5) {
      const wx = p.t.ox + lx, wz = p.t.oz + lz, t = this.world.tileAt(wx + (lx < 1.5 ? -3 : lx > T - 1.5 ? 3 : 0), wz + (lz < 1.5 ? -3 : lz > T - 1.5 ? 3 : 0)), M = t && t !== p.t && t.walks ? this._net(t) : null; let best = null;
      if (M) for (let q = 0; q < M.rim.length; q += 5) { const d = Math.hypot(M.rim[q + 2] + t.ox - wx, M.rim[q + 4] + t.oz - wz); if (d < 2.6 && Math.abs(M.rim[q + 3] - N.W.pts[i + 1]) < 1 && M.len[M.rim[q]] > 3 && (!best || d < best[0])) best = [d, M.rim[q], M.rim[q + 1]]; }
      if (best) { p.t = t; p.l = best[1]; p.dir = best[2] ? -1 : 1; p.s = best[2] ? M.len[best[1]] : 0; this._side(p); return; }
    }
    p.dir = -p.dir; p.s = clamp(p.s, 0, N.len[p.l]); this._side(p);
  }
  _walk(p, dt) {
    const N = p.t._pw; if (!N) return false;
    if (p.mate) { const m = p.mate; if (m.gone || m.wait !== undefined) p.mate = null; else { p.t = m.t; p.l = m.l; p.s = m.s; p.dir = m.dir; p.w = m.w; p.pause = m.pause; const side = m.offT * p.gap > 0 && Math.abs(m.offT + p.gap) > m.w + 0.15 ? -1 : 1; p.offT = clamp(m.offT + p.gap * side, -m.w - 0.12, m.w + 0.12); p.v = m.v; } }
    if (!p.mate) {
      p.tick -= dt; if (p.tick < 0) { p.tick = 1.5 + Math.random() * 4; p.headT = Math.random() < 0.35 ? (Math.random() - 0.5) * 1.3 : 0; if (Math.random() < 0.02) { p.pause = 3 + Math.random() * 9; if (p.pose === 0 && Math.random() < 0.6) p.pose = 1; } else if (p.pose === 1 && Math.random() < 0.15) p.pose = p.pose0; }
      let vt = p.pause > 0 ? 0 : p.v0 * (p.pose === 1 ? 0.82 : 1); if (p.pause > 0) p.pause -= dt; if (p.slow > 0) { vt *= 0.35; p.slow -= dt; }
      p.v += (vt - p.v) * Math.min(1, dt * 3.5); const s0 = p.s; p.s += p.dir * p.v * dt;
      // Abzweige unterwegs
      const B = N.br.get(p.l); if (B) for (const [s, l, e] of B) if ((s - s0) * (s - p.s) <= 0 && s0 !== p.s && Math.random() < 0.3 && N.len[l] > 3) { p.l = l; p.dir = e ? -1 : 1; p.s = e ? N.len[l] : 0; this._side(p); break; }
      if (p.dir < 0 ? p.s <= 0 : p.s >= p.t._pw.len[p.l]) this._turn(p);
    }
    p.off += (p.offT - p.off) * Math.min(1, dt * 1.6);
    const o = this._sample(p.t, p.l, p.s, this._o), gx = o.x - o.tz * p.off, gz = o.z + o.tx * p.off, k = 1 - Math.exp(-dt * 3.2), ox = p.x, oz = p.z; p.x += (gx - p.x) * k; p.z += (gz - p.z) * k; p.y += (o.y - p.y) * k;
    const mx = p.x - ox, mz = p.z - oz, d = Math.hypot(mx, mz), v = dt > 0 ? d / dt : 0; p.vis = (p.vis || 0) + (Math.min(v, 2.6) - (p.vis || 0)) * Math.min(1, dt * 6);
    if (v > 0.25) { const q = Math.min(1, dt * 7), nx = p.hx + (mx / d - p.hx) * q, nz = p.hz + (mz / d - p.hz) * q, l = Math.hypot(nx, nz); if (l > 0.05) { p.hx = nx / l; p.hz = nz / l; } else { p.hx = -p.hz; p.hz = p.hx; } }
    return true;
  }
  // Anwohner: geradeaus von Punkt zu Punkt (Tür, Auto, Gehweg); am Ziel entscheidet go.done, ob die Person bleibt
  _go(p, dt) {
    const G = p.go, q = G.pts[G.i]; if (G.stop && G.stop()) return false; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), step = p.v0 * dt;
    if (d <= step + 0.02) { p.x = q.x; p.y = q.y; p.z = q.z; if (++G.i < G.pts.length) return true; p.go = null; return G.done ? G.done(p) : false; }
    p.x += dx / d * step; p.z += dz / d * step; p.y += (q.y - p.y) * Math.min(1, step / d); p.hx = dx / d; p.hz = dz / d; p.v = p.vis = p.v0; return true;
  }
  // Neue Person an einem Punkt, die die Wegpunkte pts abläuft
  send(tc, t, from, pts, done, stop) {
    const L = this._look(tc), p = Object.assign(L, { t, l: 0, s: 0, dir: 1, w: 0, off: 0, offT: 0, v0: L.f.v * (0.9 + Math.random() * 0.2), v: 0, ph: Math.random() * 6.28, amp: 0, x: from.x, y: from.y, z: from.z, hx: 0, hz: 1, jx: 0, jz: 0, jvx: 0, jvz: 0, scare: 0, pause: 0, pose: 0, pose0: 0, head: 0, headT: 0, tick: 2, mate: null, born: this.t, go: { pts, i: 0, done, stop } });
    this._rain(p, tc); this.list.push(p); return p;
  }
  // Person zurück auf das Wegenetz setzen
  join(p, a) { p.t = a.t; p.l = a.l; p.s = a.s; p.dir = Math.random() < 0.5 ? 1 : -1; p.v = p.v0; this._side(p); return true; }
  // Nächster Punkt des Wegenetzes im Umkreis r
  nearWalk(t, x, z, r) {
    const N = this._net(t); if (!N) return null; const W = N.W, lx = x - t.ox, lz = z - t.oz; let best = null, bd = r * r;
    for (let l = 0; l < N.n; l++) { if (N.len[l] < 3 || W.meta[l * 2 + 1] <= 0) continue; for (let i = W.off[l] + 1; i < W.off[l + 1]; i++) {
      const ax = W.pts[i * 3 - 3], az = W.pts[i * 3 - 1], vx = W.pts[i * 3] - ax, vz = W.pts[i * 3 + 2] - az, u = clamp(((lx - ax) * vx + (lz - az) * vz) / (vx * vx + vz * vz || 1), 0, 1), dx = ax + vx * u - lx, dz = az + vz * u - lz, d = dx * dx + dz * dz;
      if (d < bd) { bd = d; const y0 = W.pts[i * 3 - 2]; best = { t, l, s: N.cum[i - 1] + (N.cum[i] - N.cum[i - 1]) * u, x: t.ox + ax + vx * u, y: y0 + (W.pts[i * 3 + 1] - y0) * u, z: t.oz + az + vz * u }; }
    } }
    return best;
  }

  // Aneinander vorbei: nach rechts ausweichen, hinter Langsameren bleiben
  _avoid(dt) {
    const G = this.grid; G.clear(); for (const p of this.list) { const k = Math.floor(p.x / 2.5) * 65536 + Math.floor(p.z / 2.5), q = G.get(k); if (q) q.push(p); else G.set(k, [p]); }
    for (const p of this.list) {
      if (p.wait !== undefined || p.mate || p.go) continue; const i = Math.floor(p.x / 2.5), j = Math.floor(p.z / 2.5);
      for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const q = G.get(a * 65536 + b); if (q) for (const o of q) { if (o === p || o.mate === p) continue; const dx = o.x + o.jx - p.x, dz = o.z + o.jz - p.z, f = dx * p.hx + dz * p.hz, r = -dx * p.hz + dz * p.hx; if (f <= 0.05 || f > 2.2 || Math.abs(r) > 0.52) continue; const same = o.hx * p.hx + o.hz * p.hz > 0.2 && o.v > 0.2; if (p.w > 0.35) p.offT = clamp(p.offT + (r > 0 ? -1 : 1) * p.dir * dt * 2.4, -p.w - 0.1, p.w + 0.1); if (f < 0.9 && (same || p.w <= 0.35)) p.slow = 0.3; } }
    }
  }
  // Dem Auto ausweichen: zur Seite springen, die Straße nur als letzte Möglichkeit; wird nie überfahren
  _dodge(p, c, y) {
    const wx = p.x + p.jx, wz = p.z + p.jz, dx = wx - c.x, dz = wz - c.z, d2 = dx * dx + dz * dz; let act = false;
    if (d2 < c.r * c.r && Math.abs(p.y - y) < 3) {
      const f = dx * c.fx + dz * c.fz, r = -dx * c.fz + dz * c.fx, W = c.w / 2 + 0.55, L = c.l / 2, mv = c.v, lo = mv >= 0 ? -L - 0.4 : -L - 2 + mv * 1.15, hi = mv >= 0 ? L + 2 + mv * 1.15 : L + 0.4;
      if (f > lo && f < hi && Math.abs(r) < W && (Math.abs(mv) > 1.2 || (Math.abs(f) < L + 0.3))) {
        if (p.scare <= 0) { let s = r >= 0 ? 1 : -1; const bad = (q) => { const x = wx - c.fz * (q * W - r + q * 0.5), z = wz + c.fx * (q * W - r + q * 0.5); if (this.world.collideBuildings(x, z, 0.35, p.y + 0.5)) return 9; const g = this.world.groundAt(x, z, p.y + 0.3, this._g || (this._g = {})); return (g.edge && !g.walk && Math.abs(g.lateral) < (g.edge.prof ? g.edge.prof.width / 2 : 3) ? 2 : 0) + Math.abs(q * W - r) * 0.6; }; if (bad(-s) + 0.8 < bad(s)) s = -s; p.js = s; }
        p.scare = 0.9; act = true; const need = p.js * W - r, sp = clamp(Math.abs(need) * 7, 2.2, 5.5) * Math.sign(need || p.js); p.jvx = -c.fz * sp; p.jvz = c.fx * sp;
      }
      // nie durch das Auto hindurch
      if (Math.abs(f) < L + 0.28 && Math.abs(r) < c.w / 2 + 0.28) { const s = p.js || (r >= 0 ? 1 : -1), e = Math.abs(f) - L > Math.abs(r) - c.w / 2 && Math.abs(mv) < 1 ? null : s; if (e === null) { const q = (Math.sign(f) || 1) * (L + 0.28) - f; p.jx += c.fx * q; p.jz += c.fz * q; } else { const q = e * (c.w / 2 + 0.28) - r; p.jx -= c.fz * q; p.jz += c.fx * q; } p.scare = 0.9; }
    }
    return act;
  }
  _leap(p, dt, act) {
    if (p.scare > 0) { p.scare -= dt; p.jx += p.jvx * dt; p.jz += p.jvz * dt; const k = Math.exp(-dt * (act ? 0 : 5)); p.jvx *= k; p.jvz *= k; }
    else if (p.jx || p.jz) { const l = Math.hypot(p.jx, p.jz), k = Math.max(0, 1 - 1.1 * dt / l); if (l < 0.03) p.jx = p.jz = 0; else { p.jx *= k; p.jz *= k; } p.jvx = p.jvz = 0; }
  }

  // P: { x, y, z, vx, vz, fx, fz, speed, w, l } Spielerauto; tc: { hour, month, lat, lon, rain }; cam: { x, y, z, dx, dz } (Welt)
  // Straßen- und Stadtbahnwagen in der Nähe: Auch ihnen macht man Platz
  _trams(trains, P) {
    const O = this._tr || (this._tr = []); O.length = 0; for (const t of P.trail || []) O.push({ x: t.x, y: t.y, z: t.z, fx: t.hx, fz: t.hz, v: P.v || 0, w: t.w, l: t.len, r: t.len / 2 + 5 + Math.abs(P.v || 0) }); if (!trains) return O;
    for (const t of trains) { if ((t.kind !== 3 && t.kind !== 1) || t.v < 0.4) continue; t.cars.forEach((c, i) => { if (Math.hypot(c.x - P.x, c.z - P.z) < this.range) O.push({ x: c.x, y: c.y, z: c.z, fx: c.hx, fz: c.hz, v: i ? 1.3 : t.v, w: 2.6, l: c.L, r: c.L / 2 + 5 + (i ? 0 : t.v * 1.3) }); }); }
    return O;
  }

  update(dt, P, tc, origin, cam, live = true, trains = null) {
    if (!this.enabled || this.density <= 0) { if (this.list.length || this.group.visible) { this.clear(); this.group.visible = false; } return; }
    this.group.visible = true;
    if (live) {
      this.t += dt; const fast = P.speed > 42; if (this.dirty || Math.hypot(P.x - this.at.x, P.z - this.at.z) > (fast ? 90 : 22)) this._gather(P.x, P.z);
      const h = tc.hour ?? 12, a = DAY[Math.floor(h) % 24], b = DAY[(Math.floor(h) + 1) % 24], act = (a + (b - a) * (h % 1)) * (1 - 0.45 * Math.min(1, tc.rain || 0)), want = Math.min(this.cap, Math.round((this.sum || 0) * 0.03 * act * this.density)); this.want = want;
      const L = this.list, R = this.range * 1.18;
      for (let i = L.length - 1; i >= 0; i--) {
        const p = L[i], d = Math.hypot(p.x - P.x, p.z - P.z); let ok = d < R && p.t.state === 'ready'; if (ok && p.wait !== undefined) { p.life -= dt; p.vis = 0; if (p.life < 0 && d > 45 && !this._inView(p, cam)) ok = false; p.tick -= dt; if (p.tick < 0) { p.tick = 1 + Math.random() * 4; p.headT = (Math.random() - 0.5) * 1.8; if (Math.random() < 0.15) p.pose = p.pose === 1 ? p.pose0 : 1; } } else if (ok) ok = p.go ? this._go(p, dt) : this._walk(p, dt);
        if (ok && L.length > want * 1.2 + 4 && d > 60 && !p.mate && !p.go && !this._inView(p, cam) && Math.random() < dt) ok = false;
        if (((this.nr = (this.nr || 0) + 1) & 31) === 0) this._rain(p, tc);
        if (!ok) { p.gone = true; L[i] = L[L.length - 1]; L.pop(); }
      }
      this._avoid(dt); const y = P.y ?? 0, O = this._trams(trains, P); if (!P.ghost) P.r = 13 + Math.abs(P.v || 0) * 1.2; for (const p of L) { let act = !P.ghost && this._dodge(p, P, y); for (const o of O) act = this._dodge(p, o, o.y) || act; this._leap(p, dt, act); }
      if (this.chunks.length && !fast) { const n = this.first ? want : Math.min(3, want - L.length); for (let i = 0, q = 0; i < n && q < n * 4; q++) { const m = L.length; this._spawn(tc, P.x, P.z, cam); if (L.length > m) i += L.length - m; } if (this.chunks.length) this.first = false; }
    }
    this._render(dt, origin, cam);
  }
  _inView(p, c) { if (!c) return true; const dx = p.x - c.x, dz = p.z - c.z, l = Math.hypot(dx, dz) || 1; return (dx * c.dx + dz * c.dz) / l > 0.4; }

  // ---------------------------------------------------------------- Darstellung
  _mesh(n, far) {
    const k = n + (far ? '|f' : ''); let m = this.L[k]; if (!m) { m = this.L[k] = { cap: 0, n: 0, mesh: null, far, name: n }; } return m;
  }
  _grow(m, need) {
    const cap = Math.max(8, Math.ceil(need * 1.5)), g = figure(m.name, m.far).clone(), A = (k, s) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; };
    if (m.mesh) { this.group.remove(m.mesh); m.mesh.geometry.dispose(); m.mesh.dispose(); } m.an = A('iAn', 4); m.ca = A('iCa', 4); m.cb = A('iCb', 2);
    const q = m.mesh = new THREE.InstancedMesh(g, this.mat, cap); q.frustumCulled = false; q.castShadow = !m.far; q.receiveShadow = true; q.customDepthMaterial = this.depth; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.name = 'peds'; this.group.add(q); m.cap = cap;
  }
  _render(dt, origin, cam) {
    const B = this._b || (this._b = new Map()); for (const b of B.values()) b.length = 0; const U = []; const sh = this.shadows; if (sh) sh.n = 0; const cx = cam ? cam.x : 0, cz = cam ? cam.z : 0;
    for (const p of this.list) {
      const wx = p.x + p.jx, wz = p.z + p.jz, dx = wx - cx, dz = wz - cz, d = Math.hypot(dx, dz); if (cam && (d > this.range * 1.25 || (d > 6 && (dx * cam.dx + dz * cam.dz) < -2))) continue;
      const v = p.wait !== undefined ? 0 : p.vis || 0, jv = Math.hypot(p.jvx, p.jvz), sp = Math.max(v, p.scare > 0 ? jv : p.jx || p.jz ? 1.1 : 0), A = clamp(0.32 * Math.sqrt(sp / (1.35 * p.h)) + 0.09 * sp, 0, 0.62) * (sp < 0.12 ? 0 : 1); p.amp += (A - p.amp) * Math.min(1, dt * 7); if (p.amp > 0.02) p.ph += dt * sp / Math.max(0.18, 2 * 0.86 * p.h * Math.sin(Math.max(0.16, p.amp))) * Math.PI; if (p.ph > 62.83) p.ph -= 62.83; p.head += (p.headT - p.head) * Math.min(1, dt * 3);
      const far = d > this.near, k = p.fig + (far ? '|f' : ''); let b = B.get(k); if (!b) B.set(k, b = []); b.push(p); p.px = wx - origin.x; p.pz = wz - origin.z; if (p.umb && p.scare <= 0) U.push(p); if (sh && d < 70) this._blob(sh, p);
    }
    for (const [k, b] of B) {
      const far = k.endsWith('|f'), m = this._mesh(far ? k.slice(0, -2) : k, far); if (!b.length) { if (m.mesh) m.mesh.visible = false; continue; } if (b.length > m.cap) this._grow(m, b.length);
      const M = m.mesh.instanceMatrix.array, a = m.an.array, c = m.ca.array, e = m.cb.array; b.forEach((p, i) => { this._q.setFromAxisAngle(this._up, Math.atan2(-p.hx, -p.hz)); this._m.compose(this._p.set(p.px, p.y, p.pz), this._q, this._s.set(p.h, p.h, p.h)).toArray(M, i * 16); a[i * 4] = p.ph % 6.2831853; a[i * 4 + 1] = p.amp; a[i * 4 + 2] = p.scare > 0.25 ? 3 : p.umb ? 2 : p.pose; a[i * 4 + 3] = p.head; c.set(p.ca, i * 4); e.set(p.cb, i * 2); });
      m.mesh.count = b.length; m.mesh.visible = true; m.mesh.instanceMatrix.needsUpdate = m.an.needsUpdate = m.ca.needsUpdate = m.cb.needsUpdate = true;
    }
    for (const k in this.L) if (!B.has(k) && this.L[k].mesh) this.L[k].mesh.visible = false;
    if (sh) sh.flush(); this._umb(U);
  }
  _blob(sh, p) { const l = 0.62 * p.h, w = 0.5 * p.h; this._q.setFromAxisAngle(this._up, Math.atan2(-p.hx, -p.hz)); this._m.compose(this._p.set(p.px, p.y + 0.012, p.pz), this._q, this._s.set(w, 1, l)); sh.add(this._m); }
  _umb(U) {
    if (!U.length) { if (this.umb) this.umb.mesh.visible = false; return; }
    if (!this.umb || this.umb.cap < U.length) { if (this.umb) { this.group.remove(this.umb.mesh); this.umb.mesh.dispose(); } const cap = Math.ceil(U.length * 1.5) + 8, g = umbrella().clone(), c = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); c.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iU', c); const q = new THREE.InstancedMesh(g, this.umat || (this.umat = umbrellaMaterial()), cap); q.frustumCulled = false; q.castShadow = true; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(q); this.umb = { mesh: q, c, cap }; }
    const M = this.umb.mesh.instanceMatrix.array, C = this.umb.c.array; U.forEach((p, i) => { const rx = -p.hz, rz = p.hx, h = p.h; this._q.setFromAxisAngle(this._up, Math.atan2(-p.hx, -p.hz)); this._m.compose(this._p.set(p.px + rx * 0.12 * h + p.hx * 0.2 * h, p.y + 1.92 * h, p.pz + rz * 0.12 * h + p.hz * 0.2 * h), this._q, this._s.set(1, 1, 1)).toArray(M, i * 16); C[i] = p.umb; });
    this.umb.mesh.count = U.length; this.umb.mesh.visible = true; this.umb.mesh.instanceMatrix.needsUpdate = this.umb.c.needsUpdate = true;
  }
}
