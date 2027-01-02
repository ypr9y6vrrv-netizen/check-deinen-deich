// Web-Worker: lädt und verarbeitet Kartenkacheln im Hintergrund
import { setTileUrl, getTileData } from './tiles.js';
import { setDemUrl, ensureDem } from './dem.js';
import { TILE_M } from '../shared/geo.js';
import { buildTile } from './build.js';
import { setPack } from '../offline.js';
import { handleRouteMessage } from '../navi/router.js';
import { paintLayer } from './paint/index.js';
import { rollwege } from './rollwege.js';
import { einebnen } from './flugfeld.js';
import { putPrefetch, clearPrefetch } from '../shared/prefetch.js';

// Nächste Tankstellen aus den Kartenpunkten: Ring für Ring, einer über den ersten Treffer hinaus (der Nächste kann in der Nachbarkachel liegen)
async function findFuel(x, y) {
  const cx = Math.floor(x / TILE_M), cy = Math.floor(y / TILE_M), out = []; let last = 6;
  for (let r = 0; r <= last; r++) {
    const ring = []; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r) ring.push([cx + i, cy + j]);
    const L = await Promise.all(ring.map(([i, j]) => getTileData(i, j).then(T => ({ T, i, j }), () => null)));
    for (const q of L) if (q && q.T) for (const p of q.T.pois) if (p.cls === 'fuel' && p.sub === 'fuel') out.push({ x: (q.i + p.u / q.T.extent) * TILE_M, y: (q.j + p.v / q.T.extent) * TILE_M, name: p.name });
    if (out.length && last > r + 1) last = r + 1;
  }
  return out;
}

const cancelled = new Set();
let queue = Promise.resolve();
let active = 0;

self.onmessage = (ev) => {
  const m = ev.data;
  if (m.type === 'init') {
    setPack(m.pack, m.packIndex);
    setTileUrl(m.tileUrl, m.tileBounds);
    setDemUrl(m.demUrl, m.demBounds);
    self.postMessage({ type: 'ready' });
  } else if (m.type === 'prefetch') {
    putPrefetch(m.items);
  } else if (m.type === 'prefetchClear') {
    clearPrefetch();
  } else if (m.type === 'route') {
    handleRouteMessage(m, (msg, transfer) => self.postMessage(msg, transfer || []));
  } else if (m.type === 'fuel') {
    findFuel(m.x, m.y).then(list => self.postMessage({ type: 'fuel', id: m.id, list }), () => self.postMessage({ type: 'fuel', id: m.id, list: [] }));
  } else if (m.type === 'flughafen') {   // Höhen der Bahnen; mit m.wege auch der Rollverkehr
    (m.wege ? rollwege(m.F, m.s) : einebnen(m.F).then(h => ({ id: m.F.id, s: m.s, hoehen: h }))).then(r => self.postMessage({ type: 'flughafen', id: m.id, wege: !!m.wege, r }), (e) => { console.warn('Flughafen', m.F.id, e); self.postMessage({ type: 'flughafen', id: m.id, wege: !!m.wege, r: null }); });
  } else if (m.type === 'paint') {   // Texturebene malen (Fassade oder Werkstoff)
    const t = paintLayer(m.id, m.S, m.relief); self.postMessage({ type: 'painted', id: m.id, gen: m.gen, a: t.a, n: t.n }, [...t.a, ...(t.n || [])].map(q => q.buffer));
  } else if (m.type === 'cancel') {
    cancelled.add(m.id);
  } else if (m.type === 'build') {
    active++;
    // Daten schon vorab anfordern (Netzwerk parallel zur Rechenarbeit)
    getTileData(m.x, m.y).catch(() => {});
    ensureDem(m.x * TILE_M, m.y * TILE_M, (m.x + 1) * TILE_M, (m.y + 1) * TILE_M).catch(() => {});
    const run = async () => {
      if (cancelled.has(m.id)) { cancelled.delete(m.id); self.postMessage({ type: 'cancelled', id: m.id }); return; }
      try {
        m.cancelled = () => cancelled.has(m.id);
        const out = await buildTile(m);
        if (!out || cancelled.has(m.id)) { cancelled.delete(m.id); self.postMessage({ type: 'cancelled', id: m.id }); return; }
        self.postMessage({ type: 'built', id: m.id, result: out.result }, out.transfer);
      } catch (err) {
        console.error(err);
        self.postMessage({ type: 'error', id: m.id, error: String(err && err.message || err) });
      }
    };
    // Netzwerk parallel, Rechenarbeit seriell: einfache Verkettung reicht (await gibt den Thread frei)
    queue = queue.then(run, run).finally(() => { active--; });
  }
};
