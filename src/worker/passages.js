// Straßen unter und durch Gebäude. Was die Karte als Haus führt, kann auch etwas anderes sein:
//   unterirdisch  Verteilerebenen, Tiefgaragen: Straßen, Kreuzungen oder U-Bahn-Treppen liegen mitten im Grundriss, oder die Höhe
//                 ist 0 → kein Haus
//   Dach          ein Überbau ohne Höhenangabe, unter dem eine Straße gerade hindurchführt → Dach auf Stützen
//   Tor           ein richtiges Haus, durch das eine Straße führt → Öffnung in der Wand und Durchfahrt
import earcut from 'earcut';
import { classifyRings } from './mvt.js';
import { inPoly, outlineNo, RectGrid } from './plots.js';
import { tubeHeight } from './terrain.js';
import { M } from '../shared/surf.js';

const known = (p) => typeof p.render_height === 'number' && p.render_height !== 5;

// Umrisse ohne Höhenangabe mit dem, was unter ihnen liegt: Straßen (Länge len, Fläche cover, Klassen, Endpunkte und Kreuzungen nodes,
// main Hauptstraße, wide Autobahn), Fußwege foot, U-Bahn-Treppen doors, eingetragene Durchfahrten through
export function outlines(T, k, hit) {
  const L = T.layers.building, E = T.extent, cand = [], grid = new RectGrid(96); if (!L) return cand;
  L.features.forEach((f, fi) => {
    if (f.type !== 3 || !f.geom) return; const p = f.props; if (p.hide_3d === true || p.hide_3d === 'true' || p.render_min_height > 0.5) return;
    const none = typeof p.render_height === 'number' && p.render_height < 1; if (!none && known(p)) return;
    classifyRings(f.geom).forEach((q, pi) => {
      const id = outlineNo(fi, pi); if (none) { hit.set(id, 'unten'); return; }
      const c = { id, outer: q.outer, holes: q.holes, x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, area: q.area * k * k, len: 0, cover: 0, names: new Set(), nodes: 0, main: false, wide: false, foot: 0, doors: 0, through: 0 }; if (c.area < 4) return;
      for (let i = 0; i < q.outer.length; i += 2) { c.x0 = Math.min(c.x0, q.outer[i]); c.x1 = Math.max(c.x1, q.outer[i]); c.z0 = Math.min(c.z0, q.outer[i + 1]); c.z1 = Math.max(c.z1, q.outer[i + 1]); }
      cand.push(c); grid.add(c.x0, c.z0, c.x1, c.z1, c);
    });
  });
  if (!cand.length) return cand;
  const step = 2 / k, hits = (x, z) => { const a = grid.at(x, z), r = []; if (a) for (const c of a) if (inPoly(c, x, z)) r.push(c); return r; };
  for (const r of T.roads) {
    const q = r.props, foot = !r.prof && q.class === 'path' && q.subclass !== 'steps' && !q.indoor && !(q.layer < 0) && !(q.level < 0); if (r.brunnel || (!foot && !(r.prof && r.prof.rank >= 4))) continue;
    const pass = !foot && !!r.prof.passage;
    for (const p of r.parts) {
      for (let i = 0; i + 3 < p.length; i += 2) {
        const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz), m = Math.max(1, Math.ceil(l / step)), w = l * k / m;
        for (let q = 0; q < m; q++) for (const c of hits(p[i] + dx * (q + 0.5) / m, p[i + 1] + dz * (q + 0.5) / m)) {
          if (foot) { c.foot += w; continue; } if (pass) { c.through += w; continue; }
          c.len += w; c.cover += w * r.prof.width; c.names.add(r.prof.cls); if (r.prof.rank >= 6) c.main = true; if (r.prof.cls === 'motorway' || r.prof.cls === 'trunk') c.wide = true;
        }
      }
      if (!foot && !pass) for (const i of [0, p.length - 2]) if (p[i] > 1 && p[i + 1] > 1 && p[i] < E - 1 && p[i + 1] < E - 1) for (const c of hits(p[i], p[i + 1])) c.nodes++;
    }
  }
  for (const p of T.pois || []) if (p.sub === 'subway_entrance') for (const c of hits(p.u, p.v)) c.doors++;
  return cand;
}

