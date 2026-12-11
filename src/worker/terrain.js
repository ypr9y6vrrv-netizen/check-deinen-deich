// Geländemesh einer Kachel aus Höhendaten, an Straßen angepasst (Einschnitte/Dämme)
import { TILE_M } from '../shared/geo.js';
import { demHeight } from './dem.js';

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

export function buildTerrain(tx, ty, s, N, edges) {
  const size = TILE_M * s;
  const cs = size / N;
  const mPerLocal = 1 / s;
  const mx0 = tx * TILE_M, my0 = ty * TILE_M;
  const grid = new SegGrid(size, 24);
  const full = Math.min(cs * 0.75, 6), fade = Math.min(cs * 1.75, 14);
  for (const e of edges) {
    if (e.brunnel === 'tunnel') continue;
    const hw = e.prof.width / 2;
    for (let i = 0; i < e.x.length - 1; i++) {
      // Brücken nur an den Enden (dicht über Grund) anpassen
      if ((e.h[i] - e.hT[i] > (e.brunnel === 'bridge' ? 2.0 : 3.5) || e.h[i + 1] - e.hT[i + 1] > (e.brunnel === 'bridge' ? 2.0 : 3.5))) continue; // hochgelegte Rampen: Stützwand statt Erddamm
      grid.add({ ax: e.x[i], az: e.z[i], bx: e.x[i + 1], bz: e.z[i + 1], ha: e.h[i], hb: e.h[i + 1], hw, rank: e.prof.rank }, hw + fade);
    }
  }
  const V = N + 1;
  const heights = new Float32Array(V * V);
  for (let j = 0; j < V; j++) {
    for (let i = 0; i < V; i++) {
      const x = i * cs, z = j * cs;
      let h = demHeight(mx0 + x * mPerLocal, my0 + z * mPerLocal);
      const cand = grid.query(x, z);
      if (cand) {
        let bestW = 0, bestH = 0, bestD = Infinity;
        for (const si of cand) {
          const sg = grid.segs[si];
          const dx = sg.bx - sg.ax, dz = sg.bz - sg.az; const l2 = dx * dx + dz * dz;
          let t = l2 > 0 ? ((x - sg.ax) * dx + (z - sg.az) * dz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const d = Math.hypot(sg.ax + dx * t - x, sg.az + dz * t - z);
          const lim0 = sg.hw + full, lim1 = sg.hw + fade;
          if (d > lim1) continue;
          const w = d <= lim0 ? 1 : 1 - (d - lim0) / (lim1 - lim0);
          const hh = sg.ha + (sg.hb - sg.ha) * t - 0.3;
          // bei Überlagerung (Kreuzung auf zwei Ebenen) gewinnt die tiefere Straße – kein Erddamm über der unteren Fahrbahn
          if (bestW === 0 || w > bestW + 0.25 || (w > bestW - 0.25 && hh < bestH - 1.5) || (Math.abs(w - bestW) <= 0.25 && Math.abs(hh - bestH) <= 1.5 && d < bestD)) { bestW = w; bestD = d; bestH = hh; }
        }
        if (bestW > 0) h = h + (bestH - h) * bestW;
      }
      heights[j * V + i] = h;
    }
  }
  return { heights, N, cs, size };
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

export function terrainMesh(t, edges) {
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
  const idx = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * V + i, b = a + 1, c = a + V, d = c + 1;
    idx.push(a, c, b, b, c, d);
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
      idx.push(a, b, d, a, d, c, a, d, b, a, c, d);
    }
  }
  return { position: pos, normal: nor, uv, index: total > 65535 ? new Uint32Array(idx) : new Uint16Array(idx) };
}
