// Rumpf und gemeinsame Bauteile der Schiffe. Gebaut wird mit z = Meter ab Bug nach hinten, y = Höhe über der Wasserlinie, x nach Steuerbord;
// werft.js schiebt das fertige Schiff mit der Mitte auf den Nullpunkt. Alle Flächen werden beidseitig gezeichnet, die Umlaufrichtung ist also frei.
import { A } from '../air/bau.js';
import { S } from './anstrich.js';

export const klemm = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, glatt = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Feste Zufallszahl 0 … 1 aus zwei ganzen Zahlen
export const los = (a, b = 0) => { let h = Math.imul(a + 374761393, 668265263) ^ Math.imul(b + 1274126177, 2147483647 & 0x7ed55d16); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---- Rumpf ------------------------------------------------------------------------------------------------------------------------------
// L Länge, B Breite, T Deckshöhe über Wasser, tief: sichtbarer Teil unter Wasser, bug [Höhe über T, Länge], heck [Höhe über T, Länge],
// ein/aus: Länge der Verjüngung vorn/hinten [Wasserlinie, Deckskante] als Anteil von L, voll: Völligkeit des Bugs [Wasserlinie, Deckskante],
// steven: Ausfall des Bugs an der Wasserlinie (m), krumm: Biegung des Stevens, spiegel: Breite des Spiegels [Wasserlinie, Deck], gillung (m)
export class Huelle {
  constructor(o) { Object.assign(this, { tief: 2.4, bug: [0, 1], heck: [0, 1], ein: [0.3, 0.16], aus: [0.22, 0.05], voll: [1.05, 1.9], steven: 6, krumm: 1.2, spiegel: [0.62, 0.95], gillung: 5, doppel: false }, o); }
  kante(s) { const { T, L, bug, heck } = this; return T + bug[0] * glatt(bug[1], bug[1] * 0.72, s) + heck[0] * glatt(L - heck[1], L - heck[1] * 0.72, s); }
  vorn(y) { const o = this.kante(0); return this.steven * Math.pow(1 - klemm(y / o, 0, 1), this.krumm); }
  hinten(y) { if (this.doppel) return this.L - this.vorn(y); return this.L - this.gillung * Math.pow(1 - klemm((y + this.tief) / (this.tief + this.T * 0.3), 0, 1), 1.5); }
  _bug(t, f) { const p = mix(1.6, 2.3, f), q = mix(this.voll[0], this.voll[1], f); return Math.pow(1 - Math.pow(1 - klemm(t, 0, 1), p), 1 / q); }
  breite(s, y) {
    const f = Math.pow(klemm(y / this.kante(s), 0, 1), 1.25), e = mix(this.ein[0], this.ein[1], f) * this.L, v = this._bug((s - this.vorn(y)) / e, f); if (this.doppel) return this.B / 2 * v * this._bug((this.hinten(y) - s) / e, f);
    const g = klemm(y / (this.T * 0.4), 0, 1), a = mix(this.aus[0], this.aus[1], g) * this.L, t = klemm((this.hinten(y) - s) / a, 0, 1), m = mix(this.spiegel[0], this.spiegel[1], g); return this.B / 2 * v * (m + (1 - m) * (1 - (1 - t) * (1 - t)));
  }
  teilung(lod) { const v = [15, 8, 4][lod], h = this.doppel ? v : [9, 5, 2][lod], U = [], g = Math.min(0.42, Math.max(this.ein[0], 0.12)), k = this.doppel ? g : Math.min(0.4, Math.max(this.aus[0], 0.1)); for (let i = 0; i <= v; i++) U.push(g * Math.pow(i / v, 1.75)); if (lod < 2 && 1 - g - k > 0.1) U.push((g + 1 - k) / 2); for (let i = h; i >= 0; i--) U.push(1 - k * Math.pow(i / h, 1.6)); return U.filter((u, i) => !i || u > U[i - 1] + 1e-4); }
  // Außenhaut bis zur Deckskante mit Spiegel; ziel: Bauteil bis zu dieser Höhe (sonst Deckskante)
  bauen(b, lod, farbe = '#ffffff') {
    const U = this.teilung(lod), V = lod === 0 ? [0, 0.13, 0.22, 0.33, 0.46, 0.6, 0.74, 0.87, 1] : lod === 1 ? [0, 0.2, 0.45, 0.72, 1] : [0, 0.5, 1], { L, tief } = this; b.set(farbe, S.HUELLE);
    const P = (u, v, e) => { let s = u * L, y = 0; for (let i = 0; i < 2; i++) { y = mix(-tief, this.kante(s), v); s = mix(this.vorn(y), this.hinten(y), u); } return [e * this.breite(s, y), y, s, s, y, this.kante(s), L]; };
    for (const e of [1, -1]) b.netz(U.map(u => V.map(v => P(u, v, e))), { innen: U.map(u => [0, this.T * 0.5, mix(L * 0.12, L * 0.88, u)]) });
    if (!this.doppel) b.netz(V.map(v => { const p = P(1, v, 1); return [-1, -0.5, 0, 0.5, 1].map(k => [p[0] * k, p[1], p[2], L + 5 + p[0] * (1 + k), p[4], p[5], p[6]]); }), { hart: true });
  }
  // Randlinie der Steuerbordseite in Höhe y von s0 bis s1: [[x, s], …]
  rand(y, s0, s1, lod = 0, rein = 0) { const a = this.vorn(y), z = this.hinten(y), R = []; for (const u of [s0, ...this.teilung(lod).map(u => mix(a, z, u)).filter(s => s > s0 + 0.2 && s < s1 - 0.2), s1]) { const s = klemm(u, a, z); R.push([Math.max(0, this.breite(s, Math.min(y, this.kante(s))) - rein), s]); } return R; }
  // Deck in Höhe y von s0 bis s1; art 0 Farbe, 1 Holz, 2 Autodeck
  deck(b, y, s0, s1, farbe = '#5b6a5c', art = 0, lod = 0, rein = 0.05) { b.set(farbe, A.DECK); const R = this.rand(y, s0, s1, lod, rein); for (let i = 0; i + 1 < R.length; i++) { const [x0, a] = R[i], [x1, c] = R[i + 1]; b.quad([-x0, y, a], [x0, y, a], [x1, y, c], [-x1, y, c], null, [[-x0, a, art], [x0, a, art], [x1, c, art], [-x1, c, art]]); } }
  // Reling auf beiden Seiten entlang der Deckskante
  reling(b, y, s0, s1, lod = 0, rein = 0.15, h = 1.1) { const R = this.rand(y, s0, s1, lod, rein); for (const e of [1, -1]) reling(b, R.map(([x, s]) => [x * e, s]), y, h); }
}

// ---- Wände, Fenster, Decks --------------------------------------------------------------------------------------------------------------
// Senkrechte (oder um n nach innen geneigte) Wand von [x, s] nach [x, s]. f: Fensterart 0 keine, 1 Kabinen, 2 groß, 3 Bullaugen, 4 fast ganz Glas
export function wand(b, p, q, y0, y1, f = 0, o = null) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2, P = o || [p, q]; b.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [P[1][0], y1, P[1][1]], [P[0][0], y1, P[0][1]], null, [[-l, 0, f, l], [l, 0, f, l], [l, y1 - y0, f, l], [-l, y1 - y0, f, l]]); }
// Wand entlang eines Linienzugs; art: Flächenart, Q(u, v) → Bauteilkoordinaten
export function zug(b, L, y0, y1, Q, L1 = L) { let u = 0; for (let i = 0; i + 1 < L.length; i++) { const l = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]); if (l < 1e-3) continue; b.quad([L[i][0], y0, L[i][1]], [L[i + 1][0], y0, L[i + 1][1]], [L1[i + 1][0], y1, L1[i + 1][1]], [L1[i][0], y1, L1[i][1]], null, [Q(u, 0), Q(u + l, 0), Q(u + l, y1 - y0), Q(u, y1 - y0)]); u += l; } }
export const fenster = (b, L, y0, y1, f, L1) => { let l = 0; for (let i = 0; i + 1 < L.length; i++) l += Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]); zug(b, L, y0, y1, (u, v) => [u - l / 2, v, f, l / 2], L1); };
// Fensterband (Brücke, Salon): P Pfostenabstand, hell: Licht bei Nacht 0 … 1
export function band(b, L, y0, y1, P = 1.4, hell = 1, L1 = L) { b.set('#ffffff', S.BAND); const h = y1 - y0; zug(b, L, y0, y1, (u, v) => [u, v / h, P, hell], L1); b.set('#ffffff', S.AUFBAU); }
export function balkone(b, L, y0, y1) { b.set('#ffffff', A.BALKON); zug(b, L, y0, y1, (u, v) => [u, v]); b.set('#ffffff', S.AUFBAU); }
export function reling(b, L, y, h = 1.1) { b.set('#ffffff', S.RELING); zug(b, L, y, y + h, (u, v) => [u, v, h]); }
// Ebene Fläche aus einem beliebigen konvexen Umriss [[x, s], …]
export function platte(b, L, y, farbe, art = 0) { b.set(farbe, A.DECK); b.deckel(L.map(([x, s]) => [x, y, s, x, s, art]), 0, 1, 0); }
// Hausblock: Mitte x, von s0 bis s1, Breite w, von y0 bis y1; f: Fenster [vorn, hinten, Seiten]
export function block(b, x, s0, s1, w, y0, y1, f = [0, 0, 0], dach = '#8f9696', col = '#ffffff') {
  const h = w / 2; b.set(col, S.AUFBAU); wand(b, [x - h, s0], [x + h, s0], y0, y1, f[0]); wand(b, [x - h, s1], [x + h, s1], y0, y1, f[1]); for (const e of [-h, h]) wand(b, [x + e, s0], [x + e, s1], y0, y1, f[2]);
  if (dach) platte(b, [[x - h, s0], [x + h, s0], [x + h, s1], [x - h, s1]], y1, dach);
}
// Fachwerkfläche a → b (Länge), a → d (Breite)
export function gitter(b, a, c, d, e, feld = 0) { const l = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), w = Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2]), n = Math.max(1, Math.round(l / (feld || w))), F = l / n; b.quad(a, c, d, e, null, [[0, 0, w, F], [l, 0, w, F], [l, w, w, F], [0, w, w, F]]); }
// Fachwerkträger mit rechteckigem Querschnitt w × h zwischen zwei Punkten (h nach oben)
export function traeger(b, p, q, w, h, w1 = w, h1 = h) {
  const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1, nx = l > 0.01 ? -dz / l : 1, nz = l > 0.01 ? dx / l : 0, E = (o, e, k, ww, hh) => [o[0] + nx * e * ww / 2, o[1] + k * hh, o[2] + nz * e * ww / 2], F = Math.max(w, h);
  for (const e of [1, -1]) gitter(b, E(p, e, 0, w, h), E(q, e, 0, w1, h1), E(q, e, 1, w1, h1), E(p, e, 1, w, h), F); for (const k of [0, 1]) gitter(b, E(p, 1, k, w, h), E(q, 1, k, w1, h1), E(q, -1, k, w1, h1), E(p, -1, k, w, h), F);
}
// Aufschrift auf dem Rumpf R, der Wölbung folgend: Seite e (1 Steuerbord), von s0 (vorn) bis s1; farbe 0 je nach Rumpf, 1 weiß, 2 Rumpffarbe
export function schrift(b, R, e, s0, s1, y0, y1, farbe = 0, ab = 0.05) {
  b.set('#ffffff', A.SCHRIFT); const n = s1 < R.L * 0.2 || s0 < 6 || s0 > R.L * 0.85 ? 8 : 2, P = (i, k) => { const t = i / n, s = mix(s0, s1, t), y = mix(y0, y1, k); return [e * (R.breite(s, y) + ab), y, s]; }, Q = (i, k) => [e > 0 ? 1 - i / n : i / n, k, farbe];
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) b.quad(P(i, k / 2), P(i + 1, k / 2), P(i + 1, k / 2 + 0.5), P(i, k / 2 + 0.5), null, [Q(i, k / 2), Q(i + 1, k / 2), Q(i + 1, k / 2 + 0.5), Q(i, k / 2 + 0.5)]);
}
// Fensterreihe in der Bordwand (Rumpf R) in Höhe y: Abstand P, form 0 rund, 1 eckig, 2 breit
export function luken(b, R, y, s0, s1, P = 2.6, form = 0, lod = 0, ab = 0.04) { if (lod > 1) return; b.set('#ffffff', S.LOCH); const H = form === 2 ? 0.75 : 0.6, n = Math.max(1, Math.round((s1 - s0) / 20)); for (const e of [1, -1]) for (let i = 0; i < n; i++) { const a = mix(s0, s1, i / n), c = mix(s0, s1, (i + 1) / n), X = (s, o) => e * (R.breite(s, y + o) + ab); b.quad([X(a, -H), y - H, a], [X(c, -H), y - H, c], [X(c, H), y + H, c], [X(a, H), y + H, a], null, [[a, -H, P, form], [c, -H, P, form], [c, H, P, form], [a, H, P, form]]); } }
export function anker(b, R, s, y, k, lod) { if (lod) return; b.set('#1d1f21', A.MATT); for (const e of [1, -1]) { const X = (o, z = 0) => e * (R.breite(s + z, y + o) + 0.12 * k); b.box(X(0), y - 0.1 * k, s, 0.4 * k, 1.9 * k, 0.34 * k); b.box(X(-1), y - 1.05 * k, s, 0.5 * k, 0.4 * k, 1.8 * k); for (const z of [-1, 1]) b.box(X(-0.6, z * 0.75 * k), y - 0.65 * k, s + z * 0.75 * k, 0.34 * k, 0.85 * k, 0.26 * k); } }
// Schrift quer (Heck, Brücke): hinten = Blick von achtern
export function querschrift(b, s, x0, x1, y0, y1, hinten = true, farbe = 0) { b.set('#ffffff', A.SCHRIFT); const [a, c] = hinten ? [x0, x1] : [x1, x0]; b.quad([a, y0, s], [c, y0, s], [c, y1, s], [a, y1, s], null, [[0, 0, farbe], [1, 0, farbe], [1, 1, farbe], [0, 1, farbe]]); }

