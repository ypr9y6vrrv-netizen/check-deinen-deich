// Flugzeugmuster in Originalgröße: Maße aus den veröffentlichten Datenblättern der Hersteller. s = Meter ab Nasenspitze nach hinten, y = Höhe über
// dem Vorfeld, x = Abstand von der Mittelachse. Jede Form entsteht aus wenigen Schnitten: Rumpf als Schlauch, Flügel und Leitwerke aus Profilen.
import { Bau, A, FAHRWERK, DREHT } from './bau.js';

// Rumpfbug: [s/H, oben, unten, halbe Breite] (Höhen in Rumpfhöhen ab Rumpfmitte, Breite in Rumpfbreiten)
const BUG = {
  airbus: [[0, -0.13, -0.13, 0], [0.012, -0.075, -0.185, 0.055], [0.05, -0.005, -0.25, 0.13], [0.13, 0.065, -0.32, 0.215], [0.26, 0.13, -0.385, 0.3], [0.42, 0.185, -0.432, 0.37], [0.53, 0.235, -0.455, 0.405], [0.66, 0.335, -0.472, 0.435], [0.8, 0.415, -0.485, 0.458], [1, 0.462, -0.494, 0.478], [1.3, 0.492, -0.5, 0.494], [1.65, 0.5, -0.5, 0.5]],
  boeing: [[0, -0.15, -0.15, 0], [0.012, -0.105, -0.195, 0.045], [0.06, -0.03, -0.265, 0.12], [0.16, 0.04, -0.335, 0.205], [0.32, 0.105, -0.395, 0.295], [0.52, 0.16, -0.442, 0.37], [0.66, 0.215, -0.463, 0.405], [0.8, 0.325, -0.478, 0.435], [0.95, 0.41, -0.488, 0.457], [1.2, 0.465, -0.497, 0.48], [1.55, 0.494, -0.5, 0.495], [1.95, 0.5, -0.5, 0.5]],
  glatt: [[0, -0.14, -0.14, 0], [0.01, -0.085, -0.195, 0.055], [0.05, -0.005, -0.265, 0.14], [0.14, 0.09, -0.34, 0.235], [0.28, 0.185, -0.4, 0.32], [0.45, 0.275, -0.445, 0.385], [0.62, 0.345, -0.468, 0.425], [0.82, 0.405, -0.484, 0.455], [1.05, 0.452, -0.494, 0.477], [1.4, 0.488, -0.5, 0.493], [1.8, 0.5, -0.5, 0.5]],
  gross: [[0, -0.2, -0.2, 0], [0.008, -0.145, -0.255, 0.055], [0.04, -0.065, -0.32, 0.14], [0.11, 0.02, -0.385, 0.235], [0.22, 0.09, -0.435, 0.325], [0.32, 0.135, -0.46, 0.38], [0.4, 0.195, -0.472, 0.41], [0.52, 0.285, -0.483, 0.44], [0.7, 0.375, -0.492, 0.467], [0.95, 0.448, -0.498, 0.487], [1.25, 0.488, -0.5, 0.497], [1.6, 0.5, -0.5, 0.5]],
  jumbo: [[0, -0.2, -0.2, 0], [0.008, -0.15, -0.25, 0.055], [0.04, -0.075, -0.315, 0.15], [0.12, 0.03, -0.375, 0.255], [0.25, 0.13, -0.41, 0.345], [0.4, 0.21, -0.417, 0.41], [0.55, 0.275, -0.417, 0.45], [0.66, 0.33, -0.417, 0.468], [0.78, 0.44, -0.417, 0.48], [0.92, 0.525, -0.417, 0.49], [1.1, 0.568, -0.417, 0.497], [1.4, 0.583, -0.417, 0.5]],
  spitz: [[0, -0.16, -0.16, 0], [0.02, -0.105, -0.215, 0.05], [0.1, -0.03, -0.29, 0.13], [0.3, 0.05, -0.375, 0.24], [0.55, 0.115, -0.43, 0.33], [0.78, 0.175, -0.46, 0.39], [0.98, 0.3, -0.476, 0.43], [1.2, 0.41, -0.488, 0.462], [1.5, 0.475, -0.497, 0.485], [1.95, 0.5, -0.5, 0.5]],
};
// Rumpfheck: [t (0 Ende des geraden Rumpfs … 1 Heckspitze), oben, unten, halbe Breite]
const HECK = {
  normal: [[0, 0.5, -0.5, 0.5], [0.14, 0.5, -0.468, 0.498], [0.3, 0.496, -0.372, 0.478], [0.5, 0.475, -0.205, 0.41], [0.7, 0.44, -0.02, 0.3], [0.86, 0.4, 0.13, 0.185], [0.96, 0.366, 0.225, 0.095], [1, 0.345, 0.265, 0.05]],
  klinge: [[0, 0.5, -0.5, 0.5], [0.14, 0.5, -0.462, 0.497], [0.3, 0.497, -0.35, 0.468], [0.5, 0.482, -0.17, 0.385], [0.7, 0.46, 0.0, 0.25], [0.86, 0.44, 0.13, 0.125], [0.96, 0.425, 0.21, 0.05], [1, 0.415, 0.245, 0.025]],
  jumbo: [[0, 0.417, -0.417, 0.5], [0.15, 0.417, -0.385, 0.497], [0.32, 0.41, -0.29, 0.47], [0.52, 0.385, -0.13, 0.395], [0.72, 0.345, 0.03, 0.275], [0.87, 0.31, 0.145, 0.165], [0.96, 0.28, 0.21, 0.09], [1, 0.265, 0.235, 0.045]],
  jet: [[0, 0.5, -0.5, 0.5], [0.2, 0.5, -0.45, 0.495], [0.4, 0.49, -0.32, 0.45], [0.6, 0.46, -0.13, 0.36], [0.8, 0.41, 0.06, 0.22], [0.94, 0.36, 0.19, 0.1], [1, 0.33, 0.25, 0.05]],
};
// Glatte Kurve durch die Stützstellen (ohne Überschwinger)
function kurve(T, k) {
  const n = T.length, m = []; for (let i = 0; i < n; i++) { const a = i ? (T[i][k] - T[i - 1][k]) / (T[i][0] - T[i - 1][0]) : null, b = i + 1 < n ? (T[i + 1][k] - T[i][k]) / (T[i + 1][0] - T[i][0]) : null; m.push(a === null ? b * 1.4 : b === null ? a * 0.6 : a * b <= 0 ? 0 : 2 * a * b / (a + b)); }
  return (s) => { if (s <= T[0][0]) return T[0][k]; let i = 0; while (i + 2 < n && T[i + 1][0] < s) i++; const h = T[i + 1][0] - T[i][0], t = Math.min(1, (s - T[i][0]) / h), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * T[i][k] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * T[i + 1][k] + (t3 - t2) * h * m[i + 1]; };
}

