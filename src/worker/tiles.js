// Laden + Dekodieren der Vektorkacheln im Worker (mit Cache)
import { decodeTile } from './mvt.js';
import { roadProfile } from '../shared/roadclasses.js';
import { TILE_Z } from '../shared/geo.js';
import { unwrapTile, packBlob, hasPack } from '../offline.js';

let TILE_URL = null, BOUNDS = null;
// bounds: nur diese Kacheln existieren (Offline-Ausschnitt), alles außerhalb gilt als leer
export function setTileUrl(u, bounds) { TILE_URL = u; BOUNDS = bounds || null; }
export const tileSource = () => ({ url: TILE_URL, bounds: BOUNDS });

export const WANTED = new Set(['transportation', 'transportation_name', 'building', 'water', 'waterway', 'landcover', 'landuse', 'park', 'aeroway', 'place']);
const cache = new Map();
const MAX = 90;

async function fetchTile(x, y) {
  if (BOUNDS && (x < BOUNDS.x0 || x > BOUNDS.x1 || y < BOUNDS.y0 || y > BOUNDS.y1)) return null;
  if (hasPack()) {   // Einzeldatei: Kachel aus dem eingebetteten Paket
    const pk = packBlob(`t/${x}_${y}`);
    return pk ? unwrapTile(await pk.arrayBuffer()) : null;
  }
  const url = TILE_URL.replace('{z}', TILE_Z).replace('{x}', x).replace('{y}', y);
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { mode: 'cors' });
      if (res.status === 404 || res.status === 204) return null;
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await unwrapTile(await res.arrayBuffer());
    } catch (e) {
      lastErr = e;
      await new Promise(r => setTimeout(r, 500 * (attempt + 1)));
    }
  }
  throw lastErr;
}

function prepare(buf) {
  const layers = buf ? decodeTile(buf, WANTED) : {};
  let extent = 4096;
  for (const k in layers) { extent = layers[k].extent; break; }
  // Straßen vorbereiten
  const roads = [];
  const rails = [];
  const tr = layers.transportation;
  if (tr) {
    for (const f of tr.features) {
      if (f.type !== 2 || !f.geom) continue;
      const p = f.props;
      if (p.class === 'rail' || p.class === 'transit') {
        if (p.brunnel === 'tunnel') continue;
        rails.push({ parts: f.geom, props: p });
        continue;
      }
      const prof = roadProfile(p);
      if (!prof) { roads.push({ parts: f.geom, props: p, prof: null, brunnel: p.brunnel || '' }); continue; }
      roads.push({ parts: f.geom, props: p, prof, brunnel: (p.brunnel === 'bridge' || p.brunnel === 'tunnel') ? p.brunnel : '' });
    }
  }
  return { extent, layers, roads, rails };
}

export function getTileData(x, y) {
  const n = Math.pow(2, TILE_Z);
  x = ((x % n) + n) % n;
  const k = x + '/' + y;
  let e = cache.get(k);
  if (e) { cache.delete(k); cache.set(k, e); return e; }
  e = fetchTile(x, y).then(prepare);
  e.catch(() => cache.delete(k));
  cache.set(k, e);
  while (cache.size > MAX) { const first = cache.keys().next().value; cache.delete(first); }
  return e;
}
