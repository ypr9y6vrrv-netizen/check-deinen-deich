// Weltbekannte Bauwerke: Die Karte kennt ihre Teile, aber nicht, wie sie aussehen (Triumphbögen, Ehrensäulen, Arenen, Taj Mahal, Eiffelturm …)
import { M } from '../shared/surf.js';
import { hexToRgb } from './meshbuf.js';
import { box, round, dome, frame, corners, face, haube } from './forms.js';
import { beam } from './bridges.js';
import { ebene } from './dem.js';
import { michel, rathaus, elphi, uhr } from './hamburg.js';
import { TILE_M } from '../shared/geo.js';

// [Breite, Länge, Umkreis (m), Bauart, Farbe, Zier, Blickrichtung (°)]
const WELT = [
  [52.51628, 13.37770, 44, 'stein', '#cbb68c', 'quadriga', 90],     // Brandenburger Tor
  [48.87378, 2.29504, 42, 'stein', '#d8cfba'],                      // Arc de Triomphe
  [48.86172, 2.33293, 14, 'stein', '#ddc9b8', 'quadriga', 270],     // Arc du Carrousel
  [48.15240, 11.58180, 20, 'stein', '#d9d0bd', 'quadriga', 0],      // Siegestor
  [48.14640, 11.56560, 40, 'stein', '#d5cbb4'],                     // Propyläen
  [49.75970, 6.64400, 36, 'arkaden', '#766e62'],                    // Porta Nigra
  [28.61293, 77.22946, 26, 'stein', '#cfae83'],                     // India Gate
  [18.92198, 72.83465, 24, 'stein', '#d2b47e'],                     // Gateway of India
  [38.88927, -77.05018, 50, 'stein', '#ecebe6'],                    // Lincoln Memorial
  [38.88948, -77.03524, 14, 'obelisk', '#e9e6dc'],                  // Washington Monument
  [40.68925, -74.04450, 45, 'stein', '#c9bfa4', 'freiheit', 150],   // Freiheitsstatue
  [52.51452, 13.35012, 24, 'stein', '#b98a78', 'viktoria', 270],    // Siegessäule
  [51.31239, 12.41327, 85, 'stein', '#8a8377'],                     // Völkerschlachtdenkmal
  [41.89021, 12.49223, 112, 'arkaden', '#d3bd97'],                  // Kolosseum
  [43.72298, 10.39661, 14, 'arkaden', '#efebe1'],                   // Schiefer Turm von Pisa
  [27.17500, 78.04210, 105, 'mogul', '#f4f2ed'],                    // Taj Mahal
  [48.85826, 2.29450, 78, 'eiffel', '#7d6750'],                     // Eiffelturm
  [51.50070, -0.12457, 11, 'uhrturm', '#d9bd86', 'uhr'],            // Big Ben
  [52.51861, 13.37620, 90, 'reichstag', '#d3cbb6'],                 // Reichstag
  [53.54840, 9.978873, 27, 'michel', '#a43738'],                    // Hamburg: St. Michaelis
  [53.55043, 9.99237, 58, 'rathaus', '#cac1a2'],                    // Hamburg: Rathaus
  [53.54133, 9.98413, 14, 'elphi', '#5a81a0'],                      // Hamburg: Elbphilharmonie
];

// Hier steckt das Bauwerk selbst als Hügel in den Höhendaten: [Breite, Länge, eben bis, ausgelaufen bei (m), Höhe des Bodens]. Rund um die Kachel
// (tx, ty) einebnen, bevor jemand dort Höhen liest
const HUEGEL = [[27.17500, 78.04210, 80, 135, 162]]; const glatt = new Set();
export function huegelEbnen(tx, ty) {
  for (const H of HUEGEL) {
    const [la, lo, r0, r1, h] = H, q = Math.sin(la * Math.PI / 180), u = (lo + 180) / 360 * 16384, v = (0.5 - Math.log((1 + q) / (1 - q)) / (4 * Math.PI)) * 16384; if (glatt.has(H) || Math.abs(u - tx) > 9 || Math.abs(v - ty) > 9) continue; glatt.add(H);
    const s = Math.cos(la * Math.PI / 180), d = 9, R = r1 / s, n = Math.ceil(2 * R / d) + 1, b = new Float32Array(n * n).fill(h), w = new Float32Array(n * n), x0 = u * TILE_M - R, y0 = v * TILE_M - R;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const t = Math.max(0, Math.min(1, (r1 - Math.hypot(i * d - R, j * d - R) * s) / (r1 - r0))); w[j * n + i] = t * t * (3 - 2 * t); }
    ebene({ x0, y0, x1: x0 + (n - 1) * d, y1: y0 + (n - 1) * d, n, m: n, d, b, w });
  }
}