export class Rumpf {
  constructor(o) {
    this.o = o; if (o.tab) { this.tab = [1, 2, 3].map(k => kurve(o.tab, k)); return; } const B = BUG[o.bug], H = HECK[o.heck || 'normal']; this.b = [1, 2, 3].map(k => kurve(B, k)); this.h = [1, 2, 3].map(k => kurve(H, k)); this.bl = B[B.length - 1][0] * o.H; this.hs = o.L - o.hl; this.B = B; this.T = H;
  }
  // Schnitt bei s: [oben, unten, halbe Breite] in Metern über Boden
  schnitt(s) {
    const o = this.o; if (this.tab) return this.tab.map(f => f(s)); let q = s < this.hs ? this.b.map(f => f(s / o.H)) : null; if (!q || s > this.hs) q = this.h.map(f => f((s - this.hs) / o.hl)); let t = o.mitte + q[0] * o.H, u = o.mitte + q[1] * o.H, w = q[2] * o.W;
    if (o.form) [t, u, w] = o.form(s, t, u, w); return [t, u, w];
  }
  // Punkt auf der Außenhaut: g = Winkel ab Unterseite (0 … π oben), e = Seite (1 rechts, −1 links), ab: Abstand nach außen
  punkt(s, g, e = 1, ab = 0) {
    const [t, u, w] = this.schnitt(s), m = this.o.gurt ? u + (t - u) * this.o.gurt : (t + u) / 2, E = o => { const k = this.o.eck; return k ? Math.sign(o) * Math.pow(Math.abs(o), k) : o; }, si = E(Math.sin(g)), c = E(Math.cos(g)), hoch = c < 0 ? t - m : m - u, x = w * si, y = m - hoch * c; if (!ab) return [e * x, y, s];
    const nx = si * hoch, ny = -c * w, l = Math.hypot(nx, ny) || 1, [t1, u1, w1] = this.schnitt(s + 0.05), m1 = this.o.gurt ? u1 + (t1 - u1) * this.o.gurt : (t1 + u1) / 2, r = ((w1 * si - x) * nx + (m1 - (c < 0 ? t1 - m1 : m1 - u1) * c - y) * ny) / l / 0.05, q = Math.hypot(1, r); return [e * (x + nx / l * ab / q), y + ny / l * ab / q, s - r / q * ab];
  }
  // Winkel, bei dem die Außenhaut bei s die Höhe y hat
  winkel(s, y) { const [t, u] = this.schnitt(s), m = this.o.gurt ? u + (t - u) * this.o.gurt : (t + u) / 2, h = y > m ? t - m : m - u; const c = Math.max(-1, Math.min(1, -(y - m) / (h || 1))); return Math.acos(this.o.eck ? Math.sign(c) * Math.pow(Math.abs(c), 1 / this.o.eck) : c); }
}

// Profil: Punkte einmal herum (Hinterkante oben → Nase → Hinterkante unten): [Tiefe 0…1, Dicke −1…1]
const TIEFE = { 0: [1, 0.82, 0.62, 0.42, 0.24, 0.12, 0.045, 0.01, 0], 1: [1, 0.7, 0.35, 0.1, 0], 2: [1, 0.35, 0] };
const dicke = (c) => 5 * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c * c * c - 0.1036 * c * c * c * c);
function profil(f) { const T = TIEFE[f], o = T.map(c => [c, dicke(c), 1]), u = T.slice(0, -1).reverse().map(c => [c, -dicke(c), -1]); return [...o, ...u]; }

// Tragfläche aus Schnitten [x, y, s (Vorderkante), Tiefe, Dicke, Neigung°, Wölbung]; Neigung 0 = liegend, 90 = senkrecht (Spitze nach oben)
export function flaeche(b, S, f, art, { sym = false, offen = true } = {}) {
  const pr = profil(f), R = [], inn = []; let weg = 0; for (let i = 0; i < S.length; i++) {
    const [x, y, s, c, d, w = 0, k = 0] = S[i], a = w * Math.PI / 180, nx = -Math.sin(a), ny = Math.cos(a); if (i) weg += Math.hypot(x - S[i - 1][0], y - S[i - 1][1]);
    R.push(pr.map(([t, h, o]) => { const q = (h * d + (sym ? 0 : k * 4 * t * (1 - t))) * c; return [x + nx * q, y + ny * q, s + t * c, t, weg, o, c]; })); inn.push([x, y, s + c * 0.4]);
  }
  b.set(b.col, art); b.netz(R, { zu: false, innen: inn }); const e = R[R.length - 1], [p, q] = [S[S.length - 2], S[S.length - 1]]; if (offen) { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; b.deckel(e, dx / l, dy / l, 0); }
}
const lerp = (a, b, t) => a + (b - a) * t;

