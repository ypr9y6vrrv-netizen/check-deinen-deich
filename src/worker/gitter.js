// Gittertürme nach dem Original: Eiffelturm, Tokyo Tower und Tokyo Skytree
import { M } from '../shared/surf.js';
import { box, round, corners, face } from './forms.js';
import { beam } from './bridges.js';

const lerp = (T, y) => { for (let i = 1; i < T.length; i++) if (y <= T[i][0]) { const [a, p] = T[i - 1], [b, q] = T[i]; return p + (q - p) * (y - a) / (b - a); } return T[T.length - 1][1]; };
const WEISS = [0.93, 0.93, 0.91];

// aussen, bein: halbe Breite außen und Pfeilerbreite je Höhe; y1: Felder der vier Pfeiler, y2: des Schafts; decks: [Höhe, halbe Breite, Dicke]
const PARIS = {
  aussen: [[0, 62.5], [20, 50.5], [40, 41], [57, 34.6], [80, 27.4], [100, 22.6], [115, 19.6], [140, 15.2], [170, 11.7], [200, 9.2], [240, 6.8], [276, 5.2], [300, 3.4]], bein: [[0, 26], [57, 15.5], [115, 9.8], [150, 9]],
  y1: [-1, 13, 26, 38, 48, 57, 68, 79, 90, 101, 115], y1f: [-1, 28, 57, 86, 115], y2: [119, 131, 143, 155, 168, 181, 194, 208, 222, 236, 250, 263, 276], y2f: [119, 160, 205, 276],
  decks: [[57, 36.5, 4.6], [115, 21.5, 4], [276, 8.4, 5.5]], spitze: [[281.5, 288, 4.2, 3.4], [288, 300, 3, 0.6], [299, 318, 0.9, 0.5], [318, 330, 0.4, 0.05]], sockel: 14, dick: 1.15, bogen: true,
};
const TOKIO = {   // sieben Farbfelder in Orange und Weiß, wie es die Luftfahrt verlangt
  aussen: [[0, 44], [15, 36], [30, 29.6], [45, 24.6], [60, 20.8], [80, 16.8], [100, 13.8], [120, 11.8], [145, 9.9], [170, 8.2], [200, 6.2], [225, 4.8], [250, 3.6], [262, 3]], bein: [[0, 9.5], [40, 7.6], [80, 6.4], [120, 6]],
  y1: [-1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100], y1f: [-1, 30, 60, 100], y2: [100, 109, 118, 127, 136, 145, 156, 166, 176, 186, 196, 206, 216, 226, 237, 249, 262], y2f: [100, 145, 200, 262],
  decks: [[145, 14.6, 9.6], [249, 5.4, 5]], spitze: [[262, 285, 1.9, 1.7], [285, 309, 1.4, 1.2], [309, 333, 0.8, 0.3]], sockel: 5.5, dick: 0.8, riegel: [40, 60, 80], band: 47.5,
};
export const eiffel = (w, c) => turm(w, c, PARIS, Math.PI / 4);
export function tokyotower(w, c) { const q = w.parts.find(b => b.box && b.minH < 5 && b.H > 100); turm(w, c, TOKIO, q ? Math.atan2(q.box.uz, q.box.ux) : 0); }

