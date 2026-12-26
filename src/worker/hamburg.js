// Hamburg nach dem Original: Michel, Rathaus und Elbphilharmonie. Maße in Metern; örtliche Achsen u (längs) und v (quer dazu), y über dem Boden
import { M } from '../shared/surf.js';
import { box, round, dome, frame, face, panel, block, lid } from './forms.js';
import { beam } from './bridges.js';
import { arch, window2, portal } from './faith.js';

const SAND = [0.84, 0.78, 0.66], KUPFER = [0.42, 0.63, 0.55], GOLD = [0.86, 0.66, 0.24], DARK = [0.13, 0.13, 0.14], WEISS = [0.93, 0.92, 0.88];
const mul = (c, k) => c.map(v => Math.min(1, v * k));
// Achsen durch (x, z), um w gegen Osten nach Norden gedreht
const achsen = (x, z, w) => { const c = Math.cos(w), s = Math.sin(w), p = (u, v) => [x + u * c - v * s, z - u * s - v * c]; return { p, ux: c, uz: -s, q: (u, y, v) => { const a = p(u, v); return [a[0], y, a[1]]; } }; };
const umlauf = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a < 0 ? P.slice().reverse() : P; };
const waende = (P) => P.map((p, i) => frame(...p, ...P[(i + 1) % P.length]));
const rechteck = (A, u0, u1, v0, v1) => umlauf([A.p(u0, v0), A.p(u1, v0), A.p(u1, v1), A.p(u0, v1)]);
const mauer = (mb, R, y0, y1, lay, col) => { for (const F of waende(R)) panel(mb, F, 0, F.l, y0, y1, 0, lay, [0, 0, F.l, y1 - y0], col); };
const gesims = (mb, R, y0, y1, d, col, lay = M.ASHLAR) => { for (const F of waende(R)) block(mb, F, -d, F.l + d, 0, d, y0, y1, lay, col, { under: true }); };

