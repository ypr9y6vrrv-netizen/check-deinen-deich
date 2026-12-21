// KI-Verkehr auf dem echten Straßennetz (Intelligent Driver Model + Spurwechsel)
import * as THREE from 'three';
import { laneOffset } from '../shared/roadclasses.js';
import { buildTrafficTypes, trafficMaterial, buildBusModel } from '../vehicles/models.js';
import { cityAt, countryAt } from '../transit/fleet.js';
import { contactShadowParts } from '../vehicles/textures.js';
import { makeGlowTexture } from '../world/assets.js';
import { hdrGlow } from '../env/glow.js';

// Tagesgang (Anteil des Spitzenverkehrs) je Stunde
const CAR_WEEKDAY = [0.12, 0.08, 0.06, 0.06, 0.1, 0.25, 0.6, 1.0, 0.95, 0.75, 0.7, 0.72, 0.75, 0.72, 0.75, 0.85, 1.0, 1.0, 0.85, 0.65, 0.5, 0.4, 0.3, 0.2];
const CAR_FRIDAY = [0.14, 0.1, 0.07, 0.06, 0.1, 0.24, 0.55, 0.92, 0.9, 0.75, 0.75, 0.8, 0.88, 0.95, 1.05, 1.12, 1.12, 1.0, 0.85, 0.68, 0.55, 0.45, 0.36, 0.26];
const CAR_SATURDAY = [0.2, 0.14, 0.09, 0.06, 0.06, 0.1, 0.18, 0.3, 0.45, 0.6, 0.72, 0.8, 0.82, 0.8, 0.75, 0.72, 0.7, 0.65, 0.6, 0.5, 0.42, 0.38, 0.32, 0.25];
const CAR_SUNDAY = [0.22, 0.15, 0.1, 0.07, 0.05, 0.06, 0.1, 0.15, 0.22, 0.35, 0.48, 0.55, 0.58, 0.6, 0.62, 0.65, 0.65, 0.62, 0.58, 0.5, 0.42, 0.35, 0.28, 0.2];
const TRUCK_WEEKDAY = [0.55, 0.5, 0.5, 0.55, 0.65, 0.8, 0.95, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.95, 0.85, 0.75, 0.7, 0.65, 0.6, 0.6, 0.58];

// Fahrzeuge je km und Fahrstreifen bei Spitzenverkehr
const DENS = { motorway: 11, trunk: 8, primary: 6, secondary: 4, tertiary: 3, minor: 2.2, service: 0.4 };
const TRUCK_SHARE = { motorway: 0.24, trunk: 0.13, primary: 0.08, secondary: 0.05, tertiary: 0.03, minor: 0.01, service: 0.01 };

const CAR_COLORS = ['#f2f2f2', '#e8e8e8', '#1a1a1a', '#222428', '#9ea3a8', '#7d8288', '#5b5f64', '#2b3f66', '#1d2e4f', '#8a1c1c', '#b31f24', '#2f4f3a', '#6b4e2e', '#c7b48a', '#3a6ea5', '#e0c341'];
const TRUCK_COLORS = ['#f4f4f4', '#e6e6e6', '#d0d4d8', '#1f3f7a', '#a01818', '#2a2a2a', '#ffffff', '#f0e6c8'];
// Regionale Buslackierungen außerhalb der großen Städte [Hauptfarbe, Zweitfarbe]
const REGIONAL = [['#c8102e', '#f2f2f0'], ['#f4f4f2', '#2f6fb5'], ['#f4f4f2', '#2a8f3f'], ['#f2c800', '#2b2f33'], ['#f4f4f2', '#c8102e']];

export function trafficFactor(hour, weekday, truck, lon, lat) {
  const h = Math.floor(((hour % 24) + 24) % 24), f = hour - Math.floor(hour);
  const lerp = (arr) => arr[h] * (1 - f) + arr[(h + 1) % 24] * f;
  if (!truck) {
    const arr = weekday === 6 ? CAR_SUNDAY : weekday === 5 ? CAR_SATURDAY : weekday === 4 ? CAR_FRIDAY : CAR_WEEKDAY;
    return lerp(arr);
  }
  const europe = lon > -10 && lon < 30 && lat > 35 && lat < 60;
  if (weekday === 6) return europe ? (hour >= 22 ? 0.55 : 0.04) : 0.4;     // Sonntagsfahrverbot
  if (weekday === 5) return hour < 14 ? 0.5 : 0.25;
  return lerp(TRUCK_WEEKDAY);
}