// 'unten' (kein Haus), 'dach' (Überbau auf Stützen) oder '' (richtiges Haus, dann mit Durchfahrt, siehe findGates)
export function judge(c, k) {
  if (c.through > 3 && c.through > c.len && c.doors < 2) return '';   // Durchfahrt eingetragen
  const w = (c.x1 - c.x0) * k, d = (c.z1 - c.z0) * k, share = c.cover / c.area;
  if (c.len < 2.5) return c.doors > 1 && c.area < 8000 && c.foot > 0.8 * Math.hypot(w, d) ? 'unten' : '';   // Zwischengeschoss unter einem Platz
  if (c.wide) return c.area > 60 ? 'dach' : 'unten';
  if (c.doors || c.area < 130 || share > 0.6) return 'unten';
  if (share < 0.15) return share > 0.07 && c.foot > 20 ? 'unten' : '';   // Straße unter einem großen Haus: Durchfahrt ohne Vermerk in der Karte
  const odd = c.nodes > 1 || c.names.size > 1 || c.len > 1.8 * Math.min(w, d) + 6 || fill(c.outer, c.area / k / k) < 0.55;
  if (c.main) return odd || c.area > 2500 ? 'unten' : 'dach';
  return odd && share > 0.3 ? 'unten' : 'dach';
}

// Urteil je Umriss einer Kachel (Nummer → 'unten' oder 'dach'); rim: Umrisse über der Kachelgrenze
export function streetBuildings(T, k) {
  if (T.overbuilt) return T.overbuilt;
  const E = T.extent, hit = new Map(), cand = outlines(T, k, hit); for (const c of cand) { const w = judge(c, k); if (w) hit.set(c.id, w); }
  return T.overbuilt = { hit, rim: cand.filter(c => (c.x0 < 0 && c.x1 > 0) || (c.z0 < 0 && c.z1 > 0) || (c.x0 < E && c.x1 > E) || (c.z0 < E && c.z1 > E)) };
}

// Punkt eines Umrisses auf der Kachelgrenze x = v (ax) bzw. z = v: Mitte des längsten Stücks. Er liegt in beiden Kacheln
function onLine(c, ax, v) {
  const s = []; for (const r of [c.outer, ...c.holes]) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const a = r[j + (ax ? 0 : 1)], b = r[i + (ax ? 0 : 1)]; if ((a > v) !== (b > v)) { const p = r[j + (ax ? 1 : 0)], q = r[i + (ax ? 1 : 0)]; s.push(p + (q - p) * (v - a) / (b - a)); } }
  s.sort((a, b) => a - b); let best = null, l = 0; for (let i = 0; i + 1 < s.length; i += 2) if (s[i + 1] - s[i] > l) { l = s[i + 1] - s[i]; best = (s[i] + s[i + 1]) / 2; }
  return best;
}

// Anteil am kleinsten umschließenden Rechteck: Dächer sind gedrungen, Verteilerebenen verzweigt
function fill(r, area) {
  let best = Infinity; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    let ax = r[i] - r[j], az = r[i + 1] - r[j + 1]; const l = Math.hypot(ax, az); if (l < 1) continue; ax /= l; az /= l; let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let q = 0; q < r.length; q += 2) { const u = r[q] * ax + r[q + 1] * az, v = r[q + 1] * ax - r[q] * az; a0 = Math.min(a0, u); a1 = Math.max(a1, u); b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    best = Math.min(best, (a1 - a0) * (b1 - b0));
  }
  return area / best;
}