// Steildach über einem Rechteck: Traufe y, Höhe h, oben um e eingezogen
function walm(mb, A, u0, u1, v0, v1, y, h, e, lay, col, o = 0.5) {
  const E = [[u0 - o, v0 - o], [u1 + o, v0 - o], [u1 + o, v1 + o], [u0 - o, v1 + o]], T = [[u0 + e, v0 + e], [u1 - e, v0 + e], [u1 - e, v1 - e], [u0 + e, v1 - e]], s = Math.hypot(h, e + o); mb.mat = lay;
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, l = Math.hypot(E[j][0] - E[i][0], E[j][1] - E[i][1]), n = i & 1 ? [i === 1 ? 1 : -1, 0] : [0, i === 0 ? -1 : 1], a = A.p(n[0], n[1]), b = A.p(0, 0); face(mb, [A.q(E[i][0], y, E[i][1]), A.q(E[j][0], y, E[j][1]), A.q(T[j][0], y + h, T[j][1]), A.q(T[i][0], y + h, T[i][1])], [[0, 0], [l, 0], [l - e, s], [e, s]], col, a[0] - b[0], 0.4, a[1] - b[1]); }
  if (u1 - u0 > 2 * e + 0.05 && v1 - v0 > 2 * e + 0.05) face(mb, T.map(t => A.q(t[0], y + h, t[1])), T, col, 0, 1, 0);
}
// Ziergiebel oder Gaube auf der Wandlinie: Breite w, Höhe h, t Meter tief ins Dach
function giebel(mb, F, a, y, w, h, t, lay, col, dach) {
  const r = w / 2, k = h * 0.56, V = [[-r, 0], [r, 0], [r, k], [0, h], [-r, k]], P = (d) => V.map(([x, q]) => F.at(a + x, d, y + q)), f = P(0.12), b = P(-t); mb.mat = lay; face(mb, f, V.map(([x, q]) => [x + r, q]), col, F.nx, 0, F.nz);
  for (const s of [-1, 1]) { const i = s > 0 ? 1 : 0, j = s > 0 ? 2 : 4; mb.mat = lay; face(mb, [f[i], b[i], b[j], f[j]], [[0, 0], [t, 0], [t, k], [0, k]], col, F.tx * s, 0, F.tz * s); mb.mat = M.SEAM; face(mb, [f[j], b[j], b[3], f[3]], [[0, 0], [t, 0], [t, r], [0, r]], dach, F.tx * s * 0.6, 0.8, F.tz * s * 0.6); }
}
// Zifferblatt: Mitte (m, y), Halbmesser r. blatt: Grund, zeichen: Ziffern und Zeiger, rand: Ring
export function uhr(mb, F, m, y, r, blatt, zeichen, rand, d = 0.12) {
  const disk = (k, e, col, mat) => { const p = []; for (let q = 0; q < 24; q++) { const t = q / 24 * Math.PI * 2; p.push(F.at(m + Math.cos(t) * r * k, e, y + Math.sin(t) * r * k)); } mb.mat = mat; face(mb, p, p.map(() => [0, 0]), col, F.nx, 0, F.nz); };
  const strich = (t, a0, a1, b0, b1, e) => { const c = Math.cos(t), v = Math.sin(t); mb.mat = M.PLAIN; face(mb, [[a0, -b0], [a1, -b1], [a1, b1], [a0, b0]].map(([a, u]) => F.at(m + (c * a - v * u) * r, e, y + (v * a + c * u) * r)), [[0, 0], [1, 0], [1, 1], [0, 1]], zeichen, F.nx, 0, F.nz); };
  disk(1.16, d, rand, M.METAL); disk(1, d + 0.05, blatt, M.PLAIN); for (let q = 0; q < 12; q++) strich(q / 12 * Math.PI * 2, 0.8, 0.95, 0.03, 0.03, d + 0.08); for (const [t, l, e] of [[2.2, 0.55, 0.06], [1.1, 0.85, 0.04]]) strich(t, -0.12, l, e, e * 0.5, d + 0.11);
}

