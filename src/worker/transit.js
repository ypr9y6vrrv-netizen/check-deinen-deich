// Schienenverkehr einer Kachel (Worker): Gleisnetz mit Höhenprofil (Rampen, Brücken, Tunnel), 3D-Gleise,
// Bahnsteige mit Dächern, Bushaltestellen, dazu die Daten für Züge und Busse im Hauptthread.
//
// Zwei Stufen, weil das Gelände den Gleisen folgt (Einschnitte/Dämme), die Meshes aber auf das fertige Gelände wollen:
//   prepareTransit  → Kanten mit Höhen, Gleis-Segmente fürs Gelände, Haltestellen
//   buildTransitMeshes (nach buildTerrain) → Meshes + gepackte Daten
import earcut from 'earcut';
import { MeshBuf } from './meshbuf.js';
import { clipPolyline, segIntersect } from './roads.js';
import { waterOf, waterKind } from './brunnel.js';
import { classifyRings } from './mvt.js';
import { beam, tunnelPortal } from './bridges.js';

const MAX_SEG = 10;          // m, Stützpunktabstand der Gleise
const G_RAMP = 0.04;         // Rampenneigung zu Brücken
const TUNNEL_DEPTH = 9;      // m unter Gelände
const TUNNEL_RAMP = 150;     // m vom Portal bis zur vollen Tiefe

// 0 Fernbahn/Regionalbahn · 1 S-Bahn/Stadtbahn · 2 U-Bahn · 3 Straßenbahn
export const KIND = { rail: 0, light: 1, subway: 2, tram: 3 };
const HW = [2.1, 2.0, 1.8, 1.45];                 // halbe Breite des Gleiskörpers
const SPEED = [38, 27, 21, 12];                   // m/s Streckenhöchstgeschwindigkeit
const LATACC = [1.7, 1.4, 1.3, 1.0];             // m/s² Querbeschleunigung in Kurven
const PLAT_H = [0.76, 0.96, 1.0, 0.3];            // m Bahnsteighöhe über Schienenoberkante
const BALLAST_Y = 0.03;                           // Schotteroberfläche über Planum
const RAIL_Y = 0.2;                               // Schienenoberkante über Planum

export const kindOf = (p) => p.subclass === 'subway' ? 2 : p.subclass === 'tram' ? 3 : p.subclass === 'light_rail' ? 1 : 0;

const C = {
  concrete: [0.66, 0.65, 0.62], under: [0.38, 0.38, 0.38], dark: [0.26, 0.26, 0.27], steel: [0.5, 0.53, 0.56], rail: [0.62, 0.64, 0.67],
  platform: [0.64, 0.63, 0.6], platEdge: [0.9, 0.78, 0.1], roof: [0.55, 0.57, 0.6], post: [0.3, 0.32, 0.34], slope: [0.43, 0.41, 0.35],
  mast: [0.5, 0.52, 0.55], wire: [0.1, 0.1, 0.1], glass: [0.3, 0.44, 0.5], bench: [0.38, 0.28, 0.2], signY: [0.96, 0.8, 0.04], signG: [0.04, 0.45, 0.2],
  tram: [0.34, 0.34, 0.35], white: [0.9, 0.9, 0.88],
};

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const roadLift = (e) => 0.06 + (e.prof.rank - (e.prof.ramp ? 3 : 0)) * 0.012;

// ------------------------------------------------------------------ Kanten aus den Kachelgeometrien
function buildEdges(T, tx, ty, E, k) {
  const pieces = [];
  for (const rl of T.railNet) {
    const p = rl.props, kind = kindOf(p);
    const tunnel = p.brunnel === 'tunnel', bridge = p.brunnel === 'bridge';
    for (const part of rl.parts) {
      const n = part.length / 2;
      if (n < 2) continue;
      for (const c of clipPolyline(part, new Float64Array(n), E)) pieces.push({ u: c.u, v: c.v, clip: c.clip, kind, tunnel, bridge, service: p.service || '' });
    }
  }
  const keyOf = (u, v) => Math.round((tx * E + u) * 8) + ',' + Math.round((ty * E + v) * 8);
  const count = new Map();
  for (const pc of pieces) {
    pc.keys = pc.u.map((u, i) => keyOf(u, pc.v[i]));
    const n = pc.u.length;
    for (let i = 0; i < n; i++) count.set(pc.keys[i], (count.get(pc.keys[i]) || 0) + (i === 0 || i === n - 1 ? 2 : 1));
  }
  const edges = [];
  for (const pc of pieces) {
    const n = pc.u.length;
    let start = 0;
    for (let i = 1; i < n; i++) {
      if (i !== n - 1 && count.get(pc.keys[i]) < 2) continue;
      const xs = [], zs = [];
      for (let j = start; j <= i; j++) {
        const x = pc.u[j] * k, z = pc.v[j] * k;
        if (j > start) {
          const px = xs[xs.length - 1], pz = zs[zs.length - 1];
          const L = Math.hypot(x - px, z - pz);
          if (L < 0.05) continue;
          const ns = Math.ceil(L / MAX_SEG);
          for (let q = 1; q < ns; q++) { xs.push(px + (x - px) * q / ns); zs.push(pz + (z - pz) * q / ns); }
        }
        xs.push(x); zs.push(z);
      }
      if (xs.length >= 2) {
        edges.push({ x: xs, z: zs, kind: pc.kind, tunnel: pc.tunnel, bridge: pc.bridge, service: pc.service,
          keyA: pc.keys[start], keyB: pc.keys[i], clipA: pc.clip[start], clipB: pc.clip[i] });
      }
      start = i;
    }
  }
  for (const e of edges) {
    let L = 0;
    for (let i = 1; i < e.x.length; i++) L += Math.hypot(e.x[i] - e.x[i - 1], e.z[i] - e.z[i - 1]);
    e.len = L;
  }
  return edges.filter(e => e.len >= 1);
}