// Von Grund auf neu gebaut, die Teile der Karte entfallen
const NEU = { eiffel: (w, c) => eiffel(w, c.mb, c.hAt, c.wand, c.far), michel, rathaus, elphi };

// Trägt die Bauwerke dieser Kachel in marks ein (Haus-Nr. → Bauart); marks.welt: Liste für den Aufbau
export function weltMarken(plots, marks) {
  const S = plots.size, L = [];
  for (const [la, lo, r, art, farbe, zier, az] of WELT) {
    const s = Math.sin(la * Math.PI / 180), x = ((lo + 180) / 360 * 16384 - plots.tx) * S, z = ((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 16384 - plots.ty) * S; if (x < -r || z < -r || x > S + r || z > S + r) continue;
    const w = { art, col: hexToRgb(farbe), zier, az: (az || 0) * Math.PI / 180, x, z, parts: [], own: x >= 0 && z >= 0 && x < S && z < S };
    for (const b of plots.around(x, z, r)) {
      if (b.skip || Math.hypot(b.cx - x, b.cz - z) > r) continue; w.parts.push(b); const m = { welt: true, art, farbe, gross: true, seed: 7, sub: art === 'mogul' ? 'muslim' : 'christian', cult: art === 'mogul' ? 'faith' : 'church' };
      if (NEU[art]) { if (b.area > 10) marks.set(b.i, { skip: true }); }
      else if (art === 'reichstag') { if (b.area > 5000) { if (b.H > 30) b.H = 25; marks.set(b.i, { ...m, kind: 'schloss' }); } else marks.set(b.i, { ...m, kind: 'faithpart', art: b.area > 600 && b.minH > 10 ? 'glaskuppel' : 'stein' }); }
      else marks.set(b.i, { ...m, kind: 'faithpart', art: art === 'mogul' || art === 'uhrturm' ? '' : art });
    }
    L.push(w);
  }
  marks.welt = L; return marks;
}

const GRUEN = [0.36, 0.56, 0.48], GOLD = [0.86, 0.66, 0.24], WHITE = [0.95, 0.94, 0.9], DARK = [0.16, 0.16, 0.17];

// c: { mb, hAt, wand(pts, unten, oben), far }
export function wahrzeichen(w, c) {
  if (NEU[w.art]) return NEU[w.art](w, c); const { mb } = c;
  if (!w.zier || !w.parts.length) return; let y = -Infinity, top = null;
  for (const b of w.parts) { if (b.base === undefined) continue; if (b.base + b.H > y) { y = b.base + b.H; top = b; } } if (!top) return;
  const fx = Math.sin(w.az), fz = -Math.cos(w.az), sx = -fz, sz = fx, P = (a, v) => [(w.zier === 'quadriga' ? w.x : top.cx) + fx * a + sx * v, (w.zier === 'quadriga' ? w.z : top.cz) + fz * a + sz * v];
  const B = (a, v, hu, hw, y0, y1, col, mat = M.METAL) => { const p = P(a, v); box(mb, p[0], p[1], fx, fz, hu, hw, y0, y1, mat, col); }, R = (a, v, r0, r1, y0, y1, col, n = 8, cap = false) => { const p = P(a, v); round(mb, p[0], p[1], r0, r1, y0, y1, n, M.METAL, col, cap); }, K = (a, v, r, y0, col) => { const p = P(a, v); dome(mb, p[0], p[1], y0, [[0.2, 0], [0.85, 0.3], [1, 0.9], [0.8, 1.5], [0.4, 1.85], [0, 2]].map(q => [q[0] * r, q[1] * r]), 8, M.METAL, col); };
  const figur = (a, v, y0, h, col, fluegel = true) => { R(a, v, h * 0.17, h * 0.1, y0, y0 + h * 0.5, col); R(a, v, h * 0.1, h * 0.12, y0 + h * 0.5, y0 + h * 0.78, col); K(a, v, h * 0.065, y0 + h * 0.8, col); if (fluegel) for (const s of [-1, 1]) { const p = P(a - h * 0.06, v + s * h * 0.08), q = P(a - h * 0.18, v + s * h * 0.34); mb.mat = M.METAL; for (const d of [1, -1]) face(mb, [[p[0], y0 + h * 0.5, p[1]], [p[0], y0 + h * 0.78, p[1]], [q[0], y0 + h * 1.12, q[1]], [q[0], y0 + h * 0.62, q[1]]], [[0, 0], [0, 1], [1, 1], [1, 0]], col, -fx * d, 0.1, -fz * d); } };
  if (w.zier === 'quadriga') {
    const c = GRUEN; B(0, 0, 2.9, 3.1, y - 0.1, y + 0.7, w.col, M.ASHLAR); y += 0.7;
    for (const v of [-2.1, -0.7, 0.7, 2.1]) { B(1.6, v, 1.15, 0.36, y + 1.35, y + 2.25, c); const p = P(2.6, v), q = P(3.25, v); beam(mb, [p[0], y + 2, p[1]], [q[0], y + 3.15, q[1]], 0.42, 0.5, c); B(3.45, v, 0.36, 0.15, y + 2.95, y + 3.25, c); for (const [a, e] of [[2.45, 1], [2.2, -1], [0.65, 1], [0.9, -1]]) B(a, v + e * 0.2, 0.1, 0.09, y, y + 1.4, c); }
    B(-1.2, 0, 0.8, 0.85, y + 0.6, y + 1.7, c); for (const v of [-1, 1]) { const p = P(-1.2, v), m = []; for (let q = 0; q < 10; q++) { const t = q / 10 * Math.PI * 2; m.push([p[0] + fx * Math.cos(t) * 0.8, y + 0.8 + Math.sin(t) * 0.8, p[1] + fz * Math.cos(t) * 0.8]); } mb.mat = M.METAL; face(mb, m, m.map(() => [0, 0]), c, sx * v, 0, sz * v); }
    figur(-1.1, 0, y + 1.1, 4.2, c); const p = P(-0.4, 0.55); round(mb, p[0], p[1], 0.05, 0.05, y + 1.8, y + 6.4, 5, M.METAL, c); B(-0.4, 0.55, 0.05, 0.4, y + 6.1, y + 6.9, c);
  } else if (w.zier === 'viktoria') figur(0, 0, y, 8.3, GOLD);
  else if (w.zier === 'freiheit') {
    const h = 34, c = GRUEN; R(0, 0, 5.2, 4.2, y, y + h * 0.42, c, 12); R(0, 0, 4.2, 3, y + h * 0.42, y + h * 0.72, c, 12); R(0, 0, 3, 1.2, y + h * 0.72, y + h * 0.8, c, 12); K(0, 0, 1.7, y + h * 0.8, c); for (let q = 0; q < 7; q++) { const t = (q - 3) * 0.42, p = P(0.6, 0), v = P(0.6 + Math.cos(t) * 0.4, Math.sin(t) * 3.4); beam(mb, [p[0], y + h * 0.88, p[1]], [v[0], y + h * 0.88 + Math.cos(t) * 3, v[1]], 0.3, 0.2, c); }
    const s = P(0.2, 2.6), e = P(0.9, 4.2); beam(mb, [s[0], y + h * 0.72, s[1]], [e[0], y + h * 1.12, e[1]], 1.7, 1.7, c); R(0.9, 4.2, 0.6, 1.5, y + h * 1.1, y + h * 1.16, c, 8, true); K(0.9, 4.2, 1, y + h * 1.16, GOLD); const l = P(2.4, -2.6); box(mb, l[0], l[1], sx, sz, 1.6, 0.45, y + h * 0.44, y + h * 0.62, M.METAL, c);
  } else if (w.zier === 'uhr') {   // vier Zifferblätter, darüber der spitze Turmhelm
    if (top.box && !(top.D && top.D.cap)) haube(mb, corners(top.box).flat(), top.cx, top.cz, y, [[1.12, 0], [0.62, 4.5], [0.4, 9], [0, 17]], M.SLATE, [0.36, 0.37, 0.36]);
    const b = w.parts.filter(q => q.minH > 40 && q.H < 70 && q.box).sort((p, q) => q.area - p.area)[0]; if (!b) return; const C = corners(b.box);
    for (let i = 0; i < 4; i++) { const F = frame(...C[i], ...C[(i + 1) & 3]), m = F.l / 2; uhr(mb, F, m, b.base + 55, Math.min(3.5, m * 0.72), WHITE, DARK, GOLD); }
  }
}

// Eiffelturm: vier Pfeiler aus Fachwerk, Bögen, drei Plattformen, Antenne. Halbe Breite außen je Höhe, Pfeilerbreite
function eiffel(w, mb, hAt, wand, far) {
  const g = Math.min(hAt(w.x, w.z), hAt(w.x + 50, w.z), hAt(w.x - 50, w.z), hAt(w.x, w.z + 50), hAt(w.x, w.z - 50)), A = Math.PI / 4 + 0.0, c = Math.cos(A), s = Math.sin(A), col = w.col, hell = col.map(v => Math.min(1, v * 1.15));
  const lerp = (T, y) => { for (let i = 1; i < T.length; i++) if (y <= T[i][0]) { const [a, p] = T[i - 1], [b, q] = T[i]; return p + (q - p) * (y - a) / (b - a); } return T[T.length - 1][1]; };
  const AUSSEN = [[0, 62.5], [20, 50.5], [40, 41], [57, 34.6], [80, 27.4], [100, 22.6], [115, 19.6], [140, 15.2], [170, 11.7], [200, 9.2], [240, 6.8], [276, 5.2], [300, 3.4]], BEIN = [[0, 26], [57, 15.5], [115, 9.8], [150, 9]];
  const X = (u, v, y) => [w.x + u * c - v * s, g + y, w.z + u * s + v * c], B = (a, b, t, cc = col) => beam(mb, a, b, t, t, cc); mb.mat = M.METAL;
  const feld = (P, Q, t, cross = true) => { const n = P.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; B(P[i], Q[i], t * 1.5); B(Q[i], Q[j], t); if (cross) { B(P[i], Q[j], t * 0.7, hell); B(P[j], Q[i], t * 0.7, hell); } } };
  const bein = (y, i, j) => { const o = lerp(AUSSEN, y), b = Math.min(lerp(BEIN, y), o), q = o - b; return [[o, o], [q, o], [q, q], [o, q]].map(([u, v]) => X(u * i, v * j, y)); };
  const Y1 = far ? [-1, 28, 57, 86, 115] : [-1, 13, 26, 38, 48, 57, 68, 79, 90, 101, 115], Y2 = far ? [119, 160, 205, 276] : [119, 131, 143, 155, 168, 181, 194, 208, 222, 236, 250, 263, 276];
  for (const i of [-1, 1]) for (const j of [-1, 1]) { for (let k = 0; k + 1 < Y1.length; k++) feld(bein(Y1[k], i, j), bein(Y1[k + 1], i, j), 1.15 - k * 0.06); const p = X(49.5 * i, 49.5 * j, 0); box(mb, p[0], p[2], c, s, 14, 14, hAt(p[0], p[2]) - 1, hAt(p[0], p[2]) + 2.6, M.ASHLAR, [0.72, 0.68, 0.6]); mb.mat = M.METAL;
    const q = corners({ cx: p[0], cz: p[2], ux: c, uz: s, hl: 14, hw: 14 }); wand(q.flat(), hAt(p[0], p[2]) - 1, hAt(p[0], p[2]) + 2.6); }
  const ring = (y) => { const o = lerp(AUSSEN, y); return [[o, o], [-o, o], [-o, -o], [o, -o]].map(([u, v]) => X(u, v, y)); };
  for (let k = 0; k + 1 < Y2.length; k++) feld(ring(Y2[k]), ring(Y2[k + 1]), 0.85 - k * 0.03);
  for (const [y, r, h, cc] of [[57, 36.5, 4.6, hell], [115, 21.5, 4, hell], [276, 8.4, 5.5, hell]]) { box(mb, w.x, w.z, c, s, r, r, g + y, g + y + h * 0.35, M.METAL, col, M.METAL, col, true); box(mb, w.x, w.z, c, s, r * 0.94, r * 0.94, g + y + h * 0.35, g + y + h, M.F_BAND, cc, M.CONCRETE, [0.5, 0.46, 0.4]); mb.mat = M.METAL; }
  if (!far) for (let q = 0; q < 4; q++) { const n = 14, R = 37, a = q * Math.PI / 2, D = (t, r) => { const u = Math.cos(t) * r, y = 10 + Math.sin(t) * r * 0.98, o = lerp(AUSSEN, y) - 0.6; return X(u * Math.cos(a) - o * Math.sin(a), u * Math.sin(a) + o * Math.cos(a), y); };   // Zierbögen zwischen den Pfeilern
    for (let i = 0; i < n; i++) { const t0 = i / n * Math.PI, t1 = (i + 1) / n * Math.PI; B(D(t0, R), D(t1, R), 0.7); B(D(t0, R + 4), D(t1, R + 4), 0.7); B(D(t0, R), D(t1, R + 4), 0.4, hell); B(D(t1, R), D(t1, R + 4), 0.4, hell); } }
  round(mb, w.x, w.z, 4.2, 3.4, g + 281.5, g + 288, 10, M.METAL, hell, true); round(mb, w.x, w.z, 3, 0.6, g + 288, g + 300, 10, M.METAL, col, true); round(mb, w.x, w.z, 0.9, 0.5, g + 299, g + 318, 8, M.METAL, col, true); round(mb, w.x, w.z, 0.4, 0.05, g + 318, g + 330, 6, M.METAL, col);
}
