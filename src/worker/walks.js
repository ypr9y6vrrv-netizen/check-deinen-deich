// Alles neben der Fahrbahn: Gehwege mit Bordstein, Radwege, Parkstreifen, Mittelstreifen zwischen Richtungsfahrbahnen und
// die Fußwege durch Parks und Siedlungen. Die Geometrie liegt in einem eigenen Puffer (uv in Metern). Die Mittellinien sind
// zugleich das Wegenetz der Fußgänger: Wer ihnen folgt, gerät nie auf eine Fahrbahn.
import { M } from '../shared/surf.js';
import { hash32 } from '../shared/geo.js';
import { KERB, PARK_W } from '../shared/roadclasses.js';
import { RectGrid } from './plots.js';
import { cellIndex, cellsNear, quadHeight } from '../shared/grid.js';
import { waterTest, inBasin } from './basins.js';
import { tubeHeight } from './terrain.js';
import { extraAt } from './auxlanes.js';

const KERB_W = 0.16;
const C = {
  kerb: [0.71, 0.7, 0.67], bike: [0.6, 0.36, 0.31], bay: [0.45, 0.45, 0.45], grass: [0.64, 0.75, 0.41], soil: [0.36, 0.31, 0.25],
  slab: [[0.68, 0.67, 0.64], [0.63, 0.62, 0.6], [0.72, 0.7, 0.66]], paver: [[0.66, 0.6, 0.55], [0.62, 0.5, 0.45], [0.67, 0.65, 0.61], [0.58, 0.56, 0.54]],
};

// Gehweg einer Straße nach Rang, Bebauungsdichte und Gegend (null = keiner). R: regionOf (build.js)
export function walkSpec(p, urb, brunnel, R, seed) {
  if (brunnel || p.ramp || p.rank < 4 || p.rank > 8 || p.cls === 'raceway' || p.slot === 5 || urb < 0.42) return null;
  if (p.rank === 8 && (urb < 0.62 || (R.eu && !R.uk && !R.fr))) return null;   // Kraftfahrstraßen haben keine Gehwege
  const city = urb > 0.66, h = hash32(seed, 5, 3);
  const w = p.rank >= 6 ? (city ? 3.3 : 2.4) : p.rank === 5 ? (city ? 2.9 : 2.2) : city ? 2.5 : 1.7;
  const bike = R.bike && p.rank >= 6 && urb > 0.55 ? 1.6 : 0;
  const slab = city || h < 0.35, pal = slab ? C.slab : C.paver;
  return { w, bike, tw: w + bike, mat: slab ? M.SLABS : M.PAVERS, col: pal[Math.floor(h * 97) % pal.length], tree: urb > 0.5 && p.rank >= 5 && p.rank <= 7, park: p.rank === 4 && urb > 0.56 && !(p.oneway && p.width < 3.6) };
}

// Bebauungsdichte (e.urb) und Gehweg (e.walk) je Kante. Steht schon vor dem Gelände fest, damit es auch den Gehwegen Platz macht
export function planWalks(edges, plots, R, wx0, wz0) {
  for (const e of edges) {
    const n = e.x.length, m = Math.max(1, Math.min(6, n)); let u = 0;
    for (let q = 0; q < m; q++) { const i = Math.round(q * (n - 1) / Math.max(1, m - 1)); u += plots.urbanAt(e.x[i], e.z[i]); }
    e.urb = u / m; e.walk = e.xl || e.xr ? null : walkSpec(e.prof, e.urb, e.brunnel || (e.prof.passage ? 'haus' : ''), R, Math.round((wx0 + e.x[0]) / 90) * 7 + Math.round((wz0 + e.z[0]) / 90));
  }
}

// Breite des Gehwegs auf der Seite k (0 links, 1 rechts) rund um die Stelle b (größte zwischen a und c); 0 = keiner
export function walkAt(e, k, a, b, c) {
  const S = e.swk && e.swk[k]; if (!S) return e.sw ? e.sw[k] : e.stub ? e.stub[k] : 0; let w = 0;
  for (let i = 0; i < S.length; i += 2) if (S[i] >= a - 0.5 && S[i] <= c + 0.5) w = Math.max(w, S[i + 1]);
  for (let i = 0; i < S.length - 2; i += 2) if (S[i] <= b && S[i + 2] >= b) w = Math.max(w, S[i + 1] + (S[i + 3] - S[i + 1]) * (b - S[i]) / (S[i + 2] - S[i] || 1));
  return w;
}
export const rimOf = (w) => w ? w + 0.15 : 0.7;   // Abstand der Stützmauer eines Einschnitts vom Fahrbahnrand

// Mittellinien der Gehwege und Wege, gepackt für den Hauptthread
export class Walks {
  constructor() { this.l = []; this.wait = []; }
  // pts: x, y, z je Punkt; w: nutzbare Breite; g: Gewicht (wie belebt der Weg ist)
  add(pts, w, g) { if (pts.length >= 6) this.l.push([pts, w, g]); }
  // Stellen, an denen Leute stehen und warten (Haltestellen, Bahnsteige): Blickrichtung (hx, hz), g: wie voll es dort ist
  stand(x, y, z, hx, hz, g) { this.wait.push(x, y, z, Math.atan2(-hx, -hz), g); }
  // inDam(x, y, z): Stelle liegt in einem Damm
  pack(wide, inDam = null) {
    this.l = unbury(this.l, inDam);
    let n = 0; for (const [p] of this.l) n += p.length;
    const pts = new Float32Array(n), off = new Uint32Array(this.l.length + 1), meta = new Float32Array(this.l.length * 2); let o = 0;
    this.l.forEach(([p, w, g], i) => { pts.set(p, o); off[i] = o / 3; meta[i * 2] = w; meta[i * 2 + 1] = g; o += p.length; });
    off[this.l.length] = o / 3;
    return { pts, off, meta, links: linkWalks(this.l, wide), wait: this.wait.length ? new Float32Array(this.wait) : null };
  }
}

// Raster über alle Linienabschnitte: Zelle → [Linie, Stelle der Koordinate …]
function lineGrid(l) {
  const C = 8, G = new Map(), cum = [], key = (a, b) => (a + 512) * 4096 + b + 512;
  l.forEach(([p], li) => {
    const c = [0]; for (let i = 3; i < p.length; i += 3) {
      c.push(c[c.length - 1] + Math.hypot(p[i] - p[i - 3], p[i + 2] - p[i - 1])); const x0 = Math.floor(Math.min(p[i], p[i - 3]) / C), x1 = Math.floor(Math.max(p[i], p[i - 3]) / C), z0 = Math.floor(Math.min(p[i + 2], p[i - 1]) / C), z1 = Math.floor(Math.max(p[i + 2], p[i - 1]) / C);
      for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) { const k = key(a, b), q = G.get(k); if (q) q.push(li, i - 3); else G.set(k, [li, i - 3]); }
    } cum.push(c);
  });
  return { G, cum, C, key };
}
// Wo zwei Gehwege übereinander liegen (dicht benachbarte Straßen auf verschiedener Höhe), endet der untere: dort würde man im Pflaster stecken
function unbury(l, inDam) {
  const { G, C, key } = lineGrid(l), out = [];
  const under = (li, x, y, z) => { for (let a = Math.floor((x - 2.2) / C); a <= Math.floor((x + 2.2) / C); a++) for (let b = Math.floor((z - 2.2) / C); b <= Math.floor((z + 2.2) / C); b++) { const q = G.get(key(a, b)); if (q) for (let i = 0; i < q.length; i += 2) { const j = q[i]; if (j === li) continue; const P = l[j][0], v = q[i + 1], ax = P[v], az = P[v + 2], dx = P[v + 3] - ax, dz = P[v + 5] - az, l2 = dx * dx + dz * dz, t = l2 ? ((x - ax) * dx + (z - az) * dz) / l2 : 0; if (t < 0 || t > 1) continue; const h = P[v + 1] + (P[v + 4] - P[v + 1]) * t - y; if (h < 0.1 || h > 1.4) continue; const w = Math.min(2.2, l[j][1] / 2 + 0.35), ex = ax + dx * t - x, ez = az + dz * t - z; if (ex * ex + ez * ez < w * w) return true; } } return false; };
  l.forEach((q, li) => {
    const [p, w, g] = q; let cur = null, cut = false; const parts = [];
    for (let i = 0; i + 3 < p.length; i += 3) { let bad = false; for (const t of [0.05, 0.5, 0.95]) { const x = p[i] + (p[i + 3] - p[i]) * t, y = p[i + 1] + (p[i + 4] - p[i + 1]) * t, z = p[i + 2] + (p[i + 5] - p[i + 2]) * t; if (!bad && (under(li, x, y, z) || (inDam && inDam(x, y, z)))) bad = true; } if (bad) { cut = true; cur = null; continue; } if (!cur) parts.push(cur = [p[i], p[i + 1], p[i + 2]]); cur.push(p[i + 3], p[i + 4], p[i + 5]); }
    if (!cut) out.push(q); else for (const c of parts) out.push([c, w, g]);
  });
  return out;
}
// Übergänge zwischen den Gehlinien: je Linienende die nächsten anderen Linien, wenn dazwischen keine Fahrbahn liegt.
// Ergebnis: je Übergang [Linie, Ende (0 Anfang, 1 Ende), Ziellinie, Meter auf der Ziellinie]
export function linkWalks(l, wide) {
  const R = 3.4, out = [], { G, cum, C, key } = lineGrid(l);
  const crosses = (x0, z0, x1, z1, y) => { let hit = false; const d = Math.hypot(x1 - x0, z1 - z0); if (!wide || d < 0.5) return false; for (let q = 0.3; q < d && !hit; q += 0.4) wide.each(x0 + (x1 - x0) * q / d, z0 + (z1 - z0) * q / d, (e, i, u, ds, h) => { if (e.prof.rank > 1 && !(e.props && e.props.service === 'driveway') && ds < e.prof.width / 2 - 0.05 && Math.abs(h - y) < 2.4) hit = true; }); return hit; };
  l.forEach(([p], li) => {
    for (const e of [0, 1]) {
      const o = e ? p.length - 3 : 0, x = p[o], y = p[o + 1], z = p[o + 2], best = new Map();
      for (let a = Math.floor((x - R) / C); a <= Math.floor((x + R) / C); a++) for (let b = Math.floor((z - R) / C); b <= Math.floor((z + R) / C); b++) {
        const q = G.get(key(a, b)); if (!q) continue;
        for (let i = 0; i < q.length; i += 2) {
          const j = q[i], v = q[i + 1], P = l[j][0], ax = P[v], az = P[v + 2], dx = P[v + 3] - ax, dz = P[v + 5] - az, l2 = dx * dx + dz * dz, t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0, qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(qx - x, qz - z); if (d > R) continue;
          const s = cum[j][v / 3] + Math.sqrt(l2) * t, L = cum[j][cum[j].length - 1]; if (j === li && (L < 9 || (e ? s > 1 : s < L - 1))) continue;   // auf derselben Linie zählt nur der Ringschluss
          if (Math.abs(P[v + 1] + (P[v + 4] - P[v + 1]) * t - y) > 0.8) continue; const m = best.get(j); if (!m || d < m[0]) best.set(j, [d, s, qx, qz]);
        }
      }
      const c = [...best].sort((a, b) => a[1][0] - b[1][0]); let n = 0;
      for (const [j, [d, s, qx, qz]] of c) { if (n >= 4) break; if (crosses(x, z, qx, qz, y)) continue; out.push(li, e, j, s); n++; }
    }
  });
  return new Float32Array(out);
}

