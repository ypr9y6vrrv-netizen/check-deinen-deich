// Berühmte Kirchen und Türme nach dem Original: Kölner Dom, Basilius-Kathedrale, Wat Arun, Big Ben. Maße in Metern; örtliche Achsen u (Ost) und
// v (Nord), y über dem Boden. In fernen Kacheln (far) nur die großen Körper
import { M } from '../shared/surf.js';
import { box, round, dome, frame, face, block, ONION } from './forms.js';
import { beam } from './bridges.js';
import { arch, window2, portal } from './faith.js';
import { mul, achsen, umlauf, waende, rechteck, mauer, gesims, uhr } from './bau.js';

const GOLD = [0.86, 0.66, 0.24], DUNKEL = [0.12, 0.12, 0.14], kreis = (r, n, u = 0, v = 0, d = 0) => Array.from({ length: n }, (_, i) => [u + Math.cos((i + d) / n * Math.PI * 2) * r, v + Math.sin((i + d) / n * Math.PI * 2) * r]);
// Fläche zwischen zwei gleich langen Punktfolgen (Dachschräge); Punkte [u, v]
function schraege(mb, A, P, y0, Q, y1, lay, col, zu = false) {
  const o = A.p(0, 0); mb.mat = lay;
  for (let i = 0, n = P.length; i < (zu ? n : n - 1); i++) { const a = P[i], b = P[(i + 1) % n], c = Q[(i + 1) % n], d = Q[i], u = a[0] + b[0] - c[0] - d[0], v = a[1] + b[1] - c[1] - d[1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.hypot(u, v) / 2, s = Math.hypot(k, y1 - y0), N = A.p(u, v); if (l < 0.01) continue; const e = (l - Math.hypot(c[0] - d[0], c[1] - d[1])) / 2; face(mb, [A.q(a[0], y0, a[1]), A.q(b[0], y0, b[1]), A.q(c[0], y1, c[1]), A.q(d[0], y1, d[1])], [[0, 0], [l, 0], [l - e, s], [e, s]], col, N[0] - o[0], Math.max(0.1, k), N[1] - o[1]); }
}
// Wandstück von a nach b, Außenseite zu der Seite, auf der c liegt
const stueck = (A, a, b, c) => { const p = A.p(...a), q = A.p(...b), F = frame(...p, ...q), m = A.p(...c); return (m[0] - p[0]) * F.nx + (m[1] - p[1]) * F.nz > 0 ? F : frame(...q, ...p); };
// Fiale: Pfeiler mit Spitze
const fiale = (mb, A, u, v, r, y0, y1, y2, col) => { const m = A.p(u, v); box(mb, ...m, A.ux, A.uz, r, r, y0, y1, M.ASHLAR, col, null); round(mb, ...m, r * 1.32, 0, y1, y2, 6, M.ASHLAR, col); };

// Kölner Dom: 144 m lang, Türme 157 m, First 61 m. w: Vierung
export function koelnerdom(w, { mb, hAt, wand, far }) {
  const A = achsen(w.x, w.z, 0.026), g = [[-72, 0], [60, 0], [0, 38], [0, -38], [-40, 24], [-40, -24], [40, 24]].map(q => hAt(...A.p(...q))).sort((a, b) => a - b)[3], STEIN = [0.5, 0.46, 0.4], HELL = [0.62, 0.57, 0.49], DACH = [0.38, 0.43, 0.45], GLAS = [0.4, 0.45, 0.54];
  const chor = (r) => Array.from({ length: 7 }, (_, i) => { const t = (i / 6 - 0.5) * Math.PI; return [41 + Math.cos(t) * r, Math.sin(t) * r]; }), T = 20, S = 45, first = 61, welt = (P) => umlauf(P.map(q => A.p(...q)));
  // Seitenschiffe mit Chorumgang, Querhaus; Pultdächer bis an das Hochschiff
  const aussen = [[-54, -22.6], ...chor(22.6), [-54, 22.6]], innen = [[-54, -7.4], ...chor(7.4), [-54, 7.4]], quer = rechteck(A, -15.3, 15.3, -38.7, 38.7), R = welt(aussen);
  for (const r of [R, quer]) { mauer(mb, r, g - 8, g + T, M.ASHLAR, STEIN); wand(r.flat(), g - 8, g + T); if (!far) { gesims(mb, r, g + T - 0.9, g + T + 0.5, 0.4, HELL); gesims(mb, r, g - 3, g + 1.2, 0.35, mul(STEIN, 0.85)); } }
  schraege(mb, A, aussen, g + T, innen, g + T + 6, M.SEAM, DACH); for (const s of [-1, 1]) schraege(mb, A, [[s * 15.3, -38.7], [s * 15.3, 38.7]], g + T, [[s * 7.4, -38.7], [s * 7.4, 38.7]], g + T + 6, M.SEAM, DACH);
  // Hochschiff und Querschiff mit Steildach
  mauer(mb, welt([[-56, -7.4], ...chor(7.4), [-56, 7.4]]), g + T, g + S, M.ASHLAR, STEIN); mauer(mb, rechteck(A, -7.4, 7.4, -39.4, 39.4), g + T, g + S, M.ASHLAR, STEIN);
  schraege(mb, A, chor(8.2), g + S, chor(0.01), g + first, M.SEAM, DACH); for (const s of [-1, 1]) { schraege(mb, A, [[-56, s * 8.2], [41, s * 8.2]], g + S, [[-56, 0], [41, 0]], g + first, M.SEAM, DACH); schraege(mb, A, [[s * 8.2, -39.4], [s * 8.2, 39.4]], g + S, [[0, -39.4], [0, 39.4]], g + first, M.SEAM, DACH); }
  const spitz = (F, m, y, b, h, col) => { mb.mat = M.ASHLAR; face(mb, [F.at(m - b, 0.02, y), F.at(m + b, 0.02, y), F.at(m, 0.02, y + h)], [[0, 0], [2 * b, 0], [b, h]], col, F.nx, 0, F.nz); };
  for (const s of [-1, 1]) spitz(stueck(A, [-7.4, s * 39.4], [7.4, s * 39.4], [0, s * 60]), 7.4, g + S, 8.2, first - S + 0.8, STEIN);
  // Dachreiter über der Vierung
  round(mb, ...A.p(0, 0), 3.5, 3.2, g + 54, g + 71, 8, M.SEAM, mul(DACH, 0.86)); round(mb, ...A.p(0, 0), 3.7, 0.15, g + 71, g + 107, 8, M.SEAM, DACH); dome(mb, ...A.p(0, 0), g + 106.4, [[0.1, 0], [0.7, 0.7], [0.1, 1.6]], 6, M.METAL, GOLD);
  // Westfassade zwischen den Türmen
  const M0 = rechteck(A, -73, -56, -5.6, 5.6); mauer(mb, M0, g - 8, g + 47, M.ASHLAR, STEIN); const W = stueck(A, [-73, -5.6], [-73, 5.6], [-99, 0]); spitz(W, 5.6, g + 47, 5.6, 14, STEIN); schraege(mb, A, [[-73, -5.6], [-56, -5.6]], g + 47, [[-73, 0], [-56, 0]], g + 61, M.SEAM, DACH); schraege(mb, A, [[-73, 5.6], [-56, 5.6]], g + 47, [[-73, 0], [-56, 0]], g + 61, M.SEAM, DACH);
  const turm = (v0) => {
    const m = A.p(-64.2, v0), B = achsen(...m, 0.026), K = (r, y0, y1, col = STEIN) => box(mb, ...m, B.ux, B.uz, r, r, g + y0, g + y1, M.ASHLAR, col, M.ASHLAR, col), okt = (r) => umlauf(kreis(r, 8, 0, 0, 0.5).map(q => B.p(...q)));
    K(10.6, -8, 22); K(10, 22, 46); K(9.2, 46, 71); for (const [y, r] of [[21.4, 11.2], [45.4, 10.6], [70.2, 10]]) K(r, y, y + 1.3, HELL); const G = rechteck(B, -10.6, 10.6, -10.6, 10.6); wand(G.flat(), g - 8, g + 71);
    mauer(mb, okt(8), g + 71, g + 101, M.ASHLAR, STEIN); for (const i of [-1, 1]) for (const j of [-1, 1]) fiale(mb, B, i * 7.7, j * 7.7, 1.5, g + 71, g + 87, g + 103, STEIN);
    // Turmhelm aus durchbrochenem Maßwerk: dunkler Kern, davor Rippen und Ringe
    round(mb, ...m, far ? 7.6 : 6.9, 0.3, g + 101, g + 149, 8, M.ASHLAR, mul(STEIN, far ? 0.9 : 0.6)); round(mb, ...m, 0.4, 0.25, g + 148, g + 157.4, 5, M.ASHLAR, HELL); round(mb, ...m, 0.4, 1.7, g + 150.4, g + 151.6, 8, M.ASHLAR, HELL, true); round(mb, ...m, 0.3, 1.1, g + 154, g + 154.9, 8, M.ASHLAR, HELL, true);
    if (far) return; const helm = (t, q) => { const r = 7.9 * (1 - t) + 0.45 * t, a = (q + 0.5) / 4 * Math.PI, p = B.p(Math.cos(a) * r, Math.sin(a) * r); return [p[0], g + 101 + 48 * t, p[1]]; };
    for (let q = 0; q < 8; q++) { beam(mb, helm(0, q), helm(1, q), 0.75, 0.75, HELL); for (const t of [0, 0.09, 0.19, 0.3, 0.42, 0.55, 0.69, 0.83]) beam(mb, helm(t, q), helm(t, q + 1), 0.55, 0.7, HELL); for (const t of [0.14, 0.36, 0.62]) { const a = helm(t, q); round(mb, a[0], a[2], 0.2, 0.75, a[1], a[1] + 0.8, 5, M.ASHLAR, HELL, true); } }
    for (const F of waende(okt(8))) { window2(mb, F, F.l / 2, g + 74, 3.6, 17, 0.9, HELL, DUNKEL); spitz(F, F.l / 2, g + 96, F.l * 0.46, 11, HELL); }
    for (const F of waende(G)) {
      const c = F.l / 2; for (const a of [1.4, F.l - 1.4]) { block(mb, F, a - 1.5, a + 1.5, 0, 2.4, g - 8, g + 25, M.ASHLAR, STEIN); block(mb, F, a - 1.25, a + 1.25, -0.6, 1.5, g + 25, g + 50, M.ASHLAR, STEIN); block(mb, F, a - 1, a + 1, -1.4, 0.4, g + 50, g + 72, M.ASHLAR, STEIN); const p = F.at(a, -0.6, 0); round(mb, p[0], p[2], 1.35, 0, g + 72, g + 82, 6, M.ASHLAR, HELL); }
      block(mb, F, c - 0.8, c + 0.8, -0.6, 1.4, g - 8, g + 46, M.ASHLAR, STEIN); block(mb, F, c - 0.6, c + 0.6, -1.4, 0.2, g + 46, g + 70, M.ASHLAR, STEIN);
      for (const s of [-1, 1]) { const a = c + s * 4.3; window2(mb, F, a, g + 6.5, 3.8, 8.6, 0.9, HELL, GLAS); arch(mb, F, a, g + 25, 3.9, 14, 0.9, -0.55, M.ASHLAR, HELL); arch(mb, F, a, g + 25.3, 3.3, 13.6, 0.9, -0.52, M.PLAIN, DUNKEL); arch(mb, F, a, g + 49, 3.7, 14.5, 0.9, -1.35, M.ASHLAR, HELL); arch(mb, F, a, g + 49.3, 3.1, 14.1, 0.9, -1.32, M.PLAIN, DUNKEL); spitz(F, a, g + 17.5, 2.7, 6.4, HELL); }
    }
  };
  turm(16.6); turm(-16.6); if (far) return;
  // Strebewerk: äußere Pfeiler, freistehende Pfeiler und Bögen zum Hochschiff; dazwischen die Fenster der Joche
  const strebe = (u, v, U, V) => { const e = (r) => [u + (U - u) * r, v + (V - v) * r], a = e(0), b = e(0.5), c = e(1), q = (p, y) => A.q(p[0], g + y, p[1]); fiale(mb, A, ...a, 1.15, g - 8, g + 28, g + 37, STEIN); fiale(mb, A, ...b, 0.95, g + 18, g + 37, g + 47, STEIN); for (const [s, y, t, z] of [[a, 24, b, 30], [b, 31, c, 38], [b, 36, c, 43]]) beam(mb, q(s, y), q(t, z), 0.8, 1, STEIN); };
  for (const [a, e, n] of [[-54, -15.3, 5], [15.3, 41, 4]]) for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const d = (e - a) / n, u = a + (i + 0.5) * d; if (i || a > 0) strebe(a + i * d, s * 23.2, a + i * d, s * 7.6); window2(mb, stueck(A, [u - d / 2, s * 22.6], [u + d / 2, s * 22.6], [u, s * 60]), d / 2, g + 5, 4, 8, 0.9, HELL, GLAS); window2(mb, stueck(A, [u - d / 2, s * 7.4], [u + d / 2, s * 7.4], [u, s * 60]), d / 2, g + 28, 4.4, 10.5, 0.9, HELL, GLAS);
  }
  const X = chor(23.2), Y = chor(7.6), X1 = chor(22.6), Y1 = chor(7.4); for (let i = 0; i < 7; i++) { strebe(...X[i], ...Y[i]); if (i < 6) { for (const [P, y, b, h] of [[X1, 5, 5, 7.6], [Y1, 28, 2.4, 11.4]]) { const F = stueck(A, P[i], P[i + 1], [(P[i][0] - 41) * 3 + 41, P[i][1] * 3]); window2(mb, F, F.l / 2, g + y, b, h, 0.9, HELL, GLAS); } } }
  for (const s of [-1, 1]) {   // Fronten des Querhauses, Seiten
    const F = stueck(A, [-15.3, s * 38.7], [15.3, s * 38.7], [0, s * 80]), c = F.l / 2; for (const [k, b, h] of [[0, 5, 5], [-10.6, 3.6, 4], [10.6, 3.6, 4]]) { portal(mb, F, c + k, g + 0.4, b, h, 0.9, HELL); spitz(F, c + k, g + 9, b * 0.72, 9.4, HELL); } const O = stueck(A, [-7.4, s * 39.4], [7.4, s * 39.4], [0, s * 80]); window2(mb, O, 7.4, g + 20.6, 8.6, 14, 0.9, HELL, GLAS); arch(mb, O, 7.4, g + 49, 2.6, 3, 0.9, 0.06, M.PLAIN, DUNKEL);
    for (const u of [-8.4, 8.4]) fiale(mb, A, u, s * 39.2, 1.7, g - 8, g + 52, g + 68, STEIN); for (const u of [-15.6, 15.6]) fiale(mb, A, u, s * 38.6, 1.5, g - 8, g + 28, g + 40, STEIN);
    for (const u of [-15.3, 15.3]) for (const v of [27, 33]) { const Q = stueck(A, [u, s * (v - 3)], [u, s * (v + 3)], [u * 3, s * v]); window2(mb, Q, 3, g + 5, 3.4, 8.4, 0.9, HELL, GLAS); } for (const u of [-7.4, 7.4]) for (const v of [12, 19, 26, 33]) { const Q = stueck(A, [u, s * (v - 3)], [u, s * (v + 3)], [u * 3, s * v]); window2(mb, Q, 3, g + 28, 3.8, 10.5, 0.9, HELL, GLAS); }
  }
  portal(mb, W, 5.6, g + 0.4, 6, 6.5, 0.9, HELL); spitz(W, 5.6, g + 11.6, 4.6, 13, HELL); window2(mb, W, 5.6, g + 25.5, 6.6, 12.5, 0.9, HELL, GLAS);
}

