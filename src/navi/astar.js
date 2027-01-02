// Navi: Graph aus Kachel-Fragmenten zusammensetzen und kürzeste Fahrzeit suchen (kantenbasiertes A*
// mit Einbahnstraßen und Abbiegekosten). Zustände sind gerichtete Kanten („Bögen“): arc = 2·Kante + Richtung,
// Richtung 0 = a→b, 1 = b→a.
import { CLS, latOfMercY, tileSize } from './graph.js';

const INF = Infinity;
const MOTORWAY = 0, TRUNK = 1, PRIMARY = 2, SECONDARY = 3, TERTIARY = 4, MINOR = 5, SERVICE = 6, TRACK = 7;
export const angDiff = (a, b) => { let d = (b - a) % 360; if (d > 180) d -= 360; if (d <= -180) d += 360; return d; };

// Reisegeschwindigkeit (km/h) je Klasse; u = Anteil städtischer Bebauung der Kachel (0…1)
function speedOf(e, u) {
  let v;
  switch (e.ci) {
    case MOTORWAY: v = e.ramp ? 55 : 118; break;
    case TRUNK: v = e.ramp ? 50 : e.oneway ? 100 : 85 - 25 * u; break;
    case PRIMARY: v = e.ramp ? 45 : 82 - 32 * u; break;
    case SECONDARY: v = e.ramp ? 40 : 72 - 27 * u; break;
    case TERTIARY: v = 62 - 24 * u; break;
    case MINOR: v = e.sub === 'living_street' ? 10 : 34 - 6 * u; break;
    case SERVICE: v = e.sub === 'parking_aisle' || e.sub === 'driveway' ? 8 : 14; break;
    default: v = 14;
  }
  if (e.unpaved) v = Math.min(v, 35);
  return v / 3.6;
}

// Fahrzeit (s) einer Kante samt Strafen (Wirtschaftswege, private Wege, Autobahn meiden)
function edgeTime(e, u, opts) {
  let t = e.len / speedOf(e, u);
  if (e.ci === SERVICE) t *= 2;
  if (e.ci === TRACK) t *= 4;
  if (e.noAccess) t *= 8;
  if (e.brunnel === 'ford') t *= 5;
  if (opts.avoidMotorways && e.ci === MOTORWAY) return INF;          // Autobahn und Autobahnrampen: ausgeschlossen (sonst nur teurer)
  if (opts.avoidMotorways && e.ci === TRUNK && e.oneway) t *= 4;
  if (opts.avoidToll && e.toll) t *= 4;
  return t;
}

class UnionFind {
  constructor(n) { this.p = new Int32Array(n); for (let i = 0; i < n; i++) this.p[i] = i; }
  find(i) { const p = this.p; while (p[i] !== i) { p[i] = p[p[i]]; i = p[i]; } return i; }
  union(a, b) { a = this.find(a); b = this.find(b); if (a !== b) this.p[Math.max(a, b)] = Math.min(a, b); }
}

