// Geländemesh einer Kachel aus Höhendaten, an Straßen angepasst (Einschnitte/Dämme)
import { TILE_M } from '../shared/geo.js';
import { demHeight } from './dem.js';
import { axisVectors } from './junctions.js';
import { PARK_W } from '../shared/roadclasses.js';

// Räumlicher Index für Straßensegmente (lokale Meter)
export class SegGrid {
  constructor(size, cell) {
    this.cell = cell; this.n = Math.ceil(size / cell) + 2; this.cells = new Map(); this.segs = [];
  }
  add(seg, pad) {
    const idx = this.segs.length; this.segs.push(seg);
    const c = this.cell;
    const x0 = Math.floor((Math.min(seg.ax, seg.bx) - pad) / c), x1 = Math.floor((Math.max(seg.ax, seg.bx) + pad) / c);
    const z0 = Math.floor((Math.min(seg.az, seg.bz) - pad) / c), z1 = Math.floor((Math.max(seg.az, seg.bz) + pad) / c);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const k = x * 4096 + z;
      let a = this.cells.get(k); if (!a) this.cells.set(k, a = []); a.push(idx);
    }
  }
  query(x, z) { return this.cells.get(Math.floor(x / this.cell) * 4096 + Math.floor(z / this.cell)); }
}

// Tunnel mit Portalen (keine kurzen Durchfahrten): Höhe der Röhre je Straßenart, darüber mindestens etwas Erde
export const tubeHeight = (e) => e.prof.rank <= 2 && e.prof.cls === 'service' ? 3.2 : e.prof.rank <= 4 ? 4.2 : e.prof.rank >= 8 ? 5.3 : 4.8;   // Tiefgaragen, Feldwege und Nebenstraßen sind niedriger
export const tubeCover = (e) => tubeHeight(e) + 0.8;
export function tunnelPortals(edges) {
  // Portal = Ende einer Tunnelkante, an dem eine Straße außerhalb des Tunnels anschließt
  const open = new Set();
  for (const e of edges) if (e.brunnel !== 'tunnel') { open.add(e.keyA); open.add(e.keyB); }
  const list = [];
  for (const e of edges) {
    if (e.brunnel !== 'tunnel') continue;
    e._openA = open.has(e.keyA); e._openB = open.has(e.keyB);
    if (!e.info || !e.info.chain || e.info.chain.L < 60) continue;
    const n = e.x.length;
    for (const [i, j, ok] of [[0, 1, e._openA], [n - 1, n - 2, e._openB]]) {
      if (!ok) continue;
      let dx = e.x[j] - e.x[i], dz = e.z[j] - e.z[i];
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      list.push({ x: e.x[i], z: e.z[i], dx, dz, hw: e.prof.width / 2 });
    }
  }
  return list;
}

// rim: Straßenstücke gleich hinter der Kachelgrenze (net.js), damit die Randpunkte in beiden Kacheln gleich hoch liegen
// water: Gewässer (water.js), das Gelände richtet sich am Ufer nach ihrem Spiegel
// Wege nach ihrem Abstand: Am Kachelrand muss die Auswahl in beiden Kacheln gleich ausgehen, egal in welcher Reihenfolge sie die Wege kennen
function sortiert(segs, cand, x, z) {
  const L = []; for (const i of cand) { const s = segs[i], dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz, t = l2 > 0 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2)) : 0; L.push([Math.round(Math.hypot(s.ax + dx * t - x, s.az + dz * t - z) * 20), s.ha + (s.hb - s.ha) * t, i]); }
  return L.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(q => q[2]);
}