// Hauptkirche St. Michaelis (132 m). w: Bezugspunkt in der Mitte des Kirchenschiffs, der Turm steht 24 m westlich
export function michel(w, { mb, dt, hAt, wand, far }) {
  const A = achsen(w.x, w.z, 0.052), T = achsen(w.x - 24, w.z + 1, 0.034), g = Math.min(hAt(w.x, w.z), hAt(...T.p(0, 0)), hAt(...A.p(36, 0)), hAt(...A.p(8, 26)), hAt(...A.p(8, -26))), ZIEGEL = [0.66, 0.36, 0.3], DACH = [0.36, 0.41, 0.39], TURM = [0.35, 0.4, 0.37], fenster = [0.62, 0.68, 0.74];
  // Kreuzförmiges Schiff mit abgerundetem Chor im Osten
  const schiff = umlauf([[-20, -16], [28, -16], [36, -10], [38, -3], [38, 3], [36, 10], [28, 16], [-20, 16]].map(q => A.p(...q))), quer = rechteck(A, -7, 18, -25, 25), t = 23;
  for (const R of [schiff, quer]) {
    mauer(mb, R, g - 2, g + t, M.BRICK, ZIEGEL); wand(R.flat(), g - 2, g + t); if (far) continue; gesims(mb, R, g + t - 1.5, g + t + 0.1, 0.7, SAND); gesims(dt, R, g - 1, g + 1.5, 0.25, mul(SAND, 0.86));
    for (const F of waende(R)) { const n = Math.max(1, Math.floor(F.l / 6.4)), s = F.l / n; for (let i = 0; i <= n; i++) if (n > 1 || F.l > 5) block(mb, F, Math.max(0, i * s - 0.65), Math.min(F.l, i * s + 0.65), 0, 0.4, g - 1, g + t - 1.5, M.ASHLAR, SAND); if (F.l > 5) for (let i = 0; i < n; i++) { const a = (i + 0.5) * s; window2(mb, F, a, g + 2.6, 2.5, 3.2, 0, WEISS, fenster); window2(mb, F, a, g + 9.4, 2.7, 6.6, 0, WEISS, fenster); } }
  }
  walm(mb, A, -20, 37, -16, 16, g + t, 13.5, 11, M.SEAM, DACH, 0.8); walm(mb, A, -7, 18, -25, 25, g + t, 13, 11.5, M.SEAM, DACH, 0.8);
  if (!far) for (const F of waende(quer)) if (F.l < 30) giebel(mb, F, F.l / 2, g + t, 13, 8.5, 11, M.BRICK, ZIEGEL, DACH);
  // Turm: Ziegelsockel, kupferverkleideter Schaft mit den vier Uhren, Aussichtsplattform, Säulenrund, Kuppel, Laterne
  const S = (h, v, y0, y1, lay, col, top = lay) => box(mb, ...T.p(0, 0), T.ux, T.uz, h, v, g + y0, g + y1, lay, col, top, col, true), R0 = rechteck(T, -10.4, 10.4, -10.2, 10.2), mx = T.p(0, 0); wand(R0.flat(), g - 2, g + 80);
  S(10.4, 10.2, -2, 20, M.BRICK, ZIEGEL); S(9, 8.8, 20, 38, M.BRICK, ZIEGEL); S(9.9, 9.7, 38, 39.2, M.ASHLAR, SAND); S(9, 8.8, 39.2, 43, M.ASHLAR, SAND); S(9.8, 9.6, 43, 44.2, M.ASHLAR, SAND); S(8.2, 8, 44.2, 57, M.SEAM, TURM); S(8.6, 8.4, 57, 58, M.SEAM, KUPFER); S(7.6, 7.4, 58, 81.4, M.SEAM, TURM); S(8.5, 8.3, 81.4, 83, M.METAL, mul(TURM, 0.8));
  round(mb, ...mx, 3.6, 3.6, g + 83, g + 97, 10, M.SEAM, mul(TURM, 0.7)); round(mb, ...mx, 6.5, 6.5, g + 96.4, g + 99, far ? 10 : 20, M.SEAM, KUPFER, true); mb.mat = M.SEAM; { const P = []; for (let q = 0; q < 12; q++) P.push([mx[0] + Math.cos(q / 6 * Math.PI) * 6.5, g + 96.4, mx[1] + Math.sin(q / 6 * Math.PI) * 6.5]); face(mb, P, P.map(p => [p[0] - mx[0], p[2] - mx[1]]), mul(TURM, 0.6), 0, -1, 0); }
  for (let q = 0; q < 12; q++) { const a = (q + 0.5) / 6 * Math.PI; round(mb, mx[0] + Math.cos(a) * 5.6, mx[1] + Math.sin(a) * 5.6, 0.62, 0.54, g + 83, g + 96.4, far ? 4 : 8, M.SEAM, KUPFER); }
  dome(mb, ...mx, g + 99, [[6.5, 0], [6.2, 0.1], [6.2, 1.6], [5.9, 3.6], [5, 6.4], [3.8, 9], [3, 11], [2.7, 12.6]], far ? 8 : 20, M.SEAM, KUPFER); round(mb, ...mx, 1.3, 1.3, g + 111, g + 118, 6, M.SEAM, mul(TURM, 0.7)); for (let q = 0; q < 8; q++) round(mb, mx[0] + Math.cos(q / 4 * Math.PI) * 2.2, mx[1] + Math.sin(q / 4 * Math.PI) * 2.2, 0.26, 0.26, g + 111.4, g + 117.6, 5, M.SEAM, KUPFER);
  round(mb, ...mx, 2.8, 2.8, g + 117.4, g + 118.3, 12, M.SEAM, KUPFER, true); dome(mb, ...mx, g + 118.3, [[2.6, 0], [2.3, 1.4], [1.3, 3], [0.6, 4.4], [0.35, 6], [0.2, 9], [0.06, 13.4]], 10, M.SEAM, KUPFER); dome(mb, ...mx, g + 125, [[0.05, 0], [0.7, 0.4], [0.85, 0.9], [0.7, 1.4], [0, 1.8]], 8, M.METAL, GOLD);
  if (far) return; const mast = (a, b, d) => beam(dt, a, b, d, d, mul(TURM, 0.7)), P = [[-8.3, -8.1], [8.3, -8.1], [8.3, 8.1], [-8.3, 8.1]]; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; for (const y of [84.15, 83.6]) mast(T.q(a[0], g + y, a[1]), T.q(b[0], g + y, b[1]), 0.08); for (let q = 0; q < 8; q++) { const e = q / 8, u = a[0] + (b[0] - a[0]) * e, v = a[1] + (b[1] - a[1]) * e; mast(T.q(u, g + 83, v), T.q(u, g + 84.15, v), 0.06); } }
  for (const F of waende(rechteck(T, -7.6, 7.6, -7.4, 7.4))) { uhr(mb, F, F.l / 2, g + 75, 4, [0.1, 0.11, 0.11], GOLD, GOLD); for (const s of [-1, 1]) arch(mb, F, F.l / 2 + s * 3.2, g + 60, 2.6, 6, 0, 0.04, M.PLAIN, DARK); for (const e of [0, F.l]) block(mb, F, e - 0.5, e + 0.5, -0.3, 0.3, g + 58, g + 81.4, M.SEAM, mul(TURM, 1.12)); }
  for (const F of waende(rechteck(T, -8.2, 8.2, -8, 8))) for (const s of [-1, 0, 1]) arch(mb, F, F.l / 2 + s * 4.6, g + 46.4, 2.2, 6, 0, 0.04, M.PLAIN, DARK);
  for (const F of waende(rechteck(T, -9, 9, -8.8, 8.8))) { for (const s of [-1, 1]) window2(mb, F, F.l / 2 + s * 3.4, g + 25, 2.2, 6, 0, WEISS, fenster); for (const a of [0.7, F.l - 0.7]) block(mb, F, a - 0.7, a + 0.7, 0, 0.35, g + 20, g + 38, M.ASHLAR, SAND); }
  for (const F of waende(R0)) { block(mb, F, -0.5, F.l + 0.5, 0, 0.6, g + 18.9, g + 20.2, M.ASHLAR, SAND, { under: true }); for (const a of [0.8, F.l - 0.8]) block(mb, F, a - 0.8, a + 0.8, 0, 0.35, g - 1, g + 18.9, M.ASHLAR, SAND); portal(mb, F, F.l / 2, g + 0.1, 3.6, 4.6, 0, SAND); window2(mb, F, F.l / 2, g + 10.4, 2.6, 4.4, 0, WEISS, fenster); }
}

