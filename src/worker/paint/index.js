// Fertige Texturebenen: Farbe (und bei Werkstoffen Relief) samt verkleinerten Stufen. Läuft in den Workern, kommt ohne Zeichenfläche des Browsers aus
import { FACADE0 } from '../../shared/surf.js';
import { blur, cl } from './noise.js';
import { feld } from './stoffe.js';
import { fassade } from './fassaden.js';

export const REF = 0.42;   // mittlere Helligkeit (linear), auf die jeder Werkstoff gebracht wird; der Shader multipliziert mit M_GAIN / REF
const TO = new Uint8Array(4097), LIN = new Float32Array(256);
for (let i = 0; i <= 4096; i++) TO[i] = Math.round(Math.pow(i / 4096, 1 / 2.2) * 255);
for (let i = 0; i < 256; i++) LIN[i] = Math.pow(i / 255, 2.2);
const enc = (v) => TO[v <= 0 ? 0 : v >= 1 ? 4096 : (v * 4096 + 0.5) | 0];

// Verkleinerte Stufen; Farben im linearen Licht gemittelt (sonst werden feine Muster in der Ferne zu dunkel)
function mips(d, S, color) {
  const L = [d];
  for (let s = S, a = d; s > 1; s >>= 1) {
    const h = s >> 1, b = new Uint8Array(h * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) {
      const p = (y * 2 * s + x * 2) * 4, r = p + s * 4, q = (y * h + x) * 4;
      if (color) for (let j = 0; j < 3; j++) b[q + j] = enc((LIN[a[p + j]] + LIN[a[p + 4 + j]] + LIN[a[r + j]] + LIN[a[r + 4 + j]]) / 4);
      else for (let j = 0; j < 3; j++) b[q + j] = (a[p + j] + a[p + 4 + j] + a[r + j] + a[r + 4 + j] + 2) >> 2;
      b[q + 3] = (a[p + 3] + a[p + 7] + a[r + 3] + a[r + 7] + 2) >> 2;
    }
    L.push(b); a = b;
  }
  return L;
}
// Werkstoff: { a: Farbe + Farbannahme, n: Normale xy, Rauheit, Schatten in den Fugen }
function stoff(id, S, relief) {
  const P = feld(id, S), n = S * S, A = new Uint8Array(n * 4), { k, w, h, q, o, r, g, b } = P, ch = P.ch || [1, 1, 1], tr = Math.max(1, Math.round(P.aoR / P.px)), H = blur(h, S, tr), C = [new Float32Array(n), new Float32Array(n), new Float32Array(n)], N = relief ? new Uint8Array(n * 4) : null, AO = new Float32Array(n);
  let m = 0, mw = 0;
  for (let i = 0; i < n; i++) {
    const e = (h[i] - H[i]) * P.ao, ao = AO[i] = e < 0 ? Math.max(0.25, 1 + e) : 1, f = Math.max(0, k[i]) * (0.45 + ao * 0.55) * (1 + Math.min(0.12, Math.max(0, e) * 0.2)), s = w[i];
    const R = C[0][i] = f * ch[0] * Math.max(0.2, 1 + s * 0.2), G = C[1][i] = f * ch[1] * (1 + s * 0.01), B = C[2][i] = f * ch[2] * Math.max(0.2, 1 - s * 0.26); const t = 1 - o[i]; m += (R * 0.2126 + G * 0.7152 + B * 0.0722) * t; mw += t;
  }
  const f = REF / (m / mw), z = REF / P.gain;
  for (let i = 0, p = 0; i < n; i++, p += 4) { const t = o[i], u = (1 - t) * f, y = t * z * (0.4 + AO[i] * 0.6); A[p] = enc(C[0][i] * u + r[i] * y); A[p + 1] = enc(C[1][i] * u + g[i] * y); A[p + 2] = enc(C[2][i] * u + b[i] * y); A[p + 3] = Math.round((1 - t) * 255); }
  if (N) {
    const d = 1 / (2 * P.px);
    for (let y = 0, i = 0; y < S; y++) { const u = ((y + 1) % S) * S, l = ((y + S - 1) % S) * S; for (let x = 0; x < S; x++, i++) { const dx = (h[y * S + (x + 1) % S] - h[y * S + (x + S - 1) % S]) * d, dy = (h[u + x] - h[l + x]) * d, v = 1 / Math.sqrt(1 + dx * dx + dy * dy), p = i * 4; N[p] = 127.5 - dx * v * 127.5; N[p + 1] = 127.5 - dy * v * 127.5; N[p + 2] = cl(q[i]) * 255; N[p + 3] = AO[i] * 255; } }
  }
  return { a: mips(A, S, true), n: N && mips(N, S, false) };
}
export function paintLayer(id, S, relief) { return id < FACADE0 ? stoff(id, S, relief) : { a: mips(fassade(id, S), S, true), n: null }; }
