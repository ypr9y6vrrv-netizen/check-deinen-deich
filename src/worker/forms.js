// Grundformen für Häuser und Bauwerke: umschließendes Rechteck, Wand, ebene Fläche, Quader, Rundkörper, Deckel, Geländer
import earcut from 'earcut';
import { M_WIN } from '../shared/surf.js';

// kleinstes umschließendes Rechteck (Kantenrichtungen des Grundrisses); Ecken im Umlaufsinn des Außenrings
export function obb(r) {
  let best = null; const n = r.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n; let ax = r[j * 2] - r[i * 2], az = r[j * 2 + 1] - r[i * 2 + 1];
    const l = Math.hypot(ax, az); if (l < 0.8) continue; ax /= l; az /= l;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let q = 0; q < r.length; q += 2) { const u = r[q] * ax + r[q + 1] * az, v = -r[q] * az + r[q + 1] * ax; if (u < a0) a0 = u; if (u > a1) a1 = u; if (v < b0) b0 = v; if (v > b1) b1 = v; }
    const area = (a1 - a0) * (b1 - b0);
    if (!best || area < best.area) best = { area, ax, az, a0, a1, b0, b1 };
  }
  if (!best) return null;
  const { ax, az, a0, a1, b0, b1 } = best, cu = (a0 + a1) / 2, cv = (b0 + b1) / 2;
  const o = { area: best.area, cx: cu * ax - cv * az, cz: cu * az + cv * ax, ux: ax, uz: az, hl: (a1 - a0) / 2, hw: (b1 - b0) / 2 };
  return o.hw > o.hl ? turn(o) : o;
}
export const turn = (o) => ({ ...o, ux: -o.uz, uz: o.ux, hl: o.hw, hw: o.hl });   // Achsen um 90° drehen
export const corners = (o) => [[-o.hl, -o.hw], [o.hl, -o.hw], [o.hl, o.hw], [-o.hl, o.hw]].map(([a, b]) => [o.cx + o.ux * a - o.uz * b, o.cz + o.uz * a + o.ux * b]);

// Das Rechteck ist meist etwas größer als der Grundriss: Seiten einrücken, die dadurch in eine Fahrbahn oder (um mehr als tol)
// in ein Nachbarhaus ragen (null: geht nicht)
export function clearBox(o, lane, tol = 0) {
  let r = o;
  for (let q = 0; q < 4; q++) for (let k = 0; ; k++) {
    if (r.hl <= tol || r.hw <= tol) return null;
    const c = corners(tol ? { ...r, hl: r.hl - tol, hw: r.hw - tol } : r), a = c[q], b = c[(q + 1) & 3], n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); let hit = false;
    for (let i = 0; i <= n && !hit; i++) hit = lane(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n);
    if (!hit) break; if (k > 7) return null;
    const s = 0.15, du = q === 1 ? -s : q === 3 ? s : 0, dv = q === 0 ? s : q === 2 ? -s : 0;   // Seite q um 0,3 m einrücken
    r = { ...r, hl: r.hl - Math.abs(du), hw: r.hw - Math.abs(dv), cx: r.cx + r.ux * du - r.uz * dv, cz: r.cz + r.uz * du + r.ux * dv }; if (r.hw < 1.2 || r.hl < 1.2) return null;
  }
  return r;
}

