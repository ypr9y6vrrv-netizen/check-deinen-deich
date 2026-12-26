// Navi: aus der Kette gebauter Fahrbahnen (match.js) die Linie der eigenen Spur bilden – Lage und Höhe kommen von der Straße selbst,
// an Kreuzungen führt ein runder Bogen von Spur zu Spur
import { laneOffset } from '../shared/roadclasses.js';

const DS = 2.5;                 // m zwischen zwei Punkten der fertigen Linie
const GAP = {};                 // Marke: von diesem Punkt bis zum nächsten bleibt die Linie unsichtbar
const TURN = 0.35;              // rad: ab hier Bogen statt gleitendem Übergang
const smooth = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };

// Stelle u (m in Fahrtrichtung) des Stücks P: Lage der Spur, Fahrtrichtung, Höhe
function at(P, u, off, o) {
  const e = P.e; e.sample(P.dir > 0 ? u : e.len - u, o); const l = off * P.dir; o.x += o.rx * l; o.z += o.rz * l; o.tx *= P.dir; o.tz *= P.dir; return o;
}

// Gabelung: Zweigt die Route vom Stück P nach innen (Rechtsverkehr: links) ab, während es außen weitergeht?
function inner(graph, P, X, ax, az, side) {
  const o = {}, own = -P.ang * side; if (own < 0.035 || own > 0.6) return false; let out = false;
  for (const x of graph.exits(P.e, P.dir > 0)) { if (x.e === X.e || x.e.service) continue; x.e.sample(x.dir > 0 ? 0 : x.e.len, o); const tx = o.tx * x.dir, tz = o.tz * x.dir, a = -Math.atan2(ax * tz - az * tx, ax * tx + az * tz) * side; if (Math.abs(a) > 0.9) continue; if (a > own) return false; if (own > Math.abs(a) + 0.03) out = true; }
  return out;
}

