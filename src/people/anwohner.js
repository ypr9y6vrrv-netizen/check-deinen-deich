// Anwohner: Menschen gehen in Häuser und Läden und kommen wieder heraus. Zu geparkten Autos gehört eine Tür in der Nähe:
// Ihr Besitzer kommt heraus, steigt ein und fährt in den Verkehr. Vorbeikommende Wagen parken auf den frei gewordenen
// Plätzen, die Person steigt aus und geht ins Haus.
import { laneOffset } from '../shared/roadclasses.js';

const R = 90, MAX_CARS = 3, pick = (a) => a[Math.floor(Math.random() * a.length)];

export class Anwohner {
  constructor(world, peds, parked, traffic) {
    this.world = world; this.peds = peds; this.parked = parked; this.traffic = traffic;
    this.cars = []; this.empty = []; this.busy = new Set(); this.doors = []; this.t = { scan: 0, walk: 1, out: 2, go: 3, come: 6 }; this._s = {};
    this.stats = { enter: 0, leave: 0, depart: 0, merged: 0, arrive: 0, parked: 0 };
    world.on('tileRemoved', (t) => { this.cars = this.cars.filter(c => c.tile !== t); this.parked.drivers = this.cars.slice(); this.empty = this.empty.filter(e => e.t !== t); this.doors = []; this.parked.changed = true; });
  }
  clear() { this.cars = []; this.empty = []; this.busy.clear(); this.doors = []; this.parked.drivers = []; }

