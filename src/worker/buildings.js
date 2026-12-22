// 3D-Gebäude aus OSM-Grundrissen: Bauart, Geschosse, Fassade und Dach nach Größe, Lage, Landnutzung und Gegend.
// Echte Höhen, wo die Karte sie kennt; sonst die übliche Höhe der Nachbarschaft (viele Häuser haben keine Angabe).
import { tolerant } from './tolerant.js';
import earcut from 'earcut';
import { MeshBuf, hexToRgb } from './meshbuf.js';
import { hash32 } from '../shared/geo.js';
import { M } from '../shared/surf.js';
import { hipRoof } from './roofs.js';
import { inRing, inPoly } from './plots.js';
import { findGates, inGate, openings, gateway, streetRoof } from './passages.js';

const C = (l) => l.map(hexToRgb);
const PAL = {
  plaster: C(['#e9e4d8', '#ded7c8', '#efeadf', '#d8cfbd', '#e8dec6', '#d3cdc3', '#cfc7b8', '#e4d6bb', '#dbc9ab', '#dfe1dd', '#cbd0ce', '#eadcc6', '#d6bd9f', '#c8d2d0', '#e3d6cd', '#f0ede6', '#e7e3da', '#d9b99a']),
  altbau: C(['#e6dcc6', '#dacdb5', '#e9e4d8', '#cfc5b0', '#d8c2a4', '#cabaa6', '#ded8ca', '#c6cac3', '#e2cfae', '#d5cfc6', '#c9b18f', '#e9d9bb']),
  brick: C(['#b98572', '#ab7664', '#c29583', '#a06a5a', '#b48a77', '#946253', '#c6a08d', '#a57a69', '#b5705c']),
  house: C(['#f0ede5', '#e9e5da', '#f2efe8', '#e6dfcf', '#ece2cb', '#e2dace', '#dcd8d0', '#ead9b8', '#e4e6e2', '#efe6d6', '#d9cbb4', '#e8d3b5']),
  med: C(['#ead8b8', '#e2c9a0', '#efe3cc', '#dcb98c', '#e8cfae', '#f0e8da', '#d9a97e', '#e6d9c4', '#dcc4a4', '#efd9b4']),
  arid: C(['#e3d2b3', '#d9c4a0', '#ecdfc6', '#cdb894', '#e8e0d0', '#dcc8a8']),
  siding: C(['#eceae4', '#d9dcdc', '#c4ccd0', '#dfd6c2', '#b8c2bb', '#e6e0d2', '#a9b3ba', '#cdbfa6']),
  nordic: C(['#a5493a', '#97402f', '#e8dcb6', '#eceae2', '#d9b45f', '#8b9aa0', '#b3553f']),
  office: C(['#dadad6', '#c7c9c9', '#b7babc', '#e5e3dd', '#aba59b', '#928d86', '#cdc1b0', '#d8d4ca']),
  hall: C(['#d6d9da', '#bcc3c7', '#94a3af', '#cbc7bc', '#aab3a9', '#e3e3df', '#83909a', '#c9ced1']),
  tile: C(['#c07c64', '#b57058', '#c98a6e', '#aa6750', '#b67e69', '#a06251']),
  brown: C(['#836556', '#74594c', '#8c7062']),
  dark: C(['#666a70', '#707379', '#5b5f65', '#797b7f']),
  slate: C(['#646b76', '#575d67', '#70767f']),
  zinc: C(['#9aa5ad', '#8c979f', '#a8b1b6']),
  copper: C(['#7fa595', '#73998a']),
  flat: C(['#96948f', '#a8a59f', '#7f7d78', '#bab7b0', '#74726d']),
  medtile: C(['#c98a62', '#bd7a54', '#d09a74', '#b3714f']),
  sand: C(['#c9b795', '#bfae90', '#d3c4a6', '#b5a588', '#c4b7a0', '#d8cbb1']),
  concrete: C(['#c2beb6', '#b3afa8', '#cdcac3', '#a9a59e', '#bdb6aa']),
  wood: C(['#a5825e', '#8c6d50', '#b9956c', '#94785c', '#7c6a58']),
  frame: C(['#c3cacd', '#aeb7bb', '#d3d6d5', '#9aa4a9', '#c9c6bf']),
};
const NAMED = { white: '#f4f4f0', black: '#3a3a3a', gray: '#9a9a9a', grey: '#9a9a9a', beige: '#e6dcc3', lightyellow: '#f1e8c4', yellow: '#e2c458', red: '#a84338', brown: '#7d5c46', teal: '#4f8d8a', blue: '#5b7da6', green: '#6f8f6c', orange: '#cf8a52', silver: '#c0c4c6', lightgrey: '#cfcfcc', lightgray: '#cfcfcc', darkgrey: '#6f7072', darkgray: '#6f7072', pink: '#dcb0a8', tan: '#cdb591', cream: '#efe8d0', maroon: '#7c3b36', lightblue: '#b7cbd6', goldenrod: '#c9a45a', gold: '#d2b058', coral: '#cf8b74', salmon: '#d9a08e', firebrick: '#96453c', indianred: '#b2695f', darkred: '#7f3a34', wheat: '#e6d5b1', ivory: '#f1eedf', sandybrown: '#d6a878', chocolate: '#9a6b48', sienna: '#94614a', khaki: '#d8cd9c', navy: '#3f4d66', darkblue: '#3f4d66', darkgreen: '#4c6650', lightgreen: '#b9cbab', olive: '#85835a', purple: '#7d6580', turquoise: '#8fbab6', linen: '#efe8dc', bisque: '#ecdcc4', peachpuff: '#eccfb6', antiquewhite: '#efe6d6', cornsilk: '#f0e9d2', slategray: '#737d87', slategrey: '#737d87', dimgray: '#6b6b69', dimgrey: '#6b6b69' };
// In den Kacheln steht statt einer Hausfarbe oft nur eine feste Kennfarbe für das Baumaterial (building:material)
const STOFF = { '#5a81a0': 'glas', '#bd8161': 'ziegel', '#dadbdb': 'putz', '#d48741': 'holz', '#d3c2b0': 'beton', '#b4a995': 'stein', '#9d8b75': 'lehm', '#b7b1a6': 'blech', '#6a7880': 'block', '#b3b0a9': 'fachwerk' };
const WHITE = [0.93, 0.92, 0.89], GUTTER = [0.62, 0.65, 0.67], PLINTH = [0.56, 0.55, 0.52], CHIM = [0.6, 0.45, 0.38], CHIMG = [0.62, 0.6, 0.57], SOLAR = [0.1, 0.13, 0.2];

// kleinstes umschließendes Rechteck (Kantenrichtungen des Grundrisses); Ecken im Umlaufsinn des Außenrings
export function obb(r) {
  let best = null; const n = r.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n; let ax = r[j * 2] - r[i * 2], az = r[j * 2 + 1] - r[i * 2 + 1];
    const l = Math.hypot(ax, az); if (l < 0.8) continue; ax /= l; az /= l;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let q = 0; q < r.length; q += 2) { const u = r[q] * ax + r[q + 1] * az, v = -r[q] * az + r[q + 1] * ax; if (u < a0) a0 = u; if (u > a1) a1 = u; if (v < b0) b0 = v; if (v > b1) b1 = v; }
    const area = (a1 - a0) * (b1 - b0);
    if (!best || area < best.area) best = { area, ax, az, a0, a1, b0, b1 };
  }
  if (!best) return null;
  const { ax, az, a0, a1, b0, b1 } = best, cu = (a0 + a1) / 2, cv = (b0 + b1) / 2;
  const o = { area: best.area, cx: cu * ax - cv * az, cz: cu * az + cv * ax, ux: ax, uz: az, hl: (a1 - a0) / 2, hw: (b1 - b0) / 2 };
  return o.hw > o.hl ? turn(o) : o;
}
const turn = (o) => ({ ...o, ux: -o.uz, uz: o.ux, hl: o.hw, hw: o.hl });   // Achsen um 90° drehen
const corners = (o) => [[-o.hl, -o.hw], [o.hl, -o.hw], [o.hl, o.hw], [-o.hl, o.hw]].map(([a, b]) => [o.cx + o.ux * a - o.uz * b, o.cz + o.uz * a + o.ux * b]);

// Das Rechteck ist meist etwas größer als der Grundriss: Seiten einrücken, die dadurch in eine Fahrbahn oder (um mehr als tol)
// in ein Nachbarhaus ragen (null: geht nicht)
function clearBox(o, lane, tol = 0) {
  let r = o;
  for (let q = 0; q < 4; q++) for (let k = 0; ; k++) {
    if (r.hl <= tol || r.hw <= tol) return null;
    const c = corners(tol ? { ...r, hl: r.hl - tol, hw: r.hw - tol } : r), a = c[q], b = c[(q + 1) & 3], n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); let hit = false;
    for (let i = 0; i <= n && !hit; i++) hit = lane(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n);
    if (!hit) break; if (k > 7) return null;
    const s = 0.15, du = q === 1 ? -s : q === 3 ? s : 0, dv = q === 0 ? s : q === 2 ? -s : 0;   // Seite q um 0,3 m einrücken
    r = { ...r, hl: r.hl - Math.abs(du), hw: r.hw - Math.abs(dv), cx: r.cx + r.ux * du - r.uz * dv, cz: r.cz + r.uz * du + r.ux * dv }; if (r.hw < 1.2 || r.hl < 1.2) return null;
  }
  return r;
}

// Ebenes Vieleck mit Außenrichtung (dx,dy,dz): Umlaufsinn und Normale passend
function face(mb, P, uv, col, dx, dy, dz) {
  let nx = 0, ny = 0, nz = 0; const n = P.length;
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
  const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
  const flip = nx * dx + ny * dy + nz * dz < 0; if (flip) { nx = -nx; ny = -ny; nz = -nz; }
  const s = mb.count;
  for (let i = 0; i < n; i++) mb.v(P[i][0], P[i][1], P[i][2], nx, ny, nz, uv[i][0], uv[i][1], col[0], col[1], col[2]);
  for (let i = 1; i < n - 1; i++) if (flip) mb.i.push(s, s + i + 1, s + i); else mb.i.push(s, s + i, s + i + 1);
}
// Wandstück (x0,z0)→(x1,z1), Außennormale (nx,nz); u läuft von außen gesehen nach rechts
export function wall(mb, x0, z0, x1, z1, nx, nz, y0, y1, u0, u1, v0, v1, c) { wallOf(mb, x0, z0, x1, z1, nx, nz, y0, y1, u0, u1, v0, v1, c); }
function wallOf(mb, x0, z0, x1, z1, nx, nz, y0, y1, u0, u1, v0, v1, c) {
  const a = mb.v(x0, y0, z0, nx, 0, nz, u1, v0, c[0], c[1], c[2]);
  mb.v(x1, y0, z1, nx, 0, nz, u0, v0, c[0], c[1], c[2]);
  mb.v(x1, y1, z1, nx, 0, nz, u0, v1, c[0], c[1], c[2]);
  mb.v(x0, y1, z0, nx, 0, nz, u1, v1, c[0], c[1], c[2]);
  mb.i.push(a, a + 2, a + 1, a, a + 3, a + 2);
}
// Aussparungen [von, bis, oben, unten] einer Wand → lückenlose Abschnitte [von, bis, [[unten, oben] …]]
function spans(cuts, l) {
  const X = [0, l]; for (const c of cuts) X.push(Math.max(0, c[0]), Math.min(l, c[1])); X.sort((a, b) => a - b); const out = [];
  for (let i = 0; i + 1 < X.length; i++) {
    const a = X[i], e = X[i + 1]; if (e - a < 0.02) continue; const m = (a + e) / 2, R = cuts.filter(c => c[0] <= m && c[1] >= m).map(c => [c[3], c[2]]).sort((p, q) => p[0] - q[0]);
    const p = out[out.length - 1]; if (p && p[2].length === R.length && R.every((r, k) => r[0] === p[2][k][0] && r[1] === p[2][k][1])) p[1] = e; else out.push([a, e, R]);
  }
  return out;
}
// Quader (Mitte, Richtung u, halbe Maße), ohne Boden
export function box(mb, cx, cz, ux, uz, hu, hw, y0, y1, lay, col, topLay = lay, topCol = col) {
  const c = [[-hu, -hw], [hu, -hw], [hu, hw], [-hu, hw]].map(([a, b]) => [cx + ux * a - uz * b, cz + uz * a + ux * b]);
  mb.mat = lay;
  for (let q = 0; q < 4; q++) {
    const a = c[q], b = c[(q + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    wall(mb, a[0], a[1], b[0], b[1], (b[1] - a[1]) / l, -(b[0] - a[0]) / l, y0, y1, 0, l, 0, y1 - y0, col);
  }
  mb.mat = topLay;
  face(mb, c.map(p => [p[0], y1, p[1]]), c.map(p => [p[0], p[1]]), topCol, 0, 1, 0);
}
// down: Unterseite (zeigt nach unten)
function lid(mb, ring, holes, y, lay, col, down = false) {
  const flat = Array.from(ring), hs = [];
  if (holes) for (const h of holes) { hs.push(flat.length / 2); for (let i = 0; i < h.length; i++) flat.push(h[i]); }
  const t = earcut(flat, hs.length ? hs : null, 2), s = mb.count;
  mb.mat = lay;
  for (let i = 0; i < flat.length; i += 2) mb.v(flat[i], y, flat[i + 1], 0, down ? -1 : 1, 0, flat[i], flat[i + 1], col[0], col[1], col[2]);
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i], b = t[i + 1], c = t[i + 2];
    const cy = (flat[c * 2] - flat[a * 2]) * (flat[b * 2 + 1] - flat[a * 2 + 1]) - (flat[b * 2] - flat[a * 2]) * (flat[c * 2 + 1] - flat[a * 2 + 1]);
    if ((cy > 0) !== down) mb.i.push(s + a, s + b, s + c); else mb.i.push(s + a, s + c, s + b);
  }
}

