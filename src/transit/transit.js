// Schienenverkehr: Züge, U-/S-Bahnen und Straßenbahnen fahren auf dem echten Gleisnetz (OSM), halten an den
// Bahnsteigen und halten Abstand (Blockbelegung). Darstellung als InstancedMesh je Wagentyp.
import * as THREE from 'three';
import { RoadGraph } from '../world/roadgraph.js';
import { trafficMaterial } from '../vehicles/street.js';
import { makeGlowTexture } from '../world/assets.js';
import { hdrGlow } from '../env/glow.js';
import { buildRailCar } from './stock.js';
import { CAR_SPECS, MODELS } from './fleet.js';
import { pickTrain, stationAt, stopsAt, landAt } from './service.js';
import { fillTrack } from './yard.js';
import { trailStep } from '../battle/wire.js';
import { Barriers } from './barriers.js';
import { spine, boxes } from '../shared/umriss.js';

const LOOK = 650;          // so weit voraus wird die Strecke geplant (m)
const CAP_CARS = 110;      // Instanzen je Wagentyp
const TRAIL = 70;          // so viel länger als der Zug ist die gemerkte Spur (m)
const seeded = (a) => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Züge je km Gleis (Spitzenzeit) und Gleisart: 0 Fern/Regional, 1 S-Bahn, 2 U-Bahn, 3 Straßenbahn
const DENS = [0.34, 0.55, 0.6, 0.45];

// Darf der Zug auf diese Gleisart? (Bitmaske model.on: 1 Fernbahn, 2 S-/Stadtbahn, 4 U-Bahn, 8 Straßenbahn)
const compat = (model, ekind) => (model.on ?? (1 << model.kind)) >> ekind & 1;

// Geschwindigkeit, bei der ein Zug in der Entfernung x (m) zum Stillstand kommt
function stopCurve(x, b) {
  if (x <= 0.2) return 0;
  if (x < 5) return 0.35 + x * 0.22;
  return Math.sqrt(2 * b * 0.85 * (x - 0.2));
}