// Zwiebelhaube in zwei Farben: gerade oder gedrehte Streifen, Rauten
function zwiebel(mb, x, z, y, r, h, n, A, B, dreh, raute = false) {
  const P = ONION.map(p => [p[0] * r, p[1] / 2.05 * h]); mb.mat = M.PLAIN;
  for (let j = 0; j + 1 < P.length; j++) for (let i = 0; i < n; i++) { const w = (k, d) => (i + d + dreh * k) / n * Math.PI * 2, V = [[j, 0], [j, 1], [j + 1, 1], [j + 1, 0]].map(([k, d]) => { const a = w(k, d); return [x + Math.cos(a) * P[k][0], y + P[k][1], z + Math.sin(a) * P[k][0]]; }), m = w(j + 0.5, 0.5); face(mb, j + 2 === P.length ? V.slice(0, 3) : V, [[0, 0], [1, 0], [1, 1], [0, 1]].slice(0, j + 2 === P.length ? 3 : 4), (raute ? i + j : i) % 2 ? A : B, Math.cos(m), j < 2 ? -0.1 : 0.4, Math.sin(m)); }
}
const kreuz = (mb, x, z, y, h) => { beam(mb, [x, y, z], [x, y + h, z], 0.13, 0.13, GOLD); beam(mb, [x - h * 0.24, y + h * 0.68, z], [x + h * 0.24, y + h * 0.68, z], 0.1, 0.1, GOLD); beam(mb, [x - h * 0.13, y + h * 0.86, z], [x + h * 0.13, y + h * 0.86, z], 0.1, 0.1, GOLD); };

