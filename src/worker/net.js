// Straßen- und Gleisnetz einer Kachel mit Höhen.
//
// Alle Höhen entstehen auf einem gemeinsamen Netz aus Straßen und Gleisen, das ein Stück in die Nachbarkacheln reicht.
// Dadurch rechnen benachbarte Kacheln an ihrer gemeinsamen Grenze dasselbe aus (keine Stufen), und eine Brücke darf ihre
// Auffahrten auch über die Kachelgrenze hinweg anheben.
//
//   1. Linienzüge zuschneiden, an Knoten in Kanten zerlegen, über die Kachelgrenzen verbinden
//   2. Abzweige und Einfädelungen: solange sich zwei Fahrbahnen überdecken, haben sie dieselbe Höhe (Kopplung)
//   3. Grundhöhen: Gelände bzw. Brücken-/Tunnelprofil, entlang des Netzes geglättet (auch durch die Knoten hindurch)
//   4. Kreuzungen auf verschiedenen Ebenen: fehlt Durchfahrtshöhe, steigt die obere und fällt die untere Strecke – weich
//      über alle angeschlossenen Straßen verteilt (S-förmige Rampen mit klassentypischer Neigung)
import { fillet, roundness } from '../shared/fillet.js';
import { TILE_M } from '../shared/geo.js';
import { namedDikes } from './dikes.js';
import { getNetTile, railKind } from './tiles.js';
import { ensureDem, demHeight } from './dem.js';
import { Heap } from '../shared/heap.js';
import { chainOf, profileAt, chainDistance, waterOf, waterKind, maxSlope } from './brunnel.js';
import { auxLanes } from './auxlanes.js';
import { spreadRoads } from './spread.js';
import { markTroughs } from './trough.js';
import { markTubes } from './roehre.js';
import { stationLevels, levelRamps } from './stationlevel.js';
import { tubeCover } from './terrain.js';

const MAX_SEG = 8;       // m, Stützpunktabstand der gebauten Straßen
const RAIL_SEG = 10;     // m, Stützpunktabstand der gebauten Gleise
const RIM = 45;          // m, so weit hinter der Grenze formen Straßen und Gleise das Gelände am Kachelrand mit
const DS = 8;            // m, Punktabstand auf dem Höhennetz
const MARGIN = 450;      // m, so weit reicht das Netz in die Nachbarkacheln
const TUBE_DEPTH = 9;    // m unter Gelände (Bahntunnel)
const TUBE_RAMP = 150;   // m vom Portal bis zur vollen Tiefe

// Mittlere Rampenneigung g, kürzeste Rampe lmin (m) und Glättungsbreite sig (m) je Straßenklasse
const RAMP = {
  motorway: [0.022, 140, 45], trunk: [0.026, 110, 38], primary: [0.032, 80, 28], secondary: [0.036, 70, 24], tertiary: [0.04, 60, 20],
  raceway: [0.03, 90, 30], minor: [0.048, 45, 15], busway: [0.045, 50, 18], service: [0.06, 30, 11], track: [0.07, 28, 11],
};
const RAMP_LINK = [0.038, 60, 22];                                             // Auf- und Abfahrten
const RAIL_RAMP = [[0.018, 150, 48], [0.026, 110, 36], [0.03, 90, 30], [0.036, 60, 24]];   // Fernbahn, S-/Stadtbahn, U-Bahn, Straßenbahn
const RAIL_HW = [2.1, 2.0, 1.8, 1.45];
const RAIL_CLEAR = [5.7, 5.7, 4.4, 5.0];                                       // Lichtraum über Gleisen (mit Fahrleitung)

// ------------------------------------------------------------------ Geometrie-Helfer
// Liang-Barsky-Zuschnitt einer Polylinie auf ein Rechteck, mit mitgeführter Distanz
export function clipRect(part, dist, X0, Y0, X1, Y1) {
  const out = [];
  let cur = null;
  for (let i = 0; i + 3 < part.length; i += 2) {
    const ax = part[i], ay = part[i + 1], bx = part[i + 2], by = part[i + 3];
    const da = dist[i / 2], db = dist[i / 2 + 1];
    const dx = bx - ax, dy = by - ay;
    let t0 = 0, t1 = 1, ok = true;
    for (let k = 0; k < 4; k++) {
      const p = k === 0 ? -dx : k === 1 ? dx : k === 2 ? -dy : dy, q = k === 0 ? ax - X0 : k === 1 ? X1 - ax : k === 2 ? ay - Y0 : Y1 - ay;
      if (p === 0) { if (q < 0) { ok = false; break; } }
      else {
        const r = q / p;
        if (p < 0) { if (r > t1) { ok = false; break; } if (r > t0) t0 = r; }
        else { if (r < t0) { ok = false; break; } if (r < t1) t1 = r; }
      }
    }
    if (!ok) { cur = null; continue; }
    const x0 = ax + dx * t0, y0 = ay + dy * t0, x1 = ax + dx * t1, y1 = ay + dy * t1;
    const d0 = da + (db - da) * t0, d1 = da + (db - da) * t1;
    if (!cur || t0 > 0) {
      cur = { u: [x0], v: [y0], d: [d0], clip: [t0 > 0] };
      out.push(cur);
    }
    cur.u.push(x1); cur.v.push(y1); cur.d.push(d1); cur.clip.push(t1 < 1);
    if (t1 < 1) cur = null;
  }
  return out.filter(c => c.u.length >= 2);
}
export const clipPolyline = (part, dist, E) => clipRect(part, dist, 0, 0, E, E);

export function segIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
  const rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy;
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((cx - ax) * sy - (cy - ay) * sx) / den;
  const u = ((cx - ax) * ry - (cy - ay) * rx) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { t, u };
}

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Rampenform: 1 auf der Kuppe, 0 am Rampenfuß, dazwischen S-förmig
const shape = (u) => u <= 0 ? 1 : u >= 1 ? 0 : 1 - u * u * (3 - 2 * u);
// kurze Rampe: gleichmäßige Steigung mit knapper Ausrundung oben und unten
const shapeShort = (u) => u <= 0 ? 1 : u >= 1 ? 0 : u < 0.15 ? 1 - u * u / 0.255 : u > 0.85 ? (1 - u) * (1 - u) / 0.255 : 1 - (u - 0.075) / 0.85;
// weiches Maximum zweier Rampen (rundet die Senke zwischen zwei Brücken aus)
const smax = (a, b) => { if (a <= 0.02) return Math.max(a, b); if (b <= 0.02) return a; const h = Math.max(1 - Math.abs(a - b), 0); return Math.max(a, b) + h * h * 0.25 * Math.min(1, a, b); };

// ------------------------------------------------------------------ 1) Kanten
// Ebene einer Strecke: OSM-Wert „layer“, sonst Brücke 1, Tunnel -1, Boden 0
const levelOf = (p, br) => p.layer !== undefined && p.layer !== null ? +p.layer : br === 1 ? 1 : br === 2 ? -1 : 0;

// Teilstücke (u, v, d, clip, code) an gemeinsamen Punkten zerlegen. Punkte, an denen sich Strecken verschiedener Ebenen
// nur zufällig treffen (keine endet dort), sind keine Knoten – sonst wäre die Brücke mit der Straße darunter verbunden.
function splitPieces(pieces, keyOf, k, maxSeg, E) {
  // Enden aller Strecken (in Metern): Wo eine endet, ohne denselben Punkt zu teilen (Einmündung auf ein Geradstück), bleibt die Linie, wie sie ist
  const tips = new Map(), cell = (x, z) => Math.floor(x / 16) * 65536 + Math.floor(z / 16);
  const tipNear = (x, z, r) => { for (let ax = Math.floor((x - r) / 16); ax <= Math.floor((x + r) / 16); ax++) for (let az = Math.floor((z - r) / 16); az <= Math.floor((z + r) / 16); az++) { const a = tips.get(ax * 65536 + az); if (a) for (let i = 0; i < a.length; i += 2) if (Math.abs(a[i] - x) <= r && Math.abs(a[i + 1] - z) <= r) return true; } return false; };
  // Punkte dicht an der Kachelgrenze bleiben: Beide Kacheln zeichnen dort dieselbe Linie
  const atBorder = (x, z, m) => E !== undefined && (x < m || z < m || x > E * k - m || z > E * k - m);
  const at = new Map();
  for (const p of pieces) {
    const n = p.u.length;
    p.keys = new Array(n);
    for (let i = 0; i < n; i++) {
      const key = p.keys[i] = keyOf(p.u[i], p.v[i]), end = i === 0 || i === n - 1, w = end ? 2 : 1;
      let q = at.get(key);
      if (!q) at.set(key, q = { ends: 0, n: 0, code: p.code, codes: null });
      if (end) q.ends++;
      if (!q.codes && q.code !== p.code) q.codes = new Map([[q.code, q.n]]);
      q.n += w;
      if (q.codes) q.codes.set(p.code, (q.codes.get(p.code) || 0) + w);
    }
  }
  // lose Enden: nur dieser eine Endpunkt liegt dort (Einmündung auf ein Geradstück ohne gemeinsamen Punkt)
  for (const p of pieces) for (const i of [0, p.u.length - 1]) { if (at.get(p.keys[i]).n !== 2) continue; const x = p.u[i] * k, z = p.v[i] * k, c = cell(x, z); let a = tips.get(c); if (!a) tips.set(c, a = []); a.push(x, z); }
  const edges = [];
  for (const p of pieces) {
    const n = p.u.length;
    const apart = (i) => { const q = at.get(p.keys[i]); return q.codes && !q.ends; };
    const isNode = (i) => { const q = at.get(p.keys[i]); return (apart(i) ? q.codes.get(p.code) : q.n) >= 2; };
    const name = (i) => apart(i) ? p.keys[i] + '~' + p.code : p.keys[i];
    let start = 0;
    for (let i = 1; i < n; i++) {
      if (i !== n - 1 && !isNode(i)) continue;
      const x = [], z = [], d = [], c = [0];
      const raw = [];
      for (let j = start; j <= i; j++) { const X = p.u[j] * k, Z = p.v[j] * k, l = raw[raw.length - 1]; if (!l || Math.hypot(X - l[0], Z - l[1]) >= 0.05) raw.push([X, Z, p.d[j]]); }
      const o = roundness(p.r.prof), line = fillet(raw, o, (q) => atBorder(raw[q][0], raw[q][1], o.tmax + 2) || tipNear(raw[q][0], raw[q][1], o.tmax * 0.6));
      for (let j = 0; j < line.length; j++) {
        const [X, Z, D] = line[j];
        if (j > 0) {
          const m = x.length - 1, px = x[m], pz = z[m], pd = d[m], pc = c[m];
          const L = Math.hypot(X - px, Z - pz);
          if (L < 0.05) continue;
          const ns = maxSeg ? Math.ceil(L / maxSeg) : 1;
          for (let q = 1; q <= ns; q++) { const t = q / ns; x.push(px + (X - px) * t); z.push(pz + (Z - pz) * t); d.push(pd + (D - pd) * t); c.push(pc + L * t); }
        } else { x.push(X); z.push(Z); d.push(D); }
      }
      if (x.length >= 2) edges.push({ p, x, z, d, c, keyA: name(start), keyB: name(i), clipA: p.clip[start], clipB: p.clip[i] });
      start = i;
    }
  }
  return edges;
}

const partDist = (part, k) => {
  const n = part.length / 2, dist = new Float64Array(n);
  for (let i = 1; i < n; i++) dist[i] = dist[i - 1] + Math.hypot(part[i * 2] - part[i * 2 - 2], part[i * 2 + 1] - part[i * 2 - 1]) * k;
  return dist;
};

// Kanten einer Kachel innerhalb des Rechtecks R = [u0, v0, u1, v1] (Kacheleinheiten)
function tileEdges(T, tx, ty, E, k, R, own) {
  const keyOf = (u, v) => Math.round((tx * E + u) * 8) + ',' + Math.round((ty * E + v) * 8);
  const outside = (part) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < part.length; i += 2) { const x = part[i], y = part[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x1 < R[0] || x0 > R[2] || y1 < R[1] || y0 > R[3];
  };
  const roadPieces = [], railPieces = [];
  for (const [list, out] of [[T.roads, roadPieces], [T.railNet, railPieces]]) list.forEach((r, ri) => {
    if (!r.prof) return;
    r.parts.forEach((part, pi) => {
      if (part.length < 4 || outside(part)) return;
      const br = r.brunnel === 'bridge' ? 1 : r.brunnel === 'tunnel' ? 2 : 0, lvl = levelOf(r.props, br);
      for (const c of clipRect(part, partDist(part, k), ...R)) out.push({ ri, pi, r, br, lvl, kind: list === T.railNet ? railKind(r.props) : -1, code: br ? (br === 1 ? 'b' : 't') + lvl : 'g', ...c });
    });
  });
  return { roads: splitPieces(roadPieces, keyOf, k, own ? MAX_SEG : 0, E), rails: splitPieces(railPieces, keyOf, k, own ? RAIL_SEG : 0, E) };
}