const pick = (l, h) => l[Math.min(l.length - 1, Math.floor(h * l.length))];
const levelsOf = (H) => { const n = Math.max(1, Math.round(H / 3.66)); return Math.abs(Math.ceil(n * 3.66 - 0.01) - H) < 0.6 ? n : 0; };   // Höhe stammt aus der Geschosszahl?

// Fassade nach dem eingetragenen Baumaterial
function material(D, stoff, type, pal, h, area) {
  const big = type === 'office' || type === 'tower' || type === 'part' || type === 'block' || type === 'school' || type === 'station', low = type === 'house' || type === 'barn' || type === 'garage' || type === 'shed';
  const plain = (m, c) => { D.up = D.up && D.up !== M.F_HALL ? D.up : 0; D.plain = m; D.wall = c; if (!D.up && !D.gf) D.gf = 0; };
  switch (stoff) {
    case 'glas': D.wall = pal(PAL.frame);
      if (big || type === 'hall' || D.W > 6.5) { D.up = M.F_GLASS; D.ax = 3.6; if (D.gf && !D.shop) { D.gf = M.G_OFFICE; D.gv = null; D.gh = Math.min(4.2, Math.max(3.4, D.W)); } if (D.roof !== 'flat') { D.roof = 'flat'; D.roofLay = M.FLATROOF; D.roofCol = pick(PAL.flat, h(19)); } }
      else if (area > 30) { D.up = 0; D.gf = M.G_OFFICE; D.gv = null; D.gh = Math.max(2.8, D.W); D.roof = 'flat'; D.roofLay = M.FLATROOF; D.roofCol = pick(PAL.flat, h(19)); D.door = false; }
      break;
    case 'ziegel': D.wall = pal(PAL.brick); if (big || type === 'house') D.up = M.F_BRICK; else plain(M.BRICK, D.wall); break;
    case 'putz': if (D.up === M.F_BRICK || D.up === M.F_SIDING || D.up === M.F_GLASS) { D.up = type === 'house' ? M.F_HOUSE : M.F_PLASTER; if (type === 'house') D.gf = M.G_HOME; } D.wall = pal(low ? PAL.house : D.up === M.F_ALTBAU ? PAL.altbau : PAL.plaster); if (!D.up) D.plain = M.PLAIN; break;
    case 'beton': case 'block': D.wall = pal(PAL.concrete); if (big) D.up = D.up === M.F_BALCONY || (stoff === 'beton' && h(43) < 0.6) ? (D.up === M.F_BALCONY ? D.up : M.F_BAND) : M.F_PLASTER; else if (type === 'house') D.up = M.F_HOUSE; else plain(M.CONCRETE, D.wall); break;
    case 'stein': case 'lehm': D.wall = pal(stoff === 'stein' ? PAL.sand : PAL.arid); if (big) { D.up = stoff === 'stein' ? M.F_ALTBAU : M.F_MED; D.ax = 2.9; } else if (type === 'house') D.up = M.F_HOUSE; else plain(M.PLAIN, D.wall); break;
    case 'blech': D.wall = pal(PAL.hall); if (big) D.up = D.up === M.F_GLASS ? D.up : M.F_BAND; else if (type === 'house') D.up = M.F_SIDING; else { D.plain = M.METAL; if (type !== 'hall') D.up = 0; } break;
    case 'holz': D.wall = pal(PAL.wood); if (big || type === 'house') { D.up = M.F_SIDING; if (type === 'house') D.gf = 0; } else plain(M.WOOD, D.wall); break;
    case 'fachwerk': if (big || type === 'house') { D.up = M.F_TIMBER; D.wall = [0.95, 0.93, 0.88]; if (D.gf === M.G_HOME) D.gf = 0; if (D.roof !== 'flat') D.pitch = Math.max(D.pitch, 0.95); } break;
  }
}

