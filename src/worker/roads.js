// Straßen einer Kachel: Fahrbahnen, Markierungen, Kreuzungen, Bauwerke, Leitplanken, Gehwege, Laternen (Netz und Höhen: net.js)
import { SLOT } from '../shared/roadclasses.js';
import { SURF_COUNT, SURF_PERIOD, surfaceOf, markLines, drawMarkings, sampleAt } from './roadlayout.js';
import { analyzeJunctions, trimmedAxis, axisVectors, buildJunctionMeshes } from './junctions.js';
import { extraAt } from './auxlanes.js';
import { tubeHeight } from './terrain.js';
import { Bores, liftOf } from './bores.js';
import { bridgeDeck, bridgeStructures, pairTwins, DEFAULT_STYLE, deckEnd, forkDeck } from './bridges.js';
import { MeshBuf } from './meshbuf.js';
import { RoadIndex } from './overlap.js';
import { M } from '../shared/surf.js';
import { cellIndex, quadHeight } from '../shared/grid.js';
import { hash32 } from '../shared/geo.js';
import { buildSides, Walks, Front } from './walks.js';
import { Verge } from './verge.js';
import { Drape } from './drape.js';
import { buildGores } from './gore.js';
import * as TU from './roehre.js';

const COL_CONCRETE = [0.72, 0.71, 0.68];
const COL_RAIL = [0.76, 0.78, 0.8];
const PLANKE = [[0, 0.45], [0.08, 0.53], [0.01, 0.605], [0.08, 0.68], [0, 0.76]];   // [Vorsprung, Höhe]
const COL_POST = [0.5, 0.52, 0.54];
const COL_TUNNEL_CEIL = [0.42, 0.42, 0.43];
const COL_TUNNEL_ROOF = [0.64, 0.64, 0.62];
const COL_TUNNEL_BED = [0.33, 0.33, 0.34];

// Alter des Belags: weiche, großräumige Helligkeitsschwankung (Welt-Koordinaten, ohne Sprünge an Kanten und Kacheln)
export function wear(x, z) {
  const n = (sx, sz, o) => { const ix = Math.floor(sx), iz = Math.floor(sz), fx = sx - ix, fz = sz - iz, a = fx * fx * (3 - 2 * fx), b = fz * fz * (3 - 2 * fz), h = (i, j) => hash32(ix + i, iz + j, o); return (h(0, 0) * (1 - a) + h(1, 0) * a) * (1 - b) + (h(0, 1) * (1 - a) + h(1, 1) * a) * b; };
  return 0.76 + 0.24 * (n(x / 310, z / 310, 61) * 0.65 + n(x / 70, z / 70, 62) * 0.35);
}

// Meshes für Fahrbahn, Markierungen, Kreuzungen, Bauwerke, Leitplanken, Lampen

// o: { lht, terrainFn, hAt (gezeichnetes Gelände), rnd, marks: { yellowCenter }, tile: { tx, ty, E, k }, plots, R (regionOf), wx0, wz0 (Weltlage der Kachel) }
// Gabelung unter der Erde: Die Röhren enden am Rückversatz der Kreuzung; Decke, Boden und Wände der Halle dazwischen
function forkHall(J, st, tun, terrainFn, inTube) {
  const A = J.ends.map(q => {
    const G = trimmedAxis(q.e), n = G.x.length, i = q.atStart ? 0 : n - 1, k = q.atStart ? 1 : n - 2; if (n < 2) return null; const l = Math.hypot(G.x[k] - G.x[i], G.z[k] - G.z[i]) || 1, dx = (G.x[k] - G.x[i]) / l, dz = (G.z[k] - G.z[i]) / l;
    return { x: G.x[i], z: G.z[i], y: G.h[i] + q.e.lift, H: tubeHeight(q.e), w: q.e.prof.width / 2 + 1, dx, dz, ang: Math.atan2(dz, dx), e: q.e };
  }).filter(Boolean).sort((a, b) => a.ang - b.ang);
  if (A.length < 3) return;
  const pd = Math.min(TU.FAR, ...A.map(a => TU.pdAt(a.e, 0))), code = Math.max(...A.map(a => TU.codeOf(a.e)));
  const y0 = J.h + J.lift, H0 = Math.max(...A.map(a => a.H)), ring = [], C = COL_TUNNEL_CEIL, R = COL_TUNNEL_ROOF, P = (x, z, y, H) => ({ x, z, y, H });
  A.forEach((a, i) => {
    const b = A[(i + 1) % A.length]; let gap = b.ang - a.ang; if (gap <= 0) gap += Math.PI * 2;
    const L = [P(a.x + a.dz * a.w, a.z - a.dx * a.w, a.y, a.H), P(a.x - a.dz * a.w, a.z + a.dx * a.w, a.y, a.H)]; ring.push(...L);
    const pts = [L[1]]; if (gap > Math.PI + 0.3) pts.push(P(J.x - a.dz * a.w, J.z + a.dx * a.w, y0, a.H), P(J.x + b.dz * b.w, J.z - b.dx * b.w, y0, b.H));
    pts.push(P(b.x + b.dz * b.w, b.z - b.dx * b.w, b.y, b.H)); ring.push(...pts.slice(1, -1)); if (gap < 0.35) return; st.mat = M.CONCRETE;
    for (let q = 0; q + 1 < pts.length; q++) {   // Wand zur nächsten Röhre
      const p = pts[q], r = pts[q + 1], l = Math.hypot(r.x - p.x, r.z - p.z), m = Math.max(1, Math.round(l / 2)); if (l < 0.1) continue;
      for (let c = 0; c < m; c++) { const t0 = c / m, t1 = (c + 1) / m, tm = (t0 + t1) / 2, mix = (u, v, t) => u + (v - u) * t; if (inTube(mix(p.x, r.x, tm), mix(p.z, r.z, tm), mix(p.y, r.y, tm), null)) continue; const ya = mix(p.y, r.y, t0), yb = mix(p.y, r.y, t1); TU.wall(tun, mix(p.x, r.x, t0), mix(p.z, r.z, t0), mix(p.x, r.x, t1), mix(p.z, r.z, t1), ya - 0.4, mix(p.y + p.H, r.y + r.H, t0), yb - 0.4, mix(p.y + p.H, r.y + r.H, t1), ya, yb, l * t0, l * t1, mix(p.H, r.H, tm), pd, pd, code, true); }
    }
  });
  const shallow = terrainFn && terrainFn(J.x, J.z) - J.h < H0 + 3.8;
  for (let i = 0; i < ring.length; i++) { const p = ring[i], r = ring[(i + 1) % ring.length]; if (Math.hypot(p.x - r.x, p.z - r.z) > 0.01) TU.ceiling(tun, [[J.x, y0 + H0, J.z], [p.x, p.y + p.H, p.z], [r.x, r.y + r.H, r.z]], (x, z) => [x - J.x, z - J.z], 9, pd, pd, code, [0, 1]); }
  for (const [dy, ny, col] of [...(shallow ? [[0.02, 1, R]] : []), [null, 1, [0.4, 0.4, 0.41]]]) {
    const o = st.v(J.x, dy === null ? y0 - 0.16 : y0 + H0 + dy, J.z, 0, ny, 0, 0, 0, ...col), v = ring.map(p => st.v(p.x, dy === null ? p.y - 0.16 : p.y + p.H + dy, p.z, 0, ny, 0, 0, 0, ...col));
    for (let i = 0; i < v.length; i++) { const j = (i + 1) % v.length; if (ny > 0) st.i.push(o, v[j], v[i]); else st.i.push(o, v[i], v[j]); }
  }
}

