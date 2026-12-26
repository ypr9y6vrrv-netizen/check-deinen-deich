// Fußgänger: Figuren aus gelofteten Körperteilen. Gelenke, Farben und Gang stecken in Attributen; bewegt wird alles im Vertex-Shader
// (eine Instanzliste je Figur). Maße in Metern für 1,75 m Körpergröße, Blick nach −z, Füße bei y = 0.
import * as THREE from 'three';

// Farbnummern im Attribut aC
const SKIN = 0, TOP = 1, LEG = 2, SHOE = 3, HAIR = 4, ACC = 5, DARK = 6, WHITE = 7;
// Gelenkart (aJ.x): 0 Rumpf, 1 Bein, 2 Arm, 3 Rock/Mantelschoß, 4 Kopf
class Fig {
  constructor(n, far) { this.n = n; this.far = far; this.p = []; this.c = []; this.j = []; this.i = []; }
  // Ringe: [Lage auf der Achse, x, z bzw. y, Halbachse quer, Halbachse längs, w1, w2]; axis 'y': waagerechte Ringe, 'z': stehende (Schuhe)
  loft(R, { col, kind = 0, side = 0, axis = 'y', cap = [1, 1], n = this.n, pw = 1, a0 = 0 }) {
    const o = this.p.length / 3, put = (x, y, z, r) => { this.p.push(x, y, z); this.c.push(col); this.j.push(kind, side, r[5] || 0, r[6] || 0); };
    for (const r of R) for (let k = 0; k < n; k++) { const a = a0 + k / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), f = (v) => pw === 1 ? v : Math.sign(v) * Math.pow(Math.abs(v), pw); if (axis === 'y') put(r[1] + f(c) * r[3], r[0], r[2] + f(s) * r[4], r); else put(r[1] + f(c) * r[3], r[2] + f(s) * r[4], r[0], r); }
    for (let q = 0; q + 1 < R.length; q++) for (let k = 0; k < n; k++) { const a = o + q * n + k, b = o + q * n + (k + 1) % n, d = a + n, e = b + n; this.i.push(a, d, b, b, d, e); }
    for (const e of [0, 1]) { if (!cap[e]) continue; const r = R[e ? R.length - 1 : 0], m = this.p.length / 3, q0 = o + (e ? (R.length - 1) * n : 0); if (axis === 'y') put(r[1], r[0], r[2], r); else put(r[1], r[2], r[0], r); for (let k = 0; k < n; k++) { const a = q0 + k, b = q0 + (k + 1) % n; if (e) this.i.push(a, m, b); else this.i.push(a, b, m); } }
  }
  // kleines Viereck (Augen, Hemd, Krawatte): Mitte, Breite, Höhe, zeigt nach vorn
  quad(x, y, z, w, h, col, kind, w1 = 0, tz = 0) { const o = this.p.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.p.push(x + a * w / 2, y + b * h / 2, z + tz * b); this.c.push(col); this.j.push(kind, 0, w1, 0); } this.i.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  out() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setIndex(this.i); g.computeVertexNormals();
    // Drehsinn prüfen: Flächen sollen nach außen zeigen (Schuhe laufen auf der anderen Achse)
    g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(this.c), 1)); g.setAttribute('aJ', new THREE.BufferAttribute(new Float32Array(this.j), 4)); return g;
  }
}

