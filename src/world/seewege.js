// Schifffahrt der Welt (OpenStreetMap, gepackt in seedaten.js mit tools/see.mjs): Seewege, Binnenwasserstraßen, Fährlinien, Kais mit ihren
// Kranbahnen, Containerlager und Häfen ohne eingezeichneten Kai. Einmal entpacken, dann je Gegend heraussuchen; daraus macht sea/schiffe.js den Betrieb.
import DATEN from './seedaten.js';
import { TILE_M } from '../shared/geo.js';

const M4 = TILE_M / 512, M1 = TILE_M / 2048;   // Mercatormeter je Schritt: Wege auf 2^23, alles andere auf 2^25 Schritte je Erdumfang
let D = null, warten = null; const fertig = new Map();

async function entpacken() {
  const b = atob(DATEN), z = new Uint8Array(b.length); for (let i = 0; i < z.length; i++) z[i] = b.charCodeAt(i);
  const r = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); let o = 0;
  const u = () => { let a = 0, m = 1, c; do { c = r[o++]; a += (c & 127) * m; m *= 128; } while (c > 127); return a; }, s = () => { const a = u(); return a % 2 ? -(a + 1) / 2 : a / 2; };
  // Wege: Kopf je Weg (Art und Größe, Zusatz, Tempo, Abstand), Punkte, Umriss, Haltestellen
  const n = u(), kopf = new Uint16Array(n * 4), ab = new Uint32Array(n + 1), box = new Int32Array(n * 4), H = new Map(); let P = new Int32Array(1 << 20), k = 0, X = 0, Y = 0;
  for (let i = 0; i < n; i++) {
    const a = r[o++], e = r[o++]; kopf[i * 4] = a; kopf[i * 4 + 1] = e; kopf[i * 4 + 2] = u(); kopf[i * 4 + 3] = u(); const m = u(); let x = X += s(), y = Y += s(), x0 = x, x1 = x, y0 = y, y1 = y; if (k + m * 2 > P.length) { const q = new Int32Array(P.length * 2); q.set(P); P = q; }
    for (let j = 0; j < m; j++) { if (j) { x += s(); y += s(); if (x < x0) x0 = x; else if (x > x1) x1 = x; if (y < y0) y0 = y; else if (y > y1) y1 = y; } P[k++] = x; P[k++] = y; } ab[i + 1] = k / 2; box[i * 4] = x0; box[i * 4 + 1] = y0; box[i * 4 + 2] = x1; box[i * 4 + 3] = y1;
    if (e & 4) { const h = []; let v = 0; for (let j = u(); j > 0; j--) h.push(v += u()); H.set(i, h); }
  }
  // Kais: Enden, Art und Größe, Kräne [Anfang, Ende (%), Anzahl, Spurweite, Abstand von der Kante]
  const nk = u(), K = new Int32Array(nk * 4), KA = new Uint8Array(nk * 6); X = Y = 0; for (let i = 0; i < nk; i++) { X += s(); Y += s(); K[i * 4] = X; K[i * 4 + 1] = Y; K[i * 4 + 2] = X + s(); K[i * 4 + 3] = Y + s(); const a = KA[i * 6] = r[o++]; if (a & 64) { KA[i * 6 + 1] = u(); KA[i * 6 + 2] = u(); for (let j = 3; j < 6; j++) KA[i * 6 + j] = r[o++]; } }
  const nf = u(), F = new Int32Array(nf * 5); X = Y = 0; for (let i = 0; i < nf; i++) { X += s(); Y += s(); F.set([X, Y, u(), u(), u()], i * 5); }
  const nh = u(), Q = new Int32Array(nh * 3); X = Y = 0; for (let i = 0; i < nh; i++) { X += s(); Y += s(); Q.set([X, Y, r[o++]], i * 3); }
  D = { n, kopf, ab, box, H, P: P.slice(0, k), nk, K, KA, nf, F, nh, Q };
}
export function seekarteLaden() { return warten || (warten = entpacken().catch((e) => { console.warn('Seekarte nicht lesbar', e); })); }
export const seekarteDa = () => !!D;