// Fragmente → Graph. Randknoten benachbarter Kacheln werden über Nähe verknüpft (Zuschnittpunkte stimmen
// zwischen Zoomstufen nur ungefähr überein, weil gröbere Kacheln vereinfachte Linien haben).
export function buildGraph(frags, opts = {}) {
  const keyIdx = new Map();
  let nx = [], ny = [];
  const nodeOf = (k, x, y) => { let i = keyIdx.get(k); if (i === undefined) { i = nx.length; keyIdx.set(k, i); nx.push(x); ny.push(y); } return i; };
  const E = [];
  const bnd = [];   // Randknoten: [Knoten, Fragment, Zoom, Klasse, Rampe]
  frags.forEach((f, fi) => {
    for (const e of f.edges) {
      const n = e.pts.length;
      const a = nodeOf(e.ka, e.pts[0], e.pts[1]), b = nodeOf(e.kb, e.pts[n - 2], e.pts[n - 1]);
      E.push({ e, f: fi, a, b });
      if (e.ca) bnd.push(a, fi, f.z, e.ci, e.ramp ? 1 : 0);
      if (e.cb) bnd.push(b, fi, f.z, e.ci, e.ramp ? 1 : 0);
    }
  });
  const uf = new UnionFind(nx.length);
  // Randknoten zusammenführen
  const cell = 120, grid = new Map();
  for (let r = 0; r < bnd.length; r += 5) {
    const i = bnd[r];
    const k = Math.floor(nx[i] / cell) * 1e6 + Math.floor(ny[i] / cell);
    let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(r);
  }
  const compatible = (c1, c2, r1, r2) => {
    if (c1 === c2) return true;
    if (c1 <= TRUNK && c2 <= TRUNK) return true;                          // Autobahn ↔ Schnellstraße
    if (r1 !== r2 && Math.min(c1, c2) <= TRUNK) return false;
    return Math.abs(c1 - c2) <= 1 && c1 <= TERTIARY && c2 <= TERTIARY;     // Abstufungen an Kachelgrenzen
  };
  for (let r = 0; r < bnd.length; r += 5) {
    const i = bnd[r], fi = bnd[r + 1], z = bnd[r + 2];
    const gx = Math.floor(nx[i] / cell), gy = Math.floor(ny[i] / cell);
    let best = -1, bd = INF;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const a = grid.get((gx + ox) * 1e6 + gy + oy);
      if (!a) continue;
      for (const r2 of a) {
        if (bnd[r2 + 1] === fi) continue;
        const j = bnd[r2];
        const zMin = Math.min(z, bnd[r2 + 2]);
        const tol = Math.max(2.5, tileSize(zMin) / 4096 * (zMin >= 13 ? 3 : 2.5));
        const d = Math.hypot(nx[i] - nx[j], ny[i] - ny[j]);
        if (d > tol || d >= bd) continue;
        if (!compatible(bnd[r + 3], bnd[r2 + 3], bnd[r + 4], bnd[r2 + 4])) continue;
        bd = d; best = j;
      }
    }
    if (best >= 0) uf.union(i, best);
  }
  // Knoten neu nummerieren
  const N0 = nx.length, remap = new Int32Array(N0).fill(-1);
  const X = [], Y = [];
  for (let i = 0; i < N0; i++) {
    const r = uf.find(i);
    if (remap[r] < 0) { remap[r] = X.length; X.push(nx[r]); Y.push(ny[r]); }
    remap[i] = remap[r];
  }
  nx = ny = null;
  const N = X.length;
  // Kanten
  const edges = E.filter(o => { o.a = remap[o.a]; o.b = remap[o.b]; return o.a !== o.b || o.e.len > 30; });
  const M = edges.length;
  const ea = new Int32Array(M), eb = new Int32Array(M);
  const costF = new Float32Array(M), costB = new Float32Array(M), fac = opts.factor ? new Float32Array(M) : null;
  for (let i = 0; i < M; i++) {
    const o = edges[i], e = o.e;
    ea[i] = o.a; eb[i] = o.b;
    let t = edgeTime(e, frags[o.f].urban, opts); if (fac) t *= fac[i] = opts.factor(e);   // Aufschlag für Straßen abseits der bisherigen Route
    costF[i] = e.oneway === -1 ? INF : t;
    costB[i] = e.oneway === 1 ? INF : t;
  }
  // Nachbarschaft (CSR): an jedem Knoten die dort beginnenden Bögen
  const deg = new Int32Array(N + 1);
  for (let i = 0; i < M; i++) { deg[ea[i] + 1]++; deg[eb[i] + 1]++; }
  for (let i = 0; i < N; i++) deg[i + 1] += deg[i];
  const adj = new Int32Array(2 * M), fill = deg.slice(0, N);
  for (let i = 0; i < M; i++) { adj[fill[ea[i]]++] = i * 2; adj[fill[eb[i]]++] = i * 2 + 1; }
  // Kreuzungen: Hofeinfahrten, Parkplatzwege und Feldwege halten den Verkehr auf der Straße nicht auf
  const cross = new Uint8Array(N);
  for (let i = 0; i < M; i++) if (edges[i].e.ci <= MINOR) { if (cross[ea[i]] < 9) cross[ea[i]]++; if (cross[eb[i]] < 9) cross[eb[i]]++; }
  // Kosinus der Breite je Knoten (Mercator → echte Meter für die Schätzfunktion)
  const kLat = new Float32Array(N);
  for (let i = 0; i < N; i++) kLat[i] = Math.cos(latOfMercY(Y[i]));
  return {
    frags, edges, N, M, fac, X: Float64Array.from(X), Y: Float64Array.from(Y), ea, eb, costF, costB, adjStart: deg, adj, kLat, cross,
    lht: !!opts.lht, opts,
  };
}