// ------------------------------------------------------------------ Höhennetz
class Net {
  constructor() {
    this.E = [];            // Kanten
    this.parent = [];       // Knoten (Union-Find)
    this.byKey = new Map();
    this.np = 0;            // Zahl der Höhenpunkte
    this.pinned = new Map();   // Knoten, die mitten auf einer übergeordneten Kante liegen → deren Höhe gilt
  }
  newNode() { this.parent.push(this.parent.length); return this.parent.length - 1; }
  find(a) { while (this.parent[a] !== a) a = this.parent[a] = this.parent[this.parent[a]]; return a; }
  union(a, b) { a = this.find(a); b = this.find(b); if (a !== b) this.parent[Math.max(a, b)] = Math.min(a, b); }
  node(key) { let n = this.byKey.get(key); if (n === undefined) this.byKey.set(key, n = this.newNode()); return n; }
  // src: Kante aus splitPieces; ox/oz: Lage ihrer Kachel in lokalen Metern
  add(src, kind, tile, ox, oz, own, info) {
    const p = src.p, n = src.c.length, L = src.c[n - 1];
    const x = src.x, z = src.z;
    if (ox || oz) for (let i = 0; i < n; i++) { x[i] += ox; z[i] += oz; }
    const prof = kind === 0 ? p.r.prof : null;
    const [g, lmin, sig] = prof ? (prof.ramp ? RAMP_LINK : RAMP[prof.cls] || RAMP.minor) : RAIL_RAMP[p.r.prof.lrt ? 3 : p.kind];
    const m = Math.max(1, Math.round(L / DS));
    const pre = kind === 0 ? 'r' : 's', id = this.E.length;
    const e = {
      id, kind, tile, own, src, x, z, c: src.c, L, g, lmin, sig, gmax: maxSlope(prof || p.r.prof), br: p.br, lvl: p.lvl, prof, rk: prof ? prof.rank - (prof.ramp ? 2.5 : 0) : 20 - p.kind,
      hw: prof ? prof.width / 2 : RAIL_HW[p.kind], rail: prof ? -1 : p.kind, m, ds: L / m, p0: this.np,
      na: this.node(src.clipA ? pre + id + 'a' : pre + src.keyA), nb: this.node(src.clipB ? pre + id + 'b' : pre + src.keyB), clipA: src.clipA, clipB: src.clipB,
      a0: 0, a1: L,          // Bereich mit eigener Höhe (außerhalb gekoppelt an eine andere Kante)
      al: null, st: null, info, rs: 0,
    };
    this.np += m + 1;
    this.E.push(e);
    return e;
  }
  // Lage und Richtung bei Bogenlänge s
  at(e, s, o = {}) {
    const c = e.c, n = c.length;
    let lo = 0, hi = n - 2;
    while (lo < hi) { const q = (lo + hi + 1) >> 1; if (c[q] <= s) lo = q; else hi = q - 1; }
    const l = c[lo + 1] - c[lo], t = l > 0 ? Math.max(0, Math.min(1, (s - c[lo]) / l)) : 0;
    const dx = e.x[lo + 1] - e.x[lo], dz = e.z[lo + 1] - e.z[lo], dl = Math.hypot(dx, dz) || 1;
    o.x = e.x[lo] + dx * t; o.z = e.z[lo] + dz * t; o.dx = dx / dl; o.dz = dz / dl;
    return o;
  }
}

// Wert eines Punktfelds bei Bogenlänge s einer Kante
const sampleField = (F, e, s) => { const f = Math.max(0, Math.min(e.m, s / e.ds)), i = Math.min(e.m - 1, Math.floor(f)), t = f - i; return F[e.p0 + i] * (1 - t) + F[e.p0 + i + 1] * t; };

// Dicht nebeneinander liegende Straßentunnel (Richtungsfahrbahnen): gemeinsame Höhe in der Mitte zwischen beiden – sonst ragte die Decke
// der einen Röhre in die andere. Wo eine von beiden etwas über- oder unterquert, gilt dort die höhere bzw. tiefere der beiden Höhen.
// Ergebnis: Höhenpunkt → Höhe, oder null
function twinTubes(net, H, cross) {
  const P = {}, L = [], meet = new Map(), at = new Map(); let off = 0;
  for (const c of cross) if (c.U.br === 2 && c.V.br === 2) for (const [e, s, up] of [[c.U, c.sU, 1], [c.V, c.sV, -1]]) if (!e.kind) { let a = at.get(e); if (!a) at.set(e, a = []); a.push([s, up]); }
  const pull = (e, s) => { let u = 0, d = 0; for (const [q, up] of at.get(e) || []) { const f = 1 - smooth(20, 85, Math.abs(q - s)); if (up > 0) u = Math.max(u, f); else d = Math.max(d, f); } return [u, d]; };
  for (const e of net.E) {
    if (e.kind || e.br !== 2) continue; const p = new Float64Array((e.m + 1) * 2); let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i <= e.m; i++) { net.at(e, i * e.ds, P); p[i * 2] = P.x; p[i * 2 + 1] = P.z; x0 = Math.min(x0, P.x); x1 = Math.max(x1, P.x); z0 = Math.min(z0, P.z); z1 = Math.max(z1, P.z); }
    L.push({ e, p, x0, x1, z0, z1 });
  }
  for (const a of L) for (const b of L) {
    const need = a.e.hw + b.e.hw + 2.1; if (a === b || a.x0 > b.x1 + need || b.x0 > a.x1 + need || a.z0 > b.z1 + need || b.z0 > a.z1 + need) continue;
    for (let i = 0; i <= a.e.m; i++) {
      const x = a.p[i * 2], z = a.p[i * 2 + 1], ax = a.p[Math.min(a.e.m, i + 1) * 2] - a.p[Math.max(0, i - 1) * 2], az = a.p[Math.min(a.e.m, i + 1) * 2 + 1] - a.p[Math.max(0, i - 1) * 2 + 1], al = Math.hypot(ax, az) || 1; let bd = need, bs = -1;
      for (let j = 0; j < b.e.m; j++) {
        const x0 = b.p[j * 2], z0 = b.p[j * 2 + 1], dx = b.p[j * 2 + 2] - x0, dz = b.p[j * 2 + 3] - z0, l2 = dx * dx + dz * dz || 1, u = ((x - x0) * dx + (z - z0) * dz) / l2; if (u < -0.02 || u > 1.02 || Math.abs(dx * ax + dz * az) < 0.92 * al * Math.sqrt(l2)) continue;
        const d = Math.hypot(x0 + dx * u - x, z0 + dz * u - z); if (d < bd) { bd = d; bs = (j + u) * b.e.ds; }
      }
      if (bs < 0) continue; const k = a.e.p0 + i, ha = H[k], hb = sampleField(H, b.e, bs); if (Math.abs(ha - hb) > (a.e.lvl === b.e.lvl ? 6 : 4.4)) continue;   // gleiche Ebene: sie können sich nicht kreuzen
      off = Math.max(off, Math.abs(ha - hb)); const [ua, da] = pull(a.e, i * a.e.ds), [ub, db] = pull(b.e, bs), h = (ha + hb) / 2 + Math.abs(ha - hb) / 2 * (Math.max(ua, ub) - Math.max(da, db)); meet.set(k, meet.has(k) ? Math.min(meet.get(k), h) : h);
    }
  }
  return off > 0.15 ? meet : null;
}

// Straßen, deren Flächen sich in der Karte überdecken oder fast berühren (zwei Richtungsfahrbahnen, Nebenfahrbahnen): gemeinsame Höhe,
// die größere Straße zählt mehr – sonst stünde mitten auf dem Asphalt eine Stufe. Große Unterschiede bleiben (dort steht wirklich eine
// Mauer), ebenso die Höhen an Überführungen und Bahnübergängen. Ergebnis: Höhenpunkt → Verschiebung, oder null
function twinRoads(net, H, { G, cell }, cross, pins, S) {
  const P = {}, held = new Map(), rows = [], lap = new Map(); let far = 0; const put = (e, s) => { let a = held.get(e); if (!a) held.set(e, a = []); a.push(s); }, power = (e) => 2 ** e.prof.rank * e.hw;
  for (const c of cross) { if (sampleField(H, c.U, c.sU) - sampleField(H, c.V, c.sV) - c.R > 0.8) continue; if (!c.U.kind) put(c.U, c.sU); if (!c.V.kind) put(c.V, c.sV); }   // nur wo die Durchfahrtshöhe knapp ist
  for (const q of pins) put(q.road, q.so);
  const free = (e, s) => { let f = 1; const a = held.get(e); if (a) for (const q of a) f = Math.min(f, smooth(10, 40, Math.abs(q - s))); return f; };
  for (const e of net.E) {
    if (e.kind || e.br === 2 || e.L < 1) continue; const wide = e.hw + 9;
    for (let i = 0; i <= e.m; i++) {
      if (e.al && e.al.has(i)) continue; const s0 = i * e.ds; net.at(e, s0, P); const { x, z, dx, dz } = P; if (x < -170 || z < -170 || x > S + 170 || z > S + 170) continue;
      const near = new Map(), k = e.p0 + i;
      for (let X = Math.floor((x - wide) / cell), X1 = Math.floor((x + wide) / cell); X <= X1; X++) for (let Z = Math.floor((z - wide) / cell), Z1 = Math.floor((z + wide) / cell); Z <= Z1; Z++) {
        const L = G.get(X * 100003 + Z); if (!L) continue;
        for (let q = 0; q < L.length; q += 2) {
          const f = L[q]; if (f === e || f.kind || f.br === 2 || f.br !== e.br && f.lvl !== e.lvl) continue; const j = L[q + 1], ax = f.x[j], az = f.z[j], ux = f.x[j + 1] - ax, uz = f.z[j + 1] - az, l2 = ux * ux + uz * uz; if (l2 < 0.01) continue;
          const t = ((x - ax) * ux + (z - az) * uz) / l2; if (t < -0.02 || t > 1.02) continue; const d = Math.hypot(ax + ux * t - x, az + uz * t - z); if (d > e.hw + f.hw + 0.8) continue;
          if (Math.abs(ux * dx + uz * dz) < 0.6 * Math.sqrt(l2)) continue; const o = near.get(f); if (!o || d < o.d) near.set(f, { d, s: f.c[j] + (f.c[j + 1] - f.c[j]) * t });
        }
      }
      if (!near.size) continue; const list = [], own = free(e, s0);
      // Gleich gebaute Straßen, die wirklich übereinanderliegen (nicht bloß am gemeinsamen Knoten zusammentreffen)
      for (const [f, o] of near) {
        if (o.d > e.hw + f.hw - 0.1 || f.prof.rank !== e.prof.rank || !f.prof.ramp !== !e.prof.ramp) continue; const m = Math.min(s0, e.L - s0, o.s, f.L - o.s);
        if (m < 14 && (e.na === f.na || e.na === f.nb || e.nb === f.na || e.nb === f.nb)) continue; for (const [a, b] of [[e, f], [f, e]]) { const q = lap.get(a); if (q) q.add(b); else lap.set(a, new Set([b])); }
      }
      for (const [f, o] of near) { const dh = Math.abs(sampleField(H, f, o.s) - H[k]), of = free(f, o.s), pair = f.prof.cls === e.prof.cls && f.prof.rank >= 5 ? 1 : 0, g = (f.lvl !== e.lvl && dh > 1.2 ? 0 : 1 - smooth(1.2 + pair, 2.4 + pair * 1.2, dh)) * Math.max(own, of); if (g < 0.01) continue; far = Math.max(far, dh); list.push([f, o.s, g * power(f) / Math.max(0.002, of)]); }
      if (list.length) rows.push({ k, list, w: power(e) / Math.max(0.002, own) });
    }
  }
  for (const [e, L] of lap) { let m = 0; for (const f of L) if (f.tie !== undefined) m |= 1 << f.tie; e.tie = 0; while (e.tie < 3 && m & 1 << e.tie) e.tie++; }   // je 5 mm verschieden hoch gebaut, sonst flimmern sie
  if (far < 0.08) return null;
  const D = new Float64Array(net.np), out = new Map();
  for (let pass = 0; pass < 4; pass++) {
    const N = rows.map((r) => { let a = r.w * (H[r.k] + D[r.k]), b = r.w; for (const [f, s, w] of r.list) { a += w * (sampleField(H, f, s) + sampleField(D, f, s)); b += w; } return a / b - H[r.k]; });
    rows.forEach((r, i) => { D[r.k] = N[i]; });
  }
  for (const r of rows) out.set(r.k, D[r.k]);
  return out;
}