// chain: Stücke aus RouteMatch.chain, R: Route (Weltkoordinaten), side: 1 Rechts-, −1 Linksverkehr
// → { n, x, y, z, yl, yr (Höhe am linken und rechten Rand), d (m auf der Route), ok (1: Straße dort sichtbar) } mit gleichmäßigem Abstand DS
export function laneLine(world, R, chain, side, half = 1.15) {
  const o = {}, q = {}, raw = [], N = chain.length; if (!N) return null;
  const add = (x, y, z, d, e) => { const n = raw.length; if (n && Math.hypot(x - raw[n - 5], z - raw[n - 3]) < 0.05) return; raw.push(x, y, z, d, e); };   // e: Fahrbahn, deren Höhe genau gilt; null: Höhe dort nachsehen
  // 1) Winkel an den Übergängen und Spurwahl: außen, vor dem Abbiegen zur Gegenseite und an Gabelungen, wo die Route innen weitergeht, innen
  for (let i = 0; i < N; i++) {
    const P = chain[i]; if (!P.e) continue; const X = chain[i + 1]; P.la = laneOffset(P.e, 0) * side; P.li = laneOffset(P.e, P.e.lanes - 1) * side; P.ang = 0; P.open = !X || !X.e || X.cut;
    if (!P.open) { at(P, P.b, 0, o); const ax = o.tx, az = o.tz; at(X, X.a, 0, q); P.ang = Math.atan2(ax * q.tz - az * q.tx, ax * q.tx + az * q.tz); if (P.e.lanes > 1 && P.b > P.e.len - 0.5) P.fork = inner(world.graph, P, X, ax, az, side); }
  }
  let left = Infinity; for (let i = N - 1; i >= 0; i--) { const P = chain[i]; if (!P.e || P.open) { left = Infinity; if (!P.e) continue; } else if (P.fork) left = 0; else if (Math.abs(P.ang) > 0.6) left = P.ang * side < 0 && Math.abs(P.ang) < 2.7 ? 0 : Infinity; P.left = left; left += P.b - P.a; }   // m vom Ende des Stücks bis zum nächsten Abbiegen nach innen
  const offOf = (P, u) => P.la === P.li || P.left > 90 ? P.la : P.la + (P.li - P.la) * smooth((78 - (P.left + P.b - u)) / 36);
  // 2) Bögen: Schenkel vor und hinter dem Knoten
  for (let i = 0; i < N; i++) { const P = chain[i]; if (P.e) { P.u0 = P.a; P.u1 = P.b; P.arc = false; } }
  for (let i = 0; i + 1 < N; i++) {
    const P = chain[i], X = chain[i + 1]; if (!P.e || P.open || Math.abs(P.ang) < TURN) continue; P.arc = true; const abs = Math.abs(P.ang), la = offOf(P, P.b), lb = offOf(X, X.a); let cA = 3, cB = 3;
    if (abs < 2.6) {
      at(P, P.b, 0, o); at(X, X.a, 0, q); const cr = o.tx * q.tz - o.tz * q.tx, Dx = o.x - q.x - o.tz * la + q.tz * lb, Dz = o.z - q.z + o.tx * la - q.tx * lb, u = -(Dx * q.tz - Dz * q.tx) / cr, w = -(Dx * o.tz - Dz * o.tx) / cr;
      const r = 7 + (P.ang * side < 0 ? 3.5 : 0) + (abs < 0.9 ? 8 : 0), leg = Math.min(18, r * Math.tan(abs / 2)); cA = leg - u; cB = leg + w;
    }
    const pl = P.b - P.a, xl = X.b - X.a, two = i > 0 && chain[i - 1].arc; P.u1 = P.b - Math.max(Math.min(1, pl * 0.4), Math.min(cA, pl * (two ? 0.48 : 0.92))); X.u0 = X.a + Math.max(Math.min(1, xl * 0.4), Math.min(cB, xl * (X.open || Math.abs(X.ang) < TURN ? 0.92 : 0.48)));
  }
  // 3) Punkte
  let shift = 0, blend = 1;
  for (let i = 0; i < N; i++) {
    const P = chain[i], V = chain[i - 1];
    if (!P.e) {   // keine Fahrbahn gebaut: Linie der Karte; kurze Lücken überbrückt der Bogen zum nächsten Stück
      const X = chain[i + 1]; if (V && X && X.e && P.d1 - P.d0 < 26) continue; let k = 0; while (k < R.n - 2 && R.cum[k + 1] < P.d0) k++;
      for (let d = P.d0; d <= P.d1 + 0.01; d += 3) { while (k < R.n - 2 && R.cum[k + 1] < d) k++; const l = R.cum[k + 1] - R.cum[k], t = l > 0 ? Math.min(1, (d - R.cum[k]) / l) : 0; add(R.wx[k] + (R.wx[k + 1] - R.wx[k]) * t, NaN, R.wz[k] + (R.wz[k + 1] - R.wz[k]) * t, d, null); }
      continue;
    }
    const L = P.b - P.a || 1, dOf = (u) => P.d0 + (P.d1 - P.d0) * (u - P.a) / L, n = raw.length; let start = P.u0; shift = 0; blend = 1;
    if (n) {
      const px = raw[n - 5], py = raw[n - 4], pz = raw[n - 3], pd = raw[n - 2]; const free = V && V.e && !V.open && !V.arc;
      if (free) {   // geradeaus weiter: seitlicher Versatz läuft gleitend aus
        at(P, P.u0, 0, q); shift = ((px - q.x) * -q.tz + (pz - q.z) * q.tx) - offOf(P, P.u0); if (Math.abs(shift) > 9) shift = 0; blend = Math.max(10, Math.min(45, Math.abs(shift) * 9));
      } else {
        // Bogen von der letzten Lage zur Spur des neuen Stücks (kubisch, Griffe wie bei einem Kreisbogen)
        const m = raw.length >= 10 ? raw.length - 10 : 0; let ax = px - raw[m], az = pz - raw[m + 2]; const al = Math.hypot(ax, az); if (V && V.e) { at(V, V.u1, 0, q); ax = q.tx; az = q.tz; } else if (al > 0.01) { ax /= al; az /= al; }
        at(P, start, 0, q); const far = Math.hypot(q.x - px, q.z - pz); if (V && (!V.e || V.open) && far < 40) start = Math.min(P.b, start + Math.min(L * 0.5, 10)); at(P, start, offOf(P, start), q);
        const ch = Math.hypot(q.x - px, q.z - pz), th = Math.acos(Math.max(-1, Math.min(1, ax * q.tx + az * q.tz))), h = ch * (th < 0.05 ? 1 / 3 : 2 / 3 * Math.tan(th / 4) / Math.sin(th / 2)), S = Math.max(2, Math.ceil(ch / 1.2)), d1 = dOf(start);
        if (ch < 60) for (let k = 1; k < S; k++) { const t = k / S, s = 1 - t, a = s * s * s, b = 3 * s * s * t, c = 3 * s * t * t, e = t * t * t; add(a * px + b * (px + ax * h) + c * (q.x - q.tx * h) + e * q.x, isNaN(py) ? q.y : py + (q.y - py) * t, a * pz + b * (pz + az * h) + c * (q.z - q.tz * h) + e * q.z, pd + (d1 - pd) * t, null); }
        else raw[n - 1] = GAP;   // Stücke liegen weit auseinander: dazwischen nichts zeichnen
      }
    }
    const last = P.u1, m = Math.max(1, Math.ceil((last - start) / 2)), near = 24;   // nahe an Knoten gilt die Kreuzungsfläche: Höhe nachsehen
    for (let k = 0; k <= m; k++) { const u = start + (last - start) * k / m, off = offOf(P, u) + shift * (1 - smooth((u - P.u0) / blend)); at(P, u, off, q); add(q.x, q.y, q.z, dOf(u), u < near || P.e.len - u < near || P.e.tro ? null : P.e); }
  }
  const M = raw.length / 5; if (M < 2) return null;
  // 4) Gleichmäßig verteilen und glätten
  let len = 0; const cum = new Float64Array(M); for (let i = 1; i < M; i++) cum[i] = len += Math.hypot(raw[i * 5] - raw[i * 5 - 5], raw[i * 5 + 2] - raw[i * 5 - 3]);
  const n = Math.max(2, Math.round(len / DS) + 1), out = { n, x: new Float64Array(n), y: new Float64Array(n), yl: new Float64Array(n), yr: new Float64Array(n), z: new Float64Array(n), d: new Float64Array(n), ok: new Uint8Array(n), len }, E = new Array(n);
  for (let i = 0, k = 0; i < n; i++) { const s = len * i / (n - 1); while (k < M - 2 && cum[k + 1] < s) k++; const l = cum[k + 1] - cum[k], t = l > 0 ? Math.min(1, (s - cum[k]) / l) : 0, a = k * 5, b = a + 5; out.x[i] = raw[a] + (raw[b] - raw[a]) * t; out.z[i] = raw[a + 2] + (raw[b + 2] - raw[a + 2]) * t; out.d[i] = raw[a + 3] + (raw[b + 3] - raw[a + 3]) * t; const y0 = raw[a + 1], y1 = raw[b + 1]; out.y[i] = isNaN(y0) ? y1 : isNaN(y1) ? y0 : y0 + (y1 - y0) * t; E[i] = raw[a + 4] === GAP ? GAP : raw[a + 4] && raw[a + 4] === raw[b + 4] ? raw[a + 4] : null; }
  for (let r = 0; r < 2; r++) for (const A of [out.x, out.z]) { let p = A[0]; for (let i = 1; i < n - 1; i++) { const c = A[i]; A[i] = (p + 2 * c + A[i + 1]) / 4; p = c; } }
  // 5) Höhe: Fahrbahn der Kante; an Knoten, in Bögen und ohne Kante die Fläche, die dort liegt – auch an den Rändern (Bordstein, Straßendecke der Kreuzung)
  let y = NaN; const g = {};
  for (let i = 0; i < n; i++) {
    const t = world.tileAt(out.x[i], out.z[i]); out.ok[i] = t && t.state === 'ready' && t.edges && E[i] !== GAP ? 1 : 0; if (E[i]) { y = out.yl[i] = out.yr[i] = out.y[i]; continue; }
    const ref = isNaN(out.y[i]) ? y : out.y[i], r = isNaN(ref) ? (world.terrainAt(out.x[i], out.z[i]) ?? 0) + 0.5 : ref; world.groundAt(out.x[i], out.z[i], r + 0.25, g); y = g.known && Math.abs(g.h - r) < (isNaN(out.y[i]) ? 3 : 1) ? g.h : r; out.y[i] = y;
    const a = i ? i - 1 : 0, b = i < n - 1 ? i + 1 : i; let tx = out.x[b] - out.x[a], tz = out.z[b] - out.z[a]; const l = Math.hypot(tx, tz) || 1; tx *= half / l; tz *= half / l;
    world.groundAt(out.x[i] + tz, out.z[i] - tx, y + 0.25, g); const yl = g.known && Math.abs(g.h - y) < 0.45 ? g.h : y; world.groundAt(out.x[i] - tz, out.z[i] + tx, y + 0.25, g); const yr = g.known && Math.abs(g.h - y) < 0.45 ? g.h : y; out.yl[i] = Math.max(yl, y - 0.05); out.yr[i] = Math.max(yr, y - 0.05);
  }
  return out;
}