// Rathaus: Sandstein, steile Kupferdächer, Turm von 112 m mit Uhr. w: Bezugspunkt im Haus; v zeigt zum Rathausmarkt
export function rathaus(w, { mb, dt, hAt, wand, far }) {
  const A = achsen(w.x, w.z, -0.8482), g = Math.min(...[[0, 0], [-50, 20], [56, 20], [-50, -24], [56, -24]].map(q => hAt(...A.p(...q)))), STEIN = [0.8, 0.75, 0.64], hell = [0.86, 0.81, 0.7];
  const fluegel = (u0, u1, v0, v1, t, dach, reich = true) => {   // t: Traufe, dach: Firsthöhe über ihr
    const R = rechteck(A, u0, u1, v0, v1), e = Math.min(u1 - u0, v1 - v0) / 2 * 0.86; wand(R.flat(), g - 2, g + t);
    for (const F of waende(R)) {
      const n = Math.max(1, Math.round(F.l / 4)), a = n / 4, stock = (t - 6) / 3; panel(mb, F, 0, F.l, g - 2, g, 0, M.ASHLAR, [0, 0, F.l, 2], mul(STEIN, 0.8)); panel(mb, F, 0, F.l, g, g + 6, 0, M.G_ARCH, [0, 0, a, 0.25], STEIN); panel(mb, F, 0, F.l, g + 6, g + t, 0, M.ALTBAU_STEIN, [0, 0, a, 0.75], STEIN); if (far) continue;
      for (const [y, d] of [[5.6, 0.35], [6 + stock, 0.25], [6 + 2 * stock, 0.25]]) block(mb, F, -d, F.l + d, 0, d, g + y, g + y + 0.5, M.ASHLAR, hell, { under: true }); block(mb, F, -0.7, F.l + 0.7, 0, 0.7, g + t - 1, g + t + 0.3, M.ASHLAR, hell, { under: true }); if (!reich || F.l < 9) continue;
      for (let i = 0; i <= n; i++) block(mb, F, Math.max(0, i * F.l / n - 0.3), Math.min(F.l, i * F.l / n + 0.3), 0, 0.3, g + 6, g + t - 1, M.ASHLAR, hell); const m = Math.floor(F.l / 8); for (let i = 0; i < m; i++) giebel(mb, F, (i + 0.5) * F.l / m, g + t + 0.3, 3, 5.4, 3.4, M.ASHLAR, hell, KUPFER);
    }
    walm(mb, A, u0, u1, v0, v1, g + t + 0.3, dach, e, M.SEAM, KUPFER, 0.4);
  };
  fluegel(-46.6, 50.6, 7.2, 19.6, 24, 13); fluegel(-53.6, -42.4, 6, 22.4, 26, 18); fluegel(46.6, 59, 6, 22.4, 26, 18); fluegel(-18.8, 22.2, -15.2, 8, 27, 15); fluegel(-52.4, -43, -24.4, 7, 23, 12); fluegel(46.4, 56.6, -24.4, 7, 23, 12); fluegel(-44, -18.6, -24.3, -15, 22, 11, false); fluegel(22.2, 48, -24.2, -15.4, 22, 11, false); fluegel(-43.4, -18.6, -15, 7.4, 18, 3, false); fluegel(22, 46.6, -15.4, 7.4, 18, 3, false);
  // Turm
  const T = achsen(...A.p(2.1, 17.9), -0.8482), S = (r, y0, y1, lay = M.ASHLAR, col = STEIN) => box(mb, ...T.p(0, 0), T.ux, T.uz, r, r, g + y0, g + y1, lay, col, lay, col, true), m = T.p(0, 0), R = rechteck(T, -7.4, 7.4, -7.4, 7.4); wand(R.flat(), g - 2, g + 70);
  S(7.4, -2, 44); S(8, 44, 45.2, M.ASHLAR, hell); S(7, 45.2, 66); S(8, 66, 67.4, M.ASHLAR, hell);
  for (const i of [-1, 1]) for (const j of [-1, 1]) { const p = T.p(i * 6.6, j * 6.6); round(mb, ...p, 1.25, 1.25, g + 67.4, g + 73, 8, M.ASHLAR, hell); round(mb, ...p, 1.6, 0, g + 73, g + 80.5, 8, M.SEAM, KUPFER); if (!far) round(mb, ...p, 1, 1, g + 24, g + 66, 8, M.ASHLAR, hell); }
  round(mb, ...m, 5.4, 5.4, g + 67.4, g + 77, 8, M.ASHLAR, STEIN); round(mb, ...m, 6, 6, g + 77, g + 78, 8, M.ASHLAR, hell, true); dome(mb, ...m, g + 78, [[5.8, 0], [4.9, 3.4], [3.3, 6.4], [2.5, 8.6], [2.4, 11.4], [2.9, 12], [1.9, 14.6], [1.1, 18.5], [0.6, 25], [0.12, 33.6]], 8, M.SEAM, KUPFER); dome(mb, ...m, g + 110.6, [[0.1, 0], [0.55, 0.3], [0.65, 0.8], [0, 1.4]], 6, M.METAL, GOLD);
  if (far) return; for (const F of waende(rechteck(T, -7, 7, -7, 7))) { uhr(mb, F, F.l / 2, g + 60.6, 2.9, [0.16, 0.24, 0.34], GOLD, GOLD); for (const s of [-1, 0, 1]) window2(mb, F, F.l / 2 + s * 3.4, g + 47.4, 1.9, 6.4, 0, hell, [0.4, 0.44, 0.48]); }
  for (const F of waende(R)) { for (const y of [27, 35]) for (const s of [-1, 1]) window2(mb, F, F.l / 2 + s * 2.6, g + y, 1.8, 4, 0, hell, [0.5, 0.55, 0.6]); portal(mb, F, F.l / 2, g + 0.2, 4.4, 4.4, 0, hell); window2(mb, F, F.l / 2, g + 10, 3.4, 5.4, 0, hell, [0.5, 0.55, 0.6]); block(mb, F, F.l / 2 - 3.4, F.l / 2 + 3.4, 0, 1.6, g + 8.4, g + 9.6, M.ASHLAR, hell, { under: true }); }
  for (let q = 0; q < 8; q++) { const a = (q + 0.5) / 4 * Math.PI, c = Math.cos(a), s = Math.sin(a), k = 5.4 * Math.cos(Math.PI / 8), F = frame(m[0] + c * k - s * 2, m[1] + s * k + c * 2, m[0] + c * k + s * 2, m[1] + s * k - c * 2), G = F.nx * c + F.nz * s > 0 ? F : frame(m[0] + c * k + s * 2, m[1] + s * k - c * 2, m[0] + c * k - s * 2, m[1] + s * k + c * 2); arch(mb, G, 2, g + 68.6, 2, 5.2, 0, 0.06, M.PLAIN, DARK); }
}

