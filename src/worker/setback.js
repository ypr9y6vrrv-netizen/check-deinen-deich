// Häuser, die ein Stück in eine Fahrbahn ragen (Karte und Straßenbreite passen dort nicht ganz zusammen), rücken bis an den Rand
// zurück. Führt die Straße durch das Haus oder endet sie an ihm, bleibt es, wie es ist (Durchfahrt: passages.js).
import { classifyRings } from './mvt.js';

const GAP = 0.35, CELL = 24;

const inRing = (R, x, z) => { let c = false; for (let i = 0, j = R.length - 2; i < R.length; j = i, i += 2) { const az = R[j + 1], bz = R[i + 1]; if ((az > z) !== (bz > z) && x < (R[i] - R[j]) * (z - az) / (bz - az) + R[j]) c = !c; } return c; };
const areaOf = (R) => { let a = 0; for (let i = 0, j = R.length - 2; i < R.length; j = i, i += 2) a += R[j] * R[i + 1] - R[i] * R[j + 1]; return a / 2; };

// Liegt die Achse der Straße (an beiden Enden 2,5 m verlängert) irgendwo im Umriss?
function touches(R, e) {
  const n = e.x.length, ex = (a, b) => { const l = Math.hypot(e.x[a] - e.x[b], e.z[a] - e.z[b]) || 1; return [e.x[a] + (e.x[a] - e.x[b]) / l * 2.5, e.z[a] + (e.z[a] - e.z[b]) / l * 2.5]; };
  let [x, z] = ex(0, 1); const end = ex(n - 1, n - 2);
  for (let i = 0; i <= n; i++) {
    const X = i < n ? e.x[i] : end[0], Z = i < n ? e.z[i] : end[1], m = Math.max(1, Math.ceil(Math.hypot(X - x, Z - z) / 0.7));
    for (let q = 0; q <= m; q++) if (inRing(R, x + (X - x) * q / m, z + (Z - z) * q / m)) return true; x = X; z = Z;
  }
  return false;
}

// Nächster Punkt der Achse zu (x, z): [Abstand, x, z]
function nearest(e, x, z) {
  let b = [Infinity, 0, 0];
  for (let i = 0; i < e.x.length - 1; i++) { const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - e.x[i]) * dx + (z - e.z[i]) * dz) / l2)), X = e.x[i] + dx * t, Z = e.z[i] + dz * t, d = Math.hypot(X - x, Z - z); if (d < b[0]) b = [d, X, Z]; }
  return b;
}

// Ring in Metern an der Straße e zurücksetzen (null: nicht nötig oder nicht möglich)
function push(R, e) {
  const D = e.prof.width / 2 + GAP, out = []; let hit = false;
  for (let i = 0; i < R.length; i += 2) {
    const j = (i + 2) % R.length, dx = R[j] - R[i], dz = R[j + 1] - R[i + 1], m = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.8)), P = [];
    for (let q = 0; q < m; q++) { const x = R[i] + dx * q / m, z = R[i + 1] + dz * q / m, [d, X, Z] = nearest(e, x, z); if (d >= D) P.push([x, z, 0]); else { if (d < 0.05) return null; hit = hit || d < D - 0.3; P.push([X + (x - X) * D / d, Z + (z - Z) * D / d, 1]); } }
    // Zwischenpunkte nur dort behalten, wo die Wand verschoben wurde
    P.forEach((p, q) => { if (!q || p[2] || (P[q - 1] && P[q - 1][2]) || (P[q + 1] && P[q + 1][2])) out.push(p); });
  }
  if (!hit) return null;
  // Fast gerade Punkte weglassen. Gemessen wird an allen Punkten seit dem letzten behaltenen, sonst verschwindet an einer langen Kurve die ganze Krümmung
  const keep = [out[0]]; let a = 0;
  for (let i = 1; i < out.length; i++) {
    const p = out[a], b = out[(i + 1) % out.length], dx = b[0] - p[0], dz = b[1] - p[1], l = Math.hypot(dx, dz); let far = l < 0.01;
    for (let q = a + 1; q <= i && !far; q++) { const u = ((out[q][0] - p[0]) * dx + (out[q][1] - p[1]) * dz) / l; far = u < 0 || u > l || Math.abs((out[q][0] - p[0]) * dz - (out[q][1] - p[1]) * dx) / l >= 0.08; }
    if (far) { keep.push(out[i]); a = i; }
  }
  if (keep.length < 3) return null;
  const N = keep.flatMap(p => [p[0], p[1]]), a0 = areaOf(R), a1 = areaOf(N); return a1 / a0 > 0.45 && a1 / a0 < 1.02 ? N : null;
}

export function setBack(T, k, edges) {
  const L = T.layers.building; if (!L || !edges.length) return T; const grid = new Map(), key = (x, z) => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL);
  for (const e of edges) {
    if (e.brunnel === 'tunnel' || e.brunnel === 'bridge' || e.prof.passage || e.prof.rank < 2) continue; const w = e.prof.width / 2 + GAP;
    for (let i = 0; i < e.x.length - 1; i++) for (let x = Math.floor((Math.min(e.x[i], e.x[i + 1]) - w) / CELL); x <= Math.floor((Math.max(e.x[i], e.x[i + 1]) + w) / CELL); x++) for (let z = Math.floor((Math.min(e.z[i], e.z[i + 1]) - w) / CELL); z <= Math.floor((Math.max(e.z[i], e.z[i + 1]) + w) / CELL); z++) { const q = x * 65536 + z; let a = grid.get(q); if (!a) grid.set(q, a = []); a.push(e, i); }
  }
  let feats = null;
  L.features.forEach((f, fi) => {
    if (f.type !== 3 || !f.geom) return; let geom = null;
    for (const p of classifyRings(f.geom)) {
      let R = null; const G = p.outer, near = new Set();
      for (let i = 0, j = G.length - 2; i < G.length; j = i, i += 2) {   // Straßen, in deren Streifen eine Wand liegt
        const ax = G[j] * k, az = G[j + 1] * k, bx = G[i] * k, bz = G[i + 1] * k, m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5));
        for (let q = 0; q < m; q++) { const x = ax + (bx - ax) * q / m, z = az + (bz - az) * q / m, a = grid.get(key(x, z)); if (a) for (let c = 0; c < a.length; c += 2) { const e = a[c], s = a[c + 1]; if (near.has(e)) continue; const dx = e.x[s + 1] - e.x[s], dz = e.z[s + 1] - e.z[s], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - e.x[s]) * dx + (z - e.z[s]) * dz) / l2)); if (Math.hypot(e.x[s] + dx * t - x, e.z[s] + dz * t - z) < e.prof.width / 2 - 0.1) near.add(e); } }
      }
      for (const e of near) { const M = R || Array.from(G, v => v * k); if (touches(M, e)) continue; const n = push(M, e); if (n) R = n; }
      if (R) { if (!geom) geom = f.geom.slice(); geom[geom.indexOf(G)] = R.map(v => v / k); }
    }
    if (geom) { if (!feats) feats = L.features.slice(); feats[fi] = { ...f, geom }; }
  });
  return feats ? { ...T, layers: { ...T.layers, building: { ...L, features: feats } } } : T;
}