// Bauart, Geschosse und Dach festlegen (hängt nur von Grundriss, Lage und Zufallszahlen des Hauses ab)
function design(b, S, ctx) {
  const { R } = ctx, h = (n) => hash32(S.a, S.b, n), a = b.area;
  const mark = ctx.marks ? ctx.marks.get(b.i) : null;
  const known = b.H !== 5, part = b.minH > 0.5;
  const dens = ctx.plots.urbanAt(b.cx, b.cz), land = ctx.plots.landAt(b.cx, b.cz), th = known ? 0 : ctx.plots.typicalH(b.cx, b.cz);
  const road = ctx.roads ? ctx.roads.near(b.cx, b.cz, 45) : null;
  const front = !ctx.roads || (road && road.d < 26);
  const lv = known ? levelsOf(b.H) : 0;
  const D = { mark, land, dens, road, wall: null, plain: M.PLAIN, gf: 0, gv: null, gh: 0, ax: 3.1, sh: 2.95, up: M.F_PLASTER, n: 1, W: 3, roof: 'flat', pitch: 0.85, roofLay: M.FLATROOF, roofCol: pick(PAL.flat, h(19)), shop: 0 };
  const pal = (p, n = 5) => pick(p, h(n));
  const setLevels = (n, sh) => { D.n = n; D.sh = sh; D.W = known && !lv ? Math.max(2.4, b.H - b.minH) : n * sh; };
  const n0 = known ? Math.max(1, lv || Math.round((b.H - b.minH) / 3.3)) : 0;

  let type;
  if (mark && mark.kind) type = mark.kind;
  else if (part) type = 'part';
  else if (known && b.H >= 36) type = 'tower';
  else if (a < 16) type = 'shed';
  else if (!known && a < 46 && !S.row) type = 'garage';
  else if (land === 'garages') type = 'garage';
  else if (land === 'industrial') type = n0 >= 4 ? 'office' : a > 220 || h(1) < 0.5 ? 'hall' : 'house';
  else if (land === 'commercial' || land === 'retail') type = a > 800 && n0 < 4 && dens < 0.88 ? 'hall' : n0 >= 3 || (th > 13 && a > 150) ? (h(1) < 0.55 ? 'office' : 'block') : a > 350 ? 'hall' : 'block';
  else if (/school|university|college|kindergarten|hospital/.test(land)) type = a > 180 ? 'school' : 'house';
  else if (dens < 0.42 && a > 230 && !known) type = 'barn';
  else if (n0 >= 3 || th > 9.5) type = a < 70 && !known ? 'garage' : 'block';
  else if (a < 330) type = 'house';
  else type = !known && a > 1500 ? 'hall' : 'block';
  D.type = type;

  // Dachfarbe je Gegend (Hausreihen einheitlich)
  const g = (n) => hash32(S.g, 91, n);
  const roofTone = () => {
    const q = g(17);
    if (R.med) return pick(PAL.medtile, g(18));
    if (R.na) return q < 0.7 ? pick(PAL.dark, g(18)) : pick(PAL.brown, g(18));
    if (R.nordic) return q < 0.5 ? pick(PAL.dark, g(18)) : pick(PAL.tile, g(18));
    return q < 0.5 ? pick(PAL.tile, g(18)) : q < 0.68 ? pick(PAL.brown, g(18)) : pick(PAL.dark, g(18));
  };
  const pitched = (kind, tan, lay, col) => { D.roof = kind; D.pitch = tan; D.roofLay = lay; D.roofCol = col; };

  switch (type) {
    case 'shed': D.up = 0; D.plain = M.WOOD; D.wall = pick(C(['#a9855f', '#8c6d4f', '#b79a76', '#7f7a70']), h(5)); D.W = 2.2; pitched(h(7) < 0.5 ? 'gable' : 'flat', 0.35, M.SEAM, pick(PAL.dark, h(6))); break;
    case 'garage': D.up = 0; D.wall = pal(PAL.house); D.W = known ? Math.min(4.5, b.H) : 2.7; D.door = front || h(8) < 0.5; if (h(7) < 0.22 && a > 24 && a < 60) pitched('gable', 0.7, M.TILES, roofTone()); break;
    case 'house': {
      const n = known ? Math.min(3, n0) : S.row ? 2 : h(3) < 0.3 + dens * 0.45 ? 2 : 1; setLevels(n, 2.85);
      D.up = M.F_HOUSE; D.gf = M.G_HOME; D.ax = 3.2; D.wall = pal(PAL.house); D.pitch = 0.72 + g(4) * 0.32;
      const q = g(23);
      if (R.na) { if (q < 0.66) { D.up = M.F_SIDING; D.wall = pal(PAL.siding); D.gf = 0; } else if (q < 0.88) { D.up = M.F_BRICK; D.wall = pal(PAL.brick); } D.pitch = 0.45 + g(4) * 0.25; }
      else if (R.nordic) { if (q < 0.8) { D.up = M.F_SIDING; D.wall = pal(PAL.nordic); D.gf = 0; } }
      else if (R.med) { D.up = M.F_MED; D.wall = pal(PAL.med); D.pitch = 0.32 + g(4) * 0.12; }
      else if (R.arid) { D.up = M.F_MED; D.wall = pal(PAL.arid); }
      else if (q < R.brickShare) { D.up = M.F_BRICK; D.wall = pal(PAL.brick); }
      else if (R.timber && dens > 0.3 && dens < 0.75 && q > 0.94) { D.up = M.F_TIMBER; D.wall = [0.95, 0.93, 0.88]; D.gf = 0; D.pitch = 1.05; }
      const flat = R.arid ? 0.9 : R.jp ? 0.25 : 0.05;
      if (g(29) >= flat) pitched(R.nordic || R.na || R.med ? 'gable' : g(31) < 0.17 ? 'hip' : g(31) < 0.27 ? 'halfhip' : 'gable', D.pitch, R.na ? M.SLATE : M.TILES, roofTone());
      break;
    }
    case 'barn': D.W = known ? b.H * 0.6 : 4 + h(3) * 1.2; D.up = 0; D.gf = M.G_HALL; D.gv = [0, 3, 2, 3]; D.ax = 4; D.wall = h(4) < R.brickShare + 0.15 ? pal(PAL.brick) : pal(PAL.house); D.plain = D.wall[0] - D.wall[2] > 0.2 ? M.BRICK : M.PLAIN;
      if (h(9) < 0.4) { D.plain = M.WOOD; D.wall = [0.55, 0.44, 0.34]; D.gf = 0; D.gate = true; }
      pitched('gable', 0.5 + h(4) * 0.25, h(6) < 0.55 ? M.TILES : M.SEAM, h(6) < 0.55 ? roofTone() : pick(PAL.zinc, h(5))); break;
    case 'hall': {
      const n = known ? n0 : 2; D.n = n; D.W = known ? Math.max(4, b.H - b.minH) : 5.6 + h(3) * 3 + Math.min(4, a / 2500); D.up = M.F_HALL; D.gf = M.G_HALL; D.gv = [0, 1, 2, 3]; D.gh = 4.3; D.ax = 4; D.wall = pal(PAL.hall); D.plain = M.METAL;
      if (land === 'retail' || (land === 'commercial' && h(4) < 0.5)) { D.gf = M.G_MARKET; D.gv = [1, 2, 3, 2]; D.band = pick(C(['#a63a34', '#2f5f8f', '#3f7a4c', '#c98a2c', '#5b6168', '#e0dfda', '#7a3f6a']), h(6)); }
      D.hallRoof = true; if (h(7) < 0.35) pitched('gable', 0.13, M.SEAM, pick(PAL.zinc, h(5))); break;
    }
    case 'market': D.W = known && b.H > 5 ? Math.max(4.6, Math.min(8, b.H)) : 5.2; D.n = 1; D.up = 0; D.plain = M.PLAIN; D.gf = M.G_MARKET; D.gv = [1, 2, 3, 2]; D.gh = 4.1; D.ax = 4; D.wall = pick(C(['#ece9e1', '#e3ddcf', '#d8d9d6']), h(5)); D.band = mark.col || [0.35, 0.37, 0.4]; if (h(7) < 0.4 && a < 1900) pitched('gable', 0.32, M.TILES, h(8) < 0.6 ? pick(PAL.tile, h(9)) : pick(PAL.dark, h(9))); break;
    case 'station': { const n = known ? Math.max(1, n0) : a > 900 ? 2 : a > 260 ? 2 : 1; setLevels(n, 3.7); D.up = M.F_ALTBAU; D.gf = M.G_OFFICE; D.gh = 4.2; D.ax = 3.4; const q = h(4); D.wall = q < R.brickShare + 0.15 ? pal(PAL.brick) : pal(PAL.altbau); if (q < R.brickShare + 0.15) D.up = M.F_BRICK; if (n < 5 && a < 2600) pitched('hip', 0.8, h(6) < 0.6 ? M.TILES : M.SLATE, h(6) < 0.6 ? roofTone() : pick(PAL.slate, h(8))); break; }
    case 'school': setLevels(known ? n0 : 2 + (h(3) < 0.3 ? 1 : 0), 3.5); D.up = h(4) < 0.5 ? M.F_BAND : h(4) < 0.5 + R.brickShare * 0.5 ? M.F_BRICK : M.F_PLASTER; D.gf = M.G_OFFICE; D.ax = 3.4; D.gh = 3.6; D.wall = D.up === M.F_BRICK ? pal(PAL.brick) : pal(PAL.plaster); if (D.up !== M.F_BAND && h(7) < 0.5) pitched('hip', 0.6, M.TILES, roofTone()); break;
    case 'office': case 'tower': case 'part': {
      const H = b.H - b.minH; const n = known ? Math.max(1, Math.round(H / 3.6)) : Math.max(2, Math.round((th || 11) / 3.66)); setLevels(n, 3.55); if (known) { D.W = Math.max(2.4, H); D.n = Math.max(1, Math.round(D.W / 3.55)); }
      const q = h(4), res = type === 'tower' && !/commercial|retail|industrial/.test(land) && b.H < 75;
      D.up = res && q < 0.55 ? (q < 0.3 ? M.F_BALCONY : M.F_PLASTER) : q < 0.5 ? M.F_BAND : q < 0.8 ? M.F_GLASS : M.F_PLASTER;
      if (type === 'part' && D.W < 14 && q > 0.3) D.up = q < 0.3 + R.brickShare ? M.F_BRICK : M.F_ALTBAU;
      D.wall = D.up === M.F_BRICK ? pal(PAL.brick) : res ? pal(PAL.plaster) : pal(PAL.office); D.ax = D.up === M.F_BALCONY ? 3.4 : 3.6;
      if (!part) { D.gf = res ? M.G_HOME : M.G_OFFICE; D.gh = res ? 3 : 4.2; }
      break;
    }
    default: {   // block: Mehrfamilien- und Geschäftshäuser
      let n;
      if (known) n = n0; else if (th > 9.5) { n = Math.max(1, Math.round(th / 3.66)); n = front ? Math.max(2, n - (h(3) < 0.35 ? 1 : 0)) : Math.max(1, Math.min(n - 1, 1 + Math.floor(h(3) * 3.2))); } else n = 2 + (h(3) < 0.45 ? 1 : 0);
      const old = R.old && dens > 0.6 && n >= 3 && n <= 7, q = h(4), ql = h(41);
      if (R.med) { D.up = M.F_MED; D.wall = pal(PAL.med); }
      else if (R.arid) { D.up = q < 0.5 ? M.F_MED : M.F_PLASTER; D.wall = pal(PAL.arid); }
      else if (R.na) { D.up = q < 0.45 ? M.F_BRICK : q < 0.6 && n <= 3 ? M.F_SIDING : q < 0.8 ? M.F_BAND : M.F_PLASTER; D.wall = D.up === M.F_BRICK ? pal(PAL.brick) : D.up === M.F_SIDING ? pal(PAL.siding) : pal(PAL.office); }
      else if (R.jp) { D.up = q < 0.45 ? M.F_PLASTER : q < 0.7 ? M.F_BALCONY : M.F_BAND; D.wall = pal(PAL.office); }
      else if (q < R.brickShare * 0.85) { D.up = M.F_BRICK; D.wall = pal(PAL.brick); }
      else if (old && ql < 0.62) { D.up = M.F_ALTBAU; D.wall = pal(PAL.altbau); }
      else { D.up = n >= 3 && ql > 0.66 && a > 180 ? M.F_BALCONY : M.F_PLASTER; D.wall = pal(PAL.plaster); }
      D.ax = D.up === M.F_ALTBAU ? 2.75 : D.up === M.F_BALCONY ? 3.4 : 3.05;
      setLevels(n, D.up === M.F_ALTBAU ? 3.5 : 2.95);
      D.gf = M.G_HOME; D.gh = 3;
      const sh = ctx.shops ? ctx.shops(b) : 0;
      if (sh > 0 || (front && dens > 0.7 && n >= 3 && road && road.e.prof.rank >= 5 && h(6) < 0.4)) { D.gf = M.G_SHOP; D.gh = 4; D.ax = Math.max(D.ax, 3); D.shop = 1; D.W += known && !lv ? 0 : 1; }
      const slopeP = R.arid || R.na || R.jp ? 0.06 : R.med ? 0.72 : n > 7 ? 0 : old ? 0.72 : 0.6;
      if (h(29) < slopeP && a < 1500) {
        if (R.fr && old) pitched('mansard', 1, M.SEAM, pick(PAL.zinc, h(8)));
        else if (R.med) pitched('hip', 0.34, M.TILES, roofTone());
        else pitched(old && h(33) < 0.45 ? 'mansard' : h(33) < 0.75 ? 'gable' : 'hip', old ? 0.95 : 0.72, old && h(35) < 0.3 ? M.SLATE : M.TILES, old && h(35) < 0.3 ? pick(PAL.slate, h(8)) : roofTone());
      }
    }
  }
  if (type === 'church') { D.W = known ? Math.max(5, Math.min(18, b.H * 0.6)) : Math.max(4.5, Math.min(13, Math.sqrt(a) * 0.42)); D.n = 1; D.up = 0; D.gf = 0; const br = h(4) < R.brickShare + 0.15; D.wall = br ? pal(PAL.brick) : pick(PAL.altbau, h(5)); D.plain = br ? M.BRICK : M.PLAIN; pitched('gable', 1.25, h(6) < 0.5 ? M.TILES : M.SLATE, h(6) < 0.5 ? roofTone() : pick(PAL.slate, h(8))); }
  if (type === 'kiosk') { D.W = 4.2; D.n = 1; D.up = 0; D.gf = M.G_MARKET; D.gv = [1, 1, 3, 2]; D.gh = 3.6; D.ax = 4; D.wall = [0.9, 0.9, 0.88]; D.band = mark.col || [0.4, 0.42, 0.45]; D.roof = 'flat'; }
  // eingetragenes Baumaterial oder eingetragene Hausfarbe
  const key = typeof b.p.colour === 'string' ? b.p.colour.toLowerCase() : '', stoff = STOFF[key];
  if (stoff && !(mark && mark.kind !== 'station')) material(D, stoff, type, pal, h, a);
  else if (key && !mark && !/^#(d9d0c9|d6d6d6)$/.test(key)) {
    const c = hexToRgb(NAMED[key] || key);
    if (c) {   // gestrichene Farbe: etwas ausgeblichen, nie reines Schwarz oder Weiß
      const l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], red = c[0] > c[1] + 0.16 && c[1] < 0.56 && c[0] - c[2] > 0.18;
      D.wall = c.map(v => Math.min(0.95, Math.max(0.2, l + (v - l) * 0.82)));
      if (red && D.up && D.up !== M.F_HALL && D.up !== M.F_GLASS && D.up !== M.F_SIDING && !R.med) D.up = M.F_BRICK;
      else if (D.up === M.F_BRICK && !red) D.up = type === 'house' ? M.F_HOUSE : D.n >= 3 && R.old && dens > 0.6 ? M.F_ALTBAU : M.F_PLASTER;
      if (D.up === M.F_GLASS && l > 0.72) D.up = M.F_BAND;
    }
  }
  if (D.up === M.F_BRICK) D.plain = M.BRICK;
  if (D.up === M.F_SIDING && D.plain === M.PLAIN) D.plain = M.PLAIN;
  const j = 0.95 + h(6) * 0.09; D.wall = D.wall.map(c => Math.min(1, c * j));
  if (!known && D.W > 60) D.W = 60;
  return D;
}

