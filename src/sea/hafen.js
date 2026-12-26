// Hafengerät in Originalgröße: Containerbrücken (Ausleger unten oder hochgeklappt), Wippdrehkrane, Portalkrane über dem Containerlager und
// Stapelblöcke. Nullpunkt am Boden, Wasserseite bei −z; Stahlteile tragen die Farbe a der Instanz.
import { A } from '../air/bau.js';
import { S } from './anstrich.js';
import { bucht, gitter, los, REIHE } from './rumpf.js';

const balken = (b, p, q, w, h) => { // Kastenträger von p nach q (w quer, h hoch)
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d), n0 = b.n; b.box(0, 0, 0, w, h, l); b.bewegen(n0, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], { ry: Math.atan2(d[0], d[2]), rx: -Math.asin(d[1] / l) });
};
// Containerbrücke für die größten Schiffe: Spurweite 30 m, Hubhöhe 50 m, Ausleger 70 m vor der wasserseitigen Schiene; auf: Ausleger hoch
function bruecke(b, { auf = false }, lod) {
  const G = 30, H = 52, X = 9, k = lod > 1 ? 1.25 : 1, st = (c) => b.set(c || '#ffffff', A.STAHL); st();
  for (const x of [-X, X]) { for (const z of [0, G]) { b.box(x, H / 2 + 1, z, 1.7 * k, H - 2, 1.9 * k, 'u'); if (lod < 2) { b.set('#2c2f33', A.MATT); b.box(x, 0.9, z, 7.6, 1.5, 1.1); st(); } } balken(b, [x, 17, 0], [x, 17, G], 1.5 * k, 2.3 * k); balken(b, [x, H, 0], [x, H, G], 1.5 * k, 2 * k); if (lod < 2) { balken(b, [x, 18, G], [x, H - 1, 0], 0.9, 0.9); if (!lod) balken(b, [x, 17, G * 0.5], [x, 3.6, G], 0.7, 0.7); } }
  for (const z of [0, G]) { b.box(0, 3.4, z, X * 2 - 1.5, 2, 1.5 * k); b.box(0, H, z, X * 2, 2, 1.6 * k); if (lod < 2) b.box(0, 17.4, z, X * 2 - 1.6, 1.5, 1.2); }
  // Katzbahn hinten, Ausleger vorn (klappt um das vordere Gelenk), Abspannbock
  const y = H + 2.4, n0 = b.n, A0 = 70, traeger = (z0, z1) => { for (const x of [-3.3, 3.3]) { b.box(x, 0, (z0 + z1) / 2, 1.2 * k, 2.4 * k, z1 - z0); if (!lod) { b.set('#ffffff', S.GITTER); gitter(b, [x * 1.35, 1.1, z0], [x * 1.35, 1.1, z1], [x * 1.35, 2.2, z1], [x * 1.35, 2.2, z0], 1.4); st(); } } const m = lod ? 3 : 8; for (let i = 0; i <= m; i++) b.box(0, 0, z0 + (z1 - z0) * i / m, 5.6, 1.1, 0.7); };
  traeger(-A0, -2); if (auf) b.bewegen(n0, [0, 0, 0], { rx: -80 * Math.PI / 180 }); b.bewegen(n0, [0, y, -1.5]); const n1 = b.n; traeger(-2, G + 22); b.bewegen(n1, [0, y, 0]);
  const top = [0, H + 32, 5]; for (const x of [-1, 1]) { balken(b, [x * X * 0.7, H + 1, 0], [x * 1.6, top[1], top[2]], 1.2 * k, 1.2 * k); balken(b, [x * 3.3, y + 1, G + 6], [x * 1.6, top[1], top[2]], 0.7 * k, 0.7 * k); if (lod < 2) balken(b, [x * X * 0.7, H + 1, 0], [x * 3.3, y + 16, G * 0.5], 0.6, 0.6); } b.box(0, top[1], top[2], 4.4, 1.6, 1.8);
  b.set('#d5d8da', A.MATT); const seil = (z, w) => { for (const x of lod > 1 ? [0] : [-2.6, 2.6]) balken(b, [x * 0.5, top[1], top[2]], [x, w[1], w[2]], 0.32 * k, 0.32 * k); }, arm = (d) => { const g = auf ? 80 * Math.PI / 180 : 0; return [0, y + 1 + Math.sin(g) * d, -1.5 - Math.cos(g) * d]; }; if (!auf) { seil(0, arm(32)); seil(0, arm(64)); } else seil(0, arm(30));
  // Maschinenhaus, Katze mit Kabine, Spreader mit Container, Treppe, Warnlampen
  b.set('#e9ebec', A.MATT); b.box(0, y + 4.4, G + 10, 7.4, 6, 14); st(); const kz = auf ? 8 : -26; b.set('#d9a32a', A.MATT); b.box(0, y - 2, kz, 6, 1.4, 6); if (lod < 2) { b.set('#10151a', A.GLAS); b.box(2.4, y - 4, kz + 3.4, 2, 2.4, 2.2); }
  if (!lod) { b.set('#33373b', A.MATT); const ys = auf ? 34 : 27; for (const [x, z] of [[-1, -3], [1, -3], [-1, 3], [1, 3]]) b.stab([x, y - 2.6, kz + z * 0.5], [x, ys + 0.6, kz + z * 0.9], 0.06, 4); b.set('#d9a32a', A.MATT); b.box(0, ys + 0.3, kz, 2.4, 0.5, 11.8); if (!auf) { const n2 = b.n; bucht(b, -6.1, 5, 1, 0, () => 1); b.bewegen(n2, [0, ys - 2.75, kz]); } b.set('#ffffff', S.GITTER); for (let i = 0; i < 4; i++) gitter(b, [X + 1.4, 3 + i * 12, G - 1 - (i % 2) * 4], [X + 1.4, 15 + i * 12, G - 5 + (i % 2) * 4], [X + 2.6, 15 + i * 12, G - 5 + (i % 2) * 4], [X + 2.6, 3 + i * 12, G - 1 - (i % 2) * 4], 1.6); }
  if (lod < 2) { const e = arm(A0); for (const p of [[0, top[1] + 1.4, top[2]], [e[0], e[1] + 1, e[2]], [0, y + 8, G + 15]]) b.leuchte(...p, 0.55, A.RUNDUM, '#ff2414'); if (!lod) for (const z of [-44, -20, 12]) if (!auf || z > 0) for (const x of [-3.3, 3.3]) b.leuchte(x, y - 1.6, z, 0.3, A.SCHEINWERFER, '#fff1d2'); }
}
// Wippdrehkran auf Portal für Stückgut und Schüttgut
function wipp(b, o, lod) {
  const X = 4.6, G = 10, k = lod > 1 ? 1.3 : 1; b.set('#ffffff', A.STAHL); for (const x of [-X, X]) for (const z of [0, G]) { balken(b, [x, 0.6, z], [x * 0.55, 11, G / 2 + (z ? 2.4 : -2.4)], 0.95 * k, 0.95 * k); if (!lod) { b.set('#2c2f33', A.MATT); b.box(x, 0.6, z, 3.4, 1.1, 0.8); b.set('#ffffff', A.STAHL); } } b.box(0, 11.4, G / 2, 7, 1.3, 7); if (lod < 2) for (const z of [0, G]) b.box(0, 3.4, z, X * 2 - 1.2, 0.8, 0.7);
  const n0 = b.n; b.stab([0, 12, 0], [0, 15.5, 0], 1.6, lod ? 6 : 10); b.box(0, 17.6, 2.2, 4.6, 4.4, 8.6); b.set('#10151a', A.GLAS); b.box(1.9, 17.8, -2.6, 1.5, 2, 1.6); b.set('#ffffff', A.STAHL); balken(b, [0, 19.5, 1], [0, 30, 3], 1.5 * k, 1.5 * k); const f = [0, 18.2, -1.6], e = [0, 41, -25]; for (const x of lod > 1 ? [0] : [-1.1, 1.1]) balken(b, [x, f[1], f[2]], [x * 0.5, e[1], e[2]], 0.6 * k, 1 * k); if (!lod) { b.set('#ffffff', S.GITTER); gitter(b, [-1.1, f[1], f[2]], [-0.55, e[1], e[2]], [0.55, e[1], e[2]], [1.1, f[1], f[2]], 2.2); b.set('#ffffff', A.STAHL); } balken(b, [0, 30, 3], [0, 39.6, -26.6], 0.4 * k, 0.4 * k); balken(b, [0, 40.6, -27], [0, 40.9, -24.6], 0.7, 1.2); balken(b, [0, 27, 3.4], [0, 23.5, 7.4], 0.9, 0.9); b.set('#33373b', A.MATT); b.box(0, 24, 7.6, 2.6, 2.6, 2.4); if (lod < 2) { b.stab([0, 40.2, -27], [0, 14, -27], 0.07, 4); b.box(0, 13.4, -27, 0.6, 1.2, 0.6); } b.bewegen(n0, [0, 0, G / 2], { ry: o.dreh || 0 }); if (lod < 2) b.leuchte(Math.sin(-(o.dreh || 0)) * 25, 42, G / 2 - Math.cos(o.dreh || 0) * 25, 0.45, A.RUNDUM, '#ff2414');
}
// Portalkran über dem Containerlager: Spannweite in x (31 m), Fahrt in z
function portal(b, o, lod) {
  const X = 15.6, k = lod > 1 ? 1.3 : 1, H = 19; b.set('#ffffff', A.STAHL); for (const x of [-X, X]) { for (const z of [-6, 6]) balken(b, [x, 1, z], [x * 0.985, H, z * 0.5], 0.9 * k, 0.9 * k); b.box(x, 1.6, 0, 0.9, 1.1, 14); if (!lod) { b.set('#2c2f33', A.MATT); for (const z of [-6, 6]) b.box(x, 0.5, z, 0.7, 0.9, 2.6); b.set('#ffffff', A.STAHL); } } for (const z of [-3, 3]) b.box(0, H + 0.4, z, X * 2 + 3, 1.7 * k, 1 * k); b.set('#d5d8da', A.MATT); b.box(4, H + 1.6, 0, 5, 1.6, 6); if (lod < 2) { b.set('#d9a32a', A.MATT); b.box(4, H - 7, 0, 2.4, 0.5, 11.6); b.set('#33373b', A.MATT); for (const z of [-3, 3]) b.stab([4, H + 0.6, z], [4, H - 6.8, z], 0.08, 4); }
}
// Stapelblock: drei Buchten hintereinander (Längsrichtung z), n Reihen, bis fünf Lagen
function stapel(b, { n, nr }, lod) { for (let i = 0; i < 3; i++) { const h0 = 2 + Math.floor(los(nr, i) * 2.99), g = (r) => lod > 1 ? h0 : Math.max(0, Math.min(5, h0 + (los(nr * 31 + i, r) < 0.28 ? -1 : 0) + (los(nr * 17 + i, r >> 1) < 0.3 ? 1 : 0) - (los(nr * 7 + i, r) < 0.07 ? 3 : 0))); bucht(b, -19.4 + i * 13, i + nr * 3, n, 0.05, g, { hoch: 2.6 }); } }

