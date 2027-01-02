// Alle Flugplätze der Welt (OpenStreetMap, gepackt in flugdaten.js mit tools/flug.mjs): Start- und Landebahnen und Standplätze.
// Einmal entpacken, dann je Kachel die Flughäfen in ihrer Nähe heraussuchen; der Kachelbau (src/worker/flugfeld.js) baut daraus Bahnen,
// der Flugbetrieb (src/air/air.js) lässt dort Flugzeuge starten und landen.
import DATEN from './flugdaten.js';
import BAU from './flugbaudaten.js';
import { TILE_M } from '../shared/geo.js';

const Q = 8192, FACH = 4 * Q, M = TILE_M / Q;   // Gitter 2^27 je Erdumfang: Schritte je Kachel, Kantenlänge eines Suchfachs, Mercatormeter je Schritt
let D = null, B3 = null, warten = null; const fertig = new Map();

// Gebäude an Verkehrsflughäfen (tools/flugbau.mjs) je Kachel: [x, y (Mercatormeter), Art, Geschosse, Höhe, Name]
async function bauten() {
  const b = atob(BAU), z = new Uint8Array(b.length); for (let i = 0; i < z.length; i++) z[i] = b.charCodeAt(i); const t = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  let x = 0, y = 0; B3 = new Map(); for (const l of t.split('\n')) { const q = l.split('\t'); x += +q[0]; y += +q[1]; const k = Math.floor(x / Q) * 16384 + Math.floor(y / Q), e = [x * M, y * M, +q[2], +q[3], +q[4], q[5] || ''], a = B3.get(k); if (a) a.push(e); else B3.set(k, [e]); }
}
const bauIn = (tx, ty) => { const L = []; if (B3) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const e of B3.get((tx + i) * 16384 + ty + j) || []) L.push(e); return L; };

async function entpacken() {
  await bauten().catch((e) => console.warn('Flughafengebäude nicht lesbar', e));
  const b = atob(DATEN), z = new Uint8Array(b.length); for (let i = 0; i < z.length; i++) z[i] = b.charCodeAt(i);
  const r = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), v = new DataView(r.buffer), n = v.getUint32(0, true), L = [1, 2, 3, 4, 5].map(i => v.getUint32(i * 4, true));
  const lesen = (p) => () => { let a = 0, m = 1, c; do { c = r[p++]; a += (c & 127) * m; m *= 128; } while (c > 127); return a % 2 ? -(a + 1) / 2 : a / 2; };
  const A = lesen(24), R = lesen(24 + L[0]), LX = lesen(24 + L[0] + L[1]), LY = lesen(24 + L[0] + L[1] + L[2]), S = lesen(24 + L[0] + L[1] + L[2] + L[3]);
  const k = new Uint8Array(n), b0 = new Uint32Array(n + 1), s0 = new Uint32Array(n + 1), box = new Int32Array(n * 4), B = [], P = [], SK = [], SO = [0], F = new Map(); let x = 0, y = 0;
  for (let i = 0; i < n; i++) {
    k[i] = A(); const nb = A(), ns = A(); b0[i] = B.length / 10; s0[i] = SK.length; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const pt = () => { x += LX(); y += LY(); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
    for (let e = 0; e < nb; e++) { pt(); B.push(x, y); pt(); B.push(x, y, R(), R(), R(), R(), R() * 5, R() * 5); }
    for (let e = 0; e < ns; e++) { const m = S(); SK.push(S()); for (let q = 0; q < m; q++) { pt(); P.push(x, y); } SO.push(P.length / 2); }
    box.set([x0, y0, x1, y1], i * 4); for (let u = Math.floor(x0 / FACH); u <= Math.floor(x1 / FACH); u++) for (let w = Math.floor(y0 / FACH); w <= Math.floor(y1 / FACH); w++) { const q = u * 8192 + w, l = F.get(q); if (l) l.push(i); else F.set(q, [i]); }
  }
  b0[n] = B.length / 10; s0[n] = SK.length; D = { n, k, b0, s0, box, B: new Int32Array(B), P: new Int32Array(P), SK: new Uint8Array(SK), SO: new Uint32Array(SO), F };
}
export function flughafenLaden() { return warten || (warten = entpacken().catch((e) => { console.warn('Flughafenkarte nicht lesbar', e); })); }

