// Bahnhofshallen und andere Häuser über Gleisen. Die Karte kennt nur Umrisse und Höhen; hier wird entschieden, was darin steckt:
//   shed  – Halle mit Bogendach: Einfahrten offen mit verglaster Schürze, Seitenwände, Bahnsteighalle am Kopfende
//   flat  – flaches Dach über Bahnsteigen und Gleisen (kleine Stücke, Seitenschiffe)
//   over  – Haus quer über den Gleisen: unten frei, auf Stützen
//   depot – Lokschuppen und Wagenhallen: Halle mit Toren
//   under – Haus unter den Gleisen (Bögen eines Viadukts): endet unterhalb der Schienen
// findStations (vor den Gleisen) teilt ein, buildStations (nach den Häusern) baut.
import earcut from 'earcut';
import { M } from '../shared/surf.js';
import { hash32 } from '../shared/geo.js';
import { classifyRings } from './mvt.js';
import { inPoly, inRing, RectGrid } from './plots.js';
import { beam } from './bridges.js';
import { obb, wall } from './buildings.js';

const TILE_BUF = 64;   // so weit reichen die Umrisse der Kartenkacheln über den Kachelrand (Einheiten)
const C = {
  steel: [0.42, 0.47, 0.46], rib: [0.5, 0.54, 0.54], seam: [0.62, 0.64, 0.65], white: [0.92, 0.92, 0.9], stone: [0.76, 0.71, 0.62], brick: [0.62, 0.4, 0.33],
  in: [0.8, 0.78, 0.73], deck: [0.66, 0.65, 0.62], floor: [0.74, 0.72, 0.68], glass: [0.5, 0.55, 0.55], lamp: [1, 0.95, 0.85],
};
const GLASS_A = 80, GLASS_ROOF = 62;   // Deckkraft der Scheiben (von 255)

// Vieleck [[s,t],…] an der Geraden f = 0 abschneiden (behält f ≥ 0)
export function clip(P, f) {
  const R = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], fa = f(a), fb = f(b);
    if (fa >= 0) R.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); R.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return R;
}
export const ringArea = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };

// Höhe des Gewölbes über den Kämpfern; u = −1…1 quer zur Halle. Flach: Kreisbogen, steil: Ellipse
function vault(w, rise) {
  if (rise >= w * 0.49) return { h: (u) => rise * Math.sqrt(Math.max(0, 1 - u * u)), node: (q) => Math.sin(q * Math.PI / 2) };
  const h = w / 2, R = (h * h + rise * rise) / (2 * rise), a = Math.asin(Math.min(1, h / R));
  return { h: (u) => Math.sqrt(Math.max(0, R * R - u * u * h * h)) - (R - rise), node: (q) => Math.sin(q * a) / Math.sin(a) };
}

// Bahnsteige als Ringe in Metern (Außenring mit positiver Fläche). Umrisslinien werden zu Flächen geschlossen, einzelne
// Bahnsteigkanten zu schmalen Streifen
export function platformRings(T, k) {
  const out = [], E = T.extent, lo = -TILE_BUF, hi = E + TILE_BUF;
  const add = (r, holes = []) => {
    let q = Array.from(r); if (q.length < 6) return; let a = 0; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) a += q[j] * q[i + 1] - q[i] * q[j + 1];
    if (a < 0) { const z = []; for (let i = q.length - 2; i >= 0; i -= 2) z.push(q[i], q[i + 1]); q = z; }
    out.push({ ring: Float64Array.from(q, v => v * k), holes: holes.map(h => Float64Array.from(h, v => v * k)), line: null });
  };
  const same = (ax, ay, bx, by) => Math.abs(ax - bx) < 1.5 && Math.abs(ay - by) < 1.5, rim = (x, y) => x < lo + 2 || y < lo + 2 || x > hi - 2 || y > hi - 2;
  for (const pl of T.platforms || []) {
    if (pl.type === 3) { for (const p of classifyRings(pl.parts)) add(p.outer, p.holes); continue; }
    if (pl.type !== 2) continue;
    // Teilstücke derselben Linie aneinanderfügen
    const L = pl.parts.filter(p => p.length >= 4).map(p => Array.from(p));
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], n = a.length, m = b.length; let c = null; if (n > 400 || same(a[0], a[1], a[n - 2], a[n - 1])) break;
      const rev = (r) => { const z = []; for (let q = r.length - 2; q >= 0; q -= 2) z.push(r[q], r[q + 1]); return z; };
      if (same(a[n - 2], a[n - 1], b[0], b[1])) c = a.concat(b.slice(2)); else if (same(a[0], a[1], b[m - 2], b[m - 1])) c = b.concat(a.slice(2));
      else if (same(a[n - 2], a[n - 1], b[m - 2], b[m - 1])) c = a.concat(rev(b).slice(2)); else if (same(a[0], a[1], b[0], b[1])) c = rev(a).concat(b.slice(2));
      if (c) { L[i] = c; L.splice(j, 1); j = i; }
    }
    for (const p of L) {
      const n = p.length, x0 = p[0], y0 = p[1], x1 = p[n - 2], y1 = p[n - 1];
      if (n >= 8 && same(x0, y0, x1, y1)) { add(p.slice(0, n - 2)); continue; }
      if (n >= 6 && rim(x0, y0) && rim(x1, y1) && Math.hypot(x1 - x0, y1 - y0) * k < 40) { add(p); continue; }   // am Kachelrand abgeschnittener Umriss
      out.push({ ring: null, holes: [], line: Float64Array.from(p, v => v * k) });   // einzelne Bahnsteigkante
    }
  }
  return out;
}

// Nächstes Gleis: Suchraster über die Abschnitte aller oberirdischen Gleise
export class RailGrid {
  constructor(lines) {
    this.g = new RectGrid(16); this.lines = lines;
    for (const e of lines) for (let i = 0; i < e.x.length - 1; i++) this.g.add(Math.min(e.x[i], e.x[i + 1]) - 6, Math.min(e.z[i], e.z[i + 1]) - 6, Math.max(e.x[i], e.x[i + 1]) + 6, Math.max(e.z[i], e.z[i + 1]) + 6, { e, i });
  }
  // alle Abschnitte im Umkreis r (≤ 6 m)
  each(x, z, r, fn) {
    const a = this.g.at(x, z); if (!a) return;
    for (const q of a) {
      const e = q.e, i = q.i, dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], l2 = dx * dx + dz * dz, t = l2 ? Math.max(0, Math.min(1, ((x - e.x[i]) * dx + (z - e.z[i]) * dz) / l2)) : 0, d = Math.hypot(e.x[i] + dx * t - x, e.z[i] + dz * t - z);
      if (d <= r) fn(e, i, t, d);
    }
  }
  near(x, z, r = 6, ok = null) { let b = null; this.each(x, z, r, (e, i, t, d) => { if ((!b || d < b.d) && (!ok || ok(e))) b = { e, i, t, d }; }); return b; }
}