// Basilius-Kathedrale am Roten Platz: Zeltdachturm in der Mitte, acht Kapellen mit bunten Zwiebeln, Glockenturm. w: Mitte
export function basilius(w, { mb, hAt, wand, far }) {
  const A = achsen(w.x, w.z, 0), g = Math.min(...kreis(17, 6).map(q => hAt(...A.p(...q)))), ZIEGEL = [0.63, 0.25, 0.19], WEISS = [0.93, 0.9, 0.84], GRUEN = [0.2, 0.44, 0.31], BLAU = [0.16, 0.34, 0.62], ROT = [0.72, 0.17, 0.14], GELB = [0.88, 0.7, 0.25], n = far ? 8 : 16;
  const turm = (u, v, r, y0, y1, k = 8, lay = M.BRICK, col = ZIEGEL) => { const R = umlauf(kreis(r, k, u, v, 0.5).map(q => A.p(...q))); mauer(mb, R, g + y0, g + y1, lay, col); return R; }, band = (u, v, r, y, h, col = WEISS, k = 8) => round(mb, ...A.p(u, v), r, r, g + y, g + y + h, far ? 6 : k * 2, M.ASHLAR, col, true);
  // Kranz aus Ziergiebeln (Kokoschniki)
  const kranz = (R, y, b, h, a = ROT, c = WEISS) => { if (!far) for (const F of waende(R)) { const m = Math.max(1, Math.round(F.l / b)); for (let i = 0; i < m; i++) { arch(mb, F, (i + 0.5) * F.l / m, g + y, F.l / m * 0.96, h * 0.35, 0.35, 0.12, M.ASHLAR, c); arch(mb, F, (i + 0.5) * F.l / m, g + y, F.l / m * 0.66, h * 0.25, 0.35, 0.16, M.PLAIN, a); } } };
  // Unterbau mit umlaufender Galerie
  const G = turm(0, 0, 19.6, -4, 8.6, 12), I = kreis(14, 12, 0, 0, 0.5); wand(G.flat(), g - 4, g + 9); schraege(mb, A, kreis(20.2, 12, 0, 0, 0.5), g + 8.6, I, g + 11.4, M.SEAM, GRUEN, true); turm(0, 0, 13.8, 8, 14); schraege(mb, A, kreis(14.2, 8, 0, 0, 0.5), g + 14, kreis(7, 8, 0, 0, 0.5), g + 17, M.SEAM, GRUEN, true);
  if (!far) for (const F of waende(G)) { const m = 3; for (let i = 0; i < m; i++) { const a = (i + 0.5) * F.l / m; arch(mb, F, a, g + 0.2, 2.5, 2, 0, 0.05, M.ASHLAR, WEISS); arch(mb, F, a, g + 0.2, 2, 1.9, 0, 0.09, M.PLAIN, DUNKEL); arch(mb, F, a, g + 4.7, 2.3, 1.7, 0, 0.05, M.ASHLAR, WEISS); arch(mb, F, a, g + 4.7, 1.8, 1.6, 0, 0.09, M.PLAIN, [0.24, 0.3, 0.34]); } for (const y of [4, 7.9]) block(mb, F, -0.2, F.l + 0.2, 0, 0.3, g + y, g + y + 0.45, M.ASHLAR, WEISS, { under: true }); }
  // Mittelturm
  const c = A.p(0.1, -0.4), T = turm(0.1, -0.4, 6.7, 14, 29); band(0.1, -0.4, 7.1, 22, 0.6); band(0.1, -0.4, 7.1, 28.6, 0.7); kranz(T, 24, 2.6, 4); const O = turm(0.1, -0.4, 4.7, 29, 40); band(0.1, -0.4, 5.2, 39.4, 0.9); kranz(O, 35.4, 1.8, 3, GRUEN);
  if (!far) for (const [R, y, h] of [[T, 16.4, 3.6], [O, 30.6, 3.4]]) for (const F of waende(R)) window2(mb, F, F.l / 2, g + y, 1.2, h, 0, WEISS, [0.3, 0.36, 0.42]);
  round(mb, ...c, 4.8, 1.5, g + 40.2, g + 54.5, 8, M.TILES, ZIEGEL); if (!far) for (const F of waende(umlauf(kreis(3.4, 8, 0.1, -0.4, 0.5).map(q => A.p(...q))))) block(mb, F, F.l / 2 - 0.35, F.l / 2 + 0.35, 0.2, 0.9, g + 45, g + 46.6, M.ASHLAR, WEISS); round(mb, ...c, 1.4, 1.4, g + 54.4, g + 56.6, 8, M.ASHLAR, WEISS); dome(mb, ...c, g + 56.4, ONION.map(p => [p[0] * 2, p[1] * 2.3]), far ? 6 : 14, M.METAL, GOLD); kreuz(mb, c[0], c[1], g + 60.6, 4.6);
  // Vier große und vier kleine Kapellen
  for (const [u, v, a, b, dreh, raute] of [[-12.8, -7.5, BLAU, WEISS, 0, false], [6.6, -13, GRUEN, ROT, 0, true], [13, 5.9, GELB, GRUEN, 0.55, false], [-5.4, 11.5, ROT, WEISS, 0.4, false]]) {
    const p = A.p(u, v), U = turm(u, v, 4.7, 0, 15), V = turm(u, v, 3.9, 15, 22.5); band(u, v, 5.1, 14.6, 0.6); band(u, v, 4.3, 22.1, 0.6); kranz(U, 11.6, 2, 3, GRUEN); kranz(V, 19.4, 1.7, 2.8); round(mb, ...p, 2.9, 2.7, g + 22.6, g + 26, far ? 6 : 12, M.ASHLAR, WEISS); zwiebel(mb, ...p, g + 25.6, 4.5, 11.6, n, a, b, dreh, raute); kreuz(mb, p[0], p[1], g + 36.8, 3.4);
    if (!far) for (const F of waende(V)) window2(mb, F, F.l / 2, g + 16.2, 0.9, 2, 0, WEISS, [0.3, 0.36, 0.42]);
  }
  for (const [u, v, a, b, dreh, raute] of [[4.5, 10, GRUEN, WEISS, 0.5, false], [11.4, -3.3, BLAU, GELB, 0, true], [-3.8, -11, ROT, GELB, 0.5, false], [-10.7, 2.1, GRUEN, GELB, 0, true]]) { const p = A.p(u, v), U = turm(u, v, 3, 0, 16); band(u, v, 3.4, 15.7, 0.5); kranz(U, 12.8, 1.5, 2.6); round(mb, ...p, 1.8, 1.7, g + 16.1, g + 19.4, far ? 6 : 10, M.ASHLAR, WEISS); zwiebel(mb, ...p, g + 19, 2.8, 7.4, far ? 6 : 12, a, b, dreh, raute); kreuz(mb, p[0], p[1], g + 26.1, 2.4); }
  // Glockenturm im Südosten
  const q = A.p(27.2, -3.9), B = turm(27.2, -3.9, 5.4, -4, 10, 4), C = turm(27.2, -3.9, 3.7, 10, 20); wand(B.flat(), g - 4, g + 10); band(27.2, -3.9, 4.1, 19.6, 0.6); round(mb, ...q, 5.3, 3.7, g + 10, g + 11.4, 4, M.SEAM, GRUEN); round(mb, ...q, 4.1, 0.6, g + 20.2, g + 31, 8, M.TILES, GRUEN); dome(mb, ...q, g + 30.6, ONION.map(p => [p[0] * 0.9, p[1]]), 8, M.METAL, GOLD); kreuz(mb, q[0], q[1], g + 32.6, 2);
  if (!far) for (const F of waende(C)) { arch(mb, F, F.l / 2, g + 13, 1.7, 4, 0, 0.05, M.ASHLAR, WEISS); arch(mb, F, F.l / 2, g + 13, 1.3, 3.9, 0, 0.09, M.PLAIN, DUNKEL); }
}

