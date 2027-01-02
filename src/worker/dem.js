// Höhendaten: Terrarium-PNG-Kacheln (AWS Open Data "Terrain Tiles")
import { EARTH_CIRC, DEM_Z } from '../shared/geo.js';
import { DEM_PACK, packBlob, hasPack, maybeGunzip } from '../offline.js';
import { patience } from './tolerant.js';
import { getPrefetch } from '../shared/prefetch.js';

export let DEM_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
let BOUNDS = null;
export function setDemUrl(u, bounds) { if (u) DEM_URL = u; BOUNDS = bounds || null; }

const SIZE = 256;
const PX_PER_M = Math.pow(2, DEM_Z) * SIZE / EARTH_CIRC;
const cache = new Map();   // key -> { data: Float32Array | null, promise }
const MAX_CACHE = 160;
// Netzfehler: Die Kachel bleibt nicht leer (sonst läge das Gelände dort die ganze Sitzung flach). Der Fehler geht an den Kachelbau,
// der es nach ein paar Sekunden neu versucht; erst nach mehreren Runden wird ohne Höhen gebaut, und auch das nur für eine Weile.
const fails = new Map();   // Kachel → erfolglose Runden
let loaded = false, down = 0;   // down: seit wann gar keine Höhen mehr ankommen
function giveUp(k) {
  const t = performance.now(), n = (fails.get(k) || 0) + 1; fails.set(k, n); if (!down) down = t;
  return n > 3 || t - down > (loaded ? 15000 : 4000);
}

function key(x, y) { return x + '/' + y; }

// Einzeldatei: Höhen liegen kompakt im Paket (siehe DEM_PACK in offline.js) statt als Terrarium-PNG
async function fetchDemPack(x, y) {
  const pk = packBlob(`d/${x}_${y}`);
  if (!pk) return null;
  const d = new Int16Array(await maybeGunzip(await pk.arrayBuffer()));
  if (d.length !== SIZE * SIZE) return null;
  const out = new Float32Array(SIZE * SIZE), q = new Int32Array(SIZE * SIZE), { scale, offset } = DEM_PACK;
  for (let i = 0; i < q.length; i++) {
    q[i] = i >= SIZE ? q[i - SIZE] + d[i] : (i ? q[i - 1] + d[i] : d[i]);
    out[i] = q[i] / scale - offset;
  }
  return out;
}

async function fetchDem(x, y) {
  if (BOUNDS && (x < BOUNDS.x0 || x > BOUNDS.x1 || y < BOUNDS.y0 || y > BOUNDS.y1)) return null;
  if (hasPack()) return fetchDemPack(x, y).catch((e) => { console.warn('DEM-Fehler', x, y, e); return null; });
  const url = DEM_URL.replace('{z}', DEM_Z).replace('{x}', x).replace('{y}', y);
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      let blob = getPrefetch(`d/${x}_${y}`);
      if (blob === null) return null;
      if (!blob) {
        const res = await fetch(url, { mode: 'cors', signal: patience() });
        if (res.status === 404) return null;
        if (!res.ok) throw new Error('HTTP ' + res.status);
        blob = await res.blob();
      }
      const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
      const cv = new OffscreenCanvas(SIZE, SIZE);
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(bmp, 0, 0);
      bmp.close && bmp.close();
      const px = ctx.getImageData(0, 0, SIZE, SIZE).data;
      const out = new Float32Array(SIZE * SIZE);
      for (let i = 0, j = 0; i < out.length; i++, j += 4) {
        let h = px[j] * 256 + px[j + 1] + px[j + 2] / 256 - 32768;
        // Meeresboden (Bathymetrie) abschneiden: Wasser liegt auf Meereshöhe
        if (h < -3) h = -3;
        out[i] = h;
      }
      loaded = true; down = 0; fails.delete(key(x, y)); return out;
    } catch (e) {
      if (attempt === 2) { if (!giveUp(key(x, y))) throw e; console.warn('DEM-Fehler', url, e); return undefined; }
      await new Promise(r => setTimeout(r, 400 * (attempt + 1)));
    }
  }
  return null;
}

export function loadDemTile(x, y) {
  const k = key(x, y);
  let e = cache.get(k);
  if (e && e.until && performance.now() > e.until) { cache.delete(k); e = null; }
  if (e) { cache.delete(k); cache.set(k, e); return e.promise; }
  e = { data: null, promise: null };
  e.promise = fetchDem(x, y).then(d => { if (d === undefined) { d = null; e.until = performance.now() + 60000; } e.data = d; return d; });
  e.promise.catch(() => { if (cache.get(k) === e) cache.delete(k); });
  cache.set(k, e);
  if (cache.size > MAX_CACHE) {
    for (const [kk, ee] of cache) { if (ee.data !== null || cache.size > MAX_CACHE * 1.5) { cache.delete(kk); } if (cache.size <= MAX_CACHE) break; }
  }
  return e.promise;
}

