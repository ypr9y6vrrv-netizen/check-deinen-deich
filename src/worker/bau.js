// Bausteine für nachgebaute Wahrzeichen: örtliche Achsen, Wände, Gesimse, Steildächer, Giebel, Zifferblätter
import { M } from '../shared/surf.js';
import { frame, face, panel, block } from './forms.js';

export const mul = (c, k) => c.map(v => Math.min(1, v * k));
// Achsen durch (x, z), um w gegen Osten nach Norden gedreht
export const achsen = (x, z, w) => { const c = Math.cos(w), s = Math.sin(w), p = (u, v) => [x + u * c - v * s, z - u * s - v * c]; return { p, ux: c, uz: -s, q: (u, y, v) => { const a = p(u, v); return [a[0], y, a[1]]; } }; };
export const umlauf = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a < 0 ? P.slice().reverse() : P; };
export const waende = (P) => P.map((p, i) => frame(...p, ...P[(i + 1) % P.length]));
export const rechteck = (A, u0, u1, v0, v1) => umlauf([A.p(u0, v0), A.p(u1, v0), A.p(u1, v1), A.p(u0, v1)]);
export const mauer = (mb, R, y0, y1, lay, col) => { for (const F of waende(R)) panel(mb, F, 0, F.l, y0, y1, 0, lay, [0, 0, F.l, y1 - y0], col); };
export const gesims = (mb, R, y0, y1, d, col, lay = M.ASHLAR) => { for (const F of waende(R)) block(mb, F, -d, F.l + d, 0, d, y0, y1, lay, col, { under: true }); };

// Steildach über einem Rechteck: Traufe y, Höhe h, oben um e eingezogen
export function walm(mb, A, u0, u1, v0, v1, y, h, e, lay, col, o = 0.5) {
  const E = [[u0 - o, v0 - o], [u1 + o, v0 - o], [u1 + o, v1 + o], [u0 - o, v1 + o]], T = [[u0 + e, v0 + e], [u1 - e, v0 + e], [u1 - e, v1 - e], [u0 + e, v1 - e]], s = Math.hypot(h, e + o); mb.mat = lay;
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, l = Math.hypot(E[j][0] - E[i][0], E[j][1] - E[i][1]), n = i & 1 ? [i === 1 ? 1 : -1, 0] : [0, i === 0 ? -1 : 1], a = A.p(n[0], n[1]), b = A.p(0, 0); face(mb, [A.q(E[i][0], y, E[i][1]), A.q(E[j][0], y, E[j][1]), A.q(T[j][0], y + h, T[j][1]), A.q(T[i][0], y + h, T[i][1])], [[0, 0], [l, 0], [l - e, s], [e, s]], col, a[0] - b[0], 0.4, a[1] - b[1]); }
  if (u1 - u0 > 2 * e + 0.05 && v1 - v0 > 2 * e + 0.05) face(mb, T.map(t => A.q(t[0], y + h, t[1])), T, col, 0, 1, 0);
}
// Ziergiebel oder Gaube auf der Wandlinie: Breite w, Höhe h, t Meter tief ins Dach
export function giebel(mb, F, a, y, w, h, t, lay, col, dach) {
  const r = w / 2, k = h * 0.56, V = [[-r, 0], [r, 0], [r, k], [0, h], [-r, k]], P = (d) => V.map(([x, q]) => F.at(a + x, d, y + q)), f = P(0.12), b = P(-t); mb.mat = lay; face(mb, f, V.map(([x, q]) => [x + r, q]), col, F.nx, 0, F.nz);
  for (const s of [-1, 1]) { const i = s > 0 ? 1 : 0, j = s > 0 ? 2 : 4; mb.mat = lay; face(mb, [f[i], b[i], b[j], f[j]], [[0, 0], [t, 0], [t, k], [0, k]], col, F.tx * s, 0, F.tz * s); mb.mat = M.SEAM; face(mb, [f[j], b[j], b[3], f[3]], [[0, 0], [t, 0], [t, r], [0, r]], dach, F.tx * s * 0.6, 0.8, F.tz * s * 0.6); }
}
// Zifferblatt: Mitte (m, y), Halbmesser r. blatt: Grund, zeichen: Ziffern und Zeiger, rand: Ring
export function uhr(mb, F, m, y, r, blatt, zeichen, rand, d = 0.12) {
  const disk = (k, e, col, mat) => { const p = []; for (let q = 0; q < 24; q++) { const t = q / 24 * Math.PI * 2; p.push(F.at(m + Math.cos(t) * r * k, e, y + Math.sin(t) * r * k)); } mb.mat = mat; face(mb, p, p.map(() => [0, 0]), col, F.nx, 0, F.nz); };
  const strich = (t, a0, a1, b0, b1, e) => { const c = Math.cos(t), v = Math.sin(t); mb.mat = M.PLAIN; face(mb, [[a0, -b0], [a1, -b1], [a1, b1], [a0, b0]].map(([a, u]) => F.at(m + (c * a - v * u) * r, e, y + (v * a + c * u) * r)), [[0, 0], [1, 0], [1, 1], [0, 1]], zeichen, F.nx, 0, F.nz); };
  disk(1.16, d, rand, M.METAL); disk(1, d + 0.05, blatt, M.PLAIN); for (let q = 0; q < 12; q++) strich(q / 12 * Math.PI * 2, 0.8, 0.95, 0.03, 0.03, d + 0.08); for (const [t, l, e] of [[2.2, 0.55, 0.06], [1.1, 0.85, 0.04]]) strich(t, -0.12, l, e, e * 0.5, d + 0.11);
}
