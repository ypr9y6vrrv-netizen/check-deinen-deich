// Werkstoffe und Beläge: Jeder Maler füllt für jeden Bildpunkt Helligkeit (k), Farbstich (w: + warm, − kühl), Höhe in Metern (h),
// Rauheit (q) und den Anteil eigener Farbe (o; Mörtel, Moos und Rost behalten ihre Farbe, der Rest nimmt die Farbe des Bauteils an).
// Zeile 0 liegt unten, v zeigt nach oben (Dächer: zum First).
import { M, M_SIZE, M_GAIN } from '../../shared/surf.js';
import { cl, mix, fr, mod, sm, hash, rng, fbm, cells } from './noise.js';

class Feld {
  constructor(id, S) {
    const n = S * S; this.id = id; this.S = S; this.m = M_SIZE[id]; this.px = this.m / S; this.gain = M_GAIN[id]; this.ch = null; this.ao = 40; this.aoR = 0.02;
    this.k = new Float32Array(n).fill(1); this.w = new Float32Array(n); this.h = new Float32Array(n); this.q = new Float32Array(n).fill(0.9); this.o = new Float32Array(n);
    this.r = new Float32Array(n); this.g = new Float32Array(n); this.b = new Float32Array(n); this.R = rng(id * 977 + 5);
  }
  each(f) { const S = this.S, p = this.px; for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) f((x + 0.5) * p, (y + 0.5) * p, i); }
  own(i, c, a) { if (a <= 0) return; const o = this.o[i], n = o + a * (1 - o), t = a / n; this.r[i] = mix(this.r[i], c[0], t); this.g[i] = mix(this.g[i], c[1], t); this.b[i] = mix(this.b[i], c[2], t); this.o[i] = n; }
  fbm(m, oct, seed, gain, my) { const f = (v) => Math.max(1, Math.round(this.m / v)); return fbm(this.S, f(m), f(my || m), oct, this.id * 131 + seed, gain); }   // m: Größe der gröbsten Flecken in Metern
  // Tupfer: Ellipsen mit Umlauf (Blätter, Halme, Flecken); f(i, a: 1 Mitte … 0 Rand, s: −1…1 längs, t: −1…1 quer)
  dab(cx, cy, rx, ry, ang, f) {
    const S = this.S, p = this.px, c = Math.cos(ang), s = Math.sin(ang), ex = Math.sqrt(rx * rx * c * c + ry * ry * s * s) / p, ey = Math.sqrt(rx * rx * s * s + ry * ry * c * c) / p, X = cx / p, Y = cy / p;
    for (let y = Math.floor(Y - ey); y <= Y + ey; y++) for (let x = Math.floor(X - ex); x <= X + ex; x++) { const dx = (x + 0.5 - X) * p, dy = (y + 0.5 - Y) * p, a = (dx * c + dy * s) / rx, b = (dy * c - dx * s) / ry, d = a * a + b * b; if (d < 1) f(mod(y, S) * S + mod(x, S), 1 - Math.sqrt(d), a, b); }
  }
}
const lin = (hex) => { const n = parseInt(hex, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); };
const MOERTEL = lin('b3ada2'), ZEMENT = lin('a5a19a'), SAND = lin('8f8571'), DUNKEL = lin('38342e'), MOOS = lin('5c6636'), FLECHTE = lin('948f74'), FLECHTE2 = lin('a5873f'), ROST = lin('8a4a26'), ROST2 = lin('5c2f1b'), STEIN = lin('aaa79f');

