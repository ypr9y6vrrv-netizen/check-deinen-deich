// Bahnsteige mit allem, was dazugehört: Kanten, Treppenabgänge, Dächer mit Mittelstützen, Wetterschutz, Bänke, Uhren,
// Gleisnummern, Bahnhofsschilder, Leuchten, Prellböcke und wartende Leute; dazu die Halteplätze der Züge
// und die Zugänge zu U- und S-Bahn in den Straßen.
import earcut from 'earcut';
import { M } from '../shared/surf.js';
import { hash32 } from '../shared/geo.js';
import { inRing } from './plots.js';
import { obb } from './buildings.js';
import { beam } from './bridges.js';
import { clip, ringArea } from './station.js';

export const PLAT_H = [0.76, 0.96, 1.0, 0.3];     // m Bahnsteighöhe über Schienenoberkante (Fern/Regio, S-Bahn, U-Bahn, Tram)
const CLEAR = [1.66, 1.62, 1.55, 1.36];           // m Mindestabstand Gleismitte – Bahnsteigkante
const DECK = 1.3;                                 // m Bauhöhe eines Bahnsteigs, der über eine Straße führt
const C = {
  concrete: [0.72, 0.71, 0.68], top: [0.68, 0.67, 0.64], edge: [0.94, 0.94, 0.91], tact: [0.86, 0.85, 0.8], steel: [0.44, 0.47, 0.5], dark: [0.11, 0.11, 0.12], seam: [0.64, 0.66, 0.68], white: [0.93, 0.93, 0.91],
  wood: [0.6, 0.45, 0.32], glass: [0.52, 0.56, 0.56], rail: [0.72, 0.74, 0.76], granite: [0.6, 0.59, 0.57], lamp: [1, 0.96, 0.88], red: [0.72, 0.12, 0.12],
};
const ROOF = [[0.31, 0.38, 0.42], [0.5, 0.52, 0.53], [0.27, 0.42, 0.37], [0.62, 0.62, 0.6], [0.42, 0.27, 0.23]];
const BLUE = '#1a4a96';

// senkrechte Fläche zwischen zwei Punkten (von beiden Seiten sichtbar)
function pane(buf, x0, z0, x1, z1, y0, y1, col) {
  const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (z1 - z0) / l, nz = -(x1 - x0) / l, n = buf.count;
  buf.v(x0, y0, z0, nx, 0, nz, 0, 0, ...col); buf.v(x1, y0, z1, nx, 0, nz, 0, 0, ...col); buf.v(x1, y1, z1, nx, 0, nz, 0, 0, ...col); buf.v(x0, y1, z0, nx, 0, nz, 0, 0, ...col); buf.i.push(n, n + 2, n + 1, n, n + 3, n + 2);
}
// Viereck aus vier Punkten [x,y,z]
function quad(buf, a, b, c, d, n, col) {
  const s = buf.count; for (const p of [a, b, c, d]) buf.v(p[0], p[1], p[2], n[0], n[1], n[2], 0, 0, ...col);
  // Umlaufsinn passend zur Normale: zweiseitige Materialien drehen sie sonst um
  const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2], f = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
  if (f >= 0) buf.i.push(s, s + 1, s + 2, s, s + 2, s + 3); else buf.i.push(s, s + 2, s + 1, s, s + 3, s + 2);
}

// Wetterschutz aus Glas: Rückwand bei n (weg vom Gleis bzw. der Fahrbahn), Dach, Bank
export function shelter(hs, gl, x, z, tx, tz, nx, nz, y, len = 3.8, roof = C.steel) {
  const d = 1.5, P = (a, b) => [x + tx * a + nx * b, z + tz * a + nz * b], h = len / 2, a0 = P(-h, d / 2), a1 = P(h, d / 2), s0 = P(-h, -d * 0.25), s1 = P(h, -d * 0.25), L = gl.mat;
  gl.mat = 84; pane(gl, a0[0], a0[1], a1[0], a1[1], y + 0.18, y + 2.25, C.glass); pane(gl, a0[0], a0[1], s0[0], s0[1], y + 0.18, y + 2.25, C.glass); pane(gl, a1[0], a1[1], s1[0], s1[1], y + 0.18, y + 2.25, C.glass); gl.mat = L;
  hs.mat = M.METAL; for (let a = 0; a <= Math.round(len / 1.3); a++) { const p = P(-h + len * a / Math.round(len / 1.3), d / 2); beam(hs, [p[0], y, p[1]], [p[0], y + 2.3, p[1]], 0.06, 0.06, C.steel, [tx, tz]); }
  for (const p of [s0, s1]) beam(hs, [p[0], y, p[1]], [p[0], y + 2.3, p[1]], 0.06, 0.06, C.steel, [tx, tz]);
  const r0 = P(-h - 0.12, -0.12), r1 = P(h + 0.12, -0.12); hs.mat = M.PLAIN; beam(hs, [r0[0], y + 2.36, r0[1]], [r1[0], y + 2.36, r1[1]], d + 0.45, 0.11, roof, [nx, nz]);
  const b0 = P(-h * 0.62, d / 2 - 0.34), b1 = P(h * 0.62, d / 2 - 0.34); hs.mat = M.WOOD; beam(hs, [b0[0], y + 0.46, b0[1]], [b1[0], y + 0.46, b1[1]], 0.4, 0.05, C.wood, [nx, nz]);
}