export function buildRoadMeshes(edges, { lht, terrainFn, hAt, rnd, marks: region = { yellowCenter: false }, tile = null, plots, R, wx0 = 0, wz0 = 0, rail = null, portals = [], ends = null, cs = 0, bare = false }) {   // bare: nur Kreuzungen und Haltelinien ausrechnen (Nur-Netz-Kachel)
  const ctx = tile ? { ...tile, terrainFn } : null;
  const bridgeRanges = new Map();
  const road = new MeshBuf();
  const marks = new MeshBuf();
  const struct = new MeshBuf();
  const pave = new MeshBuf();     // Gehwege, Wege, Plätze, Parkflächen (uv in Metern)
  const lights = new MeshBuf();
  const tun = new MeshBuf(), tsigns = [], mids = [];   // Tunnelröhren samt Ausstattung (roehre.js)
  const lamps = [];
  const streetTrees = [];
  const parked = [];              // geparkte Autos: x, y, z, Drehung, Zufallszahl
  const walks = new Walks();      // Wegenetz der Fußgänger
  const half = 0.5 / 256 / SURF_COUNT;
  for (const e of edges) { e.wEnd = null; e.sw = null; e.swk = null; e.bays = null; e.stub = null; }
  const junctions = analyzeJunctions(edges);
  // Wo eine andere Fahrbahn derselben Ebene anschließt oder sich überdeckt (Auffahrt, Abzweig, Kreuzung), keine Geländer,
  // Schutzwände, Leitplanken, Böschungen oder Gehwege – sonst stehen sie quer über der Fahrbahn
  const occ = new RoadIndex(edges, 24, 1.25), wide = new RoadIndex(edges, 24, 14), tubes = new RoadIndex(edges, 24, 1.5, true);
  // Liegt die Röhrenwand in der Röhre eines anderen Tunnels (Gabelung, Einfahrt)? Dort bleibt sie offen
  const mouth = new Map();   // Nachbarröhre → [Abstand, Höhe] am nächsten Abschnitt
  const tubeAt = (x, z, y, e, o = 0.85) => {   // [Decke, Boden] der Nachbarröhre oder null
    mouth.clear(); tubes.each(x, z, (r, i, u, d, h) => { if (r === e || Math.abs(h - y) >= 2.2 || d >= r.prof.width / 2 + o) return; const q = mouth.get(r); if (!q || d < q[0]) mouth.set(r, [d, h]); });
    if (!mouth.size) return null; let top = -Infinity, low = Infinity; for (const [r, [, h]] of mouth) { const l = h + liftOf(r.prof); top = Math.max(top, l + tubeHeight(r)); low = Math.min(low, l); } return [top, low];
  };
  // Trennwand zwischen zwei Richtungsröhren, die so dicht liegen, dass ihre Außenwände ineinander stünden. Liefert den Abstand
  // beider Fahrbahnen + 9 (an der Stelle x, z der Außenwand; ox, oz zeigt nach außen; tx, tz entlang) oder 0. Nur eine der beiden Kanten baut sie
  edges.forEach((e, i) => { e._nr = i; });
  const midWall = (x, z, y, e, ox, oz, tx, tz) => {
    let g = 0, free = true; tubes.each(x, z, (r, i, u, d, h) => {
      if (r === e || Math.abs(h - y) > 2.2) return; const ex = r.x[i + 1] - r.x[i], ez = r.z[i + 1] - r.z[i], l = Math.hypot(ex, ez) || 1, w = r.prof.width / 2, o = (r.x[i] + ex * u - x) * ox + (r.z[i] + ez * u - z) * oz, gap = o + 1 - w, par = Math.abs(ex * tx + ez * tz) > 0.97 * l; if (d > w + 1.2 || (par && Math.abs(o + e.prof.width / 2 + 1) < 0.7)) return;   // Letzteres: die eigene Röhre, am Knoten in der nächsten Kante fortgesetzt
      if (r._nr > e._nr && par && Math.abs(h - y) < 0.8 && Math.abs(o - d) < 0.2 && gap > -0.35 && gap < 2) g = gap + 9; else if (gap < -0.35 || !par) free = false; });
    return free ? g : -1;   // −1: hier darf keine stehen (Gabelung), 0: kein Nachbar, für den diese Kante baut
  };
  const inTube = (x, z, y, e) => !!tubeAt(x, z, y, e), bores = new Bores(edges);
  const verge = new Verge({ struct, hAt: hAt || terrainFn, wide, plots, rail });
  const sunk = edges.filter(e => e.tro && !e.brunnel && e.tro.some(v => v)), aisles = edges.filter(e => !e.brunnel && e.props && e.props.service === 'parking_aisle'), sides = { occ, wide, marks, fine: !bare, sunk: sunk.length ? new RoadIndex(sunk, 24, 14) : null, aisles: aisles.length ? new RoadIndex(aisles, 24, 8) : null, rail, plots, lht, walks, trees: streetTrees, lamps, parked, hAt: hAt || terrainFn, drape: new Drape(hAt || terrainFn, cs), paved: [], borders: [], front: new Front(), rim: (P) => verge.rim(P), quads: verge.quads };
  const sideOpen = (e, G, V, i, side, off) => {
    const o = off * V.sc[i] * side;
    const j = Math.min(i + 1, G.x.length - 1), i0 = j - 1, ow = e.prof.oneway || 0;
    const dir = ow ? [(G.x[j] - G.x[i0]) * ow, (G.z[j] - G.z[i0]) * ow] : null;
    return occ.occupied(G.x[i] + V.rx[i] * o, G.z[i] + V.rz[i] * o, G.h[i], e, dir);
  };
  // Liegt (x, z) auf dem Belag einer übergeordneten Fahrbahn (ramps: auf dem einer Rampe)? Dort enden Randlinien
  const weight = (e) => (e.prof.ramp ? 0 : 1000) + e.prof.rank * 50 + e.prof.width + (e.keyA < e.keyB ? 0.01 : 0) + ((e.x[0] * 7.3 + e.z[0] * 3.1) % 1 + 1) % 1 * 0.001;
  const onRoad = (x, z, h, e, ramps) => {
    let hit = false; const we = ramps ? 0 : weight(e);
    wide.each(x, z, (r, i, u, d, hh) => {
      if (hit || r === e || Math.abs(hh - h) > 1.5 || (ramps ? !r.prof.ramp : weight(r) <= we)) return; const cr = (r.x[i + 1] - r.x[i]) * (z - r.z[i]) - (r.z[i + 1] - r.z[i]) * (x - r.x[i]), A = cr > 0 ? r.xr : r.xl;
      if (d < r.prof.width / 2 + (A && !ramps ? A[i] + (A[i + 1] - A[i]) * u : 0) - (ramps ? 0.45 : 0.1) && !(u <= 0 && i === 0 && d > r.prof.width / 4) && !(u >= 1 && i === r.x.length - 2 && d > r.prof.width / 4)) hit = true;
    }); return hit;
  };
  const later = [];
  for (const e of edges) {
    const pr = e.prof, urbanFactor = e.urb;
    const G = trimmedAxis(e);
    const n = G.x.length;
    const Lg = G.cum[n - 1];
    e.lift = liftOf(pr) + (e.tie || 0) * 0.005;   // Rampen unter der Hauptfahrbahn (wo sie aufeinander liegen)
    if (n < 2 || Lg < 0.05) continue;
    const hw = pr.width / 2;
    const V = axisVectors(G, e.trimA > 0.01 ? null : e.tanA, e.trimB > 0.01 ? null : e.tanB);
    const { rx, rz, sc } = V;
    const lift = e.lift;
    // Höhe über Grund je Punkt: an Kreuzungen auf die Höhe der Kreuzungsfläche überblenden (keine Stufen)
    const ly = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let l = lift;
      if (e.jA) l += (e.jA.lift - lift) * Math.max(0, 1 - G.cum[i] / 6);
      if (e.jB) l += (e.jB.lift - lift) * Math.max(0, 1 - (Lg - G.cum[i]) / 6);
      ly[i] = l;
    }
    const tube = e.brunnel === 'tunnel', lv = tube ? G.x.map((_, i) => TU.level(TU.pdAt(e, G.off + G.cum[i]))) : null;   // Tunnellicht je Achspunkt
    const Gl = { x: G.x, z: G.z, h: G.h.map((h, i) => h + ly[i]), cum: G.cum, off: G.off, lv };
    e.Gl = Gl;
    const sf = surfaceOf(pr, urbanFactor);
    const u0 = sf / SURF_COUNT + half, u1 = (sf + 1) / SURF_COUNT - half;
    const vOff = rnd() * 4;
    // Fahrbahn. In der Normalen steckt die Lage der Fahrstreifen für den Shader (x: Streifen vom linken Rand × 24, z: Stärke der Rollspuren)
    const paved = pr.slot !== SLOT.DIRT && pr.cls !== 'raceway', lanes = (pr.oneway ? 1 : 2) * pr.lanes, gOff = pr.oneway ? (pr.oneway === -1 ? -1 : 1) * (lht ? -1 : 1) * pr.groupOff : 0, qL = ((-hw - gOff) / pr.laneW + lanes / 2) * 24 / 127, qR = ((hw - gOff) / pr.laneW + lanes / 2) * 24 / 127, spur = paved ? (pr.rank >= 5 ? 1 : 0.6) : 0;
    let prevL = -1, prevR = -1;
    for (let i = 0; i < n; i++) {
      const w = hw * sc[i];
      const y = Gl.h[i];
      const v = vOff + G.cum[i] / SURF_PERIOD;
      const xl = G.x[i] - rx[i] * w, zl = G.z[i] - rz[i] * w, xr = G.x[i] + rx[i] * w, zr = G.z[i] + rz[i] * w;
      const a = wear(wx0 + G.x[i], wz0 + G.z[i]);
      const k = spur * Math.min(1, e.jA ? G.cum[i] / 9 : 1, e.jB ? (Lg - G.cum[i]) / 9 : 1); road.mat = lv ? lv[i] : 0;
      const L = road.v(xl, y, zl, qL, 1, k, u0, v, a, a, a);
      const Q = road.v(xr, y, zr, qR, 1, k, u1, v, a, a, a);
      if (i > 0) road.i.push(prevL, prevR, L, prevR, Q, L);
      prevL = L; prevR = Q;
      if (i === 0) e.cutA = { L: [xl, y, zl], R: [xr, y, zr] };
      if (i === n - 1) e.cutB = { L: [xl, y, zl], R: [xr, y, zr] };
    }
    if (bare) continue;
    // Beschleunigungs- und Verzögerungsstreifen neben der Fahrbahn
    const aux = !!(e.xl || e.xr), X = (s, d) => aux ? extraAt(e, s, G.off + d) : 0, Xi = (i, s) => aux ? extraAt(e, s, G.off + G.cum[i]) : 0;
    if (aux) for (const s of [-1, 1]) {
      let p = null; for (let i = 0; i < n; i++) {
        const x = Xi(i, s), a = wear(wx0 + G.x[i], wz0 + G.z[i]); road.mat = lv ? lv[i] : 0; const v = vOff + G.cum[i] / SURF_PERIOD, P = (o, u) => road.v(G.x[i] + rx[i] * o * s * sc[i], Gl.h[i], G.z[i] + rz[i] * o * s * sc[i], 0, 1, 0, u, v, a, a, a), ue = s < 0 ? u0 : u1, c = { x, A: P(hw, ue), B: P(hw + x, ue - s * (u1 - u0) * x / pr.width) };
        if (p && (p.x > 0.01 || c.x > 0.01)) road.i.push(p.A, p.B, c.A, p.B, c.B, c.A); p = c;
      }
    }
    // Markierungen (Strichtakt an der Wegdistanz ausgerichtet)
    road.mat = 0; const lines = markLines(pr, lht, urbanFactor, region);
    if (lines.length && !e.inner) drawMarkings(marks, Gl, V, lines, 0.02, { a: !!e.jA, b: !!e.jB, hide: pr.ramp || e.mergeA || e.mergeB ? (x, z, h) => onRoad(x, z, h, e, false) : null, hideX: aux ? (x, z, h) => onRoad(x, z, h, e, true) : null, extra: aux && { hw, on: (s) => !!(s < 0 ? e.xl : e.xr), at: (s, d) => X(s, d) } }, (e.d ? e.d[0] : 0) + G.off);

    // Böschung oder Stützmauer: Fahrbahnränder bis ins Gelände ziehen (keine schwebenden Straßen)
    if (!e.brunnel) for (const side of [-1, 1]) {
      const P = []; for (let i = 0; i < n; i++) P.push({ x: G.x[i] + rx[i] * (hw + 0.02 + Xi(i, side)) * sc[i] * side, y: Gl.h[i], z: G.z[i] + rz[i] * (hw + 0.02 + Xi(i, side)) * sc[i] * side, nx: rx[i] * side, nz: rz[i] * side });
      const ow = pr.oneway || 0; verge.run(P, (x, z, y, i) => occ.occupied(x, z, y - lift, e, ow ? [(G.x[i + 1] - G.x[i]) * ow, (G.z[i + 1] - G.z[i]) * ow] : null, 1.2, 0.15, true), pr.cls !== 'motorway' && pr.cls !== 'trunk', false, (x, z, y) => { const h = occ.level(x, z, y - lift, e); return h === null ? null : h + lift; });
    }
    // Sackgasse auf einem Damm: Abschluss quer zur Straße
    if (!e.brunnel) for (const [i, k, end] of [[0, 1, !e.clipA && !e.jA && !e.tanA], [n - 1, n - 2, !e.clipB && !e.jB && !e.tanB]]) {
      if (!end) continue; const l = Math.hypot(G.x[i] - G.x[k], G.z[i] - G.z[k]) || 1, nx = (G.x[i] - G.x[k]) / l, nz = (G.z[i] - G.z[k]) / l, C = (s) => ({ x: G.x[i] + rx[i] * (hw + 0.02) * sc[i] * s + nx * 0.02, y: Gl.h[i], z: G.z[i] + rz[i] * (hw + 0.02) * sc[i] * s + nz * 0.02, nx, nz });
      verge.run([C(-1), C(1)], (x, z, y) => occ.occupied(x, z, y - lift, e, null, 1.2, 0.15, true), true, true);
    }

    // Gehwege, Radwege, Parkstreifen, Mittelstreifen, Straßenbäume und Laternen (enden an der Kreuzungsausrundung)
    if (!e.brunnel && Lg > 2) later.push([e, Gl, V]); else if (e.walk && (e.clipA || e.clipB)) e.stub = [e.walk.tw, e.walk.tw];   // kurzer Rest an der Kachelgrenze: Der Gehweg liegt in der Nachbarkachel

    if (e.brunnel === 'bridge') {
      // Überbau, Geländer, Schutzwände (Pfeiler und Tragwerke je Kette nach der Schleife)
      const c = e.info && e.info.chain;
      const st = (c && c.style) || DEFAULT_STYLE(pr);
      bridgeDeck(struct, Gl, V, pr, st, null, (i, side) => sideOpen(e, G, V, i, side, hw + 0.8 + Xi(i, side)), aux ? Xi : null);
      // Stirnseiten, wo der Überbau an einer Kreuzung oder ganz endet
      if (!e.clipA && (e.jA || !e.tanA)) deckEnd(struct, Gl, V, pr, st, false); if (!e.clipB && (e.jB || !e.tanB)) deckEnd(struct, Gl, V, pr, st, true);
      if (c && c.style && e.cd) {
        let r = bridgeRanges.get(c);
        if (!r) bridgeRanges.set(c, r = { ranges: [], lift });
        const a = e.cd[0], b = e.cd[e.cd.length - 1];
        r.ranges.push([Math.min(a, b), Math.max(a, b) + (Math.max(a, b) >= c.L - 0.01 ? 0.02 : 0)]);
      }
    } else if (e.brunnel === 'tunnel') {
      const H = tubeHeight(e);
      const c = e.info && e.info.chain;
      // Mündet der Tunnel direkt in eine querende Straße, beginnt die Röhre erst neben deren Fahrbahn
      const LT = G.cum[n - 1], [sA, sB] = [[0, 1, e.clipA], [n - 1, n - 2, e.clipB]].map(([i, k, clip]) => {
        const l = Math.hypot(G.x[k] - G.x[i], G.z[k] - G.z[i]) || 1, dx = (G.x[k] - G.x[i]) / l, dz = (G.z[k] - G.z[i]) / l; let s = 0; if (clip) return 0;
        for (; s < Math.min(12, LT * 0.4); s += 0.5) { let hit = false; wide.each(G.x[i] + dx * s, G.z[i] + dz * s, (r, q, u, d, h) => { if (hit || r === e || Math.abs(h - G.h[i]) > 1.2 || d > r.prof.width / 2 + 0.15) return; const ex = r.x[q + 1] - r.x[q], ez = r.z[q + 1] - r.z[q]; if (Math.abs(ex * dx + ez * dz) < 0.8 * Math.hypot(ex, ez)) hit = true; }); if (!hit) break; }
        return s;
      });
      // Portal überall, wo eine Straße von außen anschließt (auch wenn sich der Tunnel dort gleich gabelt)
      if (c && c.L >= 40) for (const [i, k, open, clip] of [[0, 1, e._openA, e.clipA], [n - 1, n - 2, e._openB, e.clipB]]) {
        if (!open || clip) continue; const l = Math.hypot(G.x[k] - G.x[i], G.z[k] - G.z[i]) || 1, dx = (G.x[k] - G.x[i]) / l, dz = (G.z[k] - G.z[i]) / l, y = G.h[i] + lift, f = i ? sB : sA, px = G.x[i] + dx * f, pz = G.z[i] + dz * f, gy = hAt ? hAt(px + dx * 2, pz + dz * 2) : y;
        portals.push({ x: px, z: pz, y, dx, dz, hw, H, cover: gy - y, e, rein: !pr.oneway || (pr.oneway === 1) === (i === 0) });
      }
      // Sackgasse unter der Erde (Tiefgarage): Rückwand mit Rolltor
      for (const [i, shut] of [[0, !e.clipA && !e.jA && !e.tanA && !e._openA], [n - 1, !e.clipB && !e.jB && !e.tanB && !e._openB]]) {
        if (!shut) continue; const y = G.h[i] + lift, P = (o) => [G.x[i] + rx[i] * o, G.z[i] + rz[i] * o], k = i ? n - 2 : 1, l = Math.hypot(G.x[k] - G.x[i], G.z[k] - G.z[i]) || 1, dx = (G.x[k] - G.x[i]) / l, dz = (G.z[k] - G.z[i]) / l, o = hw + 1.0, d = Math.min(hw * 0.8, 2.6), a = P(-o), b = P(o), c0 = P(-d), c1 = P(d);
        TU.wall(tun, a[0], a[1], b[0], b[1], y - 0.4, y + H, y - 0.4, y + H, y, y, 0, o * 2, H, TU.FAR, TU.FAR, 0, !!i); struct.mat = M.SEAM; struct.wall(c0[0] + dx * 0.05, c0[1] + dz * 0.05, c1[0] + dx * 0.05, c1[1] + dz * 0.05, y, y + 2.7, y, y + 2.7, [0.66, 0.68, 0.7], 0, 0, 0, !!i);
        if (ends) { ends.off.push(ends.pts.length / 2); ends.pts.push(a[0], a[1], b[0], b[1], b[0] - dx * 0.8, b[1] - dz * 0.8, a[0] - dx * 0.8, a[1] - dz * 0.8); ends.h.push(y - 0.3, y + H); }
      }
      const D0 = (e.d ? e.d[0] : 0) + G.off, UB = Math.floor(D0 / 600) * 600, code = TU.codeOf(e), row = TU.rowsOf(pr), HU = Math.round(H * 1000) / 1000;
      for (let i = 0; i < n - 1; i++) {
        const j = i + 1, sl = Math.max(1e-6, G.cum[j] - G.cum[i]), t0 = Math.max(0, (sA - G.cum[i]) / sl), t1 = Math.min(1, (LT - sB - G.cum[i]) / sl); if (t1 - t0 < 1e-4) continue;
        const mix = (a, b) => [a + (b - a) * t0, a + (b - a) * t1], [yi, yj] = mix(G.h[i] + lift, G.h[j] + lift);
        const oi = (hw + 1.0) * sc[i], oj = (hw + 1.0) * sc[j];
        const [lx0, lx1] = mix(G.x[i] - rx[i] * oi, G.x[j] - rx[j] * oj), [lz0, lz1] = mix(G.z[i] - rz[i] * oi, G.z[j] - rz[j] * oj);
        const [rx0, rx1] = mix(G.x[i] + rx[i] * oi, G.x[j] + rx[j] * oj), [rz0, rz1] = mix(G.z[i] + rz[i] * oi, G.z[j] + rz[j] * oj);
        const [ui, uj] = mix(D0 - UB + G.cum[i], D0 - UB + G.cum[j]), [pi, pj] = mix(TU.pdAt(e, G.off + G.cum[i]), TU.pdAt(e, G.off + G.cum[j])), at1 = (a, b, t) => a + (b - a) * t;
        struct.mat = M.CONCRETE;
        const Q = [[lx0, yi + H, lz0], [rx0, yi + H, rz0], [rx1, yj + H, rz1], [lx1, yj + H, lz1]], near = bores.near(Q, e, (yi + yj) / 2), slab = bores.cut(Q, near);
        for (const [ax, az, bx, bz, right] of [[lx0, lz0, lx1, lz1, false], [rx0, rz0, rx1, rz1, true]]) {
          const m = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / (near.size ? 1 : 3))), next = (t, o) => tubeAt(ax + (bx - ax) * t, az + (bz - az) * t, yi + (yj - yi) * t, e, o); let from = -1;
          const line = (o) => { const s = right ? 1 : -1, [x0, x1] = mix(G.x[i] + rx[i] * o * sc[i] * s, G.x[j] + rx[j] * o * sc[j] * s), [z0, z1] = mix(G.z[i] + rz[i] * o * sc[i] * s, G.z[j] + rz[j] * o * sc[j] * s); return (t) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]; }, kerb = line(hw + 0.14);
          for (let q = 0; q <= m; q++) { const t = (q + 0.5) / m, N = q < m ? next(t) : null, shut = q < m && !N; if (shut && from < 0) from = q;
            if (N) {   // offen zur Nachbarröhre: Schürze über deren tieferer Decke, Sockel unter deren höherem Boden
              const a = q / m, b = (q + 1) / m, ya = yi + (yj - yi) * a, yb = yi + (yj - yi) * b, ym = (ya + yb) / 2, na = next(a, 1.6) || N, nb = next(b, 1.6) || N;
              const part = (y0, y1, y2, y3) => TU.wall(tun, ax + (bx - ax) * a, az + (bz - az) * a, ax + (bx - ax) * b, az + (bz - az) * b, y0, y1, y2, y3, ya, yb, at1(ui, uj, a), at1(ui, uj, b), HU, at1(pi, pj, a), at1(pi, pj, b), code, right);
              if (ym + H - N[0] > 0.06) part(Math.min(ya + H, na[0] - 0.12), ya + H, Math.min(yb + H, nb[0] - 0.12), yb + H);
              if (N[1] - ym > 0.06) part(ya - 0.4, Math.max(ya, na[1] - 0.05), yb - 0.4, Math.max(yb, nb[1] - 0.05));
            }
            if (!shut && from >= 0) { const a = from / m, b = q / m, ya = yi + (yj - yi) * a, yb = yi + (yj - yi) * b; const ua = at1(ui, uj, a), ub = at1(ui, uj, b), pa = at1(pi, pj, a), pb = at1(pi, pj, b); TU.wall(tun, ax + (bx - ax) * a, az + (bz - az) * a, ax + (bx - ax) * b, az + (bz - az) * b, ya - 0.4, ya + H, yb - 0.4, yb + H, ya, yb, ua, ub, HU, pa, pb, code, right);
              // Notgehweg am Fuß der Wand
              const [k0, k1] = kerb(a), [k2, k3] = kerb(b), U = 0.08; TU.path(tun, [[k0, ya + U, k1], [ax + (bx - ax) * a, ya + U, az + (bz - az) * a], [ax + (bx - ax) * b, yb + U, az + (bz - az) * b], [k2, yb + U, k3]], [ua, ua, ub, ub], [0, 0.86, 0.86, 0], pa, pb, code);
              TU.path(tun, [[k0, ya - 0.12, k1], [k0, ya + U, k1], [k2, yb + U, k3], [k2, yb - 0.12, k3]], [ua, ua, ub, ub], [0, 0, 0, 0], pa, pb, code); from = -1; } }
        }
        if (near.size) for (const s of [-1, 1]) {   // Trennwand zur Nachbarröhre
          const K = Math.max(1, Math.ceil(sl * (t1 - t0) / 4)), N = []; for (let q = 0; q <= K; q++) { const t = t0 + (t1 - t0) * q / K, x = G.x[i] + (G.x[j] - G.x[i]) * t, z = G.z[i] + (G.z[j] - G.z[i]) * t, y = G.h[i] + (G.h[j] - G.h[i]) * t, k = at1(sc[i], sc[j], t), px = at1(rx[i], rx[j], t) * s * k, pz = at1(rz[i], rz[j], t) * s * k, g = midWall(x + px * (hw + 1), z + pz * (hw + 1), y, e, px / k, pz / k, (G.x[j] - G.x[i]) / sl, (G.z[j] - G.z[i]) / sl); N.push({ g, x: x + px * (hw + (g - 9) / 2), z: z + pz * (hw + (g - 9) / 2), y: y + lift, px, pz, u: D0 - UB + G.cum[i] + sl * t, pd: TU.pdAt(e, G.off + G.cum[i] + sl * t) }); }
          { const G0 = N.map(c => c.g); N.forEach((c, q) => { if (c.g === 0) { const h = Math.max(q ? G0[q - 1] : 0, q < K ? G0[q + 1] : 0); if (h > 0) { c.g = h; c.x += c.px * h / 2; c.z += c.pz * h / 2; } } else if (c.g < 0) c.g = 0; }); }   // am Wechsel der bauenden Kante ein Stück überlappen
          for (let q = 0; q < K; q++) {
            const a = N[q], b = N[q + 1]; if (!a.g || !b.g) continue; const f = 0.14; mids.push(a.x, a.z, b.x, b.z, (a.y + b.y) / 2); for (const o of [-f, f]) TU.wall(tun, a.x + a.px * o, a.z + a.pz * o, b.x + b.px * o, b.z + b.pz * o, a.y - 0.9, a.y + H, b.y - 0.9, b.y + H, a.y, b.y, a.u, b.u, HU, a.pd, b.pd, code, (o > 0) !== (s > 0));
            for (const [c, on, d] of [[a, q ? !N[q - 1].g : i === 0 || !e._mid || e._mid[s + 1] !== i, -1], [b, q + 1 === K || !N[q + 2].g, 1]]) if (on) { const nx = (b.x - a.x) * d, nz = (b.z - a.z) * d, l = Math.hypot(nx, nz) || 1; TU.solid(tun, [[c.x - c.px * f, c.y - 0.3, c.z - c.pz * f], [c.x + c.px * f, c.y - 0.3, c.z + c.pz * f], [c.x + c.px * f, c.y + H, c.z + c.pz * f], [c.x - c.px * f, c.y + H, c.z - c.pz * f]], [nx / l, 0, nz / l], [0.62, 0.56, 0.3], c.pd); }
            if (q + 1 === K) (e._mid || (e._mid = [0, 0, 0]))[s + 1] = j;
          }
        }
        // Decke (nach unten zeigend) + Abdeckung nach oben (Portalbereich)
        const plate = (dy, ny, col, L = slab) => { for (const P of L) { const v = P.map(p => struct.v(p[0], p[1] + dy, p[2], 0, ny, 0, 0, 0, ...col)); for (let q = 1; q + 1 < v.length; q++) struct.i.push(v[0], v[q], v[q + 1]); } };
        { const ex = (G.x[j] - G.x[i]) / sl, ez = (G.z[j] - G.z[i]) / sl; for (const L of slab) TU.ceiling(tun, L, (x, z) => [D0 - UB + G.cum[i] + (x - G.x[i]) * ex + (z - G.z[i]) * ez, (z - G.z[i]) * ex - (x - G.x[i]) * ez], row, pi, pj, code, [ui, uj]); }
        struct.mat = M.ASPHALT; plate(-0.1, 1, COL_TUNNEL_BED, bores.cut(Q.map(p => [p[0], p[1] - H, p[2]]), new Set([...near].filter(B => B.y < (yi + yj) / 2 - 0.25)))); struct.mat = M.CONCRETE;   // Boden bis an die Wände
        // flach überdeckt: Betondach auf der Röhre (sichtbar, wo das Gelände über der Röhre ausgeschnitten ist)
        if (terrainFn && Math.min(terrainFn(G.x[i], G.z[i]) - G.h[i], terrainFn(G.x[j], G.z[j]) - G.h[j]) < H + 0.8 + 3) plate(0.02, 1, COL_TUNNEL_ROOF);
      }
      const shut = (x, z, y) => !tubeAt(x, z, y, e), deck = (x, z, y) => { const N = tubeAt(x, z, y, e, 1); return !N || N[0] <= y + H + 0.1; };
      TU.furnish({ buf: tun, lights, signs: tsigns, e, G, D0, H, lift, from: sA, to: LT - sB, shut, low: deck, lht });
    } else if (pr.cls === 'motorway' || (pr.cls === 'trunk' && pr.oneway)) {
      // Leitplanken
      for (const side of [-1, 1]) {
        if (pr.ramp && side < 0 && pr.oneway) continue;
        let acc = 0;
        for (let i = 0; i < n - 1; i++) {
          const j = i + 1;
          const oi = (hw + 0.45 + Xi(i, side)) * sc[i] * side, oj = (hw + 0.45 + Xi(j, side)) * sc[j] * side;
          const x0 = G.x[i] + rx[i] * oi, z0 = G.z[i] + rz[i] * oi, x1 = G.x[j] + rx[j] * oj, z1 = G.z[j] + rz[j] * oj;
          const yi = G.h[i] + lift, yj = G.h[j] + lift;
          if (sideOpen(e, G, V, i, side, hw + 0.45 + Xi(i, side)) || sideOpen(e, G, V, j, side, hw + 0.45 + Xi(j, side))) { acc = (acc + Math.hypot(x1 - x0, z1 - z0)) % 4; continue; }
          // Schutzplanke (zweiteiliges Profil für Licht/Schatten) + Pfosten alle 4 m
          struct.mat = M.METAL;
          for (let q = 0; q < 4; q++) {   // doppelt gewelltes Profil, zur Fahrbahn gewölbt
            const [o0, h0] = PLANKE[q], [o1, h1] = PLANKE[q + 1], l = Math.hypot(o1 - o0, h1 - h0), N = (h1 - h0) / l, ny = -(o1 - o0) / l, P = (i, o, x, z, y) => struct.v(x - rx[i] * side * o, y, z - rz[i] * side * o, -rx[i] * side * N, ny, -rz[i] * side * N, 0, 0, ...COL_RAIL), w = P(i, o0, x0, z0, yi + h0); P(j, o0, x1, z1, yj + h0); P(j, o1, x1, z1, yj + h1); P(i, o1, x0, z0, yi + h1); struct.i.push(w, w + 1, w + 2, w, w + 2, w + 3);
          }
          const seg = Math.hypot(x1 - x0, z1 - z0);
          for (let d = (4 - acc) % 4; d < seg; d += 4) {
            const t = seg > 0 ? d / seg : 0;
            const px = x0 + (x1 - x0) * t + rx[i] * side * 0.12, pz = z0 + (z1 - z0) * t + rz[i] * side * 0.12;
            const py = yi + (yj - yi) * t;
            const fx = (x1 - x0) / (seg || 1) * 0.07, fz = (z1 - z0) / (seg || 1) * 0.07;
            struct.wall(px - fx, pz - fz, px + fx, pz + fz, py - 0.3, py + 0.72, py - 0.3, py + 0.72, COL_POST, 0, 0, 0, side > 0);
            struct.wall(px - rx[i] * 0.07, pz - rz[i] * 0.07, px + rx[i] * 0.07, pz + rz[i] * 0.07, py - 0.3, py + 0.72, py - 0.3, py + 0.72, COL_POST, 0, 0, 0, false);
          }
          acc = (acc + seg) % 4;
        }
      }
    }

    // Straßenlaternen (innerorts)
    if (!e.brunnel && !e.walk && urbanFactor > 0.38 && pr.rank >= 4 && pr.rank <= 7 && lamps.length < 9600) {
      let acc = rnd() * 30;
      let sideToggle = 1;
      for (let i = 1; i < n; i++) {
        acc += Math.hypot(G.x[i] - G.x[i - 1], G.z[i] - G.z[i - 1]);
        if (acc < 34) continue;
        acc = 0;
        const side = pr.rank >= 6 ? sideToggle : (lht ? -1 : 1);
        sideToggle = -sideToggle;
        const off = (hw + 1.2) * side;
        lamps.push(G.x[i] + rx[i] * off, G.h[i] + lift, G.z[i] + rz[i] * off, Math.atan2(-rx[i] * side, -rz[i] * side));
      }
    }
  }
  // Gehwege: zuerst an den Einschnitten, denn die oberen Gehwege enden vor deren Stützmauern
  const low = new Set(sunk); for (const pass of [true, false]) for (const [e, Gl, V] of later) if (low.has(e) === pass) buildSides(pave, e, Gl, V, sides);
  if (!bare) buildGores(edges, { pave, marks, wide, plots, rail, hAt: hAt || terrainFn, add: (Q) => { sides.front.add(Q); verge.quads.push(...Q); }, end: (a, b, nx, nz) => verge.tip(a, b, nx, nz) });
  // Pfeiler, Widerlager und Tragwerke der Brücken (je Kette einmal, nur Bauteile mit Anker in dieser Kachel)
  if (bridgeRanges.size && ctx) pairTwins([...bridgeRanges.keys()], ctx.k);   // Kettenkoordinaten (Kacheleinheiten) → Meter
  if (bridgeRanges.size) {
    const Q = verge.quads, D = ctx.E * ctx.k, idx = Q.length ? cellIndex(D, 10, Q.length / 12, (i, b) => { const o = i * 12; b[0] = Math.min(Q[o], Q[o + 3], Q[o + 6], Q[o + 9]); b[2] = Math.max(Q[o], Q[o + 3], Q[o + 6], Q[o + 9]); b[1] = Math.min(Q[o + 2], Q[o + 5], Q[o + 8], Q[o + 11]); b[3] = Math.max(Q[o + 2], Q[o + 5], Q[o + 8], Q[o + 11]); }) : null;
    const bank = (x, z, y) => (idx ? quadHeight(idx, Q, x, z, y) ?? -Infinity : -Infinity);   // Böschungen der Rampen
    for (const [c, r] of bridgeRanges) bridgeStructures(struct, c, r.ranges, { ...ctx, wide, tubes, hAt, bank }, r.lift);
  }
  // Kreuzungsflächen, Linien an den Zufahrten, Gehwegecken
  const jout = [];
  for (const J of junctions) {
    for (const q of J.ends) { q.cut = q.atStart ? q.e.cutA : q.e.cutB; q.G = q.e.Gl; }
    if (!bare && J.ends.every(q => q.e.brunnel === 'tunnel')) forkHall(J, struct, tun, terrainFn, inTube);
    if (J.ends.every(q => q.e.brunnel === 'tunnel')) road.mat = marks.mat = TU.level(Math.min(...J.ends.map(q => TU.pdAt(q.e, q.atStart ? 0 : 1e9))));
    const r = buildJunctionMeshes(J, road, marks, pave, { lht, walks, occ, rim: sides.rim, wear: (x, z) => wear(wx0 + x, wz0 + z), surfOf: (p) => surfaceOf(p, J.urban) }); road.mat = marks.mat = 0;
    if (bare) continue;
    // je Kreuzung: Mitte x, z, Höhe, Umkreis, Kante, Zahl der Randpunkte, dann die Randpunkte (x, y, z)
    // Böschung an den Ecken der Kreuzung (ohne Gehweg)
    if (r) for (const cb of r.curbs) {
      if (cb.a.e.brunnel || cb.b.e.brunnel) continue;
      const P = cb.pts.map((p, i, A) => { const a = A[Math.max(0, i - 1)], b = A[Math.min(A.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; let nx = (b[2] - a[2]) / l, nz = -(b[0] - a[0]) / l; if (nx * (p[0] - r.x) + nz * (p[2] - r.z) < 0) { nx = -nx; nz = -nz; } return { x: p[0], y: p[1], z: p[2], nx, nz }; });
      verge.run(P, (x, z, y) => occ.occupied(x, z, y, cb.a.e, null, 1.2, 0.15, true));
    }
    if (r) forkDeck(struct, r, J, hAt || terrainFn);
    if (r) { jout.push(r.x, r.z, r.h, r.r, edges.indexOf(r.e), r.ring.length); for (const p of r.ring) jout.push(p[0], p[1], p[2]); }
  }
  verge.close(ctx ? ctx.E * ctx.k : 0);
  for (const e of edges) { e.Gl = null; e.cutA = e.cutB = null; }
  return { road, marks, struct, tun, tsigns, mids: new Float32Array(mids), soil: verge.soil, banks: verge.quads, skin: verge.skin, pave, lights, lamps, streetTrees, parked, walks, occ, wide, tubes, paved: sides.paved, borders: sides.borders, front: sides.front, junctions: new Float32Array(jout), nodes: junctions };
}

// Kanten-Daten für den Hauptthread (Verkehr, Fahrphysik)
export function packEdges(edges) {
  const out = [];
  for (const e of edges) {
    const n = e.x.length;
    const pts = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pts[i * 3] = e.x[i]; pts[i * 3 + 1] = e.h[i] + (e.lift || 0.1); pts[i * 3 + 2] = e.z[i]; }
    const p = e.prof;
    out.push({
      pts, keyA: e.keyA, keyB: e.keyB, clipA: e.clipA, clipB: e.clipB,
      cls: p.cls, rank: p.rank, oneway: p.oneway, ramp: p.ramp, lanes: p.lanes, laneW: p.laneW, groupOff: p.groupOff,
      width: p.width, speed: p.speed, lim: e.lim, traffic: p.traffic, slot: p.slot, brunnel: e.brunnel, urban: e.urb || 0, sw: e.sw || null, swk: e.swk || null, bays: e.bays || null, xl: e.xl || null, xr: e.xr || null, tro: e.tro || null,
      stopA: e.stopA || e.trimA || 0, stopB: e.stopB || e.trimB || 0, ctlA: e.ctlA || 0, ctlB: e.ctlB || 0, postA: e.postA, postB: e.postB,   // Haltelinie vor dem Knoten (m), Regelung, Ampelmast [x, y, z, Fahrtrichtung, zur Seite, Abstand von der Achse, ±1 übliche/andere Seite]; 0: kein Platz
      bt: e.info && e.info.chain && e.info.chain.style ? e.info.chain.style.type : '',
    });
  }
  return out;
}