// ------------------------------------------------------------------ Höhenprofile
// Gleise bilden Ketten (Kanten, die an Knoten mit genau zwei Anschlüssen aneinanderstoßen). Über jede Kette wird das
// Längsprofil gelegt: geglättetes Gelände; Brücken über Straßen/Wasser werden mit Rampen angehoben; Tunnel tauchen ab.
// Kettenenden (Weichen, Kachelränder) behalten die reine Geländehöhe – dort passen alle Anschlüsse zusammen.
function solveHeights(edges, ctx) {
  const { demL, roadEdges, T, k, E } = ctx;
  const waters = waterOf(T);
  const at = new Map();
  const addLink = (key, e, end) => { let a = at.get(key); if (!a) at.set(key, a = []); a.push({ e, end }); };
  for (const e of edges) { addLink(e.keyA, e, 0); addLink(e.keyB, e, 1); }
  const nextOf = (e, fwd) => {
    const key = fwd ? e.keyB : e.keyA, end = fwd ? 1 : 0;
    const ls = at.get(key).filter(l => !(l.e === e && l.end === end));
    if (ls.length !== 1) return null;
    const o = ls[0];
    if (o.e === e || seen.has(o.e)) return null;
    return { e: o.e, forward: o.end === 0 };
  };
  const seen = new Set();
  const chains = [];
  for (const e0 of edges) {
    if (seen.has(e0)) continue;
    seen.add(e0);
    const list = [{ e: e0, forward: true }];
    for (let cur = list[0]; ;) { const n = nextOf(cur.e, cur.forward); if (!n) break; seen.add(n.e); list.push(n); cur = n; }
    for (let cur = list[0]; ;) { const n = nextOf(cur.e, !cur.forward); if (!n) break; seen.add(n.e); list.unshift({ e: n.e, forward: !n.forward }); cur = list[0]; }
    chains.push(list);
  }
  for (const e of edges) { e.h = new Float32Array(e.x.length); e.depth = new Float32Array(e.x.length); e.hT = new Float32Array(e.x.length); }

  for (const list of chains) {
    // Kettenpunkte
    const X = [], Z = [], refs = [], BR = [], TN = [];
    list.forEach((it, idx) => {
      const e = it.e, n = e.x.length;
      for (let q = 0; q < n; q++) {
        const i = it.forward ? q : n - 1 - q;
        if (idx > 0 && q === 0) { refs[refs.length - 1].push({ e, i }); BR[BR.length - 1] = BR[BR.length - 1] || e.bridge; TN[TN.length - 1] = TN[TN.length - 1] || e.tunnel; continue; }
        X.push(e.x[i]); Z.push(e.z[i]); refs.push([{ e, i }]); BR.push(e.bridge); TN.push(e.tunnel);
      }
    });
    const n = X.length;
    const d = new Float32Array(n);
    for (let i = 1; i < n; i++) d[i] = d[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]);
    const L = d[n - 1];
    const hr = new Float32Array(n);
    for (let i = 0; i < n; i++) hr[i] = demL(X[i], Z[i]);
    // Glätten (Dreieckskern), Enden bleiben
    const W = 55;
    const hs = Float32Array.from(hr);
    for (let i = 1; i < n - 1; i++) {
      let sw = 0, sh = 0;
      for (let j = i; j >= 0 && d[i] - d[j] <= W; j--) { const w = 1 - (d[i] - d[j]) / W; sw += w; sh += w * hr[j]; }
      for (let j = i + 1; j < n && d[j] - d[i] <= W; j++) { const w = 1 - (d[j] - d[i]) / W; sw += w; sh += w * hr[j]; }
      const f = smooth(0, Math.min(W, L / 2 || 1), Math.min(d[i], L - d[i]));
      hs[i] = hr[i] + (sw > 0 ? sh / sw - hr[i] : 0) * f;
    }
    // Anforderungen: Brücken über Straßen (6,4 m) und Wasser (5,5 m)
    const reqs = [];
    for (let i = 0; i < n - 1; i++) {
      if (!(BR[i] || BR[i + 1])) continue;
      const ax = X[i], az = Z[i], bx = X[i + 1], bz = Z[i + 1];
      for (const r of roadEdges) {
        if (r.brunnel === 'tunnel' || r.brunnel === 'bridge' || r.bb[0] > Math.max(ax, bx) || r.bb[2] < Math.min(ax, bx) || r.bb[1] > Math.max(az, bz) || r.bb[3] < Math.min(az, bz)) continue;
        for (let j = 0; j < r.x.length - 1; j++) {
          const hit = segIntersect(ax, az, bx, bz, r.x[j], r.z[j], r.x[j + 1], r.z[j + 1]);
          if (hit) reqs.push({ d: d[i] + (d[i + 1] - d[i]) * hit.t, h: r.h[j] + (r.h[j + 1] - r.h[j]) * hit.u + 6.4 });
        }
      }
      const seg = d[i + 1] - d[i], steps = Math.max(1, Math.ceil(seg / 6));
      for (let q = 0; q <= steps; q++) {
        const t = q / steps, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        if (waterKind(waters, x / k, z / k)) reqs.push({ d: d[i] + seg * t, h: demL(x, z) + 5.5 });
      }
    }
    // Tunnel: Abstand zum nächsten Portal (Kettenende an einer Weiche mit oberirdischem Anschluss zählt als Portal)
    let tunnelAny = false;
    for (let i = 0; i < n; i++) if (TN[i]) { tunnelAny = true; break; }
    const dp = new Float32Array(n).fill(1e9);
    if (tunnelAny) {
      const open = (it, atEnd) => {   // Ende der Kette: schließt oberirdisch an?
        const e = it.e, key = (atEnd ? it.forward : !it.forward) ? e.keyB : e.keyA;
        const ls = at.get(key) || [];
        return ls.some(l => l.e !== e && !l.e.tunnel);
      };
      const openA = open(list[0], false), openB = open(list[list.length - 1], true);
      for (let i = 0; i < n; i++) {
        let m = 1e9;
        if (!TN[i]) m = 0;
        dp[i] = m;
      }
      // Vorwärts-/Rückwärtsdurchlauf: Entfernung zum nächsten oberirdischen Punkt
      for (let i = 1; i < n; i++) dp[i] = Math.min(dp[i], dp[i - 1] + (d[i] - d[i - 1]));
      for (let i = n - 2; i >= 0; i--) dp[i] = Math.min(dp[i], dp[i + 1] + (d[i + 1] - d[i]));
      if (openA) for (let i = 0; i < n; i++) dp[i] = Math.min(dp[i], d[i]);
      if (openB) for (let i = 0; i < n; i++) dp[i] = Math.min(dp[i], L - d[i]);
    }
    for (let i = 0; i < n; i++) {
      let h = hs[i];
      if (reqs.length) {
        let up = 0;
        for (const q of reqs) up = Math.max(up, q.h - G_RAMP * Math.abs(d[i] - q.d) - hs[i]);
        const f = smooth(0, 40, Math.min(d[i], L - d[i]));
        h += Math.min(12, up) * f;
      }
      let depth = 0;
      if (TN[i]) depth = TUNNEL_DEPTH * smooth(0, TUNNEL_RAMP, dp[i]);
      for (const r of refs[i]) { r.e.h[r.i] = h - depth; r.e.hT[r.i] = hr[i]; r.e.depth[r.i] = depth; }
    }
  }
}

// Gleise im Straßenraum: Kreuzungen auf gleicher Ebene (Bahnübergang) – Gleis auf Straßenhöhe –, Straßenbahn in der Fahrbahn
function roadInteraction(edges, ctx) {
  const { roadEdges } = ctx;
  for (const e of edges) {
    e.cross = [];
    if (e.tunnel || e.bridge) continue;
    const n = e.x.length;
    let bx0 = Infinity, bz0 = Infinity, bx1 = -Infinity, bz1 = -Infinity;
    for (let i = 0; i < n; i++) { bx0 = Math.min(bx0, e.x[i]); bx1 = Math.max(bx1, e.x[i]); bz0 = Math.min(bz0, e.z[i]); bz1 = Math.max(bz1, e.z[i]); }
    for (const r of roadEdges) {
      if (r.brunnel || r.bb[0] > bx1 + 3 || r.bb[2] < bx0 - 3 || r.bb[1] > bz1 + 3 || r.bb[3] < bz0 - 3) continue;
      for (let i = 0; i < n - 1; i++) {
        for (let j = 0; j < r.x.length - 1; j++) {
          const hit = segIntersect(e.x[i], e.z[i], e.x[i + 1], e.z[i + 1], r.x[j], r.z[j], r.x[j + 1], r.z[j + 1]);
          if (!hit) continue;
          e.cross.push({ x: e.x[i] + (e.x[i + 1] - e.x[i]) * hit.t, z: e.z[i] + (e.z[i + 1] - e.z[i]) * hit.t,
            h: r.h[j] + (r.h[j + 1] - r.h[j]) * hit.u + roadLift(r), w: r.prof.width / 2, r });
        }
      }
    }
  }
}