// detail: Kamine, Gauben, Dachrinnen … in einen eigenen Puffer dt (nur in der Nähe sichtbar; yards.js und places.js ergänzen ihn)
export function buildBuildings(plots, { hAt, region: R, roads = null, shops = null, marks = null, detail = true, far = false, edges = null, wide = null }) {
  const mb = new MeshBuf(), dt = new MeshBuf();
  const coll = [], collOff = [], collH = [];
  const signs = [];
  const L = plots.list, ctx = { plots, R, roads, shops, marks };
  if (!L.length) return { mb, dt, count: 0, coll: { pts: coll, off: collOff, h: collH }, signs };

  // Fahrbahn näher als m am Punkt?
  const onLane = wide && !far ? (x, z, m) => { let hit = false; wide.each(x, z, (e, i, u, d) => { if (e.brunnel !== 'bridge' && d < e.prof.width / 2 + m) hit = true; }); return hit; } : null;
  // 1. Umriss: rechteckige Häuser als Rechteck, sonst wie in der Karte
  const roofs = [];
  for (const b of L) if (b.roof || (marks && marks.get(b.i) && marks.get(b.i).skip)) { b.skip = true; if (b.roof && b.own && !(marks && marks.get(b.i) && marks.get(b.i).skip)) roofs.push(b); }
  const foreign = (b) => (x, z) => { if (inRing(b.outer, x, z)) return false; for (const o of plots.all(x, z)) if (o !== b && !o.skip && o.minH < 2.5) return true; return false; };
  for (const b of L) {
    if (b.skip) { b.par = b.i; continue; }
    b.box = b.outer.length <= 60 && b.holes.length === 0 ? obb(b.outer) : null;
    b.rect = !!b.box && b.area / b.box.area > 0.8 && b.box.hw > 1.2;
    if (b.rect && onLane) { const o = clearBox(b.box, (x, z) => !inRing(b.outer, x, z) && onLane(x, z, 0.25)); if (o) b.box = o; else b.rect = false; }
    if (b.rect && !far && b.area / b.box.area < 0.985) { const o = clearBox(b.box, foreign(b), 0.35); if (o) b.box = o; else b.rect = false; }
    b.par = b.i;
  }
  // Buden und Schuppen mitten auf der Fahrbahn (ungenaue Karte) entfallen
  if (wide && !far) for (const b of L) if (!b.skip && !b.minH && b.area < 60) { let hit = false; wide.each(b.cx, b.cz, (e, i, u, d) => { if (!e.brunnel && d < e.prof.width / 2 - 0.3) hit = true; }); if (hit) b.skip = true; }
  const gates = edges ? findGates(plots, edges) : new Map();
  // 2. Hausreihen: aneinandergebaute kleine Häuser gleicher Größe bekommen dieselbe Bauart
  const find = (i) => { while (L[i].par !== i) i = L[i].par = L[L[i].par].par; return i; };
  if (!far) for (const b of L) {
    if (b.skip || !b.rect || b.area < 30 || b.area > 170 || b.minH) continue;
    const c = corners(b.box); let hit = 0;
    for (let q = 0; q < 4; q++) {
      const p = c[q], r = c[(q + 1) % 4], l = Math.hypot(r[0] - p[0], r[1] - p[1]); if (l < 4) continue;
      const o = plots.at((p[0] + r[0]) / 2 + (r[1] - p[1]) / l * 0.8, (p[1] + r[1]) / 2 - (r[0] - p[0]) / l * 0.8, b);
      if (o && !o.skip && o.rect && o.area >= 30 && o.area < 170 && o.area / b.area > 0.62 && o.area / b.area < 1.6 && o.H === b.H) { const x = find(b.i), y = find(o.i); if (x !== y) L[x].par = y; hit++; }
    }
    b.rowHit = hit;
  }
  const rows = new Map(); if (!far) for (const b of L) if (b.rowHit) { const r = find(b.i); rows.set(r, (rows.get(r) || 0) + 1); }
  // Bauteile, unter denen in der Karte etwas fehlt (Turmaufsätze ohne Zwischenstück, Obergeschosse ohne Erdgeschoss), bis auf das nächste Bauteil
  // oder den Boden verlängern, sonst schweben sie. Frei bleiben dünne Dächer, Bauteile über Straßen und Gleisen und alles, was seitlich
  // an einem höheren Bauteil hängt (Übergang, Erker)
  const under = (b, x, z) => { let h = 0; for (const o of plots.around(x, z, 0.5)) if (o !== b && !o.skip && o.minH < b.minH - 0.3 && inRing(o.outer, x, z)) h = Math.max(h, Math.min(o.H, b.minH)); return h; };
  const tall = (b, x, z) => { for (const o of plots.around(x, z, 0.5)) if (o !== b && !o.skip && o.minH < b.minH && o.H > b.minH + 0.5 && inRing(o.outer, x, z)) return true; return false; };
  for (const b of L) {
    if (b.skip || b.minH < 2.6 || b.H - b.minH < 2.5 || b.over !== undefined || b.pass) continue; const P = b.outer, mid = inRing(P, b.cx, b.cz), c = mid ? under(b, b.cx, b.cz) : Infinity; let low = c;
    if (!(b.minH >= 6 && b.area <= 900 && mid && c >= 4.6 && b.minH - c >= 0.6)) {   // sonst: Ruht es irgendwo auf?
      let rest = mid && b.minH - c < 0.8; const n = P.length / 2, st = Math.max(1, Math.floor(n / 12)); for (let i = 0; i < n && !rest; i += st) for (const f of [0.35, 0.85]) { const x = b.cx + (P[i * 2] - b.cx) * f, z = b.cz + (P[i * 2 + 1] - b.cz) * f; if (!inRing(P, x, z)) continue; const h = under(b, x, z); if (b.minH - h < 0.8) { rest = true; break; } low = Math.min(low, h); }
      if (rest || low === Infinity) continue;
    }
    let held = false; for (let i = 0; i < P.length && !held; i += 2) {
      const dx = P[i] - b.cx, dz = P[i + 1] - b.cz, l = Math.hypot(dx, dz) || 1, j = (i + 2) % P.length, ex = P[j] - P[i], ez = P[j + 1] - P[i + 1], m = Math.hypot(ex, ez) || 1, x = P[i] + ex / 2, z = P[i + 1] + ez / 2;
      held = tall(b, P[i] + dx / l * 0.4, P[i + 1] + dz / l * 0.4) || tall(b, x + ez / m * 0.5, z - ex / m * 0.5) || tall(b, x - ez / m * 0.5, z + ex / m * 0.5);
    }
    if (!held) b.low = low;
  }
  for (const b of L) if (b.low !== undefined) b.minH = b.low;
  // 3. Bauart und Höhe
  const plan = (b) => {
    const S = { a: Math.round(b.cx * 2), b: Math.round(b.cz * 2), row: false, g: 0 };
    const root = far ? b.i : find(b.i); S.row = (rows.get(root) || 0) >= 3; S.g = S.row ? Math.round(L[root].cx * 2) + 7919 * Math.round(L[root].cz * 2) : S.a + 7919 * S.b;
    // Basis: niedrigste Geländehöhe unter dem Grundriss; Bauteile über einer Straße lassen die Durchfahrt frei
    let y = Infinity; const o = b.outer, st = Math.max(2, Math.floor(o.length / 20) * 2);
    for (let i = 0; i < o.length; i += st) y = Math.min(y, hAt(o[i], o[i + 1]));
    b.base = Math.min(y, hAt(b.cx, b.cz)); if (b.deck !== undefined && b.cap === undefined && b.deck - b.base > 4 && (b.H === 5 || b.H < b.deck - b.base + 2 || b.deckLen > 20)) b.cap = b.deck - 1.6;   // mehr als 20 m Hochstraße: Das Haus steht unter ihr
    if (b.cap !== undefined) { b.H = Math.max(2.4, b.cap - b.base); if (Math.abs(b.H - 5) < 0.01) b.H = 4.98; b.flat = true; }   // Haus unter Gleisen oder einer Brücke
    if (b.over !== undefined) { const m = b.over + 4.7 - b.base; if (m > b.minH && m < b.minH + 9) { if (b.H - m > 2.6) b.minH = m; else if (b.minH <= 2.5) { b.H = m + Math.max(0.6, b.H - b.minH); b.minH = m; } } }   // niedrige Vordächer rücken ganz nach oben
    b.S = S; b.D = design(b, S, ctx); if (b.flat) { b.D.roof = 'flat'; b.D.W = Math.min(b.D.W, b.H - b.minH); }
    if (S.row && b.D.type === 'house') { b.D.wall = b.D.wall.map((c, i) => c * 0.8 + pick(b.D.up === M.F_BRICK ? PAL.brick : PAL.house, hash32(S.g, 5))[i] * 0.2); }
    b.top = b.base + b.minH + b.D.W;
    // Durchfahrt: Über ihr muss das Haus noch Decke und Dach haben, sonst ragen ihre Wände heraus. Schuppen auf der Straße entfallen,
    // und wo die Straße am Hang über dem Dach liegt, gibt es keine Durchfahrt
    const G = gates.get(b); if (G) {
      const keep = []; let need = 0;
      for (const g of G) {
        let lo = Infinity, hi = -Infinity; if (!g.deck) for (let i = 0; i + 1 < g.p.length; i++) { const p = g.p[i], q = g.p[i + 1], m = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]))); for (let k = 0; k <= m; k++) { const t = k / m; if (!inPoly(b, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)) continue; const y = p[2] + (q[2] - p[2]) * t; lo = Math.min(lo, y); hi = Math.max(hi, y); } }
        if (lo < Infinity && lo > b.top - 0.6) continue; keep.push(g); if (hi > -Infinity) need = Math.max(need, hi + Math.min(g.H, 3.3) + 0.55 - b.top);
      }
      if (need > 0 && b.minH < 0.5) { if (b.area < 70) return false; if (need < 4.5) { b.D.W += need; b.top += need; } }
      if (!keep.length) gates.delete(b); else if (keep.length < G.length) gates.set(b, keep);
    }
    let roof = b.D.roof;
    if (far && !b.rect && roof !== 'flat') { roof = 'flat'; b.top += 1.2; }
    if (roof !== 'flat' && b.holes.length) roof = 'flat';
    if (roof !== 'flat' && !b.rect && roof !== 'mansard') roof = 'hip';
    if (b.rect && roof === 'gable' && b.box.hw > 10.5 && !b.D.hallRoof) roof = 'mansard';
    b.roofKind = roof; b.useBox = b.rect && roof !== 'flat';
    if (b.useBox) { const c = corners(b.box), xs = c.map(p => p[0]), zs = c.map(p => p[1]); b.fx0 = Math.min(...xs); b.fx1 = Math.max(...xs); b.fz0 = Math.min(...zs); b.fz1 = Math.max(...zs); }
    else { b.fx0 = b.x0; b.fx1 = b.x1; b.fz0 = b.z0; b.fz1 = b.z1; }
    return true;
  };
  for (const b of L) if (!b.skip && !tolerant('Hausentwurf', () => plan(b))) b.skip = true;

  // Zwei gleich hohe Flachdächer übereinander (Haus und Bauteil, doppelt erfasste Häuser) flimmern: das kleinere liegt etwas tiefer
  const flatOf = (b) => !b.skip && b.D && b.roofKind === 'flat';
  for (const b of L) if (flatOf(b)) {
    let k = 0; for (const o of plots.within(b.fx0, b.fz0, b.fx1, b.fz1)) if (o !== b && flatOf(o) && Math.abs(o.top - b.top) < 0.03 && (o.area > b.area || (o.area === b.area && o.i < b.i)) && (inPoly(o, b.cx, b.cz) || inPoly(b, o.cx, o.cz) || [0, 1, 2, 3].some(q => { const i = Math.floor(b.outer.length / 8 * q) * 2; return inPoly(o, b.outer[i] * 0.9 + b.cx * 0.1, b.outer[i + 1] * 0.9 + b.cz * 0.1); }))) k++;
    if (k) b.down = Math.min(3, k) * 0.045;
  }
  for (const b of L) if (b.down) { b.top -= b.down; b.D.W -= b.down; }

  // Liegt der Punkt im sichtbaren Grundriss (Rechteck bei geneigtem Dach, sonst Umriss aus der Karte)?
  const inFoot = (b, x, z) => {
    if (x < b.fx0 || x > b.fx1 || z < b.fz0 || z > b.fz1) return false; if (!b.useBox) return inPoly(b, x, z);
    const o = b.box, dx = x - o.cx, dz = z - o.cz; return Math.abs(dx * o.ux + dz * o.uz) <= o.hl && Math.abs(dz * o.ux - dx * o.uz) <= o.hw;
  };
  // Häuser überlappen sich in der Karte oft (Umriss und Bauteile) oder teilen sich eine Wand. Je Wand: Wo verdeckt sie ein anderes
  // Haus, wo steht dessen Wand in derselben Ebene (die niedrigere entfällt, sonst flimmern beide), wo ist es Brandwand?
  // Ergebnis: party 0 frei, 1 ganz verdeckt, 2 am Nachbarn, aber höher; cut: Abschnitte [von, bis, oben, unten] ohne Wand
  // Wessen Wand bleibt, muss von beiden Seiten aus gleich entschieden werden – sonst lassen beide Häuser sie weg
  const low = (b) => b.minH < 0.5 ? -Infinity : b.base + b.minH, wins = (o, b) => o.top !== b.top ? o.top > b.top : low(o) !== low(b) ? low(o) < low(b) : o.i < b.i;
  const WAY = 0.35, hides = (b, N, x0, z0, x1, z1, l, ya, yb) => {
    const tx = (x1 - x0) / l, tz = (z1 - z0) / l, nx = tz, nz = -tx, ax = Math.min(x0, x1) - 0.6, bx = Math.max(x0, x1) + 0.6, az = Math.min(z0, z1) - 0.6, bz = Math.max(z0, z1) + 0.6;
    const C = N.filter(o => o.fx0 < bx && o.fx1 > ax && o.fz0 < bz && o.fz1 > az), G = new Map(); if (!C.length) return null;
    for (const o of C) { const g = gates.get(o); if (g) G.set(o, g); }   // neben einer Durchfahrt im Nachbarhaus sieht man die Wand
    let adj = false, twin = false;
    const from = (s) => {   // ab welcher Höhe ist die Wand hier verdeckt?
      const x = x0 + tx * s, z = z0 + tz * s; let r = Infinity; adj = twin = false;
      for (const o of C) {
        const g = G.get(o); if (g && inGate(g, x, z)) continue; const lo = low(o);
        if (inFoot(o, x + nx * 0.55, z + nz * 0.55)) adj = true;
        if (inFoot(o, x + nx * 0.12, z + nz * 0.12)) { if (o.top >= yb - 0.05 && lo < r) r = lo; }
        else if (lo < r && inFoot(o, x - nx * 0.12, z - nz * 0.12) && wins(o, b)) { r = lo; twin = true; }
      }
      return r <= ya + 0.3 ? -Infinity : r;
    };
    const X = []; { const m = Math.max(2, Math.min(64, Math.ceil(l / 0.7))); if (l > 1) X.push(0.012); for (let k = 0; k < m; k++) X.push(l * (k + 0.5) / m); if (l > 1) X.push(l - 0.012); }   // auch dicht an den Enden: Dort überlappen sich Häuser oft um eine Handbreit, oder es bleibt eine Fuge
    const m = X.length, S = []; let all = true, blind = true;
    for (let k = 0; k < m; k++) { const r = from(X[k]); S.push([r, twin]); if (r !== -Infinity) { all = false; if (!adj && (l <= 1 || (k && k < m - 1))) blind = false; } }
    if (all) return { party: 1, cut: [], twin: [] };
    const cut = [], ends = []; for (let k = 0; k < m;) {
      const [r, w] = S[k]; let q = k + 1; while (q < m && S[q][0] === r) q++;
      if (r !== Infinity) {
        const edge = (i, j) => { if (j < 0) return 0; if (j >= m) return l; let a = X[i], c = X[j]; for (let n = 0; n < 6; n++) { const h = (a + c) / 2; if (from(h) === r) a = h; else c = h; } return a; };
        const a = edge(k, k - 1), e = edge(q - 1, q); if (e - a > 0.05) { cut.push([a, e, Infinity, r]); if (w || S[q - 1][1]) { if (a > 0.05) ends.push([a, 1, r]); if (e < l - 0.05) ends.push([e, -1, r]); } }
      }
      k = q;
    }
    return { party: blind ? 2 : 0, cut, ends };
  };

  // 4. Geometrie
  let count = 0;
  const erect = (b) => {
    const D = b.D, S = b.S, h = (n) => hash32(S.a, S.b, n), base = b.base; let y0 = base + b.minH, yt = b.top;
    if (b.minH < 2.5 && D.W > 1.5) {
      collOff.push(coll.length / 2); for (let i = 0; i < b.outer.length; i++) coll.push(b.outer[i]);
      collH.push(y0, yt);
    }
    const roof = b.roofKind, useBox = b.useBox; let bx = b.box;
    if (far) { D.gf = 0; if (!D.up) D.up = D.type === 'church' || D.type === 'garage' || D.type === 'barn' ? 0 : M.F_HALL; }
    let ring = useBox ? corners(bx).flat() : b.outer;
    let n = ring.length / 2;
    // Nachbarwände: verdeckt (weglassen) oder Brandwand ohne Fenster
    const party = new Uint8Array(n), mates = far ? [] : [...plots.within(b.fx0 - 0.6, b.fz0 - 0.6, b.fx1 + 0.6, b.fz1 + 0.6)].filter(o => o !== b && !o.skip && o.D && o.top > y0 + 0.3 && o.base + o.minH < yt - 0.3 && o.fx0 < b.fx1 + 0.6 && o.fx1 > b.fx0 - 0.6 && o.fz0 < b.fz1 + 0.6 && o.fz1 > b.fz0 - 0.6);
    const hidden = (rg, m) => { if (!mates.length) return null; const r = []; for (let i = 0; i < m; i++) { const j = (i + 1) % m, l = Math.hypot(rg[j * 2] - rg[i * 2], rg[j * 2 + 1] - rg[i * 2 + 1]); r.push(l < 0.02 ? null : hides(b, mates, rg[i * 2], rg[i * 2 + 1], rg[j * 2], rg[j * 2 + 1], l, y0, yt)); } return r; };
    let cover = hidden(ring, n); if (cover) for (let i = 0; i < n; i++) if (cover[i]) party[i] = cover[i].party;
    // Steht an dieser Kante bis zur Höhe y1 die Wand eines Nachbarn? 2: überall (das Dach braucht dort keinen Giebel), 1: teilweise (Giebel etwas zurücksetzen)
    const behind = (x0, z0, x1, z1, y1) => {
      const l = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / l * 0.12, nz = -(x1 - x0) / l * 0.12, N = l > 0.05 ? mates.filter(o => o.top >= y1 - 0.05 && low(o) < yt + 0.05) : []; if (!N.length) return 0; const m = Math.max(2, Math.ceil(l / 1.2)); let c = 0;
      for (let k = 0; k < m; k++) { const t = (k + 0.5) / m, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (N.some(o => inFoot(o, x + nx, z + nz) || inFoot(o, x - nx, z - nz))) c++; } return c === m ? 2 : c ? 1 : 0;
    };
    // Firstrichtung: Brandwände sind immer die Giebelseiten (Reihenhäuser)
    if (useBox && (roof === 'gable' || roof === 'halfhip') && (party[0] || party[2]) && !(party[1] || party[3]) && bx.hl < 11) {
      bx = turn(bx); ring = corners(bx).flat(); const p = [party[1], party[2], party[3], party[0]]; for (let q = 0; q < 4; q++) party[q] = p[q]; cover = [cover[1], cover[2], cover[3], cover[0]];
    }
    // Schauseite: Wand, die am ehesten zur nächsten Straße zeigt
    let front = -1;
    {
      let best = -Infinity; const r = D.road;
      for (let i = 0; i < n; i++) {
        if (party[i]) continue;
        const j = (i + 1) % n, dx = ring[j * 2] - ring[i * 2], dz = ring[j * 2 + 1] - ring[i * 2 + 1], l = Math.hypot(dx, dz); if (l < 2.6) continue;
        let s = Math.min(l, 14) * 0.03;
        if (r) { const mx = (ring[i * 2] + ring[j * 2]) / 2, mz = (ring[i * 2 + 1] + ring[j * 2 + 1]) / 2, ex = r.x - mx, ez = r.z - mz, e = Math.hypot(ex, ez) || 1; s += (dz / l * ex - dx / l * ez) / e - e * 0.01; }
        if (s > best) { best = s; front = i; }
      }
    }
    b.front = front; b.ring = ring;
    const uOff = Math.floor(h(71) * 40), vOff = Math.floor(h(72) * 40);
    const wallC = D.wall, dark = [wallC[0] * 0.93, wallC[1] * 0.93, wallC[2] * 0.93];
    const total = yt - y0;
    let gh = D.gf ? (D.n <= 1 && !D.gh ? total : D.gh || D.sh) : 0;
    if (gh && total - gh < 1.5) gh = D.gf === M.G_MARKET || D.gf === M.G_HALL ? Math.min(total, gh) : total;
    const upN = D.up ? Math.max(1, Math.round((total - gh) / D.sh)) : 0, home = D.up === M.F_BRICK || D.plain === M.BRICK ? M.G_BRICK : M.G_HOME;
    const parapet = b.flat ? 0 : roof === 'flat' && !b.minH && b.area > 60 ? 0.45 : roof === 'flat' && b.area > 200 ? 0.6 : 0;
    const gate = gates.get(b); let op = null, seg = 0;
    // Wandstück mit Aussparungen: Durchfahrten und verdeckte Abschnitte
    const wall = (mb, x0, z0, x1, z1, nx, nz, ya, yb, u0, u1, v0, v1, c) => {
      if (!op || Math.abs(Math.hypot(x1 - x0, z1 - z0) - seg) > 0.01) return wallOf(mb, x0, z0, x1, z1, nx, nz, ya, yb, u0, u1, v0, v1, c);
      const part = (a, e, lo, hi) => { const s = a / seg, t = e / seg; if (e - a > 0.03 && hi - lo > 0.03) wallOf(mb, x0 + (x1 - x0) * s, z0 + (z1 - z0) * s, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, nx, nz, lo, hi, u1 + (u0 - u1) * t, u1 + (u0 - u1) * s, v0 + (v1 - v0) * (lo - ya) / (yb - ya), v0 + (v1 - v0) * (hi - ya) / (yb - ya), c); };
      for (const [a, e, R] of op) { let y = ya; for (const [lo, hi] of R) { if (lo > y) part(a, e, y, Math.min(yb, lo)); y = Math.max(y, hi); } if (y < yb) part(a, e, y, yb); }
    };
    const doWalls = (rg, m, pty, cov) => {
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % m, x0 = rg[i * 2], z0 = rg[i * 2 + 1], x1 = rg[j * 2], z1 = rg[j * 2 + 1], l = Math.hypot(x1 - x0, z1 - z0);
        if (l < 0.02 || (pty && pty[i] === 1)) continue;
        const nx = (z1 - z0) / l, nz = -(x1 - x0) / l, hid = cov && cov[i]; op = null; if (hid && hid.party === 1) continue;
        const ways = gate ? openings(gate, x0, z0, x1, z1, yt) : []; if (ways.length || (hid && hid.cut.length)) { seg = l; op = spans(hid ? [...ways, ...hid.cut] : ways, l); }
        // schmale Fuge an den Enden verdeckter Abschnitte schließen
        if (hid) for (const [s, d, r] of hid.ends) { const ex = x0 + (x1 - x0) * s / l, ez = z0 + (z1 - z0) * s / l, tx = (x1 - x0) / l * d, tz = (z1 - z0) / l * d, y = Math.max(y0 - 0.5, r), ix = ex - nx * WAY, iz = ez - nz * WAY; mb.mat = D.plain; if (d > 0) wallOf(mb, ex, ez, ix, iz, tx, tz, y, yt, 0, WAY, 0, yt - y, dark); else wallOf(mb, ix, iz, ex, ez, tx, tz, y, yt, 0, WAY, 0, yt - y, dark); }
        // Sockel bis unter das Gelände, 2 cm vor der Wand (in derselben Ebene flimmerten beide)
        if (!b.minH && !far) { mb.mat = M.CONCRETE; wall(mb, x0 + nx * 0.02, z0 + nz * 0.02, x1 + nx * 0.02, z1 + nz * 0.02, nx, nz, y0 - 1.5, y0 + (D.gf || !D.up ? 0.02 : 0.25), 0, l, 0, 1.5, PLINTH); }
        if (far && !b.minH) y0 = base - 1.5;
        const blind = (pty && pty[i] === 2) || l < 1.7;
        if (blind || (!D.gf && !D.up)) { mb.mat = D.plain; wall(mb, x0, z0, x1, z1, nx, nz, y0, yt, 0, l, 0, total, blind ? dark : wallC); if (!blind && i === front && (D.door || D.gate) && !op) gateOn(x0, z0, x1, z1, nx, nz, l); continue; }
        const nb = Math.max(1, Math.round(l / D.ax)); let yb = y0;
        let a0 = Math.floor(hash32(S.a + i * 17, S.b, 73) * 4);
        if (D.up === M.F_BALCONY) a0 = nb >= 3 ? 0 : 3;
        if (gh) {
          let v = 0, ga = a0;
          if (D.gf === M.G_HOME) { if (i === front) { v = h(75) < 0.5 ? 0 : 1; const dq = v ? 2 : 1; ga = nb >= 4 ? a0 : ((dq - Math.floor((nb - 1) * h(76) + 0.5)) % 4 + 4) % 4; } else v = D.type === 'house' ? (hash32(S.a + i, S.b, 77) < 0.45 ? 2 : 3) : 3; }
          else if (D.gf === M.G_SHOP) { v = D.road && (i === front || (l > 7 && plots.at((x0 + x1) / 2 + nx * 3, (z0 + z1) / 2 + nz * 3, b) === null && facesRoad(D.road, x0, z0, x1, z1, nx, nz))) ? Math.floor(hash32(S.a + i * 5, S.b, 78) * 4) : -1; ga = 0; }
          else if (D.gv) { v = i === front ? D.gv[0] : D.gv[1 + Math.floor(hash32(S.a + i * 3, S.b, 79) * 3)]; if (D.gf === M.G_MARKET) ga = 0; }
          else v = Math.floor(hash32(S.a + i, S.b, 80) * 4);
          if (v < 0) { mb.mat = home; v = 3; } else mb.mat = D.gf === M.G_HOME ? home : D.gf;
          wall(mb, x0, z0, x1, z1, nx, nz, yb, y0 + gh, uOff + ga / 4, uOff + (ga + nb) / 4, v / 4 + 0.001, (v + 1) / 4 - 0.001, wallC);
          yb = y0 + gh;
        }
        if (yt - yb > 0.05) {
          if (D.band) { mb.mat = M.PLAIN; wall(mb, x0, z0, x1, z1, nx, nz, yb, yt, 0, l, 0, yt - yb, D.band); }
          else if (!D.up) { mb.mat = D.plain; wall(mb, x0, z0, x1, z1, nx, nz, yb, yt, 0, l, 0, yt - yb, wallC); }
          else if (D.up === M.F_HALL) { mb.mat = D.up; wall(mb, x0, z0, x1, z1, nx, nz, yb, yt, uOff + a0 / 4, uOff + (a0 + nb) / 4, gh ? 0.14 : 0, 0.999, wallC); }
          else { mb.mat = D.up; wall(mb, x0, z0, x1, z1, nx, nz, yb, yt, uOff + a0 / 4, uOff + (a0 + nb) / 4, vOff, vOff + upN / 4, wallC); }
        }
      }
    };
    // Garagen- oder Scheunentor als Ausschnitt der Hallenfassade
    const gateOn = (x0, z0, x1, z1, nx, nz, l) => {
      const w = Math.min(l - 0.5, D.gate ? 4.2 : l > 5 ? 4.8 : 2.6), hh = Math.min(yt - y0 - 0.15, D.gate ? 3.4 : 2.25), m = 0.5, tx = (x1 - x0) / l, tz = (z1 - z0) / l;
      const ax = x0 + tx * (l * m - w / 2) + nx * 0.04, az = z0 + tz * (l * m - w / 2) + nz * 0.04;
      mb.mat = M.G_HALL; wallOf(mb, ax, az, ax + tx * w, az + tz * w, nx, nz, y0, y0 + hh, 0.105, 0.425, 0.5, 0.72, [0.86, 0.86, 0.84]);
    };
    doWalls(ring, n, party, cover);
    for (const hr of b.holes) doWalls(hr, hr.length / 2, null, hidden(hr, hr.length / 2));
    if (gate) for (const g of gate) gateway(mb, b, g, yt, gate, ring, (x, z) => inFoot(b, x, z));
    // Bauteil über dem Boden (Obergeschoss, Vordach, Steg): von unten sieht man seine Unterseite, wo es nicht ganz auf einem anderen Haus steht
    if (b.minH > 0.5 && !far) {
      const on = [...plots.within(b.fx0, b.fz0, b.fx1, b.fz1)].filter(o => o !== b && !o.skip && o.D && o.top > y0 - 0.3 && o.base + o.minH < y0 - 0.3), held = (x, z) => on.some(o => inFoot(o, x, z)); let free = !on.length || !held(b.cx, b.cz);
      for (let i = 0; i < n && !free; i++) { const j = (i + 1) % n, x0 = ring[i * 2], z0 = ring[i * 2 + 1], x1 = ring[j * 2], z1 = ring[j * 2 + 1], l = Math.hypot(x1 - x0, z1 - z0); if (l < 0.3) continue; const m = Math.ceil(l / 1.5); for (let q = 0; q < m && !free; q++) { const t = (q + 0.5) / m; free = !held(x0 + (x1 - x0) * t - (z1 - z0) / l * 0.6, z0 + (z1 - z0) * t + (x1 - x0) / l * 0.6); } }
      if (free) lid(mb, ring, useBox ? null : b.holes, y0, M.PLAIN, [wallC[0] * 0.86, wallC[1] * 0.86, wallC[2] * 0.86], true);
    }

    // ---- Dach
    const rl = D.roofLay, rc = D.roofCol.map(c => Math.min(1, c * (0.93 + h(81) * 0.12)));
    if (useBox && (roof === 'gable' || roof === 'halfhip' || (roof === 'hip' && bx.hl > bx.hw * 1.02))) boxRoof(b, D, bx, party, roof, yt, rl, rc, wallC, h, far, behind);
    else if (roof === 'hip' || roof === 'mansard') {
      const wt = Array.from(party, q => q ? 0 : 1); if (wt.every(q => !q)) wt.fill(1);
      const mans = roof === 'mansard', dMax = mans ? 7 : 11;
      const prof = mans ? [[0, 0], [1.25, 2.6], [dMax, 2.6 + (dMax - 1.25) * 0.3]] : [[0, 0], [dMax, dMax * Math.min(D.pitch, 0.85)]];
      const r = hipRoof(ring, wt, prof);
      if (!r) lid(mb, ring, b.holes, yt, M.FLATROOF, rc);
      else {
        for (const f of r.faces) {
          const bh = f.w ? 0 : behind(f.p[0][0], f.p[0][1], f.p[1][0], f.p[1][1], yt + f.p[2][2]); if (bh === 2) continue;
          const i = f.e, j = (i + 1) % n, ex = ring[j * 2] - ring[i * 2], ez = ring[j * 2 + 1] - ring[i * 2 + 1], l = Math.hypot(ex, ez) || 1, tx = ex / l, tz = ez / l, ox = tz, oz = -tx;
          const uv = f.p.map(p => { const px = p[0] - ring[i * 2], pz = p[1] - ring[i * 2 + 1], inw = -(px * ox + pz * oz); return [px * tx + pz * tz, f.w ? Math.hypot(inw, p[2]) : p[2]]; });
          mb.mat = f.w ? rl : D.plain;
          face(mb, f.p.map(p => [p[0] - ox * bh * 0.03, yt + p[2], p[1] - oz * bh * 0.03]), uv, f.w ? rc : dark, ox, f.w ? 0.8 : 0, oz);
        }
        if (r.top) lid(mb, r.top.flat(), null, yt + r.h, r.t > 4 || rl === M.SEAM ? M.FLATROOF : rl, r.t > 4 ? pick(PAL.flat, h(82)) : rc);
        if (detail && !far) {
          gutter(ring, n, party, yt);
          if (r.h > 2.2 && b.area > 90) chimneys(b, r.top || [[b.cx, b.cz]], yt + r.h, h);
          if (mans && D.type === 'block') dormers(ring, n, party, yt, D, wallC, rc, h);
        }
      }
    } else {
      const yr = yt - parapet, green = !far && D.type !== 'part' && h(83) < 0.06;
      lid(mb, ring, useBox ? null : b.holes, yr, green ? M.GRASS : M.FLATROOF, green ? [0.55, 0.57, 0.37] : rc);
      if (detail && !far) {
        if (parapet) for (const rg of [ring, ...b.holes]) { const m = rg.length / 2; dt.mat = M.METAL; for (let i = 0; i < m; i++) { const j = (i + 1) % m, x0 = rg[i * 2], z0 = rg[i * 2 + 1], x1 = rg[j * 2], z1 = rg[j * 2 + 1], l = Math.hypot(x1 - x0, z1 - z0); if (l < 0.6 || (rg === ring && party[i] && behind(x0, z0, x1, z1, yt) === 2)) continue; wallOf(dt, x1, z1, x0, z0, -(z1 - z0) / l, (x1 - x0) / l, yr, yt, 0, l, 0, parapet, GUTTER); } }
        if (b.area > 240 && !b.minH && !b.flat) units(b, D, yr, h);
      }
    }
    if (D.type === 'church' && !far) church(b, D, bx, yt, h);
    if (D.type === 'part' && !far && marks && marks.spire && marks.spire(b)) box(dt, b.cx, b.cz, 1, 0, 0.2, 0.2, yt, yt + 4, M.METAL, [0.7, 0.6, 0.3]);
    if (D.mark && D.mark.name && front >= 0) {
      const j = (front + 1) % n, x0 = ring[front * 2], z0 = ring[front * 2 + 1], x1 = ring[j * 2], z1 = ring[j * 2 + 1], l = Math.hypot(x1 - x0, z1 - z0) || 1;
      signs.push({ x: (x0 + x1) / 2 + (z1 - z0) / l * 0.12, y: y0 + Math.min(D.W - 0.55, (D.gh || 3) + 0.55), z: (z0 + z1) / 2 - (x1 - x0) / l * 0.12, nx: (z1 - z0) / l, nz: -(x1 - x0) / l, t: D.mark.name, bg: D.mark.bg || '#e9e7e1', fg: D.mark.fg || '#2b2b2b', w: Math.min(l * 0.7, 9, D.mark.name.length * 0.62 + 1), h: 0.95, k: 'T' });
    }
  };
  for (const b of L) if (b.own && !b.skip) { count++; tolerant('Haus', () => erect(b)); }

  // 5. Dächer über Straßen
  if (!far) for (const b of roofs) {
    let y = hAt(b.cx, b.cz); const lane = (x, z, m) => { let hit = false; if (wide) wide.each(x, z, (e, i, u, d, h) => { if (e.brunnel !== 'bridge' && d < e.prof.width / 2 + m) { hit = true; y = Math.max(y, h); } }); return hit; };
    for (let x = b.x0 + 1; x < b.x1; x += 4) for (let z = b.z0 + 1; z < b.z1; z += 4) if (inRing(b.outer, x, z)) lane(x, z, 0);
    const y0 = y + 4.7; streetRoof(mb, b, y0, (x, z) => !lane(x, z, 0.8), hAt, (pts, lo, hi) => { collOff.push(coll.length / 2); coll.push(...pts); collH.push(lo, hi); }); count++;
  }

  function facesRoad(r, x0, z0, x1, z1, nx, nz) { const ex = r.x - (x0 + x1) / 2, ez = r.z - (z0 + z1) / 2, e = Math.hypot(ex, ez) || 1; return (nx * ex + nz * ez) / e > 0.55 && e < 40; }

  // Sattel-, Krüppelwalm- oder Walmdach auf einem Rechteck, mit Überstand, Ortgang, Rinne, Kamin, Gauben, Solaranlage
  function boxRoof(b, D, o, party, kind, yt, rl, rc, wallC, h, far, behind) {
    const { cx, cz, ux, uz, hl, hw } = o, wx = -uz, wz = ux;
    const P = (a, w, y) => [cx + ux * a + wx * w, y, cz + uz * a + wz * w];
    let tan = D.pitch; const maxH = D.type === 'church' ? 16 : 6.4; if (hw * tan > maxH) tan = maxH / hw;
    const hr = hw * tan, yr = yt + hr, sl = Math.hypot(1, tan);
    const eo = D.hallRoof ? 0.1 : D.type === 'shed' ? 0.15 : 0.42, vo0 = party[3] ? 0 : 0.28, vo1 = party[1] ? 0 : 0.28;
    // Abwalmung: Anteil der Giebelhöhe, der als Dachfläche geneigt ist (0 = Giebel, 1 = Vollwalm)
    const hf = kind === 'hip' ? 1 : kind === 'halfhip' ? 0.42 : 0;
    const h0 = party[3] ? 0 : hf, h1 = party[1] ? 0 : hf;   // an Brandwänden kein Walm
    const inset = (f) => hw * f * (kind === 'hip' ? 1 : 0.8);
    const r0 = -hl + inset(h0) - (h0 ? 0 : vo0), r1 = hl - inset(h1) + (h1 ? 0 : vo1);
    const ye = yt - eo * tan, ve = eo * sl;
    mb.mat = rl;
    for (const s of [-1, 1]) {
      // Umriss der Dachfläche: Traufe, (Walmkante), First
      const e0 = -hl - (h0 === 1 ? eo : vo0), e1 = hl + (h1 === 1 ? eo : vo1);
      const pts = [[e0, 0], [e1, 0]];
      if (h1 > 0 && h1 < 1) pts.push([hl + vo1, 1 - h1]);
      pts.push([r1, 1]);
      pts.push([r0, 1]);
      if (h0 > 0 && h0 < 1) pts.push([-hl - vo0, 1 - h0]);
      const F = pts.map(([a, f]) => f === 0 ? P(a, s * (hw + eo), ye) : P(a, s * hw * (1 - f), yt + hr * f));
      const uv = pts.map(([a, f]) => [a * s, f === 0 ? 0 : ve + hw * f * sl]);
      face(mb, F, uv, rc, wx * s, 1, wz * s);
    }
    for (const [s, hh, vo, pt] of [[-1, h0, vo0, party[3]], [1, h1, vo1, party[1]]]) {
      const a = s * hl;
      if (hh < 1) {   // Giebeldreieck (bei Krüppelwalm oben abgeschnitten)
        const f = 1 - hh, G = hh ? [P(a, -hw, yt), P(a, hw, yt), P(a, hw * hh, yt + hr * f), P(a, -hw * hh, yt + hr * f)] : [P(a, -hw, yt), P(a, hw, yt), P(a, 0, yr)];
        const win = !pt && D.up && D.gf === M.G_HOME && hw > 2.6 && hr > 2.2;
        mb.mat = D.plain;
        const bh = pt ? behind(G[0][0], G[0][2], G[1][0], G[1][2], yr) : 0; if (bh === 1) for (const p of G) { p[0] -= ux * s * 0.03; p[2] -= uz * s * 0.03; }
        if (bh < 2) face(mb, G, G.map((p, q) => [q === 0 ? 0 : q === 1 ? hw * 2 : hw, p[1] - yt]), pt ? wallC.map(c => c * 0.93) : wallC, ux * s, 0, uz * s);
        if (win && !far) gableWindow(P, a, s, yt, hr, D);
      }
      if (hh > 0) {   // Walmfläche
        const yb = hh === 1 ? ye : yt + hr * (1 - hh), wb = hh === 1 ? hw + eo : hw * hh, ab = hh === 1 ? s * (hl + eo) : s * (hl + vo), rr = s < 0 ? r0 : r1;
        const F = [P(ab, -wb, yb), P(ab, wb, yb), P(rr, 0, yr)], len = Math.hypot(ab - rr, yr - yb);
        mb.mat = rl; face(mb, F, [[-wb, 0], [wb, 0], [0, len]], rc, ux * s, 1, uz * s);
      }
      if (detail && !far && hh < 1 && vo > 0) {   // Ortgangbretter
        dt.mat = M.WOOD; const col = D.hallRoof ? GUTTER : h(84) < 0.5 ? WHITE : [0.45, 0.36, 0.28], a2 = s * (hl + vo), f = 1 - hh;
        for (const t of [-1, 1]) face(dt, [P(a2, t * (hw + eo), ye - 0.2), P(a2, t * (hw + eo), ye), P(a2, t * hw * (1 - f), yt + hr * f), P(a2, t * hw * (1 - f), yt + hr * f - 0.2)], [[0, 0], [0, 0.2], [hw * sl, 0.2], [hw * sl, 0]], col, ux * s, 0, uz * s);
        for (const t of [-1, 1]) face(dt, [P(a, t * (hw + eo), ye - 0.03), P(a2, t * (hw + eo), ye - 0.03), P(a2, t * hw * (1 - f), yt + hr * f - 0.03), P(a, t * hw * (1 - f), yt + hr * f - 0.03)], [[0, 0], [vo, 0], [vo, hw * sl], [0, hw * sl]], [0.8, 0.77, 0.7], wx * t * tan, -1, wz * t * tan);   // Unterseite des Überstands
      }
      if (detail && !far && hh === 1) {   // Rinne und Dachkasten an der Walmseite
        const a2 = s * (hl + eo), o = hw + eo; dt.mat = M.METAL; face(dt, [P(a2, -o, ye - 0.17), P(a2, o, ye - 0.17), P(a2, o, ye), P(a2, -o, ye)], [[0, 0], [2 * o, 0], [2 * o, 0.17], [0, 0.17]], GUTTER, ux * s, 0, uz * s);
        dt.mat = M.WOOD; face(dt, [P(a, -hw, ye - 0.17), P(a, hw, ye - 0.17), P(a2, hw, ye - 0.17), P(a2, -hw, ye - 0.17)], [[0, 0], [2 * hw, 0], [2 * hw, eo], [0, eo]], [0.8, 0.77, 0.7], 0, -1, 0);
      }
    }
    if (!detail || far) return;
    const e0 = -hl - (h0 === 1 ? eo : vo0), e1 = hl + (h1 === 1 ? eo : vo1);
    for (const s of [-1, 1]) {   // Rinne und Dachkasten an der Traufe
      dt.mat = M.METAL; face(dt, [P(e0, s * (hw + eo), ye - 0.17), P(e1, s * (hw + eo), ye - 0.17), P(e1, s * (hw + eo), ye), P(e0, s * (hw + eo), ye)], [[e0, 0], [e1, 0], [e1, 0.17], [e0, 0.17]], GUTTER, wx * s, 0, wz * s);
      dt.mat = M.WOOD; face(dt, [P(e0, s * hw, ye - 0.17), P(e1, s * hw, ye - 0.17), P(e1, s * (hw + eo), ye - 0.17), P(e0, s * (hw + eo), ye - 0.17)], [[e0, 0], [e1, 0], [e1, eo], [e0, eo]], [0.8, 0.77, 0.7], 0, -1, 0);
    }
    if (D.type === 'house' || D.type === 'block' || D.type === 'station') {
      if (h(85) < 0.66 && b.area > 45) {   // Kamin nahe am First
        const a = (h(86) - 0.5) * hl * 1.1, w = (h(87) < 0.5 ? -1 : 1) * hw * 0.22, p = P(a, w, 0), q = h(88) < 0.5;
        box(dt, p[0], p[2], ux, uz, 0.42, 0.3, yr - Math.abs(w) * tan - 0.4, yr + 0.75, q ? M.BRICK : M.PLAIN, q ? CHIM : CHIMG, M.PLAIN, [0.25, 0.25, 0.25]);
      }
      if (tan > 0.62 && hr > 2.4 && hl > 3.2) {   // Gauben oder Dachfenster
        const nd = Math.max(1, Math.min(6, Math.floor(hl * 2 / 4.2)));
        for (const s of [-1, 1]) {
          const q = h(89 + s);
          if (q < 0.3) for (let i = 0; i < nd; i++) dormer(P, -hl + (i + 0.5) * hl * 2 / nd, s, hw, yt, tan, rl, rc, wallC, D, ux, uz, wx, wz);
          else if (q < 0.72) for (let i = 0; i < nd; i++) if (hash32(b.S.a + i, b.S.b + s, 90) < 0.7) skylight(P, -hl + (i + 0.5) * hl * 2 / nd, s, hw, yt, tan, sl, wx, wz);
          else if (q > 0.86 && R.solar) {   // Solaranlage
            const f0 = 0.22, f1 = 0.82, a0 = -hl * 0.72, a1 = hl * 0.72, off = 0.1, N = (a, f) => { const p = P(a, s * hw * (1 - f), yt + hr * f); return [p[0] + wx * s * off * tan / sl, p[1] + off / sl, p[2] + wz * s * off * tan / sl]; };
            dt.mat = M.TILES; face(dt, [N(a0, f0), N(a1, f0), N(a1, f1), N(a0, f1)], [[0, 0], [(a1 - a0) * 0.18, 0], [(a1 - a0) * 0.18, 0.7], [0, 0.7]], SOLAR, wx * s, 1, wz * s);
          }
        }
      }
    }
  }
  function gableWindow(P, a, s, yt, hr, D) {
    const w = 0.95, y0 = yt + 0.35, hh = Math.min(1.5, hr * 0.42), e = s * 0.05, uv = [[0.055, 0.8], [0.195, 0.8], [0.195, 0.945], [0.055, 0.945]];
    mb.mat = M.F_HOUSE; const c = D.wall;
    const Q = s > 0 ? [P(a + e, w, y0), P(a + e, -w, y0), P(a + e, -w, y0 + hh), P(a + e, w, y0 + hh)] : [P(a + e, -w, y0), P(a + e, w, y0), P(a + e, w, y0 + hh), P(a + e, -w, y0 + hh)];
    const n0 = P(s, 0, 0), n1 = P(0, 0, 0);
    face(mb, Q, uv, c, n0[0] - n1[0], 0, n0[2] - n1[2]);
  }
  function skylight(P, a, s, hw, yt, tan, sl, wx, wz) {
    const f0 = 0.4, f1 = f0 + 1.15 / (hw * sl), w = 0.42, off = 0.06;
    if (f1 > 0.9) return;
    const N = (q, f) => { const p = P(q, s * hw * (1 - f), yt + hw * tan * f); return [p[0] + wx * s * off * tan / sl, p[1] + off / sl, p[2] + wz * s * off * tan / sl]; };
    dt.mat = M.F_GLASS; face(dt, [N(a - w, f0), N(a + w, f0), N(a + w, f1), N(a - w, f1)], [[0.003, 0.02], [0.122, 0.02], [0.122, 0.18], [0.003, 0.18]], WHITE, wx * s, 1, wz * s);
  }
  // Schleppgaube mit Fenster
  function dormer(P, a, s, hw, yt, tan, rl, rc, wallC, D, ux, uz, wx, wz) {
    const w = 0.95, f = 0.26, yF = yt + hw * tan * f, wF = s * hw * (1 - f), hh = 1.35, top = yF + hh, back = (hh / (tan - 0.18)) / hw, fb = f + back;
    if (fb > 0.93) return;
    const yB = yt + hw * tan * fb, wB = s * hw * (1 - fb);
    dt.mat = M.F_HOUSE; face(dt, s > 0 ? [P(a - w, wF, yF), P(a + w, wF, yF), P(a + w, wF, top), P(a - w, wF, top)] : [P(a + w, wF, yF), P(a - w, wF, yF), P(a - w, wF, top), P(a + w, wF, top)], [[0.05, 0.8], [0.2, 0.8], [0.2, 0.945], [0.05, 0.945]], wallC, wx * s, 0, wz * s);
    dt.mat = M.SLATE; for (const t of [-1, 1]) face(dt, [P(a + t * w, wF, yF), P(a + t * w, wF, top), P(a + t * w, wB, yB)], [[0, 0], [0, hh], [hw * back, hh]], rc, ux * t, 0, uz * t);
    dt.mat = rl; const o = 0.18; face(dt, [P(a - w - o, wF + s * 0.25, top - 0.04), P(a + w + o, wF + s * 0.25, top - 0.04), P(a + w + o, wB, yB + 0.06), P(a - w - o, wB, yB + 0.06)], [[0, 0], [2 * w, 0], [2 * w, hw * back], [0, hw * back]], rc, 0, 1, 0);
    dt.mat = M.WOOD; face(dt, [P(a - w - o, wF + s * 0.25, top - 0.05), P(a + w + o, wF + s * 0.25, top - 0.05), P(a + w + o, wB, yB + 0.05), P(a - w - o, wB, yB + 0.05)], [[0, 0], [2 * w, 0], [2 * w, hw * back], [0, hw * back]], [0.8, 0.77, 0.7], 0, -1, 0);   // Unterseite des Überstands
  }
  function gutter(ring, n, party, yt) {
    for (let i = 0; i < n; i++) {
      if (party[i]) continue;
      const j = (i + 1) % n, x0 = ring[i * 2], z0 = ring[i * 2 + 1], x1 = ring[j * 2], z1 = ring[j * 2 + 1], l = Math.hypot(x1 - x0, z1 - z0); if (l < 1.5) continue;
      const nx = (z1 - z0) / l, nz = -(x1 - x0) / l, o = 0.32;
      dt.mat = M.PLAIN; wall(dt, x0 + nx * o, z0 + nz * o, x1 + nx * o, z1 + nz * o, nx, nz, yt - 0.28, yt + 0.02, 0, l, 0, 0.3, WHITE);
      face(dt, [[x0, yt + 0.02, z0], [x1, yt + 0.02, z1], [x1 + nx * o, yt + 0.02, z1 + nz * o], [x0 + nx * o, yt + 0.02, z0 + nz * o]], [[0, 0], [l, 0], [l, o], [0, o]], GUTTER, 0, 1, 0);
      face(dt, [[x0, yt - 0.28, z0], [x1, yt - 0.28, z1], [x1 + nx * o, yt - 0.28, z1 + nz * o], [x0 + nx * o, yt - 0.28, z0 + nz * o]], [[0, 0], [l, 0], [l, o], [0, o]], WHITE, 0, -1, 0);
    }
  }
  function chimneys(b, top, y, h) {
    const k = 1 + Math.floor(h(91) * 2.4);
    for (let i = 0; i < k; i++) { const p = top[Math.floor(hash32(b.S.a, b.S.b, 92 + i) * top.length)], x = p[0] * 0.75 + b.cx * 0.25, z = p[1] * 0.75 + b.cz * 0.25; if (!inRing(b.outer, x, z)) continue; box(dt, x, z, 1, 0, 0.5, 0.35, y - 1.2, y + 1.1, M.BRICK, CHIM, M.PLAIN, [0.25, 0.25, 0.25]); }
  }
  // Gauben im steilen Teil eines Mansarddachs (über jeder zweiten Fensterachse)
  function dormers(ring, n, party, yt, D, wallC, rc, h) {
    for (let i = 0; i < n; i++) {
      if (party[i]) continue;
      const j = (i + 1) % n, x0 = ring[i * 2], z0 = ring[i * 2 + 1], x1 = ring[j * 2], z1 = ring[j * 2 + 1], l = Math.hypot(x1 - x0, z1 - z0); if (l < 6) continue;
      const tx = (x1 - x0) / l, tz = (z1 - z0) / l, nx = tz, nz = -tx, nb = Math.max(1, Math.round(l / D.ax)), st = l / nb;
      for (let q = h(93) < 0.5 ? 0 : 1; q < nb; q += 2) {
        const m = (q + 0.5) * st; if (m < 2.2 || m > l - 2.2) continue;
        const cx = x0 + tx * m - nx * 0.25, cz = z0 + tz * m - nz * 0.25, w = 0.75, A = (s, d, y) => [cx + tx * s - nx * d, y, cz + tz * s - nz * d], y0 = yt + 0.35, y1 = yt + 2.15;
        dt.mat = M.F_HOUSE; face(dt, [A(w, 0, y0), A(-w, 0, y0), A(-w, 0, y1), A(w, 0, y1)], [[0.05, 0.79], [0.2, 0.79], [0.2, 0.95], [0.05, 0.95]], WHITE, nx, 0, nz);
        dt.mat = M.SLATE; for (const s of [-1, 1]) face(dt, [A(s * w, 0, y0), A(s * w, 0, y1), A(s * w, 1.1, y1)], [[0, 0], [0, 1.8], [1.1, 1.8]], rc, tx * s, 0, tz * s);
        dt.mat = M.SEAM; face(dt, [A(-w - 0.15, -0.2, y1), A(w + 0.15, -0.2, y1), A(w + 0.15, 1.25, y1 + 0.12), A(-w - 0.15, 1.25, y1 + 0.12)], [[0, 0], [1.8, 0], [1.8, 1.4], [0, 1.4]], PAL.zinc[0], 0, 1, 0);
      }
    }
  }
  // Technik auf Flachdächern: Aufzug, Lüftung, Lichtkuppeln
  function units(b, D, y, h) {
    const o = b.box || { ux: 1, uz: 0, hl: Math.sqrt(b.area) / 2, hw: Math.sqrt(b.area) / 2, cx: b.cx, cz: b.cz };
    const inside = (x, z, r) => { for (const [i, j] of [[r, r], [-r, r], [r, -r], [-r, -r]]) if (!inRing(b.outer, x + i, z + j) || b.holes.some(q => inRing(q, x + i, z + j))) return false; return true; };
    const k = Math.min(5, 1 + Math.floor(b.area / 420));
    for (let i = 0; i < k; i++) {
      const a = (hash32(b.S.a, b.S.b, 94 + i * 3) - 0.5) * 1.5 * o.hl, w = (hash32(b.S.a, b.S.b, 95 + i * 3) - 0.5) * 1.4 * o.hw, x = o.cx + o.ux * a - o.uz * w, z = o.cz + o.uz * a + o.ux * w, q = hash32(b.S.a, b.S.b, 96 + i * 3);
      if (!inside(x, z, 3.4)) continue;
      if (D.type === 'hall' || D.type === 'market' || q > 0.6) box(dt, x, z, o.ux, o.uz, 1.1 + q, 0.8, y, y + 1.1, M.METAL, [0.78, 0.8, 0.81]);
      else box(dt, x, z, o.ux, o.uz, 1.6 + q * 2, 1.7, y, y + 2.7, M.PLAIN, D.wall.map(c => c * 0.92), M.FLATROOF, [0.55, 0.54, 0.52]);
    }
    if (D.type === 'hall' && D.roof === 'flat') for (let a = -o.hl + 5; a < o.hl - 4; a += 9) for (const w of o.hw > 9 ? [-o.hw * 0.5, o.hw * 0.5] : [0]) { const x = o.cx + o.ux * a - o.uz * w, z = o.cz + o.uz * a + o.ux * w; if (inside(x, z, 1.6) && (a + o.hl) < 160) box(dt, x, z, o.ux, o.uz, 1.1, 0.6, y, y + 0.4, M.PLAIN, [0.8, 0.84, 0.87]); }
  }
  // Kirche: Spitzbogenfenster und Turm mit Helm an der Westseite
  function church(b, D, o, yt, h) {
    if (!o) return;
    const { cx, cz, ux, uz, hl, hw } = o, hh = Math.min(D.W * 0.62, 7), y0 = b.base + D.W * 0.2;
    dt.mat = M.F_GLASS;
    if (b.rect) for (const s of [-1, 1]) for (let a = -hl + 3; a < hl - 2; a += 4.2) {
      const nx = -uz * s, nz = ux * s, px = cx + ux * a + nx * (hw + 0.05), pz = cz + uz * a + nz * (hw + 0.05), w = 0.65;
      const A = (q, y) => [px + ux * q, y, pz + uz * q];
      face(dt, [A(-w, y0), A(w, y0), A(w, y0 + hh), A(0, y0 + hh + 1), A(-w, y0 + hh)], [[0.01, 0.02], [0.11, 0.02], [0.11, 0.17], [0.06, 0.185], [0.01, 0.17]], WHITE, nx, 0, nz);
    }
    const s = Math.max(1.9, Math.min(4.6, hw * 0.52)), west = (ux < 0 ? 1 : -1), room = (a) => !onLane || !onLane(cx + ux * a, cz + uz * a, s * 1.2), a = [west * (hl - s * 0.4), west * (hl - s), -west * (hl - s * 0.4), -west * (hl - s), 0].find(room) || 0, tx = cx + ux * a, tz = cz + uz * a, H = Math.max(yt + 5, b.base + D.W * 2 + 4 + h(97) * 6), sp = s * (2.6 + h(98) * 2.4);
    box(mb, tx, tz, ux, uz, s, s, b.base - 1, H, D.plain, D.wall);
    const c = [[-s, -s], [s, -s], [s, s], [-s, s]].map(([p, q]) => [tx + ux * p - uz * q, H, tz + uz * p + ux * q]), col = h(99) < 0.45 ? pick(PAL.copper, h(100)) : pick(PAL.slate, h(100));
    mb.mat = h(99) < 0.45 ? M.SEAM : M.SLATE;
    for (let q = 0; q < 4; q++) { const p = c[q], r = c[(q + 1) % 4]; face(mb, [p, r, [tx, H + sp, tz]], [[0, 0], [2 * s, 0], [s, sp]], col, (p[0] + r[0]) / 2 - tx, 0.2, (p[2] + r[2]) / 2 - tz); }
    dt.mat = M.F_GLASS; for (let q = 0; q < 4; q++) { const p = c[q], r = c[(q + 1) % 4], l = 2 * s, ex = (r[0] - p[0]) / l, ez = (r[2] - p[2]) / l, nx = ez, nz = -ex, mx = (p[0] + r[0]) / 2 + nx * 0.05, mz = (p[2] + r[2]) / 2 + nz * 0.05, w = Math.min(0.7, s * 0.3); face(dt, [[mx - ex * w, H - 4, mz - ez * w], [mx + ex * w, H - 4, mz + ez * w], [mx + ex * w, H - 1.8, mz + ez * w], [mx, H - 1.1, mz], [mx - ex * w, H - 1.8, mz - ez * w]], [[0.01, 0.02], [0.11, 0.02], [0.11, 0.15], [0.06, 0.18], [0.01, 0.15]], WHITE, nx, 0, nz); }
  }

  return {
    mb, dt, count, signs, coll: { pts: coll, off: collOff, h: collH },   // Puffer: places.js und yards.js ergänzen sie noch
  };
}
