// Gewässer: Flüsse, Bäche, Gräben, Kanäle, Seen und Meer als eigene, ebene Wasserflächen mit Ufern statt blauer Farbe auf der Wiese.
//  1. Spiegel (waterLevels): grobes Raster über die Kachel und ihre Nachbarn; geglättete Untergrenze der Höhendaten entlang des Gewässers
//  2. Uferlinie (Water): Abstand zum Ufer auf einem feinen Raster, im Wasser negativ. Wo Straßen, Gleise und Wege ohne Brücke darüber
//     führen, liegt ein Damm mit Durchlass
//  3. Das Gelände wird am Ufer auf den Spiegel abgestimmt und an der Uferlinie ausgeschnitten; dort beginnt eine Böschung oder Kaimauer
// Was die Kachelgrenze berührt, hängt nur von den Kartendaten ab: Beide Nachbarkacheln rechnen dasselbe, es entsteht keine Stufe.
import earcut from 'earcut';
import { TILE_M, mercToLonLat } from '../shared/geo.js';
import { demHeight, ensureDem } from './dem.js';
import { getNetTile } from './tiles.js';
import { classifyRings } from './mvt.js';
import { M } from '../shared/surf.js';
import { tubeHeight } from './terrain.js';

const P = 96;        // Bildpunkte des Spiegel-Rasters je Kachel (≈ 15 m)
const IT = 60;       // Glättungsschritte: Jeder trägt einen Bildpunkt weit, zusammen weniger als eine Kachelbreite
const MORE = 3;      // Ringe zusätzlich für die Schritte nach der Glättung
const KEEP = 30;     // so weit (Bildpunkte ≈ 450 m) gilt der Spiegel auch außerhalb der Kachel (Straßennetz, net.js)
const DIL = 7;       // … und so weit über das Ufer hinaus
const DROP = 0.5;    // der Spiegel liegt etwas unter der Untergrenze der Höhendaten (sie sehen oft nur das Ufer)
const RISE = 0.65;   // mindestens so hoch liegt das Land am Ufer über dem Wasser
const TOWN = [0, 1.15, 0.6, 0.2, 1.15, 0, 0.5, 0.3];   // in der Stadt liegt der Spiegel tiefer unter den Kais: In engen Fleeten sehen die Höhendaten nur die Ufer (je Art, m)
const NIL = 1e6;

export const KIND = { RIVER: 1, LAKE: 2, POND: 3, CANAL: 4, OCEAN: 5, STREAM: 6, DITCH: 7 };
const AREA = { river: 1, lake: 2, pond: 3, dock: 4, canal: 4, ocean: 5 }, LINE = { river: 1, canal: 4, stream: 6, ditch: 7, drain: 7 };
const HALF = { river: 4.6, canal: 3.6, stream: 2.2, ditch: 1.5, drain: 1.5 };   // halbe Breite an der Böschungskante (Gewässer, die nur als Linie eingetragen sind)

// ------------------------------------------------------------------ Kartendaten
const cache = new WeakMap();
function sources(T) {
  let q = cache.get(T); if (q) return q; q = { polys: [], lines: [] }; const L = T.layers || {};
  if (L.water) for (const f of L.water.features) {
    if (f.type !== 3 || !f.geom || f.props.class === 'swimming_pool' || f.props.brunnel === 'tunnel') continue;
    for (const p of classifyRings(f.geom)) {
      const o = p.outer; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < o.length; i += 2) { if (o[i] < x0) x0 = o[i]; if (o[i] > x1) x1 = o[i]; if (o[i + 1] < y0) y0 = o[i + 1]; if (o[i + 1] > y1) y1 = o[i + 1]; }
      q.polys.push({ f, kind: AREA[f.props.class] || 2, rings: [o, ...p.holes], x0, y0, x1, y1 });
    }
  }
  if (L.waterway) for (const f of L.waterway.features) {
    const c = f.props.class; if (f.type !== 2 || !f.geom || f.props.brunnel === 'tunnel' || !LINE[c]) continue;
    for (const p of f.geom) if (p.length >= 4) q.lines.push({ p, kind: LINE[c], hw: HALF[c] });
  }
  cache.set(T, q); return q;
}

// Vieleck (alle Ringe zusammen, gerade-ungerade) zeilenweise füllen. Rasterpunkt i liegt bei (i + off) · st, Ecken bei r · k + (ox, oz).
// Halboffen gerechnet: Ein Punkt auf der gemeinsamen Kante zweier Flächen gehört genau einer
const rows = [];
function fill(rings, k, ox, oz, st, off, i0, i1, j0, j1, cb) {
  while (rows.length <= j1 - j0) rows.push([]); let lo = Infinity, hi = -1;
  for (const r of rings) for (let i = 0, p = r.length - 2; i < r.length; p = i, i += 2) {
    const az = r[p + 1] * k + oz, bz = r[i + 1] * k + oz; if (az === bz) continue;
    const a = Math.max(j0, Math.ceil(Math.min(az, bz) / st - off)), b = Math.min(j1, Math.ceil(Math.max(az, bz) / st - off) - 1); if (a > b) continue;
    const ax = r[p] * k + ox, m = (r[i] * k + ox - ax) / (bz - az); for (let j = a; j <= b; j++) rows[j - j0].push(ax + ((j + off) * st - az) * m);
    if (a < lo) lo = a; if (b > hi) hi = b;
  }
  for (let j = lo; j <= hi; j++) {
    const L = rows[j - j0]; if (L.length > 1) {
      if (L.length === 2) { if (L[0] > L[1]) L.reverse(); } else L.sort((a, b) => a - b);
      for (let q = 0; q + 1 < L.length; q += 2) { const a = Math.max(i0, Math.ceil(L[q] / st - off)), b = Math.min(i1, Math.ceil(L[q + 1] / st - off) - 1); if (a <= b) cb(j, a, b); }
    }
    L.length = 0;
  }
}
// Punkte entlang eines Linienzugs, höchstens step auseinander: cb(x, y, dx, dy (Richtung, Länge 1), Länge, für die der Punkt steht)
function along(p, step, closed, cb) {
  for (let i = closed ? 0 : 2, a = closed ? p.length - 2 : 0; i < p.length; a = i, i += 2) {
    const dx = p[i] - p[a], dy = p[i + 1] - p[a + 1], l = Math.hypot(dx, dy); if (!l) continue; const m = Math.max(1, Math.ceil(l / step));
    for (let q = 0; q < m; q++) { const t = (q + 0.5) / m; cb(p[a] + dx * t, p[a + 1] + dy * t, dx / l, dy / l, l / m); }
  }
}

// ------------------------------------------------------------------ Spiegel
// null: kein Gewässer in der Nähe. far: ferne Kachel (nur eigene Daten)
export async function waterLevels(T, tx, ty, s, far = false) {
  const E = T.extent, tiles = [{ T, dx: 0, dy: 0, own: true }];
  if (!far) {
    const jobs = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) jobs.push(getNetTile(tx + dx, ty + dy).then(N => N && N.extent === E ? { T: N, dx, dy, own: false } : null).catch(() => null));
    for (const t of await Promise.all(jobs)) if (t) tiles.push(t);
  }
  for (const t of tiles) t.src = sources(t.T);
  if (!tiles.some(t => t.src.polys.length || t.src.lines.length)) return null;
  if (!far) await ensureDem((tx - 0.99) * TILE_M, (ty - 0.99) * TILE_M, (tx + 1.99) * TILE_M, (ty + 1.99) * TILE_M);
  const W = new Levels(tiles, tx, ty, s, E, far); return W.any ? W : null;
}