// o: { w: Frau, coat: Mantellänge (Höhe des Saums), skirt: Saumhöhe, sleeve: 0 lang | 1 kurz, shorts, hair: 'kurz'|'lang'|'schulter'|'zopf'|'glatze', hat: 'cap'|'hut'|'muetze', pack, bag, tie, big: Kopfgröße (Kind), fat }
function build(o, far) {
  const F = new Fig(far ? 5 : 10, far), w = !!o.w, B = 1 + (o.fat || 0), sh = w ? 0.146 : 0.168, hipW = (w ? 0.166 : 0.158) * B, H = o.big || 1;
  // Beine: Oberschenkel, Knie, Wade; dann Schuhe
  for (const s of [-1, 1]) {
    const x = s * 0.092, t = (o.loose ? 1.18 : w ? 0.94 : 1) * (1 + (o.fat || 0) * 0.5), lc = o.shorts || o.skirt ? SKIN : LEG, R = [];
    const ring = (y, dx, z, r, rz, w1, w2) => R.push([y, x + s * dx, z, r * t, rz * t, w1, w2]);
    if (o.shorts) { const S = []; for (const [y, r, w1, w2] of [[0.93, 0.094, 0.35, 0], [0.8, 0.093, 0.85, 0], [0.6, 0.088, 1, 0]]) S.push([y, x, 0, r * 1.02, r * 1.08, w1, w2]); F.loft(S.reverse(), { col: LEG, kind: 1, side: s, cap: [0, 0] }); }
    ring(0.075, 0, 0.012, 0.042, 0.05, 1, 1); if (!far) ring(0.2, 0, 0.012, 0.045, 0.05, 1, 1); ring(0.34, 0, 0.016, 0.056, 0.062, 1, 1); ring(0.46, 0, 0.002, 0.053, 0.058, 1, 0.85); if (!far) ring(0.52, 0, -0.004, 0.056, 0.062, 1, 0.25); ring(0.6, 0, -0.002, 0.063, 0.07, 1, 0); ring(0.8, -0.002, 0, 0.077, 0.09, 0.9, 0); ring(0.95, -0.02, 0, 0.066, 0.09, 0.25, 0);
    if (lc === LEG && !far) { R[0][3] *= 1.22; R[0][4] *= 1.25; R[1][3] *= 1.12; R[1][4] *= 1.12; }
    F.loft(R, { col: lc, kind: 1, side: s, cap: [0, 0], n: far ? 5 : 8 });
    const L = o.big ? 0.8 : 1; F.loft([[0.085, x, 0.055, 0.03, 0.042, 1, 1], [0.05, x, 0.052, 0.042, 0.05, 1, 1], [-0.04, x, 0.047, 0.042, 0.045, 1, 1], [-0.12 * L, x, 0.036, 0.047, 0.035, 1, 1], [-0.175 * L, x, 0.026, 0.032, 0.022, 1, 1]], { col: SHOE, kind: 1, side: s, axis: 'z', n: far ? 4 : 8, pw: 0.8, a0: far ? Math.PI / 4 : 0 });
  }
  // Rumpf: Becken bis Hals
  const hem = o.coat || o.skirt ? 0.9 : 0.86, T = [];
  if (!(o.skirt || o.coat)) F.loft([[0.805, 0, 0.002, 0.045, 0.06, 0, 0], [0.86, 0, 0.004, hipW * 0.88, 0.1 * B, 0, 0], [0.93, 0, 0.004, hipW, 0.112 * B, 0, 0], [1.02, 0, 0, hipW * 0.93, 0.105 * B, 0, 0]], { col: LEG, cap: [1, 0], pw: 0.9 });
  T.push([hem, 0, 0.004, hipW * 1.16, 0.136 * B, 0, 0], [0.97, 0, 0.003, hipW * 1.1, 0.13 * B, 0.1, 0]); if (!far) T.push([1.1, 0, -0.002, (w ? 0.135 : 0.156) * B, 0.108 * B, 0.35, 0]);
  T.push([1.22, 0, -0.004, (w ? 0.15 : 0.17) * B, (w ? 0.122 : 0.118) * B, 0.65, 0], [1.33, 0, w ? -0.012 : -0.002, sh * 1.02, w ? 0.122 : 0.116, 0.9, 0], [1.405, 0, 0.004, sh * 1.0, 0.094, 1, 0]); if (!far) T.push([1.445, 0, 0.008, sh * 0.8, 0.077, 1, 0], [1.474, 0, 0.009, sh * 0.5, 0.066, 1, 0]); T.push([1.494, 0, 0.008, 0.06, 0.058, 1, 0]);
  F.loft(T, { col: TOP, cap: [1, 1], pw: 0.86 });
  // Schoß: Mantel oder Rock
  if (o.coat || o.skirt) { const y1 = o.coat || o.skirt, wd = o.skirt ? 1.14 : 1.05, S = [[y1, 0, 0.004, hipW * wd * (o.skirt ? 1.2 : 1.12), 0.155 * wd * B, 1, 0], [(y1 + 0.95) / 2, 0, 0.004, hipW * wd * 1.08, 0.142 * wd * B, 0.55, 0], [0.95, 0, 0.004, hipW * 1.09, 0.127 * B, 0, 0]]; F.loft(S, { col: o.coat ? TOP : LEG, kind: 3, cap: [0, 0], n: far ? 6 : 12 }); }
  // Arme: Schulter, Ellbogen, Hand
  for (const s of [-1, 1]) {
    const x = s * (sh + 0.022), a = o.loose ? 1.12 : w ? 0.86 : 1, short = o.sleeve;
    const A = [[0.875, x + s * 0.012, -0.012, 0.031 * a, 0.034 * a, 1, 1], [1.0, x + s * 0.016, -0.004, 0.036 * a, 0.04 * a, 1, 1], [1.13, x + s * 0.014, 0.004, 0.04 * a, 0.045 * a, 1, 0.5], [1.26, x + s * 0.006, 0.003, 0.046 * a, 0.053 * a, 1, 0], [1.365, x - s * 0.004, 0.003, 0.05 * a, 0.06 * a, 0.9, 0], [1.42, x - s * 0.026, 0.004, 0.042 * a, 0.052, 0.55, 0], [1.446, x - s * 0.05, 0.006, 0.028, 0.036, 0.3, 0]];
    if (far) A.splice(1, 1); if (short) { F.loft(A.slice(0, far ? 3 : 4), { col: SKIN, kind: 2, side: s, cap: [0, 0], n: far ? 4 : 7 }); const S = A.slice(far ? 2 : 3).map(q => q.slice()); S[0] = [1.21, x + s * 0.008, 0.002, 0.055 * a, 0.062 * a, 1, 0]; F.loft(S, { col: TOP, kind: 2, side: s, cap: [0, 1], n: far ? 4 : 7 }); } else F.loft(A, { col: TOP, kind: 2, side: s, cap: [1, 1], n: far ? 4 : 7 });
    if (!far) F.loft([[0.765, x + s * 0.006, -0.03, 0.014, 0.022, 1, 1], [0.8, x + s * 0.008, -0.024, 0.02, 0.036, 1, 1], [0.845, x + s * 0.01, -0.018, 0.021, 0.036, 1, 1], [0.885, x + s * 0.012, -0.012, 0.022, 0.026, 1, 1]], { col: SKIN, kind: 2, side: s, n: 6 }); else F.loft([[0.78, x + s * 0.008, -0.024, 0.018, 0.03, 1, 1], [0.88, x + s * 0.012, -0.014, 0.022, 0.03, 1, 1]], { col: SKIN, kind: 2, side: s, n: 4 });
  }
  // Hals und Kopf
  const y0 = 1.49, hy = (y) => y0 + (y - y0) * H, hr = (r) => r * (w ? 0.95 : 1) * H;
  F.loft([[1.45, 0, 0.012, 0.055, 0.056, 0, 0], [1.55, 0, 0.004, 0.047, 0.05, 0, 0]], { col: SKIN, kind: 4, cap: [0, 0], n: far ? 5 : 8 });
  const face = far ? [[1.52, -0.022, 0.034, 0.045], [1.585, -0.012, 0.066, 0.083], [1.66, 0, 0.076, 0.095], [1.735, 0.006, 0.05, 0.064]] : [[1.516, -0.036, 0.022, 0.03], [1.535, -0.026, 0.042, 0.054], [1.57, -0.012, 0.061, 0.079], [1.61, -0.006, 0.07, 0.09], [1.655, 0, 0.074, 0.096], [1.7, 0.004, 0.068, 0.09], [1.735, 0.006, 0.048, 0.066], [1.752, 0.008, 0.02, 0.03]];
  F.loft(face.map(([y, z, a, b]) => [hy(y), 0, z * H, hr(a), hr(b), 0, 0]), { col: SKIN, kind: 4, n: far ? 6 : 12 });
  if (!far) {
    F.loft([[hy(1.585), 0, -0.098 * H, 0.013 * H, 0.012 * H], [hy(1.6), 0, -0.1 * H, 0.012 * H, 0.013 * H], [hy(1.64), 0, -0.09 * H, 0.007 * H, 0.008 * H]], { col: SKIN, kind: 4, n: 5 });
    for (const s of [-1, 1]) { const zf = -0.0885 * H; F.quad(s * 0.029 * H, hy(1.638), zf - 0.0012, 0.021 * H, 0.01 * H, WHITE, 4); F.quad(s * 0.028 * H, hy(1.638), zf - 0.0022, 0.01 * H, 0.0105 * H, DARK, 4); F.quad(s * 0.029 * H, hy(1.656), zf - 0.0012, 0.027 * H, 0.0055 * H, HAIR, 4); F.loft([[hy(1.6), s * 0.071 * H, 0.006, 0.008, 0.012], [hy(1.645), s * 0.076 * H, 0.008, 0.009, 0.018]], { col: SKIN, kind: 4, n: 5 }); }
    F.quad(0, hy(1.557), -0.0885 * H, 0.036 * H, 0.0065 * H, o.lips ? ACC : DARK, 4);
  }
  // Haare
  const cap = (lo, back, f = 1.07) => { const R = []; for (const [y, z, a, b] of far ? [[1.64, 0.022, 0.078, 0.086], [1.71, 0.012, 0.074, 0.092], [1.762, 0.01, 0.036, 0.048]] : [[lo, back, 0.07, 0.068], [1.62, 0.03, 0.077, 0.078], [1.665, 0.018, 0.08, 0.09], [1.71, 0.008, 0.074, 0.096], [1.745, 0.008, 0.054, 0.072], [1.768, 0.01, 0.022, 0.032]]) R.push([hy(y), 0, z * H, hr(a) * f, hr(b) * f, 0, 0]); F.loft(R, { col: HAIR, kind: 4, n: far ? 6 : 12 }); };
  if (o.hair === 'kurz') cap(1.575, 0.042, 1.02); else if (o.hair === 'lang') { cap(1.59, 0.036); F.loft([[1.33, 0, 0.1, 0.085, 0.022, 0.5, 0], [1.44, 0, 0.088, 0.092, 0.034, 0.4, 0], [1.54, 0, 0.066, 0.084, 0.048, 0, 0], [1.66, 0, 0.034, 0.078, 0.07, 0, 0]].map(r => [hy(r[0]), r[1], r[2] * H, r[3] * H, r[4] * H, 0, 0]), { col: HAIR, kind: 4, n: far ? 5 : 10 }); }
  else if (o.hair === 'schulter') { cap(1.6, 0.034); F.loft([[1.475, 0, 0.044, 0.088, 0.056], [1.56, 0, 0.034, 0.092, 0.07], [1.67, 0, 0.024, 0.082, 0.082]].map(r => [hy(r[0]), r[1], r[2] * H, r[3] * H, r[4] * H, 0, 0]), { col: HAIR, kind: 4, n: far ? 5 : 10 }); }
  else if (o.hair === 'zopf') { cap(1.585, 0.038, 1.03); F.loft([[1.42, 0, 0.128, 0.016, 0.014], [1.54, 0, 0.135, 0.03, 0.026], [1.66, 0, 0.105, 0.024, 0.026]].map(r => [hy(r[0]), r[1], r[2] * H, r[3] * H, r[4] * H, 0, 0]), { col: HAIR, kind: 4, n: far ? 4 : 7 }); }
  if (o.beard && !far) F.loft([[1.508, 0, -0.04, 0.026, 0.034], [1.545, 0, -0.022, 0.058, 0.071], [1.583, 0, -0.004, 0.069, 0.08]].map(r => [hy(r[0]), 0, r[2] * H, r[3] * H, r[4] * H, 0, 0]), { col: HAIR, kind: 4, n: 10 });
  if (o.hat === 'cap') { F.loft([[1.672, 0, 0.01, 0.084, 0.102], [1.73, 0, 0.01, 0.08, 0.096], [1.775, 0, 0.01, 0.046, 0.058]].map(r => [hy(r[0]), 0, r[2], r[3] * H, r[4] * H, 0, 0]), { col: ACC, kind: 4, n: far ? 6 : 12 }); if (!far) F.loft([[hy(1.675), 0, -0.13 * H, 0.062 * H, 0.055 * H], [hy(1.682), 0, -0.13 * H, 0.062 * H, 0.055 * H]], { col: ACC, kind: 4, n: 10 }); }
  if (o.hat === 'muetze') F.loft([[1.655, 0, 0.012, 0.085, 0.103], [1.69, 0, 0.012, 0.086, 0.104], [1.75, 0, 0.014, 0.07, 0.086], [1.8, 0, 0.018, 0.03, 0.036]].map(r => [hy(r[0]), 0, r[2], r[3] * H, r[4] * H, 0, 0]), { col: ACC, kind: 4, n: far ? 6 : 12 });
  if (o.hat === 'hut') { F.loft([[1.692, 0, 0.004, 0.135, 0.15], [1.7, 0, 0.004, 0.135, 0.15]].map(r => [r[0], 0, r[2], r[3], r[4], 0, 0]), { col: ACC, kind: 4, n: far ? 6 : 14 }); F.loft([[1.698, 0, 0.004, 0.084, 0.1], [1.765, 0, 0.004, 0.078, 0.092], [1.8, 0, 0.004, 0.064, 0.076]].map(r => [r[0], 0, r[2], r[3], r[4], 0, 0]), { col: ACC, kind: 4, n: far ? 6 : 12 }); }
  // Kleidung und Gepäck
  if (o.scarf) F.loft([[1.44, 0, 0.004, 0.092, 0.088, 1, 0], [1.485, 0, 0, 0.083, 0.082, 1, 0], [1.52, 0, 0.002, 0.066, 0.068, 1, 0]], { col: ACC, cap: [1, 1], n: far ? 5 : 10 });
  if (o.hood && !far) F.loft([[1.4, 0, 0.085, 0.09, 0.034, 1, 0], [1.46, 0, 0.075, 0.1, 0.052, 1, 0], [1.51, 0, 0.055, 0.078, 0.05, 1, 0]], { col: TOP, n: 10 });
  if (o.tie && !far) { F.quad(0, 1.36, -0.1165, 0.075, 0.2, WHITE, 0, 0.9, -0.012); F.quad(0, 1.335, -0.1225, 0.028, 0.2, ACC, 0, 0.9, -0.01); }
  if (o.pack) F.loft([[1.06, 0, 0.17, 0.115, 0.06, 0.7, 0], [1.12, 0, 0.18, 0.14, 0.078, 0.7, 0], [1.34, 0, 0.17, 0.132, 0.07, 0.8, 0], [1.43, 0, 0.145, 0.095, 0.045, 0.9, 0]], { col: ACC, n: far ? 5 : 10, pw: 0.75 });
  if (o.bag) { const s = o.bag > 0 ? 1 : -1, x = s * (sh + 0.05); F.loft([[0.42, x, -0.02, 0.04, 0.15, 1, 1], [0.44, x, -0.02, 0.055, 0.17, 1, 1], [0.66, x, -0.02, 0.045, 0.15, 1, 1], [0.7, x, -0.02, 0.02, 0.13, 1, 1]], { col: ACC, kind: 2, side: s, n: far ? 4 : 8, pw: 0.6 }); if (!far) F.loft([[0.69, x, -0.02, 0.008, 0.05, 1, 1], [0.8, x, -0.02, 0.008, 0.03, 1, 1]], { col: ACC, kind: 2, side: s, n: 5 }); }
  return F.out();
}