// Höhe der Vorplätze (Pflaster zwischen Gehweg und Hauswand), damit Fußwege und Gehlinien darüber statt darunter liegen
export class Front {
  constructor() { this.g = new Map(); }
  add(q) { const x0 = Math.min(q[0], q[3], q[6], q[9]), x1 = Math.max(q[0], q[3], q[6], q[9]), z0 = Math.min(q[2], q[5], q[8], q[11]), z1 = Math.max(q[2], q[5], q[8], q[11]); for (let a = Math.floor(x0 / 10); a <= Math.floor(x1 / 10); a++) for (let b = Math.floor(z0 / 10); b <= Math.floor(z1 / 10); b++) { const k = a * 65536 + b, l = this.g.get(k); if (l) l.push(q); else this.g.set(k, [q]); } }
  at(x, z) {
    const l = this.g.get(Math.floor(x / 10) * 65536 + Math.floor(z / 10)); if (!l) return null; let best = null;
    for (const q of l) for (const [i, j, k] of [[0, 3, 6], [0, 6, 9]]) { const ax = q[i], az = q[i + 2], ux = q[j] - ax, uz = q[j + 2] - az, vx = q[k] - ax, vz = q[k + 2] - az, d = ux * vz - vx * uz; if (Math.abs(d) < 1e-9) continue; const px = x - ax, pz = z - az, u = (px * vz - vx * pz) / d, v = (ux * pz - px * uz) / d; if (u < 0 || v < 0 || u + v > 1) continue; const y = q[i + 1] + (q[j + 1] - q[i + 1]) * u + (q[k + 1] - q[i + 1]) * v; if (best === null || y > best) best = y; }
    return best;
  }
}

// Band zwischen zwei Schnitten: a, b = [links, rechts]; Oberseite bzw. bei Wänden die Seite, von der aus „links“ unten liegt
const band = (mb, a, b) => mb.i.push(a[0], a[1], b[0], a[1], b[1], b[0]);

// Stützstellen einer Achse mit Zwischenpunkten (höchstens step Meter); extra: zusätzliche Entfernungen
export function stations(G, V, step, extra) {
  const out = [], n = G.x.length, c = G.cum; let q = 0;
  const ex = extra ? extra.slice().sort((a, b) => a - b) : [];
  for (let i = 0; i < n; i++) {
    out.push({ d: c[i], x: G.x[i], z: G.z[i], h: G.h[i], rx: V.rx[i], rz: V.rz[i], sc: V.sc[i] });
    if (i === n - 1) break;
    const l = c[i + 1] - c[i], k = Math.floor(l / step), ds = [];
    for (let j = 1; j <= k; j++) ds.push(c[i] + l * j / (k + 1));
    while (q < ex.length && ex[q] < c[i] + 0.3) q++;
    while (q < ex.length && ex[q] < c[i + 1] - 0.3) ds.push(ex[q++]);
    if (!ds.length) continue;
    ds.sort((a, b) => a - b);
    const tx = (G.x[i + 1] - G.x[i]) / l, tz = (G.z[i + 1] - G.z[i]) / l; let last = c[i];
    for (const d of ds) { if (d - last < 0.25) continue; last = d; const t = (d - c[i]) / l; out.push({ d, x: G.x[i] + (G.x[i + 1] - G.x[i]) * t, z: G.z[i] + (G.z[i + 1] - G.z[i]) * t, h: G.h[i] + (G.h[i + 1] - G.h[i]) * t, rx: -tz, rz: tx, sc: 1 }); }
  }
  return out;
}

