// Schloss Neuschwanstein nach dem Original: Palas, Treppenturm, Viereckturm, Ritterhaus, Kemenate und Torbau. Maße in Metern, Lage der Teile
// gegen den Bezugspunkt w: e nach Osten, n nach Norden, Drehung in Grad gegen Osten nach Norden
import { M } from '../shared/surf.js';
import { box, round, face, block } from './forms.js';
import { arch, window2 } from './faith.js';
import { mul, achsen, waende, rechteck, mauer, gesims } from './bau.js';

const KALK = [0.92, 0.91, 0.87], HELL = [0.97, 0.96, 0.92], SCHIEFER = [0.62, 0.69, 0.78], ROT = [0.74, 0.4, 0.3], GELB = [0.88, 0.8, 0.6], GLAS = [0.34, 0.4, 0.48], DUNKEL = [0.12, 0.12, 0.14], GRAD = Math.PI / 180;

export function neuschwanstein(w, { mb, hAt, wand, far }) {
  // Haus mit Steildach: Traufe t, First f über dem Boden; reihen: Fensterreihen. Giebel an den Schmalseiten
  const haus = (e, n, grad, hl, hw, t, f, { col = KALK, tief = 8, reihen = true, stufen = false, boden = null, paare = true, lay = M.ASHLAR } = {}) => {
    const A = achsen(w.x + e, w.z - n, grad * GRAD), R = rechteck(A, -hl, hl, -hw, hw), g = boden === null ? Math.min(...[[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(q => hAt(...A.p(...q)))) : boden, o = 0.45, s = Math.hypot(hw + o, f - t), P = A.p(0, 0);
    mauer(mb, R, g - tief, g + t, lay, col); wand(R.flat(), g - tief, g + t); const k = (f - t) / hw * o;
    for (const v of [-1, 1]) { const N = A.p(0, v); mb.mat = M.SLATE; face(mb, [A.q(-hl - 0.1, g + t - k, v * (hw + o)), A.q(hl + 0.1, g + t - k, v * (hw + o)), A.q(hl + 0.1, g + f, 0), A.q(-hl - 0.1, g + f, 0)], [[0, 0], [2 * hl, 0], [2 * hl, s], [0, s]], SCHIEFER, N[0] - P[0], hw / (f - t), N[1] - P[1]); }
    for (const u of [-1, 1]) {
      const N = A.p(u, 0), dx = N[0] - P[0], dz = N[1] - P[1], h = stufen ? 1.1 : 0.5; mb.mat = lay; const G = (d) => [A.q(u * (hl + d), g + t - 0.1, -hw), A.q(u * (hl + d), g + t - 0.1, hw), A.q(u * (hl + d), g + f + h, 0)]; face(mb, G(0.12), [[0, 0], [2 * hw, 0], [hw, f - t]], col, dx, 0, dz); face(mb, G(-0.35), [[0, 0], [2 * hw, 0], [hw, f - t]], col, -dx, 0, -dz);
      if (stufen && !far) { const m = 5; for (let i = 0; i < m; i++) for (const v of i === m - 1 ? [0] : [-1, 1]) { const c = v * hw * (1 - (i + 0.5) / m), y = t + (f - t) * (i + 0.5) / m; box(mb, ...A.p(u * hl, c), A.ux, A.uz, 0.28, hw / m * (i === m - 1 ? 0.9 : 0.55), g + y - 1.4, g + y + (f - t) / m * 0.62 + 0.8, lay, mul(col, 1.06)); } }
    }
    if (far) return { A, R, g }; gesims(mb, R, g + t - 0.8, g + t, 0.3, mul(col, 1.08)); if (!reihen) return { A, R, g };
    for (const F of waende(R)) { const m = Math.max(1, Math.floor(F.l / (paare ? 4.3 : 3.2))), z = Math.max(1, Math.floor((t - 2.4) / 5.4)); for (let j = 0; j < z; j++) for (let i = 0; i < m; i++) { const a = (i + 0.5) * F.l / m, y = g + 2.4 + j * (t - 2.4) / z; for (const v of paare ? [-0.72, 0.72] : [0]) window2(mb, F, a + v, y, 1.05, 1.9 + (j === z - 1 ? 0.6 : 0), 0, mul(col, 0.9), GLAS); } }
    return { A, R, g };
  };
  // Rundturm mit Kegeldach: Halbmesser r, Schaft bis h, Spitze bei s; kranz: vorkragender Zinnenkranz
  const rund = (e, n, r, h, s, { col = KALK, tief = 10, kranz = true, von = null, boden = null } = {}) => {
    const x = w.x + e, z = w.z - n, g = boden === null ? hAt(x, z) : boden, k = far ? 8 : 16, y0 = von === null ? -tief : von; round(mb, x, z, r, r, g + y0, g + h, k, M.ASHLAR, col, true);
    if (kranz) { round(mb, x, z, r, r + 0.6, g + h - 1.2, g + h - 0.3, k, M.ASHLAR, col); round(mb, x, z, r + 0.6, r + 0.6, g + h - 0.3, g + h + 1, k, M.ASHLAR, mul(col, 1.05), true); }
    if (s) round(mb, x, z, (kranz ? r + 0.5 : r + 0.35), 0, g + h + (kranz ? 0.9 : -0.1), g + s, k, M.SLATE, SCHIEFER);
    if (!far) for (let q = 0; q < 4; q++) for (let y = Math.max(4, y0 + 2.5); y < h - 3; y += 6.5) { const a = (q + 0.5) / 2 * Math.PI, c = Math.cos(a), t = Math.sin(a), F = { nx: c, nz: t, at: (b, d, yy) => [x + c * (r + d) - t * b, yy, z + t * (r + d) + c * b] }; arch(mb, F, 0, g + y + q * 0.8, 0.7, 1.7, 0, 0.05, M.PLAIN, DUNKEL); }
    return g;
  };
  const zinnen = (R, y, col, h = 1.3) => { if (!far) for (const F of waende(R)) { const m = Math.max(2, Math.round(F.l / 1.5)); for (let i = 0; i < m; i++) block(mb, F, i * F.l / m, (i + 0.55) * F.l / m, -0.35, 0.05, y, y + h, M.ASHLAR, col, { back: true }); } };

  // Palas: zwei Flügel mit leichtem Knick, Westgiebel mit Balkon, Erkertürmchen an den Ecken
  const p1 = haus(-35.1, -20, 23.5, 16.8, 7.5, 32.5, 45, { tief: 16 }), p2 = haus(-59, -33.3, 34.5, 12.4, 8.6, 32.5, 46, { tief: 18, stufen: true, boden: p1.g });
  if (!far) {
    const F = waende(p2.R).sort((a, b) => (a.nx - b.nx))[0], c = F.l / 2; for (const y of [15.6, 22.4]) { block(mb, F, c - 4.6, c + 4.6, 0, 2, p1.g + y - 0.5, p1.g + y, M.ASHLAR, HELL, { under: true }); for (let i = 0; i < 5; i++) { const a = c + (i - 2) * 1.8; arch(mb, F, a, p1.g + y + 0.2, 1.35, 3, 0, 0.12, M.PLAIN, DUNKEL); block(mb, F, a - 1.02, a - 0.78, 1.5, 1.74, p1.g + y, p1.g + y + 4.4, M.ASHLAR, HELL); } block(mb, F, c - 4.7, c + 4.7, 0, 2, p1.g + y + 4.4, p1.g + y + 4.9, M.ASHLAR, HELL, { under: true }); }
    window2(mb, F, c, p1.g + 34, 2, 3.4, 0, HELL, GLAS);
  }
  for (const [u, v] of [[-12.4, -8.6], [-12.4, 8.6]]) { const q = p2.A.p(u, v); rund(q[0] - w.x, w.z - q[1], 1.5, 37, 43.5, { von: 24, boden: p1.g }); } for (const [u, v] of [[16.8, -7.5], [16.8, 7.5]]) { const q = p1.A.p(u, v); rund(q[0] - w.x, w.z - q[1], 1.3, 36, 42, { von: 25, boden: p1.g }); }
  // Hoher Treppenturm an der Nordseite (65 m), schlanker Turm an der Südseite
  rund(-58.8, -17.9, 3.9, 46, 0, { tief: 18, boden: p1.g }); rund(-58.8, -17.9, 2.5, 57, 67, { von: 46, boden: p1.g }); rund(-44, -34.9, 2.4, 43, 53, { tief: 18, boden: p1.g });
  haus(-35.1, -11.3, 113, 5.6, 2.3, 31, 38.6, { tief: 14, boden: p1.g, paare: false });
  // Ritterhaus und Verbindungsbau, Kemenate mit Eckturm
  haus(-5.4, 5.6, 23.3, 23, 4.6, 15, 22, { tief: 12 }); haus(-9.9, 8.3, 23.3, 5.2, 5, 22, 31, { tief: 12, stufen: true }); rund(1.8, 13.2, 1.8, 27, 34, { tief: 12 }); haus(-29.6, -7.3, 23.3, 5, 3.4, 22, 29, { tief: 12, paare: false });
  haus(-0.7, -22.7, 22.6, 12, 5, 12, 19, { tief: 12, stufen: true }); rund(-10.6, -29.7, 2.5, 18, 24.5, { tief: 14 });
  // Viereckturm (45 m) mit auskragendem Umgang, Ecktürmchen und rundem Aufsatz
  { const A = achsen(w.x + 21, w.z - 16.3, 24 * GRAD), R = rechteck(A, -4.6, 4.6, -4.6, 4.6), g = Math.min(...R.map(q => hAt(...q))), K = (r, a, b, col = KALK) => box(mb, ...A.p(0, 0), A.ux, A.uz, r, r, g + a, g + b, M.ASHLAR, col, M.ASHLAR, col, true);
    K(4.6, -12, 28); K(5.1, 27.4, 28.4, HELL); K(5.5, 28.4, 32.6); wand(R.flat(), g - 12, g + 33); zinnen(rechteck(A, -5.5, 5.5, -5.5, 5.5), g + 32.6, HELL); for (const i of [-1, 1]) for (const j of [-1, 1]) { const q = A.p(i * 5.3, j * 5.3); rund(q[0] - w.x, w.z - q[1], 1, 34, 38.6, { von: 26, boden: g, kranz: false }); }
    rund(21, 16.3, 2.5, 38.4, 0, { von: 32, boden: g }); rund(21, 16.3, 2, 40.6, 47, { von: 38, boden: g });
    if (!far) for (const F of waende(R)) for (const y of [4, 10, 16, 22]) for (const s of [-1.2, 1.2]) window2(mb, F, F.l / 2 + s, g + y, 1, 2, 0, HELL, GLAS); if (!far) for (const F of waende(rechteck(A, -5.5, 5.5, -5.5, 5.5))) for (let i = 0; i < 4; i++) arch(mb, F, (i + 0.5) * F.l / 4, g + 29.2, 1.1, 1.6, 0, 0.05, M.PLAIN, DUNKEL); }
  // Torbau aus rotem Backstein, die Durchfahrt bleibt frei
  { const A = achsen(w.x + 50.2, w.z - 13.4, -66.4 * GRAD), g = hAt(...A.p(0, 0)), Q = (u0, u1, v0, v1, y0, y1, lay, col) => { const R = rechteck(A, u0, u1, v0, v1); mauer(mb, R, g + y0, g + y1, lay, col); return R; };
    for (const s of [-1, 1]) { const R = Q(s > 0 ? 2.3 : -7.4, s > 0 ? 7.4 : -2.3, -3.8, 3.8, -8, 5.4, M.BRICK, ROT); wand(R.flat(), g - 8, g + 5.4); haus(...((q) => [q[0] - w.x, w.z - q[1]])(A.p(s * 13.6, 0)), -66.4, 6.8, 3.3, 9, 13, { col: ROT, lay: M.BRICK, tief: 8, paare: false, boden: g - 0.4, stufen: true }); const q = A.p(s * 20.6, 3.4); rund(q[0] - w.x, w.z - q[1], 2.1, 16, 0, { col: GELB, tief: 10 }); }
    const R = Q(-7.4, 7.4, -3.8, 3.8, 5.4, 13.4, M.BRICK, ROT); mb.mat = M.ASHLAR; face(mb, [[-2.3, -3.8], [2.3, -3.8], [2.3, 3.8], [-2.3, 3.8]].map(q => A.q(q[0], g + 5.4, q[1])), [[0, 0], [1, 0], [1, 1], [0, 1]], DUNKEL, 0, -1, 0); const o = A.p(0, 0);
    for (const v of [-1, 1]) { const N = A.p(0, v); mb.mat = M.SLATE; face(mb, [A.q(-7.6, g + 13.2, v * 4.2), A.q(7.6, g + 13.2, v * 4.2), A.q(7.6, g + 18, 0), A.q(-7.6, g + 18, 0)], [[0, 0], [15, 0], [15, 6], [0, 6]], SCHIEFER, N[0] - o[0], 0.8, N[1] - o[1]); } for (const u of [-1, 1]) { const N = A.p(u, 0); mb.mat = M.BRICK; face(mb, [A.q(u * 7.4, g + 13.2, -3.8), A.q(u * 7.4, g + 13.2, 3.8), A.q(u * 7.4, g + 18.4, 0)], [[0, 0], [7.6, 0], [3.8, 5]], ROT, N[0] - o[0], 0, N[1] - o[1]); }
    const T = Q(-3.4, 3.4, -4.4, 4.4, 5.4, 19, M.ASHLAR, GELB); mb.mat = M.ASHLAR; face(mb, [[-3.4, -4.4], [3.4, -4.4], [3.4, 4.4], [-3.4, 4.4]].map(q => A.q(q[0], g + 19, q[1])), [[0, 0], [7, 0], [7, 9], [0, 9]], mul(GELB, 0.8), 0, 1, 0); zinnen(T, g + 19, GELB); for (const s of [-1, 1]) for (const v of [-4.1, 4.1]) { const q = A.p(s * 2.85, v); box(mb, ...q, A.ux, A.uz, 0.55, 0.35, g - 6, g + 5.5, M.ASHLAR, GELB, null); }
    if (!far) { gesims(mb, R, g + 12.6, g + 13.4, 0.3, GELB); for (const F of waende(T)) if (F.l < 8) { window2(mb, F, F.l / 2, g + 13.4, 2.2, 2.6, 0, HELL, GLAS); for (const s of [-1.5, 1.5]) window2(mb, F, F.l / 2 + s, g + 8, 1.1, 2, 0, HELL, GLAS); } for (const F of waende(R)) if (F.l > 9) for (const a of [1.9, F.l - 1.9]) window2(mb, F, a, g + 7.6, 1.2, 2, 0, GELB, GLAS); } }
  // Mauer zwischen Torbau und Viereckturm
  haus(33.5, 23.2, 23.7, 9, 1.9, 9, 12.5, { tief: 10, paare: false });
}
