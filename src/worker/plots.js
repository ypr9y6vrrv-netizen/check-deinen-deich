// Grundstücke einer Kachel: Gebäudegrundrisse in Metern, Bebauungsdichte, typische Gebäudehöhe, Landnutzung, Läden und
// Straßen in der Nähe. Grundlage für Häuser, Gehwege, Laternen, Parkplätze, Tankstellen und Fußgänger.
import { classifyRings } from './mvt.js';

const NONE = [];
// Punkt in Ring [x0,z0,x1,z1,…]
export function inRing(r, x, z) {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const az = r[j + 1], bz = r[i + 1];
    if ((az > z) !== (bz > z) && x < (r[i] - r[j]) * (z - az) / (bz - az) + r[j]) c = !c;
  }
  return c;
}
export function inPoly(p, x, z) {
  if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1 || !inRing(p.outer, x, z)) return false;
  for (const h of p.holes) if (inRing(h, x, z)) return false;
  return true;
}

// Ring in Meter umrechnen; doppelte und fast gerade Punkte entfallen (Rasterung der Kacheln: rund 0,35 m)
// Kleine Schleifen und Dornen im Umriss entfernen (Rundung der Kartendaten): Dort zeigten Wände nach innen
function untangle(p) {
  let A = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) A += p[j] * p[i + 1] - p[i] * p[j + 1]; A = Math.abs(A) / 2;
  for (let guard = 0, i = 0; guard < 400 && i < p.length / 2; guard++) {
    const n = p.length / 2, X = (q) => p[(i + q) % n * 2], Z = (q) => p[(i + q) % n * 2 + 1]; let cut = 0, x = 0, z = 0;
    if (n > 3) {   // Dorn: hin und auf derselben Linie zurück
      const ux = X(0) - X(1), uz = Z(0) - Z(1), vx = X(2) - X(1), vz = Z(2) - Z(1), lu = Math.hypot(ux, uz), lv = Math.hypot(vx, vz); if (ux * vx + uz * vz > 0 && Math.abs(ux * vz - uz * vx) / Math.max(lu, lv, 1e-6) < 0.12) { p.splice((i + 1) % n * 2, 2); i = Math.max(0, i - 2); continue; }
    }
    for (let m = 2; m <= 3 && !cut && n > m + 1; m++) {   // Kante 0–1 kreuzt Kante m–(m+1)
      const rx = X(1) - X(0), rz = Z(1) - Z(0), sx = X(m + 1) - X(m), sz = Z(m + 1) - Z(m), den = rx * sz - rz * sx; if (Math.abs(den) < 1e-9) continue;
      const qx = X(m) - X(0), qz = Z(m) - Z(0), t = (qx * sz - qz * sx) / den, u = (qx * rz - qz * rx) / den; if (t <= 1e-6 || t >= 1 - 1e-6 || u <= 1e-6 || u >= 1 - 1e-6) continue;
      x = X(0) + rx * t; z = Z(0) + rz * t; let a = 0; for (let q = 1; q <= m; q++) { const px = q === 1 ? x : X(q - 1), pz = q === 1 ? z : Z(q - 1); a += px * Z(q) - X(q) * pz; } a += X(m) * z - x * Z(m); if (Math.abs(a) / 2 < A * 0.3) cut = m;
    }
    if (!cut) { i++; continue; }
    const gone = new Set(); for (let q = 2; q <= cut; q++) gone.add((i + q) % n); const w = (i + 1) % n; p[w * 2] = x; p[w * 2 + 1] = z; for (const q of [...gone].sort((a, b) => b - a)) p.splice(q * 2, 2); i = Math.max(0, i - 3);
  }
}
function cleanRing(o, k, tol = 0.22) {
  const p = [];
  for (let i = 0; i < o.length; i += 2) {
    const x = o[i] * k, z = o[i + 1] * k, n = p.length;
    if (n && Math.hypot(x - p[n - 2], z - p[n - 1]) < 0.12) continue;
    p.push(x, z);
  }
  if (p.length >= 4 && Math.hypot(p[0] - p[p.length - 2], p[1] - p[p.length - 1]) < 0.12) p.length -= 2;
  for (let i = 0; i < p.length && p.length > 8; i += 2) {
    const n = p.length, a = (i + n - 2) % n, b = (i + 2) % n, dx = p[b] - p[a], dz = p[b + 1] - p[a + 1], l = Math.hypot(dx, dz);
    if (l < 0.5) continue;
    if (Math.abs((p[i] - p[a]) * dz - (p[i + 1] - p[a + 1]) * dx) / l < tol) { p.splice(i, 2); i -= 2; }
  }
  untangle(p);
  return Float64Array.from(p);
}
function bbox(q) {
  q.x0 = q.z0 = Infinity; q.x1 = q.z1 = -Infinity;
  for (let i = 0; i < q.outer.length; i += 2) { q.x0 = Math.min(q.x0, q.outer[i]); q.x1 = Math.max(q.x1, q.outer[i]); q.z0 = Math.min(q.z0, q.outer[i + 1]); q.z1 = Math.max(q.z1, q.outer[i + 1]); }
  return q;
}