// ------------------------------------------------------------------ Muster
// fl: Flügelschnitte (rechts), hl/sl: Höhen- und Seitenleitwerk, tw: Triebwerke [x, y, s vorn, Radius, Länge], bug/haupt: Fahrwerk
export const MUSTER = {
  a320: {
    name: 'Airbus A320neo', L: 37.57, spann: 35.8, hoehe: 11.76, W: 3.95, H: 4.14, mitte: 3.98, bug: 'airbus', heckl: 13.4,
    fenster: { y: 4.5, von: 6.1, bis: 29.6, pitch: 0.533 }, tueren: [[4.95, 3.5, 0.85, 1.85], [30.6, 3.5, 0.85, 1.85], [15.1, 3.95, 0.55, 1.05], [16.05, 3.95, 0.55, 1.05]],
    fl: [[1.2, 2.62, 11.75, 6.95, 0.15, 0, 0.012], [1.98, 2.68, 12.15, 6.1, 0.145, 0, 0.014], [6.4, 3.02, 14.45, 3.85, 0.118, 0, 0.014], [11.5, 3.42, 17.1, 2.75, 0.11, 0, 0.012], [16.6, 3.86, 19.75, 1.66, 0.108, 0, 0.01]],
    spitze: [[17.2, 4.0, 20.1, 1.5, 0.1, 28], [17.62, 4.4, 20.55, 1.25, 0.09, 66], [17.82, 5.3, 21.35, 0.88, 0.08, 78], [17.9, 6.3, 22.2, 0.5, 0.08, 80]],
    hoehenl: [[0.55, 5.05, 31.35, 4.1, 0.1], [6.22, 5.68, 34.95, 1.35, 0.09]], seitenl: [[5.75, 28.3, 7.6, 0.08], [6.35, 29.7, 6.1, 0.105], [11.76, 34.35, 1.95, 0.095]],
    tw: [[5.75, 1.82, 10.7, 1.3, 4.5]], buggear: [5.07, 0.39, 2], haupt: [[3.8, 17.71, 0.585, 1, 3.05]], klappen: [4.1, 7.6, 11.4], farbeTw: 1,
  },
  b738: {
    name: 'Boeing 737-800', L: 39.47, spann: 35.79, hoehe: 12.55, W: 3.76, H: 4.01, mitte: 3.3, bug: 'boeing', heckl: 13.6,
    fenster: { y: 3.86, von: 6, bis: 31.4, pitch: 0.508 }, tueren: [[4.7, 2.85, 0.86, 1.83], [32.7, 2.95, 0.76, 1.78], [16.7, 3.3, 0.55, 1], [17.7, 3.3, 0.55, 1]],
    fl: [[1.2, 2.05, 12.6, 8.6, 0.15, 0, 0.012], [1.88, 2.1, 13.35, 7.5, 0.142, 0, 0.014], [5.7, 2.5, 15.85, 4.4, 0.12, 0, 0.014], [11.4, 3.1, 18.95, 2.95, 0.11, 0, 0.012], [16.5, 3.62, 21.7, 1.7, 0.108, 0, 0.01]],
    spitze: [[17.1, 3.8, 22.05, 1.5, 0.1, 30], [17.5, 4.25, 22.55, 1.2, 0.09, 65], [17.75, 5.2, 23.35, 0.85, 0.08, 78], [17.9, 6.15, 24.25, 0.5, 0.08, 80]],
    hoehenl: [[0.5, 4.75, 33.3, 4.3, 0.1], [7.17, 5.6, 37.35, 1.35, 0.09]], seitenl: [[5.25, 24.9, 11.4, 0.025], [5.75, 29.4, 6.9, 0.08], [6.2, 30.6, 5.95, 0.105], [12.55, 36.05, 2.05, 0.095]],
    tw: [[4.83, 1.55, 12.35, 1.06, 4.5, 0.86]], buggear: [4, 0.345, 2], haupt: [[2.86, 19.6, 0.565, 1, 2.5]], klappen: [3.4, 7.2, 10.6],
  },
  a350: {
    name: 'Airbus A350-900', L: 66.8, spann: 64.75, hoehe: 17.05, W: 5.96, H: 6.09, mitte: 5.55, bug: 'glatt', heckl: 21.5, maske: 1,
    fenster: { y: 6.25, von: 8.3, bis: 54.5, pitch: 0.635, b: 0.14, h: 0.205 }, tueren: [[6.6, 4.95, 1.07, 1.95], [17.6, 4.95, 1.07, 1.95], [39.2, 4.95, 1.07, 1.95], [55.8, 5, 1.07, 1.95]],
    fl: [[1.8, 3.75, 19.7, 15.8, 0.145, 0, 0.012], [2.98, 3.85, 20.9, 13.4, 0.14, 0, 0.014], [6.9, 4.2, 23.75, 10.1, 0.125, 0, 0.014], [11.2, 4.65, 26.85, 7.55, 0.112, 0, 0.013], [20, 5.75, 33.05, 4.85, 0.105, 0, 0.012], [27.6, 6.95, 38.45, 2.95, 0.1, 0, 0.01]],
    spitze: [[29.6, 7.4, 40.2, 2.35, 0.095, 18], [31, 8, 41.7, 1.85, 0.09, 40], [31.9, 8.8, 42.95, 1.35, 0.085, 60], [32.37, 9.8, 44.2, 0.75, 0.08, 72]],
    hoehenl: [[0.7, 7.3, 56.1, 7.6, 0.1], [9.35, 8.2, 62.15, 2.4, 0.09]], seitenl: [[8.2, 50.3, 11.3, 0.07], [9, 52.2, 9.5, 0.1], [17.05, 59.35, 3.3, 0.09]],
    tw: [[10.5, 2.75, 20.6, 1.95, 6.7]], buggear: [4.9, 0.53, 2], haupt: [[5.3, 33.5, 0.7, 2, 4.2]], klappen: [6.4, 12.5, 19],
  },
  b77w: {
    name: 'Boeing 777-300ER', L: 73.9, spann: 64.8, hoehe: 18.5, W: 6.2, H: 6.2, mitte: 5.7, bug: 'boeing', heck: 'klinge', heckl: 22.5,
    fenster: { y: 6.4, von: 8.6, bis: 61.5, pitch: 0.533 }, tueren: [[6.9, 5.1, 1.07, 1.9], [17.8, 5.1, 1.07, 1.9], [30.3, 5.1, 1.07, 1.9], [45.3, 5.1, 1.07, 1.9], [62.8, 5.2, 1.07, 1.9]],
    fl: [[1.9, 3.6, 22.9, 16.1, 0.145, 0, 0.012], [3.1, 3.7, 24, 13.9, 0.14, 0, 0.014], [6.6, 4.1, 26.5, 10.9, 0.125, 0, 0.014], [10.5, 4.6, 29.25, 8.45, 0.112, 0, 0.013], [20, 5.9, 35.9, 5.15, 0.105, 0, 0.012], [29, 7.2, 42.2, 2.75, 0.1, 0, 0.01]],
    spitze: [[30.2, 7.4, 43.55, 2.1, 0.095, 6], [31.4, 7.62, 45.2, 1.35, 0.09, 8], [32.4, 7.85, 46.8, 0.45, 0.085, 8]],
    hoehenl: [[0.6, 7.2, 62.6, 8.2, 0.1], [10.75, 8.35, 69.9, 2.5, 0.09]], seitenl: [[8.4, 57.2, 11.6, 0.06], [9.1, 58.9, 9.9, 0.1], [18.5, 67.3, 3.7, 0.09]],
    tw: [[9.6, 3, 23.6, 2.02, 7.3]], buggear: [5.9, 0.54, 2], haupt: [[5.49, 37.1, 0.66, 3, 4.1]], klappen: [5.9, 12.4, 19],
  },
  b748: {
    name: 'Boeing 747-8', L: 76.3, spann: 68.4, hoehe: 19.4, W: 6.5, H: 7.85, mitte: 5.45, bug: 'jumbo', heck: 'jumbo', heckl: 23.5, gurt: 0.415,
    form: (s, t, u, w) => { const f = s < 27.5 ? 1 : s > 36.5 ? 0 : 1 - (s - 27.5) / 9, g = f * f * (3 - 2 * f); return [s < 53 ? lerp(5.45 + 0.417 * 7.85, t, g) : t, u, w]; },
    fenster: { y: 6.05, von: 6.5, bis: 63, pitch: 0.508 }, fenster2: { dy: 2.55, von: 9.6, bis: 29 }, tueren: [[8.6, 4.85, 1.07, 1.93], [19.9, 4.85, 1.07, 1.93], [31, 4.85, 1.07, 1.93], [48.5, 4.85, 1.07, 1.93], [62.2, 5, 1.07, 1.93]],
    fl: [[2, 3.35, 20.3, 17.2, 0.14, 0, 0.012], [3.25, 3.5, 21.6, 15.2, 0.135, 0, 0.014], [7.5, 4.1, 25.35, 11.9, 0.12, 0, 0.014], [12.3, 4.75, 29.6, 8.75, 0.11, 0, 0.013], [21, 6, 37.25, 6, 0.105, 0, 0.012], [30.8, 7.4, 45.9, 3.5, 0.1, 0, 0.01]],
    spitze: [[32, 7.6, 47.3, 2.7, 0.095, 5], [33.2, 7.8, 49, 1.75, 0.09, 6], [34.2, 7.98, 50.7, 0.6, 0.085, 6]],
    hoehenl: [[0.6, 6.95, 62.6, 9.9, 0.1], [11.08, 8.3, 71.3, 2.7, 0.09]], seitenl: [[8.2, 55.7, 14.2, 0.06], [8.9, 57.6, 12.2, 0.1], [19.4, 68.2, 4.1, 0.09]],
    tw: [[11.7, 2.35, 24.6, 1.62, 6], [20.8, 2.9, 32.9, 1.62, 6]], buggear: [7.7, 0.64, 2], haupt: [[5.5, 34.6, 0.64, 2, 3.8], [1.9, 37.9, 0.64, 2, 2.6]], klappen: [6.6, 14.4, 19.2],
  },
  a388: {
    name: 'Airbus A380-800', L: 72.72, spann: 79.75, hoehe: 24.09, W: 7.14, H: 8.41, mitte: 6.55, bug: 'gross', heckl: 25.5, gurt: 0.42,
    fenster: { y: 6.35, von: 8, bis: 59, pitch: 0.533 }, fenster2: { dy: 2.75, von: 8.8, bis: 55.5 }, tueren: [[6.7, 5.15, 1.07, 1.93], [16.7, 5.15, 1.07, 1.93], [36.5, 5.15, 1.07, 1.93], [47.8, 5.15, 1.07, 1.93], [57.8, 5.3, 1.07, 1.93], [12.2, 7.95, 1.07, 1.8], [31, 7.95, 1.07, 1.8], [48.8, 7.95, 1.07, 1.8]],
    fl: [[2.1, 3.75, 16.9, 20.3, 0.14, 0, 0.012], [3.55, 3.9, 18.2, 17.9, 0.14, 0, 0.014], [8, 4.6, 21.45, 14.2, 0.125, 0, 0.014], [14, 5.75, 25.9, 10.6, 0.112, 0, 0.013], [25.7, 7.1, 34.45, 7, 0.105, 0, 0.012], [39.2, 8.3, 44.3, 3.95, 0.1, 0, 0.01]],
    spitze: [[39.7, 8.36, 44.7, 3.75, 0.09, 6]], zaun: [39.75, 8.36, 45.4, 3.1, 1.25],
    hoehenl: [[0.8, 8.3, 56.1, 13.2, 0.1], [15.18, 10.1, 68.3, 4.1, 0.09]], seitenl: [[10, 50.2, 17, 0.06], [10.9, 52.6, 14.4, 0.1], [24.09, 64.8, 5.7, 0.09]],
    tw: [[14.6, 2.95, 21.9, 1.75, 6.1], [25.7, 3.85, 30.2, 1.75, 6.1]], buggear: [4.9, 0.64, 2], haupt: [[6.23, 33.2, 0.7, 2, 4.2], [2.63, 36.3, 0.7, 3, 3]], klappen: [7.6, 13.4, 19.6, 25.7, 31],
  },
  e190: {
    name: 'Embraer E190', L: 36.24, spann: 28.72, hoehe: 10.57, W: 3.01, H: 3.35, mitte: 3.2, bug: 'boeing', heckl: 11.2,
    fenster: { y: 3.72, von: 6, bis: 27.2, pitch: 0.79, b: 0.135, h: 0.195 }, tueren: [[4.5, 2.7, 0.75, 1.82], [28.2, 2.75, 0.7, 1.55]],
    fl: [[0.9, 2.05, 12.1, 6.8, 0.15, 0, 0.012], [1.5, 2.1, 12.6, 5.95, 0.142, 0, 0.014], [4.9, 2.5, 14.5, 3.75, 0.12, 0, 0.014], [9, 3.02, 16.65, 2.5, 0.11, 0, 0.012], [13.2, 3.55, 18.85, 1.4, 0.108, 0, 0.01]],
    spitze: [[13.75, 3.7, 19.15, 1.25, 0.1, 28], [14.08, 4.05, 19.55, 1, 0.09, 62], [14.25, 4.7, 20.1, 0.7, 0.08, 76], [14.36, 5.3, 20.65, 0.45, 0.08, 78]],
    hoehenl: [[0.45, 4.1, 30.45, 3.7, 0.1], [6.04, 4.85, 33.75, 1.35, 0.09]], seitenl: [[4.65, 27.2, 7.2, 0.06], [5, 28.2, 6.1, 0.1], [10.57, 33.25, 2.15, 0.095]],
    tw: [[4.75, 1.62, 11.2, 0.95, 3.7]], buggear: [3.7, 0.3, 2], haupt: [[2.97, 17.5, 0.5, 1, 2.4]], klappen: [3.2, 6.6, 9.4],
  },
  atr: {
    name: 'ATR 72-600', L: 27.17, spann: 27.05, hoehe: 7.65, W: 2.87, H: 2.87, mitte: 2.45, bug: 'boeing', heckl: 9.6,
    fenster: { y: 2.8, von: 5.2, bis: 19.2, pitch: 0.79, b: 0.13, h: 0.19 }, tueren: [[4.4, 1.55, 1.25, 1.5], [19.9, 1.35, 0.8, 1.75]],
    fl: [[0.4, 4.02, 11.55, 2.62, 0.18, 0, 0.02], [5, 4.05, 11.6, 2.57, 0.17, 0, 0.02], [13.52, 4.25, 12.1, 1.6, 0.13, 0, 0.015]],
    seitenl: [[3.7, 16.6, 8.9, 0.03], [4.3, 20.2, 5.3, 0.09], [7.35, 22.95, 2.75, 0.11]], tleit: [[0.1, 7.42, 24.35, 2.2, 0.11], [3.66, 7.5, 25, 1.3, 0.1]],
    prop: [[4.05, 3.72, 9.35, 1.965, 6]], gondel: [[4.05, 3.72, 9.6, 0.52, 7.4]], buggear: [3.1, 0.23, 2], haupt: [[2.05, 14.1, 0.43, 1, 1.35]], wulst: [1.45, 1.25, 12.2, 4.6, 0.75], klappen: [2.6, 6, 8.6], hoch: true,
  },
  gjet: {
    name: 'Geschäftsreisejet', L: 30.3, spann: 28.65, hoehe: 7.77, W: 2.69, H: 2.69, mitte: 2.4, bug: 'spitz', heck: 'jet', heckl: 10.2,
    fenster: { y: 2.78, von: 6.8, bis: 17.6, pitch: 0.97, b: 0.2, h: 0.14 }, tueren: [[5.3, 1.75, 0.9, 1.75]],
    fl: [[0.8, 1.6, 12.1, 7.6, 0.13, 0, 0.01], [1.35, 1.63, 12.7, 6.7, 0.125, 0, 0.012], [4.6, 1.85, 14.95, 4, 0.115, 0, 0.012], [9, 2.2, 18, 2.6, 0.108, 0, 0.01], [13.4, 2.55, 21.05, 1.45, 0.1, 0, 0.01]],
    spitze: [[13.85, 2.68, 21.4, 1.3, 0.095, 30], [14.12, 3, 21.8, 1.05, 0.09, 64], [14.24, 3.6, 22.4, 0.75, 0.08, 76], [14.32, 4.35, 23.1, 0.45, 0.08, 78]],
    seitenl: [[3.55, 21.6, 7.6, 0.05], [4.1, 23, 5.7, 0.1], [7.5, 26.1, 3.1, 0.1]], tleit: [[0.1, 7.6, 26, 3, 0.1], [4.95, 7.35, 28.9, 1.35, 0.09]],
    heckTw: [[2.35, 3.2, 18.6, 0.83, 4.6]], buggear: [4.1, 0.25, 2], haupt: [[2.05, 17.3, 0.42, 1, 1.55]], klappen: [],
  },
  beluga: {
    name: 'BelugaXL', L: 63.1, spann: 60.3, hoehe: 18.9, W: 5.64, H: 5.64, mitte: 4.75, bug: 'airbus', heckl: 21,
    // Frachtraum: 8,8 m dicker Aufbau über dem A330-Rumpf, das Cockpit sitzt tief davor
    form: (s, t, u, w) => {
      const g = (a, b) => { const f = Math.max(0, Math.min(1, (s - a) / (b - a))); return f * f * (3 - 2 * f); }, f = Math.pow(g(4.3, 12.2), 0.6) * (1 - g(36, 54.5)), top = 4.75 + 2.82 + 5.45; return [Math.max(t, lerp(t, top, f)), u, Math.max(w, lerp(w, 4.4, f * (1 - 0.15 * g(30, 40))))];
    }, gurt: 0.5,
    fenster: null, tueren: [[5.4, 4, 1, 1.9]],
    fl: [[1.8, 3.15, 17.6, 13.6, 0.145, 0, 0.012], [2.82, 3.25, 18.6, 11.4, 0.14, 0, 0.014], [6, 3.6, 20.7, 9.2, 0.125, 0, 0.014], [9.4, 4, 23, 7.3, 0.112, 0, 0.013], [18.5, 5.2, 29.2, 4.7, 0.105, 0, 0.012], [27.9, 6.4, 35.7, 2.6, 0.1, 0, 0.01]],
    spitze: [[28.9, 6.6, 36.4, 2.3, 0.095, 22], [29.6, 7.1, 37.1, 1.9, 0.09, 58], [30, 8.1, 38.1, 1.3, 0.08, 74], [30.15, 9.1, 39, 0.8, 0.08, 76]],
    hoehenl: [[0.7, 6.6, 53.4, 7, 0.1], [9.7, 7.6, 58.9, 2.5, 0.09]], seitenl: [[8.4, 46.5, 12.8, 0.06], [9.8, 49.2, 9.8, 0.1], [18.9, 57.3, 3.7, 0.09]], endscheibe: [9.7, 7.6, 58.4, 3.4, 3.1],
    tw: [[9.37, 2.35, 19.6, 1.62, 6.3]], buggear: [6.2, 0.53, 2], haupt: [[5.34, 29.6, 0.7, 2, 3.5]], klappen: [5.4, 11.4, 16.8],
  },
};