// Alle oberirdischen Gleise der Kachel als Linien in Metern: Kanten des Netzes und Abstellgleise mit Höhen; ohne Netz (ferne Kachel) nur die Lage
export function railLines(T, k, edges, yards) {
  if (edges) return edges.filter(e => !e.tunnel).concat(yards || []);
  const L = [];
  for (const r of T.rails) for (const p of r.parts) { if (p.length < 4) continue; const n = p.length / 2, e = { x: new Float32Array(n), z: new Float32Array(n), h: null, service: r.props.service || '', kind: r.prof ? r.prof.kind : 0, yard: !r.net, bridge: r.brunnel === 'bridge' }; for (let i = 0; i < n; i++) { e.x[i] = p[i * 2] * k; e.z[i] = p[i * 2 + 1] * k; } L.push(e); }
  return L;
}

// Einteilung. c: { T, k, tx, ty, plots, edges (Gleiskanten mit Höhen; null = ferne Kachel), yards, dem(x, z), getTile(tx, ty) }
export async function findStations(c) {
  const { T, k, plots, tx, ty, edges, dem, getTile } = c, size = plots.size, list = [], lines = railLines(T, k, edges, c.yards), empty = { list, covered: () => null, inside: () => null, rings: [], rails: null };
  const rings = platformRings(T, k), pg = new RectGrid(30); empty.rings = rings;
  for (const p of rings) if (p.ring) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < p.ring.length; i += 2) { x0 = Math.min(x0, p.ring[i]); x1 = Math.max(x1, p.ring[i]); z0 = Math.min(z0, p.ring[i + 1]); z1 = Math.max(z1, p.ring[i + 1]); } pg.add(x0, z0, x1, z1, p.ring); }
  const platAt = empty.platAt = (x, z) => { const a = pg.at(x, z); if (a) for (const r of a) if (inRing(r, x, z)) return true; return false; };
  if (!lines.length) return empty;
  const rails = empty.rails = new RailGrid(lines), hits = new Map(), G = plots.list.length ? plots : null; if (!G) return empty;
  const get = (b) => { let o = hits.get(b); if (!o) hits.set(b, o = { b, l: 0, c: 0, s: 0, h: 0, hn: 0, sv: 0, br: 0, lo: Infinity, pl: 0, cut: [], ends: [] }); return o; };
  // Gleise durch Häuser
  for (const e of lines) for (let i = 0; i < e.x.length - 1; i++) {
    const x0 = e.x[i], z0 = e.z[i], dx = e.x[i + 1] - x0, dz = e.z[i + 1] - z0, l = Math.hypot(dx, dz); if (l < 0.01) continue;
    const m = Math.max(1, Math.round(l / 2.5)), a = Math.atan2(dz, dx) * 2;
    for (let q = 0; q < m; q++) {
      const t = (q + 0.5) / m, x = x0 + dx * t, z = z0 + dz * t;
      for (const b of plots.around(x, z, 0.1)) { if (!inPoly(b, x, z)) continue; const o = get(b), w = l / m; o.l += w; o.c += Math.cos(a) * w; o.s += Math.sin(a) * w; if (e.service || e.yard) o.sv += w; if (e.bridge) o.br += w; if (e.h) { const y = e.h[i] + (e.h[i + 1] - e.h[i]) * t; o.h += y * w; o.hn += w; if (y < o.lo) o.lo = y; } }
    }
  }
  // Bahnsteige in Häusern
  for (const p of rings) { const r = p.ring || p.line; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length, dx = r[j] - r[i], dz = r[j + 1] - r[i + 1], m = Math.max(1, Math.round(Math.hypot(dx, dz) / 8)); if (!p.ring && j < i) break; for (let q = 0; q < m; q++) { const x = r[i] + dx * q / m, z = r[i + 1] + dz * q / m; for (const b of plots.around(x, z, 0.1)) if (hits.has(b) && inPoly(b, x, z)) hits.get(b).pl++; } } }

  // Umrisse, die am Kachelrand abgeschnitten sind, mit dem Gegenstück der Nachbarkachel ergänzen: Beide Seiten rechnen dann gleich
  const bufM = TILE_BUF * k, rimPt = (x, z) => x < -bufM + 1 || z < -bufM + 1 || x > size + bufM - 1 || z > size + bufM - 1;
  const partsOf = async (b) => {
    const parts = [b.outer], o = b.outer; let sx = 0, sz = 0; if (!getTile) return parts;
    for (let i = 0; i < o.length; i += 2) { if (o[i] < -bufM + 1) sx = -1; if (o[i] > size + bufM - 1) sx = 1; if (o[i + 1] < -bufM + 1) sz = -1; if (o[i + 1] > size + bufM - 1) sz = 1; }
    const nb = []; if (sx) nb.push([sx, 0]); if (sz) nb.push([0, sz]); if (sx && sz) nb.push([sx, sz]);
    for (const [ax, az] of nb) {
      const N = await getTile(tx + ax, ty + az).catch(() => null); if (!N || !N.layers.building) continue;
      for (const f of N.layers.building.features) {
        if (f.type !== 3 || !f.geom || (typeof f.props.render_height === 'number' ? f.props.render_height : 5) !== b.H) continue;
        for (const poly of classifyRings(f.geom)) {
          if (poly.area * k * k < 60) continue; const r = Float64Array.from(poly.outer, (v, i) => v * k + (i % 2 ? az : ax) * size);
          // dasselbe Haus? Beide Umrisse müssen im Streifen, den beide Kacheln kennen, dieselbe Fläche bedecken (Nachbarhallen teilen sich nur die Wand)
          let x0 = Math.max(b.x0, ax < 0 ? -bufM : ax > 0 ? size - bufM : -1e9), x1 = Math.min(b.x1, ax < 0 ? bufM : ax > 0 ? size + bufM : 1e9), z0 = Math.max(b.z0, az < 0 ? -bufM : az > 0 ? size - bufM : -1e9), z1 = Math.min(b.z1, az < 0 ? bufM : az > 0 ? size + bufM : 1e9), n = 0, both = 0;
          if (x1 <= x0 || z1 <= z0) continue; const st = Math.max(1.5, Math.sqrt((x1 - x0) * (z1 - z0) / 500));
          for (let x = x0 + st / 2; x < x1; x += st) for (let z = z0 + st / 2; z < z1; z += st) { const p = inRing(r, x, z), q = inRing(o, x, z); if (p || q) n++; if (p && q) both++; }
          if (n > 2 && both > n * 0.7) { r.off = [ax * size, az * size]; parts.push(r); }
        }
      }
    }
    return parts;
  };

  for (const o of [...hits.values()].sort((a, b) => b.b.area - a.b.area)) {
    const b = o.b; if (o.l < 7 || b.area < 40) continue;
    const parts = b.area > 250 && o.pl ? await partsOf(b) : [b.outer];
    if (parts.length > 1 && c.ensure) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const p of parts) for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); } await c.ensure(x0 - 30, z0 - 30, x1 + 30, z1 + 30); }
    const ang = Math.atan2(o.s, o.c) / 2, par = Math.hypot(o.c, o.s) / o.l; let ax = Math.cos(ang), az = Math.sin(ang);
    // Achse: Mittel der Umrisskanten, die ungefähr in Gleisrichtung laufen (unabhängig davon, wie viel Gleis in dieser Kachel liegt)
    let cs = 0, sn = 0; for (const p of parts) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const ox = p.off ? p.off[0] : 0, oz = p.off ? p.off[1] : 0; if (rimPt(p[i] - ox, p[i + 1] - oz) && rimPt(p[j] - ox, p[j + 1] - oz)) continue; const dx = p[i] - p[j], dz = p[i + 1] - p[j + 1], l = Math.hypot(dx, dz); if (l < 6 || Math.abs(dx * ax + dz * az) < l * 0.88) continue; const a = Math.atan2(dz, dx) * 2; cs += Math.cos(a) * l * l; sn += Math.sin(a) * l * l; }
    if (cs || sn) { const a = Math.atan2(sn, cs) / 2; ax = Math.cos(a); az = Math.sin(a); }
    if (ax < 0 || (ax === 0 && az < 0)) { ax = -ax; az = -az; }
    let s0 = Infinity, s1 = -Infinity, t0 = Infinity, t1 = -Infinity, base = Infinity, mean = 0, mn = 0;
    for (const p of parts) for (let i = 0; i < p.length; i += 2) { const s = p[i] * ax + p[i + 1] * az, t = -p[i] * az + p[i + 1] * ax; s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t); if (parts.length > 1 && rimPt(p[i] - (p.off ? p.off[0] : 0), p[i + 1] - (p.off ? p.off[1] : 0))) continue; const g = dem(p[i], p[i + 1]); base = Math.min(base, g); mean += g; mn++; }
    if (!Number.isFinite(base)) continue;
    // Gleishöhe: am Kachelrand abgenommen, wenn die Halle hinüberreicht (dort haben beide Kacheln denselben Wert)
    let rail = o.hn ? o.h / o.hn : base, rn = 0, rs = 0;
    if (parts.length > 1) for (const e of lines) if (e.h) for (const i of [0, e.x.length - 1]) { const x = e.x[i], z = e.z[i]; if ((Math.abs(x) < 0.6 || Math.abs(z) < 0.6 || Math.abs(x - size) < 0.6 || Math.abs(z - size) < 0.6) && inPoly(b, x, z)) { rs += e.h[i]; rn++; } }
    if (rn) rail = rs / rn; else if (parts.length > 1) rail = mean / mn;
    // Haus unter den Gleisen: endet knapp unter ihrer tiefsten Stelle (b.cap, absolute Höhe; buildings.js)
    const under = () => { q.kind = 'under'; b.cap = Math.min(rail, o.lo) - 0.45; b.H = Math.max(2.4, b.cap - base); if (Math.abs(b.H - 5) < 0.01) b.H = 4.98; list.push(q); };
    const hr = rail - base, known = b.H !== 5, L = s1 - s0, W = t1 - t0, q = { b, ax, az, s0, s1, t0, t1, base, rail, hr, parts: parts.length, glass: /^#(5a81a0|94c9c1)$/i.test(b.p.colour || ''), pale: /^(#?white|gr[ae]y|#f|#e)/i.test(b.p.colour || '') };
    if (known && hr > 2.6 && b.H <= hr + 2.4) { under(); if (b.minH > b.H - 2) b.minH = 0; continue; }
    const above = b.minH >= hr + 4.4, plat = o.pl >= 2 && par > 0.8;
    if (above) { if (!plat || b.area < 450) continue; q.roofOnly = true; }   // Leipzig, Berlin: nur das Dach ist eingetragen
    if (plat) q.kind = b.area > 900 && L > W * 0.55 ? 'shed' : known && b.H >= hr + 11 && !above ? 'over' : 'flat';
    else if (o.sv > o.l * 0.55 && o.l > 12 && (hr < 4.5 || b.area > 900)) q.kind = 'depot';
    else if (hr > 2.6 && (known || hr > 4.5 || o.br > o.l * 0.5)) { under(); continue; }   // ohne Höhenangabe: Läden in den Bögen
    else q.kind = 'over';
    if (q.kind === 'shed') {
      const hq = hr > 2.6 ? Math.round(hr) : 1, top = known ? Math.max(b.H, hq + 9) : 0, clear = Math.max(b.minH > 0.5 ? b.minH : 0, hq + 6.4);
      let n = 1; if (known) { while (n < 9 && (top - clear) / (W / n) < (b.minH > 0.5 ? 0.05 : 0.13)) n++; } else n = Math.max(1, Math.round(W / 58));
      const w = W / n, rise = known ? Math.min(top - (b.minH > 0.5 ? b.minH : hq + 6.4), w * 0.46) : Math.max(4, w * 0.25);
      q.n = n; q.w = w; q.rise = Math.max(1.6, rise); q.top = base + (known ? top : clear + rise); q.spring = q.top - q.rise; q.v = vault(w, q.rise); q.full = b.minH > 0.5 && b.minH < hr + 4.4;   // full: Gewölbe bis zum Boden herab
      b.skip = b.hall = true;
    } else if (q.kind === 'flat') { const hq = hr > 2.6 ? Math.round(hr) : 1; q.top = base + (known ? Math.max(b.H, hq + 6.6) : hq + 7.4); b.skip = b.hall = true; }
    else if (q.kind === 'over') { b.minH = Math.max(0.6, hr + 6.2); if (b.H < b.minH + 3.4) b.H = b.minH + 4.4; }
    else { b.H = Math.max(b.H, 7.4 + Math.max(0, hr)); }
    list.push(q);
  }
  // Oberlichter und andere Stücke, die ganz in einer Halle liegen, gehören zu deren Dach
  const halls = list.filter(q => q.kind === 'shed');
  if (halls.length) for (const b of plots.list) {
    if (b.minH < 6) continue; const me = list.find(q => q.b === b), H0 = halls.find(q => q.b !== b && q.b.area > b.area * 1.3 && inPoly(q.b, b.cx, b.cz)); if (!H0) continue;
    let n = 0, m = 0; for (let i = 0; i < b.outer.length; i += 2) { const x = b.outer[i] + (b.cx - b.outer[i]) * 0.04, z = b.outer[i + 1] + (b.cz - b.outer[i + 1]) * 0.04; m++; if (inPoly(H0.b, x, z)) n++; }
    if (n / m > 0.7 && b.minH >= (H0.b.H === 5 ? 9 : H0.b.H - 4)) { b.skip = b.hall = true; b.inside = true; if (me) list.splice(list.indexOf(me), 1); }
  }
  // Bahnsteigdächer, die als Haus eingetragen sind (lang, schmal, mitten auf einem Bahnsteig): platforms.js baut dort ein Dach auf Stützen
  const canopies = new RectGrid(40);
  for (const b of plots.list) {
    if (b.skip || b.area < 50 || (b.H > 10 && b.H !== 5) || hits.get(b)?.l > 14) continue; const o = b.box || obb(b.outer); if (!o || o.hw > 9 || o.hl < 8 || o.hl < o.hw * 1.6) continue;
    let n = 0, m = 0; for (let q = -9; q <= 9; q += 1.5) { const x = o.cx + o.ux * o.hl * q / 10, z = o.cz + o.uz * o.hl * q / 10; if (!inPoly(b, x, z)) continue; n++; if (platAt(x, z)) m++; }
    if (n < 3 || m < n * 0.6) continue; b.skip = b.hall = true; canopies.add(b.x0, b.z0, b.x1, b.z1, b);
  }
  const roofAt = (x, z) => { const a = canopies.at(x, z); if (a) for (const b of a) if (inPoly(b, x, z)) return b; return null; };
  const roofs = list.filter(q => q.kind !== 'under' && q.kind !== 'depot'), grid = new RectGrid(40); for (const q of roofs) grid.add(q.b.x0, q.b.z0, q.b.x1, q.b.z1, q);
  const all = new RectGrid(40); for (const q of list) if (q.kind !== 'under') all.add(q.b.x0, q.b.z0, q.b.x1, q.b.z1, q);
  return {
    list, rings, rails, platAt, roofAt,
    covered: (x, z) => { const a = grid.at(x, z); if (a) for (const q of a) if (inPoly(q.b, x, z)) return q; return null; },          // Dach darüber: keine Masten, keine Bahnsteigdächer
    inside: (x, z) => { const a = all.at(x, z); if (a) for (const q of a) if (inPoly(q.b, x, z)) return q; return null; },
  };
}