class Levels {
  constructor(tiles, tx, ty, s, E, far) {
    this.tiles = tiles; this.tx = tx; this.ty = ty; this.S = TILE_M * s; this.k = this.S / E; this.E = E; this.far = far;
    const B = far ? 1 : 3, o = this.o = far ? 0 : 1, W = this.W = B * P + 2, n = W * W, U = E / P;   // ringsum ein leerer Rand
    // art: 0 Land, 1 nur Linie oder Uferkante, 2 Fläche, 3 Meer; big: breites Gewässer
    const art = new Uint8Array(n), h = new Float32Array(n), cnt = new Uint16Array(n), big = new Float32Array(n), kind = new Uint8Array(n);
    const at = (t) => (t.dy + o) * P * W + W + (t.dx + o) * P + 1, dem = (t, u, v) => demHeight((tx + t.dx) * TILE_M + u / E * TILE_M, (ty + t.dy) * TILE_M + v / E * TILE_M);
    for (const t of tiles) for (const p of t.src.polys) fill(p.rings, 1, 0, 0, U, 0.5, 0, P - 1, 0, P - 1, (j, a, b) => { const q = at(t) + j * W; for (let i = a; i <= b; i++) { art[q + i] = p.kind === 5 ? 3 : Math.max(2, art[q + i]); if (kind[q + i] !== 5) kind[q + i] = p.kind; big[q + i] = 1; } });
    const mark = (t, u, v, kd, wide) => {
      const i = Math.floor(u / U), j = Math.floor(v / U); if (i < 0 || j < 0 || i >= P || j >= P) return; const q = at(t) + j * W + i;
      if (wide) big[q] = 1; if (art[q] > 1) return; art[q] = 1; h[q] += dem(t, u, v); cnt[q]++; if (!kind[q] || kd < kind[q]) kind[q] = kd;
    };
    for (const t of tiles) {
      for (const p of t.src.polys) if (p.kind !== 5) for (const r of p.rings) along(r, U * 0.45, true, (u, v) => mark(t, u, v, p.kind, true));
      for (const l of t.src.lines) along(l.p, U * 0.45, false, (u, v) => mark(t, u, v, l.kind, l.kind < 6));
    }
    this._town(); const px = this.S / P;
    // Quellen und andere Linienenden behalten ihre Höhe: Die Glättung zöge sie am Hang sonst tief in den Boden
    const tip = new Uint8Array(n), ring2 = [-2 * W - 2, -2 * W - 1, -2 * W, -2 * W + 1, -2 * W + 2, 2 - W, 2, W + 2, 2 * W + 2, 2 * W + 1, 2 * W, 2 * W - 1, 2 * W - 2, W - 2, -2, -W - 2];
    for (const t of tiles) for (const l of t.src.lines) for (const a of [0, l.p.length - 2]) {
      const i = Math.floor(l.p[a] / U), j = Math.floor(l.p[a + 1] / U); if (i < 0 || j < 0 || i >= P || j >= P) continue; const q = at(t) + j * W + i; if (art[q] !== 1) continue;
      let g = 0; for (let c = 0; c < 16; c++) if (art[q + ring2[c]] && !art[q + ring2[(c + 15) & 15]]) g++; if (g < 2) tip[q] = 1;   // höchstens ein Arm führt weiter
    }
    // Wasserpunkte nach ihrer Entfernung vom Gebiet, in dem der Spiegel gebraucht wird: Weiter außen genügen weniger Schritte
    const lo = o * P - (far ? 0 : KEEP), hi = o * P + P - 1 + (far ? 0 : KEEP), rings = Array.from({ length: IT + MORE + 1 }, () => []);
    const ring = (i, j) => Math.max(0, lo - i, i - hi, lo - j, j - hi);
    for (let j = 0; j < B * P; j++) for (let i = 0; i < B * P; i++) {
      const q = (j + 1) * W + i + 1; if (!art[q]) continue; const r = ring(i, j); if (r > IT + MORE) { art[q] = 0; h[q] = 0; continue; }
      h[q] = art[q] === 3 ? 0 : art[q] === 1 ? h[q] / cnt[q] : dem({ dx: Math.floor(i / P) - o, dy: Math.floor(j / P) - o }, (i % P + 0.5) * U, (j % P + 0.5) * U); if (art[q] < 3) h[q] -= TOWN[kind[q]] * this.town((i + 0.5 - o * P) * px, (j + 0.5 - o * P) * px); rings[r].push(q);
    }
    this.any = false; if (!rings[0].length) return;
    const L = [], end = []; for (const r of rings) { for (const q of r) L.push(q); end.push(L.length); }
    const nb = [-W - 1, -W, -W + 1, -1, 0, 1, W - 1, W, W + 1], num = new Uint8Array(n); for (const q of L) { let c = 0; for (const d of nb) if (art[q + d]) c++; num[q] = c; }
    let u = h.slice(), v = new Float32Array(n), hs = null; const avg = (u, q) => (u[q - W - 1] + u[q - W] + u[q - W + 1] + u[q - 1] + u[q] + u[q + 1] + u[q + W - 1] + u[q + W] + u[q + W + 1]) / num[q];
    for (let it = 0; it < IT; it++) {
      const m = end[far ? 0 : IT + MORE - 1 - it];
      for (let a = 0; a < m; a++) { const q = L[a]; v[q] = art[q] === 3 ? 0 : tip[q] ? h[q] : avg(u, q); }
      const w = u; u = v; v = w; if (it === 5) hs = u.slice();
      if (it === 19 || it === 39) for (let a = 0; a < m; a++) { const q = L[a]; if (h[q] < u[q]) u[q] = h[q]; }   // Untergrenze: Buckel der Höhendaten zählen nicht
    }
    // Steile Bäche folgen dem Hang: Je größer ihr Gefälle, desto weniger darf der Spiegel vom kaum geglätteten Gelände abweichen
    for (let a = 0; a < end[far ? 0 : 1]; a++) {
      const q = L[a]; v[q] = u[q]; if (art[q] !== 1 || tip[q]) continue; let sl = 0.004;
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const r = q + y * W + x; if ((x || y) && art[r]) sl = Math.max(sl, Math.abs(u[r] - u[q]) / (Math.hypot(x, y) * px)); }
      v[q] = Math.max(hs[q] - 3 - 0.6 / sl, Math.min(hs[q] + 0.5 + 0.1 / sl, u[q]));
    }
    for (let a = 0; a < end[0]; a++) { const q = L[a]; u[q] = art[q] !== 1 || tip[q] ? v[q] : avg(v, q); }
    // Spiegel über das Ufer hinaus fortsetzen
    const lev = this.lev = new Float32Array(n).fill(NaN), step = this.step = new Uint8Array(n).fill(255); let front = [];
    for (let a = 0; a < end[0]; a++) { const q = L[a]; lev[q] = u[q] - DROP; step[q] = 0; front.push(q); }
    const x0 = Math.max(0, lo) + 1, x1 = Math.min(B * P - 1, hi) + 1;
    for (let c = 1; c <= DIL; c++) {
      const next = []; for (const q of front) for (const d of nb) { const r = q + d, i = r % W, j = (r - i) / W; if (step[r] === 255 && i >= x0 && i <= x1 && j >= x0 && j <= x1) { step[r] = 254; next.push(r); } }
      const val = next.map(r => { let a = 0, b = 0, m = 0; for (const d of nb) if (step[r + d] < c) { a += lev[r + d]; b += big[r + d]; m++; } return [a / m, b / m]; });
      next.forEach((r, i) => { lev[r] = val[i][0]; big[r] = val[i][1]; step[r] = c; }); front = next;
    }
    this.any = true; this.big = big; this.art = art; this.kind = kind; this._flow(at, U);
    // tiefste erlaubte Höhe des Landes; landeinwärts verliert sich das
    const low = this.low = new Float32Array(n).fill(-9999); for (let q = 0; q < n; q++) if (step[q] < 255) low[q] = lev[q] + RISE - Math.max(0, step[q] - 1) * px * 0.06;
  }

  // Strömung (Richtung und Stärke) von den Flusslinien in die Flächen tragen
  _flow(at, U) {
    const { W, art } = this, n = W * W, fx = this.fx = new Float32Array(n), fz = this.fz = new Float32Array(n), SP = [0, 0.9, 0.1, 0.05, 0.14, 0, 0.8, 0.1], seen = new Uint8Array(n); let front = [];
    for (const t of this.tiles) for (const l of t.src.lines) along(l.p, U * 0.45, false, (u, v, dx, dy, len) => { const i = Math.floor(u / U), j = Math.floor(v / U); if (i < 0 || j < 0 || i >= P || j >= P) return; const q = at(t) + j * W + i; if (!art[q]) return; fx[q] += dx * len; fz[q] += dy * len; if (!seen[q]) { seen[q] = 1; front.push(q); } });
    for (const q of front) { const l = Math.hypot(fx[q], fz[q]) || 1, v = SP[this.kind[q]]; fx[q] *= v / l; fz[q] *= v / l; }
    for (let c = 0; c < 45 && front.length; c++) {
      const next = []; for (const q of front) for (const d of [-1, 1, -W, W]) if (art[q + d] && !seen[q + d]) { seen[q + d] = 2; next.push(q + d); }
      const val = next.map(q => { let a = 0, b = 0, m = 0; for (const d of [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1]) if (seen[q + d] === 1) { a += fx[q + d]; b += fz[q + d]; m++; } const f = this.kind[q] === 2 || this.kind[q] === 3 ? 0.9 : 0.995; return m ? [a / m * f, b / m * f] : [0, 0]; });
      next.forEach((q, i) => { fx[q] = val[i][0]; fz[q] = val[i][1]; seen[q] = 1; }); front = next;
    }
  }

  // Wie städtisch ist die Gegend? Aus der Dichte des Straßennetzes (Gebäude liegen von den Nachbarkacheln nicht vor)
  _town() {
    const Q = this.Q = 24, B = this.far ? 1 : 3, n = this.TW = B * Q, { o, E, k } = this; let a = new Float32Array(n * n);
    for (const t of this.tiles) for (const r of t.T.roads) {
      if (!r.prof || r.prof.rank < 4 || r.prof.rank > 7 || r.prof.ramp || r.brunnel === 'tunnel') continue;
      for (const p of r.parts) along(p, E / Q / 4, false, (u, v, dx, dy, l) => { const i = Math.floor(u / E * Q), j = Math.floor(v / E * Q); if (i >= 0 && j >= 0 && i < Q && j < Q) a[((t.dy + o) * Q + j) * n + (t.dx + o) * Q + i] += l; });
    }
    for (let c = 0; c < 2; c++) { const b = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0, m = 0; for (let y = Math.max(0, j - 1); y <= Math.min(n - 1, j + 1); y++) for (let x = Math.max(0, i - 1); x <= Math.min(n - 1, i + 1); x++) { s += a[y * n + x]; m++; } b[j * n + i] = s / m; } a = b; }
    const f = k / (this.S / Q) ** 2 * 1000; for (let i = 0; i < a.length; i++) { const t = Math.max(0, Math.min(1, (a[i] * f - 9) / 9)); a[i] = t * t * (3 - 2 * t); }   // km Straße je km²
    this.tn = a;
  }
  // Farbe des Wassers (linear, ×2040) und Stärke der Wellen je Bildpunkt: [r, g, b, w]
  look() {
    if (this.lk) return this.lk; const { W, art, kind, lev, S, o } = this, n = W * W, g = mercToLonLat((this.tx + 0.5) * TILE_M, (this.ty + 0.5) * TILE_M), warm = Math.max(0, Math.min(1, (38 - Math.abs(g.lat)) / 14));
    const alps = g.lat > 45.3 && g.lat < 48.4 && g.lon > 5.6 && g.lon < 16.5, C = [0, [0.034, 0.045, 0.03, 0.5], [0.016, 0.038, 0.04, 0.42], [0.036, 0.042, 0.02, 0.12], [0.025, 0.037, 0.028, 0.2], [0.012, 0.034 + 0.026 * warm, 0.046 + 0.04 * warm, 1], [0.056, 0.05, 0.032, 0.3], [0.028, 0.034, 0.016, 0.08]], T = [0.03, 0.082, 0.078];
    let A = [0, 1, 2, 3].map(() => new Float32Array(n)); const L = []; for (let q = 0; q < n; q++) if (art[q] && this.step[q] === 0) { L.push(q); const c = C[kind[q]] || C[1], a = alps && lev[q] > 430 && kind[q] < 3 ? 0.75 : 0; for (let i = 0; i < 3; i++) A[i][q] = (c[i] + (T[i] - c[i]) * a) * 2040; A[3][q] = c[3] * 255; }
    for (let it = 0; it < 4; it++) A = A.map(a => { const b = new Float32Array(n); for (const q of L) { let s = 0, m = 0; for (let y = -W; y <= W; y += W) for (let x = -1; x <= 1; x++) if (art[q + y + x] && this.step[q + y + x] === 0) { s += a[q + y + x]; m++; } b[q] = s / m; } return b; });
    return this.lk = A;
  }
  town(x, z) { const { Q, TW: n, o, S, tn } = this, u = Math.max(0, Math.min(n - 1.001, (x / S + o) * Q - 0.5)), v = Math.max(0, Math.min(n - 1.001, (z / S + o) * Q - 0.5)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * n + i; return (tn[q] * (1 - a) + tn[q + 1] * a) * (1 - b) + (tn[q + n] * (1 - a) + tn[q + n + 1] * a) * b; }

  // Wert eines Rasters (nur wo der Spiegel bekannt ist), sonst NaN
  _get(A, x, z) {
    const { W, S, o, step } = this, u = (x / S + o) * P + 0.5, v = (z / S + o) * P + 0.5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= W - 1 || j >= W - 1) return NaN;
    const a = u - i, b = v - j, q = j * W + i, w0 = step[q] < 255 ? (1 - a) * (1 - b) : 0, w1 = step[q + 1] < 255 ? a * (1 - b) : 0, w2 = step[q + W] < 255 ? (1 - a) * b : 0, w3 = step[q + W + 1] < 255 ? a * b : 0, w = w0 + w1 + w2 + w3; if (w < 1e-6) return NaN;
    return ((w0 ? A[q] * w0 : 0) + (w1 ? A[q + 1] * w1 : 0) + (w2 ? A[q + W] * w2 : 0) + (w3 ? A[q + W + 1] * w3 : 0)) / w;
  }
  level(x, z) { return this._get(this.lev, x, z); }
  // So hoch liegt eine Brücke hier mindestens (über Flüssen, Kanälen und Seen; −9999: kein solches Wasser darunter)
  deck(x, z) {
    const { W, S, o, art, kind } = this, i = Math.floor((x / S + o) * P) + 1, j = Math.floor((z / S + o) * P) + 1; if (i < 1 || j < 1 || i >= W - 1 || j >= W - 1) return -9999; const q = j * W + i;
    if (!art[q] || !kind[q] || kind[q] > 5) return -9999; const y = this.level(x, z); return y === y ? y + 1.15 : -9999;
  }
  // Wert eines Rasters nur aus Wasserpunkten (Strömung, Art)
  wet(A, x, z) {
    const { W, S, o, art } = this, u = (x / S + o) * P + 0.5, v = (z / S + o) * P + 0.5, i = Math.max(0, Math.min(W - 2, Math.floor(u))), j = Math.max(0, Math.min(W - 2, Math.floor(v))), q = j * W + i; let s = 0, w = 0;
    for (const [d, f] of [[0, (1 - u + i) * (1 - v + j)], [1, (u - i) * (1 - v + j)], [W, (1 - u + i) * (v - j)], [W + 1, (u - i) * (v - j)]]) if (art[q + d]) { s += A[q + d] * (f + 0.02); w += f + 0.02; } return w ? s / w : 0;
  }
  // Liegt Wasser in der Nähe (≈ 30 m)?
  near(x, z, r = 2) { const { W, S, o, step } = this, i = Math.floor((x / S + o) * P) + 1, j = Math.floor((z / S + o) * P) + 1; return i >= 0 && j >= 0 && i < W && j < W && step[j * W + i] <= r; }
  // Mindesthöhe des Landes neben dem Wasser (−9999: keine)
  floor(x, z) {
    const { W, S, o, low } = this, u = (x / S + o) * P + 0.5, v = (z / S + o) * P + 0.5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= W - 1 || j >= W - 1) return -9999;
    const q = j * W + i; if (low[q] === -9999 && low[q + 1] === -9999 && low[q + W] === -9999 && low[q + W + 1] === -9999) return -9999;
    const a = u - i, b = v - j; return (low[q] * (1 - a) + low[q + 1] * a) * (1 - b) + (low[q + W] * (1 - a) + low[q + W + 1] * a) * b;
  }
}

