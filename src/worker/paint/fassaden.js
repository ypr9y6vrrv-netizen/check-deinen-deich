// Fassaden (4 Achsen × 4 Geschosse) und Erdgeschosse (4 Achsen × 4 Varianten), gezeichnet auf 512 gedachten Einheiten: 128 je Achse (≈ 3,2 m)
// und je Geschoss (≈ 3 m), y nach unten. Der Alphawert sagt, was ein Bildpunkt ist:
//   Glas 0,02 (dahinter zeigt der Shader einen Raum) · 0,1 hinter Glas (Gardine, Ware, Rollo) · 0,3 zurückliegend (Rahmen, Türen)
//   0,42 vorstehend mit eigener Farbe (Läden, Bänke, Schilder) · ab 0,55 Wand: nimmt Hausfarbe und Werkstoff an (weiß = unverändert)
import { M } from '../../shared/surf.js';
import { rng, cl } from './noise.js';

const GL = 0.02, VH = 0.1, RA = 0.3, VO = 0.42, WA = 0.86, SI = 0.96, KEEP = -1;
const HEX = new Map(), hex = (c) => { if (typeof c !== 'string') return c; let v = HEX.get(c); if (!v) { const n = parseInt(c, 16); HEX.set(c, v = [n >> 16 & 255, n >> 8 & 255, n & 255]); } return v; };
let S, K, D, R;   // Größe, Maßstab, Bild, Zufall
const px = (i, c, a, h) => { const q = 1 - a; D[i] = D[i] * q + c[0] * a; D[i + 1] = D[i + 1] * q + c[1] * a; D[i + 2] = D[i + 2] * q + c[2] * a; if (h >= 0) D[i + 3] = D[i + 3] * q + h * 255 * a; };
// Rechteck mit weichen Kanten; b: zweite Farbe unten (Verlauf)
function r(x, y, w, hh, col, h = KEEP, al = 1, b = null) {
  const x0 = x * K, x1 = (x + w) * K, y0 = y * K, y1 = (y + hh) * K, c = hex(col), e = b && hex(b), t = [0, 0, 0], X0 = Math.max(0, Math.floor(x0)), X1 = Math.min(S, Math.ceil(x1));
  for (let j = Math.max(0, Math.floor(y0)); j < y1 && j < S; j++) {
    const cy = Math.min(1, j + 1 - y0) - Math.max(0, j + 1 - y1); let q = c; if (e) { const f = cl((j + 0.5 - y0) / (y1 - y0)); for (let k = 0; k < 3; k++) t[k] = c[k] + (e[k] - c[k]) * f; q = t; }
    for (let i = X0; i < X1; i++) { const a = al * cy * (Math.min(1, i + 1 - x0) - Math.max(0, i + 1 - x1)); if (a > 0.996) { const p = (j * S + i) * 4; D[p] = q[0]; D[p + 1] = q[1]; D[p + 2] = q[2]; if (h >= 0) D[p + 3] = h * 255; } else if (a > 0) px((j * S + i) * 4, q, a, h); }
  }
}
const BLACK = [0, 0, 0], WHITE = [255, 255, 255];
const sh = (x, y, w, hh, a) => r(x, y, w, hh, a > 0 ? BLACK : WHITE, KEEP, Math.abs(a));
// Schattenverlauf nach unten (unter Vorsprüngen) bzw. zur Seite
const drop = (x, y, w, hh, a) => { for (let i = 0; i < hh; i += 1) sh(x, y + i, w, Math.min(1, hh - i), a * (1 - i / hh)); };
// Vieleck (gerade Teilstreifen, vierfach überabgetastet)
function poly(P, col, h = KEEP, al = 1) {
  const c = hex(col); let y0 = 1e9, y1 = -1e9; for (const p of P) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; } y0 *= K; y1 *= K;
  const A = new Float32Array(S);
  for (let j = Math.max(0, Math.floor(y0)); j < y1 && j < S; j++) {
    A.fill(0); let lo = S, hi = 0;
    for (let s = 0; s < 4; s++) {
      const y = (j + (s + 0.5) / 4) / K, X = []; for (let i = 0, k = P.length - 1; i < P.length; k = i++) { const a = P[k], b = P[i]; if ((a[1] > y) !== (b[1] > y)) X.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); }
      X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) { const a = Math.max(0, X[i] * K), b = Math.min(S, X[i + 1] * K); if (b <= a) continue; lo = Math.min(lo, Math.floor(a)); hi = Math.max(hi, Math.ceil(b)); for (let x = Math.floor(a); x < b; x++) A[x] += (Math.min(1, x + 1 - a) - Math.max(0, x + 1 - b)) / 4; }
    }
    for (let x = Math.max(0, lo); x < Math.min(S, hi); x++) if (A[x] > 0) px((j * S + x) * 4, c, Math.min(1, A[x]) * al, h);
  }
}
const ell = (cx, cy, rx, ry, col, h, al, a0 = 0, a1 = 6.2832) => { const P = [], n = 20; for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; P.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]); } poly(P, col, h, al); };
const line = (x0, y0, x1, y1, w, col, h, al) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2; poly([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], col, h, al); };
// Rechteck mit rundem (k = 1) oder flachem Bogen oben
const bogen = (x, y, w, hh, col, h, al, k = 1) => { const n = 14, P = [[x, y + hh], [x + w, y + hh]], ry = w / 2 * k; for (let i = 0; i <= n; i++) { const t = Math.PI * i / n; P.push([x + w / 2 + Math.cos(t) * w / 2, y + ry - Math.sin(t) * ry]); } poly(P, col, h, al); };
const pick = (L) => L[Math.floor(R() * L.length)];
const grey = (v) => [v, v, v];