// Abschluss: Straßen, die am gemeinsamen Punkt noch verschieden hoch enden (die einen folgen einer überdeckten Hauptstraße, die anderen
// nicht), laufen dort auf eine Höhe zusammen – sonst stünde mitten in der Kreuzung eine Stufe. Größere Straßen zählen mehr
function joinNodes(net, at, H, pins) {
  const fix = new Map(), apart = new Set();
  for (const [id, Q] of at) {
    let lo = Infinity, hi = -Infinity, a = 0, b = 0; for (const { e, s } of Q) { if (e.kind) continue; const h = H[e.p0 + (s ? e.m : 0)], w = 2 ** e.prof.rank * e.hw; lo = Math.min(lo, h); hi = Math.max(hi, h); a += w * h; b += w; }
    if (hi - lo > 0.03) apart.add(id); else continue; for (const { e, s } of Q) if (!e.kind) { const p = e.p0 + (s ? e.m : 0); fix.set(p, a / b - H[p]); }
  }
  if (!fix.size) return;
  for (const { road: e, so } of pins) { const i = Math.max(0, Math.min(e.m - 1, Math.floor(so / e.ds))); for (const p of [e.p0 + i, e.p0 + i + 1]) if (!fix.has(p)) fix.set(p, 0); }   // Bahnübergänge bleiben
  const D = new Float64Array(net.np); levelRamps(net, at, D, fix, (e) => e.prof.rank >= 5 ? 0.03 : 0.05, 0, apart); for (let p = 0; p < net.np; p++) H[p] += D[p];
}

// Kantenenden an den Kachelgrenzen verbinden (gleiche Lage, gleiche Art, möglichst gleiche Klasse)
function stitch(net) {
  const ends = [], cell = new Map();
  for (const e of net.E) for (const s of [0, 1]) {
    if (!(s ? e.clipB : e.clipA)) continue;
    const i = s ? e.x.length - 1 : 0, q = { e, s, x: e.x[i], z: e.z[i], best: null, bd: 1.6 };
    ends.push(q);
    const k = Math.floor(q.x / 4) + ',' + Math.floor(q.z / 4);
    let a = cell.get(k); if (!a) cell.set(k, a = []); a.push(q);
  }
  for (const q of ends) {
    const cx = Math.floor(q.x / 4), cz = Math.floor(q.z / 4);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of cell.get((cx + i) + ',' + (cz + j)) || []) {
      if (o.e.tile === q.e.tile || o.e.kind !== q.e.kind || o.e.br !== q.e.br) continue;
      const d = Math.hypot(o.x - q.x, o.z - q.z) + (o.e.rk !== q.e.rk ? 0.6 : 0);
      if (d < q.bd) { q.bd = d; q.best = o; }
    }
  }
  const node = (q) => q.s ? q.e.nb : q.e.na;
  for (const q of ends) if (q.best && (q.best.best === q || !q.best.best)) net.union(node(q), node(q.best));
  // Gemeinsamer Endpunkt und gemeinsame Richtung an der Grenze: Beide Kacheln rechnen dasselbe, sonst klafft außen in der Kurve ein Spalt
  const out = (q) => { const X = q.e.x, Z = q.e.z, i = q.s ? X.length - 1 : 0, k = q.s ? i - 1 : 1, dx = X[i] - X[k], dz = Z[i] - Z[k], l = Math.hypot(dx, dz); return l > 0.02 ? [dx / l, dz / l, l] : null; };
  for (const q of ends) {
    const o = q.best; if (!o || o.best !== q || q.done || q.e.prof !== o.e.prof && (q.e.kind || Math.abs(q.e.hw - o.e.hw) > 0.6)) continue; q.done = o.done = true; const a = out(q), b = out(o); if (!a || !b) continue;
    let tx = a[0] - b[0], tz = a[1] - b[1]; const l = Math.hypot(tx, tz); if (l < 1.7) continue; tx /= l; tz /= l;   // höchstens gut 60° Knick
    for (const [p, f] of [[q, 1], [o, -1]]) p.e[p.s ? 'seamB' : 'seamA'] = [tx * f * (p.s ? 1 : -1), tz * f * (p.s ? 1 : -1)];
    if (Math.hypot(o.x - q.x, o.z - q.z) * 2 < Math.min(a[2], b[2])) { const x = (q.x + o.x) / 2, z = (q.z + o.z) / 2; for (const p of [q, o]) { const i = p.s ? p.e.x.length - 1 : 0; p.e.x[i] = x; p.e.z[i] = z; } }
  }
  // Kreuzung oder Weiche genau auf der Grenze: alle Enden an derselben Stelle gehören zusammen
  for (const a of cell.values()) for (let i = 1; i < a.length; i++) for (let j = 0; j < i; j++) if (a[i].e.kind === a[j].e.kind && a[i].e.br === a[j].e.br && Math.hypot(a[i].x - a[j].x, a[i].z - a[j].z) < 0.2) net.union(node(a[i]), node(a[j]));
}

// ------------------------------------------------------------------ 2) Kopplung überdeckter Fahrbahnen
// Kanten je Knoten
function incidence(net) {
  const at = new Map();
  for (const e of net.E) {
    e.na = net.find(e.na); e.nb = net.find(e.nb);
    let a = at.get(e.na); if (!a) at.set(e.na, a = []); a.push({ e, s: 0 });
    let b = at.get(e.nb); if (!b) at.set(e.nb, b = []); b.push({ e, s: 1 });
  }
  return at;
}
const outDir = (net, q) => {   // Richtung vom Knoten weg, über ~8 m gemittelt
  const e = q.e, d = Math.min(8, e.L), a = net.at(e, q.s ? e.L : 0), b = net.at(e, q.s ? e.L - d : d);
  const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
  return [dx / l, dz / l];
};

function coupleOverlaps(net, at) {
  const P = {};
  const nearest = (path, x, z, from) => {   // nächster Punkt auf einem Pfad [{e, s0, s1}]
    let bd = Infinity, be = null, bs = 0, bi = 0;
    for (let q = Math.max(0, from - 1); q < path.length && q < from + 3; q++) {
      const { e } = path[q];
      for (let i = 0; i < e.x.length - 1; i++) {
        const ax = e.x[i], az = e.z[i], dx = e.x[i + 1] - ax, dz = e.z[i + 1] - az, l2 = dx * dx + dz * dz;
        const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
        const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
        if (d < bd) { bd = d; be = e; bs = e.c[i] + (e.c[i + 1] - e.c[i]) * t; bi = q; }
      }
    }
    return { d: bd, e: be, s: bs, i: bi };
  };
  // übergeordnete Strecke vom Knoten aus geradeaus verfolgen
  const follow = (q0) => {
    const path = [q0];
    let len = q0.e.L, q = q0;
    while (len < 170 && path.length < 14) {
      const far = q.s ? q.e.na : q.e.nb, [dx, dz] = outDir(net, { e: q.e, s: q.s ? 0 : 1 });
      let best = null, bd = 0.8;
      for (const o of at.get(far) || []) {
        if (o.e === q.e || path.some(p => p.e === o.e) || o.e.kind !== q.e.kind) continue;
        const [ox, oz] = outDir(net, o), st = -(dx * ox + dz * oz) + (o.e.rk - q.e.rk) * 0.02;
        if (st > bd) { bd = st; best = o; }
      }
      if (!best) break;
      path.push(best); len += best.e.L; q = best;
    }
    return path;
  };
  const jobs = [];
  for (const [node, Q] of at) {
    if (Q.length < 3) continue;
    const dir = Q.map(q => outDir(net, q));
    // Rangfolge am Knoten: Rang, dann wer am geradesten weiterläuft
    const score = Q.map((q, i) => {
      let st = 0;
      for (let j = 0; j < Q.length; j++) if (j !== i) st = Math.max(st, -(dir[i][0] * dir[j][0] + dir[i][1] * dir[j][1]) + Math.min(0.2, Q[j].e.rk * 0.01));
      return q.e.rk * 10 + (q.e.br === 1 ? 1 : 0) + q.e.hw * 0.5 + st * 2 + (q.e.x[0] * 1e-6 + q.e.z[0] * 1e-7) % 1e-3;
    });
    for (let i = 0; i < Q.length; i++) {
      let best = -1;
      for (let j = 0; j < Q.length; j++) {
        if (j === i || Q[j].e === Q[i].e || Q[j].e.kind !== Q[i].e.kind) continue;
        if (dir[i][0] * dir[j][0] + dir[i][1] * dir[j][1] < 0.85 || score[j] <= score[i]) continue;
        if (best < 0 || score[j] > score[best]) best = j;
      }
      if (best >= 0) jobs.push({ q: Q[i], m: Q[best], score: score[best], node });
    }
  }
  jobs.sort((a, b) => b.score - a.score);
  const done = new Set();   // „Kante:Ende“
  while (jobs.length) {
    const { q, m, path: given, from: g0 } = jobs.shift();
    const e = q.e, tag = e.id + ':' + q.s;
    if (done.has(tag)) continue;
    done.add(tag);
    if (given ? given.some(p => p.e === e) : false) continue;
    const path = given || follow(m);
    if (path.some(p => p.e === e)) continue;
    let from = g0 || 0, sEnd = 0, last = null;
    const step = Math.min(3, e.L / 2);
    for (let s = 0; s <= e.L + 1e-6; s += step) {
      const w = q.s ? e.L - s : s;
      net.at(e, w, P);
      const o = nearest(path, P.x, P.z, from);
      if (o.d > o.e.hw + e.hw - 0.4) break;
      if (s > 10 && (o.e.br === 2) !== (e.br === 2)) break;   // eine Straße neben oder über einer Tunnelröhre: nur am Tunnelmund gleich hoch
      from = o.i; sEnd = s; last = o;
    }
    if (!last || sEnd < 0.5) continue;
    // gekoppelte Höhenpunkte: Zielkante und Bogenlänge dort
    if (!e.al) e.al = new Map();
    const whole = sEnd >= e.L - step - 1e-6;
    from = g0 || 0;
    for (let i = 0; i <= e.m; i++) {
      const j = q.s ? e.m - i : i, s = i * e.ds;
      if (s > sEnd + (whole ? e.L : 0)) break;
      net.at(e, j * e.ds, P);
      const o = nearest(path, P.x, P.z, from); from = o.i;
      if (!e.al.has(j)) e.al.set(j, { e: o.e, s: o.s });
    }
    if (whole) {
      // ganz überdeckt: der ferne Knoten liegt auf der übergeordneten Strecke; dort geht es für seine Anschlüsse weiter
      e.a0 = e.L; e.a1 = 0;
      const far = q.s ? e.na : e.nb;
      const onPath = path.some(p => p.e.na === far || p.e.nb === far);
      if (!onPath) {
        link(net, last.e, last.s, far);
        if (!net.pinned.has(far)) net.pinned.set(far, { e: last.e, s: last.s });
        const [dx, dz] = outDir(net, { e, s: q.s ? 0 : 1 });
        for (const o of at.get(far) || []) {
          if (o.e === e || o.e.kind !== e.kind) continue;
          const [ox, oz] = outDir(net, o);
          if (-(dx * ox + dz * oz) > 0.8) jobs.unshift({ q: o, path, from });
        }
      }
    } else {
      const nd = net.newNode();
      if (q.s) e.a1 = Math.min(e.a1, e.L - sEnd); else e.a0 = Math.max(e.a0, sEnd);
      if (e.a0 < e.a1) { (e.xs || (e.xs = [])).push({ s: q.s ? e.L - sEnd : sEnd, node: nd }); link(net, last.e, last.s, nd); }
      else { e.a0 = e.L; e.a1 = 0; }
    }
  }
}
// Zwischenstation auf einer Kante: dort ist ein weiterer Knoten angeschlossen
function link(net, e, s, node) { (e.xs || (e.xs = [])).push({ s, node }); }

// ------------------------------------------------------------------ Suche nach kreuzenden Strecken
function segGrid(net, cell = 48) {
  const G = new Map();
  for (const e of net.E) for (let i = 0; i < e.x.length - 1; i++) {
    const x0 = Math.floor(Math.min(e.x[i], e.x[i + 1]) / cell), x1 = Math.floor(Math.max(e.x[i], e.x[i + 1]) / cell);
    const z0 = Math.floor(Math.min(e.z[i], e.z[i + 1]) / cell), z1 = Math.floor(Math.max(e.z[i], e.z[i + 1]) / cell);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x * 100003 + z; let a = G.get(k); if (!a) G.set(k, a = []); a.push(e, i); }
  }
  return { G, cell };
}

