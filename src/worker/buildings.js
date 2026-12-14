// 3D-Gebäude aus OSM-Grundrissen mit echten Höhen (render_height), Satteldächer für kleine Häuser
import earcut from 'earcut';
import { classifyRings, ringArea } from './mvt.js';
import { MeshBuf, hexToRgb } from './meshbuf.js';
import { hash32 } from '../shared/geo.js';

const WALL_PLAIN = ['#e9e3d8', '#dcd5c8', '#cfc7b9', '#c2baac', '#e6dccb', '#cbc4bb', '#aaa49c', '#d8cebf', '#efe9df', '#bdb3a3'];
const WALL_BRICK = ['#9a4e3b', '#8c4535', '#a45c46', '#7d3e31', '#b06a52', '#8a5040'];
const WALL_TALL = ['#8ea2b4', '#a6b3be', '#6e8395', '#c0c8ce', '#9aa6ae', '#7c8c99'];
const WALL_ARID = ['#e3d2b3', '#d9c4a0', '#ecdfc6', '#cdb894', '#e8e0d0'];
const ROOF_TILE = ['#8b3a2b', '#7a3b2e', '#5d4037', '#9a4a35', '#4f4f55', '#6b6b6b', '#3f4248'];
const ROOF_FLAT = ['#7d7b78', '#8c8a86', '#5f5e5c', '#9a9690', '#6e6c69'];

const rgb = (h) => hexToRgb(h);

function obb(pts) {
  // pts: [[x,z],...]  -> minimale Fläche über Kantenrichtungen
  let best = null;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    let ax = b[0] - a[0], az = b[1] - a[1];
    const l = Math.hypot(ax, az); if (l < 0.5) continue; ax /= l; az /= l;
    let mn0 = Infinity, mx0 = -Infinity, mn1 = Infinity, mx1 = -Infinity;
    for (const p of pts) { const u = p[0] * ax + p[1] * az, v = -p[0] * az + p[1] * ax; mn0 = Math.min(mn0, u); mx0 = Math.max(mx0, u); mn1 = Math.min(mn1, v); mx1 = Math.max(mx1, v); }
    const area = (mx0 - mn0) * (mx1 - mn1);
    if (!best || area < best.area) best = { area, ax, az, mn0, mx0, mn1, mx1 };
  }
  if (!best) return null;
  const { ax, az, mn0, mx0, mn1, mx1 } = best;
  const cu = (mn0 + mx0) / 2, cv = (mn1 + mx1) / 2;
  let hl = (mx0 - mn0) / 2, hw = (mx1 - mn1) / 2;
  let ux = ax, uz = az, wx = -az, wz = ax; // Längs- und Querachse
  if (hw > hl) { const t = hl; hl = hw; hw = t; const tx = ux, tz = uz; ux = wx; uz = wz; wx = tx; wz = tz; }
  const cx = cu * ax - cv * az, cz = cu * az + cv * ax;
  return { area: best.area, cx, cz, ux, uz, wx, wz, hl, hw };
}

function face(mb, P, col, ref, uvs) {
  // P: [[x,y,z],...] konvexes Polygon -> Fächer; Normale nach außen (weg von ref)
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  let cx = 0, cy = 0, cz = 0; for (const p of P) { cx += p[0]; cy += p[1]; cz += p[2]; } cx /= P.length; cy /= P.length; cz /= P.length;
  let flip = (cx - ref[0]) * nx + (cy - ref[1]) * ny + (cz - ref[2]) * nz < 0;
  if (flip) { nx = -nx; ny = -ny; nz = -nz; }
  const idx = P.map((p, i) => mb.v(p[0], p[1], p[2], nx, ny, nz, uvs ? uvs[i][0] : 0.02, uvs ? uvs[i][1] : 0.02, col[0], col[1], col[2]));
  // Newell-Normale entspricht CCW-Reihenfolge -> bei flip umdrehen
  for (let i = 1; i < idx.length - 1; i++) {
    if (!flip) mb.tri(idx[0], idx[i], idx[i + 1]); else mb.tri(idx[0], idx[i + 1], idx[i]);
  }
}

