// Kleine Luftfahrzeuge in Originalgröße: Schulterdecker (Cessna 172) und Rettungs-/Polizeihubschrauber (Airbus H145)
import { Bau, A, DREHT } from './bau.js';
import { Rumpf, flaeche, haut, ursprung } from './typen.js';

export const KLEINE = {
  c172: { name: 'Cessna 172', L: 8.28, spann: 11, hoehe: 2.72, haupt: [[1.27, 3.05, 0.22]], prop: [[0, 1.22, 0.12, 0.96, 2]], klein: true },
  h145: { name: 'Airbus H145', L: 11.7, spann: 10.8, hoehe: 3.95, haupt: [[1.1, 3.6, 0.05]], rotor: [0, 3.72, 3.55, 5.4, 5], klein: true },
};
const PI = Math.PI, WEISS = '#f3f4f5';
function schlauch(b, R, S, n, art, yF, L) {
  const G = Array.from({ length: 2 * n }, (_, j) => { const w = j / n * PI; return w <= PI ? [w, 1] : [2 * PI - w, -1]; }), Q = S.map(s => { const [t, u] = R.schnitt(s), m = (t + u) / 2, h = (t - u) / 2 || 1; return G.map(([w, e]) => { const p = R.punkt(s, w, e); return [p[0], p[1], s, s, p[1] - yF, (p[1] - m) / h, s / L]; }); });
  b.art = art; b.netz(Q, { zu: true, innen: S.map(s => { const [t, u] = R.schnitt(s); return [0, (t + u) / 2, s]; }) }); return Q;
}
const fenster = (b, R, E, seiten = [1, -1], n = 3) => { b.set('#0b0f14', A.GLAS); for (const e of seiten) haut(b, R, E.map(([s, y]) => [s, y > 9 ? PI * 0.985 : R.winkel(s, y)]), e, 0.012, n, n); };
function blaetter(b, x, y, s, r, n, achse, breite, f) {
  b.set('#24262a', A.GUMMI | DREHT); const m = Array(4).fill([x, y, s, achse]); for (let q = 0; q < n; q++) { const w = q / n * 2 * PI + 0.5, c = Math.cos(w), si = Math.sin(w), h = breite / 2, P = (d, o, z) => achse ? [x + c * d - si * o, y + z, s + si * d + c * o] : [x + c * d - si * o, y + si * d + c * o, s + z], k = achse ? 0.02 : 0.05; const T = achse ? [[0.05, 0.6], [0.12, 1], [1, 1]] : [[0.08, 0.7], [0.45, 1], [0.85, 0.85], [1, 0.4]];
    for (let i = 0; i + 1 < T.length; i++) { const [a, u] = T[i], [d, v] = T[i + 1], z0 = achse ? -a * a * 0.22 : 0, z1 = achse ? -d * d * 0.22 : 0, p = P(a * r, -h * u, z0 - k), o = P(a * r, h * u, z0 + k), p2 = P(d * r, -h * v, z1 - k * 0.3), o2 = P(d * r, h * v, z1 + k * 0.3); b.quad(p, o, o2, p2, null, m); b.quad(p, p2, o2, o, null, m); } if (f) continue; }
}
export function bauKlein(id, f = 0) {
  const b = new Bau(), N = [14, 8, 5][f], T = KLEINE[id];
  if (id === 'c172') {
    const R = new Rumpf({ eck: 0.62, tab: [[0.3, 1.36, 1.02, 0.17], [0.42, 1.47, 0.84, 0.36], [0.75, 1.52, 0.73, 0.46], [1.65, 1.6, 0.66, 0.52], [1.85, 1.66, 0.65, 0.54], [2.5, 2.06, 0.64, 0.56], [3.3, 2.1, 0.64, 0.56], [4.05, 2.06, 0.7, 0.53], [5, 1.72, 0.82, 0.4], [6.3, 1.58, 1.0, 0.24], [7.9, 1.48, 1.28, 0.06]] });
    b.set(WEISS, A.RUMPF); const S = f === 2 ? [0.3, 0.75, 1.75, 2.5, 4.05, 5, 7.9] : [0.3, 0.36, 0.42, 0.58, 0.75, 1.2, 1.65, 1.85, 2.15, 2.5, 2.9, 3.3, 3.7, 4.05, 4.5, 5, 5.6, 6.3, 7.1, 7.9], Q = schlauch(b, R, S, N, A.RUMPF, 1.18, T.L); b.set('#8f9397', A.METALL); b.deckel(Q[0].map(p => p.slice(0, 3)), 0, 0, -1);
    if (f < 2) { fenster(b, R, [[1.92, 1.62], [2.36, 1.72], [2.5, 9.9], [2.02, 9.9]]); fenster(b, R, [[2.12, 1.5], [3.02, 1.5], [2.98, 1.96], [2.5, 1.96]]); fenster(b, R, [[3.12, 1.5], [3.86, 1.52], [3.74, 1.95], [3.12, 1.96]]); fenster(b, R, [[4.0, 1.55], [4.6, 1.6], [4.4, 1.83], [4.0, 1.94]]); b.set('#101215', A.GUMMI); for (const e of [1, -1]) haut(b, R, [[0.36, R.winkel(0.36, 1.2)], [0.44, R.winkel(0.44, 1.2)], [0.44, R.winkel(0.44, 1.36)], [0.36, R.winkel(0.36, 1.36)]], e, 0.02, 1, 1); }
    let n0 = b.n, i0 = b.I.length; b.set(WEISS, A.FLUEGEL); flaeche(b, [[0, 2.16, 2.32, 1.63, 0.13, 0, 0.025], [2.55, 2.2, 2.32, 1.63, 0.13, 0, 0.025], [5.32, 2.26, 2.5, 1.14, 0.115, 0, 0.02], [5.5, 2.25, 2.62, 0.95, 0.06, 0, 0.02]], f, A.FLUEGEL);
    flaeche(b, [[0, 1.42, 6.95, 1.25, 0.09], [1.7, 1.42, 7.12, 0.82, 0.08]], Math.max(1, f), A.FLUEGEL, { sym: true }); b.set('#e4e6e8', A.MATT); if (f < 2) { b.stab([0.5, 0.82, 2.78], [2.5, 2.12, 2.95], 0.045, 6); b.stab([0.45, 0.72, 3.0], [1.22, 0.27, 3.05], 0.05, 6, 0.035); b.art = 0; b.rad(1.27, 0.215, 3.05, 0.215, 0.15, f ? 8 : 12); }
    b.leuchte(5.52, 2.26, 2.75, 0.05, A.GRUEN, '#19ff5a'); b.leuchte(5.52, 2.27, 2.9, 0.05, A.BLITZ, '#ffffff'); b.spiegeln(n0, i0, { [A.GRUEN]: A.ROT, farbe: { [A.GRUEN]: '#ff1a14' } });
    b.set(WEISS, A.LEITWERK); const k0 = b.n; flaeche(b, [[0, 1.45, 5.6, 2.4, 0.03, 90], [0, 1.62, 6.55, 1.45, 0.07, 90], [0, 2.7, 7.35, 0.82, 0.07, 90]], Math.max(1, f), A.LEITWERK, { sym: true }); for (let k = k0; k < b.n; k++) { b.Q[k * 4 + 2] = (b.P[k * 3 + 2] - 7.4) * 3; b.Q[k * 4 + 3] = (b.P[k * 3 + 1] - 2.15) * 3; }
    b.set('#e9ebec', A.METALL); b.dreh(0, 1.22, [[-0.02, 0.01], [0.08, 0.1], [0.3, 0.16]], [10, 6, 5][f]); blaetter(b, 0, 1.22, 0.14, 0.96, 2, 0, 0.15, f); if (f < 2) { b.set('#c9cccf', A.METALL); b.stab([0, 0.18, 1.32], [0, 0.8, 1.22], 0.04, 6); b.art = 0; b.rad(0, 0.17, 1.35, 0.17, 0.12, f ? 8 : 12); }
    b.leuchte(0, 2.74, 7.8, 0.05, A.RUNDUM, '#ff2015'); b.leuchte(0, 1.12, 0.3, 0.07, A.SCHEINWERFER, '#fff6df'); ursprung(b, 3.05); return b;
  }
  const R = new Rumpf({ eck: 0.8, tab: [[0, 1.25, 1.15, 0.02], [0.08, 1.45, 0.95, 0.28], [0.3, 1.68, 0.78, 0.5], [0.8, 2.12, 0.62, 0.74], [1.4, 2.42, 0.56, 0.85], [2.2, 2.52, 0.55, 0.88], [4.2, 2.5, 0.55, 0.88], [5.2, 2.42, 0.72, 0.8], [6.1, 2.35, 1.35, 0.5], [6.8, 2.28, 1.62, 0.32], [10.2, 2.3, 1.95, 0.17]] });
  b.set(WEISS, A.RUMPF); schlauch(b, R, f === 2 ? [0, 0.3, 1.4, 4.2, 6.1, 10.2] : [0, 0.03, 0.08, 0.18, 0.3, 0.55, 0.8, 1.1, 1.4, 1.8, 2.2, 3, 3.7, 4.2, 4.7, 5.2, 5.65, 6.1, 6.45, 6.8, 8, 9.2, 10.2], N, A.RUMPF, 1.5, T.L);
  if (f < 2) { fenster(b, R, [[0.14, 1.35], [0.62, 1.45], [1.34, 9.9], [0.36, 9.9]], [1, -1], 4); fenster(b, R, [[0.7, 1.2], [1.6, 1.2], [1.6, 2.18], [1.14, 2.18]]); fenster(b, R, [[1.75, 1.35], [2.85, 1.35], [2.85, 2.15], [1.75, 2.18]]); fenster(b, R, [[3, 1.35], [4.1, 1.35], [4.1, 2.12], [3, 2.15]]); fenster(b, R, [[0.16, 0.9], [0.55, 0.8], [0.62, 1.08], [0.24, 1.15]]); }
  // Triebwerksverkleidung, Rotormast, Heckrotor im Ring, Leitflossen, Kufen
  const M = new Rumpf({ eck: 0.7, tab: [[1.7, 2.52, 2.35, 0.3], [2.1, 2.82, 2.35, 0.58], [2.9, 3.1, 2.35, 0.7], [4.2, 3.08, 2.35, 0.7], [5.4, 2.85, 2.2, 0.55], [6.3, 2.42, 2.1, 0.2]] }); b.set(WEISS, A.SPITZE); schlauch(b, M, f === 2 ? [1.7, 2.9, 5.4, 6.3] : [1.7, 1.85, 2.1, 2.5, 2.9, 3.5, 4.2, 4.8, 5.4, 5.9, 6.3], Math.max(4, N >> 1), A.SPITZE, 2.5, T.L);
  let n0 = b.n, i0 = b.I.length; b.set('#3a3734', A.METALL); if (f < 2) b.stab([0.5, 2.85, 5.1], [0.82, 2.95, 5.75], 0.17, 8, 0.15); b.set(WEISS, A.SPITZE); flaeche(b, [[0.1, 2.16, 8.9, 0.6, 0.1], [1.3, 2.16, 8.95, 0.5, 0.1]], 1, A.SPITZE, { sym: true }); flaeche(b, [[1.3, 1.85, 9, 0.6, 0.06, 90], [1.3, 2.75, 9.25, 0.55, 0.06, 90]], 1, A.SPITZE, { sym: true });
  b.set('#4b4f54', A.METALL); b.stab([1.1, 0.06, 1.35], [1.1, 0.06, 4.75], 0.055, 6); b.stab([1.1, 0.06, 1.35], [1.1, 0.22, 1.02], 0.055, 6); if (f < 2) for (const s of [2, 4]) b.stab([1.1, 0.08, s], [0.45, 0.66, s], 0.045, 6); b.leuchte(1.36, 2.3, 9.1, 0.05, A.GRUEN, '#19ff5a'); b.spiegeln(n0, i0, { [A.GRUEN]: A.ROT, farbe: { [A.GRUEN]: '#ff1a14' } });
  b.set(WEISS, A.LEITWERK); const k0 = b.n; flaeche(b, [[0, 1.55, 10.35, 1.15, 0.16, 90], [0, 2.1, 10, 1.6, 0.17, 90], [0, 2.7, 10.35, 1.2, 0.13, 90], [0, 3.35, 10.75, 0.75, 0.1, 90]], Math.max(1, f), A.LEITWERK, { sym: true }); for (let k = k0; k < b.n; k++) { b.Q[k * 4 + 2] = (b.P[k * 3 + 2] - 10.9) * 3; b.Q[k * 4 + 3] = (b.P[k * 3 + 1] - 2.9) * 3; }
  b.set('#1b1d20', A.GUMMI); for (const e of [1, -1]) { const n = f ? 10 : 20, c = b.v(e * 0.16, 2.08, 10.8, e, 0, 0), K = []; for (let j = 0; j <= n; j++) { const w = j / n * 2 * PI; K.push(b.v(e * 0.16, 2.08 + Math.sin(w) * 0.48, 10.8 + Math.cos(w) * 0.48, e, 0, 0)); } for (let j = 0; j < n; j++) b.t(c, K[j], K[j + 1]); }
  b.set('#55595e', A.METALL); b.stab([0, 3.0, 3.55], [0, 3.72, 3.55], 0.13, f ? 6 : 10); b.stab([0, 3.66, 3.55], [0, 3.8, 3.55], 0.3, f ? 6 : 12); blaetter(b, 0, 3.72, 3.55, 5.4, 5, 1, 0.32, f); b.leuchte(0, 3.4, 11.3, 0.06, A.RUNDUM, '#ff2015'); b.leuchte(0, 0.5, 2.4, 0.06, A.RUNDUM, '#ff2015'); b.leuchte(0, 0.72, 0.5, 0.09, A.SCHEINWERFER, '#fff6df'); ursprung(b, 3.55); return b;
}