export class Transit {
  constructor(scene, world) {
    this.scene = scene; this.world = world;
    this.graph = new RoadGraph();
    this.tiles = new Map();
    this.crossings = [];
    this.closed = [];
    this.trains = [];
    this.enabled = true;
    this.density = 1;
    this.cap = 26;          // Feldgröße der Leuchtpunkte (fest)
    this.maxTrains = 26;    // Obergrenze zur Laufzeit (Performance-Modus senkt sie)
    this.radius = 1300;
    this.spawnTimer = 0;
    this.collisions = [];
    this.types = new Map();
    this.group = new THREE.Group(); this.group.name = 'transit';
    scene.add(this.group);
    this.mat = trafficMaterial();
    this.lightMat = hdrGlow(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
    this.lodDist = 260;
    this.barriers = new Barriers(this.group);
    this.parkedMax = 110; this.parked = []; this.parkedT = 0;
    const glow = makeGlowTexture();
    const mkPts = (color, size) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.cap * 2 * 3 * 3), 3));
      g.setDrawRange(0, 0);
      const m = hdrGlow(new THREE.PointsMaterial({ size, map: glow, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false }));
      const p = new THREE.Points(g, m); p.frustumCulled = false; this.group.add(p); return p;
    };
    this.headPts = mkPts(new THREE.Color(1, 0.96, 0.85), 4.2);
    this.tailPts = mkPts(new THREE.Color(1, 0.1, 0.06), 2.4);
    this._m4 = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1);
    this._smp = {}; this._smp2 = {};
    this._occEdges = [];
    this.time = 0;
    // Online: others = Autos der Mitspieler, um die herum dieser Rechner mitrechnet; puppets = Züge kommen vom Gastgeber (battle/shared.js)
    this.others = []; this.puppets = null; this.foci = []; this.turn = 0;
    for (const k of ['tileAdded', 'netAdded']) world.on(k, (t) => this._addTile(t));
    for (const k of ['tileRemoved', 'netRemoved']) world.on(k, (t) => this._removeTile(t));
    // Kacheln, die schon da sind
    for (const t of world.tiles.values()) if (t.state === 'ready' && t.edges) this._addTile(t);
  }

  // ------------------------------------------------------------ Gleisnetz
  _addTile(tile) {
    const tr = tile.transit;
    if (tile.heirOf && this.tiles.has(tile.key)) { if (tr) tr._busDone = true; this._heir(tile.heirOf, tile); return; }   // die Kanten der Nur-Netz-Kachel gelten weiter
    if (tile.heirOf && tr && tile.edges.some(e => e.busStops)) tr._busDone = true;
    // Bushaltestellen an die Straßenkanten hängen (Verkehr: Linienbusse halten dort), unabhängig vom Gleisnetz
    if (tr && tr.bus && tr.bus.length && !tr._busDone && tile.edges) {
      tr._busDone = true;
      const byData = new Map(tile.edges.map(e => [e.dataIndex, e]));
      for (const b of tr.bus) {
        const e = byData.get(b.edge); if (!e) continue;
        (e.busStops || (e.busStops = [])).push({ s: Math.max(0.5, Math.min(e.len - 0.5, b.s)), dir: b.dir, name: b.name || '' });
      }
    }
    if (this.tiles.has(tile.key)) return;
    if (!tr || !tr.rails || !tr.rails.length) return;
    const list = this.graph.addTile(tile, tr.rails, tile.ox, tile.oz);
    const byIdx = new Map(list.map(e => [e.dataIndex, e]));
    const lht = !!tile.lht;
    for (const e of list) { e.occ = []; e.stopsList = []; e.rule = (e.dirRule || 0) * (lht ? -1 : 1); }
    for (const st of tr.stops || []) {
      const e = byIdx.get(st.edge); if (!e) continue;
      e.stopsList.push({ e, s: st.s, kind: st.kind, name: st.name || '', len: st.len || 60 });
    }
    for (const e of list) e.stopsList.sort((a, b) => a.s - b.s);
    const cr = [];
    for (const e of list) {
      const c = e.crossD; if (!c) continue;
      for (let i = 0; i + 2 < c.length; i += 3) {
        const x = c[i] + tile.ox, z = c[i + 1] + tile.oz;
        cr.push({ x, z, w: c[i + 2], e, s: this._project(e, x, z) });
      }
    }
    this.crossings.push(...cr);
    if (tr.gates && tr.gates.length) this.barriers.add(tile, tr.gates, cr);
    this.tiles.set(tile.key, { tile, edges: list, crossings: cr, stab: tr.stab || [], cars: null });
  }

  // Kachel a wird durch b ersetzt (volle ↔ Nur-Netz-Kachel), Gleise und Züge bleiben
  _heir(a, b) { const rec = this.tiles.get(b.key); if (!rec) return; rec.tile = b; for (const e of rec.edges) e.tile = b; this.barriers.move(a, b); }

  _removeTile(tile) {
    if (tile.heir) { this._heir(tile, tile.heir); return; }
    const rec = this.tiles.get(tile.key);
    if (!rec) return;
    for (const t of this.trains) if (t.segs.some(s => s.e.tile === tile)) t.dead = true;
    const set = new Set(rec.crossings);
    this.crossings = this.crossings.filter(c => !set.has(c));
    this.graph.removeTile(tile);
    this.barriers.remove(tile);
    this.tiles.delete(tile.key); this.parkedT = 0;
  }

  // Entfernung entlang der Kante zum Punkt (x,z) (nächster Polygonzugpunkt)
  _project(e, px, pz) {
    let best = 1e9, bs = 0;
    for (let i = 0; i < e.n - 1; i++) {
      const ax = e.pts[i * 3], az = e.pts[i * 3 + 2], dx = e.pts[i * 3 + 3] - ax, dz = e.pts[i * 3 + 5] - az, l2 = dx * dx + dz * dz;
      let t = l2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0; t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(ax + dx * t - px, az + dz * t - pz);
      if (d < best) { best = d; bs = e.cum[i] + Math.sqrt(l2) * t; }
    }
    return bs;
  }

  clear() {
    for (const t of this.trains) this._release(t);
    this.trains.length = 0;
    for (const e of this._occEdges) e.occ.length = 0;
    this._occEdges.length = 0;
  }
  _release() { /* Instanzen werden je Bild neu vergeben */ }

  // ------------------------------------------------------------ Typen (Geometrie + Instanzen, lazy)
  _type(id) {
    let T = this.types.get(id);
    if (T) return T;
    const car = buildRailCar(CAR_SPECS[id]);
    const mk = (geo, shadow) => {
      const m = new THREE.InstancedMesh(geo, this.mat, CAP_CARS);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false;
      this.group.add(m); return m;
    };
    const mkL = (geo) => {
      if (!geo) return null;
      const m = new THREE.InstancedMesh(geo, this.lightMat, CAP_CARS);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; this.group.add(m); return m;
    };
    T = { id, car, body: mk(car.geo, true), far: mk(car.geoFar, false), lw: mkL(car.lightsW), lr: mkL(car.lightsR), li: mkL(car.lightsI), used: 0, usedFar: 0, usedW: 0, usedR: 0, lit: 0, seen: this.time };
    this.types.set(id, T);
    return T;
  }

  _modelFor(kind, tctx, key) { return key && MODELS[key] ? MODELS[key] : pickTrain(kind, tctx, null); }

  // ------------------------------------------------------------ Zug anlegen
  // Zug aus seinen Kenndaten [Gleisart | Merkmale, Zufallszahl, Rasterfeld]: Alle Mitspieler lassen damit denselben Zug entstehen
  _def(e, x, z, hour) {
    const g = this.world.toLonLat(x, z); return { kind: e.kind, fl: (hour < 4.8 || hour > 23 ? 1 : 0) | (e.rule !== 0 ? 2 : 0) | (e.diesel ? 4 : 0) | (e.tunnel ? 8 : 0), seed: Math.floor(Math.random() * 65536), la: Math.round(g.lat * 40), lo: Math.round(g.lon * 26) };
  }
  _draw(d) {
    const rnd = seeded(d.seed * 7919 + 17), model = pickTrain(d.kind, { lat: d.la / 40, lon: d.lo / 26, hour: d.fl & 1 ? 0 : 12 }, { rule: d.fl & 2 ? 1 : 0, diesel: d.fl & 4 ? 1 : 0, tunnel: d.fl & 8 ? 1 : 0 }, rnd); return { model, list: model.make(rnd()) };
  }
  // Wagen mit ihrem Abstand zur Zugspitze: { cars, len } oder null
  _cars(list) {
    const cars = [];
    let off = 0;
    for (let i = 0; i < list.length; i++) {
      const sp = CAR_SPECS[list[i].t];
      if (!sp) return null;
      const gap = sp.gap ?? 0.5;
      cars.push({ t: list[i].t, flip: !!list[i].flip, L: sp.L, pv: sp.pv, c: off + sp.L / 2, x: 0, y: 0, z: 0, hx: 0, hz: 1, pitch: 0 });
      off += sp.L + gap;
    }
    return { cars, len: off - (CAR_SPECS[list[list.length - 1].t].gap ?? 0.5) };
  }
  _makeTrain(model, edge, sd, dir, list = model.make(Math.random()), def = null) {
    const C = this._cars(list); if (!C) return null; const { cars, len } = C;
    // Gleisfolge hinter dem Kopf (Rückwärtsverfolgung), damit der Zug auf die Strecke passt
    const segs = [{ e: edge, dir }];
    let need = len + 8 - sd, cur = { e: edge, dir }, guard = 0;
    while (need > 0 && guard++ < 90) {
      const pr = this._choosePrev(model, cur.e, cur.dir);
      if (!pr) return null;
      segs.push(pr); need -= pr.e.len; cur = pr;
    }
    const t = { id: (this._id = (this._id || 0) + 1), model, kind: model.kind, cars, len, segs, s: sd, route: [], v: 0, state: 'run', dwell: 0, stop: null, served: new Set(), decide: new Map(), waitT: 0, noMore: false, noMoreT: 0, hitT: 0, dead: false, spans: [], endT: 0, headX: 0, headZ: 0, pseudo: { type: { name: 'zug' }, hx: 0, hz: 1, v: 0, crashed: 0, train: null } };
    t.pseudo.train = t;
    // Spur hinter der Zugspitze in festen Abständen (Mitspieler stellen den Zug darauf auf): dist = gefahrener Weg, mark = Weg am ersten Punkt
    t.def = def; t.step = trailStep(def ? def.kind : t.kind); t.dist = t.mark = 0; t.trail = []; for (let b = 0; b < len + TRAIL; b += t.step) t.trail.push(this._mark(t, b));
    return t;
  }
  _mark(t, back) { const p = this._sampleBack(t, back, this._smp2); return { x: p.x, y: p.y, z: p.z }; }

  // vorherige Kante (in Fahrtrichtung gesehen) wählen: möglichst geradeaus
  _choosePrev(model, e, dir) {
    const ex = this.graph.exits(e, dir < 0);   // Kanten am Eintrittsknoten
    // Tangente von e am Eintritt (in Fahrtrichtung)
    const i = dir > 0 ? 0 : e.n - 1, j = dir > 0 ? 1 : e.n - 2;
    let tx = e.pts[j * 3] - e.pts[i * 3], tz = e.pts[j * 3 + 2] - e.pts[i * 3 + 2];
    const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    let best = null, bc = 0.75;
    for (const x of ex) {
      const p = x.e; if (p.dead || p.service || !compat(model, p.kind)) continue;
      const pd = -x.dir;   // Fahrtrichtung auf p (zum Knoten hin)
      if (p.rule !== 0 && p.rule !== pd) continue;
      // Tangente von p am Austritt (in Fahrtrichtung pd)
      const a = pd > 0 ? p.n - 1 : 0, b = pd > 0 ? p.n - 2 : 1;
      let ux = p.pts[a * 3] - p.pts[b * 3], uz = p.pts[a * 3 + 2] - p.pts[b * 3 + 2];
      const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
      const c = ux * tx + uz * tz;
      if (c > bc) { bc = c; best = { e: p, dir: pd }; }
    }
    return best;
  }

  // nächste Kante nach (e, dir): geradeaus bevorzugt, Weichen zufällig
  _chooseNext(model, e, dir) {
    const ex = this.graph.exits(e, dir > 0);
    const i = dir > 0 ? e.n - 1 : 0, j = dir > 0 ? e.n - 2 : 1;
    let tx = e.pts[i * 3] - e.pts[j * 3], tz = e.pts[i * 3 + 2] - e.pts[j * 3 + 2];
    const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const cand = []; let tot = 0;
    for (const x of ex) {
      const ne = x.e; if (ne.dead || ne.service || !compat(model, ne.kind)) continue;
      if (ne.rule !== 0 && ne.rule !== x.dir) continue;
      const a = x.dir > 0 ? 0 : ne.n - 1, b = x.dir > 0 ? 1 : ne.n - 2;
      let nx = ne.pts[b * 3] - ne.pts[a * 3], nz = ne.pts[b * 3 + 2] - ne.pts[a * 3 + 2];
      const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
      const c = tx * nx + tz * nz;
      if (c < 0.72) continue;
      let w = Math.pow(c, 6); if (ne.kind !== e.kind) w *= 0.35; if (ne.diesel && !e.diesel && !model.diesel) w *= 0.05;
      if (ne.occ.length) w *= ne.occ.some(o => o.dir !== x.dir) ? 0.03 : 0.4;   // freie Gleise bevorzugen, Gegenzügen ausweichen
      cand.push({ e: ne, dir: x.dir, w }); tot += w;
    }
    if (!cand.length) return null;
    let r = Math.random() * tot, k = 0;
    for (; k < cand.length - 1; k++) { r -= cand[k].w; if (r <= 0) break; }
    return { e: cand[k].e, dir: cand[k].dir };
  }

  // ------------------------------------------------------------ Spawnen
  _far(x, z) { let d = Infinity; for (const f of this.foci) d = Math.min(d, Math.hypot(f.x - x, f.z - z)); return d; }
  _target(px, pz, tctx, others = []) {
    const R = this.radius, byKind = [0, 0, 0, 0], list = []; let all = 0;
    for (const rec of this.tiles.values()) {
      const t = rec.tile;
      if (px < t.ox - R || px > t.ox + t.size + R || pz < t.oz - R || pz > t.oz + t.size + R) continue;
      for (const e of rec.edges) {
        if (e.service || e.dead) continue;
        const mi = Math.floor(e.n / 2);
        const d = Math.hypot(e.pts[mi * 3] - px, e.pts[mi * 3 + 2] - pz);
        if (d > R) continue;
        const w = e.len / 1000 * DENS[e.kind]; all += w; if (others.length && others.some(o => Math.hypot(e.pts[mi * 3] - o.x, e.pts[mi * 3 + 2] - o.z) < d)) continue;   // gehört zu einem anderen Spieler
        byKind[e.kind] += w;
        list.push({ e, w, d });
      }
    }
    // Tagesgang: nachts weniger, morgens/abends Spitze
    const h = tctx ? tctx.hour : 12;
    const f = h < 4.5 ? 0.12 : h < 5.5 ? 0.35 : h < 21.5 ? (h > 6.5 && h < 9 || h > 15.5 && h < 19 ? 1 : 0.75) : h < 23.5 ? 0.45 : 0.2;
    let n = 0; for (const k of byKind) n += k;
    return { list, n: Math.min(this.maxTrains * (all > 0 ? n / all : 0), n * f * this.density), byKind };
  }

  _spawnStep(player, tctx) {
    const F = this.foci, P = F[this.turn++ % F.length], others = F.length > 1 ? F.filter(o => o !== P) : [];
    if (P !== player && Math.hypot(P.x - player.x, P.z - player.z) > 3000) { const g = this.world.toLonLat(P.x, P.z); tctx = { ...tctx, lat: g.lat, lon: g.lon }; }
    const c = this._target(P.x, P.z, tctx, others); if (P === player) this.targetN = c.n;
    let have = this.trains.length; if (others.length) { have = 0; for (const t of this.trains) { const d = Math.hypot(t.headX - P.x, t.headZ - P.z); if (!others.some(o => Math.hypot(t.headX - o.x, t.headZ - o.z) < d)) have++; } }
    if (have >= c.n || !c.list.length) return;
    const initial = have < c.n * 0.5;
    let tries = 0;
    let total = 0; for (const it of c.list) total += it.w;
    while (have < c.n && tries++ < (initial ? 24 : 6)) {
      let r = Math.random() * total, pick = c.list[0];
      for (const it of c.list) { r -= it.w; if (r <= 0) { pick = it; break; } }
      const e = pick.e;
      if (e.tunnel && Math.random() < 0.6) continue;   // Tunnelzüge sieht man kaum
      let dir = e.rule !== 0 ? e.rule : (Math.random() < 0.5 ? 1 : -1);
      const sd = Math.random() * e.len;
      const smp = this._smp; e.sample(dir > 0 ? sd : e.len - sd, smp);
      if (this._far(smp.x, smp.z) < (initial ? 110 : 280)) continue;
      const def = this._def(e, smp.x, smp.z, tctx ? tctx.hour : 12), { model, list } = this._draw(def); if (model.freight && e.len < 40) continue;
      const t = this._makeTrain(model, e, sd, dir, list, def);
      if (!t) continue;
      // Belegung prüfen: eigene Strecke und die Strecke voraus muss frei sein
      if (this._blocked(t)) continue;
      t.v = Math.min(model.v * 0.6, e.speed * 0.6);
      this.trains.push(t); have++;
      this._buildOcc();
    }
  }

  _blocked(t) {
    // Gleisfolge hinter dem Kopf
    for (const s of t.segs) if (s.e.occ.length) return true;
    // und 350 m voraus
    let ahead = t.segs[0].e.len - t.s, last = t.segs[0];
    const model = t.model;
    for (let g = 0; g < 14 && ahead < 350; g++) {
      const nx = this._chooseNext(model, last.e, last.dir);
      if (!nx) break;
      if (nx.e.occ.length) return true;
      ahead += nx.e.len; last = nx;
    }
    return false;
  }

  // ------------------------------------------------------------ Belegung
  _buildOcc() {
    for (const e of this._occEdges) e.occ.length = 0;
    this._occEdges.length = 0;
    for (const t of this.trains) {
      t.spans.length = 0;
      let rem = t.len + 3, pos = t.s;
      for (let k = 0; k < t.segs.length && rem > 0; k++) {
        const { e, dir } = t.segs[k];
        const cover = Math.min(pos, rem);
        const a = dir > 0 ? pos - cover : e.len - pos, b = dir > 0 ? pos : e.len - pos + cover;
        const sp = { t, e, dir, a, b };
        if (!e.occ.length) this._occEdges.push(e);
        e.occ.push(sp); t.spans.push(sp);
        rem -= cover;
        if (k + 1 < t.segs.length) pos = t.segs[k + 1].e.len;
      }
    }
  }

  // ------------------------------------------------------------ Strecke voraus
  _ensureRoute(t, dt) {
    if (t.noMore) { t.noMoreT += dt; if (t.noMoreT > 1.5) { t.noMore = false; t.noMoreT = 0; } else return; }
    let ahead = t.segs[0].e.len - t.s;
    for (const r of t.route) ahead += r.e.len;
    let last = t.route.length ? t.route[t.route.length - 1] : t.segs[0], guard = 0;
    while (ahead < LOOK && guard++ < 24) {
      if (last.e.dead) { t.noMore = true; break; }
      const nx = this._chooseNext(t.model, last.e, last.dir);
      if (!nx) { t.noMore = true; break; }
      t.route.push(nx); ahead += nx.e.len; last = nx;
    }
  }

  _lineLimit(t, e) {
    const M = t.model;
    return Math.min(M.v, e.speed * (M.kind === 0 ? M.v / 38 : 1.25));
  }

  // Haltepunkt voraus? (Kopfziel auf Bahnsteigmitte); gibt Entfernung des Kopfes bis zum Zielpunkt oder -1
  _findStop(t) {
    let acc = 0, k = -1;
    let e = t.segs[0].e, dir = t.segs[0].dir, pos = t.s;
    for (;;) {
      const sl = e.stopsList;
      if (sl && sl.length) {
        const n = sl.length;
        for (let ii = 0; ii < n; ii++) {
          const st = sl[dir > 0 ? ii : n - 1 - ii];
          if (t.served.has(st)) continue;
          const half = Math.min(t.len, st.len) / 2;
          const tt = dir > 0 ? st.s + half : e.len - (st.s - half);   // Zielkoordinate des Kopfes (Fahrtrichtung)
          const x = acc + (tt - (k < 0 ? pos : 0));
          if (x < -2.5) { t.served.add(st); continue; }   // schon vorbei
          let d = t.decide.get(st);
          if (d === undefined) {
            if (st.info === undefined && st.kind === 0) { const p = e.sample(st.s, this._smp2), g = this.world.toLonLat(p.x, p.z); st.land = landAt(g.lat, g.lon); st.info = st.land === 'DE' ? stationAt(g.lat, g.lon) : null; }
            d = stopsAt(t.model, st);
            t.decide.set(st, d);
          }
          if (!d) { if (x < 0) t.served.add(st); continue; }
          if (x < LOOK) { t.stopObj = st; return x; }
          return -1;
        }
      }
      acc += e.len - (k < 0 ? pos : 0);
      k++;
      const nx = t.route[k];
      if (!nx || acc > LOOK) return -1;
      e = nx.e; dir = nx.dir; pos = 0;
    }
  }

  // Abstand zum nächsten Hindernis voraus (anderer Zug, gesperrter Block); Infinity wenn frei
  _gapAhead(t) {
    let best = Infinity;
    // aktuelle Kante
    {
      const { e, dir } = t.segs[0];
      const hc = dir > 0 ? t.s : e.len - t.s;
      for (const o of e.occ) {
        if (o.t === t) continue;
        if (o.dir === dir) {
          if (dir > 0) { if (o.b < t.s - t.len * 0.5) continue; best = Math.min(best, Math.max(0, o.a - t.s)); }
          else { if (o.a > hc + t.len * 0.5) continue; best = Math.min(best, Math.max(0, hc - o.b)); }
        } else {
          // Gegenzug: sein Kopf liegt vor meinem Kopf
          if (dir > 0) { if (o.a < t.s - 2) continue; best = Math.min(best, Math.max(0, o.a - t.s) - 28); }
          else { if (o.b > hc + 2) continue; best = Math.min(best, Math.max(0, hc - o.b) - 28); }
        }
      }
    }
    // folgende Kanten
    let acc = t.segs[0].e.len - t.s;
    for (let k = 0; k < t.route.length && acc < LOOK; k++) {
      const { e, dir } = t.route[k];
      for (const o of e.occ) {
        if (o.t === t) continue;
        if (o.dir === dir) best = Math.min(best, acc + (dir > 0 ? o.a : e.len - o.b));
        else best = Math.min(best, acc - 18);
      }
      acc += e.len;
    }
    return best;
  }

  // Zielgeschwindigkeit
  _targetSpeed(t) {
    const M = t.model;
    let vt = M.v;
    // Streckenhöchstgeschwindigkeit und Bögen (Bremsweg-Kurve)
    {
      let e = t.segs[0].e, dir = t.segs[0].dir, pos = t.s, q = 0, k = 0;
      outer: for (;;) {
        const ll = this._lineLimit(t, e);
        for (let c = pos; c <= e.len + 0.01; c += 25) {
          const qq = q + (c - pos);
          if (qq > 330) break outer;
          const coord = dir > 0 ? Math.min(c, e.len) : Math.max(0, e.len - c);
          const vm = Math.min(ll, e.vmaxAt(coord));
          vt = Math.min(vt, Math.sqrt(vm * vm + 2 * M.brk * qq));
        }
        q += e.len - pos; pos = 0;
        const nx = t.route[k++]; if (!nx) break;
        e = nx.e; dir = nx.dir;
      }
    }
    // Haltestelle
    t.stopObj = null;
    t.dStop = this._findStop(t);
    if (t.stopObj && t.dStop > -2.5) { t.stopDist = t.dStop; vt = Math.min(vt, stopCurve(t.dStop, M.brk)); } else t.stopDist = -1;
    // Gleisende
    if (t.noMore) {
      let rest = t.segs[0].e.len - t.s;
      for (const r of t.route) rest += r.e.len;
      t.endDist = rest;
      vt = Math.min(vt, stopCurve(rest - 6, M.brk));
    } else t.endDist = -1;
    // Hindernisse
    const gap = this._gapAhead(t);
    t.gap = gap;
    if (gap < Infinity) vt = Math.min(vt, stopCurve(gap - 14 - (t.v > 8 ? t.v : 0) * 0.5, M.brk));
    if (t.hitT > 0) vt = 0;
    return vt;
  }

  // ------------------------------------------------------------ Simulation je Bild
  update(dt, P, tctx, origin, nightF) {
    if (!this.enabled) {
      if (this.trains.length) this.clear();
      for (const T of this.types.values()) { T.body.count = 0; T.far.count = 0; if (T.lw) T.lw.count = 0; if (T.lr) T.lr.count = 0; if (T.li) T.li.count = 0; }
      this.headPts.geometry.setDrawRange(0, 0); this.tailPts.geometry.setDrawRange(0, 0);
      this.closed.length = 0; this.collisions.length = 0; this.parked.length = 0; this.parkedT = 0; this.barriers.hide();
      return;
    }
    dt = Math.min(dt, 0.1);
    this.time += dt;
    this.foci = [P, ...this.others];
    if (this.puppets) this.puppets(dt);
    else {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) { this.spawnTimer = 0.4 / this.foci.length; this._spawnStep(P, tctx); }
      this._buildOcc();
      for (const t of this.trains) this._step(t, dt);
      // entfernen
      if (this.trains.some(t => t.dead)) {
        this.trains = this.trains.filter(t => !t.dead);
        this._buildOcc();
      }
      for (const t of this.trains) this._pose(t);
      this._updateCrossings();
    }
    this._parkedStep(dt, P, tctx);
    this._collide(P);
    this._render(origin, nightF, P);
    this.barriers.render(dt, P, origin);
  }

  _step(t, dt) {
    const M = t.model;
    if (t.headX !== 0 && this._far(t.headX, t.headZ) > this.radius + 450) { t.dead = true; return; }
    if (t.state === 'dwell') {
      t.v = 0; t.dwell -= dt;
      if (t.dwell <= 0) { t.state = 'run'; if (t.stopObj0) t.served.add(t.stopObj0); t.stopObj0 = null; }
      else return;
    }
    if (t.hitT > 0) t.hitT -= dt;
    this._ensureRoute(t, dt);
    const vt = this._targetSpeed(t);
    const emerg = t.hitT > 0;
    if (t.v > vt + 0.02) t.v = Math.max(vt, t.v - (emerg ? 2.6 : M.brk * 1.05) * dt);
    else if (t.v < vt) t.v = Math.min(vt, t.v + M.acc * dt * (1 - 0.45 * t.v / M.v));
    let ds = t.v * dt;
    // Ankunft am Halt
    if (t.stopObj && t.stopDist < 0.9 && t.v < 1.0) {
      ds = Math.max(0, t.stopDist);
      t.s += ds; t.v = 0; t.state = 'dwell'; t.waitT = 0;
      t.dwell = M.every ? 16 + Math.random() * 14 : 26 + Math.random() * 30;
      if (t.kind === 3) t.dwell = 12 + Math.random() * 10;
      t.stopObj0 = t.stopObj;
      this._advance(t, ds);
      return;
    }
    t.s += ds;
    this._advance(t, ds);
    // Warten / Endhalt
    if (t.v < 0.08) {
      t.waitT += dt;
      const far = this._far(t.headX, t.headZ) > 90;
      if (t.noMore && t.endDist >= 0 && t.endDist < 12 && t.waitT > 8) t.dead = true;
      else if (t.waitT > 45 && far) t.dead = true;
      else if (t.waitT > 150) t.dead = true;
    } else t.waitT = 0;
  }

  _advance(t, ds = 0) {
    let g = 0;
    while (g++ < 4 && t.s >= t.segs[0].e.len) {
      const nx = t.route[0];
      if (!nx || nx.e.dead) { ds -= t.s - Math.min(t.s, t.segs[0].e.len - 0.01); t.s = Math.min(t.s, t.segs[0].e.len - 0.01); t.v = 0; if (!nx) t.noMore = true; break; }
      t.s -= t.segs[0].e.len;
      t.segs.unshift(nx); t.route.shift();
    }
    // alte Kanten hinter dem Zug verwerfen
    let tot = t.s;
    for (let k = 1; k < t.segs.length; k++) { tot += t.segs[k].e.len; if (tot > t.len + 30) { t.segs.length = k + 1; break; } }
    const e = t.segs[0].e, d = t.segs[0].dir > 0 ? t.s : e.len - t.s;
    const p = e.sample(d, this._smp);
    t.headX = p.x; t.headY = p.y; t.headZ = p.z;
    t.dist += Math.max(0, ds); while (t.dist - t.mark >= t.step) { t.mark += t.step; t.trail.unshift(this._mark(t, t.dist - t.mark)); if (t.trail.length * t.step > t.len + TRAIL) t.trail.pop(); }
  }

  // ------------------------------------------------------------ Wagenpositionen
  _sampleBack(t, back, out) {
    let pos = t.s, rem = back, k = 0;
    for (;;) {
      const sg = t.segs[k];
      if (pos - rem >= 0 || k + 1 >= t.segs.length) {
        const c = Math.max(0, pos - rem);
        const p = sg.e.sample(sg.dir > 0 ? c : sg.e.len - c, out);
        out.tx *= sg.dir; out.tz *= sg.dir; out.slope *= sg.dir;
        return out;
      }
      rem -= pos; k++; pos = t.segs[k].e.len;
    }
  }

  _pose(t) {
    const a = this._smp, b = this._smp2;
    for (const c of t.cars) {
      this._sampleBack(t, c.c - c.pv, a);
      this._sampleBack(t, c.c + c.pv, b);
      this._bogies(c, a, b);
    }
    const h = t.cars[0];
    t.pseudo.hx = h.hx; t.pseudo.hz = h.hz; t.pseudo.v = t.v;
  }

  // Wagen auf seine beiden Drehgestelle (vorn a, hinten b) stellen
  _bogies(c, a, b) {
    let dx = a.x - b.x, dz = a.z - b.z, dl = Math.hypot(dx, dz);
    if (dl < 0.01) { dx = a.tx; dz = a.tz; dl = 1; }
    c.hx = dx / dl; c.hz = dz / dl;
    c.x = (a.x + b.x) / 2; c.z = (a.z + b.z) / 2; c.y = (a.y + b.y) / 2;
    c.pitch = Math.atan2(a.y - b.y, Math.max(0.5, dl));
  }

  // ------------------------------------------------------------ Bahnübergänge (für den Straßenverkehr)
  _updateCrossings() {
    this.closed.length = 0;
    for (const c of this.crossings) {
      c.shut = false;
      if (this.foci.every(P => Math.abs(c.x - P.x) > 700 || Math.abs(c.z - P.z) > 700)) continue;
      let shut = false;
      for (const t of this.trains) {
        const warn = Math.min(LOOK - 60, 60 + t.v * 15);
        let acc = 0, k = -1, e = t.segs[0].e, dir = t.segs[0].dir, pos = t.s;
        for (;;) {
          if (e === c.e) {
            const tc = dir > 0 ? c.s : e.len - c.s;
            const x = acc + (tc - (k < 0 ? pos : 0));
            if (x > -(t.len + 8) && x < warn) shut = true;
            break;
          }
          acc += e.len - (k < 0 ? pos : 0);
          if (acc > warn + 50) break;
          k++;
          const nx = t.route[k]; if (!nx) break;
          e = nx.e; dir = nx.dir; pos = 0;
        }
        if (shut) break;
        // Kanten, auf denen der Zug mit dem Ende noch steht (Schweif)
        for (let kk = 1; kk < t.segs.length && !shut; kk++) if (t.segs[kk].e === c.e) {
          // Gleis hinter dem Kopf: Schweif liegt noch auf der Kante
          let back = t.s; for (let j = 1; j < kk; j++) back += t.segs[j].e.len;
          const sg = t.segs[kk], tc = sg.dir > 0 ? c.s : sg.e.len - c.s;
          // Abstand des Zugendes: Zuglänge - (back + Strecke auf der Kante bis zum Übergang gerechnet vom Kantenende)
          const fromEnd = sg.e.len - tc;
          if (back + fromEnd < t.len + 8) shut = true;
        }
        if (shut) break;
      }
      if (shut) { c.shut = true; this.closed.push(c); }
    }
  }

  // ------------------------------------------------------------ Kollision mit dem Spieler
  _collide(P) { this.collisions.length = 0; for (const B of boxes(P)) this._collideBox(B); }
  _collideBox(P) {
    const still = this._still || (this._still = { cars: null, pseudo: { hx: 0, hz: 1, v: 0 }, headX: 0, headZ: 0, len: 0 }); still.cars = this.parked; still.headX = P.x; still.headZ = P.z;
    for (const t of this.parked.length ? [...this.trains, still] : this.trains) {
      if (Math.abs(t.headX - P.x) > t.len + 40 || Math.abs(t.headZ - P.z) > t.len + 40) continue;
      for (const c of t.cars) {
        const dx = c.x - P.x, dz = c.z - P.z;
        if (Math.abs(dx) > c.L / 2 + 14 || Math.abs(dz) > c.L / 2 + 14) continue;
        if (Math.abs(c.y - (P.y || 0)) > 3.5) continue;
        const sp = CAR_SPECS[c.t], cr = sp.W * 0.5, pr = P.w * 0.5;
        const offs = spine(c.L, sp.W), poffs = spine(P.len, P.w);
        let best = null;
        for (const o of offs) {
          const cx = c.x + c.hx * o, cz = c.z + c.hz * o;
          for (const po of poffs) {
            const qx = P.x + P.hx * po, qz = P.z + P.hz * po;
            const ddx = qx - cx, ddz = qz - cz, d = Math.hypot(ddx, ddz), pen = cr + pr - d;
            if (pen > 0 && (!best || pen > best.pen)) best = { pen, nx: d > 1e-4 ? ddx / d : 1, nz: d > 1e-4 ? ddz / d : 0, v: t.pseudo };
          }
        }
        if (best) { this.collisions.push(best); if (t.model) t.hitT = 6; }
      }
    }
  }

  // ------------------------------------------------------------ Abgestellte Züge: die nächsten Wagen zeigen (alle halbe Sekunde neu gewählt)
  _parkedStep(dt, P, tctx) {
    this.parkedT -= dt; if (this.parkedT > 0) return; this.parkedT = 0.5; const R = 900, near = [];
    for (const rec of this.tiles.values()) {
      const t = rec.tile; if (!rec.stab.length || P.x < t.ox - R || P.x > t.ox + t.size + R || P.z < t.oz - R || P.z > t.oz + t.size + R) continue;
      if (!rec.cars) { rec.cars = []; for (const tr of rec.stab) rec.cars.push(...fillTrack(tr, t.ox, t.oz, (x, z) => this.world.toLonLat(x, z))); }
      for (const c of rec.cars) { const d = (c.x - P.x) * (c.x - P.x) + (c.z - P.z) * (c.z - P.z); if (d < R * R) { c.d = d; near.push(c); } }
    }
    near.sort((a, b) => a.d - b.d); near.length = Math.min(near.length, this.parkedMax); this.parked = near;
  }

  // ------------------------------------------------------------ Darstellung
  _render(origin, nightF, P) {
    for (const T of this.types.values()) { T.used = 0; T.usedFar = 0; T.usedW = 0; T.usedR = 0; }
    const px = P ? P.x : origin.x, pz = P ? P.z : origin.z, lod2 = this.lodDist * this.lodDist;
    const m4 = this._m4, q = this._q, e = this._e, p = this._p, s = this._s;
    const night = nightF > 0.05;
    const hp = this.headPts.geometry.attributes.position.array, tp = this.tailPts.geometry.attributes.position.array;
    let nh = 0, nt = 0, fresh = 1;
    for (const t of this.trains) {
      const nc = t.cars.length; if (Math.abs(t.headX - px) > 2200 || Math.abs(t.headZ - pz) > 2200) continue;   // bei einem entfernten Mitspieler
      for (let i = 0; i < nc; i++) {
        const c = t.cars[i], T = this.types.get(c.t) || (fresh-- > 0 ? this._type(c.t) : null);   // höchstens ein neuer Wagentyp je Bild (kein Ruckeln)
        if (!T || T.used >= CAP_CARS) continue;
        e.set(c.flip ? -c.pitch : c.pitch, Math.atan2(-c.hx, -c.hz) + (c.flip ? Math.PI : 0), 0, 'YXZ');
        q.setFromEuler(e);
        p.set(c.x - origin.x, c.y, c.z - origin.z);
        m4.compose(p, q, s);
        const near = (c.x - px) * (c.x - px) + (c.z - pz) * (c.z - pz) <= lod2;
        if (near) T.body.setMatrixAt(T.used - T.usedFar, m4); else { T.far.setMatrixAt(T.usedFar, m4); T.usedFar++; }
        // Leuchten: Spitzenlicht am Kopf, Schlusslicht am Ende, Innenlicht nachts
        if (i === 0 && T.lw) { T.lw.setMatrixAt(T.usedW++, m4); }
        if (i === nc - 1 && T.lr) {
          if (!c.flip) { e.set(-c.pitch, Math.atan2(-c.hx, -c.hz) + Math.PI, 0, 'YXZ'); q.setFromEuler(e); m4.compose(p, q, s); }   // Wagen ohne Führerstand: Schlusslicht am hinteren Ende
          T.lr.setMatrixAt(T.usedR++, m4); if (!c.flip) { e.set(c.pitch, Math.atan2(-c.hx, -c.hz), 0, 'YXZ'); q.setFromEuler(e); m4.compose(p, q, s); }
        }
        if (night && T.li) T.li.setMatrixAt(T.used, m4);
        T.used++;
        // Leuchtpunkte
        if (night && (i === 0 || i === nc - 1)) {
          const lamps = i === 0 ? T.car.headLamps : T.car.tailLamps;
          const sgn = i === 0 ? 1 : -1;
          const arr = i === 0 ? hp : tp;
          let idx = i === 0 ? nh : nt;
          if (lamps && idx < this.cap * 3 * 2) {
            const rx = -c.hz, rz = c.hx;
            for (const [lx, ly] of lamps) {
              const fx = c.x + c.hx * (c.L / 2) * sgn, fz = c.z + c.hz * (c.L / 2) * sgn;
              arr[idx * 3] = fx + rx * lx - origin.x; arr[idx * 3 + 1] = c.y + ly; arr[idx * 3 + 2] = fz + rz * lx - origin.z;
              idx++;
            }
            if (i === 0) nh = idx; else nt = idx;
          }
        }
      }
    }
    // abgestellte Wagen: ohne Licht
    for (const T of this.types.values()) T.lit = T.used;
    for (const c of this.parked) {
      const T = this.types.get(c.t) || (fresh-- > 0 ? this._type(c.t) : null); if (!T || T.used >= CAP_CARS) continue; e.set(c.flip ? -c.pitch : c.pitch, Math.atan2(-c.hx, -c.hz) + (c.flip ? Math.PI : 0), 0, 'YXZ'); q.setFromEuler(e); p.set(c.x - origin.x, c.y, c.z - origin.z); m4.compose(p, q, s);
      if ((c.x - px) * (c.x - px) + (c.z - pz) * (c.z - pz) <= lod2) T.body.setMatrixAt(T.used - T.usedFar, m4); else T.far.setMatrixAt(T.usedFar++, m4); T.used++;
    }
    const put = (m, n) => { if (!m) return; m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true; };
    for (const [id, T] of this.types) {
      put(T.body, T.used - T.usedFar); put(T.far, T.usedFar); put(T.lw, T.usedW); put(T.lr, T.usedR); put(T.li, night ? T.lit : 0);
      // lange nicht gebrauchte Wagentypen freigeben
      if (T.used) T.seen = this.time; else if (this.types.size > 40 && this.time - (T.seen || 0) > 45) { for (const m of [T.body, T.far, T.lw, T.lr, T.li]) if (m) { this.group.remove(m); m.geometry.dispose(); m.dispose(); } this.types.delete(id); }
    }
    this.headPts.geometry.setDrawRange(0, nh); this.tailPts.geometry.setDrawRange(0, nt);
    this.headPts.geometry.attributes.position.needsUpdate = true; this.tailPts.geometry.attributes.position.needsUpdate = true;
    this.headPts.material.opacity = Math.min(1, nightF * 1.3); this.tailPts.material.opacity = Math.min(1, nightF * 1.3);
  }

  // ------------------------------------------------------------ Hilfen für Tests/Anzeige
  // Zug sofort in der Nähe des Spielers aufstellen (Test/Demo): modelKey z. B. 'hh474'
  spawnNear(P, tctx, kind, modelKey, minD = 60, maxD = 900) {
    let best = null, bd = 1e9;
    for (const rec of this.tiles.values()) for (const e of rec.edges) {
      if (e.service || e.tunnel || e.kind !== kind || e.len < 120) continue;
      const mi = Math.floor(e.n / 2), d = Math.hypot(e.pts[mi * 3] - P.x, e.pts[mi * 3 + 2] - P.z);
      if (d > minD && d < maxD && d < bd && !e.occ.length) { bd = d; best = e; }
    }
    if (!best) return null;
    const model = this._modelFor(kind, tctx, modelKey);
    const dir = best.rule !== 0 ? best.rule : 1;
    const sd = Math.min(best.len - 5, Math.max(0, best.len * 0.5 + 20));
    const t = this._makeTrain(model, best, sd, dir);
    if (!t) return null;
    t.v = 0;
    this.trains.push(t);
    return t;
  }
}
