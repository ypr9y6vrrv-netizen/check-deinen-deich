// Vorgärten: Zufahrten und Wege zur Haustür, Hecken und Zäune an der Straße und zwischen den Grundstücken, Mülltonnen
import { M } from '../shared/surf.js';
import { hash32 } from '../shared/geo.js';
import { KERB } from '../shared/roadclasses.js';
import { RectGrid } from './plots.js';
import { trimmedAxis, axisVectors } from './junctions.js';
import { box } from './buildings.js';

const GREEN = [[0.4, 0.5, 0.27], [0.34, 0.45, 0.24], [0.45, 0.52, 0.29], [0.37, 0.43, 0.26]];
const WOODS = [[0.62, 0.5, 0.38], [0.52, 0.42, 0.33], [0.72, 0.68, 0.6], [0.44, 0.38, 0.33]];
const LIDS = [[0.12, 0.13, 0.13], [0.16, 0.3, 0.55], [0.86, 0.72, 0.12], [0.36, 0.24, 0.14]];
const PAVES = [[0.6, 0.57, 0.53], [0.56, 0.47, 0.42], [0.66, 0.64, 0.6], [0.53, 0.52, 0.51]];

// Zufahrt je Haus: b.drive = [x, z an der Hauswand, px, pz auf der Straßenachse, Breite]
export function driveways(plots) {
  for (const b of plots.list) {
    const r = b.D && b.D.road, ty = b.D && b.D.type; if (!r || b.front === undefined || b.front < 0 || r.d > 34 || (ty !== 'house' && ty !== 'garage' && ty !== 'block' && ty !== 'barn')) continue;
    const g = b.ring, i = b.front, j = (i + 1) % (g.length / 2), h = hash32(b.S.a, b.S.b, 51), wide = ty === 'garage' || ty === 'barn', f = b.doorF ?? (wide ? 0.5 : 0.28 + h * 0.44);   // zur Haustür
    const x = g[i * 2] + (g[j * 2] - g[i * 2]) * f, z = g[i * 2 + 1] + (g[j * 2 + 1] - g[i * 2 + 1]) * f;
    const s = (r.x - x) * r.tx + (r.z - z) * r.tz, px = r.x - r.tx * s, pz = r.z - r.tz * s;   // Lot auf die Straße
    if (Math.hypot(px - x, pz - z) > 42) continue;
    b.drive = [x, z, px, pz, wide || (ty === 'house' && hash32(b.S.a, b.S.b, 52) < 0.35) ? 3 : 1.5];
  }
}