// Verlauf eines Bahnsteigs: Schnitte quer zur langen Seite → Mitte, Breite, Richtung (auch gebogene Bahnsteige)
export function platformAxis(ring, o) {
  let { ux, uz } = o; if (ux < 0 || (ux === 0 && uz < 0)) { ux = -ux; uz = -uz; } const vx = -uz, vz = ux, sl = [], step = Math.max(4, Math.min(7, o.hl / 4)), cnt = Math.max(2, Math.round(o.hl * 2 / step)); let pm = 0;
  for (let i = 0; i <= cnt; i++) {
    const s = -o.hl + o.hl * 2 * Math.min(0.995, Math.max(0.005, i / cnt)), X = [], px = o.cx + ux * s, pz = o.cz + uz * s;
    for (let a = 0, b = ring.length - 2; a < ring.length; b = a, a += 2) { const sa = (ring[a] - px) * ux + (ring[a + 1] - pz) * uz, sb = (ring[b] - px) * ux + (ring[b + 1] - pz) * uz; if ((sa > 0) === (sb > 0)) continue; const t = sa / (sa - sb); X.push((ring[a] + (ring[b] - ring[a]) * t - px) * vx + (ring[a + 1] + (ring[b + 1] - ring[a + 1]) * t - pz) * vz); }
    X.sort((a, b) => a - b); let best = null; for (let q = 0; q + 1 < X.length; q += 2) { const w = X[q + 1] - X[q], m = (X[q] + X[q + 1]) / 2, v = w - Math.abs(m - pm) * 0.5; if (!best || v > best.v) best = { v, w, m }; }
    if (!best || best.w < 0.8) continue; pm = best.m; sl.push({ s, w: best.w, x: px + vx * best.m, z: pz + vz * best.m });
  }
  sl.forEach((q, i) => { const a = sl[Math.max(0, i - 1)], b = sl[Math.min(sl.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; q.tx = (b.x - a.x) / l; q.tz = (b.z - a.z) / l; q.nx = -q.tz; q.nz = q.tx; q.w *= Math.abs(q.nx * vx + q.nz * vz); });
  return { ux, uz, sl };
}

// Das Gelände unter Bahnsteigen und in ebenerdigen Hallen liegt auf Höhe der Gleise (sonst steckt der Bahnsteig im Einschnitt unter der Erde)
export function platformSegs(st, dem) {
  const out = []; if (!st.rails) return out;
  for (const p of st.rings) {
    if (!p.ring) continue; const o = obb(p.ring); if (!o || o.hl < 6 || o.hl > 240) continue; const { sl } = platformAxis(p.ring, o); let pr = null;
    for (const s of sl) {
      let h = 0, n = 0; for (const sd of [-1, 1]) { const r = st.rails.near(s.x + s.nx * s.w / 2 * sd, s.z + s.nz * s.w / 2 * sd, 5, (e) => !!e.h && !e.yard && !e.emb); if (r) { h += r.e.h[r.i] + (r.e.h[r.i + 1] - r.e.h[r.i]) * r.t; n++; } }
      if (!n && !pr) continue; const cur = { x: s.x, z: s.z, w: s.w, h: n ? h / n : pr.h }; if (cur.h - dem(s.x, s.z) > 2.6) { pr = null; continue; }
      if (pr) out.push({ ax: pr.x, az: pr.z, bx: cur.x, bz: cur.z, ha: pr.h, hb: cur.h, hw: Math.min(14, Math.max(pr.w, cur.w) / 2), rank: 4 }); pr = cur;
    }
  }
  for (const q of st.list) if (q.kind === 'shed' && q.hr < 2.6 && Number.isFinite(q.rail)) {
    const t = (q.t0 + q.t1) / 2, P = (s) => [s * q.ax - t * q.az, s * q.az + t * q.ax]; for (let s = q.s0; s < q.s1; s += 30) { const a = P(s), b = P(Math.min(q.s1, s + 30)); out.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], ha: q.rail, hb: q.rail, hw: (q.t1 - q.t0) / 2 - 1, rank: 4 }); }
  }
  return out;
}