// Konvexe Hülle (Andrew)
function huelle(P) {
  P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const o = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), h = (L) => { const r = []; for (const p of L) { while (r.length > 1 && o(r[r.length - 2], r[r.length - 1], p) <= 0) r.pop(); r.push(p); } r.pop(); return r; };
  return P.length < 3 ? P : [...h(P), ...h(P.reverse())];
}

// Ein Flughafen: { id, k: 0 Graspiste … 3 Verkehrsflughafen, mil, s: Meter je Mercatormeter, b: Bahnen, h: Hülle, st: Standplätze, x, y: Mitte }, Punkte in Mercatormetern.
// Bahn: { a, b: Enden, w: Breite, o: 0 Asphalt 1 Beton 2 Gras 3 Schotter, n: Kennung in Richtung a → b, l: 0 – 1 L 2 C 3 R, da, db: versetzte Schwelle }
export function flughafen(i) {
  let f = fertig.get(i); if (f) return f; const { k, b0, s0, box, B, P, SK, SO } = D, my = (box[i * 4 + 1] + box[i * 4 + 3]) / 2 * M, s = 1 / Math.cosh(Math.PI * (1 - 2 * my / (Q * 16384 * M)));
  f = { id: i, k: k[i] & 3, mil: k[i] > 3, s, b: [], h: null, st: [], x: (box[i * 4] + box[i * 4 + 2]) / 2 * M, y: my, box: [0, 1, 2, 3].map(e => box[i * 4 + e] * M) };
  for (let e = b0[i]; e < b0[i + 1]; e++) { const q = B.subarray(e * 10, e * 10 + 10); f.b.push({ a: [q[0] * M, q[1] * M], b: [q[2] * M, q[3] * M], w: q[4], o: q[5], n: q[6], l: q[7], da: q[8], db: q[9] }); }
  for (let e = s0[i]; e < s0[i + 1]; e++) { const p = []; for (let q = SO[e + 1] - 1; q >= SO[e]; q--) p.push([P[q * 2] * M, P[q * 2 + 1] * M]); f.st.push({ p, k: SK[e], id: e }); }   // gespeichert ist der Haltepunkt zuerst
  f.h = huelle([...f.b.flatMap(q => [q.a, q.b]), ...f.st.flatMap(q => q.p)]); if (fertig.size > 300) fertig.clear(); fertig.set(i, f); return f;
}
// Nummern aller Flughäfen, deren Umriss ein Rechteck (Mercatormeter) berührt
export function flughafenIn(x0, y0, x1, y1) {
  if (!D) return []; x0 /= M; y0 /= M; x1 /= M; y1 /= M; const S = new Set(), { F, box } = D; for (let u = Math.floor(x0 / FACH); u <= Math.floor(x1 / FACH); u++) for (let w = Math.floor(y0 / FACH); w <= Math.floor(y1 / FACH); w++) for (const i of F.get(u * 8192 + w) || []) if (box[i * 4] <= x1 && box[i * 4 + 2] >= x0 && box[i * 4 + 1] <= y1 && box[i * 4 + 3] >= y0) S.add(i);
  return [...S].sort((a, b) => a - b);
}
// Für den Bau einer Kachel: alle Flughäfen, die auf ihre Höhen (samt Rand) wirken, mit den Standplätzen dieser Kachel. null: keiner
export function flughafenNahe(tx, ty) {
  const cy = 1 / Math.cosh(Math.PI * (1 - 2 * (ty + 0.5) / 16384)), r = TILE_M * 1.1 + 1100 / cy, L = flughafenIn(tx * TILE_M - r, ty * TILE_M - r, (tx + 1) * TILE_M + r, (ty + 1) * TILE_M + r); if (!L.length) return null;
  const x0 = tx * TILE_M - 90 / cy, y0 = ty * TILE_M - 90 / cy, x1 = (tx + 1) * TILE_M + 90 / cy, y1 = (ty + 1) * TILE_M + 90 / cy;
  const bau = bauIn(tx, ty); return L.map((i, n) => { const f = flughafen(i); return { ...f, bau: n ? null : bau, st: f.st.filter(q => { const e = q.p[q.p.length - 1]; return e[0] > x0 && e[0] < x1 && e[1] > y0 && e[1] < y1; }) }; });
}