// Streifen links und rechts einer Straßenkante. G: Achse der gezeichneten Fahrbahn (Höhe der Oberfläche), V: Rechts-Vektoren
// c: { occ (RoadIndex), wide (RoadIndex mit weitem Umkreis), plots, lht, walks, trees, lamps, parked, hAt, paved (Vierecke), borders (Grundstücksgrenzen) }
export function buildSides(mb, e, G, V, c) {
  const sp = e.walk, p = e.prof, n = G.x.length, L = G.cum[n - 1], hw = p.width / 2;
  const seed = Math.round(G.x[0] * 3) * 31 + Math.round(G.z[0] * 3) * 17, H = (a, b = 0) => hash32(seed + a, b, 41);
  e.wEnd = [[0, 0], [0, 0]];   // Gehwegbreite am Anfang und Ende, je links und rechts (für die Ecken der Kreuzungen)
  e.sw = null; e.swk = null; e.bays = null;  // für die Fahrphysik: erhöhter Streifen je Seite (größte Breite und Verlauf), Parkbuchten [Seite, von, bis …]
  if (n < 2 || L < 1) return;
  // Kreisverkehr: Einbahnring mit gleichbleibender Krümmung – innen liegt die Insel
  let ring = 0;
  if (p.oneway && L > 5 && L < 260) {
    let a = 0; for (let i = 1; i < n - 1; i++) { const ax = G.x[i] - G.x[i - 1], az = G.z[i] - G.z[i - 1], bx = G.x[i + 1] - G.x[i], bz = G.z[i + 1] - G.z[i]; a += Math.atan2(ax * bz - az * bx, ax * bx + az * bz); }
    if (Math.abs(a) > 0.5 && Math.abs(a) / L > 1 / 36) ring = Math.sign(a);
  }
  if (!sp && !p.oneway) return;
  if (!sp && !ring && (p.rank < 5 || p.rank > 8)) return;
  const blocked = (x, z) => { const b = c.plots.at(x, z); return b && b.minH < 2.6; };
  const dirAt = (q) => (p.oneway ? [q.rz * p.oneway, -q.rx * p.oneway] : null);
  // Einschnitt einer gleichlaufenden Straße: Der Gehweg endet vor dessen Stützmauer, die hinter dem unteren Gehweg steht (quer verlaufende
  // Unterführungen überspannt er)
  const cutting = (x, z, y, q) => {
    if (!c.sunk) return false; let hit = false; c.sunk.each(x, z, (r, i, u, d, h) => {
      if (hit || r === e || !(r.tro[i] || r.tro[i + 1]) || h > y - 1 || d > r.prof.width / 2 + 6) return; const dx = r.x[i + 1] - r.x[i], dz = r.z[i + 1] - r.z[i], l = Math.hypot(dx, dz); if (Math.abs(dx * q.rz - dz * q.rx) <= 0.6 * l) return;
      const k = dx * (z - r.z[i]) - dz * (x - r.x[i]) > 0 ? 1 : 0, a = r.cum0[i] + l * u; if (d < r.prof.width / 2 + extraAt(r, k ? 1 : -1, a) + Math.max(1, rimOf(walkAt(r, k, a, a, a)) + 0.2)) hit = true;
    }); return hit;
  };

  for (const s of [-1, 1]) {
    const P = (q, o) => [q.x + q.rx * o * q.sc * s, q.z + q.rz * o * q.sc * s];
    // Mittelstreifen bis zur Hälfte (g: Abstand der Gegenfahrbahn), aber nicht über eine Rampe oder Fahrbahn dazwischen
    const median = (q, g) => {
      const w = Math.min(g / 2 + 0.26, 6.5); for (let o = 0.7; o <= w; o += 0.6) { const [x, z] = P(q, hw + o); if (c.occ.occupied(x, z, q.h, e, null, 2.4, 0.1) || cutting(x, z, q.h, q)) return Math.max(0, o - 0.62); }
      return w;
    };
    // Parkstreifen: freie Abschnitte suchen
    const runs = [];
    if (sp && sp.park && L > 32 && !ring && (e.urb > 0.74 ? H(s + 3) < 0.9 : H(s + 3) < 0.5)) {
      let a = -1; const pt = {};
      for (let d = 9; ; d += 3) {
        const end = d > L - 9; let ok = false;
        if (!end) {
          at(G, d, pt); const back = P(pt, hw + PARK_W + 0.7);
          ok = !c.occ.occupied(...P(pt, hw + 1), pt.h, e, null) && !c.occ.occupied(...back, pt.h, e, null, 2.4) && !cutting(...back, pt.h, pt) && !(c.rail && (c.rail(...P(pt, hw + PARK_W * 0.55), pt.h) || c.rail(...back, pt.h))) &&
            !blocked(...P(pt, hw + 1.2)) && !blocked(...P(pt, hw + 2.6)) && !blocked(...P(pt, hw + PARK_W + 1.7));
        }
        if (ok && a < 0) a = d;
        if (!ok && a >= 0) { if (d - 3 - a >= 13) runs.push([a, d - 3]); a = -1; }
        if (end) break;
      }
    }
    // Einmündungen, Zufahrten und Hausecken zwischen den Stützstellen genau treffen: Übergänge frei/belegt suchen
    const extra = runs.flatMap(([a, b]) => [a, a + 1.3, b - 1.3, b]), pt0 = {}, reach = sp ? sp.tw * 0.75 : 1;
    const state = (d) => {
      at(G, d, pt0); const dir = dirAt(pt0), g = dir && !ring ? twinGap(c.wide, e, ...P(pt0, hw + 0.5), pt0, dir, s) : 0;
      if (g > 0.3 && !c.occ.occupied(...P(pt0, hw + 0.5), pt0.h, e, dir, 2.4)) { const w = median(pt0, g); if (w < Math.min(g / 2 + 0.26, 6.5)) return 3 + Math.round(w / 0.6); }   // Rampe im Mittelstreifen
      return c.occ.occupied(...P(pt0, hw + 0.5), pt0.h, e, dir, 2.4) || c.occ.occupied(...P(pt0, hw + reach), pt0.h, e, dir, 2.4) ? 2 : sp && (blocked(...P(pt0, hw + reach)) || cutting(...P(pt0, hw + reach), pt0.h, pt0)) ? 1 : 0;
    };
    for (let d = 0, was = state(0); d < L - 0.01;) {
      const d1 = Math.min(L, d + 2.2), now = state(d1);
      if (now !== was) { let a = d, b = d1; for (let q = 0; q < 4; q++) { const w = (a + b) / 2; if (state(w) === was) a = w; else b = w; } extra.push(Math.max(0.3, a - 0.15), Math.min(L - 0.3, b + 0.15)); }
      was = now; d = d1;
    }
    const D = stations(G, V, 11, extra), m = D.length;
    const K = new Float64Array(m), W = new Float64Array(m), T = new Uint8Array(m);
    const bay = (d) => { for (const [a, b] of runs) if (d > a + 1.2 && d < b - 1.2) return true; return false; };
    for (let i = 0; i < m; i++) {
      const q = D[i], dir = dirAt(q); K[i] = hw + (runs.length && bay(q.d) ? PARK_W : 0);
      const [x, z] = P(q, hw + 0.5);
      if (c.occ.occupied(x, z, q.h, e, dir, 2.4)) continue;
      if (ring === s) { T[i] = 2; W[i] = hw + 1.1; continue; }
      if (p.oneway) {   // Gegenfahrbahn nebenan: Mittelstreifen bis zur Hälfte
        const g = twinGap(c.wide, e, x, z, q, dir, s);
        if (g > 0.3) { const w = median(q, g); if (w > 0.4) { T[i] = 2; W[i] = hw + w; } continue; }
        if (g < 0) continue;
      }
      if (!sp) continue;
      let w = sp.tw;
      for (let o = 0.7; o <= w + 0.5; o += 0.6) if (blocked(...P(q, K[i] + o)) || cutting(...P(q, K[i] + o), q.h, q)) { w = o - 0.55; break; }
      for (let t = 0; t < 2 && w > 0.9; t++) if (c.occ.occupied(...P(q, K[i] + w), q.h, e, null, 2.4, 0.25)) w = t ? 0 : w * 0.55;
      if (w < 0.9) continue;
      T[i] = 1; W[i] = K[i] + w;
    }
    // Splitter weglassen: Mittelstreifen unter 6 m und schmale Gehwegreste unter 4 m (Zwickel zwischen zwei Fahrbahnen)
    for (let i = 0; i < m;) {
      let j = i, w = 0; while (j + 1 < m && T[j + 1] === T[i]) j++; for (let q = i; q <= j; q++) w = Math.max(w, W[q] - K[q]);
      if (T[i] && ring !== s && (i || e.jA) && (j < m - 1 || e.jB) && D[j].d - D[i].d < (T[i] === 2 ? 6 : w < sp.tw * 0.72 ? 4 : 0)) T.fill(0, i, j + 1);
      i = j + 1;
    }
    const lr = s > 0 ? 1 : 0;
    const cov = sp && e.urb > 0.58 ? frontage(mb, G, D, W, T, s, c, e, blocked, cutting) : [];
    if (sp && c.rim) rims(G, D, W, T, s, cov, c.rim);
    if (sp && e.urb <= 0.74) border(D, W, T, s, c, e);
    for (let i = 0; i < m; i++) if (T[i]) (e.sw || (e.sw = [0, 0]))[lr] = Math.max(e.sw[lr], W[i] - hw);
    if (e.sw && e.sw[lr]) (e.swk || (e.swk = [null, null]))[lr] = widths(D, T, W, hw, G.off);
    for (const [a, b] of runs) (e.bays || (e.bays = [])).push(s, a + G.off, b + G.off);
    if (T[0] === 1) e.wEnd[0][lr] = W[0] - K[0];
    if (T[m - 1] === 1) e.wEnd[1][lr] = W[m - 1] - K[m - 1];

    // Geometrie: Schnitte, die auf gerader Strecke zwischen zwei anderen liegen, entfallen
    const keep = thin(D, T, K, W, m);
    const sect = (i, g0) => {
      const q = D[i], y = q.h, yt = y + KERB, t = T[i], k0 = K[i], k1 = k0 + KERB_W, w = W[i], bw = t === 1 && sp.bike && w - k0 > sp.bike + 1.2 ? sp.bike : 0, nx = q.rx * s, nz = q.rz * s, r = { t, q, k0, w, y, f: [] };
      const v = (o, yy, ax, ay, az, u, col) => mb.v(q.x + nx * q.sc * o, yy, q.z + nz * q.sc * o, ax, ay, az, u, q.d, col[0], col[1], col[2]);
      const flat = (o0, o1, mat, col) => { mb.mat = mat; const a = v(o0, yt, 0, 1, 0, o0 - k0, col), b = v(o1, yt, 0, 1, 0, o1 - k0, col); r.f.push(s > 0 ? [a, b] : [b, a]); };
      mb.mat = M.CONCRETE; { const a = v(k0, y - 0.12, -nx, 0, -nz, 0, C.kerb), b = v(k0, yt, -nx, 0, -nz, 0.25, C.kerb); r.f.push(s > 0 ? [a, b] : [b, a]); }
      flat(k0, k1, M.CONCRETE, C.kerb);
      if (t === 1) {
        if (sp.bike) flat(k1, k1 + bw, M.PAVERS, C.bike);
        flat(k1 + bw, w, sp.mat, sp.col);
        mb.mat = M.CONCRETE; const a = v(w, yt, nx, 0, nz, 0, C.kerb), b = v(w, y - 0.7, nx, 0, nz, 0.8, C.kerb); r.f.push(s > 0 ? [a, b] : [b, a]);
        r.c = (k1 + bw + w) / 2; r.cw = w - k1 - bw;
      } else { const green = g0 !== undefined ? g0 : w - k0 > 1.5 && ring !== s; flat(k1, Math.max(w, k1 + 0.02), green ? M.GRASS : M.PAVERS, green ? C.grass : C.slab[1]); r.g = green; }
      return r;
    };
    // Stirnfläche am Ende eines Streifens (dir: +1 Ende, −1 Anfang)
    const cap = (r, dir) => {
      const q = r.q, tx = q.rz * dir, tz = -q.rx * dir, nx = q.rx * s * q.sc, nz = q.rz * s * q.sc; mb.mat = M.CONCRETE;
      const v = (o, y) => mb.v(q.x + nx * o, y, q.z + nz * o, tx, 0, tz, o, y - r.y, C.kerb[0], C.kerb[1], C.kerb[2]);
      const a = v(r.k0, r.y - 0.4), b = v(r.w, r.y - 0.4), cc = v(r.w, r.y + KERB), d = v(r.k0, r.y + KERB);
      if (s * dir > 0) mb.i.push(a, cc, b, a, d, cc); else mb.i.push(a, b, cc, a, cc, d);
    };
    let prev = null, line = null, lw = 9, grate = 11 + H(880, s) * 9;
    // Rinnstein vor dem Bordstein und alle 28 m ein Ablauf (Alphawert: Muster in world/surfaces.js, patchMarks)
    const gutter = (A, B) => {
      const mk = c.marks; if (!mk || !c.fine || p.rank < 4) return; const w = (q, k, o, y) => mk.v(q.x + q.rx * s * q.sc * (k - o), y + 0.021, q.z + q.rz * s * q.sc * (k - o), 0, 1, 0, 0, 0, ...C.kerb); mk.mat = 250;
      const i = w(A.q, A.k0, 0.17, A.y); w(A.q, A.k0, 0, A.y); w(B.q, B.k0, 0, B.y); w(B.q, B.k0, 0.17, B.y); mk.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
      const l = B.q.d - A.q.d; for (; grate < B.q.d; grate += 28) { const t = (grate - A.q.d) / l, g = 0.24 / l; if (t - g < 0 || t + g > 1) continue; mk.mat = 251; const e = [[t - g, 0.36], [t - g, 0.01], [t + g, 0.01], [t + g, 0.36]].map(([u, o]) => { const a = w({ x: A.q.x + (B.q.x - A.q.x) * u, z: A.q.z + (B.q.z - A.q.z) * u, rx: A.q.rx, rz: A.q.rz, sc: A.q.sc }, A.k0 + (B.k0 - A.k0) * u, o, A.y + (B.y - A.y) * u + 0.009); return a; }); mk.i.push(e[0], e[1], e[2], e[0], e[2], e[3]); }
      mk.mat = 0;
    };
    const flush = () => { if (line) c.walks.add(line, lw, e.urb * (p.rank >= 5 ? 1.5 : 1)); line = null; lw = 9; };
    for (let i = 0; i < m; i++) {
      const t = T[i];
      if (t && !keep[i]) continue;
      if (!t || (prev && prev.t !== t)) { if (prev) cap(prev, 1); prev = null; flush(); }
      if (!t || (!prev && (i === m - 1 || T[i + 1] !== t))) continue;
      const r = sect(i);
      if (prev) { const u = t === 2 && prev.g !== r.g ? sect(i, prev.g) : r; if (prev.f.length === u.f.length) for (let j = 0; j < u.f.length; j++) band(mb, prev.f[j], u.f[j]); gutter(prev, r); }   // Rasen ↔ Pflaster: scharfe Kante statt Mischfläche
      else if (i > 0) cap(r, -1);
      if (t === 1 && r.cw > 0.85) { const [x, z] = P(D[i], r.c); (line || (line = [])).push(x, r.y + KERB, z); lw = Math.min(lw, r.cw); } else flush();
      prev = r;
    }
    flush();

    // Parkbuchten: Pflaster auf Fahrbahnhöhe, Autos in Fahrtrichtung
    for (const [a, b] of runs) {
      mb.mat = M.PAVERS; let pr = null;
      for (let i = 0; i < m; i++) {
        const q = D[i]; if (q.d < a - 0.01 || q.d > b + 0.01) continue;
        const o1 = Math.max(K[i], hw + 0.02) + 0.02, v = (o) => mb.v(q.x + q.rx * s * q.sc * o, q.h - 0.012, q.z + q.rz * s * q.sc * o, 0, 1, 0, o, q.d, ...C.bay), i0 = v(hw - 0.1), i1 = v(o1), r = s > 0 ? [i0, i1] : [i1, i0];
        if (pr) band(mb, pr, r); pr = r;
      }
      const dir = p.oneway || (c.lht ? -s : s), pt = {}; let px = 1e9, pz = 0;
      for (let d = a + 4.4, j = 0; d < b - 4; d += 5.9, j++) {
        if (H(j + 200, s) > 0.4 + e.urb * 0.45) continue;
        at(G, d, pt); const [x, z] = P(pt, hw + PARK_W / 2 + 0.05 + (H(j + 300, s) - 0.5) * 0.16), tx = pt.rz * dir, tz = -pt.rx * dir; if (Math.hypot(x - px, z - pz) < 5.4) continue; px = x; pz = z;   // an der Innenseite einer Kurve rücken sie zu dicht zusammen
        c.parked.push(x, pt.h - 0.01, z, Math.atan2(-tx, -tz) + (H(j + 400, s) - 0.5) * 0.05, H(j + 500, s));
      }
    }

    // Bäume am Bordstein (Baumscheibe im Pflaster) und im breiten Mittelstreifen, Laternen
    const seek = (d) => { let i = 0; while (i < m - 2 && D[i + 1].d < d) i++; return i; };
    if ((sp && sp.tree) || p.oneway) {
      const pt = {};
      for (let d = 8 + H(20, s) * 8, j = 0; d < L - 7; d += 11 + H(30 + j, s) * 6, j++) {
        const i = seek(d), t = T[i]; if (!t || T[i + 1] !== t) continue;
        at(G, d, pt);
        if (t === 1 && sp && sp.tree) {
          if (Math.min(W[i] - K[i], W[i + 1] - K[i + 1]) < 2.15 || H(60 + j, s) > 0.72 || K[i] !== K[i + 1]) continue;
          const o = K[i] + 0.95 + (sp.bike ? sp.bike : 0), [x, z] = P(pt, o);
          if (W[i] - o < 1) continue;
          pit(mb, x, pt.h + KERB + 0.012, z, pt, (at(G, d + 0.7, {}).h - at(G, d - 0.7, {}).h) / 1.4); c.trees.push(x, pt.h, z, 0.55 + H(90 + j, s) * 0.35, 0);
        } else if (t === 2 && !ring && e.urb > 0.45 && Math.min(W[i], W[i + 1]) - hw > 2.1 && (pt.rx > 0 || (pt.rx === 0 && pt.rz > 0))) { const [x, z] = P(pt, W[i]); c.trees.push(x, pt.h, z, 0.6 + H(90 + j, s) * 0.35, 0); }
      }
    }
    if (sp && p.rank <= 8) {
      const main = p.rank >= 6 || p.width > 9;
      if (main || s === (c.lht ? -1 : 1)) {
        const pt = {};
        for (let d = (main && s < 0 ? 24 : 4) + H(70) * 12; d < L - 2; d += main ? 48 : 36) {
          const i = seek(d); at(G, d, pt); if (T[i] === 2 || c.lamps.length >= 9600) continue;
          const o = (T[i] === 1 ? K[i] + 0.42 : hw + 1), [x, z] = P(pt, o);
          if (T[i] !== 1 && c.occ.occupied(x, z, pt.h, e, dirAt(pt))) continue;
          c.lamps.push(x, pt.h + (T[i] === 1 ? KERB : 0), z, Math.atan2(-pt.rx * s, -pt.rz * s));
        }
      }
    }
  }
}