  _scan(P) {
    this.doors = [];
    for (const t of this.world.tiles.values()) {
      const D = t.tueren; if (t.state !== 'ready' || !D || P.x < t.ox - R || P.z < t.oz - R || P.x > t.ox + t.size + R || P.z > t.oz + t.size + R) continue;
      for (let i = 0; i < D.length; i += 6) { const x = D[i] + t.ox, z = D[i + 2] + t.oz; if (Math.abs(x - P.x) < R && Math.abs(z - P.z) < R) this.doors.push({ t, x, y: D[i + 1], z, shop: D[i + 5] === 1, ax: x + D[i + 3] * 1.1, az: z + D[i + 4] * 1.1 }); }
    }
  }
  // Freie gerade Strecke (keine Hauswand dazwischen)
  _clear(x0, z0, x1, z1, y) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.9); for (let i = 1; i <= n; i++) { const h = this.world.collideBuildings(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, 0.25, y + 0.5); if (h && h.depth > 0.05) return false; } return true; }
  // Nächste erreichbare Tür im Umkreis r (Läden werden bevorzugt)
  _door(x, y, z, r) {
    const L = this.doors.filter(d => Math.abs(d.x - x) < r && Math.abs(d.z - z) < r && Math.abs(d.y - y) < 3).map(d => [Math.hypot(d.ax - x, d.az - z) * (d.shop ? 0.7 : 1), d]).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < Math.min(4, L.length); i++) { const d = L[i][1]; if (this._clear(d.ax, d.az, x, z, y)) return d; }
    return null;
  }
  _out(d) { return { x: d.ax, y: d.y, z: d.az }; }

  // Fußgänger auf dem Gehweg verschwinden in einer Tür
  _enter() {
    const L = this.peds.list; if (!L.length) return;
    for (let k = 0; k < 6; k++) {
      const p = pick(L); if (p.go || p.mate || p.wait !== undefined || p.scare > 0 || L.some(q => q.mate === p)) continue; const d = this._door(p.x, p.y, p.z, 16); if (!d) continue;
      p.go = { pts: [this._out(d), d], i: 0 }; this.stats.enter++; return;
    }
  }
  // Jemand kommt aus einer Tür und geht auf den Gehweg
  _leave(tc) {
    if (!this.doors.length || this.peds.list.length >= this.peds.cap) return; const shops = this.doors.filter(d => d.shop), d = shops.length && Math.random() < 0.5 ? pick(shops) : pick(this.doors);
    const w = this.peds.nearWalk(d.t, d.ax, d.az, 18); if (!w || !this._clear(d.ax, d.az, w.x, w.z, d.y)) return;
    this.peds.send(tc, w.t, d, [this._out(d), w], (p) => this.peds.join(p, w)); this.stats.leave++;
  }

  // Seite der Fahrertür
  _side(x, y, z, rot, q, lht) { const W = this.parked._dims(q).W / 2 + 0.45, s = lht ? 1 : -1; return { x: x + Math.cos(rot) * W * s, y, z: z - Math.sin(rot) * W * s }; }
  // Nächste Fahrspur neben einem Stellplatz: { e, dir, at (Meter in Fahrtrichtung), lane, x, z, tx, tz, y }
  _lane(x, y, z, fx, fz) {
    const T = this.traffic(); let best = null, bd = 15;
    for (const list of this.world.graph.edgesByTile.values()) for (const e of list) {
      if (e.brunnel || e.len < 24 || e.dead || Math.abs(e.pts[0] - x) > e.len + 15 || Math.abs(e.pts[2] - z) > e.len + 15) continue;
      for (let s = 10; s < e.len - 10; s += 3) { const q = e.sample(s, this._s), d = Math.hypot(q.x - x, q.z - z); if (d < bd && Math.abs(q.y - y) < 1.5) { bd = d; best = { e, s }; } }
    }
    if (!best) return null; const { e, s } = best, q0 = e.sample(s, this._s), dirs = e.oneway === 1 ? [1] : e.oneway === -1 ? [-1] : [1, -1];
    let out = null, score = Infinity;
    for (const dir of dirs) for (let lane = 0; lane < e.lanes; lane++) {
      const l = laneOffset(e, lane) * T._side(e) * dir, px = q0.x + q0.rx * l, pz = q0.z + q0.rz * l, tx = q0.tx * dir, tz = q0.tz * dir, sc = Math.hypot(px - x, pz - z) - (fx * tx + fz * tz) * 1.5;
      if (sc < score) { score = sc; out = { e, dir, lane, at: dir > 0 ? s : e.len - s, x: px, z: pz, tx, tz, y: q0.y }; }
    }
    return out;
  }
  _bez(a, b, c, d, n = 14) { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, k = 1 - t, A = k * k * k, B = 3 * k * k * t, C = 3 * k * t * t, D = t * t * t; out.push([A * a[0] + B * b[0] + C * c[0] + D * d[0], A * a[1] + B * b[1] + C * c[1] + D * d[1]]); } return out; }
  // Fahrstrecke mit Längen; der Weg darf durch kein Haus führen
  _path(pts, y0, y1) {
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    for (let i = 2; i < pts.length - 1; i += 2) { const h = this.world.collideBuildings(pts[i][0], pts[i][1], 0.9, y0 + 0.5); if (h && h.depth > 0.3) return null; }
    return { pts, cum, len: cum[cum.length - 1], y0, y1 };
  }

  // ---------- Losfahren: Person kommt aus der Tür, steigt ein, der Wagen fährt auf die Spur
  _depart(tc, P) {
    const K = this.parked, S = K.sel.filter(s => s.d < 60 * 60 && s.q.kind === 'car' && !this.busy.has(s.t.key + ':' + s.i)); if (!S.length) return;
    for (let k = 0; k < 6; k++) {
      const s = pick(S), t = s.t, o = s.i * 5, x = t.parked[o] + t.ox, y = t.parked[o + 1], z = t.parked[o + 2] + t.oz, rot = t.parked[o + 3];
      if (!t._pk || t._pk.gone.has(s.i) || Math.hypot(x - P.x, z - P.z) < 9) continue; const d = this._door(x, y, z, 34); if (!d) continue;
      const fx = -Math.sin(rot), fz = -Math.cos(rot), L = this._lane(x, y, z, fx, fz); if (!L) continue;
      const fwd = fx * (L.x - x) + fz * (L.z - z) + 3 * (fx * L.tx + fz * L.tz) > -1.5, g = Math.max(3.5, Math.hypot(L.x - x, L.z - z) * 0.9), ahead = fwd ? 7 : -3, ex = L.x + L.tx * ahead, ez = L.z + L.tz * ahead, at = L.at + ahead;
      if (at < 2 || at > L.e.len - 3) continue;
      const m = fwd ? 1 : -1, path = this._path(this._bez([x, z], [x + fx * g * m, z + fz * g * m], [ex - L.tx * g * m, ez - L.tz * g * m], [ex, ez]), y, L.y); if (!path) continue;
      const key = t.key + ':' + s.i, q = s.q, door = this._side(x, y, z, rot, q, this.traffic().lhtOf(L.e)); if (!this._clear(d.ax, d.az, door.x, door.z, y)) continue;
      this.busy.add(key);
      this.peds.send(tc, d.t, d, [this._out(d), door], () => {   // eingestiegen
        if (t.state !== 'ready' || !t._pk || t._pk.gone.has(s.i)) { this.busy.delete(key); return false; }
        t._pk.gone.add(s.i); const c = { tile: t, i: s.i, key, q, x, y, z, rot, sl: q.sl || 0, v: 0, u: 0, path, back: !fwd, wait: 0.9, out: { L, at } };
        this.cars.push(c); K.drivers.push(c); K.changed = true; this.empty.push({ t, i: s.i, x, y, z, q, away: 0 }); this.stats.depart++; return false;
      }, () => !t._pk || t._pk.gone.has(s.i));   // jemand hat den Wagen weggeschoben
      return;
    }
  }

  // ---------- Ankommen: ein Wagen aus dem Verkehr fährt auf einen freien Platz. Kommt keiner vorbei, kehrt nach einer
  // Weile der Bewohner selbst zurück (dort, wo der Spieler es nicht sieht: hinter ihm oder weit weg)
  _arrive(P) {
    const T = this.traffic();
    for (const E of this.empty) {
      if (this.busy.has(E.t.key + ':' + E.i) || E.t.state !== 'ready') continue; const d = this._door(E.x, E.y, E.z, 34); if (!d) continue;
      const rot = E.t.parked[E.i * 5 + 3], L = this._lane(E.x, E.y, E.z, -Math.sin(rot), -Math.cos(rot)); if (!L) continue;
      for (const v of T.vehicles) {
        if (v.dead || v.kind !== 'car' || v.blue || v.crashed > 0 || v.e !== L.e || v.dir !== L.dir || v.cv || v.v > 17) continue; const rest = L.at - v.s; if (rest < 9 || rest > 55) continue;
        const q = { kind: 'car', key: v.set.name, c: v.color.getHex(), col: v.color.clone(), col2: v.color2.clone(), sl: NaN };
        if (this._park(E, d, L, rot, q, { x: v.fx - v.tx * v.fo, y: v.y, z: v.fz - v.tz * v.fo, tx: v.tx, tz: v.tz, v: Math.min(v.v, 7) })) { v.dead = true; return; }
      }
      if (E.away < 14) continue; const from = Math.max(3, L.at - 45); if (L.at - from < 9) continue;
      const p = L.e.sample(L.dir > 0 ? from : L.e.len - from, this._s), l = laneOffset(L.e, L.lane) * T._side(L.e) * L.dir, x = p.x + p.rx * l, z = p.z + p.rz * l, dx = x - P.x, dz = z - P.z, dist = Math.hypot(dx, dz);
      if (dist < 12 || (dist < 70 && dx * P.hx + dz * P.hz > 0) || T.vehicles.some(v => Math.hypot(v.x - x, v.z - z) < 9)) continue;
      if (this._park(E, d, L, rot, E.q, { x, y: p.y, z, tx: p.tx * L.dir, tz: p.tz * L.dir, v: 6 })) return;
    }
  }
  _park(E, d, L, rot, q, S) {
    // Nase voran einparken, so wie der Wagen ankommt
    let fx = -Math.sin(rot), fz = -Math.cos(rot); if (fx * (E.x - L.x) + fz * (E.z - L.z) + 2 * (fx * L.tx + fz * L.tz) < 0) { rot += Math.PI; fx = -fx; fz = -fz; }
    const jx = L.x - L.tx * 6, jz = L.z - L.tz * 6, g = Math.max(3.5, Math.hypot(E.x - jx, E.z - jz) * 0.45);
    const pts = this._bez([S.x, S.z], [S.x + S.tx * 4, S.z + S.tz * 4], [jx - L.tx * 4, jz - L.tz * 4], [jx, jz]).concat(this._bez([jx, jz], [jx + L.tx * g, jz + L.tz * g], [E.x - fx * g, E.z - fz * g], [E.x, E.z]).slice(1));
    const path = this._path(pts, S.y, E.y); if (!path) return false;
    const c = { tile: E.t, i: E.i, key: E.t.key + ':' + E.i, q, x: S.x, y: S.y, z: S.z, rot: Math.atan2(-S.tx, -S.tz), sl: 0, v: S.v, u: 0, path, back: false, wait: 0, park: { E, rot, door: d, lht: this.traffic().lhtOf(L.e) } };
    this.busy.add(c.key); this.empty.splice(this.empty.indexOf(E), 1); this.cars.push(c); this.parked.drivers.push(c); this.stats.arrive++; return true;
  }

  // ---------- Fahren; false: Wagen ist fertig
  _drive(c, dt, P, tc) {
    if (c.wait > 0) { c.wait -= dt; return true; }
    const A = c.path, hx = -Math.sin(c.rot) * (c.back ? -1 : 1), hz = -Math.cos(c.rot) * (c.back ? -1 : 1), inWay = (x, z) => { const dx = x - c.x, dz = z - c.z, f = dx * hx + dz * hz; return f > 0.5 && f < 7 && Math.abs(dz * hx - dx * hz) < 1.8; };
    const V = this.traffic().vehicles, stop = inWay(P.x, P.z) || (c.out && c.u < 1 && V.some(v => Math.hypot(v.x - c.out.L.x, v.z - c.out.L.z) < 9)) || V.some(v => !v.dead && inWay(v.x, v.z));
    c.held = stop ? (c.held || 0) + dt : 0;
    const top = c.back ? 1.8 : c.park ? Math.max(2, Math.min(7, (A.len - c.u) * 0.45)) : Math.min(7, 2 + c.u * 0.3);
    c.v += ((stop && c.held < 8 ? 0 : top) - c.v) * Math.min(1, dt * (stop ? 6 : 1.8)); c.u = Math.min(A.len, c.u + c.v * dt);
    let i = 1; while (i < A.cum.length - 1 && A.cum[i] < c.u) i++; const a = A.pts[i - 1], b = A.pts[i], f = (c.u - A.cum[i - 1]) / (A.cum[i] - A.cum[i - 1] || 1);
    c.x = a[0] + (b[0] - a[0]) * f; c.z = a[1] + (b[1] - a[1]) * f; c.y = A.y0 + (A.y1 - A.y0) * c.u / (A.len || 1);
    const dx = b[0] - a[0], dz = b[1] - a[1]; if (Math.hypot(dx, dz) > 0.05) { const h = c.back ? Math.atan2(dx, dz) : Math.atan2(-dx, -dz), d = Math.atan2(Math.sin(h - c.rot), Math.cos(h - c.rot)); c.rot += d * Math.min(1, dt * 8); }
    if (c.u < A.len - 0.05) return true;
    if (c.out) return this._merge(c);
    // Geparkt: Platz wieder belegen, aussteigen, ins Haus gehen
    const { E, rot, door, lht } = c.park, t = E.t; this.busy.delete(c.key); if (t.state !== 'ready' || !t._pk) return false;
    t.parked[E.i * 5 + 3] = rot; t._pk.q[E.i] = c.q; t._pk.gone.delete(E.i); this.parked.at.x = 1e9; this.stats.parked++;
    const from = this._side(E.x, E.y, E.z, rot, c.q, lht); if (this._clear(door.ax, door.az, from.x, from.z, E.y)) this.peds.send(tc, door.t, from, [this._out(door), door]);
    return false;
  }
  // Am Ende der Ausfahrt übernimmt die Verkehrssimulation
  _merge(c) {
    const T = this.traffic(), { L, at } = c.out; this.busy.delete(c.key); if (!T.enabled || T.puppets || L.e.dead) return false;
    const q = { name: c.q.key, color: c.q.c, color2: c.q.c }, set = T._set('car', q); if (!set) { this.busy.add(c.key); return true; }
    const v = T._make(set, 'car', { ...q, name: set.name }, L.e, L.dir, Math.min(L.e.len - 0.5, at + set.type.L / 2), L.lane); v.v = c.back ? 0 : c.v; v.v0 = T._desired(L.e, false, false); v.drl = 0.45; T._extend(v); T.vehicles.push(v); this.stats.merged++; return false;
  }

  update(dt, P, tc) {
    const T = this.t; if ((T.scan -= dt) <= 0) { T.scan = 1.2; this._scan(P); this.empty = this.empty.filter(e => Math.hypot(e.x - P.x, e.z - P.z) < 400); }
    const peds = this.peds.enabled && this.peds.density > 0, tr = this.traffic(), cars = peds && this.parked.enabled && tr.enabled && !tr.puppets && !tr.others.length;
    if (peds && P.speed < 42) {
      if ((T.walk -= dt) <= 0) { T.walk = 0.5 + Math.random() * 1.2; this._enter(); }
      if ((T.out -= dt) <= 0) { T.out = 0.8 + Math.random() * 1.6; this._leave(tc); }
      if (cars) {
        if ((T.go -= dt) <= 0) { T.go = 3 + Math.random() * 5; if (this.busy.size < MAX_CARS) this._depart(tc, P); }
        if ((T.come -= dt) <= 0) { T.come = 0.5; if (this.cars.length < MAX_CARS) this._arrive(P); }
      }
    }
    for (const E of this.empty) E.away += dt;
    for (let i = this.cars.length - 1; i >= 0; i--) { const c = this.cars[i]; if (!this._drive(c, dt, P, tc)) { this.cars.splice(i, 1); const k = this.parked.drivers.indexOf(c); if (k >= 0) this.parked.drivers.splice(k, 1); this.parked.changed = true; } }
    // Verworfene Fußgänger (zu weit weg) geben ihren Stellplatz wieder frei
    if (this.busy.size && !this.cars.length && !this.peds.list.some(p => p.go)) this.busy.clear();
  }
}