// Figuren: s = Jahreszeit (0 immer, 1 warm, 2 kalt), w = Häufigkeit, h = Körpergröße (von, bis), v = Gehtempo
export const FIGS = {
  mann: { o: { hair: 'kurz' }, w: 1.2, s: 0, h: [1.7, 1.92], v: 1.4 },
  jacke: { o: { hair: 'kurz', loose: 1, beard: 1, hood: 1 }, w: 1, s: 0, h: [1.7, 1.9], v: 1.38 },
  anzug: { o: { hair: 'kurz', tie: 1, bag: 1 }, w: 0.5, s: 0, h: [1.72, 1.92], v: 1.5, work: 1 },
  jung: { o: { hair: 'kurz', loose: 1, hood: 1, hat: 'cap', pack: 1 }, w: 0.9, s: 0, h: [1.66, 1.88], v: 1.45 },
  tshirt: { o: { hair: 'kurz', sleeve: 1, shorts: 1 }, w: 1.1, s: 1, h: [1.7, 1.92], v: 1.35 },
  opa: { o: { hair: 'kurz', hat: 'hut', coat: 0.66, fat: 0.1 }, w: 0.45, s: 0, h: [1.66, 1.78], v: 0.95, old: 1 },
  frau: { o: { w: 1, hair: 'lang', lips: 1 }, w: 1.2, s: 0, h: [1.58, 1.76], v: 1.36 },
  zopf: { o: { w: 1, hair: 'zopf', lips: 1, pack: 1 }, w: 0.8, s: 0, h: [1.58, 1.76], v: 1.42 },
  mantel: { o: { w: 1, hair: 'schulter', coat: 0.5, scarf: 1, lips: 1, bag: -1 }, w: 1, s: 2, h: [1.58, 1.76], v: 1.34 },
  kleid: { o: { w: 1, hair: 'schulter', skirt: 0.52, sleeve: 1, lips: 1, bag: 1 }, w: 1, s: 1, h: [1.58, 1.76], v: 1.25 },
  oma: { o: { w: 1, hair: 'schulter', skirt: 0.42, bag: 1, fat: 0.12 }, w: 0.45, s: 0, h: [1.52, 1.66], v: 0.9, old: 1 },
  winter: { o: { hair: 'kurz', hat: 'muetze', scarf: 1, loose: 1, coat: 0.74 }, w: 1, s: 2, h: [1.66, 1.88], v: 1.38 },
  kind: { o: { hair: 'kurz', big: 1.22, loose: 1, pack: 1 }, w: 0.4, s: 0, h: [1.15, 1.45], v: 1.2, kid: 1 },
  maedchen: { o: { w: 1, hair: 'zopf', big: 1.22, loose: 1, pack: 1 }, w: 0.4, s: 0, h: [1.15, 1.45], v: 1.2, kid: 1 },
};
export const FIG_NAMES = Object.keys(FIGS);
const cache = new Map();
export function figure(name, far) { const k = name + (far ? 1 : 0); let g = cache.get(k); if (!g) { g = build(FIGS[name].o, far); cache.set(k, g); } return g; }