export function buildTerrain(tx, ty, s, N, own, extraSegs, rim = null, water = null, dikes = null) {
  const edges = rim && rim.length ? own.concat(rim) : own;
  const size = TILE_M * s;
  const cs = size / N;
  const mPerLocal = 1 / s;
  const mx0 = tx * TILE_M, my0 = ty * TILE_M;
  const grid = new SegGrid(size, 24);
  const full = Math.min(cs * 0.75, 6), fade = Math.min(cs * 1.75, 14);
  // Flache Tunnelabschnitte (v. a. hinter den Portalen): Gelände bis über die Röhre anheben, sonst liegt der Boden in der Röhre
  tunnelPortals(edges);
  const tgrid = new SegGrid(size, 24);
  const tFull = 1.0 + Math.min(cs, 8), tFade = Math.max(8, cs * 1.5);
  for (const e of edges) {
    if (e.brunnel !== 'tunnel' || !e.info || !e.info.chain || e.info.chain.L < 60) continue;
    const hw = e.prof.width / 2, n = e.x.length;
    for (let i = 0; i < n - 1; i++) {
      if (e.hT[i] - e.h[i] > tubeCover(e) + 3 && e.hT[i + 1] - e.h[i + 1] > tubeCover(e) + 3 && !(water && water.W.near(e.x[i], e.z[i], 4))) continue;   // tief genug (am Ufer liegt das Gelände tiefer als in den Höhendaten)
      if (water && water.at(e.x[i], e.z[i]) < -0.5 && water.at(e.x[i + 1], e.z[i + 1]) < -0.5) continue;   // unter dem Wasser
      tgrid.add({ ax: e.x[i], az: e.z[i], bx: e.x[i + 1], bz: e.z[i + 1], ha: e.h[i] + tubeCover(e), hb: e.h[i + 1] + tubeCover(e), hw,
        openA: i === 0 && e._openA, openB: i === n - 2 && e._openB }, hw + tFull + tFade);
    }
  }
  const decks = [];   // Brückenfahrbahnen: Darüber darf kein Gelände ragen
  for (const e of edges) {
    if (e.brunnel === 'tunnel') continue;
    const hw0 = e.prof.width / 2;
    for (let i = 0; i < e.x.length - 1; i++) {
      if (e.tro && e.tro[i] && e.tro[i + 1]) continue;   // Einschnitt: wird ausgeschnitten (trough.js)
      if (e.dk && e.dk[i] && e.dk[i + 1]) continue;   // auf dem Deich: Den Erdkörper darunter baut dikes.js
      const hw = hw0 + Math.max(e.xl ? Math.max(e.xl[i], e.xl[i + 1]) : 0, e.xr ? Math.max(e.xr[i], e.xr[i + 1]) : 0);
      if (e.brunnel === 'bridge') decks.push({ ax: e.x[i], az: e.z[i], bx: e.x[i + 1], bz: e.z[i + 1], ha: e.h[i] - 0.2, hb: e.h[i + 1] - 0.2, hw, rank: 9 });
      // Brücken nur an den Enden (dicht über Grund) anpassen
      if ((e.h[i] - e.hT[i] > (e.brunnel === 'bridge' ? 2.0 : 3.5) || e.h[i + 1] - e.hT[i + 1] > (e.brunnel === 'bridge' ? 2.0 : 3.5))) continue; // hochgelegte Rampen: Stützwand statt Erddamm
      grid.add({ ax: e.x[i], az: e.z[i], bx: e.x[i + 1], bz: e.z[i + 1], ha: e.h[i], hb: e.h[i + 1], hw, rank: e.prof.rank, wk: e.walk ? e.walk.tw + (e.walk.park ? PARK_W : 0) : 0 }, hw + fade);
    }
  }
  // Gleise (Einschnitte und Dämme, Tunnelrampen) wie Straßen
  if (extraSegs) for (const sg of extraSegs) grid.add(sg, sg.hw + fade + (sg.area ? cs * 1.1 : 0));
  const V = N + 1;
  const heights = new Float32Array(V * V), raw = (i, j) => { const h = demHeight(mx0 + i * cs * mPerLocal, my0 + j * cs * mPerLocal); return dikes ? dikes.trim(i * cs, j * cs, h) : h; };
  for (let j = 0; j < V; j++) {
    for (let i = 0; i < V; i++) {
      const x = i * cs, z = j * cs;
      let h = raw(i, j); if (water) h = water.shape(i, j, h, raw);
      const cand = grid.query(x, z);
      let sideW = 0; const rand = i === 0 || j === 0 || i === N || j === N;   // Gewicht einer Straße, neben der der Punkt liegt (nicht hinter ihrem Ende)
      if (cand) {
        let bestW = 0, bestH = 0, bestD = Infinity;
        for (const si of rand ? sortiert(grid.segs, cand, x, z) : cand) {
          const sg = grid.segs[si]; if (rand && sg.own) continue;   // die Nachbarkachel kennt es nicht: Dort entstünde ein Riss
          const dx = sg.bx - sg.ax, dz = sg.bz - sg.az; const l2 = dx * dx + dz * dz;
          let t = l2 > 0 ? ((x - sg.ax) * dx + (z - sg.az) * dz) / l2 : 0;
          const beside = t > 0 && t < 1;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          let d = Math.hypot(sg.ax + dx * t - x, sg.az + dz * t - z);
          const hw = sg.area ? sg.hw + cs * 1.1 : sg.hw, lim0 = hw + full, lim1 = hw + fade;   // Fläche (Brunnenbecken): alle Rasterpunkte ringsum
          if (d > lim1) continue;
          const w = d <= lim0 ? 1 : 1 - (d - lim0) / (lim1 - lim0);
          if (sg.area) d = Math.max(0, d - sg.hw) - 1;   // innen gewinnt sie
          if (beside && w > sideW) sideW = w;
          const hh = sg.ha + (sg.hb - sg.ha) * t - (sg.lift ?? 0.3);
          // bei Überlagerung (Kreuzung auf zwei Ebenen) gewinnt die tiefere Straße – kein Erddamm über der unteren Fahrbahn
          if (bestW === 0 || w > bestW + 0.25 || (w > bestW - 0.25 && hh < bestH - 1.5) || (Math.abs(w - bestW) <= 0.25 && Math.abs(hh - bestH) <= 1.5 && d < bestD)) { bestW = w; bestD = d; bestH = hh; }
        }
        if (bestW > 0) h = h + (bestH - h) * bestW;
      }
      const tc = tgrid.query(x, z), ds = tc && water ? water.at(x, z) : 60;   // am Ufer läuft die Überdeckung schneller aus
      if (tc && sideW < 1 && ds > 0) {
        let need = h; const fadeT = tFade * Math.max(0.15, Math.min(1, ds / 45));
        for (const si of tc) {
          const sg = tgrid.segs[si];
          const dx = sg.bx - sg.ax, dz = sg.bz - sg.az; const l2 = dx * dx + dz * dz;
          let t = l2 > 0 ? ((x - sg.ax) * dx + (z - sg.az) * dz) / l2 : 0;
          if ((t < 0 && sg.openA) || (t > 1 && sg.openB)) continue;   // vor dem Portal bleibt es offen
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const d = Math.hypot(sg.ax + dx * t - x, sg.az + dz * t - z);
          const lim0 = sg.hw + tFull, lim1 = lim0 + fadeT;
          if (d > lim1) continue;
          const u = d <= lim0 ? 1 : 1 - (d - lim0) / fadeT, w = u * u * (3 - 2 * u);
          const hh = sg.ha + (sg.hb - sg.ha) * t;
          if (hh > h) need = Math.max(need, h + (hh - h) * w);
        }
        h += (need - h) * (1 - sideW);
      }
      heights[j * V + i] = h;
    }
  }
  const t = { heights, N, cs, size };
  settleRim(t, [grid.segs, decks]); settle(t, grid.segs); settle(t, decks);
  return t;
}

