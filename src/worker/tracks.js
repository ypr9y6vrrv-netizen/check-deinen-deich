// Gleisbau: Schotterbett (über nebeneinanderliegende Gleise durchgehend), Schienen, Dämme und Stützmauern, Eisenbahnbrücken
// (Betontrog, Stahlträger, gemauerter Viadukt, Hochbahn auf Stahlstützen, Fachwerk und Bogen), Oberleitung mit Masten und
// Quertragwerken, Straßenbahn-Fahrleitung, Bahnübergänge.
// Stützen, Bögen und Masten sitzen auf Weltlinien quer zur Strecke: Nebeneinanderliegende Gleise und Nachbarkacheln treffen
// dieselben Stellen, ohne voneinander zu wissen.
import { M } from '../shared/surf.js';
import { hash32 } from '../shared/geo.js';
import { railU, SLOT, RAIL_LEN } from '../shared/railtex.js';
import { beam, bridgeStructures, chainAt, onRoadway } from './bridges.js';

// Gleisarten: 0 Fernbahn/Regionalbahn · 1 S-Bahn/Stadtbahn · 2 U-Bahn · 3 Straßenbahn
export const HW = [2.1, 2.0, 1.8, 1.45];                 // halbe Breite des Gleiskörpers
// Schienenoberkante über der Gleishöhe e.h (Straßenbahn: bündig mit Straße oder Rasen)
export const railTop = (e) => e.emb || e.zone ? 0.035 : e.kind === 3 ? 0.115 : 0.2;
export const roadLift = (e) => 0.06 + (e.prof.rank - (e.prof.ramp ? 3 : 0)) * 0.012;
const BED = 0.03;                                        // Schotteroberfläche über e.h

const C = {
  concrete: [0.74, 0.73, 0.7], fascia: [0.8, 0.79, 0.76], under: [0.54, 0.54, 0.53], head: [0.78, 0.79, 0.81], headOld: [0.52, 0.46, 0.41], rust: [0.41, 0.31, 0.24], slope: [0.5, 0.52, 0.36],
  mast: [0.56, 0.59, 0.6], wire: [0.16, 0.16, 0.16], steel: [0.44, 0.47, 0.5], rail: [0.66, 0.69, 0.72], brick: [0.6, 0.38, 0.31], brickIn: [0.44, 0.29, 0.24], stone: [0.74, 0.7, 0.62], third: [0.8, 0.74, 0.54], pole: [0.42, 0.47, 0.45],
  white: [0.93, 0.93, 0.92], red: [0.76, 0.1, 0.1], black: [0.06, 0.06, 0.07], kerb: [0.66, 0.65, 0.62],
};
const PAINT = [[0.3, 0.44, 0.38], [0.45, 0.48, 0.5], [0.52, 0.3, 0.24], [0.33, 0.4, 0.5], [0.56, 0.55, 0.5]];

export function frames(xs, zs) {
  const n = xs.length, rx = new Float32Array(n), rz = new Float32Array(n), sc = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let dx = xs[b] - xs[a], dz = zs[b] - zs[a]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; rx[i] = -dz; rz[i] = dx; sc[i] = 1;
    if (i > 0 && i < n - 1) { const ax = xs[i] - xs[i - 1], az = zs[i] - zs[i - 1], bx = xs[i + 1] - xs[i], bz = zs[i + 1] - zs[i], dot = (ax * bx + az * bz) / ((Math.hypot(ax, az) || 1) * (Math.hypot(bx, bz) || 1)); sc[i] = Math.min(1.35, 1 / Math.max(0.74, Math.sqrt((1 + dot) / 2))); }
  }
  return { rx, rz, sc };
}
function quad(buf, a, b, c, d, nrm, col) {
  const s = buf.count, ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2], gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx, l = Math.hypot(gx, gy, gz) || 1, n = nrm || [gx / l, gy / l, gz / l];
  for (const p of [a, b, c, d]) buf.v(p[0], p[1], p[2], n[0], n[1], n[2], 0, 0, col[0], col[1], col[2]);
  // Umlaufsinn passend zur Normale: zweiseitige Materialien drehen sie sonst um
  if (gx * n[0] + gy * n[1] + gz * n[2] >= 0) buf.i.push(s, s + 1, s + 2, s, s + 2, s + 3); else buf.i.push(s, s + 2, s + 1, s, s + 3, s + 2);
}

// ------------------------------------------------------------------ Abstell- und Werkgleise: nicht im Netz der Züge, folgen dem Gelände
export function yardTracks(T, k, size, dem, edges, roads) {
  const out = [], KIND = { rail: 0, light_rail: 1, subway: 2, tram: 3, narrow_gauge: 0, preserved: 0 };
  for (const r of T.rails) {
    if (r.net || KIND[r.props.subclass] === undefined) continue; const kind = KIND[r.props.subclass];
    for (const p of r.parts) {
      // auf die Kachel beschneiden, höchstens 12 m lange Stücke
      let cur = null; const end = () => { if (cur && cur.x.length > 1 && cur.len > 3) out.push(cur); cur = null; }, start = () => { cur = { x: [], z: [], len: 0, kind, yard: true, service: 'yard', bridge: r.brunnel === 'bridge', emb: false, tunnel: false, cross: [], info: null, old: r.props.service !== 'yard' }; };
      for (let i = 0; i + 3 < p.length; i += 2) {
        const x0 = p[i] * k, z0 = p[i + 1] * k, dx = p[i + 2] * k - x0, dz = p[i + 3] * k - z0; let a = 0, b = 1, ok = true;
        for (const [q, d] of [[x0, dx], [z0, dz]]) { if (Math.abs(d) < 1e-9) { if (q < 0 || q > size) ok = false; continue; } let u = -q / d, v = (size - q) / d; if (u > v) [u, v] = [v, u]; a = Math.max(a, u); b = Math.min(b, v); }
        if (!ok || b - a < 1e-6) { end(); continue; } if (a > 0) end(); if (!cur) { start(); cur.x.push(x0 + dx * a); cur.z.push(z0 + dz * a); }
        const l = Math.hypot(dx, dz) * (b - a), m = Math.max(1, Math.ceil(l / 12)); for (let q = 1; q <= m; q++) { const t = a + (b - a) * q / m; cur.x.push(x0 + dx * t); cur.z.push(z0 + dz * t); } cur.len += l; if (b < 1) end();
      }
      end();
    }
  }
  if (!out.length) return out;
  const U = (x, z) => Math.round(x / k) * 8192 + Math.round(z / k), pin = new Map(), mid = new Map();
  for (const e of edges) if (!e.tunnel) for (let i = 0; i < e.x.length; i++) pin.set(U(e.x[i], e.z[i]), e.h[i]);
  for (const e of out) {
    const n = e.x.length, h = e.h = new Float32Array(n), raw = new Float32Array(n), cum = e.cum = new Float32Array(n); e.x = Float32Array.from(e.x); e.z = Float32Array.from(e.z);
    for (let i = 0; i < n; i++) { raw[i] = dem(e.x[i], e.z[i]); if (i) cum[i] = cum[i - 1] + Math.hypot(e.x[i] - e.x[i - 1], e.z[i] - e.z[i - 1]); }
    let a = Float32Array.from(raw);
    if (e.bridge) for (let i = 0; i < n; i++) a[i] = raw[0] + (raw[n - 1] - raw[0]) * cum[i] / (cum[n - 1] || 1);
    else for (let q = 0; q < 2; q++) { const b = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let j = 0; j < n; j++) { const d = Math.abs(cum[j] - cum[i]); if (d < 45) { const g = 1 - d / 45; s += a[j] * g; w += g; } } b[i] = s / w; } a = b; }
    // am Kachelrand gilt die Höhe des Geländes, die beide Kacheln kennen
    const rim = (i) => e.x[i] < 0.05 || e.z[i] < 0.05 || e.x[i] > size - 0.05 || e.z[i] > size - 0.05;
    for (let i = 0; i < n; i++) { let w = 0; if (rim(0)) w = Math.max(w, 1 - cum[i] / 40); if (rim(n - 1)) w = Math.max(w, 1 - (cum[n - 1] - cum[i]) / 40); w = Math.max(0, w); h[i] = a[i] + (raw[i] - a[i]) * w * w * (3 - 2 * w); }
    for (let i = 1; i < n - 1; i++) mid.set(U(e.x[i], e.z[i]), [e, i]);
  }
  for (let q = 0; q < 3; q++) {
    const nodes = new Map(); for (const e of out) for (const i of [0, e.x.length - 1]) { const u = U(e.x[i], e.z[i]), a = nodes.get(u) || [0, 0]; a[0] += e.h[i]; a[1]++; nodes.set(u, a); }
    for (const e of out) {
      const n = e.x.length, to = (i) => { const u = U(e.x[i], e.z[i]); if (pin.has(u)) return pin.get(u); const m = mid.get(u); if (m && m[0] !== e) return m[0].h[m[1]]; const a = nodes.get(u); return a[0] / a[1]; }, da = to(0) - e.h[0], db = to(n - 1) - e.h[n - 1], L = e.cum[n - 1] || 1;
      for (let i = 0; i < n; i++) { const t = e.cum[i] / L; e.h[i] += da * (1 - t) + db * t; }
    }
  }
  // Straßen auf gleicher Höhe: Gleis bündig in die Fahrbahn
  for (const e of out) { if (e.bridge) continue; crossRoads(e, roads); for (const c of e.cross) for (let i = 0; i < e.x.length; i++) { const d = Math.hypot(e.x[i] - c.x, e.z[i] - c.z), w = Math.max(0, Math.min(1, 1 - (d - c.w - 1) / 12)); if (w > 0) e.h[i] += (c.h + roadLift(c.r) - 0.19 - e.h[i]) * w * w * (3 - 2 * w); } }
  return out;
}
function crossRoads(e, idx) {
  for (let i = 0; i < e.x.length - 1; i++) {
    const x = (e.x[i] + e.x[i + 1]) / 2, z = (e.z[i] + e.z[i + 1]) / 2, dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], y = (e.h[i] + e.h[i + 1]) / 2, seen = new Set();
    idx.each(x, z, (r, j, u, d, h) => {
      if (d > 14 || r.brunnel || Math.abs(h - y) > 3 || seen.has(r)) return; const ex = r.x[j + 1] - r.x[j], ez = r.z[j + 1] - r.z[j], den = dx * ez - dz * ex; if (Math.abs(den) < 0.3 * Math.hypot(dx, dz) * Math.hypot(ex, ez)) return;
      const fx = r.x[j] - e.x[i], fz = r.z[j] - e.z[i], t = (fx * ez - fz * ex) / den, v = (fx * dz - fz * dx) / den; if (t < 0 || t > 1 || v < 0 || v > 1) return; seen.add(r); e.cross.push({ x: e.x[i] + dx * t, z: e.z[i] + dz * t, h: r.h[j] + (r.h[j + 1] - r.h[j]) * v, w: r.prof.width / 2, r });
    });
  }
}