// Nummern der Wege, deren Umriss ein Rechteck (Mercatormeter) berührt
export function wegeIn(x0, y0, x1, y1) { const L = []; if (!D) return L; x0 /= M4; y0 /= M4; x1 /= M4; y1 /= M4; const B = D.box; for (let i = 0, k = 0; i < D.n; i++, k += 4) if (B[k] <= x1 && B[k + 2] >= x0 && B[k + 1] <= y1 && B[k + 3] >= y0) L.push(i); return L; }
// Ein Weg: { id, art: 0 See 1 Binnen 2 Fähre, c: Größenklasse oder Fährart, kf: Kreuzfahrtanteil, zu: Rundkurs, ein: nur in Punktrichtung, v: m/s, ab: Abstand der Schiffe (km), p: [x, y …] in Mercatormetern, halt: Punktnummern }
export function weg(i) {
  let w = fertig.get(i); if (w) return w; const { kopf, ab, P, H } = D, a = kopf[i * 4], p = new Float64Array(P.subarray(ab[i] * 2, ab[i + 1] * 2)); for (let j = 0; j < p.length; j++) p[j] *= M4;
  w = { id: i, art: a & 3, c: (a >> 2) & 15, zu: !!(a & 64), ein: !!(a & 128), kf: kopf[i * 4 + 1] & 3, v: kopf[i * 4 + 2] / 10, ab: kopf[i * 4 + 3] / 10, p, halt: H.get(i) || [] }; if (fertig.size > 400) fertig.clear(); fertig.set(i, w); return w;
}
// Kais in einem Rechteck: { id, a, b: Enden, art: 0 Stückgut 1 Container 2 Kreuzfahrt 4 Binnenhafen 5 Kranbahn (Kai in der Nähe suchen), c: Größe, kr: { u0, u1: Anteil, n, w: Spurweite, v: Abstand, wipp } }
export function kaisIn(x0, y0, x1, y1) {
  const L = []; if (!D) return L; x0 /= M1; y0 /= M1; x1 /= M1; y1 /= M1; const { K, KA } = D;
  for (let i = 0; i < D.nk; i++) { const k = i * 4, ax = K[k], ay = K[k + 1], bx = K[k + 2], by = K[k + 3]; if (Math.max(ax, bx) < x0 || Math.min(ax, bx) > x1 || Math.max(ay, by) < y0 || Math.min(ay, by) > y1) continue; const q = i * 6, a = KA[q]; L.push({ id: i, a: [ax * M1, ay * M1], b: [bx * M1, by * M1], art: a & 7, c: (a >> 3) & 7, kr: a & 64 ? { u0: KA[q + 1] / 100, u1: KA[q + 2] / 100, n: KA[q + 3], w: KA[q + 4], v: KA[q + 5], wipp: a > 127 } : null }); }
  return L;
}
// Steht hier Containerumschlag? Containerkai oder Kranbahn für Containerbrücken
export const terminal = (k) => k.art === 1 || (k.art === 5 && k.c !== 6 && !(k.kr && k.kr.wipp)) || !!(k.kr && !k.kr.wipp && k.kr.w > 14 && k.art !== 4);
// Containerkais an einer Kachel (dahinter wächst nichts): [x, y, x, y] in Mercatormetern ab der Kachelecke; Häfen ohne Kai: [x, y, Umkreis]
export function terminalsNahe(tx, ty) {
  const r = 340 * Math.cosh(Math.PI * (1 - 2 * (ty + 0.5) / 16384)), x = tx * TILE_M, y = ty * TILE_M, L = kaisIn(x - r, y - r, x + TILE_M + r, y + TILE_M + r).filter(k => terminal(k) && (k.b[0] - k.a[0]) ** 2 + (k.b[1] - k.a[1]) ** 2 > (r * 0.44) ** 2); const R = L.map(k => [k.a[0] - x, k.a[1] - y, k.b[0] - x, k.b[1] - y]), w = r * 2.6; for (const h of haefenIn(x - w, y - w, x + TILE_M + w, y + TILE_M + w)) if (h.box) R.push([h.x - x, h.y - y, w]); return R.length ? R : null;
}
// Containerlager { id, x, y, dx, dy: Längsrichtung, l, w: Meter } und Häfen ohne Kai { id, x, y, box: Container (sonst Kreuzfahrt) }
export function felderIn(x0, y0, x1, y1) { const L = []; if (!D) return L; const { F } = D; for (let i = 0; i < D.nf; i++) { const k = i * 5, x = F[k] * M1, y = F[k + 1] * M1; if (x > x0 && x < x1 && y > y0 && y < y1) { const w = F[k + 2] / 512 * Math.PI; L.push({ id: i, x, y, dx: Math.cos(w), dy: Math.sin(w), l: F[k + 3], w: F[k + 4] }); } } return L; }
export function haefenIn(x0, y0, x1, y1) { const L = []; if (!D) return L; const { Q } = D; for (let i = 0; i < D.nh; i++) { const k = i * 3, x = Q[k] * M1, y = Q[k + 1] * M1; if (x > x0 && x < x1 && y > y0 && y < y1) L.push({ id: i, x, y, box: !!Q[k + 2] }); } return L; }