// c: { T, k, size, edges, st (findStations), hs, gl, lights, signs, walks, hAt, urbanAt, land, nameAt }  →  Halteplätze der Züge
export function buildPlatforms(c) {
  const { size, edges, st, hs, gl, lights, signs, walks, hAt, urbanAt, nameAt, wide } = c, stops = [], faces = [], rails = st.rails, done = [];
  const own = (x, z, m = 0) => x >= m && z >= m && x < size - m && z < size - m, usable = (e) => !e.yard && !!e.h;
  if (rails) {
    const L = st.rings.map(p => p.ring ? { ...p, a: Math.abs(area(p.ring)) } : { ...p, a: 0 }).sort((a, b) => b.a - a.a);
    // kleine Flächen auf einem größeren Bahnsteig sind Treppen oder Aufzüge
    for (const p of L) { if (!p.ring) continue; const o = obb(p.ring); if (!o) continue; const host = L.find(q => q !== p && q.ring && q.a > p.a * 1.6 && inRing(q.ring, o.cx, o.cz) && !q.inner); if (host && p.a < 160) { p.inner = true; (host.stairs || (host.stairs = [])).push(p.ring); } }
    for (const p of L) if (!p.inner) platform(p);
  }
  numbers();
  bumpers();
  return stops;

  // Straße unter einem Bahnsteig der Höhe y: grob in der Nähe / genau an dieser Stelle (mit Gehwegen)
  function streetNear(x, z, y) { let hit = false; if (wide) wide.each(x, z, (e, i, u, d, h) => { if (!hit && h < y - 3.4 && e.prof.rank >= 2 && d < e.prof.width / 2 + 10) hit = true; }); return hit; }
  function overStreet(x, z, y, ax) {
    let hit = false; wide.each(x, z, (e, i, u, d, h) => {
      if (hit || h > y - 3.4 || e.prof.rank < 2) return; let m = 0.6 + (e.sw ? Math.max(e.sw[0], e.sw[1]) : 0);
      if (ax) { const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i]; if (Math.abs(dx * ax[0] + dz * ax[1]) > 0.88 * Math.hypot(dx, dz)) m = -Math.min(1.5, e.prof.width * 0.12); }   // Straße längs neben dem Bahnsteig: Die Mauer bleibt
      if (d < e.prof.width / 2 + m) hit = true;
    }); return hit;
  }
  // Durchfahrt unter dem Bahnsteig: Unterseite des Überbaus und Widerlager quer unter dem Bahnsteig
  function passage(edge, sl, topAt, ax) {
    const W = sl.reduce((a, q) => Math.max(a, q.w), 0), O = [], n = edge.length; hs.mat = M.CONCRETE;
    for (let i = 0; i < n; i++) { const p = edge[(i + n - 1) % n], q = edge[i]; if (q[3] && !p[3]) { let j = i, m = 0; while (edge[j % n][3] && m++ < n) j++; const e = edge[j % n], c = edge[Math.floor((i + j) / 2) % n]; O.push({ s: q, e, c }); } }
    for (const a of O) {
      let b = null, bd = W * 1.7 + 5; for (const q of O) { const d = Math.hypot(q.s[0] - a.e[0], q.s[1] - a.e[1]) + (q === a ? 6 : 0); if (d < bd) { bd = d; b = q; } } if (!b) continue;
      const A = a.e, B = b.s, l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l < 0.3) continue; let nx = (B[1] - A[1]) / l, nz = -(B[0] - A[0]) / l; if ((a.c[0] - A[0]) * nx + (a.c[1] - A[1]) * nz < 0) { nx = -nx; nz = -nz; }
      // Widerlager in Stücken: nie auf einer Fahrbahn
      const k = Math.max(1, Math.ceil(l / 1.1)), at = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t], lane = (q) => { const p = at((q + 0.5) / k); let hit = false; wide.each(p[0], p[1], (e, i, u, d, h) => { if (!hit && h < p[2] - 2.5 && h > hAt(p[0], p[1]) - 3 && d < e.prof.width / 2 + 0.2) hit = true; }); return hit; };
      for (let q = 0; q < k;) { const on = lane(q); let r = q + 1; while (r < k && lane(r) === on) r++; if (!on) { const F = at(q / k), G = at(r / k); quad(hs, [F[0], Math.min(hAt(F[0], F[1]) - 0.3, F[2] - DECK), F[1]], [G[0], Math.min(hAt(G[0], G[1]) - 0.3, G[2] - DECK), G[1]], [G[0], G[2] - 0.05, G[1]], [F[0], F[2] - 0.05, F[1]], [nx, 0, nz], C.concrete); } q = r; }
    }
    for (let i = 0; i + 1 < sl.length; i++) {
      const a = sl[i], b = sl[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z), m = Math.max(1, Math.ceil(l / 1.6)); if (!streetNear(a.x, a.z, a.y) && !streetNear(b.x, b.z, b.y)) continue;
      const P = (t, v) => { const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, w = (a.w + (b.w - a.w) * t) / 2 * v; return [x + (a.nx + (b.nx - a.nx) * t) * w, 0, z + (a.nz + (b.nz - a.nz) * t) * w]; }, Y = (p) => { p[1] = topAt(p[0], p[2]) - DECK; return p; };
      for (let q = 0; q < m; q++) { const t = (q + 0.5) / m, y = topAt(a.x, a.z), c = P(t, 0); if (!own(c[0], c[2]) || ![-1, 0, 1].some(v => { const p = P(t, v); return overStreet(p[0], p[2], y, ax); })) continue; quad(hs, Y(P(q / m, -1)), Y(P(q / m, 1)), Y(P((q + 1) / m, 1)), Y(P((q + 1) / m, -1)), [0, -1, 0], C.concrete); }
    }
  }

  function area(r) { let a = 0; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) a += r[j] * r[i + 1] - r[i] * r[j + 1]; return a / 2; }

  function platform(p) {
    let ring = p.ring;
    if (!ring) {   // einzelne Kante: 2,8 m tief, vom Gleis weg
      const l = p.line, n = l.length / 2, m = Math.floor((n - 1) / 2), dx = l[m * 2 + 2] - l[m * 2], dz = l[m * 2 + 3] - l[m * 2 + 1], q = Math.hypot(dx, dz) || 1, mx = (l[m * 2] + l[m * 2 + 2]) / 2, mz = (l[m * 2 + 1] + l[m * 2 + 3]) / 2; let sd = 0;
      const r = rails.near(mx, mz, 5, usable); if (!r) return; const rx = r.e.x[r.i] + (r.e.x[r.i + 1] - r.e.x[r.i]) * r.t - mx, rz = r.e.z[r.i] + (r.e.z[r.i + 1] - r.e.z[r.i]) * r.t - mz; sd = rx * -dz + rz * dx > 0 ? -1 : 1;
      const a = [], b = []; for (let i = 0; i < n; i++) { const u = Math.max(0, i - 1), v = Math.min(n - 1, i + 1); let ex = l[v * 2] - l[u * 2], ez = l[v * 2 + 1] - l[u * 2 + 1]; const w = Math.hypot(ex, ez) || 1; ex /= w; ez /= w; a.push(l[i * 2], l[i * 2 + 1]); b.unshift(l[i * 2] - ez * 2.8 * sd, l[i * 2 + 1] + ex * 2.8 * sd); }
      ring = Float64Array.from(a.concat(b)); void q;
    }
    const o = obb(ring); if (!o || o.hl * 2 < 12 || o.hw * 2 < 1.2 || o.hl > 240 || Math.abs(area(ring)) < 14) return;
    if (done.some(q => Math.hypot(q[0] - o.cx, q[1] - o.cz) < 3 && Math.abs(q[2] - o.hl) < 3)) return; done.push([o.cx, o.cz, o.hl]);
    const { ux, uz, sl } = platformAxis(ring, o); if (sl.length < 2) return;
    // Anliegende Gleise und ihre Höhe
    const adj = new Map(), H = []; let kind = 9;
    for (const q of sl) for (const side of [-1, 1]) {
      const x = q.x + q.nx * q.w / 2 * side, z = q.z + q.nz * q.w / 2 * side; let b = null; rails.each(x, z, 3.6, (e, i, t, d) => { if (!usable(e)) return; const cx = e.x[i] + (e.x[i + 1] - e.x[i]) * t, cz = e.z[i] + (e.z[i + 1] - e.z[i]) * t; if (((cx - q.x) * q.nx + (cz - q.z) * q.nz) * side < 0.2 || Math.abs((e.x[i + 1] - e.x[i]) * q.tx + (e.z[i + 1] - e.z[i]) * q.tz) < 0.7 * Math.hypot(e.x[i + 1] - e.x[i], e.z[i + 1] - e.z[i])) return; if (!b || d < b.d) b = { e, i, t, d }; });
      if (!b) continue; const a = adj.get(b.e) || { n: 0, side, i: b.i }; a.n++; adj.set(b.e, a); H.push([q.s, b.e.h[b.i] + (b.e.h[b.i + 1] - b.e.h[b.i]) * b.t]); kind = Math.min(kind, b.e.kind); q[side > 0 ? 'r' : 'l'] = b.e;
    }
    // Gleise einer anderen Ebene (Turmbahnhof) zählen nicht
    if (H.length > 3) { const m = H.map(q => q[1]).sort((a, b) => a - b)[H.length >> 1]; for (const q of sl) for (const v of ['l', 'r']) if (q[v]) { const e = q[v], r = rails.near(q.x + q.nx * q.w / 2 * (v === 'r' ? 1 : -1), q.z + q.nz * q.w / 2 * (v === 'r' ? 1 : -1), 4, (o) => o === e); if (r && Math.abs(e.h[r.i] - m) > 3.5) q[v] = null; } for (let i = H.length - 1; i >= 0; i--) if (Math.abs(H[i][1] - m) > 3.5) H.splice(i, 1); }
    // Ein Bahnsteig liegt auf einem guten Teil seiner Länge am Gleis; sonst gehört er zu einer Station darunter (S-Bahn-Tunnel)
    // (lange Steige neben Straßenbahngleisen sind ebenfalls solche: Straßenbahnsteige messen höchstens 90 m)
    if (sl.filter(q => q.l || q.r).length < Math.max(1, sl.length * (kind === 3 && o.hl > 45 ? 0.75 : 0.35))) return;
    // Oberfläche folgt der Neigung der Gleise
    let ms = 0, mh = 0; for (const [s, h] of H) { ms += s; mh += h; } ms /= H.length; mh /= H.length; let a = 0, b = 0; for (const [s, h] of H) { a += (s - ms) * (h - mh); b += (s - ms) * (s - ms); } const inc = b > 40 ? Math.max(-0.04, Math.min(0.04, a / b)) : 0;
    const topAt = (x, z) => mh + ((x - o.cx) * ux + (z - o.cz) * uz - ms) * inc + PLAT_H[kind] + (kind === 3 ? 0.03 : 0.2);
    for (const q of sl) { q.y = topAt(q.x, q.z); q.in = own(q.x, q.z); q.cov = !!st.covered(q.x, q.z); }
    if (globalThis.__steig) globalThis.__steig({ x: o.cx, z: o.cz, L: o.hl * 2, kind, inc, H, off: H.map(([s, h]) => h - mh - (s - ms) * inc), ids: [...adj.keys()].map(e => [e.keyA, e.keyB]) });

    // Umriss verfeinern und vom Lichtraum der Züge fernhalten, dann auf die eigene Kachel zuschneiden
    let R = [];
    for (let i = 0; i < ring.length; i += 2) { const j = (i + 2) % ring.length, dx = ring[j] - ring[i], dz = ring[j + 1] - ring[i + 1], n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 14)); for (let q = 0; q < n; q++) R.push([ring[i] + dx * q / n, ring[i + 1] + dz * q / n]); }
    for (const v of R) { const r = rails.near(v[0], v[1], 2.2, usable); if (!r || r.d < 0.35) continue; const lim = CLEAR[r.e.kind]; if (r.d >= lim) continue; const cx = r.e.x[r.i] + (r.e.x[r.i + 1] - r.e.x[r.i]) * r.t, cz = r.e.z[r.i] + (r.e.z[r.i + 1] - r.e.z[r.i]) * r.t; v[0] = cx + (v[0] - cx) * lim / r.d; v[1] = cz + (v[1] - cz) * lim / r.d; }
    R = clip(R, v => v[0]); R = clip(R, v => size - v[0]); R = clip(R, v => v[1]); R = clip(R, v => size - v[1]);
    if (R.length >= 3 && ringArea(R) > 4) {
      const flat = R.flat(), tr = earcut(flat), n = hs.count; hs.mat = M.SLABS;
      for (const v of R) hs.v(v[0], topAt(v[0], v[1]), v[1], 0, 1, 0, 0, 0, ...C.top); for (let i = 0; i < tr.length; i += 3) hs.i.push(n + tr[i], n + tr[i + 2], n + tr[i + 1]);
      const edge = [];   // Umlauf in Stücken: [x, z, y, liegt es über einer Straße?]
      for (let i = 0; i < R.length; i++) {
        const [x0, z0] = R[i], [x1, z1] = R[(i + 1) % R.length], l = Math.hypot(x1 - x0, z1 - z0), y0 = topAt(x0, z0), y1 = topAt(x1, z1); if (l < 0.05) continue; const rim = (x0 < 0.02 && x1 < 0.02) || (z0 < 0.02 && z1 < 0.02) || (x0 > size - 0.02 && x1 > size - 0.02) || (z0 > size - 0.02 && z1 > size - 0.02); if (rim) { edge.push([x0, z0, y0, false]); continue; }
        const ox = (z1 - z0) / l, oz = -(x1 - x0) / l, at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t];
        // neben der Straße Mauer bis zum Boden, über ihr nur der Überbau
        const wall = (a, b, open) => { const A = at(a), B = at(b), ga = open ? A[1] - DECK : Math.min(A[1] - DECK, hAt(A[0], A[2]) - 0.2), gb = open ? B[1] - DECK : Math.min(B[1] - DECK, hAt(B[0], B[2]) - 0.2); hs.mat = M.CONCRETE; quad(hs, [A[0], ga, A[2]], [B[0], gb, B[2]], B, A, [ox, 0, oz], C.concrete); };
        const m = streetNear(x0, z0, y0) || streetNear(x1, z1, y1) || streetNear((x0 + x1) / 2, (z0 + z1) / 2, y0) ? Math.max(1, Math.ceil(l / 1.4)) : 1; let from = 0, was = false;
        for (let q = 0; q < m; q++) { const p = at((q + 0.5) / m), now = m > 1 && overStreet(p[0], p[2], p[1], [ux, uz]), a = at(q / m); if (q && now !== was) { wall(from / m, q / m, was); from = q; } was = now; edge.push([a[0], a[2], a[1], now]); }
        wall(from / m, 1, was);
        // weiße Kante und Leitstreifen am Gleis
        const nr = rails.near((x0 + x1) / 2, (z0 + z1) / 2, 3.4, usable); if (!nr || l < 0.8) continue; hs.mat = M.PLAIN;
        for (const [d0, d1, col] of kind === 3 ? [[0, 0.3, C.edge]] : [[0.02, 0.16, C.edge], [0.85, 1.15, C.tact]]) quad(hs, [x0 - ox * d0, y0 + 0.012, z0 - oz * d0], [x1 - ox * d0, y1 + 0.012, z1 - oz * d0], [x1 - ox * d1, y1 + 0.012, z1 - oz * d1], [x0 - ox * d1, y0 + 0.012, z0 - oz * d1], [0, 1, 0], col);
      }
      if (edge.some(q => q[3])) passage(edge, sl, topAt, [ux, uz]);
    }
    // Halteplätze: Mitte des Bahnsteigs auf jedes anliegende, etwa parallele Gleis
    const nm = nameAt(o.cx, o.cz);
    for (const [e, q] of adj) {
      if (e.service || e.tunnel || q.n < 2) continue; const ex = e.x[Math.min(q.i + 1, e.x.length - 1)] - e.x[q.i], ez = e.z[Math.min(q.i + 1, e.z.length - 1)] - e.z[q.i], el = Math.hypot(ex, ez) || 1; if (Math.abs((ex * ux + ez * uz) / el) < 0.8) continue;
      let best = Infinity, bs = 0, acc = 0; for (let i = 0; i < e.x.length - 1; i++) { const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], l2 = dx * dx + dz * dz, ll = Math.sqrt(l2), t = l2 > 0 ? Math.max(0, Math.min(1, ((o.cx - e.x[i]) * dx + (o.cz - e.z[i]) * dz) / l2)) : 0, d = Math.hypot(e.x[i] + dx * t - o.cx, e.z[i] + dz * t - o.cz); if (d < best) { best = d; bs = acc + ll * t; } acc += ll; }
      stops.push({ edge: e, s: bs, kind: e.kind, name: nm, len: o.hl * 2, x: o.cx, z: o.cz });
    }
    furnish({ sl, kind, o, ux, uz, name: nm, topAt, stairs: (p.stairs || []).concat(p.holes || []), adj });
  }

  // ------------------------------------------------------------------ Ausstattung
  function furnish(q) {
    const { sl, kind, o, name } = q, h = (n) => hash32(Math.round(o.cx * 2), Math.round(o.cz * 2), n), L = o.hl * 2, urb = urbanAt(o.cx, o.cz);
    const both = sl.some(s => s.l) && sl.some(s => s.r), wide = sl.reduce((a, s) => a + s.w, 0) / sl.length, cov = sl.filter(s => s.cov).length / sl.length;
    // Mittellinie für Fußgänger
    if (wide > 2.6) { const l = []; for (const s of sl) if (s.in) l.push(s.x, s.y, s.z); walks.add(l, Math.max(1.2, Math.min(4, wide - 2.6)), kind < 3 ? 6 : 3); }
    if (kind === 3) { tram(q, wide, h); return; }
    // Treppenabgänge
    const stairs = []; for (const r of q.stairs) { const s = obb(r); if (s && s.hl > 0.8 && s.hw > 0.6 && own(s.cx, s.cz)) stairs.push({ ...s, hl: Math.min(s.hl, 11), hw: Math.min(s.hw, 3) }); }
    if (!stairs.length && both && L > 90 && wide > 5.4) { const s = sl[Math.floor(sl.length * (0.36 + h(1) * 0.28))]; if (s.in) stairs.push({ cx: s.x, cz: s.z, ux: s.tx, uz: s.tz, hl: 3.6, hw: 1.35, made: 1 }); }
    for (const s of stairs) if (s.hl > 1.4) stair(s, q.topAt(s.cx, s.cz), hash32(Math.round(s.cx * 3), Math.round(s.cz * 3), 5) < 0.5 ? 1 : -1);
    const onStair = (x, z, m = 0.4) => stairs.some(s => Math.abs((x - s.cx) * s.ux + (z - s.cz) * s.uz) < s.hl + m && Math.abs(-(x - s.cx) * s.uz + (z - s.cz) * s.ux) < s.hw + m);

    // Dach: große Bahnhöfe lang, kleine Halte nur Wetterschutz
    const big = L > 150 && urb > 0.45, want = cov > 0.6 ? 0 : big ? Math.min(L * 0.72, 230) : L > 70 && urb > 0.4 && wide > 3 ? Math.min(L * 0.45, 95) : 0, roofs = [];
    const run = (S, gap) => { let r = []; for (const s of S) { if (r.length && s.s - r[r.length - 1].s > gap) { if (r.length > 2) roofs.push(r); r = []; } r.push(s); } if (r.length > 2) roofs.push(r); };
    const mapped = st.roofAt ? sl.filter(s => !s.cov && s.w > 2 && st.roofAt(s.x, s.z)) : [];
    if (mapped.length > 2) run(mapped, 14);
    else if (want > 18) {
      let sc = stairs.length ? stairs.reduce((a, s) => a + (s.cx - o.cx) * q.ux + (s.cz - o.cz) * q.uz, 0) / stairs.length : (h(2) - 0.5) * L * 0.2; sc = Math.max(-o.hl + want / 2 + 3, Math.min(o.hl - want / 2 - 3, sc));
      run(sl.filter(s => !s.cov && s.w > 2.5 && Math.abs(s.s - sc) <= want / 2), 9);
    }
    const style = Math.floor(hash32(name ? name.length * 31 + name.charCodeAt(0) * 7 + name.charCodeAt(name.length - 1) : 5, 3, 7) * 4), col = ROOF[Math.floor(hash32(name ? name.charCodeAt(0) * 13 + name.length : 1, 8, 9) * ROOF.length)];
    for (const r of roofs) canopy(r, style, col, both, onStair);
    const roofed = (s) => roofs.some(r => r.includes(s)) || s.cov;

    // Leuchten, Bänke, Schilder, Automaten
    let nb = 0;
    sl.forEach((s, i) => {
      if (!s.in || i === 0 || i === sl.length - 1) return; const { x, z, y, tx, tz, nx, nz } = s, rf = roofed(s), side = both ? 0 : s.l ? 1 : -1, off = both ? 0 : side * (s.w / 2 - 0.55), px = x + nx * off, pz = z + nz * off, free = !onStair(px, pz, 0.9);
      if (!rf && i % 4 === 2 && free) { hs.mat = M.METAL; beam(hs, [px, y, pz], [px, y + 4.3, pz], 0.1, 0.1, C.steel, [tx, tz]); beam(hs, [px - nx * 0.7 * (both ? 1 : 0), y + 4.3, pz - nz * 0.7 * (both ? 1 : 0)], [px + nx * 0.7 * (both ? 1 : -side), y + 4.3, pz + nz * 0.7 * (both ? 1 : -side)], 0.18, 0.09, C.steel, [tx, tz]); glow(px + nx * 0.4 * (both ? 1 : -side), y + 4.23, pz + nz * 0.4 * (both ? 1 : -side), nx, nz, 0.3, 0.08); if (both) glow(px - nx * 0.4, y + 4.23, pz - nz * 0.4, nx, nz, 0.3, 0.08); }
      if (rf && !s.cov && i % 2 === 0) for (const d of s.w > 5 ? [-1, 1] : [0]) glow(x + nx * d * Math.min(1.7, s.w * 0.28), y + 3.24, z + nz * d * Math.min(1.7, s.w * 0.28), tx, tz, 0.75, 0.07);
      // Stationsname, etwa alle 40 m, blau mit weißer Schrift, parallel zum Gleis
      if (name && i % 6 === 3 && free) { const w = Math.max(1.5, Math.min(4.6, name.length * 0.21 + 0.5)), hang = rf && !s.cov; if (!hang) { hs.mat = M.METAL; for (const d of [-w * 0.42, w * 0.42]) beam(hs, [px + tx * d, y, pz + tz * d], [px + tx * d, y + 2.75, pz + tz * d], 0.07, 0.07, C.steel, [tx, tz]); } else { hs.mat = M.METAL; for (const d of [-w * 0.35, w * 0.35]) beam(hs, [px + tx * d, y + 2.8, pz + tz * d], [px + tx * d, y + 3.4, pz + tz * d], 0.04, 0.04, C.steel, [tx, tz]); }
        signs.push({ x: px + nx * 0.07, y: y + (hang ? 2.62 : 2.48), z: pz + nz * 0.07, nx, nz, w, h: 0.44, t: name, bg: BLUE, fg: '#ffffff', k: 'T', two: 1 }); }
      if (i % 6 === 5 && free && s.w > 2.2) { hs.mat = M.WOOD; beam(hs, [px - tx * 0.95, y + 0.46, pz - tz * 0.95], [px + tx * 0.95, y + 0.46, pz + tz * 0.95], 0.44, 0.06, C.wood, [nx, nz]); beam(hs, [px - tx * 0.95, y + 0.82, pz - tz * 0.95], [px + tx * 0.95, y + 0.82, pz + tz * 0.95], 0.05, 0.3, C.wood, [nx, nz]); hs.mat = M.METAL; for (const d of [-0.7, 0.7]) beam(hs, [px + tx * d, y, pz + tz * d], [px + tx * d, y + 0.45, pz + tz * d], 0.07, 0.3, C.steel, [tx, tz]); nb++; }
      if (i % 12 === 7 && free) { hs.mat = M.PLAIN; beam(hs, [px, y, pz], [px, y + 1.85, pz], 0.8, 0.55, hash32(i, nb, 3) < 0.5 ? [0.16, 0.24, 0.42] : [0.55, 0.12, 0.13], [tx, tz]); beam(hs, [px + tx * 1.3, y, pz + tz * 1.3], [px + tx * 1.3, y + 0.95, pz + tz * 1.3], 0.9, 0.34, [0.42, 0.44, 0.45], [tx, tz]); }
      if (i % 8 === 1 && free && L > 60) clock(px + tx * 1.4, y, pz + tz * 1.4, tx, tz, rf);
    });
    // Wetterschutz an Halten ohne Dach
    if (!roofs.length && cov < 0.4) for (const f of L > 110 ? [0.33, 0.68] : [0.45]) { const s = sl[Math.floor(sl.length * f)]; if (!s || !s.in || s.w < 2.2 || onStair(s.x, s.z, 2.4)) continue; const sd = both ? (h(4) < 0.5 ? 1 : -1) : s.l ? 1 : -1, d = both ? 0.2 : s.w / 2 - 0.95; shelter(hs, gl, s.x + s.nx * sd * d, s.z + s.nz * sd * d, s.tx, s.tz, s.nx * sd, s.nz * sd, s.y, 4.6, col); }
    // Wartende
    const n = Math.min(22, Math.round(L / 13 * (0.35 + urb))); for (let i = 0; i < n; i++) {
      const s = sl[1 + Math.floor(h(100 + i) * h(140 + i) ** 0.4 * (sl.length - 2))], g = h(120 + i); if (!s || !s.in) continue; const lim = Math.max(0, s.w / 2 - 1.3), d = both ? (g * 2 - 1) * lim : (s.l ? 1 : -1) * (g * lim - lim * 0.2), x = s.x + s.nx * d + s.tx * (h(160 + i) - 0.5) * 4, z = s.z + s.nz * d + s.tz * (h(160 + i) - 0.5) * 4; if (!own(x, z, 0.5) || onStair(x, z)) continue;
      const f = both ? (d > 0 ? 1 : -1) : s.l ? -1 : 1, a = (h(180 + i) - 0.5) * 1.5; walks.stand(x, q.topAt(x, z), z, s.nx * f + s.tx * a, s.nz * f + s.tz * a, i < n * 0.4 ? 1 : 0.5);
    }
    for (const side of [-1, 1]) { const m = sl.filter(s => (side > 0 ? s.r : s.l)); if (m.length < 2) continue; const s = m[Math.floor(m.length / 2)]; faces.push({ s, side, name, L, list: m, roofed }); }
  }
  function glow(x, y, z, dx, dz, a, b) { const n = lights.count, ex = -dz * b, ez = dx * b; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) lights.v(x + dx * a * u + ex * v, y, z + dz * a * u + ez * v, 0, -1, 0, 0, 0, ...C.lamp); lights.i.push(n, n + 2, n + 1, n, n + 3, n + 2); }

  // Uhr mit zwei Zifferblättern
  function clock(x, y, z, tx, tz, hang) {
    hs.mat = M.METAL; if (hang) beam(hs, [x, y + 2.9, z], [x, y + 3.4, z], 0.05, 0.05, C.steel, [tx, tz]); else beam(hs, [x, y, z], [x, y + 2.95, z], 0.09, 0.09, C.steel, [tx, tz]); hs.mat = M.PLAIN; const cy = y + (hang ? 2.6 : 3.2), nx = -tz, nz = tx;
    for (const f of [-1, 1]) for (const [r, d, col] of [[0.36, 0.07, C.dark], [0.32, 0.08, C.white]]) { const n = hs.count, fx = x + tx * d * f, fz = z + tz * d * f; hs.v(fx, cy, fz, tx * f, 0, tz * f, 0, 0, ...col); for (let a = 0; a <= 14; a++) { const w = a / 14 * Math.PI * 2; hs.v(fx + nx * Math.cos(w) * r, cy + Math.sin(w) * r, fz + nz * Math.cos(w) * r, tx * f, 0, tz * f, 0, 0, ...col); if (a) hs.i.push(n, n + a, n + a + 1); } }
    for (const f of [-1, 1]) for (const [a, l, w] of [[0.9, 0.16, 0.035], [2.3, 0.25, 0.025]]) { const fx = x + tx * 0.09 * f, fz = z + tz * 0.09 * f; beam(hs, [fx, cy, fz], [fx + nx * Math.cos(a) * l * f, cy + Math.sin(a) * l, fz + nz * Math.cos(a) * l * f], w, 0.01, C.dark, [tx, tz]); }
  }
  // Treppenabgang: dunkle Öffnung, Stufen, Brüstung an drei Seiten
  function stair(s, y, open) {
    const P = (a, b) => [s.cx + s.ux * a - s.uz * b, s.cz + s.uz * a + s.ux * b], Q = (a0, a1, b0, b1, yy, col) => { const p = [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)]; quad(hs, ...p.map(v => [v[0], yy, v[1]]), [0, 1, 0], col); };
    hs.mat = M.PLAIN; Q(-s.hl, s.hl, -s.hw, s.hw, y + 0.015, [0.05, 0.05, 0.055]); const n = Math.min(9, Math.floor(s.hl * 1.2)); for (let i = 0; i < n; i++) { const a = open * (s.hl - 0.1 - i * 0.32), g = 0.5 * (1 - i / n) ** 1.5; Q(Math.min(a, a - open * 0.26), Math.max(a, a - open * 0.26), -s.hw + 0.1, s.hw - 0.1, y + 0.022, [g, g, g * 0.98]); }
    const E = [[P(-s.hl, -s.hw), P(s.hl, -s.hw)], [P(-s.hl, s.hw), P(s.hl, s.hw)], [P(-open * s.hl, -s.hw), P(-open * s.hl, s.hw)]]; for (const [a, b] of E) { gl.mat = 96; pane(gl, a[0], a[1], b[0], b[1], y + 0.1, y + 1.0, C.glass); hs.mat = M.METAL; beam(hs, [a[0], y + 1.05, a[1]], [b[0], y + 1.05, b[1]], 0.07, 0.07, C.rail, null); beam(hs, [a[0], y + 0.05, a[1]], [b[0], y + 0.05, b[1]], 0.1, 0.12, C.steel, null); }
  }
  // Bahnsteigdach entlang der Schnitte r. style: 0/1 Schmetterling, 2 Satteldach auf Stahlstützen, 3 Glasdach
  function canopy(r, style, col, both, onStair) {
    const prof = (s) => { const w = Math.min(s.w / 2 - 0.15, 4.6), b = s.y + (style === 2 ? 3.35 : 3.3); return style < 2 ? [[-w, b + 0.62], [0, b], [w, b + 0.62]] : style === 2 ? [[-w, b], [0, b + 0.95], [w, b]] : [[-w, b + 0.28], [0, b + 0.2], [w, b + 0.28]]; };
    let pr = null; r.forEach((s, i) => {
      const p = prof(s).map(([d, y]) => [s.x + s.nx * d, y, s.z + s.nz * d, d]);
      if (pr) for (let a = 0; a < 2; a++) {
        const A = pr[a], B = p[a], D = p[a + 1], E = pr[a + 1], up = [s.nx * -Math.sign(D[1] - B[1]) * 0.18, 0.98, s.nz * -Math.sign(D[1] - B[1]) * 0.18];
        if (style === 3) { gl.mat = 96; quad(gl, A, B, D, E, up, C.glass); } else { hs.mat = M.SEAM; quad(hs, lift(A, 0.14), lift(B, 0.14), lift(D, 0.14), lift(E, 0.14), up, C.seam); hs.mat = style === 2 ? M.WOOD : M.PLAIN; quad(hs, A, B, D, E, [0, -1, 0], style === 2 ? C.wood : C.white); }
        const o = a ? [E, D] : [A, B]; hs.mat = M.PLAIN; beam(hs, lift(o[0], 0.05), lift(o[1], 0.05), 0.1, 0.36, col, null);
      }
      if (i === 0 || i === r.length - 1) { hs.mat = M.PLAIN; for (let a = 0; a < 2; a++) beam(hs, lift(p[a], 0.05), lift(p[a + 1], 0.05), 0.12, 0.34, col, [s.tx, s.tz]); }
      if (i % 2 === (r.length > 4 ? 1 : 0)) {
        const w = p[2][3], cols = style === 2 && w > 2.7 ? [-w * 0.5, w * 0.5] : both || style === 2 ? [0] : [s.l ? w * 0.55 : -w * 0.55];
        for (const d of cols) { const x = s.x + s.nx * d, z = s.z + s.nz * d; if (onStair(x, z, 0.1)) continue; const yt = style === 2 ? s.y + 3.35 + 0.95 * (1 - Math.abs(d) / w) : s.y + 3.3 + (style < 2 ? 0.62 : 0.1) * Math.abs(d) / w; hs.mat = M.METAL; beam(hs, [x, s.y, z], [x, yt, z], 0.22, 0.22, style === 2 ? col : C.steel, [s.tx, s.tz]); if (style !== 2) for (const f of [-1, 1]) beam(hs, [x, s.y + 2.55, z], [x + s.nx * f * Math.min(w * 0.6, 1.9), s.y + 3.3 + (style < 2 ? 0.36 : 0.2), z + s.nz * f * Math.min(w * 0.6, 1.9)], 0.12, 0.16, C.steel, [s.tx, s.tz]); }
        beam(hs, lift(p[0], -0.06), lift(p[1], -0.06), 0.1, 0.16, C.steel, [s.tx, s.tz]); beam(hs, lift(p[1], -0.06), lift(p[2], -0.06), 0.1, 0.16, C.steel, [s.tx, s.tz]);
      }
      pr = p;
    });
  }
  function lift(p, d) { return [p[0], p[1] + d, p[2]]; }

  // Straßenbahnhaltestelle: Wartehäuschen und ein paar Leute
  function tram(q, wide, h) {
    const { sl, o } = q, L = o.hl * 2, s = sl[Math.floor(sl.length * (0.4 + h(3) * 0.2))]; if (!s || wide < 1.7) return; const side = s.l && !s.r ? 1 : s.r && !s.l ? -1 : h(5) < 0.5 ? 1 : -1;
    if (s.in && wide > 2.1 && L > 17 && !s.cov) for (const f of L > 38 ? [-7, 7] : [0]) shelter(hs, gl, s.x + s.nx * side * (s.w / 2 - 0.85) + s.tx * f, s.z + s.nz * side * (s.w / 2 - 0.85) + s.tz * f, s.tx, s.tz, s.nx * side, s.nz * side, s.y, 4.2);
    const n = Math.round(1 + L / 13 * urbanAt(o.cx, o.cz)); for (let i = 0; i < n; i++) { const t = sl[Math.floor(h(100 + i) * sl.length)], d = (h(120 + i) - 0.5) * Math.max(0, t.w - 1.5), x = t.x + t.nx * d, z = t.z + t.nz * d; if (own(x, z, 0.5)) walks.stand(x, q.topAt(x, z), z, -t.nx * side + t.tx * (h(140 + i) - 0.5), -t.nz * side + t.tz * (h(140 + i) - 0.5), i < 2 ? 1 : 0.6); }
  }

  // ------------------------------------------------------------------ Gleisnummern: je Bahnhof quer durchgezählt
  function numbers() {
    const G = new Map(); for (const f of faces) { if (!f.name) continue; const a = G.get(f.name) || []; a.push(f); G.set(f.name, a); }
    for (const a of G.values()) {
      const r = a.reduce((m, f) => f.L > m.L ? f : m, a[0]).s, X = (f) => (f.s.x + f.s.nx * f.side * f.s.w / 2) * r.nx + (f.s.z + f.s.nz * f.side * f.s.w / 2) * r.nz; a.sort((p, q) => X(p) - X(q)); let no = 0, last = -1e9;
      for (const f of a) {
        const x = X(f); if (x - last > 1.5 || last < -1e8) no++; last = x; const L = f.list, col = { bg: BLUE, fg: '#ffffff' };
        for (const i of L.length > 16 ? [Math.floor(L.length * 0.25), Math.floor(L.length * 0.55), Math.floor(L.length * 0.85)] : [Math.floor(L.length / 2)]) { const s = L[i]; if (!s.in) continue; const d = f.side * Math.max(0.3, s.w / 2 - 1.75), px = s.x + s.nx * d, pz = s.z + s.nz * d, rf = f.roofed(s) && !s.cov; hs.mat = M.METAL; if (rf) beam(hs, [px, s.y + 2.95, pz], [px, s.y + 3.4, pz], 0.04, 0.04, C.steel, [s.tx, s.tz]); else beam(hs, [px, s.y, pz], [px, s.y + 3, pz], 0.08, 0.08, C.steel, [s.tx, s.tz]); signs.push({ x: px + s.tx * 0.08, y: s.y + 2.68, z: pz + s.tz * 0.08, nx: s.tx, nz: s.tz, w: 0.62, h: 0.62, t: String(no), ...col, k: 'P', two: 1 }); }
      }
    }
  }

  // ------------------------------------------------------------------ Prellböcke an Gleisenden
  function bumpers() {
    const deg = new Map(); for (const e of edges) for (const [k, cl] of [[e.keyA, e.clipA], [e.keyB, e.clipB]]) deg.set(k, (deg.get(k) || 0) + (cl ? 9 : 1));
    for (const e of edges) {
      if (e.tunnel || e.bridge || e.emb || e.kind > 2 || e.x.length < 2) continue; const n = e.x.length;
      for (const [i, j, k] of [[0, 1, e.keyA], [n - 1, n - 2, e.keyB]]) {
        if (deg.get(k) !== 1 || !own(e.x[i], e.z[i], 0.5)) continue; let dx = e.x[j] - e.x[i], dz = e.z[j] - e.z[i]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const x = e.x[i] + dx * 0.9, z = e.z[i] + dz * 0.9, y = e.h[i] + 0.2; hs.mat = M.PLAIN;
        for (const s of [-0.72, 0.72]) { beam(hs, [x - dz * s, y - 0.2, z + dx * s], [x - dz * s, y + 1.15, z + dx * s], 0.2, 0.24, C.steel, [dx, dz]); beam(hs, [x - dz * s - dx * 1.5, y - 0.1, z + dx * s - dz * 1.5], [x - dz * s, y + 0.95, z + dx * s], 0.14, 0.14, C.steel, null); }
        for (let q = 0; q < 5; q++) { const a = -1.15 + q * 0.46; beam(hs, [x - dz * a + dx * 0.16, y + 1.02, z + dx * a + dz * 0.16], [x - dz * (a + 0.46) + dx * 0.16, y + 1.02, z + dx * (a + 0.46) + dz * 0.16], 0.12, 0.34, q % 2 ? C.white : C.red, [dx, dz]); }
      }
    }
  }
}