function findCrossings(net, grid) {
  const out = [], level = [], seen = new Set(), P1 = {}, P2 = {};
  for (const e of net.E) {
    if (!e.br && e.kind === 0) continue;   // Brücken, Tunnel – und Gleise (für Bahnübergänge)
    for (let i = 0; i < e.x.length - 1; i++) {
      const ax = e.x[i], az = e.z[i], bx = e.x[i + 1], bz = e.z[i + 1], cs = grid.cell;
      const x0 = Math.floor(Math.min(ax, bx) / cs), x1 = Math.floor(Math.max(ax, bx) / cs), z0 = Math.floor(Math.min(az, bz) / cs), z1 = Math.floor(Math.max(az, bz) / cs);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const a = grid.G.get(x * 100003 + z);
        if (!a) continue;
        for (let q = 0; q < a.length; q += 2) {
          const o = a[q], j = a[q + 1];
          if (o === e || (!e.br && !o.br && o.kind === 1)) continue;
          const hit = segIntersect(ax, az, bx, bz, o.x[j], o.z[j], o.x[j + 1], o.z[j + 1]);
          if (!hit) continue;
          const id = e.id < o.id ? e.id + ':' + i + ':' + o.id + ':' + j : o.id + ':' + j + ':' + e.id + ':' + i;
          if (seen.has(id)) continue;
          seen.add(id);
          const s = e.c[i] + (e.c[i + 1] - e.c[i]) * hit.t, so = o.c[j] + (o.c[j + 1] - o.c[j]) * hit.u;
          if (!e.br && !o.br) { if (e.lvl === o.lvl) level.push({ rail: e, sr: s, road: o, so }); continue; }
          // gemeinsamer Knoten gleich daneben: Anschluss, keine Kreuzung
          let joined = false;
          for (const [n1, d1] of [[e.na, s], [e.nb, e.L - s]]) for (const [n2, d2] of [[o.na, so], [o.nb, o.L - so]]) if (n1 === n2 && Math.max(d1, d2) < 16) joined = true;
          if (joined) continue;
          let U, V, sU, sV;
          const over = (e.br === 1 && o.br !== 1) || (e.br !== 2 && o.br === 2) ? true : (o.br === 1 && e.br !== 1) || (o.br !== 2 && e.br === 2) ? false : e.lvl === o.lvl ? null : e.lvl > o.lvl;
          if (over === null) continue;
          if (over) { U = e; sU = s; V = o; sV = so; } else { U = o; sU = so; V = e; sV = s; }
          // direkt am Brückenende treffen sich beide am Boden (Gleis und Straße haben dort keinen gemeinsamen Knoten)
          if (U.br === 1 && U.cdOf) { const cd = U.cdOf.d0 + U.cdOf.sc * sU; if (cd < 1.5 || cd > U.cdOf.id.L - 1.5) continue; }
          net.at(U, sU, P1); net.at(V, sV, P2);
          const sin = Math.max(0.2, Math.abs(P1.dx * P2.dz - P1.dz * P2.dx)), cot = Math.sqrt(1 - Math.min(1, sin * sin)) / sin;
          out.push({ U, sU, V, sV, x: P1.x, z: P1.z, hU: Math.min(70, (V.hw + 1.2) / sin + U.hw * cot), hV: Math.min(70, (U.hw + 1.8) / sin + V.hw * cot), A: 0, B: 0, R: 0, share: 0 });
        }
      }
    }
  }
  // feste Reihenfolge, unabhängig davon, welche Kachel rechnet
  out.sort((a, b) => a.x - b.x || a.z - b.z);
  return { cross: out, level };
}

// ------------------------------------------------------------------ 3) Glättung entlang des Netzes
// only: nur diese Kanten nachglätten (Gleise nach dem Auseinanderziehen der Ebenen). lift: dabei werden niedrige Nachbarn angehoben
// statt hohe Stellen gekappt; wo die übrigen Kanten anschließen (Tunnel), und an Bahnübergängen bleibt die Höhe
function smoothBase(net, at, H, pins, K = 26, only = null, lift = true) {
  const H2 = new Float64Array(H.length), all = only ? net.E.filter(only) : net.E;
  const hold = new Map(); if (only) for (const q of pins) { let a = hold.get(q.rail); if (!a) hold.set(q.rail, a = []); a.push([q.sr, sampleField(H, q.rail, q.sr)]); }
  const keep = () => { for (const [e, a] of hold) { const g = e.gmax * 1.4; for (let i = 1; i < e.m; i++) for (const [s, h] of a) { const m = h + Math.max(0, Math.abs(i * e.ds - s) - e.ds) * g; if (H[e.p0 + i] > m) H[e.p0 + i] = m; } } };
  // Endpunkte einer Kante, die nicht gekoppelt sind, gehören ihrem Knoten
  const nodes = [];
  for (const [id, Q] of at) {
    const J = []; let fix = null;
    for (const q of Q) {
      const e = q.e, free = q.s ? e.a1 >= e.L - 1e-9 : e.a0 <= 1e-9;
      if (e.a0 >= e.a1 || !free) continue;
      if (only && !only(e)) { fix = H[e.p0 + (q.s ? e.m : 0)]; continue; }
      J.push(q);
    }
    if (!J.length) continue;
    // Anfangswert: Mittel, Hauptstrecken zählen mehr
    let sw = 0, sh = 0;
    const W = J.map(q => (q.e.kind ? 60 : 1 + q.e.rk * q.e.rk));
    J.forEach((q, i) => { sw += W[i]; sh += W[i] * H[q.e.p0 + (q.s ? q.e.m : 0)]; });
    const cut = J.length === 1 && (J[0].s ? J[0].e.clipB : J[0].e.clipA);
    nodes.push({ id, J, W, sw, h: fix !== null ? fix : sh / sw, cut, fix: fix !== null });
  }
  const put = () => {
    for (const N of nodes) {
      const pin = net.pinned.get(N.id);
      if (pin) N.h = sampleField(H, pin.e, pin.s);
      for (let i = 0; i < N.P.length; i++) H[N.P[i]] = N.h;
    }
  };
  for (const N of nodes) N.P = N.J.map(q => q.e.p0 + (q.s ? q.e.m : 0));
  put();
  applyCoupling(net, H);
  // Zu steile Stellen kappen: jeder Punkt höchstens so hoch, wie er von den Nachbarn aus mit der größten Steigung erreichbar
  // ist (Hochhäuser und Baumkronen in den Höhendaten ragen immer nach oben)
  for (let it = 0; it < 14; it++) {
    let ch = false;
    for (const e of all) {
      if (e.a0 >= e.a1) continue;
      const g = e.gmax * e.ds, p = e.p0;
      if (only && lift) {
        for (let i = 1; i <= e.m; i++) if (H[p + i] < H[p + i - 1] - g) { H[p + i] = H[p + i - 1] - g; ch = true; }
        for (let i = e.m - 1; i >= 0; i--) if (H[p + i] < H[p + i + 1] - g) { H[p + i] = H[p + i + 1] - g; ch = true; }
        continue;
      }
      for (let i = 1; i <= e.m; i++) if (H[p + i] > H[p + i - 1] + g) { H[p + i] = H[p + i - 1] + g; ch = true; }
      for (let i = e.m - 1; i >= 0; i--) if (H[p + i] > H[p + i + 1] + g) { H[p + i] = H[p + i + 1] + g; ch = true; }
    }
    if (!ch) break;
    for (const N of nodes) if (!N.fix) { const top = only && lift; let m = top ? -Infinity : Infinity; for (const q of N.J) { const h = H[q.e.p0 + (q.s ? q.e.m : 0)]; m = top ? Math.max(m, h) : Math.min(m, h); } N.h = m; }
    if (only) keep();
    put();
    applyCoupling(net, H);
  }
  for (const e of all) e.lam = Math.min(0.5, e.sig * e.sig / (2 * K) / (e.ds * e.ds));
  for (let it = 0; it < K; it++) {
    for (const e of all) {
      if (e.a0 >= e.a1) continue;
      const p = e.p0, l = e.lam;
      for (let i = 1; i < e.m; i++) H2[p + i] = H[p + i] + l * (H[p + i - 1] - 2 * H[p + i] + H[p + i + 1]);
    }
    for (const N of nodes) {
      if (N.cut || N.fix) continue;
      let sh = 0, sl = 0;
      for (let i = 0; i < N.J.length; i++) { const q = N.J[i], e = q.e; sh += N.W[i] * H[e.p0 + (q.s ? e.m - 1 : 1)]; sl += N.W[i] * e.lam; }
      N.h += 2 * (sl / N.sw) * (sh / N.sw - N.h);
    }
    for (const e of all) { if (e.a0 >= e.a1) continue; const p = e.p0; for (let i = 1; i < e.m; i++) H[p + i] = H2[p + i]; }
    put();
    applyCoupling(net, H);
    if (only) keep(); else applyPins(pins, H);
  }
}
// (über mehrere Weichen hinweg gekoppelt: so oft wiederholen, bis nichts mehr nachrückt)
function applyCoupling(net, H) {
  // je gekoppeltem Punkt: Ziel, Stützstelle und Anteil (wie sampleField), einmal ausgerechnet
  let L = net.coupled; if (!L) {
    const P = [], Q = [], F = []; for (const e of net.E) if (e.al) for (const [i, t] of e.al) { const o = t.e, f = Math.max(0, Math.min(o.m, t.s / o.ds)), j = Math.min(o.m - 1, Math.floor(f)); P.push(e.p0 + i); Q.push(o.p0 + j); F.push(f - j); }
    L = net.coupled = { P: Int32Array.from(P), Q: Int32Array.from(Q), F: Float64Array.from(F) };
  }
  const { P, Q, F } = L;
  for (let pass = 0; pass < 16; pass++) {
    let d = 0;
    for (let k = 0; k < P.length; k++) { const q = Q[k], p = P[k], h = H[q] * (1 - F[k]) + H[q + 1] * F[k], a = Math.abs(h - H[p]); if (a > d) d = a; H[p] = h; }
    if (d < 0.004) break;
  }
}
// Bahnübergänge: beide Strecken auf gleicher Höhe – Eisenbahn bestimmt, bei der Straßenbahn die Straße
function applyPins(pins, H) {
  for (const { rail, sr, road, so } of pins) {
    const [a, sa, b, sb] = rail.rail <= 1 ? [road, so, rail, sr] : [rail, sr, road, so];
    const dh = sampleField(H, b, sb) - sampleField(H, a, sa), i = Math.min(a.m - 1, Math.floor(sa / a.ds));
    if (i > 0) H[a.p0 + i] += dh;
    if (i + 1 < a.m) H[a.p0 + i + 1] += dh;
  }
}