const MAL = {
  [M.PLAIN](P) { const a = P.fbm(1.3, 5, 1), g = P.fbm(0.03, 2, 2); P.each((u, v, i) => { P.k[i] = 1 + (a[i] - 0.5) * 0.07 + (g[i] - 0.5) * 0.05; P.h[i] = a[i] * 0.004 + g[i] * 0.0004; P.q[i] = 0.75; }); },

  [M.CONCRETE](P) {
    const a = P.fbm(1.2, 6, 1, 0.55), g = P.fbm(0.03, 2, 2, 0.7), s = P.fbm(0.06, 3, 3, 0.5, 2), R = P.R; P.aoR = 0.03;
    P.each((u, v, i) => {
      const jx = Math.abs(fr(u / (4 / 3) + 0.5) - 0.5) * 4 / 3, jy = Math.abs(fr(v / 2 + 0.5) - 0.5) * 2, j = 1 - sm(0.004, 0.012, Math.min(jx, jy)), hx = fr(u / (2 / 3)) * 2 / 3 - 1 / 3, hy = fr(v) - 0.5, hd = Math.hypot(hx, hy), hole = 1 - sm(0.014, 0.022, hd);
      const tone = hash(Math.floor(u / (4 / 3)), Math.floor(v / 2), 5) - 0.5;
      P.k[i] = (1 + (a[i] - 0.5) * 0.4 + (g[i] - 0.5) * 0.22 + tone * 0.08 - Math.max(0, s[i] - 0.55) * 0.55 * sm(0.45, 0.7, a[i])) * (1 - j * 0.45) * (1 - hole * 0.55); P.w[i] = (a[i] - 0.5) * 0.2;
      P.h[i] = a[i] * 0.003 + g[i] * 0.0012 - j * 0.005 - hole * 0.012; P.q[i] = 0.9;
    });
    for (let n = 0; n < 700; n++) P.dab(R() * 4, R() * 4, 0.005 + R() * 0.012, 0.005 + R() * 0.009, 0, (i, c) => { P.k[i] *= 1 - 0.4 * sm(0, 0.5, c); P.h[i] -= 0.003 * c; });
  },
  [M.SLABS](P) {
    const a = P.fbm(1.4, 5, 1), g = P.fbm(0.035, 2, 2, 0.8), R = P.R; P.aoR = 0.02;
    P.each((u, v, i) => {
      const x = u * 2, y = v * 2, cx = Math.floor(x), cy = Math.floor(y), d = Math.min(fr(x), 1 - fr(x), fr(y), 1 - fr(y)) / 2, j = 1 - sm(0.0035, 0.0095, d), e = 1 - sm(0.006, 0.03, d), t = hash(cx, cy, 3), tx = hash(cx, cy, 4) - 0.5, ty = hash(cx, cy, 5) - 0.5;
      P.k[i] = 1 + (t - 0.5) * 0.17 + (a[i] - 0.5) * 0.24 + (g[i] - 0.5) * 0.16 - e * 0.07; P.w[i] = (hash(cx, cy, 6) - 0.5) * 0.16; P.own(i, DUNKEL, j * 0.85);
      P.h[i] = (tx * (fr(x) - 0.5) + ty * (fr(y) - 0.5)) * 0.008 + g[i] * 0.0011 - j * 0.007 - e * e * 0.002; P.q[i] = 0.88;
    });
    for (let n = 0; n < 34; n++) P.dab(R() * 4, R() * 4, 0.012 + R() * 0.014, 0.012 + R() * 0.012, R() * 3, (i, c) => { P.k[i] *= 1 - 0.34 * sm(0, 0.3, c); });   // Kaugummi
    for (let n = 0; n < 9; n++) { const dk = 0.05 + R() * 0.09; P.dab(R() * 4, R() * 4, 0.12 + R() * 0.3, 0.1 + R() * 0.2, R() * 3, (i, c) => { P.k[i] *= 1 - dk * sm(0, 0.6, c); }); }
  },
  [M.PAVERS](P) {
    const a = P.fbm(1.2, 5, 1), g = P.fbm(0.025, 2, 2, 0.8); P.ao = 50; P.aoR = 0.015;
    P.each((u, v, i) => {
      const y = v / 0.1, cy = Math.floor(y), x = u / 0.2 + (cy & 1) * 0.5, cx = mod(Math.floor(x), 12), d = Math.min(Math.min(fr(x), 1 - fr(x)) * 0.2, Math.min(fr(y), 1 - fr(y)) * 0.1), j = 1 - sm(0.002, 0.0065, d), e = 1 - sm(0.004, 0.014, d), t = hash(cx, cy, 3);
      P.k[i] = 1 + (t - 0.5) * 0.3 + (a[i] - 0.5) * 0.26 + (g[i] - 0.5) * 0.24; P.w[i] = (hash(cx, cy, 7) - 0.5) * 0.3; P.own(i, SAND, j * 0.75); P.own(i, MOOS, j * sm(0.62, 0.78, a[i]) * 0.7);
      P.h[i] = (hash(cx, cy, 5) - 0.5) * 0.002 + g[i] * 0.0012 - j * 0.006 - e * e * 0.004; P.q[i] = 0.9;
    });
  },
  [M.ASPHALT](P) {
    const c = cells(P.S, 118, 118, 31, 1), a = P.fbm(0.8, 5, 1), g = P.fbm(0.008, 1, 2); P.ao = 90; P.aoR = 0.008;
    P.each((u, v, i) => {
      const t = hash(c.id[i], 1, 2), st = sm(0.04, 0.2, c.edge[i]), big = hash(c.id[i], 3, 2) < 0.62 ? 1 : 0.35;
      P.k[i] = (0.72 + st * big * (0.16 + t * t * 0.75)) * (1 + (a[i] - 0.5) * 0.3) * (1 + (g[i] - 0.5) * 0.3); P.w[i] = (hash(c.id[i], 5, 2) - 0.5) * 0.5 * st;
      P.h[i] = st * big * (0.0012 + t * 0.0012); P.q[i] = 0.93 - st * 0.1;
    });
  },
  [M.GRAVEL](P) {
    const wv = P.fbm(0.1, 3, 8), c = cells(P.S, 46, 46, 17, 1, wv, 0.7), a = P.fbm(0.7, 4, 1), g = P.fbm(0.02, 2, 2); P.ch = [1.1, 0.99, 0.84]; P.ao = 60; P.aoR = 0.02;
    P.each((u, v, i) => {
      const t = hash(c.id[i], 1, 2), r = cl(1 - c.d1[i] * 1.15), st = sm(0, 0.2, c.edge[i]);
      P.k[i] = (0.35 + st * (0.45 + t * 0.75)) * (1 + (g[i] - 0.5) * 0.3) * (1 + (a[i] - 0.5) * 0.3); P.w[i] = (hash(c.id[i], 3, 2) - 0.5) * 0.7; P.h[i] = st * (0.006 + Math.sqrt(r) * 0.016 * (0.5 + t)); P.q[i] = 0.92;
    });
  },
  [M.BRICK](P) {
    const n = P.fbm(0.05, 3, 1), g = P.fbm(0.012, 2, 2, 0.8), a = P.fbm(1, 4, 3); P.ao = 45; P.aoR = 0.014;
    P.each((u, v, i) => {
      const uu = u + (n[i] - 0.5) * 0.006, vv = v + (n[(i + 9999) % n.length] - 0.5) * 0.005, y = vv * 12, cy = Math.floor(y), x = uu * 4 + (cy & 1) * 0.5, cx = mod(Math.floor(x), 8), ry = mod(cy, 24), d = Math.min(Math.min(fr(x), 1 - fr(x)) / 4, Math.min(fr(y), 1 - fr(y)) / 12);
      const j = 1 - sm(0.0035, 0.0065, d), t = hash(cx, ry, 3), dk = hash(cx, ry, 9), e = 1 - sm(0.005, 0.014, d);
      P.k[i] = (dk < 0.09 ? 0.62 : dk > 0.93 ? 1.28 : 1) * (1 + (t - 0.5) * 0.36) * (1 + (g[i] - 0.5) * 0.36 + (n[i] - 0.5) * 0.26) * (1 - e * 0.1); P.w[i] = (hash(cx, ry, 5) - 0.5) * 0.42;
      P.own(i, MOERTEL, j * (0.88 - (g[i] - 0.5) * 0.4)); if (j > 0.2) { const f = 1 + (g[i] - 0.5) * 0.4 + (a[i] - 0.5) * 0.4; P.r[i] = MOERTEL[0] * f; P.g[i] = MOERTEL[1] * f; P.b[i] = MOERTEL[2] * f; }
      P.h[i] = -j * 0.0055 + (1 - j) * ((hash(cx, ry, 6) - 0.5) * 0.002 + g[i] * 0.0016 - e * 0.0012); P.q[i] = 0.88 + j * 0.06;
    });
  },
  [M.WOOD](P) {
    const f1 = P.fbm(0.012, 3, 1, 0.6, 0.9), f2 = P.fbm(0.05, 3, 2, 0.5, 1.1), a = P.fbm(0.9, 3, 3), K = []; for (let b = 0; b < 16; b++) K.push([0.02 + P.R() * 0.085, P.R() * 2, 0.006 + P.R() * 0.01, P.R() < 0.75 ? 1 : 0]); P.ch = [1.08, 1, 0.86]; P.ao = 40; P.aoR = 0.012;
    P.each((u, v, i) => {
      const b = Math.floor(u * 8), x = u - b / 8, d = Math.min(x, 0.125 - x), gap = 1 - sm(0.002, 0.0055, d), [kx, ky, kr, on] = K[b]; let dv = Math.abs(v - ky); if (dv > 1) dv = 2 - dv;
      const kd = Math.hypot(x - kx, dv * 0.45) / kr, kn = on ? cl(1.7 - kd) : 0, bend = on ? Math.exp(-kd * 0.5) * 0.02 : 0, ring = Math.sin((x + bend * Math.sign(x - kx) + (f2[i] - 0.5) * 0.035 + hash(b, 1, 3)) * 420) * 0.5 + 0.5;
      P.k[i] = (1 + (hash(b, 2, 3) - 0.5) * 0.3) * (1 - ring * 0.12 - Math.max(0, f1[i] - 0.5) * 0.7 + (a[i] - 0.5) * 0.25) * (1 - sm(0, 0.8, kn) * 0.5) * (1 - gap * 0.8); P.w[i] = (hash(b, 4, 3) - 0.5) * 0.3 + kn * 0.25;
      P.h[i] = -gap * 0.008 - ring * 0.0004 - Math.max(0, f1[i] - 0.55) * 0.004 + (hash(b, 5, 3) - 0.5) * 0.003; P.q[i] = 0.82;
    });
  },
  [M.LEAVES](P) {
    const R = P.R; P.ch = [0.65, 1.18, 0.22]; P.k.fill(0.16); P.h.fill(-0.1); P.ao = 6; P.aoR = 0.05; P.q.fill(0.7); const N = 7400;
    for (let n = 0; n < N; n++) { const z = n / N, l = 0.018 + R() * 0.02, t = (0.35 + z * 0.85) * (0.75 + R() * 0.55), w = (R() - 0.35) * 0.6, ti = R() - 0.5; P.dab(R() * 2.4, R() * 2.4, l, l * (0.45 + R() * 0.15), R() * 6.283, (i, c, s, q) => { P.k[i] = t * (1 + s * ti * 0.5 + (Math.abs(q) < 0.1 ? 0.22 : 0) + q * 0.16); P.w[i] = w; P.h[i] = -0.1 + z * 0.1 + s * ti * 0.012 - q * q * 0.006; }); }
  },
  [M.METAL](P) { const s = P.fbm(0.01, 2, 1, 0.6, 0.5), a = P.fbm(0.7, 4, 2), d = P.fbm(0.05, 3, 3, 0.5, 1.2); P.each((u, v, i) => { P.k[i] = 1 + (s[i] - 0.5) * 0.1 + (a[i] - 0.5) * 0.14 - Math.max(0, d[i] - 0.62) * 0.7; P.h[i] = a[i] * 0.004 + s[i] * 0.0002; P.q[i] = 0.5 + (a[i] - 0.5) * 0.3; }); },
  [M.TILES](P) {
    const a = P.fbm(0.8, 4, 1), g = P.fbm(0.03, 3, 2, 0.6), m = P.fbm(0.11, 5, 3, 0.6); P.ao = 9; P.aoR = 0.045;
    P.each((u, v, i) => {
      const y = v / (2.4 / 7), cy = Math.floor(y), t = fr(y), x = fr(u / 0.3), cx = Math.floor(u / 0.3), p = Math.pow(0.5 + 0.5 * Math.cos((x - 0.16) * 6.283), 1.7), id = hash(cx, cy, 3), dk = hash(cx, cy, 8);
      const side = 1 - sm(0.006, 0.02, Math.abs(x - 0.36 + (x > 0.86 ? -1 : 0)) * 0.3), edge = 1 - sm(0, 0.05, t), sh = sm(0.86, 0.985, t);
      P.k[i] = (dk < 0.05 ? 0.66 : dk > 0.95 ? 1.24 : 1) * (1 + (id - 0.5) * 0.3) * (1 + (g[i] - 0.5) * 0.34 + (a[i] - 0.5) * 0.3) * (1 - side * 0.35) * (1 - sh * 0.62) * (1 + edge * 0.1) * (0.86 + p * 0.24); P.w[i] = (hash(cx, cy, 5) - 0.5) * 0.3;
      P.own(i, MOOS, sm(0.6, 0.72, m[i]) * sm(0.55, 0.15, t) * (1 - p) * 0.75); P.own(i, FLECHTE, sm(0.68, 0.84, m[(i + 40001) % m.length]) * 0.12);
      P.h[i] = p * 0.042 + (1 - t) * 0.024 - side * 0.006 + g[i] * 0.0014 - sh * 0.004; P.q[i] = 0.84;
    });
  },
  [M.FLATROOF](P) {
    const a = P.fbm(2.2, 6, 1, 0.55), g = P.fbm(0.03, 2, 2, 0.8), R = P.R; P.aoR = 0.05;
    P.each((u, v, i) => {
      const x = u, bx = Math.floor(x), d = fr(x), lap = Math.floor(v / 6 * 1 + hash(bx, 1, 2)), e = Math.exp(-d * 60), c = 1 - sm(0.006, 0.018, Math.min(d, 1 - d)), vj = 1 - sm(0.008, 0.02, Math.abs(fr(v / 6 + hash(bx, 2, 2) + 0.5) - 0.5) * 6);
      P.k[i] = (1 + (hash(bx, lap, 3) - 0.5) * 0.13 + (a[i] - 0.5) * 0.5 + (g[i] - 0.5) * 0.36) * (1 - c * 0.35 - vj * 0.3) * (1 + e * 0.08); P.w[i] = (a[i] - 0.5) * 0.3;
      P.h[i] = (d < 0.09 ? 0.005 : 0) + g[i] * 0.0022 + a[i] * 0.012; P.q[i] = 0.92;
    });
    for (let n = 0; n < 9; n++) { const rx = 0.25 + R() * 0.7, ry = rx * (0.5 + R() * 0.5), dk = 0.12 + R() * 0.16; P.dab(R() * 6, R() * 6, rx, ry, R() * 3, (i, c) => { P.k[i] *= 1 - dk * sm(0, 0.35, c) + 0.1 * Math.exp(-c * c * 700); }); }   // Pfützenränder
  },
  [M.SEAM](P) {
    const a = P.fbm(1, 4, 1, 0.5, 2.4), s = P.fbm(0.05, 3, 2, 0.5, 2), g = P.fbm(0.04, 2, 3); P.ao = 14; P.aoR = 0.03;
    P.each((u, v, i) => { const x = u / 0.6, d = Math.abs(fr(x + 0.5) - 0.5) * 0.6, r = 1 - sm(0.007, 0.012, d), c = Math.floor(x); P.k[i] = (1 + (hash(c, 1, 2) - 0.5) * 0.09 + (a[i] - 0.5) * 0.24 - Math.max(0, s[i] - 0.56) * 0.7 + (g[i] - 0.5) * 0.07) * (1 + r * 0.12); P.h[i] = r * 0.026 + a[i] * 0.012; P.q[i] = 0.52 + (s[i] - 0.5) * 0.4; });
  },
  [M.SLATE](P) {
    const l = P.fbm(0.08, 4, 1, 0.6), a = P.fbm(0.8, 4, 2), m = P.fbm(0.15, 4, 3), J = (c, r) => (hash(mod(c, 10), r, 11) - 0.5) * 0.42; P.ao = 22; P.aoR = 0.012;
    let cx, lx, wd; const col = (u, r) => { const x = u * 5 + (r & 1) * 0.5; cx = Math.floor(x); if (x < cx + J(cx, r)) cx--; else if (x >= cx + 1 + J(cx + 1, r)) cx++; const x0 = cx + J(cx, r); wd = cx + 1 + J(cx + 1, r) - x0; lx = (x - x0) / wd; };
    P.each((u, v, i) => {
      const y = v * 8 + (l[i] - 0.5) * 0.06; let ry = mod(Math.floor(y), 16), t = fr(y); col(u, ry); const arc = lx > 0.5 ? 0.42 * (lx * 2 - 1) ** 3 : 0; let under = 0; if (t < arc) { under = arc - t; ry = mod(ry - 1, 16); t = 1; col(u, ry); }   // runde Ferse unten rechts
      const id = mod(cx, 10), ex = Math.min(lx, 1 - lx) * wd / 5, gap = 1 - sm(0.0012, 0.0045, ex), sh = under ? 1 - sm(0, 0.14, under) : sm(0.88, 1, t), lo = under ? 0 : 1 - sm(0, 0.05, t - arc);
      P.k[i] = (1 + (hash(id, ry, 3) - 0.5) * 0.46) * (1 + (l[i] - 0.5) * 0.5 + (a[i] - 0.5) * 0.2) * (1 - gap * 0.4) * (1 - sh * 0.42) * (1 + lo * 0.16); P.w[i] = (hash(id, ry, 4) - 0.5) * 0.7; P.own(i, FLECHTE, sm(0.7, 0.86, m[i]) * 0.12);
      P.h[i] = (1 - t) * 0.009 + l[i] * 0.004 - gap * 0.003; P.q[i] = 0.66 + (l[i] - 0.5) * 0.3;
    });
  },
  [M.GRASS](P) {
    const R = P.R, a = P.fbm(0.8, 4, 1); P.ao = 14; P.aoR = 0.03; P.each((u, v, i) => { P.k[i] = 0.4 + a[i] * 0.2; P.h[i] = -0.03; }); const N = 21000;
    for (let n = 0; n < N; n++) { const z = n / N, l = 0.012 + R() * 0.03, dry = R() < 0.09, t = (0.5 + z * 0.8) * (0.7 + R() * 0.5), w = dry ? 0.7 : (R() - 0.5) * 0.35; P.dab(R() * 2.4, R() * 2.4, l, 0.0035 + R() * 0.0035, R() * 6.283, (i, c, s) => { P.k[i] = t * (0.82 + s * 0.26) * (dry ? 1.35 : 1); P.w[i] = w; P.h[i] = -0.03 + z * 0.03 + s * 0.006; }); }
    P.each((u, v, i) => { P.k[i] *= 0.8 + a[i] * 0.4; P.q[i] = 0.95; });
  },
  [M.SOIL](P) {
    const wv = P.fbm(0.12, 4, 5), c = cells(P.S, 34, 34, 7, 1, wv, 1.4), a = P.fbm(0.9, 6, 1, 0.6), g = P.fbm(0.03, 3, 2, 0.7), R = P.R; P.ao = 26; P.aoR = 0.03;
    P.each((u, v, i) => { const t = hash(c.id[i], 1, 2), st = sm(0, 0.3, c.edge[i]); P.k[i] = (0.72 + st * 0.2 + t * 0.2) * (1 + (a[i] - 0.5) * 0.7 + (g[i] - 0.5) * 0.4); P.w[i] = (a[i] - 0.5) * 0.4; P.h[i] = a[i] * 0.05 + st * t * 0.012 + g[i] * 0.005; P.q[i] = 0.97; });
    for (let n = 0; n < 420; n++) { const t = 0.7 + R() * 0.7; P.dab(R() * 3, R() * 3, 0.008 + R() * 0.02, 0.006 + R() * 0.013, R() * 3, (i, c, s, q) => { P.own(i, STEIN.map(x => x * t * (1 - q * 0.3)), 0.8); P.h[i] += Math.sqrt(c) * 0.01; }); }
  },
  [M.PLASTER](P) {
    const a = P.fbm(1.5, 5, 1, 0.5), g = P.fbm(0.012, 2, 2, 0.9), t = P.fbm(0.35, 3, 3), s = P.fbm(0.07, 3, 4, 0.5, 1.5), wv = P.fbm(0.3, 4, 6), c = cells(P.S, 5, 4, 23, 1, wv, 0.7); P.ao = 60; P.aoR = 0.015;
    P.each((u, v, i) => { const cr = (1 - sm(0.002, 0.007, c.edge[i])) * sm(0.56, 0.7, t[i]); P.k[i] = (1 + (a[i] - 0.5) * 0.11 + (g[i] - 0.5) * 0.17 + (t[i] - 0.5) * 0.05 - Math.max(0, s[i] - 0.58) * 0.24) * (1 - cr * 0.22); P.w[i] = (a[i] - 0.5) * 0.08; P.h[i] = g[i] * 0.0026 + t[i] * 0.004 - cr * 0.0015; P.q[i] = 0.94; });
  },
  [M.ASHLAR](P) {
    // Quader: sechs Lagen verschiedener Höhe, Blocklängen je Lage verschieden
    const Y = [0, 0.42, 0.95, 1.3, 1.85, 2.35, 3], L = []; for (let r = 0; r < 6; r++) { const x = [0]; while (x[x.length - 1] < 2.05) x.push(x[x.length - 1] + 0.55 + P.R() * 0.6); const k = 3 / (x[x.length - 1] + 0.75); L.push(x.map(q => q * k)); }
    const a = P.fbm(0.9, 5, 1), g = P.fbm(0.05, 4, 2, 0.75), s = P.fbm(0.08, 3, 4, 0.5, 1.4), off = Y.map((_, r) => hash(r, 7, 1) * 3); P.ao = 26; P.aoR = 0.025;
    P.each((u, v, i) => {
      let r = 0; while (r < 5 && v >= Y[r + 1]) r++; const x = mod(u + off[r], 3), l = L[r]; let b = l.length - 1; while (b > 0 && x < l[b]) b--; const x1 = b === l.length - 1 ? 3 : l[b + 1], d = Math.min(x - l[b], x1 - x, v - Y[r], Y[r + 1] - v), j = 1 - sm(0.003, 0.0085, d), e = 1 - sm(0.006, 0.026, d);
      P.k[i] = (1 + (hash(b, r, 3) - 0.5) * 0.26) * (1 + (g[i] - 0.5) * 0.32 + (a[i] - 0.5) * 0.2 - Math.max(0, s[i] - 0.57) * 0.6) * (1 - j * 0.38); P.w[i] = (hash(b, r, 5) - 0.5) * 0.3 + (a[i] - 0.5) * 0.2; P.own(i, MOERTEL, j * 0.35);
      P.h[i] = -j * 0.007 - e * e * 0.004 + g[i] * 0.004 + (hash(b, r, 6) - 0.5) * 0.004; P.q[i] = 0.9;
    });
  },
  [M.RUBBLE](P) {
    const wv = P.fbm(0.25, 4, 8), c = cells(P.S, 10, 15, 41, 0.86, wv, 0.5), g = P.fbm(0.06, 4, 2, 0.7), a = P.fbm(0.9, 4, 3); P.ao = 14; P.aoR = 0.035;
    P.each((u, v, i) => {
      const id = c.id[i], e = c.edge[i], j = 1 - sm(0.045, 0.1, e), t = hash(id, 1, 3), dome = sm(0.03, 0.34, e);
      P.k[i] = (1 + (t - 0.5) * 0.52) * (1 + (g[i] - 0.5) * 0.46 + (a[i] - 0.5) * 0.18); P.w[i] = (hash(id, 2, 3) - 0.5) * 0.6; P.own(i, MOERTEL, j * 0.62); if (j > 0) { const f = 0.86 + (g[i] - 0.5) * 0.5; P.r[i] = MOERTEL[0] * f; P.g[i] = MOERTEL[1] * f; P.b[i] = MOERTEL[2] * f; }
      P.h[i] = dome * (0.02 + t * 0.012) + g[i] * 0.007 - j * 0.004; P.q[i] = 0.92;
    });
  },
  [M.LAP](P) {
    const f = P.fbm(0.9, 3, 1, 0.5, 0.012), a = P.fbm(1, 4, 2), p = P.fbm(0.12, 4, 3); P.ao = 18; P.aoR = 0.012;
    P.each((u, v, i) => { const y = v * 8, cy = Math.floor(y), t = fr(y), sh = sm(0.84, 0.97, t), lo = 1 - sm(0, 0.05, t), jx = Math.abs(mod(u - hash(cy, 1, 2) * 2 + 1, 2) - 1), j = 1 - sm(0.0015, 0.0045, jx); P.k[i] = (1 + (hash(cy, 2, 2) - 0.5) * 0.07 + (f[i] - 0.5) * 0.12 + (a[i] - 0.5) * 0.12 - sm(0.68, 0.8, p[i]) * 0.1) * (1 - sh * 0.5) * (1 - j * 0.4) * (1 + lo * 0.05); P.h[i] = (1 - t) * 0.013 - j * 0.003 + f[i] * 0.0007; P.q[i] = 0.72; });
  },
  [M.LOGS](P) {
    const f = P.fbm(1, 4, 1, 0.55, 0.02), cr = P.fbm(0.7, 3, 2, 0.5, 0.012), a = P.fbm(0.8, 4, 3), K = []; for (let n = 0; n < 8; n++) K.push([P.R() * 2, 0.3 + P.R() * 0.4]); P.ch = [1.06, 1, 0.88]; P.ao = 5; P.aoR = 0.05;
    P.each((u, v, i) => {
      const y = v * 4 + (a[i] - 0.5) * 0.09, cy = mod(Math.floor(y), 8), t = fr(y), z = 2 * t - 1, rd = Math.sqrt(Math.max(0, 1 - z * z)), gap = 1 - sm(0.03, 0.085, Math.min(t, 1 - t)), c = sm(0.63, 0.7, cr[i]) * (1 - gap), [kx, ky] = K[cy]; let du = Math.abs(u - kx); if (du > 1) du = 2 - du; const kd = Math.hypot(du, (t - ky) * 0.25) / 0.022, kn = cl(1.6 - kd);
      P.k[i] = (1 + (hash(cy, 1, 2) - 0.5) * 0.28) * (0.62 + rd * 0.45) * (1 + (f[i] - 0.5) * 0.6) * (1 - c * 0.55) * (1 - kn * 0.4); P.w[i] = (hash(cy, 3, 2) - 0.5) * 0.3; P.own(i, ZEMENT, gap * 0.55); P.h[i] = rd * 0.07 - c * 0.007 + f[i] * 0.003; P.q[i] = 0.86;
    });
  },
  [M.CLAY](P) {
    const a = P.fbm(1.1, 5, 1, 0.55), g = P.fbm(0.03, 3, 2, 0.8), wv = P.fbm(0.4, 4, 6), c = cells(P.S, 9, 9, 13, 1, wv, 0.9), m = P.fbm(1.3, 3, 4), R = P.R; P.aoR = 0.03;
    P.each((u, v, i) => { const cr = (1 - sm(0.004, 0.02, c.edge[i])) * sm(0.5, 0.64, m[i]); P.k[i] = (1 + (a[i] - 0.5) * 0.36 + (g[i] - 0.5) * 0.22) * (1 - cr * 0.4); P.w[i] = (m[i] - 0.5) * 0.25; P.h[i] = a[i] * 0.035 + g[i] * 0.003 - cr * 0.006; P.q[i] = 0.97; });
    for (let n = 0; n < 2600; n++) { const t = 1.08 + R() * 0.3; P.dab(R() * 4, R() * 4, 0.014 + R() * 0.03, 0.0045, R() * 3.14, (i) => { P.k[i] *= t; P.h[i] += 0.0012; P.w[i] += 0.12; }); }
  },
  [M.MOSAIC](P) {
    const a = P.fbm(0.6, 4, 1), g = P.fbm(0.03, 2, 2); P.ao = 90; P.aoR = 0.006;
    P.each((u, v, i) => { const x = u * 10, y = v * 20, cx = Math.floor(x), cy = Math.floor(y), d = Math.min(Math.min(fr(x), 1 - fr(x)) / 10, Math.min(fr(y), 1 - fr(y)) / 20), j = 1 - sm(0.0018, 0.0042, d), e = 1 - sm(0.002, 0.006, d), t = hash(cx, cy, 3); P.k[i] = 1 + (t - 0.5) * 0.17 + (a[i] - 0.5) * 0.1 + (g[i] - 0.5) * 0.06; P.w[i] = (hash(cx, cy, 5) - 0.5) * 0.16; P.own(i, ZEMENT, j * 0.72); P.h[i] = -j * 0.0024 - e * 0.0005 + (hash(cx, cy, 6) - 0.5) * 0.0006 * (fr(x) - 0.5); P.q[i] = mix(0.42, 0.92, j); });
  },
  [M.CORR](P) {
    const a = P.fbm(0.7, 5, 1, 0.6), s = P.fbm(0.05, 3, 2, 0.5, 1.2), g = P.fbm(0.02, 2, 3); P.ao = 22; P.aoR = 0.03;
    P.each((u, v, i) => {
      const w = u / 0.076, c = Math.cos(w * 6.283), sheet = Math.floor(w / 10), lap = 1 - sm(0.002, 0.008, Math.abs(fr(w / 10 + 0.5) - 0.5) * 0.76), y = mod(v + hash(sheet, 1, 2) * 2.28, 2.28), hj = 1 - sm(0.003, 0.012, Math.min(y, 2.28 - y)), ru = sm(0.6, 0.76, a[i] + (s[i] - 0.5) * 0.5 + (1 - sm(0, 0.35, 2.28 - y)) * 0.12);
      P.k[i] = (1 + (hash(sheet, 2, 2) - 0.5) * 0.16 + (s[i] - 0.5) * 0.25 + (g[i] - 0.5) * 0.08) * (0.9 + 0.12 * c) * (1 - lap * 0.3 - hj * 0.35); P.own(i, ROST, ru * 0.7); P.own(i, ROST2, ru * sm(0.55, 0.7, g[i]) * 0.5);
      if (Math.abs(fr(w / 2 + 0.5) - 0.5) * 0.152 < 0.007 && Math.abs(fr(v / 0.57 + 0.5) - 0.5) * 0.57 < 0.007) { P.k[i] *= 0.7; P.h[i] += 0.003; } P.h[i] += c * 0.009; P.q[i] = mix(0.46, 0.95, ru);
    });
  },
  [M.THATCH](P) {
    const f = P.fbm(0.012, 3, 1, 0.7, 0.3), a = P.fbm(0.7, 5, 2, 0.55), m = P.fbm(0.5, 5, 3, 0.6), w = P.fbm(0.25, 3, 4); P.ao = 16; P.aoR = 0.03;
    P.each((u, v, i) => { const y = v / 0.3 + (w[i] - 0.5) * 0.5, t = fr(y), st = sm(0.72, 1, t), mo = sm(0.6, 0.74, m[i]); P.k[i] = (0.62 + f[i] * 0.76) * (1 + (a[i] - 0.5) * 0.5) * (1 - st * 0.16); P.w[i] = (a[i] - 0.5) * 0.4; P.own(i, MOOS.map(q => q * (0.6 + f[i] * 0.8)), mo * 0.6); P.h[i] = f[i] * 0.022 + (1 - t) * 0.014 + a[i] * 0.02; P.q[i] = 0.98; });
  },
  [M.BARREL](P) {
    const g = P.fbm(0.05, 4, 1, 0.65), m = P.fbm(0.14, 4, 2), a = P.fbm(0.9, 4, 3); P.ao = 7; P.aoR = 0.045;
    P.each((u, v, i) => {
      const x = u / 0.2, cx = Math.floor(x), lx = fr(x) - 0.5, y = v / 0.4, cy = Math.floor(y), t = fr(y), wd = 0.36 - t * 0.055, on = Math.abs(lx) < wd; let id, h, tt;
      if (on) { const q = lx / wd; h = 0.02 + Math.sqrt(1 - q * q) * 0.062 + (1 - t) * 0.018; id = cx + 40; tt = t; } else { const y2 = y + 0.5, c2 = Math.floor(y2); tt = fr(y2); const sx = fr(x + 0.5) - 0.5; h = -0.006 + sx * sx * 0.16 + (1 - tt) * 0.012; id = mod(Math.floor(x + 0.5), 12) + 80 + (c2 % 6) * 13; }
      const ry = on ? cy : 0, tn = hash(id, ry, 3), hu = hash(id, ry, 4), sh = sm(0.86, 0.98, tt), sd = on ? sm(0.72, 1, Math.abs(lx) / wd) : sm(0.2, 0.0, Math.abs(Math.abs(lx) - wd));
      P.k[i] = (hash(id, ry, 9) < 0.1 ? 0.62 : 1) * (1 + (tn - 0.5) * 0.52) * (1 + (g[i] - 0.5) * 0.5 + (a[i] - 0.5) * 0.2) * (1 - sh * 0.5) * (1 - sd * (on ? 0.3 : 0.55)) * (on ? 1.06 : 0.8); P.w[i] = (hu - 0.5) * 0.7; P.own(i, FLECHTE, sm(0.62, 0.8, m[i]) * 0.14); P.own(i, FLECHTE2, sm(0.68, 0.84, m[(i + 30011) % m.length]) * 0.16); P.h[i] = h + g[i] * 0.003; P.q[i] = 0.92;
    });
  },
  [M.SHINGLE](P) {
    const g = P.fbm(0.008, 1, 1), g2 = P.fbm(0.02, 2, 4), a = P.fbm(1, 4, 2), s = P.fbm(0.1, 3, 3, 0.5, 2); P.ao = 30; P.aoR = 0.012;
    P.each((u, v, i) => { const y = v * 7, cy = Math.floor(y), t = fr(y), x = u * 6 + hash(cy, 1, 2) * 12, cx = Math.floor(x), cut = hash(mod(cx, 12), cy, 6) * 0.35, lx = fr(x), up = lx < cut, id = mod(cx, 12) * 2 + (up ? 1 : 0), d = Math.min(lx, 1 - lx, Math.abs(lx - cut)) / 6, j = (1 - sm(0.001, 0.0045, d)) * (1 - sm(0.8, 1, t)), sh = sm(0.86, 0.97, t);
      P.k[i] = (1 + (hash(id, cy, 3) - 0.5) * 0.42) * (1 + (g[i] - 0.5) * 0.55 + (g2[i] - 0.5) * 0.3 + (a[i] - 0.5) * 0.24 - Math.max(0, s[i] - 0.6) * 0.6) * (1 - j * 0.35) * (1 - sh * 0.45); P.w[i] = (hash(id, cy, 4) - 0.5) * 0.4; P.h[i] = (1 - t) * 0.006 + (up ? 0.003 : 0) + g[i] * 0.0012; P.q[i] = 0.95; });
  },
  [M.BIBER](P) {
    const g = P.fbm(0.04, 4, 1, 0.65), a = P.fbm(0.9, 4, 2), m = P.fbm(0.16, 4, 3), H = 2.16 / 14; P.ao = 20; P.aoR = 0.014;
    P.each((u, v, i) => {
      let y = v / H, cy = Math.floor(y), t = fr(y), x = u / 0.18 + (cy & 1) * 0.5, q = 2 * fr(x) - 1; const arc = 0.34 * (1 - Math.sqrt(Math.max(0, 1 - q * q * 0.92))); let under = 0;
      if (t < arc) { under = arc - t; cy--; t += 1; x = u / 0.18 + (cy & 1) * 0.5; q = 2 * fr(x) - 1; }
      const cx = mod(Math.floor(x), 12), ry = mod(cy, 14), d = (1 - Math.abs(q)) * 0.09, gap = 1 - sm(0.0012, 0.0045, d), sh = under > 0 ? 1 - sm(0, 0.2, under) : sm(0.9, 1, t), lo = under > 0 ? 0 : 1 - sm(0, 0.07, t - arc), dk = hash(cx, ry, 9);
      P.k[i] = (dk < 0.08 ? 0.62 : dk > 0.94 ? 1.25 : 1) * (1 + (hash(cx, ry, 3) - 0.5) * 0.36) * (1 + (g[i] - 0.5) * 0.4 + (a[i] - 0.5) * 0.26) * (1 - gap * 0.55) * (1 - sh * 0.55) * (1 + lo * 0.1); P.w[i] = (hash(cx, ry, 5) - 0.5) * 0.4; P.own(i, MOOS, sm(0.63, 0.74, m[i]) * 0.5 * (1 - lo)); P.own(i, FLECHTE, sm(0.7, 0.86, m[(i + 20011) % m.length]) * 0.1);
      P.h[i] = (1.35 - t) * 0.013 - gap * 0.004 + g[i] * 0.0016 - q * q * 0.0015; P.q[i] = 0.88;
    });
  },
  // Wassergebundene Decke (Kieswege): festgetretener Sand mit feinem Splitt, ausgewaschene Stellen, einzelne lose Steine
  [M.SAND](P) {
    const a = P.fbm(1.1, 5, 1, 0.55), b = P.fbm(0.35, 4, 2, 0.6), g = P.fbm(0.016, 2, 3, 0.9), f = P.fbm(0.05, 3, 4, 0.7), R = P.R; P.ch = [1.05, 1, 0.9]; P.ao = 30; P.aoR = 0.02;
    P.each((u, v, i) => { const w = sm(0.42, 0.72, b[i]); P.k[i] = 1 + (a[i] - 0.5) * 0.34 + (g[i] - 0.5) * (0.3 + w * 0.5) + (f[i] - 0.5) * 0.34; P.w[i] = (a[i] - 0.5) * 0.4 + (f[i] - 0.5) * 0.2; P.h[i] = a[i] * 0.02 + b[i] * 0.008 + g[i] * (0.0014 + w * 0.003); P.q[i] = 0.96; });
    for (let n = 0; n < 5200; n++) {
      const x = R() * 3, y = R() * 3, at = b[mod(Math.floor(y / P.px), P.S) * P.S + mod(Math.floor(x / P.px), P.S)]; if (at < 0.36 + R() * 0.3) continue;
      const r = 0.004 + R() * R() * 0.011, t = 0.66 + R() * 0.8, w = (R() - 0.5) * 0.8; P.dab(x, y, r, r * (0.6 + R() * 0.35), R() * 3, (i, a1, b1, d) => { const e = 1 - (a1 * a1 + b1 * b1); P.k[i] = t * (0.82 + e * 0.24); P.w[i] = w; P.h[i] += r * 0.55 * Math.sqrt(e); P.q[i] = 0.88; });
    }
  },
  [M.ROCK](P) {
    const a = P.fbm(1.7, 7, 1, 0.55), b = P.fbm(1.1, 6, 2, 0.55), wv = P.fbm(0.8, 5, 6, 0.55), c = cells(P.S, 6, 8, 19, 1, wv, 1.5), g = P.fbm(0.05, 3, 4, 0.7); P.ao = 4; P.aoR = 0.12;
    P.each((u, v, i) => { const r1 = 1 - Math.abs(a[i] * 2 - 1), r2 = 1 - Math.abs(b[i] * 2 - 1), cr = 1 - sm(0.01, 0.07, c.edge[i]), pl = hash(c.id[i], 1, 2); P.k[i] = (0.75 + r2 * 0.25 + (pl - 0.5) * 0.22) * (1 + (g[i] - 0.5) * 0.46 + (b[i] - 0.5) * 0.5) * (1 - cr * 0.42); P.w[i] = (b[i] - 0.5) * 0.7; P.h[i] = r1 * 0.16 + r2 * 0.07 + pl * 0.05 + g[i] * 0.014 - cr * 0.05; P.q[i] = 0.95; });
  },
  [M.COBBLE](P) {
    const g = P.fbm(0.03, 3, 1, 0.7), a = P.fbm(1, 4, 2), w = P.fbm(0.1, 3, 5); P.ao = 16; P.aoR = 0.02;
    P.each((u, v, i) => {
      const y = v / 0.16 + (w[i] - 0.5) * 0.09, cy = mod(Math.floor(y), 16), x = u / 0.16 + (cy & 1) * 0.5 + (w[(i + 5555) % w.length] - 0.5) * 0.09, cx = mod(Math.floor(x), 16), sx = 0.9 + hash(cx, cy, 7) * 0.14, sy = 0.9 + hash(cx, cy, 8) * 0.12, qx = Math.abs(fr(x) * 2 - 1) / sx, qy = Math.abs(fr(y) * 2 - 1) / sy, d = Math.pow(Math.pow(qx, 5) + Math.pow(qy, 5), 0.2), st = 1 - sm(0.84, 0.97, d);
      P.k[i] = (1 + (hash(cx, cy, 3) - 0.5) * 0.4) * (1 + (g[i] - 0.5) * 0.5 + (a[i] - 0.5) * 0.2); P.w[i] = (hash(cx, cy, 5) - 0.5) * 0.44; P.own(i, DUNKEL, (1 - st) * 0.78); P.own(i, MOOS, (1 - st) * sm(0.55, 0.68, a[i]) * 0.6); P.h[i] = st * (0.012 + Math.sqrt(Math.max(0, 1 - d * d * 0.9)) * 0.014 + hash(cx, cy, 6) * 0.004) + g[i] * 0.002; P.q[i] = 0.82 + (1 - st) * 0.12;
    });
  },
  [M.HOLLOW](P) {
    const g = P.fbm(0.05, 4, 1, 0.65), n = P.fbm(0.1, 3, 2); P.ao = 22; P.aoR = 0.016;
    P.each((u, v, i) => {
      const y = v / 0.2 + (n[i] - 0.5) * 0.05, cy = mod(Math.floor(y), 12), t = fr(y), x = u / 0.3 + (cy & 1) * 0.5, cx = mod(Math.floor(x), 8), d = Math.min(Math.min(fr(x), 1 - fr(x)) * 0.3, Math.min(t, 1 - t) * 0.2), wj = 0.007 + n[(i + 7777) % n.length] * 0.008, j = 1 - sm(wj, wj + 0.004, d), rib = sm(0.55, 0.8, Math.sin(t * 6.283 * 6) * 0.5 + 0.5) * (1 - j);
      P.k[i] = (hash(cx, cy, 9) < 0.08 ? 0.7 : 1) * (1 + (hash(cx, cy, 3) - 0.5) * 0.32) * (1 + (g[i] - 0.5) * 0.4) * (1 - rib * 0.24); P.w[i] = (hash(cx, cy, 5) - 0.5) * 0.34; P.own(i, ZEMENT, j * 0.9); if (j > 0.1) { const f = 0.8 + (g[i] - 0.5) * 0.6; P.r[i] = ZEMENT[0] * f; P.g[i] = ZEMENT[1] * f; P.b[i] = ZEMENT[2] * f; } P.h[i] = -rib * 0.0026 + j * (n[i] - 0.45) * 0.012 + g[i] * 0.002; P.q[i] = 0.93;
    });
  },
};
export function feld(id, S) { const P = new Feld(id, S); (MAL[id] || MAL[M.PLAIN])(P); return P; }
