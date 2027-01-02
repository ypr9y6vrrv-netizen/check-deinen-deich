// Beschilderung: Vorfahrt, Vorfahrtstraße, Straßennamen, Tempo-30-Zonen, Ortstafeln, Autobahnausfahrten (Namen und Nummern aus
// der Karte), Baken, Leitpfosten und Richtungspfeile auf der Fahrbahn. Die Bilder malt world/signs.js.
import { M } from '../shared/surf.js';
import { hash32 } from '../shared/geo.js';
import { KERB, PARK_W } from '../shared/roadclasses.js';
import { box } from './buildings.js';
import { RectGrid } from './plots.js';
import { MARK_COLORS } from './roadlayout.js';
import { landOf, signText } from '../shared/limits.js';

const POST = [0.6, 0.62, 0.64], WHITE = [0.92, 0.93, 0.92], BLACK = [0.09, 0.09, 0.1], ORANGE = [0.95, 0.5, 0.1], YEL = '#f7ba0b';

// Stelle s (m) auf der Achse einer Kante: Lage, Höhe, Richtung
function along(e, s, o = {}) {
  const c = e.cum0, n = c.length; let a = 0, b = n - 2; while (a < b) { const m = (a + b + 1) >> 1; if (c[m] <= s) a = m; else b = m - 1; }
  const l = c[a + 1] - c[a] || 1, t = Math.max(0, Math.min(1, (s - c[a]) / l));
  o.i = a; o.x = e.x[a] + (e.x[a + 1] - e.x[a]) * t; o.z = e.z[a] + (e.z[a + 1] - e.z[a]) * t; o.h = e.h[a] + (e.h[a + 1] - e.h[a]) * t; o.tx = (e.x[a + 1] - e.x[a]) / l; o.tz = (e.z[a + 1] - e.z[a]) / l; return o;
}
// Zusatzstreifen auf der Seite sg (+1 rechts der Kantenrichtung) an der Stelle o
const auxAt = (e, o, sg) => { const A = sg > 0 ? e.xr : e.xl; return A ? Math.max(A[o.i], A[Math.min(A.length - 1, o.i + 1)]) : 0; };
const inbound = (q) => !q.e.prof.oneway || (q.e.prof.oneway === 1) !== q.atStart, outbound = (q) => !q.e.prof.oneway || (q.e.prof.oneway === 1) === q.atStart;

// Straßennamen und Nummern der Karte, nach Lage und Richtung abfragbar
function nameIndex(T, k) {
  const G = new RectGrid(48), exits = [];
  for (const f of (T.layers.transportation_name ? T.layers.transportation_name.features : [])) {
    const p = f.props, name = p['name:de'] || p.name_de || p.name || '', ref = p.ref || ''; if (!f.geom) continue;
    if (f.type === 1) { if (p.subclass === 'junction') exits.push({ x: f.geom[0][0] * k, z: f.geom[0][1] * k, name, ref, cls: p.class }); continue; }
    if (f.type !== 2 || (!name && !ref) || p.class === 'path') continue;
    for (const part of f.geom) for (let i = 0; i + 3 < part.length; i += 2) {
      const ax = part[i] * k, az = part[i + 1] * k, dx = part[i + 2] * k - ax, dz = part[i + 3] * k - az, l = Math.hypot(dx, dz); if (l < 0.5) continue;
      const v = { ax, az, dx: dx / l, dz: dz / l, l, name, ref, cls: p.class }, m = Math.max(1, Math.ceil(l / 90));   // lange Stücke teilen, sonst füllen schräge Strecken zu viele Felder
      for (let q = 0; q < m; q++) { const x0 = ax + dx * q / m, z0 = az + dz * q / m, x1 = ax + dx * (q + 1) / m, z1 = az + dz * (q + 1) / m; G.add(Math.min(x0, x1) - 8, Math.min(z0, z1) - 8, Math.max(x0, x1) + 8, Math.max(z0, z1) + 8, v); }
    }
  }
  const at = (x, z, tx, tz, cls) => { let b = null, bd = 8; for (const s of G.at(x, z) || []) { if (Math.abs(s.dx * tx + s.dz * tz) < 0.86) continue; const t = Math.max(0, Math.min(s.l, (x - s.ax) * s.dx + (z - s.az) * s.dz)), d = Math.hypot(s.ax + s.dx * t - x, s.az + s.dz * t - z) + (s.cls === cls ? 0 : 2.5); if (d < bd) { bd = d; b = s; } } return b; };
  return { at, exits };
}
const short = (t) => t.length > 20 ? t.replace(/straße\b/, 'str.').replace(/Straße\b/, 'Str.').replace(/Platz\b/, 'Pl.') : t;
const cap = (s) => /^(city|town|village|suburb|hamlet)$/.test(s);