// ------------------------------------------------------------------ Vorbereitung
export function prepareTransit(T, tx, ty, s, k, roadEdges, demL) {
  const E = T.extent;
  if (!T.railNet || !T.railNet.length) return { edges: [], segs: [], crossings: [] };
  const edges = buildEdges(T, tx, ty, E, k);
  if (!edges.length) return { edges: [], segs: [], crossings: [] };
  const roads = roadEdges.map(r => {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < r.x.length; i++) { x0 = Math.min(x0, r.x[i]); x1 = Math.max(x1, r.x[i]); z0 = Math.min(z0, r.z[i]); z1 = Math.max(z1, r.z[i]); }
    r.bb = [x0 - 8, z0 - 8, x1 + 8, z1 + 8];
    return r;
  });
  const ctx = { demL, roadEdges: roads, T, k, E, s };
  roadInteraction(edges, ctx);
  solveHeights(edges, ctx);
  // Straßenbahn in der Fahrbahn: liegt ein Gleis dicht an einer Straßenmitte, folgt es der Fahrbahnhöhe
  for (const e of edges) {
    e.emb = false;
    if (e.kind !== 3 || e.tunnel) continue;
    let near = 0;
    const n = e.x.length;
    const hh = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let best = 2.4, bh = null;
      for (const r of roads) {
        if (r.brunnel || e.x[i] < r.bb[0] || e.x[i] > r.bb[2] || e.z[i] < r.bb[1] || e.z[i] > r.bb[3]) continue;
        for (let j = 0; j < r.x.length - 1; j++) {
          const dx = r.x[j + 1] - r.x[j], dz = r.z[j + 1] - r.z[j], l2 = dx * dx + dz * dz;
          let t = l2 > 0 ? ((e.x[i] - r.x[j]) * dx + (e.z[i] - r.z[j]) * dz) / l2 : 0;
          t = Math.max(0, Math.min(1, t));
          const dd = Math.hypot(r.x[j] + dx * t - e.x[i], r.z[j] + dz * t - e.z[i]);
          if (dd < best && dd < r.prof.width / 2) { best = dd; bh = r.h[j] + (r.h[j + 1] - r.h[j]) * t + roadLift(r); }
        }
      }
      if (bh !== null) { near++; hh[i] = bh; } else hh[i] = NaN;
    }
    if (near >= n * 0.6) {
      e.emb = true;
      for (let i = 0; i < n; i++) if (!Number.isNaN(hh[i])) e.h[i] = hh[i] - 0.02;
      // Lücken (kein Straßenpunkt in Reichweite) aus den Nachbarn füllen
      for (let i = 0; i < n; i++) if (Number.isNaN(hh[i])) {
        let a = i - 1; while (a >= 0 && Number.isNaN(hh[a])) a--;
        let b = i + 1; while (b < n && Number.isNaN(hh[b])) b++;
        if (a >= 0 && b < n) e.h[i] = e.h[a] + (e.h[b] - e.h[a]) * (i - a) / (b - a); else if (a >= 0) e.h[i] = e.h[a]; else if (b < n) e.h[i] = e.h[b];
      }
    }
  }
  // Bahnübergang: Gleis auf die Höhe der Straße ziehen (±10 m)
  for (const e of edges) {
    if (e.emb) continue;
    for (const c of e.cross) {
      for (let i = 0; i < e.x.length; i++) {
        const dd = Math.hypot(e.x[i] - c.x, e.z[i] - c.z), w = 1 - smooth(c.w + 1, c.w + 11, dd);
        if (w > 0) e.h[i] += (c.h - 0.05 - e.h[i]) * w;
      }
    }
  }
  // Segmente fürs Gelände (Einschnitt/Damm): oberirdisch bodennah; Tunnelrampen bis ~5 m Tiefe als Einschnitt
  const segs = [];
  for (const e of edges) {
    if (e.emb) continue;
    const hw = HW[e.kind] + (e.tunnel ? 1.6 : 0);
    for (let i = 0; i < e.x.length - 1; i++) {
      const lim = e.bridge ? 2.0 : 3.5;
      if (e.tunnel) { if (e.depth[i] > 5.2 || e.depth[i + 1] > 5.2) continue; }
      else if (e.h[i] - e.hT[i] > lim || e.h[i + 1] - e.hT[i + 1] > lim) continue;
      segs.push({ ax: e.x[i], az: e.z[i], bx: e.x[i + 1], bz: e.z[i + 1], ha: e.h[i], hb: e.h[i + 1], hw, rank: 4 });
    }
  }
  return { edges, segs };
}

// ------------------------------------------------------------------ Meshes
function frames(xs, zs) {
  const n = xs.length, rx = new Float32Array(n), rz = new Float32Array(n), sc = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    let dx = xs[b] - xs[a], dz = zs[b] - zs[a];
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    rx[i] = -dz; rz[i] = dx; sc[i] = 1;
    if (i > 0 && i < n - 1) {
      let ax = xs[i] - xs[i - 1], az = zs[i] - zs[i - 1];
      let bx = xs[i + 1] - xs[i], bz = zs[i + 1] - zs[i];
      const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1;
      const dot = (ax * bx + az * bz) / (la * lb);
      sc[i] = Math.min(1.35, 1 / Math.max(0.74, Math.sqrt((1 + dot) / 2)));
    }
  }
  return { rx, rz, sc };
}

// quaderförmiger Pfosten (senkrecht)
function post(buf, x, z, y0, y1, w, col) { beam(buf, [x, y0, z], [x, y1, z], w, w, col, [1, 0]); }

// Fläche aus Ring (xz-Paare in Metern) bei fester Höhe; up = true: nach oben
function polyFill(buf, ring, y, col, up = true) {
  const flat = ring;
  const tris = earcut(flat, null, 2);
  const base = buf.count;
  for (let i = 0; i < flat.length; i += 2) buf.v(flat[i], y, flat[i + 1], 0, up ? 1 : -1, 0, 0, 0, col[0], col[1], col[2]);
  for (let i = 0; i < tris.length; i += 3) {
    // earcut liefert im xz-Raster (Blick von oben, z nach unten) eine feste Windung: nach oben zeigend umdrehen
    if (up) buf.i.push(base + tris[i], base + tris[i + 2], base + tris[i + 1]); else buf.i.push(base + tris[i], base + tris[i + 1], base + tris[i + 2]);
  }
}