// … und an der Kachelgrenze das Urteil der Nachbarkachel übernehmen ('unten' gewinnt). neighbour(x, y): vollständige Kacheldaten
export async function overStreets(T, x, y, k, neighbour) {
  const own = streetBuildings(T, k), hit = new Map(own.hit), E = T.extent;
  for (const [ax, ay] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const v = ax + ay > 0 ? E : 0, L = own.rim.filter(c => ax ? c.x0 < v && c.x1 > v : c.z0 < v && c.z1 > v); if (!L.length) continue;
    const N = await neighbour(x + ax, y + ay).catch(() => null); if (!N) continue; const o = streetBuildings(N, k), F = o.rim.filter(c => o.hit.has(c.id)); if (!F.length) continue;
    for (const c of L) {
      if (hit.get(c.id) === 'unten') continue; const m = onLine(c, ax !== 0, v); if (m === null) continue;
      const px = ax ? E - v : m, pz = ax ? m : E - v, n = F.find(q => inPoly(q, px, pz)); if (n) hit.set(c.id, o.hit.get(n.id));
    }
  }
  return hit;
}

// Zwischenpunkte weglassen, die (fast) auf der Geraden liegen
function thin(p) {
  const o = [p[0]]; let i = 0;
  while (i < p.length - 1) {
    let j = i + 1; for (let k = i + 2; k < p.length; k++) {
      const a = p[i], b = p[k], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; let ok = true;
      for (let q = i + 1; q < k && ok; q++) { const u = ((p[q][0] - a[0]) * dx + (p[q][1] - a[1]) * dz) / l; if (Math.abs((p[q][0] - a[0]) * dz - (p[q][1] - a[1]) * dx) / l > 0.04 || Math.abs(a[2] + (b[2] - a[2]) * u / l - p[q][2]) > 0.03) ok = false; }
      if (!ok) break; j = k;
    }
    o.push(p[j]); i = j;
  }
  return o;
}

