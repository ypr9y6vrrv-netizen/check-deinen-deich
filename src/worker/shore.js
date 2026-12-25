// Bauwerke am Wasser: Stege, Fußgängerbrücken, Rohrdurchlässe unter Straßen (Gewässer: water.js)
import earcut from 'earcut';
import { M } from '../shared/surf.js';
import { classifyRings } from './mvt.js';

const WOOD = [0.55, 0.45, 0.34], PLANK = [0.66, 0.57, 0.45], STEEL = [0.34, 0.37, 0.38], CONC = [0.63, 0.62, 0.59], DARK = [0.012, 0.012, 0.012];
const PATH_W = { footway: 2.4, path: 2.2, cycleway: 2.8, pedestrian: 4.4, bridleway: 2.6, living_street: 3.4 };

// c: { T, k, size, water (Water), hAt, st (Bauteile), wide (Straßen), rails, walks, lots (befahrbare Flächen) }
export function buildShore({ T, k, size, water: W, hAt, st, wide, rails, walks, lots, lite = false }) {
  const level = (x, z) => { const l = W.W.level(x, z); return l === l ? l : null; }, tr = T.layers.transportation ? T.layers.transportation.features : [];
  const quad = (a, b, c, d, n, uv, col) => { const v = [a, b, c, d].map((p, i) => st.v(p[0], p[1], p[2], n[0], n[1], n[2], uv[i][0], uv[i][1], col[0], col[1], col[2])); st.quad(v[0], v[1], v[2], v[3]); };
  // Quader über (x, z) mit Achse (tx, tz): halbe Länge l, halbe Breite w, y0 … y1, ohne Unterseite
  const box = (x, z, tx, tz, l, w, y0, y1, mat, col) => {
    st.mat = mat; const P = (a, b, y) => [x + tx * a - tz * b, y, z + tz * a + tx * b], h = y1 - y0;
    quad(P(l, -w, y0), P(l, w, y0), P(l, w, y1), P(l, -w, y1), [tx, 0, tz], [[0, 0], [2 * w, 0], [2 * w, h], [0, h]], col); quad(P(-l, w, y0), P(-l, -w, y0), P(-l, -w, y1), P(-l, w, y1), [-tx, 0, -tz], [[0, 0], [2 * w, 0], [2 * w, h], [0, h]], col);
    quad(P(-l, w, y0), P(l, w, y0), P(l, w, y1), P(-l, w, y1), [-tz, 0, tx], [[0, 0], [2 * l, 0], [2 * l, h], [0, h]], col); quad(P(l, -w, y0), P(-l, -w, y0), P(-l, -w, y1), P(l, -w, y1), [tz, 0, -tx], [[0, 0], [2 * l, 0], [2 * l, h], [0, h]], col);
    quad(P(-l, -w, y1), P(l, -w, y1), P(l, w, y1), P(-l, w, y1), [0, 1, 0], [[0, 0], [2 * l, 0], [2 * l, 2 * w], [0, 2 * w]], col);
  };
  // Linienzug (m) in Punkte mit Richtung und Weg, nur innerhalb der Kachel; Lücken trennen
  const trace = (part, step) => {
    const runs = []; let cur = null, d = 0; const put = (x, z, tx, tz) => { if (x < 0 || z < 0 || x > size || z > size) { cur = null; return; } if (!cur) runs.push(cur = []); cur.push({ x, z, tx, tz, d }); };
    for (let i = 0; i + 3 < part.length; i += 2) {
      const ax = part[i] * k, az = part[i + 1] * k, dx = part[i + 2] * k - ax, dz = part[i + 3] * k - az, l = Math.hypot(dx, dz); if (l < 0.05) continue; let a = 0, b = 1;   // auf die Kachel zuschneiden
      for (const [p, q] of [[ax, dx], [az, dz]]) for (const [n, s] of [[0, 1], [size, -1]]) { const u = (p - n) * s, v = u + q * s; if (u < 0 && v < 0) a = 2; else if (u < 0) a = Math.max(a, u / (u - v)); else if (v < 0) b = Math.min(b, u / (u - v)); }
      if (a >= b) { cur = null; d += l; continue; } if (a > 0) cur = null; const m = Math.max(1, Math.ceil(l * (b - a) / step)), e = 1e-9, cl = (v) => Math.max(0, Math.min(size, v));
      for (let q = cur ? 1 : 0; q <= m; q++) { const t = a + (b - a) * q / m; const d0 = d; d += l * t; put(cl(ax + dx * t), cl(az + dz * t), dx / l, dz / l); d = d0; } d += l; if (b < 1 - e) cur = null;
    }
    for (const r of runs) for (let i = 1; i < r.length - 1; i++) { const a = r[i - 1], b = r[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z); if (l > 1e-3) { r[i].tx = (b.x - a.x) / l; r[i].tz = (b.z - a.z) / l; } }
    return runs.filter(r => r.length > 1);
  };
  // Laufsteg entlang der Punkte r (mit y): Belag, Seiten, Untersicht
  const slab = (r, w, th, mat, col, side) => {
    for (let i = 1; i < r.length; i++) {
      const a = r[i - 1], b = r[i], P = (p, o, y) => [p.x - p.tz * o, y, p.z + p.tx * o], len = b.d - a.d, n = Math.hypot(len, b.y - a.y) || 1, up = [-(b.y - a.y) / n * a.tx, len / n, -(b.y - a.y) / n * a.tz]; st.mat = mat;
      quad(P(a, -w, a.y), P(b, -w, b.y), P(b, w, b.y), P(a, w, a.y), up, [[0, a.d], [0, b.d], [2 * w, b.d], [2 * w, a.d]], col); st.mat = side[0]; const sc = side[1];
      for (const s of [-1, 1]) quad(P(a, s * w, a.y - th), P(b, s * w, b.y - th), P(b, s * w, b.y), P(a, s * w, a.y), [-a.tz * s, 0, a.tx * s], [[a.d, 0], [b.d, 0], [b.d, th], [a.d, th]], sc);
      quad(P(a, w, a.y - th), P(b, w, b.y - th), P(b, -w, b.y - th), P(a, -w, a.y - th), [0, -1, 0], [[0, a.d], [0, b.d], [2 * w, b.d], [2 * w, a.d]], sc.map(v => v * 0.5));
      if (lots) lots.push(...P(a, -w, a.y), ...P(b, -w, b.y), ...P(b, w, b.y), ...P(a, w, a.y));
    }
  };
  const count = { piers: 0, bridges: 0, pipes: 0, at: [] };

  // ---------------------------------------------------------------- Stege
  // Geschlossene Linien sind Umrisse: als Fläche bauen, sofern dort nicht schon eine liegt
  const deck = tr.filter(f => f.props.class === 'pier' && f.type === 3 && f.geom).flatMap(f => f.geom), has = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
  const covered = (p) => { let n = 0, m = 0; for (let i = 2; i < p.length; i += 2) { const x = (p[i] + p[i - 2]) / 2, y = (p[i + 1] + p[i - 1]) / 2; m++; if (deck.some(r => has(r, x, y))) n++; } return n > m * 0.6; }, ringed = (p) => p.length > 7 && Math.hypot(p[0] - p[p.length - 2], p[1] - p[p.length - 1]) * k < 0.5;
  for (const f of tr) {
    if (f.props.class !== 'pier' || !f.geom) continue; const open = f.type === 2 ? f.geom.filter(p => !ringed(p) && !(deck.length && covered(p))) : null, areas = f.type === 2 ? f.geom.filter(p => ringed(p) && !covered(p)).map(p => ({ outer: p.slice(0, -2) })) : f.type === 3 ? classifyRings(f.geom) : [];
    if (open) for (const part of open) for (const r of trace(part, 4)) {
      let ok = false; for (const p of r) { const L = level(p.x, p.z), s = W.at(p.x, p.z); if (L === null) { p.y = null; continue; } const g = hAt(p.x, p.z) + 0.06, t = Math.max(0, Math.min(1, -s / 7)); p.y = s > 0 ? Math.max(g, L + 0.8) : g + (L + 0.8 - g) * t; if (s < -1) ok = true; } if (!ok) continue; const q = r.filter(p => p.y !== null); if (q.length < 2) continue; count.piers++;
      slab(q, 1.15, 0.2, M.WOOD, PLANK, [M.WOOD, WOOD]); if (walks) walks.add(q.flatMap(p => [p.x, p.y, p.z]), 1.5, 0.3);
      let next = 1; for (const p of q) if (p.d - q[0].d >= next) { next = p.d - q[0].d + (lite ? 10 : 5); if (W.at(p.x, p.z) < 0) for (const s of [-1, 1]) box(p.x - p.tz * 1.2 * s, p.z + p.tx * 1.2 * s, p.tx, p.tz, 0.11, 0.11, level(p.x, p.z) - 1.9, p.y + (s > 0 ? 0.85 : 0.12), M.WOOD, WOOD); }
    }
    for (const p of areas) {
      let R = []; for (let i = 0; i < p.outer.length; i += 2) R.push([p.outer[i] * k, p.outer[i + 1] * k]); for (const [c, n, s] of [[0, 0, 1], [0, size, -1], [1, 0, 1], [1, size, -1]]) R = clip(R, c, n, s); if (R.length < 3) continue;
      let A = 0, wet = 0, L0 = null; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { A += R[j][0] * R[i][1] - R[i][0] * R[j][1]; if (W.at((R[i][0] + R[j][0]) / 2, (R[i][1] + R[j][1]) / 2) < -0.5) wet++; const l = level(R[i][0], R[i][1]); if (l !== null) L0 = l; } A /= 2; if (L0 === null || !wet || Math.abs(A) < 3) continue; if (A < 0) R.reverse(); A = Math.abs(A);
      const big = A > 420, mat = big ? M.CONCRETE : M.WOOD, col = big ? CONC : PLANK, sc = big ? CONC.map(v => v * 0.8) : WOOD, th = big ? 0.7 : 0.24, up = big ? 1.15 : 0.8, T3 = earcut(R.flat()); let best = 0, ax = 1, az = 0; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const dx = R[i][0] - R[j][0], dz = R[i][1] - R[j][1], l = Math.hypot(dx, dz); if (l > best) { best = l; ax = dx / l; az = dz / l; } }
      st.mat = mat; count.piers++; const ys = R.map(([x, z]) => (level(x, z) ?? L0) + up), V = R.map(([x, z], i) => st.v(x, ys[i], z, 0, 1, 0, -x * az + z * ax, x * ax + z * az, col[0], col[1], col[2])); for (let i = 0; i < T3.length; i += 3) { st.tri(V[T3[i]], V[T3[i + 1]], V[T3[i + 2]]); if (lots) lots.push(...[0, 1, 2, 2].flatMap(q => { const e = T3[i + q]; return [R[e][0], ys[e], R[e][1]]; })); }
      let d = 0, next = 1.5; for (let i = 0; i < R.length; i++) {
        const j = (i + 1) % R.length, a = R[i], b = R[j], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.05) continue; const tx = dx / l, tz = dz / l, rim = (v, c) => Math.abs(a[c] - v) < 0.01 && Math.abs(b[c] - v) < 0.01; if (rim(0, 0) || rim(size, 0) || rim(0, 1) || rim(size, 1)) { d += l; continue; }   // an der Kachelgrenze geht der Steg weiter
        st.mat = mat; quad([a[0], ys[i] - th, a[1]], [b[0], ys[j] - th, b[1]], [b[0], ys[j], b[1]], [a[0], ys[i], a[1]], [tz, 0, -tx], [[0, 0], [l, 0], [l, th], [0, th]], sc);
        for (; next < d + l; next += (big ? 9 : 5) * (lite ? 2 : 1)) { const t = (next - d) / l, x = a[0] + dx * t, z = a[1] + dz * t, w = big ? 0.24 : 0.12; if (W.at(x, z) < 0.5) box(x + tz * w * 0.4, z - tx * w * 0.4, tx, tz, w, w, ys[i] - up - 1.9, ys[i] + (big ? 1.4 : Math.round(next / 5) % 3 ? 0.14 : 0.85), big ? M.METAL : M.WOOD, big ? STEEL : WOOD); } d += l;
      }
    }
  }

  // ---------------------------------------------------------------- Fußgängerbrücken über Wasser
  for (const f of tr) {
    const sub = f.props.subclass; if (f.type !== 2 || !f.geom || f.props.class !== 'path' || f.props.brunnel !== 'bridge' || !PATH_W[sub] || f.props.indoor) continue; const w = PATH_W[sub] / 2;
    for (const part of f.geom) for (const r of trace(part, lite ? 4 : 2)) {
      let wet = 0, no = 0; for (const p of r) {
        const s = p.s = W.at(p.x, p.z), L = level(p.x, p.z), g = p.g = hAt(p.x, p.z); if (s < 0) wet++; p.lo = s < 0 && L !== null ? Math.max(L + 0.95, Math.min(g, L + 1.1)) : g + 0.07; p.y = Math.max(g, L === null ? -Infinity : L + 0.65) + 0.09 + Math.min(1.15, Math.max(0, -s) * 0.1);
        if (wide) wide.each(p.x, p.z, (e, i, u, d, h) => { if (e.brunnel === 'tunnel') return; const o = d - e.prof.width / 2; if (e.brunnel === 'bridge' ? o < 5 && Math.abs(h - p.y) < 5 : o < 0.6 && Math.abs(h - p.y) < 5) no++; }); if (rails && rails.near && rails.near(p.x, p.z, 3)) no++;
      }
      if (wet < 2 || no > r.length * 0.12) continue; count.bridges++;
      { // sanft gewölbt von Ufer zu Ufer; die Enden hängen nur vom Ort ab (Anschluss an das nächste Stück und die Nachbarkachel)
        const A = r[0], B = r[r.length - 1], len = B.d - A.d || 1, t = (p) => (p.d - A.d) / len, base = (p) => A.y + (B.y - A.y) * t(p); let c = Math.min(0.8, len * 0.02); for (const p of r) { const q = 4 * t(p) * (1 - t(p)); if (q > 0.15) c = Math.max(c, (p.lo - base(p)) / q); } c = Math.min(c, 2.6, len * 0.09);
        for (const p of r) if (p !== A && p !== B) p.y = Math.max(base(p) + c * 4 * t(p) * (1 - t(p)), p.g + 0.05);
      } const wood = r[r.length - 1].d - r[0].d < 26, th = wood ? 0.28 : 0.42;
      slab(r, w, th, wood ? M.WOOD : M.CONCRETE, wood ? PLANK : CONC, wood ? [M.WOOD, WOOD] : [M.METAL, STEEL]); if (walks) walks.add(r.flatMap(p => [p.x, p.y, p.z]), w * 2 - 0.7, 1.2);
      // Geländer: Pfosten, Handlauf, zwei Füllstäbe
      const col = wood ? WOOD : STEEL, mat = wood ? M.WOOD : M.METAL; for (const s of [-1, 1]) {
        const o = s * (w - 0.07), P = (p, y, q = 0) => [p.x - p.tz * (o + q), p.y + y, p.z + p.tx * (o + q)], n = (p) => [-p.tz * s, 0, p.tx * s]; st.mat = mat;
        for (let i = 0; i < r.length; i++) {
          const p = r[i], h = wood ? 0.05 : 0.03, a = P(p, 0), X = [p.tx * h, p.tz * h]; { quad([a[0] - X[0], a[1], a[2] - X[1]], [a[0] + X[0], a[1], a[2] + X[1]], [a[0] + X[0], a[1] + 1.08, a[2] + X[1]], [a[0] - X[0], a[1] + 1.08, a[2] - X[1]], n(p), [[0, 0], [2 * h, 0], [2 * h, 1], [0, 1]], col); const b = P(p, 0, h), c = P(p, 0, -h); quad(b, c, [c[0], c[1] + 1.08, c[2]], [b[0], b[1] + 1.08, b[2]], [p.tx, 0, p.tz], [[0, 0], [2 * h, 0], [2 * h, 1], [0, 1]], col); }
          if (!i) continue; const q = r[i - 1], L = p.d - q.d; for (const [y0, y1] of lite ? [[1.0, 1.1], [0.5, 0.58]] : wood ? [[1.0, 1.1], [0.62, 0.72], [0.26, 0.36]] : [[1.02, 1.08], [0.72, 0.75], [0.46, 0.49], [0.2, 0.23]]) quad(P(q, y0), P(p, y0), P(p, y1), P(q, y1), n(p), [[0, 0], [L, 0], [L, y1 - y0], [0, y1 - y0]], col);
          { const y = 1.09, t = 0.045; quad(P(q, y, -t), P(p, y, -t), P(p, y, t), P(q, y, t), [0, 1, 0], [[0, 0], [L, 0], [L, 0.1], [0, 0.1]], col); }
        }
      }
      // Stützen, Widerlager
      let last = r[0].d; for (const p of r) if (p.s < -3 && p.d - last > 13 && r[r.length - 1].d - p.d > 6) { last = p.d; const L = level(p.x, p.z); if (L === null) continue; if (wood) for (const s of [-1, 1]) box(p.x - p.tz * (w - 0.25) * s, p.z + p.tx * (w - 0.25) * s, p.tx, p.tz, 0.13, 0.13, L - 2.2, p.y - th, M.WOOD, WOOD); else box(p.x, p.z, p.tx, p.tz, 0.28, w * 0.8, L - 2.6, p.y - th, M.CONCRETE, CONC); }
      for (const p of [r[0], r[r.length - 1]]) if (p.x > 0.1 && p.z > 0.1 && p.x < size - 0.1 && p.z < size - 0.1) box(p.x, p.z, p.tx, p.tz, 0.35, w + 0.12, hAt(p.x, p.z) - 1.2, p.y - 0.03, M.CONCRETE, CONC);
    }
  }

  // ---------------------------------------------------------------- Rohrdurchlässe: Stirnwand mit Rohr, wo ein Bach unter einem Damm verschwindet
  const seen = []; const mouth = (x, z, dx, dz, hw) => {   // (x, z): Uferlinie, (dx, dz): vom Wasser ins Land
    if (x < 0.5 || z < 0.5 || x > size - 0.5 || z > size - 0.5 || seen.some(q => Math.hypot(q[0] - x, q[1] - z) < 2.5)) return; const L = level(x, z); if (L === null) return; const top = hAt(x, z), r = top - L; if (r < 0.45) return; seen.push([x, z]); count.at.push([x, z, dx, dz]); count.pipes++;
    const m = Math.max(0.5, W.half(x - dx * 1.5, z - dz * 1.5)), wl = W._profile(W.kindAt(x - dx, z - dz), r, m, W.wall(x, z))[0], rad = Math.max(0.26, Math.min(1.2, m * 0.6, r * 0.82 - 0.12)), wide = Math.max(rad, Math.min(3, m * 0.42)), o = Math.max(0.06, wl * 0.92), px = x - dx * o, pz = z - dz * o, ny = L + Math.min(r - 0.03, rad + 0.24), hwid = Math.min(wide + 0.8, Math.max(wide + 0.2, m * 0.95)), cy = L + rad * 0.05, back = Math.max(0.14, o * 0.42 + 0.1);
    box(px + dx * back, pz + dz * back, dx, dz, back, hwid, L - 1.2, ny, M.CONCRETE, CONC);
    const N = 16, at = (a, R, d) => [px - dx * d - dz * Math.cos(a) * (wide + R - rad), cy + Math.sin(a) * R, pz - dz * d + dx * Math.cos(a) * (wide + R - rad)], n = [-dx, 0, -dz];
    for (let i = 0; i < N; i++) { const a = i / N * 6.28319, b = (i + 1) / N * 6.28319, R1 = rad + 0.12; st.mat = M.CONCRETE; const c = CONC.map(v => v * 0.86); quad(at(a, rad, 0.12), at(b, rad, 0.12), at(b, R1, 0.12), at(a, R1, 0.12), n, [[0, 0], [0.4, 0], [0.4, 0.1], [0, 0.1]], c); const mid = (a + b) / 2, rn = [-dz * Math.cos(mid), Math.sin(mid), dx * Math.cos(mid)]; quad(at(a, R1, 0), at(b, R1, 0), at(b, R1, 0.12), at(a, R1, 0.12), rn, [[0, 0], [0.4, 0], [0.4, 0.1], [0, 0.1]], c); st.mat = M.PLAIN; { const c0 = [px - dx * 0.015, cy, pz - dz * 0.015]; quad(c0, c0, at(b, rad, 0.015), at(a, rad, 0.015), n, [[0, 0], [0, 0], [0, 0], [0, 0]], DARK); } }
  };
  const pipes = new Set(), key = (x, z) => Math.round(x) + '/' + Math.round(z); if (T.layers.waterway) for (const f of T.layers.waterway.features) if (f.type === 2 && f.geom && f.props.brunnel === 'tunnel') for (const p of f.geom) { pipes.add(key(p[0], p[1])); pipes.add(key(p[p.length - 2], p[p.length - 1])); }
  const own = W.W.tiles[0].src.lines; for (const l of own) {
    const p = l.p, n = p.length; let was = null, wx = 0, wz = 0;
    for (let i = 0; i + 3 < n; i += 2) { const ax = p[i] * k, az = p[i + 1] * k, dx = p[i + 2] * k - ax, dz = p[i + 3] * k - az, L = Math.hypot(dx, dz); if (L < 0.05) continue; const m = Math.max(1, Math.ceil(L / (W.g * 0.5))); for (let q = was === null ? 0 : 1; q <= m; q++) { const x = ax + dx * q / m, z = az + dz * q / m, s = W.at(x, z) < 0; if (was !== null && s !== was) { const mx = (x + wx) / 2, mz = (z + wz) / 2; mouth(mx, mz, was ? dx / L : -dx / L, was ? dz / L : -dz / L, l.hw); } was = s; wx = x; wz = z; } }
    for (const [a, b] of [[0, 2], [n - 2, n - 4]]) if (pipes.has(key(p[a], p[a + 1]))) { const x = p[a] * k, z = p[a + 1] * k, L = Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1]) || 1, dx = (p[a] - p[b]) / L, dz = (p[a + 1] - p[b + 1]) / L; for (let d = 0; d < 7; d += 0.4) if (W.at(x + dx * d, z + dz * d) > 0) { if (d > 0) mouth(x + dx * d, z + dz * d, dx, dz, l.hw); break; } }
  }
  return count;
}

// Vieleck an einer Achse beschneiden: c Koordinate, n Grenze, s Seite, die bleibt
function clip(R, c, n, s) {
  const o = []; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const a = (R[j][c] - n) * s, b = (R[i][c] - n) * s; if (a < 0 !== b < 0) { const t = a / (a - b), q = [R[j][0] + (R[i][0] - R[j][0]) * t, R[j][1] + (R[i][1] - R[j][1]) * t]; q[c] = n; o.push(q); } if (b >= 0) o.push(R[i]); } return o;
}
