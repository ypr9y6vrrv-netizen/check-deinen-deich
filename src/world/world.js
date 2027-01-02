// Kachelverwaltung: Streaming der echten Welt rund um das Fahrzeug
import * as THREE from 'three';
import { TILE_M, lonLatToMerc, mercToLonLat, bandOf, bandScale } from '../shared/geo.js';
import { junctionHeight } from '../shared/junction.js';
import { quadHeight } from '../shared/grid.js';
import { RoadGraph } from './roadgraph.js';
import { KERB, PARK_W } from '../shared/roadclasses.js';
import { makeRoadAtlas, makeRailTexture, makeLampGeometry, makeGlowTexture } from './assets.js';
import { SurfaceSet, railMaterial, patchSurface, patchVertexSrgb, patchRoadDetail, patchMarks, patchNearer, setSurfaceDetail, SURF_NIGHT, SURF_LIT } from './surfaces.js';
import { Vegetation, SNOW_LINE } from './vegetation.js';
import { OFFLINE, absPath, loadEmbeddedPack, getPack } from '../offline.js';
import { hdrGlow } from '../env/glow.js';
import { patchWet } from '../env/wet.js';
import { tunnelMaterial, patchTunnelLight } from './tunnelmat.js';
import { jetsMaterial, jetsMesh } from './fountains.js';
import { WaterFX, waterIn } from './water.js';
import { deicheLaden, deicheNahe } from './deiche.js';
import { flughafenLaden, flughafenNahe } from './flughafen.js';
import { seekarteLaden, terminalsNahe } from './seewege.js';

/* global __WORKER_SOURCE__ */

const DEFAULT_TILEJSON = 'https://tiles.openfreemap.org/planet';
const DEFAULT_DEM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';

function bufGeo(d, opts = {}) {
  if (!d) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(d.position, 3));
  if (d.normal) g.setAttribute('normal', new THREE.BufferAttribute(d.normal, d.normal.length / (d.position.length / 3), true));
  if (d.uv) g.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2));
  if (d.color && !opts.noColor) g.setAttribute('color', new THREE.BufferAttribute(d.color, 4, true));
  if (d.flow) g.setAttribute('flow', new THREE.BufferAttribute(d.flow, 4, true));   // Wasser: Strömung
  g.setIndex(new THREE.BufferAttribute(d.index, 1));
  return g;
}

// Netz einer Kachel: je Block (worker/blocks.js) ein Teilnetz auf gemeinsamen Puffern, gezeichnet wird nur, was im Blickfeld liegt
function addNet(group, d, mat, set) {
  const base = bufGeo(d), P = d.parts, out = [];
  for (let i = 0; i < P.length; i += 6) {
    let q = base; if (i) { q = new THREE.BufferGeometry(); for (const k in base.attributes) q.setAttribute(k, base.attributes[k]); q.setIndex(base.index); }
    q.setDrawRange(P[i], P[i + 1]); q.boundingSphere = new THREE.Sphere(new THREE.Vector3(P[i + 2], P[i + 3], P[i + 4]), P[i + 5]);
    const m = new THREE.Mesh(q, mat); Object.assign(m, set); group.add(m); out.push(m);
  }
  return out;
}

class CellGrid {
  constructor(cell) { this.cell = cell; this.map = new Map(); }
  add(x0, z0, x1, z1, item) {
    const c = this.cell;
    for (let z = Math.floor(z0 / c); z <= Math.floor(z1 / c); z++)
      for (let x = Math.floor(x0 / c); x <= Math.floor(x1 / c); x++) {
        const k = x * 100000 + z; let a = this.map.get(k); if (!a) this.map.set(k, a = []); a.push(item);
      }
  }
  get(x, z) { return this.map.get(Math.floor(x / this.cell) * 100000 + Math.floor(z / this.cell)); }
}

const _OFFS = [0, 0, -8, 0, 8, 0, 0, -8, 0, 8];
const NET_R = 1150, NET_KEEP = 1650;   // so weit um einen entfernten Mitspieler wird das Netz geladen bzw. behalten (m)

// Bordstein neben der Fahrbahn: Höhe über der Straße, o Meter neben dem Rand, d Meter entlang der Kante (−1: kein Gehweg).
// Auf Parkstreifen beginnt der Gehweg erst dahinter; die Kante ist auf 35 cm verschliffen, damit das Auto weich hinauffährt.
function kerbUp(e, side, o, d) {
  const r = side > 0 ? 1 : 0, w = e.sw ? e.sw[r] : 0, k = e.swk && e.swk[r];
  if (o > w || !w) return -1;
  if (k && k.length > 3) { let i = 2; while (i < k.length - 2 && k[i] < d) i += 2; const t = Math.max(0, Math.min(1, (d - k[i - 2]) / (k[i] - k[i - 2] || 1))); if (o > k[i - 1] + (k[i + 1] - k[i - 1]) * t) return -1; }
  if (e.bays) for (let q = 0; q < e.bays.length; q += 3) if (e.bays[q] === side && d > e.bays[q + 1] + 0.8 && d < e.bays[q + 2] - 0.8) { o -= PARK_W; break; }
  return KERB * Math.max(0, Math.min(1, o / 0.35));
}

export class World {
  constructor(renderer, scene, settings) {
    this.renderer = renderer;
    this.scene = scene;
    this.settings = settings;
    this.root = new THREE.Group();
    this.root.name = 'world';
    scene.add(this.root);
    this.tiles = new Map();
    this.graph = new RoadGraph();
    this.net = new Map();       // Nur-Netz-Kacheln: Straßen und Gleise ohne Grafik (siehe _planNet)
    this.foci = [];             // Mitspieler, um die herum dieser Rechner den Verkehr rechnet: [{ x, z }]
    this.wantNet = null; this.netOpen = -1;   // netOpen: so viele Netz-Kacheln fehlen noch (−1 = noch nicht geplant)
    this.s = 1; this.band = 0;
    this.origin = { x: 0, z: 0 };
    this.workers = [];
    this.pending = new Map(); this.fluege = new Map();
    this.ready = [];
    this.reqId = 1;
    this.generation = 0;
    this.status = '';
    this.night = 0;
    this.listeners = { tileAdded: [], tileRemoved: [], netAdded: [], netRemoved: [] };
    this._makeMaterials();
    this.veg = new Vegetation(this);
  }

  on(ev, fn) { this.listeners[ev].push(fn); }