// c: { T, k, size, edges, nodes (Kreuzungen), plots, wide (RoadIndex), rails, hAt, dt (Hausdetails), marks, signs, R (regionOf), lht, places, detail }
export function buildRoadSigns(c) {
  const { T, k, size, edges, nodes, plots, wide, rails, hAt, dt, marks, signs, R, lht, places } = c, side = lht ? -1 : 1, names = nameIndex(T, k), eu = R.eu || R.de, land = landOf(R);
  const things = new RectGrid(4); for (const [A, n] of [[c.lamps, 4], [c.trees, 5]]) for (let i = 0; A && i < A.length; i += n) things.add(A[i] - 0.9, A[i + 2] - 0.9, A[i] + 0.9, A[i + 2] + 0.9, [A[i], A[i + 2]]);   // Laternen und Straßenbäume
  let quota = signs.length + 900; const room = () => signs.length < quota;
  // frei von Fahrbahnen, Gleisen und Häusern?
  const free = (x, z, h, own = 0.25) => {
    if (x < 0.3 || z < 0.3 || x > size - 0.3 || z > size - 0.3) return false; let ok = true;
    wide.each(x, z, (r, i, u, d, hh) => { if (!ok || Math.abs(hh - h) > 2.4) return; const w = r.prof.width / 2 + own; if (d < w) { ok = false; return; } if (r.xl || r.xr) { const cr = (r.x[i + 1] - r.x[i]) * (z - r.z[i]) - (r.z[i + 1] - r.z[i]) * (x - r.x[i]), A = cr > 0 ? r.xr : r.xl; if (A && d < w + A[i] + (A[i + 1] - A[i]) * u) ok = false; } });
    if (!ok || (rails && rails.near(x, z, 2.1))) return false; for (const q of things.at(x, z) || []) if (Math.hypot(q[0] - x, q[1] - z) < 0.85) return false; const b = plots.at(x, z); return !(b && b.minH < 2.6);
  };
  const o1 = {};
  // Platz am Straßenrand der Kante e bei s; dir: +1 in Kantenrichtung fahrend, sd: +1 rechts, −1 links dieser Fahrtrichtung
  const spot = (e, s, dir, sd, tries = [0.45, 0.95, 1.5]) => {
    if (s < 0.5 || s > e.len - 0.5 || e.brunnel) return null; const p = along(e, s, o1), tx = p.tx * dir, tz = p.tz * dir, rx = -tz * sd, rz = tx * sd, eg = sd * dir; let w = e.prof.width / 2 + auxAt(e, p, eg);
    if (e.bays) for (let q = 0; q < e.bays.length; q += 3) if (e.bays[q] === eg && s > e.bays[q + 1] - 1 && s < e.bays[q + 2] + 1) { w += PARK_W; break; }
    const lift = p.h + (e.lift || 0.1), walk = e.sw && e.sw[eg > 0 ? 1 : 0] > 0.4;
    for (const o of tries) { const x = p.x + rx * (w + o), z = p.z + rz * (w + o); if (free(x, z, p.h)) return { x, z, y: walk ? lift + KERB : Math.max(p.h - 1.4, Math.min(p.h + 0.5, hAt(x, z))), road: lift, tx, tz, rx, rz, off: w + o }; }
    return null;
  };
  const stand = (x, z, tx, tz, y, top, w = 0.03) => box(dt, x, z, tx, tz, w, w, y - 0.25, y + top, M.METAL, POST);
  // Zeichen am Pfosten: face +1 zum ankommenden Verkehr, −1 zum abfahrenden
  const plate = (p, face, t, w, h, yb, o = {}) => { const nx = -p.tx * face, nz = -p.tz * face; signs.push({ x: p.x + nx * 0.045, y: p.y + yb + h / 2, z: p.z + nz * 0.045, nx, nz, w, h, t, k: 'Z', ...o }); };
  const put = (e, s, dir, sd, face, t, w = 0.66, h = w, yb = 2.05, o = {}) => { if (!room()) return null; const p = spot(e, s, dir, sd); if (!p) return null; stand(p.x, p.z, p.tx, p.tz, p.y, yb + h * 0.92); plate(p, face, t, w, h, yb, o); return p; };
  // Arm einer Kreuzung: Stelle d m vor dem Knoten, Fahrtrichtung zum Knoten hin
  const arm = (q, d) => [q.e, q.atStart ? d : q.e.len - d, q.atStart ? -1 : 1];
  const prio = [], apart = (list, x, z, tx, tz, r) => { for (const q of list) if (Math.hypot(q[0] - x, q[1] - z) < r && q[2] * tx + q[3] * tz > 0.5) return false; list.push([x, z, tx, tz]); return true; };

  for (const J of nodes) {
    const seed = Math.round(J.x) * 31 + Math.round(J.z) * 17 + (plots.tx || 0) * 7, rn = (a) => hash32(seed, a, 77), wait = J.ends.some(q => (q.atStart ? q.e.ctlA : q.e.ctlB) === 2), sig = J.ends.some(q => (q.atStart ? q.e.ctlA : q.e.ctlB) === 1);
    J.ends.forEach((q, qi) => {
      const e = q.e, pr = e.prof; if (sig && inbound(q) && !e.brunnel) e[q.atStart ? 'postA' : 'postB'] = 0; if (e.brunnel || e.inner || e.len < 9) return; const ctl = q.atStart ? e.ctlA : e.ctlB, stop = (q.atStart ? e.stopA : e.stopB) || q.trim || 2, h = rn(qi + 1);
      // Ampelmast an der Haltelinie, notfalls ein Stück davor oder links: nie auf einer anderen Fahrbahn
      if (sig && inbound(q)) {
        let p = null, sd = side; const O = [0.6, 0.95, 1.5, 2.2, 3];
        for (const d of [stop + 0.2, stop + 1.4, stop + 2.6, stop + 4, stop + 6, stop - 1.2, stop - 2.4, stop - 4]) if (!p && d > 0.8 && d < e.len - 1) p = spot(...arm(q, d), side, O);
        if (!p) { sd = -side; for (const d of [stop + 0.2, stop + 1.4, stop + 2.6, stop + 4, stop - 1.2]) if (!p && d > 0.8 && d < e.len - 1) p = spot(...arm(q, d), sd, O); }
        e[q.atStart ? 'postA' : 'postB'] = p ? [p.x, p.y, p.z, p.tx, p.tz, p.rx, p.rz, p.off, sd === side ? 1 : -1] : 0; if (p) things.add(p.x - 0.9, p.z - 0.9, p.x + 0.9, p.z + 0.9, [p.x, p.z]);
      }
      // Vorfahrt gewähren / Halt, Amerika: Stoppschild auch an Nebenstraßen
      if (inbound(q) && (ctl === 2 || (R.na && !ctl && pr.rank >= 4 && J.ends.length > 2 && !sig && h < 0.8))) put(...arm(q, stop + 0.5), side, 1, R.na || h < 0.1 ? '206' : '205', R.na || h < 0.1 ? 0.72 : 0.82, R.na || h < 0.1 ? 0.72 : 0.72);
      // Vorfahrtstraße, darunter die Nummer der Bundesstraße
      if (wait && !ctl && inbound(q) && pr.rank >= 5 && pr.rank <= 8 && eu && !R.uk && !pr.ramp && e.len > 34) {
        const d = Math.min(e.len * 0.7, stop + 16 + h * 8), a = arm(q, d), p0 = along(e, a[1]); if (apart(prio, p0.x, p0.z, p0.tx * a[2], p0.tz * a[2], 120)) { const p = put(...a, side, 1, '306', 0.6, 0.6, 2.35), nm = p && names.at(p0.x, p0.z, p0.tx, p0.tz, pr.cls), num = nm && nm.ref && nm.ref.split(';')[0].trim(); if (num && /^B ?\d{1,3}[a-z]?$/.test(num)) plate(p, 1, num, 0.62, 0.34, 1.95, { bg: YEL, fg: '#141414' }); }
      }
      // Tempo-30-Zone: Einfahrt in die Wohnstraße
      if (pr.rank === 4 && J.maxRank >= 5 && outbound(q) && e.lim && e.lim <= 40 && e.len > 45 && !R.na) put(...arm(q, stop + 4), -side, -1, eu ? (R.uk ? 'zone-20' : 'zone-30') : '274-30', 0.62, eu ? 0.78 : 0.62, 1.95);
      // Falsche Richtung: Einfahrt verboten
      if (pr.oneway && inbound(q) && pr.rank >= 4 && (pr.ramp || J.urban > 0.3)) for (const sd of pr.ramp ? [-1, 1] : [-side]) put(...arm(q, stop + 3), sd, -1, '267', 0.62);
      if (pr.oneway && outbound(q) && !pr.ramp && pr.rank >= 4 && pr.rank <= 7 && J.urban > 0.3 && h < 0.6 && eu && !R.uk) put(...arm(q, stop + 3), -side, -1, '220', 0.82, 0.3, 2.15);
      // Auffahrt auf die Autobahn
      if (pr.ramp && (pr.cls === 'motorway' || pr.cls === 'trunk') && outbound(q) && J.maxRank < 8 && e.len > 30) put(...arm(q, stop + 5), -side, -1, '330', 0.8);
      // Richtungspfeile vor der Ampel
      if (ctl === 1 && inbound(q) && pr.lanes >= 2) arrows(q, stop);
    });
    // Straßennamen an der Hausecke: je Straße ein Schild, parallel zur Straße
    if (J.urban > 0.2 && J.maxRank <= 8 && J.ends.length >= 3 && room()) {
      const nm = J.ends.map(q => { if (q.e.prof.rank < 4 || q.e.prof.ramp) return ''; const p = along(q.e, q.atStart ? Math.min(q.e.len * 0.5, 14) : Math.max(q.e.len * 0.5, q.e.len - 14)), w = names.at(p.x, p.z, p.tx, p.tz, q.e.prof.cls); return w ? w.name : ''; });
      let left = J.maxRank >= 6 ? 2 : 1; const m = J.ends.length, s0 = Math.floor(rn(9) * m);
      for (let w = 0; w < m && left; w++) {
        const i = (s0 + w) % m, j = (i + 1) % m, C = J.corners[i], a = J.ends[i], b = J.ends[j]; if (!C || !nm[i] || !nm[j] || nm[i] === nm[j]) continue;
        const o = 0.55 + rn(10 + i) * 0.3, x = C[0] + (-a.dz + b.dz) * o, z = C[1] + (a.dx - b.dx) * o; if (!free(x, z, J.h, 0.35)) continue;
        const y = (a.e.walk || b.e.walk) ? J.h + J.lift + KERB : Math.max(J.h - 1, Math.min(J.h + 0.4, hAt(x, z))); stand(x, z, a.dx, a.dz, y, 2.95); left--;
        [[a, nm[i], 2.72], [b, nm[j], 2.46]].forEach(([q, t, h]) => { t = short(t); const wd = Math.max(0.62, Math.min(1.75, 0.2 + t.length * 0.085)); signs.push({ x: x + q.dx * (wd / 2 + 0.04), y: y + h, z: z + q.dz * (wd / 2 + 0.04), nx: -q.dz, nz: q.dx, w: wd, h: 0.21, t, k: 'N', two: 1 }); });
      }
    }
  }

  // Tempo: Schild an jeder Stelle, an der sich das Limit einer durchgehenden Straße ändert (0: Ende der Begrenzung)
  quota = Math.max(quota, signs.length + 120);
  for (const e of edges) {
    const pr = e.prof; if (pr.rank < 5 || pr.ramp || e.brunnel || e.inner || e.lim === undefined || e.len < 24 || pr.cls === 'raceway') continue;
    for (const dir of pr.oneway ? [pr.oneway] : [1, -1]) {
      const from = dir > 0 ? e.limA : e.limB; if (!from || from.lim === e.lim) continue; const big = pr.rank >= 8 && pr.oneway, t = e.lim ? '274-' + signText(e.lim, land) : '282', d0 = ((dir > 0 ? e.stopA : e.stopB) || 2) + 6;
      for (const sd of big ? [side, -side] : [side]) for (const d of [d0, d0 + 7, d0 + 15, d0 + 26]) if (d < e.len - 6 && put(e, dir > 0 ? d : e.len - d, dir, sd, 1, t, big ? 0.95 : 0.68, land === 'us' ? (big ? 1.2 : 0.86) : big ? 0.95 : 0.68, big ? 2.2 : 2.05)) break;
    }
  }

  // Pfeile auf den Fahrstreifen: links, geradeaus, rechts – je nachdem, wohin es an der Kreuzung geht
  function arrows(q, stop) {
    const e = q.e, pr = e.prof, J = q.atStart ? e.jA : e.jB, n = pr.lanes, w = pr.laneW; if (!J || e.len < stop + 14) return; let L = false, S = false, Rr = false;
    for (const o of J.ends) { if (o === q || !outbound(o) || o.e.prof.rank < 3) continue; const cr = -q.dx * o.dz + q.dz * o.dx, dt2 = -q.dx * o.dx - q.dz * o.dz; if (dt2 > 0.75) S = true; else if (cr > 0) Rr = true; else L = true; }   // Fahrtrichtung zum Knoten = −(dx, dz); rechts davon: cr > 0
    if (!L && !Rr) return;
    for (const back of [stop + 9, stop + 32]) {
      if (back + 2 > e.len - 4) break;
      for (let j = 0; j < n; j++) {   // j = 0: linker Fahrstreifen (Rechtsverkehr: neben der Mitte)
        const lane = pr.oneway ? pr.groupOff + (j - (n - 1) / 2) * w : 0.15 + (j + 0.5) * w, off = pr.oneway ? lane * side : lane * side, P = [], first = j === 0, last = j === n - 1, inner = side > 0 ? L : Rr, outer = side > 0 ? Rr : L;
        if (S || (!inner && !outer)) P.push(...STRAIGHT); if (first && inner && n > 1 && (!last)) { if (S && n > 2) P.length = 0; P.push(...turn(-side)); } if (last && outer) P.push(...turn(side)); if (!P.length) P.push(...STRAIGHT);
        for (const t of P) { const id = t.map(([u, v]) => { const d = back - u, s = q.atStart ? d : e.len - d, p = along(e, s, o1), dir = q.atStart ? -1 : 1, x = p.x - p.tz * dir * (off + v), z = p.z + p.tx * dir * (off + v), jl = J.lift ? (J.lift - e.lift) * Math.max(0, 1 - (d - (q.trim || 0)) / 6) : 0; return marks.v(x, p.h + e.lift + jl + 0.021, z, 0, 1, 0, 0, 0, ...MARK_COLORS.WHITE); }); marks.i.push(id[0], id[1], id[2]); }
      }
    }
  }

  // ---------------------------------------------------------------- Autobahnausfahrten
  const at = new Map(); for (const e of edges) { if (e.prof.rank < 8) continue; for (const s of [true, false]) { if (s ? e.clipA : e.clipB) continue; const key = s ? e.keyA : e.keyB; let a = at.get(key); if (!a) at.set(key, a = []); a.push({ e, atStart: s }); } }
  const flowIn = (q) => q.e.prof.oneway && (q.e.prof.oneway === 1) !== q.atStart, flowOut = (q) => q.e.prof.oneway && (q.e.prof.oneway === 1) === q.atStart;
  // d m gegen die Fahrtrichtung vom Knoten aus: Kante, Stelle, Fahrtrichtung
  const up = (key, cls, d) => { for (let hop = 0; hop < 40; hop++) { const q = (at.get(key) || []).find(q => flowIn(q) && !q.e.prof.ramp && q.e.prof.cls === cls); if (!q) return null; if (d <= q.e.len) return [q.e, q.atStart ? d : q.e.len - d, q.atStart ? -1 : 1]; d -= q.e.len; key = q.atStart ? q.e.keyB : q.e.keyA; if (q.atStart ? q.e.clipB : q.e.clipA) return null; } return null; };
  // Tafel auf zwei Masten neben der Fahrbahn
  const board = (a, w, h, yb, o, sd = side) => { if (!a) return false; const p = spot(a[0], a[1], a[2], sd, [1.3 + w / 2, 2 + w / 2, 2.8 + w / 2]); if (!p) return false; const y = p.road; for (const s of [-1, 1]) { const x = p.x + p.rx * s * w * 0.32, z = p.z + p.rz * s * w * 0.32; box(dt, x, z, p.tx, p.tz, 0.07, 0.07, Math.min(hAt(x, z), y) - 0.3, y + yb + h * 0.94, M.METAL, POST); } signs.push({ x: p.x - p.tx * 0.1, y: y + yb + h / 2, z: p.z - p.tz * 0.1, nx: -p.tx, nz: -p.tz, w, h, k: 'A', t: '', ...o }); return true; };
  const seen = new Set();
  for (const [key, Q] of at) {
    const rampOut = Q.find(q => q.e.prof.ramp && flowOut(q)), main = Q.find(q => flowIn(q) && !q.e.prof.ramp && (q.e.prof.cls === 'motorway' || q.e.prof.cls === 'trunk')); if (!rampOut || !main || main.e.brunnel === 'tunnel') continue;
    const i0 = main.atStart ? 0 : main.e.x.length - 1, x = main.e.x[i0], z = main.e.z[i0], cls = main.e.prof.cls; let ex = null, bd = 700; for (const q of names.exits) { const d = Math.hypot(q.x - x, q.z - z) + (q.cls === cls ? 0 : 150); if (d < bd) { bd = d; ex = q; } }
    const id = Math.round(x / 40) + ':' + Math.round(z / 40); if (seen.has(id) || !room()) continue; seen.add(id);
    const mw = cls === 'motorway', bg = mw || !R.de ? undefined : YEL, end = along(rampOut.e, rampOut.atStart ? rampOut.e.len : 0), goal = near(end.x, end.z, 0, 0, 2600), nm = ex && ex.name ? short(ex.name) : goal ? goal.name : '', num = ex ? ex.ref : '', wd = Math.max(3.2, Math.min(5.6, 1.6 + nm.length * 0.2));
    if (nm) { board(up(key, cls, 45), wd, 2.1, 2.3, { l: [nm], n: num || undefined, a: side, bg }); if (mw) { board(up(key, cls, 500), wd, 2.5, 2.3, { l: [nm, '500 m'], n: num || undefined, bg }); board(up(key, cls, 1000), wd, 2.5, 2.3, { l: [nm, '1000 m'], n: num || undefined, bg }); } }
    if (mw && !R.na) for (const b of [1, 2, 3]) { const a = up(key, cls, b * 100); if (a) put(a[0], a[1], a[2], side, 1, 'bake-' + b, 0.36, 1.1, 0.35); }
    // Ausfahrttafel an der Spitze und Tempo auf der Rampe
    const r = rampOut.e, rd = rampOut.atStart ? 1 : -1, tip = [30, 45, 60].find(d => d < r.len * 0.8); if (tip) put(r, rampOut.atStart ? tip : r.len - tip, rd, -side, 1, 'ausfahrt', 1.5, 0.8, 1.2);
    if (r.len > 130) for (const sd of [-1, 1]) put(r, rampOut.atStart ? 85 : r.len - 85, rd, sd, 1, '274-' + signText(r.lim || 80, land), 0.75);
  }

  // ---------------------------------------------------------------- Ortstafeln
  // der Ort, in den man hineinfährt (tx, tz: Blickrichtung) oder der nächstgelegene
  function near(x, z, tx, tz, r) { let b = null, bs = r; const F = { city: 0.45, town: 0.55, village: 0.75, suburb: 0.85, hamlet: 1.3 }; for (const p of places) { if (!cap(p.cls)) continue; const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1; if ((tx || tz) && (dx * tx + dz * tz) / d < 0.1) continue; const s = d * F[p.cls]; if (s < bs) { bs = s; b = { name: p.name, d, cls: p.cls }; } } return b; }
  const towns = [], dens = (x, z) => x < 0 || z < 0 || x > size || z > size ? -1 : plots.urbanAt(x, z);
  if (places.length && plots.urban < 0.45) for (const e of edges) {
    const pr = e.prof; if (pr.rank < 4 || pr.rank > 7 || pr.ramp || e.brunnel || e.len < 24 || towns.length >= 9) continue; let best = null;
    for (let s = 6; s < e.len - 6; s += 10) {
      const p = along(e, s); let A = 0, B = 0, na = 0, nb = 0; for (const d of [25, 60, 100, 140]) { const a = dens(p.x + p.tx * d, p.z + p.tz * d), b = dens(p.x - p.tx * d, p.z - p.tz * d); if (a >= 0) { A += a; na++; } if (b >= 0) { B += b; nb++; } }
      if (na < 3 || nb < 3) continue; A /= na; B /= nb; const v = Math.abs(A - B); if (Math.max(A, B) > (pr.rank === 4 ? 0.34 : 0.27) && Math.min(A, B) < 0.09 && (!best || v > best.v)) best = { v, s, dir: A > B ? 1 : -1, x: p.x, z: p.z, tx: p.tx, tz: p.tz };
    }
    if (!best || towns.some(q => Math.hypot(q.x - best.x, q.z - best.z) < (pr.rank === 4 ? 420 : 170))) continue;
    if (best.dir > 0 ? pr.oneway === -1 : pr.oneway === 1) continue;
    const tx = best.tx * best.dir, tz = best.tz * best.dir, P = near(best.x + tx * 60, best.z + tz * 60, tx, tz, 2600); if (!P) continue; const next = near(best.x, best.z, -tx, -tz, 5200), w = 1.5, h = 1.0, y = 1.65, q = spot(e, best.s, best.dir, side, [0.9 + w / 2, 1.4 + w / 2, 2 + w / 2]); if (!q) continue; towns.push(best);
    const table = (q, o) => { for (const s of [-1, 1]) { const x = q.x + q.rx * s * 0.62, z = q.z + q.rz * s * 0.62; box(dt, x, z, q.tx, q.tz, 0.035, 0.035, Math.min(q.y, hAt(x, z)) - 0.25, q.y + y + h, M.METAL, POST); } signs.push({ x: q.x - q.tx * 0.05, y: q.y + y + h / 2, z: q.z - q.tz * 0.05, nx: -q.tx, nz: -q.tz, w, h, k: 'O', ...o }); };
    table(q, { t: P.name }); if (!pr.oneway) { const b = spot(e, best.s, -best.dir, side, [0.9 + w / 2, 1.4 + w / 2, 2 + w / 2]); if (b) table(b, { t: P.name, end: true, u: next ? `${next.name} ${Math.max(1, Math.round(next.d * 1.25 / 1000))} km` : '' }); }
  }

  // ---------------------------------------------------------------- Tunnelportale: Name über der Öffnung, Zeichen 327 mit Länge
  for (const p of c.portals || []) {
    const pr = p.e && p.e.prof, L = p.e && p.e.info && p.e.info.chain ? p.e.info.chain.L : 0; if (!pr || p.rail || !p.rein || pr.rank < 5 || L < 80) continue;
    const at = (s, o, y) => ({ x: p.x - p.dz * s - p.dx * o, y: p.y + y, z: p.z + p.dx * s - p.dz * o, nx: -p.dx, nz: -p.dz }), n = names.at(p.x + p.dx * 12, p.z + p.dz * 12, p.dx, p.dz, pr.cls), t = n && (/tunnel/i.test(n.name) ? n.name : n.ref && pr.rank >= 8 ? `${n.ref}${n.name && !/^(A|B|E) ?\d/.test(n.name) ? ' · ' + n.name : ''}` : n.name);
    const Z = at(side * (p.hw + 1.95), 1.66, 2.75); let wand = true; wide.each(Z.x - Z.nx * 1.5, Z.z - Z.nz * 1.5, (r, i, u, d, h) => { if (Math.abs(h - p.y) < 3.5 && d < r.prof.width / 2 + 1.5 && r !== p.e) wand = false; });   // steht dort ein Pfeiler?
    if (wand) signs.push({ ...Z, w: 0.95, h: 1.1, k: 'Z', t: `tunnel-${Math.round(L / (L >= 1000 ? 100 : 10)) * (L >= 1000 ? 100 : 10)}` });
    if (t && p.cover > p.H + 0.2) { const w = Math.min(p.hw * 1.3, 0.34 * t.length + 1); signs.push({ ...at(0, 1.62, p.H + 1.02), w, h: 0.62, k: 'T', t, bg: '#e9e8e2', fg: '#23282c' }); }
  }

  // ---------------------------------------------------------------- Leitpfosten auf dem Land
  if (c.detail && eu && !R.uk) {
    let left = 420;
    for (const e of edges) {
      const pr = e.prof; if (pr.rank < 5 || e.brunnel || e.urb > 0.26 || e.walk || pr.cls === 'raceway' || pr.cls === 'busway' || e.len < 20) continue; const step = 50, g = (pr.rank >= 8 && pr.oneway) ? 0.72 : 0.6;
      for (let s = (e.len % step) / 2; s < e.len && left > 0; s += step) for (const sd of [-1, 1]) {
        if (pr.ramp && pr.oneway && sd < 0) continue; const p = along(e, s, o1), eg = sd, w = pr.width / 2 + auxAt(e, p, eg) + g, x = p.x - p.tz * sd * w, z = p.z + p.tx * sd * w; if (!free(x, z, p.h, 0.3)) continue;
        const y = Math.max(p.h - 1, Math.min(p.h + 0.35, hAt(x, z))), t = p.h + (e.lift || 0.1), y0 = Math.min(y, t) - 0.2, y1 = Math.max(y, t - 0.12) + 0.98; left--;
        post(dt, x, z, p.tx, p.tz, 0.06, 0.055, y0, y1 - 0.3, WHITE); post(dt, x, z, p.tx, p.tz, 0.064, 0.059, y1 - 0.3, y1 - 0.12, BLACK); post(dt, x, z, p.tx, p.tz, 0.06, 0.055, y1 - 0.12, y1, WHITE, true);
        for (const f of [-1, 1]) if (!pr.oneway || (f < 0) === (pr.oneway === 1)) flat(dt, x + p.tx * f * 0.067, z + p.tz * f * 0.067, p.tx * f, p.tz * f, 0.026, y1 - 0.29, y1 - 0.13, !R.de && (sd * -f > 0) === (side > 0) ? ORANGE : WHITE);
      }
    }
  }
  return { spot, along, side };   // Platzsuche am Straßenrand (auch für die Blitzer)
}