// ---- Schornstein, Mast, Boote, Kräne ----------------------------------------------------------------------------------------------------
// Schornstein mit gerundeten Ecken: Grundriss w × l bei s, Höhe y0 … y1, neig: Versatz der Oberkante nach hinten, k: Verjüngung, r: Eckrundung 0 … 1, zeichen: Größe (m)
export function schlot(b, x, s, w, l, y0, y1, { neig = 0, k = 1, r = 0.3, zeichen = 0, n = 4, hoch = 0.55 } = {}) {
  const R = [], h = y1 - y0, ym = y0 + h * hoch; for (const [ex, ez] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2, [c, d] = ex * ez < 0 ? [Math.sin(a), Math.cos(a)] : [Math.cos(a), Math.sin(a)], rr = r * Math.min(w, l) / 2; R.push([ex * (w / 2 - rr + rr * c), ez * (l / 2 - rr + rr * d)]); }
  b.set('#ffffff', S.SCHLOT); const m = R.length; for (let j = 0; j < m; j++) { const p = R[j], q = R[(j + 1) % m]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-3) continue; const seite = Math.abs(q[1] - p[1]) > Math.abs(q[0] - p[0]) * 2 ? zeichen : 0, E = ([a, c], t) => [x + a * mix(1, k, t), mix(y0, y1, t), s + c * mix(1, k, t) + neig * t]; b.quad(E(p, 0), E(q, 0), E(q, 1), E(p, 1), null, [[p[1], y0 - ym, seite, 0], [q[1], y0 - ym, seite, 0], [q[1], y1 - ym, seite, 1], [p[1], y1 - ym, seite, 1]]); }
  b.set('#1b1c1e', A.MATT); b.deckel(R.map(([a, c]) => [x + a * k, y1 - 0.15, s + c * k + neig]), 0, 1, 0);
}
export function rohre(b, x, s, y, n, r = 0.35, h = 1.6, d = 1.1, neig = 0.3) { b.set('#2a2b2d', A.MATT); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * d; b.stab([x + o, y - 0.3, s], [x + o, y + h, s + neig], r, 6); } }
export function mast(b, x, s, y, h, lod, { breit = 4, farbe = '#e9eaea' } = {}) {
  b.set(farbe, A.MATT); b.stab([x, y, s], [x, y + h, s], 0.12 + h * 0.022, lod ? 4 : 6, 0.1); if (lod > 1) return; for (const [k, w] of [[0.45, breit], [0.72, breit * 0.65]]) { b.box(x, y + h * k, s, w, 0.16, 0.5); if (!lod) { b.set('#f3f4f4', A.MATT); b.box(x + w * 0.22, y + h * k + 0.75, s - 0.25, w * 0.62, 0.26, 0.24); b.stab([x + w * 0.22, y + h * k, s - 0.25], [x + w * 0.22, y + h * k + 0.7, s - 0.25], 0.16, 5); b.set(farbe, A.MATT); } }
  if (!lod) { for (const e of [-1, 1]) b.stab([x + e * breit * 0.42, y + h * 0.45, s], [x + e * breit * 0.42, y + h * 0.8, s], 0.04, 4); b.set('#f4f5f5', A.MATT); const k = Math.min(0.75, breit * 0.125); for (const e of [-1, 1]) kuppel(b, x + e * breit * 0.6, s + k * 2, y + k * 1.15, k, 1); }
}
export function kuppel(b, x, s, y, r, lod = 0) { const m = lod ? 6 : 10, n = lod ? 4 : 6, R = []; for (let i = 0; i <= n; i++) { const g = -0.6 + (Math.PI / 2 + 0.6) * i / n; R.push(Array.from({ length: m }, (_, j) => { const w = j / m * 2 * Math.PI, q = Math.max(0.001, Math.cos(g)) * r; return [x + Math.cos(w) * q, y + Math.sin(g) * r, s + Math.sin(w) * q]; })); } b.netz(R, { zu: true, innen: R.map(() => [x, y, s]) }); }
// Rettungsboot, Länge l, unten hell, oben orange
export function boot(b, x, y, s, l, lod, { unten = '#f2f3f3', oben = '#e8641b', w = l * 0.36, h = l * 0.32 } = {}) {
  if (lod > 1) { b.set(oben, A.MATT); b.box(x, y + h * 0.5, s, w, h, l); return; } const K = lod ? [[-0.5, 0.25], [-0.25, 1], [0.25, 1], [0.5, 0.35]] : [[-0.5, 0.05], [-0.44, 0.5], [-0.3, 0.88], [-0.1, 1], [0.2, 1], [0.38, 0.86], [0.48, 0.6], [0.5, 0.5]], F = (P, f) => { b.set(f, A.MATT); b.netz(K.map(([z, k]) => P.map(([a, c]) => [x + a * w / 2 * k, y + h * mix(0.42, c, 0.35 + 0.65 * k), s + z * l])), { innen: K.map(([z]) => [x, y + h * 0.45, s + z * l * 0.7]) }); };
  F([[-1, 0.42], [-0.86, 0.14], [-0.3, 0], [0.3, 0], [0.86, 0.14], [1, 0.42]], unten); F([[-1, 0.42], [-0.92, 0.72], [-0.5, 0.94], [0.5, 0.94], [0.92, 0.72], [1, 0.42]], oben); if (!lod) { b.set('#14181c', A.GLAS); for (const e of [-1, 1]) b.quad([x + e * w * 0.485, y + h * 0.56, s - l * 0.24], [x + e * w * 0.485, y + h * 0.56, s + l * 0.26], [x + e * w * 0.465, y + h * 0.68, s + l * 0.26], [x + e * w * 0.465, y + h * 0.68, s - l * 0.24]); }
}
// Bordkran: Säule bei x, s auf Höhe y, h bis zum Drehkranz, a Auslegerlänge, w Richtung (0 nach vorn, in Bogenmaß)
export function bordkran(b, x, s, y, h, a, w, lod, farbe = '#d8dbdc') { const dx = Math.sin(w), dz = -Math.cos(w); b.set(farbe, A.MATT); b.stab([x, y, s], [x, y + h, s], 1.35, lod ? 6 : 10); b.box(x, y + h + 1.8, s, 3.4, 3.6, 4.2); if (!lod) { b.set('#12161a', A.GLAS); b.box(x + dx * 1.9 + dz * 0.9, y + h + 1.7, s + dz * 1.9 - dx * 0.9, 1.4, 1.7, 1.4); } b.set(farbe, A.MATT); const f = [x + dx * 1.6, y + h + 1, s + dz * 1.6], e = [x + dx * a, y + h + 1.6, s + dz * a]; for (const k of lod > 1 ? [0] : [-0.8, 0.8]) b.stab([f[0] + dz * k, f[1], f[2] - dx * k], [e[0] + dz * k * 0.6, e[1], e[2] - dx * k * 0.6], 0.38, 4, 0.24); b.set('#2b2d30', A.MATT); if (lod < 2) for (const k of [-0.5, 0.5]) b.stab([x + dz * k, y + h + 3.5, s - dx * k], [e[0] + dz * k * 0.6, e[1] + 0.2, e[2] - dx * k * 0.6], 0.05, 3); }
// Winden, Poller und Ankergeschirr auf einem Manöverdeck in Höhe y zwischen s0 und s1 (R: Rumpf, Poller folgen der Deckskante)
export function geschirr(b, R, y, s0, s1, lod) {
  if (lod) return; const m = (s0 + s1) / 2, w = R.breite(m, y); b.set('#4c5a55', A.MATT); for (const e of [-1, 1]) { b.box(e * w * 0.38, y + 0.7, m, w * 0.22, 1.2, 1.7); b.stab([e * w * 0.18, y + 0.85, m], [e * w * 0.62, y + 0.85, m], 0.6, 8); }
  for (const k of [0.16, 0.42, 0.72, 0.94]) for (const e of [-1, 1]) { const s = mix(s0, s1, k), x = R.breite(s, y) - 1.5; if (x < 1.2) continue; for (const o of [-0.55, 0.55]) b.stab([e * x, y, s + o], [e * x, y + 0.75, s + o], 0.26, 6); }
}
// Lagen eines Containerstapels: Bucht i ab s, Reihen n, Lagen(i, r) → Anzahl; y0 Unterkante. Gleiche Nachbarn werden zu einer Fläche.
export const REIHE = 2.5, LAGE = 2.75, KASTEN = 12.19;
export function bucht(b, s, nr, n, y0, lagen, { hoch = LAGE } = {}) {
  const x0 = -n * REIHE / 2, B = nr * 20, X = (r) => x0 + r * REIHE, H = Array.from({ length: n }, (_, r) => Math.max(0, lagen(r) | 0)); b.set('#ffffff', A.CONTAINER);
  for (let r = 0; r < n;) { let e = r + 1; while (e < n && H[e] === H[r]) e++; const h = H[r], y = y0 + h * hoch, a = X(r), c = X(e) - 0.03; if (h) { b.quad([a, y, s], [c, y, s], [c, y, s + KASTEN], [a, y, s + KASTEN], null, [[B, h + 0.01, r, 2], [B, h + 0.01, e - 0.001, 2], [B + KASTEN, h + 0.01, e - 0.001, 2], [B + KASTEN, h + 0.01, r, 2]]); for (const z of [0, KASTEN]) b.quad([a, y0, s + z], [c, y0, s + z], [c, y, s + z], [a, y, s + z], null, [[B + 0.1 + z, 0, r, 1], [B + 0.1 + z, 0, e - 0.001, 1], [B + 0.1 + z, h, e - 0.001, 1], [B + 0.1 + z, h, r, 1]]); } r = e; }
  for (let r = 0; r <= n; r++) { const l = r ? H[r - 1] : 0, q = r < n ? H[r] : 0; if (l === q) continue; const h0 = Math.min(l, q), h1 = Math.max(l, q), re = (l > q ? r - 1 : r) + 0.5, x = l > q ? X(r) - 0.03 : X(r); b.quad([x, y0 + h0 * hoch, s], [x, y0 + h0 * hoch, s + KASTEN], [x, y0 + h1 * hoch, s + KASTEN], [x, y0 + h1 * hoch, s], null, [[B, h0, re, 0], [B + KASTEN, h0, re, 0], [B + KASTEN, h1, re, 0], [B, h1, re, 0]]); }
}
// Lampen: Seitenlichter an der Brückennock (halbe Breite w um x0, Höhe yb, s), Topplicht am Mast (ym, sm), Hecklicht (yh, sh)
export function lampen(b, w, yb, s, ym, sm, yh, sh, x0 = 0) { const L = [[x0 - w - 0.12, yb, s, A.ROT, '#ff2a1a'], [x0 + w + 0.12, yb, s, A.GRUEN, '#19ff6a'], [x0, ym, sm, A.WEISS, '#fff4dc'], [0, yh, sh + 0.2, A.WEISS, '#fff4dc']], g = Math.min(0.32, 0.08 + w * 0.02); for (const [x, y, z, a, c] of L) b.leuchte(x, y, z, g, a, c); b.lampen = L.map(([x, y, z, a]) => [x, y, z, a]); }