// Durchfahrten: Haus → [{ p: [[x, z, Höhe der Fahrbahn]…] über das Haus hinaus, w: halbe Breite, H: lichte Höhe, tube: Röhre schon gebaut }]
// Straßen (und Straßenbahngleise) bekommen dort seitliche Grenzen (e.tro), damit das Auto nicht durch die Wände der Durchfahrt gerät.
// Bauteile hoch über einer Straße oder Brücke: b.over = Höhe der Fahrbahn darunter; Häuser unter einer Brücke: b.deck = Höhe der Fahrbahn darüber,
// b.deckLen = Länge der Fahrbahnen über dem Grundriss, b.deckRand = dasselbe, auch wenn nur ihr Rand darüber liegt. Decken sie ihn zur Hälfte, ist das „Haus“ der Unterbau der Hochstraße und entfällt;
// führt eine Brücke durch ein höheres Haus, bekommt die Wand dort eine Öffnung (deck: true)
export function findGates(plots, edges) {
  const out = new Map();
  for (const e of edges) {
    if (e.prof.rank < 2) continue; const bridge = e.brunnel === 'bridge', tube = e.brunnel === 'tunnel', n = e.x.length, hw = e.prof.width / 2, cur = new Map(); let step = 0;
    const flush = (b, c) => {
      cur.delete(b); if (c.len < 0.8) return; const a = c.pts, ext = (p, q) => { const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; return [p[0] + (p[0] - q[0]) / l * 1.6, p[1] + (p[1] - q[1]) / l * 1.6, p[2]]; };
      if (a.length > 1) { a.unshift(ext(a[0], a[1])); a.push(ext(a[a.length - 1], a[a.length - 2])); } else return;
      let g = out.get(b); if (!g) out.set(b, g = []); g.push({ p: thin(a), w: hw + (tube ? 1 : 0.7), deck: bridge, H: e.prof.gate || (tube ? tubeHeight(e) : e.prof.rank >= 5 ? 4.5 : e.prof.rank >= 3 ? 4 : 3.6), tube, e });
      if (!tube && !bridge && !e.prof.gate) for (const [i, l] of c.in) if (l > 0.6 * Math.hypot(e.x[i + 1] - e.x[i], e.z[i + 1] - e.z[i])) { const t = e.tro || (e.tro = new Uint8Array(n)); t[i] = t[i] || 1; t[i + 1] = t[i + 1] || 1; }
    };
    for (let i = 0; i + 1 < n; i++) {
      const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], l = Math.hypot(dx, dz), m = Math.max(1, Math.ceil(l / 0.8)); if (l < 1e-6) continue; const nx = -dz / l, nz = dx / l;
      for (let q = 0; q < m; q++) {
        const t = (q + 0.5) / m, x = e.x[i] + dx * t, z = e.z[i] + dz * t; step++;
        // auch eine Hausecke über dem Rand der Fahrbahn zählt; 3, 4: Rand der Durchfahrt – sie reicht so weit, bis auch er im Freien liegt
        for (let side = 0; side < 5; side++) { const o = [0, -0.85 * hw, 0.85 * hw, -hw - 0.65, hw + 0.65][side];
          for (const b of plots.all(x + nx * o, z + nz * o)) {
            if (b.skip || b.roof || (side > 2 && (b.minH > 0.5 || bridge))) continue; if (b.minH > (bridge ? 2.5 : 0.5)) { if (tube) b.pass = true; else b.over = Math.max(b.over === undefined ? -Infinity : b.over, e.h[i] + (e.h[i + 1] - e.h[i]) * t); continue; } if (bridge) { b.deck = Math.min(b.deck === undefined ? Infinity : b.deck, e.h[i] + (e.h[i + 1] - e.h[i]) * t); if (side < 3 && b.deckStep !== e.x[i] + q) { b.deckStep = e.x[i] + q; b.deckRand = (b.deckRand || 0) + l / m; } if (o === 0) { b.deckLen = (b.deckLen || 0) + l / m; b.deckCover = (b.deckCover || 0) + l / m * 2 * hw; } } let c = cur.get(b); if (!c) cur.set(b, c = { pts: [], len: 0, step: 0, in: new Map() });
            if (o === 0) c.in.set(i, (c.in.get(i) || 0) + l / m);
            if (c.step !== step) { c.step = step; if (side < 3) c.len += l / m; c.pts.push([x, z, e.h[i] + (e.h[i + 1] - e.h[i]) * t + (e.lift || 0.1)]); }
          }
        }
        if (cur.size) for (const [b, c] of cur) if (c.step !== step) flush(b, c);
      }
    }
    for (const [b, c] of cur) flush(b, c);
  }
  for (const b of out.keys()) if (b.deckCover > 0.5 * b.area) b.skip = true;
  // Garagen und Schuppen, die zum großen Teil auf der Fahrbahn stünden (ungenaue Karte): weglassen statt mitten hindurchzufahren
  for (const [b, G] of out) if (!b.skip && b.area < 90 && b.H < 6.5) {
    let n = 0, hit = 0; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const x = b.x0 + (b.x1 - b.x0) * (i + 0.5) / 9, z = b.z0 + (b.z1 - b.z0) * (j + 0.5) / 9; if (!inPoly(b, x, z)) continue; n++; if (G.some(g => !g.tube && !g.deck && dist(g, x, z)[0] < g.w)) hit++; }
    if (hit > n * 0.4) b.skip = true;
  }
  return out;
}
// Gleise auf Straßenhöhe wie Straßen behandeln (Straßenbahn durchs Stadttor, Gleis in die Halle)
export const railLanes = (edges) => edges.filter(e => !e.tunnel && !e.bridge).map(e => ({ x: e.x, z: e.z, h: e.h, lift: 0.2, brunnel: '', prof: { rank: 4, cls: 'rail', width: [3.6, 3.4, 3.2, 2.9][e.kind] || 3.4, gate: e.kind === 3 ? 4.6 : 5.4 } }));