// Sicherstellen, dass alle Höhenkacheln für eine Mercator-Bounding-Box geladen sind
export async function ensureDem(mx0, my0, mx1, my1) {
  const n = Math.pow(2, DEM_Z);
  const x0 = Math.floor((mx0 * PX_PER_M - 2) / SIZE), x1 = Math.floor((mx1 * PX_PER_M + 2) / SIZE);
  const y0 = Math.max(0, Math.floor((my0 * PX_PER_M - 2) / SIZE)), y1 = Math.min(n - 1, Math.floor((my1 * PX_PER_M + 2) / SIZE));
  const ps = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) ps.push(loadDemTile(((x % n) + n) % n, y));
  await Promise.all(ps);
}

const N = Math.pow(2, DEM_Z);
let nx = -1, ny = -1, nd = null;   // zuletzt gelesene Kachel (fast alle Abfragen liegen dicht beieinander)
function tileData(tx, ty) {
  if (tx === nx && ty === ny && nd) return nd;
  const e = cache.get(key(tx, ty)); if (!e || !e.data) return null;
  nx = tx; ny = ty; return nd = e.data;
}

function pix(gi, gj) {
  let tx = Math.floor(gi / SIZE), ty = Math.floor(gj / SIZE);
  const li = gi - tx * SIZE, lj = gj - ty * SIZE;
  tx = ((tx % N) + N) % N;
  if (ty < 0) ty = 0; if (ty >= N) ty = N - 1;
  const d = tileData(tx, ty);
  return d ? d[lj * SIZE + li] : NaN;
}

// Eingeebnete Flughäfen (flugfeld.js): Raster mit glatter Höhe b und Gewicht w, das am Rand ausläuft. Gilt für alle, die hier Höhen lesen
// (Gelände, Straßen, Gleise, Häuser), damit alles zusammenpasst
const FELDER = [];
export function ebene(f) { FELDER.push(f); }
export function demHeight(mx, my) {
  const h = demRaw(mx, my); if (!FELDER.length) return h;
  for (const f of FELDER) {
    if (mx <= f.x0 || my <= f.y0 || mx >= f.x1 || my >= f.y1) continue;
    const u = (mx - f.x0) / f.d, v = (my - f.y0) / f.d, i = Math.min(f.n - 2, Math.floor(u)), j = Math.min(f.m - 2, Math.floor(v)), s = u - i, t = v - j, o = j * f.n + i, a = (1 - s) * (1 - t), b = s * (1 - t), c = (1 - s) * t, d = s * t;
    const w = f.w[o] * a + f.w[o + 1] * b + f.w[o + f.n] * c + f.w[o + f.n + 1] * d; if (w <= 0) continue;
    return lastValid = h + (f.b[o] * a + f.b[o + 1] * b + f.b[o + f.n] * c + f.b[o + f.n + 1] * d - h) * w;
  }
  return h;
}

// Sind an dieser Stelle Höhendaten vorhanden?
export const demHat = (mx, my) => !!tileData(((Math.floor(mx * PX_PER_M / SIZE) % N) + N) % N, Math.floor(my * PX_PER_M / SIZE));

let lastValid = 0;
// Bilineare Höhe an einer Mercator-Position, so wie sie in den Daten steht
export function demRaw(mx, my) {
  const fx = mx * PX_PER_M - 0.5, fy = my * PX_PER_M - 0.5;
  const i = Math.floor(fx), j = Math.floor(fy);
  const tx = fx - i, ty = fy - j, li = i & 255, lj = j & 255;
  if (li < 255 && lj < 255 && i >= 0 && j >= 0) {   // Regelfall: alle vier Punkte in einer Kachel
    const d = tileData((i >> 8) % N, j >> 8);
    if (d) { const o = lj * SIZE + li; return lastValid = (d[o] * (1 - tx) + d[o + 1] * tx) * (1 - ty) + (d[o + SIZE] * (1 - tx) + d[o + SIZE + 1] * tx) * ty; }
  }
  let h00 = pix(i, j), h10 = pix(i + 1, j), h01 = pix(i, j + 1), h11 = pix(i + 1, j + 1);
  if (h00 !== h00 || h10 !== h10 || h01 !== h01 || h11 !== h11) {
    // fehlende Daten: vorhandene Nachbarn verwenden
    const arr = [h00, h10, h01, h11].filter(v => v === v);
    const fb = arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : lastValid;
    if (h00 !== h00) h00 = fb; if (h10 !== h10) h10 = fb; if (h01 !== h01) h01 = fb; if (h11 !== h11) h11 = fb;
  }
  const h = (h00 * (1 - tx) + h10 * tx) * (1 - ty) + (h01 * (1 - tx) + h11 * tx) * ty;
  lastValid = h;
  return h;
}