const GRAU = '#c3c8cc', DUNKEL = '#1c1e21', WEISS = '#f4f5f5';

// Triebwerksgondel: Lippe aus Metall, Verkleidung, Fan mit Nabe, heißer Teil mit Kegel
function gondel(b, x, y, s, r, l, f, flach = 1, fan = true) {
  const seg = [26, 14, 8][f], P = (z, q) => [s + z * l, q * r]; b.set(WEISS, A.METALL); b.dreh(x, y, [P(0.1, 0.8), P(0.05, 0.825), P(0.012, 0.87), P(0, 0.9), P(0.008, 0.935), P(0.045, 0.965)], seg, { unten: flach });
  b.set(WEISS, A.TRIEBWERK); b.dreh(x, y, f === 2 ? [P(0.045, 0.965), P(0.35, 1), P(0.78, 0.84)] : [P(0.045, 0.965), P(0.15, 0.99), P(0.35, 1), P(0.55, 0.96), P(0.7, 0.89), P(0.8, 0.82)], seg, { unten: flach });
  b.set('#3a3c40', A.METALL); b.dreh(x, y, [P(0.8, 0.82), P(0.78, 0.6), P(0.92, 0.5), P(1.04, 0.4)], seg); b.set('#4a4743', A.METALL); b.dreh(x, y, [P(1.04, 0.4), P(1, 0.27), P(1.12, 0.17), P(1.24, 0.02)], Math.max(6, seg >> 1));
  if (!fan) return; b.set('#2b2d31', A.FAN); const z = s + 0.13 * l, K = []; for (let j = 0; j <= seg; j++) { const w = j / seg * 2 * Math.PI, si = Math.sin(w), co = Math.cos(w); for (const q of [0.18, 0.81]) K.push(b.v(x + si * r * q, y + co * r * q * (co < 0 ? flach : 1), z, 0, 0, -1, w, q / 0.81)); } for (let j = 0; j < seg; j++) { const k = j * 2; b.t(K[k], K[k + 1], K[k + 3]); b.t(K[k], K[k + 3], K[k + 2]); }
  if (f < 2) { b.set('#8d9094', A.FAN); b.dreh(x, y, [[z - 0.32 * r, 0.02 * r], [z - 0.2 * r, 0.12 * r], [z, 0.24 * r]], Math.max(8, seg >> 1), { a: 5 }); }
}
// Hauptfahrwerksbein: n Achsen mit je zwei Rädern
function bein(b, x, s, r, n, top, f) {
  const k = FAHRWERK, w = r * 0.62; b.set('#a7abb0', A.METALL | k); if (f === 2) { b.set(DUNKEL, A.GUMMI | k); b.box(x, r, s, w * 2.4, r * 2, r * (n * 2.3)); return; }
  b.stab([x, r, s], [x, top, s], r * 0.17, f ? 5 : 9); b.stab([x, r * 1.9, s], [x * 0.55, top, s - 0.2], r * 0.09, 5); b.stab([x, r * 1.7, s], [x, top, s - top * 0.55], r * 0.1, 5); if (n > 1) b.box(x, r, s, r * 0.24, r * 0.3, (n - 1) * r * 2.3); const seg = f ? 9 : 16;
  for (let i = 0; i < n; i++) { const z = s + (i - (n - 1) / 2) * r * 2.3; b.set('#a7abb0', A.METALL | k); b.stab([x - w * 1.35, r, z], [x + w * 1.35, r, z], r * 0.13, 5); for (const e of [-1, 1]) { b.art = k; b.rad(x + e * w * 1.05, r, z, r, w, seg); } }
}