// Vier Pfeiler aus Fachwerk, Plattformen, Antenne
function turm(w, { mb, hAt, wand, far }, P, A) {
  const R = P.aussen[0][1] * 0.8, g = Math.min(hAt(w.x, w.z), hAt(w.x + R, w.z), hAt(w.x - R, w.z), hAt(w.x, w.z + R), hAt(w.x, w.z - R)), c = Math.cos(A), s = Math.sin(A), col = w.col, hell = col.map(v => Math.min(1, v * 1.15));
  const X = (u, v, y) => [w.x + u * c - v * s, g + y, w.z + u * s + v * c], ton = (y, cc) => P.band ? (Math.floor(Math.max(0, y) / P.band) & 1 ? WEISS : col) : cc, B = (a, b, t, cc = col) => beam(mb, a, b, t, t, ton((a[1] + b[1]) / 2 - g, cc)); mb.mat = M.METAL;
  const feld = (U, O, t) => { const n = U.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; B(U[i], O[i], t * 1.5); B(O[i], O[j], t); B(U[i], O[j], t * 0.7, hell); B(U[j], O[i], t * 0.7, hell); } };
  const bein = (y, i, j) => { const o = lerp(P.aussen, y), b = Math.min(lerp(P.bein, y), o), q = o - b; return [[o, o], [q, o], [q, q], [o, q]].map(([u, v]) => X(u * i, v * j, y)); };
  const Y1 = far ? P.y1f : P.y1, Y2 = far ? P.y2f : P.y2, m = P.aussen[0][1] - P.bein[0][1] / 2;
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    for (let k = 0; k + 1 < Y1.length; k++) feld(bein(Y1[k], i, j), bein(Y1[k + 1], i, j), P.dick * (1 - k * 0.05));
    const p = X(m * i, m * j, 0), y = hAt(p[0], p[2]), S = P.sockel; box(mb, p[0], p[2], c, s, S, S, y - 1, y + 2.6, M.ASHLAR, [0.72, 0.68, 0.6]); mb.mat = M.METAL; wand(corners({ cx: p[0], cz: p[2], ux: c, uz: s, hl: S, hw: S }).flat(), y - 1, y + 2.6);
  }
  const ring = (y) => { const o = lerp(P.aussen, y); return [[o, o], [-o, o], [-o, -o], [o, -o]].map(([u, v]) => X(u, v, y)); };
  for (let k = 0; k + 1 < Y2.length; k++) feld(ring(Y2[k]), ring(Y2[k + 1]), P.dick * (0.74 - k * 0.026));
  for (const y of P.riegel || []) { const a = ring(y), b = ring(y + 4); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, n = far ? 3 : 8, L = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t); B(a[i], a[j], P.dick); B(b[i], b[j], P.dick); for (let q = 0; q < n; q++) B(L(a[i], a[j], q / n), L(b[i], b[j], (q + 1) / n), P.dick * 0.6); } }
  for (const [y, r, h] of P.decks) { const cc = P.band ? WEISS : hell; box(mb, w.x, w.z, c, s, r, r, g + y, g + y + h * 0.35, M.METAL, P.band ? WEISS : col, M.METAL, col, true); box(mb, w.x, w.z, c, s, r * 0.94, r * 0.94, g + y + h * 0.35, g + y + h, M.F_BAND, cc, M.CONCRETE, P.band ? [0.7, 0.7, 0.68] : [0.5, 0.46, 0.4]); mb.mat = M.METAL; }
  if (P.bogen && !far) for (let q = 0; q < 4; q++) {   // Zierbögen zwischen den Pfeilern
    const n = 14, r0 = 37, a = q * Math.PI / 2, D = (t, r) => { const u = Math.cos(t) * r, y = 10 + Math.sin(t) * r * 0.98, o = lerp(P.aussen, y) - 0.6; return X(u * Math.cos(a) - o * Math.sin(a), u * Math.sin(a) + o * Math.cos(a), y); };
    for (let i = 0; i < n; i++) { const t0 = i / n * Math.PI, t1 = (i + 1) / n * Math.PI; B(D(t0, r0), D(t1, r0), 0.7); B(D(t0, r0 + 4), D(t1, r0 + 4), 0.7); B(D(t0, r0), D(t1, r0 + 4), 0.4, hell); B(D(t1, r0), D(t1, r0 + 4), 0.4, hell); }
  }
  for (const [a, b, r0, r1] of P.spitze) round(mb, w.x, w.z, r0, r1, g + a, g + b, 8, M.METAL, ton((a + b) / 2, r0 > 4 || r0 === 0.9 ? hell : col), true);
}