// ------------------------------------------------------------ Bogen-Hilfen
export const arcFrom = (G, a) => (a & 1 ? G.eb[a >> 1] : G.ea[a >> 1]);
export const arcTo = (G, a) => (a & 1 ? G.ea[a >> 1] : G.eb[a >> 1]);
export const arcCost = (G, a) => (a & 1 ? G.costB[a >> 1] : G.costF[a >> 1]);
// Kurs beim Verlassen des Startknotens bzw. beim Erreichen des Endknotens
export const arcBearOut = (G, a) => { const e = G.edges[a >> 1].e; return a & 1 ? e.bB + 180 : e.bA; };
export const arcBearIn = (G, a) => { const e = G.edges[a >> 1].e; return a & 1 ? e.bA + 180 : e.bB; };
export const degree = (G, n) => G.adjStart[n + 1] - G.adjStart[n];

// Abbiegekosten (s) für den Übergang von Bogen x in Bogen y am gemeinsamen Knoten
export function turnCost(G, x, y) {
  if ((x ^ 1) === y) return degree(G, arcTo(G, x)) === 1 ? 20 : INF;   // Wenden nur in Sackgassen
  let d = angDiff(arcBearIn(G, x), arcBearOut(G, y));
  if (G.lht) d = -d;                     // Linksverkehr: Seiten tauschen
  const a = Math.abs(d);
  const ey = G.edges[y >> 1].e;
  let c = 0;
  if (a < 25) c = 0;
  else if (a < 60) c = 1.5;
  else if (a < 125) c = d > 0 ? 4 : 9;   // rechts / links (Gegenverkehr kreuzen)
  else if (a < 165) c = d > 0 ? 9 : 15;
  else c = 40;
  // Kreuzungen auf normalen Straßen kosten etwas Zeit (Ampeln, Vorfahrt)
  if (ey.ci >= PRIMARY && !ey.ramp && G.cross[arcTo(G, x)] >= 3) c += 1.5;
  return c;
}

// ------------------------------------------------------------ Einrasten auf die nächste Kante
// Liefert Kandidaten {edge, t (0…1 entlang der Geometrie), along (m ab a), d (Abstand m), x, y}
export function snap(G, x, y, maxDist, opts = {}) {
  const out = [];
  const k = Math.cos(latOfMercY(y));
  const maxM = maxDist / k;
  for (let i = 0; i < G.M; i++) {
    const o = G.edges[i], f = G.frags[o.f], P = o.e.pts;
    if (x < f.x0 - maxM || y < f.y0 - maxM || x > f.x0 + f.size + maxM || y > f.y0 + f.size + maxM) continue;
    let bd = INF, bt = 0, bx = 0, by = 0, acc = 0, along = 0, segDir = 0;
    for (let j = 0; j + 3 < P.length; j += 2) {
      const sx = P[j + 2] - P[j], sy = P[j + 3] - P[j + 1];
      const L2 = sx * sx + sy * sy, L = Math.sqrt(L2);
      const t = L2 > 0 ? Math.max(0, Math.min(1, ((x - P[j]) * sx + (y - P[j + 1]) * sy) / L2)) : 0;
      const px = P[j] + sx * t, py = P[j + 1] + sy * t;
      const d = Math.hypot(px - x, py - y);
      if (d < bd) { bd = d; bx = px; by = py; along = acc + L * t; segDir = Math.atan2(sx, -sy) * 180 / Math.PI; }
      acc += L;
    }
    if (bd > maxM) continue;
    const e = o.e; if (opts.filter && !opts.filter(e, segDir)) continue;
    let pen = 0;   // Nebenwege nur, wenn nichts Besseres in der Nähe ist
    if (e.ci === SERVICE) pen = 12; else if (e.ci === TRACK) pen = 25;
    if (opts.noRamp && e.ramp) pen += 10;
    bt = acc > 0 ? along / acc : 0;
    out.push({ edge: i, t: bt, d: bd * k, score: bd * k + pen, x: bx, y: by, dir: segDir });
  }
  out.sort((a, b) => a.score - b.score);
  if (!out.length) return out;
  const lim = out[0].score + (opts.spread ?? 20);
  return out.filter((c, i) => i < (opts.max || 4) && c.score <= lim);
}