// Dichte Stadt: Pflaster vom Gehweg bis an die Hauswand (bis 8,5 m)
function frontage(mb, G, D, W, T, s, c, e, blocked, cutting) {
  const L = G.cum[G.cum.length - 1], q = {}, R = [], cov = []; let i = 0;
  // Neben einer Parkgasse liegen Stellplätze statt des Vorplatzes, sofern kein Haus dazwischensteht
  const bays = (x, z) => {
    let hit = false; c.aisles.each(x, z, (a, i, u, d) => { if (hit || d > 7.9) return; const ax = a.x[i] + (a.x[i + 1] - a.x[i]) * u, az = a.z[i] + (a.z[i + 1] - a.z[i]) * u; for (const t of [0.25, 0.5, 0.75]) if (blocked(x + (ax - x) * t, z + (az - z) * t)) return; hit = true; });
    return hit;
  };
  const probe = (d) => {
    while (i > 0 && D[i].d > d) i--;
    while (i < D.length - 2 && D[i + 1].d < d) i++;
    if (T[i] !== 1 || T[i + 1] !== 1) return null;
    const t = Math.max(0, Math.min(1, (d - D[i].d) / (D[i + 1].d - D[i].d || 1))), w = W[i] + (W[i + 1] - W[i]) * t; at(G, d, q);
    const px = (o) => q.x + q.rx * o * s, pz = (o) => q.z + q.rz * o * s;
    for (let o = w + 0.2; o < w + (e.urb > 0.7 ? 12.5 : 8.6); o += 0.65) {
      if (blocked(px(o), pz(o))) {
        let a = Math.max(w, o - 0.65), b = o; for (let k = 0; k < 3; k++) { const m = (a + b) / 2; if (blocked(px(m), pz(m))) b = m; else a = m; }
        const f = b + 0.12, x1 = px(f), z1 = pz(f), yt = q.h + KERB;
        return { d, w, f, x0: px(w - 0.02), z0: pz(w - 0.02), x1, z1, y0: yt, y1: Math.min(yt + 0.6, Math.max(yt - 0.012 * (f - w), c.hAt(x1, z1) + 0.05)) };
      }
      if (c.occ.occupied(px(o), pz(o), q.h, e, null, 2.4, 0.3) || cutting(px(o), pz(o), q.h, q) || (c.aisles && bays(px(o), pz(o)))) return null;
    }
    return null;
  };
  const near = (a, b) => (!a && !b) || (a && b && Math.abs(a.f - b.f) < 0.7);
  // Knicke der Gehwegkante (Parkbucht, Engstelle) genau treffen, sonst bleibt dort ein Schlitz
  const kinks = []; for (let j = 1; j < D.length - 1; j++) if (Math.abs(W[j] - W[j - 1]) + Math.abs(W[j + 1] - W[j]) > 0.03) kinks.push(D[j].d);
  let a = probe(0.05), kn = 0; R.push(a);
  for (let d = 0.05; d < L - 0.06;) {
    while (kn < kinks.length && kinks[kn] < d + 0.12) kn++;
    const d1 = Math.min(L - 0.05, d + 2.8, kn < kinks.length ? kinks[kn] : Infinity), b = probe(d1);
    if (!near(a, b)) {   // Hausecke: Sprung genau suchen
      let lo = a, hi = b, x = d, y = d1; for (let k = 0; k < 4; k++) { const m = (x + y) / 2, p = probe(m); if (near(lo, p)) { lo = p; x = m; } else { hi = p; y = m; } }
      R.push(lo, hi);
    }
    R.push(b); a = b; d = d1;
  }
  mb.mat = M.PAVERS; const col = e.urb > 0.72 ? [0.6, 0.59, 0.57] : [0.62, 0.58, 0.54];
  const put = (r) => [mb.v(r.x0, r.y0, r.z0, 0, 1, 0, r.w, r.d, ...col), mb.v(r.x1, r.y1, r.z1, 0, 1, 0, r.f, r.d, ...col)];
  for (let j = 0; j < R.length;) {
    if (!R[j]) { j++; continue; }
    let k = j; while (k + 1 < R.length && R[k + 1]) k++;
    if (k > j && R[k].d - R[j].d > 0.8) {
      let p = R[j], v0 = put(p); cov.push([R[j].d, R[k].d]);
      for (let m = j + 1; m <= k; m++) {
        const r = R[m], n = R[m + 1]; if (r.d - p.d < 0.02 && Math.abs(r.f - p.f) < 0.05) continue;
        if (m < k && n) { const t = (r.d - p.d) / (n.d - p.d || 1); if (n.d - p.d < 14 && Math.abs(p.f + (n.f - p.f) * t - r.f) < 0.1 && Math.abs(p.y1 + (n.y1 - p.y1) * t - r.y1) < 0.03 && Math.abs(p.x0 + (n.x0 - p.x0) * t - r.x0) + Math.abs(p.z0 + (n.z0 - p.z0) * t - r.z0) < 0.08) continue; }
        const v1 = put(r); c.paved.push([p.x0, p.z0, p.x1, p.z1, r.x1, r.z1, r.x0, r.z0]);
        const add = (Q) => { c.front.add(Q); if (c.quads) c.quads.push(...Q); };   // auch für die Fahrphysik
        // Steigt das Gelände bis zur Hauswand, steigt das Pflaster mit, sonst ragte der Boden hindurch
        const L = c.drape.pieces([[p.x0, p.z0, p.w, p.d, p.y0], [p.x1, p.z1, p.f, p.d, p.y1], [r.x1, r.z1, r.f, r.d, r.y1], [r.x0, r.z0, r.w, r.d, r.y0]]);
        if (L && L.some(q => q.some(v => v[2] > v[5] - 0.02))) for (const q of L) {
          const Y = q.map(v => Math.max(v[5], v[2] + 0.05)), V = q.map((v, j) => mb.v(v[0], Y[j], v[1], 0, 1, 0, v[3], v[4], ...col));
          for (let j = 1; j + 1 < q.length; j++) { mb.i.push(V[0], V[j], V[j + 1]); add([q[0][0], Y[0], q[0][1], q[j][0], Y[j], q[j][1], q[j + 1][0], Y[j + 1], q[j + 1][1], q[j + 1][0], Y[j + 1], q[j + 1][1]]); }
        } else { if (s > 0) mb.i.push(v0[0], v0[1], v1[0], v0[1], v1[1], v1[0]); else mb.i.push(v0[1], v0[0], v1[1], v0[0], v1[0], v1[1]); add([p.x0, p.y0, p.z0, p.x1, p.y1, p.z1, r.x1, r.y1, r.z1, r.x0, r.y0, r.z0]); }
        p = r; v0 = v1;
      }
    }
    j = k + 1;
  }
  return cov;
}