const ringHas = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };

// ------------------------------------------------------------------ Uferlinie
const BAND = 3.2;    // so weit (Rasterfelder) wird der Abstand zum Ufer genau gerechnet, dahinter genähert
const NB8 = (D) => [-D - 1, -D, -D + 1, -1, 1, D - 1, D, D + 1];

// f: Abstand zum Ufer (m) auf einem feinen Raster über der Kachel, negativ im Wasser; g: Rasterweite, n: Felder je Masche des Geländes
export class Water {
  // roads, rim, rails, rimRails: Straßen und Gleise der Kachel und gleich hinter ihrer Grenze (net.js); plots: Bebauung (wo stehen Kaimauern?)
  constructor(W, { N, roads = [], rim = [], rails = [], rimRails = [], plots = null, far = false }) {
    const S = W.S, cs = S / N, g0 = Math.max(far ? 7 : N <= 40 ? 2.6 : N <= 56 ? 2.1 : 1.55, S / 1050), n = Math.max(far ? 3 : 6, Math.round(cs / g0)), R = N * n, g = S / R, pad = Math.max(n, far ? 3 : Math.ceil(46 / g)), D = R + 1 + 2 * pad;
    Object.assign(this, { W, N, S, cs, n, R, g, pad, D, far, plots }); const f = this.f = new Float32Array(D * D).fill(NIL), kd = this.kd = new Uint8Array(D * D);
    // 1. Flächen
    const polys = []; for (const t of W.tiles) for (const p of t.src.polys) {
      if (p.f.basin || (far && (p.x1 - p.x0) * W.k < g * 3 && (p.y1 - p.y0) * W.k < g * 3)) continue;   // Brunnen und Becken: basins.js
      const ox = t.dx * S, oz = t.dy * S, m = (pad + BAND) * g; if (p.x1 * W.k + ox < -m || p.y1 * W.k + oz < -m || p.x0 * W.k + ox > S + m || p.y0 * W.k + oz > S + m) continue;
      polys.push([p, ox, oz]); fill(p.rings, W.k, ox, oz, g, 0, -pad, R + pad, -pad, R + pad, (j, a, b) => { const q = (j + pad) * D + pad; for (let i = a; i <= b; i++) if (kd[q + i] !== 5) kd[q + i] = p.kind; });
    }
    const caps = far || !polys.length ? [] : this._spans();
    // Uferkanten; wo gleich dahinter die nächste Wasserfläche beginnt (geteilte Flächen, Kachelgrenze), ist kein Ufer
    const lim = R + pad + BAND, off = Math.max(1.3, g * 0.8) / g, st = Math.max(6, g * 3) / g;
    for (const [p, ox, oz] of polys) p.rings.forEach((r, ri) => {
      let A = 0; for (let i = 0, b = r.length - 2; i < r.length; b = i, i += 2) A += r[b] * r[i + 1] - r[i] * r[b + 1]; const sg = (A > 0) === !ri ? 1 : -1, k = W.k / g, bx = ox / g, bz = oz / g;
      for (let i = 0, b = r.length - 2; i < r.length; b = i, i += 2) {
        const x0 = r[b] * k + bx, z0 = r[b + 1] * k + bz, x1 = r[i] * k + bx, z1 = r[i + 1] * k + bz; if (Math.max(x0, x1) < -pad - BAND || Math.max(z0, z1) < -pad - BAND || Math.min(x0, x1) > lim || Math.min(z0, z1) > lim) continue;
        const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); if (l < 1e-6) continue; const m = Math.ceil(l / st), nx = dz / l * sg * off, nz = -dx / l * sg * off;
        for (let q = 0; q < m; q++) { const u = q / m, v = (q + 1) / m, i = Math.round(x0 + dx * (u + v) / 2 + nx) + pad, j = Math.round(z0 + dz * (u + v) / 2 + nz) + pad; if (i >= 0 && j >= 0 && i < D && j < D && kd[j * D + i]) continue; this._edge(x0 + dx * u, z0 + dz * u, x0 + dx * v, z0 + dz * v); }
      }
    });
    for (const [x0, z0, x1, z1, ox, oz] of caps) { const l = Math.hypot(x1 - x0, z1 - z0) / g, m = Math.max(1, Math.ceil(l / st)); for (let q = 0; q < m; q++) { const u = (q + 0.5) / m, i = Math.round((x0 + (x1 - x0) * u + ox * 1.3) / g) + pad, j = Math.round((z0 + (z1 - z0) * u + oz * 1.3) / g) + pad; if (i >= 0 && j >= 0 && i < D && j < D && kd[j * D + i]) continue; this._edge((x0 + (x1 - x0) * q / m) / g, (z0 + (z1 - z0) * q / m) / g, (x0 + (x1 - x0) * (q + 1) / m) / g, (z0 + (z1 - z0) * (q + 1) / m) / g); } }
    for (let q = 0; q < f.length; q++) if (f[q] < NIL) f[q] = Math.sqrt(f[q]) * g;
    // schmale Ritzen zwischen geteilten Flächen schließen
    for (let c = 0; c < 2; c++) { const hit = []; for (let j = 1; j < D - 1; j++) for (let q = j * D + 1, e = q + D - 2; q < e; q++) if (!kd[q] && f[q] > 1.05 * g) { const w = kd[q - 1] || kd[q + 1] || kd[q - D] || kd[q + D]; if (w) hit.push(q, w); } if (!hit.length) break; for (let i = 0; i < hit.length; i += 2) kd[hit[i]] = hit[i + 1]; }
    for (let q = 0; q < f.length; q++) if (kd[q]) f[q] = -f[q];
    // 2. Gewässer, die nur als Linie eingetragen sind
    for (const t of W.tiles) for (const l of t.src.lines) {
      if (far && l.kind > 4) continue; const k = W.k / g, bx = t.dx * S / g, bz = t.dy * S / g, h0 = Math.max(l.hw, g * 0.74) / g, ux = (W.tx + t.dx) * S, uz = (W.ty + t.dy) * S;
      const width = (x, z) => { const a = (x * g + W.tx * S) % 5e4, b = (z * g + W.ty * S) % 5e4; return h0 * (0.95 + 0.2 * Math.sin(a * 0.09 + 1.9 * Math.sin(b * 0.043)) * Math.cos(b * 0.081 + Math.sin(a * 0.031))); };   // mal schmaler, mal breiter
      this._joints(l, k, bx, bz);
      for (let i = 2; i < l.p.length; i += 2) {
        const x0 = l.p[i - 2] * k + bx, z0 = l.p[i - 1] * k + bz, x1 = l.p[i] * k + bx, z1 = l.p[i + 1] * k + bz; if (Math.max(x0, x1) < -pad - 6 || Math.max(z0, z1) < -pad - 6 || Math.min(x0, x1) > lim + 6 || Math.min(z0, z1) > lim + 6) continue;
        const dx = x1 - x0, dz = z1 - z0, m = Math.max(1, Math.ceil(Math.hypot(dx, dz) / st));
        for (let q = 0; q < m; q++) { const u = q / m, v = (q + 1) / m, ax = x0 + dx * u, az = z0 + dz * u, cx = x0 + dx * v, cz = z0 + dz * v; let dry = false; for (let e = 0; e <= 4 && !dry; e++) dry = !this._area(ax + (cx - ax) * e / 4, az + (cz - az) * e / 4); if (!dry) continue; this._line(ax, az, cx, cz, width(ax, az), width(cx, cz), l.kind); }
      }
    }
    if (!far) this._dams(roads, rim, rails, rimRails);
    this._reach();
    // Spiegel an den Stützpunkten des Geländes: Wasser und Gelände teilen sich so in dieselben Dreiecke
    const V = N + 1, lev = this.lev = new Float32Array(V * V); for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) lev[j * V + i] = W.level(i * cs, j * cs);
  }

  // Unter Brücken sind die Wasserflächen der Karte oft unterbrochen: In voller Breite schließen. Ergebnis: Uferlinien der neuen Stücke [x0, z0, x1, z1, nach außen x, z]
  _spans() {
    const { W, D, R, pad, kd, g, S } = this, out = [], rings = [], max = pad * g, area = (x, z) => { const i = Math.round(x / g) + pad, j = Math.round(z / g) + pad; return i >= 0 && j >= 0 && i < D && j < D ? kd[j * D + i] : 0; };
    for (const t of W.tiles) for (const list of [t.T.roads, t.T.rails]) for (const r of list || []) {
      if (r.brunnel !== 'bridge') continue;
      for (const p of r.parts) {
        let A = [], B = [], K = 0, open = false, dir = null, d0 = null;   // open: davor lag die Brücke schon über Wasser (dort ist kein Ufer)
        const end = (wet) => { const n = A.length; if (n > 2) { const ring = A.slice(); for (let i = n - 2; i >= 0; i -= 2) ring.push(B[i], B[i + 1]); rings.push([ring, K]); if (!open) out.push([A[0], A[1], B[0], B[1], -d0[0], -d0[1]]); if (!wet) out.push([A[n - 2], A[n - 1], B[n - 2], B[n - 1], dir[0], dir[1]]); } A = []; B = []; open = !!wet; };
        along(p, 0.7 / W.k, false, (u, v, dx, dy) => {
          const x = u * W.k + t.dx * S, z = v * W.k + t.dy * S; if (x < -max || z < -max || x > S + max || z > S + max || !W.near(x, z, 2)) { end(false); return; } if (area(x, z)) { end(true); return; }
          let a = 0, b = 0, ka = 0, kb = 0; for (let q = g * 0.5; q < 26 && !(a && b); q += g * 0.7) { if (!a && (ka = area(x - dy * q, z + dx * q))) a = q; if (!b && (kb = area(x + dy * q, z - dx * q))) b = q; }
          const big = (k) => k === 1 || k === 4 || k === 5; if (!a || !b || a + b > (big(ka) && big(kb) ? 34 : 17)) { end(false); return; }
          if (!A.length) d0 = [dx, dy]; dir = [dx, dy]; K = ka; A.push(x - dy * a, z + dx * a); B.push(x + dy * b, z - dx * b);
        }); end(false);
      }
    }
    for (const [ring, k] of rings) fill([ring], 1, 0, 0, g, 0, -pad, R + pad, -pad, R + pad, (j, a, b) => { const q = (j + pad) * D + pad; for (let i = a; i <= b; i++) if (!kd[q + i]) kd[q + i] = k; });
    return out;
  }

  // Abstand (zum Quadrat, in Rasterfeldern) zu einer Uferkante
  _edge(ax, az, bx, bz) {
    const { D, pad, f } = this, i0 = Math.max(0, Math.ceil(Math.min(ax, bx) - BAND) + pad), i1 = Math.min(D - 1, Math.floor(Math.max(ax, bx) + BAND) + pad), j0 = Math.max(0, Math.ceil(Math.min(az, bz) - BAND) + pad), j1 = Math.min(D - 1, Math.floor(Math.max(az, bz) + BAND) + pad);
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9;
    for (let j = j0; j <= j1; j++) for (let i = i0, q = j * D + i0; i <= i1; i++, q++) { const px = i - pad - ax, pz = j - pad - az; let t = (px * dx + pz * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - dx * t, ez = pz - dz * t, d = ex * ex + ez * ez; if (d < f[q]) f[q] = d; }
  }
  // Liegt die Stelle (Rasterfelder) in einer Wasserfläche?
  _area(x, z) { const { D, pad, kd } = this, i = Math.round(x) + pad, j = Math.round(z) + pad; return i >= 0 && j >= 0 && i < D && j < D && kd[j * D + i] > 0 && kd[j * D + i] < 6; }
  // Lücke (< 16 m) zwischen zwei Wasserflächen desselben Gewässers (an Stegen und Brücken getrennt gezeichnet): in deren Breite schließen
  _joints(l, k, bx, bz) {
    const { D, pad, f, g } = this, P = l.p, step = 0.5, deep = (x, z) => { const i = Math.round(x) + pad, j = Math.round(z) + pad; return i >= 0 && j >= 0 && i < D && j < D && -f[j * D + i] < 1e6 ? Math.max(0, -f[j * D + i]) / g : 0; };
    let d = 0, was = null, out = null, hist = [];   // hist: letzte Punkte im Wasser [x, z, halbe Breite, Weg]
    const todo = []; let open = null; for (let i = 2; i < P.length; i += 2) {
      const x0 = P[i - 2] * k + bx, z0 = P[i - 1] * k + bz, dx = P[i] * k + bx - x0, dz = P[i + 1] * k + bz - z0, L = Math.hypot(dx, dz); if (L < 1e-6) continue; const lim = this.R + pad; if (Math.max(x0, x0 + dx) < -pad || Math.max(z0, z0 + dz) < -pad || Math.min(x0, x0 + dx) > lim || Math.min(z0, z0 + dz) > lim) { d += L; was = null; out = null; open = null; hist = []; continue; }
      const m = Math.ceil(L / step); for (let q = 1; q <= m; q++) {
        const x = x0 + dx * q / m, z = z0 + dz * q / m, e = d + L * q / m, wet = this._area(x, z);
        if (wet) { const h = deep(x, z); if (open) { open.h1 = Math.max(open.h1, h); open.x1 = open.x1 ?? x; open.z1 = open.z1 ?? z; if (open.e1 === undefined) open.e1 = e; if (e - open.e1 > 4 / g) { todo.push(open); open = null; } } hist.push([h, e]); while (hist.length && e - hist[0][1] > 4 / g) hist.shift(); }
        else if (was && hist.length) { let h = 0; for (const a of hist) h = Math.max(h, a[0]); if (open) todo.push(open); out = { x0: x, z0: z, h0: h, e0: e, h1: 0 }; open = null; }
        else if (open && open.e1 !== undefined && !wet) { todo.push(open); open = null; }
        if (wet && out) { if ((e - out.e0) * g < 16) open = { ...out, x1: x, z1: z, h1: deep(x, z), e1: e }; out = null; }
        was = wet;
      }
      d += L;
    }
    if (open) todo.push(open);
    for (const o of todo) if (o.x1 !== undefined && o.h0 > 0.3 && o.h1 > 0.3) { const dx = o.x1 - o.x0, dz = o.z1 - o.z0, L = Math.hypot(dx, dz) || 1, u = Math.min(1.4, o.h0) / L, v = Math.min(1.4, o.h1) / L; this._line(o.x0 - dx * u, o.z0 - dz * u, o.x1 + dx * v, o.z1 + dz * v, o.h0 * 0.92, o.h1 * 0.92, 1, true); }
  }
  // Stück eines Bachs oder Grabens, halbe Breite h0 … h1 (Rasterfelder); flat: ohne runde Enden
  _line(ax, az, bx, bz, h0, h1, kind, flat = false) {
    const { D, pad, f, kd, g } = this, B = Math.max(h0, h1) + BAND, i0 = Math.max(0, Math.ceil(Math.min(ax, bx) - B) + pad), i1 = Math.min(D - 1, Math.floor(Math.max(ax, bx) + B) + pad), j0 = Math.max(0, Math.ceil(Math.min(az, bz) - B) + pad), j1 = Math.min(D - 1, Math.floor(Math.max(az, bz) + B) + pad);
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9;
    for (let j = j0; j <= j1; j++) for (let i = i0, q = j * D + i0; i <= i1; i++, q++) {
      const px = i - pad - ax, pz = j - pad - az; let t = (px * dx + pz * dz) / l2; if (flat && (t < 0 || t > 1)) continue; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = (Math.hypot(px - dx * t, pz - dz * t) - h0 - (h1 - h0) * t) * g; if (d < f[q]) { f[q] = d; if (d < 0 && !kd[q]) kd[q] = kind; }
    }
  }
  // Damm: halbe Breite r (m). fa, fb: Das Ende stößt an eine Brücke, dort hört der Damm gerade auf
  _dam(x0, z0, x1, z1, r, fa, fb) {
    const { D, pad, f, g } = this, ax = x0 / g, az = z0 / g, bx = x1 / g, bz = z1 / g, h = r / g, B = h + BAND, i0 = Math.max(0, Math.ceil(Math.min(ax, bx) - B) + pad), i1 = Math.min(D - 1, Math.floor(Math.max(ax, bx) + B) + pad), j0 = Math.max(0, Math.ceil(Math.min(az, bz) - B) + pad), j1 = Math.min(D - 1, Math.floor(Math.max(az, bz) + B) + pad);
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, l = Math.sqrt(l2); if (l < 1e-6) return;
    for (let j = j0; j <= j1; j++) for (let i = i0, q = j * D + i0; i <= i1; i++, q++) {
      if (f[q] >= r) continue; const px = i - pad - ax, pz = j - pad - az, s = (px * dx + pz * dz) / l, t = s < 0 ? 0 : s > l ? l : s; let c = (fa && s < 0) || (fb && s > l) ? h - Math.abs(px * dz - pz * dx) / l : h - Math.hypot(px - dx * t / l, pz - dz * t / l);
      if (fa && s < c) c = s; if (fb && l - s < c) c = l - s; c *= g; if (c > f[q]) f[q] = c;
    }
  }

  // Straßen, Gleise und Wege ohne Brücke: Das Wasser läuft im Rohr unter ihnen durch
  _dams(roads, rim, rails, rimRails) {
    const { W, S } = this, ends = new Set(), ways = []; for (const e of [...roads, ...rim]) if (e.brunnel === 'bridge') { if (e.keyA) ends.add(e.keyA); if (e.keyB) ends.add(e.keyB); }
    const wideAt = (x, z) => Math.max(0, Math.min(1, Math.min(x, z, S - x, S - z) / 20));   // die Breite des Gehwegs kennt nur die eigene Kachel: An der Grenze verliert sie sich
    for (const e of [...roads, ...rim]) {
      if (e.brunnel === 'bridge' || e.brunnel === 'tunnel') continue; const n = e.x.length, w0 = e.prof.width / 2, tw = e.walk ? e.walk.tw + (e.walk.park ? 2.2 : 0) + 0.9 : 0;
      const r = (i) => { const x = e.x[i], z = e.z[i], a = Math.max(e.xl ? e.xl[i] : 0, e.xr ? e.xr[i] : 0); return w0 + a + 2.65 + Math.max(0, tw - 2.65) * (tw ? wideAt(x, z) : 0); };
      let any = false; for (let i = 0; i < n && !any; i++) any = W.near(e.x[i], e.z[i], 3); if (!any) continue;
      ways.push(e); for (let i = 0; i < n - 1; i++) this._dam(e.x[i], e.z[i], e.x[i + 1], e.z[i + 1], (r(i) + r(i + 1)) / 2, !i && ends.has(e.keyA), i === n - 2 && ends.has(e.keyB));
    }
    const open = new Set(); for (const e of [...rails, ...rimRails]) if (e.bridge) { if (e.keyA) open.add(e.keyA); if (e.keyB) open.add(e.keyB); }
    for (const e of [...rails, ...rimRails]) {
      if (e.bridge || e.tunnel) continue; const n = e.x.length; let any = false; for (let i = 0; i < n && !any; i++) any = W.near(e.x[i], e.z[i], 3); if (!any) continue;
      for (let i = 0; i < n - 1; i++) this._dam(e.x[i], e.z[i], e.x[i + 1], e.z[i + 1], e.kind === 3 ? 2.4 : 3.6, !i && open.has(e.keyA), i === n - 2 && open.has(e.keyB));
    }
    // Tunnelröhren, die am Ufer noch nicht tief genug liegen: Erddamm darüber
    for (const e of [...roads, ...rim]) {
      if (e.brunnel !== 'tunnel') continue; const n = e.x.length, H = tubeHeight(e) + 0.4; let a = e.h[0] + H - W.level(e.x[0], e.z[0]);
      for (let i = 1; i < n; i++) { const b = e.h[i] + H - W.level(e.x[i], e.z[i]); if (a > 0 || b > 0) this._dam(e.x[i - 1], e.z[i - 1], e.x[i], e.z[i], e.prof.width / 2 + 2.4, false, false); a = b; }
    }
    // Wege: nur über schmale Gewässer und nur von Ufer zu Ufer (sonst ist es ein Steg, eine Fähre, oder in der Karte fehlt die Brücke)
    const piers = []; for (const t of W.tiles) for (const q of (t.T.layers.transportation ? t.T.layers.transportation.features : [])) if (q.props.class === 'pier' && q.type === 3 && q.geom) for (const r of q.geom) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); } piers.push({ r, x0, y0, x1, y1, dx: t.dx * S, dz: t.dy * S }); }
    const onPier = (x, z) => piers.some(p => { const u = (x - p.dx) / W.k, v = (z - p.dz) / W.k; return u >= p.x0 && u <= p.x1 && v >= p.y0 && v <= p.y1 && ringHas(p.r, u, v); }), dry = this.f.slice(), { D, pad, g } = this;
    const land = (x, z) => { const i = Math.round(x / g) + pad, j = Math.round(z / g) + pad; return i < 0 || j < 0 || i >= D || j >= D ? 1 : dry[j * D + i]; };
    for (const t of W.tiles) for (const rd of t.T.roads) {
      if (rd.prof || rd.brunnel || rd.props.class !== 'path') continue;
      for (const p of rd.parts) {
        const Q = []; let hit = false; along(p, 1.5 / W.k, false, (u, v) => { const x = u * W.k + t.dx * S, z = v * W.k + t.dy * S, w = x > -24 && z > -24 && x < S + 24 && z < S + 24 && W.near(x, z, 1) && land(x, z) < 0.6; if (w) hit = true; Q.push(x, z, w ? 1 : 0); }); if (!hit) continue;
        for (let i = 0; i < Q.length; i += 3) { if (!Q[i + 2]) continue; let j = i; while (j + 3 < Q.length && Q[j + 5]) j += 3; const len = (j - i) / 3 * 1.5, a0 = i > 0, b0 = j + 3 < Q.length, m = Math.floor((i + j) / 6) * 3; if (len < 25 && (a0 && b0 || (a0 || b0) && len < 7) && !(piers.length && onPier(Q[m], Q[m + 1]))) for (let a = Math.max(0, i - 3); a < Math.min(Q.length - 3, j + 3); a += 3) this._dam(Q[a], Q[a + 1], Q[a + 3], Q[a + 4], 1.5, false, false); i = j; }
      }
    }
  }

  // Abstände über das genau gerechnete Band hinaus fortsetzen
  _reach() {
    const { D, f, g } = this, a = g, b = g * Math.SQRT2, run = (q, n0, n1, n2, n3) => {
      const v = f[q]; let m = v, w; if (v > 0) { w = f[n0]; if (w > 0 && w + a < m) m = w + a; w = f[n1]; if (w > 0 && w + a < m) m = w + a; w = f[n2]; if (w > 0 && w + b < m) m = w + b; w = f[n3]; if (w > 0 && w + b < m) m = w + b; }
      else { w = f[n0]; if (w < 0 && w - a > m) m = w - a; w = f[n1]; if (w < 0 && w - a > m) m = w - a; w = f[n2]; if (w < 0 && w - b > m) m = w - b; w = f[n3]; if (w < 0 && w - b > m) m = w - b; } if (m !== v) f[q] = m;
    };
    for (let j = 1; j < D - 1; j++) for (let q = j * D + 1, e = q + D - 2; q < e; q++) run(q, q - 1, q - D, q - D - 1, q - D + 1);
    for (let j = D - 2; j > 0; j--) for (let q = j * D + D - 2, e = j * D; q > e; q--) run(q, q + 1, q + D, q + D + 1, q + D - 1);
    let wet = false; for (let q = 0; q < f.length; q++) { if (f[q] < 1e-3 && f[q] > -1e-3) f[q] = 1e-3; if (f[q] < 0) wet = true; } this.any = wet;
  }

  // Abstand zum Ufer an einer beliebigen Stelle (m, im Wasser negativ)
  at(x, z) {
    const { D, pad, f, g } = this, u = x / g + pad, v = z / g + pad, i = Math.max(0, Math.min(D - 2, Math.floor(u))), j = Math.max(0, Math.min(D - 2, Math.floor(v))), a = Math.max(0, Math.min(1, u - i)), b = Math.max(0, Math.min(1, v - j)), q = j * D + i;
    return (f[q] * (1 - a) + f[q + 1] * a) * (1 - b) + (f[q + D] * (1 - a) + f[q + D + 1] * a) * b;
  }
  // Spiegel an einer Stelle der Kachel, auf den Dreiecken des Geländes (NaN: kein Wasser in der Nähe)
  level(x, z) {
    const { N, cs, lev } = this, V = N + 1, fx = Math.max(0, Math.min(N - 1e-6, x / cs)), fz = Math.max(0, Math.min(N - 1e-6, z / cs)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, w = fz - j, q = j * V + i, b = lev[q + 1], c = lev[q + V];
    if (u + w <= 1) { const a = lev[q]; return a + (b - a) * u + (c - a) * w; } const d = lev[q + V + 1]; return d + (c - d) * (1 - u) + (b - d) * (1 - w);
  }

  // Höhe eines Stützpunkts (i, j) des Geländes in Ufernähe: nie unter dem Spiegel, sanft zum Wasser hin fallend. Im Wasser: Höhe der Uferkante.
  // raw(i, j): Höhe aus den Daten
  shape(i, j, h, raw) {
    const { N, n, cs, pad, D, f, W } = this, L = this.lev[j * (N + 1) + i]; if (L !== L) return h; const d = f[(j * n + pad) * D + i * n + pad]; if (d > 45) return h;
    const x = i * cs, z = j * cs, tw = W.town(x, z), big = W._get(W.big, x, z) || 0, R = 0.95 + 0.35 * big + tw * (0.5 + 1.6 * big);
    const land = (h, d, L) => { const k = d < 22 ? 1 : (45 - d) / 23, hi = L + R + 0.1 * d + 0.4 * Math.max(0, d - 1.2 * cs), lo = L + RISE - Math.max(0, d - 20) * 0.05; return h > hi ? h - (h - hi) * k : h < lo ? h + (lo - h) * k : h; };
    if (d > 0) return land(h, d, L); const nat = Math.max(L + RISE, Math.min(L + R, h)); if (tw < 0.02) return nat;
    // in der Stadt reicht die Uferstraße eben bis an die Kante: Mittel der Nachbarn an Land
    let s = 0, m = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const e = f[((j + b) * n + pad) * D + (i + a) * n + pad]; if (!(e > 0 && e < 45)) continue; const l = W.level((i + a) * cs, (j + b) * cs), g = Math.min(1, e / 8); s += land(raw(i + a, j + b), e, l === l ? l : L) * g; m += g; }   // g: gleitend, sonst springt die Höhe zwischen zwei Kacheln
    return m ? nat + (Math.max(L + RISE, s / m) - nat) * tw * Math.min(1, m * 2) : nat;
  }

  // ---------------------------------------------------------------- Netz
  // Halbe Breite des Gewässers (m, Zwanzigstel): vom tiefsten Punkt quer zum Ufer nach außen getragen. Davon hängt ab, wie weit eine Böschung reichen darf
  _width() {
    const { f, D, g } = this, MX = 12.7, n = f.length, w = this.w = new Uint8Array(n), B = 64, cnt = new Uint32Array(B + 1), nb = NB8(D), dist = nb.map((_, i) => (i === 1 || i === 3 || i === 4 || i === 6 ? 1 : Math.SQRT2) * g * 0.35);
    for (let q = 0; q < n; q++) { const v = -f[q]; if (v <= 0) continue; if (v >= MX) w[q] = 255; else cnt[Math.floor(v / MX * B) + 1]++; }
    for (let b = 0; b < B; b++) cnt[b + 1] += cnt[b]; const at = cnt.slice(), order = new Uint32Array(cnt[B]); for (let q = 0; q < n; q++) { const v = -f[q]; if (v > 0 && v < MX) order[at[Math.floor(v / MX * B)]++] = q; }
    for (let a = order.length - 1; a >= 0; a--) { const q = order[a], v = -f[q], i = q % D; let m = Math.round(v * 20); if (i > 0 && i < D - 1 && q >= D && q < n - D) for (let c = 0; c < 8; c++) { const r = q + nb[c]; if (-f[r] > v + dist[c] && w[r] > m) m = w[r]; } w[q] = m; }
    for (let j = 1; j < D - 1; j++) for (let q = j * D + 1, e = q + D - 2; q < e; q++) if (f[q] > 0 && f[q] < 1.6 * g) { let m = 0; for (const d of nb) if (f[q + d] < 0 && w[q + d] > m) m = w[q + d]; w[q] = m; }
  }
  // … an einer Stelle (m)
  half(x, z) { const { D, pad, w, g } = this, i = Math.max(0, Math.min(D - 2, Math.floor(x / g) + pad)), j = Math.max(0, Math.min(D - 2, Math.floor(z / g) + pad)), q = j * D + i; return Math.max(w[q], w[q + 1], w[q + D], w[q + D + 1]) / 20; }

  // Kaimauer statt Böschung? Hafenbecken und Kanäle in der Stadt, Flüsse und Seen nur zwischen dichter Bebauung.
  // Es entscheidet die Mehrheit im Umkreis von 38 m am Ufer: keine kurzen Böschungen zwischen zwei Mauern und umgekehrt
  wall(x, z) {
    if (this.far || !this.plots) return false; const Q = 192, u = this.S / Q, i = Math.max(0, Math.min(Q - 1, Math.floor(x / u))), j = Math.max(0, Math.min(Q - 1, Math.floor(z / u))), W = this.walls || (this.walls = new Uint8Array(Q * Q)), k = j * Q + i; if (W[k]) return W[k] === 2;
    if (Math.abs(this.at((i + 0.5) * u, (j + 0.5) * u)) > 28) { W[k] = 1; return false; }
    const raw = this.raw || (this.raw = new Uint8Array(Q * Q)), one = (i, j) => {
      const q = j * Q + i; if (raw[q]) return raw[q]; const cx = (i + 0.5) * u, cz = (j + 0.5) * u; if (Math.abs(this.at(cx, cz)) > 11) return raw[q] = 3;
      const c = this.plots.coverAt(cx, cz), d = this.plots.urbanAt(cx, cz), a = this.kindAt(cx, cz); return raw[q] = (a === 4 ? c > 0.05 || d > 0.42 : a < 6 ? c > 0.2 && d > 0.6 : c > 0.34 && d > 0.8) ? 2 : 1;
    };
    let yes = 0, no = 0; for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { if (a * a + b * b > 26 || i + a < 0 || j + b < 0 || i + a >= Q || j + b >= Q) continue; const r = one(i + a, j + b); if (r === 2) yes++; else if (r === 1) no++; }
    W[k] = yes > no ? 2 : 1; return W[k] === 2;
  }
  kindAt(x, z) { const { D, pad, kd, g } = this, i = Math.max(1, Math.min(D - 2, Math.round(x / g) + pad)), j = Math.max(1, Math.min(D - 2, Math.round(z / g) + pad)), q = j * D + i; if (kd[q]) return kd[q]; for (const d of NB8(D)) if (kd[q + d]) return kd[q + d]; return Math.round(this.W.wet(this.W.kind, x, z)) || 1; }

  // Uferprofil: [Abstand der Wasserlinie von der Uferlinie, Gefälle darunter]. r: Land über dem Spiegel, m: halbe Breite des Gewässers
  _profile(kind, r, m, wall) { return wall ? [0, 3] : kind === 5 ? [Math.max(0.3, Math.min(r / 0.2, 0.45 * m, 9)), 0.16] : [Math.max(0.2, Math.min(r / 0.72, 0.45 * m)), kind === 2 ? 0.4 : 0.6]; }

  // Teilt eine Geländehälfte (Masche i, j; h = 0: oben links, 1: unten rechts) an der Uferlinie:
  // { land, water: Dreiecke [x, z, …], lines: Uferlinien (Land links), jede [[x, z], …] mit closed }
  _split(i, j, h) {
    const { n, f, D, pad, g } = this, bi = (h ? i + 1 : i) * n + pad, bj = (h ? j + 1 : j) * n + pad, sg = h ? -1 : 1, V = n + 1, id = (p, q) => (bj + sg * q) * D + bi + sg * p, next = new Map();
    const E = (t, p, q) => (q * V + p) * 3 + t + 3, step = (A, B, C, ab, bc, ca) => {   // Dreieck: Übergang Land → Wasser mit Wasser → Land verbinden
      const a = f[A] > 0, b = f[B] > 0, c = f[C] > 0; if (a === b && b === c) return; const s = a && !b ? ab : b && !c ? bc : ca, e = !a && b ? ab : !b && c ? bc : ca; next.set(s, e);
    };
    for (let q = 0; q < n; q++) for (let p = 0; p < n - q; p++) {
      const B = id(p + 1, q), C = id(p, q + 1); step(id(p, q), B, C, E(0, p, q), E(2, p, q), E(1, p, q)); if (p + q <= n - 2) step(id(p + 1, q + 1), C, B, E(0, p, q + 1), E(2, p, q), E(1, p + 1, q));
    }
    const pt = (e) => {
      const t = e % 3, c = (e - t) / 3 - 1, p = c % V, q = (c - p) / V; let A = t === 2 ? id(p + 1, q) : id(p, q), B = t === 0 ? id(p + 1, q) : id(p, q + 1); if (A > B) { const x = A; A = B; B = x; }
      const u = f[A] / (f[A] - f[B]), ax = A % D, bx = B % D, az = (A - ax) / D, bz = (B - bx) / D; return [(ax + (bx - ax) * u - pad) * g, (az + (bz - az) * u - pad) * g];
    };
    const corner = (p, q) => [(bi + sg * p - pad) * g, (bj + sg * q - pad) * g], P0 = [corner(0, 0), corner(n, 0), corner(0, n)];
    if (!next.size) { const T = [P0[0][0], P0[0][1], P0[2][0], P0[2][1], P0[1][0], P0[1][1]]; return f[id(0, 0)] > 0 ? { land: T, water: null, lines: [] } : { land: null, water: T, lines: [] }; }
    // Rand der Hälfte: Ecken und Übergänge der Reihe nach
    const seq = [{ c: P0[0] }], push = (A, B, e) => { const a = f[A] > 0, b = f[B] > 0; if (a !== b) seq.push({ e, lw: a }); };
    for (let p = 0; p < n; p++) push(id(p, 0), id(p + 1, 0), E(0, p, 0)); seq.push({ c: P0[1] });
    for (let p = n - 1; p >= 0; p--) push(id(p + 1, n - 1 - p), id(p, n - p), E(2, p, n - 1 - p)); seq.push({ c: P0[2] });
    for (let q = n - 1; q >= 0; q--) push(id(0, q + 1), id(0, q), E(1, 0, q));
    // Uferlinien: erst die vom Rand ausgehenden, dann geschlossene
    const lines = [], byStart = new Map(), byEnd = new Map(), take = (s) => { const ids = [s]; let e = s; while (next.has(e)) { const b = next.get(e); next.delete(e); ids.push(b); e = b; if (e === s) break; } return ids; };
    for (const q of seq) if (q.lw) { const ids = take(q.e), l = thin(ids.map(pt), false); l.closed = false; lines.push(l); byStart.set(q.e, [l, ids[ids.length - 1]]); byEnd.set(ids[ids.length - 1], [l, q.e]); }
    const loops = []; while (next.size) { const ids = take(next.keys().next().value), l = thin(ids.map(pt), true); if (l.length < 4) continue; l.closed = true; lines.push(l); loops.push(l); }
    // Flächen: den Uferlinien und dem Rand folgen
    const ring = (land) => {
      const out = [], done = new Set(), m = seq.length; let some = false;
      for (let s = 0; s < m; s++) {
        const q0 = seq[s]; if (!q0.e || q0.lw !== land || done.has(q0.e)) continue; some = true; const poly = []; let at = s;
        for (let guard = 0; guard < 400; guard++) {
          const q = seq[at]; if (done.has(q.e)) break; done.add(q.e); const [l, other] = (land ? byStart : byEnd).get(q.e); if (land) for (const p of l) poly.push(p); else for (let a = l.length - 1; a >= 0; a--) poly.push(l[a]);
          at = seq.findIndex(r => r.e === other); for (at = (at + 1) % m; seq[at].c; at = (at + 1) % m) poly.push(seq[at].c);
        }
        if (poly.length > 2) out.push({ poly, holes: [] });
      }
      if (!some && (f[id(0, 0)] > 0) === land && !seq.some(q => q.e)) out.push({ poly: P0.slice(), holes: [] }); return out;
    };
    const L = ring(true), R = ring(false);
    for (const l of loops) { let A = 0; for (let a = 0, b = l.length - 1; a < l.length; b = a++) A += l[b][0] * l[a][1] - l[a][0] * l[b][1]; const [own, other] = A > 0 ? [L, R] : [R, L]; own.push({ poly: l.slice(), holes: [], loop: true }); const o = other.find(q => !q.loop && inside(q.poly, l[0])) || other.find(q => !q.loop); if (o) o.holes.push(l); }
    return { land: faces(L), water: faces(R), lines };
  }

  // Gelände, Wasserfläche und Ufer bauen. t: Gelände (terrain.js), soil: Böschungen mit dem Boden der Kachel, st: Mauern (null: keine), R: Gegend
  build(t, soil, st, R = {}) {
    const { N, n, f, D, pad, cs, lev, W, far } = this, V = N + 1, H = t.heights; this._width(); this.cell = new Uint8Array(N * N); this.land = new Map();
    const pos = [], col = [], flow = [], idx = [], node = new Int32Array(V * V).fill(-1), look = W.look();
    const put = (x, y, z) => { const k = pos.length / 3; pos.push(x, y, z); for (let c = 0; c < 4; c++) col.push(Math.round(W.wet(look[c], x, z))); flow.push(Math.round(W.wet(W.fx, x, z) * 127), Math.round(W.wet(W.fz, x, z) * 127), 0, 0); return k; };
    const corner = (i, j) => { const k = j * V + i; if (lev[k] !== lev[k]) lev[k] = H[k] - 0.8; return node[k] < 0 ? (node[k] = put(i * cs, lev[k], j * cs)) : node[k]; };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      let wet = 0; for (let q = 0; q <= n; q++) { const a = (j * n + q + pad) * D + i * n + pad; for (let p = 0; p <= n; p++) if (f[a + p] < 0) wet++; } if (!wet) continue; const k = j * N + i;
      if (wet === (n + 1) * (n + 1)) { this.cell[k] = 1; const a = corner(i, j), b = corner(i + 1, j), c = corner(i, j + 1), d = corner(i + 1, j + 1); idx.push(a, c, b, b, c, d); continue; }
      this.cell[k] = 2; corner(i, j); corner(i + 1, j); corner(i, j + 1); corner(i + 1, j + 1); const own = [null, null], q = j * V + i, x0 = i * cs, z0 = j * cs;
      for (let h = 0; h < 2; h++) {
        const s = this._split(i, j, h), on = (A) => h ? (x, z) => { const u = (x - x0) / cs, w = (z - z0) / cs, d = A[q + V + 1]; return d + (A[q + V] - d) * (1 - u) + (A[q + 1] - d) * (1 - w); } : (x, z) => { const u = (x - x0) / cs, w = (z - z0) / cs, a = A[q]; return a + (A[q + 1] - a) * u + (A[q + V] - a) * w; }, L = on(lev);
        own[h] = s.land; if (s.water) { const M0 = new Map(), T = s.water; for (let a = 0; a < T.length; a += 2) { const x = T[a], z = T[a + 1], key = x * 1e5 + z; let v = M0.get(key); if (v === undefined) M0.set(key, v = put(x, L(x, z), z)); idx.push(v); } }
        if (soil) for (const l of s.lines) this._bank(l, on(H), L, soil, st, R);
      }
      this.land.set(k, own);
    }
    if (soil && st) this._ends(st, R);
    this.mesh = idx.length ? { position: new Float32Array(pos), color: new Uint8Array(col), flow: new Int8Array(flow), index: pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx) } : null;
    if (!far) this._chart(t); return this.mesh;
  }

  // Böschung oder Kaimauer entlang einer Uferlinie (Land links). H, L: Höhe des Geländes und des Spiegels in dieser Geländehälfte
  _bank(l, H, L, soil, st, R) {
    const { g, far } = this, m = l.length, Q = l.map(([x, z], i) => {
      let nx = this.at(x - g, z) - this.at(x + g, z), nz = this.at(x, z - g) - this.at(x, z + g), k = Math.hypot(nx, nz);
      if (k < g * 0.25) { const a = l[Math.max(0, i - 1)], b = l[Math.min(m - 1, i + 1)], s = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; nx = -(b[1] - a[1]) / s; nz = (b[0] - a[0]) / s; k = 1; const o = this.at(x + nx * g, z + nz * g); if (o > 0) { nx = -nx; nz = -nz; } }
      nx /= k; nz /= k; const h = H(x, z), y = L(x, z), r = Math.max(0.12, h - y), w = far ? 12 : this.half(x + nx * g * 0.6, z + nz * g * 0.6), kind = this.kindAt(x + nx * g * 0.6, z + nz * g * 0.6), [wl, su] = this._profile(kind, r, w, false); return { x, z, h, y, r, nx, nz, w, wl, su, kind };
    });
    const row = (q) => {   // Punkte des Profils an einer Stelle: oben, Bauch, Wasserlinie, Fuß
      if (q.v) return q.v; const s = q.r / q.wl, foot = Math.max(q.wl + 0.5, Math.min(q.w + 0.6, q.wl + (q.kind === 5 ? 4.2 : 1.7))), v = (o, y, sl) => { if (!far) sl *= 0.6; const e = Math.hypot(sl, 1); return soil.v(q.x + q.nx * o, y, q.z + q.nz * o, q.nx * sl / e, 1 / e, q.nz * sl / e, 0, 0, 1, 1, 1); };   // flachere Normalen: bewachsene Böschung statt nackter Erde
      return q.v = far ? [v(0, q.h, s * 0.5), v(q.wl, q.y - 0.4, s)] : [v(0, q.h, s * 0.45), v(q.wl * 0.45, q.y + q.r * 0.63, s), v(q.wl, q.y, s), v(foot, q.y - Math.max(0.3, (foot - q.wl) * q.su), q.su)];
    };
    let d = 0, last = -1, first = -1; for (let i = l.closed ? 0 : 1, a = l.closed ? m - 1 : 0; i < m; a = i++) {
      const A = Q[a], B = Q[i], len = Math.hypot(B.x - A.x, B.z - A.z), wall = st && this.wall((A.x + B.x) / 2, (A.z + B.z) / 2);
      if (wall) this._quay(A, B, d, len, st, R); else { const u = row(A), v = row(B); for (let k = 0; k + 1 < u.length; k++) soil.quad(u[k], v[k], v[k + 1], u[k + 1]); }
      if (st && last >= 0 && last !== +wall) this._cheek(A, B.x - A.x, B.z - A.z, st, !wall, R); if (first < 0) first = +!!wall; last = +!!wall; d += len;
    }
    if (st && !l.closed && m > 1) { const E = this.open || (this.open = new Map()), put = (q, x, z, wall, start) => { const k = Math.round(q.x * 50) + ',' + Math.round(q.z * 50); if (!E.has(k)) E.set(k, []); E.get(k).push({ q, x, z, wall, start }); }; put(Q[0], Q[1].x - Q[0].x, Q[1].z - Q[0].z, first, true); put(Q[m - 1], Q[m - 1].x - Q[m - 2].x, Q[m - 1].z - Q[m - 2].z, last, false); }
  }
  // Wo zwei Maschen aneinanderstoßen, wechselt das Ufer ebenfalls zwischen Mauer und Böschung; am Rand der Kachel ist die andere Seite unbekannt
  _ends(st, R) {
    for (const E of this.open ? this.open.values() : []) {
      if (E.length === 1) { const e = E[0], q = e.q; if (!e.wall && Math.min(q.x, q.z, this.S - q.x, this.S - q.z) < 0.05 && this.W.town(q.x, q.z) > 0.25) this._cheek(q, e.x, e.z, st, e.start, R); continue; }
      const a = E.find(e => !e.start), b = E.find(e => e.start); if (a && b && a.wall !== b.wall) this._cheek(b.q, b.x, b.z, st, !b.wall, R);
    }
    this.open = null;
  }
  // Flügelmauer am Übergang von der Mauer zur Böschung. ahead: Die Böschung liegt in Richtung (tx, tz)
  _cheek(q, tx, tz, st, ahead, R) {
    const l = Math.hypot(tx, tz) || 1, s = ahead ? -1 : 1, nx = tx / l * s, nz = tz / l * s, X = q.x + nx * 0.3, Z = q.z + nz * 0.3, { mat, C } = this._stone(q.x, q.z, R), T = [0.72, 0.7, 0.66];
    const v = (o, y, X, Z, a, b, c, k) => st.v(X + q.nx * o, y, Z + q.nz * o, a, b, c, o, b ? 0 : y, k[0], k[1], k[2]), end = q.wl + 0.35, low = q.y - 1, y0 = q.h + 0.12, y1 = q.y + 0.22; st.mat = mat;
    { const a = v(0, y0, X, Z, nx, 0, nz, C), b = v(end, y1, X, Z, nx, 0, nz, C), c = v(end, low, X, Z, nx, 0, nz, C), d = v(0, low, X, Z, nx, 0, nz, C); st.quad(a, b, c, d); }
    { const a = v(end, y1, X, Z, q.nx, 0, q.nz, C), b = v(end, y1, q.x, q.z, q.nx, 0, q.nz, C), c = v(end, low, q.x, q.z, q.nx, 0, q.nz, C), d = v(end, low, X, Z, q.nx, 0, q.nz, C); st.quad(a, b, c, d); }
    st.mat = M.CONCRETE; const k = 1 / Math.hypot(y0 - y1, end), ux = q.nx * (y0 - y1) * k, uz = q.nz * (y0 - y1) * k, a = v(-0.42, y0, X, Z, ux, end * k, uz, T), b = v(end, y1, X, Z, ux, end * k, uz, T), c = v(end, y1, q.x, q.z, ux, end * k, uz, T), d = v(-0.42, y0, q.x, q.z, ux, end * k, uz, T); st.quad(a, b, c, d);
  }
  // Baustoff der Mauern in dieser Gegend: Ziegel, Naturstein oder Beton
  _stone(x, z, R) {
    const s = Math.floor((x + this.W.tx * this.S) / 130) * 31 + Math.floor((z + this.W.ty * this.S) / 130), pick = Math.abs(Math.sin(s * 12.9898) * 43758.5453) % 1, brick = pick < (R.brickShare || 0.12) * 1.2, stone = !brick && pick > 0.62;
    return { mat: brick ? M.BRICK : stone ? M.SLABS : M.CONCRETE, C: brick ? [0.62, 0.5, 0.44] : stone ? [0.56, 0.54, 0.5] : [0.6, 0.59, 0.56] };
  }
  _quay(A, B, d, len, st, R) {
    if (len < 0.01) return; const { mat, C } = this._stone(A.x, A.z, R), T = [0.72, 0.7, 0.66], nx = (A.nx + B.nx) / 2, nz = (A.nz + B.nz) / 2, k = Math.hypot(nx, nz) || 1, ux = nx / k, uz = nz / k;
    const face = (oa, ya, ob, yb, X, Y, Z, c, f0, f1) => { const v = (q, o, y, u) => st.v(q.x + q.nx * o, y, q.z + q.nz * o, X, Y, Z, u, Y ? o : y, c[0] * (y < q.y + 0.35 ? 0.62 : 1), c[1] * (y < q.y + 0.35 ? 0.66 : 1), c[2] * (y < q.y + 0.35 ? 0.6 : 1)); const a = v(A, oa, ya(A), d), b = v(B, oa, ya(B), d + len), e = v(B, ob, yb(B), d + len), h = v(A, ob, yb(A), d); st.quad(a, b, e, h); };
    // Mauer: unten dunkel und algig bis kurz über das Wasser, oben mit Deckstein
    st.mat = mat; const tide = (q) => Math.min(q.h - 0.05, q.y + 0.34), foot = (q) => q.y - 1.7, top = (q) => q.h + 0.12;
    face(0, foot, 0, tide, ux, 0, uz, C); face(0, (q) => Math.min(q.h - 0.02, q.y + 0.36), 0, (q) => q.h, ux, 0, uz, C);
    st.mat = M.CONCRETE; face(0.07, (q) => q.h - 0.16, 0.07, top, ux, 0, uz, T); face(0.07, top, -0.42, top, 0, 1, 0, T); face(-0.42, top, -0.42, (q) => q.h - 0.25, -ux, 0, -uz, T);
  }

  // Karte für die Wasserfläche und die Fahrphysik: je Rasterpunkt Abstand vom Ufer (128 + m · 10) und Wassertiefe ((m + 1,5) · 50)
  _chart(t) {
    const { R, n, N, D, pad, f, w, lev, g, cs } = this, X = R + 1, out = this.chart = new Uint8Array(X * X * 2), V = N + 1, H = t.heights;
    for (let j = 0; j < X; j++) for (let i = 0; i < X; i++) {
      const q = (j + pad) * D + i + pad, v = -f[q], o = (j * X + i) * 2; out[o] = Math.max(0, Math.min(255, 128 + Math.round(v * 10))); if (v > 13) { out[o + 1] = 255; continue; } if (v < -4) continue;
      const a = Math.min(N - 1, Math.floor(i / n)), b = Math.min(N - 1, Math.floor(j / n)), u = i / n - a, s = j / n - b, k = b * V + a, pl = (A) => u + s <= 1 ? A[k] + (A[k + 1] - A[k]) * u + (A[k + V] - A[k]) * s : A[k + V + 1] + (A[k + V] - A[k + V + 1]) * (1 - u) + (A[k + 1] - A[k + V + 1]) * (1 - s), L = pl(lev);
      const r = L === L ? Math.max(0.12, pl(H) - L) : 1, wall = this.wall(i * g, j * g), [wl, su] = this._profile(this.kd[q] || (v > -1.6 * g ? this.kindAt(i * g, j * g) : 1), r, Math.max(1, w[q] / 20), wall), dep = wall ? 3 : v < wl ? -r * (1 - v / wl) : (v - wl) * su;
      out[o + 1] = Math.max(0, Math.min(255, Math.round((dep + 1.5) * 50)));
    }
  }

  // Bodenbild unter dem Wasser: Schlamm, der erst kurz über der Wasserlinie beginnt (Böschungen bleiben grün), am Meer Sand bis hinauf zum Strand
  bed() {
    const { R, D, pad, kd, chart, g } = this; if (!chart) return null; const n = R + 1, out = new Uint8ClampedArray(n * n * 4), sea = kd.includes(5), sm = (t) => (t = t < 0 ? 0 : t > 1 ? 1 : t) * t * (3 - 2 * t);
    for (let j = 0, o = 0; j < n; j++) for (let i = 0, q = (j + pad) * D + pad; i < n; i++, q++, o++) {
      const v = (chart[o * 2] - 128) / 10; if (v < (sea ? -11 : 0)) continue; const dep = chart[o * 2 + 1] / 50 - 1.5, k = kd[q] || (v < 0 && sea ? this.kindAt(i * g, j * g) : 1), p = o * 4;
      if (k === 5) { const w = sm((dep + 0.1) / 0.5); out[p] = 203 - 40 * w; out[p + 1] = 187 - 40 * w; out[p + 2] = 146 - 36 * w; out[p + 3] = 255 * sm((v + 11) / 7); }
      else if (v >= 0) { const w = sm((dep + 0.05) / 0.3); out[p] = 92 - 8 * w; out[p + 1] = 86 - 6 * w; out[p + 2] = 62; out[p + 3] = 240 * sm((dep + 0.42) / 0.4); }
    }
    return { data: out, n };
  }

  // Wasserabschnitte (Anteile 0…1) einer Randstrecke zwischen zwei benachbarten Stützpunkten: dort bekommt das Gelände keine Schürze
  gaps(ax, az, bx, bz) {
    const { n, f, D, pad, g } = this, i0 = Math.round(ax / g), j0 = Math.round(az / g), i1 = Math.round(bx / g), j1 = Math.round(bz / g), at = (k) => f[(j0 + (j1 - j0) * k / n + pad) * D + i0 + (i1 - i0) * k / n + pad], out = []; let s = at(0) < 0 ? 0 : -1;
    for (let k = 0; k < n; k++) { const a = at(k), b = at(k + 1); if (a < 0 === b < 0) continue; const t = (k + a / (a - b)) / n; if (b < 0) s = t; else { out.push([s, t]); s = -1; } } if (s >= 0) out.push([s, 1]); return out;
  }
}