// Hängt die Kante am Straßennetz? Parkplatz- und Hofwege sind in den Kartendaten oft kleine Inseln ohne Anschluss: Von dort führt keine
// Route weg. back: umgekehrt gefragt (kommt man hin?). Ab `cap` erreichbaren Knoten gilt der Anschluss als vorhanden.
export function connected(G, edge, back = false, cap = 400) {
  const seen = new Set(), st = [], go = (a) => { if (arcCost(G, back ? a ^ 1 : a) < INF) { const n = arcTo(G, a); if (!seen.has(n)) { seen.add(n); st.push(n); } } };
  go(edge * 2); go(edge * 2 + 1);
  while (st.length) { if (seen.size >= cap) return true; const n = st.pop(); for (let p = G.adjStart[n], e = G.adjStart[n + 1]; p < e; p++) go(G.adj[p]); }
  return false;
}

// ------------------------------------------------------------ Binärer Heap (Priorität, Bogen)
class Heap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, val) {
    const K = this.k, V = this.v;
    let i = K.length; K.push(key); V.push(val);
    while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= key) break; K[i] = K[p]; V[i] = V[p]; i = p; }
    K[i] = key; V[i] = val;
  }
  pop() {
    const K = this.k, V = this.v;
    const top = V[0], lk = K.pop(), lv = V.pop();
    const n = K.length;
    if (n) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && K[c + 1] < K[c]) c++;
        if (K[c] >= lk) break;
        K[i] = K[c]; V[i] = V[c]; i = c;
      }
      K[i] = lk; V[i] = lv;
    }
    return top;
  }
  minKey() { return this.k[0]; }
}

