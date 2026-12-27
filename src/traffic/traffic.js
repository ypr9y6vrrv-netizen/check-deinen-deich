// KI-Verkehr auf dem echten Straßennetz: Folgefahren (Intelligent Driver Model), Spurwechsel, Einordnen, Abbiegen auf Bögen,
// Vorfahrt (Ampel, größere Straße, rechts vor links, Gegenverkehr beim Linksabbiegen), Reißverschluss an Auffahrten.
// Bezugspunkt eines Fahrzeugs auf der Strecke ist die Vorderachse (v.s); Hinterachse, Auflieger und Nachläufer rollen ihr nach
// (Schleppkurve), dadurch knicken Sattelzüge und Gelenkbusse in Kurven wie echte.
import * as THREE from 'three';
import { laneOffset } from '../shared/roadclasses.js';
import { carType } from '../vehicles/street.js';
import { truckType } from '../vehicles/trucks.js';
import { spine, boxes } from '../shared/umriss.js';
import { busType } from '../vehicles/buses.js';
import { TypeSet, contactList, poolList } from '../vehicles/instances.js';
import { innerEdge } from '../world/signals.js';
import { pickCar, pickTruck, pickBus, lookCode } from './mix.js';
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

const CELL = 40, HASH = 100003, MAX_ALL = 440; let VID = 0;   // MAX_ALL: Fahrzeuge insgesamt, wenn Mitspieler weit verstreut sind
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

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
    this.world = world; this.vehicles = []; this.enabled = true; this.density = 1;
    this.maxVehicles = 140;
    this.cap = Infinity;        // Performance-Modus: Obergrenze unabhängig von der Einstellung
    this.radius = 900; this.spawnTimer = 0; this.lht = false; this.t = 0; this.stamp = 0;
    this.lodNear = 34; this.lodFar = 170;   // volle Details bis …, vereinfacht bis …, dahinter Fernmodell
    this.camera = null;         // gesetzt: Fahrzeuge hinter der Kamera werden nicht gezeichnet
    this.busService = true;     // Linienbusse (gehören zum ÖPNV-Schalter)
    this.busShare = 1;          // Dichte der Busse (ÖPNV-Dichteregler)
    this.group = new THREE.Group(); scene.add(this.group);
    this.sets = new Map();      // Fahrzeugtyp (Bauart, bei Bussen mit Zweitfarbe und Linie) → Instanzlisten
    this.build = 4;             // so viele neue Fahrzeugtypen dürfen gerade gebaut werden (sonst wird einer der vorhandenen genommen)
    this.shadows = contactList(this.group); this.pool = poolList(this.group);
    this._cols = new Map(); this.hash = new Map(); this.collisions = [];
    // Lichthöfe um Scheinwerfer und Rückleuchten bei Nacht
    const glow = makeGlowTexture(), max = 260;
    const mkPts = (size) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(max * 6), 3)); g.setDrawRange(0, 0);
      const m = hdrGlow(new THREE.PointsMaterial({ size, map: glow, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false })), p = new THREE.Points(g, m); p.frustumCulled = false; this.group.add(p); return p;
    };
    this.maxPts = max; this.headPts = mkPts(2.6); this.tailPts = mkPts(1.6); this.bluePts = mkPts(3.4); this.bluePts.material.opacity = 0.9;
    this._m4 = new THREE.Matrix4(); this._mS = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1); this._dir = new THREE.Vector3(); this._sc = new THREE.Vector3();
    this._a = {}; this._b = {}; this._c = {};
    // Online: others = Autos der Mitspieler, um die herum dieser Rechner mitrechnet; puppets = Fahrzeuge kommen vom Gastgeber (battle/shared.js)
    this.others = []; this.obstacles = []; this.puppets = null; this.turn = 0; this.crowd = 1;
    this.extra = [];   // Streifenwagen der Verfolgung (real/police.js): fahren selbst, werden hier nur gezeichnet und auf Zusammenstöße geprüft
    const gone = (t) => { for (const v of this.vehicles) if (v.e && v.e.tile === t) v.dead = true; }; world.on('tileRemoved', gone); world.on('netRemoved', gone);
  }

  _color(hex) { let c = this._cols.get(hex); if (!c) this._cols.set(hex, c = new THREE.Color(hex)); return c; }

  _key(kind, q) { return kind === 'bus' ? q.model + '|' + q.accent + '|' + q.line : q.name; }
  // Instanzlisten eines Fahrzeugtyps; null, wenn der Typ gerade nicht gebaut werden darf
  _set(kind, q) {
    const key = this._key(kind, q); let S = this.sets.get(key); if (S) return S;
    if (this.build < 1) return null; this.build--;
    const type = kind === 'bus' ? busType(q.model, q.line || ' ', q.nr || ' ') : kind === 'truck' ? truckType(q.name) : carType(q.name);
    this.sets.set(key, S = new TypeSet(this.group, type, kind === 'bus' ? q.accent : undefined)); S.kind = kind; S.name = q.name; return S;
  }
  _anySet(kind) { const L = [...this.sets.values()].filter(q => q.kind === kind); return L.length ? L[Math.floor(Math.random() * L.length)] : null; }

  clear() { this.vehicles.length = 0; this.collisions = []; }
  used(id) { VID = Math.max(VID, id); }   // Nummern bis id sind vergeben
  lhtOf(e) { return e.tile && e.tile.lht; }
  _side(e) { return this.lhtOf(e) ? -1 : 1; }
  _laneOff(e, lane) { return laneOffset(e, Math.min(lane, e.lanes - 1)) * this._side(e); }

  // ---------- Strecke
  // Höhe der Fahrbahn `back` Meter hinter der Vorderachse (auch über die letzten Kanten zurück)
  _yAt(v, back) {
    let d = v.s - back, e = v.e, dir = v.dir, i = v.hist.length - 1;
    while (d < 0 && i >= 0) { const h = v.hist[i--]; e = h.e; dir = h.dir; d += e.len; }
    const q = e.sample(dir > 0 ? d : e.len - d, this._c); return d < 0 ? q.y + d * q.slope * dir : q.y;
  }
  // Fahrtrichtung einer Kante an ihrem Anfang/Ende in Fahrtrichtung
  _tan(e, dir, atEnd, out) { e.sample((atEnd ? dir > 0 : dir < 0) ? e.len : 0, out); out.tx *= dir; out.tz *= dir; return out; }

  // Übergang zur nächsten Kante planen: Bogenlängen vor/nach dem Knoten, Winkel (rechts positiv), Tempo, Zielspur
  _plan(v) {
    const e = v.e, n = v.next, ne = n.e, A = this._tan(e, v.dir, true, this._a), B = this._tan(ne, n.dir, false, this._b);
    const cr = A.tx * B.tz - A.tz * B.tx, dot = A.tx * B.tx + A.tz * B.tz, ang = Math.atan2(cr, dot), abs = Math.abs(ang), left = this._side(e) * ang < 0;
    const lane = this._laneTo(v, v.lane, e, n), la = v.lat, lb = this._laneOff(ne, lane); let cA, cB, vt = 99;
    if (abs > 0.35 && abs < 2.6) {
      const Dx = A.x - B.x - A.tz * la + B.tz * lb, Dz = A.z - B.z + A.tx * la - B.tx * lb, u = -(Dx * B.tz - Dz * B.tx) / cr, w = -(Dx * A.tz - Dz * A.tx) / cr;
      const R = (v.truck ? 9.5 : 6) + (left ? 3.5 : 0) + (abs < 0.9 ? 6 : 0), leg = Math.min(16, R * Math.tan(abs / 2)); cA = leg - u; cB = leg + w; vt = Math.sqrt((v.truck ? 1.6 : 2.9) * Math.max(4, leg / Math.tan(abs / 2)));
    } else if (abs >= 2.6) { cA = cB = 3; vt = 2.6; } else { const c = e.ramp !== ne.ramp ? clamp(v.v * 1.15, 9, 46) : clamp(v.v * 0.75, 5, 30); cA = cB = c; if (abs > 0.12) vt = Math.sqrt((v.truck ? 1.8 : 3.2) * c / Math.tan(abs / 2)); }
    cA = clamp(cA, 1.5, Math.max(1.5, e.len - 0.5)); cB = clamp(cB, Math.min(1.5, ne.len * 0.9), Math.max(Math.min(1.5, ne.len * 0.9), ne.len * (ne.len < 12 ? 0.7 : 0.48)));
    return (v.plan = { n, lane, lb, ang, cA, cB, vt, turn: abs > 0.35 || (ne.ramp && !e.ramp) ? (abs > 0.35 ? (ang > 0 ? 1 : -1) : this._side(e)) : 0 });
  }
  // Bogen (quadratische Bézierkurve) von der jetzigen Spur zur Spur der nächsten Kante
  _curve(v) {
    const P = v.plan, e = v.e, ne = P.n.e, s0 = Math.min(v.s, e.len - 0.05), cA = e.len - s0, a = e.sample(v.dir > 0 ? s0 : e.len - s0, this._a), b = ne.sample(P.n.dir > 0 ? P.cB : ne.len - P.cB, this._b);
    const ax = a.tx * v.dir, az = a.tz * v.dir, bx = b.tx * P.n.dir, bz = b.tz * P.n.dir, la = v.lat * v.dir, lb = P.lb * P.n.dir, x0 = a.x + a.rx * la, z0 = a.z + a.rz * la, x2 = b.x + b.rx * lb, z2 = b.z + b.rz * lb, cr = ax * bz - az * bx, Dx = x2 - x0, Dz = z2 - z0, ch = Math.hypot(Dx, Dz);
    let x1 = (x0 + x2) / 2, z1 = (z0 + z2) / 2;
    if (Math.abs(P.ang) >= 2.6) { x1 += ax * (cA + 4); z1 += az * (cA + 4); }
    else if (Math.abs(cr) > 0.02) { const p = (Dx * bz - Dz * bx) / cr, q = (Dx * az - Dz * ax) / cr; if (p > 0.05 * ch && q > 0.05 * ch && p < 3 * ch && q < 3 * ch) { x1 = x0 + ax * p; z1 = z0 + az * p; } }
    // Bogenlänge in acht Schritten: gleichmäßiges Tempo auf der Kurve
    const cum = [0]; let len = 0, qx = x0, qz = z0; for (let i = 1; i <= 8; i++) { const t = i / 8, k = 1 - t, X = k * k * x0 + 2 * k * t * x1 + t * t * x2, Z = k * k * z0 + 2 * k * t * z1 + t * t * z2; len += Math.hypot(X - qx, Z - qz); cum.push(len); qx = X; qz = Z; }
    v.cv = { x0, z0, x1, z1, x2, z2, s0, cA, cB: P.cB, on: false, lat: P.lb, lane: P.lane, vt: P.vt, turn: P.turn, len: Math.max(0.5, len), cum };
  }
  // Lage der Vorderachse: v.fx, v.fz und Fahrtrichtung v.tx, v.tz
  _front(v) {
    const C = v.cv;
    if (C) {
      const u = C.on ? 0.5 + 0.5 * v.s / C.cB : 0.5 * (v.s - C.s0) / C.cA;
      if (u < 1) {
        const g = u * C.cum[8]; let i = 1; while (i < 8 && C.cum[i] < g) i++; const t = (i - 1 + (g - C.cum[i - 1]) / Math.max(1e-6, C.cum[i] - C.cum[i - 1])) / 8;
        const k = 1 - t, a = k * k, b = 2 * k * t, c = t * t; v.fx = a * C.x0 + b * C.x1 + c * C.x2; v.fz = a * C.z0 + b * C.z1 + c * C.z2;
        const dx = k * (C.x1 - C.x0) + t * (C.x2 - C.x1), dz = k * (C.z1 - C.z0) + t * (C.z2 - C.z1), l = Math.hypot(dx, dz); if (l > 1e-6) { v.tx = dx / l; v.tz = dz / l; } return;
      }
      v.cv = null; v.lat = C.lat;
    }
    const p = v.e.sample(v.dir > 0 ? v.s : v.e.len - v.s, this._a), l = v.lat * v.dir; v.fx = p.x + p.rx * l; v.fz = p.z + p.rz * l; v.tx = p.tx * v.dir; v.tz = p.tz * v.dir;
  }
  // Alle Teile nachziehen; init: gestreckt hinter die Vorderachse stellen
  _pose(v, init) {
    this._front(v); const P = v.type.parts; let ax = v.fx, az = v.fz, ay = this._yAt(v, 0), back = 0;
    for (let i = 0; i < P.length; i++) {
      const T = P[i], q = v.parts[i], L = T.zB - T.zA; let hx = v.tx, hz = v.tz;
      if (!init) { const dx = ax - q.rx, dz = az - q.rz, d = Math.hypot(dx, dz); if (d > 1e-6) { hx = dx / d; hz = dz / d; } } else if (i) { hx = v.parts[0].hx; hz = v.parts[0].hz; }
      q.rx = ax - hx * L; q.rz = az - hz * L; q.hx = hx; q.hz = hz; back += L; const ry = this._yAt(v, back); q.sl = (ay - ry) / L;
      q.x = q.rx + hx * T.zB; q.z = q.rz + hz * T.zB; q.y = ry + q.sl * T.zB; ax = q.x - hx * T.zH; az = q.z - hz * T.zH; ay = q.y - q.sl * T.zH; back += T.zH - T.zB;
    }
    this._ends(v);
  }
  // Mitte, vorderes und hinteres Ende aus der Lage der Teile
  _ends(v) {
    const P = v.type.parts, a = v.parts[0], T = P[0], b = v.parts[P.length - 1], U = P[P.length - 1]; v.nx = a.x - a.hx * T.z0; v.nz = a.z - a.hz * T.z0; v.ex = b.x - b.hx * U.z1; v.ez = b.z - b.hz * U.z1;
    v.x = (v.nx + v.ex) / 2; v.z = (v.nz + v.ez) / 2; v.y = a.y; v.hx = a.hx; v.hz = a.hz; v.slope = a.sl;
  }

  // Strecke voraus festlegen (mindestens etwa 120 m, höchstens 7 Kanten); v.next ist die nächste Kante
  _extend(v) {
    let ahead = v.e.len - v.s, e = v.e, dir = v.dir; for (const n of v.route) { ahead += n.e.len; e = n.e; dir = n.dir; }
    while (ahead < 120 && v.route.length < 7) { const n = this._pick(v, e, dir); if (!n) break; v.route.push(n); ahead += n.e.len; e = n.e; dir = n.dir; }
    v.next = v.route[0] || null;
  }
  // Eine Kante nach e aussuchen: { e, dir, side (Blinker), ang, vt (Tempo beim Abbiegen), leg (Bogenlänge), v0 }
  _pick(v, e, dir) {
    const node = dir > 0 ? e.nodeB : e.nodeA, exits = this.world.graph.exits(e, dir > 0), A = this._tan(e, dir, true, this._a), ax = A.tx, az = A.tz; let n;
    if (!exits.length) {
      // Sackgasse: auf Straßen mit beiden Richtungen wenden (nicht am Rand der geladenen Karte)
      if (e.oneway || !node || node.clip || v.truck) return null; n = { e, dir: -dir };
    } else {
      let total = 0; const ws = exits.map(x => {
        const ne = x.e, B = this._tan(ne, x.dir, false, this._b), cos = ax * B.tx + az * B.tz; let w = (ne.traffic + 0.04) * Math.pow(0.15 + 0.85 * Math.max(0, cos), 2);
        if (cos < -0.3) w *= 0.02;
        if (e.cls === 'motorway' && !e.ramp && ne.ramp) w *= 0.12;
        if (ne.traffic === 0) w *= 0.05;
        if (v.bus) w *= ne.busStops ? 4 : (ne.cls === 'primary' || ne.cls === 'secondary' || ne.cls === 'tertiary') ? 1 : ne.cls === 'motorway' || ne.cls === 'service' ? 0.03 : 0.2;
        else if (v.truck && ne.rank <= 4) w *= v.len > 13 ? 0.06 : 0.4;
        total += w; return w;
      });
      let r = Math.random() * total, k = 0; for (; k < exits.length - 1; k++) { r -= ws[k]; if (r <= 0) break; } n = exits[k];
    }
    const ne = n.e, B = this._tan(ne, n.dir, false, this._b), ang = Math.atan2(ax * B.tz - az * B.tx, ax * B.tx + az * B.tz), abs = Math.abs(ang), S = this._side(e), left = S * ang < 0;
    n.ang = ang; n.side = abs > 0.35 ? (ang > 0 ? 1 : -1) : ne.ramp && !e.ramp ? S : 0; n.v0 = this._desired(ne, v.truck, v.bus) * (v.blue ? 1.15 : 1); n.vt = 99; n.leg = 0; n.mv = null;
    if (abs >= 2.6) { n.vt = 2.6; n.leg = 3; } else if (abs > 0.35) { n.leg = Math.min(16, ((v.truck ? 9.5 : 6) + (left ? 3.5 : 0) + (abs < 0.9 ? 6 : 0)) * Math.tan(abs / 2)); n.vt = Math.sqrt((v.truck ? 1.6 : 2.9) * Math.max(4, n.leg / Math.tan(abs / 2))); }
    return n;
  }
  // Spur auf der nächsten Kante: zum Abbiegen innen bzw. außen, sonst möglichst dieselbe
  _laneTo(v, lane, e, n) {
    const ne = n.e, abs = Math.abs(n.ang); let l = Math.min(lane, ne.lanes - 1); if (abs > 0.5) l = this._side(e) * n.ang < 0 ? ne.lanes - 1 : 0; return v.truck ? Math.min(l, ne.lanes >= 3 ? 1 : 0) : l;
  }

  _desired(e, truck, bus) {
    let v = e.speed / 3.6; const lim = e.limit || 0;   // Limit wie ausgeschildert (shared/limits.js), 0: keins
    if (lim) v = Math.min(v, lim / 3.6);
    if (e.cls === 'motorway' && !e.ramp && e.speed >= 130) v = truck ? 85 / 3.6 : lim ? (lim - 8 + Math.random() * 20) / 3.6 : (115 + Math.random() * 60) / 3.6;   // ohne Tempolimit: breite Verteilung
    if (truck) v = Math.min(v, bus ? 80 / 3.6 : 85 / 3.6);
    return v * (0.9 + Math.random() * 0.2);
  }

  // ---------- Einsetzen
  _spawn(edge, s, player, tc) {
    const lon = tc.lon, lat = tc.lat, urban = edge.urban || 0, hour = ((tc.hour % 24) + 24) % 24;
    const truckW = (TRUCK_SHARE[edge.cls] || 0.02) * trafficFactor(tc.hour, tc.weekday, true, lon, lat) / Math.max(0.15, trafficFactor(tc.hour, tc.weekday, false, lon, lat));
    let kind = Math.random() < Math.min(0.5, truckW) ? 'truck' : 'car', bs = null, q = null;
    // Linienbusse: bevorzugt auf Straßen mit Haltestellen (aus den Kartendaten), nachts seltener; Reisebusse auf Fernstraßen
    if (this.busService && kind === 'car' && !edge.service && !edge.ramp && !edge.tunnel) {
      if (edge.cls === 'motorway' || edge.cls === 'trunk') { if (Math.random() < 0.02 * this.busShare) { kind = 'bus'; q = pickBus(lat, lon, edge, 'reise'); } }
      else {
        const night = hour >= 1 && hour < 4.5 ? 0.25 : hour >= 22 || hour < 5.5 ? 0.6 : 1, stops = edge.busStops;
        const share = stops && stops.length ? 0.62 : urban > 0.5 && (edge.cls === 'primary' || edge.cls === 'secondary') ? 0.09 : urban > 0.4 && edge.cls === 'tertiary' ? 0.03 : 0.012;
        if (Math.random() < share * night * this.busShare) { kind = 'bus'; if (stops && stops.length) bs = stops[Math.floor(Math.random() * stops.length)]; q = pickBus(lat, lon, edge, !bs && tc.weekday < 5 && lon < -50 && (hour > 6.5 && hour < 9 || hour > 13.5 && hour < 16.5) && Math.random() < 0.6 ? 'schule' : 'linie'); }
      }
    }
    if (!q) q = kind === 'truck' ? pickTruck(lat, lon, edge) : pickCar(lat, lon, edge);
    const set = this._set(kind, q) || (kind === 'bus' ? null : this._anySet(kind)); if (!set) return null;
    const T = set.type, P0 = T.parts[0], fo = P0.zA - P0.z0, truck = kind !== 'car';
    let dir = edge.oneway === -1 ? -1 : edge.oneway === 1 ? 1 : (Math.random() < 0.5 ? 1 : -1);
    if (bs) { dir = bs.dir; const prog = dir > 0 ? bs.s : edge.len - bs.s; s = prog - (30 + Math.random() * 90); }   // vor der Haltestelle in deren Fahrtrichtung
    const sb = dir > 0 ? edge.stopB : edge.stopA; s = clamp(s, Math.min(edge.len * 0.5, T.L - fo), Math.max(edge.len * 0.5, edge.len - sb - fo - 2));
    let lane = Math.floor(Math.random() * edge.lanes); if (truck) lane = Math.min(lane, edge.lanes >= 3 ? 1 : 0);
    if (set.name && set.name !== q.name) q = { ...q, name: set.name };
    const v = this._make(set, kind, q, edge, dir, s, lane); v.drl = Math.random() < 0.7 ? 0.45 : 0; v.blue = (q.name === 'rettung' || q.name === 'feuerwehr' || q.name === 'polizei' || q.name === 'police') && Math.random() < 0.3;
    v.v0 = this._desired(edge, truck, v.bus) * (v.blue ? 1.15 : 1); v.v = v.v0 * 0.85;
    for (const o of this.vehicles) { if (Math.abs(o.x - v.x) < 40 && Math.abs(o.z - v.z) < 40 && Math.hypot(o.x - v.x, o.z - v.z) < (v.len + o.len) / 2 + 9) return null; }
    for (const p of this.foci || (player ? [player] : [])) if (Math.hypot(p.x - v.x, p.z - v.z) < 25 + v.len / 2) return null;
    this._extend(v); this.vehicles.push(v); return v;
  }
  // Fahrzeug an einer Stelle der Strecke aufstellen (noch ohne Weg und Tempo); look: Aussehen als Zahlenfolge für Mitspieler
  _make(set, kind, q, edge, dir, s, lane) {
    const T = set.type, P0 = T.parts[0], fo = P0.zA - P0.z0, truck = kind !== 'car';
    const v = {
      id: ++VID, set, type: T, kind, truck, bus: kind === 'bus', line: kind === 'bus' && q.model !== 'reise' && q.model !== 'schul', e: edge, dir, s, lane, lat: this._laneOff(edge, lane), v: 0, a: 0, len: T.L, w: T.W, fo, back: T.L - fo, hist: [], parts: T.parts.map(() => ({ x: 0, y: 0, z: 0, rx: 0, rz: 0, hx: 0, hz: 1, sl: 0 })),
      route: [], next: null, plan: null, cv: null, regs: [], pm: null, zip: null, block: 0, free: 0, ddt: 0, sig: 0, wait: 0, crashed: 0, timer: Math.random(), dead: false, dwell: 0, served: null, stopWait: 0, nick: 0, ph: Math.random(), drl: 0, blue: false, look: lookCode(kind, q),
      color: this._color(q.color), color2: this._color(q.color2 || q.color), tx: 0, tz: 1, fx: 0, fz: 0,
    };
    this._pose(v, true); return v;
  }

  // Nächste Haltestelle voraus (eigene Kante, sonst die nächste): rem = Weg, bis die vordere Tür am Mast steht
  _busStopAhead(v) {
    const off = 0.95 - v.fo - v.s, e = v.e; let best = null;
    const scan = (E, dir, base) => { if (E.busStops) for (const bs of E.busStops) { if (bs.dir !== dir || v.served === bs) continue; const rem = base + (dir > 0 ? bs.s : E.len - bs.s) + off; if (rem > -2.5 && (!best || rem < best.rem)) best = { bs, rem }; } };
    scan(e, v.dir, 0); let base = e.len; for (const n of v.route) { if (best || base - v.s > 110) break; scan(n.e, n.dir, base); base += n.e.len; } return best;
  }

  // Ziel-Anzahl und Kandidaten-Kanten
  // Mit mehreren Spielern gehört jede Straße zum nächsten von ihnen (others); all: Gewicht des ganzen Umkreises
  _candidates(px, pz, tc, others = []) {
    const R = this.radius, out = [], fCar = trafficFactor(tc.hour, tc.weekday, false, tc.lon, tc.lat), fTruck = trafficFactor(tc.hour, tc.weekday, true, tc.lon, tc.lat); let total = 0, all = 0;
    for (const t of this.world.roadTiles()) {
      if (px < t.ox - R || px > t.ox + t.size + R || pz < t.oz - R || pz > t.oz + t.size + R) continue;
      for (const e of t.edges) {
        if (!e.traffic || e.len < 9) continue; const m = Math.floor(e.n / 2) * 3, d = Math.hypot(e.pts[m] - px, e.pts[m + 2] - pz); if (d > R) continue;
        const share = TRUCK_SHARE[e.cls] || 0.02, f = fCar * (1 - share) + fTruck * share; let w = e.len / 1000 * (DENS[e.cls] || 1) * (e.oneway ? e.lanes : e.lanes * 2) * f;
        if (e.cls !== 'motorway' && e.cls !== 'trunk') w *= 0.35 + 0.9 * e.urban; if (e.busStops && this.busService) w *= 2.2;   // Linienstraßen: mehr Busse
        if (d < 320) w *= 1.6; all += w; if (others.length && others.some(o => Math.hypot(e.pts[m] - o.x, e.pts[m + 2] - o.z) < d)) continue; total += w; out.push({ e, w, d });
      }
    }
    const max = Math.min(this.maxVehicles, this.cap, 240, MAX_ALL / this.crowd);
    return { list: out, target: Math.min(max * (all > 0 ? total / all : 0), total * this.density), total, share: all > 0 ? total / all : 0 };
  }

  // ---------- Kreuzungen
  // Weg durch die Kreuzung vor der k-ten Kante voraus: Haltelinie, Ausfahrt, Bogenpunkte, Richtung
  _move(v, k) {
    const n = v.route[k], e = k ? v.route[k - 1].e : v.e, dir = k ? v.route[k - 1].dir : v.dir; if (n.mv && n.mv.k0 === !k) return n.mv; const node = dir > 0 ? e.nodeB : e.nodeA, hw = (e.width || 7) / 2;
    let li = v.lane; for (let q = 0; q < k; q++) li = this._laneTo(v, li, q ? v.route[q - 1].e : v.e, v.route[q]); const lane = this._laneTo(v, li, e, n);
    const sA = clamp(dir > 0 ? e.stopB : e.stopA, 0, e.len * 0.7), sB = clamp((n.dir > 0 ? n.e.stopA : n.e.stopB) || hw, 1, n.e.len * 0.7), a = e.sample(dir > 0 ? e.len - sA : sA, this._a), ax = a.tx * dir, az = a.tz * dir, lt = (!k && v.cv ? v.lat : this._laneOff(e, li)) * dir, x0 = a.x + a.rx * lt, z0 = a.z + a.rz * lt;
    const b = n.e.sample(n.dir > 0 ? sB : n.e.len - sB, this._b), bx = b.tx * n.dir, bz = b.tz * n.dir, lb = this._laneOff(n.e, lane) * n.dir, x2 = b.x + b.rx * lb, z2 = b.z + b.rz * lb, cr = ax * bz - az * bx, Dx = x2 - x0, Dz = z2 - z0, ch = Math.hypot(Dx, Dz); let x1 = (x0 + x2) / 2, z1 = (z0 + z2) / 2;
    if (Math.abs(cr) > 0.1) { const p = (Dx * bz - Dz * bx) / cr; if (p > 0 && p < 2 * ch) { x1 = x0 + ax * p; z1 = z0 + az * p; } }
    const pts = new Float64Array(14); for (let i = 0; i < 7; i++) { const t = i / 6, k = 1 - t; pts[i * 2] = k * k * x0 + 2 * k * t * x1 + t * t * x2; pts[i * 2 + 1] = k * k * z0 + 2 * k * t * z1 + t * t * z2; }
    const links = node ? node.links.length : 0; return (n.mv = { k0: !k, n, node, real: links > 2, inner: innerEdge(e), eIn: e, dIn: dir, eOut: n.e, dOut: n.dir, lane, sA, sB, pts, len: ch * 1.1, tx: ax, tz: az, ang: n.ang, across: this._side(e) * n.ang < -0.5, ctl: dir > 0 ? e.ctlB : e.ctlA, merge: e.ramp || n.e.ramp || e.rank >= 8 });
  }
  _cross(a, b) {
    if (a.eIn === b.eIn && a.dIn === b.dIn) return false; if (a.eOut === b.eOut && a.dOut === b.dOut) return a.lane === b.lane;
    for (let i = 0; i < 14; i += 2) for (let j = 0; j < 14; j += 2) { const dx = a.pts[i] - b.pts[j], dz = a.pts[i + 1] - b.pts[j + 1]; if (dx * dx + dz * dz < 5.8) return true; } return false;
  }
  // Muss a (Zufahrt m) der Zufahrt o Vorfahrt geben? sig: Ampelzustand der eigenen Zufahrt (−1 keine)
  _yields(m, o, sig) {
    const dot = m.tx * o.tx + m.tz * o.tz; if (sig >= 0) return m.across && !o.across && dot < -0.5;
    const ra = m.eIn.rank, rb = o.eIn.rank, one = !!o.eIn.oneway - !!m.eIn.oneway; if (m.ctl === 2 && o.ctl !== 2) return true; if (o.ctl === 2 && m.ctl !== 2) return false;
    if (rb !== ra) return rb > ra; if (one) return one > 0;   // Ring und Einbahnstraße gleichen Rangs haben Vorrang (Kreisverkehr)
    if (dot < -0.5) return m.across && !o.across;             // Gegenverkehr
    const side = (o.tz * m.tx - o.tx * m.tz) * this._side(m.eIn); return side < 0;   // o kommt von rechts (Linksverkehr: von links)
  }

  // Abstand bis zur Haltelinie, wenn dort gehalten werden muss, sonst Infinity; dazu Reißverschluss (v.zip)
  _junction(v, r, PL) {
    const m = r.m, n = m.node; let sig = -1, stop = false, phys = false;
    if (this.signals && !m.inner) { sig = this.signals.state(n, m.tx, m.tz); if (sig === 2 || sig === 3 || (sig === 1 && v.v * v.v / (2 * Math.max(0.5, r.d)) < 4)) { if (r.d > -1 && !(v.v * v.v / (2 * Math.max(0.3, r.d)) > 6.5)) return v.blue && r.d < 4 && v.wait > 1.5 ? Infinity : r.d; } }
    const t0 = r.d / Math.max(v.v, 2.5), t1 = (r.d + m.len + v.len) / clamp(v.v, 3.5, Math.max(3.5, m.n.vt + 1));
    for (const o of n._l) {
      if (o.v === v || !this._cross(m, o.m)) continue;
      if (m.merge && o.m.eOut === m.eOut) { const g = r.d - o.d; if ((g > 0 || (g === 0 && o.v.id > v.id)) && !o.in) { const gap = g - o.v.len; if (!v.zip || gap < v.zip.gap) v.zip = { gap: Math.max(1.5, gap), vl: o.v.v }; } continue; }
      if (o.in) { if (r.d < 5 + v.v * 1.7 && (o.v.v > 0.4 || r.d > 0.5 || v.wait < 14)) { stop = true; phys = true; } continue; }
      if (!this._yields(m, o.m, sig)) continue; if (o.d > 60 || (o.v.v < 0.6 && o.d > 1.5 && (o.v.wait > 1 || o.d > 12))) continue;
      if (sig < 0 && !o.m.inner && this.signals) { const so = this.signals.state(n, o.m.tx, o.m.tz); if (so === 2 || so === 3) continue; }
      if (v.wait > 9 && o.d > 9) continue; const o0 = o.d / Math.max(o.v.v, 3), o1 = (o.d + o.m.len + o.v.len) / Math.max(o.v.v, 3); if (t1 + 0.8 > o0 && t0 < o1 + 0.3) stop = true;
    }
    // Die Spieler: wer kreuzt, lässt sie durch (außer bei eigenem Grün und ihrem Rot)
    for (const pl of PL) if (!stop && pl.v > 2) {
      const nx = n.x - pl.x, nz = n.z - pl.z, al = nx * pl.hx + nz * pl.hz, la = Math.abs(-nx * pl.hz + nz * pl.hx); if (al > -4 && al < 55 && la < 9) {
        const ps = sig >= 0 ? this.signals.state(n, pl.hx, pl.hz) : -1, dot = pl.hx * m.tx + pl.hz * m.tz;
        if (!(sig === 0 && ps === 2) && dot < 0.8 && !(dot < -0.7 && !m.across)) { let hit = false; for (let i = 0; i < 14 && !hit; i += 2) { const qx = m.pts[i] - pl.x, qz = m.pts[i + 1] - pl.z, u = qx * pl.hx + qz * pl.hz; if (u > -3 && u < al + 14 && Math.abs(-qx * pl.hz + qz * pl.hx) < 2.6) hit = true; } if (hit) { const p0 = Math.max(0, al - 8) / pl.v, p1 = (al + 10) / pl.v; if (t1 + 0.6 > p0 && t0 < p1 + 0.4) { stop = true; phys = true; } } }
      }
    }
    if (!stop) return Infinity; if (!phys && v.v * v.v / (2 * Math.max(0.3, r.d)) > 5) return Infinity;   // zu nah für ein vernünftiges Anhalten
    return r.d > -1.2 ? r.d : Infinity;
  }

  // Kürzester Abstand eines Punkts zu einem der Spieler
  _far(x, z) { let d = Infinity; for (const f of this.foci) { const q = (f.x - x) * (f.x - x) + (f.z - z) * (f.z - z); if (q < d) d = q; } return Math.sqrt(d); }
  // Bis zur Zielzahl auffüllen: reihum um jeden Spieler
  _fill(player, tc) {
    const F = this.foci, f = F[this.turn++ % F.length], others = F.length > 1 ? F.filter(o => o !== f) : [];
    if (f !== player && Math.hypot(f.x - player.x, f.z - player.z) > 3000) { const g = this.world.toLonLat(f.x, f.z); tc = { ...tc, lat: g.lat, lon: g.lon }; }
    const c = this._candidates(f.x, f.z, tc, others); if (f === player) { this.share = c.share; this.target = c.target; } else f.share = c.share;
    let have = 0; if (!others.length) have = this.vehicles.length; else { let sum = 0; for (const o of F) sum += (o === player ? this.share : o.share) ?? 1 / F.length; this.crowd = Math.max(1, sum); for (const v of this.vehicles) { const d = Math.hypot(v.x - f.x, v.z - f.z); if (!others.some(o => Math.hypot(v.x - o.x, v.z - o.z) < d)) have++; } }
    const initial = have < c.target * 0.5; let tries = 0;
    while (have < c.target && tries++ < (initial ? 40 : 6) && c.list.length) {
      let r = Math.random() * c.total, e = c.list[0].e; for (const it of c.list) { r -= it.w; if (r <= 0) { e = it.e; break; } }
      const s = Math.random() * e.len, q = e.sample(s, this._c);   // nicht im Blickfeld eines Spielers auftauchen lassen
      if (F.some(p => { const dx = q.x - p.x, dz = q.z - p.z, dist = Math.hypot(dx, dz), behind = dx * p.hx + dz * p.hz < 0; return initial ? dist < 60 : dist < 260 && !(behind && dist > 90); })) continue;
      if (this._spawn(e, e.oneway === -1 ? e.len - s : s, player, tc)) have++;
    }
  }

  update(dt, player, tc, origin, nightF) {
    this.t += dt; this.buildT = (this.buildT || 0) - dt; if (this.buildT <= 0) { this.buildT = 0.5; if (this.build < 2) this.build++; }   // neue Fahrzeugtypen über die Zeit verteilen
    if (!this.enabled) { if (this.vehicles.length || this._shown || this.extra.length) { this.clear(); this._hits(player); this._render(origin, nightF, player); this._shown = this.extra.length > 0; } return; }
    this._shown = true; this.foci = [player, ...this.others];
    if (this.puppets) { this.puppets(dt); this._hits(player); this._render(origin, nightF, player); return; }
    // Einsetzen
    this.spawnTimer -= dt; if (this.spawnTimer <= 0) { this.spawnTimer = 0.25 / this.foci.length; this._fill(player, tc); }
    // Raster für Nachbarn, Listen je Kante, Anmeldung an den Kreuzungen
    const H = this.hash, stamp = ++this.stamp; H.clear(); const put = (o) => { const k = Math.floor(o.x / CELL) * HASH + Math.floor(o.z / CELL), a = H.get(k); if (a) a.push(o); else H.set(k, [o]); };
    const PL = this.foci.map(f => ({ x: f.x, z: f.z, hx: f.hx, hz: f.hz, v: f.speed, len: f.len, w: f.w, isPlayer: true })); for (const c of this.extra) { PL.push({ x: c.x, z: c.z, hx: c.hx, hz: c.hz, v: c.v, len: c.len, w: c.w, isPlayer: true, siren: c.blue }); } for (const c of this.obstacles) PL.push({ x: c.x, z: c.z, hx: -Math.sin(c.rot), hz: -Math.cos(c.rot), v: c.v, len: 4.5, w: 1.9, isPlayer: true }); PL.forEach(put);
    this._makeWay(dt);
    // Anhänger des Spielers als Kette kurzer Hindernisse, so zählen sie auch quer auf der Kreuzung
    for (const T of player.trail || []) { const n = Math.ceil(T.len / 2.8), l = T.len / n; for (let i = 0; i < n; i++) { const q = (i + 0.5) * l - T.len / 2; put({ x: T.x + T.hx * q, z: T.z + T.hz * q, hx: T.hx, hz: T.hz, v: player.speed, len: l, w: T.w, isPlayer: true }); } }
    const reg = (n, r) => { if (n._st !== stamp) { n._st = stamp; n._l = []; } n._l.push(r); };
    for (const v of this.vehicles) {
      v.regs.length = 0; if (v.dead) continue; put(v); const e = v.e; if (e._vs !== stamp) { e._vs = stamp; e._vl = []; } e._vl.push(v);
      if (v.pm) { if (v.s - v.back < v.pm.sB + 0.5) reg(v.pm.node, { v, m: v.pm, d: -1, in: true }); else v.pm = null; }
      let d0 = e.len - v.s - v.fo; const see = 45 + v.v * 3.2;
      for (let k = 0; k < v.route.length && d0 < see; k++) { const m = this._move(v, k); if (m.real) { const d = d0 - m.sA, r = { v, m, d, in: d < -1.2 }; reg(m.node, r); v.regs.push(r); } d0 += v.route[k].e.len; }
    }
    for (const v of this.vehicles) {
      if (v.dead) continue; const far = this._far(v.x, v.z);
      if (far > this.radius + 280 || (v.bus && !this.busService && far > 60)) { v.dead = true; continue; }   // zu weit weg bzw. ÖPNV aus
      if (v.crashed > 0) { v.crashed -= dt; v.a = -7; v.v = Math.max(0, v.v - 7 * dt); if (v.crashed <= 0 && far > 120) v.dead = true; } else { v.ddt = (v.ddt || 0) + dt; if (far < 140 || (stamp + v.id) % (far < 380 ? 2 : 3) === 0) { this._drive(v, v.ddt, H, PL, stamp); v.ddt = 0; } v.v = Math.max(0, v.v + v.a * dt); if (v.v < 0.05 && v.a <= 0) v.v = 0; }
      // Weiter auf der Strecke, Bogen zur nächsten Kante rechtzeitig beginnen
      if (!v.next && (stamp + v.id) % 24 === 0) this._extend(v); const left = v.e.len - v.s; if (!v.cv && v.next && left < 56) { const P = v.plan || this._plan(v); if (left - v.v * dt <= P.cA) this._curve(v); }
      { const C = v.cv; if (!C) v.s += v.v * dt; else if (C.on) v.s += v.v * dt * 2 * C.cB / C.len; else { const m = v.v * dt / C.len, u = 0.5 * (v.s - C.s0) / C.cA; v.s = u + m < 0.5 ? v.s + m * 2 * C.cA : v.e.len + (u + m - 0.5) * 2 * C.cB; } } let guard = 0;
      while (v.s >= v.e.len && guard++ < 6) {
        const n = v.next; if (!n || n.e.dead) { v.dead = true; break; }
        if (!v.cv && v.plan) this._curve(v); v.s -= v.e.len; v.hist.push({ e: v.e, dir: v.dir }); if (v.hist.length > 4) v.hist.shift(); v.pm = n.mv && n.mv.real ? n.mv : null; v.route.shift();
        if (v.cv && !v.cv.on) { v.cv.on = true; v.lane = v.cv.lane; } else { v.cv = null; v.lane = Math.min(v.lane, n.e.lanes - 1); v.lat = this._laneOff(n.e, v.lane); }
        v.e = n.e; v.dir = n.dir; v.v0 = n.v0; v.plan = null; this._extend(v);
      }
      if (v.dead) continue;
      // Querversatz weich nachführen (Spurwechsel, Bus zum Bordstein)
      if (!v.cv) { const dl = this._laneOff(v.e, v.lane) + (v.kerb ? 0.35 : v.way > 0 ? 0.95 : 0) * this._side(v.e) - v.lat; if (Math.abs(dl) > 0.7 && v.e.lanes > 1) v.sig = dl > 0 ? 1 : -1; v.lat += Math.sign(dl) * Math.min(Math.abs(dl), dt * Math.min(Math.abs(dl) > 4 ? 6 : 1.4, v.v * 0.35)); }
      this._pose(v); v.nick += (clamp(-v.a * 0.0016, -0.004, 0.012) * (v.v > 0.3 ? 1 : 0) - v.nick) * Math.min(1, dt * 6);
    }
    this._hits(player);
    if (this.vehicles.some(v => v.dead)) this.vehicles = this.vehicles.filter(v => !v.dead);
    this._render(origin, nightF, player);
  }

  // Zusammenstöße mit dem eigenen Auto
  _hits(player) {
    this.collisions = [];
    for (const B of boxes(player)) for (const L of [this.vehicles, this.extra]) for (const v of L) { if (v.dead || Math.abs(v.x - B.x) > 28 || Math.abs(v.z - B.z) > 28) continue; const hit = this._collide(v, B); if (hit) this.collisions.push(hit); }
  }

  // Platz machen: Fahrzeuge vor einem Streifenwagen mit Blaulicht fahren langsam an den Rand
  _makeWay(dt) {
    for (const v of this.vehicles) if (v.way > 0) v.way -= dt;
    for (const c of this.extra) if (c.blue && c.v > 4) for (const v of this.vehicles) { const dx = v.x - c.x, dz = v.z - c.z, al = dx * c.hx + dz * c.hz; if (al > 0 && al < 40 + c.v * 1.4 && Math.abs(-dx * c.hz + dz * c.hx) < 7 && v.hx * c.hx + v.hz * c.hz > 0.5) v.way = 1.6; }
  }

  // Beschleunigung aus Vorderfahrzeug, Tempolimit, Kurven, Kreuzung, Haltestelle, Bahnübergang; Blinker und Spurwechsel
  _drive(v, dt, H, PL, stamp) {
    const e = v.e, rest = e.len - v.s, toEnd = rest - v.fo, hx = v.hx, hz = v.hz; let gap = 200, vl = 0;
    // Vordermann auf derselben und der nächsten Kante (genau, auch in Kurven)
    const lead = (list, base, dir, lat) => { for (const o of list) { if (o === v || o.dir !== dir || o.dead) continue; const g = base + o.s - o.back; if (base + o.s <= v.s + 0.05 && base === 0) continue; const w = o.cv ? o.cv.lat : o.lat; if (Math.abs(w - lat) > 1.75 && !(o.cv && !o.cv.on && Math.abs(o.lat - lat) < 1.75)) continue; const q = g - v.s - v.fo; if (q < gap) { gap = q; vl = o.v; } } };
    if (e._vs === stamp) lead(e._vl, 0, v.dir, v.cv && v.cv.on ? v.cv.lat : v.lat); { let base = e.len, li = v.lane, pe = e, k = 0; for (const n of v.route) { if (base - v.s > 30 + v.v * 5 || gap < base - v.s - v.fo) break; li = this._laneTo(v, li, pe, n); if (n.e._vs === stamp && n.e !== e) lead(n.e._vl, base, n.dir, !k && v.plan ? v.plan.lb : this._laneOff(n.e, li)); base += n.e.len; pe = n.e; k++; } }
    // weiter voraus und quer stehender Spieler: geometrisch
    let block = false; v.free = Math.max(0, (v.free || 0) - dt);
    const ci = Math.floor((v.nx + hx * 45) / CELL), cj = Math.floor((v.nz + hz * 45) / CELL);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const a = H.get((ci + i) * HASH + cj + j); if (a) for (const o of a) {
        if (o === v || (!o.isPlayer && o.dir === v.dir && o.e === e)) continue; const dot = o.hx * hx + o.hz * hz; if (!o.isPlayer && dot < 0.5) { const f = this._blocked(v, o); if (f < gap) { gap = f; vl = 0; block = true; } continue; }
        const rx = (o.isPlayer ? o.x : o.ex) - v.nx, rz = (o.isPlayer ? o.z : o.ez) - v.nz, along = rx * hx + rz * hz; if (along < (o.isPlayer ? -1 : 0) || along > 120) continue; if (Math.abs(-rx * hz + rz * hx) > (o.isPlayer ? 1.1 + v.w / 2 : 1.6) + along * 0.004) continue;
        const g = o.isPlayer ? along - (Math.abs(dot) > 0.6 ? o.len / 2 : 1.4) : along; if (g < gap) { gap = g; vl = o.isPlayer ? Math.max(0, o.v * Math.max(0, dot)) : o.v * dot; }
      }
    }
    if (block && v.v < 0.5) { v.jam = (v.jam || 0) + dt; if (v.jam > 3.5) { v.jam = 0; v.free = 5; } } else v.jam = 0;
    // Kurven: Tempo je Punkt der Strecke, Abbiegen, laufender Bogen
    let vLim = v.way > 0 ? Math.min(v.v0, e.rank >= 8 ? 20 : 6) : v.v0; const d = v.dir > 0 ? v.s : e.len - v.s, look = Math.min(75, rest);
    for (let q = 0; q <= look; q += 15) { const vm = e.vmaxAt(v.dir > 0 ? d + q : d - q); vLim = Math.min(vLim, Math.sqrt(vm * vm + 5 * q)); }
    if (v.cv) vLim = Math.min(vLim, v.cv.vt); else if (v.plan && v.plan.vt < 90) vLim = Math.min(vLim, Math.sqrt(v.plan.vt * v.plan.vt + 4.4 * Math.max(0, rest - v.plan.cA)));
    { let base = rest; for (const n of v.route) { if (base > 160) break; if (n.v0 < v.v0) vLim = Math.min(vLim, Math.sqrt(n.v0 * n.v0 + 3.2 * base)); if (n.vt < 90) vLim = Math.min(vLim, Math.sqrt(n.vt * n.vt + 4.2 * Math.max(0, base - n.leg))); const vm = n.e.vmaxAt(n.e.len / 2); vLim = Math.min(vLim, Math.sqrt(vm * vm + 4.4 * base)); base += n.e.len; } if (!v.next && rest < 60) vLim = Math.min(vLim, Math.sqrt(4 + 4.4 * rest)); }
    // Kreuzung: Ampel und Vorfahrt
    let halt = 1e3, hold = false; v.zip = null; for (const r of v.regs) { if (r.in) continue; const q = this._junction(v, r, PL); if (q < halt) { halt = q; hold = q < gap + 2; } if (halt < 2) break; }
    v.wait = hold && v.v < 0.6 ? v.wait + dt : 0;
    // Haltestelle: anfahren, Türen öffnen, weiterfahren
    v.kerb = false;
    if (v.line) {
      if (v.dwell > 0) { v.dwell -= dt; halt = 0; v.kerb = true; }
      else { const st = this._busStopAhead(v); if (st && st.rem < 110) {
        if (st.rem < 32) v.kerb = true; halt = Math.min(halt, Math.max(0, st.rem));
        if (v.v < 0.5 && st.rem < 1.2) { v.dwell = 9 + Math.random() * 15; v.served = st.bs; v.stopWait = 0; } else if (v.v < 0.3 && st.rem < 40) { v.stopWait += dt; if (v.stopWait > 9) { v.served = st.bs; v.stopWait = 0; } } else v.stopWait = 0;
      } }
    }
    // Bahnübergang mit nahendem Zug
    if (this.blockers) for (const c of this.blockers) { const rx = c.x - v.nx, rz = c.z - v.nz, al = rx * hx + rz * hz; if (al < c.w - 1 || al > 95 || Math.abs(-rx * hz + rz * hx) > c.w + 5) continue; halt = Math.min(halt, Math.max(0, al - c.w - 4)); }
    // Intelligent Driver Model
    const aMax = v.truck ? 0.85 : 1.8, s0 = 2.2, T = v.truck ? 1.7 : 1.2, k = 2 * Math.sqrt(aMax * 2.6), idm = (g, u) => aMax * Math.pow((s0 + Math.max(0, v.v * T + v.v * (v.v - u) / k)) / Math.max(0.5, g), 2);
    let acc = Math.max(-2.9, aMax * (1 - Math.pow(v.v / Math.max(1, vLim), 4))); if (gap < 199) { const u = v.v - vl; acc = gap < 0.5 ? (u > -1 ? -6 : -1) : Math.max(acc - idm(gap, vl), -Math.max(2.4, u > 0 ? 1.35 * u * u / (2 * Math.max(0.4, gap - 1.2)) : 0)); } if (v.zip) acc = Math.min(acc, Math.max(-3, aMax - idm(v.zip.gap, v.zip.vl)));
    if (halt < 150) { const b = v.truck ? 1.5 : 2, vs = Math.sqrt(2 * b * Math.max(0, halt - 0.1)); acc = Math.min(acc, v.v > vs * 0.98 ? -Math.min(8, v.v * v.v / (2 * Math.max(0.12, halt - 0.05))) : (vs - v.v) / 0.6); }
    acc = clamp(acc - (v.slope || 0) * 9.81 * (v.truck ? 0.5 : 0.2), -9, aMax); v.a = acc;
    // Blinker: beim Abbiegen, an Ausfahrten, bei der Anfahrt vom Bordstein
    let side = 0, toTurn = 1e3; { let base = toEnd; for (const n of v.route) { if (n.side) { side = n.side; toTurn = base; break; } base += n.e.len; } } v.sig = v.cv && v.cv.turn ? v.cv.turn : side && toTurn < Math.max(38, v.v * 4) ? side : v.dwell > 0 ? (v.dwell < 3 ? -1 : 1) * this._side(e) : 0;
    // Spurwechsel: überholen, wieder einordnen, zum Abbiegen einordnen
    v.timer -= dt;
    if (v.timer <= 0 && e.lanes > 1 && !v.cv) {
      v.timer = 0.8 + Math.random() * 0.8; const S = this._side(e), max = v.truck && !(side * S < 0) ? Math.min(1, e.lanes - 1) : e.lanes - 1, want = side && toTurn < 120 + v.v * 5 ? (side * S > 0 ? 0 : max) : -1; let to = -1, ahead = 40;
      if (want >= 0) to = want === v.lane ? -1 : v.lane + Math.sign(want - v.lane); else if (gap < 70 && vl < v.v0 - 3 && v.lane < max && toTurn > 90) to = v.lane + 1; else if (v.lane > 0) { to = v.lane - 1; ahead = 80; }
      if (to >= 0 && this._laneFree(v, to, H, want >= 0 ? 12 : ahead)) { v.lane = to; v.plan = null; for (const n of v.route) n.mv = null; }
    }
  }

  // Ragt ein querendes oder entgegenkommendes Fahrzeug o gleich in den Weg von v? Abstand bis dorthin, sonst Infinity.
  // Es wartet nur eines der beiden (das jüngere bzw. wer auf ein stehendes zufährt), nach einigen Sekunden geht es trotzdem weiter.
  _blocked(v, o) {
    if (v.free > 0 || (v.id < o.id && o.v > 0.3)) return Infinity; const dx = o.x - v.nx, dz = o.z - v.nz, far = 3 + v.v * 1.1 + o.len / 2; if (dx * dx + dz * dz > (far + 3) * (far + 3) || Math.abs(o.y - v.y) > 3) return Infinity;
    const hx = v.tx, hz = v.tz, reach = 2 + v.v * 1.1, lim = (v.w + o.w) / 2 + 0.05; let best = Infinity;
    for (let i = 0; i < o.parts.length; i++) { const q = o.parts[i], T = o.type.parts[i], n = Math.ceil((T.z1 - T.z0) / 1.6); for (let k = 0; k <= n; k++) { const z = T.z0 + 0.4 + (T.z1 - T.z0 - 0.8) * k / n, rx = q.x - q.hx * z + o.hx * o.v * 0.5 - v.nx, rz = q.z - q.hz * z + o.hz * o.v * 0.5 - v.nz, al = rx * hx + rz * hz; if (al > 0.2 && al < reach + 1 && al < best && Math.abs(-rx * hz + rz * hx) < lim) best = al; } }
    return best < Infinity ? Math.max(0.3, best - 0.9) : best;
  }

  _laneFree(v, lane, H, ahead) {
    const dlat = this._laneOff(v.e, lane) - v.lat, ci = Math.floor(v.x / CELL), cj = Math.floor(v.z / CELL);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const a = H.get((ci + i) * HASH + cj + j); if (a) for (const o of a) {
        if (o === v) continue; const rx = o.x - v.x, rz = o.z - v.z, along = rx * v.hx + rz * v.hz, h = (v.len + o.len) / 2; if (Math.abs(-rx * v.hz + rz * v.hx - dlat) > 2.2) continue;   // rechts = positiv
        if (along > -(h + 6 + Math.max(0, (o.v || 0) - v.v) * 3 + (o.isPlayer ? 12 : 4)) && along < h + ahead * 0.5) return false;
      }
    }
    return true;
  }

  // Fahrzeug aus Kreisen entlang jedes Teils gegen drei Kreise des Spielers
  _collide(v, P) {
    if (Math.abs((v.y || 0) - (P.y || 0)) > 3) return null; const cr = v.w * 0.5, pr = P.w * 0.5, po = spine(P.len, P.w); let best = null;
    v.type.parts.forEach((T, i) => {
      const q = v.parts[i], L = T.z1 - T.z0 - 2 * cr, n = Math.max(3, Math.ceil(L / (1.7 * cr)) + 1);
      for (let k = 0; k < n; k++) { const z = T.z0 + cr + L * k / (n - 1), cx = q.x - q.hx * z, cz = q.z - q.hz * z; for (const s of po) { const dx = P.x + P.hx * s - cx, dz = P.z + P.hz * s - cz, d = Math.hypot(dx, dz), pen = cr + pr - d; if (pen > 0 && (!best || pen > best.pen)) best = { pen, nx: d > 1e-4 ? dx / d : 1, nz: d > 1e-4 ? dz / d : 0, v }; } }
    }); return best;
  }

  _render(origin, nightF, player) {
    for (const S of this.sets.values()) S.begin(); const C = this.shadows, L = this.pool; if (C) C.n = 0; if (L) L.n = 0; const bp = this.bluePts.geometry.attributes; let nb = 0;
    const cam = this.camera; let px = player ? player.x : origin.x, pz = player ? player.z : origin.z; const m4 = this._m4, q = this._q, E = this._e, p = this._p, s = this._s, dark = nightF > 0.05, hp = this.headPts.geometry.attributes, tp = this.tailPts.geometry.attributes; let np = 0;
    if (cam) { cam.getWorldDirection(this._dir); const cx = cam.position.x + origin.x, cz = cam.position.z + origin.z; if (!player || Math.hypot(cx - px, cz - pz) < 600) { px = cx; pz = cz; } } const fx = this._dir.x, fz = this._dir.z, blink = (v) => (this.t * 1.45 + v.ph) % 1 < 0.52 ? 1 : 0;
    for (const list of [this.vehicles, this.extra]) for (const v of list) {
      const dx = v.x - px, dz = v.z - pz, dist = Math.hypot(dx, dz), T = v.type, hidden = cam && dist > 14 && dx * fx + dz * fz < -0.25 * dist - v.len, lod = dist < this.lodNear ? 0 : dist < this.lodFar ? 1 : 2; if ((hidden && dist > 60) || dist > 1500) continue;
      const brake = v.a < -0.9 || (v.v < 0.15 && v.dwell <= 0), b = v.sig || v.crashed > 0 ? blink(v) : 0, l0 = (dark ? 1 : v.drl) + (v.blue && (this.t * 2.3 + v.ph) % 1 < 0.4 ? 2 : 0), l1 = brake ? 1 : dark ? 0.32 : 0, l2 = (v.sig > 0 || v.crashed > 0) * b, l3 = (v.sig < 0 || v.crashed > 0) * b;
      for (let i = 0; i < T.parts.length; i++) {
        const a = v.parts[i], U = T.parts[i]; E.set(Math.atan(a.sl) - v.nick, Math.atan2(-a.hx, -a.hz), 0, 'YXZ'); q.setFromEuler(E); p.set(a.x - origin.x, a.y, a.z - origin.z); m4.compose(p, q, s);
        if (!hidden) v.set.add(i, lod, m4, i ? v.color2 : v.color, l0, l1, l2, l3); if (lod === 0) v.set.shadow(i, this._mS.copy(m4));
        if (C && dist < 110 && !hidden) { const zc = (U.z0 + U.z1) / 2; p.set(a.x - a.hx * zc - origin.x, a.y - a.sl * zc, a.z - a.hz * zc - origin.z); C.add(this._mS.compose(p, q, this._sc.set(U.W, 1, U.z1 - U.z0))); }
      }
      if (v.blue && !hidden && nb < 40) {   // Blaulicht: zwei Leuchtpunkte auf dem Dach blitzen abwechselnd
        const a = v.parts[0], ph = (this.t * 2.3 + v.ph) % 1; for (const g of [1, -1]) { const on = (g > 0 ? ph : (ph + 0.5) % 1) < 0.3 ? 1 : 0, j = nb++ * 3; bp.position.array[j] = a.x - a.hz * 0.42 * g - origin.x; bp.position.array[j + 1] = a.y + (T.H || 1.5) + 0.12; bp.position.array[j + 2] = a.z + a.hx * 0.42 * g - origin.z; bp.color.array[j] = 0.1 * on; bp.color.array[j + 1] = 0.3 * on; bp.color.array[j + 2] = 1.6 * on; }
      }
      if (dark && !hidden && np < this.maxPts) {
        const a = v.parts[0], o = v.parts[T.parts.length - 1], hw = T.W * 0.32, ny = a.y - a.sl * T.parts[0].z0, ey = o.y - o.sl * T.parts[T.parts.length - 1].z1, k = np * 6;
        for (const g of [1, -1]) { const j = k + (g < 0 ? 3 : 0); hp.position.array[j] = v.nx - a.hz * hw * g - origin.x; hp.position.array[j + 1] = ny + T.headY; hp.position.array[j + 2] = v.nz + a.hx * hw * g - origin.z; tp.position.array[j] = v.ex - o.hz * hw * g - origin.x; tp.position.array[j + 1] = ey + T.tailY; tp.position.array[j + 2] = v.ez + o.hx * hw * g - origin.z; const t = brake ? 1 : 0.42; tp.color.array[j] = t; tp.color.array[j + 1] = 0.12 * t; tp.color.array[j + 2] = 0.08 * t; hp.color.array[j] = 1; hp.color.array[j + 1] = 0.95; hp.color.array[j + 2] = 0.85; }
        np++; if (L && dist < 260) { E.set(Math.atan(a.sl), Math.atan2(-a.hx, -a.hz), 0, 'YXZ'); q.setFromEuler(E); p.set(v.nx - origin.x, ny, v.nz - origin.z); L.add(m4.compose(p, q, s)); }
      }
    }
    this.bluePts.geometry.setDrawRange(0, nb); this.bluePts.visible = nb > 0; if (nb) { bp.position.needsUpdate = true; bp.color.needsUpdate = true; }
    for (const S of this.sets.values()) S.flush(); if (C) C.flush(); if (L) { L.mat.opacity = Math.min(1, nightF * 1.2) * 0.34; L.flush(); }
    for (const P of [this.headPts, this.tailPts]) { P.geometry.setDrawRange(0, np * 2); P.visible = np > 0; if (np) { P.geometry.attributes.position.needsUpdate = true; P.geometry.attributes.color.needsUpdate = true; } P.material.opacity = Math.min(1, nightF * 1.3); }
  }
}