// c: { st (findStations), size, hAt, roads (Straßenkanten), mb (Häuser), hs, gl (Scheiben), lights, signs, coll, walks, names: (x, z) => Bahnhofsname, far }
export function buildStations(c) {
  let lanes = null;   // Raster der Fahrbahnen, erst bei der ersten Frage angelegt (onRoad)
  const { st, size, hAt, roads, mb, hs, gl, lights, signs, coll, walks, nameAt, far, plots } = c, rails = st.rails;
  if (!st.list.length) return;
  const halls = st.list.filter(q => q.kind === 'shed' || q.kind === 'flat');
  const hallAt = (x, z, not) => { for (const q of halls) if (q !== not && inPoly(q.b, x, z)) return q; return null; };
  const railNear = (x, z, r) => !!(rails && rails.near(x, z, Math.min(6, r), null));
  const footing = (x, z, w, y) => { coll.off.push(coll.pts.length / 2); coll.pts.push(x - w, z - w, x + w, z - w, x + w, z + w, x - w, z + w); coll.h.push(y - 1, y + 5); };

  for (const q of st.list) {
    if (q.kind === 'shed') shed(q); else if (q.kind === 'flat') flat(q); else if (q.kind === 'over') props(q); else if (q.kind === 'depot') gates(q);
  }

  // ---- Hilfen im Hallensystem: s längs, t quer
  function frame(q) {
    const { ax, az } = q;
    return { S: (x, z) => x * ax + z * az, T: (x, z) => -x * az + z * ax, P: (s, t) => [s * ax - t * az, s * az + t * ax] };
  }
  // Umriss auf die eigene Kachel beschnitten, im Hallensystem
  function local(q, F) {
    let P = []; const o = q.b.outer; for (let i = 0; i < o.length; i += 2) P.push([o[i], o[i + 1]]);
    P = clip(P, p => p[0]); P = clip(P, p => size - p[0]); P = clip(P, p => p[1]); P = clip(P, p => size - p[1]);
    return P.map(p => [F.S(p[0], p[1]), F.T(p[0], p[1])]);
  }
  // Fläche P (Hallensystem) mit Höhe y(t) und Normale; wird von beiden Seiten gezeichnet
  function sheet(buf, F, P, y, ny, nt, col, q) {
    if (P.length < 3 || ringArea(P) < 0.05) return; const flatP = P.flat(), tr = earcut(flatP), n = buf.count;
    for (const p of P) { const w = F.P(p[0], p[1]), t = nt ? nt(p[1]) : 0, l = Math.hypot(t, 1); buf.v(w[0], y(p[1]), w[1], -q.az * t / l, ny / l, q.ax * t / l, 0, 0, col[0], col[1], col[2]); }
    for (let i = 0; i < tr.length; i += 3) buf.i.push(n + tr[i], n + tr[i + 2], n + tr[i + 1]);
  }
  // Kante des Umrisses in der eigenen Kachel: [x0, z0, x1, z1] oder null
  function cut(x0, z0, x1, z1) {
    let a = 0, b = 1; const dx = x1 - x0, dz = z1 - z0;
    for (const [p, d] of [[x0, dx], [z0, dz]]) { if (Math.abs(d) < 1e-9) { if (p < 0 || p > size) return null; continue; } let u = -p / d, v = (size - p) / d; if (u > v) [u, v] = [v, u]; a = Math.max(a, u); b = Math.min(b, v); }
    return b - a > 1e-4 ? [x0 + dx * a, z0 + dz * a, x0 + dx * b, z0 + dz * b] : null;
  }
  // senkrechte Scheibe zwischen zwei Punkten, oben mit eigener Höhe je Ende
  function pane(buf, x0, z0, x1, z1, a0, a1, b0, b1, col) {
    const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (z1 - z0) / l, nz = -(x1 - x0) / l, n = buf.count;
    buf.v(x0, a0, z0, nx, 0, nz, 0, 0, ...col); buf.v(x1, a1, z1, nx, 0, nz, 0, 0, ...col); buf.v(x1, b1, z1, nx, 0, nz, 0, 0, ...col); buf.v(x0, b0, z0, nx, 0, nz, 0, 0, ...col); buf.i.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  // Durchfahrten von Straßen unter einer aufgeständerten Halle, als Abschnitte [von, bis] der Kante
  function passages(x0, z0, x1, z1, yMax) {
    const out = [], dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); if (!roads) return out;
    for (const e of roads) {
      if (e.brunnel === 'tunnel' || e.prof.rank < 2) continue;
      for (let i = 0; i < e.x.length - 1; i++) {
        const ex = e.x[i + 1] - e.x[i], ez = e.z[i + 1] - e.z[i], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-6) continue;
        const fx = e.x[i] - x0, fz = e.z[i] - z0, t = (fx * ez - fz * ex) / den, u = (fx * dz - fz * dx) / den; if (t < -0.02 || t > 1.02 || u < 0 || u > 1 || e.h[i] > yMax) continue;
        const w = (e.prof.width / 2 + 2.2) / Math.max(0.35, Math.abs(den) / (l * Math.hypot(ex, ez) || 1)); out.push([t * l - w, t * l + w]);
      }
    }
    return out.sort((a, b) => a[0] - b[0]);
  }
  function solid(l, holes) { const out = []; let a = 0; for (const [p, r] of holes) { if (p > a + 0.4) out.push([a, Math.min(l, p)]); a = Math.max(a, r); } if (a < l - 0.4) out.push([a, l]); return out; }

  // ------------------------------------------------------------------ Halle mit Bogendach
  function shed(q) {
    const F = frame(q), P = local(q, F); if (P.length < 3) return;
    const { b, n, w, spring, v, t0 } = q, y0 = q.base, floor = Math.max(y0 + 0.02, q.rail), high = q.hr > 2.6, m = w > 34 ? 14 : w > 18 ? 10 : 8, rl = P.flat(), h = (i) => hash32(Math.round(b.cx * 2), Math.round(b.cz * 2), i);
    const inP = (s, t) => inRing(rl, s, t), brick = h(3) < 0.35, stone = brick ? C.brick : C.stone, glassy = q.glass || q.full || (b.H === 5 && w > 40);
    const roofY = (t) => { let i = Math.floor((t - t0) / w); i = Math.max(0, Math.min(n - 1, i)); const u = Math.max(-1, Math.min(1, (t - t0 - (i + 0.5) * w) / (w / 2))); return spring + v.h(u); };
    const metal = q.pale && !glassy ? C.white : C.seam;
    let pMin = Infinity, pMax = -Infinity; for (const p of P) { pMin = Math.min(pMin, p[0]); pMax = Math.max(pMax, p[0]); }
    // Dachhaut, Rippen, Pfetten, Lichtbänder
    for (let a = 0; a < n; a++) {
      const tc = t0 + (a + 0.5) * w, nd = Array.from({ length: m + 1 }, (_, i) => { const u = v.node(i / m * 2 - 1); return [tc + u * w / 2, spring + v.h(u)]; });
      const slope = nd.map((p, i) => { const p0 = nd[Math.max(0, i - 1)], p1 = nd[Math.min(m, i + 1)]; return -(p1[1] - p0[1]) / Math.max(0.05, p1[0] - p0[0]); });
      for (let i = 0; i < m; i++) {
        const [ta, ya] = nd[i], [tb, yb] = nd[i + 1], um = Math.abs((i + 0.5) / m * 2 - 1); let S = clip(P, p => p[1] - ta); S = clip(S, p => tb - p[1]); if (S.length < 3) continue;
        const f = (t) => ya + (yb - ya) * (t - ta) / (tb - ta || 1), g = (t) => slope[i] + (slope[i + 1] - slope[i]) * (t - ta) / (tb - ta || 1), gls = glassy ? um < 0.86 : um < (q.pale ? 0.12 : 0.26);
        if (gls) { gl.mat = GLASS_ROOF; sheet(gl, F, S, f, 1, g, C.glass, q); } else { hs.mat = q.pale && !glassy ? M.PLAIN : M.SEAM; sheet(hs, F, S, f, 1, g, metal, q); }
      }
      if (far) continue;
      const step = 9.4, k0 = Math.ceil(pMin / step), rows = [];
      for (let s = k0 * step; s <= pMax; s += step) {
        const pts = nd.map(([t, y], i) => { const l = Math.hypot(1, slope[i]); return [t - slope[i] / l * 0.42, y - 0.42 / l]; }); let last = null; const row = [];
        for (let i = 0; i <= m; i++) { let [t, y] = pts[i]; if (i === 0 || i === m) for (let z = 0; z < 4 && !inP(s, t); z++) t += i ? -0.35 : 0.35; const ok = inP(s, t); row.push(ok ? [...F.P(s, t), y] : null); if (ok && last) { const A = F.P(s, last[0]), B = F.P(s, t); hs.mat = M.PLAIN; beam(hs, [A[0], last[1], A[1]], [B[0], y, B[1]], 0.26, 0.62, C.rib, [q.ax, q.az]); } last = ok ? [t, y] : null; }
        const pr = rows[rows.length - 1]; if (pr) for (let i = 2; i < m; i += w > 34 ? 3 : 2) if (pr[i] && row[i]) beam(hs, [pr[i][0], pr[i][2] + 0.1, pr[i][1]], [row[i][0], row[i][2] + 0.1, row[i][1]], 0.18, 0.3, C.rib, null);
        rows.push(row);
        // Leuchten unter dem Dach
        if (Math.round(s / step) % 2 === 0) for (const u of w > 24 ? [-0.55, 0, 0.55] : [0]) { const t = tc + u * w / 2; if (!inP(s, t)) continue; lamp(F.P(s, t), spring + v.h(u) - 1.1, 1.7); }
      }
      // Stützen zwischen den Schiffen
      if (a > 0) for (let s = k0 * step; s <= pMax; s += step) { const t = t0 + a * w; if (!inP(s, t)) continue; const p = F.P(s, t); if (railNear(p[0], p[1], 2)) continue; hs.mat = M.METAL; beam(hs, [p[0], floor - 0.4, p[1]], [p[0], spring, p[1]], 0.42, 0.42, C.steel, [q.ax, q.az]); }
    }

    // Umriss: je Kante Einfahrt, Wand oder Übergang zur Nachbarhalle
    const o = b.outer, N = o.length / 2, cross = [];
    let dead = -Infinity, dead0 = Infinity;   // so weit reichen die Gleise (Kopfbahnhof)
    if (rails) for (const e of rails.lines) for (let i = 0; i < e.x.length; i++) if (inPoly(b, e.x[i], e.z[i])) { const s = F.S(e.x[i], e.z[i]); dead = Math.max(dead, s); dead0 = Math.min(dead0, s); }
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, seg = cut(o[i * 2], o[i * 2 + 1], o[j * 2], o[j * 2 + 1]); if (!seg) continue;
      const [x0, z0, x1, z1] = seg, dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); if (l < 0.05) continue;
      const nx = dz / l, nz = -dx / l, along = Math.abs(dx * q.ax + dz * q.az) / l, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      let open = 0; if (rails) for (let d = 1; d < l; d += 2) if (rails.near(x0 + dx * d / l, z0 + dz * d / l, 1.3)) open++;
      const nb = hallAt(mx + nx * 1.6, mz + nz * 1.6, q), side = along > 0.72;
      const pts = [[0, x0, z0]]; { const ta = F.T(x0, z0), tb = F.T(x1, z1), cnt = Math.max(1, Math.ceil(Math.abs(tb - ta) / 3)); for (let a = 1; a <= cnt; a++) pts.push([l * a / cnt, x0 + dx * a / cnt, z0 + dz * a / cnt]); }
      const top = pts.map(p => roofY(F.T(p[1], p[2])));
      if (high && !q.roofOnly && !far) for (const [a, e] of solid(l, passages(x0, z0, x1, z1, q.rail - 3))) base2(x0 + dx * a / l, z0 + dz * a / l, x0 + dx * e / l, z0 + dz * e / l, nx, nz, q, stone);
      if (nb) {   // Nachbarhalle: Stützenreihe
        if (side && !far) { hs.mat = M.PLAIN; const ya = Math.min(spring, top[0]), yb = Math.min(spring, top[top.length - 1]); beam(hs, [x0, ya - 0.2, z0], [x1, yb - 0.2, z1], 0.5, 0.9, C.rib, null); }
        if (side && !far) for (let d = 3; d < l; d += 9.4) { const x = x0 + dx * d / l, z = z0 + dz * d / l; if (railNear(x, z, 2)) continue; hs.mat = M.METAL; beam(hs, [x, floor - 0.4, z], [x, Math.min(spring, roofY(F.T(x, z))), z], 0.45, 0.45, C.steel, [q.ax, q.az]); }
        continue;
      }
      const isOpen = open > 0 || q.roofOnly, yA = q.roofOnly ? spring : side ? spring - 0.4 : Math.max(floor + 6.9, spring - w * 0.05);
      if (isOpen && !q.full) {
        // Einfahrt: verglaste Schürze unter dem Bogen, Unterzug, Sprossen
        for (let a = 1; a < pts.length; a++) {
          const A = pts[a - 1], B = pts[a], ta = top[a - 1], tb = top[a]; if (ta < yA + 0.1 && tb < yA + 0.1) continue;
          gl.mat = GLASS_A; pane(gl, A[1], A[2], B[1], B[2], Math.min(ta, yA), Math.min(tb, yA), ta, tb, C.glass); if (far) continue; hs.mat = M.PLAIN;
          beam(hs, [A[1], ta - 0.25, A[2]], [B[1], tb - 0.25, B[2]], 0.4, 0.5, C.rib, null); beam(hs, [A[1], yA, A[2]], [B[1], yA, B[2]], 0.34, 0.6, C.rib, null);
          beam(hs, [B[1], yA, B[2]], [B[1], tb - 0.2, B[2]], 0.14, 0.2, C.rib, [q.ax, q.az]);
        }
        // Eckpfeiler der Einfahrt
        const corner = (a, b, vx, vz) => { if (Math.hypot(o[a * 2] - vx, o[a * 2 + 1] - vz) > 0.05) return false; const ex = o[b * 2] - o[a * 2], ez = o[b * 2 + 1] - o[a * 2 + 1], el = Math.hypot(ex, ez) || 1; return Math.abs(ex * dx + ez * dz) / (el * l) < 0.8; };
        if (!q.roofOnly) for (const [px, pz, ok] of [[x0 + dx / l * 0.7, z0 + dz / l * 0.7, corner(i, (i + N - 1) % N, x0, z0)], [x1 - dx / l * 0.7, z1 - dz / l * 0.7, corner(j, (j + 1) % N, x1, z1)]]) if (ok && l > 4 && !railNear(px, pz, 2.1)) { hs.mat = brick ? M.BRICK : M.PLAIN; beam(hs, [px, y0 - 1, pz], [px, Math.max(yA, roofY(F.T(px, pz))), pz], 1.1, 1.1, stone, [q.ax, q.az]); footing(px, pz, 0.6, floor); }
        continue;
      }
      if (q.full && !far) { hs.mat = M.CONCRETE; for (let a = 1; a < pts.length; a++) beam(hs, [pts[a - 1][1], spring, pts[a - 1][2]], [pts[a][1], spring, pts[a][2]], 0.8, 0.7, C.deck, null); }
      if (q.full) { if (!isOpen) for (let a = 1; a < pts.length; a++) { gl.mat = GLASS_A; pane(gl, pts[a - 1][1], pts[a - 1][2], pts[a][1], pts[a][2], spring, spring, top[a - 1], top[a], C.glass); } continue; }
      // geschlossene Wand: außen Fassade, innen verputzt; darüber bis zum Dach Glas
      const nbh = plots.at(mx + nx * 0.8, mz + nz * 0.8, b), hid = nbh && !nbh.skip && nbh.top >= spring - 1.2, yw = high ? q.rail - 0.1 : y0 - 1, modern = glassy && h(7) < 0.4 && side;
      if (!hid) {
        const nbx = Math.max(1, Math.round(l / 3.6)), g = Math.max(yw + 0.2, floor + 0.05), y1 = Math.min(g + 4.4, spring - 0.3), up = Math.max(1, Math.round((spring - y1) / 3.9)), col = stone.map(q2 => Math.min(1, q2 * 1.12));
        mb.mat = M.CONCRETE; wall(mb, x0, z0, x1, z1, nx, nz, yw, g, 0, l, 0, g - yw, [0.55, 0.53, 0.5]);
        if (l < 1.7) { mb.mat = brick ? M.BRICK : M.PLAIN; wall(mb, x0, z0, x1, z1, nx, nz, g, spring, 0, l, 0, spring - g, col); }
        else if (modern) { mb.mat = M.F_GLASS; wall(mb, x0, z0, x1, z1, nx, nz, g, spring, 0, nbx / 4, 0, Math.max(1, Math.round((spring - g) / 3.6)) / 4, [0.78, 0.8, 0.8]); }
        else { mb.mat = M.G_OFFICE; const va = Math.floor(hash32(i, b.i, 5) * 4); wall(mb, x0, z0, x1, z1, nx, nz, g, y1, 0, nbx / 4, va / 4 + 0.001, (va + 1) / 4 - 0.001, col); if (spring - y1 > 0.3) { mb.mat = brick ? M.F_BRICK : M.F_ALTBAU; wall(mb, x0, z0, x1, z1, nx, nz, y1, spring, 0, nbx / 4, 0, up / 4, col); } }
      }
      hs.mat = M.PLAIN; pane(hs, x0 - nx * 0.22, z0 - nz * 0.22, x1 - nx * 0.22, z1 - nz * 0.22, yw, yw, spring, spring, C.in);
      if (!far) { hs.mat = M.CONCRETE; beam(hs, [x0, spring, z0], [x1, spring, z1], 0.7, 0.5, C.white, null); }
      for (let a = 1; a < pts.length; a++) if (top[a - 1] > spring + 0.25 || top[a] > spring + 0.25) { const A = pts[a - 1], B = pts[a]; gl.mat = GLASS_A; pane(gl, A[1], A[2], B[1], B[2], spring, spring, top[a - 1], top[a], C.glass); if (!far) { hs.mat = M.PLAIN; beam(hs, [A[1], top[a - 1] - 0.2, A[2]], [B[1], top[a] - 0.2, B[2]], 0.5, 0.5, C.rib, null); beam(hs, [B[1], spring, B[2]], [B[1], top[a], B[2]], 0.14, 0.2, C.rib, [q.ax, q.az]); } }
      if (!far) { coll.off.push(coll.pts.length / 2); coll.pts.push(x0, z0, x1, z1, x1 - nx * 0.6, z1 - nz * 0.6, x0 - nx * 0.6, z0 - nz * 0.6); coll.h.push(yw, spring); if (!hid && l > 9) cross.push({ mx, mz, nx, nz, l, side }); }
    }
    if (far) return;
    // Deck einer aufgeständerten Halle
    if (high && !q.roofOnly) { hs.mat = M.CONCRETE; sheet(hs, F, P, () => q.rail - 0.3, 1, null, C.deck, q); }
    // Querbahnsteig am Kopfende: Boden auf Bahnsteighöhe
    const yF = q.rail + 0.96, nm = nameAt(b.cx, b.cz);
    for (const [e, dir] of [[dead, 1], [dead0, -1]]) {
      if (!Number.isFinite(e) || (dir > 0 ? q.s1 - e : e - q.s0) < 7 || (dir > 0 ? pMax - e : e - pMin) < 5) continue;
      const s = e + dir * 2.2, K = clip(P, p => (p[0] - s) * dir); if (K.length < 3 || ringArea(K) < 30) continue; hs.mat = M.SLABS; sheet(hs, F, K, () => yF, 1, null, C.floor, q);
      let a = Infinity, z = -Infinity; for (const p of K) { a = Math.min(a, p[1]); z = Math.max(z, p[1]); } const A = F.P(s, a), B = F.P(s, z); hs.mat = M.CONCRETE; pane(hs, A[0], A[1], B[0], B[1], q.base - 0.5, q.base - 0.5, yF, yF, [0.7, 0.69, 0.66]);
      const far2 = dir > 0 ? pMax : pMin;
      for (const f of [2.4, Math.min(9, Math.abs(far2 - s) * 0.5), Math.min(16, Math.abs(far2 - s) * 0.75)]) { const l = []; for (let t = a + 2; t <= z - 2; t += 4) { if (!inP(s + dir * f, t)) continue; const p = F.P(s + dir * f, t); l.push(p[0], yF, p[1]); } walks.add(l, 3.2, 9); }
      for (let i = 0; i < 14; i++) { const p = F.P(s + dir * (2 + h(20 + i) * Math.min(18, Math.abs(far2 - s) - 3)), a + (z - a) * h(40 + i)); if (inPoly(b, p[0], p[1])) walks.stand(p[0], yF, p[1], -q.ax * dir + (h(60 + i) - 0.5), -q.az * dir + (h(80 + i) - 0.5), 0.7); }
    }
    // Name am Bahnhof: Stirnseite oder die Wand zur Straße
    if (nm && cross.length) { cross.sort((a, d) => (a.side - d.side) || d.l - a.l); for (const e of cross.slice(0, 2)) { const ww = Math.min(e.l * 0.7, Math.max(4, nm.length * 0.62 + 1)); signs.push({ x: e.mx + e.nx * 0.14, y: spring - 1.1, z: e.mz + e.nz * 0.14, nx: e.nx, nz: e.nz, w: ww, h: 1.15, t: nm, bg: brick ? '#f1ede4' : '#26313d', fg: brick ? '#22303c' : '#f4f1ea', k: 'T' }); } }
  }
  function lamp(p, y, w) { const h0 = hs.mat; hs.mat = M.PLAIN; { const n = hs.count; for (const [a, b] of [[-w - 0.06, -0.24], [w + 0.06, -0.24], [w + 0.06, 0.24], [-w - 0.06, 0.24]]) hs.v(p[0] + a, y + 0.05, p[1] + b, 0, 1, 0, 0, 0, ...C.steel); hs.i.push(n, n + 1, n + 2, n, n + 2, n + 3); } hs.mat = h0; const n = lights.count; for (const [a, b] of [[-w, -0.16], [w, -0.16], [w, 0.16], [-w, 0.16]]) lights.v(p[0] + a, y, p[1] + b, 0, -1, 0, 0, 0, ...C.lamp); lights.i.push(n, n + 2, n + 1, n, n + 3, n + 2); }
  // Unterbau einer aufgeständerten Halle: Mauerwerk mit Läden in den Bögen
  function base2(x0, z0, x1, z1, nx, nz, q, stone) {
    const l = Math.hypot(x1 - x0, z1 - z0), y1 = q.rail - 0.1, g = Math.min(hAt(x0, z0), hAt(x1, z1)), sh = Math.min(4.2, y1 - g - 0.4), nb = Math.max(1, Math.round(l / 4)); if (l < 0.3) return;
    mb.mat = M.CONCRETE; wall(mb, x0, z0, x1, z1, nx, nz, g - 1.2, g + 0.05, 0, l, 0, 1.2, [0.55, 0.53, 0.5]); const v = Math.floor(hash32(Math.round(x0), Math.round(z0), 9) * 4);
    if (l > 3 && sh > 2.4) { mb.mat = M.G_SHOP; wall(mb, x0, z0, x1, z1, nx, nz, g + 0.05, g + sh, 0, nb / 4, v / 4 + 0.001, (v + 1) / 4 - 0.001, stone); }
    mb.mat = M.BRICK; wall(mb, x0, z0, x1, z1, nx, nz, l > 3 && sh > 2.4 ? g + sh : g, y1, 0, l, 0, y1 - g - sh, stone);
    coll.off.push(coll.pts.length / 2); coll.pts.push(x0, z0, x1, z1, x1 - nx * 0.8, z1 - nz * 0.8, x0 - nx * 0.8, z0 - nz * 0.8); coll.h.push(g - 1, y1);
  }

  // ------------------------------------------------------------------ Flachdach über Bahnsteigen
  function flat(q) {
    const F = frame(q), P = local(q, F); if (P.length < 3) return; const y = q.top, o = q.b.outer, N = o.length / 2;
    if (q.glass) { gl.mat = GLASS_ROOF + 20; sheet(gl, F, P, () => y, 1, null, C.glass, q); } else { hs.mat = M.FLATROOF; sheet(hs, F, P, () => y, 1, null, C.seam, q); hs.mat = M.PLAIN; sheet(hs, F, P, () => y - 0.5, -1, null, C.white, q); }
    hs.mat = M.PLAIN; let run = 0;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, seg = cut(o[i * 2], o[i * 2 + 1], o[j * 2], o[j * 2 + 1]); if (!seg) continue; const [x0, z0, x1, z1] = seg, dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); if (l < 0.3) continue;
      pane(hs, x0, z0, x1, z1, y - 0.6, y - 0.6, y + 0.12, y + 0.12, C.steel); if (far) continue;
      for (let d = run; d < l; d += 8.5) { const x = x0 + dx * d / l + dz / l * -0.5, z = z0 + dz * d / l + dx / l * 0.5; if (railNear(x, z, 2)) continue; hs.mat = M.METAL; const g = Math.max(q.base, Math.min(q.rail, hAt(x, z))); beam(hs, [x, g - 0.5, z], [x, y - 0.5, z], 0.32, 0.32, C.steel, [q.ax, q.az]); hs.mat = M.PLAIN; }
      run = 8.5 - (l - run) % 8.5;
    }
    if (!far) { const s = (q.s0 + q.s1) / 2; for (let t = q.t0 + 4; t < q.t1; t += 11) { const p = F.P(s, t); if (inPoly(q.b, p[0], p[1]) && p[0] > 0 && p[1] > 0 && p[0] < size && p[1] < size) lamp(p, y - 0.55, 1.4); } }
  }
  // ------------------------------------------------------------------ Haus über den Gleisen: Stützen bis zum Boden
  function props(q) {
    const b = q.b, o = b.outer, N = o.length / 2; if (far || !b.own || b.skip || !Number.isFinite(b.base)) return; const y = b.base + b.minH; let run = 0.6; hs.mat = M.CONCRETE;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, x0 = o[i * 2], z0 = o[i * 2 + 1], dx = o[j * 2] - x0, dz = o[j * 2 + 1] - z0, l = Math.hypot(dx, dz); if (l < 0.3) continue;
      for (let d = run; d < l; d += 11) { const x = x0 + dx * d / l - dz / l * 0.7, z = z0 + dz * d / l + dx / l * 0.7; if (railNear(x, z, 2.2) || onRoad(x, z)) continue; beam(hs, [x, hAt(x, z) - 0.6, z], [x, y + 0.1, z], 0.75, 0.75, C.deck, [q.ax, q.az]); footing(x, z, 0.45, hAt(x, z)); }
      run = 11 - (l - run) % 11;
    }
  }
  function onRoad(x, z) {
    if (!lanes) { lanes = new RectGrid(24); for (const e of roads || []) { if (e.prof.rank < 2 || e.brunnel === 'tunnel') continue; const w = e.prof.width / 2 + 0.8; for (let i = 0; i < e.x.length - 1; i++) lanes.add(Math.min(e.x[i], e.x[i + 1]) - w, Math.min(e.z[i], e.z[i + 1]) - w, Math.max(e.x[i], e.x[i + 1]) + w, Math.max(e.z[i], e.z[i + 1]) + w, { e, i }); } }
    const L = lanes.at(x, z); if (L) for (const { e, i } of L) { const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], l2 = dx * dx + dz * dz, t = l2 ? Math.max(0, Math.min(1, ((x - e.x[i]) * dx + (z - e.z[i]) * dz) / l2)) : 0; if (Math.hypot(e.x[i] + dx * t - x, e.z[i] + dz * t - z) < e.prof.width / 2 + 0.7) return true; }
    return false;
  }

  // ------------------------------------------------------------------ Tore, wo Gleise in eine Wagenhalle führen
  function gates(q) {
    const b = q.b, o = b.outer, N = o.length / 2; if (far || !b.own || !rails) return;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, x0 = o[i * 2], z0 = o[i * 2 + 1], dx = o[j * 2] - x0, dz = o[j * 2 + 1] - z0, l = Math.hypot(dx, dz); if (l < 3) continue; const nx = dz / l, nz = -dx / l, at = [];
      for (const e of rails.lines) for (let a = 0; a < e.x.length - 1; a++) { const ex = e.x[a + 1] - e.x[a], ez = e.z[a + 1] - e.z[a], den = dx * ez - dz * ex; if (Math.abs(den) < l * Math.hypot(ex, ez) * 0.5) continue; const fx = e.x[a] - x0, fz = e.z[a] - z0, t = (fx * ez - fz * ex) / den, u = (fx * dz - fz * dx) / den; if (t > 0 && t < 1 && u >= 0 && u <= 1 && !at.some(p => Math.abs(p[0] - t * l) < 3.4)) at.push([t * l, e.h ? e.h[a] : hAt(x0 + dx * t, z0 + dz * t)]); }
      for (const [d, y] of at) { const a = Math.max(0.2, d - 1.95), e = Math.min(l - 0.2, d + 1.95), ax = x0 + dx * a / l + nx * 0.07, az = z0 + dz * a / l + nz * 0.07, ex = x0 + dx * e / l + nx * 0.07, ez = z0 + dz * e / l + nz * 0.07, op = hash32(Math.round(ax * 3), Math.round(az * 3), 11) < 0.4; hs.mat = M.METAL; pane(hs, ax, az, ex, ez, y - 0.3, y - 0.3, y + 5.1, y + 5.1, op ? [0.07, 0.07, 0.08] : [0.36, 0.42, 0.46]); hs.mat = M.PLAIN; beam(hs, [ax, y + 5.2, az], [ex, y + 5.2, ez], 0.16, 0.24, [0.85, 0.7, 0.15], null); }
    }
  }
}