const gapOf = (s) => s.lift < 0.1 ? 0.03 : s.rank <= 4 && s.ground ? 0.34 : 0.1;   // so tief liegt das Gelände mindestens unter dem Weg

// Kachelrand: Die Randlinie darf keinen Weg zudecken, der sie kreuzt oder an ihr liegt. Gerechnet wird nur mit der Linie selbst und den Wegen
// beiderseits, dann kommt in beiden Kacheln dasselbe heraus. Die Ecken bleiben (sie gehören vier Kacheln).
function settleRim(t, lists) {
  const { heights, N, cs, size } = t, V = N + 1, K = 16, m = N * K, ds = cs / K, cap = new Float32Array(m + 1);
  for (const [at0, step, vert, pos] of [[0, 1, false, 0], [N * V, 1, false, size], [0, V, true, 0], [N, V, true, size]]) {
    cap.fill(Infinity); let any = false;
    for (const segs of lists) for (const s of segs) {
      if (s.own) continue; const hs = (s.hs ?? s.hw) + 0.15, au = vert ? s.az : s.ax, bu = vert ? s.bz : s.bx, av = (vert ? s.ax : s.az) - pos, bv = (vert ? s.bx : s.bz) - pos; if (Math.min(av, bv) > hs || Math.max(av, bv) < -hs) continue;
      const du = bu - au, dv = bv - av, l2 = du * du + dv * dv, g = gapOf(s); if (l2 < 1e-4) continue;
      for (let q = Math.max(0, Math.ceil((Math.min(au, bu) - hs) / ds)), e = Math.min(m, Math.floor((Math.max(au, bu) + hs) / ds)); q <= e; q++) {
        const u = q * ds, f = Math.max(0, Math.min(1, ((u - au) * du - av * dv) / l2)); if (Math.hypot(au + du * f - u, av + dv * f) > hs) continue; any = true; cap[q] = Math.min(cap[q], s.ha + (s.hb - s.ha) * f - g);
      }
    }
    if (any) for (let pass = 0; pass < 4; pass++) {
      let hit = false;
      for (let q = 1; q < m; q++) {
        if (cap[q] === Infinity) continue; const i = Math.min(N - 1, Math.floor(q / K)), f = q / K - i, a = at0 + i * step, b = a + step, over = heights[a] * (1 - f) + heights[b] * f - cap[q]; if (over < 0.01) continue;
        const wa = i > 0 ? 1 - f : 0, wb = i + 1 < N ? f : 0, sum = wa * wa + wb * wb; if (sum < 0.02) continue; hit = true; heights[a] -= Math.min(over * 1.5, over * wa / sum); heights[b] -= Math.min(over * 1.5, over * wb / sum);
      }
      if (!hit) break;
    }
  }
}

