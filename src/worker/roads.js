// Straßen einer Kachel: Fahrbahnen, Markierungen, Kreuzungen, Bauwerke, Leitplanken, Gehwege, Laternen (Netz und Höhen: net.js)
import { SURF_COUNT, SURF_PERIOD, surfaceOf, markLines, drawMarkings, sampleAt } from './roadlayout.js';
import { analyzeJunctions, trimmedAxis, axisVectors, buildJunctionMeshes, mergeOverlap } from './junctions.js';
import { bridgeDeck, bridgeStructures, tunnelPortal, chainAt, pairTwins } from './bridges.js';
import { profileAt } from './brunnel.js';
import { MeshBuf } from './meshbuf.js';
import { RoadIndex } from './overlap.js';
import { M } from '../shared/surf.js';
import { hash32 } from '../shared/geo.js';
import { walkSpec, buildSides, Walks, Front } from './walks.js';

const COL_CONCRETE = [0.72, 0.71, 0.68];
const COL_RAIL = [0.76, 0.78, 0.8];
const COL_RAIL_DARK = [0.58, 0.6, 0.62];
const COL_POST = [0.5, 0.52, 0.54];
const COL_SHOULDER = [0.45, 0.52, 0.31];
const COL_TUNNEL_WALL = [0.86, 0.85, 0.81];
const COL_TUNNEL_CEIL = [0.42, 0.42, 0.43];
const COL_TUNNEL_ROOF = [0.64, 0.64, 0.62];

// Alter des Belags: weiche, großräumige Helligkeitsschwankung (Welt-Koordinaten, ohne Sprünge an Kanten und Kacheln)
export function wear(x, z) {
  const n = (sx, sz, o) => { const ix = Math.floor(sx), iz = Math.floor(sz), fx = sx - ix, fz = sz - iz, a = fx * fx * (3 - 2 * fx), b = fz * fz * (3 - 2 * fz), h = (i, j) => hash32(ix + i, iz + j, o); return (h(0, 0) * (1 - a) + h(1, 0) * a) * (1 - b) + (h(0, 1) * (1 - a) + h(1, 1) * a) * b; };
  return 0.76 + 0.24 * (n(x / 310, z / 310, 61) * 0.65 + n(x / 70, z / 70, 62) * 0.35);
}

// Meshes für Fahrbahn, Markierungen, Kreuzungen, Bauwerke, Leitplanken, Lampen
const DEFAULT_STYLE = (pr) => ({ type: 'beam', deckT: 1.6, piers: [], pylons: [], main: null, walk: pr.rank >= 4 && pr.rank <= 7, barrier: pr.cls === 'motorway' || pr.cls === 'trunk' });