// minArea: kleinere Grundrisse (m²) werden weggelassen – ferne Kacheln zeigen nur größere Gebäude
export function buildBuildings(T, E, k, hAt, region, rnd, minArea = 6) {
  const mb = new MeshBuf();
  const L = T.layers.building;
  const coll = [], collOff = [], collH = [];
  let count = 0;
  if (!L) return { mesh: null, count, coll: null };
  const brickShare = region.brick ? 0.55 : 0.12;
  for (const f of L.features) {
    if (f.type !== 3 || !f.geom) continue;
    const p = f.props;
    if (p.hide_3d === true || p.hide_3d === 'true') continue;
    const polys = classifyRings(f.geom);
    for (const poly of polys) {
      const o = poly.outer;
      let cu = 0, cv = 0; const nv = o.length / 2;
      for (let i = 0; i < o.length; i += 2) { cu += o[i]; cv += o[i + 1]; }
      cu /= nv; cv /= nv;
      if (cu < 0 || cu >= E || cv < 0 || cv >= E) continue;
      const areaM = poly.area * k * k;
      if (areaM < minArea) continue;
      count++;
      let H = typeof p.render_height === 'number' ? p.render_height : 6;
      let minH = typeof p.render_min_height === 'number' ? p.render_min_height : 0;
      if (H <= minH) continue;
      if (H > 900) H = 900;
      const seed = hash32(f.id || 0, Math.round(cu), Math.round(cv));
      // Basis: niedrigste Geländehöhe unter dem Grundriss
      let base = Infinity;
      const step = Math.max(2, Math.floor(o.length / 24) * 2);
      for (let i = 0; i < o.length; i += step) base = Math.min(base, hAt(o[i] * k, o[i + 1] * k));
      base = Math.min(base, hAt(cu * k, cv * k)) - 0.2;
      // Farben
      let wall;
      const given = rgb(p.colour);
      if (given && p.colour.toLowerCase() !== '#d9d0c9' && p.colour.toLowerCase() !== '#d6d6d6') wall = given;
      else if (H > 34) wall = rgb(WALL_TALL[Math.floor(seed * WALL_TALL.length)]);
      else if (region.arid) wall = rgb(WALL_ARID[Math.floor(seed * WALL_ARID.length)]);
      else if (hash32(f.id || 1, 77) < brickShare) wall = rgb(WALL_BRICK[Math.floor(seed * WALL_BRICK.length)]);
      else wall = rgb(WALL_PLAIN[Math.floor(seed * WALL_PLAIN.length)]);
      const jit = 0.92 + hash32(f.id || 2, 5) * 0.16;
      wall = wall.map(c => Math.min(1, c * jit));
      const uOff = Math.floor(seed * 4) * 3;
      const isBrick = WALL_BRICK.some(h => { const c = rgb(h); return Math.abs(c[0] - wall[0] / jit) < 0.02 && Math.abs(c[1] - wall[1] / jit) < 0.02; });
      const btype = p.class || p.type || '';
      let style;
      if (H > 30 || /office|commercial|retail|industrial/.test(btype)) style = H > 14 ? 2 : 0;
      else if (isBrick || H <= 9) style = 3;
      else if (!region.arid && H >= 12 && H <= 28 && hash32(f.id || 8, 23) < (region.brick ? 0.35 : 0.55)) style = 1;
      else style = 0;
      const SV = style * 1000;
      const ref = [cu * k, base - 1, cv * k];

      // Kollisionsdaten (nur bodennahe Gebäude)
      if (minH < 2.5 && H > 2) {
        collOff.push(coll.length / 2);
        for (let i = 0; i < o.length; i += 2) coll.push(o[i] * k, o[i + 1] * k);
        collH.push(base + minH, base + H);
      }

      // Satteldach für kleine, rechteckige Häuser
      const ring = []; for (let i = 0; i < o.length; i += 2) ring.push([o[i] * k, o[i + 1] * k]);
      if (poly.holes.length === 0 && minH === 0 && areaM > 30 && areaM < 420 && H <= 13 && nv >= 4 && nv <= 10 && !region.arid && hash32(f.id || 3, 11) < 0.88) {
        const ob = obb(ring);
        if (ob && areaM / ob.area > 0.82 && ob.hw > 2.5) {
          const roofH = Math.min(4.5, ob.hw * (0.75 + hash32(f.id || 4, 9) * 0.35));
          const He = base + Math.max(2.8, H - (typeof p.render_height === 'number' && H > 6 ? roofH * 0.5 : 0));
          const Hr = He + roofH;
          const hip = hash32(f.id || 5, 13) < 0.3 ? ob.hw : 0;
          const { cx, cz, ux, uz, wx, wz, hl, hw } = ob;
          const c = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([a, b]) => [cx + ux * a + wx * b, cz + uz * a + wz * b]);
          const R0 = [cx - ux * (hl - hip), Hr, cz - uz * (hl - hip)], R1 = [cx + ux * (hl - hip), Hr, cz + uz * (hl - hip)];
          const roof = rgb(ROOF_TILE[Math.floor(hash32(f.id || 6, 17) * ROOF_TILE.length)]);
          const b0 = base - 1.2;
          let per = uOff;
          for (let q = 0; q < 4; q++) {
            const a = c[q], b = c[(q + 1) % 4];
            const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
            const uv = [[per / 12, SV], [(per + len) / 12, SV], [(per + len) / 12, (He - base) / 12.8 + SV], [per / 12, (He - base) / 12.8 + SV]];
            face(mb, [[a[0], b0, a[1]], [b[0], b0, b[1]], [b[0], He, b[1]], [a[0], He, a[1]]], wall, ref, uv);
            per += len;
          }
          const C = c.map(([x, z]) => [x, He, z]);
          face(mb, [C[0], C[1], R1, R0], roof, ref);
          face(mb, [C[2], C[3], R0, R1], roof, ref);
          const gableCol = hip ? roof : wall;
          face(mb, [C[1], C[2], R1], gableCol, ref, hip ? null : [[0.25, (He - base) / 12.8 + SV], [0.5, (He - base) / 12.8 + SV], [0.375, (Hr - base) / 12.8 + SV]]);
          face(mb, [C[3], C[0], R0], gableCol, ref, hip ? null : [[0.25, (He - base) / 12.8 + SV], [0.5, (He - base) / 12.8 + SV], [0.375, (Hr - base) / 12.8 + SV]]);
          continue;
        }
      }

      // Flachdach-Gebäude: Wände + Dach
      const yb = minH > 0 ? base + minH : base - 1.2;
      const yt = base + H;
      const vb = Math.max(0, (yb - base) / 12.8) + SV, vt = (yt - base) / 12.8 + SV;
      for (const r of [o, ...poly.holes]) {
        let per = uOff;
        const n = r.length / 2;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          const x0 = r[i * 2] * k, z0 = r[i * 2 + 1] * k, x1 = r[j * 2] * k, z1 = r[j * 2 + 1] * k;
          const len = Math.hypot(x1 - x0, z1 - z0);
          if (len < 0.01) continue;
          let nx = z1 - z0, nz = -(x1 - x0); nx /= len; nz /= len;
          const u0 = per / 12, u1 = (per + len) / 12;
          const a = mb.v(x0, yb, z0, nx, 0, nz, u0, vb, wall[0], wall[1], wall[2]);
          const b = mb.v(x1, yb, z1, nx, 0, nz, u1, vb, wall[0], wall[1], wall[2]);
          const c = mb.v(x1, yt, z1, nx, 0, nz, u1, vt, wall[0], wall[1], wall[2]);
          const d = mb.v(x0, yt, z0, nx, 0, nz, u0, vt, wall[0], wall[1], wall[2]);
          mb.i.push(a, c, b, a, d, c);
          per += len;
        }
      }
      // Dach
      const roofCol = rgb(ROOF_FLAT[Math.floor(hash32(f.id || 7, 19) * ROOF_FLAT.length)]).map(c => c * (0.9 + seed * 0.2));
      const flat = [], holes = [];
      for (let i = 0; i < o.length; i++) flat.push(o[i] * k);
      for (const h of poly.holes) { holes.push(flat.length / 2); for (let i = 0; i < h.length; i++) flat.push(h[i] * k); }
      const tris = earcut(flat, holes.length ? holes : null, 2);
      const baseIdx = mb.count;
      for (let i = 0; i < flat.length; i += 2) mb.v(flat[i], yt, flat[i + 1], 0, 1, 0, 0.02, 0.02, roofCol[0], roofCol[1], roofCol[2]);
      for (let i = 0; i < tris.length; i += 3) {
        const a = tris[i], b = tris[i + 1], c = tris[i + 2];
        const ax = flat[a * 2], az = flat[a * 2 + 1], bx = flat[b * 2], bz = flat[b * 2 + 1], cx = flat[c * 2], cz = flat[c * 2 + 1];
        // Kreuzprodukt-y > 0 => Oberseite sichtbar
        const cy = (cx - ax) * (bz - az) - (bx - ax) * (cz - az);
        if (cy > 0) mb.tri(baseIdx + a, baseIdx + b, baseIdx + c); else mb.tri(baseIdx + a, baseIdx + c, baseIdx + b);
      }
      // Dachrand (Attika) für größere Gebäude
      if (H > 9 && areaM > 150) {
        const n = o.length / 2;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          const x0 = o[i * 2] * k, z0 = o[i * 2 + 1] * k, x1 = o[j * 2] * k, z1 = o[j * 2 + 1] * k;
          mb.wall(x0, z0, x1, z1, yt, yt + 0.8, yt, yt + 0.8, wall.map(c => c * 0.85), 0.02, 0.02, 0);
        }
      }
    }
  }
  return {
    mesh: mb.out(true, true), count,
    coll: coll.length ? { pts: new Float32Array(coll), off: new Uint32Array(collOff), h: new Float32Array(collH) } : null,
  };
}