export function buildTransitMeshes(prep, ctx) {
  const { hAt, roadEdges, T, tx, ty, E, k, urban, lht, rnd } = ctx;
  const track = new MeshBuf();   // Gleisbett (Textur)
  const st = new MeshBuf();      // Bauteile mit Vertexfarben
  const { edges } = prep;

  // ---- Gleise
  for (const e of edges) {
    if (e.tunnel) continue;
    const n = e.x.length;
    const F = frames(e.x, e.z);
    const hw = HW[e.kind];
    const cum = new Float32Array(n);
    for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(e.x[i] - e.x[i - 1], e.z[i] - e.z[i - 1]);
    const yb = (i) => e.h[i] + (e.emb ? 0.1 : BALLAST_Y);
    const emb = e.emb;
    // Gleisbett als Streifen (u quer 0..1, v längs je 6 m)
    let pl = -1, pr = -1;
    for (let i = 0; i < n; i++) {
      const w = hw * F.sc[i];
      const xl = e.x[i] - F.rx[i] * w, zl = e.z[i] - F.rz[i] * w, xr = e.x[i] + F.rx[i] * w, zr = e.z[i] + F.rz[i] * w;
      const y = yb(i);
      const v = cum[i] / 6;
      const col = emb ? C.tram : [1, 1, 1];
      const L = track.v(xl, y, zl, 0, 1, 0, emb ? 0.01 : 0, v, col[0], col[1], col[2]);
      const R = track.v(xr, y, zr, 0, 1, 0, emb ? 0.01 : 1, v, col[0], col[1], col[2]);
      if (i > 0) track.i.push(pl, pr, L, pr, R, L);
      pl = L; pr = R;
    }
    // Schienen als erhabene Bänder (Spurweite 1,435 m, Kopfbreite ~9 cm); je Schnitt vier Punkte mit gemeinsamen Normalen
    for (const side of [-1, 1]) {
      let p0 = null;
      for (let i = 0; i < n; i++) {
        const o = 0.7175 * side * F.sc[i], hwR = 0.045;
        const rx = F.rx[i], rz = F.rz[i];
        const cx = e.x[i] + rx * o, cz = e.z[i] + rz * o;
        const yt = e.h[i] + RAIL_Y, yf = yb(i) + 0.04;
        const q = [
          st.v(cx - rx * hwR, yt, cz - rz * hwR, -rx * 0.55, 0.83, -rz * 0.55, 0, 0, ...C.rail),
          st.v(cx + rx * hwR, yt, cz + rz * hwR, rx * 0.55, 0.83, rz * 0.55, 0, 0, ...C.rail),
          st.v(cx - rx * hwR, yf, cz - rz * hwR, -rx * 0.95, -0.3, -rz * 0.95, 0, 0, ...C.dark),
          st.v(cx + rx * hwR, yf, cz + rz * hwR, rx * 0.95, -0.3, rz * 0.95, 0, 0, ...C.dark),
        ];
        if (p0) st.i.push(p0[0], p0[1], q[1], p0[0], q[1], q[0], p0[2], p0[0], q[0], p0[2], q[0], q[2], p0[1], p0[3], q[3], p0[1], q[3], q[1]);
        p0 = q;
      }
    }
    // Böschung, wo das Gleis über dem Gelände liegt (Damm); Brücke: Überbau
    if (e.bridge) {
      const hd = hw + 0.35;
      for (let i = 0; i < n - 1; i++) {
        const j = i + 1;
        const lv = (m, sd) => [e.x[m] + F.rx[m] * hd * F.sc[m] * sd, e.z[m] + F.rz[m] * hd * F.sc[m] * sd];
        for (const sd of [-1, 1]) {
          const [x0, z0] = lv(i, sd), [x1, z1] = lv(j, sd);
          const y0 = yb(i), y1 = yb(j);
          st.wall(x0, z0, x1, z1, y0 - 1.15, y0 + 0.35, y1 - 1.15, y1 + 0.35, C.concrete, 0, 0, 0, sd > 0);
        }
        // Unterseite
        const [l0x, l0z] = lv(i, -1), [r0x, r0z] = lv(i, 1), [l1x, l1z] = lv(j, -1), [r1x, r1z] = lv(j, 1);
        const a = st.v(l0x, yb(i) - 1.15, l0z, 0, -1, 0, 0, 0, ...C.under), b = st.v(r0x, yb(i) - 1.15, r0z, 0, -1, 0, 0, 0, ...C.under);
        const c = st.v(r1x, yb(j) - 1.15, r1z, 0, -1, 0, 0, 0, ...C.under), d = st.v(l1x, yb(j) - 1.15, l1z, 0, -1, 0, 0, 0, ...C.under);
        st.i.push(a, c, b, a, d, c);
      }
      // Pfeiler (Quader mit Querträger) alle ~28 m, wo die Brücke hoch genug über dem Gelände steht
      const L = cum[n - 1];
      for (let d = Math.min(14, L / 2); d < L - 4; d += 28) {
        let i = 0; while (i < n - 2 && cum[i + 1] < d) i++;
        const t = (d - cum[i]) / Math.max(0.01, cum[i + 1] - cum[i]);
        const px = e.x[i] + (e.x[i + 1] - e.x[i]) * t, pz = e.z[i] + (e.z[i + 1] - e.z[i]) * t;
        const py = e.h[i] + (e.h[i + 1] - e.h[i]) * t - 1.15;
        const ground = hAt(px, pz);
        if (py - ground < 2.2) continue;
        const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], l = Math.hypot(dx, dz) || 1;
        beam(st, [px, ground - 0.6, pz], [px, py - 0.5, pz], 1.3, 1.3, C.concrete, [-dz / l, dx / l]);
        beam(st, [px, py - 0.5, pz], [px, py, pz], hd * 2 - 0.3, 1.6, C.concrete, [-dz / l, dx / l]);
      }
    } else {
      // Dammböschung 1:1,5 an beiden Seiten, wo das Gleis über dem Gelände liegt
      for (let i = 0; i < n - 1; i++) {
        const j = i + 1;
        for (const sd of [-1, 1]) {
          const xo = (m, off) => [e.x[m] + F.rx[m] * (hw + off) * F.sc[m] * sd, e.z[m] + F.rz[m] * (hw + off) * F.sc[m] * sd];
          const [ax, az] = xo(i, 0), [bx, bz] = xo(j, 0);
          const ya = yb(i), yb2 = yb(j);
          const ta = hAt(ax, az), tb = hAt(bx, bz);
          const da = ya - ta, db = yb2 - tb;
          if (da < 0.3 && db < 0.3) continue;
          const [cx, cz] = xo(i, Math.max(0.2, da * 1.5)), [dx2, dz2] = xo(j, Math.max(0.2, db * 1.5));
          const A = st.v(ax, ya, az, 0, 1, 0, 0, 0, ...C.slope), B = st.v(bx, yb2, bz, 0, 1, 0, 0, 0, ...C.slope);
          const Cc = st.v(dx2, Math.min(yb2, tb) - 0.1, dz2, 0, 1, 0, 0, 0, ...C.slope), D = st.v(cx, Math.min(ya, ta) - 0.1, cz, 0, 1, 0, 0, 0, ...C.slope);
          st.i.push(A, B, Cc, A, Cc, D, A, Cc, B, A, D, Cc);
        }
      }
    }
    // Fahrleitung: Masten alle ~55 m und Fahrdraht (Fernbahn, wo weder Tunnel noch Nebengleis)
    if ((e.kind === 0 && !e.service) || e.kind === 3) {
      const L = cum[n - 1];
      const wireY = e.kind === 3 ? 5.6 : 5.5;
      if (e.kind === 0) {
        // Fahrdraht: je Schnitt ein waagerechtes und ein senkrechtes Band
        let w0 = null;
        for (let i = 0; i < n; i++) {
          const y0 = e.h[i] + wireY, rx = F.rx[i] * 0.03, rz = F.rz[i] * 0.03;
          const q = [
            st.v(e.x[i] - rx, y0, e.z[i] - rz, 0, 1, 0, 0, 0, ...C.wire), st.v(e.x[i] + rx, y0, e.z[i] + rz, 0, 1, 0, 0, 0, ...C.wire),
            st.v(e.x[i], y0 - 0.03, e.z[i], F.rx[i], 0, F.rz[i], 0, 0, ...C.wire), st.v(e.x[i], y0 + 0.03, e.z[i], F.rx[i], 0, F.rz[i], 0, 0, ...C.wire),
          ];
          if (w0) st.i.push(w0[0], w0[1], q[1], w0[0], q[1], q[0], w0[2], w0[3], q[3], w0[2], q[3], q[2]);
          w0 = q;
        }
      }
      if (e.kind === 0) {
        for (let d = 8 + rnd() * 20; d < L - 4; d += 55) {
          let i = 0; while (i < n - 2 && cum[i + 1] < d) i++;
          const t = (d - cum[i]) / Math.max(0.01, cum[i + 1] - cum[i]);
          const px = e.x[i] + (e.x[i + 1] - e.x[i]) * t, pz = e.z[i] + (e.z[i + 1] - e.z[i]) * t;
          const py = e.h[i] + (e.h[i + 1] - e.h[i]) * t;
          const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], l = Math.hypot(dx, dz) || 1;
          const rx = -dz / l, rz = dx / l;
          // Seite wählen, auf der kein Nachbargleis in der Nähe liegt
          const free = (sd) => {
            const qx = px + rx * 3.6 * sd, qz = pz + rz * 3.6 * sd;
            for (const o of edges) {
              if (o === e || o.tunnel) continue;
              for (let m = 0; m < o.x.length; m++) if (Math.abs(o.x[m] - qx) < 3 && Math.abs(o.z[m] - qz) < 3) return false;
            }
            return true;
          };
          const sd = free(1) ? 1 : free(-1) ? -1 : 0;
          if (!sd) continue;
          const mx = px + rx * 3.6 * sd, mz = pz + rz * 3.6 * sd;
          const gy = Math.min(py, hAt(mx, mz)) - 0.1;
          beam(st, [mx, gy, mz], [mx, py + 7.0, mz], 0.24, 0.3, C.mast, [rx, rz]);
          beam(st, [mx, py + 6.3, mz], [px, py + wireY + 0.55, pz], 0.1, 0.12, C.mast, [rx, rz]);
        }
      }
    }
    // Portal an Tunnelanschlüssen wird unten gesetzt
  }
  // ---- Tunnelportale (Ende einer Tunnelkante mit oberirdischem Anschluss)
  {
    const open = new Map();
    for (const e of edges) if (!e.tunnel) { open.set(e.keyA, true); open.set(e.keyB, true); }
    for (const e of edges) {
      if (!e.tunnel) continue;
      const n = e.x.length;
      for (const [i, j, key] of [[0, 1, e.keyA], [n - 1, n - 2, e.keyB]]) {
        if (!open.get(key)) continue;
        // Portal dort setzen, wo die Tiefe etwa 4,5 m erreicht (Gleis verschwindet in der Böschung)
        let m = i; const step = i === 0 ? 1 : -1;
        while (m + step >= 0 && m + step < n && e.depth[m] < 4.5) m += step;
        const m2 = Math.max(0, Math.min(n - 1, m - step));
        let dx = e.x[m] - e.x[m2], dz = e.z[m] - e.z[m2];
        const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
        tunnelPortal(st, { x: e.x[m], z: e.z[m] }, dx, dz, e.h[m] - 0.1, HW[e.kind] + 0.6, 5.4);
        if (j < 0) break;
      }
    }
  }

  // ---- Bahnsteige
  const stops = [];
  const net = edges.filter(e => !e.tunnel);
  const polys = [];
  for (const pl of T.platforms || []) {
    if (pl.type === 3) { for (const poly of classifyRings(pl.parts)) polys.push(poly.outer); }
    else if (pl.type === 2) {
      // Linie (Kante eines Bahnsteigs): als schmaler Streifen behandeln
      for (const part of pl.parts) {
        if (part.length < 4) continue;
        const ring = [];
        const N = part.length / 2;
        for (let i = 0; i < N; i++) {
          const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1);
          let dx = part[b * 2] - part[a * 2], dy = part[b * 2 + 1] - part[a * 2 + 1];
          const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
          ring.push(part[i * 2] - dy * 1.4 / k, part[i * 2 + 1] + dx * 1.4 / k);
        }
        for (let i = N - 1; i >= 0; i--) {
          const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1);
          let dx = part[b * 2] - part[a * 2], dy = part[b * 2 + 1] - part[a * 2 + 1];
          const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
          ring.push(part[i * 2] + dy * 1.4 / k, part[i * 2 + 1] - dx * 1.4 / k);
        }
        polys.push(Float64Array.from(ring));
      }
    }
  }
  const stationPois = (T.stops || []).filter(p => p.cls === 'railway' && p.sub !== 'tram_stop');
  const nameNear = (x, z, maxD = 260) => {
    let best = null, bd = maxD;
    for (const p of stationPois) { const d = Math.hypot(p.u * k - x, p.v * k - z); if (d < bd) { bd = d; best = p; } }
    return best ? best.name : '';
  };
  const placed = [];   // schon behandelte Bahnsteige (Mittelpunkte) – gegen Doppelungen der Daten
  for (const outer of polys) {
    const ring = new Float64Array(outer.length);
    for (let i = 0; i < outer.length; i += 2) { ring[i] = outer[i] * k; ring[i + 1] = outer[i + 1] * k; }
    const nv = ring.length / 2;
    if (nv < 3) continue;
    // Mittelpunkt, Hauptachse (längste Kante), Ausdehnung
    let cx = 0, cz = 0;
    for (let i = 0; i < nv; i++) { cx += ring[i * 2]; cz += ring[i * 2 + 1]; }
    cx /= nv; cz /= nv;
    if (cx < -30 || cx > E * k + 30 || cz < -30 || cz > E * k + 30) continue;
    let ax = 1, az = 0, bestL = 0;
    for (let i = 0; i < nv; i++) {
      const j = (i + 1) % nv;
      const dx = ring[j * 2] - ring[i * 2], dz = ring[j * 2 + 1] - ring[i * 2 + 1], l = Math.hypot(dx, dz);
      if (l > bestL) { bestL = l; ax = dx / l; az = dz / l; }
    }
    let a0 = Infinity, a1 = -Infinity, c0 = Infinity, c1 = -Infinity;
    for (let i = 0; i < nv; i++) {
      const pa = (ring[i * 2] - cx) * ax + (ring[i * 2 + 1] - cz) * az, pc = -(ring[i * 2] - cx) * az + (ring[i * 2 + 1] - cz) * ax;
      a0 = Math.min(a0, pa); a1 = Math.max(a1, pa); c0 = Math.min(c0, pc); c1 = Math.max(c1, pc);
    }
    const plen = a1 - a0, pwid = c1 - c0;
    if (plen < 12 || pwid < 1.2 || plen > 420) continue;
    // Anliegende Gleise: Randpunkte des Bahnsteigs, die höchstens 5 m von einer Gleisachse liegen
    let kindBest = -1, hRail = null, touching = 0;
    const adj = new Map();
    for (const e of net) {
      let minD = Infinity, mi = 0;
      for (let i = 0; i < e.x.length - 1; i++) {
        const px = e.x[i], pz = e.z[i], dx = e.x[i + 1] - px, dz = e.z[i + 1] - pz, l2 = dx * dx + dz * dz;
        for (let q = 0; q < nv; q += 1) {
          const rx = ring[q * 2], rz = ring[q * 2 + 1];
          let t = l2 > 0 ? ((rx - px) * dx + (rz - pz) * dz) / l2 : 0;
          t = Math.max(0, Math.min(1, t));
          const d = Math.hypot(px + dx * t - rx, pz + dz * t - rz);
          if (d < minD) { minD = d; mi = i; }
        }
      }
      if (minD < 5) { adj.set(e, mi); touching++; if (kindBest < 0 || e.kind < kindBest) kindBest = e.kind; }
    }
    if (!touching) continue;
    // Höhe: Schienenoberkante des nächsten Gleises + Bahnsteighöhe
    let hp = 0, cnt = 0;
    for (const [e, mi] of adj) { hp += e.h[mi] + RAIL_Y; cnt++; }
    hRail = hp / cnt;
    const top = hRail + PLAT_H[kindBest] - RAIL_Y + RAIL_Y * 0;   // Oberkante Bahnsteig
    const ground = Math.min(...[...adj].map(([e, mi]) => e.h[mi])) - 0.4;
    // Doppelte Flächen (gleiche Mitte) nur einmal bauen
    if (placed.some(p => Math.hypot(p[0] - cx, p[1] - cz) < 3 && Math.abs(p[2] - plen) < 3)) continue;
    placed.push([cx, cz, plen]);
    // Oberfläche und Wände
    const flat = Array.from(ring);
    polyFill(st, flat, top, C.platform, true);
    for (let i = 0; i < nv; i++) {
      const j = (i + 1) % nv;
      const x0 = ring[i * 2], z0 = ring[i * 2 + 1], x1 = ring[j * 2], z1 = ring[j * 2 + 1];
      const l = Math.hypot(x1 - x0, z1 - z0);
      if (l < 0.05) continue;
      st.wall(x0, z0, x1, z1, Math.min(ground, hAt(x0, z0) - 0.2), top, Math.min(ground, hAt(x1, z1) - 0.2), top, C.concrete, 0, 0, 0, false);
      st.wall(x0, z0, x1, z1, Math.min(ground, hAt(x0, z0) - 0.2), top, Math.min(ground, hAt(x1, z1) - 0.2), top, C.concrete, 0, 0, 0, true);
      // Warnstreifen an der Gleiskante: Kanten, die dicht an einer Gleisachse liegen
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      let dmin = Infinity;
      for (const e of net) {
        for (let m = 0; m < e.x.length - 1; m++) {
          const px = e.x[m], pz = e.z[m], dx = e.x[m + 1] - px, dz = e.z[m + 1] - pz, l2 = dx * dx + dz * dz;
          let t = l2 > 0 ? ((mx - px) * dx + (mz - pz) * dz) / l2 : 0;
          t = Math.max(0, Math.min(1, t));
          dmin = Math.min(dmin, Math.hypot(px + dx * t - mx, pz + dz * t - mz));
        }
      }
      if (dmin < 3.4 && l > 1) {
        // nach innen zum Schwerpunkt versetzen
        const nx = -(z1 - z0) / l, nz = (x1 - x0) / l;
        const sgn = ((cx - mx) * nx + (cz - mz) * nz) >= 0 ? 1 : -1;
        const wd = 0.45, ox = nx * sgn * wd, oz = nz * sgn * wd;
        const q = st.count;
        st.v(x0, top + 0.012, z0, 0, 1, 0, 0, 0, ...C.platEdge); st.v(x1, top + 0.012, z1, 0, 1, 0, 0, 0, ...C.platEdge);
        st.v(x1 + ox, top + 0.012, z1 + oz, 0, 1, 0, 0, 0, ...C.platEdge); st.v(x0 + ox, top + 0.012, z0 + oz, 0, 1, 0, 0, 0, ...C.platEdge);
        st.i.push(q, q + 1, q + 2, q, q + 2, q + 3, q, q + 2, q + 1, q, q + 3, q + 2);
      }
    }
    const bx = ax, bz = az, nxv = -az, nzv = ax;
    const at = (a, c, y) => [cx + bx * a + nxv * c, y, cz + bz * a + nzv * c];
    const mid = (c0 + c1) / 2;
    // Dach, Stützen, Bänke (S-Bahn/Regionalbahn: lange breite Bahnsteige)
    if (kindBest <= 1 && plen > 38 && pwid > 2.4) {
      const rw = Math.min(pwid - 0.4, 6.4), roofY = top + 3.7;
      const ra0 = a0 + 6, ra1 = a1 - 6;
      if (ra1 - ra0 > 14) {
        // Dachplatte als Balken in Achsrichtung
        const p0 = at(ra0, mid, roofY), p1 = at(ra1, mid, roofY);
        beam(st, p0, p1, rw, 0.28, C.roof, [nxv, nzv]);
        beam(st, [p0[0], roofY + 0.14, p0[2]], [p1[0], roofY + 0.14, p1[2]], rw + 0.3, 0.1, C.white, [nxv, nzv]);
        for (let a = ra0 + 2; a <= ra1 - 1; a += 14) {
          const q = at(a, mid, 0);
          post(st, q[0], q[2], top, roofY, 0.22, C.post);
        }
        // Bänke und Informationssäulen
        for (let a = ra0 + 8; a < ra1 - 6; a += Math.max(18, (ra1 - ra0) / 3)) {
          const q = at(a, mid - rw * 0.2, 0);
          beam(st, [q[0], top + 0.45, q[2]], [q[0] + bx * 1.6, top + 0.45, q[2] + bz * 1.6], 0.45, 0.07, C.bench, [nxv, nzv]);
          beam(st, [q[0], top + 0.85, q[2]], [q[0] + bx * 1.6, top + 0.85, q[2] + bz * 1.6], 0.06, 0.4, C.bench, [nxv, nzv]);
        }
        for (let a = ra0 + 4; a < ra1 - 2; a += 28) {
          const q = at(a, mid + rw * 0.35, 0);
          beam(st, [q[0], top, q[2]], [q[0], top + 2.2, q[2]], 0.5, 0.18, C.dark, [nxv, nzv]);
          beam(st, [q[0], top + 1.2, q[2]], [q[0], top + 2.1, q[2]], 0.46, 0.2, C.white, [nxv, nzv]);
        }
      }
    }
    // Haltestelle für Züge: je anliegendem Gleis eine Halteposition (Mitte des Bahnsteigs, auf die Kante projiziert)
    const nm = nameNear(cx, cz);
    for (const [e, mi] of adj) {
      if (e.service || e.tunnel) continue;
      // nur Gleise, die ungefähr parallel zur Bahnsteigachse laufen
      const ex = e.x[Math.min(mi + 1, e.x.length - 1)] - e.x[mi], ez = e.z[Math.min(mi + 1, e.z.length - 1)] - e.z[mi];
      const el = Math.hypot(ex, ez) || 1;
      if (Math.abs((ex * ax + ez * az) / el) < 0.8) continue;
      // Projektion der Bahnsteigmitte auf die Kante
      let best = Infinity, bs = 0, acc = 0;
      for (let i = 0; i < e.x.length - 1; i++) {
        const px = e.x[i], pz = e.z[i], dx = e.x[i + 1] - px, dz = e.z[i + 1] - pz, l2 = dx * dx + dz * dz, ll = Math.sqrt(l2);
        let t = l2 > 0 ? ((cx - px) * dx + (cz - pz) * dz) / l2 : 0;
        t = Math.max(0, Math.min(1, t));
        const d = Math.hypot(px + dx * t - cx, pz + dz * t - cz);
        if (d < best) { best = d; bs = acc + ll * t; }
        acc += ll;
      }
      stops.push({ edge: e, s: bs, kind: e.kind, name: nm, len: plen, x: cx, z: cz });
    }
  }
  // Haltepunkte/Straßenbahnhaltestellen ohne Bahnsteigfläche: Halteposition am nächsten Gleis passender Art
  for (const p of T.stops || []) {
    if (p.cls !== 'railway') continue;
    const x = p.u * k, z = p.v * k;
    if (x < 0 || z < 0 || x > E * k || z > E * k) continue;
    if (stops.some(q => Math.hypot(q.x - x, q.z - z) < 140)) continue;
    const want = p.sub === 'tram_stop' ? 3 : p.sub === 'subway' ? 2 : -1;
    let best = null, bd = p.sub === 'tram_stop' ? 22 : 45;
    for (const e of net) {
      if (e.service || (want >= 0 && e.kind !== want) || (want < 0 && e.kind > 1)) continue;
      let acc = 0;
      for (let i = 0; i < e.x.length - 1; i++) {
        const px = e.x[i], pz = e.z[i], dx = e.x[i + 1] - px, dz = e.z[i + 1] - pz, l2 = dx * dx + dz * dz, ll = Math.sqrt(l2);
        let t = l2 > 0 ? ((x - px) * dx + (z - pz) * dz) / l2 : 0;
        t = Math.max(0, Math.min(1, t));
        const d = Math.hypot(px + dx * t - x, pz + dz * t - z);
        if (d < bd) { bd = d; best = { e, s: acc + ll * t }; }
        acc += ll;
      }
    }
    if (best) stops.push({ edge: best.e, s: best.s, kind: best.e.kind, name: p.name, len: best.e.kind === 3 ? 36 : 80, x, z, sign: true });
  }

  // ---- Bushaltestellen und Straßenbahn-Haltepfosten
  const busStops = [];
  const seenBus = [];
  for (const p of T.stops || []) {
    const isBus = p.cls === 'bus', isTram = p.cls === 'railway' && p.sub === 'tram_stop';
    if (!isBus && !isTram) continue;
    const x = p.u * k, z = p.v * k;
    if (x < 0 || z < 0 || x >= E * k || z >= E * k) continue;
    // nächste befahrbare Straße (für Busse) bzw. Straßenbahngleis
    let best = null, bd = isBus ? 26 : 14;
    if (isBus) {
      for (const r of roadEdges) {
        const rk = r.prof.rank;
        if (r.brunnel === 'tunnel' || rk < 3 || rk > 9 || r.prof.ramp) continue;
        for (let i = 0; i < r.x.length - 1; i++) {
          const px = r.x[i], pz = r.z[i], dx = r.x[i + 1] - px, dz = r.z[i + 1] - pz, l2 = dx * dx + dz * dz;
          let t = l2 > 0 ? ((x - px) * dx + (z - pz) * dz) / l2 : 0;
          t = Math.max(0, Math.min(1, t));
          const d = Math.hypot(px + dx * t - x, pz + dz * t - z);
          if (d < bd) { bd = d; best = { r, i, t, qx: px + dx * t, qz: pz + dz * t, dx, dz }; }
        }
      }
    } else {
      for (const e of net) {
        if (e.kind !== 3) continue;
        for (let i = 0; i < e.x.length - 1; i++) {
          const px = e.x[i], pz = e.z[i], dx = e.x[i + 1] - px, dz = e.z[i + 1] - pz, l2 = dx * dx + dz * dz;
          let t = l2 > 0 ? ((x - px) * dx + (z - pz) * dz) / l2 : 0;
          t = Math.max(0, Math.min(1, t));
          const d = Math.hypot(px + dx * t - x, pz + dz * t - z);
          if (d < bd) { bd = d; best = { r: e, i, t, qx: px + dx * t, qz: pz + dz * t, dx, dz }; }
        }
      }
    }
    if (!best) continue;
    const l = Math.hypot(best.dx, best.dz) || 1, dx = best.dx / l, dz = best.dz / l;
    const rxv = -dz, rzv = dx;
    let side = (x - best.qx) * rxv + (z - best.qz) * rzv;
    const hwRoad = isBus ? best.r.prof.width / 2 : 1.5;
    // Doppelte Punkte (zwei Einträge für dieselbe Haltestelle auf derselben Seite) überspringen
    if (seenBus.some(q => Math.hypot(q[0] - x, q[1] - z) < 6)) continue;
    seenBus.push([x, z]);
    const sgn = side >= 0 ? 1 : -1;
    const off = Math.max(Math.abs(side), hwRoad + (isBus ? 1.0 : 1.6));
    const px = best.qx + rxv * off * sgn, pz = best.qz + rzv * off * sgn;
    // Höhe: Straße an der Stelle + Bordstein
    let py;
    if (isBus) {
      const r = best.r;
      py = r.h[best.i] + (r.h[best.i + 1] - r.h[best.i]) * best.t + roadLift(r) + (urban > 0.3 && r.prof.rank >= 4 && r.prof.rank <= 8 ? 0.14 : 0);
      if (urban <= 0.3 || r.prof.rank > 8) py = Math.max(py - 0.06, hAt(px, pz));
      if (off > hwRoad + 3) py = hAt(px, pz);
    } else py = hAt(px, pz);
    // Fahrtrichtung, in der Busse hier halten: rechts der Fahrbahn (Linksverkehr: links)
    let dir = (lht ? -sgn : sgn) > 0 ? 1 : -1;
    if (isBus) {
      const ow = best.r.prof.oneway || 0;
      if (ow) dir = ow;
      let acc = 0;
      for (let i = 0; i < best.i; i++) acc += Math.hypot(best.r.x[i + 1] - best.r.x[i], best.r.z[i + 1] - best.r.z[i]);
      acc += l * best.t;
      busStops.push({ edge: best.r, s: acc, dir, name: p.name, x: px, z: pz });
    }
    // Mast mit Haltestellenschild (gelbe Scheibe, grünes H) und – in der Stadt – Wartehäuschen
    post(st, px, pz, py, py + 3.1, 0.07, C.post);
    const sx = px - rxv * sgn * 0.0, sz = pz - rzv * sgn * 0.0;
    // Scheibe zur Fahrbahn bzw. zum Verkehr hin ausgerichtet: Fläche in Fahrtrichtung
    for (const sf of [-1, 1]) {
      const ox = dx * 0.04 * sf, oz = dz * 0.04 * sf;
      const q = st.count, rr = 0.3, y0 = py + 2.55;
      for (let a = 0; a <= 12; a++) {
        const an = a / 12 * Math.PI * 2;
        st.v(sx + ox + rxv * Math.cos(an) * rr, y0 + Math.sin(an) * rr, sz + oz + rzv * Math.cos(an) * rr, dx * sf, 0, dz * sf, 0, 0, ...C.signY);
      }
      st.v(sx + ox, y0, sz + oz, dx * sf, 0, dz * sf, 0, 0, ...C.signY);
      const ctr = q + 13;
      for (let a = 0; a < 12; a++) { if (sf > 0) st.i.push(ctr, q + a, q + a + 1); else st.i.push(ctr, q + a + 1, q + a); }
      // H
      const hOff = (u, v, w, h) => {
        const x0 = sx + ox + dx * 0.012 * sf + rxv * u, z0 = sz + oz + dz * 0.012 * sf + rzv * u;
        beam(st, [x0, y0 + v - h / 2, z0], [x0, y0 + v + h / 2, z0], w, 0.012, C.signG, [rxv, rzv]);
      };
      hOff(-0.1, 0, 0.05, 0.28); hOff(0.1, 0, 0.05, 0.28); hOff(0, 0, 0.2, 0.05);
    }
    if (isBus && urban > 0.25 && rnd() < 0.7 && off < hwRoad + 5) {
      // Wartehäuschen hinter dem Mast, Rückwand zur Straße abgewandt
      const sh = -sgn;   // Richtung zur Straße = sh * r
      const cxs = px + rxv * sgn * 0.9 + dx * 2.2, czs = pz + rzv * sgn * 0.9 + dz * 2.2;
      const wallX = cxs + rxv * sgn * 0.8, wallZ = czs + rzv * sgn * 0.8;
      void sh;
      beam(st, [wallX - dx * 1.6, py + 1.1, wallZ - dz * 1.6], [wallX + dx * 1.6, py + 1.1, wallZ + dz * 1.6], 0.04, 2.0, C.glass, [rxv, rzv]);
      beam(st, [cxs - dx * 1.8, py + 2.4, czs - dz * 1.8], [cxs + dx * 1.8, py + 2.4, czs + dz * 1.8], 1.9, 0.1, C.roof, [rxv, rzv]);
      for (const f of [-1, 1]) {
        post(st, cxs + dx * 1.7 * f - rxv * sgn * 0.7, czs + dz * 1.7 * f - rzv * sgn * 0.7, py, py + 2.4, 0.07, C.post);
        post(st, wallX + dx * 1.7 * f, wallZ + dz * 1.7 * f, py, py + 2.4, 0.07, C.post);
      }
      beam(st, [wallX - dx * 0.7, py + 0.47, wallZ - dz * 0.7], [wallX + dx * 0.7, py + 0.47, wallZ + dz * 0.7], 0.4, 0.06, C.bench, [rxv, rzv]);
    }
  }

  return { track, struct: st, stops, busStops };
}