// Das Raster ist grob: Zwischen zwei Stützpunkten kann das Gelände über eine Fahrbahn oder ein Gleis hinausragen. Solche Stellen werden
// abgesenkt, bis sie knapp unter dem Weg liegen, auch unter seinen Gehwegen (s.wk: deren Breite; Randpunkte bleiben hier, sie gehören auch der Nachbarkachel; siehe settleRim).
function settle(t, segs) {
  const { heights, N, cs, size } = t, V = N + 1, W = [0, 0, 0], K = [0, 0, 0];
  for (let pass = 0; pass < 3; pass++) {
    let hit = 0;
    for (const s of segs) {
      const dx = s.bx - s.ax, dz = s.bz - s.az, l = Math.hypot(dx, dz); if (l < 0.01) continue; const m = Math.max(1, Math.ceil(l / (cs * 0.3))), nx = -dz / l, nz = dx / l, hs = s.hs ?? s.hw, gap = gapOf(s), side = s.wk ? 1 + s.wk / hs : 1, no = s.wk ? 5 : 3;
      for (let q = 0; q <= m; q++) for (let k = 0; k < no; k++) {
        const o = k < 3 ? k - 1 : k === 3 ? -side : side, f = q / m, x = s.ax + dx * f + nx * hs * o, z = s.az + dz * f + nz * hs * o; if (x < 0 || z < 0 || x >= size || z >= size) continue;
        const fx = x / cs, fz = z / cs, i = Math.min(N - 1, Math.floor(fx)), j = Math.min(N - 1, Math.floor(fz)), u = fx - i, w = fz - j; let h = 0, sum = 0;
        if (u + w <= 1) { K[0] = j * V + i; K[1] = K[0] + 1; K[2] = K[0] + V; W[0] = 1 - u - w; W[1] = u; W[2] = w; } else { K[0] = (j + 1) * V + i + 1; K[1] = K[0] - 1; K[2] = j * V + i + 1; W[0] = u + w - 1; W[1] = 1 - u; W[2] = 1 - w; }
        for (let a = 0; a < 3; a++) h += heights[K[a]] * W[a]; const over = h - (s.ha + (s.hb - s.ha) * f - (k < 3 ? gap : -0.16)); if (over < 0.01) continue;
        for (let a = 0; a < 3; a++) { const c = K[a] % V, r = (K[a] - c) / V; if (c === 0 || r === 0 || c === N || r === N) continue; sum += W[a] * W[a]; } if (sum < 1e-3) continue; hit++;
        for (let a = 0; a < 3; a++) { const c = K[a] % V, r = (K[a] - c) / V; if (c === 0 || r === 0 || c === N || r === N) continue; heights[K[a]] -= Math.min(over * 1.5, over * W[a] / sum); }
      }
    }
    if (!hit) break;
  }
}

// Höhe aus dem Raster (gleiche Dreiecksteilung wie das Mesh)
export function gridHeight(t, x, z) {
  const { heights, N, cs } = t;
  const V = N + 1;
  let fx = x / cs, fz = z / cs;
  fx = Math.max(0, Math.min(N - 1e-6, fx)); fz = Math.max(0, Math.min(N - 1e-6, fz));
  const i = Math.floor(fx), j = Math.floor(fz);
  const u = fx - i, w = fz - j;
  const a = heights[j * V + i], b = heights[j * V + i + 1], c = heights[(j + 1) * V + i], d = heights[(j + 1) * V + i + 1];
  if (u + w <= 1) return a + (b - a) * u + (c - a) * w;
  return d + (c - d) * (1 - u) + (b - d) * (1 - w);
}

// Erdreich: grobe Fläche, die überall unter Gelände, Fahrbahnen, Gleisen und Röhren bleibt. Durch eine Lücke im Boden sieht man dann Erde
// und nicht den Himmel
export function underground(t, ways, water = null, n = 24) {
  const { heights, N, cs, size } = t, V = n + 1, q = size / n, y = new Float32Array(V * V).fill(Infinity), cell = (v) => Math.max(0, Math.min(n - 1, Math.floor(v / q)));
  const put = (x, z, h) => { const k = cell(z) * V + cell(x); if (h < y[k]) y[k] = h; if (h < y[k + 1]) y[k + 1] = h; if (h < y[k + V]) y[k + V] = h; if (h < y[k + V + 1]) y[k + V + 1] = h; };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const k = j * (N + 1) + i, l = water ? water.lev[k] : NaN; put(i * cs, j * cs, Math.min(heights[k] - 3, l === l ? l - 2.6 : Infinity)); }
  for (const e of ways) if (e.h) for (let i = 0; i + 1 < e.x.length; i++) {
    const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], m = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 15)); for (let k = 0; k <= m; k++) { const f = k / m, x = e.x[i] + dx * f, z = e.z[i] + dz * f, h = e.h[i] + (e.h[i + 1] - e.h[i]) * f - 4; put(x - 14, z, h); put(x + 14, z, h); put(x, z - 14, h); put(x, z + 14, h); }
  }
  const pos = new Float32Array(V * V * 3), nor = new Int8Array(V * V * 3), idx = new Uint16Array(n * n * 6); let o = 0;
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const k = j * V + i; pos[k * 3] = i * q; pos[k * 3 + 1] = y[k]; pos[k * 3 + 2] = j * q; nor[k * 3 + 1] = 127; if (i < n && j < n) { idx.set([k, k + V, k + 1, k + 1, k + V, k + V + 1], o); o += 6; } }
  return { position: pos, normal: nor, index: idx };
}