// ------------------------------------------------------------------ alles bauen
// c: { edges, yards, rails (Suchraster aller Gleise), T, k, E, tx, ty, size, wx0, wz0, hAt, terrainFn, roads, wide, plots, urbanAt, covered,
//      R (Region), lht, platAt(x, z), track, st, det (nur in der Nähe), pave, coll, gates }
export function buildTracks(c) {
  const { edges, yards, rails, size, wx0, wz0, hAt, wide, plots, covered, track, st, det, pave, coll } = c, R = c.R || {}, sys = c.sys || {}, all = edges.concat(yards);
  const own = (x, z) => x >= 0 && z >= 0 && x < size && z < size, blocked = onRoadway(wide);
  const ends = new Map(); for (const e of edges) for (const k of [e.keyA, e.keyB]) { let n = ends.get(k); if (!n) ends.set(k, n = { air: 0, land: 0 }); if (e.bridge) n.air++; else n.land++; }   // Brücken- und Bodengleise je Knoten

  // Gleise, die die Querlinie durch (x, z) schneiden: [{ s: Abstand (rechts +), e, i, t, y, par }]
  function lateral(x, z, rx, rz, h, r, tol = 1.6) {
    const out = [], seen = new Set();
    for (let a = -r; ; a = Math.min(r, a + 12)) {
      const g = rails.g.at(x + rx * a, z + rz * a);
      if (g) for (const q of g) {
        if (seen.has(q)) continue; seen.add(q); const e = q.e, i = q.i; if (!e.h) continue; const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], den = dx * rz - dz * rx; if (Math.abs(den) < 1e-6) continue;
        const t = ((x - e.x[i]) * rz - (z - e.z[i]) * rx) / den; if (t < 0 || t > 1) continue; const s = (e.x[i] + dx * t - x) * rx + (e.z[i] + dz * t - z) * rz; if (Math.abs(s) > r) continue;
        const y = e.h[i] + (e.h[i + 1] - e.h[i]) * t; if (Math.abs(y - h) <= tol) out.push({ s, e, i, t, y, par: Math.abs(den) / (Math.hypot(dx, dz) || 1) });
      }
      if (a >= r) break;
    }
    return out.sort((a, b) => a.s - b.s);
  }
  const half = (d) => d < 3.5 ? 1.76 : d / 2 + 0.02;   // bis hierhin gehört der Schotter zum eigenen Gleis

  // Weltlinien: Richtung auf 15° gerundet, damit Nachbargleise dieselben Linien treffen. Liefert die Schnittstellen einer Kante
  function lines(e, cum, step, off = 0) {
    const out = [];
    for (let i = 0; i < e.x.length - 1; i++) {
      const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], l = Math.hypot(dx, dz); if (l < 0.01) continue; let q = Math.round(Math.atan2(dz, dx) / (Math.PI / 12)); q = ((q % 12) + 12) % 12; const a = q * Math.PI / 12, ca = Math.cos(a), sa = Math.sin(a);
      const p0 = (wx0 + e.x[i]) * ca + (wz0 + e.z[i]) * sa - off, p1 = p0 + dx * ca + dz * sa, lo = Math.min(p0, p1), hi = Math.max(p0, p1);
      for (let n = Math.ceil(lo / step - 1e-9); n * step < hi - 1e-9; n++) { const t = (n * step - p0) / (p1 - p0); out.push({ i, t, d: cum[i] + l * t, n, q, ca, sa, x: e.x[i] + dx * t, z: e.z[i] + dz * t, y: e.h[i] + (e.h[i + 1] - e.h[i]) * t }); }
    }
    return out.sort((a, b) => a.d - b.d);
  }

  const chains = new Map();   // Brückenketten mit Tragwerk: Kette → [von, bis)-Abschnitte dieser Kachel
  all.forEach((e, idx) => {
    if (e.tunnel || e.x.length < 2) return; const n = e.x.length, F = frames(e.x, e.z), cum = new Float32Array(n); for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(e.x[i] - e.x[i - 1], e.z[i] - e.z[i - 1]);
    e.F = F; e.cum = cum; e.lift3 = (idx % 3) * 0.007;
    // Nachbargleise links und rechts (Abstand der Achsen, 0 = frei)
    const nl = e.nl = new Float32Array(n), nr = e.nr = new Float32Array(n);
    for (let i = 0; i < n; i++) for (const q of lateral(e.x[i], e.z[i], F.rx[i], F.rz[i], e.h[i], 7.6)) { const a = Math.abs(q.s); if (q.e === e || q.par < 0.8 || a < 0.3) continue; const N = q.s < 0 ? nl : nr; if (!N[i] || a < N[i]) N[i] = a; }
    if (c.platAt && e.kind !== 3) for (let i = 0; i < n; i++) for (const sd of [-1, 1]) { const N = sd < 0 ? nl : nr; if (!N[i] && (c.platAt(e.x[i] + F.rx[i] * sd * 2.3, e.z[i] + F.rz[i] * sd * 2.3) || c.platAt(e.x[i] + F.rx[i] * sd * 3.1, e.z[i] + F.rz[i] * sd * 3.1))) N[i] = 3.56; }
    for (const N of [nl, nr]) { if (e.clipA || e.yard) N[0] = N[0] || N[1] || 0; if (e.clipB || e.yard) N[n - 1] = N[n - 1] || N[n - 2] || 0; }
  });
  electrify();
  for (const e of all) { if (!e.F) continue; bed(e); if (e.kind !== 3) rail2(e); if (e.bridge) bridge(e); else dam(e); if (e.cross && e.cross.length) inRoad(e); }
  mains();
  portals(); overhead(); tramWires(); crossings();
  return;

  // ---- Gleisbett
  function bed(e) {
    const { F, cum, nl, nr } = e, n = e.x.length, tram = e.kind === 3, slot = e.emb ? SLOT.STREET : e.zone ? SLOT.PAVE : tram ? (grassy(e) ? SLOT.GRASS : SLOT.MAIN) : e.yard || e.service === 'spur' || e.dsl ? SLOT.OLD : SLOT.MAIN, y0 = (e.emb || e.zone ? 0.03 : tram ? railTop(e) - 0.02 : BED) + e.lift3 * (e.emb ? 0.3 : 1), col = e.yard ? [0.9, 0.87, 0.83] : [1, 1, 1]; let pr = null;
    for (let i = 0; i < n; i++) {
      const L = nl[i], Q = nr[i], side = (d) => {
        if (e.emb) return [[1.18, 0]]; if (e.zone) return d ? [[Math.max(1.3, half(d) - 0.03), 0], [Math.max(1.32, half(d)), 0], [Math.max(1.33, half(d) + 0.01), 0]] : [[1.8, 0], [2.6, -0.06], [2.68, -0.4]]; if (tram) return d ? [[Math.max(1.3, half(d) - 0.03), 0], [Math.max(1.32, half(d)), 0]] : [[1.42, 0], [1.56, -0.5]];
if (d) { const h = half(d), m = Math.min(2.05, h - 0.02); return [[Math.min(1.7, m - 0.02), 0], [m, 0], [h, 0]]; } return e.bridge ? [[1.72, 0], [1.9, -0.03], [2.1, -0.06]] : [[1.74, 0], [2.1, -0.16], [2.52, -0.38]];   // immer gleich viele Punkte je Seite
      };
      const S = side(L).reverse().map(([o, y]) => [-o, y]).concat(side(Q)), v = cum[i] / RAIL_LEN, cur = [];
      for (const [o, y] of S) { const ny = y < -0.1 ? 0.9 : 1, nn = y < -0.1 ? Math.sign(o) * 0.42 : 0; cur.push(track.v(e.x[i] + F.rx[i] * o * F.sc[i], e.h[i] + y0 + y, e.z[i] + F.rz[i] * o * F.sc[i], F.rx[i] * nn, ny, F.rz[i] * nn, railU(slot, o), v, col[0], col[1], col[2])); }
      if (pr) for (let a = 0; a + 1 < cur.length; a++) track.i.push(pr[a], pr[a + 1], cur[a], pr[a + 1], cur[a + 1], cur[a]);
      pr = cur;
    }
  }
  function grassy(e) { const m = e.x.length >> 1, u = c.urbanAt(e.x[m], e.z[m]); return !!R.eu && u > 0.08 && u < 0.8 && hash32(Math.floor((wx0 + size / 2) / 9000), Math.floor((wz0 + size / 2) / 9000), 5) < 0.62; }
  // ---- Schienen als erhabene Bänder (Spurweite 1,435 m), Flanken rostbraun; U-Bahn mit Stromschiene
  function rail2(e) {
    const { F } = e, n = e.x.length, top = railTop(e), col = e.yard ? C.headOld : C.head; st.mat = M.PLAIN;
    for (const side of [-1, 1]) {
      let p = null;
      for (let i = 0; i < n; i++) {
        const o = 0.7535 * side * F.sc[i], w = 0.036, rx = F.rx[i], rz = F.rz[i], x = e.x[i] + rx * o, z = e.z[i] + rz * o, yt = e.h[i] + top, yf = e.h[i] + BED + 0.02;
        const q = [st.v(x - rx * w, yt, z - rz * w, 0, 1, 0, 0, 0, ...col), st.v(x + rx * w, yt, z + rz * w, 0, 1, 0, 0, 0, ...col), st.v(x - rx * w, yt, z - rz * w, -rx, 0, -rz, 0, 0, ...C.rust), st.v(x + rx * w, yt, z + rz * w, rx, 0, rz, 0, 0, ...C.rust), st.v(x - rx * w * 2, yf, z - rz * w * 2, -rx * 0.8, 0.6, -rz * 0.8, 0, 0, ...C.rust), st.v(x + rx * w * 2, yf, z + rz * w * 2, rx * 0.8, 0.6, rz * 0.8, 0, 0, ...C.rust)];
        if (p) st.i.push(p[0], p[1], q[1], p[0], q[1], q[0], p[4], p[2], q[2], p[4], q[2], q[4], p[3], p[5], q[5], p[3], q[5], q[3]); p = q;
      }
    }
    if (e.kind === 2 && sys.third2 || e.kind === 1 && sys.third1 && !e.yard) { let p = null; for (let i = 0; i < n; i++) { const o = 1.48 * F.sc[i], x = e.x[i] + F.rx[i] * o, z = e.z[i] + F.rz[i] * o, y = e.h[i], q = [det.v(x - F.rx[i] * 0.09, y + 0.36, z - F.rz[i] * 0.09, 0, 1, 0, 0, 0, ...C.third), det.v(x + F.rx[i] * 0.09, y + 0.36, z + F.rz[i] * 0.09, 0, 1, 0, 0, 0, ...C.third), det.v(x - F.rx[i] * 0.09, y + 0.16, z - F.rz[i] * 0.09, -F.rx[i], 0, -F.rz[i], 0, 0, ...C.third), det.v(x + F.rx[i] * 0.09, y + 0.16, z + F.rz[i] * 0.09, F.rx[i], 0, F.rz[i], 0, 0, ...C.third)]; if (p) det.i.push(p[0], p[1], q[1], p[0], q[1], q[0], p[2], p[0], q[0], p[2], q[0], q[2], p[1], p[3], q[3], p[1], q[3], q[1]); p = q; } }
  }
  // Gleis in der Fahrbahn (Bahnübergang): Platten mit Rillenschienen bündig über dem Belag
  function inRoad(e) {
    if (e.emb || e.zone) return; const { cum } = e, n = e.x.length;
    for (const x of e.cross) {
      let b = null; for (let i = 0; i < n - 1; i++) { const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], l2 = dx * dx + dz * dz, t = l2 ? Math.max(0, Math.min(1, ((x.x - e.x[i]) * dx + (x.z - e.z[i]) * dz) / l2)) : 0, d = Math.hypot(e.x[i] + dx * t - x.x, e.z[i] + dz * t - x.z); if (!b || d < b.d) b = { d, s: cum[i] + Math.sqrt(l2) * t }; }
      const a0 = Math.max(0, b.s - x.w - 0.4), a1 = Math.min(cum[n - 1], b.s + x.w + 0.4), m = Math.max(1, Math.ceil((a1 - a0) / 5)), y = x.h + roadLift(x.r) + 0.014; let p = null; if (a1 - a0 < 0.5) continue;
      for (let q = 0; q <= m; q++) { const P = at(e, a0 + (a1 - a0) * q / m), v = (a0 + (a1 - a0) * q / m) / RAIL_LEN, cur = [-1.4, 1.4].map(o => track.v(P.x + P.rx * o, y, P.z + P.rz * o, 0, 1, 0, railU(SLOT.STREET, o * 0.86), v, 0.8, 0.8, 0.8)); if (p) track.i.push(p[0], p[1], cur[0], p[1], cur[1], cur[0]); p = cur; }
    }
  }
  function at(e, d) {
    const { cum, F } = e, n = e.x.length; let i = 0; while (i < n - 2 && cum[i + 1] < d) i++; const t = Math.max(0, Math.min(1, (d - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i]))), l = Math.hypot(e.x[i + 1] - e.x[i], e.z[i + 1] - e.z[i]) || 1, dx = (e.x[i + 1] - e.x[i]) / l, dz = (e.z[i + 1] - e.z[i]) / l, mix = (a) => a[i] + (a[i + 1] - a[i]) * t;
    let rx = mix(F.rx), rz = mix(F.rz); const r = Math.hypot(rx, rz) || 1; rx /= r; rz /= r; return { x: mix(e.x), z: mix(e.z), h: mix(e.h), dx, dz, rx, rz, i, t, cd: e.cd ? mix(e.cd) : -1 };
  }

  // ---- Damm: Böschung oder Stützmauer, wo das Gleis über dem Gelände liegt
  function dam(e) {
    if (e.emb) return; const { F, nl, nr } = e, n = e.x.length, w = e.zone ? 2.55 : e.kind === 3 ? 1.55 : 2.5, dy = e.zone ? -0.1 : e.kind === 3 ? -0.4 : -0.33;
    for (const sd of [-1, 1]) {
      const N = sd < 0 ? nl : nr, P = (i, o, y) => [e.x[i] + F.rx[i] * o * sd * F.sc[i], y, e.z[i] + F.rz[i] * o * sd * F.sc[i]];
      for (let i = 0; i < n - 1; i++) {
        const j = i + 1; if (N[i] && N[j]) continue; const a = P(i, w, e.h[i] + dy), b = P(j, w, e.h[j] + dy), ta = hAt(a[0], a[2]), tb = hAt(b[0], b[2]), da = a[1] - ta, db = b[1] - tb; if (da < 0.22 && db < 0.22) continue;
        const fa = P(i, w + Math.max(0.2, da * 1.5), 0), fb = P(j, w + Math.max(0.2, db * 1.5), 0), mx = (fa[0] + fb[0]) / 2, mz = (fa[2] + fb[2]) / 2; let wallUp = false;
        if (Math.max(da, db) > 1) { if (plots.at(mx, mz)) wallUp = true; else wide.each(mx, mz, (r, q, u, d, h) => { if (d < r.prof.width / 2 + 0.6 && Math.abs(h - (ta + tb) / 2) < 2) wallUp = true; }); }
        if (wallUp) {
          const o = w + 0.12, A = P(i, o, 0), B = P(j, o, 0), ga = hAt(A[0], A[2]) - 0.6, gb = hAt(B[0], B[2]) - 0.6, nx = F.rx[i] * sd, nz = F.rz[i] * sd, old = hash32(Math.round((wx0 + A[0]) / 400), Math.round((wz0 + A[2]) / 400), 3) < 0.5; st.mat = old ? M.BRICK : M.CONCRETE;
          quad(st, [A[0], ga, A[2]], [B[0], gb, B[2]], [B[0], e.h[j] + 0.35, B[2]], [A[0], e.h[i] + 0.35, A[2]], [nx, 0, nz], old ? C.brick : C.concrete); st.mat = M.CONCRETE; beam(st, [A[0], e.h[i] + 0.36, A[2]], [B[0], e.h[j] + 0.36, B[2]], 0.42, 0.16, C.fascia, null); if (Math.max(da, db) > 1.6) railing(A, B, e.h[i] + 0.44, e.h[j] + 0.44);
        } else { const sb = c.soil || st; sb.mat = M.GRASS; quad(sb, a, b, [fb[0], Math.min(b[1], hAt(fb[0], fb[2])) - 0.12, fb[2]], [fa[0], Math.min(a[1], hAt(fa[0], fa[2])) - 0.12, fa[2]], [F.rx[i] * sd * 0.5, 0.86, F.rz[i] * sd * 0.5], C.slope); }
      }
    }
  }
  function railing(A, B, ya, yb) {
    const l = Math.hypot(B[0] - A[0], B[2] - A[2]); if (l < 0.2) return; det.mat = M.METAL; const m = Math.max(1, Math.round(l / 2.4));
    beam(det, [A[0], ya + 1.0, A[2]], [B[0], yb + 1.0, B[2]], 0.06, 0.06, C.rail, null); beam(det, [A[0], ya + 0.5, A[2]], [B[0], yb + 0.5, B[2]], 0.04, 0.04, C.rail, null);
    for (let q = 0; q < m; q++) { const t = (q + 0.5) / m, x = A[0] + (B[0] - A[0]) * t, z = A[2] + (B[2] - A[2]) * t, y = ya + (yb - ya) * t; beam(det, [x, y, z], [x, y + 1.0, z], 0.06, 0.06, C.rail, null); }
  }

  // ---- Brücken
  function styleOf(e) {
    const ch = e.info && e.info.chain; if (!ch) return { t: 'slab', T: 0.9, H: 4, ch: null, under: [], col: PAINT[1] }; if (ch.rs) return ch.rs;
    const s = ch.style || { type: 'slab', seed: 0.5 }, hs = []; let H = 0; for (let i = 0; i < ch.prof.length; i++) { const h = ch.prof[i] - ch.terr[i]; hs.push(h); H = Math.max(H, h); } hs.sort((a, b) => a - b); const med = hs[Math.floor(hs.length * 0.6)] || 0, L = ch.L, under = ch.under || [], seed = s.seed ?? 0.5, water = ch.water && ch.water.runs.length;
    let t = 'box', T = Math.max(1.1, Math.min(2.6, 1 + H * 0.05));
    if (s.main && (s.type === 'truss' || s.type === 'arch')) { t = s.type; T = 1.2; } else if (L < 46) { t = seed < 0.55 ? 'girder' : 'slab'; T = t === 'girder' ? 0.55 : 0.9; }
    else if (e.kind === 2) { t = 'steel'; T = 0.7; } else if (R.old && !water && L > 90 && med > 3.2 && med < 13 && under.length > L / 420) { t = 'masonry'; T = 1; }
    return ch.rs = { t, T, H, med, ch, under, water, L, seed, main: s.main, col: PAINT[Math.floor(seed * 977) % PAINT.length] };
  }
  function bridge(e) {
    const { F, nl, nr } = e, n = e.x.length, S = styleOf(e), W = HW[e.kind] + 0.85, T = S.T, oL = new Float32Array(n), oR = new Float32Array(n); for (let i = 0; i < n; i++) { oL[i] = nl[i] ? half(nl[i]) : W; oR[i] = nr[i] ? half(nr[i]) : W; }
    e.oL = oL; e.oR = oR; e.S = S; const P = (i, o, y) => [e.x[i] + F.rx[i] * o * F.sc[i], e.h[i] + y, e.z[i] + F.rz[i] * o * F.sc[i]], ch = S.ch, steel = S.t === 'girder' || S.t === 'steel' || S.t === 'truss' || S.t === 'arch';
    for (let i = 0; i < n - 1; i++) {
      const j = i + 1; st.mat = steel ? M.PLAIN : M.CONCRETE; if (S.t !== 'masonry') quad(st, P(i, -oL[i], -T), P(j, -oL[j], -T), P(j, oR[j], -T), P(i, oR[i], -T), [0, -1, 0], steel ? S.col.map(v => v * 0.8) : C.under);
      for (const sd of [-1, 1]) {
        const N = sd < 0 ? nl : nr, O = sd < 0 ? oL : oR; if (N[i] && N[j]) continue; const nrm = [F.rx[i] * sd, 0, F.rz[i] * sd];
        if (S.t === 'masonry') { st.mat = M.BRICK; quad(st, P(i, sd * O[i], -0.3), P(j, sd * O[j], -0.3), P(j, sd * O[j], 0.95), P(i, sd * O[i], 0.95), nrm, C.brick); quad(st, P(i, sd * (O[i] - 0.36), 0), P(j, sd * (O[j] - 0.36), 0), P(j, sd * (O[j] - 0.36), 0.95), P(i, sd * (O[i] - 0.36), 0.95), nrm.map(v => -v), C.brick); st.mat = M.PLAIN; beam(st, P(i, sd * (O[i] - 0.18), 1), P(j, sd * (O[j] - 0.18), 1), 0.5, 0.14, C.stone, null); beam(st, P(i, sd * (O[i] + 0.04), -0.32), P(j, sd * (O[j] + 0.04), -0.32), 0.3, 0.26, C.stone, null); st.mat = M.CONCRETE; quad(st, P(i, sd * 2.05, 0.06), P(j, sd * 2.05, 0.06), P(j, sd * O[j], 0.06), P(i, sd * O[i], 0.06), [0, 1, 0], C.concrete); continue; }
        if (steel) {   // vollwandige Träger mit Aussteifungen
          st.mat = M.PLAIN; const up = S.t === 'girder' ? 0.95 : 0.35; quad(st, P(i, sd * O[i], -T - 0.35), P(j, sd * O[j], -T - 0.35), P(j, sd * O[j], up), P(i, sd * O[i], up), nrm, S.col); beam(st, P(i, sd * O[i], up), P(j, sd * O[j], up), 0.42, 0.07, S.col, null); beam(st, P(i, sd * O[i], -T - 0.35), P(j, sd * O[j], -T - 0.35), 0.42, 0.07, S.col, null);
          const l = Math.hypot(e.x[j] - e.x[i], e.z[j] - e.z[i]), m = Math.max(1, Math.round(l / 1.7)); det.mat = M.PLAIN; for (let q = 0; q < m; q++) { const t = (q + 0.5) / m, a = P(i, sd * (O[i] + 0.06), 0), b = P(j, sd * (O[j] + 0.06), 0), x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t; beam(det, [x, y - T - 0.32, z], [x, y + up - 0.03, z], 0.1, 0.14, S.col, [F.rz[i], -F.rx[i]]); }
          st.mat = M.CONCRETE; quad(st, P(i, sd * 2.05, 0), P(j, sd * 2.05, 0), P(j, sd * O[j], 0), P(i, sd * O[i], 0), [0, 1, 0], C.under); if (S.t !== 'girder') railing(P(i, sd * (O[i] - 0.05), 0), P(j, sd * (O[j] - 0.05), 0), e.h[i] + up, e.h[j] + up); continue;
        }
        // Betonkappe mit Gehweg, Gesims, Geländer
        st.mat = M.CONCRETE; quad(st, P(i, sd * 2.1, 0.24), P(j, sd * 2.1, 0.24), P(j, sd * O[j], 0.24), P(i, sd * O[i], 0.24), [0, 1, 0], C.concrete); quad(st, P(i, sd * 2.1, -0.1), P(j, sd * 2.1, -0.1), P(j, sd * 2.1, 0.24), P(i, sd * 2.1, 0.24), nrm.map(v => -v), C.concrete);
        quad(st, P(i, sd * O[i], -0.5), P(j, sd * O[j], -0.5), P(j, sd * O[j], 0.24), P(i, sd * O[i], 0.24), nrm, C.fascia); quad(st, P(i, sd * O[i] * 0.86, -T), P(j, sd * O[j] * 0.86, -T), P(j, sd * O[j], -0.5), P(i, sd * O[i], -0.5), [nrm[0] * 0.9, -0.4, nrm[2] * 0.9], C.under);
        railing(P(i, sd * (O[i] - 0.1), 0), P(j, sd * (O[j] - 0.1), 0), e.h[i] + 0.24, e.h[j] + 0.24);
      }
    }
    if (!ch) return;
    if (S.main && (S.t === 'truss' || S.t === 'arch')) { let r = chains.get(ch); if (!r) chains.set(ch, r = []); r.push([Math.min(e.cd[0], e.cd[n - 1]), Math.max(e.cd[0], e.cd[n - 1])]); }
    if (S.t === 'masonry') arches(e, S); else piers(e, S);
    // Widerlager an den Enden der Brücke
    for (const [i, dir] of [[0, 1], [n - 1, -1]]) {
      const d = e.cd[i]; if (d > 0.6 && d < S.L - 0.6) continue; if (!own(e.x[i], e.z[i])) continue; const y = e.h[i] - 0.25, g = hAt(e.x[i], e.z[i]); if (y - g < 0.5) continue;
      if (!stump(e, i)) continue;   // Weiche mitten auf der Brücke: kein Widerlager
 const j = i + dir, l = Math.hypot(e.x[j] - e.x[i], e.z[j] - e.z[i]) || 1, dx = (e.x[j] - e.x[i]) / l * dir, dz = (e.z[j] - e.z[i]) / l * dir, s = dir > 0 ? 1 : -1; st.mat = S.t === 'girder' || S.t === 'masonry' ? M.BRICK : M.CONCRETE; const col = st.mat === M.BRICK ? C.brick : C.concrete;
      const m = (oR[i] - oL[i]) / 2, w = oL[i] + oR[i], bx = e.x[i] + F.rx[i] * m - dx * s * 0.7, bz = e.z[i] + F.rz[i] * m - dz * s * 0.7; if ([-0.4, 0, 0.4].some(q => blocked(bx + F.rx[i] * w * q, bz + F.rz[i] * w * q, g - 1, y, -0.1))) continue; beam(st, [bx, g - 1, bz], [bx, y, bz], w, 1.4, col, [F.rx[i], F.rz[i]]);
      for (const sd of [-1, 1]) { if ((sd < 0 ? nl : nr)[i]) continue; const o = sd * ((sd < 0 ? oL : oR)[i] + 0.1), ax = e.x[i] + F.rx[i] * o, az = e.z[i] + F.rz[i] * o, ex = ax - dx * s * 5.5 + F.rx[i] * sd * 2.4, ez = az - dz * s * 5.5 + F.rz[i] * sd * 2.4; quad(st, [ax, g - 1, az], [ex, g - 1, ez], [ex, g + (y - g) * 0.25, ez], [ax, y + 0.3, az], null, col); }
    }
  }
  function onLane(x, z, y, self) { let hit = false; wide.each(x, z, (r, i, u, d, h) => { if (!hit && r !== self && Math.abs(h - y) < 2 && d < r.prof.width / 2 + 0.2) hit = true; }); return hit; }
  // Endet die Brücke hier wirklich? (nicht an einer Weiche, hinter der sie weitergeht)
  function stump(e, i) { const q = ends.get(i ? e.keyB : e.keyA); return !q || q.air < 2 || q.land > 0; }
  function inside(list, d, m = 0) { return list.find(o => d > o[0] - m && d < o[1] + m); }
  // Pfeiler auf den Weltlinien; nie auf Straßen oder Gleisen unter der Brücke
  function piers(e, S) {
    const step = S.t === 'steel' ? 14 : S.H > 14 ? 34 : S.H > 8 ? 28 : 21, L = S.L, D = [], n = e.x.length; if (L < 24 && S.H < 7) return;
    for (const q of lines(e, e.cum, step)) { const cd = at(e, q.d).cd; if (cd < 5 || cd > L - 5 || inside(S.under, cd, 0.9) || inMain(S, cd)) continue; D.push(q.d); }
    const c0 = Math.min(e.cd[0], e.cd[n - 1]), c1 = Math.max(e.cd[0], e.cd[n - 1]), extra = []; for (const u of S.under) if (u[1] - u[0] > 11) extra.push(u[0] - 1, u[1] + 1); if (S.main) for (const m of S.ch.style.mains || [S.main]) extra.push(m.d0, m.d1);
    for (const cd of extra) { if (cd < Math.max(5, c0) || cd > Math.min(L - 5, c1) || inside(S.under, cd)) continue; const d = e.cum[n - 1] * (cd - e.cd[0]) / ((e.cd[n - 1] - e.cd[0]) || 1); if (d >= 0 && d <= e.cum[n - 1] && !D.some(v => Math.abs(v - d) < 6)) D.push(d); }
    // Pfeiler auf einer Straße, die schräg oder längs unter der Brücke liegt: ein Stück weiter, sonst weglassen
    const clash = (d) => { const p = at(e, d), i = p.i, y1 = p.h - S.T, y0 = hAt(p.x, p.z) - 0.7, X = (o) => blocked(p.x + p.rx * o, p.z + p.rz * o, y0, y1, 0.9); if (S.t === 'steel') return (X(-1.5) ? 1 : 0) + (X(1.5) ? 1 : 0); const l = -(e.oL[i] || 0) + 0.75, r = (e.oR[i] || 0) - 0.75; let c = 0; for (let o = l; o < r + 0.4; o += 1) if (X(Math.min(r, o))) c++; return c; };
    for (const d00 of D) {
      let d = d00, bad = clash(d); if (bad) { for (const v of [2, -2, 4, -4, 6, -6, 8, -8]) { const dd = d00 + v; if (dd < 0.5 || dd > e.cum[n - 1] - 0.5) continue; const cd = at(e, dd).cd; if (cd < 5 || cd > L - 5 || inside(S.under, cd, 0.9) || inMain(S, cd)) continue; const q = clash(dd); if (q < bad) { bad = q; d = dd; if (!q) break; } } if (bad && S.t !== 'steel') continue; }
      const p = at(e, d), i = p.i, a = e.oL[i] + (e.oL[i + 1] - e.oL[i]) * p.t, b = e.oR[i] + (e.oR[i + 1] - e.oR[i]) * p.t, wr = S.water && S.ch.water.runs.find(r => p.cd >= r.d0 - 2 && p.cd <= r.d1 + 2), yT = p.h - S.T - (S.t === 'steel' || S.t === 'truss' || S.t === 'arch' ? 0.3 : 0), y0 = wr ? wr.level - 2.5 : hAt(p.x, p.z) - 0.7; if (yT - y0 < 1.4) continue;
      const fl = !e.nl[i], fr = !e.nr[i], l = a - (fl ? 0.75 : -0.01), r = b - (fr ? 0.75 : -0.01), m = (r - l) / 2, x = p.x + p.rx * m, z = p.z + p.rz * m;
      if (S.t === 'steel') { st.mat = M.PLAIN; for (const o of [-1.5, 1.5]) { if (bad && blocked(p.x + p.rx * o, p.z + p.rz * o, y0, yT, 0.9)) continue; beam(st, [p.x + p.rx * o, y0, p.z + p.rz * o], [p.x + p.rx * o, yT, p.z + p.rz * o], 0.42, 0.42, S.col, [p.rx, p.rz]); foot(p.x + p.rx * o, p.z + p.rz * o, 0.35, y0, yT); } beam(st, [x - p.rx * (l + r) / 2, yT - 0.2, z - p.rz * (l + r) / 2], [x + p.rx * (l + r) / 2, yT - 0.2, z + p.rz * (l + r) / 2], 0.4, 0.7, S.col, null); continue; }
      st.mat = M.CONCRETE; const th = wr ? 2.4 : 1.1 + Math.min(0.9, S.H * 0.04); beam(st, [x, y0, z], [x, yT + 0.02, z], l + r, th, C.concrete, [p.rx, p.rz]); const f = coll.pts.length / 2; coll.off.push(f); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) coll.pts.push(x + p.rx * u * (l + r) / 2 + p.dx * v * th / 2, z + p.rz * u * (l + r) / 2 + p.dz * v * th / 2); coll.h.push(y0, yT);
      if (wr) for (const [on, o] of [[fl, -l], [fr, r]]) if (on) beam(st, [p.x + p.rx * o, y0, p.z + p.rz * o], [p.x + p.rx * o, wr.level + 2, p.z + p.rz * o], 1.7, 1.7, C.concrete, [p.rx + p.dx, p.rz + p.dz]);
    }
  }
  function inMain(S, cd) { if (S.main) for (const m of S.ch.style.mains || [S.main]) if (cd > m.d0 - 4 && cd < m.d1 + 4) return true; return false; }
  function foot(x, z, w, y0, y1) { coll.off.push(coll.pts.length / 2); coll.pts.push(x - w, z - w, x + w, z - w, x + w, z + w, x - w, z + w); coll.h.push(y0, y1); }
  // Große Tragwerke (Bogen, Fachwerk) über je ein oder zwei benachbarte Gleise
  function mains() {
    const cx = { tx: c.tx, ty: c.ty, E: c.E, k: c.k, terrainFn: c.terrainFn, noAbut: true }, list = [];
    for (const [ch, ranges] of chains) { const M = ch.style.mains && ch.style.mains.length ? ch.style.mains : [ch.style.main], p = chainAt(ch, (M[0].d0 + M[0].d1) / 2, cx), f = p.dx < 0 || (p.dx === 0 && p.dz < 0) ? -1 : 1; list.push({ ch, ranges, M, x: p.x, z: p.z, dx: p.dx * f, dz: p.dz * f, f, t: ch.style.type }); }
    const left = new Set(list);
    for (const a of list) {
      if (!left.has(a)) continue; const G = []; for (const b of left) { if (b.t !== a.t || b.M.length !== a.M.length || a.dx * b.dx + a.dz * b.dz < 0.985) continue; const vx = b.x - a.x, vz = b.z - a.z; if (Math.abs(vx * a.dx + vz * a.dz) < 45 && Math.abs(-vx * a.dz + vz * a.dx) < 60) G.push({ b, s: -vx * a.dz + vz * a.dx }); }
      for (const g of G) left.delete(g.b); G.sort((p, q) => p.s - q.s);
      for (let i = 0; i < G.length;) {
        const n = i + 1 < G.length && G[i + 1].s - G[i].s < 5.9 ? 2 : 1, L = G[i], Q = G[i + n - 1], gl = i ? L.s - G[i - 1].s : 99, gr = i + n < G.length ? G[i + n].s - Q.s : 99, o0 = -Math.min(3.5, gl / 2 - 0.05), o1 = Q.s - L.s + Math.min(3.5, gr / 2 - 0.05), ch = L.b.ch;
        for (const m of L.b.M) bridgeStructures(st, { ...ch, skipMain: false, style: { ...ch.style, main: m, piers: [] } }, L.b.ranges, { ...cx, side: L.b.f > 0 ? [o0, o1] : [-o1, -o0] }, 0.05); i += n;
      }
    }
  }
  // Gemauerter Viadukt: Bögen von 11,5 m, in manchen Läden; über Straßen Stahlträger
  function arches(e, S) {
    const B = 11.5, PH = [0.07, 0.1, 0.16, 0.25, 0.36, 0.5, 0.64, 0.75, 0.84, 0.9, 0.93], n = e.x.length, LL = e.cum[n - 1], rise = Math.min(4.6, Math.max(1.2, (S.med - 1.8) * 0.6)), D = new Map(); if (LL < 0.5) return;
    for (let i = 0; i < n; i++) D.set(e.cum[i], null); PH.forEach((f, q) => { for (const l of lines(e, e.cum, B, f * B)) D.set(l.d, { f, k: l.n, q }); });
    const cdAt = (d) => at(e, d).cd, dOf = (cd) => LL * (cd - e.cd[0]) / ((e.cd[n - 1] - e.cd[0]) || 1), U = S.under.slice(), free = [!stump(e, 0), !stump(e, n - 1)], endAt = (cd) => (cd < 1.5 && !free[e.cd[0] < e.cd[n - 1] ? 0 : 1]) || (cd > S.L - 1.5 && !free[e.cd[0] < e.cd[n - 1] ? 1 : 0]);
    // Straßen, die dicht am Ende oder schräg unter dem Viadukt liegen: dort ebenfalls Stahlträger statt Pfeiler
    { let a = null, m = Math.ceil(LL); for (let q = 0; q <= m; q++) { const p = at(e, LL * q / m), w0 = -(e.oL[p.i] || 0), w1 = e.oR[p.i] || 0, on = q < m && [w0, (w0 + w1) / 2, w1].some(o => blocked(p.x + p.rx * o, p.z + p.rz * o, hAt(p.x, p.z) - 0.8, p.h - 1, 0.9)); if (on && a === null) a = p.cd; if (!on && a !== null) { const lo = Math.min(a, p.cd), hi = Math.max(a, p.cd); if (!U.some(u => u[0] - 1 <= lo && u[1] + 1 >= hi)) U.push([lo, hi]); a = null; } } }
    for (const u of U) for (const v of [u[0] - 1.6, u[0], u[1], u[1] + 1.6]) { const d = dOf(v); if (d > 0 && d < LL) D.set(d, D.get(d) || null); }
    // Phase im Bogen an der Stelle d
    const phase = (d) => { const p = at(e, d), dx = e.x[p.i + 1] - e.x[p.i], dz = e.z[p.i + 1] - e.z[p.i], a = ((Math.round(Math.atan2(dz, dx) / (Math.PI / 12)) % 12) + 12) % 12 * Math.PI / 12, v = ((wx0 + p.x) * Math.cos(a) + (wz0 + p.z) * Math.sin(a)) / B; return v; };
    const zone = (d) => { const cd = cdAt(d); if (inside(U, cd)) return 2; if (inside(U, cd, 1.6) || endAt(cd)) return 0; const v = phase(d), f = v - Math.floor(v); return f < 0.07 || f > 0.93 ? 0 : 1; };
    const soffit = (d) => { const v = phase(d), u = Math.max(-1, Math.min(1, (v - Math.floor(v) - 0.5) / 0.43)); return -1.05 - rise * (1 - Math.sqrt(Math.max(0, 1 - u * u * 0.985))); };
    const ds = [...D.keys()].sort((a, b) => a - b), sec = (d) => { const p = at(e, d), i = p.i, a = -(e.oL[i] + (e.oL[i + 1] - e.oL[i]) * p.t), b = e.oR[i] + (e.oR[i + 1] - e.oR[i]) * p.t, X = (o, y) => [p.x + p.rx * o, y, p.z + p.rz * o]; return { p, a, b, X, g: Math.min(hAt(...X2(X(a, 0))), hAt(...X2(X(b, 0)))) - 0.8, fl: !e.nl[i] || !e.nl[i + 1], fr: !e.nr[i] || !e.nr[i + 1] }; }; let last = -1;
    for (let q = 0; q + 1 < ds.length; q++) {
      const d0 = ds[q], d1 = ds[q + 1]; if (d1 - d0 < 0.004) continue; const m = (d0 + d1) / 2, zz = zone(m), A = sec(d0), Z = sec(d1), h0 = A.p.h, h1 = Z.p.h, eps = Math.min(0.01, (d1 - d0) / 4), y0 = zz === 0 ? A.g : zz === 2 ? h0 - 1.15 : h0 + soffit(d0 + eps), y1 = zz === 0 ? Z.g : zz === 2 ? h1 - 1.15 : h1 + soffit(d1 - eps);
      if (zz) { st.mat = zz === 2 ? M.PLAIN : M.BRICK; quad(st, A.X(A.a, y0), Z.X(Z.a, y1), Z.X(Z.b, y1), A.X(A.b, y0), [0, -1, 0], zz === 2 ? S.col : C.brickIn); }
      for (const [on, sd] of [[A.fl, 'a'], [A.fr, 'b']]) if (on) { const s = sd === 'a' ? -1 : 1; st.mat = zz === 2 ? M.PLAIN : M.BRICK; quad(st, A.X(A[sd], y0), Z.X(Z[sd], y1), Z.X(Z[sd], h1 - 0.25), A.X(A[sd], h0 - 0.25), [A.p.rx * s, 0, A.p.rz * s], zz === 2 ? S.col : C.brick); if (zz === 1 && !e.kind) shop(d0, d1, A, Z, y0, y1, sd, s); }
      if (last >= 0 && last !== zz) { st.mat = M.BRICK; const lo = A.g, hi = zz === 1 || last === 1 ? h0 + soffit(d0 + (zz === 1 ? eps : -eps)) : h0 - 1.15; quad(st, A.X(A.a, lo), A.X(A.b, lo), A.X(A.b, hi), A.X(A.a, hi), [A.p.dx * (zz ? 1 : -1), 0, A.p.dz * (zz ? 1 : -1)], C.brickIn); }
      last = zz;
      if (zz === 0) { coll.off.push(coll.pts.length / 2); for (const v of [A.X(A.a, 0), A.X(A.b, 0), Z.X(Z.b, 0), Z.X(Z.a, 0)]) coll.pts.push(v[0], v[2]); coll.h.push(A.g, h0 - 1); }
    }
    // Ladenfront im Bogen, 0,5 m hinter der Wand
    function shop(d0, d1, A, Z, y0, y1, sd, s) {
      const v = phase((d0 + d1) / 2), k = Math.floor(v), ga = A.g + 0.85, gz = Z.g + 0.85; if (S.med < 4.4 || hash32(k, Math.round(wx0 / 500), 7) > 0.55) return; const la = at(e, d0), cdm = la.cd, w = 0.86 * B; if (inside(U, cdm, w)) return;
      const i = (d) => (phase(d) - k - 0.07) * B / 4 / 4, va = Math.floor(hash32(k, 3, 9) * 4), n = [A.p.rx * s, 0, A.p.rz * s], a = A.X(A[sd] - s * 0.5, 0), z = Z.X(Z[sd] - s * 0.5, 0), H = 4.2, ta = Math.min(H, y0 - ga), tz = Math.min(H, y1 - gz), u0 = i(d0 + 1e-3), u1 = i(d1 - 1e-3), V = (t) => (va + 0.004 + 0.992 * t / H) / 4, f = s > 0 ? [u0, u1] : [-u0, -u1]; if (ta < 0.1 && tz < 0.1) return;
      pave.mat = M.G_SHOP; const b = pave.count; pave.v(a[0], ga, a[2], ...n, f[0], V(0), ...C.stone); pave.v(z[0], gz, z[2], ...n, f[1], V(0), ...C.stone); pave.v(z[0], gz + tz, z[2], ...n, f[1], V(tz), ...C.stone); pave.v(a[0], ga + ta, a[2], ...n, f[0], V(ta), ...C.stone);
      // Blickrichtung: die Vorderseite zeigt nach außen (s = +1: rechts der Fahrtrichtung)
      if (s > 0) pave.i.push(b, b + 2, b + 1, b, b + 3, b + 2); else pave.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
      if (y0 - ga > H || y1 - gz > H) { st.mat = M.PLAIN; quad(st, [a[0], ga + ta, a[2]], [z[0], gz + tz, z[2]], [z[0], y1 + 0.05, z[2]], [a[0], y0 + 0.05, a[2]], n, C.stone); }
    }
  }
  function X2(v) { return [v[0], v[2]]; }

  // ---- Tunnelportale
  function portals() {
    const open = new Set(); for (const e of edges) if (!e.tunnel) { open.add(e.keyA); open.add(e.keyB); }
    for (const e of edges) {
      if (!e.tunnel) continue; const n = e.x.length;
      for (const [i, key] of [[0, e.keyA], [n - 1, e.keyB]]) {
        if (!open.has(key)) continue; const step = i === 0 ? 1 : -1; let m = i; while (m + step >= 0 && m + step < n && e.depth[m] < 4.5) m += step; const m2 = m === i ? m + step : m; let dx = e.x[m2] - e.x[m2 - step], dz = e.z[m2] - e.z[m2 - step]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; c.portals.push({ x: e.x[m], z: e.z[m], y: e.h[m] - 0.1, dx, dz, hw: HW[e.kind] + 0.6, H: 5.4, cover: 6.9, rail: true });
      }
    }
  }

  // ---- Welche Strecken haben Oberleitung? Durchgehend eingleisige Linien ohne Nachbargleis gelten als Dieselstrecke
  function electrify() {
    const id = new Map(), par = []; const find = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }, node = (k) => { let a = id.get(k); if (a === undefined) { a = par.length; par.push(a); id.set(k, a); } return a; }, L = new Map();
    const E = edges.filter(e => e.kind === 0); for (const e of E) par[find(node(e.keyA))] = find(node(e.keyB));
    for (const e of E) { if (e.service || !e.F) continue; const r = find(node(e.keyA)), a = L.get(r) || [0, 0]; for (let i = 1; i < e.x.length; i++) { const l = e.cum[i] - e.cum[i - 1]; a[0] += l; if (e.nl[i] || e.nr[i]) a[1] += l; } L.set(r, a); }
    for (const e of E) { const a = L.get(find(node(e.keyA))); e.dsl = a ? a[0] > 350 && a[1] < a[0] * 0.16 : true; } for (const e of yards) e.dsl = true;
  }
  function wired(e) { return !!e.F && (e.kind === 0 || e.kind === 1 && sys.ownS && !sys.third1) && !e.dsl && e.service !== 'spur'; }
  // Fahrdraht an Querseilen: Straßenbahn, Stadtbahn und U-Bahnen ohne Stromschiene
  function trolley(e) { return e.kind === 3 || e.kind === 1 && !sys.ownS || e.kind === 2 && !sys.third2; }
  function band(b, p, q, hw, vert, rx, rz, col) { const n = b.count; if (vert) { for (const [a, y] of [[p, -hw], [p, hw], [q, hw], [q, -hw]]) b.v(a[0], a[1] + y, a[2], rx, 0, rz, 0, 0, ...col); } else for (const [a, s] of [[p, -hw], [p, hw], [q, hw], [q, -hw]]) b.v(a[0] + rx * s, a[1], a[2] + rz * s, 0, 1, 0, 0, 0, ...col); b.i.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  function overhead() {
    const SP = 58, wy = 5.5;
    for (const e of edges) {
      if (!wired(e)) continue; const { cum, F } = e, LL = cum[e.x.length - 1], ph = (p, i) => { const a = ((Math.round(Math.atan2(e.z[i + 1] - e.z[i], e.x[i + 1] - e.x[i]) / (Math.PI / 12)) % 12) + 12) % 12 * Math.PI / 12, v = ((wx0 + p.x) * Math.cos(a) + (wz0 + p.z) * Math.sin(a)) / SP; return v - Math.floor(v); };
      // Fahrdraht, Tragseil mit Durchhang, Hänger
      const m = Math.max(1, Math.ceil(LL / 9.7)); let q0 = null; det.mat = M.PLAIN;
      for (let q = 0; q <= m; q++) {
        const p = at(e, LL * q / m), u = ph(p, p.i), y = p.h + railTop(e) + wy, ym = y + 0.45 + 1.15 * (2 * u - 1) ** 2, A = [p.x, y, p.z], B = [p.x, ym, p.z];
        if (q0) { band(det, q0.A, A, 0.022, false, p.rx, p.rz, C.wire); band(det, q0.A, A, 0.022, true, p.rx, p.rz, C.wire); band(det, q0.B, B, 0.022, false, p.rx, p.rz, C.wire); band(det, q0.B, B, 0.022, true, p.rx, p.rz, C.wire); }
        if (q && q < m) { const n = det.count, o = 0.012; for (const [s, yy] of [[-o, y], [o, y], [o, ym], [-o, ym]]) det.v(p.x + p.dx * s, yy, p.z + p.dz * s, p.rx, 0, p.rz, 0, 0, ...C.wire); det.i.push(n, n + 1, n + 2, n, n + 2, n + 3); } q0 = { A, B };
      }
      if (e.service === 'crossover') continue;
      let prev = -99;
      for (const q of lines(e, cum, SP)) {
        if (q.d - prev < 26) continue; prev = q.d; const rx = -q.sa, rz = q.ca, G = lateral(q.x, q.z, rx, rz, q.y, 62, 2).filter(o => wired(o.e) && o.par > 0.9 && o.e.service !== 'crossover'); let k = G.findIndex(o => o.e === e && Math.abs(o.s) < 0.3); if (k < 0) continue; if (k > 0 && G[k].s - G[k - 1].s < 16) continue;   // das linke Gleis baut für alle
        const L = [G[k]]; while (k + 1 < G.length && G[k + 1].s - L[L.length - 1].s < 16) { k++; if (G[k].s - L[L.length - 1].s > 1.2) L.push(G[k]); }
        const pt = (s) => [q.x + rx * s, q.z + rz * s]; if (L.filter(o => covered(...pt(o.s))).length > L.length * 0.4) continue; supports(L, pt, rx, rz, q);
      }
    }
  }
  // Masten eines Querschnitts: Ausleger an ein oder zwei Gleisen, sonst Quertragwerk
  function supports(L, pt, rx, rz, q) {
    const free = (s) => { const [x, z] = pt(s); if (!own(x, z) || plots.at(x, z) || covered(x, z)) return false; let ok = true; wide.each(x, z, (r, i, u, d, h) => { if (d < r.prof.width / 2 + 0.5 && Math.abs(h - q.y) < 3) ok = false; }); return ok; }, n = L.length, cand = [];
    const off = (o) => 3.35 + (o.e.bridge ? -0.55 : 0); cand.push({ s: L[0].s - off(L[0]), k: 0 }); for (let i = 0; i + 1 < n; i++) { const g = L[i + 1].s - L[i].s; if (g > 5.7) cand.push({ s: (L[i].s + L[i + 1].s) / 2, k: i + 1 }); } cand.push({ s: L[n - 1].s + off(L[n - 1]), k: n });
    const mast = (s, y, top, lat) => { const [x, z] = pt(s); const g = L.some(o => o.e.bridge) ? y - 0.6 : Math.min(y, hAt(x, z)) - 0.4; st.mat = M.METAL; if (lat) { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) beam(st, [x + (rx * a + q.ca * b) * 0.24, g, z + (rz * a + q.sa * b) * 0.24], [x + (rx * a + q.ca * b) * 0.13, y + top, z + (rz * a + q.sa * b) * 0.13], 0.07, 0.07, C.mast, [rx, rz]); det.mat = M.METAL; for (let h = 0; h < top; h += 1.15) { const w = 0.24 - 0.11 * h / top; for (const b of [-1, 1]) beam(det, [x + (rx * -w + q.ca * b * w), y + h, z + (rz * -w + q.sa * b * w)], [x + (rx * w + q.ca * b * w), y + h + 1.15, z + (rz * w + q.sa * b * w)], 0.035, 0.035, C.mast, [q.ca, q.sa]); } } else beam(st, [x, g, z], [x, y + top, z], 0.2, 0.24, C.mast, [rx, rz]); return [x, z]; };
    const arm = (s, o) => { const y = o.y + 0.2, [x, z] = pt(s), [a, b] = pt(o.s), sg = Math.sign(o.s - s), end = pt(o.s + sg * 0.25); det.mat = M.METAL; beam(det, [x, y + 7.0, z], [a, y + 7.1, b], 0.06, 0.06, C.mast, null); beam(det, [x, y + 5.7, z], [a, y + 7.05, b], 0.06, 0.06, C.mast, null); const mm = pt(s + (o.s - s) * 0.45); beam(det, [mm[0], y + 6.25, mm[1]], [mm[0], y + 5.75, mm[1]], 0.04, 0.04, C.mast, null); beam(det, [mm[0], y + 5.75, mm[1]], [end[0], y + 5.52, end[1]], 0.045, 0.045, C.mast, null); };
    if (n === 1) { const h = hash32(Math.round((wx0 + q.x) / 900), Math.round((wz0 + q.z) / 900), 4) < 0.5 ? 1 : -1; for (const d of [h, -h]) { const s = L[0].s + d * off(L[0]); if (!free(s)) continue; mast(s, L[0].y, 7.6); arm(s, L[0]); return; } return; }
    const ok = cand.filter((o, i) => i === 0 || i === cand.length - 1 ? true : free(o.s)); let a = ok[0], i = 0; const used = [a];
    while (i < ok.length - 1) { let j = i + 1; while (j + 1 < ok.length && ok[j + 1].s - a.s < 38) j++; used.push(ok[j]); i = j; a = ok[j]; }
    // kleine Gruppen bekommen je Gleis einen eigenen Ausleger
    const small = n === 2 || used.length > n; for (let u = 0; u + 1 < used.length; u++) {
      const A = used[u], B = used[u + 1], T = L.slice(A.k, B.k), fa = free(A.s), fb = free(B.s); if (!T.length) continue;
      if (small || T.length <= 2) { if (fa) { mast(A.s, T[0].y, 7.6); arm(A.s, T[0]); } if (fb && T.length > 1) { mast(B.s, T[T.length - 1].y, 7.6); arm(B.s, T[T.length - 1]); } else if (fb && !fa) { mast(B.s, T[0].y, 7.6); arm(B.s, T[0]); } continue; }
      const y = T.reduce((v, o) => v + o.y, 0) / T.length + 0.2, W = B.s - A.s, H = Math.min(13, 8.6 + W * 0.1), sag = Math.min(3.4, W * 0.09); if (fa || u) mast(A.s, y - 0.2, H + 0.4, true); if (u + 2 === used.length && fb) mast(B.s, y - 0.2, H + 0.4, true); det.mat = M.PLAIN;
      const cat = (v) => y + H - sag * 4 * v * (1 - v); let p0 = null; for (let v = 0; v <= 8; v++) { const [x, z] = pt(A.s + W * v / 8), p = [x, cat(v / 8), z]; if (p0) beam(det, p0, p, 0.035, 0.035, C.wire, null); p0 = p; }
      for (const h of [7.15, 5.95]) { const [x0, z0] = pt(A.s), [x1, z1] = pt(B.s); beam(det, [x0, y + h, z0], [x1, y + h, z1], 0.03, 0.03, C.wire, null); } for (const o of T) { const [x, z] = pt(o.s); beam(det, [x, y + 5.95, z], [x, cat((o.s - A.s) / W), z], 0.025, 0.025, C.wire, null); }
    }
  }

  // ---- Straßenbahn: Fahrdraht an Querseilen zwischen Masten auf den Gehwegen oder an Mittelmasten
  function tramWires() {
    for (const e of edges) {
      if (!trolley(e) || e.tunnel || !e.F || e.service === 'spur' || e.yard) continue; const { cum } = e, LL = cum[e.x.length - 1], m = Math.max(1, Math.ceil(LL / 14)); let q0 = null; det.mat = M.PLAIN;
      for (let q = 0; q <= m; q++) { const p = at(e, LL * q / m), A = [p.x, p.h + railTop(e) + 5.6, p.z]; if (q0) { band(det, q0, A, 0.02, false, p.rx, p.rz, C.wire); band(det, q0, A, 0.02, true, p.rx, p.rz, C.wire); } q0 = A; }
      if (e.service) continue; let prev = -99;
      for (const q of lines(e, cum, 31)) {
        if (q.d - prev < 16) continue; prev = q.d; const rx = -q.sa, rz = q.ca, G = lateral(q.x, q.z, rx, rz, q.y, 11, 1.2).filter(o => trolley(o.e) && o.par > 0.85 && !o.e.service), k = G.findIndex(o => o.e === e && Math.abs(o.s) < 0.3); if (k < 0 || (k > 0 && G[k].s - G[k - 1].s < 9)) continue; const L = [G[k]]; for (let a = k + 1; a < G.length; a++) if (G[a].s - L[L.length - 1].s > 1.2 && G[a].s - L[L.length - 1].s < 9) L.push(G[a]);
        const s0 = L[0].s, s1 = L[L.length - 1].s, y = q.y + railTop(e), pt = (s) => [q.x + rx * s, q.z + rz * s], pole = (x, z, h) => { const g = Math.min(y, hAt(x, z)) - 0.4; st.mat = M.METAL; beam(st, [x, g, z], [x, y + h, z], 0.16, 0.16, C.pole, [rx, rz]); }; let A = null, B = null, road = null;
        wide.each(q.x, q.z, (r, i, u, d, h) => { if (Math.abs(h - q.y) < 1 && d < r.prof.width / 2 && (!road || r.prof.rank > road.r.prof.rank)) { const l = Math.hypot(r.x[i + 1] - r.x[i], r.z[i + 1] - r.z[i]) || 1; road = { r, x: r.x[i] + (r.x[i + 1] - r.x[i]) * u, z: r.z[i] + (r.z[i + 1] - r.z[i]) * u, tx: (r.x[i + 1] - r.x[i]) / l, tz: (r.z[i + 1] - r.z[i]) / l }; } });
        const onRoad = (x, z) => { let hit = false; wide.each(x, z, (r, i, u, d, h) => { if (Math.abs(h - q.y) < 2 && d < r.prof.width / 2 + 0.2) hit = true; }); return hit || rails.near(x, z, 1.7); };
        if (road && Math.abs(road.tx * q.ca + road.tz * q.sa) > 0.8) { const w = road.r.prof.width / 2 + 0.75, nx = -road.tz, nz = road.tx, sg = nx * rx + nz * rz > 0 ? 1 : -1; A = [road.x - nx * w * sg, road.z - nz * w * sg]; B = [road.x + nx * w * sg, road.z + nz * w * sg]; }
        else if (L.length === 2 && s1 - s0 > 3.7) { const [x, z] = pt((s0 + s1) / 2); if (!own(x, z) || onRoad(x, z)) continue; pole(x, z, 6.5); det.mat = M.METAL; for (const o of L) { const [a, b] = pt(o.s); beam(det, [x, y + 6.2, z], [a, y + 5.72, b], 0.05, 0.05, C.pole, null); } continue; }
        else { A = pt(s0 - 2.35); B = pt(s1 + 2.35); }
        if (!own(...A) || !own(...B) || onRoad(...A) || onRoad(...B)) continue; if (!plots.at(...A)) pole(...A, 6.9); if (!plots.at(...B)) pole(...B, 6.9); det.mat = M.PLAIN; let p = [A[0], y + 6.7, A[1]]; for (const o of L) { const [a, b] = pt(o.s), n = [a, y + 5.72, b]; beam(det, p, n, 0.025, 0.025, C.wire, null); p = n; } beam(det, p, [B[0], y + 6.7, B[1]], 0.025, 0.025, C.wire, null);
      }
    }
  }

  // ---- Bahnübergänge: Andreaskreuze, Lichtzeichen; die Schrankenbäume bewegt der Hauptthread
  function crossings() {
    const byRoad = new Map(); for (const e of all) if (e.kind <= 1 && !e.emb && !e.zone && e.cross) for (const x of e.cross) { const a = byRoad.get(x.r) || []; a.push({ ...x, e }); byRoad.set(x.r, a); }
    for (const [r, list] of byRoad) {
      while (list.length) {
        const A = [list.shift()]; for (let q = 0; q < A.length; q++) for (let i = list.length - 1; i >= 0; i--) if (Math.hypot(list[i].x - A[q].x, list[i].z - A[q].z) < 16) A.push(list.splice(i, 1)[0]);
        let bi = 0, bd = 1e9; const c0 = A[0]; for (let i = 0; i < r.x.length - 1; i++) { const dx = r.x[i + 1] - r.x[i], dz = r.z[i + 1] - r.z[i], l2 = dx * dx + dz * dz, t = l2 ? Math.max(0, Math.min(1, ((c0.x - r.x[i]) * dx + (c0.z - r.z[i]) * dz) / l2)) : 0, d = Math.hypot(r.x[i] + dx * t - c0.x, r.z[i] + dz * t - c0.z); if (d < bd) { bd = d; bi = i; } }
        let tx = r.x[bi + 1] - r.x[bi], tz = r.z[bi + 1] - r.z[bi]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl; const nx = -tz, nz = tx, S = A.map(o => (o.x - c0.x) * tx + (o.z - c0.z) * tz), s0 = Math.min(...S), s1 = Math.max(...S), main = A.some(o => !o.e.yard && o.e.service !== 'spur'), w = r.prof.width / 2, y = c0.h + roadLift(r), sd = c.lht ? -1 : 1, lrt = !sys.ownS && A.every(o => o.e.kind === 1), bar = main && r.prof.rank >= 3 && !lrt; let sx = 1; { const e = c0.e, m = e.x.length >> 1, dx = e.x[Math.min(m + 1, e.x.length - 1)] - e.x[m], dz = e.z[Math.min(m + 1, e.z.length - 1)] - e.z[m], l = Math.hypot(dx, dz) || 1; sx = Math.max(0.5, Math.abs(tx * dz - tz * dx) / l); }
        for (const [s, dir] of [[s0 - 3.9 / sx, 1], [s1 + 3.9 / sx, -1]]) {
          const px = c0.x + tx * s + nx * dir * sd * (w + 0.8), pz = c0.z + tz * s + nz * dir * sd * (w + 0.8), qx = c0.x + tx * (s - dir * 1.5) + nx * dir * sd * (w + 1.1), qz = c0.z + tz * (s - dir * 1.5) + nz * dir * sd * (w + 1.1); if (!own(px, pz) || plots.at(px, pz) || onLane(px, pz, y, r) || onLane(qx, qz, y, r)) continue;
          // Andreaskreuz am Mast, darunter das Lichtzeichen
          st.mat = M.METAL; const g = Math.min(y, hAt(qx, qz)) - 0.3; beam(st, [qx, g, qz], [qx, y + 3.15, qz], 0.09, 0.09, C.steel, [nx, nz]); det.mat = M.PLAIN; const fx = -tx * dir, fz = -tz * dir, X = qx + fx * 0.09, Z = qz + fz * 0.09;
          for (const f of [-1, 1]) for (const [a, b, col] of [[-0.72, -0.4, C.red], [-0.4, 0.4, C.white], [0.4, 0.72, C.red]]) beam(det, [X + nx * a, y + 2.62 + a * f * 0.62, Z + nz * a], [X + nx * b, y + 2.62 + b * f * 0.62, Z + nz * b], 0.03, 0.17, col, [fx, fz]);
          if (main && (!lrt || r.prof.rank >= 5)) { beam(det, [X, y + 1.35, Z], [X, y + 1.98, Z], 0.36, 0.12, C.black, [nx, nz]); }
          if (bar) { st.mat = M.PLAIN; beam(st, [px, Math.min(y, hAt(px, pz)) - 0.3, pz], [px, y + 1.15, pz], 0.34, 0.42, C.white, [nx, nz]); }
          c.gates.push(px, y, pz, -nx * dir * sd, -nz * dir * sd, bar ? w + 0.5 : 0, c0.x + tx * (s0 + s1) / 2, c0.z + tz * (s0 + s1) / 2, main && (!lrt || r.prof.rank >= 5) ? 1 : 0, X + fx * 0.09, y + 1.72, Z + fz * 0.09, fx, fz);
        }
      }
    }
  }
}