// ------------------------------------------------------------------ Pakete für den Hauptthread
// Gegengleis erkennen: liegt links/rechts ein paralleles Gleis (2,4–11 m), darf in Rechtsverkehr nur das rechte Gleis
// in Fahrtrichtung befahren werden. Ergebnis je Kante: 0 beide Richtungen, +1 nur vorwärts, -1 nur rückwärts.
function dirRules(edges) {
  const CELL = 14, key = (cx, cz) => cx * 100003 + cz;
  const grid = new Map(), segE = [], segI = [];
  edges.forEach((e, ei) => {
    if (e.service) return;
    for (let i = 0; i < e.x.length - 1; i++) {
      const id = segE.length; segE.push(ei); segI.push(i);
      const x0 = Math.floor(Math.min(e.x[i], e.x[i + 1]) / CELL), x1 = Math.floor(Math.max(e.x[i], e.x[i + 1]) / CELL);
      const z0 = Math.floor(Math.min(e.z[i], e.z[i + 1]) / CELL), z1 = Math.floor(Math.max(e.z[i], e.z[i + 1]) / CELL);
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const kk = key(cx, cz); let a = grid.get(kk); if (!a) grid.set(kk, a = []); a.push(id); }
    }
  });
  return edges.map((e, ei) => {
    if (e.service || e.x.length < 2) return 0;
    let len = 0; const cum = [0];
    for (let i = 0; i < e.x.length - 1; i++) { len += Math.hypot(e.x[i + 1] - e.x[i], e.z[i + 1] - e.z[i]); cum.push(len); }
    if (len < 8) return 0;
    const m = Math.max(3, Math.ceil(len / 20));
    let L = 0, R = 0;
    for (let j = 0; j < m; j++) {
      const d = len * (j + 0.5) / m;
      let i = 0; while (i < cum.length - 2 && cum[i + 1] < d) i++;
      const f = (d - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i]);
      const px = e.x[i] + (e.x[i + 1] - e.x[i]) * f, pz = e.z[i] + (e.z[i + 1] - e.z[i]) * f;
      let tx = e.x[i + 1] - e.x[i], tz = e.z[i + 1] - e.z[i]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      let bl = 99, br = 99;
      const cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const ids = grid.get(key(cx + a, cz + b)); if (!ids) continue;
        for (const id of ids) {
          const eo = segE[id]; if (eo === ei) continue;
          const o = edges[eo], k2 = segI[id];
          const sx = o.x[k2 + 1] - o.x[k2], sz = o.z[k2 + 1] - o.z[k2], l2 = sx * sx + sz * sz, sl = Math.sqrt(l2);
          if (sl < 1e-6 || Math.abs((sx * tx + sz * tz) / sl) < 0.92) continue;
          let t = ((px - o.x[k2]) * sx + (pz - o.z[k2]) * sz) / l2; t = Math.max(0, Math.min(1, t));
          const qx = o.x[k2] + sx * t - px, qz = o.z[k2] + sz * t - pz, dd = Math.hypot(qx, qz);
          if (dd < 2.4 || dd > 11) continue;
          // rechts in Fahrtrichtung (x Ost, z Süd): (-tz, tx)
          if (tx * qz - tz * qx > 0) br = Math.min(br, dd); else bl = Math.min(bl, dd);
        }
      }
      if (bl < 99) L++; if (br < 99) R++;
    }
    const fl = L / m, fr = R / m;
    if (fl >= 0.35 && fr < 0.2) return 1;
    if (fr >= 0.35 && fl < 0.2) return -1;
    return 0;
  });
}