// soil: zusätzliche Böschungsflächen (MeshBuf) mit demselben Boden
// cuts: Vierecke, in denen das Gelände ausgeschnitten wird (Einschnitte)
// water: Wo Wasser ist, fehlt das Gelände; an der Uferlinie ist es zugeschnitten
export function terrainMesh(t, edges, soil = null, cuts = null, water = null) {
  const { heights, N, cs, size } = t;
  const V = N + 1;
  const skirtCount = 4 * V;
  const total = V * V + skirtCount;
  const pos = new Float32Array(total * 3);
  const nor = new Int8Array(total * 3);
  const uv = new Float32Array(total * 2);
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
    const k = j * V + i;
    pos[k * 3] = i * cs; pos[k * 3 + 1] = heights[k]; pos[k * 3 + 2] = j * cs;
    const hl = heights[j * V + Math.max(0, i - 1)], hr = heights[j * V + Math.min(N, i + 1)];
    const hu = heights[Math.max(0, j - 1) * V + i], hd = heights[Math.min(N, j + 1) * V + i];
    const dx = (i > 0 && i < N) ? 2 * cs : cs, dz = (j > 0 && j < N) ? 2 * cs : cs;
    let nx = -(hr - hl) / dx, nz = -(hd - hu) / dz, ny = 1;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    nor[k * 3] = Math.round(nx * 127); nor[k * 3 + 1] = Math.round(ny * 127); nor[k * 3 + 2] = Math.round(nz * 127);
    uv[k * 2] = i / N; uv[k * 2 + 1] = j / N;
  }
  // Gelände, das in einer Tunnelröhre läge (unter der Decke), wird herausgeschnitten. Vor den Portalen langer Tunnel
  // zusätzlich der Streifen über der Zufahrt: dort steigt die grobe Geländezelle vom Vorplatz auf die Überdeckung an.
  const boxes = edges ? (t.boxes || tunnelBoxes(edges, cs, t)).slice() : [], tubes = boxes.slice(); if (cuts) boxes.push(...cuts);
  const bgrid = boxes.length > 24 ? new SegGrid(size, 40) : null; if (bgrid) for (const B of boxes) bgrid.add({ ax: B.x0, az: B.z0, bx: B.x1, bz: B.z1, B }, 0);
  const idx = [], ex = [], exIdx = [];
  const vert = k => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2], nor[k * 3] / 127, nor[k * 3 + 1] / 127, nor[k * 3 + 2] / 127, uv[k * 2], uv[k * 2 + 1]];
  // Dreieck gegen die Schnittkörper; false: Es berührt keinen
  const carve = (A, B, C) => {
    const x0 = Math.min(A[0], B[0], C[0]), x1 = Math.max(A[0], B[0], C[0]), z0 = Math.min(A[2], B[2], C[2]), z1 = Math.max(A[2], B[2], C[2]), y0 = Math.min(A[1], B[1], C[1]);
    const pool = bgrid ? nearBoxes(bgrid, x0, z0, x1, z1) : boxes, near = pool.filter(B => B.x1 > x0 && B.x0 < x1 && B.z1 > z0 && B.z0 < z1 && (B.top === undefined || y0 < B.top)); if (!near.length) return false;
    const pieces = cutTriangle([A, B, C], near); if (!pieces) return false;
    for (const poly of pieces) { const base = ex.length; for (const q of poly) ex.push(q); for (let m = 1; m < poly.length - 1; m++) exIdx.push(base, base + m, base + m + 1); }
    return true;
  };
  const tri = (a, b, c) => { if (!boxes.length || !carve(vert(a), vert(b), vert(c))) idx.push(a, b, c); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * V + i, b = a + 1, c = a + V, d = c + 1, w = water ? water.cell[j * N + i] : 0; if (w === 1) continue;
    if (!w) { tri(a, c, b); tri(b, c, d); continue; }
    const own = water.land.get(j * N + i), A = vert(a), B = vert(b), C = vert(c), E = vert(d);
    for (let h = 0; h < 2; h++) {
      const T = own[h]; if (!T) continue; const seen = new Map(), at = (x, z) => { const u = x / cs - i, w = z / cs - j; return h ? E.map((v, k) => v + (C[k] - v) * (1 - u) + (B[k] - v) * (1 - w)) : A.map((v, k) => v + (B[k] - v) * u + (C[k] - v) * w); };
      const put = (q) => { const key = T[q] * 1e5 + T[q + 1]; let v = seen.get(key); if (!v) seen.set(key, v = [at(T[q], T[q + 1]), -1]); return v; }, id = (v) => { if (v[1] < 0) { v[1] = ex.length; ex.push(v[0]); } return v[1]; };
      for (let q = 0; q < T.length; q += 6) { const u = put(q), v = put(q + 2), w = put(q + 4); if (!boxes.length || !carve(u[0], v[0], w[0])) exIdx.push(id(u), id(v), id(w)); }
    }
  }
  // Schürzen an den Rändern gegen Ritzen zwischen Kacheln
  const holes = [];
  if (edges) for (const e of edges) {
    if (e.brunnel !== 'tunnel') continue;
    const r = e.prof.width / 2 + 4;
    for (let i = 0; i < e.x.length; i++) {
      const x = e.x[i], z = e.z[i];
      if (Math.min(x, z, size - x, size - z) < 12) holes.push({ x, z, r });
    }
  }
  let sk = V * V;
  const edgeLists = [
    Array.from({ length: V }, (_, i) => i),                          // Nord
    Array.from({ length: V }, (_, i) => N * V + (N - i)),            // Süd (umgekehrt)
    Array.from({ length: V }, (_, j) => (N - j) * V),                // West (umgekehrt)
    Array.from({ length: V }, (_, j) => j * V + N),                  // Ost
  ];
  for (const list of edgeLists) {
    const start = sk;
    for (const k of list) {
      pos[sk * 3] = pos[k * 3]; pos[sk * 3 + 1] = pos[k * 3 + 1] - 6; pos[sk * 3 + 2] = pos[k * 3 + 2];
      nor[sk * 3] = nor[k * 3]; nor[sk * 3 + 1] = nor[k * 3 + 1]; nor[sk * 3 + 2] = nor[k * 3 + 2];
      uv[sk * 2] = uv[k * 2]; uv[sk * 2 + 1] = uv[k * 2 + 1];
      sk++;
    }
    for (let q = 0; q < list.length - 1; q++) {
      const a = list[q], b = list[q + 1], c = start + q, d = start + q + 1;
      // nicht dort, wo ein Tunnel die Kachelgrenze unterquert (Schürze würde die Röhre verschließen)
      if (holes.length) {
        const mx = (pos[a * 3] + pos[b * 3]) / 2, mz = (pos[a * 3 + 2] + pos[b * 3 + 2]) / 2;
        let skip = false;
        for (const hp of holes) if (Math.hypot(hp.x - mx, hp.z - mz) < hp.r + cs) { skip = true; break; }
        if (skip) continue;
      }
      // … und nicht quer durch einen Einschnitt, der über die Grenze läuft
      let gaps = cuts ? gapsIn(cuts, pos[a * 3], pos[a * 3 + 2], pos[b * 3], pos[b * 3 + 2]) : null;
      if (water) { const w = water.gaps(pos[a * 3], pos[a * 3 + 2], pos[b * 3], pos[b * 3 + 2]); if (w.length) gaps = gaps && gaps.length ? [...gaps, ...w].sort((p, q) => p[0] - q[0]) : w; }   // … noch über dem Wasser
      if (gaps && gaps.length) {
        const A = vert(a), B = vert(b), at = (f, y) => { const p = A.map((v, i) => v + (B[i] - v) * f); p[1] -= y; return p; }; let from = 0;
        for (const [g0, g1] of [...gaps, [1, 1]]) { if (g0 > from + 1e-3) { const o = ex.length; ex.push(at(from, 0), at(g0, 0), at(g0, 6), at(from, 6)); exIdx.push(o, o + 1, o + 2, o, o + 2, o + 3); } from = Math.max(from, g1); }
        continue;
      }
      idx.push(a, b, d, a, d, c);   // das Bodenmaterial zeichnet beide Seiten
    }
  }
  if (soil && soil.count) {
    const b = ex.length, S = soil.faced(), sp = S.p, sn = S.n, roofed = tubes.filter(B => B.top !== undefined); for (let q = 0; q < soil.count; q++) ex.push([sp[q * 3], sp[q * 3 + 1], sp[q * 3 + 2], sn[q * 4] / 127, sn[q * 4 + 1] / 127, sn[q * 4 + 2] / 127, sp[q * 3] / size, sp[q * 3 + 2] / size]);
    for (let q = 0; q < S.i.length; q += 3) {   // auch Böschungen enden an der Tunnelröhre
      if (!roofed.length) { exIdx.push(b + S.i[q], b + S.i[q + 1], b + S.i[q + 2]); continue; }
      const V3 = [b + S.i[q], b + S.i[q + 1], b + S.i[q + 2]], A = [ex[V3[0]], ex[V3[1]], ex[V3[2]]], x0 = Math.min(A[0][0], A[1][0], A[2][0]), x1 = Math.max(A[0][0], A[1][0], A[2][0]), z0 = Math.min(A[0][2], A[1][2], A[2][2]), z1 = Math.max(A[0][2], A[1][2], A[2][2]), y0 = Math.min(A[0][1], A[1][1], A[2][1]);
      let near = null; for (let u = 0; u < roofed.length; u++) { const B = roofed[u]; if (B.x1 > x0 && B.x0 < x1 && B.z1 > z0 && B.z0 < z1 && y0 < B.top) (near || (near = [])).push(B); }
      const pieces = near ? cutTriangle(A, near) : null; if (!pieces) { exIdx.push(V3[0], V3[1], V3[2]); continue; }
      for (const poly of pieces) { const o = ex.length; for (const p of poly) ex.push(p); for (let m = 1; m < poly.length - 1; m++) exIdx.push(o, o + m, o + m + 1); }
    }
  }
  if (!ex.length) return { position: pos, normal: nor, uv, index: total > 65535 ? new Uint32Array(idx) : new Uint16Array(idx) };
  // zugeschnittene Dreiecke anhängen
  const T2 = total + ex.length;
  const pos2 = new Float32Array(T2 * 3), nor2 = new Int8Array(T2 * 3), uv2 = new Float32Array(T2 * 2);
  pos2.set(pos); nor2.set(nor); uv2.set(uv);
  for (let m = 0; m < ex.length; m++) {
    const q = ex[m], k = total + m;
    pos2[k * 3] = q[0]; pos2[k * 3 + 1] = q[1]; pos2[k * 3 + 2] = q[2];
    const l = Math.hypot(q[3], q[4], q[5]) || 1;
    nor2[k * 3] = Math.round(q[3] / l * 127); nor2[k * 3 + 1] = Math.round(q[4] / l * 127); nor2[k * 3 + 2] = Math.round(q[5] / l * 127);
    uv2[k * 2] = q[6]; uv2[k * 2 + 1] = q[7];
  }
  for (const m of exIdx) idx.push(total + m);
  return { position: pos2, normal: nor2, uv: uv2, index: T2 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx) };
}