// ------------------------------------------------------------------ Zugänge zu U- und S-Bahn
// c: { T, k, size, hs, gl, signs, coll, plots, near (RoadNear), blocked(x, z), hAt, land }
export function buildEntrances(c) {
  const { T, k, size, hs, gl, signs, coll, plots, near, blocked, hAt, land } = c, R = (T.stops || []).filter(p => p.cls === 'railway' && p.sub !== 'tram_stop'), placed = [];
  for (const p of T.pois) {
    if (p.cls !== 'entrance' || !/subway|train/.test(p.sub)) continue; const x = p.u * k, z = p.v * k; if (x < 4 || z < 4 || x > size - 4 || z > size - 4 || placed.some(q => Math.hypot(q[0] - x, q[1] - z) < 7)) continue;
    let b = null, bd = 420; for (const s of R) { const d = Math.hypot(s.u * k - x, s.v * k - z); if (d < bd && (p.sub !== 'subway_entrance' || s.sub === 'subway' || d < 160)) { bd = d; b = s; } }
    const U = b ? b.sub === 'subway' : p.sub === 'subway_entrance', de = land === 'de', bg = U ? (land === 'fr' ? '#f2c500' : BLUE) : de ? '#3f8f3a' : BLUE, t = U ? (de || land === 'eu' ? 'U' : 'M') : de ? 'S' : 'Bf', y = hAt(x, z) + 0.12;
    const free = (a, q) => !plots.at(a, q) && !blocked(a, q); if (!free(x, z)) continue; placed.push([x, z]);
    const r = near.near(x, z, 40), dirs = r ? [[r.tx, r.tz], [-r.tx, -r.tz], [-r.tz, r.tx], [r.tz, -r.tx]] : [[1, 0], [0, 1]]; let D = null;
    if (p.sub === 'subway_entrance' || bd > 60) for (const [ux, uz] of dirs) { let ok = true; for (const a of [-0.4, 1.4, 3.2, 5, 6.6]) for (const q of [-1.75, 0, 1.75]) if (!free(x + ux * a - uz * q, z + uz * a + ux * q)) ok = false; if (ok) { D = [ux, uz]; break; } }
    let mx = x, mz = z;
    if (D) {   // Treppe hinab: Brüstung an drei Seiten, dunkle Öffnung
      const [ux, uz] = D, P = (a, q) => [x + ux * a - uz * q, z + uz * a + ux * q], Q = (a0, a1, w, yy, col) => { const v = [P(a0, -w), P(a1, -w), P(a1, w), P(a0, w)]; hs.mat = M.PLAIN; quad(hs, ...v.map(e => [e[0], yy, e[1]]), [0, 1, 0], col); };
      Q(0, 6.2, 1.4, y + 0.02, [0.05, 0.05, 0.055]); for (let i = 0; i < 9; i++) { const g = 0.52 * (1 - i / 9) ** 1.4; Q(0.05 + i * 0.32, 0.31 + i * 0.32, 1.3, y + 0.03, [g, g, g * 0.98]); }
      for (const [a, e] of [[P(0, -1.5), P(6.3, -1.5)], [P(0, 1.5), P(6.3, 1.5)], [P(6.3, -1.5), P(6.3, 1.5)]]) { hs.mat = M.CONCRETE; beam(hs, [a[0], y + 0.42, a[1]], [e[0], y + 0.42, e[1]], 0.24, 1.0, C.granite, null); hs.mat = M.METAL; beam(hs, [a[0], y + 1.1, a[1]], [e[0], y + 1.1, e[1]], 0.06, 0.06, C.rail, null); }
      const f = [P(-0.1, -1.7), P(6.5, -1.7), P(6.5, 1.7), P(-0.1, 1.7)]; coll.off.push(coll.pts.length / 2); for (const v of f) coll.pts.push(v[0], v[1]); coll.h.push(y - 0.6, y + 1.1); [mx, mz] = P(0.1, 2.0);
    }
    const nx = D ? -D[0] : r ? r.tx : 1, nz = D ? -D[1] : r ? r.tz : 0; hs.mat = M.METAL; beam(hs, [mx, y - 0.3, mz], [mx, y + 3.2, mz], 0.09, 0.09, C.steel, [nx, nz]);
    signs.push({ x: mx + nx * 0.08, y: y + 3.55, z: mz + nz * 0.08, nx, nz, w: 0.8, h: 0.8, t, bg, fg: bg === '#f2c500' ? '#12306a' : '#ffffff', k: 'P', two: 1 });
    if (b && b.name && D) signs.push({ x: mx + nx * 0.08, y: y + 2.75, z: mz + nz * 0.08, nx, nz, w: Math.max(1.2, Math.min(2.8, b.name.length * 0.13 + 0.3)), h: 0.34, t: b.name.replace(/^U-Bahnhof /, ''), bg: BLUE, fg: '#ffffff', k: 'T', two: 1 });
  }
}
