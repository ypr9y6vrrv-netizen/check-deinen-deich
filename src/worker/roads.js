// Straßennetz einer Kachel: Zuschneiden, Knoten, Kanten, Höhen (inkl. Brücken/Tunnel/Rampen) und Meshes
import { TILE_M } from '../shared/geo.js';
import { SLOT, SLOT_COUNT, ROAD_TEX_PERIOD } from '../shared/roadclasses.js';
import { demHeight } from './dem.js';
import { profileAt, chainDistance } from './brunnel.js';
import { MeshBuf } from './meshbuf.js';

const MAX_SEG = 8; // m

// Liang-Barsky-Zuschnitt einer Polylinie auf [0,E]², mit mitgeführter Distanz
function clipPolyline(part, dist, E) {
  const out = [];
  let cur = null;
  for (let i = 0; i + 3 < part.length; i += 2) {
    const ax = part[i], ay = part[i + 1], bx = part[i + 2], by = part[i + 3];
    const da = dist[i / 2], db = dist[i / 2 + 1];
    const dx = bx - ax, dy = by - ay;
    let t0 = 0, t1 = 1;
    const p = [-dx, dx, -dy, dy], q = [ax, E - ax, ay, E - ay];
    let ok = true;
    for (let k = 0; k < 4; k++) {
      if (p[k] === 0) { if (q[k] < 0) { ok = false; break; } }
      else {
        const r = q[k] / p[k];
        if (p[k] < 0) { if (r > t1) { ok = false; break; } if (r > t0) t0 = r; }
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

function segIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
  const rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy;
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((cx - ax) * sy - (cy - ay) * sx) / den;
  const u = ((cx - ax) * ry - (cy - ay) * rx) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { t, u };
}

export function buildRoads(T, tx, ty, s, brun, lht, urban) {
  const E = T.extent;
  const k = TILE_M / E * s;        // lokale Meter pro Kacheleinheit
  const mPU = TILE_M / E;          // Mercator-Meter pro Einheit
  const mx0 = tx * TILE_M, my0 = ty * TILE_M;
  const terrainAt = (u, v) => demHeight(mx0 + u * mPU, my0 + v * mPU);

  // 1) Zuschneiden
  const pieces = [];
  const partInfo = new Map();
  for (let ri = 0; ri < T.roads.length; ri++) {
    const r = T.roads[ri];
    if (!r.prof) continue;
    for (let pi = 0; pi < r.parts.length; pi++) {
      const part = r.parts[pi];
      const n = part.length / 2;
      if (n < 2) continue;
      const dist = new Float64Array(n);
      for (let i = 1; i < n; i++) dist[i] = dist[i - 1] + Math.hypot(part[i * 2] - part[i * 2 - 2], part[i * 2 + 1] - part[i * 2 - 1]) * k;
      // Brücken/Tunnel: Lage des Teilstücks in seiner Kette
      if (r.brunnel) {
        const chain = brun.map.get(ri + ':' + pi);
        if (chain) {
          const a = chainDistance(chain, tx * E + part[0], ty * E + part[1]).d;
          const b = chainDistance(chain, tx * E + part[part.length - 2], ty * E + part[part.length - 1]).d;
          const len = dist[n - 1] || 1;
          partInfo.set(ri + ':' + pi, { chain, off: a, scale: (b - a) / len });
        }
      }
      for (const c of clipPolyline(part, dist, E)) pieces.push({ ri, pi, r, ...c });
    }
  }

  // 2) Knoten bestimmen
  const keyOf = (u, v) => Math.round((tx * E + u) * 8) + ',' + Math.round((ty * E + v) * 8);
  const count = new Map();
  for (const p of pieces) {
    p.keys = new Array(p.u.length);
    for (let i = 0; i < p.u.length; i++) {
      const kk = keyOf(p.u[i], p.v[i]);
      p.keys[i] = kk;
      const end = i === 0 || i === p.u.length - 1;
      count.set(kk, (count.get(kk) || 0) + (end ? 2 : 1));
    }
  }

  // 3) In Kanten zerlegen + unterteilen
  const edges = [];
  for (const p of pieces) {
    let start = 0;
    const n = p.u.length;
    for (let i = 1; i < n; i++) {
      if (i === n - 1 || count.get(p.keys[i]) >= 2) {
        const pts = { x: [], z: [], d: [] };
        for (let j = start; j <= i; j++) {
          const x = p.u[j] * k, z = p.v[j] * k;
          if (j > start) {
            const px = pts.x[pts.x.length - 1], pz = pts.z[pts.z.length - 1], pd = pts.d[pts.d.length - 1];
            const L = Math.hypot(x - px, z - pz);
            if (L < 0.05) continue;
            const nsub = Math.ceil(L / MAX_SEG);
            for (let q = 1; q < nsub; q++) { const t = q / nsub; pts.x.push(px + (x - px) * t); pts.z.push(pz + (z - pz) * t); pts.d.push(pd + (p.d[j] - pd) * t); }
          }
          pts.x.push(x); pts.z.push(z); pts.d.push(p.d[j]);
        }
        if (pts.x.length >= 2) {
          edges.push({ ri: p.ri, pi: p.pi, prof: p.r.prof, brunnel: p.r.brunnel, props: p.r.props, keyA: p.keys[start], keyB: p.keys[i], clipA: p.clip[start], clipB: p.clip[i], ...pts });
        }
        start = i;
      }
    }
  }

  // 4) Höhen
  for (const e of edges) {
    const n = e.x.length;
    e.hT = new Float32Array(n);
    e.h = new Float32Array(n);
    for (let i = 0; i < n; i++) e.hT[i] = terrainAt(e.x[i] / k, e.z[i] / k);
    e.info = e.brunnel ? partInfo.get(e.ri + ':' + e.pi) : null;
    e.cd = null;
    if (e.info) { e.cd = new Float32Array(n); for (let i = 0; i < n; i++) e.cd[i] = e.info.off + e.info.scale * e.d[i]; }
  }

  // 4a) Brücken-Lichtraum: kurze, lokale Brücken über Straßen/Bahnen anheben
  const railsLocal = [];
  for (const rl of T.rails) for (const part of rl.parts) {
    const xs = [], zs = [];
    for (let i = 0; i < part.length; i += 2) { xs.push(part[i] * k); zs.push(part[i + 1] * k); }
    railsLocal.push({ x: xs, z: zs });
  }
  const raisedChains = new Set();
  for (const e of edges) {
    if (e.brunnel !== 'bridge' || !e.info) continue;
    const c = e.info.chain;
    if (c.L > 320 || !c.portalA || !c.portalB) continue;
    const inTile = (p) => { const u = p[0] - tx * E, v = p[1] - ty * E; return u > 0 && u < E && v > 0 && v < E; };
    if (!inTile(c.chain[0]) || !inTile(c.chain[c.chain.length - 1])) continue;
    const reqs = [];
    for (let i = 0; i < e.x.length - 1; i++) {
      const ax = e.x[i], az = e.z[i], bx = e.x[i + 1], bz = e.z[i + 1];
      for (const o of edges) {
        if (o.brunnel || o === e) continue;
        for (let j = 0; j < o.x.length - 1; j++) {
          const hit = segIntersect(ax, az, bx, bz, o.x[j], o.z[j], o.x[j + 1], o.z[j + 1]);
          if (hit) reqs.push({ d: e.cd[i] + (e.cd[i + 1] - e.cd[i]) * hit.t, h: o.hT[j] + (o.hT[j + 1] - o.hT[j]) * hit.u + 6.0 });
        }
      }
      for (const rl of railsLocal) {
        for (let j = 0; j < rl.x.length - 1; j++) {
          const hit = segIntersect(ax, az, bx, bz, rl.x[j], rl.z[j], rl.x[j + 1], rl.z[j + 1]);
          if (hit) reqs.push({ d: e.cd[i] + (e.cd[i + 1] - e.cd[i]) * hit.t, h: terrainAt((rl.x[j] + (rl.x[j + 1] - rl.x[j]) * hit.u) / k, (rl.z[j] + (rl.z[j + 1] - rl.z[j]) * hit.u) / k) + 7.0 });
        }
      }
    }
    if (!reqs.length) continue;
    if (!c.profRaised) { c.prof = Float32Array.from(c.prof); c.profRaised = true; }
    for (let i = 0; i < c.prof.length; i++) {
      const d = i * c.step;
      for (const q of reqs) c.prof[i] = Math.max(c.prof[i], q.h - 0.045 * Math.abs(d - q.d));
    }
    raisedChains.add(c);
  }

  for (const e of edges) {
    const n = e.x.length;
    for (let i = 0; i < n; i++) e.h[i] = e.cd ? profileAt(e.info.chain, e.cd[i]) : e.hT[i];
  }

  // 4a') Längsprofil glätten: DEM-Knicke (alle ~15–20 m) ergeben sonst Hüpfen und Zittern bei hohem Tempo
  for (const e of edges) {
    if (e.cd) continue;
    const n = e.x.length;
    if (n < 3) continue;
    const d = new Float32Array(n);
    for (let i = 1; i < n; i++) d[i] = d[i - 1] + Math.hypot(e.x[i] - e.x[i - 1], e.z[i] - e.z[i - 1]);
    const L = d[n - 1];
    const W = e.prof.rank >= 8 ? 70 : e.prof.rank >= 6 ? 45 : 30;
    const src = Float32Array.from(e.h);
    let lo = 0, hi = 0;
    for (let i = 0; i < n; i++) {
      while (d[lo] < d[i] - W) lo++;
      while (hi < n - 1 && d[hi + 1] <= d[i] + W) hi++;
      let sw = 0, sh = 0;
      for (let j = lo; j <= hi; j++) { const w = 1 - Math.abs(d[j] - d[i]) / W; if (w > 0) { sw += w; sh += w * src[j]; } }
      const sm = sw > 0 ? sh / sw : src[i];
      // Endpunkte bleiben (Anschluss an Nachbarkanten), dazwischen weich überblenden
      const f = Math.min(1, Math.min(d[i], L - d[i]) / Math.min(W, L / 2 || 1));
      e.h[i] = src[i] + (sm - src[i]) * f;
    }
  }

  // 4b) Rampen: angehobene Brückenenden in die angrenzenden Straßen auslaufen lassen
  const adj = new Map();
  const addAdj = (key, e, atStart) => { let a = adj.get(key); if (!a) adj.set(key, a = []); a.push({ e, atStart }); };
  for (const e of edges) { addAdj(e.keyA, e, true); addAdj(e.keyB, e, false); }
  const nodeH = new Map();
  const queue = [];
  for (const e of edges) {
    if (!e.brunnel) continue;
    const n = e.x.length;
    for (const [key, h, ht] of [[e.keyA, e.h[0], e.hT[0]], [e.keyB, e.h[n - 1], e.hT[n - 1]]]) {
      if (h > ht + 0.3 && (!nodeH.has(key) || nodeH.get(key) < h)) { nodeH.set(key, h); queue.push(key); }
    }
  }
  const G = 0.05;
  let guard = 0;
  while (queue.length && guard++ < 5000) {
    const key = queue.pop();
    const H = nodeH.get(key);
    for (const { e, atStart } of adj.get(key) || []) {
      if (e.brunnel) continue;
      const n = e.x.length;
      let dist = 0;
      for (let q = 0; q < n; q++) {
        const i = atStart ? q : n - 1 - q;
        if (q > 0) { const j = atStart ? i - 1 : i + 1; dist += Math.hypot(e.x[i] - e.x[j], e.z[i] - e.z[j]); }
        const target = H - G * dist;
        if (target <= e.h[i] + 0.01) break;
        e.h[i] = target;
        if (q === n - 1) {
          const other = atStart ? e.keyB : e.keyA;
          if (!nodeH.has(other) || nodeH.get(other) < target - 0.05) { nodeH.set(other, target); queue.push(other); }
        }
      }
    }
  }
  return { edges, k, raisedChains };
}

// Rechts-Vektoren mit Gehrung für eine Kante
function rightVectors(e) {
  const n = e.x.length;
  const rx = new Float32Array(n), rz = new Float32Array(n), sc = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    let tx = e.x[b] - e.x[a], tz = e.z[b] - e.z[a];
    const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    rx[i] = -tz; rz[i] = tx;
    let s = 1;
    if (i > 0 && i < n - 1) {
      let sx = e.x[i] - e.x[i - 1], sz = e.z[i] - e.z[i - 1];
      const sl = Math.hypot(sx, sz) || 1; sx /= sl; sz /= sl;
      const dot = rx[i] * -sz + rz[i] * sx;
      s = 1 / Math.max(0.5, dot);
    }
    sc[i] = s;
  }
  return { rx, rz, sc };
}

const COL_CONCRETE = [0.62, 0.61, 0.58];
const COL_CONCRETE_DARK = [0.45, 0.44, 0.42];
const COL_RAIL = [0.66, 0.68, 0.7];
const COL_RAIL_DARK = [0.46, 0.48, 0.5];
const COL_POST = [0.3, 0.31, 0.32];
const COL_KERB = [0.72, 0.71, 0.68];
const COL_WALK = [0.56, 0.55, 0.53];
const COL_SHOULDER = [0.3, 0.36, 0.24];
const COL_ZEBRA = [0.92, 0.92, 0.9];
const COL_TUNNEL_WALL = [0.78, 0.77, 0.72];
const COL_TUNNEL_CEIL = [0.30, 0.30, 0.31];

// Meshes für Fahrbahn, Bauwerke, Leitplanken, Lampen
export function buildRoadMeshes(edges, lht, urbanFactor, terrainFn, rnd) {
  const road = new MeshBuf();
  const struct = new MeshBuf();
  const lights = new MeshBuf();
  const lamps = [];
  const streetTrees = [];
  const half = 0.5 / 2048;
  for (const e of edges) {
    const pr = e.prof;
    const n = e.x.length;
    const hw = pr.width / 2;
    const { rx, rz, sc } = rightVectors(e);
    const lift = 0.06 + pr.rank * 0.012;
    const mirror = (pr.oneway === -1) !== lht;
    let u0 = pr.slot / SLOT_COUNT + half, u1 = (pr.slot + 1) / SLOT_COUNT - half;
    if (mirror) { const t = u0; u0 = u1; u1 = t; }
    const vOff = rnd() * 4;
    // Fahrbahn
    let cum = 0;
    let prevL = -1, prevR = -1;
    for (let i = 0; i < n; i++) {
      if (i > 0) cum += Math.hypot(e.x[i] - e.x[i - 1], e.z[i] - e.z[i - 1]);
      const w = hw * sc[i];
      const y = e.h[i] + lift;
      const v = vOff + cum / ROAD_TEX_PERIOD;
      const L = road.v(e.x[i] - rx[i] * w, y, e.z[i] - rz[i] * w, 0, 1, 0, u0, v, 1, 1, 1);
      const R = road.v(e.x[i] + rx[i] * w, y, e.z[i] + rz[i] * w, 0, 1, 0, u1, v, 1, 1, 1);
      if (i > 0) road.i.push(prevL, prevR, L, prevR, R, L);
      prevL = L; prevR = R;
    }
    e.lift = lift;

    // Böschung/Bankett: Fahrbahnränder bis ins Gelände ziehen (keine schwebenden Straßen)
    if (!e.brunnel) {
      for (let i = 0; i < n - 1; i++) {
        const j = i + 1;
        const yi = e.h[i] + lift, yj = e.h[j] + lift;
        for (const side of [-1, 1]) {
          const ii = (hw + 0.02) * sc[i] * side, ij = (hw + 0.02) * sc[j] * side;
          const oi = (hw + 2.5) * sc[i] * side, oj = (hw + 2.5) * sc[j] * side;
          const xi0 = e.x[i] + rx[i] * ii, zi0 = e.z[i] + rz[i] * ii, xi1 = e.x[j] + rx[j] * ij, zi1 = e.z[j] + rz[j] * ij;
          const xo0 = e.x[i] + rx[i] * oi, zo0 = e.z[i] + rz[i] * oi, xo1 = e.x[j] + rx[j] * oj, zo1 = e.z[j] + rz[j] * oj;
          const ti = terrainFn(xo0, zo0), tj = terrainFn(xo1, zo1);
          const di = yi - ti, dj = yj - tj;
          if (di < 0.25 && dj < 0.25) continue;
          if (di > 2.2 || dj > 2.2) {
            // hoch über dem Gelände (Rampe/Überführung): senkrechte Stützwand statt schräger Fläche
            const ci = terrainFn(xi0, zi0), cj = terrainFn(xi1, zi1);
            struct.wall(xi0, zi0, xi1, zi1, Math.min(ci, yi) - 1, yi - 0.02, Math.min(cj, yj) - 1, yj - 0.02, COL_CONCRETE, 0, 0, 0, side < 0);
            continue;
          }
          const bi = Math.min(yi - 0.05, ti - 0.3), bj = Math.min(yj - 0.05, tj - 0.3);
          const A = struct.v(xi0, yi - 0.01, zi0, 0, 1, 0, 0, 0, ...COL_SHOULDER), B = struct.v(xi1, yj - 0.01, zi1, 0, 1, 0, 0, 0, ...COL_SHOULDER);
          const C = struct.v(xo1, bj, zo1, 0, 1, 0, 0, 0, ...COL_SHOULDER), D = struct.v(xo0, bi, zo0, 0, 1, 0, 0, 0, ...COL_SHOULDER);
          struct.i.push(A, B, C, A, C, D, A, C, B, A, D, C);
        }
      }
    }

    // Gehwege mit Bordstein in Städten (nicht an den Kreuzungsenden)
    if (!e.brunnel && urbanFactor > 0.3 && pr.rank >= 4 && pr.rank <= 8) {
      const sw = pr.rank <= 5 ? 2.8 : 2.2, kh = 0.14;
      const cl = [];
      let c = 0; cl.push(0);
      for (let i = 1; i < n; i++) { c += Math.hypot(e.x[i] - e.x[i - 1], e.z[i] - e.z[i - 1]); cl.push(c); }
      const cut = hw + sw + 1.5;
      if (c > cut * 2 + 2) {
        for (const side of [-1, 1]) {
          for (let i = 0; i < n - 1; i++) {
            const j = i + 1;
            if (cl[j] < cut || cl[i] > c - cut) continue;
            const yi = e.h[i] + lift + kh, yj = e.h[j] + lift + kh;
            const ii = (hw + 0.05) * sc[i] * side, ij = (hw + 0.05) * sc[j] * side;
            const oi = (hw + sw) * sc[i] * side, oj = (hw + sw) * sc[j] * side;
            const xi0 = e.x[i] + rx[i] * ii, zi0 = e.z[i] + rz[i] * ii, xi1 = e.x[j] + rx[j] * ij, zi1 = e.z[j] + rz[j] * ij;
            const xo0 = e.x[i] + rx[i] * oi, zo0 = e.z[i] + rz[i] * oi, xo1 = e.x[j] + rx[j] * oj, zo1 = e.z[j] + rz[j] * oj;
            struct.wall(xi0, zi0, xi1, zi1, yi - kh - 0.1, yi, yj - kh - 0.1, yj, COL_KERB, 0, 0, 0, side > 0);
            const a = struct.v(xi0, yi, zi0, 0, 1, 0, 0, 0, ...COL_WALK), bb = struct.v(xi1, yj, zi1, 0, 1, 0, 0, 0, ...COL_WALK);
            const cc = struct.v(xo1, yj, zo1, 0, 1, 0, 0, 0, ...COL_WALK), d = struct.v(xo0, yi, zo0, 0, 1, 0, 0, 0, ...COL_WALK);
            if (side > 0) struct.i.push(a, cc, bb, a, d, cc); else struct.i.push(a, bb, cc, a, cc, d);
            struct.wall(xo0, zo0, xo1, zo1, yi - 0.6, yi, yj - 0.6, yj, COL_KERB, 0, 0, 0, side < 0);
          }
        }
        // Punkt entlang der Achse
        const at = (d) => { let i = 0; while (i < n - 2 && cl[i + 1] < d) i++; const t = Math.min(1, Math.max(0, (d - cl[i]) / Math.max(0.01, cl[i + 1] - cl[i]))); return { x: e.x[i] + (e.x[i + 1] - e.x[i]) * t, z: e.z[i] + (e.z[i + 1] - e.z[i]) * t, h: e.h[i] + (e.h[i + 1] - e.h[i]) * t, rx: rx[i], rz: rz[i], w: hw * sc[i] }; };
        // Zebrastreifen an beiden Enden
        if (pr.rank >= 5) for (const d0 of [cut - 3.5, c - cut + 0.5]) {
          {
            const P0 = at(d0), P1 = at(d0 + 3);
            for (let w = -P0.w + 0.3; w < P0.w - 0.4; w += 1.0) {
              const w1 = w + 0.5, y0 = P0.h + lift + 0.012, y1 = P1.h + lift + 0.012;
              const A = struct.v(P0.x + P0.rx * w, y0, P0.z + P0.rz * w, 0, 1, 0, 0, 0, ...COL_ZEBRA), B = struct.v(P0.x + P0.rx * w1, y0, P0.z + P0.rz * w1, 0, 1, 0, 0, 0, ...COL_ZEBRA);
              const C2 = struct.v(P1.x + P1.rx * w1, y1, P1.z + P1.rz * w1, 0, 1, 0, 0, 0, ...COL_ZEBRA), D = struct.v(P1.x + P1.rx * w, y1, P1.z + P1.rz * w, 0, 1, 0, 0, 0, ...COL_ZEBRA);
              struct.i.push(A, B, C2, A, C2, D, A, C2, B, A, D, C2);
            }
          }
        }
        // Straßenbäume am Gehwegrand
        if (pr.rank >= 5 && pr.rank <= 7 && streetTrees.length < 3000) {
          const off = rnd() * 10;
          for (let d = cut + 4 + off; d < c - cut - 4; d += 11 + rnd() * 5) {
            const P = at(d), sd = rnd() < 0.5 ? -1 : 1, o = (P.w + sw - 0.7) * sd;
            if (rnd() < 0.8) streetTrees.push(P.x + P.rx * o, P.h + lift, P.z + P.rz * o, 0.6 + rnd() * 0.35, 0);
          }
        }
      }
    }

    if (e.brunnel === 'bridge') {
      // Brückenkörper: Brüstung + Seitenwände + Unterseite
      for (let i = 0; i < n - 1; i++) {
        const j = i + 1;
        const yi = e.h[i] + lift, yj = e.h[j] + lift;
        for (const side of [-1, 1]) {
          const oi = (hw + 0.35) * sc[i] * side, oj = (hw + 0.35) * sc[j] * side;
          const ii = (hw + 0.02) * sc[i] * side, ij = (hw + 0.02) * sc[j] * side;
          const xo0 = e.x[i] + rx[i] * oi, zo0 = e.z[i] + rz[i] * oi, xo1 = e.x[j] + rx[j] * oj, zo1 = e.z[j] + rz[j] * oj;
          const xi0 = e.x[i] + rx[i] * ii, zi0 = e.z[i] + rz[i] * ii, xi1 = e.x[j] + rx[j] * ij, zi1 = e.z[j] + rz[j] * ij;
          // äußere Wand (nach außen)
          struct.wall(xo0, zo0, xo1, zo1, yi - 1.6, yi + 1.0, yj - 1.6, yj + 1.0, COL_CONCRETE, 0, 0, 0, side < 0);
          // innere Brüstung
          struct.wall(xi0, zi0, xi1, zi1, yi - 0.05, yi + 1.0, yj - 0.05, yj + 1.0, COL_CONCRETE, 0, 0, 0, side > 0);
          // Brüstungskrone
          const a = struct.v(xo0, yi + 1.0, zo0, 0, 1, 0, 0, 0, ...COL_CONCRETE), b = struct.v(xo1, yj + 1.0, zo1, 0, 1, 0, 0, 0, ...COL_CONCRETE);
          const c = struct.v(xi1, yj + 1.0, zi1, 0, 1, 0, 0, 0, ...COL_CONCRETE), d = struct.v(xi0, yi + 1.0, zi0, 0, 1, 0, 0, 0, ...COL_CONCRETE);
          struct.i.push(a, c, b, a, d, c);
        }
        // Unterseite
        const oi = (hw + 0.35) * sc[i], oj = (hw + 0.35) * sc[j];
        const a = struct.v(e.x[i] - rx[i] * oi, yi - 1.6, e.z[i] - rz[i] * oi, 0, -1, 0, 0, 0, ...COL_CONCRETE_DARK);
        const b = struct.v(e.x[i] + rx[i] * oi, yi - 1.6, e.z[i] + rz[i] * oi, 0, -1, 0, 0, 0, ...COL_CONCRETE_DARK);
        const c = struct.v(e.x[j] + rx[j] * oj, yj - 1.6, e.z[j] + rz[j] * oj, 0, -1, 0, 0, 0, ...COL_CONCRETE_DARK);
        const d = struct.v(e.x[j] - rx[j] * oj, yj - 1.6, e.z[j] - rz[j] * oj, 0, -1, 0, 0, 0, ...COL_CONCRETE_DARK);
        struct.i.push(a, b, c, a, c, d);
      }
      // Pfeiler
      let acc = 15;
      for (let i = 1; i < n; i++) {
        const seg = Math.hypot(e.x[i] - e.x[i - 1], e.z[i] - e.z[i - 1]);
        acc += seg;
        if (acc < 32) continue;
        acc = 0;
        const ground = terrainFn(e.x[i], e.z[i]);
        const top = e.h[i] + lift - 1.6;
        if (top - ground < 2.5) continue;
        const pw = Math.min(hw * 0.5, 2.2), pd = 0.9;
        const fx = -rz[i], fz = rx[i];
        const cx = e.x[i], cz = e.z[i];
        const corners = [[-pw, -pd], [pw, -pd], [pw, pd], [-pw, pd]].map(([a, b]) => [cx + rx[i] * a + fx * b, cz + rz[i] * a + fz * b]);
        for (let q = 0; q < 4; q++) {
          const p0 = corners[q], p1 = corners[(q + 1) % 4];
          struct.wall(p0[0], p0[1], p1[0], p1[1], ground - 2, top, ground - 2, top, COL_CONCRETE, 0, 0, 0, true);
        }
      }
    } else if (e.brunnel === 'tunnel') {
      const H = 5.6;
      for (let i = 0; i < n - 1; i++) {
        const j = i + 1;
        const yi = e.h[i] + lift, yj = e.h[j] + lift;
        const oi = (hw + 1.0) * sc[i], oj = (hw + 1.0) * sc[j];
        const lx0 = e.x[i] - rx[i] * oi, lz0 = e.z[i] - rz[i] * oi, lx1 = e.x[j] - rx[j] * oj, lz1 = e.z[j] - rz[j] * oj;
        const rx0 = e.x[i] + rx[i] * oi, rz0 = e.z[i] + rz[i] * oi, rx1 = e.x[j] + rx[j] * oj, rz1 = e.z[j] + rz[j] * oj;
        struct.wall(lx0, lz0, lx1, lz1, yi - 0.4, yi + H, yj - 0.4, yj + H, COL_TUNNEL_WALL, 0, 0, 0, false);
        struct.wall(rx0, rz0, rx1, rz1, yi - 0.4, yi + H, yj - 0.4, yj + H, COL_TUNNEL_WALL, 0, 0, 0, true);
        // Decke (nach unten zeigend) + Abdeckung nach oben (Portalbereich)
        const a = struct.v(lx0, yi + H, lz0, 0, -1, 0, 0, 0, ...COL_TUNNEL_CEIL), b = struct.v(rx0, yi + H, rz0, 0, -1, 0, 0, 0, ...COL_TUNNEL_CEIL);
        const c = struct.v(rx1, yj + H, rz1, 0, -1, 0, 0, 0, ...COL_TUNNEL_CEIL), d = struct.v(lx1, yj + H, lz1, 0, -1, 0, 0, 0, ...COL_TUNNEL_CEIL);
        struct.i.push(a, b, c, a, c, d);
        // Lichtband
        const lo = 0.25;
        const la = lights.v(e.x[i] - rx[i] * lo - rx[i] * hw * 0.5, yi + H - 0.05, e.z[i] - rz[i] * lo - rz[i] * hw * 0.5, 0, -1, 0, 0, 0, 1, 0.93, 0.75);
        const lb = lights.v(e.x[i] + rx[i] * lo - rx[i] * hw * 0.5, yi + H - 0.05, e.z[i] + rz[i] * lo - rz[i] * hw * 0.5, 0, -1, 0, 0, 0, 1, 0.93, 0.75);
        const lc = lights.v(e.x[j] + rx[j] * lo - rx[j] * hw * 0.5, yj + H - 0.05, e.z[j] + rz[j] * lo - rz[j] * hw * 0.5, 0, -1, 0, 0, 0, 1, 0.93, 0.75);
        const ld = lights.v(e.x[j] - rx[j] * lo - rx[j] * hw * 0.5, yj + H - 0.05, e.z[j] - rz[j] * lo - rz[j] * hw * 0.5, 0, -1, 0, 0, 0, 1, 0.93, 0.75);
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
          const x0 = e.x[i] + rx[i] * oi, z0 = e.z[i] + rz[i] * oi, x1 = e.x[j] + rx[j] * oj, z1 = e.z[j] + rz[j] * oj;
          const yi = e.h[i] + lift, yj = e.h[j] + lift;
          // Schutzplanke (zweiteiliges Profil für Licht/Schatten) + Pfosten alle 4 m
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
    if (!e.brunnel && urbanFactor > 0.35 && pr.rank >= 4 && pr.rank <= 7 && lamps.length < 2400) {
      let acc = rnd() * 30;
      let sideToggle = 1;
      for (let i = 1; i < n; i++) {
        acc += Math.hypot(e.x[i] - e.x[i - 1], e.z[i] - e.z[i - 1]);
        if (acc < 34) continue;
        acc = 0;
        const side = pr.rank >= 6 ? sideToggle : (lht ? -1 : 1);
        sideToggle = -sideToggle;
        const off = (hw + 1.2) * side;
        lamps.push(e.x[i] + rx[i] * off, e.h[i] + lift, e.z[i] + rz[i] * off, Math.atan2(-rx[i] * side, -rz[i] * side));
      }
    }
  }
  return { road: road.out(false, true), struct: struct.out(true, false), lights: lights.out(true, false), lamps: new Float32Array(lamps), streetTrees };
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
      width: p.width, speed: p.speed, traffic: p.traffic, slot: p.slot, brunnel: e.brunnel,
    });
  }
  return out;
}