// Abschnitte (Anteile 0…1) der Strecke a–b, die in Ausschnitten liegen, geordnet
function gapsIn(cuts, ax, az, bx, bz) {
  const out = [], x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz);
  for (const C of cuts) {
    if (!C.q || C.x1 < x0 || C.x0 > x1 || C.z1 < z0 || C.z0 > z1) continue; let t0 = 0, t1 = 1, sg = 0; const Q = C.q;
    for (let i = 0; i < 4; i++) { const p = Q[i], q = Q[(i + 1) & 3], r = Q[(i + 2) & 3]; sg += (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]); }
    for (let i = 0; i < 4 && t0 < t1; i++) { const p = Q[i], q = Q[(i + 1) & 3], f = (x, z) => ((q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0])) * (sg > 0 ? 1 : -1), a = f(ax, az), b = f(bx, bz); if (a < 0 && b < 0) t1 = t0; else if (a < 0) t0 = Math.max(t0, a / (a - b)); else if (b < 0) t1 = Math.min(t1, a / (a - b)); }
    if (t1 - t0 > 1e-3) out.push([t0, t1]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}

// Schnittkörper für Tunnel: Rechteck im Achssystem (quer |lat| < w, längs a0..a1), bei c0/c1 nur unterhalb der Decke
// (Höhe linear von c0 bei a0 bis c1 bei a1)
function box(x, z, dx, dz, w, a0, a1, c0, c1) {
  const B = { x, z, dx, dz, w, a0, a1, c0, c1 };
  const cx = [a0, a1].flatMap(a => [-w, w].map(l => [x + dx * a - dz * l, z + dz * a + dx * l]));
  B.x0 = Math.min(...cx.map(q => q[0])); B.x1 = Math.max(...cx.map(q => q[0]));
  B.z0 = Math.min(...cx.map(q => q[1])); B.z1 = Math.max(...cx.map(q => q[1]));
  if (c0 !== undefined) B.top = Math.max(c0, c1);
  return B;
}

