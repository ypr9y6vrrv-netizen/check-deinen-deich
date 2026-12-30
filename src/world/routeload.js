// Lädt die Karte entlang der Navi-Route im Voraus herunter, damit unterwegs nicht auf den Kartenserver gewartet werden muss.
// Ein Streifen von 5 Kacheln Breite (Vektordaten) samt Höhen; sehr lange Routen werden abschnittsweise nachgeladen.
import { TILE_M, TILE_Z, DEM_Z, EARTH_CIRC } from '../shared/geo.js';
import { OFFLINE } from '../offline.js';

const RADIUS = 2, MAX_TILES = 4000, PARALLEL = 6, MAX_BYTES = 600e6;
const PX = Math.pow(2, DEM_Z) * 256 / EARTH_CIRC;

// Kacheln entlang der Route ab der Strecke `from` (Weltmeter), in Fahrtreihenfolge
export function routeKeys(R, from = 0) {
  const tiles = new Set(), dem = new Set(), keys = [];
  const add = (tx, ty) => {
    const k = `t/${tx}_${ty}`; if (tiles.has(k)) return; tiles.add(k); keys.push(k);
    for (let y = Math.floor((ty * TILE_M * PX - 2) / 256); y <= Math.floor(((ty + 1) * TILE_M * PX + 2) / 256); y++)
      for (let x = Math.floor((tx * TILE_M * PX - 2) / 256); x <= Math.floor(((tx + 1) * TILE_M * PX + 2) / 256); x++) {
        const d = `d/${x}_${y}`; if (!dem.has(d)) { dem.add(d); keys.push(d); }
      }
  };
  for (let i = 0; i < R.n - 1 && tiles.size < MAX_TILES; i++) {
    if (R.cum[i + 1] < from - 2000) continue;
    const ax = R.pts[i * 2], ay = R.pts[i * 2 + 1], bx = R.pts[i * 2 + 2], by = R.pts[i * 2 + 3], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (TILE_M / 2)));
    for (let j = 0; j <= n; j++) {
      const tx = Math.floor((ax + (bx - ax) * j / n) / TILE_M), ty = Math.floor((ay + (by - ay) * j / n) / TILE_M);
      for (let dy = -RADIUS; dy <= RADIUS; dy++) for (let dx = -RADIUS; dx <= RADIUS; dx++) add(tx + dx, ty + dy);
    }
  }
  return keys;
}

// Fahrweg voraus als Punktfolge (Weltkoordinaten): entlang der Route, solange das Auto auf ihr ist, sonst geradeaus
export function drivePath(car, navi, step) {
  const sp = Math.abs(car.u), len = Math.min(5000, Math.max(1800, sp * 20)), out = [], R = navi && navi.R;
  if (R && R.wx && navi.status === 'active' && Math.abs(navi.lateral || 0) < 40) {
    for (let d = (navi.pd || 0) + step; d < Math.min(R.len, (navi.pd || 0) + len); d += step) out.push(navi._pointAt(R, d));
    if (out.length) return out;
  }
  if (sp < 8) return out;
  const v = Math.hypot(car.vx, car.vz) || 1;
  for (let d = step; d < len * 0.7; d += step) out.push({ x: car.x + car.vx / v * d, z: car.z + car.vz / v * d });
  return out;
}

export class RouteLoader {
  constructor(app) { this.app = app; this.have = new Set(); this.bytes = 0; this.queue = []; this.running = 0; this.total = 0; this.done = 0; this.failed = 0; this.route = 0; this.t = 0; this.shown = 0; }

  update(dt) {
    const A = this.app, W = A.world, R = A.navi && A.navi.R;
    if (OFFLINE || !W.workers.length || !W.tileUrl) return;   // Einzeldatei: alles ist schon da
    if (!R) { if (this.route) { this.route = 0; this.queue = []; this._show(''); } return; }
    this.t -= dt;
    if (R.id !== this.route || this.t <= 0) {
      this.route = R.id; this.t = 60;
      if (this.bytes > MAX_BYTES) { this.have.clear(); this.bytes = 0; for (const w of W.workers) w.postMessage({ type: 'prefetchClear' }); }
      this.queue = routeKeys(R, A.navi.pd || 0).filter(k => !this.have.has(k));
      this.total = this.queue.length; this.done = 0; this.failed = 0;
    }
    while (this.running < PARALLEL && this.queue.length) this._load(this.queue.shift());
    if (this.total && (this.queue.length || this.running)) this._show(`Route wird vorgeladen … ${Math.floor(this.done / this.total * 100)} %`);
    else if (this.total) { this._show(this.failed ? `Route vorgeladen, ${this.failed} Teile fehlen noch` : 'Route vorgeladen ✓'); this.shown += dt; if (this.shown > 4) { this.total = 0; this._show(''); } }
  }

  async _load(key) {
    const W = this.app.world, [kind, pos] = key.split('/'), [x, y] = pos.split('_');
    const url = (kind === 't' ? W.tileUrl : W.workerInit.demUrl).replace('{z}', kind === 't' ? TILE_Z : DEM_Z).replace('{x}', x).replace('{y}', y);
    this.running++; this.have.add(key);
    try {
      const res = await fetch(url, { mode: 'cors', signal: AbortSignal.timeout(20000) });
      let blob = null;
      if (res.ok && res.status !== 204) blob = await res.blob(); else if (res.status !== 404 && res.status !== 204) throw new Error('HTTP ' + res.status);
      this.bytes += blob ? blob.size : 0;
      for (const w of W.workers) w.postMessage({ type: 'prefetch', items: [[key, blob]] });
    } catch (e) { this.have.delete(key); this.failed++; }
    finally { this.running--; this.done++; }
  }

  _show(text) {
    if (!text) { this.shown = 0; if (this.el) this.el.style.display = 'none'; return; }
    if (!this.el) { const d = this.el = document.createElement('div'); d.id = 'routeload'; d.style.cssText = 'position:fixed;left:50%;bottom:62px;transform:translateX(-50%);z-index:5;padding:4px 10px;border-radius:8px;background:rgba(8,12,16,.75);color:#e8eef2;font:600 12px system-ui,sans-serif;pointer-events:none'; document.body.appendChild(d); }
    this.el.textContent = text; this.el.style.display = this.app.menu.isOpen ? 'none' : '';
  }
}
