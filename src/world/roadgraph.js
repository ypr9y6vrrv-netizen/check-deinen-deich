// Globaler Straßengraph (über alle geladenen Kacheln) für Verkehr, Minikarte und Spawn

let EDGE_ID = 1;
const post = (p, ox, oz) => p ? [p[0] + ox, p[1], p[2] + oz, ...p.slice(3)] : p;   // Ampelmast: Kachel- zu Weltkoordinaten

export class Edge {
  constructor(d, tile, ox, oz) {
    this.id = EDGE_ID++;
    this.tile = tile;
    const n = d.pts.length / 3;
    this.n = n;
    this.pts = new Float64Array(n * 3);
    for (let i = 0; i < n; i++) {
      this.pts[i * 3] = d.pts[i * 3] + ox;
      this.pts[i * 3 + 1] = d.pts[i * 3 + 1];
      this.pts[i * 3 + 2] = d.pts[i * 3 + 2] + oz;
    }
    this.cum = new Float64Array(n);
    for (let i = 1; i < n; i++) this.cum[i] = this.cum[i - 1] + Math.hypot(this.pts[i * 3] - this.pts[i * 3 - 3], this.pts[i * 3 + 2] - this.pts[i * 3 - 1]);
    this.len = this.cum[n - 1];
    this.fill(d, ox, oz);
    this.nodeA = null; this.nodeB = null;
    // Kurvigkeit: Geschwindigkeitslimit pro Punkt (aus Richtungsänderung)
    this.vmax = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      if (i === 0 || i === n - 1) { this.vmax[i] = 999; continue; }
      const ax = this.pts[i * 3] - this.pts[i * 3 - 3], az = this.pts[i * 3 + 2] - this.pts[i * 3 - 1];
      const bx = this.pts[i * 3 + 3] - this.pts[i * 3], bz = this.pts[i * 3 + 5] - this.pts[i * 3 + 2];
      const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz);
      const ang = Math.acos(Math.max(-1, Math.min(1, (ax * bx + az * bz) / (la * lb || 1))));
      const R = ang > 1e-3 ? ((la + lb) / 2) / ang : 1e6;
      this.vmax[i] = Math.sqrt((d.latAcc || 3.2) * R);
    }
    // über mehrere Punkte glätten (kurze Segmente)
    const v2 = Float32Array.from(this.vmax);
    for (let i = 1; i < n - 1; i++) {
      let m = this.vmax[i];
      for (let j = i - 3; j <= i + 3; j++) if (j > 0 && j < n - 1) m = Math.min(m, this.vmax[j] * (1 + Math.abs(this.cum[j] - this.cum[i]) / 60));
      v2[i] = m;
    }
    this.vmax = v2;
  }
  // Angaben aus den Kachel-Daten übernehmen (auch nachträglich, wenn eine Nur-Netz-Kachel zur vollen Kachel wird)
  fill(d, ox, oz) {
    Object.assign(this, {
      keyA: d.keyA, keyB: d.keyB, clipA: d.clipA, clipB: d.clipB, cls: d.cls, rank: d.rank, oneway: d.oneway, ramp: d.ramp,
      lanes: d.lanes, laneW: d.laneW, groupOff: d.groupOff, width: d.width, speed: d.speed, limit: d.lim, traffic: d.traffic, brunnel: d.brunnel, bt: d.bt || '',
      urban: d.urban || 0, sw: d.sw || null, swk: d.swk || null, bays: d.bays || null, xl: d.xl || null, xr: d.xr || null, tro: d.tro || null,
      kind: d.kind, tunnel: d.tunnel, bridge: d.bridge, service: d.service, emb: d.emb, diesel: d.diesel, dirRule: d.dirRule || 0, crossD: d.cross,
      stopA: d.stopA || 0, stopB: d.stopB || 0, ctlA: d.ctlA || 0, ctlB: d.ctlB || 0, postA: post(d.postA, ox, oz), postB: post(d.postB, ox, oz),
    });
  }
  // Zusatzbreite des Belags (Beschleunigungs- und Verzögerungsstreifen) auf der Seite s (−1 links, +1 rechts) im Abschnitt i bei t
  extra(s, i, t) { const X = s < 0 ? this.xl : this.xr; return X && i >= 0 && i < this.n - 1 ? X[i] + (X[i + 1] - X[i]) * t : 0; }
  // Liegt der Abschnitt i zwischen Stützmauern (Einschnitt)?
  walled(i) { const T = this.tro; return !!T && i >= 0 && i < this.n - 1 && T[i] === 1 && T[i + 1] === 1; }
  // Rechte Normale je Punkt, an Knicken auf Gehrung (Spurlinien bleiben dadurch durchgehend): Paare rx, rz
  _miter() {
    const n = this.n, p = this.pts, m = new Float32Array(n * 2), dir = (i) => { const dx = p[i * 3 + 3] - p[i * 3], dz = p[i * 3 + 5] - p[i * 3 + 2], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; };
    let a = dir(0); for (let i = 0; i < n; i++) { const b = i < n - 1 ? dir(i) : a; let x = a[0] + b[0], z = a[1] + b[1]; const l = Math.hypot(x, z); if (l < 0.6) { x = b[0]; z = b[1]; } else { const k = Math.min(1.7, 2 / l) / l; x *= k; z *= k; } m[i * 2] = x; m[i * 2 + 1] = z; a = b; }
    return (this.mit = m);
  }
  // Position (+Tangente, rechte Normale rx/rz für Querversatz) an Distanz d entlang der Geometrie
  sample(d, out) {
    const c = this.cum, n = this.n;
    if (d <= 0) d = 0; if (d >= this.len) d = this.len;
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= d) lo = m; else hi = m; }
    const l = c[hi] - c[lo];
    const t = l > 0 ? (d - c[lo]) / l : 0;
    const p = this.pts;
    out.x = p[lo * 3] + (p[hi * 3] - p[lo * 3]) * t;
    out.y = p[lo * 3 + 1] + (p[hi * 3 + 1] - p[lo * 3 + 1]) * t;
    out.z = p[lo * 3 + 2] + (p[hi * 3 + 2] - p[lo * 3 + 2]) * t;
    let tx = p[hi * 3] - p[lo * 3], tz = p[hi * 3 + 2] - p[lo * 3 + 2];
    const tl = Math.hypot(tx, tz) || 1;
    out.tx = tx / tl; out.tz = tz / tl;
    out.slope = l > 0 ? (p[hi * 3 + 1] - p[lo * 3 + 1]) / l : 0;
    const m = this.mit || this._miter(); out.rx = m[lo * 2] + (m[hi * 2] - m[lo * 2]) * t; out.rz = m[lo * 2 + 1] + (m[hi * 2 + 1] - m[lo * 2 + 1]) * t;
    out.seg = lo;
    return out;
  }
  vmaxAt(d) {
    const c = this.cum; let lo = 0, hi = this.n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= d) lo = m; else hi = m; }
    return Math.min(this.vmax[lo], this.vmax[hi]);
  }
}