export function tunnelBoxes(edges, cs, t) {
  tunnelPortals(edges);
  const out = [], ends = new Map();
  for (const e of edges) if (e.brunnel !== 'tunnel') for (const [k, s] of [[e.keyA, 0], [e.keyB, 1]]) { let a = ends.get(k); if (!a) ends.set(k, a = []); a.push([e, s]); }
  // Zufahrt vor einem Portal: Streifen über der Fahrbahn, der ihrem Verlauf folgt
  const approach = (key) => {
    for (const [e, s] of ends.get(key) || []) {
      const n = e.x.length; let left = cs * 1.5;
      for (let q = 0; q < n - 1 && left > 0; q++) {
        const i = s ? n - 1 - q : q, j = s ? i - 1 : i + 1, L = Math.hypot(e.x[j] - e.x[i], e.z[j] - e.z[i]); if (L < 0.05) continue;
        if (!(e.tro && e.tro[i] && e.tro[j])) { const b = box(e.x[i], e.z[i], (e.x[j] - e.x[i]) / L, (e.z[j] - e.z[i]) / L, e.prof.width / 2 + 0.3, 0, Math.min(L, left)); b.road = e; b.h = (e.h[i] + e.h[j]) / 2; out.push(b); }
        left -= L;
      }
    }
  };
  for (const e of edges) {
    if (e.brunnel !== 'tunnel') continue;
    const hw = e.prof.width / 2, n = e.x.length, long = e.info && e.info.chain && e.info.chain.L >= 60, V = axisVectors(e, e.tanA || null, e.tanB || null), side = (i, s) => { const o = (hw + 1) * V.sc[i] * s; return [e.x[i] + V.rx[i] * o, e.z[i] + V.rz[i] * o]; };
    for (let i = 0; i < n - 1; i++) {
      let dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i];
      const L = Math.hypot(dx, dz);
      if (L < 0.05) continue;
      dx /= L; dz /= L;
      if (t) {   // tief genug: das gezeichnete Gelände liegt überall über der Röhre
        const m = Math.max(1, Math.ceil(L / 5)), H = tubeHeight(e) + 0.5; let deep = true;
        for (let q = 0; q <= m && deep; q++) for (const o of [-hw - 1, 0, hw + 1]) if (gridHeight(t, e.x[i] + dx * L * q / m - dz * o, e.z[i] + dz * L * q / m + dx * o) < e.h[i] + (e.h[i + 1] - e.h[i]) * q / m + H) { deep = false; break; }
        if (deep) continue;
      }
      const pa = i === 0 && e._openA, pb = i === n - 2 && e._openB;
      const c0 = e.h[i] + tubeHeight(e) + 0.25, c1 = e.h[i + 1] + tubeHeight(e) + 0.25, q = [side(i, -1), side(i + 1, -1), side(i + 1, 1), side(i, 1)], ok = q.every((p, a) => { const r = q[(a + 1) & 3], t = q[(a + 2) & 3]; return (r[0] - p[0]) * (t[1] - r[1]) - (r[1] - p[1]) * (t[0] - r[0]) > 0; });
      const b = box(e.x[i], e.z[i], dx, dz, hw + 1.0, ok || pa ? 0 : -0.5, ok || pb ? L : L + 0.5, c0, c1);
      if (ok) { b.q = q; b.x0 = Math.min(...q.map(p => p[0])); b.x1 = Math.max(...q.map(p => p[0])); b.z0 = Math.min(...q.map(p => p[1])); b.z1 = Math.max(...q.map(p => p[1])); }   // mit Gehrung, genau wie die Röhre
      out.push(b);
      // vor dem Portal (nur lange Tunnel mit Überdeckung) ist die Fahrbahn ganz frei
      if (long && pa) approach(e.keyA);
      if (long && pb) approach(e.keyB);
    }
  }
  return out;
}

