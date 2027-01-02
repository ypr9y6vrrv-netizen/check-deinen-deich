// Geparkte Autos, Lkw und Busse: Instanzen rund um die Kamera in drei Detailstufen. Angefahrene Wagen rutschen weg,
// drehen sich, schieben andere an und bleiben an Hauswänden stehen. Lage und Zufallszahl kommen aus dem Kachel-Worker (tile.parked).
import * as THREE from 'three';
import { carType } from '../vehicles/street.js';
import { truckType } from '../vehicles/trucks.js';
import { spine, boxes } from '../shared/umriss.js';
import { busType } from '../vehicles/buses.js';
import { TypeSet, contactList } from '../vehicles/instances.js';
import { cellsNear } from '../shared/grid.js';
import { regionAt, parkCar, pickTruck, pickBus } from './mix.js';

const NONE = { gone: null }, frac = (x) => x - Math.floor(x);

export class Parked {
  constructor(scene, world) {
    this.world = world; this.enabled = true;
    this.near = 20; this.far = 56; this.range = 320;          // volle Details bis …, vereinfacht bis …, Fernmodell bis … (m)
    this.capNear = 12; this.capFar = 60; this.cap = 520;      // höchstens so viele je Stufe bzw. insgesamt
    this.group = new THREE.Group(); scene.add(this.group); this.sets = new Map(); this.build = 3; this.buildT = 0;
    this.shadows = contactList(this.group); this.drivers = []; this.sel = []; this.loose = []; this.hits = []; this.ref = { x: 0, z: 0 }; this.at = { x: 1e9, z: 1e9 }; this.dirty = true; this.count = 0;
    this._m = new THREE.Matrix4(); this._mS = new THREE.Matrix4(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._q = new THREE.Quaternion(); this._p = new THREE.Vector3(); this._1 = new THREE.Vector3(1, 1, 1); this._s = new THREE.Vector3(); this._g = {};
    world.on('tileAdded', () => { this.dirty = true; });
    world.on('tileRemoved', (t) => { this.dirty = true; if (this.loose.length) this.loose = this.loose.filter(o => o.tile !== t); });
  }

  clear() { this.sel = []; this.loose = []; this.hits = []; this.dirty = true; for (const S of this.sets.values()) { S.begin(); S.flush(); } if (this.shadows) { this.shadows.n = 0; this.shadows.flush(); } }

  // Bauart und Farbe eines Stellplatzes (fest aus der Zufallszahl)
  _car(t, i, tc) {
    const K = t._pk || (t._pk = { q: [], gone: new Set(), R: regionAt(tc.lat, tc.lon) }); let q = K.q[i]; if (q) return q;
    const seed = t.parked[i * 5 + 4], k = Math.floor(seed), a = frac(seed), rnd = (n => () => frac(a * 97.31 + (n += 0.6180339) * 13.7))(i % 7);
    if (k >= 3) { const b = pickBus(tc.lat, tc.lon, null, rnd() < 0.15 ? 'reise' : 'linie', rnd); q = { kind: 'bus', key: b.model + '|' + b.accent + '|' + b.line, b, c: b.color }; }
    else if (k === 2) { const c = pickTruck(tc.lat, tc.lon, { rank: 9 }, rnd); q = { kind: 'truck', key: c.name, c: c.color, c2: c.color2 }; }
    else { const c = parkCar(K.R, rnd(), rnd()); q = { kind: 'car', key: c.name, c: c.color }; }
    q.col = new THREE.Color(q.c); q.col2 = q.c2 ? new THREE.Color(q.c2) : q.col; q.sl = NaN; return (K.q[i] = q);
  }
  _set(q) {
    let S = this.sets.get(q.key); if (S) return S;
    if (this.build < 1) { this.dirty = true; for (const o of this.sets.values()) if (o.kind === q.kind) return o; return null; }
    this.build--; const b = q.b, type = q.kind === 'bus' ? busType(b.model, b.line || ' ', b.nr || ' ') : q.kind === 'truck' ? truckType(q.key) : carType(q.key);
    this.sets.set(q.key, S = new TypeSet(this.group, type, b ? b.accent : undefined)); S.kind = q.kind; return S;
  }

  // Die nächsten Stellplätze rund um (cx, cz) aussuchen
  _select(cx, cz, tc) {
    this.at.x = cx; this.at.z = cz; this.ref.x = Math.round(cx); this.ref.z = Math.round(cz); this.dirty = false; const R = this.range, R2 = R * R, L = [];
    for (const t of this.world.tiles.values()) {
      if (t.state !== 'ready' || !t.parked || !t.parkIdx) continue; const x = cx - t.ox, z = cz - t.oz, S = t.size; if (x < -R || z < -R || x > S + R || z > S + R) continue;
      const P = t.parked, gone = (t._pk || NONE).gone; cellsNear(t.parkIdx, x, z, R, (i) => { const dx = P[i * 5] - x, dz = P[i * 5 + 2] - z, d = dx * dx + dz * dz; if (d < R2 && !(gone && gone.has(i))) L.push({ d, t, i }); });
    }
    if (L.length > 1) L.sort((a, b) => a.d - b.d); if (L.length > this.cap) L.length = this.cap; this.sel = L;
    for (const s of L) s.q = this._car(s.t, s.i, tc);
  }

  _put(q, S, x, y, z, rot, sl, lod, shade) {
    const T = S.type, hx = -Math.sin(rot), hz = -Math.cos(rot); this._e.set(Math.atan(sl), rot, 0, 'YXZ'); this._q.setFromEuler(this._e); let u = T.L / 2 + T.parts[0].z0;
    for (let i = 0; i < T.parts.length; i++) {
      const U = T.parts[i]; if (i) u -= T.parts[i - 1].zH - U.zA; this._p.set(x + hx * u, y + sl * u, z + hz * u); this._m.compose(this._p, this._q, this._1); S.add(i, lod, this._m, i ? q.col2 : q.col, 0, 0, 0, 0); if (lod === 0) S.shadow(i, this._mS.copy(this._m));
      if (shade && this.shadows) { const c = u - (U.z0 + U.z1) / 2; this._p.set(x + hx * c, y + sl * c, z + hz * c); this.shadows.add(this._mS.compose(this._p, this._q, this._s.set(U.W, 1, U.z1 - U.z0))); }
    }
  }
  // Neigung aus dem Boden unter Bug und Heck
  _slope(x, y, z, rot) { const hx = -Math.sin(rot) * 1.4, hz = -Math.cos(rot) * 1.4, W = this.world, a = W.groundAt(x + hx, z + hz, y + 0.5, this._g), ha = a.known ? a.h : y, b = W.groundAt(x - hx, z - hz, y + 0.5, this._g), hb = b.known ? b.h : y, s = (ha - hb) / 2.8; return Math.abs(s) < 0.35 ? s : 0; }
  _write() {
    for (const S of this.sets.values()) S.begin(); if (this.shadows) this.shadows.n = 0; const n2 = this.near * this.near, f2 = this.far * this.far; let nn = 0, nf = 0;
    for (const s of this.sel) {
      const K = s.t._pk; if (K.gone.has(s.i)) continue; const S = this._set(s.q); if (!S) continue; const P = s.t.parked, o = s.i * 5, x = P[o] + s.t.ox, y = P[o + 1], z = P[o + 2] + s.t.oz, lod = s.d < n2 && nn < this.capNear ? (nn++, 0) : s.d < f2 && nf < this.capFar ? (nf++, 1) : 2;
      if (lod < 2 && Number.isNaN(s.q.sl)) s.q.sl = this._slope(x, y, z, P[o + 3]); this._put(s.q, S, x - this.ref.x, y, z - this.ref.z, P[o + 3], s.q.sl || 0, lod, lod < 2);
    }
    for (const o of this.loose) { const S = this._set(o.q); if (!S) continue; const d = (o.x - this.at.x) ** 2 + (o.z - this.at.z) ** 2; this._put(o.q, S, o.x - this.ref.x, o.y, o.z - this.ref.z, o.rot, o.sl, d < n2 ? 0 : d < f2 ? 1 : 2, d < f2); }
    for (const o of this.drivers) { const S = this._set(o.q); if (!S) continue; const d = (o.x - this.at.x) ** 2 + (o.z - this.at.z) ** 2; this._put(o.q, S, o.x - this.ref.x, o.y, o.z - this.ref.z, o.rot, o.sl, d < n2 ? 0 : d < f2 ? 1 : 2, d < f2); }
    for (const S of this.sets.values()) S.flush(); if (this.shadows) this.shadows.flush(); this.count = this.sel.length + this.loose.length;
  }

  // ---------- Zusammenstöße
  _dims(q) { const S = this.sets.get(q.key), T = S && S.type; return T ? T : { L: 4.4, W: 1.8, mass: 1450 }; }
  _circles(x, z, rot, T, out) { const r = T.W * 0.5, h = T.L / 2 - r, n = Math.max(3, Math.ceil(2 * h / (1.6 * r)) + 1), hx = -Math.sin(rot), hz = -Math.cos(rot); out.length = 0; for (let k = 0; k < n; k++) { const s = h - 2 * h * k / (n - 1); out.push(x + hx * s, z + hz * s, r); } return out; }
  _touch(A, B) { let best = null; for (let i = 0; i < A.length; i += 3) for (let j = 0; j < B.length; j += 3) { const dx = A[i] - B[j], dz = A[i + 1] - B[j + 1], d = Math.hypot(dx, dz), pen = A[i + 2] + B[j + 2] - d; if (pen > 0 && (!best || pen > best.pen)) { const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0; best = { pen, nx, nz, cx: B[j] + nx * B[j + 2], cz: B[j + 1] + nz * B[j + 2] }; } } return best; }
  // Geparkte in der Nähe eines Punktes: fn(tile, i, x, y, z, rot)
  _around(x, z, r, fn) { for (const t of this.world.tiles.values()) { if (t.state !== 'ready' || !t.parked || x < t.ox - r || z < t.oz - r || x > t.ox + t.size + r || z > t.oz + t.size + r) continue; const P = t.parked, gone = (t._pk || NONE).gone; cellsNear(t.parkIdx, x - t.ox, z - t.oz, r, (i) => { const o = i * 5, X = P[o] + t.ox, Z = P[o + 2] + t.oz; if (Math.abs(X - x) < r && Math.abs(Z - z) < r && !(gone && gone.has(i))) fn(t, i, X, P[o + 1], Z, P[o + 3]); }); } }
  _free(t, i, tc) {   // Stellplatz wird zum beweglichen Wagen
    const P = t.parked, o = i * 5, q = this._car(t, i, tc), T = this._dims(q); t._pk.gone.add(i); const c = { tile: t, i, q, x: P[o] + t.ox, y: P[o + 1], z: P[o + 2] + t.oz, rot: P[o + 3], sl: q.sl || 0, vx: 0, vz: 0, w: 0, m: T.mass || 1450, T, rest: 0 }; this.loose.push(c);
    if (this.loose.length > 28) { const k = this.loose.findIndex(l => l.rest > 3); if (k >= 0) this.loose.splice(k, 1); } return c;
  }
  _kick(c, dx, dz, px, pz) { c.vx += dx; c.vz += dz; const rx = px - c.x, rz = pz - c.z; c.w = Math.max(-5, Math.min(5, c.w + (rz * dx - rx * dz) / ((c.T.L * c.T.L + c.T.W * c.T.W) / 12))); c.rest = 0; }

  _collide(P, tc) { this.hits.length = 0; for (const B of boxes(P)) this._collideBox(B, tc); }
  _collideBox(P, tc) {
    const pr = P.w / 2, A = [], B = this._cb || (this._cb = []), R = P.len / 2 + 9, R2 = R * R; for (const s of spine(P.len, P.w)) A.push(P.x + P.hx * s, P.z + P.hz * s, pr);
    const hit = (T, x, y, z, rot, get) => { if (Math.abs(y - P.y) > 2.2) return; const h = this._touch(A, this._circles(x, z, rot, T, B)); if (!h) return; const v = { type: { name: 'geparkt', mass: T.mass || 1450 }, hx: 0, hz: 0, v: 0, crashed: 0, push: (dx, dz) => { if (dx * dx + dz * dz > 0.03) { const c = get(); this._kick(c, dx, dz, h.cx, h.cz); this.moving = true; } } }; h.v = v; this.hits.push(h); };
    this._around(P.x, P.z, R, (t, i, x, y, z, rot) => { const dx = x - P.x, dz = z - P.z; if (dx * dx + dz * dz < R2) hit(this._dims(this._car(t, i, tc)), x, y, z, rot, () => this._free(t, i, tc)); });
    for (const c of this.drivers) { const dx = c.x - P.x, dz = c.z - P.z; if (dx * dx + dz * dz < R2) { const T = this._dims(c.q); hit(T, c.x, c.y, c.z, c.rot, () => (c.v = 0, { vx: 0, vz: 0, w: 0, x: c.x, z: c.z, T })); } }
    for (const c of this.loose) { const dx = c.x - P.x, dz = c.z - P.z; if (dx * dx + dz * dz < R2) hit(c.T, c.x, c.y, c.z, c.rot, () => c); }
  }
  _move(dt, P, tc) {
    let live = false; const A = [], B = [];
    for (const c of this.loose) {
      const sp = Math.hypot(c.vx, c.vz); if (sp < 0.03 && Math.abs(c.w) < 0.03) { c.vx = c.vz = c.w = 0; c.rest += dt; continue; } live = true;
      const f = Math.min(1, 6.2 * dt / Math.max(sp, 1e-3)); c.vx -= c.vx * f; c.vz -= c.vz * f; c.w -= Math.sign(c.w) * Math.min(Math.abs(c.w), 4.2 * dt); c.x += c.vx * dt; c.z += c.vz * dt; c.rot += c.w * dt;
      const b = this.world.collideBuildings(c.x, c.z, 1.05, c.y + 0.5); if (b && b.depth > 0) { c.x += b.nx * b.depth; c.z += b.nz * b.depth; const vn = c.vx * b.nx + c.vz * b.nz; if (vn < 0) { c.vx -= 1.25 * vn * b.nx; c.vz -= 1.25 * vn * b.nz; c.w *= 0.5; } }
      this._circles(c.x, c.z, c.rot, c.T, A);
      const bump = (T, x, z, rot, vx, vz, get) => {   // A stößt an einen anderen Wagen
        const h = this._touch(A, this._circles(x, z, rot, T, B)); if (!h) return; const m2 = T.mass || 1450, vn = (c.vx - vx) * h.nx + (c.vz - vz) * h.nz, o = vn < -0.5 ? get() : null; c.x += h.nx * h.pen * (o ? 0.5 : 1); c.z += h.nz * h.pen * (o ? 0.5 : 1);
        if (vn < 0) { const j = -1.2 * vn / (1 / c.m + 1 / m2); this._kick(c, h.nx * j / c.m, h.nz * j / c.m, h.cx, h.cz); if (o) { o.x -= h.nx * h.pen * 0.5; o.z -= h.nz * h.pen * 0.5; this._kick(o, -h.nx * j / m2, -h.nz * j / m2, h.cx, h.cz); } }
      };
      this._around(c.x, c.z, 7, (t, i, x, y, z, rot) => { if (Math.abs(y - c.y) < 2 && this.loose.length < 28) bump(this._dims(this._car(t, i, tc)), x, z, rot, 0, 0, () => this._free(t, i, tc)); });
      for (const o of this.loose) if (o !== c && Math.abs(o.x - c.x) < 7 && Math.abs(o.z - c.z) < 7) bump(o.T, o.x, o.z, o.rot, o.vx, o.vz, () => o);
      const g = this.world.groundAt(c.x, c.z, c.y + 0.6, this._g); if (g.known) { const dy = g.h - c.y; c.y += Math.max(-9 * dt, Math.min(9 * dt, dy)); } c.sl += (this._slope(c.x, c.y, c.z, c.rot) - c.sl) * Math.min(1, dt * 10);
    }
    // Weggeschobene Wagen, die auf der Straße liegen geblieben sind, verschwinden außer Sicht wieder
    if (this.loose.length) { const n = this.loose.length; this.loose = this.loose.filter(c => { const d = Math.hypot(c.x - P.x, c.z - P.z), ahead = (c.x - P.x) * P.hx + (c.z - P.z) * P.hz > 0; if (d > 420) { if (c.tile._pk) c.tile._pk.gone.delete(c.i); return false; } return !(c.rest > 15 && d > 70 && !ahead && this.world.groundAt(c.x, c.z, c.y + 0.6, this._g).edge); }); if (n !== this.loose.length) this.dirty = true; }
    return live;
  }

  update(dt, P, tc, origin, cam) {
    this.hits.length = 0; if (!this.enabled) { if (this.count) { this.clear(); this.count = 0; } return; }
    if ((this.buildT -= dt) <= 0) { this.buildT = 0.4; if (this.build < 1) this.build++; }
    this._collide(P, tc); const live = this.moving || this.loose.some(c => c.rest === 0); if (live) { this.moving = false; this._move(dt, P, tc); }
    this.place(P, tc, origin, cam, live);
  }
  // Auswahl und Instanzen nachführen (auch in der Pause)
  place(P, tc, origin, cam, live = false) {
    if (!this.enabled) return; let cx = P.x, cz = P.z; if (cam) { const x = cam.position.x + origin.x, z = cam.position.z + origin.z; if (Math.hypot(x - cx, z - cz) < 600) { cx = x; cz = z; } }
    const moved = Math.hypot(cx - this.at.x, cz - this.at.z), step = Math.max(5, Math.abs(P.speed || 0) * 0.1);
    if (moved > step || (this.dirty && (this.build > 0 || this.sel.length === 0))) { this._select(cx, cz, tc); this._write(); } else if (live || this.drivers.length || this.changed) this._write();
    this.changed = false;
    this.group.position.set(this.ref.x - origin.x, 0, this.ref.z - origin.z);
  }
}