// Breite des erhöhten Streifens entlang der Kante als Knickpunkte [Entfernung, Breite, …]; 0 = dort liegt keiner
function widths(D, T, W, hw, off) {
  const R = [], m = D.length, add = (d, w) => {
    const n = R.length; if (n >= 4 && Math.abs(R[n - 3] + (w - R[n - 3]) * (R[n - 2] - R[n - 4]) / (d + off - R[n - 4] || 1) - R[n - 1]) < 0.03) { R[n - 2] = d + off; R[n - 1] = w; } else R.push(d + off, w);
  };
  for (let i = 0; i < m; i++) {
    const t = T[i]; if (i && T[i - 1] !== t) { add(D[i - 1].d + 0.01, 0); add(D[i].d - 0.01, 0); }
    add(D[i].d, t && ((i && T[i - 1] === t) || (i < m - 1 && T[i + 1] === t)) ? W[i] - hw : 0);
  }
  return new Float32Array(R);
}

// Außenkante des Gehwegs, wo kein Pflaster bis zur Hauswand liegt (cov: gepflasterte Bereiche): dort schließt das Gelände bündig an (verge.js)
function rims(G, D, W, T, s, cov, rim) {
  let run = []; const q = {}, end = () => { if (run.length > 1) rim(run); run = []; };
  const add = (p, w) => run.push({ x: p.x + p.rx * w * p.sc * s, y: p.h + KERB, z: p.z + p.rz * w * p.sc * s, nx: p.rx * s, nz: p.rz * s });
  for (let i = 0; i < D.length; i++) {
    const p = D[i], n = D[i + 1]; if (T[i] !== 1) { end(); continue; }
    if (cov.some(([a, b]) => p.d > a - 0.03 && p.d < b + 0.03)) end(); else add(p, W[i]);
    if (!n || T[i + 1] !== 1) continue; const w = (d) => W[i] + (W[i + 1] - W[i]) * (d - p.d) / (n.d - p.d || 1);
    for (const [a, b] of cov) { if (a > p.d + 0.03 && a < n.d) { add(at(G, a, q), w(a)); end(); } if (b > p.d && b < n.d - 0.03) { end(); add(at(G, b, q), w(b)); } }
  }
  end();
}

// Außenkante des Gehwegs als Linienzug (dort beginnen die Vorgärten: Hecken und Zäune, siehe yards.js)
function border(D, W, T, s, c, e) {
  let run = null; const end = () => { if (run && run.length >= 8) c.borders.push({ p: run, s, urb: e.urb }); run = null; };
  for (let i = 0; i < D.length; i++) {
    if (T[i] !== 1) { end(); continue; }
    const q = D[i], o = (W[i] + 0.3) * q.sc * s; (run || (run = [])).push(q.x + q.rx * o, q.h + KERB, q.z + q.rz * o, q.d);
  }
  end();
}

function pit(mb, x, y, z, q, sl = 0) {   // Baumscheibe, mit dem Gefälle sl des Gehwegs
  mb.mat = M.SOIL; const w = 0.68, a = [];
  for (const [i, j] of [[-w, -w], [w, -w], [-w, w], [w, w]]) a.push(mb.v(x + q.rx * i + q.rz * j, y + j * sl, z + q.rz * i - q.rx * j, 0, 1, 0, i, j, ...C.soil));
  mb.i.push(a[0], a[1], a[2], a[1], a[3], a[2]);
}

// Punkt der Achse bei Entfernung d
export function at(G, d, o) {
  const c = G.cum, n = c.length; let i = o.i || 0; if (i > n - 2 || c[i] > d) i = 0;
  while (i < n - 2 && c[i + 1] < d) i++;
  const l = c[i + 1] - c[i] || 1, t = Math.max(0, Math.min(1, (d - c[i]) / l)), tx = (G.x[i + 1] - G.x[i]) / l, tz = (G.z[i + 1] - G.z[i]) / l;
  o.i = i; o.d = d; o.x = G.x[i] + (G.x[i + 1] - G.x[i]) * t; o.z = G.z[i] + (G.z[i + 1] - G.z[i]) * t; o.h = G.h[i] + (G.h[i + 1] - G.h[i]) * t; o.rx = -tz; o.rz = tx; o.sc = 1;
  return o;
}

// Welche Schnitte eines Gehwegs nötig sind: weggelassen wird, was höchstens 1,5 cm seitlich und 3 cm in der Höhe von der Geraden abweicht
function thin(D, T, K, W, m) {
  const keep = new Uint8Array(m).fill(1); let a = 0;
  for (let i = 1; i < m - 1; i++) {
    if (!T[i] || T[i] !== T[i - 1] || T[i] !== T[i + 1] || D[i + 1].d - D[a].d > 45) { a = i; continue; }
    const p = D[a], q = D[i + 1], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1; let ok = true;
    for (let j = a + 1; j <= i && ok; j++) {
      const o = D[j], t = ((o.x - p.x) * dx + (o.z - p.z) * dz) / (l * l), f = (v) => v[a] + (v[i + 1] - v[a]) * t;
      ok = Math.abs((o.x - p.x) * dz - (o.z - p.z) * dx) / l < 0.015 && Math.abs(p.h + (q.h - p.h) * t - o.h) < 0.03 && Math.abs(f(W) - W[j]) < 0.04 && Math.abs(f(K) - K[j]) < 0.02;
    }
    if (ok) keep[i] = 0; else a = i;
  }
  return keep;
}

// Abstand bis zum Rand der Gegenfahrbahn auf der Seite s (0 = keine, < 0 = überdeckt)
function twinGap(idx, e, x, z, q, dir, s) {
  let best = 0;
  idx.each(x, z, (o, i, u, d, h) => {
    const op = o.prof; if (o === e || !op.oneway || op.ramp || op.cls !== e.prof.cls || Math.abs(h - q.h) > 1.6) return;
    const g = d - op.width / 2; if (g > 12.5) return;
    const sx = o.x[i + 1] - o.x[i], sz = o.z[i + 1] - o.z[i], l = Math.hypot(sx, sz) || 1;
    if ((sx * dir[0] + sz * dir[1]) * op.oneway / l > -0.88) return;
    if (((o.x[i] + sx * u - x) * q.rx + (o.z[i] + sz * u - z) * q.rz) * s <= 0) return;
    if (!best || g < best) best = g <= 0 ? -1 : g;
  });
  return best;
}