export const HAFEN = {
  sts: { gruppe: 'hafen', name: 'Containerbrücke', land: true, L: 122, B: 26, bau: bruecke, o: {} }, stsauf: { gruppe: 'hafen', name: 'Containerbrücke, Ausleger hoch', land: true, L: 60, B: 26, bau: bruecke, o: { auf: true } },
  wipp: { gruppe: 'hafen', name: 'Wippdrehkran', land: true, L: 40, B: 12, bau: wipp, o: { dreh: 0.25 } }, wippq: { gruppe: 'hafen', name: 'Wippdrehkran, quer gestellt', land: true, L: 40, B: 12, bau: wipp, o: { dreh: 1.75 } }, portal: { gruppe: 'hafen', name: 'Portalkran', land: true, L: 14, B: 35, bau: portal, o: {} },
  stapela: { gruppe: 'hafen', name: 'Containerlager', land: true, L: 39, B: 9 * REIHE, bau: stapel, o: { n: 9, nr: 1 } }, stapelb: { gruppe: 'hafen', name: 'Containerlager', land: true, L: 39, B: 9 * REIHE, bau: stapel, o: { n: 9, nr: 2 } }, stapelc: { gruppe: 'hafen', name: 'Containerlager', land: true, L: 39, B: 9 * REIHE, bau: stapel, o: { n: 9, nr: 5 } },
};