// Ebenes Vieleck mit Außenrichtung (dx,dy,dz): Umlaufsinn und Normale passend
export function face(mb, P, uv, col, dx, dy, dz) {
  let nx = 0, ny = 0, nz = 0; const n = P.length;
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
  const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
  const flip = nx * dx + ny * dy + nz * dz < 0; if (flip) { nx = -nx; ny = -ny; nz = -nz; }
  const s = mb.count;
  for (let i = 0; i < n; i++) mb.v(P[i][0], P[i][1], P[i][2], nx, ny, nz, uv[i][0], uv[i][1], col[0], col[1], col[2]);
  for (let i = 1; i < n - 1; i++) if (flip) mb.i.push(s, s + i + 1, s + i); else mb.i.push(s, s + i, s + i + 1);
}
// Wandstück (x0,z0)→(x1,z1), Außennormale (nx,nz); u läuft von außen gesehen nach rechts
export function wall(mb, x0, z0, x1, z1, nx, nz, y0, y1, u0, u1, v0, v1, c) {
  const a = mb.v(x0, y0, z0, nx, 0, nz, u1, v0, c[0], c[1], c[2]);
  mb.v(x1, y0, z1, nx, 0, nz, u0, v0, c[0], c[1], c[2]);
  mb.v(x1, y1, z1, nx, 0, nz, u0, v1, c[0], c[1], c[2]);
  mb.v(x0, y1, z0, nx, 0, nz, u1, v1, c[0], c[1], c[2]);
  mb.i.push(a, a + 2, a + 1, a, a + 3, a + 2);
}
// Aussparungen [von, bis, oben, unten] einer Wand → lückenlose Abschnitte [von, bis, [[unten, oben] …]]
export function spans(cuts, l) {
  const X = [0, l]; for (const c of cuts) X.push(Math.max(0, c[0]), Math.min(l, c[1])); X.sort((a, b) => a - b); const out = [];
  for (let i = 0; i + 1 < X.length; i++) {
    const a = X[i], e = X[i + 1]; if (e - a < 0.02) continue; const m = (a + e) / 2, R = cuts.filter(c => c[0] <= m && c[1] >= m).map(c => [c[3], c[2]]).sort((p, q) => p[0] - q[0]);
    const p = out[out.length - 1]; if (p && p[2].length === R.length && R.every((r, k) => r[0] === p[2][k][0] && r[1] === p[2][k][1])) p[1] = e; else out.push([a, e, R]);
  }
  return out;
}
// Quader (Mitte, Richtung u, halbe Maße), ohne Boden; under: mit Unterseite; skip: Seite ohne Fläche (0 −w, 1 +u, 2 +w, 3 −u)
export function box(mb, cx, cz, ux, uz, hu, hw, y0, y1, lay, col, topLay = lay, topCol = col, under = false, skip = -1) {
  const c = [[-hu, -hw], [hu, -hw], [hu, hw], [-hu, hw]].map(([a, b]) => [cx + ux * a - uz * b, cz + uz * a + ux * b]);
  mb.mat = lay;
  for (let q = 0; q < 4; q++) {
    if (q === skip) continue; const a = c[q], b = c[(q + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    wall(mb, a[0], a[1], b[0], b[1], (b[1] - a[1]) / l, -(b[0] - a[0]) / l, y0, y1, 0, l, 0, y1 - y0, col);
  }
  if (under) face(mb, c.map(p => [p[0], y0, p[1]]), c.map(p => [p[0], p[1]]), col, 0, -1, 0);
  if (!topLay && topLay !== 0) return;
  mb.mat = topLay;
  face(mb, c.map(p => [p[0], y1, p[1]]), c.map(p => [p[0], p[1]]), topCol, 0, 1, 0);
}
// Rundkörper um eine senkrechte Achse: Halbmesser r0 unten, r1 oben; cap: Deckel
export function round(mb, cx, cz, r0, r1, y0, y1, n, lay, col, cap = false) {
  const s = mb.count, h = y1 - y0, sl = Math.hypot(h, r0 - r1) || 1, ny = (r0 - r1) / sl, k = Math.abs(h) / sl; mb.mat = lay;
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), t = Math.sin(a), u = a * Math.max(r0, r1); mb.v(cx + c * r0, y0, cz + t * r0, c * k, ny, t * k, u, 0, ...col); mb.v(cx + c * r1, y1, cz + t * r1, c * k, ny, t * k, u, sl, ...col); }
  for (let i = 0; i < n; i++) { const a = s + i * 2; if (r0 > 0) mb.i.push(a, a + 1, a + 2); if (r1 > 0) mb.i.push(a + 1, a + 3, a + 2); }
  if (cap && r1 > 0) { const m = mb.count; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a) * r1, z = Math.sin(a) * r1; mb.v(cx + x, y1, cz + z, 0, 1, 0, x, z, ...col); } for (let i = 1; i < n - 1; i++) mb.i.push(m, m + i + 1, m + i); }
}
// Kuppel (Halbkugel oder Zwiebel): prof = [[Halbmesser, Höhe] …] von unten nach oben
export function dome(mb, cx, cz, y, prof, n, lay, col) {
  const s = mb.count; mb.mat = lay; let v = 0;
  for (let j = 0; j < prof.length; j++) {
    const p = prof[Math.max(0, j - 1)], q = prof[Math.min(prof.length - 1, j + 1)], dr = q[0] - p[0], dh = q[1] - p[1], l = Math.hypot(dr, dh) || 1, ny = -dr / l, k = dh / l; if (j) v += Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]);
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), t = Math.sin(a); mb.v(cx + c * prof[j][0], y + prof[j][1], cz + t * prof[j][0], c * k, ny, t * k, a * prof[0][0], v, ...col); }
  }
  for (let j = 0; j + 1 < prof.length; j++) for (let i = 0; i < n; i++) { const a = s + j * (n + 1) + i, b = a + n + 1; mb.i.push(a, b, a + 1, a + 1, b, b + 1); }
}
// Haube über einem Grundriss: Der Umriss zieht sich nach prof = [[Anteil des Abstands zur Mitte, Höhe] …] zusammen (Turmhelm, Kuppel, Zwiebel)
export function haube(mb, ring, cx, cz, y, prof, lay, col) {
  let P = []; for (let i = 0; i < ring.length; i += 2) { const q = P[P.length - 1]; if (!q || Math.hypot(ring[i] - q[0], ring[i + 1] - q[1]) > 0.12) P.push([ring[i], ring[i + 1]]); }
  if (P.length > 24) { const k = Math.ceil(P.length / 20); P = P.filter((_, i) => i % k === 0); } const n = P.length; if (n < 3) return;
  let R = 0; for (const p of P) R = Math.max(R, Math.hypot(p[0] - cx, p[1] - cz)); mb.mat = lay;
  const at = (i, j) => { const p = P[i % n], [r, h] = prof[j]; return [cx + (p[0] - cx) * r, y + h, cz + (p[1] - cz) * r]; }, V = [0], U = [0]; for (let j = 1; j < prof.length; j++) V.push(V[j - 1] + Math.hypot((prof[j][0] - prof[j - 1][0]) * R, prof[j][1] - prof[j - 1][1])); for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; U.push(U[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  if (n < 7) {   // Kanten bleiben scharf
    for (let i = 0; i < n; i++) { const m = [(P[i][0] + P[(i + 1) % n][0]) / 2 - cx, (P[i][1] + P[(i + 1) % n][1]) / 2 - cz]; for (let j = 0; j + 1 < prof.length; j++) { const A = [at(i, j), at(i + 1, j)], T = [[U[i], V[j]], [U[i + 1], V[j]]], um = (U[i] + U[i + 1]) / 2, k = prof[j + 1][0]; if (k > 0.004) { A.push(at(i + 1, j + 1), at(i, j + 1)); T.push([um + (U[i + 1] - um) * k, V[j + 1]], [um + (U[i] - um) * k, V[j + 1]]); } else { A.push(at(i, j + 1)); T.push([um, V[j + 1]]); } face(mb, A, T, col, m[0], (prof[j][0] - prof[j + 1][0]) * R + 0.01, m[1]); } } return;
  }
  const s = mb.count; for (let j = 0; j < prof.length; j++) { const p = prof[Math.max(0, j - 1)], q = prof[Math.min(prof.length - 1, j + 1)], dr = (q[0] - p[0]) * R, dh = q[1] - p[1], l = Math.hypot(dr, dh) || 1; for (let i = 0; i <= n; i++) { const a = P[i % n], d = Math.hypot(a[0] - cx, a[1] - cz) || 1; mb.v(...at(i, j), (a[0] - cx) / d * dh / l, -dr / l, (a[1] - cz) / d * dh / l, U[i], V[j], col[0], col[1], col[2]); } }
  for (let j = 0; j + 1 < prof.length; j++) for (let i = 0; i < n; i++) { const a = s + j * (n + 1) + i, b = a + n + 1; mb.i.push(a, b, a + 1, a + 1, b, b + 1); }
}
export const DOME = Array.from({ length: 6 }, (_, i) => [Math.cos(i / 5 * Math.PI / 2), Math.sin(i / 5 * Math.PI / 2)]);
export const ONION = [[0.72, 0], [0.95, 0.14], [1.04, 0.36], [0.98, 0.62], [0.74, 0.92], [0.42, 1.18], [0.2, 1.42], [0.08, 1.72], [0, 2.05]];
export const scaleProf = (P, r, h = r) => P.map(p => [p[0] * r, p[1] * h]);
// down: Unterseite (zeigt nach unten)
export function lid(mb, ring, holes, y, lay, col, down = false) {
  const flat = Array.from(ring), hs = [];
  if (holes) for (const h of holes) { hs.push(flat.length / 2); for (let i = 0; i < h.length; i++) flat.push(h[i]); }
  const t = earcut(flat, hs.length ? hs : null, 2), s = mb.count;
  mb.mat = lay;
  for (let i = 0; i < flat.length; i += 2) mb.v(flat[i], y, flat[i + 1], 0, down ? -1 : 1, 0, flat[i], flat[i + 1], col[0], col[1], col[2]);
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i], b = t[i + 1], c = t[i + 2];
    const cy = (flat[c * 2] - flat[a * 2]) * (flat[b * 2 + 1] - flat[a * 2 + 1]) - (flat[b * 2] - flat[a * 2]) * (flat[c * 2 + 1] - flat[a * 2 + 1]);
    if ((cy > 0) !== down) mb.i.push(s + a, s + b, s + c); else mb.i.push(s + a, s + c, s + b);
  }
}