// o: { lht, terrainFn, hAt (gezeichnetes Gelände), rnd, marks: { yellowCenter }, tile: { tx, ty, E, k }, plots, R (regionOf), wx0, wz0 (Weltlage der Kachel) }
export function buildRoadMeshes(edges, { lht, terrainFn, hAt, rnd, marks: region = { yellowCenter: false }, tile = null, plots, R, wx0 = 0, wz0 = 0 }) {
  const ctx = tile ? { ...tile, terrainFn } : null;
  const bridgeRanges = new Map();
  const road = new MeshBuf();
  const marks = new MeshBuf();
  const struct = new MeshBuf();
  const pave = new MeshBuf();     // Gehwege, Wege, Plätze, Parkflächen (uv in Metern)
  const lights = new MeshBuf();
  const lamps = [];
  const streetTrees = [];
  const parked = [];              // geparkte Autos: x, y, z, Drehung, Zufallszahl
  const walks = new Walks();      // Wegenetz der Fußgänger
  const half = 0.5 / 2048;
  // Bebauungsdichte und Gehweg je Kante
  for (const e of edges) {
    const n = e.x.length, m = Math.max(1, Math.min(6, n)); let u = 0;
    for (let q = 0; q < m; q++) { const i = Math.round(q * (n - 1) / Math.max(1, m - 1)); u += plots.urbanAt(e.x[i], e.z[i]); }
    e.urb = u / m; e.walk = walkSpec(e.prof, e.urb, e.brunnel, R, Math.round((wx0 + e.x[0]) / 90) * 7 + Math.round((wz0 + e.z[0]) / 90)); e.wEnd = null; e.sw = null; e.bays = null;
  }
  const junctions = analyzeJunctions(edges);
  // Wo eine andere Fahrbahn derselben Ebene anschließt oder sich überdeckt (Auffahrt, Abzweig, Kreuzung), keine Geländer,
  // Schutzwände, Leitplanken, Böschungen oder Gehwege – sonst stehen sie quer über der Fahrbahn
  const occ = new RoadIndex(edges), wide = new RoadIndex(edges, 24, 14);
  const sides = { occ, wide, plots, lht, walks, trees: streetTrees, lamps, parked, hAt: hAt || terrainFn, paved: [], borders: [], front: new Front() };
  const sideOpen = (e, G, V, i, side, off) => {
    const o = off * V.sc[i] * side;
    const j = Math.min(i + 1, G.x.length - 1), i0 = j - 1, ow = e.prof.oneway || 0;
    const dir = ow ? [(G.x[j] - G.x[i0]) * ow, (G.z[j] - G.z[i0]) * ow] : null;
    return occ.occupied(G.x[i] + V.rx[i] * o, G.z[i] + V.rz[i] * o, G.h[i], e, dir);
  };
  for (const e of edges) {
    const pr = e.prof, urbanFactor = e.urb;
    const G = trimmedAxis(e);
    const n = G.x.length;
    const Lg = G.cum[n - 1];
    e.lift = 0.06 + (pr.rank - (pr.ramp ? 3 : 0)) * 0.012;   // Rampen unter der Hauptfahrbahn (wo sie aufeinander liegen)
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
    const Gl = { x: G.x, z: G.z, h: G.h.map((h, i) => h + ly[i]), cum: G.cum, off: G.off };
    e.Gl = Gl;
    const sf = surfaceOf(pr, urbanFactor);
    const u0 = sf / SURF_COUNT + half, u1 = (sf + 1) / SURF_COUNT - half;
    const vOff = rnd() * 4;
    // Fahrbahn
    let prevL = -1, prevR = -1;
    for (let i = 0; i < n; i++) {
      const w = hw * sc[i];
      const y = Gl.h[i];
      const v = vOff + G.cum[i] / SURF_PERIOD;
      const xl = G.x[i] - rx[i] * w, zl = G.z[i] - rz[i] * w, xr = G.x[i] + rx[i] * w, zr = G.z[i] + rz[i] * w;
      const a = wear(wx0 + G.x[i], wz0 + G.z[i]);
      const L = road.v(xl, y, zl, 0, 1, 0, u0, v, a, a, a);
      const Q = road.v(xr, y, zr, 0, 1, 0, u1, v, a, a, a);
      if (i > 0) road.i.push(prevL, prevR, L, prevR, Q, L);
      prevL = L; prevR = Q;
      if (i === 0) e.cutA = { L: [xl, y, zl], R: [xr, y, zr] };
      if (i === n - 1) e.cutB = { L: [xl, y, zl], R: [xr, y, zr] };
    }
    // Markierungen (Strichtakt an der Wegdistanz ausgerichtet)
    const lines = markLines(pr, lht, urbanFactor, region);
    if (lines.length) {
      const skipA = e.mergeA ? mergeOverlap(G, true, e.mergeA, (e.mergeA.prof.width + pr.width) / 2 - 0.3) : 0;
      const skipB = e.mergeB ? mergeOverlap(G, false, e.mergeB, (e.mergeB.prof.width + pr.width) / 2 - 0.3) : 0;
      drawMarkings(marks, Gl, V, lines, 0.02, { a: !!e.jA, b: !!e.jB, skipA, skipB }, (e.d ? e.d[0] : 0) + G.off);
    }

    // Böschung/Bankett: Fahrbahnränder bis ins Gelände ziehen (keine schwebenden Straßen)
    if (!e.brunnel) {
      for (let i = 0; i < n - 1; i++) {
        const j = i + 1;
        const yi = Gl.h[i], yj = Gl.h[j];
        for (const side of [-1, 1]) {
          const ii = (hw + 0.02) * sc[i] * side, ij = (hw + 0.02) * sc[j] * side;
          const oi = (hw + 2.5) * sc[i] * side, oj = (hw + 2.5) * sc[j] * side;
          const xi0 = G.x[i] + rx[i] * ii, zi0 = G.z[i] + rz[i] * ii, xi1 = G.x[j] + rx[j] * ij, zi1 = G.z[j] + rz[j] * ij;
          const xo0 = G.x[i] + rx[i] * oi, zo0 = G.z[i] + rz[i] * oi, xo1 = G.x[j] + rx[j] * oj, zo1 = G.z[j] + rz[j] * oj;
          const ti = terrainFn(xo0, zo0), tj = terrainFn(xo1, zo1);
          const di = yi - ti, dj = yj - tj;
          if (di < 0.25 && dj < 0.25) continue;
          if (sideOpen(e, G, V, i, side, hw + 0.5) || sideOpen(e, G, V, j, side, hw + 0.5)) continue;
          if (di > 2.2 || dj > 2.2) {
            // hoch über dem Gelände (Rampe/Überführung): senkrechte Stützwand statt schräger Fläche
            const ci = terrainFn(xi0, zi0), cj = terrainFn(xi1, zi1);
            struct.mat = M.CONCRETE;
            struct.wall(xi0, zi0, xi1, zi1, Math.min(ci, yi) - 1, yi - 0.02, Math.min(cj, yj) - 1, yj - 0.02, COL_CONCRETE, 0, 0, 0, side < 0);
            continue;
          }
          const bi = Math.min(yi - 0.05, ti - 0.3), bj = Math.min(yj - 0.05, tj - 0.3);
          struct.mat = M.GRASS;
          const A = struct.v(xi0, yi - 0.01, zi0, 0, 1, 0, 0, 0, ...COL_SHOULDER), B = struct.v(xi1, yj - 0.01, zi1, 0, 1, 0, 0, 0, ...COL_SHOULDER);
          const C = struct.v(xo1, bj, zo1, 0, 1, 0, 0, 0, ...COL_SHOULDER), D = struct.v(xo0, bi, zo0, 0, 1, 0, 0, 0, ...COL_SHOULDER);
          struct.i.push(A, B, C, A, C, D, A, C, B, A, D, C);
        }
      }
    }

    // Gehwege, Radwege, Parkstreifen, Mittelstreifen, Straßenbäume und Laternen (enden an der Kreuzungsausrundung)
    if (!e.brunnel && Lg > 2) buildSides(pave, e, Gl, V, sides);

    if (e.brunnel === 'bridge') {
      // Überbau, Geländer, Schutzwände (Pfeiler und Tragwerke je Kette nach der Schleife)
      const c = e.info && e.info.chain;
      const st = (c && c.style) || DEFAULT_STYLE(pr);
      bridgeDeck(struct, Gl, V, pr, st, null, (i, side) => sideOpen(e, G, V, i, side, hw + 0.8));
      if (c && c.style && e.cd) {
        let r = bridgeRanges.get(c);
        if (!r) bridgeRanges.set(c, r = { ranges: [], lift });
        const a = e.cd[0], b = e.cd[e.cd.length - 1];
        r.ranges.push([Math.min(a, b), Math.max(a, b) + (Math.max(a, b) >= c.L - 0.01 ? 0.02 : 0)]);
      }
    } else if (e.brunnel === 'tunnel') {
      const H = 5.6;
      const c = e.info && e.info.chain;
      if (c && e.cd) {
        const a = Math.min(e.cd[0], e.cd[e.cd.length - 1]), b = Math.max(e.cd[0], e.cd[e.cd.length - 1]);
        for (const [d, isPortal, dir] of [[0, c.portalA, 1], [c.L, c.portalB, -1]]) {
          if (!isPortal || d < a - 0.5 || d > b + 0.5 || c.L < 40) continue;
          const p = chainAt(c, Math.min(Math.max(d, 0.01), c.L - 0.01), ctx);
          tunnelPortal(struct, p, p.dx * dir, p.dz * dir, profileAt(c, d) + lift, hw, H);
        }
      }
      for (let i = 0; i < n - 1; i++) {
        const j = i + 1;
        const yi = G.h[i] + lift, yj = G.h[j] + lift;
        const oi = (hw + 1.0) * sc[i], oj = (hw + 1.0) * sc[j];
        const lx0 = G.x[i] - rx[i] * oi, lz0 = G.z[i] - rz[i] * oi, lx1 = G.x[j] - rx[j] * oj, lz1 = G.z[j] - rz[j] * oj;
        const rx0 = G.x[i] + rx[i] * oi, rz0 = G.z[i] + rz[i] * oi, rx1 = G.x[j] + rx[j] * oj, rz1 = G.z[j] + rz[j] * oj;
        struct.mat = M.CONCRETE;
        struct.wall(lx0, lz0, lx1, lz1, yi - 0.4, yi + H, yj - 0.4, yj + H, COL_TUNNEL_WALL, 0, 0, 0, false);
        struct.wall(rx0, rz0, rx1, rz1, yi - 0.4, yi + H, yj - 0.4, yj + H, COL_TUNNEL_WALL, 0, 0, 0, true);
        // Decke (nach unten zeigend) + Abdeckung nach oben (Portalbereich)
        const a = struct.v(lx0, yi + H, lz0, 0, -1, 0, 0, 0, ...COL_TUNNEL_CEIL), b = struct.v(rx0, yi + H, rz0, 0, -1, 0, 0, 0, ...COL_TUNNEL_CEIL);
        const c = struct.v(rx1, yj + H, rz1, 0, -1, 0, 0, 0, ...COL_TUNNEL_CEIL), d = struct.v(lx1, yj + H, lz1, 0, -1, 0, 0, 0, ...COL_TUNNEL_CEIL);
        struct.i.push(a, b, c, a, c, d);
        // flach überdeckt: Betondach auf der Röhre (sichtbar, wo das Gelände über der Röhre ausgeschnitten ist)
        if (terrainFn && Math.min(terrainFn(G.x[i], G.z[i]) - G.h[i], terrainFn(G.x[j], G.z[j]) - G.h[j]) < 5.6 + 0.8 + 3) {
          const ta = struct.v(lx0, yi + H + 0.02, lz0, 0, 1, 0, 0, 0, ...COL_TUNNEL_ROOF), tb = struct.v(rx0, yi + H + 0.02, rz0, 0, 1, 0, 0, 0, ...COL_TUNNEL_ROOF);
          const tc = struct.v(rx1, yj + H + 0.02, rz1, 0, 1, 0, 0, 0, ...COL_TUNNEL_ROOF), td = struct.v(lx1, yj + H + 0.02, lz1, 0, 1, 0, 0, 0, ...COL_TUNNEL_ROOF);
          struct.i.push(ta, tb, tc, ta, tc, td);
        }
        // Lichtband
        const lo = 0.25;
        const la = lights.v(G.x[i] - rx[i] * lo - rx[i] * hw * 0.5, yi + H - 0.05, G.z[i] - rz[i] * lo - rz[i] * hw * 0.5, 0, -1, 0, 0, 0, 1, 0.93, 0.75);
        const lb = lights.v(G.x[i] + rx[i] * lo - rx[i] * hw * 0.5, yi + H - 0.05, G.z[i] + rz[i] * lo - rz[i] * hw * 0.5, 0, -1, 0, 0, 0, 1, 0.93, 0.75);
        const lc = lights.v(G.x[j] + rx[j] * lo - rx[j] * hw * 0.5, yj + H - 0.05, G.z[j] + rz[j] * lo - rz[j] * hw * 0.5, 0, -1, 0, 0, 0, 1, 0.93, 0.75);
        const ld = lights.v(G.x[j] - rx[j] * lo - rx[j] * hw * 0.5, yj + H - 0.05, G.z[j] - rz[j] * lo - rz[j] * hw * 0.5, 0, -1, 0, 0, 0, 1, 0.93, 0.75);
        lights.i.push(la, lb, lc, la, lc, ld);
      }
    } else if (pr.cls === 'motorway' || (pr.cls === 'trunk' && pr.oneway)) {
      // Leitplanken
      for (const side of [-1, 1]) {
        if (pr.ramp && side < 0 && pr.oneway) continue;
        let acc = 0;
        for (let i = 0; i < n - 1; i++) {
          const j = i + 1;
          const oi = (hw + 0.45) * sc[i] * side, oj = (hw + 0.45) * sc[j] * side;
          const x0 = G.x[i] + rx[i] * oi, z0 = G.z[i] + rz[i] * oi, x1 = G.x[j] + rx[j] * oj, z1 = G.z[j] + rz[j] * oj;
          const yi = G.h[i] + lift, yj = G.h[j] + lift;
          if (sideOpen(e, G, V, i, side, hw + 0.45) || sideOpen(e, G, V, j, side, hw + 0.45)) { acc = (acc + Math.hypot(x1 - x0, z1 - z0)) % 4; continue; }
          // Schutzplanke (zweiteiliges Profil für Licht/Schatten) + Pfosten alle 4 m
          struct.mat = M.METAL;
          struct.wall(x0, z0, x1, z1, yi + 0.6, yi + 0.76, yj + 0.6, yj + 0.76, COL_RAIL, 0, 0, 0, side > 0);
          struct.wall(x0, z0, x1, z1, yi + 0.46, yi + 0.6, yj + 0.46, yj + 0.6, COL_RAIL_DARK, 0, 0, 0, side > 0);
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
  // Pfeiler, Widerlager und Tragwerke der Brücken (je Kette einmal, nur Bauteile mit Anker in dieser Kachel)
  if (bridgeRanges.size && ctx) pairTwins([...bridgeRanges.keys()], ctx.k);   // Kettenkoordinaten (Kacheleinheiten) → Meter
  for (const [c, r] of bridgeRanges) bridgeStructures(struct, c, r.ranges, ctx, r.lift);
  // Kreuzungsflächen, Linien an den Zufahrten, Gehwegecken
  const jout = [];
  for (const J of junctions) {
    for (const q of J.ends) { q.cut = q.atStart ? q.e.cutA : q.e.cutB; q.G = q.e.Gl; }
    const r = buildJunctionMeshes(J, road, marks, pave, { lht, walks, occ, wear: (x, z) => wear(wx0 + x, wz0 + z), surfOf: (p) => surfaceOf(p, J.urban) });
    // je Kreuzung: Mitte x, z, Höhe, Umkreis, Kante, Zahl der Randpunkte, dann die Randpunkte (x, y, z)
    if (r) { jout.push(r.x, r.z, r.h, r.r, edges.indexOf(r.e), r.ring.length); for (const p of r.ring) jout.push(p[0], p[1], p[2]); }
  }
  for (const e of edges) { e.Gl = null; e.cutA = e.cutB = null; }
  return { road, marks, struct, pave, lights, lamps, streetTrees, parked, walks, occ, wide, paved: sides.paved, borders: sides.borders, front: sides.front, junctions: new Float32Array(jout) };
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
      width: p.width, speed: p.speed, traffic: p.traffic, slot: p.slot, brunnel: e.brunnel, urban: e.urb || 0, sw: e.sw || null, bays: e.bays || null,
      stopA: e.stopA || e.trimA || 0, stopB: e.stopB || e.trimB || 0, ctlA: e.ctlA || 0, ctlB: e.ctlB || 0,   // Haltelinie vor dem Knoten (m), Regelung
      bt: e.info && e.info.chain && e.info.chain.style ? e.info.chain.style.type : '',
    });
  }
  return out;
}