// ------------------------------------------------------------------ 4) Rampen: Anhebung bzw. Absenkung im Netz ausbreiten
class Spread {
  constructor(net) {
    this.net = net;
    this.tmp = new Map();
    this.inc = new Map();       // Knoten → [Kante, Station]
    // Stationen, die auf einem gekoppelten Abschnitt liegen, gehören auf die übergeordnete Kante
    for (let pass = 0; pass < 4; pass++) for (const e of net.E) if (e.xs && e.al) {
      const keep = [];
      for (const q of e.xs) {
        if (q.s >= e.a0 - 1e-6 && q.s <= e.a1 + 1e-6 && e.a0 < e.a1) { keep.push(q); continue; }
        const t = e.al.get(Math.max(0, Math.min(e.m, Math.round(q.s / e.ds))));
        if (t) link(net, t.e, t.s, q.node); else keep.push(q);
      }
      e.xs = keep;
    }
    for (const e of net.E) {
      const st = [];
      if (e.a0 < e.a1) {
        if (e.a0 <= 1e-9) st.push({ s: 0, node: net.find(e.na) });
        if (e.a1 >= e.L - 1e-9) st.push({ s: e.L, node: net.find(e.nb) });
        for (const q of e.xs || []) if (q.s >= e.a0 - 1e-6 && q.s <= e.a1 + 1e-6) st.push({ s: q.s, node: net.find(q.node) });
      }
      st.sort((a, b) => a.s - b.s);
      e.st = st;
      st.forEach((q, i) => { let a = this.inc.get(q.node); if (!a) this.inc.set(q.node, a = []); a.push(e, i); });
    }
  }
  // Weg von (e, s) bis zum nächsten Knoten, an dem eine öffentliche Straße hängt (Zufahrten und Garagenrampen ziehen sie nicht mit)
  // (Die Klammern um die Längen sind nötig: d + a − b kann bei a = b durch Rundung unter d fallen, dann endete die Suche nie)
  toStreet(e0, s0, max) {
    const pub = (node) => { const a = this.inc.get(node) || []; for (let q = 0; q < a.length; q += 2) if (!a[q].kind && a[q].prof.rank >= 3) return true; return false; }, best = new Map(), todo = new Heap(); let free = max, k = 0; while (k < e0.st.length && e0.st[k].s < s0) k++;
    const put = (node, d) => { if (d >= free || (best.has(node) && best.get(node) <= d)) return; best.set(node, d); if (pub(node)) free = d; else todo.push([d, node]); };
    if (k > 0) put(e0.st[k - 1].node, s0 - e0.st[k - 1].s); if (k < e0.st.length) put(e0.st[k].node, e0.st[k].s - s0);
    while (todo.size) { const [d, node] = todo.pop(); if (d > best.get(node) || d >= free) continue; const a = this.inc.get(node); for (let q = 0; q < a.length; q += 2) { const e = a[q], i = a[q + 1]; if (i > 0) put(e.st[i - 1].node, d + (e.st[i].s - e.st[i - 1].s)); if (i < e.st.length - 1) put(e.st[i + 1].node, d + (e.st[i + 1].s - e.st[i].s)); } }
    return free;
  }
  // Wie weit zieht die obere Strecke (U, sU) die untere (V, sV) mit nach oben? pull: Anteil an der Kreuzung selbst.
  // Kurze Auffahrten zwischen beiden dürfen dafür steiler sein (bis gut 8 %), damit die untere Strecke unten bleibt (q: Anteil der üblichen Rampenlänge)
  ties(c) {
    const real = (e, s) => { for (let i = 0; i < 4 && e.al && !(e.a0 < e.a1 && s >= e.a0 && s <= e.a1); i++) { const t = e.al.get(Math.max(0, Math.min(e.m, Math.round(s / e.ds)))); if (!t) break; [e, s] = [t.e, t.s]; } return [e, s]; };
    const [a, sa] = real(c.U, c.sU), [b, sb] = real(c.V, c.sV), jb = Math.max(0, Math.min(b.m, Math.round(sb / b.ds))), A = c.R, roads = !b.kind && (!a.kind || a.rail === 3), other = roads && (a.kind || b.prof.cls !== a.prof.cls);
    const soft = (e) => !e.kind && e !== a && e !== b && (e.prof.ramp || e.prof.rank <= 4), low = (e) => e === b || (other && !e.kind && !e.br && !e.prof.ramp && e.prof.cls === b.prof.cls); let top = 0;
    const test = (q) => {
      top = 0; c.pull = 0; c.q = q;
      this.run(null, a, sa, c.hU, A, q < 1 ? (e) => Math.max(A / e.g, e.lmin) * (soft(e) ? q : 1) : null, q < 1 ? shapeShort : shape); return top;
    };
    this.probe = (e, j, v) => { if (e === b && j === jb) c.pull = Math.max(c.pull, v / A); if (roads && low(e)) top = Math.max(top, v / A); };
    c.soft = soft; const t0 = test(1);
    if (roads && (t0 > 0.12 || c.pull > 0.04)) { const p0 = c.pull; let ok = false; for (const q of [0.8, 0.65, 0.53, 0.44]) if (test(q) < 0.1 && c.pull < 0.03) { ok = true; break; } if (!ok && (top > t0 * 0.7 || t0 < 0.05) && c.pull > p0 * 0.7 - 0.01) test(1); }
    this.probe = null;
  }
  // Feld F (Punkte): Kuppe der Höhe A um (e, s) mit halber Breite half, Rampen über alle angeschlossenen Kanten
  // (lenOf(e): eigene Rampenlänge je Kante)
  run(F, e0, s0, half, A, lenOf = null, form = shape) {
    if (e0.a0 >= e0.a1 || s0 < e0.a0 || s0 > e0.a1) return;
    const len = lenOf || ((e) => Math.max(A / e.g, e.lmin));
    const u0 = -half / len(e0), best = new Map(), heap = [];
    const push = (node, u) => { if (u >= 1 || (best.has(node) && best.get(node) <= u)) return; best.set(node, u); heap.push([u, node]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; const t = heap[p]; heap[p] = heap[i]; heap[i] = t; i = p; } };
    const pop = () => { const top = heap[0], q = heap.pop(); if (heap.length) { heap[0] = q; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; const t = heap[m]; heap[m] = heap[i]; heap[i] = t; i = m; } } return top; };
    const touched = new Map();   // Kante:Abschnitt
    const l0 = len(e0);
    let k = 0; while (k < e0.st.length && e0.st[k].s < s0) k++;   // Station rechts von s0
    if (k > 0) push(e0.st[k - 1].node, u0 + (s0 - e0.st[k - 1].s) / l0);
    if (k < e0.st.length) push(e0.st[k].node, u0 + (e0.st[k].s - s0) / l0);
    touched.set(e0.id * 512 + k, [e0, k]);
    while (heap.length) {
      const [u, node] = pop();
      if (best.get(node) < u) continue;
      const a = this.inc.get(node);
      if (!a) continue;
      for (let q = 0; q < a.length; q += 2) {
        const e = a[q], i = a[q + 1], l = len(e);
        touched.set(e.id * 512 + i, [e, i]); touched.set(e.id * 512 + i + 1, [e, i + 1]);
        if (i > 0) push(e.st[i - 1].node, u + (e.st[i].s - e.st[i - 1].s) / l);
        if (i < e.st.length - 1) push(e.st[i + 1].node, u + (e.st[i + 1].s - e.st[i].s) / l);
      }
    }
    // Punkte zwischen zwei Stationen auswerten (Abschnitt i liegt vor Station i)
    for (const [e, i] of touched.values()) {
      const l = len(e), L = i > 0 ? e.st[i - 1] : null, R = i < e.st.length ? e.st[i] : null;
      const uL = L && best.has(L.node) ? best.get(L.node) : 9, uR = R && best.has(R.node) ? best.get(R.node) : 9;
      const sL = L ? L.s : e.a0, sR = R ? R.s : e.a1, src = e === e0 && i === k;
      if (uL >= 1 && uR >= 1 && !src) continue;
      const j0 = Math.max(0, Math.ceil(sL / e.ds - 1e-6)), j1 = Math.min(e.m, Math.floor(sR / e.ds + 1e-6));
      for (let j = j0; j <= j1; j++) {
        const s = j * e.ds;
        let u = Math.min(uL + (s - sL) / l, uR + (sR - s) / l);
        if (src) u = Math.min(u, u0 + Math.abs(s - s0) / l);
        if (u >= 1) continue;
        const v = A * form(u), p = e.p0 + j; if (!F) { this.probe(e, j, v); continue; }
        // Endpunkte gehören zu mehreren Abschnitten/Kanten: je Lauf nur einmal, daher erst sammeln
        const w = this.tmp.get(p);
        if (w === undefined || v > w) this.tmp.set(p, v);
      }
    }
    for (const [p, v] of this.tmp) F[p] = smax(F[p], v);
    this.tmp.clear();
  }
}
// Neigungs- und Lichtraumregeln einer Kreuzung
function rate(c, near) {
  const { U, V } = c;
  if (V.br === 2) {                      // Tunnel unter einer Strecke am Boden (oder unter einem höheren Tunnel)
    c.R = (V.rail >= 0 ? 6.2 : tubeCover(V) + 0.4) + (U.br === 1 ? 1.2 : 0);
    c.share = U.br === 2 || (V.rail < 0 && V.prof.cls === 'service') ? 1 : U.br === 1 || V.rail === 0 || V.rail === 1 ? 0.55 : 0.85;
    return;
  }
  const deck = U.info && U.info.chain.style ? U.info.chain.style.deckT : 1.4;
  const clear = V.rail >= 0 ? RAIL_CLEAR[V.rail] : V.prof.rank >= 8 ? 4.8 : V.prof.rank >= 4 ? 4.6 : 4.3;
  c.R = clear + deck + 0.15;
  if (V.br === 1) c.share = 0;           // Brücke über Brücke: nur die obere steigt
  else if (V.rail >= 0) c.share = V.rail === 3 ? 0.35 : 0.2;
  else if (V.prof.rank >= 8) c.share = V.prof.ramp ? 0.2 : 0;
  else c.share = U.rail >= 0 || U.prof.rank >= 8 ? 0.6 : 0.42;
  if (c.share && near(c)) c.share = 0;   // neben Wasser nicht absenken
}

// again: Nachlauf – Tiefgaragen sind schon begrenzt
function solveLevels(net, H, cross, chainKey, S, again = false) {
  const n = net.np;
  const up = new Float64Array(n), down = new Float64Array(n), tot = Float64Array.from(H);
  if (!cross.length) return tot;
  // Kreuzungen je Brückenkette in Reihenfolge (zwischen zwei Kreuzungen hängt die Fahrbahn nicht durch)
  const byChain = new Map();
  for (const c of cross) {
    if (c.U.br !== 1) continue;
    const key = chainKey(c.U);
    if (key === null) continue;
    let a = byChain.get(key.id); if (!a) byChain.set(key.id, a = []);
    c.cd = key.d0 + key.sc * c.sU; a.push(c);
  }
  for (const a of byChain.values()) a.sort((p, q) => p.cd - q.cd);
  const onChain = new Map();
  for (const e of net.E) if (e.br === 1) { const key = chainKey(e); if (key && byChain.has(key.id)) { let a = onChain.get(key.id); if (!a) onChain.set(key.id, a = []); a.push([e, key.d0, key.sc]); } }
  // Zufahrten und Tiefgaragen: höchstens so tief, wie es der Weg bis zur Straße mit steiler Rampe (gut 20 %) zulässt
  if (!again) for (const c of cross) if (!c.firm && !c.V.kind && c.V.prof.cls === 'service' && c.V.br !== 1) { const free = S.toStreet(c.V, c.sV, 90) - c.hV; if (free < 88 - c.hV) { c.capB = Math.max(0, 0.15 * free); c.len = Math.max(1, free); } }
  for (let it = 0; it < 6; it++) {
    let worst = 0;
    for (const c of cross) {
      const gap = sampleField(tot, c.U, c.sU) - sampleField(tot, c.V, c.sV), miss = c.R - gap;
      if (miss < 0.04 || c.off) continue;
      // zwei Tunnel, deren Ebenen nicht zum Gelände passen: nicht erzwingen (sie sehen einander nicht)
      if (!it && c.U.br === 2 && miss > 9) { c.off = true; continue; }
      worst = Math.max(worst, miss);
      const over = it ? 1.05 : 1;
      const B1 = c.B + miss * c.share * over, full = c.capB !== undefined && B1 >= c.capB; c.B = Math.min(c.V.br === 2 ? 9 : 4, full ? c.capB : B1);
      if (full && c.V.br === 2 && c.U.br !== 1) { worst = Math.max(worst, 0.07); c.off = true; continue; }   // Straße über der Garage bleibt, wo sie ist
      if (!c.firm) c.A = Math.min(16, c.A + miss * (full ? 1 : 1 - c.share) * over);
    }
    if (worst < 0.06) break;
    up.fill(0); down.fill(0);
    for (const a of byChain.values()) {
      for (let i = 0; i < a.length; i++) {
        const c = a[i];
        if (c.A < 0.03) continue;
        // von zwei nahen, mindestens gleich hohen Kreuzungen eingeschlossen: deren Rampen decken diese ab
        const l = a[i - 1], r = a[i + 1];
        c.skip = !!(l && r && r.cd - l.cd < 90 && l.A >= c.A - 0.2 && r.A >= c.A - 0.2);
      }
    }
    for (const c of cross) {
      if (c.A >= 0.03 && !c.skip) S.run(up, c.U, c.sU, c.hU, c.A, c.q < 1 ? (e) => Math.max(c.A / e.g, e.lmin) * (c.soft(e) ? c.q : 1) : null, c.q < 1 ? shapeShort : shape);
      if (c.B >= 0.03) S.run(down, c.V, c.sV, c.hV, c.B, c.len ? (e) => Math.min(c.len, Math.max(c.B / e.g, e.lmin)) : null);
      c.skip = false;
    }
    for (const [id, a] of byChain) {
      if (a.length < 2) continue;
      for (const [e, d0, sc] of onChain.get(id)) for (let j = 0; j <= e.m; j++) {
        const d = d0 + sc * j * e.ds;
        let v = 0;
        for (let i = 0; i < a.length - 1 && a[i].cd <= d; i++) for (let q = i + 1; q < a.length; q++) {
          const w = a[q].cd - a[i].cd;
          if (a[q].cd < d) continue;
          if (w > 320) break;
          v = Math.max(v, w > 0 ? a[i].A + (a[q].A - a[i].A) * (d - a[i].cd) / w : Math.max(a[i].A, a[q].A));
        }
        if (v > up[e.p0 + j]) up[e.p0 + j] = v;
      }
    }
    for (let p = 0; p < n; p++) tot[p] = H[p] + up[p] - down[p];
    applyCoupling(net, tot);
  }
  return tot;
}