// Tokyo Skytree (634 m): unten Dreieck, ab 300 m Kreis; Gitter aus weißem Stahlrohr um eine Säule, zwei Aussichtsplattformen, Antenne
export function skytree(w, { mb, dt, hAt, wand, far }) {
  const T = w.parts.find(b => b.outer.length === 6 && b.H > 300), g = Math.min(hAt(w.x, w.z), hAt(w.x + 28, w.z), hAt(w.x - 28, w.z), hAt(w.x, w.z + 28), hAt(w.x, w.z - 28)), a0 = T ? Math.atan2(T.outer[1] - w.z, T.outer[0] - w.x) : 0, col = w.col, SEITE = Math.PI * 2 / 3;
  const KREIS = [[0, 24], [150, 19], [300, 15.6], [340, 15], [450, 12.4], [497, 7.6]], r = (t, y) => { const k = Math.min(1, y / 300), q = k * k * (3 - 2 * k) * 0.6 + k * 0.4, m = ((t % SEITE) + SEITE) % SEITE - SEITE / 2, e = Math.min(33, 19.6 / Math.cos(m)) * (1 - k * 0.2); return e * (1 - q) + lerp(KREIS, y) * q; };
  const n = far ? 9 : 18, Y = far ? [-1, 60, 120, 180, 240, 300, 340] : [-1, 12, 24, 36, 48, 61, 74, 87, 100, 114, 128, 142, 156, 171, 186, 201, 216, 232, 248, 264, 281, 298, 319, 340], Y2 = far ? [352, 400, 447] : [352, 366, 380, 393, 406, 420, 433, 447], Y3 = far ? [455, 497] : [455, 469, 483, 497];
  const p = (i, y) => { const t = a0 + i / n * Math.PI * 2, q = r(t - a0, y); return [w.x + Math.cos(t) * q, g + y, w.z + Math.sin(t) * q]; }; mb.mat = M.METAL;
  for (const [L, d] of [[Y, 1.1], [Y2, 0.8], [Y3, 0.6]]) for (let k = 0; k + 1 < L.length; k++) for (let i = 0; i < n; i++) { const t = d * (1 - k * 0.018); beam(mb, p(i, L[k]), p(i, L[k + 1]), t, t, col); beam(i & 1 ? dt : mb, p(i + (k + i & 1), L[k]), p(i + 1 - (k + i & 1), L[k + 1]), t * 0.6, t * 0.6, col); if (k % 2 === 0) beam(mb, p(i, L[k + 1]), p(i + 1, L[k + 1]), t * 0.7, t * 0.7, col); }
  round(mb, w.x, w.z, 5, 4.4, g - 1, g + 497, 10, M.CONCRETE, [0.66, 0.69, 0.72]);
  const kanzel = (y, h, r0, r1) => { const N = far ? 12 : 28; round(mb, w.x, w.z, r0 * 0.7, r0, g + y - 5, g + y, N, M.METAL, [0.72, 0.76, 0.8]); round(mb, w.x, w.z, r0, r1, g + y, g + y + h, N, M.F_BAND, [0.8, 0.85, 0.9]); round(mb, w.x, w.z, r1 * 1.02, r1 * 0.98, g + y + h, g + y + h + 1.6, N, M.METAL, col, true); mb.mat = M.METAL; };
  kanzel(340, 12, 17, 23); kanzel(445, 9, 13.4, 16.6); round(mb, w.x, w.z, 4.4, 3.8, g + 497, g + 560, 10, M.METAL, col, true); round(mb, w.x, w.z, 3, 2.7, g + 560, g + 612, 8, M.METAL, col, true); round(mb, w.x, w.z, 1.7, 1, g + 612, g + 634, 8, M.METAL, col, true);
  const S = []; for (let i = 0; i < 18; i++) { const t = a0 + i / 18 * Math.PI * 2, q = r(t - a0, 0) * 0.86; S.push(w.x + Math.cos(t) * q, w.z + Math.sin(t) * q); } wand(S, g - 2, g + 14);
  mb.mat = M.F_GLASS; for (let i = 0; i < 18; i++) { const j = (i + 1) % 18, x0 = S[2 * i], z0 = S[2 * i + 1], x1 = S[2 * j], z1 = S[2 * j + 1], l = Math.hypot(x1 - x0, z1 - z0) / 12.8, mx = (x0 + x1) / 2 - w.x, mz = (z0 + z1) / 2 - w.z; face(mb, [[x0, g - 2, z0], [x1, g - 2, z1], [x1, g + 12, z1], [x0, g + 12, z0]], [[0, 0], [l, 0], [l, 1], [0, 1]], [0.86, 0.9, 0.94], mx, 0, mz); }
  const D = []; for (let i = 0; i < 18; i++) D.push([S[2 * i], g + 12, S[2 * i + 1]]); mb.mat = M.FLATROOF; face(mb, D, D.map(q => [q[0] - w.x, q[2] - w.z]), [0.62, 0.64, 0.66], 0, 1, 0);
}