// Die freigeschnittenen Streifen vor Portalen (tunnelBoxes) als Vierecke mit der Höhe der Fahrbahn
export const approachCuts = (boxes) => boxes.filter(b => b.road).map(b => ({ q: [[b.a0, -b.w], [b.a0, b.w], [b.a1, b.w], [b.a1, -b.w]].map(([a, l]) => [b.x + b.dx * a - b.dz * l, b.z + b.dz * a + b.dx * l]), x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, e: b.road, h: b.h }));

// Dreieck (Eckpunkte [x, y, z, nx, ny, nz, u, v]) gegen Schnittkörper schneiden.
// null = berührt keinen (Dreieck bleibt wie es ist), sonst die konvexen Teile außerhalb aller Schnittkörper.
export function cutTriangle(tri, boxes) {
  let polys = null;
  for (const B of boxes) {
    if (B.q && !B.fs) { const Q = B.q; let A = 0; for (let a = 0; a < 4; a++) { const p = Q[a], r = Q[(a + 1) & 3]; A += p[0] * r[1] - r[0] * p[1]; } const sg = A > 0 ? 1 : -1; B.fs = Q.map((p, a) => { const r = Q[(a + 1) & 3], ex = r[0] - p[0], ez = r[1] - p[1]; return Math.hypot(ex, ez) < 1e-4 ? null : (v) => sg * (ex * (v[2] - p[1]) - ez * (v[0] - p[0])); }).filter(Boolean); }
    const lat = q => (q[0] - B.x) * -B.dz + (q[2] - B.z) * B.dx, al = q => (q[0] - B.x) * B.dx + (q[2] - B.z) * B.dz;
    const fs = B.fs ? B.fs.slice() : [q => lat(q) + B.w, q => B.w - lat(q), q => al(q) - B.a0, q => B.a1 - al(q)];
    if (B.c0 !== undefined) fs.push(q => B.c0 + (B.c1 - B.c0) * (al(q) - B.a0) / (B.a1 - B.a0) - q[1]);
    const src = polys || [tri];
    // schneller Test: liegt ein Teil ganz außerhalb einer der Halbebenen, bleibt er unberührt
    if (!src.some(poly => fs.every(f => poly.some(q => f(q) > 0)))) continue;
    const out = [];
    for (const poly of src) {
      if (!fs.every(f => poly.some(q => f(q) > 0))) { out.push(poly); continue; }
      let rest = poly;
      for (const f of fs) {
        const outside = clipPoly(rest, q => -f(q));
        if (outside.length >= 3) out.push(outside);
        rest = clipPoly(rest, f);
        if (rest.length < 3) break;
      }
    }
    polys = out;
  }
  return polys;
}

function nearBoxes(g, x0, z0, x1, z1) {
  const out = new Set(), c = g.cell; for (let z = Math.floor(z0 / c); z <= Math.floor(z1 / c); z++) for (let x = Math.floor(x0 / c); x <= Math.floor(x1 / c); x++) { const a = g.cells.get(x * 4096 + z); if (a) for (const i of a) out.add(g.segs[i].B); }
  return [...out];
}

function clipPoly(poly, f) {
  const res = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa >= 0) res.push(a);
    if ((fa >= 0) !== (fb >= 0)) {
      const t = fa / (fa - fb);
      res.push(a.map((v, k) => v + (b[k] - v) * t));
    }
  }
  return res;
}
