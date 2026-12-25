// Navi: Straßennetz einer Vektorkachel (beliebige Zoomstufe) als Graph-Baustein für die Routensuche.
// Koordinaten sind globale Web-Mercator-Meter, Längen echte Meter (Mercator × cos Breite).
import { EARTH_CIRC, TILE_M } from '../shared/geo.js';
import { parseOneway, roadProfile } from '../shared/roadclasses.js';
import { joinRoads } from '../shared/joinlines.js';

export const NAV_LAYERS = new Set(['transportation', 'transportation_name']);
export const CLS = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'track'];
export const RANK = [9, 8, 7, 6, 5, 4, 2, 1];
const CLS_IDX = Object.fromEntries(CLS.map((c, i) => [c, i]));
// Knotenraster: 1/8 Einheit einer z14-Kachel – identisch mit den Knoten des Spiel-Straßengraphen
const KEY_UNIT = TILE_M / 4096 / 8;
const TAU = Math.PI * 2;

export const latOfMercY = (y) => Math.atan(Math.sinh(Math.PI - TAU * y / EARTH_CIRC));
export const tileSize = (z) => EARTH_CIRC / Math.pow(2, z);

// Kompasskurs (Grad, 0 = Nord, 90 = Ost) in Mercator-Koordinaten (y zeigt nach Süden)
export const bearing = (dx, dy) => Math.atan2(dx, -dy) * 180 / Math.PI;

// Liang-Barsky-Zuschnitt einer Polylinie auf [0,E]², mit Markierung der Schnittpunkte am Rand
function clip(part, E) {
  const out = [];
  let cur = null;
  for (let i = 0; i + 3 < part.length; i += 2) {
    const ax = part[i], ay = part[i + 1], bx = part[i + 2], by = part[i + 3];
    const dx = bx - ax, dy = by - ay;
    let t0 = 0, t1 = 1, ok = true;
    const p = [-dx, dx, -dy, dy], q = [ax, E - ax, ay, E - ay];
    for (let k = 0; k < 4; k++) {
      if (p[k] === 0) { if (q[k] < 0) { ok = false; break; } }
      else {
        const r = q[k] / p[k];
        if (p[k] < 0) { if (r > t1) { ok = false; break; } if (r > t0) t0 = r; }
        else { if (r < t0) { ok = false; break; } if (r < t1) t1 = r; }
      }
    }
    if (!ok || t1 - t0 < 1e-9) { cur = null; continue; }
    if (!cur || t0 > 0) { cur = { u: [ax + dx * t0], v: [ay + dy * t0], c: [t0 > 0] }; out.push(cur); }
    cur.u.push(ax + dx * t1); cur.v.push(ay + dy * t1); cur.c.push(t1 < 1);
    if (t1 < 1) cur = null;
  }
  return out;
}

// Richtung am Anfang/Ende einer Polylinie über die ersten/letzten ~12 m (robust gegen Mini-Segmente)
function endBearings(pts, k) {
  const n = pts.length / 2;
  const want = 12 / k;
  let i = 1;
  for (let acc = 0; i < n - 1; i++) { acc += Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]); if (acc >= want) break; }
  const bA = bearing(pts[i * 2] - pts[0], pts[i * 2 + 1] - pts[1]);
  let j = n - 2;
  for (let acc = 0; j > 0; j--) { acc += Math.hypot(pts[j * 2 + 2] - pts[j * 2], pts[j * 2 + 3] - pts[j * 2 + 1]); if (acc >= want) break; }
  const bB = bearing(pts[n * 2 - 2] - pts[j * 2], pts[n * 2 - 1] - pts[j * 2 + 1]);
  return [bA, bB];
}