// Wat Arun in Bangkok: großer Prang (82 m) auf Terrassen, vier kleine Prangs an den Ecken, steile Treppen. w: Mitte
export function watarun(w, { mb, hAt, wand, far }) {
  const A = achsen(w.x, w.z, (w.az || 0)), g = Math.min(...kreis(27, 6).map(q => hAt(...A.p(...q)))), PUTZ = [0.85, 0.83, 0.77], BUNT = [0.62, 0.57, 0.48], KACHEL = [0.55, 0.62, 0.55];
  // abgetreppter quadratischer Grundriss
  const stern = (r) => { const a = r * 0.72, b = r * 0.86, Q = [[r, -a], [r, a], [b, a], [b, b], [a, b], [a, r]], P = []; for (let q = 0; q < 4; q++) for (const [x, y] of Q.slice(1)) P.push(q === 0 ? [x, y] : q === 1 ? [-y, x] : q === 2 ? [-x, -y] : [y, -x]); return P; };
  const stufe = (u, v, r, y0, y1, r1 = r) => { const P = stern(r).map(q => [q[0] + u, q[1] + v]), Q = stern(r1).map(q => [q[0] + u, q[1] + v]); schraege(mb, A, P, g + y0, Q, g + y1, M.ASHLAR, PUTZ, true); return P; };
  const deck = (u, v, r, y, col = PUTZ) => { const P = stern(r).map(q => [q[0] + u, q[1] + v]); mb.mat = M.ASHLAR; face(mb, P.map(q => A.q(q[0], g + y, q[1])), P, col, 0, 1, 0); }, fries = (u, v, r, y, h, col) => { const P = stern(r).map(q => [q[0] + u, q[1] + v]); schraege(mb, A, P, g + y, P, g + y + h, M.ASHLAR, col, true); mb.mat = M.ASHLAR; face(mb, P.map(q => A.q(q[0], g + y + h, q[1])), P, col, 0, 1, 0); };
  const prang = (u, v, r, y, h) => { const P = [[1, 0], [0.94, 0.07], [0.8, 0.09], [0.76, 0.2], [0.64, 0.22], [0.6, 0.36], [0.52, 0.38], [0.5, 0.52], [0.47, 0.66], [0.42, 0.76], [0.32, 0.85], [0.18, 0.91], [0.05, 0.94]]; for (let i = 0; i + 1 < P.length; i++) stufe(u, v, r * P[i][0], y + h * P[i][1], y + h * P[i + 1][1], r * P[i + 1][0]); if (!far) for (const [k, t, c] of [[0.96, 0.065, BUNT], [0.79, 0.19, KACHEL], [0.63, 0.35, BUNT], [0.525, 0.5, KACHEL], [0.49, 0.64, BUNT]]) fries(u, v, r * k, y + h * t, h * 0.012, c); const m = A.p(u, v); round(mb, ...m, r * 0.05, 0.05, g + y + h * 0.94, g + y + h, 6, M.METAL, GOLD); };
  for (const [r, y0, y1] of [[27, -4, 5.4], [21, 5.4, 11.4], [16, 11.4, 17.4]]) { stufe(0, 0, r, y0, y1, r - 0.4); deck(0, 0, r - 0.4, y1); if (!far) { fries(0, 0, r + 0.5, y1 - 0.9, 0.5, BUNT); fries(0, 0, r + 0.3, Math.max(0, y0) + 0.8, 0.5, KACHEL); } }
  wand(umlauf(stern(27).map(q => A.p(...q))).flat(), g - 4, g + 5.4); prang(0, 0, 11.6, 17.4, 64.6);
  for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = i * 30, v = j * 30, P = stern(5.6).map(q => A.p(q[0] + u, q[1] + v)); stufe(u, v, 5.6, -4, 3, 5.4); deck(u, v, 5.4, 3); wand(umlauf(P).flat(), g - 4, g + 6); prang(u, v, 4.4, 3, 30); }
  if (far) return; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const [r0, y0, r1, y1] of [[30, 0, 26.4, 5.4], [23.4, 5.4, 20.4, 11.4], [18, 11.4, 15.4, 17.4]]) {   // Treppen
    const Q = (r, s) => [i * r - j * s, j * r + i * s]; schraege(mb, A, [Q(r0, -2.4), Q(r0, 2.4)], g + y0, [Q(r1, -2.4), Q(r1, 2.4)], g + y1, M.ASHLAR, mul(PUTZ, 0.86)); for (const s of [-2.7, 2.7]) { const a = Q(r0, s), b = Q(r1, s); beam(mb, A.q(a[0], g + y0 + 0.6, a[1]), A.q(b[0], g + y1 + 0.6, b[1]), 0.6, 1.4, PUTZ); }
  }
}

