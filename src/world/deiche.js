// Alle Deiche der Welt (OpenStreetMap, gepackt in deichdaten.js): einmal entpacken, dann je Kachel die Stücke in ihrer Nähe heraussuchen.
// Gitter: 2^25 Schritte je Erdumfang, also 2048 je Kachel (z14). Der Kachelbau (src/worker/dikes.js) macht daraus Dämme.
import DATEN from './deichdaten.js';
import { TILE_M } from '../shared/geo.js';

const Q = 2048, FACH = 8192;   // Schritte je Kachel, Kantenlänge eines Suchfachs
let D = null, warten = null;

async function entpacken() {
  const b = atob(DATEN), z = new Uint8Array(b.length); for (let i = 0; i < z.length; i++) z[i] = b.charCodeAt(i);
  const r = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), v = new DataView(r.buffer), n = v.getUint32(0, true), nk = v.getUint32(4, true), nx = v.getUint32(8, true), np = v.getUint32(12, true);
  const lesen = (p) => () => { let a = 0, m = 1, c; do { c = r[p++]; a += (c & 127) * m; m *= 128; } while (c > 127); return a % 2 ? -(a + 1) / 2 : a / 2; };
  const K = lesen(16), LX = lesen(16 + nk), LY = lesen(16 + nk + nx), off = new Uint32Array(n + 1), art = new Uint8Array(n), X = new Int32Array(np), Y = new Int32Array(np), S = new Float64Array(np), kette = new Uint32Array(np), F = new Map();
  let x = 0, y = 0, p = 0; for (let c = 0; c < n; c++) {
    const m = K(); art[c] = K(); off[c] = p;
    for (let i = 0; i < m; i++, p++) {
      X[p] = x += LX(); Y[p] = y += LY(); kette[p] = c; if (!i) continue; S[p] = S[p - 1] + Math.hypot(X[p] - X[p - 1], Y[p] - Y[p - 1]);
      for (let u = Math.floor(Math.min(X[p], X[p - 1]) / FACH), u1 = Math.floor(Math.max(X[p], X[p - 1]) / FACH); u <= u1; u++) for (let w = Math.floor(Math.min(Y[p], Y[p - 1]) / FACH), w1 = Math.floor(Math.max(Y[p], Y[p - 1]) / FACH); w <= w1; w++) { const k = u * 4096 + w, l = F.get(k); if (l) l.push(p - 1); else F.set(k, [p - 1]); }
    }
  }
  off[n] = p; D = { off, art, X, Y, S, kette, F, n };
}

// Erst entpacken (etwa eine Zehntelsekunde), dann fertig. Ohne Entpacker im Browser gibt es keine Deiche, das Spiel läuft trotzdem
export function deicheLaden() { return warten || (warten = entpacken().catch((e) => { console.warn('Deichkarte nicht lesbar', e); })); }

// Deichstücke in der Nähe einer Kachel (weit: bis 760 m, so weit rechnet dikes.js über den Rand hinaus; s: Maßstab der Region):
// [{ c: Kette, k: Klasse, a: Weg ab dem Anfang der Kette, von/bis: Anfang und Ende der Kette dabei?, p: [x, y, …] ab der Kachelecke }]
export function deicheNahe(tx, ty, s, weit = true) {
  if (!D) return null; const rand = Math.ceil((weit ? 760 : 120) * Q / (TILE_M * s)), { X, Y, S, kette, off, art, F } = D, x0 = tx * Q - rand, y0 = ty * Q - rand, x1 = (tx + 1) * Q + rand, y1 = (ty + 1) * Q + rand, L = new Set();
  for (let u = Math.floor(x0 / FACH); u <= Math.floor(x1 / FACH); u++) for (let w = Math.floor(y0 / FACH); w <= Math.floor(y1 / FACH); w++) for (const p of F.get(u * 4096 + w) || []) if (Math.max(X[p], X[p + 1]) >= x0 && Math.min(X[p], X[p + 1]) <= x1 && Math.max(Y[p], Y[p + 1]) >= y0 && Math.min(Y[p], Y[p + 1]) <= y1) L.add(p);
  if (!L.size) return null; const A = [...L].sort((a, b) => a - b), out = [];
  for (let i = 0; i < A.length;) {
    let j = i; while (j + 1 < A.length && A[j + 1] === A[j] + 1 && kette[A[j + 1]] === kette[A[i]]) j++;
    const c = kette[A[i]], a = Math.max(off[c], A[i] - 1), e = Math.min(off[c + 1] - 1, A[j] + 2), p = []; for (let q = a; q <= e; q++) p.push(X[q] - tx * Q, Y[q] - ty * Q);   // ein Punkt mehr an beiden Enden, für die Rundung
    out.push({ c, k: art[c], a: S[a], von: a === off[c], bis: e === off[c + 1] - 1, p }); i = j + 1;
  }
  return out;
}