// Punkte eines Linienzugs weglassen, die kaum von der Geraden abweichen (Enden bleiben: dort schließt die Nachbarmasche an)
function thin(P, closed) {
  const n = P.length; if (n < 3) return P; const keep = new Uint8Array(n), todo = [];
  if (closed) { P = P.slice(0, -1); let far = 0, d = 0; for (let i = 1; i < P.length; i++) { const e = (P[i][0] - P[0][0]) ** 2 + (P[i][1] - P[0][1]) ** 2; if (e > d) { d = e; far = i; } } P.push(P[0]); keep[0] = keep[far] = keep[P.length - 1] = 1; todo.push([0, far], [far, P.length - 1]); } else { keep[0] = keep[n - 1] = 1; todo.push([0, n - 1]); }
  while (todo.length) {
    const [a, b] = todo.pop(), A = P[a], B = P[b], dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz); let m = 0, at = -1;
    for (let i = a + 1; i < b; i++) { const px = P[i][0] - A[0], pz = P[i][1] - A[1], d = l > 1e-6 ? Math.abs(px * dz - pz * dx) / l : Math.hypot(px, pz); if (d > m) { m = d; at = i; } }
    if (m > 0.16) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  const out = P.filter((_, i) => keep[i]); if (closed) out.pop(); return out;
}
function inside(R, p) { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[j][1] > p[1]) !== (R[i][1] > p[1]) && p[0] < (R[i][0] - R[j][0]) * (p[1] - R[j][1]) / (R[i][1] - R[j][1]) + R[j][0]) c = !c; return c; }
// Vielecke mit Löchern in Dreiecke [x, z, …] zerlegen, alle im Umlaufsinn des Geländes (Oberseite oben)
function faces(list) {
  const out = []; for (const { poly, holes } of list) {
    const F = [], hs = []; for (const p of poly) F.push(p[0], p[1]); for (const h of holes) { hs.push(F.length / 2); for (const p of h) F.push(p[0], p[1]); } const T = poly.length === 3 && !holes.length ? [0, 1, 2] : earcut(F, hs.length ? hs : undefined);
    for (let q = 0; q < T.length; q += 3) { const a = T[q] * 2, b = T[q + 1] * 2, c = T[q + 2] * 2, A = (F[b] - F[a]) * (F[c + 1] - F[a + 1]) - (F[b + 1] - F[a + 1]) * (F[c] - F[a]); if (Math.abs(A) < 1e-7) continue; if (A < 0) out.push(F[a], F[a + 1], F[b], F[b + 1], F[c], F[c + 1]); else out.push(F[a], F[a + 1], F[c], F[c + 1], F[b], F[b + 1]); }
  }
  return out.length ? out : null;
}