// Tunnelmünder im flachen Land: Die Zufahrt senkt sich schon vor dem Portal auf die nötige Tiefe ab, nicht erst in der Röhre.
// Wie tief, hängt vom Weg bis zur ersten Kreuzung ab (höchstens 9 % Gefälle); am Hang ist die Überdeckung von selbst da.
function sinkPortals(net, at, H, pins, S) {
  const stop = new Map(), list = [], D = new Float64Array(net.np), P = {}, node = (e, s) => at.get(s ? e.nb : e.na) || [];
  for (const q of pins) { let a = stop.get(q.road); if (!a) stop.set(q.road, a = []); a.push(q.so); }
  // Strecke ab dem Portal bis zur ersten Kreuzung, Brücke oder zum ersten Bahnübergang; ok: Kante gehört zur Zufahrt
  const walk = (e0, s0, max, ok) => {
    const seen = new Set([e0]), todo = node(e0, s0).filter(o => o.e !== e0 && o.e.br !== 2).map(o => [o.e, o.s, 0]); let free = Infinity;
    while (todo.length) {
      const [e, s, d] = todo.pop(); if (seen.has(e) || d > max) continue; if (!ok(e)) { free = Math.min(free, d); continue; } seen.add(e);
      for (const q of stop.get(e) || []) free = Math.min(free, d + (s ? e.L - q : q));
      const next = node(e, s ? 0 : 1).filter(o => o.e !== e && o.e.kind === e.kind), split = next.length > 1 && [e, ...next.map(o => o.e)].every(q => (q.prof.oneway || q.prof.ramp) && q.prof.rank >= 5);
      if (next.length > 1 && !split) { free = Math.min(free, d + e.L); continue; } for (const o of next) todo.push([o.e, o.s, d + e.L]);
    }
    return free;
  };
  const out = (e) => !e.kind && !e.br;
  for (const e of net.E) {
    if (e.kind || e.br !== 2 || !e.cdOf) continue; const c = e.cdOf.id, n = c.ground.length - 1; if (c.L < 40) continue;
    for (const s of [0, 1]) {
      const cd = e.cdOf.d0 + e.cdOf.sc * (s ? e.L : 0), A = cd < 1; if ((!A && cd < c.L - 1) || !node(e, s).some(o => out(o.e))) continue;
      const f = Math.min(n >> 1, Math.round(14 / c.step)), need = Math.min(7, tubeCover(e) + 0.4 - (c.ground[A ? f : n - f] - H[e.p0 + (s ? e.m : 0)])); if (need < 0.5) continue;
      const gr = e.prof.cls === 'service' ? 0.12 : 0.06, len = Math.min(walk(e, s, need / (gr * 0.84), out), need / (gr * 0.9)), a = Math.min(need, gr * len); net.at(e, s ? e.L : 0, P); list.push({ e, s, a, len, x: P.x, z: P.z, c });
    }
  }
  for (const p of list) for (const q of list) if (q.c !== p.c && Math.hypot(p.x - q.x, p.z - q.z) < 28) p.b = Math.min(p.b ?? p.a, q.a);   // Nachbarröhre: gleich tief
  for (const p of list) { const a = p.b ?? p.a, inn = Math.max(70, a / 0.05); if (a >= 0.4) S.run(D, p.e, p.s ? p.e.L : 0, 0, a, (e) => e.br === 2 ? inn : p.len); }
  let any = false; for (let i = 0; i < net.np; i++) if (D[i] > 0) { H[i] -= D[i]; any = true; }
  if (any) applyCoupling(net, H);
}

// Bahntunnel: Tiefe wächst mit dem Abstand vom nächsten Portal (Anschluss an ein oberirdisches Gleis)
function railDepth(net, at) {
  const dist = new Map(), queue = [];
  for (const [id, Q] of at) if (Q.some(q => q.e.kind === 1 && q.e.br === 2) && Q.some(q => q.e.kind === 1 && q.e.br !== 2)) { dist.set(id, 0); queue.push(id); }
  while (queue.length) {
    const id = queue.shift(), d = dist.get(id);
    for (const q of at.get(id)) {
      if (q.e.kind !== 1 || q.e.br !== 2) continue;
      const far = q.s ? q.e.na : q.e.nb, nd = d + q.e.L;
      if (nd < TUBE_RAMP * 1.2 && !(dist.get(far) <= nd)) { dist.set(far, nd); queue.push(far); }
    }
  }
  const get = (id) => dist.has(id) ? dist.get(id) : 1e9;
  return (e, s) => TUBE_DEPTH * smooth(0, TUBE_RAMP, Math.min(get(e.na) + s, get(e.nb) + e.L - s));
}

// Straßenbahn in der Fahrbahn: Höhe der Straße, neben deren Achse das Gleis liegt
// Straße, in der das Gleis an der Stelle P (x, z, dx, dz) liegt: { e, s } oder null; wide: auch quer dazu und knapp daneben (Kreuzungen)
function roadUnder(grid, P, br, wide = null) {
  let bd = Infinity, hit = null;
  for (let gx = -1; gx <= 1; gx++) for (let gz = -1; gz <= 1; gz++) {
    const a = grid.G.get((Math.floor(P.x / grid.cell) + gx) * 100003 + Math.floor(P.z / grid.cell) + gz);
    if (a) for (let q = 0; q < a.length; q += 2) {
      const o = a[q], i = a[q + 1];
      if (o.kind !== 0 || o.br !== br || o.prof.rank < 2 || o.prof.rank > 8 || (wide && !wide(o))) continue;   // nie auf der Autobahn
      const dx = o.x[i + 1] - o.x[i], dz = o.z[i + 1] - o.z[i], l2 = dx * dx + dz * dz;
      if (!l2) continue;
      const t = Math.max(0, Math.min(1, ((P.x - o.x[i]) * dx + (P.z - o.z[i]) * dz) / l2)), d = Math.hypot(o.x[i] + dx * t - P.x, o.z[i] + dz * t - P.z);
      if (wide ? d - o.hw < bd && d < o.hw + 6 : d < bd && d < o.hw + (br ? 1.6 : -0.1) && Math.abs(dx * P.dx + dz * P.dz) > 0.85 * Math.sqrt(l2)) { bd = wide ? d - o.hw : d; hit = { e: o, s: o.c[i] + (o.c[i + 1] - o.c[i]) * t }; }
    }
  }
  return hit;
}
// Straßen- und Stadtbahngleise in Abschnitte zerlegen: 0 eigenes Gleisbett, 1 in der Fahrbahn, 2 eingepflastert (Fußgängerzone, Platz).
// Bauart und Höhe gelten je Kante.
const canEmbed = (p) => p.br !== 2 && (p.kind === 3 || p.kind === 1 && p.r.prof.lrt);
const ringHas = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
// Fußgängerflächen und -straßen einer Kachel: (x, z, dx, dz) in Metern → liegt das Gleis darin?
function pedZones(T, k) {
  const P = [], G = new Map(), C = 32;
  for (const q of T.plazas || []) { const o = q.outer; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let i = 0; i < o.length; i += 2) { x0 = Math.min(x0, o[i]); x1 = Math.max(x1, o[i]); y0 = Math.min(y0, o[i + 1]); y1 = Math.max(y1, o[i + 1]); } P.push({ q, x0, y0, x1, y1 }); }
  for (const r of T.roads) if (!r.prof && !r.brunnel && r.props.class === 'path' && r.props.subclass === 'pedestrian') for (const a of r.parts) for (let i = 0; i + 3 < a.length; i += 2) {
    const s = [a[i] * k, a[i + 1] * k, a[i + 2] * k, a[i + 3] * k], gx0 = Math.floor((Math.min(s[0], s[2]) - 6) / C), gx1 = Math.floor((Math.max(s[0], s[2]) + 6) / C), gz0 = Math.floor((Math.min(s[1], s[3]) - 6) / C), gz1 = Math.floor((Math.max(s[1], s[3]) + 6) / C);
    for (let x = gx0; x <= gx1; x++) for (let z = gz0; z <= gz1; z++) { const key = x * 100003 + z, l = G.get(key); if (l) l.push(s); else G.set(key, [s]); }
  }
  return (x, z, dx, dz) => {
    const u = x / k, v = z / k; for (const p of P) if (u > p.x0 && u < p.x1 && v > p.y0 && v < p.y1 && ringHas(p.q.outer, u, v) && !p.q.holes.some(h => ringHas(h, u, v))) return true;
    for (const [ax, az, bx, bz] of G.get(Math.floor(x / C) * 100003 + Math.floor(z / C)) || []) { const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez; if (!l2) continue; const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l2)); if (Math.hypot(ax + ex * t - x, az + ez * t - z) < 5.5 && Math.abs(ex * dx + ez * dz) > 0.8 * Math.sqrt(l2)) return true; }
    return false;
  };
}
function splitTrams(list, grid, zone, ox, oz) {
  const out = [], P = {}, STEP = 4, KEEP = 26, typed = (o, t) => { o.road = t === 1; o.zone = t === 2; return o; };
  for (const src of list) {
    const { p, x, z, d, c } = src, n = c.length, L = c[n - 1];
    if (!canEmbed(p)) { out.push(src); continue; }
    const m = Math.max(1, Math.round(L / STEP)), ds = L / m, on = new Uint8Array(m + 1);
    for (let j = 0, i = 0; j <= m; j++) {
      const s = j * ds; while (i < n - 2 && c[i + 1] < s) i++;
      const l = c[i + 1] - c[i] || 1, t = (s - c[i]) / l, X = x[i] + (x[i + 1] - x[i]) * t, Z = z[i] + (z[i + 1] - z[i]) * t; P.x = X + ox; P.z = Z + oz; P.dx = (x[i + 1] - x[i]) / l; P.dz = (z[i + 1] - z[i]) / l;
      on[j] = roadUnder(grid, P, p.br) ? 1 : !p.br && zone(X, Z, P.dx, P.dz) ? 2 : 0;
    }
    if (L < 2 * KEEP) { if (!on.includes(2)) { out.push(src); continue; } const N = [0, 0, 0]; for (const v of on) N[v]++; out.push(typed(src, N.indexOf(Math.max(...N)))); continue; }
    // kurze Abschnitte gehen im längeren Nachbarn auf, der kürzeste zuerst
    const runs = []; for (let a = 0; a <= m;) { let b = a; while (b < m && on[b + 1] === on[a]) b++; runs.push({ t: on[a], a, b }); a = b + 1; }
    while (runs.length > 1) {
      let w = -1, best = KEEP; runs.forEach((r, q) => { const l = (r.b - r.a + 1) * ds; if (l < best) { best = l; w = q; } }); if (w < 0) break;
      const A = runs[w - 1], B = runs[w + 1], q = !A ? w + 1 : !B || A.b - A.a >= B.b - B.a ? w - 1 : w + 1; runs[q].a = Math.min(runs[q].a, runs[w].a); runs[q].b = Math.max(runs[q].b, runs[w].b); runs.splice(w, 1);
      for (let v = runs.length - 1; v > 0; v--) if (runs[v].t === runs[v - 1].t) { runs[v - 1].b = runs[v].b; runs.splice(v, 1); }
    }
    if (runs.length < 2) { out.push(typed(src, runs[0].t)); continue; }
    let from = 0, key = src.keyA, clip = src.clipA, cur = { x: [x[0]], z: [z[0]], d: [d[0]], c: [0] }, q = 0;
    const close = (keyB, clipB, at) => { out.push(typed({ p, ...cur, keyA: key, keyB, clipA: clip, clipB }, runs[q].t)); key = keyB; clip = false; from = at; };
    for (let i = 1; i < n; i++) {
      while (q + 1 < runs.length && (runs[q].b + 0.5) * ds < c[i]) {
        const s = (runs[q].b + 0.5) * ds, t = (s - c[i - 1]) / (c[i] - c[i - 1]), X = x[i - 1] + (x[i] - x[i - 1]) * t, Z = z[i - 1] + (z[i] - z[i - 1]) * t, D = d[i - 1] + (d[i] - d[i - 1]) * t;
        if (s - from - cur.c[cur.c.length - 1] > 0.02) { cur.x.push(X); cur.z.push(Z); cur.d.push(D); cur.c.push(s - from); }
        close(src.keyA + '>' + src.keyB + '@' + q, false, s); q++; cur = { x: [X], z: [Z], d: [D], c: [0] };
      }
      if (c[i] - from - cur.c[cur.c.length - 1] > 0.02) { cur.x.push(x[i]); cur.z.push(z[i]); cur.d.push(d[i]); cur.c.push(c[i] - from); }
    }
    close(src.keyB, src.clipB, L);
  }
  return out;
}
function embedTrams(net, grid, at) {
  const P = {};
  for (const e of net.E) {
    if (e.kind !== 1 || !canEmbed(e.src.p) || e.src.road === false) continue;
    const hit = new Array(e.m + 1).fill(null);
    let near = 0;
    for (let j = 0; j <= e.m; j++) { net.at(e, j * e.ds, P); if (hit[j] = roadUnder(grid, P, e.br)) near++; }
    if (!near || near < (e.m + 1) * (e.src.road ? 0.2 : 0.6)) continue;
    e.emb = true;
    e.al = new Map();
    for (let j = 0; j <= e.m; j++) if (hit[j]) e.al.set(j, hit[j]);
    // Lücken (Kreuzungsflächen): nächste Straße daneben, die an eine der getroffenen anschließt, sonst nächster Treffer
    const ends = new Set(); for (const h of hit) if (h) { ends.add(net.find(h.e.na)); ends.add(net.find(h.e.nb)); }
    const tied = (o) => ends.has(net.find(o.na)) || ends.has(net.find(o.nb));
    for (let j = 0; j <= e.m; j++) if (!hit[j]) { net.at(e, j * e.ds, P); let b = roadUnder(grid, P, e.br, tied); for (let w = 1; w <= e.m && !b; w++) b = hit[j - w] || hit[j + w]; if (b) e.al.set(j, b); }
    e.a0 = e.L; e.a1 = 0;
    for (const [node, j] of [[e.na, 0], [e.nb, e.m]]) if ((at.get(node) || []).some(q => q.e !== e && !q.e.emb)) { const t = e.al.get(j); if (t) { link(net, t.e, t.s, node); net.pinned.set(node, t); } }
  }
}