// Glasscheibe; o.g: Gardine/Rollo/leer
function glas(x, y, w, hh, o) {
  r(x, y, w, hh, o.top || '46535e', GL, 1, o.bot || '171c21');
  const g = o.g;
  if (g === 'gardine') { const c = pick(['dedbd4', 'd3cabb', 'e6e4de', 'c9cdd0']), a = 0.62 + R() * 0.25, cw = w * (0.2 + R() * 0.14), one = R() < 0.25; for (const s of one ? [0] : [0, 1]) for (let q = 0; q < cw; q += 1.6) r(s ? x + w - q - 1.6 : x + q, y, 1.6, hh, grey(205 + ((q / 1.6) % 2) * 34), VH, a); r(x, y, w, hh, c, KEEP, 0.12); }
  else if (g === 'store') for (let q = 0; q < w; q += 1.8) r(x + q, y, 1.8, hh, grey(196 + ((q / 1.8) % 3) * 14), VH, 0.78);
  else if (g === 'rollo') { const b = hh * (0.25 + R() * 0.5); r(x, y, w, b, pick(['e3dfd4', 'c9c2b2', 'd6dadb', 'b9ae9a']), VH, 0.95); sh(x, y + b, w, 1.4, 0.4); }
  else if (g === 'lamellen') for (let q = 0; q < hh * o.lam; q += 2.4) { r(x, y + q, w, 1.7, 'cdcfce', VH, 0.95); sh(x, y + q + 1.7, w, 0.7, 0.4); }
  if (o.pflanze && R() < 0.3) { const cx = x + w * (0.25 + R() * 0.5), b = y + hh; r(cx - 2.4, b - 5, 4.8, 5, pick(['a8593c', 'dcd8cf', '55606a']), VH); for (let n = 0; n < 9; n++) ell(cx + (R() - 0.5) * 9, b - 7 - R() * 9, 2.1, 1.5, pick(['4d6b38', '5f7f45', '3f5a30']), VH, 0.95); }
  if (!o.flat) { r(x, y, w, Math.min(6, hh * 0.16), BLACK, KEEP, 0.42, null); poly([[x + w * 0.12, y + hh], [x + w * 0.55, y], [x + w * 0.78, y], [x + w * 0.35, y + hh]], WHITE, KEEP, 0.05); }
}
// Fenster: Laibung, Rahmen, Flügel, Sprossen, Rollladen, Bank. o: f Rahmenfarbe, n Flügel, k Oberlicht (Anteil), bx/by Sprossen je Flügel, s Bank, u Einfassung (Farbe, null = Wand), uw Breite, laden, rolle, bogen
const VOR = ['gardine', 'gardine', 'store', 'rollo', null, null, null];
function fen(x, y, w, hh, o = {}) {
  const f = o.f || 'eeeeea', fw = o.fw || 2.6, n = o.n || 2, uw = o.uw || 0, bank = o.s === undefined ? 'b4b1aa' : o.s, arc = o.bogen || 0;
  if (uw) { if (arc) bogen(x - uw, y - uw - arc * w / 2, w + 2 * uw, hh + uw + arc * w / 2, o.u || 'ffffff', o.u ? VO : SI, 1, arc); else r(x - uw, y - uw, w + 2 * uw, hh + 2 * uw, o.u || 'ffffff', o.u ? VO : SI); sh(x - uw, y - uw - (arc ? arc * w / 2 : 0), 0.7, hh + uw, 0.18); }
  if (arc) { bogen(x - 0.8, y - arc * w / 2 - 0.8, w + 1.6, hh + arc * w / 2 + 0.8, '8d8a84', 0.5, 1, arc); bogen(x, y - arc * w / 2, w, hh + arc * w / 2, f, RA, 1, arc); bogen(x + fw, y - arc * w / 2 + fw, w - 2 * fw, hh / 2, '39444d', GL, 1, arc); r(x + w / 2 - 0.8, y - arc * w / 2, 1.6, arc * w / 2, f, RA); r(x, y - 1, w, 2, f, RA); }
  else { r(x - 1, y - 1, w + 2, hh + 2, '8d8a84', 0.5); r(x, y, w, hh, f, RA); }
  sh(x, y, 0.8, hh, 0.12); sh(x, y + hh - 0.8, w, 0.8, 0.22);
  const iw = (w - fw * (n + 1)) / n, y1 = y + (arc ? 1 : fw), ih = hh - fw - (arc ? 1 : fw), g = o.g === undefined ? pick(VOR) : o.g, roll = o.rolle === undefined ? 0 : R() < o.rolle ? 0.15 + R() * 0.85 : 0;
  for (let q = 0; q < n; q++) {
    const X = x + fw + q * (iw + fw), P = { g, lam: 0.3 + R() * 0.7, pflanze: o.pflanze !== false, top: o.top, bot: o.bot };
    if (o.k) { const t = ih * o.k; glas(X, y1, iw, t - fw / 2, { ...P, g: null, pflanze: false }); glas(X, y1 + t + fw / 2, iw, ih - t - fw / 2, P); } else glas(X, y1, iw, ih, P);
    for (let b = 1; b <= (o.by || 0); b++) r(X, y1 + ih * b / (o.by + 1) - 0.6, iw, 1.2, f, RA); for (let b = 1; b <= (o.bx || 0); b++) r(X + iw * b / (o.bx + 1) - 0.6, y1, 1.2, ih, f, RA);
    sh(X + iw, y1, 0.6, ih, 0.2);
  }
  if (roll) { const b = ih * roll, c = o.rc || pick(['d8d6d0', 'c6c3bb', 'e0ddd6']); r(x + fw * 0.5, y1, w - fw, b, c, RA + 0.03); for (let q = 1.6; q < b; q += 1.7) sh(x + fw * 0.5, y1 + q, w - fw, 0.5, 0.26); sh(x + fw * 0.5, y1 + b, w - fw, 1.6, 0.4); }
  if (o.kasten) { r(x, y - 5, w, 5, o.kasten, VO); sh(x, y, w, 1.6, 0.3); }
  if (bank) { r(x - 2, y + hh, w + 4, 2.4, bank, VO); drop(x - 2, y + hh + 2.4, w + 4, 4, 0.26); }
  if (o.laeden) laden(x, y, w, hh, o.laeden, o.lw || w / 2, o.zu ? R() < o.zu : false, o.voll);
}
// Klappläden: offen neben dem Fenster oder geschlossen davor
function laden(x, y, w, hh, col, lw, zu, voll) {
  const eins = (X, W) => { r(X, y - 0.5, W, hh + 1, col, VO); r(X + W, y + 0.5, 1, hh, BLACK, KEEP, 0.25); if (voll) { for (let q = W / 4; q < W; q += W / 4) sh(X + q, y, 0.6, hh, 0.25); r(X, y + hh * 0.18, W, 2, col, VO); sh(X, y + hh * 0.18 + 2, W, 0.6, 0.3); sh(X, y + hh * 0.8, W, 0.6, 0.3); } else for (let q = 2.4; q < hh - 2; q += 2.1) { sh(X + 1.3, y + q, W - 2.6, 0.8, 0.3); sh(X + 1.3, y + q + 0.8, W - 2.6, 0.5, -0.12); } sh(X, y + hh / 2 - 0.8, W, 0.6, 0.2); };
  if (zu) { eins(x + 0.4, w / 2 - 0.6); eins(x + w / 2 + 0.2, w / 2 - 0.6); } else { eins(x - lw - 1, lw); eins(x + w + 1, lw); }
}
function tuer(x, y, w, hh, col, o = {}) {
  const f = o.f || 'dedcd6'; if (o.uw) { r(x - o.uw, y - o.uw, w + 2 * o.uw, hh + o.uw, o.u || 'ffffff', o.u ? VO : SI); }
  r(x - 1, y - 1, w + 2, hh + 1, '7d7a75', 0.5); r(x, y, w, hh, f, RA); let y0 = y + 2.4;
  if (o.ober) { glas(x + 2.4, y0, w - 4.8, o.ober, { flat: 1 }); y0 += o.ober + 2; }
  const n = o.n || 1, dw = (w - 4.8 - (n - 1)) / n, dh = y + hh - y0;
  for (let q = 0; q < n; q++) {
    const X = x + 2.4 + q * (dw + 1); r(X, y0, dw, dh, col, RA); sh(X, y0, 0.6, dh, 0.25);
    if (o.glas) { glas(X + dw * 0.2, y0 + 4, dw * 0.6, dh * o.glas, { g: o.glas > 0.7 ? null : 'store', flat: 1 }); if (o.glas < 0.7) { sh(X + dw * 0.18, y0 + dh * (o.glas + 0.12), dw * 0.64, dh * 0.3, 0.14); } }
    else if (o.bretter) for (let b = dw / 5; b < dw; b += dw / 5) sh(X + b, y0, 0.7, dh, 0.35);
    else for (const [a, b] of [[0.07, 0.4], [0.55, 0.36]]) { sh(X + dw * 0.16, y0 + dh * a, dw * 0.68, dh * b, 0.16); r(X + dw * 0.22, y0 + dh * a + 1.4, dw * 0.56, dh * b - 2.8, col, RA); sh(X + dw * 0.22, y0 + dh * a + dh * b - 2, dw * 0.56, 0.6, -0.25); }
    r(q || n === 1 ? X + (q ? 1.4 : dw - 3) : X + dw - 3, y0 + dh * 0.5, 1.5, 5, 'd0cfca', RA);
  }
  sh(x, y, w, 2, 0.25); r(x - 3, y + hh - 1.6, w + 6, 1.8, 'a5a29b', VO);
}
const cell = (fn) => { for (let f = 0; f < 4; f++) for (let q = 0; q < 4; q++) fn(q * 128, f * 128, q, f); };
const wand = (v = 255) => r(0, 0, 512, 512, grey(v), WA);
// Laufspuren unter Fensterbänken und Kanten
const spuren = (n, a) => { for (let q = 0; q < n; q++) { const x = R() * 510, y = R() * 512, w = 0.6 + R() * 2, l = 14 + R() * 60; for (let i = 0; i < l; i += 4) r(x, y + i, w, 4, '3c372d', KEEP, a * (1 - i / l)); } };
const gesims = (y, hh, ueber = 3) => { r(0, y, 512, hh, 'ffffff', 1); sh(0, y + hh * 0.45, 512, 0.7, 0.18); drop(0, y + hh, 512, ueber, 0.34); };
const gelaender = (x, y, w, hh, col, step = 3, h = VO) => { r(x, y, w, 1.5, col, h); r(x, y + hh - 1.4, w, 1.4, col, h); for (let q = 0; q <= w; q += step) r(x + Math.min(q, w - 0.8), y, 0.8, hh, col, h); };
const blumen = (x, y, w, L) => { r(x, y, w, 4, '7a4a34', VO); sh(x, y + 4, w, 1.4, 0.35); for (let n = 0; n < w * 1.1; n++) ell(x + R() * w, y - 1 - R() * 4, 1.1 + R(), 1 + R() * 0.8, R() < 0.45 ? pick(L) : pick(['4d6b38', '5f7f45', '3f5a30']), VO); };
const ROTBL = ['c8323a', 'd8484e', 'e2607a', 'f0ece6'];
const klima = (x, y, w = 20, hh = 13) => { r(x, y, w, hh, 'd9d9d4', VO); sh(x, y + hh, w, 2.4, 0.4); ell(x + w * 0.36, y + hh / 2, hh * 0.38, hh * 0.38, '5b5f61', VO); ell(x + w * 0.36, y + hh / 2, hh * 0.26, hh * 0.26, '8b8f90', VO); for (let q = 1.6; q < hh - 1; q += 1.6) sh(x + w * 0.7, y + q, w * 0.24, 0.6, 0.35); r(x + w - 2, y + hh, 0.9, 14, 'c9c9c4', VO); };
const balken = (x0, y0, x1, y1, w, c) => { line(x0, y0, x1, y1, w, c, VO); line(x0 + 0.5, y0 + w * 0.36, x1 + 0.5, y1 + w * 0.36, 0.7, BLACK, KEEP, 0.3); };
const loggia = (x, y, w, hh, o) => {   // Nische mit Balkontür, Brüstung und Leben
  r(x, y, w, hh, grey(118), 0.6); drop(x, y, w, hh * 0.7, 0.5); r(x, y, 5, hh, grey(150), 0.6); sh(x + w - 5, y, 5, hh, 0.25);
  const dw = w * 0.42; fen(x + 9, y + 9, dw, hh - 9, { n: 2, s: null, g: pick(VOR), rolle: 0.2, f: o.f }); fen(x + 16 + dw, y + 14, w - dw - 26, hh * 0.5, { n: 1, s: null, rolle: 0.2, f: o.f });
  if (R() < 0.45) { r(x + w * 0.62, y + hh - 30, 11, 2, pick(['e8e5dc', '7d5a3c']), VO); r(x + w * 0.62 + 4.8, y + hh - 28, 1.6, 28, '9a9a96', VO); } if (R() < 0.4) for (let n = 0; n < 26; n++) ell(x + 9 + R() * 18, y + hh - 30 - R() * 14, 1.8, 1.5, pick(['4d6b38', '5f7f45', '6f8f50']), VO);
  const by = y + hh - 38, c = o.c; if (o.glas) { r(x - 2, by, w + 4, 36, '9fb0b4', VO, 0.42); r(x - 2, by, w + 4, 1.6, 'c9cccc', VO); } else if (o.stab) gelaender(x - 2, by, w + 4, 37, c, 2.6); else { r(x - 3, by + 3, w + 6, 33, c, VO, 1); for (let q = 0; q < w + 6; q += 7) sh(x - 3 + q, by + 3, 0.7, 33, 0.16); r(x - 3, by, w + 6, 2, 'c9cbcb', VO); } r(x - 4, y + hh - 3, w + 8, 6, 'ffffff', SI); drop(x - 4, y + hh + 3, w + 8, 6, 0.36);
};

