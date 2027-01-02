// Kleine stehende Gewässer in der Stadt: Brunnen und Wasserbecken mit Steinrand und ruhigem Wasserspiegel, Schwimmbecken.
// Im Bodenbild fehlen diese Flächen (dort wäre es offenes Wasser mit Wellen und Uferstreifen); hier entsteht das Becken als Geometrie.
import earcut from 'earcut';
import { M } from '../shared/surf.js';
import { hash32 } from '../shared/geo.js';
import { classifyRings } from './mvt.js';
import { inRing } from './plots.js';
import { waterOf } from './brunnel.js';

const STONE = [[0.68, 0.66, 0.62], [0.6, 0.6, 0.59], [0.72, 0.68, 0.6]];

// Welche Wasserflächen sind Becken? Merkt sich das am Kartenobjekt (f.basin), damit Bodenbild und Fußwege es wissen
export function findBasins(T, k, size, plots) {
  const L = T.layers.water, out = []; if (!L) return out;
  if (!plots) { for (const f of L.features) f.basin = false; return out; }   // Fernkachel: alles im Bodenbild
  const L2 = T.layers.waterway ? T.layers.waterway.features : [];
  for (const f of L.features) {
    f.basin = false;
    const cl = f.props.class; if (f.type !== 3 || !f.geom || f.props.brunnel === 'tunnel' || (cl !== 'pond' && cl !== 'lake' && cl !== 'swimming_pool')) continue;
    const P = classifyRings(f.geom); if (P.length !== 1 || P[0].holes.length > 2) continue;
    const pool = cl === 'swimming_pool', src = P[0].outer; let R = [], x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let i = 0; i < src.length; i += 2) { const x = src[i] * k, z = src[i + 1] * k, q = R[R.length - 1]; if (q && Math.hypot(q[0] - x, q[1] - z) < 0.3) continue; R.push([x, z]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    while (R.length > 3 && Math.hypot(R[0][0] - R[R.length - 1][0], R[0][1] - R[R.length - 1][1]) < 0.3) R.pop();
    if (R.length < 3 || x0 < 1 || z0 < 1 || x1 > size - 1 || z1 > size - 1) continue;   // liegt nicht ganz in dieser Kachel
    let A = 0, U = 0, cx = 0, cz = 0; R.forEach((a, i) => { const b = R[(i + 1) % R.length], c = a[0] * b[1] - b[0] * a[1]; A += c; cx += (a[0] + b[0]) * c; cz += (a[1] + b[1]) * c; U += Math.hypot(b[0] - a[0], b[1] - a[1]); });
    A /= 2; if (A < 4 || A > (pool ? 1600 : 3200)) continue; cx /= 6 * A; cz /= 6 * A;
    const iso = 4 * Math.PI * A / (U * U), square = T.plazas.some(p => inRing(p.outer, cx / k, cz / k));
    // Rechteck um die Hauptrichtung der längsten Kante: wie gut füllt die Fläche es aus?
    let best = 0, ux = 1, uz = 0; R.forEach((a, i) => { const b = R[(i + 1) % R.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > best) { best = l; ux = (b[0] - a[0]) / l; uz = (b[1] - a[1]) / l; } });
    let s0 = 1e9, s1 = -1e9, t0 = 1e9, t1 = -1e9; for (const [x, z] of R) { const s = x * ux + z * uz, t = -x * uz + z * ux; s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
    const fill = A / ((s1 - s0) * (t1 - t0)), built = fill > 0.86 || iso > 0.8;
    if (!pool && !(square || (built && plots.urbanAt(cx, cz) > 0.5))) continue;   // Teich im Grünen bleibt ein Teich
    if (!pool && (flows(L2, R.flat(), x0, z0, x1, z1, k) || (A > 900 && s1 - s0 > 4 * (t1 - t0) && t1 - t0 > 8))) continue;   // Gracht oder Flussstück zwischen zwei Brücken
    if (!pool && iso > 0.8 && fill < 0.86 && R.length < 40) { const Q = []; R.forEach((a, i) => { const b = R[(i + 1) % R.length]; Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }); R = Q; }   // runde Becken wirklich rund
    f.basin = true;
    out.push({ R, A, cx, cz, x0, z0, x1, z1, pool, iso, jet: !pool && A > 9 && inRing(R.flat(), cx, cz), ux, uz, len: s1 - s0, wid: t1 - t0 });
  }
  return out;
}
// Läuft ein Fluss, Bach oder Kanal durch die Fläche?
function flows(L, ring, x0, z0, x1, z1, k) {
  for (const f of L) { if (f.type !== 2 || !f.geom || f.props.brunnel === 'tunnel') continue; for (const p of f.geom) for (let i = 0; i + 3 < p.length; i += 2) {
    const ax = p[i] * k, az = p[i + 1] * k, bx = p[i + 2] * k, bz = p[i + 3] * k; if (Math.max(ax, bx) < x0 || Math.min(ax, bx) > x1 || Math.max(az, bz) < z0 || Math.min(az, bz) > z1) continue;
    const m = Math.ceil(Math.hypot(bx - ax, bz - az) / 3) || 1; for (let q = 0; q <= m; q++) if (inRing(ring, ax + (bx - ax) * q / m, az + (bz - az) * q / m)) return true;
  } } return false;
}
// Unter einem Becken ist der Boden eben (Abschnitte für buildTerrain)
export function basinSegs(list, dem, edges) {
  return list.filter(b => b.A > (b.pool ? 200 : 25)).map(b => {
    let h = dem(b.cx, b.cz); for (const [x, z] of b.R) h += dem(x, z); h /= b.R.length + 1;
    // Plätze liegen auf Straßenhöhe (das Höhenmodell hat zwischen Häusern oft Buckel)
    let best = b.len / 2 + 35, hr = null; for (const e of edges) if (!e.brunnel) for (let i = 0; i < e.x.length; i++) { const d = Math.hypot(e.x[i] - b.cx, e.z[i] - b.cz); if (d < best && Math.abs(e.h[i] - h) < 4) { best = d; hr = e.h[i]; } }
    if (hr !== null) h = hr + 0.2;
    const l = Math.max(0, b.len / 2 - 0.5); return { ax: b.cx - b.ux * l, az: b.cz - b.uz * l, bx: b.cx + b.ux * l, bz: b.cz + b.uz * l, ha: h, hb: h, hw: Math.min(20, b.wid / 2 + 1), rank: 4, area: true };
  });
}
// Liegt der Punkt in einem Becken (oder näher als grow an seinem Umriss-Rechteck)?
export const inBasin = (list, x, z, grow = 0.5) => list.some(b => x > b.x0 - grow && x < b.x1 + grow && z > b.z0 - grow && z < b.z1 + grow && (inRing(b.R.flat(), x, z) || inRing(b.R.flat(), x + (b.cx - x) * Math.min(1, grow / (Math.hypot(b.cx - x, b.cz - z) || 1)), z + (b.cz - z) * Math.min(1, grow / (Math.hypot(b.cx - x, b.cz - z) || 1)))));

// Becken bauen; Rückgabe: Fontänen [x, y, z, Höhe, Streuung] für world/fountains.js
export function buildBasins(list, { mb, glass, coll, hAt, front }) {
  const jets = [];
  for (const b of list) {
    const { R, pool } = b, n = R.length, g = (x, z) => { const f = front ? front.at(x, z) : null; return Math.max(f ?? -1e9, hAt(x, z)); };
    let lo = 1e9, hi = -1e9; for (const [x, z] of R) { const y = g(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); } hi = Math.max(hi, g(b.cx, b.cz));
    const yw = hi + (pool ? 0.07 : 0.26), yR = yw + (pool ? 0.05 : 0.17), w = Math.min(pool ? 0.4 : 0.45, Math.sqrt(b.A) * 0.12), col = pool ? [0.82, 0.8, 0.75] : STONE[Math.floor(hash32(Math.round(b.cx), Math.round(b.cz), 3) * 3)];
    // Gehrung: Rand nach außen und innen versetzt
    const off = (d) => R.map((p, i) => { const a = R[(i + n - 1) % n], c = R[(i + 1) % n], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1, ax = (p[1] - a[1]) / l1, az = -(p[0] - a[0]) / l1, bx = (c[1] - p[1]) / l2, bz = -(c[0] - p[0]) / l2; let mx = ax + bx, mz = az + bz; const m = Math.hypot(mx, mz) || 1; mx /= m; mz /= m; const q = Math.min(2, 1 / Math.max(0.3, mx * ax + mz * az)); return [p[0] + mx * d * q, p[1] + mz * d * q]; });
    const O = off(w * 0.5), I = off(-w * 0.5); let d = 0;
    mb.mat = M.CONCRETE;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = O[i], c = O[j], e = I[i], f = I[j], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = (c[1] - a[1]) / l, nz = -(c[0] - a[0]) / l, s = mb.count;
      const v = (p, y, X, Y, Z, u, t, k = 1) => mb.v(p[0], y, p[1], X, Y, Z, u, t, col[0] * k, col[1] * k, col[2] * k);
      v(a, lo - 0.4, nx, 0, nz, d, 0, 0.92); v(a, yR, nx, 0, nz, d, yR - lo + 0.4, 0.92); v(c, yR, nx, 0, nz, d + l, yR - lo + 0.4, 0.92); v(c, lo - 0.4, nx, 0, nz, d + l, 0, 0.92); mb.quad(s, s + 1, s + 2, s + 3);
      v(a, yR, 0, 1, 0, d, 0); v(e, yR, 0, 1, 0, d, w); v(f, yR, 0, 1, 0, d + l, w); v(c, yR, 0, 1, 0, d + l, 0); mb.quad(s + 4, s + 5, s + 6, s + 7);
      v(e, yR, -nx, 0, -nz, d, 0, 0.8); v(e, hi, -nx, 0, -nz, d, yR - hi, 0.6); v(f, hi, -nx, 0, -nz, d + l, yR - hi, 0.6); v(f, yR, -nx, 0, -nz, d + l, 0, 0.8); mb.quad(s + 8, s + 9, s + 10, s + 11);
      d += l;
    }
    // Beckengrund und Wasserspiegel
    const flat = I.flat(), tr = earcut(flat), s = mb.count, fl = pool ? [0.42, 0.74, 0.82] : [0.36, 0.47, 0.48]; mb.mat = M.SLABS;
    for (const [x, z] of I) mb.v(x, hi + 0.03, z, 0, 1, 0, x, z, ...fl); for (let q = 0; q < tr.length; q += 3) mb.tri(s + tr[q], s + tr[q + 2], s + tr[q + 1]);
    const t = glass.count; glass.mat = Math.round((pool ? 0.45 : 0.6) * 255);
    for (const [x, z] of I) glass.v(x, yw, z, 0, 1, 0, 0, 0, ...(pool ? [0.35, 0.68, 0.76] : [0.2, 0.33, 0.36])); for (let q = 0; q < tr.length; q += 3) glass.tri(t + tr[q], t + tr[q + 2], t + tr[q + 1]);
    coll.off.push(coll.pts.length / 2); for (const p of O) coll.pts.push(p[0], p[1]); coll.h.push(lo - 1, yR);
    if (!b.jet) continue;
    // Fontänen: runde Becken eine hohe in der Mitte, lange Becken eine Reihe
    const h = Math.min(6, 1.1 + Math.sqrt(b.A) * 0.17), row = b.len > b.wid * 2.2 && b.len > 12 ? Math.min(7, Math.floor(b.len / 6)) : 1;
    for (let q = 0; q < row; q++) { const s = row > 1 ? (q - (row - 1) / 2) * b.len / row : 0, x = b.cx + b.ux * s, z = b.cz + b.uz * s; if (inRing(flat, x, z)) jets.push(x, yw, z, row > 1 ? Math.min(h, b.wid * 0.6 + 0.5) : h, Math.min(1.1, Math.sqrt(b.A) * 0.05)); }
  }
  return jets;
}

// (x, z) → liegt der Punkt im Wasser? Kanten nach Zeilen sortiert, damit auch lange Ufer (Alster, Rhein) schnell gehen
export function waterTest(T, k, size) {
  const N = 256, H = size / N, B = Array.from({ length: N }, () => []); let id = 0;
  for (const p of waterOf(T)) {
    id++;
    for (const r of [p.outer, ...p.holes]) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const ax = r[j] * k, az = r[j + 1] * k, bx = r[i] * k, bz = r[i + 1] * k; if (az === bz) continue;
      for (let q = Math.max(0, Math.floor(Math.min(az, bz) / H)), e = Math.min(N - 1, Math.floor(Math.max(az, bz) / H)); q <= e; q++) B[q].push(id, ax, az, bx, bz);
    }
  }
  return (x, z) => {
    const L = B[Math.floor(z / H)]; if (!L) return false;
    let cur = 0, c = false;
    for (let i = 0; i < L.length; i += 5) {
      if (L[i] !== cur) { if (c) return true; cur = L[i]; }
      const az = L[i + 2], bz = L[i + 4]; if ((az > z) !== (bz > z) && x < (L[i + 3] - L[i + 1]) * (z - az) / (bz - az) + L[i + 1]) c = !c;
    }
    return c;
  };
}