// Elizabeth Tower (Big Ben), 96 m
export function bigben(w, { mb, hAt, wand, far }) {
  const A = achsen(w.x, w.z, 0.1), g = hAt(w.x, w.z), STEIN = [0.84, 0.73, 0.52], HELL = [0.9, 0.81, 0.62], DACH = [0.36, 0.38, 0.37], m = A.p(0, 0), K = (r, y0, y1, col = STEIN, lay = M.ASHLAR) => box(mb, ...m, A.ux, A.uz, r, r, g + y0, g + y1, lay, col, lay, col, true), pyr = (r0, r1, y0, y1, lay = M.SEAM, col = DACH) => { const q = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]]; schraege(mb, A, q(r0), g + y0, q(r1), g + y1, lay, col, true); };
  K(6.1, -3, 48); K(6.9, 48, 60.6); K(7.4, 60, 61.2, HELL); K(5.9, 61.2, 66.6); K(6.5, 66.4, 67.4, HELL); pyr(6.4, 3.4, 67.4, 76.4); K(3.7, 76.2, 77, GOLD, M.METAL); K(2.9, 77, 80.6, HELL); K(3.6, 80.6, 81.3, GOLD, M.METAL); pyr(3.5, 0.15, 81.3, 93); round(mb, ...m, 0.16, 0.06, g + 92.6, g + 97, 5, M.METAL, GOLD); dome(mb, ...m, g + 94, [[0.05, 0], [0.45, 0.4], [0.05, 0.9]], 6, M.METAL, GOLD); const R = rechteck(A, -6.1, 6.1, -6.1, 6.1); wand(R.flat(), g - 3, g + 61);
  for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { box(mb, ...A.p(i * 6.1, j * 6.1), A.ux, A.uz, 0.9, 0.9, g - 3, g + 48, M.ASHLAR, HELL, null); fiale(mb, A, i * 6.7, j * 6.7, 0.6, g + 48, g + 63, g + 68.5, HELL); }
  for (const F of waende(rechteck(A, -6.9, 6.9, -6.9, 6.9))) uhr(mb, F, F.l / 2, g + 54.4, 3.5, [0.95, 0.95, 0.9], DUNKEL, GOLD);
  if (far) return; for (const F of waende(R)) { for (let i = 0; i < 7; i++) { const a = F.l / 2 + (i - 3) * 1.45; block(mb, F, a - 0.16, a + 0.16, 0, 0.22, g + 4, g + 47, M.ASHLAR, HELL); if (i < 6) for (const y of [7, 15.5, 24, 32.5, 41]) arch(mb, F, a + 0.72, g + y, 0.62, 3.6, 0.6, 0.05, M.PLAIN, [0.27, 0.25, 0.22]); } for (const y of [4, 13.4, 22, 30.6, 39]) block(mb, F, 0, F.l, 0, 0.35, g + y, g + y + 0.6, M.ASHLAR, HELL, { under: true }); }
  for (const F of waende(rechteck(A, -5.9, 5.9, -5.9, 5.9))) for (let i = 0; i < 7; i++) arch(mb, F, F.l / 2 + (i - 3) * 1.55, g + 61.8, 1, 3, 0.6, 0.05, M.PLAIN, DUNKEL);
}