// Elbphilharmonie: Kaispeicher aus Backstein, darüber die Fuge der Plaza und der gläserne Bau mit dem Wellendach (West 110 m, Ost um 80 m)
export function elphi(w, { mb, dt, hAt, wand, far }) {
  const A = achsen(w.x, w.z, 0), E = [[-57.4, 3.3], [55.5, -50.3], [48.7, 32.4], [-58.8, 24.2]], R = umlauf(E.map(q => A.p(...q))), g = Math.min(...R.map(p => hAt(...p))), ZIEGEL = [0.62, 0.37, 0.31], GLAS = [0.84, 0.9, 0.95], y0 = g + 41;
  const hin = (P, k) => { let x = 0, z = 0; for (const p of P) { x += p[0] / P.length; z += p[1] / P.length; } return P.map(p => [x + (p[0] - x) * k, z + (p[1] - z) * k]); }, fuge = hin(R, 0.94); wand(R.flat(), g - 3, g + 100);
  mauer(mb, R, g - 3, g + 37, M.BRICK, ZIEGEL); lid(mb, R.flat(), null, g + 37, M.SLABS, [0.7, 0.68, 0.66]); mauer(mb, fuge, g + 37, y0, M.F_GLASS, [0.6, 0.64, 0.68]); lid(mb, R.flat(), null, y0, M.PLASTER, WEISS, true);
  if (!far) for (const F of waende(R)) { const n = Math.floor(F.l / 3.9), s = F.l / n; for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) panel(k & 1 ? dt : mb, F, (i + 0.5) * s - 0.42, (i + 0.5) * s + 0.42, g + 4.4 + k * 3.55, g + 5.5 + k * 3.55, 0.03, M.PLAIN, [0, 0, 0.8, 1.1], DARK); if (F.nx > 0.8) { panel(mb, F, F.l / 2 - 11, F.l / 2 + 11, g, g + 7.5, 0.05, M.G_OFFICE, [0, 0, 1.4, 0.25], GLAS); block(mb, F, F.l / 2 - 12, F.l / 2 + 12, 0, 1.4, g + 7.5, g + 8.4, M.CONCRETE, WEISS, { under: true }); } }
  // Dach aus hängenden Segeln zwischen hohen Spitzen: s von West nach Ost, t von Süd nach Nord
  const NS = far ? 10 : 24, NT = far ? 4 : 10, KS = [0, 0.3, 0.64, 1], KT = [0, 0.52, 1], H = [[109, 101, 95, 91], [110, 102, 95, 86], [107, 98, 93, 89]], at = (s, t) => { const a = [E[0][0] + (E[1][0] - E[0][0]) * s, E[0][1] + (E[1][1] - E[0][1]) * s], b = [E[3][0] + (E[2][0] - E[3][0]) * s, E[3][1] + (E[2][1] - E[3][1]) * s]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const feld = (K, v) => { let i = 0; while (i < K.length - 2 && v > K[i + 1]) i++; return [i, (v - K[i]) / (K[i + 1] - K[i])]; }, hoehe = (s, t) => { const [i, a] = feld(KS, s), [j, b] = feld(KT, t); return (H[j][i] * (1 - a) + H[j][i + 1] * a) * (1 - b) + (H[j + 1][i] * (1 - a) + H[j + 1][i + 1] * a) * b - 9.5 * 4 * a * (1 - a) - 4.5 * 4 * b * (1 - b); };
  const P = (i, j) => { const s = i / NS, t = j / NT, q = at(s, t); return A.q(q[0], g + hoehe(s, t), q[1]); }; mb.mat = M.PLAIN; const m0 = mb.count;
  for (let j = 0; j <= NT; j++) for (let i = 0; i <= NS; i++) { const p = P(i, j), a = P(Math.max(0, i - 1), j), b = P(Math.min(NS, i + 1), j), c = P(i, Math.max(0, j - 1)), d = P(i, Math.min(NT, j + 1)), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) * (n[1] < 0 ? -1 : 1) || 1; mb.v(...p, n[0] / l, n[1] / l, n[2] / l, p[0] - w.x, p[2] - w.z, 0.9, 0.91, 0.92); }
  for (let j = 0; j < NT; j++) for (let i = 0; i < NS; i++) { const a = m0 + j * (NS + 1) + i, b = a + 1, c = a + NS + 1, d = c + 1; mb.i.push(a, b, d, a, d, c); }
  const kante = (Q, F) => { let u = 0; for (let i = 0; i + 1 < Q.length; i++) { const a = Q[i], b = Q[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]), k = 1 / (4 * 3.2), v = (y) => (y - y0) / (4 * 3.4); mb.mat = M.F_GLASS; face(mb, [[a[0], y0, a[2]], [b[0], y0, b[2]], b, a], [[u * k, 0], [(u + l) * k, 0], [(u + l) * k, v(b[1])], [u * k, v(a[1])]], GLAS, F[0], 0, F[1]); u += l; if (!far) beam(mb, [a[0], a[1] + 0.2, a[2]], [b[0], b[1] + 0.2, b[2]], 0.7, 0.5, WEISS); } };
  const reihe = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i)), aus = (p, q) => { const x = q[2] - p[2], z = p[0] - q[0], c = P(NS >> 1, NT >> 1), k = x * (p[0] - c[0]) + z * (p[2] - c[2]) < 0 ? -1 : 1; return [x * k, z * k]; }; for (const Q of [reihe(NS, i => P(i, 0)), reihe(NS, i => P(i, NT)), reihe(NT, j => P(0, j)), reihe(NT, j => P(NS, j))]) kante(Q, aus(Q[0], Q[Q.length - 1]));
}