// Suchgitter über Rechtecke
export class RectGrid {
  constructor(cell) { this.c = cell; this.m = new Map(); }
  add(x0, z0, x1, z1, v) {
    const c = this.c;
    for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) {
      const k = i * 65536 + j; let a = this.m.get(k); if (!a) this.m.set(k, a = []); a.push(v);
    }
  }
  at(x, z) { return this.m.get(Math.floor(x / this.c) * 65536 + Math.floor(z / this.c)); }
}

// Raster mit weicher Nachbarschaft (Zellen in Metern)
class Field {
  constructor(size, cell) { this.n = Math.ceil(size / cell); this.c = cell; this.d = new Float32Array(this.n * this.n); }
  add(x, z, v) { const i = Math.floor(x / this.c), j = Math.floor(z / this.c); if (i >= 0 && j >= 0 && i < this.n && j < this.n) this.d[j * this.n + i] += v; }
  // Mittel über (2r+1)² Zellen, am Kachelrand nur über die vorhandenen
  blur(r) {
    const { n, d } = this, o = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      let s = 0, w = 0;
      for (let b = Math.max(0, j - r); b <= Math.min(n - 1, j + r); b++) for (let a = Math.max(0, i - r); a <= Math.min(n - 1, i + r); a++) { s += d[b * n + a]; w++; }
      o[j * n + i] = s / w;
    }
    this.d = o; return this;
  }
  at(x, z) {
    const { n, c, d } = this;
    const fx = Math.max(0, Math.min(n - 1.001, x / c - 0.5)), fz = Math.max(0, Math.min(n - 1.001, z / c - 0.5));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, w = fz - j;
    return (d[j * n + i] * (1 - u) + d[j * n + i + 1] * u) * (1 - w) + (d[(j + 1) * n + i] * (1 - u) + d[(j + 1) * n + i + 1] * u) * w;
  }
}

const LAND = new Set(['residential', 'commercial', 'retail', 'industrial', 'school', 'university', 'college', 'kindergarten', 'hospital', 'railway', 'garages', 'military', 'stadium', 'cemetery', 'pitch', 'playground', 'track', 'quarry', 'zoo', 'theme_park', 'bus_station', 'library']);
const LAND_PRIO = { retail: 5, commercial: 4, industrial: 4, garages: 6, school: 6, university: 6, college: 6, kindergarten: 6, hospital: 6, railway: 3, residential: 1 };

// Nummer eines Umrisses in der Kachel. Die Karte fasst Häuser mit gleichen Angaben zu einem Merkmal zusammen: die Kennung steht für viele Häuser
export const outlineNo = (feature, polygon) => feature * 65536 + polygon;

// Nutzung eines Punktes im Ortsplan
// over: Nummer → 'unten' (kein Haus) oder 'dach' (Dach über einer Straße), siehe passages.js
// Umrisse, die als Grundkörper gemeint sind: Einzeln erfasst sind nur die Stockwerke darüber, sie beginnen genau dort, wo der Umriss aufhört (Chilehaus).
// Ohne ihn schwebten sie in der Luft. Umrisse, unter denen eigene Bauteile bis zum Boden reichen, bleiben weg
function grundkoerper(hid, list) {
  const oben = list.filter(b => b.minH >= 2.6); if (!oben.length) return []; const L = [];
  const trifft = (a, b, m = 0) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.z0 < b.z1 + m && a.z1 > b.z0 - m, drin = (b, x, z) => inRing(b.outer, x, z) && !b.holes.some(h => inRing(h, x, z));
  for (const h of hid) {
    const T = oben.filter(p => Math.abs(p.minH - h.H) < 1.2 && trifft(p, h)); L.push(h); h.stuetzt = 0; h.bedeckt = 1; if (!T.length && !oben.some(p => Math.abs(p.minH - h.H) < 1.2 && trifft(p, h, 60))) continue;
    const U = list.filter(b => b.minH < 2.6 && trifft(b, h)), n = 9; let m = 0, u = 0, t = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = h.x0 + (h.x1 - h.x0) * (i + 0.5) / n, z = h.z0 + (h.z1 - h.z0) * (j + 0.5) / n; if (!drin(h, x, z)) continue; m++; if (U.some(b => drin(b, x, z))) u++; if (T.some(b => drin(b, x, z))) t++; }
    if (m) { h.stuetzt = t / m; h.bedeckt = u / m; }
  }
  // Teilstücke desselben Umrisses (die Karte zerlegt ihn) gehören zusammen
  const ja = new Set(L.filter(h => h.stuetzt > 0.15 && h.bedeckt < 0.5)); for (const a of ja) for (const b of L) if (!ja.has(b) && b.fi === a.fi && b.bedeckt < 0.5 && trifft(a, b, 2)) ja.add(b);
  return [...ja];
}

