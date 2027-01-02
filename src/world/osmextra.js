// Zusatzdaten aus OpenStreetMap über die Overpass-API, die in den Vektorkacheln fehlen:
// eingetragene Einzelbäume, Baumreihen (Alleen), Hecken (Knicks) und Windkraftanlagen
import { VT } from '../shared/veg.js';
import { hash32 } from '../shared/geo.js';
import { OFFLINE, fetchData } from '../offline.js';

const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];
const NEAR = { dLat: 0.02, dLon: 0.03 };   // ≈ 2,2 × 2 km in Norddeutschland
const WIND = { dLat: 0.1, dLon: 0.15 };    // ≈ 11 × 10 km
const num = (s) => { const m = String(s == null ? '' : s).replace(',', '.').match(/\d+(\.\d+)?/); return m ? parseFloat(m[0]) : NaN; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function treeType(t, r) {
  const g = [t.genus, t['genus:de'], t.species, t['species:de'], t.taxon, t['taxon:de']].filter(Boolean).join(' ').toLowerCase();
  if (/betula|birke/.test(g)) return VT.BIRCH;
  if (/populus|pappel/.test(g)) return VT.POPLAR;
  if (/picea|abies|fichte|tanne|pseudotsuga|douglas/.test(g)) return VT.SPRUCE;
  if (/pinus|kiefer|föhre|larix|lärche/.test(g)) return VT.PINE;
  if (/quercus|eiche/.test(g)) return VT.OAK;
  if (/malus|pyrus|apfel|birne|zwetsch|pflaume/.test(g)) return VT.FRUIT;
  if (t.leaf_type === 'needleleaved') return r < 0.5 ? VT.SPRUCE : VT.PINE;
  return r < 0.62 ? VT.BROAD : VT.OAK;
}
const typeHeight = (type, r) => (type === VT.FRUIT ? 6 : type === VT.POPLAR ? 22 : type === VT.SPRUCE ? 16 : type === VT.BIRCH ? 14 : 13) * (0.75 + r * 0.5);

export class OsmExtra {
  constructor(world, veg, turbines, endpoint) {
    this.world = world; this.veg = veg; this.turbines = turbines;
    this.endpoints = endpoint ? [endpoint] : ENDPOINTS;
    this.ep = 0;
    this.cells = new Map();
    this.queue = [];
    this.busy = false; this.pause = 0; this.timer = 0; this.fails = 0;
    this.gen = -1;
    // Offline-Ausschnitt: Zellen kommen aus mitgelieferten Dateien statt von der Overpass-API
    this.offline = OFFLINE ? OFFLINE.osm || null : null;
    this.available = !OFFLINE || !!this.offline;
    this.files = new Map();
    this.enabled = this.available;
    this.status = '';
  }

  setEnabled(on) { this.enabled = on && this.available; }

  update(dt, lon, lat) {
    if (!this.enabled || !isFinite(lon) || !isFinite(lat)) return;
    if (this.world.generation !== this.gen) { this.gen = this.world.generation; this._replay(); }
    this.pause -= dt; this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = 1.5;
    const k = Math.max(0.2, Math.cos(lat * Math.PI / 180));
    const rNear = this.world.tileW * ((this.world.settings.radius || 2) + 0.6), rWind = Math.max(6000, rNear * 1.6);
    const want = [];
    const add = (C, kind, rm) => {
      const rLat = rm / 111320, rLon = rm / (111320 * k);
      const i0 = Math.floor((lat - rLat) / C.dLat), i1 = Math.floor((lat + rLat) / C.dLat);
      const j0 = Math.floor((lon - rLon) / C.dLon), j1 = Math.floor((lon + rLon) / C.dLon);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const key = kind + i + '/' + j, c = this.cells.get(key);
        if (c && !(c.state === 'error' && performance.now() > c.retryAt)) continue;
        const d = Math.hypot((i + 0.5) * C.dLat - lat, ((j + 0.5) * C.dLon - lon) * k) * (kind === 'w' ? 0.1 : 1);
        want.push({ key, kind, s: i * C.dLat, w: j * C.dLon, n: (i + 1) * C.dLat, e: (j + 1) * C.dLon, d });
      }
    };
    add(WIND, 'w', rWind);
    add(NEAR, 'n', rNear);
    this.queue = want.sort((a, b) => a.d - b.d);
    this._pump();
  }

  async _pump() {
    if (this.busy || this.pause > 0 || !this.queue.length) return;
    const job = this.queue.shift();
    this.busy = true;
    const cell = { state: 'loading' };
    this.cells.set(job.key, cell);
    const bb = [job.s, job.w, job.n, job.e].map(v => v.toFixed(5)).join(',');
    const q = job.kind === 'w'
      ? `[out:json][timeout:25];node["generator:source"="wind"](${bb});out qt;`
      : `[out:json][timeout:25];(node["natural"="tree"](${bb});way["natural"="tree_row"](${bb});way["barrier"="hedge"](${bb}););out geom qt;`;
    try {
      let json;
      if (this.offline) json = await this._fromFile(job);
      else {
        const url = this.endpoints[this.ep % this.endpoints.length];
        const res = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
        if (!res.ok) { const e = new Error('HTTP ' + res.status); e.status = res.status; throw e; }
        json = await res.json();
      }
      cell.state = 'done';
      cell.data = job.kind === 'w' ? this._parseWind(json) : this._parseNear(json);
      cell.kind = job.kind;
      this.fails = 0;
      this._apply(cell);
    } catch (e) {
      cell.state = 'error';
      cell.retryAt = performance.now() + 90000;
      this.fails++;
      this.ep++;
      this.pause = e.status === 429 ? 30 : Math.min(120, 5 * this.fails);
      if (this.fails >= 6) this.status = 'OSM-Zusatzdaten (Overpass) nicht erreichbar';
    }
    this.busy = false;
    setTimeout(() => this._pump(), this.offline ? 40 : 1100);
  }

  // Zelle aus den Offline-Dateien: Nahzellen sind in Gruppen zu je group×group Zellen gebündelt
  async _fromFile(job) {
    const O = this.offline, kind = job.key[0];
    const [i, j] = job.key.slice(1).split('/').map(Number);
    let file;
    if (kind === 'w') file = O.wind;
    else {
      const g = Math.floor(i / O.group) + '_' + Math.floor(j / O.group);
      if (!O.groups.includes(g)) return { elements: [] };
      file = O.near.replace('{g}', g);
    }
    if (!file) return { elements: [] };
    let p = this.files.get(file);
    if (!p) {
      p = fetchData(file);
      p.catch(() => this.files.delete(file));
      this.files.set(file, p);
    }
    const data = await p;
    return data[i + '/' + j] || { elements: [] };
  }

  _parseWind(json) {
    const out = [];
    for (const el of json.elements || []) {
      if (el.type !== 'node') continue;
      const t = el.tags || {};
      let D = num(t['rotor:diameter']), H = num(t['height:hub'] || t['hub:height']);
      const hTot = num(t.height), mw = num(t['generator:output:electricity']) / (/kw/i.test(t['generator:output:electricity'] || '') ? 1000 : 1);
      if (isNaN(D) && mw > 0) D = clamp(35 + mw * 25, 30, 170);
      if (isNaN(H) && !isNaN(hTot)) H = (!isNaN(D) && hTot > D * 1.2 && hTot - D / 2 > 35) ? hTot - D / 2 : hTot;
      if (isNaN(D)) D = isNaN(H) ? 92 : clamp(H * 0.9, 30, 160);
      if (isNaN(H)) H = D * 0.95 + 12;
      D = clamp(D, 18, 175); H = clamp(Math.max(H, D / 2 + 8), 22, 185);
      out.push({ id: el.id, lon: el.lon, lat: el.lat, hub: H, rotor: D });
    }
    return out;
  }

  _parseNear(json) {
    const trees = [], rows = [], hedges = [];
    for (const el of json.elements || []) {
      const t = el.tags || {};
      if (el.type === 'node' && t.natural === 'tree') trees.push({ id: el.id, lon: el.lon, lat: el.lat, t });
      else if (el.type === 'way' && el.geometry && el.geometry.length > 1) {
        const pts = el.geometry.filter(Boolean).map(g => [g.lon, g.lat]);
        if (t.natural === 'tree_row') rows.push({ id: el.id, pts, t }); else if (t.barrier === 'hedge') hedges.push({ id: el.id, pts, t });
      }
    }
    return { trees, rows, hedges };
  }

  _apply(cell) {
    const W = this.world;
    if (cell.kind === 'w') {
      this.turbines.add(cell.data.map(d => { const p = W.fromLonLat(d.lon, d.lat); return { id: d.id, x: p.x, z: p.z, hub: d.hub, rotor: d.rotor }; }));
      return;
    }
    const items = [];
    const { trees, rows, hedges } = cell.data;
    for (const tr of trees) {
      const p = W.fromLonLat(tr.lon, tr.lat), r = hash32(tr.id % 1e9, 3, 7);
      const type = treeType(tr.t, r);
      let h = num(tr.t.height);
      if (!(h > 2 && h < 60)) h = typeHeight(type, hash32(tr.id % 1e9, 5, 1));
      items.push({ x: p.x, z: p.z, h, type, mapped: 1 });
    }
    const along = (pts, step, fn) => {
      const P = pts.map(([lo, la]) => W.fromLonLat(lo, la));
      let carry = step * 0.5;
      for (let i = 0; i + 1 < P.length; i++) {
        const a = P[i], b = P[i + 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz);
        if (L < 1e-3) continue;
        for (let s = carry; s < L; s += step) fn(a.x + dx * s / L, a.z + dz * s / L, -dz / L, dx / L);
        carry = (carry - L) % step; if (carry < 0) carry += step;
      }
    };
    for (const row of rows) {
      const r = hash32(row.id % 1e9, 9, 2), type = treeType(row.t, r) === VT.OAK && r > 0.85 ? VT.POPLAR : treeType(row.t, r);
      let k = 0;
      along(row.pts, 9 + r * 3, (x, z) => { const q = hash32(row.id % 1e9, k++, 4); items.push({ x, z, h: typeHeight(type, q), type }); });
    }
    let hedgeLen = 0;
    for (const hd of hedges) for (let i = 0; i + 1 < hd.pts.length; i++) hedgeLen += Math.hypot((hd.pts[i + 1][0] - hd.pts[i][0]) * 66000, (hd.pts[i + 1][1] - hd.pts[i][1]) * 111320);
    const step = Math.max(1.8, hedgeLen / 30000);
    for (const hd of hedges) {
      let k = 0;
      const tall = num(hd.t.height);
      along(hd.pts, step, (x, z, nx, nz) => {
        const q = hash32(hd.id % 1e9, k++, 8), off = (q - 0.5) * 0.7;
        const h = tall > 0.5 && tall < 8 ? tall * (0.85 + q * 0.3) : 1.9 + q * 1.3;
        items.push({ x: x + nx * off, z: z + nz * off, h, type: VT.BUSH });
        // Knick: vereinzelte Überhälter-Bäume
        if (q > 0.965) items.push({ x, z, h: 11 + q * 5, type: q > 0.99 ? VT.BROAD : VT.OAK });
      });
    }
    this.veg.addExtras(items);
  }

  _replay() {
    this.turbines.clear();
    for (const c of this.cells.values()) if (c.state === 'done') this._apply(c);
  }
}