export function packTransit(prep, built, roadIndexOf) {
  const rules = dirRules(prep.edges);
  const rails = prep.edges.map((e, idx) => {
    e.idx = idx;
    const n = e.x.length;
    const pts = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pts[i * 3] = e.x[i]; pts[i * 3 + 1] = e.h[i] + RAIL_Y; pts[i * 3 + 2] = e.z[i]; }
    // Bahnübergänge (Gleis kreuzt Straße auf gleicher Höhe): x, z, halbe Straßenbreite
    const cr = [];
    if (e.kind <= 1 && !e.emb) for (const c of e.cross || []) cr.push(c.x, c.z, c.w);
    return { pts, keyA: e.keyA, keyB: e.keyB, clipA: e.clipA, clipB: e.clipB, kind: e.kind, tunnel: e.tunnel ? 1 : 0, bridge: e.bridge ? 1 : 0, service: e.service ? 1 : 0, emb: e.emb ? 1 : 0, speed: SPEED[e.kind], latAcc: LATACC[e.kind], dirRule: rules[idx], cross: Float32Array.from(cr) };
  });
  const stops = built.stops.filter(s => s.edge.idx !== undefined).map(s => ({ edge: s.edge.idx, s: s.s, kind: s.kind, name: s.name, len: s.len }));
  const bus = built.busStops.map(b => ({ edge: roadIndexOf(b.edge), s: b.s, dir: b.dir, name: b.name })).filter(b => b.edge >= 0);
  return { rails, stops, bus };
}