// dt: Kleinteile (werfen Schatten, nur in der Nähe sichtbar), pave: Beläge
// c: { plots, borders (Außenkanten der Gehwege), edges, occ (RoadIndex), walks, hAt, drape, R (regionOf), size, detail }
export function buildYards(dt, pave, c) {
  const { plots, hAt, R, occ, size } = c, laid = new RectGrid(16);
  for (const b of plots.list) if (b.own && b.drive) drive(b);
  if (!c.detail) return;
  // Fußwege queren Grundstücksgrenzen: dort bleibt der Zaun offen
  const cells = new Set(), CK = (x, z) => Math.floor(x / 1.5) * 65536 + Math.floor(z / 1.5);
  for (const [p] of c.paths) for (let i = 0; i + 5 < p.length; i += 3) { const l = Math.hypot(p[i + 3] - p[i], p[i + 5] - p[i + 2]), n = Math.ceil(l); for (let q = 0; q <= n; q++) cells.add(CK(p[i] + (p[i + 3] - p[i]) * q / (n || 1), p[i + 2] + (p[i + 5] - p[i + 2]) * q / (n || 1))); }
  const onPath = (x, z) => { for (let a = -1.5; a < 2; a += 1.5) for (let b = -1.5; b < 2; b += 1.5) if (cells.has(CK(x + a, z + b))) return true; return false; };
  for (const b of c.borders) run(b.p, b.s);
  // Dörfer: Straßen ohne Gehweg
  for (const e of c.edges) {
    if (e.walk || e.brunnel || e.prof.ramp || e.prof.rank < 4 || e.prof.rank > 6 || e.urb < 0.1 || e.urb > 0.5 || e.prof.slot === 5) continue;
    const G = trimmedAxis(e), n = G.x.length; if (n < 2 || G.cum[n - 1] < 12) continue;
    const V = axisVectors(G, null, null);
    for (const s of [-1, 1]) {
      let p = []; const o = (e.prof.width / 2 + 1.7) * s, end = () => { if (p.length >= 8) run(p, s); p = []; };
      for (let i = 0; i < n; i++) { const x = G.x[i] + V.rx[i] * o * V.sc[i], z = G.z[i] + V.rz[i] * o * V.sc[i]; if (occ.occupied(x, z, G.h[i], e, null, 2.4, 0.6)) end(); else p.push(x, G.h[i] + (e.lift || 0.1), z, G.cum[i]); }
      end();
    }
  }

  // Zufahrt: Pflaster von der Hauswand bis unter die Gehwegkante (bzw. bis an die Fahrbahn), folgt dem Gelände
  function drive(b) {
    const [x, z, px, pz, w] = b.drive, r = b.D.road, e = r.e, L = Math.hypot(px - x, pz - z), tw = e.walk ? e.walk.tw : 0, end = L - e.prof.width / 2 - tw + (tw ? 0.25 : 0.1);
    if (end < 1.2 || (tw && e.urb > 0.58 && end < 8.9)) return;   // dort liegt schon das Pflaster vor den Häusern
    const tx = (px - x) / L, tz = (pz - z) / L, h = hash32(b.S.a, b.S.b, 53), yE = e.h[r.i] + (e.h[r.i + 1] - e.h[r.i]) * r.t + (e.lift || 0.1) + (tw ? KERB - 0.03 : -0.03);
    if (occ.occupied(x + tx * end * 0.5, z + tz * end * 0.5, yE, e, null, 3, 0.4)) return;
    const dy = yE - hAt(x + tx * end, z + tz * end), up = dy > 0.25, n = Math.max(2, Math.ceil(end / (up ? 1.5 : 3.2))), soft = Math.min(end, Math.max(2.6, dy * 5)); if (Math.abs(dy) > 1.3) return;   // Stützmauer oder hohe Böschung dazwischen
    // Kreuzt sie eine andere Zufahrt, liegt sie ein wenig höher (gleich hohe Flächen flimmern)
    const box = { x0: Math.min(x, x + tx * end) - w / 2, x1: Math.max(x, x + tx * end) + w / 2, z0: Math.min(z, z + tz * end) - w / 2, z1: Math.max(z, z + tz * end) + w / 2, up: 0 }, used = new Set();
    for (let a = box.x0; ; a = Math.min(box.x1, a + 15)) { for (let b2 = box.z0; ; b2 = Math.min(box.z1, b2 + 15)) { for (const o of laid.at(a, b2) || []) if (o.x0 < box.x1 && o.x1 > box.x0 && o.z0 < box.z1 && o.z1 > box.z0) used.add(o.up); if (b2 >= box.z1) break; } if (a >= box.x1) break; }
    while (used.has(box.up) && box.up < 3) box.up++; laid.add(box.x0, box.z0, box.x1, box.z1, box); const lift = 0.084 + box.up * 0.009;
    const mat = h < 0.8 ? M.PAVERS : M.CONCRETE, col = PAVES[Math.floor(h * 97) % 4], dark = col.map(v => v * 0.9);
    // Höhe über dem Boden g, d Meter vom Haus: am Ende gleitet sie auf die Höhe des Gehwegs, taucht aber nie ins Gelände
    const yAt = (g, d) => { const k = Math.max(0, 1 - (end - d) / soft), y = g + lift + (yE + box.up * 0.009 - g - lift) * k * k * (3 - 2 * k); return Math.max(y, g + 0.02 + box.up * 0.009); };
    for (let i = 0; i < n; i++) {
      const d0 = end * i / n, d1 = end * (i + 1) / n, at = (d, o) => [x + tx * d - tz * o, z + tz * d + tx * o, o + w / 2, d], Q = [at(d0, -w / 2), at(d0, w / 2), at(d1, w / 2), at(d1, -w / 2)];
      const L = c.drape.pieces(Q) || [Q.map(v => [v[0], v[1], hAt(v[0], v[1]), v[2], v[3]])]; pave.mat = mat;
      for (const p of L) { const V = p.map(v => pave.v(v[0], yAt(v[2], v[4]), v[1], 0, 1, 0, v[3], v[4], col[0], col[1], col[2])); for (let j = 1; j + 1 < V.length; j++) pave.i.push(V[0], V[j], V[j + 1]); }
      if (!up) continue; pave.mat = M.CONCRETE;   // Seiten, wo sie über dem Gelände ansteigt
      for (const p of L) for (let j = 0; j < p.length; j++) {
        const a = p[j], b = p[(j + 1) % p.length], s = a[3] < 1e-3 && b[3] < 1e-3 ? -1 : a[3] > w - 1e-3 && b[3] > w - 1e-3 ? 1 : 0; if (!s) continue; const ya = yAt(a[2], a[4]), yb = yAt(b[2], b[4]); if (Math.max(ya - a[2], yb - b[2]) < lift + 0.03) continue;
        const v = (P, yy) => pave.v(P[0], yy, P[1], -tz * s, 0, tx * s, P[4], yy, ...dark), i0 = v(a, a[2] - 0.12), i1 = v(b, b[2] - 0.12), i2 = v(b, yb), i3 = v(a, ya); pave.i.push(i0, i1, i2, i0, i2, i3);
      }
    }
    b.driveW = w;
  }

  // Grundstücksgrenze entlang einer Straßenseite: p = x, y, z, d je Punkt; außen liegt rechts (s = 1) oder links
  function run(p, s) {
    const n = p.length / 4, d0 = p[3], L = p[(n - 1) * 4 + 3] - d0; if (L < 7) return;
    const m = Math.ceil(L / 2.2), X = [], Y = [], Z = [], NX = [], NZ = [], H = [], Q = []; let i = 0;
    for (let q = 0; q <= m; q++) {
      const d = d0 + L * q / m; while (i < n - 2 && p[(i + 1) * 4 + 3] < d) i++;
      const a = i * 4, b = a + 4, l = p[b + 3] - p[a + 3] || 1, t = (d - p[a + 3]) / l, tx = (p[b] - p[a]), tz = (p[b + 2] - p[a + 2]), k = Math.hypot(tx, tz) || 1;
      X.push(p[a] + tx * t); Y.push(p[a + 1] + (p[b + 1] - p[a + 1]) * t); Z.push(p[a + 2] + tz * t); NX.push(-tz / k * s); NZ.push(tx / k * s);
      let hit = null, dp = 99; for (const o of [0.7, 3, 6.5, 10.5, 15]) { const g = plots.at(X[q] + NX[q] * o, Z[q] + NZ[q] * o); if (g && g.minH < 2.6 && g.D) { hit = g; dp = o; break; } }
      H.push(hit); Q.push(dp);
    }
    const st = L / m;
    // Grundstücke: Grenzen in der Mitte der Lücken zwischen den Häusern
    for (let a = 0; a <= m;) {
      if (!H[a]) { a++; continue; }
      let b = a, big = H[a]; const bl = new Set([H[a]]);
      while (b < m) { let k = b + 1; while (k <= m && !H[k] && (k - b) * st < 2.6) k++; if (k > m || !H[k]) break; if (H[k].D.type === 'house' && big.D.type === 'house' && H[k] !== big && !H[k].S.row) break; b = k; bl.add(H[b]); if (H[b].area > big.area) big = H[b]; }
      let l = a, r = b; while (l > 0 && !H[l - 1] && (a - l) * st < 9) l--; while (r < m && !H[r + 1] && (r - b) * st < 9) r++;
      const lo = l > 0 && H[l - 1] ? Math.round((l + a) / 2) : l, hi = r < m && H[r + 1] ? Math.round((r + b) / 2) : r;
      plot(big, bl, lo, hi);
      if (hi < m || hash32(big.S.a, 3, 5) < 0.5) side(big, hi);
      a = b + 1;
    }
    function style(b) {
      const q = b.S.row ? hash32(b.S.g, 7, 54) : hash32(b.S.a, b.S.b, 54), t = b.D.type;
      if (t !== 'house' && t !== 'garage' && t !== 'block' && t !== 'school') return null;
      if (R.na) return q < 0.1 ? ['hedge', 0.9] : null;
      if (t === 'block' || t === 'school') return q < 0.42 && plots.urbanAt(b.cx, b.cz) < 0.7 ? ['hedge', 0.8 + q] : null;   // in der dichten Stadt reicht das Pflaster bis ans Haus
      return q < 0.46 ? ['hedge', 0.85 + q * 1.6] : q < 0.64 ? ['wood', 0.95 + (q - 0.46) * 2] : q < 0.74 ? ['hedge', 0.65] : null;
    }
    function plot(b, set, lo, hi) {
      const sty = style(b); if (!sty || hi - lo < 1) return;
      const open = new Uint8Array(m + 1);
      for (const g of set) if (g.drive) { const [x, z, px, pz, w] = g.drive; let bd = 1e9, bi = -1; for (let q = lo; q <= hi; q++) { const dx = px - x, dz = pz - z, l2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((X[q] - x) * dx + (Z[q] - z) * dz) / l2)), e = Math.hypot(x + dx * t - X[q], z + dz * t - Z[q]); if (e < bd) { bd = e; bi = q; } if (e < w / 2 + 0.35) open[q] = 1; } if (bi >= 0 && bd < 3) { open[bi] = 1; bins(g, bi); } }
      for (let q = lo; q <= hi; q++) if (Q[q] < 1 || onPath(X[q], Z[q]) || (q > lo && q < hi && plots.near(X[q], Z[q], 0.8))) open[q] = 1;
      for (let q = lo; q <= hi;) {
        if (open[q]) { q++; continue; }
        let k = q; while (k < hi && !open[k + 1]) k++;
        if (k > q) { const pts = []; for (let j = q; j <= k; j++) if (j === q || j === k || (j - q) % 3 === 0 || Math.abs(NX[j] * NZ[j - 1] - NZ[j] * NX[j - 1]) > 0.05) pts.push([X[j] + NX[j] * 0.35, Y[j], Z[j] + NZ[j] * 0.35]); fence(pts, sty, b); }
        q = k + 1;
      }
    }
    // Grenze zum Nachbarn: vom Gehweg nach hinten
    function side(b, q) {
      const h = hash32(b.S.a, b.S.b, 55); if (h > (R.na ? 0.3 : 0.72) || (b.D.type !== 'house' && b.D.type !== 'block')) return;
      const D = 9 + h * 14, pts = []; let o = 0.5;
      for (; o <= D; o += 1.6) { const x = X[q] + NX[q] * o, z = Z[q] + NZ[q] * o; if (x < 0 || z < 0 || x > size || z > size || plots.near(x, z, 0.7) || onPath(x, z) || occ.occupied(x, z, Y[q], null, null, 3, 1.2)) break; pts.push([x, hAt(x, z), z]); }
      if (pts.length < 3) return;
      const keep = pts.filter((_, i) => i % 3 === 0 || i === pts.length - 1); fence(keep, R.na || h < 0.25 ? ['wood', 1.5] : ['hedge', 1.15 + h * 0.8], b);
    }
    function bins(b, q) {
      const h = hash32(b.S.a, b.S.b, 56); if (h > 0.4) return;
      const k = 1 + Math.floor(h * 7.4), w = (b.drive[4] || 1.5) / 2 + 0.7, tx = -NZ[q], tz = NX[q];
      for (let j = 0; j < k; j++) { const o = w + j * 0.68, x = X[q] + tx * o + NX[q] * 1.25, z = Z[q] + tz * o + NZ[q] * 1.25; if (plots.near(x, z, 0.5) || onPath(x, z)) return; const y = hAt(x, z); box(dt, x, z, tx, tz, 0.28, 0.35, y - 0.1, y + 1.02, M.PLAIN, [0.2, 0.21, 0.21], M.PLAIN, LIDS[(j + Math.floor(h * 40)) % 4]); }
    }
  }

  // Hecke (Quader aus Laub) oder Bretterzaun entlang eines Linienzugs [x, y, z]
  function fence(P, [kind, h], b) {
    const n = P.length, hedge = kind === 'hedge', w = (hedge ? 0.3 : 0.03) + hash32(b.S.a, b.S.b, 58) * (hedge ? 0.06 : 0.02), g = hash32(b.S.g, 9, 57), col = hedge ? GREEN[Math.floor(g * 97) % 4] : WOODS[Math.floor(g * 97) % 4]; let L = 0, pr = null;
    dt.mat = hedge ? M.LEAVES : M.WOOD;
    const dark = col.map(v => v * 0.62), sec = [];
    for (let i = 0; i < n; i++) {
      const a = P[Math.max(0, i - 1)], c1 = P[Math.min(n - 1, i + 1)], l = Math.hypot(c1[0] - a[0], c1[2] - a[2]) || 1, tx = (c1[0] - a[0]) / l, tz = (c1[2] - a[2]) / l, nx = -tz, nz = tx, [x, y, z] = P[i];
      if (i) L += Math.hypot(x - P[i - 1][0], z - P[i - 1][2]);
      const gr = hAt(x, z), y0 = Math.min(gr, y) - 0.15 + (hedge ? 0 : 0.2), y1 = Math.max(gr, y - 0.5) + h, V = (o, yy, ax, ay, az, v, q) => dt.v(x + nx * o, yy, z + nz * o, ax, ay, az, L, v, q[0], q[1], q[2]);
      const S = [V(w, y0, nx, 0.1, nz, 0, dark), V(w, y1, nx, 0.4, nz, h, col), V(-w, y0, -nx, 0.1, -nz, 0, dark), V(-w, y1, -nx, 0.4, -nz, h, col), V(w, y1, 0, 1, 0, h, col), V(-w, y1, 0, 1, 0, h + w * 2, col)];
      if (pr) dt.i.push(pr[0], S[0], pr[1], S[0], S[1], pr[1], pr[2], pr[3], S[2], pr[3], S[3], S[2], pr[4], S[4], pr[5], S[4], S[5], pr[5]);
      pr = S; sec.push([x, z, y0, y1, tx, tz, nx, nz]);
    }
    for (const [q, d] of [[sec[0], -1], [sec[n - 1], 1]]) {   // Stirnseiten
      const [x, z, y0, y1, tx, tz, nx, nz] = q, a = dt.v(x + nx * w, y0, z + nz * w, tx * d, 0, tz * d, 0, 0, ...dark); dt.v(x - nx * w, y0, z - nz * w, tx * d, 0, tz * d, w * 2, 0, ...dark); dt.v(x - nx * w, y1, z - nz * w, tx * d, 0, tz * d, w * 2, h, ...col); dt.v(x + nx * w, y1, z + nz * w, tx * d, 0, tz * d, 0, h, ...col);
      if (d > 0) dt.i.push(a, a + 2, a + 1, a, a + 3, a + 2); else dt.i.push(a, a + 1, a + 2, a, a + 2, a + 3);
    }
  }
}