const dist = (g, x, z) => {   // Abstand zur Achse und Höhe der Fahrbahn dort
  let d = Infinity, h = 0; const p = g.p; for (let i = 0; i + 1 < p.length; i++) { const dx = p[i + 1][0] - p[i][0], dz = p[i + 1][1] - p[i][1], l2 = dx * dx + dz * dz; let t = l2 ? ((x - p[i][0]) * dx + (z - p[i][1]) * dz) / l2 : 0; if ((t < 0 && i === 0) || (t > 1 && i === p.length - 2)) continue; t = Math.max(0, Math.min(1, t)); const q = Math.hypot(p[i][0] + dx * t - x, p[i][1] + dz * t - z); if (q < d) { d = q; h = p[i][2] + (p[i + 1][2] - p[i][2]) * t; } }
  return [d, h];
};
// Liegt der Punkt in einer Durchfahrt (oder dicht an ihrer Wand)?
export const inGate = (gates, x, z, r = 0.45) => gates.some(g => dist(g, x, z)[0] < g.w + r);
// Höhe der Decke über der Fahrbahn y: unter dem Dach des Hauses (Oberkante top)
const ceil = (g, y, top) => Math.min(y + g.H, Math.max(top - 0.7, y + 2.4));
// Öffnungen einer Wand: [von, bis, Oberkante, Unterkante] in Metern entlang der Wand (Unterkante nur bei Brücken, sonst bis zum Boden)
export function openings(gates, x0, z0, x1, z1, top = Infinity) {
  const l = Math.hypot(x1 - x0, z1 - z0), out = []; if (l < 0.3) return out; const n = Math.max(2, Math.ceil(l / 0.25));
  for (const g of gates) {
    // Ränder genau einkreisen, sonst klafft neben der Wand der Durchfahrt ein Spalt (u: in der Durchfahrt, v: daneben)
    const at = (t) => dist(g, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t), edge = (u, v) => { for (let q = 0; q < 7; q++) { const h = (u + v) / 2; if (at(h)[0] < g.w) u = h; else v = h; } return u * l; };
    let a = null, y = 0, yu = 0; for (let i = 0; i <= n + 1; i++) {
      const t = Math.min(1, i / n), [d, h] = i > n ? [Infinity, 0] : at(t);
      if (d < g.w) { if (a === null) { a = i ? edge(t, (i - 1) / n) : 0; y = -Infinity; yu = Infinity; } y = Math.max(y, ceil(g, h, top)); yu = Math.min(yu, h - 0.7); }
      else if (a !== null) { const b = i > n ? l : edge((i - 1) / n, t); if (b - a > 0.6) out.push([a < 0.05 ? 0 : a, l - b < 0.05 ? l : b, y - 0.02, g.deck ? yu : -Infinity]); a = null; }
    }
  }
  out.sort((p, q) => p[0] - q[0]); const m = []; for (const o of out) { const p = m[m.length - 1]; if (p && o[0] < p[1] + 0.25) { p[1] = Math.max(p[1], o[1]); p[2] = Math.max(p[2], o[2]); p[3] = Math.min(p[3], o[3]); } else m.push(o); }
  return m;
}