// Rahmen vor einer Wand: a läuft von außen gesehen nach rechts (0 … l), d zeigt nach außen, y nach oben
export function frame(x0, z0, x1, z1) {   // Wand (x0,z0)→(x1,z1) im Umlaufsinn des Außenrings
  const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (z1 - z0) / l, nz = -(x1 - x0) / l, tx = (x0 - x1) / l, tz = (z0 - z1) / l;
  return { l, nx, nz, tx, tz, x: x1, z: z1, at: (a, d, y) => [x1 + tx * a + nx * d, y, z1 + tz * a + nz * d] };
}
// Rechteck auf der Wand (von außen gesehen a0…a1, y0…y1), d vor ihr
export function panel(mb, F, a0, a1, y0, y1, d, mat, uv, col) {
  mb.mat = mat; const p = F.at(a0, d, 0), q = F.at(a1, d, 0); wall(mb, q[0], q[2], p[0], p[2], F.nx, F.nz, y0, y1, uv[0], uv[2], uv[1], uv[3], col);
}
// Quader vor der Wand: a0…a1, Tiefe d0…d1, Höhe y0…y1; under: Unterseite, back: auch hinten
export function block(mb, F, a0, a1, d0, d1, y0, y1, mat, col, { top = true, under = false, back = false, ends = true, front = true } = {}) {
  mb.mat = mat; const A = F.at(a0, d0, 0), B = F.at(a1, d0, 0), C = F.at(a1, d1, 0), D = F.at(a0, d1, 0), w = a1 - a0, d = d1 - d0, h = y1 - y0;
  if (front) wall(mb, C[0], C[2], D[0], D[2], F.nx, F.nz, y0, y1, 0, w, 0, h, col);
  if (ends) { wall(mb, B[0], B[2], C[0], C[2], F.tx, F.tz, y0, y1, 0, d, 0, h, col); wall(mb, D[0], D[2], A[0], A[2], -F.tx, -F.tz, y0, y1, 0, d, 0, h, col); }
  if (back) wall(mb, A[0], A[2], B[0], B[2], -F.nx, -F.nz, y0, y1, 0, w, 0, h, col);
  const Q = (y) => [A, B, C, D].map(p => [p[0], y, p[2]]), uv = [[0, 0], [w, 0], [w, d], [0, d]];
  if (top) face(mb, Q(y1), uv, col, 0, 1, 0);
  if (under) face(mb, Q(y0), uv, col, 0, -1, 0);
}
// Fenster aus der Fassade mat als Bild auf der Wand: Mitte a, Unterkante y, Maßstab s (oder feste Breite w und Höhe h)
export function window1(mb, F, a, y, d, mat, col, w = 0, h = 0) {
  const W = M_WIN[mat]; if (!W) return; const ww = w || W[4], hh = h || W[5]; panel(mb, F, a - ww / 2, a + ww / 2, y, y + hh, d, mat, W, col);
}
// Geländer: Muster pat (shared/surf.js RAIL) zwischen zwei Punkten, Höhe h über ya/yb; der Handlauf liegt immer bei v = 1
export function rail(rl, ax, az, bx, bz, ya, yb, h, pat, col, u0 = 0) {
  const l = Math.hypot(bx - ax, bz - az); if (l < 0.05) return u0; const nx = (bz - az) / l, nz = -(bx - ax) / l, s = rl.count, v0 = 1 - h; rl.mat = pat;
  rl.v(ax, ya, az, nx, 0, nz, u0, v0, ...col); rl.v(bx, yb, bz, nx, 0, nz, u0 + l, v0, ...col); rl.v(bx, yb + h, bz, nx, 0, nz, u0 + l, 1, ...col); rl.v(ax, ya + h, az, nx, 0, nz, u0, 1, ...col); rl.i.push(s, s + 1, s + 2, s, s + 2, s + 3); return u0 + l;
}
// … um eine Plattform vor der Wand herum (offen zur Wand); sides: 1 links, 2 vorn, 4 rechts
export function railing(rl, F, a0, a1, d0, d1, y, h, pat, col, sides = 7) {
  const A = F.at(a0, d0, 0), B = F.at(a0, d1, 0), C = F.at(a1, d1, 0), D = F.at(a1, d0, 0);
  if (sides & 1) rail(rl, A[0], A[2], B[0], B[2], y, y, h, pat, col); if (sides & 2) rail(rl, B[0], B[2], C[0], C[2], y, y, h, pat, col); if (sides & 4) rail(rl, C[0], C[2], D[0], D[2], y, y, h, pat, col);
}