// Pfosten nur aus Seitenflächen (top: mit Deckel)
function post(mb, cx, cz, ux, uz, hu, hw, y0, y1, col, top = false) {
  mb.mat = M.PLAIN; const C = [[-hu, -hw], [hu, -hw], [hu, hw], [-hu, hw]].map(([a, b]) => [cx + ux * a - uz * b, cz + uz * a + ux * b]);
  for (let q = 0; q < 4; q++) { const a = C[q], b = C[(q + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, i = [mb.v(a[0], y0, a[1], nx, 0, nz, 0, 0, ...col), mb.v(b[0], y0, b[1], nx, 0, nz, 1, 0, ...col), mb.v(b[0], y1, b[1], nx, 0, nz, 1, 1, ...col), mb.v(a[0], y1, a[1], nx, 0, nz, 0, 1, ...col)]; mb.i.push(i[0], i[2], i[1], i[0], i[3], i[2]); }
  if (top) { const i = C.map(p => mb.v(p[0], y1, p[1], 0, 1, 0, 0, 0, ...col)); mb.i.push(i[0], i[2], i[1], i[0], i[3], i[2]); }
}
// Rückstrahler: kleine Fläche mit der Normalen (nx, nz)
function flat(mb, x, z, nx, nz, hw, y0, y1, col) {
  mb.mat = M.PLAIN; const ax = -nz * hw, az = nx * hw, i = [mb.v(x - ax, y0, z - az, nx, 0, nz, 0, 0, ...col), mb.v(x + ax, y0, z + az, nx, 0, nz, 1, 0, ...col), mb.v(x + ax, y1, z + az, nx, 0, nz, 1, 1, ...col), mb.v(x - ax, y1, z - az, nx, 0, nz, 0, 1, ...col)];
  mb.i.push(i[0], i[2], i[1], i[0], i[3], i[2]);
}

// Pfeile: Dreiecke in (vorwärts, rechts), 5 m lang
const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];
const STRAIGHT = [...quad([0, -0.08], [0, 0.08], [3.3, 0.08], [3.3, -0.08]), [[3.2, -0.42], [3.2, 0.42], [5, 0]]];
const turn = (s) => [...quad([0, -0.08], [0, 0.08], [2.7, 0.08], [2.7, -0.08]), ...quad([2.7, -0.08 * s], [2.7, 0.08 * s], [3.55, 0.62 * s], [3.75, 0.5 * s]), [[3.0, 0.62 * s], [4.35, 0.42 * s], [3.95, 1.35 * s]]];