// ------------------------------------------------------------ Suche
// start/goal: Listen von snap()-Kandidaten. heading: Fahrtrichtung am Start (Kompassgrad) oder null, strict: nur in dieser Richtung
// losfahren, goalHeading: nur in dieser Richtung ankommen (Anschluss an ein bestehendes Stück Route).
export function findRoute(G, starts, goals, opts = {}) {
  const VMAX = 34;   // m/s für die Schätzfunktion (≈ 122 km/h)
  const W = opts.weight ?? 1.0;
  const gx = goals[0].x, gy = goals[0].y;
  const h = (n) => Math.hypot(G.X[n] - gx, G.Y[n] - gy) * G.kLat[n] / VMAX * W;
  const A = 2 * G.M;
  const g = new Float64Array(A).fill(INF);
  const par = new Int32Array(A).fill(-1);
  const done = new Uint8Array(A);
  const heap = new Heap();
  const seedOf = new Map();   // Startbogen → Teilkosten
  // Startbögen (Teilstück ab dem Einrastpunkt)
  for (const s of starts) {
    for (const dir of [0, 1]) {
      const arc = s.edge * 2 + dir;
      const c = arcCost(G, arc);
      if (c === INF) continue;
      const frac = dir === 0 ? 1 - s.t : s.t;
      let pen = s.d / 4;   // Abstand zur Straße
      if (opts.heading != null) {
        const segBear = dir === 0 ? s.dir : s.dir + 180;
        const dd = Math.abs(angDiff(opts.heading, segBear)); if (opts.strict && dd > 95) continue;
        if (dd > 100) pen += opts.speed > 3 ? 45 : 15;   // dafür müsste man wenden
        else if (dd > 60) pen += 5;
      }
      const cost = c * frac + pen;
      if (cost < g[arc]) { g[arc] = cost; seedOf.set(arc, { s, frac, pen }); heap.push(cost + h(arcTo(G, arc)), arc); }
    }
  }
  // Ziel-Bögen je Knoten: Einfahrt in die Zielkante bis zum Einrastpunkt
  const goalAt = new Map(), wrong = (t, dir) => opts.goalHeading != null && Math.abs(angDiff(opts.goalHeading, dir === 0 ? t.dir : t.dir + 180)) > 95;
  for (const t of goals) for (const dir of [0, 1]) {
    const arc = t.edge * 2 + dir;
    const c = arcCost(G, arc);
    if (c === INF || wrong(t, dir)) continue;
    const frac = dir === 0 ? t.t : 1 - t.t;
    const n = arcFrom(G, arc);
    let a = goalAt.get(n); if (!a) goalAt.set(n, a = []);
    a.push({ arc, part: c * frac + t.d / 4, t });
  }
  let best = INF, bestPrev = -1, bestArc = -1, bestGoal = null, direct = null;
  // Start und Ziel auf derselben Kante, Ziel liegt voraus
  for (const s of starts) for (const t of goals) {
    if (s.edge !== t.edge) continue;
    for (const dir of [0, 1]) {
      const arc = s.edge * 2 + dir;
      if (arcCost(G, arc) === INF || !seedOf.has(arc) || wrong(t, dir)) continue;
      const ahead = dir === 0 ? t.t - s.t : s.t - t.t;
      if (ahead < 0) continue;
      const cost = arcCost(G, arc) * ahead + seedOf.get(arc).pen + t.d / 4;
      if (cost < best) { best = cost; direct = { arc, s, t }; }
    }
  }
  let pops = 0;
  const maxPops = opts.maxPops || 3e6;
  while (heap.size) {
    if (heap.minKey() >= best) break;
    const x = heap.pop();
    if (done[x]) continue;
    done[x] = 1;
    if (++pops > maxPops) break;
    const n = arcTo(G, x);
    const gx0 = g[x];
    const gl = goalAt.get(n);
    if (gl) for (const q of gl) {
      if (q.arc === x) continue;
      const tc = turnCost(G, x, q.arc);
      if (tc === INF) continue;
      const c = gx0 + tc + q.part;
      if (c < best) { best = c; bestPrev = x; bestArc = q.arc; bestGoal = q.t; direct = null; }
    }
    for (let p = G.adjStart[n], pe = G.adjStart[n + 1]; p < pe; p++) {
      const y = G.adj[p];
      if (done[y] || seedOf.has(y)) continue;
      const c = arcCost(G, y);
      if (c === INF) continue;
      const tc = turnCost(G, x, y);
      if (tc === INF) continue;
      const gy = gx0 + tc + c;
      if (gy < g[y]) { g[y] = gy; par[y] = x; heap.push(gy + h(arcTo(G, y)), y); }
    }
  }
  if (best === INF) return { ok: false, pops };
  if (direct) return { ok: true, cost: best, pops, arcs: [], start: { arc: direct.arc, ...direct.s }, goal: { arc: direct.arc, ...direct.t }, direct: true };
  const arcs = [];
  for (let a = bestPrev; a >= 0; a = par[a]) arcs.push(a);
  arcs.reverse();
  const first = arcs.shift();
  const sd = seedOf.get(first);
  return { ok: true, cost: best, pops, arcs, start: { arc: first, ...sd.s }, goal: { arc: bestArc, ...bestGoal } };
}

export { CLS };