export class RoadGraph {
  constructor() {
    this.nodes = new Map();
    this.edgesByTile = new Map();
    this.edgeCount = 0;
    this.rev = 0;   // ändert sich mit jeder Kachel, die dazukommt oder wegfällt
    this.dangling = new Set();
  }
  node(key) {
    let n = this.nodes.get(key);
    if (!n) { n = { key, links: [], x: 0, y: 0, z: 0, alias: null }; this.nodes.set(key, n); }
    return n;
  }
  addTile(tile, edgesData, ox, oz) {
    const list = [];
    edgesData.forEach((d, idx) => {
      const e = new Edge(d, tile, ox, oz);
      e.dataIndex = idx;   // Platz in den Kachel-Daten (Kreuzungsflächen verweisen darauf)
      if (e.len >= 0.5) list.push(e);
    });
    for (const e of list) {
      e.nodeA = this._attach(e, true);
      e.nodeB = this._attach(e, false);
    }
    this.edgesByTile.set(tile.key, list);
    this.edgeCount += list.length; this.rev++;
    return list;
  }
  _attach(e, atStart) {
    const key = atStart ? e.keyA : e.keyB;
    const clip = atStart ? e.clipA : e.clipB;
    const i = atStart ? 0 : e.n - 1;
    const x = e.pts[i * 3], y = e.pts[i * 3 + 1], z = e.pts[i * 3 + 2];
    let n = this.nodes.get(key);
    if (!n && clip) {
      // Kachelgrenze: passenden Knoten in der Nähe suchen (Rundungsabweichungen)
      for (const m of this._nearDangling(x, z)) { if (Math.hypot(m.x - x, m.z - z) < 2.5) { n = m; break; } }
    }
    if (!n) { n = this.node(key); n.x = x; n.y = y; n.z = z; n.clip = clip; }
    n.links.push({ e, atStart });
    if (n.clip && n.links.length === 1) this.dangling.add(n); else this.dangling.delete(n);
    return n;
  }
  _nearDangling(x, z) {
    const out = [];
    for (const n of this.dangling) if (Math.abs(n.x - x) < 3 && Math.abs(n.z - z) < 3) out.push(n);
    return out;
  }
  removeTile(tile) {
    const list = this.edgesByTile.get(tile.key);
    if (!list) return;
    for (const e of list) {
      for (const n of [e.nodeA, e.nodeB]) {
        if (!n) continue;
        n.links = n.links.filter(l => l.e !== e);
        if (n.links.length === 0) { this.nodes.delete(n.key); this.dangling.delete(n); }
        else if (n.clip && n.links.length === 1) this.dangling.add(n);
      }
      e.dead = true;
    }
    this.edgeCount -= list.length; this.rev++;
    this.edgesByTile.delete(tile.key);
  }
  *allEdges() { for (const l of this.edgesByTile.values()) yield* l; }
  // Verbindungen beim Verlassen einer Kante am Knoten (in Fahrtrichtung)
  exits(e, forward) {
    const node = forward ? e.nodeB : e.nodeA;
    if (!node) return [];
    const out = [];
    for (const l of node.links) {
      if (l.e === e && l.atStart === !forward) continue;
      const dir = l.atStart ? 1 : -1; // Fahrtrichtung entlang der neuen Kante
      if (l.e.oneway === 1 && dir !== 1) continue;
      if (l.e.oneway === -1 && dir !== -1) continue;
      out.push({ e: l.e, dir });
    }
    return out;
  }
}