const SIDE = [0.7, 0.68, 0.64], CEIL = [0.62, 0.61, 0.59], ROOF = [0.82, 0.82, 0.8], POST = [0.66, 0.67, 0.68];
function quad(mb, A, B, D, F, n, c) {
  const s = mb.count; for (const p of [A, B, D, F]) mb.v(p[0], p[1], p[2], n[0], n[1], n[2], p[0] + p[2], p[1], c[0], c[1], c[2]);
  const ux = D[0] - A[0], uy = D[1] - A[1], uz = D[2] - A[2], vx = F[0] - B[0], vy = F[1] - B[1], vz = F[2] - B[2], f = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
  if (f >= 0) mb.i.push(s, s + 1, s + 2, s, s + 2, s + 3); else mb.i.push(s, s + 2, s + 1, s, s + 3, s + 2);
}
// Decke über einem Viereck der Durchfahrt: Umriss des Hauses darauf zugeschnitten (Sutherland-Hodgman), Höfe ausgespart
function ceiling(mb, b, Q, Y) {
  const clip = (r) => {
    let p = []; for (let i = 0; i < r.length; i += 2) p.push([r[i], r[i + 1]]); let A = 0; for (let i = 0; i < 4; i++) { const u = Q[i], v = Q[(i + 1) & 3]; A += u[0] * v[2] - v[0] * u[2]; }
    for (let i = 0; i < 4 && p.length; i++) { const u = Q[i], v = Q[(i + 1) & 3], S = (q) => ((v[0] - u[0]) * (q[1] - u[2]) - (v[2] - u[2]) * (q[0] - u[0])) * Math.sign(A), o = []; p.forEach((q, k) => { const w = p[(k + 1) % p.length], f = S(q), h = S(w); if (f >= 0) o.push(q); if ((f > 0 && h < 0) || (f < 0 && h > 0)) o.push([q[0] + (w[0] - q[0]) * f / (f - h), q[1] + (w[1] - q[1]) * f / (f - h)]); }); p = o; }
    return p.length > 2 ? p : null;
  };
  const o = clip(b.outer); if (!o) return; const flat = o.flat(), hs = []; for (const h of b.holes) { const q = clip(h); if (q) { hs.push(flat.length / 2); flat.push(...q.flat()); } }
  const s = mb.count; for (let i = 0; i < flat.length; i += 2) mb.v(flat[i], Y(flat[i], flat[i + 1]), flat[i + 1], 0, -1, 0, flat[i], flat[i + 1], ...CEIL);
  const tr = earcut(flat, hs.length ? hs : null, 2); for (let i = 0; i < tr.length; i += 3) { const [p, q, r] = [tr[i], tr[i + 1], tr[i + 2]], cy = (flat[r * 2] - flat[p * 2]) * (flat[q * 2 + 1] - flat[p * 2 + 1]) - (flat[q * 2] - flat[p * 2]) * (flat[r * 2 + 1] - flat[p * 2 + 1]); if (cy < 0) mb.i.push(s + p, s + q, s + r); else mb.i.push(s + p, s + r, s + q); }
}
// Seitenwände und Decke einer Durchfahrt (bei Tunneln steht die Röhre schon); all: alle Durchfahrten des Hauses – wo sie sich
// treffen, steht keine Wand; ring, inside(x, z): gezeichneter Grundriss (nicht immer der Umriss aus der Karte)
export function gateway(mb, b, g, top, all, ring, inside) {
  if (g.tube || (g.deck && g.p.every(v => v[2] > top - 2.4))) return; const p = g.p, H = (y) => ceil(g, y, top), up = (v, y) => [v[0], y, v[2]], clear = (x, z) => !all.some(o => dist(o, x, z)[0] < o.w - 0.05); mb.mat = M.PLAIN;
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i], c = p[i + 1], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.02 || (!g.deck && Math.max(a[2], c[2]) > top - 0.7)) continue; const m = Math.max(1, Math.round(l / 0.8)), nx = -dz / l, nz = dx / l, P = (t, o) => [a[0] + dx * t + nx * o, a[2] + (c[2] - a[2]) * t, a[1] + dz * t + nz * o];
    // Abschnitte, in denen on(t) gilt (Grenzen genau eingekreist)
    const runs = (on, out) => {
      const edge = (a, c) => { if (on(c)) return c; for (let n = 0; n < 7; n++) { const h = (a + c) / 2; if (on(h)) a = h; else c = h; } return a; };
      let s = -1; for (let q = 0; q <= m; q++) { const y = q < m && on((q + 0.5) / m); if (y && s < 0) s = edge((q + 0.5) / m, q ? (q - 0.5) / m : 0); else if (!y && s >= 0) { const e = edge((q - 0.5) / m, q < m ? (q + 0.5) / m : 1); if (e - s > 1e-3) out(s, e); s = -1; } }
    };
    for (const s of [-1, 1]) { const w = s * g.w; runs(t => { const v = P(t, w); return inside(v[0], v[2]) && clear(v[0], v[2]); },
      (t0, t1) => { const A = P(t0, w), B = P(t1, w); quad(mb, up(A, A[1] - 0.5), up(B, B[1] - 0.5), up(B, H(B[1])), up(A, H(A[1])), [-nx * s, 0, -nz * s], SIDE); }); }
    // Decke: der Teil des Grundrisses über diesem Stück der Durchfahrt (auch wenn die Straße nur eine Ecke anschneidet)
    ceiling(mb, { outer: ring, holes: b.holes }, [P(0, -g.w), P(1, -g.w), P(1, g.w), P(0, g.w)], (x, z) => H(a[2] + (c[2] - a[2]) * Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l / l))));
    // Knick: außen die Ecke schließen (Wände bis zum Schnittpunkt, Decke dazu)
    const e = p[i + 2]; if (!e) continue; const fx = e[0] - c[0], fz = e[1] - c[1], fl = Math.hypot(fx, fz); if (fl < 0.02) continue; const qx = -fz / fl, qz = fx / fl, s = nx * qz - nz * qx > 0 ? -1 : 1, cs = nx * qx + nz * qz;
    if (cs > 0.9995 || !inside(c[0], c[1])) continue; const w = s * g.w, y = c[2], A = [c[0] + nx * w, y, c[1] + nz * w], D = [c[0] + qx * w, y, c[1] + qz * w], f = cs > -0.5 ? w / (1 + cs) : 0, K = f ? [c[0] + (nx + qx) * f, y, c[1] + (nz + qz) * f] : [(A[0] + D[0]) / 2, y, (A[2] + D[2]) / 2];
    if (inside(K[0], K[2]) && clear(K[0], K[2])) { quad(mb, up(A, y - 0.5), up(K, y - 0.5), up(K, H(y)), up(A, H(y)), [-nx * s, 0, -nz * s], SIDE); quad(mb, up(K, y - 0.5), up(D, y - 0.5), up(D, H(y)), up(K, H(y)), [-qx * s, 0, -qz * s], SIDE); }
    const Z = [c[0], y, c[1]]; quad(mb, up(Z, H(y)), up(A, H(y)), up(K, H(y)), up(D, H(y)), [0, -1, 0], CEIL);
  }
  // Endet die Straße im Haus, schließt eine Wand die Durchfahrt ab
  for (const [i, j] of [[0, 1], [p.length - 1, p.length - 2]]) {
    const a = p[i], c = p[j], l = Math.hypot(a[0] - c[0], a[1] - c[1]); if (l < 0.02) continue; const dx = (a[0] - c[0]) / l, dz = (a[1] - c[1]) / l;
    const N = Math.max(4, Math.round(g.w * 2 / 0.4)), at = (t) => [a[0] - dz * (t * 2 - 1) * g.w, a[1] + dx * (t * 2 - 1) * g.w], on = (t) => { const [x, z] = at(t); return inside(x, z) && !all.some(o => o !== g && dist(o, x, z)[0] < o.w + 0.1); };
    const edge = (u, v) => { for (let n = 0; n < 6; n++) { const h = (u + v) / 2; if (on(h)) u = h; else v = h; } return u; }; let s = -1;   // u: im Haus, v: draußen
    for (let q = 0; q <= N; q++) { const t = (q + 0.5) / N, y = q < N && on(t); if (y && s < 0) s = q ? edge(t, t - 1 / N) : 0; else if (!y && s >= 0) { const f = q < N ? edge(t - 1 / N, t) : 1, [ax, az] = at(s), [bx, bz] = at(f); if (f - s > 0.02) quad(mb, [ax, a[2] - 0.5, az], [bx, a[2] - 0.5, bz], [bx, H(a[2]), bz], [ax, H(a[2]), az], [-dx, 0, -dz], SIDE); s = -1; } }
  }
}