export function bauFlugzeug(id, f = 0) {
  const T = MUSTER[id], b = new Bau(), R = new Rumpf({ L: T.L, W: T.W, H: T.H, mitte: T.mitte, bug: T.bug, heck: T.heck, hl: T.heckl, form: T.form, gurt: T.gurt }), N = [22, 11, 6][f], yF = T.fenster ? T.fenster.y : T.mitte + 0.5;
  // ---- Rumpf
  const S = []; for (const q of R.B) S.push(q[0] * T.H); if (f === 0) for (let i = 1; i < R.B.length; i++) S.push((R.B[i - 1][0] + R.B[i][0]) / 2 * T.H); if (f === 2) S.splice(0, S.length, 0, ...[0.05, 0.28, 0.66, 1.5].map(v => v * T.H)); const end = R.hs, st = T.form ? 2.2 : 6; for (let s = R.bl + st; s < end - 1; s += f === 2 ? (T.form ? 5 : 30) : st) S.push(s); S.push(end); const hq = f === 2 ? [0.3, 0.7, 1] : R.T.slice(1).map(q => q[0]); for (const t of hq) S.push(end + t * T.heckl); S.sort((p, q) => p - q);
  b.set(WEISS, A.RUMPF); const G = Array.from({ length: 2 * N }, (_, j) => { const w = j / N * Math.PI; return w <= Math.PI ? [w, 1] : [2 * Math.PI - w, -1]; }), reihe = (s) => { const [t, u] = R.schnitt(s), m = (t + u) / 2, h = (t - u) / 2 || 1; return G.map(([w, e]) => { const p = R.punkt(s, w, e); return [p[0], p[1], s, s, p[1] - yF, (p[1] - m) / h, s / T.L]; }); };
  const RR = S.map(reihe); b.netz(RR, { zu: true, innen: S.map((s) => { const [t, u] = R.schnitt(s); return [0, (t + u) / 2, s]; }) }); const e = RR[RR.length - 1]; b.set('#2a2826', A.METALL); b.deckel(e.map(p => [p[0], p[1], p[2]]), 0, 0, 1);
  // Verkleidung am Flügelansatz
  if (!T.hoch) {
    const [, , s0, c0] = T.fl[0], y0 = T.mitte - T.H * (id === 'b748' ? 0.3 : 0.4), a = s0 - c0 * 0.16, z = s0 + c0 * 1.14, nn = [9, 6, 4][f], ns = [12, 8, 5][f]; b.set('#dfe2e4', A.MATT); const Q = [], inn = [];
    for (let i = 0; i <= nn; i++) { const t = i / nn, q = Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.98 + 0.01)), 0.45), s = a + (z - a) * t, w = T.W * 0.5 * (0.55 + 0.55 * q), h = T.H * (0.02 + 0.175 * q); Q.push(Array.from({ length: ns + 1 }, (_, j) => { const g = j / ns * Math.PI, si = Math.cos(g), co = Math.sin(g); return [Math.sign(si) * Math.pow(Math.abs(si), 0.55) * w, y0 + T.H * 0.12 - Math.pow(co, 0.55) * (h + T.H * 0.12), s]; })); inn.push([0, y0 + T.H * 0.3, s]); } b.netz(Q, { innen: inn });
  }
  // ---- rechte Hälfte: Flügel, Höhenleitwerk, Triebwerk; danach spiegeln
  let n0 = b.n, i0 = b.I.length; b.set(GRAU, A.FLUEGEL); const Sf = T.spitze ? [...T.fl, T.spitze[0]] : T.fl; flaeche(b, f === 2 ? [T.fl[0], T.fl[Math.min(3, T.fl.length - 2)], T.fl[T.fl.length - 1]] : Sf, f, A.FLUEGEL, { offen: !T.spitze || T.spitze.length < 2 });
  if (T.spitze && T.spitze.length > 1) { const steil = T.spitze[T.spitze.length - 1][5] > 40; b.set(GRAU, steil ? A.SPITZE : A.FLUEGEL); flaeche(b, f === 2 ? [T.fl[T.fl.length - 1], T.spitze[T.spitze.length - 1]] : T.spitze, Math.max(1, f), steil ? A.SPITZE : A.FLUEGEL); }
  if (T.zaun && f < 2) { const [x, y, s, c, h] = T.zaun; b.set(GRAU, A.SPITZE); flaeche(b, [[x, y - h, s + c * 0.55, c * 0.4, 0.05, 90], [x, y, s, c, 0.05, 90], [x, y + h, s + c * 0.55, c * 0.4, 0.05, 90]], 1, A.SPITZE); }
  if (T.hoehenl) { b.set('#e7eaec', A.FLUEGEL); flaeche(b, T.hoehenl, Math.max(1, f), A.FLUEGEL, { sym: true }); } if (T.tleit) { b.set('#e7eaec', A.FLUEGEL); flaeche(b, T.tleit, Math.max(1, f), A.FLUEGEL, { sym: true }); }
  if (T.endscheibe) { const [x, y, s, c, h] = T.endscheibe; b.set(WEISS, A.SPITZE); flaeche(b, [[x, y - h * 0.35, s + 0.6, c * 0.8, 0.07, 90], [x, y, s, c, 0.08, 90], [x, y + h * 0.65, s + 1.6, c * 0.55, 0.07, 90]], 1, A.SPITZE); }
  const amFl = (x) => { const F = T.fl; let i = 0; while (i + 2 < F.length && F[i + 1][0] < x) i++; const t = (x - F[i][0]) / (F[i + 1][0] - F[i][0]); return [1, 2, 3, 4].map(k => lerp(F[i][k], F[i + 1][k], t)); };
  for (const [x, y, s, r, l, fl] of T.tw || []) {
    gondel(b, x, y, s, r, l, f, fl || 1); const [yw, sw, cw, dw] = amFl(x); b.set('#d5d9dc', A.MATT); const top = y + r * 0.9, w = r * 0.13, a = s + l * 0.24, m = sw + cw * 0.02, z = sw + cw * 0.72, yu = yw - dw * cw * 0.3;   // Pylon
    if (f < 2) b.netz([[[x - 0.02, top + 0.02, a], [x + 0.02, top + 0.02, a], [x + 0.02, top - 0.1, a], [x - 0.02, top - 0.1, a]], [[x - w, Math.max(yw + dw * cw * 0.2, top + 0.1), m], [x + w, Math.max(yw + dw * cw * 0.2, top + 0.1), m], [x + w, y + r * 0.55, m], [x - w, y + r * 0.55, m]], [[x - w * 0.6, yu + 0.2, z], [x + w * 0.6, yu + 0.2, z], [x + w * 0.5, yu - 0.15, z], [x - w * 0.5, yu - 0.15, z]]], { zu: true, innen: [[x, top - 0.05, a], [x, y + r, m], [x, yu, z]] });
  }
  for (const [x, y, s, r, l] of T.heckTw || []) { gondel(b, x, y, s, r, l, f); b.set(WEISS, A.MATT); if (f < 2) flaeche(b, [[T.W * 0.25, y - 0.1, s + l * 0.22, l * 0.58, 0.12], [x - r * 0.7, y, s + l * 0.25, l * 0.5, 0.12]], 1, A.MATT, { sym: true, offen: false }); }
  for (const [x, y, s, r, l] of T.gondel || []) { b.set(WEISS, A.TRIEBWERK); const P = [[0, 0.42], [0.04, 0.7], [0.14, 0.95], [0.32, 1.02], [0.6, 0.86], [0.85, 0.5], [1, 0.12]].map(([t, q]) => [s + t * l, q * r]); b.dreh(x, y, f === 2 ? [P[0], P[2], P[4], P[6]] : P, [18, 10, 6][f], { sy: 1.25 }); if (f < 2) { b.set(DUNKEL, A.GUMMI); b.box(x, y - r * 0.95, s + 0.25, r * 0.8, r * 0.36, 0.5); b.set('#3a3734', A.METALL); b.stab([x + r * 0.7, y - 0.1, s + l * 0.6], [x + r * 1.15, y - 0.12, s + l * 0.72], 0.17, 8); } }
  for (const [x, y, s, r, n] of T.prop || []) { b.set('#e9ebec', A.MATT); b.dreh(x, y, [[s - 0.62, 0.02], [s - 0.45, 0.2], [s - 0.1, 0.36], [s + 0.3, 0.38]], [14, 8, 5][f]); if (f < 2) for (let q = 0; q < n; q++) { const w = q / n * 2 * Math.PI + 0.26, si = Math.sin(w), co = Math.cos(w), L = [[0.2, 0.2], [0.5, 0.3], [0.8, 0.27], [1, 0.14]].map(([t, c]) => { const d = t * r, k = c * (1 - t * 0.5); return [[x + si * d - co * c * 0.5, y + co * d + si * c * 0.5, s - k * 0.35], [x + si * d + co * c * 0.5, y + co * d - si * c * 0.5, s + k * 0.35]]; }); b.set('#2a2c2f', A.GUMMI | DREHT); const m = [[x, y, s, 0], [x, y, s, 0], [x, y, s, 0], [x, y, s, 0]]; for (const e of [1, -1]) for (let i = 0; i < 3; i++) { const [p, o] = L[i], [p2, o2] = L[i + 1]; if (e > 0) b.quad(p, o, o2, p2, null, m); else b.quad(p, p2, o2, o, null, m); } } }
  // Landeklappenführungen
  if (f < 2) for (const x of T.klappen) { const [y, s, c] = amFl(x); b.set('#b9bec3', A.MATT); const l = Math.min(5.2, c * 0.55), z = s + c - l * 0.62, r = Math.min(0.36, l * 0.075); b.dreh(x, y - c * 0.035 - r * 0.6, [[z, 0.03], [z + l * 0.2, r * 0.8], [z + l * 0.5, r], [z + l * 0.8, r * 0.6], [z + l, 0.03]], f ? 5 : 8, { sy: 1.25 }); }
  for (const [x, s, r, n, top] of T.haupt) bein(b, x, s, r, n, top, f); if (T.wulst) { const [x, y, s, l, r] = T.wulst; b.set(WEISS, A.MATT); b.dreh(x, y, [[s, 0.05], [s + l * 0.15, r * 0.7], [s + l * 0.4, r], [s + l * 0.7, r * 0.8], [s + l, 0.05]], [12, 8, 5][f]); }
  // Lichter: rechts grün, links rot
  const last = (T.spitze || T.fl)[0], tip = T.spitze ? T.spitze[0] : T.fl[T.fl.length - 1]; b.leuchte(tip[0], tip[1], tip[2] + 0.05, 0.1, A.GRUEN, '#19ff5a'); b.leuchte(tip[0] + 0.12, tip[1] + 0.02, tip[2] + tip[3] * 0.5, 0.09, A.BLITZ, '#ffffff'); { const [y, s] = amFl(T.fl[1][0] + 0.35); b.leuchte(T.fl[1][0] + 0.35, y, s - 0.03, 0.16, A.SCHEINWERFER, '#fff6df'); } void last;
  b.spiegeln(n0, i0, { [A.GRUEN]: A.ROT, farbe: { [A.GRUEN]: '#ff1a14' } });
  // ---- Mitte: Seitenleitwerk, Bugfahrwerk, Lichter
  { const Sl = T.seitenl.map(([y, s, c, d]) => [0, y, s, c, d, 90]), hh = Sl[Sl.length - 1][1] - Sl[0][1]; b.set(WEISS, A.LEITWERK); const k0 = b.n; flaeche(b, f === 2 ? [Sl[0], Sl[Sl.length - 1]] : Sl, Math.max(1, f), A.LEITWERK, { sym: true }); const zm = Sl[Sl.length - 2][2] + Sl[Sl.length - 2][3] * 0.62; for (let k = k0; k < b.n; k++) { b.Q[k * 4 + 1] = (b.P[k * 3 + 1] - Sl[0][1]) / hh; b.Q[k * 4 + 2] = b.P[k * 3 + 2] - zm - (Sl[Sl.length - 1][2] - Sl[Sl.length - 2][2]) * 0.42; b.Q[k * 4 + 3] = (b.P[k * 3 + 1] - Sl[0][1] - hh * 0.52) * (b.N[k * 3] < 0 ? 1 : 1); } }
  { const [s, r, n] = T.buggear, k = FAHRWERK, top = T.mitte - T.H * 0.4; if (f === 2) { b.set(DUNKEL, A.GUMMI | k); b.box(0, r, s, r * 1.6, r * 2, r * 2); } else { b.set('#a7abb0', A.METALL | k); b.stab([0, r, s], [0, top, s - 0.1], r * 0.2, f ? 5 : 9); b.stab([0, r * 2.2, s], [0, top, s + top * 0.45], r * 0.12, 5); b.stab([-r * 0.7, r, s], [r * 0.7, r, s], r * 0.16, 5); for (const q of n > 1 ? [-1, 1] : [0]) { b.art = k; b.rad(q * r * 0.62, r, s, r, r * 0.55, f ? 9 : 16); } b.leuchte(0, Math.min(top * 0.72, r * 4), s - 0.24, 0.13, A.SCHEINWERFER | k, '#fff6df'); } }
  { const [t] = R.schnitt(T.L * 0.42), [, u] = R.schnitt(T.L * 0.36); b.leuchte(0, t + 0.05, T.L * 0.42, 0.13, A.RUNDUM, '#ff2015'); b.leuchte(0, u - 0.28 * (T.hoch ? 0.2 : 1) - 0.35 * (T.hoch ? 0 : 1), T.L * 0.36, 0.13, A.RUNDUM, '#ff2015'); const [q, w] = R.schnitt(T.L - 0.02); b.leuchte(0, (q + w) / 2 + 0.12, T.L + 0.06, 0.09, A.WEISS, '#ffffff'); }
  if (f < 2) {
    cockpit(b, T, R, f);
    // Name der Gesellschaft auf beiden Seiten (Schriftfeld 8 : 1), Türen
    const W = T.fenster, g0 = T.schrift || [T.tueren[0][0] + T.tueren[0][2] + 0.7, (T.fenster2 ? W.y + (W.y < 6.2 ? 0.7 : 0.75) : (W ? W.y : T.mitte) + 0.42), T.H * (T.fenster2 ? 0.165 : 0.25)], hs = g0[2], ls = hs * 7.2; schild(b, R, g0[0], g0[1], ls, hs, f);
    if (f === 0) { for (const [s, y, w, h] of T.tueren) for (const q of [1, -1]) rahmen(b, R, s, y, w, h, q); b.set('#e4e7e9', A.MATT); for (const [t, up] of [[0.3, 1], [0.52, 1], [0.24, 0], [0.62, 0]]) { const s = T.L * t, [o, u] = R.schnitt(s), y = up ? o : u - (Math.abs(t - 0.5) < 0.2 && !T.hoch ? T.H * 0.12 : 0), k = up ? 1 : -1; b.netz([[[-0.02, y, s], [0.02, y, s], [0.02, y, s + 0.45], [-0.02, y, s + 0.45]], [[-0.01, y + k * 0.32, s + 0.2], [0.01, y + k * 0.32, s + 0.2], [0.01, y + k * 0.32, s + 0.42], [-0.01, y + k * 0.32, s + 0.42]]], { zu: true, innen: [[0, y, s + 0.22], [0, y + k * 0.3, s + 0.3]] }); } }
  }
  ursprung(b, T.haupt[0][1]);
  return b;
}