const F = {
  // ---------------------------------------------------------------- Mitteleuropa
  F_PLASTER() { wand(); spuren(60, 0.05); cell((x, y, q, f) => { const t = (q + f * 3) % 7; if (t === 5) fen(x + 47, y + 36, 34, 44, { n: 1, rolle: 0.25, uw: 2.4 }); else if (t === 3) fen(x + 23, y + 28, 82, 60, { n: 3, rolle: 0.25, uw: 2.4 }); else fen(x + 33, y + 28, 62, 60, { n: 2, rolle: 0.3, uw: 2.4 }); }); },
  F_ALTBAU() {
    wand();
    for (let f = 0; f < 4; f++) { const y = f * 128; if (f === 3 || f === 1) for (let q = 1; q < 8; q++) { sh(0, y + 14 + q * 14, 512, 1, 0.2); sh(0, y + 15 + q * 14, 512, 0.7, -0.2); } gesims(y, 6, 5); for (let q = 0; q < 512; q += 8) { r(q + 2, y + 6, 4, 3, 'ffffff', 1); sh(q + 2, y + 9, 4, 1.4, 0.3); } r(0, y + 11, 512, 2, 'ffffff', SI); }
    cell((x, y, q, f) => {
      const X = x + 41, Y = y + 34, w = 46, hh = 78; r(X - 7, Y - 5, w + 14, hh + 8, 'ffffff', SI); for (const s of [X - 7, X + w + 2.5]) { sh(s + 1, Y, 0.6, hh, 0.16); sh(s + 3.4, Y, 0.6, hh, 0.16); }
      if (f % 2 === 0) { poly([[X - 12, Y - 5], [X + w / 2, Y - 18], [X + w + 12, Y - 5]], 'ffffff', 1); poly([[X - 5, Y - 7], [X + w / 2, Y - 14.5], [X + w + 5, Y - 7]], 'c9c7c2', WA, 0.8); drop(X - 12, Y - 5, w + 24, 4, 0.36); } else { r(X - 11, Y - 11, w + 22, 5, 'ffffff', 1); drop(X - 11, Y - 6, w + 22, 4, 0.36); poly([[X + w / 2 - 4, Y - 6], [X + w / 2 + 4, Y - 6], [X + w / 2 + 2.6, Y + 1], [X + w / 2 - 2.6, Y + 1]], 'ffffff', 1); }
      fen(X, Y, w, hh, { n: 2, k: 0.27, f: pick(['f1efe8', 'f1efe8', '6b4f3a']), s: 'd9d6cd', g: pick(['gardine', 'gardine', 'store', null]) }); for (let b = 0; b < 6; b++) { r(X + 3 + b * 7.4, Y + hh + 4, 3, 7, 'ffffff', SI); sh(X + 6 + b * 7.4, Y + hh + 4, 1.4, 7, 0.22); }
    });
    spuren(40, 0.05);
  },
  F_BRICK() {
    wand(); for (let f = 0; f < 4; f += 2) { r(0, f * 128 + 2, 512, 5, 'e8e4e0', WA, 0.55); for (let q = 0; q < 512; q += 3.2) sh(q, f * 128 + 2, 0.7, 5, -0.35); sh(0, f * 128 + 7, 512, 1.2, 0.3); }
    cell((x, y, q, f) => { const wide = (q + f) % 4 === 2, w = wide ? 78 : 56, X = x + 64 - w / 2; r(X - 4, y + 21, w + 8, 9.6, 'd9cfc8', WA, 0.5); for (let b = 0; b <= w + 8; b += 3.1) sh(X - 4 + b, y + 21, 0.8, 9.6, -0.42); fen(X, y + 31, w, 57, { n: wide ? 3 : 2, by: (q + f * 5) % 3 === 0 ? 1 : 0, s: null, rolle: 0.12 }); r(X - 3, y + 89, w + 6, 4.4, 'cfc4bc', WA, 0.6); for (let b = 0; b <= w + 6; b += 3.1) sh(X - 3 + b, y + 89, 0.8, 4.4, -0.35); drop(X - 3, y + 93.4, w + 6, 4, 0.3); });
  },
  F_HOUSE() {
    wand(); spuren(26, 0.04);
    cell((x, y, q, f) => { const t = (q + f * 2) % 4, o = { rolle: 0.18, uw: 0 }; if (t === 0) fen(x + 28, y + 32, 72, 58, { ...o, n: 2 }); else if (t === 1) fen(x + 46, y + 38, 36, 42, { ...o, n: 1 }); else if (t === 2) fen(x + 20, y + 32, 88, 58, { ...o, n: 3 }); else { fen(x + 34, y + 30, 60, 60, { ...o, n: 2, by: 1, s: null }); blumen(x + 33, y + 88, 62, ROTBL); } });
  },
  F_TIMBER() {
    r(0, 0, 512, 512, 'ffffff', 0.8); const c = '4b3728', c2 = '553f2e';
    for (let f = 0; f < 4; f++) {
      const y = f * 128; for (let x = 0; x < 512; x += 64) balken(x + 0.5, y, x + 0.5, y + 128, 8, x % 128 ? c2 : c); for (const [x0, x1] of [[6, 58], [506, 454], [250, 200], [262, 312]]) if ((f + (x0 > 200 && x0 < 300 ? 1 : 0)) % 2 === 0) balken(x0, y + 110, x1, y + 12, 7, c2);
      balken(0, y + 62, 512, y + 62, 6, c2); balken(0, y + 112, 512, y + 112, 8, c); balken(0, y + 5, 512, y + 5, 11, c); for (let x = 8; x < 512; x += 32) { r(x, y + 116.5, 7, 6, '6b5140', VO); sh(x, y + 122.5, 7, 1.5, 0.4); }
    }
    cell((x, y, q) => { const o = { n: 2, by: 1, s: '5f4736', g: pick(['gardine', 'store', null]), f: 'f0ece2' }; if (q === 0 || q === 3) fen(x + (q ? 12 : 74), y + 22, 40, 48, o); else { fen(x + 11, y + 22, 42, 48, o); fen(x + 75, y + 22, 42, 48, o); if (R() < 0.5) blumen(x + 75, y + 70, 42, ROTBL); } });
  },
  F_ALTLAND() {   // Altes Land: weißes, enges Fachwerk mit gemusterten Ziegelgefachen, Obergeschoss leicht vorkragend
    r(0, 0, 512, 512, 'ffffff', 0.8); const c = 'eceadf';
    for (let f = 0; f < 4; f++) for (let q = 0; q < 16; q++) for (let j = 0; j < 2; j++) {   // Ziermuster in den Gefachen: Rauten, Fischgrät, Windmühle
      const x = q * 32 + 4, y = f * 128 + 14 + j * 50, t = (q * 3 + f * 2 + j * 4 + (q >> 2)) % 5; if (t === 0) { poly([[x + 12, y + 4], [x + 21, y + 21], [x + 12, y + 38], [x + 3, y + 21]], 'e9ddd2', WA, 0.75); poly([[x + 12, y + 11], [x + 17, y + 21], [x + 12, y + 31], [x + 7, y + 21]], '8a6a5c', WA, 0.6); } else if (t === 2) for (let b = 0; b < 9; b++) { line(x + 2, y + 6 + b * 4.6, x + 12, y + 1 + b * 4.6, 0.8, 'ffffff', KEEP, 0.55); line(x + 12, y + 1 + b * 4.6, x + 22, y + 6 + b * 4.6, 0.8, 'ffffff', KEEP, 0.55); } else if (t === 4) { line(x + 1, y, x + 23, y + 42, 1.6, 'e9ddd2', KEEP, 0.7); line(x + 23, y, x + 1, y + 42, 1.6, 'e9ddd2', KEEP, 0.7); }
    }
    for (let f = 0; f < 4; f++) { const y = f * 128; for (let x = 0; x < 512; x += 32) balken(x, y, x, y + 128, 6.4, c); balken(0, y + 60, 512, y + 60, 5.4, c); balken(0, y + 110, 512, y + 110, 6, c); balken(0, y + 5, 512, y + 5, 10, c); for (let x = 4; x < 512; x += 32) { r(x + 10, y + 113, 6.4, 8, 'f4f2ea', VO); sh(x + 10, y + 121, 6.4, 1.6, 0.4); } drop(0, y + 10, 512, 4, 0.3); }
    cell((x, y, q, f) => { if ((q + f) % 2) return; const o = { n: 2, by: 2, s: 'f0eee6', f: 'f4f2ea', fw: 2, g: pick(['gardine', 'store', null]) }; fen(x + 36, y + 18, 24.4, 40, { ...o, n: 1 }); fen(x + 68, y + 18, 24.4, 40, { ...o, n: 1 }); });
  },
  F_PANEL() {   // Plattenbau: Fugen, Fensterplatten, Loggien
    cell((x, y, q, f) => { r(x, y, 128, 128, grey(246 + ((q * 3 + f * 5) % 4) * 3), WA); });
    for (let q = 0; q <= 4; q++) { r(q * 128 - 1.1, 0, 2.2, 512, '8c8a85', 0.6); sh(q * 128 + 1.1, 0, 0.8, 512, -0.2); r(0, q * 128 - 1.1, 512, 2.2, '8c8a85', 0.6); drop(0, q * 128 + 1.1, 512, 3, 0.16); } spuren(110, 0.08);
    cell((x, y, q, f) => { if (q === 1) loggia(x + 8, y + 10, 112, 112, { c: ['c98b52', '6f93a5', 'c98b52', '9dae72'][f], f: 'f0f0ec' }); else fen(x + (q === 3 ? 38 : 24), y + 32, q === 3 ? 52 : 80, 56, { n: q === 3 ? 1 : 3, s: 'c9cac8', g: pick(VOR) }); });
  },
  F_BALCONY() { wand(); spuren(50, 0.05); cell((x, y, q, f) => { if (q === 1) loggia(x + 10, y + 12, 236, 108, { c: ['7f8d94', 'a29c90', '6d7f77', '93847a'][f], stab: f % 2, f: 'ececea' }); else if (q !== 2) fen(x + 30, y + 30, 68, 58, { n: 2, rolle: 0.25, uw: 2 }); }); },
  F_MODERN() {   // Neubau: große, bündige Fenster in Anthrazit, versetzt
    wand(); const a = '3a3e42'; cell((x, y, q, f) => { const t = (q * 3 + f * 5) % 6, o = { f: a, fw: 2, s: null, pflanze: true, g: pick([null, null, 'gardine', 'store']) }; if (t < 2) { fen(x + 14, y + 16, 100, 108, { ...o, n: 2 }); r(x + 14, y + 86, 100, 37, 'a9bcc0', VO, 0.3); r(x + 14, y + 85, 100, 1.5, 'c5c9ca', VO); } else if (t < 4) fen(x + 40, y + 16, 48, 106, { ...o, n: 1 }); else if (t === 4) fen(x + 12, y + 28, 104, 46, { ...o, n: 3 }); else { fen(x + 46, y + 18, 34, 70, { ...o, n: 1 }); r(x + 82, y + 18, 20, 70, '6a5a48', VO); for (let b = 0; b < 70; b += 3) sh(x + 82, y + 18 + b, 20, 0.8, 0.35); } sh(x, y + 127, 128, 0.7, 0.12); });
  },
  F_BAND() {
    wand(); for (let x = 0; x < 512; x += 64) { sh(x, 0, 1, 512, 0.3); sh(x + 1, 0, 0.8, 512, -0.25); }
    for (let f = 0; f < 4; f++) { const y = f * 128; r(0, y + 30, 512, 62, '4a4f53', RA); for (let q = 0; q < 8; q++) { glas(q * 64 + 2, y + 33, 28.6, 56, { g: R() < 0.3 ? 'lamellen' : null, lam: 0.3 + R() * 0.7 }); glas(q * 64 + 32.6, y + 33, 28.6, 56, { g: R() < 0.3 ? 'lamellen' : null, lam: 0.3 + R() * 0.7 }); } r(0, y + 92, 512, 2.4, 'c4c6c6', VO); drop(0, y + 94.4, 512, 5, 0.3); sh(0, y + 29, 512, 1, 0.3); sh(0, y + 1, 512, 0.9, 0.3); } spuren(40, 0.06);
  },
  F_GLASS() {
    r(0, 0, 512, 512, '6d767d', RA);
    for (let f = 0; f < 4; f++) for (let q = 0; q < 8; q++) { const x = q * 64, y = f * 128, t = R(); r(x + 2, y + 28, 60, 98, t < 0.25 ? '587085' : '465a6b', GL, 1, t < 0.25 ? '2a3843' : '1d2830'); if (R() < 0.26) for (let b = 0, e = 14 + R() * 66; b < e; b += 2.4) r(x + 2, y + 28 + b, 60, 1.8, 'b7baba', VH); r(x + 2, y + 2, 60, 24, '465765', 0.06, 1, '384753'); r(x + 2, y + 26, 60, 2, '8d969c', RA); sh(x + 62, y, 1, 128, 0.4); sh(x + 0.6, y, 0.9, 128, -0.3); }
  },
  F_HALL() {
    wand(250); r(0, 44, 512, 50, '9da3a6', RA); for (let q = 0; q < 16; q++) { glas(q * 32 + 1.4, 46, 29.2, 46, { top: '93a5ae', bot: '5d6a71', flat: 1 }); r(q * 32 + 1.4, 68.4, 29.2, 1.2, '9da3a6', RA); } r(0, 94, 512, 2, 'c9cccd', VO); drop(0, 96, 512, 5, 0.25);
    r(0, 0, 512, 8, '868c90', VO); drop(0, 8, 512, 5, 0.3); r(0, 462, 512, 50, 'a7a49e', VO); sh(0, 461, 512, 1.2, 0.5); for (let x = 0; x < 512; x += 128) sh(x, 462, 1, 50, 0.3); spuren(70, 0.08);
  },
  // ---------------------------------------------------------------- Süden, Westen, Norden Europas
  F_MED() {
    wand(); spuren(80, 0.08); const L = ['54705f', '6d5b44', '4f6d80', '7d7460'];
    cell((x, y, q, f) => { const c = L[(q >> 1) + (f >> 1) * 2]; if ((q * 3 + f) % 5 === 1) { fen(x + 42, y + 26, 44, 96, { n: 2, by: 2, f: 'e4ded0', s: null, laeden: c, lw: 21, zu: 0.3 }); gelaender(x + 36, y + 80, 56, 42, '2e3030', 3); r(x + 34, y + 121, 60, 3, 'f0ece2', SI); drop(x + 34, y + 124, 60, 4, 0.3); } else fen(x + 43, y + 32, 42, 64, { n: 2, by: 1, f: 'e4ded0', laeden: c, lw: 20.5, zu: 0.28, uw: 2 }); });
  },
  F_STONE() {   // Bruchstein: kleine Fenster mit hellen Gewänden, Holzstürze
    wand(); cell((x, y, q, f) => { const t = (q + f * 3) % 5, w = t === 3 ? 30 : 42, X = x + 64 - w / 2, hh = t === 3 ? 34 : 56, Y = y + 36; if (t === 1) { r(X - 7, Y - 9, w + 14, 9, '5a4634', VO); sh(X - 7, Y - 1, w + 14, 1, 0.4); } else r(X - 6, Y - 9, w + 12, 9, 'fffdf6', SI); for (let b = 0; b < 4; b++) for (const s of [0, 1]) { const bw = b % 2 ? 7 : 4.4; r(s ? X + w : X - bw, Y + b * hh / 4, bw, hh / 4 - 0.8, 'fffdf6', SI); } fen(X, Y, w, hh, { n: 2, by: 2, f: pick(['f0ede4', 'f0ede4', '5b7a8a', '6a4a36']), s: 'd9d3c5', laeden: t === 2 ? '5f7382' : null, lw: 20, voll: 1 }); });
  },
  F_SASH() {   // Schiebefenster: Sturz und Bank aus Stein, weiße Rahmen, feine Sprossen
    wand(); r(0, 0, 512, 3, 'fffdf8', SI); sh(0, 3, 512, 1, 0.25);
    cell((x, y, q, f) => { const X = x + 42, Y = y + 32, w = 44, hh = 68, t = (q + f) % 3; r(X - 5, Y - 9, w + 10, 8.4, 'fbf6ea', VO, 1); sh(X - 5, Y - 1.4, w + 10, 0.9, 0.35); r(X - 1, Y - 1, w + 2, hh + 2, '8d8a84', 0.5); r(X, Y, w, hh, 'f3f2ee', RA); for (const s of [0, 1]) { const gy = Y + 3 + s * (hh / 2 - 1), gh = hh / 2 - 4; glas(X + 3 + s * 0.6, gy, w - 6 - s * 1.2, gh, { g: s ? pick(['gardine', 'gardine', null]) : 'gardine', pflanze: s > 0 }); if (t < 2) { for (const b of t ? [0.5] : [1 / 3, 2 / 3]) r(X + 3 + (w - 6) * b - 0.5, gy, 1, gh, 'f3f2ee', RA); if (!t) r(X + 3, gy + gh / 2 - 0.5, w - 6, 1, 'f3f2ee', RA); } } sh(X, Y + hh / 2 + 1, w, 1, 0.35); r(X - 4, Y + hh, w + 8, 4, 'fbf6ea', VO); drop(X - 4, Y + hh + 4, w + 8, 4, 0.3); });
    r(508, 0, 3, 512, '3b3f42', VO); sh(511, 0, 1, 512, 0.3);
  },
  F_PARIS() {   // Pariser Mietshaus: französische Fenster, schmiedeeiserne Gitter, durchlaufender Balkon
    wand(); for (let y = 0; y < 512; y += 16) sh(0, y, 512, 0.7, 0.1);
    for (let f = 0; f < 4; f++) { gesims(f * 128, 5, 4); r(0, f * 128 + 8, 512, 1.4, 'ffffff', SI); }
    cell((x, y, q, f) => {
      const X = x + 41, Y = y + 24, w = 46, hh = 96; r(X - 6, Y - 6, w + 12, hh + 6, 'ffffff', SI); r(X - 9, Y - 10, w + 18, 4, 'ffffff', 1); drop(X - 9, Y - 6, w + 18, 3, 0.3); poly([[X + w / 2 - 5, Y - 8], [X + w / 2 + 5, Y - 8], [X + w / 2 + 3, Y + 3], [X + w / 2 - 3, Y + 3]], 'ffffff', 1);
      fen(X, Y, w, hh, { n: 2, k: 0.2, by: 1, f: 'eeece6', s: null, g: pick(['gardine', 'gardine', 'store', null]) }); if (R() < 0.6) for (const s of [X - 5, X + w - 1]) { r(s, Y, 6, hh, 'dcdad3', VO); for (let b = 2; b < hh; b += 2.2) sh(s + 0.6, Y + b, 4.8, 0.8, 0.25); }
      if (f % 2) { r(X - 8, Y + hh, w + 16, 3, 'ffffff', 1); gelaender(X - 6, Y + hh - 32, w + 12, 32, '24282a', 3.2); for (let b = 0; b < 5; b++) ell(X + 1 + b * 11, Y + hh - 17, 3.4, 4.6, '24282a', VO, 0.75); }
    });
    for (const f of [0, 2]) { const y = f * 128 + 118; r(0, y, 512, 5, 'ffffff', 1); drop(0, y + 5, 512, 6, 0.42); gelaender(0, y - 32, 512, 32, '24282a', 3.4); for (let q = 0; q < 512; q += 12) ell(q + 6, y - 17, 3.6, 5, '24282a', VO, 0.7); for (let q = 0; q < 512; q += 32) poly([[q + 12, y + 5], [q + 20, y + 5], [q + 18, y + 13], [q + 14, y + 13]], 'ffffff', 1); }
  },
  F_SIDING() {   // Holzhaus: Schiebefenster mit breiten weißen Rahmen, Läden
    wand(); cell((x, y, q, f) => { const t = (q + f) % 3, w = t === 1 ? 78 : 42, X = x + 64 - w / 2, Y = y + 30, hh = 64; r(X - 6, Y - 7, w + 12, hh + 14, 'f3f2ec', VO); r(X - 8, Y - 9, w + 16, 3.4, 'f7f6f1', VO); drop(X - 8, Y - 5.6, w + 16, 1.8, 0.25); for (const [a, b] of t === 1 ? [[X, 38], [X + 40, 38]] : [[X, w]]) for (const s of [0, 1]) { glas(a + 2, Y + 2 + s * (hh / 2), b - 4, hh / 2 - 4, { g: s ? pick(['gardine', null, null]) : pick(['gardine', 'rollo', null]), pflanze: s > 0 }); if (t !== 2) r(a + b / 2 - 0.6, Y + 2 + s * hh / 2, 1.2, hh / 2 - 4, 'f3f2ec', VO); r(a + 2, Y + hh / 2 - 1.8 + s * hh / 2, b - 4, 0.8, BLACK, KEEP, 0.25); } drop(X - 6, Y + hh + 7, w + 12, 3, 0.3); if (t === 0) for (const s of [X - 23, X + w + 7]) { r(s, Y - 2, 16, hh + 4, '3f4f5c', VO); for (let b = 2; b < hh; b += 2.4) sh(s + 1.4, Y + b, 13.2, 0.9, 0.3); } });
  },
  F_CHALET() {   // Alpenhaus: Holz, kleine Sprossenfenster, Läden mit Ausschnitt, Geranien
    wand(); for (let f = 0; f < 4; f++) { const y = f * 128; r(0, y + 114, 512, 10, 'd9c7b4', SI, 0.8); for (let q = 0; q < 512; q += 12) poly([[q, y + 124], [q + 6, y + 128], [q + 12, y + 124]], 'c9b49f', SI); drop(0, y, 512, 4, 0.3); }
    cell((x, y, q, f) => { const X = x + 44, Y = y + 32, c = f % 2 ? '4f6b45' : '8f2f2a'; fen(X, Y, 40, 48, { n: 2, by: 2, f: 'f3f1ea', u: 'f3f1ea', uw: 3.4, s: null, g: pick(['gardine', 'gardine', 'store']), laeden: c, lw: 19, voll: 1 }); for (const s of [X - 14.5, X + 53]) ell(s + 0.6, Y + 14, 2.2, 2.4, 'e9e2d2', VO); blumen(X - 5, Y + 50, 50, ROTBL); });
  },
  F_LOG() {   // Blockhaus: geschnitzte, bunte Fensterrahmen
    wand(); for (let f = 0; f < 4; f++) drop(0, f * 128, 512, 5, 0.3);
    cell((x, y, q, f) => { if ((q + f * 2) % 4 === 3) return; const X = x + 42, Y = y + 36, w = 44, hh = 54, c = ['e9ecec', '5f86a6', 'e9ecec', '6f8f6a'][f]; r(X - 7, Y - 3, w + 14, hh + 9, c, VO); poly([[X - 10, Y - 3], [X - 6, Y - 13], [X + w / 2, Y - 19], [X + w + 6, Y - 13], [X + w + 10, Y - 3]], c, VO); poly([[X + 2, Y - 5], [X + w / 2, Y - 14], [X + w - 2, Y - 5]], '9fb4c4', VO, 0.7); for (let b = 0; b < 6; b++) ell(X - 3.5, Y + 6 + b * 9, 1.4, 1.8, '7f95a5', VO, 0.7), ell(X + w + 3.5, Y + 6 + b * 9, 1.4, 1.8, '7f95a5', VO, 0.7); fen(X, Y, w, hh, { n: 2, by: 1, f: 'f3f1ea', s: null, g: pick(['gardine', 'gardine', null]) }); drop(X - 7, Y + hh + 6, w + 14, 3, 0.35); });
  },
  F_OSMAN() {   // Holzhaus mit dicht gereihten hohen Fenstern und dunklen Leisten (Osmanisch, Viktorianisch)
    wand(); const c = '5d4636'; for (let f = 0; f < 4; f++) { const y = f * 128; r(0, y + 118, 512, 7, c, VO); r(0, y, 512, 4, c, VO); drop(0, y + 125, 512, 3, 0.35); for (let q = 0; q < 512; q += 16) { r(q + 5, y + 108, 5, 10, c, VO); } }
    cell((x, y, q, f) => { for (const s of [10, 68]) { const X = x + s, Y = y + 24, w = 48, hh = 74; r(X - 3, Y - 3, w + 6, hh + 7, c, VO); fen(X + 5, Y + 2, w - 10, hh - 4, { n: 1, by: 0, k: 0.36, f: 'eeebe2', s: null, g: pick(['gardine', 'store', null]) }); if ((q + f + (s > 50 ? 1 : 0)) % 3 === 0) for (let k = 0; k < 12; k++) for (const g of [0, 1]) line(X + 5 + k * 3.4, Y + (g ? 70 : 34), X + 5 + k * 3.4 + 3, Y + (g ? 34 : 70), 0.6, c, VO, 0.8); } r(x + 61, y + 4, 5, 114, c, VO); r(x - 2.5, y + 4, 5, 114, c, VO); });
  },
  F_NYC() {   // Backstein mit Sandsteinstürzen, schwarze Schiebefenster, Klimageräte
    wand(); for (let f = 0; f < 4; f++) if (f % 2 === 0) { r(0, f * 128, 512, 4, 'f3e6d2', VO, 0.9); drop(0, f * 128 + 4, 512, 3, 0.35); }
    cell((x, y, q, f) => { const X = x + 41, Y = y + 34, w = 46, hh = 68; r(X - 6, Y - 11, w + 12, 10.4, 'dccbb2', VO); if (f % 2) { poly([[X + w / 2 - 4, Y - 13], [X + w / 2 + 4, Y - 13], [X + w / 2 + 3, Y - 0.6], [X + w / 2 - 3, Y - 0.6]], 'ead9bf', VO); } sh(X - 6, Y - 1.4, w + 12, 1, 0.4); r(X, Y, w, hh, '2e3133', RA); for (const s of [0, 1]) glas(X + 2.6, Y + 2.6 + s * hh / 2, w - 5.2, hh / 2 - 4.4, { g: s ? pick([null, 'gardine', null]) : pick(['rollo', 'rollo', 'gardine', null]), pflanze: s > 0 }); r(X - 5, Y + hh, w + 10, 4, 'dccbb2', VO); drop(X - 5, Y + hh + 4, w + 10, 5, 0.32); if (R() < 0.25) { r(X + 10, Y + hh - 17, 26, 17, 'c9cac6', VO); for (let b = 2; b < 15; b += 2) sh(X + 12, Y + hh - 17 + b, 22, 0.8, 0.35); sh(X + 10, Y + hh, 26, 3, 0.4); } });
  },
  // ---------------------------------------------------------------- Asien
  F_JAPAN() {   // Wohnhaus: Schiebefenster aus Aluminium, Milchglas, kleine Balkone, Lüfter
    wand(); for (let f = 0; f < 4; f++) sh(0, f * 128, 512, 1, 0.25);
    cell((x, y, q, f) => { const t = (q * 5 + f * 3) % 6, a = 'b9bcbd'; if (t === 0) { fen(x + 18, y + 20, 92, 96, { n: 2, f: a, fw: 2, s: null, g: 'store' }); r(x + 12, y + 82, 104, 38, 'ffffff', SI); sh(x + 12, y + 82, 104, 1, -0.4); r(x + 12, y + 79, 104, 2.6, 'c9cccd', VO); drop(x + 12, y + 120, 104, 5, 0.35); } else if (t < 3) { fen(x + 28, y + 32, 72, 48, { n: 2, f: a, fw: 2, s: 'c4c6c6', g: pick(['store', 'store', 'gardine']) }); if (t === 2) gelaender(x + 26, y + 60, 76, 24, 'a9adae', 3.4); } else if (t < 5) { r(x + 48, y + 38, 32, 30, a, RA); r(x + 50, y + 40, 28, 26, 'aab4b8', VH, 1, '8b979c'); for (let b = 0; b < 26; b += 3) r(x + 50, y + 40 + b, 28, 0.8, 'c9d0d2', VH); } else { fen(x + 40, y + 34, 48, 44, { n: 2, f: a, fw: 2, g: 'store' }); r(x + 98, y + 24, 9, 9, 'd9dad8', VO); sh(x + 98, y + 33, 9, 1.6, 0.4); } });
    r(4, 0, 2.6, 512, 'c4c0b6', VO); sh(6.6, 0, 1, 512, 0.25);
  },
  F_SHOJI() {   // altes japanisches Haus: Ständerwerk, Papierwände, Holzgitter
    wand(); const c = '4a382b'; for (let f = 0; f < 4; f++) { const y = f * 128; r(0, y, 512, 8, c, VO); drop(0, y + 8, 512, 6, 0.4); r(0, y + 116, 512, 6, c, VO); }
    cell((x, y, q, f) => { r(x - 3.5, y, 7, 128, c, VO); if ((q + f) % 2 === 0) { r(x + 10, y + 24, 108, 92, c, RA); for (let p = 0; p < 4; p++) { r(x + 12 + p * 26.4, y + 26, 24.6, 88, 'efe9da', VH); for (let b = 1; b < 4; b++) r(x + 12 + p * 26.4 + b * 6.1, y + 26, 0.8, 88, c, RA); for (let b = 1; b < 7; b++) r(x + 12 + p * 26.4, y + 26 + b * 12.6, 24.6, 0.8, c, RA); r(x + 12 + p * 26.4, y + 96, 24.6, 18, '6a5140', RA); } } else { r(x + 14, y + 34, 100, 46, '2b231d', RA); for (let b = 0; b < 100; b += 3.6) { r(x + 14 + b, y + 34, 1.9, 46, '5a4535', VO); } r(x + 12, y + 32, 104, 3, c, VO); r(x + 12, y + 79, 104, 3, c, VO); r(x + 6, y + 88, 116, 28, '5a4535', VO); for (let b = 0; b < 116; b += 12) sh(x + 6 + b, y + 88, 0.8, 28, 0.35); } });
    r(509, 0, 3, 512, c, VO);
  },
  F_CHINA() {   // graue Ziegel, rote Säulen, Gitterfenster
    wand(); const c = '7a2f24', g = '3f5a4c'; for (let f = 0; f < 4; f++) { const y = f * 128; r(0, y, 512, 6, g, VO); for (let q = 0; q < 512; q += 21.33) { r(q + 4, y + 6, 13, 5, q % 42 < 20 ? '35607a' : '8f3a2a', VO); } r(0, y + 11, 512, 4, c, VO); drop(0, y + 15, 512, 6, 0.4); }
    cell((x, y, q, f) => { r(x - 4, y + 11, 8, 117, c, VO); sh(x + 2, y + 11, 2, 117, 0.25); if ((q + f) % 2 === 0) { r(x + 12, y + 26, 104, 100, c, VO); for (let p = 0; p < 4; p++) { const X = x + 15 + p * 25; r(X, y + 30, 22.5, 60, 'd9cfb4', VH); for (let b = 0; b < 5; b++) { r(X + b * 5.4, y + 30, 1, 60, c, RA); } for (let b = 0; b < 11; b++) r(X, y + 30 + b * 5.8, 22.5, 1, c, RA); sh(X + 2, y + 95, 18.5, 26, 0.2); r(X + 5, y + 99, 12.5, 18, '8a3a2c', VO); } } else { const X = x + 34, Y = y + 40; r(X - 4, Y - 4, 68, 56, 'c9c4b8', VO); r(X, Y, 60, 48, 'd9cfb4', VH); for (let b = 0; b <= 6; b++) { r(X + b * 9.8, Y, 1.4, 48, c, RA); r(X, Y + b * 7.8, 60, 1.4, c, RA); } } });
  },
  F_ASIA() {   // Fliesenfassade: vergitterte Fenster, Klimageräte, Wäsche, Vordächer
    wand(); spuren(130, 0.1); for (let f = 0; f < 4; f++) { sh(0, f * 128, 512, 1.4, 0.3); }
    cell((x, y, q, f) => {
      const t = (q * 3 + f * 5) % 5, X = x + 24, Y = y + 34, w = 80, hh = 54; fen(X, Y, w, hh, { n: 3, f: 'b4b7b8', fw: 2, s: null, k: 0.28, g: pick(VOR) });
      if (t < 2) { r(X - 5, Y - 5, w + 10, 1.4, 'a9adad', VO); for (let b = 0; b <= 9; b++) r(X - 5 + b * 9.9, Y - 5, 1, hh + 14, 'a9adad', VO); for (let b = 1; b <= 6; b++) r(X - 5, Y - 5 + b * 11.2, w + 10, 1, 'a9adad', VO); r(X - 5, Y + hh + 4, w + 10, 5, '9a9d9b', VO); drop(X - 5, Y + hh + 9, w + 10, 5, 0.4); if (R() < 0.6) for (let b = 0; b < 5; b++) ell(X + 8 + R() * 62, Y + hh, 4, 4 + R() * 4, pick(['4d6b38', '5f7f45', '3f5a30']), VO); }
      else { r(X - 5, Y - 8, w + 10, 5, t === 3 ? '6f9a8a' : 'c9c6be', VO); drop(X - 5, Y - 3, w + 10, 7, 0.42); }
      if (t === 2 || t === 4) klima(X + 8 + (q % 2) * 44, Y + hh + 9, 22, 14); if (t === 3) { r(X, Y + hh + 5, w, 0.7, 'd0d0cc', VO); for (let b = 0; b < 6; b++) r(X + 3 + b * 13, Y + hh + 5.5, 7 + R() * 4, 10 + R() * 9, pick(['c94f4a', 'e9e6df', '4a6fa0', 'd9b45a', '7f8f9a', 'e6c9d0']), VO); }
    });
    for (const x of [2, 252]) { r(x, 0, 3.4, 512, 'cfcac0', VO); sh(x + 3.4, 0, 1.2, 512, 0.3); }
  },
  F_INDIA() {   // farbiger Putz, Betonvordächer, Gitter, Balkonnischen, aufgemalte Bänder
    wand(); spuren(120, 0.1); for (let f = 0; f < 4; f++) { r(0, f * 128 + 116, 512, 8, 'c9b9a6', WA, 0.7); sh(0, f * 128 + 124, 512, 1.4, 0.3); }
    cell((x, y, q, f) => { if (q === 2) { r(x + 6, y + 14, 116, 108, grey(120), 0.6); drop(x + 6, y + 14, 116, 70, 0.5); tuer(x + 16, y + 34, 36, 86, pick(['6a4430', '4a6a7a', '7a5a3a']), { n: 2, f: 'd9d2c4' }); fen(x + 64, y + 44, 44, 44, { n: 2, f: '8a6a4a', s: null }); gelaender(x + 2, y + 86, 124, 34, pick(['3a3d3f', 'c9c4b8', '7a3a30']), 4); for (let b = 0; b < 8; b++) ell(x + 10 + b * 15.4, y + 103, 5, 9, '3a3d3f', VO, 0.35); r(x, y + 119, 128, 5, 'ffffff', SI); drop(x, y + 124, 128, 4, 0.4); return; } const X = x + 40, Y = y + 40, w = 48, hh = 52; r(X - 8, Y - 11, w + 16, 5, 'f2ece0', SI); drop(X - 8, Y - 6, w + 16, 9, 0.46); fen(X, Y, w, hh, { n: 2, k: 0.3, f: pick(['7a5636', 'd9d2c4', '4f6f86']), u: 'f3ecdc', uw: 3.4 }); for (let b = 1; b < 6; b++) r(X, Y + b * hh / 6 - 0.5, w, 1, '34383a', VO); for (let b = 1; b < 4; b++) r(X + b * w / 4 - 0.5, Y, 1, hh, '34383a', VO); });
  },
  F_TROPEN() {   // Holz, Lamellenläden, breite Öffnungen
    wand(); for (let f = 0; f < 4; f++) { r(0, f * 128, 512, 5, 'f0ede4', VO); drop(0, f * 128 + 5, 512, 6, 0.35); }
    cell((x, y, q, f) => { const c = ['f0ede4', '6f8f86', 'e9e2d0', '7a5a40'][(q + f) % 4]; if ((q + f) % 3 === 0) { r(x + 16, y + 26, 96, 90, 'efece2', VO); for (let p = 0; p < 4; p++) { r(x + 19 + p * 23, y + 29, 21, 86, c, RA); for (let b = 2; b < 84; b += 2.6) { sh(x + 20.4 + p * 23, y + 29 + b, 18.2, 1.1, 0.36); } } } else { fen(x + 38, y + 34, 52, 56, { n: 2, by: 3, f: 'efece2', u: 'efece2', uw: 4, laeden: c, lw: 24, zu: 0.2 }); } });
  },
  // ---------------------------------------------------------------- Naher Osten, Afrika, Lateinamerika
  F_ARAB() {   // Bogenfenster, Gipsornamente, Holzerker
    wand(); spuren(50, 0.06); for (let f = 0; f < 4; f++) { const y = f * 128 + 116; r(0, y, 512, 9, 'fffdf4', SI, 0.9); for (let q = 0; q < 512; q += 10) poly([[q, y + 8], [q + 5, y + 1], [q + 10, y + 8]], 'c4b496', WA, 0.55); }
    cell((x, y, q, f) => {
      if ((q + f * 2) % 4 === 1) { const c = '6a4a32'; r(x + 24, y + 20, 80, 88, c, VO); poly([[x + 20, y + 20], [x + 28, y + 11], [x + 100, y + 11], [x + 108, y + 20]], c, VO); drop(x + 24, y + 108, 80, 8, 0.45); sh(x + 98, y + 20, 6, 88, 0.25); for (let p = 0; p < 3; p++) for (let j = 0; j < 3; j++) { const X = x + 28 + p * 25, Y = y + 24 + j * 27; r(X, Y, 22, 24, '2c211a', RA); for (let b = 0; b <= 6; b++) { line(X + b * 3.7, Y, X, Y + b * 4, 0.8, '8a6445', VO); line(X + 22 - b * 3.7, Y, X + 22, Y + b * 4, 0.8, '8a6445', VO); line(X + b * 3.7, Y + 24, X, Y + 24 - b * 4, 0.8, '8a6445', VO); line(X + 22 - b * 3.7, Y + 24, X + 22, Y + 24 - b * 4, 0.8, '8a6445', VO); } } }
      else for (const s of (q + f) % 2 ? [64] : [38, 90]) { const w = 32, X = x + s - w / 2, Y = y + 52; bogen(X - 4, Y - 22, w + 8, 80, 'fffdf4', SI); fen(X, Y, w, 54, { n: 2, by: 2, f: '6f5238', s: 'e2d6bd', bogen: 1, g: pick(['store', null]) }); for (const [a, c] of [[0.6, 'c94f3a'], [1.35, 'd9a83a'], [2.1, '3f7a9a']]) ell(X + w / 2 + Math.cos(a) * 9, Y - Math.sin(a) * 8, 2.7, 2.7, c, VH); }
    });
  },
  F_ADOBE() {   // Lehm: kleine tiefe Öffnungen, Balkenköpfe
    wand(); for (let f = 0; f < 4; f++) for (let q = 0; q < 512; q += 26 + (f % 2) * 6) { const X = q + 6 + R() * 5; ell(X, f * 128 + 14, 3.4, 3.4, '6a5038', VO); ell(X - 0.6, f * 128 + 13.4, 2.1, 2.1, '8a6c4c', VO); drop(X - 3, f * 128 + 18, 7, 8, 0.4); }
    cell((x, y, q, f) => { const t = (q * 3 + f) % 5; if (t === 1) return; const w = t === 3 ? 22 : 34, X = x + 64 - w / 2, Y = y + 46, hh = t === 3 ? 24 : 42; r(X - 2, Y - 2, w + 4, hh + 4, '6b5d4c', 0.6); r(X - 5, Y - 7, w + 10, 5, '6a5038', VO); fen(X, Y, w, hh, { n: 2, by: t === 3 ? 0 : 1, f: pick(['5f86a0', '6a5038', '4f7f78']), s: null, g: null, pflanze: false }); });
  },
  F_COLONIAL() {   // hohe Fenster mit Gittern, breite helle Rahmen, Gesims
    wand(); spuren(70, 0.07); for (let f = 0; f < 4; f++) { r(0, f * 128, 512, 7, 'fffef8', VO); sh(0, f * 128 + 4, 512, 0.8, 0.2); drop(0, f * 128 + 7, 512, 5, 0.32); }
    cell((x, y, q, f) => { const X = x + 42, Y = y + 28, w = 44, hh = 88, c = pick(['5f4634', '3f5f52', '6a4a36', '4a6072']); r(X - 8, Y - 7, w + 16, hh + 9, 'fffef8', VO); r(X - 11, Y - 11, w + 22, 4.4, 'fffef8', VO); drop(X - 11, Y - 6.6, w + 22, 2.4, 0.25); r(X, Y, w, hh, c, RA); if ((q + f) % 3 === 0) { for (const s of [0, 1]) { r(X + 1.4 + s * w / 2, Y + 2, w / 2 - 2.4, hh - 3, c, RA); for (let b = 5; b < hh - 6; b += 2.4) sh(X + 3 + s * w / 2, Y + b, w / 2 - 6, 1, 0.3); } } else for (const s of [0, 1]) { glas(X + 3 + s * w / 2, Y + 4, w / 2 - 6, hh * 0.62, { g: pick(['gardine', null]), pflanze: false }); r(X + 3 + s * w / 2, Y + 4 + hh * 0.2, w / 2 - 6, 1.2, c, RA); sh(X + 4 + s * w / 2, Y + hh * 0.74, w / 2 - 8, hh * 0.19, 0.25); } if ((q + f) % 2) { gelaender(X - 7, Y + hh - 38, w + 14, 38, '26292b', 3.4); r(X - 9, Y + hh, w + 18, 3.4, 'fffef8', VO); drop(X - 9, Y + hh + 3.4, w + 18, 4, 0.35); } });
  },
  F_ROHBAU() {   // Betonrahmen mit Hohlziegeln, einfache Fenster, manche Öffnung leer
    wand(); cell((x, y) => { r(x, y, 128, 15, 'aba79f', VO); sh(x, y + 14, 128, 1.2, 0.35); r(x - 7, y, 14, 128, 'b2aea6', VO); }); r(505, 0, 7, 512, 'b2aea6', VO); for (let n = 0; n < 60; n++) r(R() * 512, Math.floor(R() * 4) * 128 + R() * 14, 2 + R() * 10, 0.8, '6d6a64', KEEP, 0.4); spuren(60, 0.1);
    cell((x, y, q, f) => { const t = (q * 3 + f * 5) % 6; if (t === 5) return; if (t === 4) { r(x + 34, y + 40, 60, 60, '1f1c1a', RA, 1, '2f2b27'); r(x + 34, y + 40, 60, 3, '7a5a3c', RA); return; } const w = t === 1 ? 36 : 58, X = x + 66 - w / 2, Y = y + 42; r(X - 3, Y - 4, w + 6, 4, 'b2aea6', VO); fen(X, Y, w, 48, { n: 2, f: pick(['c4c8c9', '7a5a3c', '3a3e42']), s: 'aba79f', g: pick(['gardine', null, 'rollo']) }); if (t === 0) for (let b = 1; b < 8; b++) r(X + b * w / 8, Y, 0.9, 48, '2e3133', VO); });
  },
  F_AFRIKA() {   // Putz mit gemaltem Sockel, Lamellenfenster, Gitter, Lüftungssteine
    wand(); spuren(100, 0.09); for (let f = 0; f < 4; f++) { r(0, f * 128 + 96, 512, 32, 'b9a48c', WA, 0.8); r(0, f * 128 + 95, 512, 1.4, '8a7a68', WA, 0.8); }
    cell((x, y, q, f) => { const t = (q + f * 3) % 4; if (t === 3) { for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) { r(x + 42 + a * 9, y + 34 + b * 9, 8, 8, 'efe9dc', VO); poly([[x + 46 + a * 9, y + 35.4 + b * 9], [x + 48.6 + a * 9, y + 38 + b * 9], [x + 46 + a * 9, y + 40.6 + b * 9], [x + 43.4 + a * 9, y + 38 + b * 9]], '26221e', RA); } return; } const w = t === 1 ? 70 : 46, X = x + 64 - w / 2, Y = y + 36; r(X - 3.4, Y - 3.4, w + 6.8, 57, 'efe9dc', VO); r(X, Y, w, 50, 'c9c6be', RA); const n = t === 1 ? 3 : 2; for (let p = 0; p < n; p++) for (let b = 0; b < 8; b++) { r(X + 1.6 + p * w / n, Y + 2 + b * 6, w / n - 3.2, 4.8, '55656c', GL, 1, '2c363b'); sh(X + 1.6 + p * w / n, Y + 6.8 + b * 6, w / n - 3.2, 1.1, -0.45); } for (let b = 1; b < w / 8; b++) r(X + b * 8, Y - 1, 1, 52, pick(['2f3335', '2f3335', 'e9e4d8']), VO); r(X - 6, Y + 53.6, w + 12, 3, 'd9d2c4', VO); drop(X - 6, Y + 56.6, w + 12, 4, 0.32); });
  },
  F_KUBUS() {   // weiße Würfel: wenige kleine Fenster, blaue Läden
    wand(); cell((x, y, q, f) => { const t = (q * 3 + f * 5) % 7; if (t > 4) return; const c = pick(['3f6f9f', '4a7fa8', '5f8f8a', '3f6f9f']); if (t === 0) { tuer(x + 48, y + 48, 32, 76, c, { bretter: 1, f: c }); return; } const w = t === 2 ? 22 : 32, hh = t === 2 ? 26 : 42, X = x + 64 - w / 2, Y = y + 44; fen(X, Y, w, hh, { n: 2, by: 1, f: c, s: 'ffffff', laeden: t === 1 || t === 4 ? c : null, lw: w / 2, zu: 0.35, voll: 1 }); });
  },
};
// ---------------------------------------------------------------- Erdgeschosse: Variante v liegt bei v/4 … (v+1)/4 von unten
const row = (v) => (3 - v) * 128;
const heim = (o) => {   // 0/1 Eingangsseite, 2 Gartenseite, 3 Seitenwand
  wand(); const dc = ['5b6b58', '6b3f2f', '3f4c5c', 'e2e0da'];
  for (let v = 0; v < 4; v++) {
    const y = row(v); if (o.sockel) { r(0, y + 112, 512, 16, o.sockel, VO); sh(0, y + 111, 512, 1.2, 0.35); } if (o.band) { sh(0, y + 106, 512, 0.8, -0.2); r(0, y + 107, 512, 21, 'a89a90', WA, 0.55); }
    for (let q = 0; q < 4; q++) {
      const x = q * 128, w = { n: 2, s: o.s, rolle: o.rolle || 0, ...o.fen };
      if (v < 2 && q === (v ? 2 : 1)) { tuer(x + 42, y + 34, 44, 90, dc[v * 2 + (R() < 0.5 ? 0 : 1)], { glas: v ? 0.55 : 0, ober: v ? 0 : 14, uw: 3 }); r(x + 26, y + 20, 76, 4.4, '8d9194', VO); r(x + 28, y + 24.4, 72, 1.2, 'c9cccd', VO); drop(x + 28, y + 25.6, 72, 9, 0.34); r(x + 92, y + 58, 6, 8, 'c9c6be', VO); r(x + 30, y + 40, 4, 8, '3a3d3f', VO); ell(x + 32, y + 46, 2.4, 3.4, 'f0e6c8', VO); r(x + 32, y + 122, 64, 6, 'b2aea6', VO); }
      else if (v === 2) { if (q % 2) { fen(x + 14, y + 22, 100, 102, { ...w, n: 3, s: null, g: pick([null, 'gardine']) }); r(x + 10, y + 123, 108, 5, 'b2aea6', VO); } else fen(x + 30, y + 30, 68, 60, w); }
      else if (v === 3) { if (q === 1) fen(x + 45, y + 40, 36, 36, { ...w, n: 1, g: 'store' }); else if (q !== 3) fen(x + 34, y + 32, 60, 56, w); }
      else fen(x + 30, y + 30, 68, 60, w);
    }
  }
};
const SCHILD = [['27506e', 'e9eef2'], ['7c1f22', 'f3ead9'], ['e9e6df', '33383c'], ['2f5b43', 'eef0e4'], ['2b2b2d', 'e2c26c'], ['c8702a', 'fff4e4'], ['4a3a63', 'efeaf6'], ['d9d5cb', '8a2b2b'], ['e2b23a', '2b2b2d'], ['c43a34', 'ffffff'], ['3a7fb0', 'ffffff'], ['f3f1ea', 'b8322e']];
const schrift = (x, y, w, hh, c) => { let t = x; const s = hh / 10; while (t < x + w - 4) { if (R() < 0.16) { t += 5 * s; continue; } const lw = (3.4 + R() * 4) * s, k = Math.floor(R() * 5); r(t, y, 1.5 * s, hh, c, KEEP); if (k !== 1) r(t, y, lw, 1.6 * s, c, KEEP); if (k > 1) r(t, y + hh - 1.6 * s, lw, 1.6 * s, c, KEEP); if (k !== 4) r(t, y + hh * 0.44, lw * 0.9, 1.5 * s, c, KEEP); if (k % 2 === 0) r(t + lw - 1.5 * s, y, 1.5 * s, hh, c, KEEP); t += lw + 1.8 * s; } };
const ware = (x, y, w, hh) => { r(x, y, w, hh, '6a7276', VH, 1, '33383b'); const t = R(); if (t < 0.35) for (let s = 0; s < 3; s++) { const X = x + w * (0.2 + s * 0.3), c = pick(['c9b49a', '4a5560', 'a8473f', 'e2ddd2', '3f5a4c', '6f5a7a']); r(X - 3.4, y + hh * 0.42, 6.8, hh * 0.34, c, VH); ell(X, y + hh * 0.36, 2, 2.6, 'e0d3c2', VH); r(X - 2.4, y + hh * 0.76, 4.8, hh * 0.24, '3a3d42', VH); } else if (t < 0.7) for (let j = 0; j < 4; j++) { const Y = y + hh * (0.3 + j * 0.18); r(x + 2, Y, w - 4, 1, 'b9b4a8', VH); for (let q = 3; q < w - 6; q += 4 + R() * 3) { const a = 3 + R() * 7; r(x + q, Y - a, 2.4 + R() * 2.4, a, pick(['c9443a', 'e2b33a', '3f7d4e', '3b6fa8', 'e9e4d8', '8a5a3a', 'd98a4a']), VH); } } else { r(x + w * 0.12, y + hh * 0.2, w * 0.76, hh * 0.5, pick(['e9e4d8', 'c9443a', '3b6fa8', 'd9b84a']), VH); schrift(x + w * 0.2, y + hh * 0.36, w * 0.6, 9, pick(['2b2b2d', 'ffffff'])); } sh(x, y, w, 5, 0.4); poly([[x + w * 0.1, y + hh], [x + w * 0.5, y], [x + w * 0.72, y], [x + w * 0.32, y + hh]], WHITE, KEEP, 0.06); };
const laden1 = (x, y, w, bg, fg, o = {}) => {   // Ladenfront: Schild, Schaufenster, Tür
  r(x, y + 26, w, 96, o.f || '33373a', RA); const right = R() < 0.5, dw = 42, n = Math.max(1, Math.round((w - dw) / 62)), pw = (w - dw - 6 - (n - 1) * 3) / n, x0 = right ? x + 3 : x + dw + 3; for (let i = 0; i < n; i++) ware(x0 + i * (pw + 3), y + 30, pw, 80); r(x0, y + 110, w - dw - 6, 12, o.unten || '4a4d50', RA); const dx = right ? x + w - dw + 3 : x + 3; glas(dx + 3, y + 30, dw - 10, 90, { flat: 1, g: null }); r(dx + dw - 14, y + 70, 1.8, 16, 'd5d5d5', RA); r(dx + 8, y + 58, 14, 8, 'f0ede4', VH);
  r(x - 1, y + 7, w + 2, 18, bg, VO); sh(x - 1, y + 7, w + 2, 1, -0.3); drop(x - 1, y + 25, w + 2, 6, 0.42); schrift(x + 14 + R() * w * 0.12, y + 11, w * (0.45 + R() * 0.25), 10, fg);
  if (o.markise) { for (let s = 0; s < w; s += 10) r(x + s, y + 25, Math.min(10, w - s), 20, (s / 10) % 2 ? 'f1ece0' : bg, VO); for (let s = 0; s + 5 < w; s += 10) ell(x + s + 5, y + 45, Math.min(5, w - s - 5), 3, (s / 10) % 2 ? 'e6e0d2' : bg, VO); drop(x, y + 48, w, 16, 0.4); }
};
const rolltor = (x, y, w, hh, c, off) => { r(x - 2, y - 2, w + 4, hh + 2, '5b6064', 0.5); r(x, y, w, hh, off ? '2a2d2f' : c, off ? VH : RA); const b = off ? hh * off : hh; r(x, y, w, b, c, RA); for (let q = 0; q < b; q += 3) { sh(x, y + q, w, 1, 0.24); sh(x, y + q + 1, w, 0.7, -0.14); } if (off) sh(x, y + b, w, 3, 0.5); };
const G = {
  G_HOME() { heim({ sockel: '8f8b84', rolle: 0.15 }); },
  G_BRICK() { heim({ s: null, band: 1, fen: {} }); },
  G_DOOR() {   // Reihenhaus: Haustür mit Oberlicht je Achsenpaar, Schiebefenster
    wand(); const dc = ['2f4a3a', '7c2a2a', '27405a', '2b2b2d', 'c9a23a', '6a6f73'];
    for (let v = 0; v < 4; v++) { const y = row(v); r(0, y + 116, 512, 12, 'b9b2a4', VO); sh(0, y + 115, 512, 1, 0.3); for (let q = 0; q < 4; q++) { const x = q * 128; if (v < 2 && q % 2 === v) { r(x + 34, y + 14, 60, 112, 'f6f2e8', VO); r(x + 30, y + 10, 68, 6, 'f6f2e8', VO); drop(x + 30, y + 16, 68, 4, 0.35); tuer(x + 42, y + 22, 44, 102, dc[(q + v * 3) % 6], { ober: 16, f: 'f3f2ee' }); r(x + 34, y + 122, 60, 6, 'c9c3b6', VO); } else { const big = v < 2, w = big ? 62 : 44, X = x + 64 - w / 2, Y = y + 30, hh = 70; if (v === 3 && q !== 1) continue; r(X - 5, Y - 9, w + 10, 8.4, 'fbf6ea', VO); r(X, Y, w, hh, 'f3f2ee', RA); for (const s of [0, 1]) { glas(X + 3, Y + 3 + s * hh / 2, w - 6, hh / 2 - 5, { g: pick(['gardine', 'store', null]), pflanze: s > 0 }); r(X + w / 2 - 0.6, Y + 3 + s * hh / 2, 1.2, hh / 2 - 5, 'f3f2ee', RA); } r(X - 4, Y + hh, w + 8, 4, 'fbf6ea', VO); drop(X - 4, Y + hh + 4, w + 8, 4, 0.3); } } }
  },
  G_ARCH() {   // Rustika: Bögen mit Läden, Toren und Fenstern
    wand(); for (let v = 0; v < 4; v++) { const y = row(v); for (let q = 0; q < 8; q++) { sh(0, y + 12 + q * 14.4, 512, 1.4, 0.3); sh(0, y + 13.4 + q * 14.4, 512, 0.7, -0.2); } r(0, y, 512, 7, 'ffffff', 1); drop(0, y + 7, 512, 4, 0.35); r(0, y + 118, 512, 10, 'c9c4b8', SI); for (let q = 0; q < 4; q++) { const x = q * 128, w = 84, X = x + 22, Y = y + 50; if (v === 3 && q % 2) { fen(x + 42, y + 34, 44, 58, { n: 2, by: 1, s: 'f0ece2', uw: 4 }); for (let b = 1; b < 7; b++) r(x + 42 + b * 6.3, y + 34, 1, 58, '26292b', VO); continue; } bogen(X - 6, Y - 40, w + 12, 118, 'ffffff', SI, 1, 0.76); for (let b = 0; b < 9; b++) { const t = Math.PI * (b + 0.5) / 9; line(X + w / 2 + Math.cos(t) * 42, Y - 4 - Math.sin(t) * 30, X + w / 2 + Math.cos(t) * 49, Y - 4 - Math.sin(t) * 37, 0.8, BLACK, KEEP, 0.3); } const door = v < 2 ? q === (v ? 2 : 1) : v === 2 && q === 0; bogen(X, Y - 34, w, 112, door ? '5a4030' : '34383a', RA, 1, 0.76); if (door) { for (const s of [0, 1]) { r(X + 3 + s * 39.5, Y, 38, 78, '6a4a36', RA); for (const [a, b] of [[6, 26], [40, 30]]) { sh(X + 8 + s * 39.5, Y + a, 28, b, 0.2); r(X + 10 + s * 39.5, Y + a + 2, 24, b - 4, '6a4a36', RA); } } bogen(X + 4, Y - 30, w - 8, 26, '3d4850', GL, 1, 0.66); for (let b = 1; b < 6; b++) { const t = Math.PI * b / 6; line(X + w / 2, Y - 4, X + w / 2 + Math.cos(t) * 36, Y - 4 - Math.sin(t) * 25, 1, '2a2c2e', RA); } } else { bogen(X + 3, Y - 30, w - 6, 30, '48545d', GL, 1, 0.7); r(X + 3, Y - 3, w - 6, 3, '34383a', RA); ware(X + 3, Y, 24, 66); ware(X + 57, Y, 24, 66); glas(X + 30, Y, 24, 76, { flat: 1 }); r(X + 3, Y + 66, 24, 12, '4a4d50', RA); r(X + 57, Y + 66, 24, 12, '4a4d50', RA); if (v !== 3) { const [bg, fg] = SCHILD[(q + v * 3) % 12]; r(X + 4, Y - 7, w - 8, 9, bg, VO); schrift(X + 14, Y - 5, w * 0.6, 5.4, fg); sh(X + 4, Y + 2, w - 8, 1.6, 0.4); } } } }
  },
  G_STONE() {   // Naturstein-Erdgeschoss: Holztür mit Bogen, kleine Fenster
    wand(); for (let v = 0; v < 4; v++) { const y = row(v); for (let q = 0; q < 4; q++) { const x = q * 128; if (v < 2 && q === (v ? 2 : 1)) { bogen(x + 34, y + 26, 60, 100, 'fffdf6', SI, 1, 0.5); bogen(x + 41, y + 34, 46, 92, '4a3626', RA, 1, 0.5); r(x + 41, y + 46, 46, 78, '5f4632', RA); for (let b = 7.6; b < 46; b += 7.6) sh(x + 41 + b, y + 40, 0.8, 84, 0.4); r(x + 41, y + 58, 46, 2, '2b2b2d', RA); r(x + 41, y + 104, 46, 2, '2b2b2d', RA); r(x + 80, y + 82, 2.4, 5, 'b9a060', RA); r(x + 34, y + 122, 60, 6, 'b9b2a4', VO); } else if (v === 2 && q % 2) { bogen(x + 18, y + 22, 92, 104, 'fffdf6', SI, 1, 0.34); fen(x + 26, y + 40, 76, 84, { n: 3, f: '6a4a36', s: null, k: 0.24 }); } else if (v === 3 && q !== 1) { if (q === 2) fen(x + 50, y + 50, 26, 26, { n: 1, f: '6a4a36', u: null, uw: 5 }); } else { fen(x + 42, y + 38, 44, 52, { n: 2, by: 2, f: pick(['f0ede4', '6a4a36']), uw: 5, s: 'd9d3c5', laeden: v === 1 ? '5f7382' : null, lw: 20, voll: 1 }); } } }
  },
  G_LATTICE() {   // Holzgitterfront (Ostasien, Himalaya)
    wand(); const c = '4a382b'; for (let v = 0; v < 4; v++) { const y = row(v); r(0, y, 512, 8, c, VO); drop(0, y + 8, 512, 8, 0.45); r(0, y + 118, 512, 10, '8d877c', VO); for (let q = 0; q < 4; q++) { const x = q * 128; r(x - 4, y, 8, 128, c, VO); if (v < 2 && q === (v ? 2 : 1)) { r(x + 12, y + 22, 104, 98, c, RA); for (const s of [0, 1]) { r(x + 16 + s * 50, y + 26, 46, 92, 'e9e2d0', VH); for (let b = 0; b < 12; b++) r(x + 16 + s * 50 + b * 4, y + 26, 1.6, 92, '5a4535', RA); r(x + 16 + s * 50, y + 96, 46, 22, '5a4535', RA); } if (v === 0) for (let p = 0; p < 4; p++) { r(x + 12 + p * 26, y + 16, 25, 24, pick(['27405a', '7c2a2a', 'e9e2d0']), VO); sh(x + 37 + p * 26, y + 16, 1, 24, 0.3); } } else if (v === 3 && q % 2) { r(x + 8, y + 74, 112, 44, '5a4535', VO); for (let b = 0; b < 112; b += 11) sh(x + 8 + b, y + 74, 0.8, 44, 0.35); } else { r(x + 10, y + 26, 108, 70, '2b231d', RA); r(x + 12, y + 28, 104, 66, 'd9cfb8', VH, 0.55); for (let b = 0; b < 108; b += 4.4) r(x + 10 + b, y + 26, 2.4, 70, '5a4535', VO); r(x + 8, y + 24, 112, 3, c, VO); r(x + 8, y + 95, 112, 4, c, VO); r(x + 10, y + 99, 108, 19, '6a5140', VO); } } r(508, y, 4, 128, c, VO); }
  },
  G_LEHM() { wand(); for (let v = 0; v < 4; v++) { const y = row(v); r(0, y + 108, 512, 20, 'b9a894', WA, 0.6); for (let q = 0; q < 4; q++) { const x = q * 128; if (v < 2 && q === (v ? 2 : 1)) { r(x + 34, y + 30, 60, 7, '6a5038', VO); drop(x + 34, y + 37, 60, 6, 0.4); tuer(x + 42, y + 38, 44, 88, v ? '4f7f8f' : '7a5a3c', { bretter: 1, f: '6a5038' }); } else if (v === 2 && q % 2) { r(x + 24, y + 30, 80, 6, '6a5038', VO); r(x + 28, y + 36, 72, 90, '2f261f', RA, 1, '3f342a'); tuer(x + 30, y + 38, 34, 86, '7a5a3c', { bretter: 1, f: '6a5038' }); } else if (v !== 3 || q === 1) { r(x + 46, y + 44, 36, 5, '6a5038', VO); fen(x + 48, y + 49, 32, 38, { n: 2, by: 1, f: pick(['5f86a0', '6a5038']), s: null, g: null, pflanze: false }); } } } },
  G_ROLL() {   // Ladenzeile mit Rolltoren, bunten Schildern, Klimageräten (Asien, Lateinamerika, Naher Osten, Afrika)
    wand(); spuren(60, 0.12); for (let v = 0; v < 4; v++) { const y = row(v); r(0, y + 120, 512, 8, '8d8880', VO); for (let q = 0; q < 4; q++) { const x = q * 128, k = (q * 5 + v * 3) % 7, [bg, fg] = SCHILD[(q * 5 + v * 7 + 3) % 12]; if (v === 2 && q === 1) { tuer(x + 42, y + 34, 44, 88, '6d7376', { ober: 12, f: 'b9bcbd' }); r(x + 20, y + 24, 88, 4, 'aeb1b0', VO); continue; } if (v === 3 && q % 2) { fen(x + 34, y + 40, 60, 46, { n: 2, f: 'b4b7b8', s: 'c4c0b6' }); for (let b = 1; b < 8; b++) r(x + 34 + b * 7.5, y + 40, 1, 46, '3a3d3f', VO); continue; } r(x + 5, y + 6, 118, 21, bg, VO); sh(x + 5, y + 6, 118, 1, -0.3); schrift(x + 14, y + 11, 70 + R() * 26, 11, fg); drop(x + 5, y + 27, 118, 8, 0.45); if (k < 3) rolltor(x + 9, y + 32, 110, 88, pick(['a9afb1', '8fa3b1', '9aa88f', 'b9a88f', 'c9ccca']), 0); else if (k === 3) { rolltor(x + 9, y + 32, 110, 88, 'a9afb1', 0.22); for (let j = 0; j < 4; j++) for (let b = 0; b < 100; b += 5 + R() * 3) r(x + 14 + b, y + 108 - j * 15 - (3 + R() * 8), 4, 9, pick(['c9443a', 'e2b33a', '3f7d4e', '3b6fa8', 'e9e4d8', 'd98a4a']), VH); } else laden1(x + 9, y, 110, bg, fg, { f: '4a5054' }); if (k === 5) { poly([[x + 2, y + 28], [x + 126, y + 28], [x + 126, y + 44], [x + 2, y + 44]], bg, VO); for (let b = 0; b < 124; b += 9) sh(x + 2 + b, y + 28, 1, 16, 0.2); drop(x + 2, y + 44, 124, 12, 0.45); } } }
  },
  G_SHOP() { wand(); for (let v = 0; v < 4; v++) { const y = row(v); r(0, y + 120, 512, 8, '77736d', VO); r(0, y, 512, 5, 'ffffff', SI); for (let q = 0; q < 2; q++) { const [bg, fg] = SCHILD[(v * 2 + q) % 8]; laden1(q * 256 + 7, y, 242, bg, fg, { markise: v === 1 || (v === 3 && q === 1) }); } } },
  G_OFFICE() { wand(); for (let v = 0; v < 4; v++) { const y = row(v); for (let q = 0; q < 4; q++) { const x = q * 128; r(x, y, 14, 128, 'ffffff', SI); sh(x + 14, y, 2, 128, 0.25); r(x + 16, y + 10, 110, 114, '4d5357', RA); for (let i = 0; i < 2; i++) glas(x + 19 + i * 54, y + 13, 50, 108, { g: R() < 0.2 ? 'store' : null, top: '52656f', bot: '232c32' }); if ((v + q) % 4 === 1) { r(x + 19, y + 36, 104, 3, 'c9cdd0', RA); r(x + 69, y + 36, 3, 86, 'c9cdd0', RA); r(x + 64, y + 70, 1.6, 18, 'e2e4e4', VO); r(x + 76, y + 70, 1.6, 18, 'e2e4e4', VO); r(x + 6, y + 24, 126, 6, 'b4b9bb', VO); drop(x + 6, y + 30, 126, 12, 0.36); } } r(0, y, 512, 8, 'ffffff', SI); drop(0, y + 8, 512, 5, 0.32); r(0, y + 124, 512, 4, '77736d', VO); } },
  G_HALL() {
    wand(250); for (let v = 0; v < 4; v++) {
      const y = row(v); r(0, y + 100, 512, 28, 'a7a49e', VO); sh(0, y + 99, 512, 1, 0.45); const tor = (x, w, c) => { r(x - 4, y + 12, w + 8, 116, '5b6064', VO); r(x, y + 16, w, 112, c, RA); for (let q = 0; q < 112; q += 9) { sh(x, y + 16 + q, w, 0.9, 0.26); sh(x, y + 17 + q, w, 0.8, -0.16); } for (let q = 0; q < 4; q++) glas(x + w * (0.12 + q * 0.2), y + 58, w * 0.16, 9, { flat: 1, top: '5d6c75', bot: '2f3a40' }); r(x + w * 0.47, y + 112, w * 0.06, 3, '3a3d3f', RA); };
      if (v === 0) { tor(24, 98, 'c9cbcb'); tor(152, 98, 'c9cbcb'); tuer(286, y + 46, 36, 80, '8b9196', {}); tor(380, 98, 'c9cbcb'); } else if (v === 1) { for (const x of [30, 158, 398]) fen(x, y + 34, 84, 44, { n: 3, s: 'c4c6c6', f: 'c9cccd', g: pick([null, 'lamellen']) }); tuer(300, y + 44, 40, 82, '7f868b', { glas: 0.4 }); } else if (v === 2) { tor(60, 150, '8fa3b1'); tor(300, 150, '8fa3b1'); }
    }
  },
  G_MARKET() {
    wand(); for (let v = 0; v < 4; v++) {
      const y = row(v);
      if (v < 2) { r(0, y + 24, 512, 98, '565c60', RA); for (let q = 0; q < 8; q++) { glas(q * 64 + 2, y + 27, 60, 92, { flat: 1, g: null, top: '687880', bot: '2f373b' }); if ((q + v) % 3 === 1) { const c = ['c9443a', 'e2b33a', '3f7d4e', '3b6fa8'][(q + v * 3) % 4]; r(q * 64 + 9, y + 42, 46, 62, 'efece4', VH); r(q * 64 + 12, y + 45, 40, 26, c, VH); schrift(q * 64 + 15, y + 52, 32, 9, 'ffffff'); schrift(q * 64 + 13, y + 78, 36, 7, '33383c'); sh(q * 64 + 13, y + 92, 26, 2.4, 0.4); } } if (v === 0) { r(192, y + 24, 128, 98, 'd9dcdd', RA); for (const x of [196, 258]) glas(x, y + 30, 58, 90, { flat: 1, top: '75838b', bot: '363f44' }); } r(0, y + 12, 512, 12, 'c4c6c6', VO); drop(0, y + 24, 512, 12, 0.4); r(0, y + 121, 512, 7, '7a7671', VO); }
      else { r(0, y + 96, 512, 32, 'b9a494', WA, 0.6); if (v === 2) for (let q = 0; q < 4; q++) fen(q * 128 + 14, y + 18, 100, 26, { n: 4, g: null, s: 'c4c6c6', f: 'c9cccd', pflanze: false }); else { tuer(60, y + 44, 40, 82, '8b9196', {}); rolltor(230, y + 30, 120, 96, '8f979c', 0); } }
    }
  },
};
const NAME = new Map(Object.entries(M).map(([k, v]) => [v, k]));
// Bild einer Ebene, Zeile 0 unten
export function fassade(id, size) {
  S = size; K = S / 512; D = new Uint8ClampedArray(S * S * 4); R = rng(4000 + id * 79); const n = NAME.get(id); r(0, 0, 512, 512, 'ffffff', WA); (F[n] || G[n] || F.F_PLASTER)();
  const o = new Uint8Array(D.length), l = S * 4; for (let y = 0; y < S; y++) o.set(D.subarray(y * l, y * l + l), (S - 1 - y) * l); D = null; return o;
}