// Zahnradbahnen und steile Straßenbahnen: Wo das Gelände über längere Strecken steiler ist als für Bahnen üblich, folgt ihm das Gleis
function steepRails(net, at, H) {
  const all = net.E.filter(e => e.kind === 1 && e.br !== 2 && (e.rail === 3 || e.src.p.r.prof.lrt || (e.rail === 0 && /narrow|funicular/.test(e.src.p.r.props.subclass || '')))), short = [];
  for (const e of all) {
    const w = Math.round(80 / e.ds), p = e.p0; let g = 0;
    if (e.m >= w) for (let i = 0; i + w <= e.m; i++) g = Math.max(g, Math.abs(H[p + i + w] - H[p + i]) / (w * e.ds)); else { short.push(e); if (e.L > 40) g = Math.abs(H[p + e.m] - H[p]) / e.L; }
    e.gmax = Math.min(0.28, Math.max(e.gmax, g * 1.1));
  }
  for (const e of short) for (const id of [e.na, e.nb]) for (const q of at.get(id) || []) if (q.e.kind === 1 && q.e.gmax > e.gmax) e.gmax = q.e.gmax;
}

// ------------------------------------------------------------------ Einstieg
// Liefert die Straßen- und Gleiskanten der Kachel (lokale Meter) mit Höhen: h (Fahrbahn), hT (Gelände)
export async function buildNetwork(T, tx, ty, s, opts = {}) {
  const E = T.extent, k = TILE_M / E * s, S = TILE_M * s;
  const mx0 = tx * TILE_M, my0 = ty * TILE_M;
  const W = opts.water || null, terrainAt = W ? (x, z) => Math.max(demHeight(mx0 + x / s, my0 + z / s), W.floor(x, z)) : (x, z) => demHeight(mx0 + x / s, my0 + z / s);   // am Ufer nie unter dem Wasserspiegel
  const M = opts.margin ?? MARGIN, mu = M / k;
  const tiles = [{ T, tx, ty, ox: 0, oz: 0, R: [0, 0, E, E], own: true }];
  let stations = null;
  if (mu > 0) {
    const jobs = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const R = [dx < 0 ? Math.max(0, E - mu) : 0, dy < 0 ? Math.max(0, E - mu) : 0, dx > 0 ? Math.min(E, mu) : E, dy > 0 ? Math.min(E, mu) : E];
      jobs.push(getNetTile(tx + dx, ty + dy).then(N => N && N.extent === E ? { T: N, tx: tx + dx, ty: ty + dy, ox: dx * S, oz: dy * S, R, own: false } : null).catch(() => null));
    }
    const mm = (M + 30) / s;
    jobs.push(ensureDem(mx0 - mm, my0 - mm, mx0 + TILE_M + mm, my0 + TILE_M + mm).then(() => null));
    for (const t of await Promise.all(jobs)) if (t) tiles.push(t);
    stations = await stationLevels(tiles, tx, ty, s, k, RAIL_CLEAR, M + 30);
  }

  // Netz aufbauen; Brücken- und Tunnelstücke mit ihrer Kette
  const net = new Net();
  const ownRoads = [], ownRails = [], ownChains = new Set();
  // erst alle Straßen, dann die Gleise (Straßenbahnen richten sich nach den Straßen)
  const parts = tiles.map(t => tileEdges(t.T, t.tx, t.ty, E, k, t.R, t.own)), infosOf = tiles.map(() => new Map());
  let streets = null;
  for (const kind of [0, 1]) for (let ti = 0; ti < tiles.length; ti++) {
    const t = tiles[ti], X = parts[ti], infos = infosOf[ti];
    if (kind && X.rails.some(q => canEmbed(q.p))) X.rails = splitTrams(X.rails, streets ||= segGrid(net), pedZones(t.T, k), t.ox, t.oz);
    for (const src of kind ? X.rails : X.roads) {
      const p = src.p;
      let info = null;
      if (p.br === 1 || (p.br && !kind)) {   // Bahntunnel brauchen keine Kette (Tiefe aus dem Portalabstand)
        const key = kind + ':' + p.ri + ':' + p.pi;
        if (!infos.has(key)) {
          const chain = await chainOf(kind ? 'railNet' : 'roads', t.tx, t.ty, t.T, p.ri, p.pi, s);
          let v = null;
          if (chain) {
            const part = p.r.parts[p.pi], len = partDist(part, k)[part.length / 2 - 1] || 1;
            const a = chainDistance(chain, t.tx * E + part[0], t.ty * E + part[1]).d, b = chainDistance(chain, t.tx * E + part[part.length - 2], t.ty * E + part[part.length - 1]).d;
            v = { chain, off: a, scale: (b - a) / len };
            if (t.own) ownChains.add(chain);
          }
          infos.set(key, v);
        }
        info = infos.get(key);
      }
      const e = net.add(src, kind, ti, t.ox, t.oz, t.own, info);
      if (t.own) (kind ? ownRails : ownRoads).push(e);
    }
  }
  stitch(net);
  const at = incidence(net);
  spreadRoads(net, at);
  const grid = segGrid(net);
  coupleOverlaps(net, at);
  auxLanes(net, at, opts.lht);
  embedTrams(net, grid, at);
  const depth = railDepth(net, at);

  // Brücken über niedrigen Ufern: Überbau nur so dick, dass er nicht ins Wasser taucht
  if (W) for (const e of net.E) {
    const c = e.info && e.info.chain; if (!c || c.brunnel !== 'bridge' || c.slim || !c.style || !c.water) continue; c.slim = true; let gap = Infinity;
    for (let i = 0; i < c.water.kind.length; i++) { if (!c.water.kind[i]) continue; const x = (c.pos[i * 2] - tx * E) * k, z = (c.pos[i * 2 + 1] - ty * E) * k, y = W.level(x, z); if (y === y) gap = Math.min(gap, Math.max(c.prof[i], W.deck(x, z)) - y); }
    if (gap < c.style.deckT + 0.45) c.style.deckT = Math.max(0.5, gap - 0.45);
  }
  // Grundhöhen
  const H = new Float64Array(net.np), P = {};
  for (const e of net.E) {
    const c = e.info && e.info.chain, d0 = c ? e.info.off + e.info.scale * e.src.d[0] : 0, sc = c ? (e.info.off + e.info.scale * e.src.d[e.src.d.length - 1] - d0) / e.L : 0;
    if (c) e.cdOf = { id: c, d0, sc };
    for (let i = 0; i <= e.m; i++) {
      if (c) { H[e.p0 + i] = profileAt(c, d0 + sc * i * e.ds); if (W && c.brunnel === 'bridge') { net.at(e, i * e.ds, P); H[e.p0 + i] = Math.max(H[e.p0 + i], W.deck(P.x, P.z)); } continue; }
      net.at(e, i * e.ds, P);
      H[e.p0 + i] = terrainAt(P.x, P.z);
    }
  }
  steepRails(net, at, H);
  // Straßen auf Deichen: auf der Krone, Abzweige und Enden mit Rampen
  const named = namedDikes(tiles, { k, S, ground: terrainAt, levels: W, dikes: opts.dikes });
  if (opts.dikes || named) { const F = new Map(); if (opts.dikes) opts.dikes.lift(net, F); if (named) named.lift(net, F); if (F.size) { levelRamps(net, at, H, F, (e) => Math.min(e.gmax, e.rk >= 6 ? 0.05 : e.rk >= 5 ? 0.065 : 0.085), 0); applyCoupling(net, H); } }
  for (const e of net.E) if (e.kind === 1 && e.br === 2) for (let i = 0; i <= e.m; i++) H[e.p0 + i] -= depth(e, i * e.ds);
  const { cross, level } = findCrossings(net, grid);
  const pins = level.filter(q => q.rail.a0 < q.rail.a1 && q.road.a0 < q.road.a1 && q.so >= q.road.a0 && q.so <= q.road.a1);
  for (const q of pins) { const nd = net.newNode(); link(net, q.rail, q.sr, nd); link(net, q.road, q.so, nd); }
  // Bahnhöfe: gemeinsame, ebene Höhe der Gleise an den Bahnsteigen; davor und dahinter Rampen
  const fixed = new Map();
  if (stations) for (const e of net.E) {
    if (e.kind !== 1 || e.br === 2 || e.rail === 3 || e.src.p.r.prof.lrt) continue;
    for (let i = 0; i <= e.m; i++) { net.at(e, i * e.ds, P); const y = stations.at(P.x, P.z, P.dx, P.dz, e.rail); if (y !== null) fixed.set(e.p0 + i, y); }
  }
  const flat = (F, g) => { if (!fixed.size) return null; const low = levelRamps(net, at, F, fixed, (e) => e.br === 2 ? 0.045 : Math.min(e.gmax, g * RAIL_RAMP[e.rail][0])); applyCoupling(net, F); return low; };
  const inStation = (e, q) => { const i = Math.max(0, Math.min(e.m, Math.round(q / e.ds))); return fixed.has(e.p0 + i); };
  flat(H, 0.8);
  smoothBase(net, at, H, pins);
  flat(H, 0.8);
  const spread = new Spread(net);
  sinkPortals(net, at, H, pins, spread);

  // Kreuzungen auf verschiedenen Ebenen auseinanderziehen
  const near = (c) => {
    const { V, sV } = c, Q = {};
    for (const d of [-26, 0, 26]) {
      net.at(V, Math.max(0, Math.min(V.L, sV + d)), Q);
      for (const o of [-14, 0, 14]) {
        const x = Q.x - Q.dz * o, z = Q.z + Q.dx * o, ddx = Math.floor(x / S), ddz = Math.floor(z / S);
        const t = tiles.find(q => q.tx === tx + ddx && q.ty === ty + ddz);
        if (t && waterKind(waterOf(t.T), (x - ddx * S) / k, (z - ddz * S) / k)) return true;
      }
    }
    return false;
  };
  for (const c of cross) rate(c, near);
  // Hängen beide Strecken so eng zusammen, dass die untere mit der oberen steigt, lassen sie sich nicht trennen (sonst wüchsen sie in den Himmel)
  for (let i = cross.length - 1; i >= 0; i--) { const c = cross[i]; if (c.U.br !== 1 || c.V.br === 2) continue; spread.ties(c); if (c.pull > 0.6) { cross.splice(i, 1); } }
  // Bahn über Straße: Die Straße bleibt auf der Höhe ihrer Umgebung (nur ein Damm, den das Geländemodell über sie legt, wird
  // durchstochen); den Rest des Lichtraums gewinnt die Bahn mit ihrem Damm oder Viadukt
  const along = (e0, s0, dir, far) => {
    let e = e0, s = s0, left = far, lo = Infinity; const Q = {};
    for (let hop = 0; hop < 12; hop++) {
      for (; s >= 0 && s <= e.L && left > 0; s += dir * 8, left -= 8) { if (far - left < 16) continue; net.at(e, s, Q); lo = Math.min(lo, terrainAt(Q.x, Q.z)); }
      if (left <= 0) break; net.at(e, dir > 0 ? e.L : 0, Q); const id = net.find(dir > 0 ? e.nb : e.na), ux = Q.dx * dir, uz = Q.dz * dir; let nx = null, bs = 0.6;
      for (const o of at.get(id) || at.get(dir > 0 ? e.nb : e.na) || []) { if (o.e === e || o.e.kind || o.e.br) continue; const W = {}; net.at(o.e, o.s ? o.e.L : 0, W); const f = o.s ? -1 : 1, d = (W.dx * ux + W.dz * uz) * f; if (d > bs) { bs = d; nx = [o.e, f]; } }
      if (!nx) break; const over = dir > 0 ? s - e.L : -s; [e, dir] = nx; s = dir > 0 ? over : e.L - over;
    }
    return lo;
  };
  for (const c of cross) if (c.U.rail >= 0 && c.U.br === 1 && !c.V.kind && !c.V.br && c.share > 0) {
    const Q = {}; net.at(c.V, c.sV, Q); const g = terrainAt(Q.x, Q.z), lo = Math.min(along(c.V, c.sV, 1, 70), along(c.V, c.sV, -1, 70)), dig = Math.max(0, lo < Infinity ? g - lo : 0) + 0.6; c.capB = Math.min(c.capB ?? 9, dig); c.share = 1;
  }
  // Unter einem Bahnhof weicht die Straße aus (seine Gleise bleiben eben), über ihm die Straßenbrücke
  if (fixed.size) for (const c of cross) { const u = c.U.kind && inStation(c.U, c.sU), v = c.V.kind && inStation(c.V, c.sV); if (u) { c.share = 1; c.firm = true; } if (v) { c.share = 0; if (u) c.off = true; } }
  const tot = solveLevels(net, H, cross, (e) => e.cdOf || null, spread);
  // Weichenstraßen: Gleise, die verschieden weit angehoben wurden, wieder zu einem glatten Verlauf verbinden
  smoothBase(net, at, tot, pins, 12, (e) => e.kind === 1 && e.br !== 2);
  smoothBase(net, at, tot, pins, 12, (e) => e.kind === 1 && e.br === 2, false);
  const low = flat(tot, 1.25);
  // … und danach noch fehlende Durchfahrtshöhe nachholen (nur das obere Bauwerk steigt; an einem Bahnhof sinkt die Straße)
  const rest = cross.filter(c => (c.U.kind || c.V.kind) && c.U.br === 1 && c.V.br !== 2 && c.R - (sampleField(tot, c.U, c.sU) - sampleField(tot, c.V, c.sV)) > 0.12);
  if (rest.length) { for (const c of rest) { const i = c.U.kind && low ? low[c.U.p0 + Math.max(0, Math.min(c.U.m, Math.round(c.sU / c.U.ds)))] : 0; c.A = c.B = 0; c.firm = !!c.firm || (!!i && !c.V.kind); c.share = c.firm ? 1 : 0; c.off = c.firm && c.V.kind ? true : false; c.capB = c.len = undefined; } tot.set(solveLevels(net, tot.slice(), rest, (e) => e.cdOf || null, spread, true)); flat(tot, 1.25); }
  // Bahnübergänge: Die Straße folgt dem Gleis (Höhenunterschiede kommen vom Ausgleich an Bahnhöfen)
  if (fixed.size) {
    const meet = new Map(); let off = 0; for (const q of pins) if (q.rail.rail <= 1 && !q.rail.src.p.r.prof.lrt) {
      const d = sampleField(tot, q.rail, q.sr) - sampleField(tot, q.road, q.so), i = Math.max(0, Math.min(q.road.m - 1, Math.floor(q.so / q.road.ds))); off = Math.max(off, Math.abs(d));
      for (const p of [q.road.p0 + i, q.road.p0 + i + 1]) if (!meet.has(p) || Math.abs(d) > 0.05) meet.set(p, tot[p] + d);
    }
    if (off > 0.05) { levelRamps(net, at, tot, meet, (e) => Math.min(0.09, e.gmax), 0); applyCoupling(net, tot); }
  }
  const twins = twinTubes(net, tot, cross);
  if (twins) {   // nur die Verschiebung klingt aus, das übrige Gefälle bleibt
    const D = new Float64Array(net.np); for (const [p, y] of twins) twins.set(p, y - tot[p]);
    levelRamps(net, at, D, twins, (e) => e.prof.rank >= 5 ? 0.03 : 0.05, 0); for (let p = 0; p < net.np; p++) tot[p] += D[p]; applyCoupling(net, tot);
  }
  const level2 = twinRoads(net, tot, grid, cross, pins, S);
  if (level2) { const D = new Float64Array(net.np); levelRamps(net, at, D, level2, (e) => e.prof.rank >= 5 ? 0.03 : 0.05, 0); for (let p = 0; p < net.np; p++) tot[p] += D[p]; applyCoupling(net, tot); }
  joinNodes(net, at, tot, pins);
  markTroughs(net, at, cross, tot, terrainAt); markTubes(net, at);

  // Ergebnis: Brückenketten mit den endgültigen Höhen (Kopie, die Ketten selbst gelten für alle Kacheln)
  const chains = new Map();
  for (const c of ownChains) {
    const pts = [];
    for (const e of net.E) if (e.cdOf && e.cdOf.id === c) for (let i = 0; i <= e.m; i++) pts.push([e.cdOf.d0 + e.cdOf.sc * i * e.ds, tot[e.p0 + i]]);
    pts.sort((a, b) => a[0] - b[0]);
    const prof = Float32Array.from(c.prof);
    let q = 0;
    for (let i = 0; i < prof.length; i++) {
      const d = i * c.step;
      while (q < pts.length - 2 && pts[q + 1][0] < d) q++;
      const a = pts[q], b = pts[q + 1];
      if (!b || d < a[0] - 6 || d > b[0] + 6) continue;
      const t = b[0] > a[0] ? Math.max(0, Math.min(1, (d - a[0]) / (b[0] - a[0]))) : 0;
      prof[i] = a[1] + (b[1] - a[1]) * t;
    }
    chains.set(c, { ...c, prof, base: c.prof });
  }
  const roads = [], rails = [];
  for (const e of [...ownRoads, ...ownRails]) {
    const q = e.src, n = q.x.length, p = q.p;
    if (e.kind && e.L < 1) continue;
    const o = { ri: p.ri, pi: p.pi, props: p.r.props, lvl: p.lvl, keyA: q.keyA, keyB: q.keyB, clipA: q.clipA, clipB: q.clipB, x: q.x, z: q.z, d: q.d, info: null, cd: null, h: new Float32Array(n), hT: new Float32Array(n) };
    o.seamA = e.seamA || null; o.seamB = e.seamB || null;
    if (e.tro) { o.tro = new Uint8Array(n); for (let i = 0; i < n; i++) o.tro[i] = e.tro[Math.min(e.m, Math.round(q.c[i] / e.ds))] > 0 ? 1 : 0; }
    if (e.pd) { o.pd = new Float32Array(n); for (let i = 0; i < n; i++) o.pd[i] = e.pd[Math.min(e.m, Math.round(q.c[i] / e.ds))]; }
    if (e.dk) { o.dk = new Uint8Array(n); for (let i = 0; i < n; i++) o.dk[i] = e.dk[Math.min(e.m, Math.round(q.c[i] / e.ds))]; }
    if (e.info) { o.info = { chain: chains.get(e.info.chain), off: e.info.off, scale: e.info.scale }; o.cd = new Float32Array(n); }
    for (let i = 0; i < n; i++) { o.h[i] = sampleField(tot, e, q.c[i]); o.hT[i] = terrainAt(q.x[i], q.z[i]); if (o.cd) o.cd[i] = e.info.off + e.info.scale * q.d[i]; }
    if (e.kind) {
      Object.assign(o, { kind: p.kind, tunnel: p.br === 2, bridge: p.br === 1, service: p.r.props.service || '', emb: !!e.emb, zone: !e.emb && !!q.zone, len: e.L, cross: [], depth: new Float32Array(n) });
      if (o.tunnel) for (let i = 0; i < n; i++) o.depth[i] = Math.max(0, o.hT[i] - o.h[i]);
      rails.push(o);
    } else { o.prof = p.r.prof; o.brunnel = p.r.brunnel; o.tie = e.tie || 0; o.xl = e.xl || null; o.xr = e.xr || null; roads.push(o); }
    e.out = o;
  }
  for (const q of level) if (q.rail.out && q.road.out) { net.at(q.road, q.so, P); q.rail.out.cross.push({ x: P.x, z: P.z, h: sampleField(tot, q.road, q.so), w: q.road.prof.width / 2, r: q.road.out }); }
  // Straßen und Gleise gleich hinter der Kachelgrenze: Auch sie formen das Gelände am Rand. Ohne sie passen die Ränder zweier Kacheln nicht
  // zusammen (Riss, wo eine Straße die Grenze schräg kreuzt oder knapp neben ihr läuft). Stützpunkte wie in der Nachbarkachel.
  const rim = { roads: [], rails: [] };
  for (const e of net.E) {
    if (e.own || e.L < 0.5) continue; const q = e.src, n = q.x.length, step = e.kind ? RAIL_SEG : MAX_SEG; let c = null;
    const flush = (end) => {
      if (!c) return; const m = c.length, o = { x: new Float32Array(m), z: new Float32Array(m), h: new Float32Array(m), hT: new Float32Array(m), info: e.info ? { chain: e.info.chain } : null, keyA: c[0] === 0 ? q.keyA : null, keyB: end ? q.keyB : null };
      for (let i = 0; i < m; i++) { net.at(e, c[i], P); o.x[i] = P.x; o.z[i] = P.z; o.h[i] = sampleField(tot, e, c[i]); o.hT[i] = terrainAt(P.x, P.z); }
      if (e.tro) o.tro = Uint8Array.from(c, (s) => e.tro[Math.min(e.m, Math.round(s / e.ds))] > 0 ? 1 : 0);
      if (e.dk) o.dk = Uint8Array.from(c, (s) => e.dk[Math.min(e.m, Math.round(s / e.ds))]);
      if (e.kind) rim.rails.push(Object.assign(o, { kind: q.p.kind, tunnel: e.br === 2, bridge: e.br === 1, emb: !!e.emb, zone: !e.emb && !!q.zone, depth: o.hT.map((h, i) => e.br === 2 ? Math.max(0, h - o.h[i]) : 0) }));
      else { o.prof = e.prof; o.brunnel = q.p.r.brunnel; for (const [k, f] of e.aux || []) { const A = o[k] || (o[k] = new Float32Array(m)); for (let i = 0; i < m; i++) A[i] = Math.max(A[i], f(c[i])); } rim.roads.push(o); }
      c = null;
    };
    for (let i = 0; i < n - 1; i++) {
      const x0 = Math.min(q.x[i], q.x[i + 1]), x1 = Math.max(q.x[i], q.x[i + 1]), z0 = Math.min(q.z[i], q.z[i + 1]), z1 = Math.max(q.z[i], q.z[i + 1]); if (x1 < -RIM || z1 < -RIM || x0 > S + RIM || z0 > S + RIM) { flush(false); continue; }
      if (!c) c = [q.c[i]]; for (let l = q.c[i + 1] - q.c[i], k = Math.max(1, Math.ceil(l / step)), j = 1; j <= k; j++) c.push(q.c[i] + l * j / k);
    }
    flush(true);
  }
  // Unterführungen und Überführungen dieser Kachel (für Bauwerke, Fußgänger, Prüfungen)
  const over = [];
  for (const c of cross) if (c.x >= 0 && c.z >= 0 && c.x < S && c.z < S) over.push({ x: c.x, z: c.z, U: c.U.out || null, V: c.V.out || null, hU: sampleField(tot, c.U, c.sU), hV: sampleField(tot, c.V, c.sV), R: c.R, A: c.A, B: c.B });
  // Endgültige Höhe der Straßen- oder Bahnbrücke, die hier in Richtung (dx, dz) höchstens 24 m entfernt verläuft; null: keine (für Fußwegbrücken daneben)
  const deck = (x, z, dx, dz) => {
    const l = Math.hypot(dx, dz) || 1, R = 24, C = grid.cell; let best = R, y = null;
    for (let i = Math.floor((x - R) / C); i <= Math.floor((x + R) / C); i++) for (let j = Math.floor((z - R) / C); j <= Math.floor((z + R) / C); j++) { const L = grid.G.get(i * 100003 + j); if (L) for (let q = 0; q < L.length; q += 2) {
      const e = L[q], o = L[q + 1]; if (e.br !== 1) continue; const ux = e.x[o + 1] - e.x[o], uz = e.z[o + 1] - e.z[o], u = Math.hypot(ux, uz); if (u < 0.01 || Math.abs(ux * dx + uz * dz) < 0.94 * u * l) continue;
      const t = Math.max(0, Math.min(1, ((x - e.x[o]) * ux + (z - e.z[o]) * uz) / (u * u))), d = Math.hypot(e.x[o] + ux * t - x, e.z[o] + uz * t - z); if (d < best) { best = d; y = sampleField(tot, e, e.c[o] + (e.c[o + 1] - e.c[o]) * t); } } }
    return y;
  };
  if (opts.debug) return { roads, rails, rim, k, over, deck, net, tot, H, cross, at, stations, fixed, level };
  return { roads, rails, rim, k, over, deck };
}