// Regenschirm: Dach aus acht Feldern, Stock; hängt an der rechten Hand (Pose 2)
export function umbrella() {
  const F = new Fig(8, false); F.loft([[0, 0, 0, 0.5, 0.5], [0.09, 0, 0, 0.42, 0.42], [0.17, 0, 0, 0.27, 0.27], [0.21, 0, 0, 0.02, 0.02]], { col: ACC, cap: [0, 1], n: 8 }); F.loft([[-0.78, 0, 0, 0.007, 0.007], [0.26, 0, 0, 0.006, 0.006]], { col: DARK, n: 4 }); return F.out();
}

// ---------------------------------------------------------------- Gang im Shader
// iAn: Schrittphase, Schrittweite (rad), Haltung (0 frei, 1 Handy, 2 Schirm, 3 erschrocken, 4 Hände in den Taschen, 5 Tasche), Kopfdrehung
const HEAD = `attribute vec4 aJ, iAn;
void pRx(inout vec3 p, inout vec3 n, float y, float z, float a) { float c = cos(a), s = sin(a), py = p.y - y, pz = p.z - z; p.y = y + py * c - pz * s; p.z = z + py * s + pz * c; n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); }
void pRy(inout vec3 p, inout vec3 n, float a) { float c = cos(a), s = sin(a); p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s); n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s); }
float pWave(float q) { return 0.9 * sin(q) - 0.1 * sin(3.0 * q); }
void pedMove(inout vec3 p, inout vec3 n) {
  float ph = iAn.x, A = iAn.y, k = aJ.x, sd = aJ.y, q = ph + (sd < 0.0 ? 3.14159265 : 0.0), w = pWave(q), P = floor(iAn.z + 0.5), tw = 0.17 * A * sin(ph);
  if (k > 0.5 && k < 1.5) { float fl = max(0.0, cos(q)); pRx(p, n, 0.5, 0.0, -(0.03 + A * 1.9 * fl * sqrt(fl)) * aJ.w); pRx(p, n, 0.92, 0.0, (A * w + A * 0.12) * aJ.z); }
  else if (k > 1.5 && k < 2.5) {
    float sh = -0.72 * A * w + 0.03, el = 0.16 + A * (0.45 + 0.4 * max(0.0, -w));
    if (P > 0.5 && P < 1.5 && sd > 0.0) { sh = 0.55; el = 1.65; } else if (P > 1.5 && P < 2.5 && sd > 0.0) { sh = 0.42; el = 1.75; } else if (P > 2.5 && P < 3.5) { sh = 2.3; el = 0.7; } else if (P > 3.5 && P < 4.5) { sh = -0.3 + 0.1 * A * w; el = 0.75; } else if (P > 4.5) { sh *= 0.45; el = 0.1; }
    pRx(p, n, 1.13, 0.0, el * aJ.w); pRx(p, n, 1.41, 0.0, sh * aJ.z); pRy(p, n, tw);
  }
  else if (k > 2.5 && k < 3.5) pRx(p, n, 0.95, 0.0, A * 0.95 * aJ.z * clamp(p.x / 0.1, -1.0, 1.0) * pWave(ph));
  else if (k > 3.5) { if (P > 0.5 && P < 1.5) pRx(p, n, 1.5, 0.02, -0.38); pRy(p, n, iAn.w); }
  else pRy(p, n, tw * aJ.z);
  p.y -= 0.86 * (1.0 - cos(A * pWave(ph)));
}
`;
const COL = `attribute float aC; attribute vec4 iCa; attribute vec2 iCb; varying vec3 vPed;
vec3 pUn(float f) { return vec3(floor(f / 65536.0), floor(mod(f, 65536.0) / 256.0), mod(f, 256.0)) / 255.0; }
`;
export function pedMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = HEAD + COL + sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normal, pPos = position; pedMove(pPos, objectNormal);\n  vPed = pow(aC < 0.5 ? pUn(iCa.x) : aC < 1.5 ? pUn(iCa.y) : aC < 2.5 ? pUn(iCa.z) : aC < 3.5 ? pUn(iCa.w) : aC < 4.5 ? pUn(iCb.x) : aC < 5.5 ? pUn(iCb.y) : aC < 6.5 ? vec3(0.09, 0.08, 0.08) : vec3(0.92), vec3(2.2));').replace('#include <begin_vertex>', 'vec3 transformed = pPos;');
    sh.fragmentShader = 'varying vec3 vPed;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = vPed;');
  };
  m.customProgramCacheKey = () => 'ped'; return m;
}
export function pedDepth() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => { sh.vertexShader = HEAD + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position, pN = vec3(0.0, 1.0, 0.0); pedMove(transformed, pN);'); };
  m.customProgramCacheKey = () => 'pedd'; return m;
}
// Schirm: folgt nur der Farbe
export function umbrellaMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { sh.vertexShader = 'attribute float aC; attribute float iU; varying vec3 vPed;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vPed = aC > 5.5 ? vec3(0.02) : pow(vec3(floor(iU / 65536.0), floor(mod(iU, 65536.0) / 256.0), mod(iU, 256.0)) / 255.0, vec3(2.2));'); sh.fragmentShader = 'varying vec3 vPed;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = vPed;'); };
  m.customProgramCacheKey = () => 'pedu'; return m;
}