// Dach über einer Straße: Platte auf Stützen neben der Fahrbahn. free(x, z): keine Fahrbahn an dieser Stelle
export function streetRoof(mb, b, y, free, hAt, coll) {
  const T = 0.75, flat = Array.from(b.outer), hs = []; for (const h of b.holes) { hs.push(flat.length / 2); for (const v of h) flat.push(v); }
  const tr = earcut(flat, hs.length ? hs : null, 2);
  for (const [yy, ny, mat, col] of [[y + T, 1, M.FLATROOF, ROOF], [y, -1, M.PLAIN, ROOF]]) {
    mb.mat = mat; const s = mb.count; for (let i = 0; i < flat.length; i += 2) mb.v(flat[i], yy, flat[i + 1], 0, ny, 0, flat[i], flat[i + 1], ...col);
    for (let i = 0; i < tr.length; i += 3) { const [p, q, r] = [tr[i], tr[i + 1], tr[i + 2]], cy = (flat[r * 2] - flat[p * 2]) * (flat[q * 2 + 1] - flat[p * 2 + 1]) - (flat[q * 2] - flat[p * 2]) * (flat[r * 2 + 1] - flat[p * 2 + 1]); if (cy * ny > 0) mb.i.push(s + p, s + q, s + r); else mb.i.push(s + p, s + r, s + q); }
  }
  for (const r of [b.outer, ...b.holes]) for (let i = 0, n = r.length; i < n; i += 2) { const j = (i + 2) % n, x0 = r[i], z0 = r[i + 1], x1 = r[j], z1 = r[j + 1], l = Math.hypot(x1 - x0, z1 - z0); if (l < 0.05) continue; mb.mat = M.PLAIN; quad(mb, [x0, y, z0], [x1, y, z1], [x1, y + T, z1], [x0, y + T, z0], [(z1 - z0) / l, 0, -(x1 - x0) / l], ROOF); }
  // Stützen: am Rand eingerückt, bei breiten Dächern auch innen
  const posts = []; let run = 1.2; const o = b.outer;
  for (let i = 0; i < o.length; i += 2) { const j = (i + 2) % o.length, dx = o[j] - o[i], dz = o[j + 1] - o[i + 1], l = Math.hypot(dx, dz); if (l < 0.1) continue; for (; run < l; run += 8) posts.push([o[i] + dx * run / l - dz / l * 0.9, o[i + 1] + dz * run / l + dx / l * 0.9]); run -= l; }
  for (let x = b.x0 + 7; x < b.x1 - 4; x += 11) for (let z = b.z0 + 7; z < b.z1 - 4; z += 11) posts.push([x, z]);
  const kept = []; for (const [x, z] of posts) {
    if (!inPoly(b, x, z) || !free(x, z) || kept.some(q => Math.hypot(q[0] - x, q[1] - z) < 4.5)) continue; kept.push([x, z]); const g = hAt(x, z) - 0.5, w = 0.19, c = [[x - w, z - w], [x + w, z - w], [x + w, z + w], [x - w, z + w]]; mb.mat = M.PLAIN;
    c.forEach((A, q) => { const B = c[(q + 1) & 3], ex = B[0] - A[0], ez = B[1] - A[1], l = Math.hypot(ex, ez); quad(mb, [A[0], g, A[1]], [B[0], g, B[1]], [B[0], y + 0.02, B[1]], [A[0], y + 0.02, A[1]], [ez / l, 0, -ex / l], POST); });
    coll(c.flat(), g, y);
  }
}