// Kirchen, Burgen und Türme sagen nichts über die übliche Höhe der Häuser ringsum
function sonderbauten(pois, list, k) {
  const S = new Set(); for (const b of list) if (b.H !== 5 && (b.H >= 60 || (b.H > 22 && b.H > Math.sqrt(b.area) * 1.3))) S.add(b);
  for (const p of pois) { const burg = p.cls === 'castle'; if (!burg && p.cls !== 'place_of_worship') continue; const x = p.u * k, z = p.v * k; for (const b of list) if (b.H > 11 && ((x > b.x0 - 8 && x < b.x1 + 8 && z > b.z0 - 8 && z < b.z1 + 8) || Math.hypot(b.cx - x, b.cz - z) < (burg ? 90 : b.H > 16 ? 45 : 0))) S.add(b); }
  return S;
}

export function preparePlots(T, E, k, minArea = 0, over = null) {
  const size = E * k, L = T.layers;
  const list = [], grid = new RectGrid(28), weit = new RectGrid(28), umkreis = minArea ? weit : grid;   // ferne Kacheln kennen nur die Suche im Umkreis (around)
  const dens = new Field(size, 48), cov = new Field(size, 48), hs = new Field(size, 96), hw = new Field(size, 96), hu = new Field(size, 96);
  const umriss = [], add = (b) => {
    const { cx, cz, area } = b; list.push(b); (minArea ? weit : grid).add(b.x0 - 1, b.z0 - 1, b.x1 + 1, b.z1 + 1, b); if (b.minH > 2) return;
    dens.add(cx, cz, Math.max(0.15, Math.min(1.5, area / 150))); cov.add(cx, cz, Math.min(area, 4000));
  };
  if (L.building) for (let fi = 0; fi < L.building.features.length; fi++) {
    const f = L.building.features[fi]; if (f.type !== 3 || !f.geom) continue;
    const p = f.props;
    const hidden = p.hide_3d === true || p.hide_3d === 'true', polys = classifyRings(f.geom);
    for (let pi = 0; pi < polys.length; pi++) {
      const poly = polys[pi], area = poly.area * k * k, what = over && over.get(outlineNo(fi, pi)); if (what === 'unten') continue;
      if (area < Math.max(4, minArea)) continue;
      const o = poly.outer; let cx = 0, cz = 0; const nv = o.length / 2;
      for (let i = 0; i < o.length; i += 2) { cx += o[i]; cz += o[i + 1]; }
      cx *= k / nv; cz *= k / nv;
      const b = bbox({ outer: cleanRing(o, k), holes: poly.holes.map(h => cleanRing(h, k)).filter(h => h.length >= 6), area, cx, cz, p, hidden, i: list.length,
        H: typeof p.render_height === 'number' ? Math.min(900, p.render_height) : 5, minH: typeof p.render_min_height === 'number' ? p.render_min_height : 0,
        own: cx >= 0 && cx < size && cz >= 0 && cz < size, roof: what === 'dach' });
      if (b.outer.length < 6) continue;
      if (hidden) { b.fi = fi; if (b.minH < 2.6) umriss.push(b); } else add(b);   // Umriss, dessen Bauteile einzeln vorhanden sind
    }
  }
  if (umriss.length) for (const b of grundkoerper(umriss, list)) { b.hidden = false; b.grund = true; b.i = list.length; add(b); }
  const sonder = sonderbauten(T.pois || [], list, k);
  for (const b of list) { if (b.minH > 2 || b.area <= 60) continue; const w = Math.min(b.area, 900); if (b.H === 5) hu.add(b.cx, b.cz, w); else if (!sonder.has(b)) { hs.add(b.cx, b.cz, b.H * w); hw.add(b.cx, b.cz, w); } }
  const total = dens.d.reduce((a, v) => a + v, 0);
  dens.blur(2); cov.blur(2); hs.blur(1); hw.blur(1); hu.blur(1);
  const f = (d) => Math.max(0, Math.min(1, Math.log10(1 + d / 60) / 1.6));   // d: Gebäude je km²
  const urbanAt = (x, z) => f(dens.at(x, z) / (0.048 * 0.048)), coverAt = (x, z) => cov.at(x, z) / (48 * 48);   // coverAt: überbauter Anteil der Fläche
  // übliche Höhe der Umgebung (0 = unbekannt). Je höher sie ausfiele, desto mehr der Häuser müssen dafür vermessen sein
  const typicalH = (x, z) => { const a = hw.at(x, z), b = hu.at(x, z), H = a < 60 ? 0 : hs.at(x, z) / a; return a < b * (0.06 + Math.max(0, H - 9) * 0.02) ? 0 : H; };

  // Landnutzung
  const land = [], landGrid = new RectGrid(160);
  if (L.landuse) for (const ft of L.landuse.features) {
    if (ft.type !== 3 || !ft.geom || !LAND.has(ft.props.class)) continue;
    for (const poly of classifyRings(ft.geom)) {
      const q = bbox({ outer: Float64Array.from(poly.outer, v => v * k), holes: poly.holes.map(h => Float64Array.from(h, v => v * k)), cls: ft.props.class, pr: LAND_PRIO[ft.props.class] || 2, area: poly.area * k * k });
      land.push(q); landGrid.add(q.x0, q.z0, q.x1, q.z1, q);
    }
  }
  const landAt = (x, z) => {
    const c = landGrid.at(x, z); let best = null;
    if (c) for (const q of c) if ((!best || q.pr > best.pr) && inPoly(q, x, z)) best = q;
    return best ? best.cls : '';
  };
  // Gebäude an einem Punkt (genau); skip: dieses nicht
  const at = (x, z, skip = null) => {
    const c = grid.at(x, z);
    if (c) for (const b of c) if (b !== skip && inPoly(b, x, z)) return b;
    return null;
  };
  // alle Gebäude an einem Punkt (Grundriss und Bauteile überlappen sich oft)
  const all = (x, z) => { const c = grid.at(x, z); let r = NONE; if (c) for (let i = 0; i < c.length; i++) if (inPoly(c[i], x, z)) { if (r === NONE) r = []; r.push(c[i]); } return r; };
  // alle Gebäude, deren Umriss-Rechteck höchstens r entfernt ist
  const around = (x, z, r) => { const s = new Set(); for (let a = -r; ; a = Math.min(r, a + 26)) { for (let b = -r; ; b = Math.min(r, b + 26)) { const c = umkreis.at(x + a, z + b); if (c) for (const q of c) if (q.x0 - r < x && q.x1 + r > x && q.z0 - r < z && q.z1 + r > z) s.add(q); if (b >= r) break; } if (a >= r) break; } return [...s]; };
  // Gebäude, deren Umriss-Rechteck in dieses Rechteck reicht
  const within = (x0, z0, x1, z1) => { const s = new Set(), c = 28; for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) { const l = grid.m.get(i * 65536 + j); if (l) for (const q of l) if (q.x0 < x1 && q.x1 > x0 && q.z0 < z1 && q.z1 > z0) s.add(q); } return s; };
  // Steht im Umkreis r ein Gebäude? (Kanten und Inneres)
  const near = (x, z, r) => {
    for (const [ox, oz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]]) { const b = at(x + ox, z + oz); if (b) return b; }
    return null;
  };
  const neu = (b) => grid.add(b.x0 - 1, b.z0 - 1, b.x1 + 1, b.z1 + 1, b);   // nach einer Änderung des Umrisses
  return { list, umrisse: umriss.filter(b => b.hidden), neu, size, k, at, all, near, around, within, urbanAt, coverAt, typicalH, landAt, land, urban: f(total / (size * size / 1e6)), count: list.length };
}