// Dekodierte Kachel (Layer transportation + transportation_name) → Fragment
export function buildFragment(layers, z, x, y) {
  const TS = tileSize(z);
  const frag = { z, x, y, x0: x * TS, y0: y * TS, size: TS, edges: [], names: [], urban: 0.35, nameGrid: null };
  const tr = layers && layers.transportation;
  if (!tr) return frag;
  const E = tr.extent || 4096;
  const unit = TS / E;
  const kTile = Math.cos(latOfMercY(frag.y0 + TS / 2));
  // Beim Glätten der Kacheln verlorene Einmündungen wiederherstellen – genau wie in der Spielwelt
  if (z >= 12) joinRoads(tr.features.filter(f => f.type === 2 && f.geom).map(f => ({ parts: f.geom, props: f.props, prof: roadProfile(f.props) })).filter(r => r.prof));
  // 1) Zuschneiden
  const pieces = [];
  let minorLen = 0;
  for (const f of tr.features) {
    if (f.type !== 2 || !f.geom) continue;
    const p = f.props;
    const ci = CLS_IDX[p.class];
    if (ci === undefined) continue;
    const info = {
      ci,
      ramp: p.ramp === 1 || p.ramp === '1' || p.ramp === true,
      oneway: z >= 12 ? parseOneway(p.oneway) : 0,
      brunnel: p.brunnel === 'bridge' || p.brunnel === 'tunnel' || p.brunnel === 'ford' ? p.brunnel : '',
      sub: p.service || p.subclass || '',
      noAccess: p.access === 'no' || p.access === 'private',
      unpaved: p.surface === 'unpaved',
      toll: p.toll === 1 || p.toll === '1',
    };
    const br = z < 12 ? 0 : p.brunnel === 'bridge' ? 1 : p.brunnel === 'tunnel' ? 2 : 0;
    const tier = br ? (br === 1 ? 'b' : 't') + (p.layer !== undefined && p.layer !== null ? +p.layer : br === 1 ? 1 : -1) : 'g';
    for (const part of f.geom) {
      if (part.length < 4) continue;
      for (const c of clip(part, E)) {
        if (c.u.length < 2) continue;
        pieces.push({ info, tier, ...c });
        if (ci >= 5 && ci <= 6) for (let i = 1; i < c.u.length; i++) minorLen += Math.hypot(c.u[i] - c.u[i - 1], c.v[i] - c.v[i - 1]) * unit * kTile;
      }
    }
  }
  if (z >= 12) {
    const areaKm2 = Math.pow(TS * kTile / 1000, 2);
    frag.urban = Math.max(0, Math.min(1, (minorLen / 1000 / areaKm2 - 5) / 10));
  }
  // 2) Knoten: gemeinsame Stützpunkte (global gerastert). Berühren sich Strecken verschiedener Ebenen nur zufällig (keine endet dort),
  // sind sie nicht verbunden – sonst ginge die Route von der Brücke auf die Straße darunter. Dieselbe Regel wie in der Spielwelt (worker/net.js)
  const keyOf = (u, v) => Math.round((frag.x0 + u * unit) / KEY_UNIT) + ',' + Math.round((frag.y0 + v * unit) / KEY_UNIT);
  const count = new Map();
  for (const p of pieces) {
    const n = p.u.length;
    p.keys = new Array(n);
    for (let i = 0; i < n; i++) {
      const k = keyOf(p.u[i], p.v[i]), end = i === 0 || i === n - 1, w = end ? 2 : 1;
      p.keys[i] = k;
      let q = count.get(k); if (!q) count.set(k, q = { ends: 0, n: 0, tier: p.tier, tiers: null });
      if (end) q.ends++;
      if (!q.tiers && q.tier !== p.tier) q.tiers = new Map([[q.tier, q.n]]);
      q.n += w;
      if (q.tiers) q.tiers.set(p.tier, (q.tiers.get(p.tier) || 0) + w);
    }
  }
  for (const p of pieces) {
    p.node = p.keys.map((k) => { const q = count.get(k); return (q.tiers && !q.ends ? q.tiers.get(p.tier) : q.n) >= 2; });
    p.keys = p.keys.map((k) => { const q = count.get(k); return q.tiers && !q.ends ? k + '~' + p.tier : k; });
  }
  const onEdge = (u, v) => u <= 1e-6 || v <= 1e-6 || u >= E - 1e-6 || v >= E - 1e-6;
  // 3) An Knoten in Kanten zerlegen
  for (const p of pieces) {
    const n = p.u.length;
    let s = 0;
    for (let i = 1; i < n; i++) {
      if (i !== n - 1 && !p.node[i]) continue;
      const pts = [];
      for (let j = s; j <= i; j++) {
        const X = frag.x0 + p.u[j] * unit, Y = frag.y0 + p.v[j] * unit;
        if (pts.length && Math.abs(X - pts[pts.length - 2]) < 1e-6 && Math.abs(Y - pts[pts.length - 1]) < 1e-6) continue;
        pts.push(X, Y);
      }
      if (pts.length >= 4 && p.keys[s] !== p.keys[i]) {
        const P = Float64Array.from(pts);
        const k = Math.cos(latOfMercY((P[1] + P[P.length - 1]) / 2));
        let len = 0;
        for (let q = 2; q < P.length; q += 2) len += Math.hypot(P[q] - P[q - 2], P[q + 1] - P[q - 1]);
        len *= k;
        const [bA, bB] = endBearings(P, k);
        frag.edges.push({
          ka: p.keys[s], kb: p.keys[i], pts: P, len, bA, bB, ...p.info,
          ca: p.c[s] || onEdge(p.u[s], p.v[s]), cb: p.c[i] || onEdge(p.u[i], p.v[i]),
        });
      }
      s = i;
    }
  }
  // Straßennamen (für die Ansagen; Zuordnung erst für Kanten auf der Route)
  const tn = layers.transportation_name;
  if (tn) {
    const u2 = TS / (tn.extent || 4096);
    for (const f of tn.features) {
      if (f.type !== 2 || !f.geom) continue;
      const p = f.props;
      const name = p['name:de'] || p.name_de || p.name || '';
      const ref = p.ref || '';
      if (!name && !ref) continue;
      for (const part of f.geom) {
        if (part.length < 4) continue;
        const P = new Float64Array(part.length);
        for (let i = 0; i < part.length; i += 2) { P[i] = frag.x0 + part[i] * u2; P[i + 1] = frag.y0 + part[i + 1] * u2; }
        frag.names.push({ name, ref, ci: CLS_IDX[p.class] ?? -1, pts: P });
      }
    }
  }
  return frag;
}