export class Traffic {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.types = buildTrafficTypes();
    this.vehicles = [];
    this.enabled = true;
    this.density = 1;
    this.maxVehicles = 140;
    this.cap = Infinity;   // Performance-Modus: Obergrenze unabhängig von der Einstellung
    this.radius = 900;
    this.spawnTimer = 0;
    this.lht = false;
    this.slots = 220;      // Instanzen je Fahrzeugtyp (fest, unabhängig von der Obergrenze)
    this.group = new THREE.Group();
    scene.add(this.group);
    this.bodyMat = trafficMaterial();
    this.lightMat = hdrGlow(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
    // je Typ: Detailmodell (nah) und vereinfachtes Modell (fern, ohne Schattenwurf)
    this.lodDist = 110;
    this.busService = true;     // Linienbusse (gehören zum ÖPNV-Schalter)
    this.busShare = 1;          // Dichte der Busse (ÖPNV-Dichteregler)
    this.busTypes = new Map();  // Modell + Zweitfarbe -> Typindex (werden bei Bedarf angelegt)
    this._cols = new Map();
    this.meshes = this.types.map(t => this._makeMeshes(t));
    // Leuchtpunkte (Scheinwerfer/Rückleuchten) für die Nacht
    const glow = makeGlowTexture();
    const mkPts = (color, size) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.slots * 2 * 3), 3));
      g.setDrawRange(0, 0);
      const m = hdrGlow(new THREE.PointsMaterial({ size, map: glow, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false }));
      const p = new THREE.Points(g, m); p.frustumCulled = false; this.group.add(p); return p;
    };
    this.headPts = mkPts(new THREE.Color(1, 0.95, 0.85), 2.6);
    this.tailPts = mkPts(new THREE.Color(1, 0.12, 0.08), 1.6);
    this._m4 = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1);
    this._smp = {};
    this.hash = new Map();
    world.on('tileRemoved', (t) => { for (const v of this.vehicles) if (v.e && v.e.tile === t) v.dead = true; });
  }

  // Instanzen (Nah-/Fern-Modell, Leuchten, Kontaktschatten) für einen Fahrzeugtyp
  _makeMeshes(t) {
    const cap = this.slots;
    const mk = (geo, shadow) => {
      const m = new THREE.InstancedMesh(geo, t.material || this.bodyMat, cap);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.setColorAt(0, new THREE.Color(1, 1, 1));
      m.count = 0; m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false;
      this.group.add(m);
      return m;
    };
    const m = mk(t.geo, true), mf = mk(t.geoFar || t.geo, false);
    const l = new THREE.InstancedMesh(t.lights, this.lightMat, cap);
    l.instanceMatrix.setUsage(THREE.DynamicDrawUsage); l.count = 0; l.frustumCulled = false;
    this.group.add(l);
    // Kontaktschatten unter jedem Fahrzeug (Radflecken nur bei Pkw, Achsen aus Länge geschätzt)
    const wz = t.L / 2 - 0.97, wx = t.W / 2 - 0.2;
    const csp = contactShadowParts(t.W, -t.L / 2, t.L / 2, t.truck ? [] : [[wx, -wz, 0.22], [-wx, -wz, 0.22], [wx, wz, 0.22], [-wx, wz, 0.22]]);
    let cs = null;
    if (csp) {
      cs = new THREE.InstancedMesh(csp.geo, csp.mat, cap);
      cs.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cs.count = 0; cs.frustumCulled = false; cs.renderOrder = 1;
      this.group.add(cs);
    }
    return { body: m, far: mf, lights: l, shadow: cs, free: Array.from({ length: cap }, (_, i) => cap - 1 - i), used: 0, usedFar: 0 };
  }

  // Bus-Typ (Modell × Zweitfarbe der Lackierung): Geometrie je Modell einmal, Material je Zweitfarbe
  _busType(model, accent) {
    const key = model + '|' + accent;
    let ti = this.busTypes.get(key);
    if (ti !== undefined) return ti;
    const base = buildBusModel(model);
    let mat = this._accMats && this._accMats.get(accent);
    if (!mat) { (this._accMats ||= new Map()).set(accent, mat = trafficMaterial(accent)); }
    const t = { ...base, material: mat };
    this.types.push(t);
    this.meshes.push(this._makeMeshes(t));
    ti = this.types.length - 1;
    this.busTypes.set(key, ti);
    return ti;
  }

  _color(hex) { let c = this._cols.get(hex); if (!c) this._cols.set(hex, c = new THREE.Color(hex)); return c; }

  // Linienbus nach Ort wählen: Lackierung des örtlichen Verkehrsunternehmens, Modell nach Straßenklasse
  _pickBus(edge, tctx) {
    const city = cityAt(tctx.lat, tctx.lon);
    let pal;
    if (city) pal = city.bus;
    else {
      const c = countryAt(tctx.lat, tctx.lon);
      // Land: Postbus/Postauto gelb (AT/CH), sonst regionale Lackierung je ~50-km-Zelle
      if (c === 'AT' || c === 'CH') pal = ['#f2c800', '#c8102e'];
      else {
        const h = Math.abs(Math.floor(tctx.lat * 2) * 7919 + Math.floor(tctx.lon * 2) * 104729) % REGIONAL.length;
        pal = REGIONAL[h];
      }
    }
    const big = edge.cls === 'primary' || edge.cls === 'secondary' || edge.cls === 'trunk';
    const r = Math.random();
    let model;
    if ((city && city.id === 'lo') || (edge.tile && edge.tile.lht && tctx.lon < 2 && tctx.lat > 49)) model = r < 0.88 ? 'dd' : 'citaro';
    else if (big && city) model = r < 0.38 ? 'citaroG' : r < 0.72 ? 'citaro' : 'urbino';
    else if (city) model = r < 0.65 ? 'citaro' : 'urbino';
    else model = r < 0.85 ? 'citaro' : 'urbino';
    return { ti: this._busType(model, pal[1]), color: this._color(pal[0]) };
  }

  clear() {
    for (const v of this.vehicles) this._release(v);
    this.vehicles.length = 0;
  }

  _release(v) {
    const M = this.meshes[v.ti];
    M.free.push(v.slot);
  }

  _laneOff(v) { return laneOffset(v.e, Math.min(v.lane, v.e.lanes - 1)) * (this.lhtOf(v.e) ? -1 : 1); }
  lhtOf(e) { return e.tile && e.tile.lht; }

  _pos(v) {
    const e = v.e;
    const d = v.dir > 0 ? v.s : e.len - v.s;
    const p = e.sample(d, this._smp);
    const tx = p.tx * v.dir, tz = p.tz * v.dir;
    const rx = -tz, rz = tx;
    v.x = p.x + rx * v.lat; v.z = p.z + rz * v.lat; v.y = p.y;
    v.hx = tx; v.hz = tz;
    v.slope = p.slope * v.dir;
  }

  _chooseNext(v) {
    const exits = this.world.graph.exits(v.e, v.dir > 0);
    if (!exits.length) { v.next = null; return; }
    const e = v.e;
    const i = v.dir > 0 ? e.n - 1 : 0, j = v.dir > 0 ? e.n - 2 : 1;
    let tx = (e.pts[i * 3] - e.pts[j * 3]), tz = (e.pts[i * 3 + 2] - e.pts[j * 3 + 2]);
    const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    let total = 0;
    const ws = exits.map(x => {
      const ne = x.e;
      const a = x.dir > 0 ? 0 : ne.n - 1, b = x.dir > 0 ? 1 : ne.n - 2;
      let nx = ne.pts[b * 3] - ne.pts[a * 3], nz = ne.pts[b * 3 + 2] - ne.pts[a * 3 + 2];
      const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
      const cos = tx * nx + tz * nz;
      let w = (ne.traffic + 0.04) * Math.pow(0.15 + 0.85 * Math.max(0, cos), 2);
      if (cos < -0.3) w *= 0.02;
      if (e.cls === 'motorway' && !e.ramp && ne.ramp) w *= 0.12;
      if (ne.traffic === 0) w *= 0.05;
      if (v.bus) w *= ne.busStops ? 4 : (ne.cls === 'primary' || ne.cls === 'secondary' || ne.cls === 'tertiary') ? 1 : ne.cls === 'motorway' || ne.cls === 'service' ? 0.03 : 0.2;
      x.cos = cos; total += w; return w;
    });
    let r = Math.random() * total;
    let k = 0; for (; k < exits.length - 1; k++) { r -= ws[k]; if (r <= 0) break; }
    v.next = exits[k];
  }

  _turnSpeed(v) {
    if (!v.next) return 4;
    const c = v.next.cos !== undefined ? v.next.cos : 1;
    if (c > 0.97) return 99;
    const ang = Math.acos(Math.max(-1, Math.min(1, c)));
    const R = Math.max(5, 14 / ang);
    return Math.sqrt(3.0 * R);
  }

  _desired(e, truck, bus) {
    let v = e.speed / 3.6;
    const urban = e.tile && e.tile.urban > 0.55;
    if (urban && e.cls !== 'motorway' && e.cls !== 'trunk') v = Math.min(v, 50 / 3.6);
    if (e.cls === 'motorway' && !e.ramp && e.speed >= 130) {
      // Autobahn ohne Tempolimit: breite Verteilung
      v = truck ? 85 / 3.6 : (115 + Math.random() * 60) / 3.6;
    }
    if (truck) v = Math.min(v, bus ? 80 / 3.6 : 85 / 3.6);
    return v * (0.9 + Math.random() * 0.2);
  }

  _spawn(edge, s, player, timeCtx) {
    const tLon = timeCtx.lon, tLat = timeCtx.lat;
    const truckW = (TRUCK_SHARE[edge.cls] || 0.02) * trafficFactor(timeCtx.hour, timeCtx.weekday, true, tLon, tLat) / Math.max(0.15, trafficFactor(timeCtx.hour, timeCtx.weekday, false, tLon, tLat));
    const isTruck = Math.random() < Math.min(0.5, truckW);
    const urban = edge.tile && edge.tile.urban > 0.6;
    // Linienbusse: bevorzugt auf Straßen mit Haltestellen (aus den Kartendaten), nachts seltener
    let isBus = false, bs = null;
    if (this.busService && !isTruck && !edge.service && edge.cls !== 'motorway' && !edge.ramp && !edge.tunnel) {
      const h = ((timeCtx.hour % 24) + 24) % 24;
      const night = h >= 1 && h < 4.5 ? 0.25 : h >= 22 || h < 5.5 ? 0.6 : 1;
      const stops = edge.busStops;
      const share = stops && stops.length ? 0.5 : urban && (edge.cls === 'primary' || edge.cls === 'secondary') ? 0.03 : 0;
      isBus = Math.random() < share * night * this.busShare;
      if (isBus && stops && stops.length) bs = stops[Math.floor(Math.random() * stops.length)];
    }
    let ti, busCol = null;
    if (isTruck) ti = this.types.findIndex(t => t.name === 'sattelzug');
    else if (isBus) { const b = this._pickBus(edge, timeCtx); ti = b.ti; busCol = b.color; }
    else { const r = Math.random(); ti = r < 0.32 ? 0 : r < 0.6 ? 1 : r < 0.75 ? 2 : r < 0.93 ? 3 : 4; }
    const M = this.meshes[ti];
    if (!M.free.length) return null;
    let dir = edge.oneway === -1 ? -1 : edge.oneway === 1 ? 1 : (Math.random() < 0.5 ? 1 : -1);
    // Bus: vor der Haltestelle in deren Fahrtrichtung einsetzen
    if (bs) {
      dir = bs.dir;
      const prog = dir > 0 ? bs.s : edge.len - bs.s;
      s = Math.max(0.5, Math.min(edge.len - 0.5, prog - (40 + Math.random() * 110)));
    }
    const lanes = edge.lanes;
    let lane = Math.floor(Math.random() * lanes);
    if (isTruck || isBus) lane = Math.min(lane, lanes >= 3 ? 1 : 0);
    const t = this.types[ti];
    const v = { ti, type: t, e: edge, dir, s, lane, lat: 0, v: 0, a: 0, len: t.L, w: t.W, truck: !!t.truck, bus: !!t.bus, next: null, crashed: 0, timer: Math.random(), dead: false, x: 0, y: 0, z: 0, hx: 0, hz: 1, dwell: 0, served: null, stopWait: 0 };
    v.lat = this._laneOff(v);
    v.v0 = this._desired(edge, v.truck, v.bus);
    v.v = v.v0 * 0.85;
    v.slot = M.free.pop();
    v.color = busCol || new THREE.Color(v.truck ? TRUCK_COLORS[Math.floor(Math.random() * TRUCK_COLORS.length)] : CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)]);
    this._pos(v);
    // Abstand zu anderen prüfen
    for (const o of this.vehicles) { if (Math.abs(o.x - v.x) < 30 && Math.abs(o.z - v.z) < 30 && Math.hypot(o.x - v.x, o.z - v.z) < (v.len + o.len) / 2 + 12) { M.free.push(v.slot); return null; } }
    if (player && Math.hypot(player.x - v.x, player.z - v.z) < 25) { M.free.push(v.slot); return null; }
    this._chooseNext(v);
    this.vehicles.push(v);
    return v;
  }

  // Nächste Haltestelle voraus (eigene Kante, bei Kantenende auch die nächste): { bs, rem } mit rem = Weg bis die
  // Fahrzeugmitte steht (vordere Tür am Mast); null, wenn keine zu bedienen ist
  _busStopAhead(v) {
    const front = 0.95 - v.len / 2;   // Mitte steht so weit vor/hinter dem Mast (vordere Tür ca. 1 m hinter dem Bug)
    const e = v.e;
    let best = null;
    const stops = e.busStops;
    if (stops) for (const bs of stops) {
      if (bs.dir !== v.dir || v.served === bs) continue;
      const prog = v.dir > 0 ? bs.s : e.len - bs.s;
      const rem = prog + front - v.s;
      if (rem < -2.5) continue;
      if (!best || rem < best.rem) best = { bs, rem };
    }
    const toEnd = e.len - v.s;
    if (!best && v.next && toEnd < 110) {
      const ne = v.next.e, ns = ne.busStops;
      if (ns) for (const bs of ns) {
        if (bs.dir !== v.next.dir || v.served === bs) continue;
        const prog = v.next.dir > 0 ? bs.s : ne.len - bs.s;
        const rem = toEnd + prog + front;
        if (rem < -2.5) continue;
        if (!best || rem < best.rem) best = { bs, rem };
      }
    }
    return best;
  }

  // Ziel-Anzahl und Kandidaten-Kanten
  _candidates(px, pz, timeCtx) {
    const R = this.radius;
    const out = []; let target = 0, total = 0;
    const fCar = trafficFactor(timeCtx.hour, timeCtx.weekday, false, timeCtx.lon, timeCtx.lat);
    const fTruck = trafficFactor(timeCtx.hour, timeCtx.weekday, true, timeCtx.lon, timeCtx.lat);
    for (const t of this.world.tiles.values()) {
      if (t.state !== 'ready' || !t.edges) continue;
      if (px < t.ox - R || px > t.ox + t.size + R || pz < t.oz - R || pz > t.oz + t.size + R) continue;
      const urbanF = 0.35 + 0.9 * t.urban;
      for (const e of t.edges) {
        if (!e.traffic) continue;
        const mx = e.pts[Math.floor(e.n / 2) * 3], mz = e.pts[Math.floor(e.n / 2) * 3 + 2];
        const d = Math.hypot(mx - px, mz - pz);
        if (d > R) continue;
        const dens = DENS[e.cls] || 1;
        const share = TRUCK_SHARE[e.cls] || 0.02;
        const f = fCar * (1 - share) + fTruck * share;
        const lanesTotal = e.oneway ? e.lanes : e.lanes * 2;
        let w = e.len / 1000 * dens * lanesTotal * f;
        if (e.cls !== 'motorway' && e.cls !== 'trunk') w *= urbanF;
        if (e.busStops && this.busService) w *= 2.5;   // Linienstraßen mit Haltestellen: mehr Busse
        target += w;
        total += w;
        out.push({ e, w, d });
      }
    }
    return { list: out, target: Math.min(this.maxVehicles, this.cap, this.slots, target * this.density), total };
  }

  update(dt, player, timeCtx, origin, nightF) {
    const W = this.world;
    if (!this.enabled) {
      if (this.vehicles.length) this.clear();
      for (const M of this.meshes) { M.body.count = 0; M.far.count = 0; M.lights.count = 0; if (M.shadow) M.shadow.count = 0; }
      this.headPts.geometry.setDrawRange(0, 0); this.tailPts.geometry.setDrawRange(0, 0);
      return;
    }
    const px = player.x, pz = player.z;
    // Spawnen
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 0.25;
      const c = this._candidates(px, pz, timeCtx);
      this.target = c.target;
      let tries = 0;
      const initial = this.vehicles.length < c.target * 0.5;
      while (this.vehicles.length < c.target && tries++ < (initial ? 40 : 6) && c.list.length) {
        let r = Math.random() * c.total, pick = c.list[0];
        for (const it of c.list) { r -= it.w; if (r <= 0) { pick = it; break; } }
        const e = pick.e;
        const s = Math.random() * e.len;
        const tmp = {}; e.sample(s, tmp);
        const dx = tmp.x - px, dz = tmp.z - pz, dist = Math.hypot(dx, dz);
        // Nicht direkt sichtbar einblenden: weit weg oder hinter dem Spieler
        const behind = (dx * player.hx + dz * player.hz) < 0;
        if (!initial && dist < 260 && !(behind && dist > 90)) continue;
        if (initial && dist < 60) continue;
        this._spawn(e, e.oneway === -1 ? e.len - s : s, player, timeCtx);
      }
    }
    // Räumliches Raster
    const H = this.hash; H.clear();
    const cell = 40;
    const put = (o) => { const k = Math.floor(o.x / cell) * 100003 + Math.floor(o.z / cell); let a = H.get(k); if (!a) H.set(k, a = []); a.push(o); };
    for (const v of this.vehicles) put(v);
    const pl = { x: px, z: pz, hx: player.hx, hz: player.hz, v: player.speed, len: player.len, w: player.w, isPlayer: true };
    put(pl);

    for (const v of this.vehicles) {
      if (v.dead) continue;
      if (Math.hypot(v.x - px, v.z - pz) > this.radius + 280) { v.dead = true; continue; }
      if (v.bus && !this.busService && Math.hypot(v.x - px, v.z - pz) > 60) { v.dead = true; continue; }   // ÖPNV aus: Busse verschwinden außer Sichtweite
      if (v.crashed > 0) {
        v.crashed -= dt; v.v = Math.max(0, v.v - 7 * dt);
        if (v.crashed <= 0 && Math.hypot(v.x - px, v.z - pz) > 120) v.dead = true;
        v.s += v.v * dt;
      } else {
        // Vorderfahrzeug suchen
        let gap = 200, vl = 0;
        const ax = v.x + v.hx * 45, az = v.z + v.hz * 45;
        const ci = Math.floor(ax / cell), cj = Math.floor(az / cell);
        for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
          const a = H.get((ci + di) * 100003 + (cj + dj)); if (!a) continue;
          for (const o of a) {
            if (o === v) continue;
            const rx = o.x - v.x, rz = o.z - v.z;
            const along = rx * v.hx + rz * v.hz;
            if (along <= 0 || along > 120) continue;
            const lat = -rx * v.hz + rz * v.hx;
            if (Math.abs(lat) > (o.isPlayer ? 2.2 : 1.7)) continue;
            const dot = o.hx * v.hx + o.hz * v.hz;
            if (!o.isPlayer && dot < 0.3) continue;
            const g = along - (v.len + (o.len || 4.5)) / 2;
            if (g < gap) { gap = g; vl = o.isPlayer ? Math.max(0, o.v * Math.max(0, dot)) : o.v * dot; }
          }
        }
        // Kurven- und Kreuzungsgeschwindigkeit
        const d = v.dir > 0 ? v.s : v.e.len - v.s;
        let vLim = v.v0;
        const look = Math.min(60, v.e.len - v.s);
        for (const q of [0, 15, 30, 45, 60]) {
          if (q > look) break;
          const dd = v.dir > 0 ? d + q : d - q;
          const vm = v.e.vmaxAt(dd);
          vLim = Math.min(vLim, Math.sqrt(vm * vm + 2 * 2.5 * q));
        }
        const toEnd = v.e.len - v.s;
        // Ampel am Ende der Kante
        if (this.signals && toEnd < 70) {
          const node = v.dir > 0 ? v.e.nodeB : v.e.nodeA;
          if (node) {
            const st = this.signals.state(node, v.hx, v.hz);
            const stopAt = toEnd - (v.e.width || 7) / 2 - 5.5;
            // Gelb: nur halten, wenn es noch bequem geht
            if (st === 2 || st === 3 || (st === 1 && v.v * v.v / (2 * Math.max(0.5, stopAt)) < 4)) {
              if (stopAt > -1 && stopAt < gap) { gap = Math.max(0.3, stopAt); vl = 0; }
            }
          }
        }
        // Bushaltestelle: anfahren, Türen öffnen (Wartezeit), weiterfahren
        if (v.bus) {
          if (v.dwell > 0) {
            v.dwell -= dt; gap = Math.min(gap, 0.3); vl = 0;
          } else {
            const st = this._busStopAhead(v);
            if (st && st.rem < 110) {
              const stopGap = Math.max(0.3, st.rem + 2.5);
              if (stopGap < gap) { gap = stopGap; vl = 0; }
              if (v.v < 0.5 && st.rem < 1.2 && st.rem > -2.5) { v.dwell = 9 + Math.random() * 15; v.served = st.bs; v.stopWait = 0; }
              else if (v.v < 0.3 && st.rem > 1.2 && st.rem < 40) { v.stopWait += dt; if (v.stopWait > 9) { v.served = st.bs; v.stopWait = 0; } }
              else v.stopWait = 0;
            }
          }
        }
        // Bahnübergang mit nahendem Zug: vor der Schranke halten
        if (this.blockers && this.blockers.length) {
          for (const c of this.blockers) {
            const rx = c.x - v.x, rz = c.z - v.z, along = rx * v.hx + rz * v.hz;
            if (along < c.w + 1 || along > 90) continue;
            if (Math.abs(-rx * v.hz + rz * v.hx) > c.w + 5) continue;
            const stopAt = along - c.w - 4.5;
            if (stopAt < gap) { gap = Math.max(0.3, stopAt); vl = 0; }
          }
        }
        if (toEnd < 80) { const vt = this._turnSpeed(v); vLim = Math.min(vLim, Math.sqrt(vt * vt + 2 * 2.2 * toEnd)); }
        // IDM
        const aMax = v.truck ? 0.8 : 1.7, bComf = 2.6, s0 = 2.5, T = v.truck ? 1.8 : 1.25;
        const v0 = Math.max(1, vLim);
        let acc = aMax * (1 - Math.pow(v.v / v0, 4));
        if (gap < 199) {
          const sStar = s0 + Math.max(0, v.v * T + v.v * (v.v - vl) / (2 * Math.sqrt(aMax * bComf)));
          acc -= aMax * Math.pow(sStar / Math.max(0.5, gap), 2);
        }
        acc -= (v.slope || 0) * 9.81 * (v.truck ? 0.6 : 0.2);
        acc = Math.max(-9, Math.min(aMax, acc));
        v.a = acc;
        v.v = Math.max(0, v.v + acc * dt);
        v.s += v.v * dt;
        // Spurwechsel (mehrspurige Richtungsfahrbahnen)
        v.timer -= dt;
        if (v.timer <= 0 && v.e.lanes > 1) {
          v.timer = 1 + Math.random();
          const maxLane = v.truck ? Math.min(1, v.e.lanes - 1) : v.e.lanes - 1;
          const wantOvertake = gap < 70 && vl < v.v0 - 3 && v.lane < maxLane;
          const keepRight = v.lane > 0 && !wantOvertake;
          const tryLane = wantOvertake ? v.lane + 1 : keepRight ? v.lane - 1 : -1;
          if (tryLane >= 0 && this._laneFree(v, tryLane, H, cell, keepRight ? 80 : 40)) v.lane = tryLane;
        }
      }
      // Kantenwechsel
      let guard = 0;
      while (v.s >= v.e.len && guard++ < 5) {
        if (!v.next || v.next.e.dead) { v.dead = true; break; }
        v.s -= v.e.len;
        v.e = v.next.e; v.dir = v.next.dir;
        v.lane = Math.min(v.lane, v.e.lanes - 1);
        if (v.truck) v.lane = Math.min(v.lane, v.e.lanes >= 3 ? 1 : 0);
        v.v0 = this._desired(v.e, v.truck, v.bus);
        this._chooseNext(v);
      }
      if (v.dead) continue;
      // Querversatz weich nachführen
      const target = this._laneOff(v);
      const dl = target - v.lat;
      v.lat += Math.sign(dl) * Math.min(Math.abs(dl), dt * (Math.abs(dl) > 4 ? 6 : 1.3));
      this._pos(v);
    }
    // Kollision mit dem Spieler
    this.collisions = [];
    for (const v of this.vehicles) {
      if (v.dead) continue;
      const dx = v.x - px, dz = v.z - pz;
      if (Math.abs(dx) > 25 || Math.abs(dz) > 25) continue;
      const hit = this._collide(v, player);
      if (hit) this.collisions.push(hit);
    }
    // Aufräumen
    if (this.vehicles.some(v => v.dead)) {
      const keep = [];
      for (const v of this.vehicles) { if (v.dead) this._release(v); else keep.push(v); }
      this.vehicles = keep;
    }
    this._render(origin, nightF, player);
  }

  _laneFree(v, lane, H, cell, ahead) {
    const off = laneOffset(v.e, lane) * (this.lhtOf(v.e) ? -1 : 1);
    const dlat = off - v.lat;
    const ci = Math.floor(v.x / cell), cj = Math.floor(v.z / cell);
    for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) {
      const a = H.get((ci + di) * 100003 + (cj + dj)); if (!a) continue;
      for (const o of a) {
        if (o === v) continue;
        const rx = o.x - v.x, rz = o.z - v.z;
        const along = rx * v.hx + rz * v.hz;
        const lat = -rx * v.hz + rz * v.hx;
        // rechts = positiv in Fahrtrichtung -> Ziel-Querlage
        const latR = -lat;
        if (Math.abs(latR - dlat) > 2.2) continue;
        const behindNeed = o.isPlayer ? 35 : 22;
        if (along > -behindNeed && along < ahead) return false;
      }
    }
    return true;
  }

  _collide(v, P) {
    // Je Fahrzeug 3 Kreise entlang der Längsachse
    const cr = v.w * 0.5, pr = P.w * 0.5;
    const nc = Math.max(3, Math.ceil((v.len - 2 * cr) / (1.8 * cr)) + 1);
    const offs = []; for (let i = 0; i < nc; i++) offs.push(-v.len / 2 + cr + (v.len - 2 * cr) * i / (nc - 1));
    const poffs = [-P.len / 2 + pr, 0, P.len / 2 - pr];
    let best = null;
    for (const o of offs) {
      const cx = v.x + v.hx * o, cz = v.z + v.hz * o;
      for (const po of poffs) {
        const qx = P.x + P.hx * po, qz = P.z + P.hz * po;
        const dx = qx - cx, dz = qz - cz;
        const d = Math.hypot(dx, dz);
        const pen = cr + pr - d;
        if (pen > 0 && (!best || pen > best.pen)) best = { pen, nx: d > 1e-4 ? dx / d : 1, nz: d > 1e-4 ? dz / d : 0, v };
      }
    }
    if (best && Math.abs((v.y || 0) - (P.y || 0)) > 3) return null;
    return best;
  }

  _render(origin, nightF, player) {
    for (const M of this.meshes) { M.used = 0; M.usedFar = 0; }
    const px = player ? player.x : origin.x, pz = player ? player.z : origin.z, lod2 = this.lodDist * this.lodDist;
    const m4 = this._m4, q = this._q, e = this._e, p = this._p, s = this._s;
    const hp = this.headPts.geometry.attributes.position.array, tp = this.tailPts.geometry.attributes.position.array;
    let nh = 0;
    const night = nightF > 0.05;
    for (const v of this.vehicles) {
      const M = this.meshes[v.ti];
      e.set(Math.atan(v.slope || 0), Math.atan2(-v.hx, -v.hz), 0, 'YXZ');
      q.setFromEuler(e);
      p.set(v.x - origin.x, v.y, v.z - origin.z);
      m4.compose(p, q, s);
      if ((v.x - px) * (v.x - px) + (v.z - pz) * (v.z - pz) > lod2) { M.far.setMatrixAt(M.usedFar, m4); M.far.setColorAt(M.usedFar, v.color); M.usedFar++; }
      else { M.body.setMatrixAt(M.used - M.usedFar, m4); M.body.setColorAt(M.used - M.usedFar, v.color); }
      M.lights.setMatrixAt(M.used, m4);
      if (M.shadow) M.shadow.setMatrixAt(M.used, m4);
      M.used++;
      if (night && nh < this.slots) {
        const t = v.type, hw = t.W * 0.32;
        const rx = -v.hz, rz = v.hx;
        const fx = v.x + v.hx * t.L / 2, fz = v.z + v.hz * t.L / 2, bx = v.x - v.hx * t.L / 2, bz = v.z - v.hz * t.L / 2;
        hp[nh * 6] = fx + rx * hw - origin.x; hp[nh * 6 + 1] = v.y + t.headY; hp[nh * 6 + 2] = fz + rz * hw - origin.z;
        hp[nh * 6 + 3] = fx - rx * hw - origin.x; hp[nh * 6 + 4] = v.y + t.headY; hp[nh * 6 + 5] = fz - rz * hw - origin.z;
        tp[nh * 6] = bx + rx * hw - origin.x; tp[nh * 6 + 1] = v.y + t.tailY; tp[nh * 6 + 2] = bz + rz * hw - origin.z;
        tp[nh * 6 + 3] = bx - rx * hw - origin.x; tp[nh * 6 + 4] = v.y + t.tailY; tp[nh * 6 + 5] = bz - rz * hw - origin.z;
        nh++;
      }
    }
    for (const M of this.meshes) {
      M.body.count = M.used - M.usedFar; M.far.count = M.usedFar; M.lights.count = M.used;
      M.body.instanceMatrix.needsUpdate = true; M.far.instanceMatrix.needsUpdate = true; M.lights.instanceMatrix.needsUpdate = true;
      if (M.shadow) { M.shadow.count = M.used; M.shadow.instanceMatrix.needsUpdate = true; }
      if (M.body.instanceColor) M.body.instanceColor.needsUpdate = true;
      if (M.far.instanceColor) M.far.instanceColor.needsUpdate = true;
    }
    this.headPts.geometry.setDrawRange(0, nh * 2); this.tailPts.geometry.setDrawRange(0, nh * 2);
    this.headPts.geometry.attributes.position.needsUpdate = true; this.tailPts.geometry.attributes.position.needsUpdate = true;
    this.headPts.material.opacity = Math.min(1, nightF * 1.3); this.tailPts.material.opacity = Math.min(1, nightF * 1.3);
  }
}