// Straßen in der Nähe eines Punktes (Hausfront, Zufahrten)
export class RoadNear {
  constructor(edges, minRank = 2) {
    this.g = new RectGrid(40);
    for (const e of edges) {
      if (e.brunnel || e.prof.rank < minRank || e.prof.cls === 'motorway') continue;
      for (let i = 0; i < e.x.length - 1; i++) this.g.add(Math.min(e.x[i], e.x[i + 1]) - 40, Math.min(e.z[i], e.z[i + 1]) - 40, Math.max(e.x[i], e.x[i + 1]) + 40, Math.max(e.z[i], e.z[i + 1]) + 40, [e, i]);
    }
  }
  // liefert { d (Abstand zum Fahrbahnrand), x, z (nächster Punkt der Achse), e, i, t, tx, tz (Richtung) } oder null; ok: Filter
  near(x, z, max = 40, ok = null) {
    const c = this.g.at(x, z); let best = null;
    if (c) for (const s of c) {
      const e = s[0], i = s[1];
      if (ok && !ok(e)) continue;
      const ax = e.x[i], az = e.z[i], dx = e.x[i + 1] - ax, dz = e.z[i + 1] - az, l2 = dx * dx + dz * dz;
      let t = l2 > 0 ? ((x - ax) * dx + (z - az) * dz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z) - e.prof.width / 2;
      if (d < max && (!best || d < best.d)) { const l = Math.sqrt(l2) || 1; best = { d, x: px, z: pz, e, i, t, tx: dx / l, tz: dz / l }; }
    }
    return best;
  }
}
