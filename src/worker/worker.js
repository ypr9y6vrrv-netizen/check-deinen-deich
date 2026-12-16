// Web-Worker: lädt und verarbeitet Kartenkacheln im Hintergrund
import { setTileUrl, getTileData } from './tiles.js';
import { setDemUrl, ensureDem } from './dem.js';
import { TILE_M } from '../shared/geo.js';
import { buildTile } from './build.js';
import { setPack } from '../offline.js';
import { handleRouteMessage } from '../navi/router.js';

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
  } else if (m.type === 'route') {
    handleRouteMessage(m, (msg, transfer) => self.postMessage(msg, transfer || []));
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