// Gehwegecke an einer Kreuzung: P = Bordsteinlinie [x, Fahrbahnhöhe, z] von Arm a nach Arm b (außen liegt links der Laufrichtung),
// wA/wB: Gehwegbreite an beiden Enden, oA/oB: Richtung quer nach außen an den Enden
const FIT = [1, 0.75, 0.55, 0.4, 0.28];   // Breiten, die an engen Ecken nacheinander versucht werden
export function cornerWalk(mb, P, wA, wB, oA, oB, sp, walks, urb, occ, rim = null) {
  const n = P.length; let len = 0; const cum = [0];
  for (let i = 1; i < n; i++) cum.push(len += Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]));
  if (len < 0.4) return;
  let prev = null, line = [], edge = [];
  // Böschung an der Außenkante: ihre Richtung kommt von der Außenkante selbst, denn wo der Gehweg schmaler wird, läuft sie nicht parallel zum Bordstein
  const seam = () => {
    if (rim && edge.length > 1) { const N = edge.map((p, i) => { const a = edge[Math.max(0, i - 1)], b = edge[Math.min(edge.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z); return l < 0.02 ? [p.nx, p.nz] : [(b.z - a.z) / l, -(b.x - a.x) / l]; }); edge.forEach((p, i) => { [p.nx, p.nz] = N[i]; }); rim(edge); }
    edge = [];
  };
  const flush = () => { if (walks && line.length >= 6 && Math.min(wA, wB) > 1) walks.add(line, Math.min(wA, wB) - 0.2, urb); line = []; };
  const O = [];   // je Punkt: Richtung nach außen, Breite und Außenkante (X, Y, Z)
  for (let i = 0; i < n; i++) {
    let ox, oz;
    if (i === 0) [ox, oz] = oA; else if (i === n - 1) [ox, oz] = oB;
    else { const a = P[i - 1], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; ox = (b[2] - a[2]) / l; oz = -(b[0] - a[0]) / l; }
    const f = cum[i] / len, t = f * f * (3 - 2 * f), [x, y, z] = P[i];
    let w = Math.max(0.24, wA + (wB - wA) * t), tight = false;
    if (w > 0.3 && occ) {   // andere Fahrbahn dicht daneben: so breit, wie es noch passt
      const w0 = w; let q = 0; for (; q < FIT.length; q++) { w = w0 * FIT[q]; if (w > 0.3 && !occ.occupied(x + ox * w * 0.5, z + oz * w * 0.5, y, null, null, 1.2, 0) && !occ.occupied(x + ox * w * 0.95, z + oz * w * 0.95, y, null, null, 1.2, 0)) break; }
      if (q === FIT.length) { w = 0.24; tight = true; }
    }
    O.push({ ox, oz, w, tight, X: x + ox * w, Y: y + KERB, Z: z + oz * w });
  }
  // An engen Ecken liefen die Außenpunkte übereinander zurück (am Hang als steile Stufe im Pflaster), und wo nur eine der beiden Straßen einen
  // Gehweg hat, endete er schräg mit einer Betonkante. Dann reicht er bis zum Schnittpunkt der beiden Außenkanten, bei nur einem Gehweg also
  // gerade bis an die Seitenstraße: ein Fächer von diesem einen Punkt zum Bordstein
  const A = O[0], B = O[n - 1], bareA = A.w < 0.3, bareB = B.w < 0.3, bare = bareA !== bareB && Math.max(A.w, B.w) > 0.9;
  let fold = false; for (let i = 1; i < n; i++) if ((O[i].X - O[i - 1].X) * (P[i][0] - P[i - 1][0]) + (O[i].Z - O[i - 1].Z) * (P[i][2] - P[i - 1][2]) < -1e-6) fold = true;
  let apex = 0; if ((fold || bare) && n > 2 && !O.some(q => q.tight)) {
    const ax = -A.oz, az = A.ox, bx = -B.oz, bz = B.ox, dx = B.X - A.X, dz = B.Z - A.Z, det = ax * bz - az * bx, d = Math.abs(det); let s = -99, t = -99; if (d > 0.05) { s = (dx * bz - dz * bx) / det; t = (ax * dz - az * dx) / det; }
    const free = (x, z) => !occ || !occ.occupied(x, z, (A.Y + B.Y) / 2 - KERB, null, null, 1.2, -0.2), far = bare ? 5 : 12;
    let ok = s > (bareA ? -5 : -0.05) && t > (bareB ? -5 : -0.05) && s < far && t < far && (!bare || d > 0.4), X = A.X + ax * s, Z = A.Z + az * s; if (ok && bare && !(free(X, Z) && free((A.X + X) / 2, (A.Z + Z) / 2) && free((B.X + X) / 2, (B.Z + Z) / 2))) ok = false;
    if (!ok) { X = A.X + dx / 2; Z = A.Z + dz / 2; } const u = Math.hypot(X - A.X, Z - A.Z), v = Math.hypot(X - B.X, Z - B.Z), Y = A.Y + (B.Y - A.Y) * (u + v > 0.01 ? u / (u + v) : 0.5);
    if (ok || fold && free(X, Z)) { for (let i = 1; i < n - 1; i++) { O[i].X = X; O[i].Y = Y; O[i].Z = Z; } if (ok) apex = 1; }
  }
  for (let i = 0; i < n; i++) {
    const { ox, oz, w, tight, X, Y, Z } = O[i], [x, y, z] = P[i], yt = y + KERB, r = [];
    const v = (o, yy, ax, ay, az, u, col) => mb.v(x + ox * o, yy, z + oz * o, ax, ay, az, u, cum[i], col[0], col[1], col[2]), out = (yy, ax, ay, az, u, col) => mb.v(X, yy, Z, ax, ay, az, u, cum[i], col[0], col[1], col[2]);
    mb.mat = M.CONCRETE; { const a = v(0, y - 0.12, -ox, 0, -oz, 0, C.kerb), b = v(0, yt, -ox, 0, -oz, 0.25, C.kerb); r.push([b, a]); }
    { const a = v(0, yt, 0, 1, 0, 0, C.kerb), b = v(KERB_W, yt, 0, 1, 0, KERB_W, C.kerb); r.push([b, a]); }
    mb.mat = sp.mat; { const a = v(KERB_W, yt, 0, 1, 0, KERB_W, sp.col), b = out(Y, 0, 1, 0, w, sp.col); r.push([b, a]); }
    mb.mat = M.CONCRETE; { const a = out(Y, ox, 0, oz, 0, C.kerb), b = out(Y - KERB - 0.7, ox, 0, oz, 0.8, C.kerb); r.push([b, a]); }
    if (prev) for (let j = 0; j < r.length; j++) band(mb, prev[j], r[j]);
    prev = r;
    if (w > 1) line.push(x + ox * (w / 2 + 0.08), yt, z + oz * (w / 2 + 0.08)); else flush();
    if (!tight) { const q = edge[edge.length - 1]; if (!q || Math.hypot(q.x - X, q.z - Z) > 0.02) edge.push({ x: X, y: Y, z: Z, nx: ox, nz: oz }); if (apex === 1 && i === 1) { const e = edge[edge.length - 1]; seam(); edge.push({ ...e }); } } else seam();   // auch hinter dem bloßen Bordstein, wo der Gehweg um die Ecke ausläuft
  }
  flush(); seam();
}