// Nullpunkt der Form ans Hauptfahrwerk schieben
export function ursprung(b, s) { for (let k = 0; k < b.n; k++) { b.P[k * 3 + 2] -= s; if (b.K[k] >= DREHT) b.Q[k * 4 + 2] -= s; } }
// Fläche auf der Außenhaut zwischen vier Ecken [s, Winkel] (unten vorn, unten hinten, oben hinten, oben vorn)
export function haut(b, R, E, seite, ab, n, m, uv = null) {
  const Q = []; for (let i = 0; i <= n; i++) { const L = []; for (let j = 0; j <= m; j++) { const u = i / n, v = j / m, s = lerp(lerp(E[0][0], E[1][0], u), lerp(E[3][0], E[2][0], u), v), g = lerp(lerp(E[0][1], E[1][1], u), lerp(E[3][1], E[2][1], u), v), p = R.punkt(s, g, seite, ab); L.push(uv ? [...p, ...uv(u, v)] : [...p, s, 0, 0, 0]); } Q.push(L); } b.netz(Q, { innen: Q.map(L => { const s = L[0][2], [t, u] = R.schnitt(Math.max(0, s)); return [0, (t + u) / 2, s]; }) });
}
function cockpit(b, T, R, f) {
  const H = T.H, D = Math.PI / 180, n = f ? 1 : 3, B = T.bug; let P, gl = [];
  const y = (s, v) => R.winkel(s, T.mitte + v * H);
  if (B === 'airbus') P = [[[0.545, 177.5 * D], [0.725, 177.5 * D], [0.8, 150 * D], [0.6, y(0.6 * H, 0.205)]], [[0.615, y(0.615 * H, 0.2)], [0.815, 148 * D], [0.98, y(0.98 * H, 0.345)], [0.83, y(0.83 * H, 0.18)]], [[0.85, y(0.85 * H, 0.18)], [1, y(1 * H, 0.345)], [1.17, y(1.17 * H, 0.3)], [1.13, y(1.13 * H, 0.18)]]];
  else if (B === 'boeing') P = [[[0.675, 177.5 * D], [0.845, 177.5 * D], [0.92, 150 * D], [0.725, y(0.725 * H, 0.185)]], [[0.74, y(0.74 * H, 0.18)], [0.935, 148 * D], [1.09, y(1.09 * H, 0.33)], [0.95, y(0.95 * H, 0.155)]], [[0.97, y(0.97 * H, 0.155)], [1.11, y(1.11 * H, 0.33)], [1.29, y(1.29 * H, 0.285)], [1.25, y(1.25 * H, 0.155)]]];
  else if (B === 'glatt') P = [[[0.38, 177.5 * D], [0.6, 177.5 * D], [0.68, 150 * D], [0.44, y(0.44 * H, 0.165)]], [[0.455, y(0.455 * H, 0.16)], [0.695, 148 * D], [0.83, y(0.83 * H, 0.285)], [0.68, y(0.68 * H, 0.13)]], [[0.7, y(0.7 * H, 0.13)], [0.85, y(0.85 * H, 0.285)], [1.0, y(1 * H, 0.235)], [0.96, y(0.96 * H, 0.13)]]];
  else if (B === 'gross') P = [[[0.335, 177.5 * D], [0.45, 177.5 * D], [0.495, 146 * D], [0.37, y(0.37 * H, 0.11)]], [[0.38, y(0.38 * H, 0.108)], [0.505, 144 * D], [0.59, y(0.59 * H, 0.21)], [0.5, y(0.5 * H, 0.09)]], [[0.515, y(0.515 * H, 0.09)], [0.605, y(0.605 * H, 0.21)], [0.7, y(0.7 * H, 0.18)], [0.67, y(0.67 * H, 0.09)]]];
  else if (B === 'jumbo') P = [[[0.67, 177.5 * D], [0.775, 177.5 * D], [0.82, 153 * D], [0.7, y(0.7 * H, 0.315)]], [[0.708, y(0.708 * H, 0.31)], [0.828, 151 * D], [0.92, y(0.92 * H, 0.425)], [0.82, y(0.82 * H, 0.3)]], [[0.833, y(0.833 * H, 0.3)], [0.933, y(0.933 * H, 0.425)], [1.04, y(1.04 * H, 0.395)], [1.0, y(1 * H, 0.3)]]];
  else P = [[[0.8, 177.5 * D], [1.02, 177.5 * D], [1.1, 148 * D], [0.86, y(0.86 * H, 0.155)]], [[0.875, y(0.875 * H, 0.15)], [1.12, 146 * D], [1.36, y(1.36 * H, 0.29)], [1.2, y(1.2 * H, 0.14)]], [[1.22, y(1.22 * H, 0.14)], [1.38, y(1.38 * H, 0.29)], [1.58, y(1.58 * H, 0.24)], [1.52, y(1.52 * H, 0.14)]]];
  for (const e of [1, -1]) for (const q of P) { const E = [q[0], q[3], q[2], q[1]].map(([s, g]) => [s * H, g]); if (T.maske) gl.push([E, e]); b.set('#0b0e12', A.GLAS); haut(b, R, E, e, (T.maske ? 0.016 : 0.01) + (f ? 0.03 + T.W * 0.008 : 0), f ? 2 : n, f ? 2 : n); }
  if (T.maske) for (const [E, e] of gl) { const c = [0, 1].map(k => (E[0][k] + E[1][k] + E[2][k] + E[3][k]) / 4); b.set('#17191c', A.MATT); haut(b, R, E.map(p => [c[0] + (p[0] - c[0]) * 1.16, Math.min(Math.PI, c[1] + (p[1] - c[1]) * 1.3)]), e, 0.008 + (f ? 0.02 + T.W * 0.008 : 0), f ? 2 : n, f ? 2 : n); }
}
function schild(b, R, s, y, l, h, f) {
  b.set('#ffffff', A.SCHRIFT); for (const e of [1, -1]) { const g = (q, v) => { const [t, u] = R.schnitt(q); return Math.min(2.9, R.winkel(q, y) + v * h / ((t - u) / 2)); }, n = f ? 3 : 6; haut(b, R, [[s, g(s, 0)], [s + l, g(s + l, 0)], [s + l, g(s + l, 1)], [s, g(s, 1)]], e, f ? 0.04 + R.o.W * 0.011 : 0.022, n, 3, (u, v) => [e > 0 ? 1 - u : u, v, 0, 0]); }
}
function rahmen(b, R, s, y, w, h, e) {
  const d = 0.028, g = (q, v) => R.winkel(q, v); b.set('#5d6267', A.MATT); const F = (s0, s1, y0, y1) => haut(b, R, [[s0, g(s0, y0)], [s1, g(s1, y0)], [s1, g(s1, y1)], [s0, g(s0, y1)]], e, 0.006, 1, y1 - y0 > 0.5 ? 5 : 1);
  F(s, s + d, y, y + h); F(s + w - d, s + w, y, y + h); F(s, s + w, y, y + d); F(s, s + w, y + h - d, y + h); b.set('#0d1013', A.GLAS); const c = s + w / 2, k = y + h * 0.68; F(c - 0.09, c + 0.09, k - 0.13, k + 0.13);
}