  _makeMaterials() {
    const r = this.renderer;
    this.roadTex = makeRoadAtlas(r);
    this.railTex = makeRailTexture(r);
    // Fassaden, Dächer, Beläge: Texturfelder für alles; die Worker malen, was die Häuser ringsum brauchen (schwache Rechner: klein, ohne Relief)
    this.paintJobs = [];
    this.surf = new SurfaceSet(r, this.settings.lite ? 0 : 1, (job) => { if (this.workers.length) this._paint(job); else this.paintJobs.push(job); });
    const std = (o) => new THREE.MeshStandardMaterial(o);
    this.mats = {
      // Fahrbahn, Gleise und Markierungen liegen dicht übereinander: jede Lage etwas näher am Auge
      road: patchNearer(patchTunnelLight(patchWet(patchRoadDetail(std({ map: this.roadTex, vertexColors: true, roughness: 0.92, metalness: 0 }), this.surf), 'road')), 0.001),
      tunnel: tunnelMaterial(this.surf),
      marks: patchNearer(patchTunnelLight(patchWet(patchMarks(patchVertexSrgb(std({ vertexColors: true, roughness: 0.55, metalness: 0 })), this.surf), 'marks')), 0.002),
      rail: patchNearer(patchWet(patchVertexSrgb(std({ map: this.railTex, vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide })), 'struct'), 0.0015),
      struct: patchWet(patchSurface(std({ vertexColors: true, roughness: 0.88, metalness: 0, side: THREE.DoubleSide }), this.surf, 'struct'), 'struct'),
      // Scheiben von Hallen, Bahnsteigdächern und Wartehäuschen (Deckkraft im Alphawert der Farbe)
      glass: patchVertexSrgb(std({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.2, metalness: 0, envMapIntensity: 0.7 })),
      lights: hdrGlow(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })),
      building: patchWet(patchSurface(std({ vertexColors: true, roughness: 0.86, metalness: 0 }), this.surf, 'building'), 'facade'),
      pave: patchWet(patchSurface(std({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }), this.surf, 'building'), 'struct'),
      flug: patchNearer(patchWet(patchSurface(std({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }), this.surf, 'building', true), 'struct'), 0.0008),   // Bahnen, Rollwege, Vorfelder
      rails: railMaterial(),   // Balkongeländer, Feuertreppen, Gitter
      lamp: std({ vertexColors: true, roughness: 0.6, metalness: 0.4 }),
      under: new THREE.MeshLambertMaterial({ color: 0x3a2f25 }),
      jets: jetsMaterial(),
      glow: hdrGlow(new THREE.PointsMaterial({ size: 9, map: makeGlowTexture(), color: new THREE.Color(1.0, 0.78, 0.48), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false }), 0.45),
    };
    this.sea = new WaterFX(r); this.mats.sea = this.sea.material(null, 1, 2, this.settings.lite);   // Gewässer ferner Kacheln; nahe haben je Kachel ein eigenes Material
    this.setDetail(this.surf.level);
    this.lampGeo = makeLampGeometry();
  }

  // Oberflächen: 0 einfach (schwache Rechner) · 1 mit Relief · 2 dazu Fenstertiefe und Räume hinter dem Glas · 3 doppelt so feine Fassaden
  setDetail(level) { this.relief = level > 0; this.surf.setLevel(level); for (const k of ['road', 'marks', 'struct', 'building', 'pave', 'flug']) setSurfaceDetail(this.mats[k], level); }
  _paint(job) { this.workers[this.paintNext = ((this.paintNext || 0) + 1) % this.workers.length].postMessage(job); }

  async init(params = {}) {
    let tileUrl = params.tiles, demUrl = params.dem || DEFAULT_DEM, tileBounds = null, demBounds = null, pack = null;
    if (OFFLINE) {
      tileBounds = OFFLINE.tiles; demBounds = OFFLINE.dem;
      if (OFFLINE.pack) {   // Einzeldatei: Daten stecken in der Seite selbst
        await loadEmbeddedPack();
        pack = getPack();
        tileUrl = demUrl = 'paket';
      } else { tileUrl = absPath(OFFLINE.tiles.url); demUrl = absPath(OFFLINE.dem.url); }
    }
    if (!tileUrl) {
      const res = await fetch(params.tilejson || DEFAULT_TILEJSON);
      if (!res.ok) throw new Error('Kartenserver nicht erreichbar (HTTP ' + res.status + ')');
      const tj = await res.json();
      tileUrl = tj.tiles[0];
    }
    this.tileUrl = tileUrl;
    const src = typeof __WORKER_SOURCE__ !== 'undefined' ? __WORKER_SOURCE__ : null;
    if (!src) throw new Error('Worker-Code fehlt (bitte mit "npm run build" bauen)');
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    // Für weitere Worker (Navi) aufheben
    this.workerUrl = url;
    this.workerInit = { type: 'init', tileUrl, demUrl, tileBounds, demBounds, pack: pack && pack.blob, packIndex: pack && pack.index };
    const n = Math.max(2, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
    for (let i = 0; i < n; i++) {
      const w = new Worker(url);
      w.busy = 0;
      w.onmessage = (ev) => this._onWorker(w, ev.data);
      w.onerror = (e) => console.error('Worker-Fehler', e);
      w.postMessage(this.workerInit);
      this.workers.push(w);
    }
    for (const j of this.paintJobs.splice(0)) this._paint(j);
    await Promise.all([deicheLaden(), flughafenLaden(), seekarteLaden()]);   // vor der ersten Kachel
  }

  _onWorker(w, m) {
    if (m.type === 'ready') return;
    if (m.type === 'painted') { this.surf.take(m); return; }
    if (m.type === 'flughafen') { const f = this.fluege.get(m.id); this.fluege.delete(m.id); w.busy--; if (f) f(m.r); return; }
    const p = this.pending.get(m.id);
    if (!p) return;
    this.pending.delete(m.id);
    w.busy--;
    if (p.net) {
      const n = this.net.get(p.key); if (!n || n.reqId !== m.id) return;
      if (m.type === 'built') this.ready.push({ tile: n, data: m.result }); else if (m.type === 'error') { n.state = 'error'; n.retryAt = performance.now() + 8000; } else this.net.delete(p.key);
      return;
    }
    const tile = this.tiles.get(p.key);
    if (!tile || tile.reqId !== m.id) { if (m.result && m.result.ground && m.result.ground.close) m.result.ground.close(); return; }
    if (m.type === 'built') { this.ready.push({ tile, data: m.result }); }
    else if (m.type === 'error') { tile.state = 'error'; tile.retryAt = performance.now() + (tile.far ? 20000 : 4000); tile.error = m.error; console.warn('Kachel-Fehler', p.key, m.error); }
    else if (m.type === 'cancelled') { this.tiles.delete(p.key); }
  }

  // Flughafen vom Worker rechnen lassen: Höhen der Bahnen, mit wege auch die Rollwege der Linienflugzeuge (src/worker/rollwege.js)
  flughafen(F, wege) { const w = this.workers.reduce((a, b) => b.busy < a.busy ? b : a), id = this.reqId++; w.busy++; return new Promise((ok) => { this.fluege.set(id, ok); w.postMessage({ type: 'flughafen', id, F, s: this.s, wege }); }); }

  // Neue Region: alles verwerfen, Maßstab und Ursprung neu setzen. band: Maßstab eines Mitspielers übernehmen (siehe shared/geo.js)
  reset(lon, lat, band = bandOf(lat)) {
    // Schneegrenze nach geografischer Breite (Alpen ≈ 2200 m, Skandinavien ≈ 1500 m, Tropen ≈ 4800 m)
    SNOW_LINE.value = Math.max(700, Math.min(4800, 4800 - 55 * Math.abs(lat)));
    this.wantNet = null; this.foci = []; this.netOpen = -1;
    for (const t of [...this.tiles.values()]) this._unload(t);
    for (const n of [...this.net.values()]) this._dropNet(n);
    this.tiles.clear();
    for (const [id, p] of this.pending) { p.worker.postMessage({ type: 'cancel', id }); }
    this._plan = null;
    this.ready.length = 0;
    this.generation++;
    this.band = band; this.s = bandScale(band);
    const m = lonLatToMerc(lon, lat);
    this.origin = { x: Math.round(m.x * this.s), z: Math.round(m.y * this.s) };
    this.root.position.set(0, 0, 0);
    this.veg.reset(); this.veg.setOrigin(this.origin); this.sea.setOrigin(this.origin);
  }

  fromLonLat(lon, lat) { const m = lonLatToMerc(lon, lat); return { x: m.x * this.s, z: m.y * this.s }; }
  toLonLat(x, z) { return mercToLonLat(x / this.s, z / this.s); }
  get tileW() { return TILE_M * this.s; }

  // Darstellungs-Ursprung verschieben (Gleitkommagenauigkeit)
  rebase(x, z) {
    this.origin = { x: Math.round(x), z: Math.round(z) };
    for (const t of this.tiles.values()) if (t.group) t.group.position.set(t.ox - this.origin.x, 0, t.oz - this.origin.z);
    this.veg.setOrigin(this.origin); this.sea.setOrigin(this.origin);
  }

  tileKey(tx, ty) { return tx + '/' + ty; }

  update(focus, vel) {
    const TW = this.tileW;
    const R = this.settings.radius;
    // Detail-Ring: Kacheln bis hierher komplett (Straßen, Bäume, Laternen …); weiter außen nur Gelände und große Gebäude
    const Rn = Math.max(1, Math.min(R, this.settings.quality.nearTiles || 2));
    const ctx = Math.floor(focus.x / TW), cty = Math.floor(focus.z / TW);
    const nowT = performance.now();
    const P = this._plan;
    const replan = !P || P.ctx !== ctx || P.cty !== cty || P.R !== R || P.Rn !== Rn || nowT - P.t > 250 || this.ready.length === 0 && nowT - P.t > 120;
    if (replan) {
      this._plan = this._planTiles(focus, vel, ctx, cty, R, Rn, TW, nowT);
      // Kleinteile weit entfernter Blöcke ausblenden
      const D = this.settings.detailR || 520;
      for (const t of this.tiles.values()) if (t.detail) for (const m of t.detail) { const b = m.geometry.boundingSphere; m.visible = Math.hypot(t.ox + b.center.x - focus.x, t.oz + b.center.z - focus.z) - b.radius < D; }
    }
    this._integrateReady(ctx, cty); this.surf.update(false);
  }

  _planTiles(focus, vel, ctx, cty, R, Rn, TW, nowT) {
    const want = new Map();
    const add = (tx, ty, pri, near = false) => {
      const k = this.tileKey(tx, ty); const o = want.get(k);
      const far = !near && Math.max(Math.abs(tx - ctx), Math.abs(ty - cty)) > Rn;
      if (!o || o.pri > pri) want.set(k, { tx, ty, pri, far: o ? (o.far && far) : far });
      else if (!far) o.far = false;
    };
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const cx = (ctx + dx + 0.5) * TW, cz = (cty + dy + 0.5) * TW;
      add(ctx + dx, cty + dy, Math.hypot(cx - focus.x, cz - focus.z));
    }
    // Vorausschau in Fahrtrichtung
    if (vel) {
      const sp = Math.hypot(vel.x, vel.z);
      if (sp > 15) {
        for (const tAhead of [6, 12]) {
          const ax = focus.x + vel.x * tAhead, az = focus.z + vel.z * tAhead;
          const atx = Math.floor(ax / TW), aty = Math.floor(az / TW);
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            if (Math.abs(atx + dx - ctx) > R + 1 || Math.abs(aty + dy - cty) > R + 1) continue;
            add(atx + dx, aty + dy, Math.hypot((atx + dx + 0.5) * TW - focus.x, (aty + dy + 0.5) * TW - focus.z) * 0.7);
          }
        }
      }
    }
    // Fahrweg voraus (Navi-Route bzw. Fahrtrichtung): diese Kacheln voll und vor allen anderen bauen, auch außerhalb des Detail-Rings
    if (this.path) for (let i = 0; i < this.path.length; i++) add(Math.floor(this.path[i].x / TW), Math.floor(this.path[i].z / TW), TW * 0.2 + i, true);
    // Entladen; Detail-Kacheln, die weit hinter den Detail-Ring gerutscht sind, werden zu Fern-Kacheln zurückgestuft
    for (const t of [...this.tiles.values()]) {
      const ring = Math.max(Math.abs(t.x - ctx), Math.abs(t.y - cty));
      if (ring > R + 2 && !want.has(t.key)) {
        if (t.state === 'loading') { this._cancel(t); }
        this._unload(t);
        this.tiles.delete(t.key);
      } else if (t.state === 'ready' && !t.far && ring > Rn + 2) {
        const w = want.get(t.key);
        if (w && w.far) this._strip(t);   // nur wenn als Fern-Kachel gebraucht; außerhalb der Sichtweite wartet sie aufs Entladen
      }
    }
    // Anfordern
    const list = [...want.values()].filter(w => {
      const t = this.tiles.get(this.tileKey(w.tx, w.ty));
      if (!t) return true;
      if (t.state === 'error') return nowT > t.retryAt;
      if (t.state !== 'ready') return false;
      return w.far ? !!t.stale : t.far;   // Fern → Detail (Annäherung) bzw. zurückgestufte Kachel neu als Fern-Kachel
    }).sort((a, b) => a.pri - b.pri);
    const maxInFlight = this.workers.length * 2;
    // solange nahe Kacheln fehlen, höchstens zwei Fern-Kacheln gleichzeitig: sie dürfen den Fahrweg nicht aufhalten
    const urgent = list.some(w => !w.far); let farBusy = 0; for (const p of this.pending.values()) { const t = !p.net && this.tiles.get(p.key); if (t && t.far) farBusy++; }
    for (const w of list) {
      if (this.pending.size >= maxInFlight) break;
      if (urgent && w.far && farBusy++ >= 2) continue;
      this._request(w.tx, w.ty, w.far);
    }
    if (this.foci.length || this.net.size) this._planNet(maxInFlight, nowT);
    return { ctx, cty, R, Rn, want, t: nowT };
  }

  // Straßen- und Gleisnetz ohne Grafik rund um entfernte Mitspieler: Dort rechnet der Gastgeber Verkehr und Züge mit (battle/shared.js)
  _planNet(maxInFlight, nowT) {
    const TW = this.tileW, need = new Map(), keep = new Map();
    for (const f of this.foci) for (const [R, M] of [[NET_R, need], [NET_KEEP, keep]]) {
      for (let ty = Math.floor((f.z - R) / TW); ty <= Math.floor((f.z + R) / TW); ty++) for (let tx = Math.floor((f.x - R) / TW); tx <= Math.floor((f.x + R) / TW); tx++) {
        const k = this.tileKey(tx, ty), d = Math.hypot((tx + 0.5) * TW - f.x, (ty + 0.5) * TW - f.z), o = M.get(k); if (!o || o.d > d) M.set(k, { k, tx, ty, d });
      }
    }
    this.wantNet = keep;
    for (const n of [...this.net.values()]) if (!keep.has(n.key)) this._dropNet(n);
    let busy = 0, open = 0; for (const p of this.pending.values()) if (p.net) busy++;
    for (const w of [...need.values()].sort((a, b) => a.d - b.d)) {
      if (this.hasNet(w.k)) continue; open++; const t = this.tiles.get(w.k), n = this.net.get(w.k);
      if (busy >= 2 || this.pending.size >= maxInFlight || (t && !t.far && t.state === 'loading') || (n && (n.state !== 'error' || nowT < n.retryAt))) continue;
      this._requestNet(w.tx, w.ty); busy++;
    }
    this.netOpen = open;
  }
  hasNet(key) { const t = this.tiles.get(key), n = this.net.get(key); return !!(t && t.state === 'ready' && t.edges) || !!(n && n.edges); }
  // Alle Kacheln mit befahrbarem Netz
  *roadTiles() { for (const t of this.tiles.values()) if (t.state === 'ready' && t.edges) yield t; for (const n of this.net.values()) if (n.edges) yield n; }

  _requestNet(tx, ty) {
    const key = this.tileKey(tx, ty), id = this.reqId++, TW = this.tileW; let w = this.workers[0];
    for (const x of this.workers) if (x.busy < w.busy) w = x;
    w.busy++; this.pending.set(id, { key, worker: w, net: true });
    this.net.set(key, { key, x: tx, y: ty, net: true, state: 'loading', reqId: id, ox: tx * TW, oz: ty * TW, size: TW, edges: null, transit: null });
    w.postMessage({ type: 'build', id, x: tx, y: ty, s: this.s, dikes: deicheNahe(tx, ty, this.s), flug: flughafenNahe(tx, ty), opts: { net: true, terrainN: 48, transit: this.settings.transit !== false } });
  }
  _integrateNet(n, d) {
    if (this.hasNet(n.key)) { this.net.delete(n.key); return; }
    n.lht = d.lht; n.biome = d.biome; n.state = 'ready'; n.edges = this.graph.addTile(n, d.edges, n.ox, n.oz); n.transit = d.transit || null;
    for (const fn of this.listeners.netAdded) fn(n);
  }
  _dropNet(n) {
    if (n.edges) { for (const fn of this.listeners.netRemoved) fn(n); this.graph.removeTile(n); n.edges = null; }
    for (const [id, p] of this.pending) if (p.net && p.key === n.key) p.worker.postMessage({ type: 'cancel', id });
    this.net.delete(n.key);
  }
  // Volle Kachel über einer Nur-Netz-Kachel: Kanten übernehmen, damit die Fahrzeuge darauf weiterfahren. Ergebnis: Kantenliste oder null
  _adoptNet(tile, data) {
    const n = this.net.get(tile.key); if (!n) return null;
    if (!n.edges || n.edges.some(e => !data[e.dataIndex] || data[e.dataIndex].keyA !== e.keyA || data[e.dataIndex].keyB !== e.keyB)) { this._dropNet(n); return null; }
    this.net.delete(tile.key); for (const e of n.edges) { e.fill(data[e.dataIndex], tile.ox, tile.oz); e.tile = tile; } tile.heirOf = n; this.graph.rev++; return n.edges;
  }
  // Kanten einer Kachel abgeben, die entladen wird: Braucht ein Mitspieler sie noch, bleibt das Netz als Nur-Netz-Kachel stehen (t.heir)
  _dropEdges(t) {
    if (!t.edges) return; t.heir = null;
    if (this.wantNet && this.wantNet.has(t.key) && !this.net.has(t.key)) {
      const n = t.heir = { key: t.key, x: t.x, y: t.y, net: true, state: 'ready', reqId: 0, ox: t.ox, oz: t.oz, size: t.size, lht: t.lht, biome: t.biome, edges: t.edges, transit: t.transit };
      for (const e of t.edges) e.tile = n; this.net.set(t.key, n); this.graph.rev++;
    }
    for (const fn of this.listeners.tileRemoved) fn(t);
    if (!t.heir) this.graph.removeTile(t); t.edges = null;
  }

  // Fertige Kacheln einbauen (Zeitbudget)
  _integrateReady(ctx, cty) {
    const t0 = performance.now();
    this.ready.sort((a, b) => Math.hypot(a.tile.x - ctx, a.tile.y - cty) - Math.hypot(b.tile.x - ctx, b.tile.y - cty));
    while (this.ready.length && performance.now() - t0 < 7) {
      const r = this.ready.shift();
      if (r.tile.net) { if (this.net.get(r.tile.key) === r.tile) this._integrateNet(r.tile, r.data); continue; }
      if (this.tiles.get(r.tile.key) !== r.tile) continue;
      this._integrate(r.tile, r.data);
    }
    let loaded = 0, total = 0;
    const want = this._plan && this._plan.want;
    if (want) for (const w of want.values()) { if (w.far) continue; total++; const t = this.tiles.get(this.tileKey(w.tx, w.ty)); if (t && t.state === 'ready' && !t.far) loaded++; }
    this.progress = { loaded, total };
  }

  _request(tx, ty, far = false) {
    const key = this.tileKey(tx, ty);
    const id = this.reqId++;
    let w = this.workers[0];
    for (const x of this.workers) if (x.busy < w.busy) w = x;
    w.busy++;
    const old = this.tiles.get(key);
    // Vorhandene, fertige Kachel (andere Detailstufe): sie bleibt sichtbar, bis die neue fertig ist (kein Loch)
    const tile = old && old.state === 'ready' ? { key, x: tx, y: ty, replaces: old } : (old || { key, x: tx, y: ty });
    tile.state = 'loading'; tile.reqId = id; tile.far = far;
    this.tiles.set(key, tile);
    this.pending.set(id, { key, worker: w });
    const q = this.settings.quality;
    const opts = far
      ? { far: true, terrainN: q.farTerrainN || 28, texSize: q.farTexSize || 512, farMinArea: q.farMinArea || 140 }
      : { terrainN: q.terrainN, texSize: q.texSize, trees: q.trees, maxTrees: q.maxTrees, transit: this.settings.transit !== false, detail: !this.settings.lite };
    w.postMessage({ type: 'build', id, x: tx, y: ty, s: this.s, dikes: deicheNahe(tx, ty, this.s, !far), flug: flughafenNahe(tx, ty), hafen: far ? null : terminalsNahe(tx, ty), opts });
  }

  // Detail-Kachel zurückstufen: Bäume, Straßengraph und Hilfsdaten sofort freigeben; das Bild bleibt, bis die Fern-Kachel da ist
  _strip(t) {
    this._dropEdges(t);
    this.veg.removeTile(t);
    t.segGrid = new CellGrid(24); t.bGrid = new CellGrid(20);
    t.lots = t.parked = t.tueren = t.signs = t.walks = t.fuel = t.cams = t.air = t.stege = null;
    t.far = true; t.stale = true;
  }

  _cancel(t) {
    for (const [id, p] of this.pending) if (p.key === t.key && !p.net) { p.worker.postMessage({ type: 'cancel', id }); }
  }

  isReadyAround(x, z, r = 1) {
    const TW = this.tileW;
    const tx = Math.floor(x / TW), ty = Math.floor(z / TW);
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const t = this.tiles.get(this.tileKey(tx + dx, ty + dy));
      if (!t || t.state !== 'ready' || t.far) return false;
    }
    return true;
  }

  // Alte Detailstufe einer Kachel entfernen (unmittelbar vor dem Einbau der neuen)
  _dropReplaced(tile) {
    const o = tile.replaces;
    if (!o) return;
    tile.replaces = null;
    this._unload(o);
  }

  // Fern-Kachel: grobes Gelände mit Bodentextur und größere Gebäude, ohne Schatten, Straßen, Bäume und Graph
  _integrateFar(tile, d) {
    this._dropReplaced(tile);
    const g = new THREE.Group();
    tile.ox = tile.x * this.tileW; tile.oz = tile.y * this.tileW;
    g.position.set(tile.ox - this.origin.x, 0, tile.oz - this.origin.z);
    g.name = 'tile-far ' + tile.key;
    const tex = new THREE.Texture(d.ground);
    tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    const tmat = new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0, side: THREE.DoubleSide });
    this.veg.patchTerrain(tmat);
    addNet(g, d.terrain, tmat, { name: 'terrain' }); if (d.water) addNet(g, d.water, this.mats.sea, { name: 'water' });
    tile.groundTex = tex; tile.groundMat = tmat;
    if (d.buildings) addNet(g, d.buildings, this.mats.building, { name: 'far-bld' });
    this._addHalls(g, d.halls, false);
    this.root.add(g);
    tile.group = g;
    tile.heights = d.heights; tile.N = d.N; tile.cs = d.cs; tile.size = d.size;
    tile.lht = d.lht; tile.urban = d.urban; tile.biome = d.biome; tile.pegel = d.pegel; tile.stege = d.stege || null;
    tile.places = []; tile.names = [];
    tile.edges = null; tile.segGrid = new CellGrid(24); tile.bGrid = new CellGrid(20);
    tile.far = true; tile.stale = false;
    tile.state = 'ready';
  }

  // Bahnhofshallen, Glasdächer
  _addHalls(g, h, shadows) {
    if (!h) return;
    if (h.struct) addNet(g, h.struct, this.mats.struct, { name: 'halls', cast: true, castShadow: shadows, receiveShadow: shadows });
    if (h.glass) addNet(g, h.glass, this.mats.glass, { name: 'glass', renderOrder: 4 });
  }

  _integrate(tile, d) {
    tile.surfs = d.surfs; this.surf.use(d.surfs, 1);   // Texturen für die Häuser dieser Kachel malen lassen
    if (d.far) { this._integrateFar(tile, d); return; }
    this._dropReplaced(tile);
    const g = new THREE.Group();
    tile.ox = tile.x * this.tileW; tile.oz = tile.y * this.tileW;
    g.position.set(tile.ox - this.origin.x, 0, tile.oz - this.origin.z);
    g.name = 'tile ' + tile.key;
    const q = this.settings.quality;
    // Gelände
    const tex = new THREE.Texture(d.ground);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    const tmat = new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0, side: THREE.DoubleSide });
    this.veg.patchTerrain(tmat);
    addNet(g, d.terrain, tmat, { name: 'terrain', receiveShadow: true });
    if (d.under) addNet(g, d.under, this.mats.under, { name: 'under', renderOrder: 3 });   // Erdreich hinter Lücken im Boden
    if (d.water) { tile.chart = d.chart; tile.seaTex = this.sea.chartTexture(d.chart); tile.seaMat = this.sea.material(tile.seaTex, d.size, d.chart.n, !this.relief); addNet(g, d.water, tile.seaMat, { name: 'water', receiveShadow: true, renderOrder: -5 }); }
    tile.groundTex = tex; tile.groundMat = tmat;
    if (d.road) addNet(g, d.road, this.mats.road, { receiveShadow: true, renderOrder: 1 });
    if (d.marks) addNet(g, d.marks, this.mats.marks, { name: 'marks', receiveShadow: true, renderOrder: 2 });
    if (d.struct) addNet(g, d.struct, this.mats.struct, { cast: true, castShadow: q.shadows, receiveShadow: true });
    if (d.tun) addNet(g, d.tun, this.mats.tunnel, { name: 'tunnel', cast: true, castShadow: q.shadows, receiveShadow: true });
    if (d.lights) addNet(g, d.lights, this.mats.lights);
    if (d.pave) addNet(g, d.pave, this.mats.pave, { name: 'pave', receiveShadow: true });
    if (d.flugfeld) addNet(g, d.flugfeld, this.mats.flug, { name: 'flugfeld', receiveShadow: true, renderOrder: 1 }); tile.air = d.air || null;   // Flughafen: Bahnen und Vorfelder; Standplätze, Rollwege, Lampen (air/air.js)
    tile.walks = d.walks; tile.tueren = d.tueren; tile.parked = d.parked; tile.parkIdx = d.parkIdx; tile.signs = d.signs; tile.land = d.land; tile.fuel = d.fuel; tile.cams = d.cams;   // Wegenetz der Fußgänger, geparkte Autos, Schilder
    tile.banks = d.banks; tile.bankIdx = d.bankIdx; tile.bankN = d.bankN;   // hohe Straßendämme und Bahndämme (die ersten bankN massiv, danach Brückendecks)
    tile.cuts = d.cuts; tile.cutIdx = d.cutIdx;   // Einschnitte vor Tunneln und unter Brücken (Boden und Böschungen)
    tile.lots = d.lots; tile.lotIdx = d.lotIdx;   // befahrbare Plätze (Parkplätze, Tankstellen, Busbahnhöfe)
    // Gleise, Bahnsteige, Haltestellen
    const tr = d.transit;
    if (tr) {
      if (tr.track) addNet(g, tr.track, this.mats.rail, { name: 'track', receiveShadow: true, renderOrder: 1 });
      if (tr.struct) addNet(g, tr.struct, this.mats.struct, { name: 'transit', cast: !this.settings.lite, castShadow: q.shadows && !this.settings.lite, receiveShadow: true });
    }
    this._addHalls(g, d.halls, q.shadows);
    if (d.jets && !this.settings.lite) g.add(jetsMesh(d.jets, this.mats.jets));
    if (d.buildings) addNet(g, d.buildings, this.mats.building, { cast: true, castShadow: q.shadows, receiveShadow: true });
    // Kleinteile der Häuser (Kamine, Gauben, Dachrinnen …): nur in der Nähe zeichnen
    tile.detail = d.bldDetail ? addNet(g, d.bldDetail, this.mats.building, { name: 'bld-detail', cast: true, castShadow: q.shadows, receiveShadow: true }) : null;
    if (d.bldRails) (tile.detail || (tile.detail = [])).push(...addNet(g, d.bldRails, this.mats.rails, { name: 'bld-rails', receiveShadow: true, renderOrder: 3 }));
    // Fahrdraht, Geländer, Ausleger: ebenfalls nur in der Nähe
    if (tr && tr.detail) (tile.detail || (tile.detail = [])).push(...addNet(g, tr.detail, this.mats.struct, { name: 'rail-detail' }));
    // Laternen
    if (d.lamps && d.lamps.length) {
      const n = d.lamps.length / 4;
      const im = new THREE.InstancedMesh(this.lampGeo, this.mats.lamp, n);
      const glowPos = new Float32Array(n * 3);
      const m4 = new THREE.Matrix4(), qu = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), ps = new THREE.Vector3(), ax = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < n; i++) {
        const x = d.lamps[i * 4], y = d.lamps[i * 4 + 1], z = d.lamps[i * 4 + 2], rot = d.lamps[i * 4 + 3];
        ps.set(x, y, z); qu.setFromAxisAngle(ax, rot); m4.compose(ps, qu, sc); im.setMatrixAt(i, m4);
        // Kopf liegt bei (0, 7.35, -1.45) lokal
        glowPos[i * 3] = x - Math.sin(rot) * 1.45; glowPos[i * 3 + 1] = y + 7.2; glowPos[i * 3 + 2] = z - Math.cos(rot) * 1.45;
      }
      im.computeBoundingSphere();
      im.castShadow = false;
      g.add(im);
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(glowPos, 3)); pg.computeBoundingSphere();
      const pts = new THREE.Points(pg, this.mats.glow); pts.renderOrder = 5; pts.name = 'glow';
      g.add(pts);
      tile.glowPos = glowPos;
    }
    this.root.add(g);
    tile.group = g;
    tile.heights = d.heights; tile.N = d.N; tile.cs = d.cs; tile.size = d.size;
    tile.lht = d.lht; tile.urban = d.urban; tile.biome = d.biome;
    tile.places = d.places; tile.names = d.names;
    // Bäume, Büsche, Gras (braucht die Geländehöhen der Kachel)
    this.veg.addTile(tile, d, g);
    tile.far = false; tile.stale = false;
    tile.state = 'ready';
    // Straßengraph + Segment-Index (lokal)
    tile.edges = this._adoptNet(tile, d.edges) || this.graph.addTile(tile, d.edges, tile.ox, tile.oz);
    tile.transit = tr || null;   // Gleise/Haltestellen für Züge und Busse (siehe transit/transit.js)
    tile.segGrid = new CellGrid(24);
    for (const e of tile.edges) {
      const hw = e.width / 2 + Math.max(2, e.sw ? Math.max(e.sw[0], e.sw[1]) + 0.5 : 0, e.xl || e.xr ? 6.5 : 0);
      for (let i = 0; i < e.n - 1; i++) {
        const ax = e.pts[i * 3] - tile.ox, az = e.pts[i * 3 + 2] - tile.oz, bx = e.pts[i * 3 + 3] - tile.ox, bz = e.pts[i * 3 + 5] - tile.oz;
        tile.segGrid.add(Math.min(ax, bx) - hw, Math.min(az, bz) - hw, Math.max(ax, bx) + hw, Math.max(az, bz) + hw, { e, i });
      }
    }
    // Kreuzungsflächen (für die Fahrbahnhöhe in den Ecken außerhalb der einzelnen Fahrbahnen)
    const byData = new Map(tile.edges.map(e => [e.dataIndex, e]));   // sehr kurze Kanten fehlen in tile.edges: nicht über den Index gehen
    // Kreuzungsflächen: Umriss und Höhen genau wie gezeichnet (Fächer vom Knoten zu den Rändern der Fahrbahnen)
    const JD = d.junctions;
    if (JD) for (let q = 0; q + 6 <= JD.length;) {
      const jx = JD[q], jz = JD[q + 1], h = JD[q + 2], r = JD[q + 3], e = byData.get(JD[q + 4]), m = JD[q + 5];
      const ring = new Float64Array(m * 3);
      for (let k = 0; k < m; k++) { ring[k * 3] = JD[q + 6 + k * 3] + tile.ox; ring[k * 3 + 1] = JD[q + 7 + k * 3]; ring[k * 3 + 2] = JD[q + 8 + k * 3] + tile.oz; }
      q += 6 + m * 3;
      if (!e || m < 3) continue;
      tile.segGrid.add(jx - r, jz - r, jx + r, jz + r, { J: [jx + tile.ox, jz + tile.oz, h, r], e, ring });
    }
    tile.mids = d.mids || null;   // Trennwände zwischen zwei Tunnelröhren: je [ax, az, bx, bz, y]
    // Gebäude-Kollision
    tile.bGrid = new CellGrid(20);
    if (d.coll) {
      const { pts, off, h } = d.coll;
      for (let b = 0; b < off.length; b++) {
        const s0 = off[b], s1 = b + 1 < off.length ? off[b + 1] : pts.length / 2;
        let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
        for (let i = s0; i < s1; i++) { x0 = Math.min(x0, pts[i * 2]); x1 = Math.max(x1, pts[i * 2]); z0 = Math.min(z0, pts[i * 2 + 1]); z1 = Math.max(z1, pts[i * 2 + 1]); }
        if ((x1 - x0) * (z1 - z0) > 250000) continue; // riesige Flächen (Fehlerdaten) ignorieren
        tile.bGrid.add(x0, z0, x1, z1, { s0, s1, pts, y0: h[b * 2], y1: h[b * 2 + 1] });
      }
    }
    this._markPassages(tile);
    for (const fn of this.listeners.tileAdded) fn(tile);
    tile.heirOf = null;
  }

  _unload(t) {
    if (t.replaces) { const o = t.replaces; t.replaces = null; this._unload(o); }
    if (t.group) {
      this.root.remove(t.group);
      t.group.traverse(o => {
        if (o.geometry && o.geometry !== this.lampGeo) o.geometry.dispose();
        if (o.isInstancedMesh) o.dispose();
      });
      t.group = null;
    }
    if (t.groundTex) { t.groundTex.dispose(); if (t.groundTex.image && t.groundTex.image.close) t.groundTex.image.close(); t.groundTex = null; }
    if (t.groundMat) { t.groundMat.dispose(); t.groundMat = null; }
    if (t.surfs) { this.surf.use(t.surfs, -1); t.surfs = null; }
    if (t.seaTex) { t.seaTex.dispose(); t.seaMat.dispose(); t.seaTex = t.seaMat = null; } t.chart = null;
    this._dropEdges(t);
    this.veg.removeTile(t);
    t.state = 'gone';
  }

  tileAt(x, z) {
    const TW = this.tileW;
    const t = this.tiles.get(this.tileKey(Math.floor(x / TW), Math.floor(z / TW)));
    return t && t.state === 'ready' ? t : null;
  }

  terrainAt(x, z) {
    const t = this.tileAt(x, z);
    if (!t) return null;
    return this.heightInTile(t, x - t.ox, z - t.oz);
  }

  heightInTile(t, lx, lz) {
    const { heights, N, cs } = t;
    const V = N + 1;
    let fx = Math.max(0, Math.min(N - 1e-6, lx / cs)), fz = Math.max(0, Math.min(N - 1e-6, lz / cs));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, w = fz - j;
    const a = heights[j * V + i], b = heights[j * V + i + 1], c = heights[(j + 1) * V + i], d = heights[(j + 1) * V + i + 1];
    if (u + w <= 1) return a + (b - a) * u + (c - a) * w;
    return d + (c - d) * (1 - u) + (b - d) * (1 - w);
  }

  // Gewässer unter einem Punkt: { level: Spiegel, depth: Tiefe (auf der Böschung über dem Wasser negativ), dist: Abstand vom Ufer } oder null
  waterAt(x, z, out = {}) { const t = this.tileAt(x, z); return t && t.chart ? waterIn(t, x - t.ox, z - t.oz, out) : null; }
  // Wasserspiegel für Schiffe, auch auf fernen Kacheln (dort nur auf rund 50 m genau): NaN an Land, undefined ohne Kachel
  pegelAt(x, z) {
    const t = this.tileAt(x, z); if (!t) return undefined; const lx = x - t.ox, lz = z - t.oz; if (t.chart) { const w = waterIn(t, lx, lz, this._wp || (this._wp = {})); return w ? w.level : NaN; }
    const P = t.pegel; if (!P) return NaN; const N = t.N, i = Math.max(0, Math.min(N - 1, Math.floor(lx / t.cs))), j = Math.max(0, Math.min(N - 1, Math.floor(lz / t.cs))), k = j * (N + 1) + i, L = P.lev; if (!P.cell[j * N + i]) return NaN; return (L[k] + L[k + 1] + L[k + N + 1] + L[k + N + 2]) / 4;
  }

  // Straßensegmente in der Nähe (inkl. Nachbarkachel am Rand)
  _segsNear(x, z, out) {
    out.length = 0;
    const seen = this._seenT || (this._seenT = []);
    seen.length = 0;
    const OFF = _OFFS;
    for (let k = 0; k < 10; k += 2) {
      const t = this.tileAt(x + OFF[k], z + OFF[k + 1]);
      if (!t || seen.includes(t)) continue; seen.push(t);
      const items = t.segGrid.get(x - t.ox, z - t.oz);
      if (items) for (let q = 0; q < items.length; q++) out.push(items[q]);
    }
    return out;
  }

  // Ist die Karte an dieser Stelle fertig (Kachel mit Straßen)? Solange sie noch lädt, gibt es dort keinen Boden zum Fahren
  loadedAt(x, z) { const t = this.tileAt(x, z); return !!t && !t.far; }

  // Meter entlang des Fahrwegs bis zur ersten noch nicht fertigen Kachel (Infinity: alles fertig)
  clearAhead(x, z) {
    let d = 0, px = x, pz = z;
    for (const p of this.path || []) {
      const l = Math.hypot(p.x - px, p.z - pz), n = Math.max(1, Math.ceil(l / 40));
      for (let i = 1; i <= n; i++) if (!this.loadedAt(px + (p.x - px) * i / n, pz + (p.z - pz) * i / n)) return d + l * (i - 1) / n;
      d += l; px = p.x; pz = p.z;
    }
    return Infinity;
  }

  // Fahrbahnoberfläche/Gelände unter einem Punkt
  // out.bad: Dort kann nichts fahren – 1 im Erdreich, 2 im Straßenkörper (unter einer Straße, die weder Brücke noch Tunnel ist),
  // 3 in einem Damm; out.top: Höhe der Oberfläche darüber
  groundAt(x, z, yRef, out = {}, prefer = null) {
    let th = this.terrainAt(x, z); if (th !== null) { const w = this.waterAt(x, z, this._wa || (this._wa = {})); if (w) th = Math.min(th, w.level - Math.min(w.depth, 1.9)); }   // Böschung, Grund des Gewässers
    out.h = th; out.edge = null; out.lateral = 0; out.known = th !== null; out.seg = -1; out.t = 0; out.terrain = th; out.paved = false; out.bad = 0; out.top = th;
    if (th === null) return out;
    const segs = this._segsNear(x, z, this._tmpSegs || (this._tmpSegs = []));
    let bestH = null, bestE = null, bestLat = 0, bestSeg = -1, bestT = 0;
    const consider = (h, e, lat, seg, t) => {
      // Oberflächen bis knapp über dem Fahrzeug: höchste; sonst die niedrigste
      if (bestH === null) { bestH = h; bestE = e; bestLat = lat; bestSeg = seg; bestT = t; return; }
      const okA = h <= yRef + 1.3, okB = bestH <= yRef + 1.3;
      if ((okA && (!okB || h > bestH)) || (!okA && !okB && h < bestH)) { bestH = h; bestE = e; bestLat = lat; bestSeg = seg; bestT = t; }
    };
    let prefH = null, prefLat = 0, prefSeg = -1, prefT = 0, prefOver = Infinity;
    // Fahrbahn auf Höhe des Fahrzeugs (auch beim Übergang auf eine anschließende Kante, z. B. in einen Tunnel oder auf eine
    // Brücke): hat Vorrang vor Gelände und vor Fahrbahnen anderer Ebenen. Anschlusskanten der bisherigen Fahrbahn bevorzugt.
    const nA = prefer && prefer.nodeA, nB = prefer && prefer.nodeB;
    let lvH = null, lvE = null, lvLat = 0, lvSeg = -1, lvT = 0, lvScore = Infinity, body = Infinity;   // body: Straßenkörper über dem Fahrzeug
    const kin = (e) => e === prefer || (prefer && ((nA && (e.nodeA === nA || e.nodeB === nA)) || (nB && (e.nodeA === nB || e.nodeB === nB))));
    const level = (h, e, lat, seg, t, edgeZone) => {
      const dh = h - yRef;
      const linked = kin(e);
      if (dh > 0.9 || dh < (linked ? -1.4 : -0.9)) return;
      const sc = Math.abs(dh) - (e === prefer ? 0.4 : linked ? 0.3 : 0) + (edgeZone ? 0.25 : 0);
      if (sc < lvScore) { lvScore = sc; lvH = h; lvE = e; lvLat = lat; lvSeg = seg; lvT = t; }
    };
    // Gehweg, Parkstreifen, Mittelinsel: gilt nur, wo keine Fahrbahn liegt
    let swH = null, swE = null, swLat = 0, swSeg = -1, swT = 0;
    const walk = (h, e, lat, seg, t) => { if (Math.abs(h - yRef) < 1.2 && (swH === null || Math.abs(h - yRef) < Math.abs(swH - yRef))) { swH = h; swE = e; swLat = lat; swSeg = seg; swT = t; } };
    for (let q = 0; q < segs.length; q++) {
      const { e, i, J, ring } = segs[q];
      if (J) {
        if (Math.hypot(x - J[0], z - J[1]) > J[3] + 4) continue;
        const jh = junctionHeight(J, ring, x, z, 0);
        if (jh !== null) { consider(jh, e, 0, 0, 0); level(jh, e, 0, 0, 0, false); if (!e.brunnel && jh > yRef + 1.3 && jh < body && jh - th < 7) body = jh; }
        else {
          // knapp neben einer erhöhten Kreuzung: auf ihrer Randhöhe bleiben statt abzustürzen
          const nh = junctionHeight(J, ring, x, z, 2);
          if (nh !== null && nh - th > 1.5) level(nh, e, 0, 0, 0, true);
          else if (e.sw) { const ch = nh !== null ? nh : junctionHeight(J, ring, x, z, 3.4); if (ch !== null) walk(ch + KERB, e, 0, 0, 0); }
        }
        continue;
      }
      const p = e.pts;
      const ax = p[i * 3], az = p[i * 3 + 2], bx = p[i * 3 + 3], bz = p[i * 3 + 5];
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      let t = l2 > 0 ? ((x - ax) * dx + (z - az) * dz) / l2 : 0; const over = (t < 0 ? -t : t > 1 ? t - 1 : 0) * Math.sqrt(l2); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = ax + dx * t - x, qz = az + dz * t - z;
      const dist = Math.hypot(qx, qz);
      const side = (dx * (z - az) - dz * (x - ax)) > 0 ? 1 : -1;   // rechts positiv
      const hw = e.width / 2 + (e.xl || e.xr ? e.extra(side, i, t) : 0);
      // Hinter dem Ende einer Kante übernimmt die Anschlusskante: keine breite runde „Kappe“ über das Ende hinaus
      // (sonst hält sie das Auto am Tunnelmund oder Brückenende auf der alten Höhe fest)
      if (over > 1.5 || (dist > hw + 2.2 && !e.sw)) continue;
      const h = p[i * 3 + 1] + (p[i * 3 + 4] - p[i * 3 + 1]) * t;
      if (e.sw && dist > hw) {
        const up = kerbUp(e, side, dist - hw, e.cum[i] + (e.cum[i + 1] - e.cum[i]) * t);
        if (up >= 0) { walk(h + up, e, dist * side, i, t); continue; }
        if (dist > hw + 2.2) continue;
      }
      if (dist > hw + 0.6) {
        // knapp neben einer erhöhten Fahrbahn (Rampe, Brückenkopf, Kreuzungsecke): auf ihrer Höhe bleiben statt abzustürzen
        if (h - th > 1.5) level(h, e, dist * side, i, t, true);
        continue;
      }
      consider(h, e, dist * side, i, t);
      level(h, e, dist * side, i, t, over > 0.3 || dist > hw);
      if (!e.brunnel && h > yRef + 1.3 && h < body && dist < hw - 0.1 && over < 0.2 && !(e.tro && e.tro[i])) body = h;
      if (e === prefer && dist <= hw + 0.3 && (prefH === null || over < prefOver - 0.01 || (over <= prefOver + 0.01 && Math.abs(h - yRef) < Math.abs(prefH - yRef)))) { prefH = h; prefLat = dist * side; prefSeg = i; prefT = t; prefOver = over; }
    }
    // Hysterese: auf der bisherigen Fahrbahn bleiben (verhindert Springen an Kreuzungen/Überlappungen)
    if (prefH !== null && prefOver < 0.5 && Math.abs(prefH - yRef) < 0.9) { out.h = prefH; out.edge = prefer; out.lateral = prefLat; out.seg = prefSeg; out.t = prefT; return out; }
    if (lvE) { out.h = lvH; out.edge = lvE; out.lateral = lvLat; out.seg = lvSeg; out.t = lvT; return out; }
    if (swE) { out.h = swH; out.edge = swE; out.lateral = swLat; out.seg = swSeg; out.t = swT; return out; }
    // Parkplatz, Tankstelle, Busbahnhof: gezeichneter Belag statt Gelände
    const tl = this.tileAt(x, z), lx = x - tl.ox, lz = z - tl.oz; let lot = tl.lots ? quadHeight(tl.lotIdx, tl.lots, lx, lz, yRef) : null;
    if (lot === null && (lx < 15 || lz < 15 || lx > tl.size - 15 || lz > tl.size - 15)) for (const [a, b] of [[lx < 15 ? -16 : lx > tl.size - 15 ? 16 : 0, 0], [0, lz < 15 ? -16 : lz > tl.size - 15 ? 16 : 0]]) { const t = a || b ? this.tileAt(x + a, z + b) : null; if (t && t !== tl && t.lots && lot === null) lot = quadHeight(t.lotIdx, t.lots, x - t.ox, z - t.oz, yRef); }
    if (lot !== null && lot > th - 0.6 && (Math.abs(lot - yRef) < 1.3 || yRef > lot) && (bestH === null || bestH < lot || bestH > yRef + 1.3)) { out.h = lot; out.paved = true; return out; }
    // Start- und Landebahn, Rollweg, Vorfeld: Der Belag liegt ein paar Zentimeter über dem Gelände
    if (tl.air && tl.air.raster && Math.abs(th - yRef) < 1.6 || tl.air && tl.air.raster && yRef > th) { const n = tl.air.RN, v = tl.air.raster[Math.min(n - 1, Math.floor(lz / tl.size * n)) * n + Math.min(n - 1, Math.floor(lx / tl.size * n))]; if (v && (bestH === null || bestH < th || bestH > yRef + 1.3)) { out.h = th + (v === 2 ? 0.05 : v === 1 ? 0.034 : 0); out.paved = v !== 3; return out; } }
    // Im Einschnitt ist das Gelände ausgeschnitten: dort zählen Boden und Böschung
    const cut = tl.cuts ? quadHeight(tl.cutIdx, tl.cuts, lx, lz, yRef) : null;
    // Unter einer Straße auf ihrem Damm oder in einem Bahndamm: massiv, auch wenn die Flächen innen hohl gezeichnet sind
    if (cut === null && body < Infinity && !(bestE && bestH <= yRef + 1.3 && bestH > yRef - 4)) { out.bad = 2; out.top = body; }
    if (cut !== null) { consider(cut, null, 0, -1, 0); out.h = bestH; out.edge = bestE; out.lateral = bestLat; out.seg = bestSeg; out.t = bestT; return out; }
    // Gelände als Kandidat (in Tunneln liegt es über dem Fahrzeug); an hohen Straßendämmen zählt die Böschung
    const bank = tl.banks ? quadHeight(tl.bankIdx, tl.banks, lx, lz, yRef) : null; if (bank !== null && !out.bad && bank > yRef + 1.6 && bank > th + 1.6 && tl.bankN) { const m = quadHeight(tl.bankIdx, tl.banks, lx, lz, yRef, tl.bankN); if (m !== null && m > yRef + 1.6) { out.bad = 3; out.top = m; } }
    consider(bank !== null && bank > th && yRef > bank - 1.6 ? bank : th, null, 0, -1, 0);
    if (bestE && bestE.brunnel !== 'tunnel' && bestE.brunnel !== 'bridge' && bestH < th - 0.5 && yRef > th - 1) { bestH = th; bestE = null; }
    // Unter dem Gelände und auf keiner Fahrbahn: im Erdreich. In der Röhre darf der Wagen auch ein Stück über ihrem Boden sein (Sprung)
    if (th > yRef + 2 && !(bestE && bestH < yRef + 2.5 && bestH > yRef - (kin(bestE) ? 6 : 2.5))) { out.h = yRef; out.edge = null; out.bad = 1; out.top = th; return out; }
    out.h = bestH; out.edge = bestE; out.lateral = bestLat; out.seg = bestSeg; out.t = bestT;
    return out;
  }

  // Nächstgelegene Straße (für Spawn/Zurücksetzen)
  nearestRoad(x, z, maxDist = 400, filter = null) {
    let best = null;
    for (const t of this.tiles.values()) {
      if (t.state !== 'ready' || !t.edges) continue;
      if (x < t.ox - maxDist || x > t.ox + t.size + maxDist || z < t.oz - maxDist || z > t.oz + t.size + maxDist) continue;
      for (const e of t.edges) {
        if (filter && !filter(e)) continue;
        const p = e.pts;
        for (let i = 0; i < e.n - 1; i++) {
          const ax = p[i * 3], az = p[i * 3 + 2], bx = p[i * 3 + 3], bz = p[i * 3 + 5];
          const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
          let tt = l2 > 0 ? ((x - ax) * dx + (z - az) * dz) / l2 : 0; tt = tt < 0 ? 0 : tt > 1 ? 1 : tt;
          const d = Math.hypot(ax + dx * tt - x, az + dz * tt - z);
          if (d < maxDist && (!best || d < best.dist)) best = { e, seg: i, t: tt, dist: d, along: e.cum[i] + (e.cum[i + 1] - e.cum[i]) * tt };
        }
      }
    }
    return best;
  }

  // Durchfahrten: Führt eine Straße (oder ein Tunnel) mitten durch ein Gebäude, darf das Auto dort hindurch.
  // Je Gebäude die Fahrbahnstreifen merken, die es durchqueren (Streifen vorn und hinten verlängert: das Auto ragt vor).
  _markPassages(tile) {
    const inside = (b, x, z) => {
      let c = false;
      for (let i = b.s0, j = b.s1 - 1; i < b.s1; j = i++) {
        const ax = b.pts[j * 2], az = b.pts[j * 2 + 1], bx = b.pts[i * 2], bz = b.pts[i * 2 + 1];
        if (((az > z) !== (bz > z)) && (x < (bx - ax) * (z - az) / (bz - az) + ax)) c = !c;
      }
      return c;
    };
    for (const e of tile.edges) {
      const hw = e.width / 2 + 1.2;
      for (let i = 0; i < e.n - 1; i++) {
        const ax = e.pts[i * 3] - tile.ox, az = e.pts[i * 3 + 2] - tile.oz, bx = e.pts[i * 3 + 3] - tile.ox, bz = e.pts[i * 3 + 5] - tile.oz;
        const l = Math.hypot(bx - ax, bz - az);
        if (l < 0.01) continue;
        const ux = (bx - ax) / l, uz = (bz - az) / l;
        let seg = null;
        for (let d = 0; d <= l; d += 2.5) {
          const x = ax + ux * d, z = az + uz * d;
          const items = tile.bGrid.get(x, z);
          if (!items) continue;
          for (const b of items) {
            if (!inside(b, x, z)) continue;
            if (!seg) seg = { ax: ax - ux * 6, az: az - uz * 6, bx: bx + ux * 6, bz: bz + uz * 6, hw };
            const t = b.tun || (b.tun = []);
            if (!t.includes(seg)) t.push(seg);
          }
        }
      }
    }
  }

  // Kreis-Kollision mit Gebäuden: liefert Schubvektor oder null
  // Trennwand zwischen zwei Tunnelröhren: steht das Auto (halbe Breite hw) in ihr oder ist es seit (ox, oz) durch sie hindurch?
  // Liefert ihre Richtung (tx, tz), die Seite der Wand (+1 rechts) und wie weit das Auto zurück muss
  tubeWall(x, z, y, ox, oz, hw) {
    let best = null; const W = hw + 0.14;
    for (const t of this.tiles.values()) {
      const M = t.mids; if (!M) continue; const px = x - t.ox, pz = z - t.oz;
      for (let i = 0; i < M.length; i += 5) {
        const ax = M[i], az = M[i + 1]; if (Math.abs(ax - px) > 24 || Math.abs(az - pz) > 24 || Math.abs(M[i + 4] - y) > 2.5) continue;
        const dx = M[i + 2] - ax, dz = M[i + 3] - az, l = Math.hypot(dx, dz); if (l < 0.01) continue; const tx = dx / l, tz = dz / l, u = (px - ax) * tx + (pz - az) * tz; if (u < -0.05 || u > l + 0.05) continue;
        const n = (pz - az) * tx - (px - ax) * tz, o = (oz - t.oz - az) * tx - (ox - t.ox - ax) * tz, s = o < 0 ? -1 : 1, pen = W - n * s;   // n: Abstand nach rechts
        if (pen > 0 && Math.abs(o) < 9 && (!best || pen > best.pen)) best = { tx, tz, side: -s, pen, through: n * s < 0 };
      }
    }
    return best;
  }

  collideBuildings(x, z, r, y) {
    const t = this.tileAt(x, z);
    if (!t || !t.bGrid) return null;
    const items = t.bGrid.get(x - t.ox, z - t.oz);
    if (!items) return null;
    const lx = x - t.ox, lz = z - t.oz;
    let best = null;
    for (const b of items) {
      if (y < b.y0 - 1 || y > b.y1 + 0.5) continue;
      if (b.tun && b.tun.some(sg => { const dx = sg.bx - sg.ax, dz = sg.bz - sg.az, l2 = dx * dx + dz * dz; const t = Math.max(0, Math.min(1, l2 > 0 ? ((lx - sg.ax) * dx + (lz - sg.az) * dz) / l2 : 0)); return Math.hypot(sg.ax + dx * t - lx, sg.az + dz * t - lz) <= sg.hw; })) continue;   // Durchfahrt
      const { pts, s0, s1 } = b;
      let inside = false, minD = Infinity, nx = 0, nz = 0;
      for (let i = s0, j = s1 - 1; i < s1; j = i++) {
        const ax = pts[j * 2], az = pts[j * 2 + 1], bx = pts[i * 2], bz = pts[i * 2 + 1];
        if (((az > lz) !== (bz > lz)) && (lx < (bx - ax) * (lz - az) / (bz - az) + ax)) inside = !inside;
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
        let tt = l2 > 0 ? ((lx - ax) * dx + (lz - az) * dz) / l2 : 0; tt = tt < 0 ? 0 : tt > 1 ? 1 : tt;
        const qx = lx - (ax + dx * tt), qz = lz - (az + dz * tt);
        const d = Math.hypot(qx, qz);
        if (d < minD) { minD = d; if (d > 1e-6) { nx = qx / d; nz = qz / d; } else { const l = Math.sqrt(l2) || 1; nx = dz / l; nz = -dx / l; } }
      }
      let depth;
      if (inside) { depth = minD + r; nx = -nx; nz = -nz; }
      else if (minD < r) depth = r - minD;
      else continue;
      if (!best || depth > best.depth) best = { depth, nx, nz };
    }
    return best;
  }

  // Nächster benannter Ort (Stadt, Stadtteil, Dorf …) – größere Orte zählen mit Vorrang – samt Klasse und echter Entfernung
  placeNear(x, z) {
    let best = null, bestScore = Infinity, bestD = 0;
    const rankW = { city: 0.25, town: 0.45, village: 0.8, suburb: 0.6, quarter: 0.9, hamlet: 1.2, neighbourhood: 1.1, isolated_dwelling: 2 };
    for (const t of this.tiles.values()) {
      if (t.state !== 'ready' || !t.places) continue;
      for (const p of t.places) {
        const w = rankW[p.cls]; if (w === undefined) continue;
        const dd = Math.hypot(t.ox + p.x - x, t.oz + p.z - z);
        if (dd * w < bestScore) { bestScore = dd * w; best = p; bestD = dd; }
      }
    }
    return best ? { name: best.name, cls: best.cls, d: bestD } : null;
  }

  placeName(x, z) { const p = this.placeNear(x, z); return p ? p.name : ''; }

  roadName(x, z) {
    const t = this.tileAt(x, z);
    if (!t || !t.names) return null;
    const lx = x - t.ox, lz = z - t.oz;
    let best = null, bd = 25;
    for (const nm of t.names) {
      const p = nm.pts;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3];
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
        let tt = l2 > 0 ? ((lx - ax) * dx + (lz - az) * dz) / l2 : 0; tt = tt < 0 ? 0 : tt > 1 ? 1 : tt;
        const d = Math.hypot(ax + dx * tt - lx, az + dz * tt - lz);
        if (d < bd) { bd = d; best = nm; }
      }
    }
    return best;
  }

  // f: Dunkelheit 0…1, hour: Ortszeit (abends brennt in vielen Wohnungen Licht, tief in der Nacht nur in wenigen)
  setNight(f, hour = 21) {
    this.night = f;
    SURF_NIGHT.value = f;
    const h = (hour + 24) % 24;
    SURF_LIT.value = h >= 17 && h < 22 ? 0.55 : h >= 22 ? 0.55 - (h - 22) * 0.2 : h < 5 ? 0.07 : h < 9 ? 0.32 : 0.4;
    this.mats.glow.opacity = Math.min(1, f * 1.2);
  }

  setShadows(on) {
    for (const t of this.tiles.values()) if (t.group) t.group.traverse(o => { if (o.cast) o.castShadow = on; });   // cast: Netze, die Schatten werfen sollen (Glas, Gleise und Boden nicht)
    this.veg.setShadows(on);
  }

  dispose() {
    for (const w of this.workers) w.terminate();
  }
}