// ------------------------------------------------------------------ Fußwege abseits der Straßen
const PATHS = {   // Breite, Gewicht
  footway: [2.1, 1], pedestrian: [4.6, 5], path: [1.5, 0.45], cycleway: [2.3, 0.3], steps: [2.2, 0.5], bridleway: [2, 0.1], living_street: [3, 1],
};
// c: { hAt, wide, tubes, plots, walks, size, R, tracks (eingepflasterte Gleise), basins, skin (Böschungen: Vierecke), drape }
export function buildPaths(mb, T, k, c) {
  const { size, plots } = c, S = 3;
  // Wo das Gelände über einem Straßentunnel ausgeschnitten ist, liegt der Weg auf der Decke der Röhre
  const hAt = (x, z) => { let y = c.hAt(x, z); if (c.tubes) c.tubes.each(x, z, (e, i, u, d, h) => { const top = h + tubeHeight(e) + 0.05; if (d < e.prof.width / 2 + 1.05 && y > h + 0.3 && y < top && !(i === 0 && u === 0) && !(i === e.x.length - 2 && u === 1)) y = top; }); return y; };
  // Böschungen am Straßenrand: Der Weg liegt darauf, nicht darunter; am Gehweg der Straße endet er knapp unter dessen Belag
  const K = c.skin && c.skin.length ? c.skin : null, KI = K && cellIndex(size, 6, K.length / 12, (i, b) => { const o = i * 12; b[0] = Math.min(K[o], K[o + 3], K[o + 6], K[o + 9]); b[2] = Math.max(K[o], K[o + 3], K[o + 6], K[o + 9]); b[1] = Math.min(K[o + 2], K[o + 5], K[o + 8], K[o + 11]); b[3] = Math.max(K[o + 2], K[o + 5], K[o + 8], K[o + 11]); });
  const bank = (x, z) => { let q = false; if (KI) cellsNear(KI, x, z, 1.5, () => { q = true; }); return q; };
  const kerb = (x, z, y, g) => { if (bank(x, z)) c.wide.each(x, z, (e, i, u, d, h) => { const w = e.walk ? e.walk.tw : 0, o = d - e.prof.width / 2; if (w && o > 0 && o < w && h > g - 0.3 && h < g + 5) y = Math.max(y, h + e.lift + KERB - 0.1); }); return y; };
  const top = (x, z) => { const g = hAt(x, z); if (!KI) return g; const b = quadHeight(KI, K, x, z, g + 1); return kerb(x, z, b !== null && b > g && b < g + 5 ? b : g, g); };
  // Stück eines Streifens zwischen zwei Schnitten [x, z, y links; x, z, y rechts; Meter] an den Boden anlegen; false: es passt schon als ebenes Viereck
  const lay = (a, b, w, lift, col) => {
    const L = c.drape.pieces([[a[0], a[1], 0, a[6], a[2]], [a[3], a[4], w, a[6], a[5]], [b[3], b[4], w, b[6], b[5]], [b[0], b[1], 0, b[6], b[2]]], hAt); if (!L) return false;
    let fits = true; const Y = L.map(p => p.map(v => { const y = (KI ? kerb(v[0], v[1], v[2], v[2]) : v[2]) + lift; if (y > v[5] + 0.025 || y < v[5] - 0.07) fits = false; return y; })); if (fits) return false;
    L.forEach((p, i) => { const V = p.map((v, j) => mb.v(v[0], Y[i][j], v[1], 0, 1, 0, v[3], v[4], ...col)); for (let j = 1; j + 1 < V.length; j++) mb.i.push(V[0], V[j], V[j + 1]); }); return true;
  };
  // Gleise in der Fußgängerzone, die an der Stelle (x, z) etwa in Richtung (tx, tz) laufen: [kleinster, größter] Querabstand oder null
  const G = c.tracks && c.tracks.length ? new RectGrid(16) : null;
  if (G) for (const e of c.tracks) for (let i = 0; i < e.x.length - 1; i++) G.add(Math.min(e.x[i], e.x[i + 1]) - 8, Math.min(e.z[i], e.z[i + 1]) - 8, Math.max(e.x[i], e.x[i + 1]) + 8, Math.max(e.z[i], e.z[i + 1]) + 8, [e, i]);
  const along = (x, z, tx, tz, r, min = 0.75) => {
    const l = G && G.at(x, z); if (!l) return null; let lo = 99, hi = -99;
    for (const [e, i] of l) { const ex = e.x[i + 1] - e.x[i], ez = e.z[i + 1] - e.z[i], n = Math.hypot(ex, ez) || 1; if (Math.abs(ex * tx + ez * tz) / n < min) continue; const t = Math.max(0, Math.min(1, ((x - e.x[i]) * ex + (z - e.z[i]) * ez) / (n * n))), dx = e.x[i] + ex * t - x, dz = e.z[i] + ez * t - z; if (Math.hypot(dx, dz) > r) continue; const o = -dx * tz + dz * tx; lo = Math.min(lo, o); hi = Math.max(hi, o); }
    return hi < lo ? null : [lo, hi];
  };
  // Gehlinie aufnehmen; wo sie auf Gleisen liegt, laufen die Leute links und rechts daneben
  const walk = (line, w, g) => {
    const n = line.length / 3, off = []; let any = false;
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3, tx = line[b] - line[a], tz = line[b + 2] - line[a + 2], l = Math.hypot(tx, tz) || 1, q = along(line[i * 3], line[i * 3 + 2], tx / l, tz / l, 7), on = q && q[0] < 1.5 + w / 2 && q[1] > -1.5 - w / 2; off.push(on ? [q[0], q[1], tx / l, tz / l] : null); if (on) any = true; }
    if (!any) { c.walks.add(line, w, g); return; }
    let run = []; for (let i = 0; i < n; i++) { if (off[i]) { if (run.length >= 6) c.walks.add(run, w, g); run = []; } else run.push(line[i * 3], line[i * 3 + 1], line[i * 3 + 2]); } if (run.length >= 6) c.walks.add(run, w, g);
    for (const sd of [-1, 1]) {
      let cur = []; const end = () => { if (cur.length >= 6) c.walks.add(cur, 1.5, g * 0.6); cur = []; };
      for (let i = 0; i < n; i++) { const q = off[i]; if (!q) { const e = i && off[i - 1]; if (cur.length && e) cur.push(line[i * 3], line[i * 3 + 1], line[i * 3 + 2]); end(); continue; } const o = sd < 0 ? q[0] - 2.5 : q[1] + 2.5, x = line[i * 3] - q[3] * o, z = line[i * 3 + 2] + q[2] * o; if (!free(x, z, q[2], q[3])) { end(); continue; } if (!cur.length && i && !off[i - 1]) cur.push(line[i * 3 - 3], line[i * 3 - 2], line[i * 3 - 1]); cur.push(x, hAt(x, z) + 0.03, z); }
      end();
    }
  };
  const W = c.water, water = W ? null : waterTest(T, k, size), wet = (x, z) => (W ? W.at(x, z) < 0.2 : water(x, z)) || (c.basins.length && inBasin(c.basins, x, z, 0.8));
  // Freier Punkt? Nicht auf Fahrbahn, Straßen-Gehweg, im Wasser oder unter einem Haus. room: nötige Höhe unter einer Brücke
  // (der Belag läuft auch unter niedrigen Brücken durch, Fußgänger nicht)
  // side: gleich daneben verläuft ein Straßen-Gehweg in derselben Richtung → [Richtung x, z, Abstand] dorthin
  let side = null; const ROOM = 1.5, free = (x, z, dx, dz, room = 2.4) => {
    side = null;
    if (x < 0 || z < 0 || x > size || z > size) return false;
    let hit = false; const g = hAt(x, z);
    c.wide.each(x, z, (e, i, u, d, h) => {
      if (hit || h - g > room) return; const o = d - e.prof.width / 2;
      if (e.prof.rank < 2) { if (o < 0.9 && h < g - 1 && e.tro && (e.tro[i] || e.tro[i + 1])) hit = true; return; }   // Einschnitt einer Zufahrt
      if (o < 0.3) { hit = true; return; }
      const w = e.walk ? e.walk.tw : 0; if (o > w + 2.6) return;
      if (w && o < w * 0.8) { hit = true; return; }
      const sx = e.x[i + 1] - e.x[i], sz = e.z[i + 1] - e.z[i], l = Math.hypot(sx, sz) || 1;
      if (Math.abs(sx * dx + sz * dz) / l > 0.93 && (w || o < 0.8)) { hit = true; if (w && d > 0.1) side = [(e.x[i] + sx * u - x) / d, (e.z[i] + sz * u - z) / d, o - w * 0.75]; }   // straßenbegleitend: den Gehweg gibt es schon
    });
    if (hit) return false;
    const b = plots.at(x, z); return !(b && b.minH < 2.6) && !wet(x, z);
  };
  // Kreuzen sich Wege, liegen sie je 4,5 mm auseinander (gleich hohe Flächen flimmern): je Zelle die schon belegten Stufen
  const used = new Map(), level = (p, h) => {
    const K = new Set(); let m = 0; for (let i = 0; i + 3 < p.length; i += 2) { const dx = (p[i + 2] - p[i]) * k, dz = (p[i + 3] - p[i + 1]) * k, n = Math.ceil(Math.hypot(dx, dz) / 3); for (let q = 0; q <= n; q++) { const x = p[i] * k + dx * q / (n || 1), z = p[i + 1] * k + dz * q / (n || 1); for (const [a, b] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) K.add(Math.floor((x + a) / 5) * 65536 + Math.floor((z + b) / 5)); } }
    for (const c0 of K) m |= used.get(c0) || 0; let n = 0; while (n < 8 && m & 1 << n) n++; if (n > 7) n = Math.floor(h * 8); for (const c0 of K) used.set(c0, (used.get(c0) || 0) | 1 << n); return n;
  };
  for (const r of T.roads) {
    if (r.prof || r.brunnel || r.props.class !== 'path') continue;
    const sub = r.props.subclass, sp = PATHS[sub]; if (!sp || r.props.indoor) continue;
    const gravel = r.props.surface === 'unpaved' || (r.props.surface !== 'paved' && (sub === 'path' || sub === 'bridleway'));
    for (const part of r.parts) {
      const mx = part[0] * k, mz = part[1] * k, h = hash32(Math.round(mx), Math.round(mz), 77), u = plots.urbanAt(mx, mz), lift = 0.045 + level(part, h) * 0.0045;
      const mat = gravel ? M.SAND : sub === 'cycleway' ? M.ASPHALT : u > 0.7 ? M.SLABS : h < 0.45 ? M.PAVERS : M.ASPHALT;
      const col = gravel ? [0.36, 0.315, 0.24] : mat === M.ASPHALT ? (sub === 'cycleway' && c.R.bike ? [0.56, 0.4, 0.37] : [0.52, 0.52, 0.51]) : mat === M.SLABS ? C.slab[Math.floor(h * 97) % 3] : C.paver[Math.floor(h * 97) % 4];
      let run = null, from = null, gone = null;   // from, to: Wo der Weg neben einem Straßen-Gehweg aufhört, mündet er in diesen; gone: dieser Gehweg am letzten nicht gezeichneten Punkt
      const link = (p, tx, tz) => { free(p[0], p[1], tx, tz, ROOM); return side; }, tie = (s, tx, tz) => s && s[2] > 0.1 && s[2] < 3.5 ? [...s, tx, tz] : null;
      const end = (to = null) => {
        if (run && run.length >= 4) {
          let L = 0; for (let i = 2; i < run.length; i += 2) L += Math.hypot(run[i] - run[i - 2], run[i + 1] - run[i - 1]);
          if (!((from || to) && L < 45 && beside(run))) {
            if (from) run.unshift(run[0] + from[0] * from[2] - from[3] * from[2], run[1] + from[1] * from[2] - from[4] * from[2]);
            if (to) { const n = run.length; run.push(run[n - 2] + to[0] * to[2] + to[3] * to[2], run[n - 1] + to[1] * to[2] + to[4] * to[2]); }
            strip(run, sp[0], lift, mat, col, sp[1] * (0.4 + u));
          }
        }
        run = null; from = null;
      };
      for (let i = 0; i + 3 < part.length; i += 2) {
        const ax = part[i] * k, az = part[i + 1] * k, dx = part[i + 2] * k - ax, dz = part[i + 3] * k - az, l = Math.hypot(dx, dz); if (l < 0.05) continue;
        const tx = dx / l, tz = dz / l, m = Math.max(1, Math.ceil(l / S)); let was = free(ax + tx * 0.01, az + tz * 0.01, tx, tz, ROOM), pd = 0;
        if (!was) end(tie(side, tx, tz)); else if (!run) { run = [ax, az]; from = tie(gone, tx, tz); }
        for (let q = 1; q <= m; q++) {
          const d = l * q / m, ok = free(ax + tx * d, az + tz * d, tx, tz, ROOM), sd = side;
          if (ok !== was) {   // Grenze genau suchen (Bordstein, Hauswand, Kachelrand)
            let a = pd, b = d; for (let it = 0; it < 5; it++) { const w = (a + b) / 2; if (free(ax + tx * w, az + tz * w, tx, tz, ROOM) === was) a = w; else b = w; }
            const e = was ? a : b, j = tie(link(was ? [ax + tx * b, az + tz * b] : [ax + tx * a, az + tz * a], tx, tz), tx, tz); if (was) { run.push(ax + tx * e, az + tz * e); end(j); } else { run = [ax + tx * e, az + tz * e]; from = j; }
          }
          if (ok) run.push(ax + tx * d, az + tz * d); else gone = sd;
          was = ok; pd = d;
        }
      }
      end();
    }
  }
  // Verläuft das Stück ganz neben einer Straße mit Gehweg? Dann ist es der Rest eines eigens eingezeichneten Bürgersteigs
  function beside(R) {
    for (let i = 0; i < R.length; i += 2) { let ok = false; const g = hAt(R[i], R[i + 1]); c.wide.each(R[i], R[i + 1], (e, q, u, d, h) => { if (!ok && e.walk && d < e.prof.width / 2 + 10 && Math.abs(h - g) < 2.5) ok = true; }); if (!ok) return false; }
    return true;
  }
  // Streifen auf dem Gelände: nur so viele Stützpunkte, wie Richtung und Höhe brauchen
  function strip(R, w, lift, mat, col, g) {
    if (KI) { const F = [R[0], R[1]]; for (let i = 2; i < R.length; i += 2) { const x = R[i - 2], z = R[i - 1], dx = R[i] - x, dz = R[i + 1] - z, l = Math.hypot(dx, dz), m = l > 0.4 && (bank(x, z) || bank(x + dx, z + dz)) ? Math.ceil(l / 0.4) : 1; for (let q = 1; q <= m; q++) F.push(x + dx * q / m, z + dz * q / m); } R = F; }   // an Böschungen fein
    const n = R.length / 2, y = new Float64Array(n), keep = [0]; let L = 0;
    for (let i = 0; i < n; i++) { const fy = c.front ? c.front.at(R[i * 2], R[i * 2 + 1]) : null, ty = top(R[i * 2], R[i * 2 + 1]); y[i] = fy !== null ? Math.max(fy - lift, ty) : ty; if (i) L += Math.hypot(R[i * 2] - R[i * 2 - 2], R[i * 2 + 1] - R[i * 2 - 1]); }
    if (L < 2.5) return;
    for (let a = 0, j = 2; j < n; j++) {
      const dx = R[j * 2] - R[a * 2], dz = R[j * 2 + 1] - R[a * 2 + 1], l2 = dx * dx + dz * dz; let bad = l2 > 26 * 26;
      for (let q = a + 1; q < j && !bad; q++) { const qx = R[q * 2] - R[a * 2], qz = R[q * 2 + 1] - R[a * 2 + 1], t = l2 > 0 ? (qx * dx + qz * dz) / l2 : 0; if (Math.abs(qx * dz - qz * dx) > 0.05 * Math.sqrt(l2) || Math.abs(y[a] + (y[j] - y[a]) * t - y[q]) > 0.025) bad = true; }
      if (bad) { keep.push(j - 1); a = j - 1; }
    }
    keep.push(n - 1);
    // Kante im Gelände (Stützmauer, Portal): So steil ist keine Treppe, der Weg endet dort
    const cliff = (q) => { const a = keep[q - 1], b = keep[q]; return Math.abs(y[b] - y[a]) > 0.9 + 0.7 * Math.hypot(R[b * 2] - R[a * 2], R[b * 2 + 1] - R[a * 2 + 1]); };
    mb.mat = mat; const line = []; let pr = null, d = 0, was = null;
    for (let q = 0; q < keep.length; q++) {
      const i = keep[q], x = R[i * 2], z = R[i * 2 + 1], a = keep[Math.max(0, q - 1)], b = keep[Math.min(keep.length - 1, q + 1)];
      let tx = R[b * 2] - R[a * 2], tz = R[b * 2 + 1] - R[a * 2 + 1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      if (q) d += Math.hypot(x - R[keep[q - 1] * 2], z - R[keep[q - 1] * 2 + 1]);
      const o = w / 2, lx = x + tz * o, lz = z - tx * o, rx = x - tz * o, rz = z + tx * o;
      const S = [lx, lz, top(lx, lz) + lift, rx, rz, top(rx, rz) + lift, d], c0 = [mb.v(lx, S[2], lz, 0, 1, 0, 0, d, ...col), mb.v(rx, S[5], rz, 0, 1, 0, w, d, ...col)];
      if (pr && !cliff(q)) { if (!lay(was, S, w, lift, col)) band(mb, pr, c0); } else if (pr) { line.push(NaN, 0, 0); } pr = c0; was = S; line.push(x, y[i] + lift, z);
    }
    // Gehlinie: Stücke mit genug Platz über dem Kopf
    let cur = []; const end = () => { if (cur.length >= 6) walk(cur, w - 0.3, g); cur = []; };
    for (let q = 0; q < line.length; q += 3) {
      const x = line[q], z = line[q + 2]; if (x !== x) { end(); continue; } if (q && line[q - 3] === line[q - 3]) {
        const px = line[q - 3], pz = line[q - 1], l = Math.hypot(x - px, z - pz) || 1, tx = (x - px) / l, tz = (z - pz) / l, m = Math.ceil(l / 1.5); let last = 0, ok = true;
        for (let i = 1; i <= m && ok; i++) { if (free(px + (x - px) * i / m, pz + (z - pz) * i / m, tx, tz) || i === m && l < 0.3) last = i / m; else ok = false; }
        if (!ok) { if (last > 0) cur.push(px + (x - px) * last, line[q - 2] + (line[q + 1] - line[q - 2]) * last, pz + (z - pz) * last); end(); if (!free(x, z, tx, tz)) continue; }
      }
      cur.push(x, line[q + 1], z);
    }
    end();
  }
  // Plätze: Fußgänger laufen kreuz und quer darüber
  for (const pz of T.plazas || []) {
    const o = pz.outer; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < o.length; i += 2) { x0 = Math.min(x0, o[i]); x1 = Math.max(x1, o[i]); z0 = Math.min(z0, o[i + 1]); z1 = Math.max(z1, o[i + 1]); }
    const area = pz.area * k * k; if (area < 220 || x1 < 0 || z1 < 0 || x0 > T.extent || z0 > T.extent) continue;
    const inside = (x, z) => ringHas(o, x / k, z / k) && !pz.holes.some(h => ringHas(h, x / k, z / k)) && free(x, z, 0, 0);
    let want = Math.min(7, 1 + Math.floor(area / 420));
    for (let t = 0; t < 40 && want > 0; t++) {
      const rp = (q) => [(x0 + (x1 - x0) * hash32(Math.round(x0) + q, Math.round(z0), t + 7)) * k, (z0 + (z1 - z0) * hash32(Math.round(x0) + q, Math.round(z0), t + 57)) * k];
      const a = rp(1), b = rp(2), l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(l / 2.5); if (l < 9 || l > 90) continue;
      const line = []; let ok = true;
      for (let q = 0; q <= m && ok; q++) { const x = a[0] + (b[0] - a[0]) * q / m, z = a[1] + (b[1] - a[1]) * q / m; if (!inside(x, z) || along(x, z, (b[0] - a[0]) / l, (b[1] - a[1]) / l, 2.4, 0.4)) ok = false; else { const fy = c.front ? c.front.at(x, z) : null; line.push(x, Math.max(fy ?? -1e9, hAt(x, z) + 0.02), z); } }
      if (ok) { c.walks.add(line, 3, 4); want--; }
    }
  }
}
function ringHas(r, x, y) { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; }