// Name/Nummer einer Kante: nächstgelegene, gleich gerichtete Linie des Namens-Layers
export function nameFor(frag, pts) {
  if (!frag || !frag.names.length) return null;
  if (!frag.nameGrid) {
    const cell = frag.size / 32, g = new Map();
    frag.names.forEach((nm, ni) => {
      const P = nm.pts;
      for (let i = 0; i + 3 < P.length; i += 2) {
        const x0 = Math.min(P[i], P[i + 2]), x1 = Math.max(P[i], P[i + 2]), y0 = Math.min(P[i + 1], P[i + 3]), y1 = Math.max(P[i + 1], P[i + 3]);
        for (let cy = Math.floor((y0 - frag.y0) / cell); cy <= Math.floor((y1 - frag.y0) / cell); cy++)
          for (let cx = Math.floor((x0 - frag.x0) / cell); cx <= Math.floor((x1 - frag.x0) / cell); cx++) {
            const k = cx * 4096 + cy; let a = g.get(k); if (!a) g.set(k, a = []); a.push(ni, i);
          }
      }
    });
    frag.nameGrid = { cell, g };
  }
  const { cell, g } = frag.nameGrid;
  // Prüfpunkt: Mitte der Kante (nach Länge), mit Richtung
  const n = pts.length / 2;
  let tot = 0;
  for (let i = 1; i < n; i++) tot += Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
  let acc = 0, mx = pts[0], my = pts[1], dx = pts[2] - pts[0], dy = pts[3] - pts[1];
  for (let i = 1; i < n; i++) {
    const l = Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
    if (acc + l >= tot / 2) {
      const t = l > 0 ? (tot / 2 - acc) / l : 0;
      dx = pts[i * 2] - pts[i * 2 - 2]; dy = pts[i * 2 + 1] - pts[i * 2 - 1];
      mx = pts[i * 2 - 2] + dx * t; my = pts[i * 2 - 1] + dy * t;
      break;
    }
    acc += l;
  }
  const dl = Math.hypot(dx, dy) || 1;
  const tol = Math.max(4, frag.size / 4096 * 4);
  let best = null, bd = tol;
  const cx = Math.floor((mx - frag.x0) / cell), cy = Math.floor((my - frag.y0) / cell);
  for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
    const a = g.get((cx + ox) * 4096 + cy + oy);
    if (!a) continue;
    for (let q = 0; q < a.length; q += 2) {
      const nm = frag.names[a[q]], P = nm.pts, i = a[q + 1];
      const sx = P[i + 2] - P[i], sy = P[i + 3] - P[i + 1];
      const L2 = sx * sx + sy * sy;
      if (L2 <= 0) continue;
      const t = Math.max(0, Math.min(1, ((mx - P[i]) * sx + (my - P[i + 1]) * sy) / L2));
      const d = Math.hypot(P[i] + sx * t - mx, P[i + 1] + sy * t - my);
      if (d >= bd) continue;
      if (Math.abs(sx * dx + sy * dy) / (Math.sqrt(L2) * dl) < 0.8) continue;   // quer verlaufende Straße
      bd = d; best = nm;
    }
  }
  return best && { name: best.name, ref: best.ref };
}
