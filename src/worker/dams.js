// Bahndämme: Böschung, wo bis zu ihrem Fuß Platz ist, sonst Stützmauer mit Kappe und Geländer. Straßen, Wege, Häuser und tiefer liegende
// Gleise neben dem Damm bleiben frei. Für die Fahrphysik entstehen dieselben Flächen: Böschung und Dammkrone tragen, Mauern halten auf.
import { M } from '../shared/surf.js';
import { hash32 } from '../shared/geo.js';
import { RectGrid } from './plots.js';
import { beam } from './bridges.js';
import { tubeHeight } from './terrain.js';

const RISE = 1 / 1.5, STEP = 5, LOW = 0.22, LONG = 34, SHORT = 14;   // Neigung, Abstand der Prüfstellen, ab hier Damm, längste Böschung, kürzeste zwischen Mauern
const CONCRETE = [0.74, 0.73, 0.7], FASCIA = [0.8, 0.79, 0.76], BRICK = [0.6, 0.38, 0.31], EARTH = [0.5, 0.52, 0.36];

// Gehlinien als Suchraster: Liegt an (x, z) ein Weg, den eine Böschung mit der Höhe y dort zudecken würde?
function wayTest(walks, hAt) {
  const g = new RectGrid(12); if (walks) for (const [p, w] of walks.l) { const r = Math.min(1.6, w / 2) + 0.35; for (let i = 0; i + 5 < p.length; i += 3) g.add(Math.min(p[i], p[i + 3]) - r, Math.min(p[i + 2], p[i + 5]) - r, Math.max(p[i], p[i + 3]) + r, Math.max(p[i + 2], p[i + 5]) + r, [p, i, r]); }
  return (x, z, y) => {
    const l = g.at(x, z); if (l) for (const [p, i, r] of l) { const dx = p[i + 3] - p[i], dz = p[i + 5] - p[i + 2], l2 = dx * dx + dz * dz, t = l2 > 0 ? Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 2]) * dz) / l2)) : 0; if (Math.hypot(p[i] + dx * t - x, p[i + 2] + dz * t - z) > r) continue; const h = p[i + 1] + (p[i + 4] - p[i + 1]) * t; if (h < y + 0.1 && h > hAt(x, z) - 1) return true; }
    return false;
  };
}

// edges: Gleise mit Rahmen (e.F), Nachbarabständen (e.nl, e.nr) und -höhen (e.yl, e.yr)
// c: { hAt, wide, tubes (Straßentunnel), rim (Fahrbahnen jenseits des Kachelrands), plots, rails, walks, track, st, soil, banks, coll, wx0, wz0, half, railing, quad, shoulder }
// → Brückendecks der Bahn (Vierecke wie banks): befahrbar, aber hohl
export function buildDams(edges, c) {
  const { hAt, wide, tubes, rim, plots, rails, st, banks, coll, wx0, wz0, half, railing, quad, lateral } = c, soil = c.soil || st, way = wayTest(c.walks, hAt), ends = new Map(), decks = [];

  // Deckt eine Böschung mit der Höhe y an dieser Stelle etwas zu?
  function taken(x, z, y, o) {
    if (plots.at(x, z)) return true; let hit = false; const road = (e, i, u, d, h) => { if (!hit && h < y + 0.15 && d < e.prof.width / 2 + 0.6) hit = true; };
    wide.each(x, z, road); if (!hit && rim) rim.each(x, z, road); if (hit || (o > 1.2 && way(x, z, y))) return true;
    rails.each(x, z, 2.1, (e, i, t) => { if (e.h && !e.emb && e.h[i] + (e.h[i + 1] - e.h[i]) * t < y - 0.25) hit = true; }); return hit;
  }
  // Quert hier eine Straße auf Höhe der Gleise (Bahnübergang)?
  function crossing(x, z, y) { let hit = false; wide.each(x, z, (e, i, u, d, h) => { if (!hit && d < e.prof.width / 2 + 0.4 && Math.abs(h - y) < 0.9) hit = true; }); return hit; }

  // Fuß der Böschung zu einem Randpunkt: { o: Abstand, y, d: Dammhöhe } oder null (kein Platz)
  function foot(p) {
    const d = p.d = p.y - hAt(p.x, p.z); if (d < LOW) return { o: 0.2, y: p.y - 0.12, d }; let o0 = 0, g0 = d;
    for (let o = 0.5; o <= LONG; o += o < 9 ? 0.75 : 1.5) {
      const x = p.x + p.nx * o, z = p.z + p.nz * o, y = p.y - o * RISE;
      if (taken(x, z, y, o)) { if (d >= 1.1) return null; const f = Math.max(0.3, o0); return { o: f, y: Math.min(p.y, hAt(p.x + p.nx * f, p.z + p.nz * f)) - 0.12, d }; }
      const g = y - hAt(x, z); if (g <= 0) { const f = Math.max(0.3, o0 + (o - o0) * g0 / (g0 - g)); return { o: f, y: Math.min(p.y, hAt(p.x + p.nx * f, p.z + p.nz * f)) - 0.12, d }; }
      o0 = o; g0 = g;
    }
    return null;
  }

  const old = (x, z) => hash32(Math.round((wx0 + x) / 400), Math.round((wz0 + z) / 400), 3) < 0.5, at = (p, o, y) => [p.x + p.nx * o, y, p.z + p.nz * o];
  function slope(a, b) {
    const fa = a.f, fb = b.f, A = at(a, 0, a.y), B = at(b, 0, b.y), Q = at(b, fb.o, fb.y), R = at(a, fa.o, fa.y); soil.mat = M.GRASS; quad(soil, A, B, Q, R, [(a.nx + b.nx) * 0.25, 0.86, (a.nz + b.nz) * 0.25], EARTH);
    if (Math.max(fa.d, fb.d) > 0.6) banks.push(...A, ...B, ...Q, ...R);
  }
  // Führt hier eine Straße quer durch die Mauer (Tunnel unter den Gleisen, Durchfahrt)? → Unterkante der Mauer darüber, sonst null
  function mouth(x, z, top, dx, dz) {
    let lo = null; const road = (e, i, u, d, h) => {
      if (d > e.prof.width / 2 + 0.35 || h > top - 3) return; const ex = e.x[i + 1] - e.x[i], ez = e.z[i + 1] - e.z[i]; if (Math.abs(ex * dz - ez * dx) < 0.35 * Math.hypot(ex, ez)) return;
      const y = Math.min(top - 0.4, h + (e.brunnel === 'tunnel' ? tubeHeight(e) : e.prof.rank >= 5 ? 4.5 : 3.8)); if (lo === null || y > lo) lo = y;
    };
    wide.each(x, z, road); if (tubes) tubes.each(x, z, road); return lo;
  }
  function wall(a, b) {
    const A = at(a, 0.12, 0), B = at(b, 0.12, 0), ga = hAt(A[0], A[2]), gb = hAt(B[0], B[2]), ta = a.top + 0.35, tb = b.top + 0.35, H = Math.max(ta - ga, tb - gb), nx = (a.nx + b.nx) / 2, nz = (a.nz + b.nz) / 2, br = old(a.x, a.z); if (H < 0.4) return;
    const L = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1, m = Math.max(1, Math.ceil(L / 0.4)), dx = (B[0] - A[0]) / L, dz = (B[2] - A[2]) / L, runs = []; let last;   // Stücke [von, Unterkante oder null]
    for (let q = 0; q < m; q++) { const t = (q + 0.5) / m, v = H > 3 ? mouth(A[0] + (B[0] - A[0]) * t, A[2] + (B[2] - A[2]) * t, ta + (tb - ta) * t, dx, dz) : null; if (!q || (v === null) !== (last === null) || (v !== null && Math.abs(v - last) > 0.15)) { runs.push([q / m, v]); last = v; } }
    const at2 = (t, y) => [A[0] + (B[0] - A[0]) * t, y, A[2] + (B[2] - A[2]) * t]; runs.push([1, null]);
    for (let q = 0; q < runs.length - 1; q++) {
      const [t0, lo] = runs[q], t1 = runs[q + 1][0], y0 = ga + (gb - ga) * t0, y1 = ga + (gb - ga) * t1, h0 = ta + (tb - ta) * t0, h1 = ta + (tb - ta) * t1, F = lo === null ? Math.min(y0, h0) - 0.7 : lo, G = lo === null ? Math.min(y1, h1) - 0.7 : lo; st.mat = br ? M.BRICK : M.CONCRETE;
      quad(st, at2(t0, F), at2(t1, G), at2(t1, h1), at2(t0, h0), [nx, 0, nz], br ? BRICK : CONCRETE); if (lo !== null) { st.mat = M.CONCRETE; const I = (p) => [p[0] - nx * 0.5, p[1], p[2] - nz * 0.5]; quad(st, at2(t0, F), at2(t1, G), I(at2(t1, G)), I(at2(t0, F)), [0, -1, 0], CONCRETE); }
      if (coll && H > 0.9) { const a1 = at2(t0, 0), b1 = at2(t1, 0), k = 0.3; coll.off.push(coll.pts.length / 2); coll.pts.push(a1[0], a1[2], b1[0], b1[2], b1[0] - nx * k, b1[2] - nz * k, a1[0] - nx * k, a1[2] - nz * k); coll.h.push(lo === null ? Math.min(y0, y1) - 0.2 : lo, Math.max(h0, h1) + (H > 1.95 ? 1 : 0)); }
    }
    quad(st, at(a, -0.1, a.top - 0.3), at(b, -0.1, b.top - 0.3), at(b, -0.1, tb), at(a, -0.1, ta), [-nx, 0, -nz], CONCRETE);
    st.mat = M.CONCRETE; beam(st, [A[0], ta + 0.01, A[2]], [B[0], tb + 0.01, B[2]], 0.42, 0.16, FASCIA, null); if (H > 1.95) railing(A, B, ta + 0.09, tb + 0.09);
  }
  // Wange: schließt die Böschung quer zum Gleis ab, wo sie endet (Mauer, Brücke, Nachbargleis)
  function cheek(p) {
    const f = p.f; if (!f || f.d < 0.4) return; const br = old(p.x, p.z), T = at(p, 0, p.y), F = at(p, f.o, f.y), g = Math.min(hAt(p.x, p.z), f.y) - 0.6, tx = -p.nz, tz = p.nx, col = br ? BRICK : CONCRETE; st.mat = br ? M.BRICK : M.CONCRETE;
    const I = [T, F, [p.x, g, p.z]].map(v => st.v(v[0], v[1], v[2], tx, 0, tz, 0, 0, ...col)); st.i.push(...I);
  }

  // Liegt das Nachbargleis schon auf seiner Brücke, dieses noch auf dem Damm (versetzte Widerlager), steht dazwischen eine Wand
  function flank(e, sd, N, w) {
    const { F } = e, n = e.x.length, near = (x, z, rx, rz, h) => { let b = null; for (const q of lateral(x, z, rx, rz, h, 7.6)) if (q.e !== e && q.par > 0.8 && q.s * sd > 0.3 && (!b || Math.abs(q.s) < Math.abs(b.s))) b = q; return b; };
    for (let i = 0; i < n - 1; i++) {
      if ((!N[i] && !N[i + 1]) || Math.max(e.h[i] - hAt(e.x[i], e.z[i]), e.h[i + 1] - hAt(e.x[i + 1], e.z[i + 1])) < 0.8) continue;
      const l = Math.hypot(e.x[i + 1] - e.x[i], e.z[i + 1] - e.z[i]), m = Math.max(1, Math.ceil(l / 0.8)), at = (t) => { const g = (a) => a[i] + (a[i + 1] - a[i]) * t, x = g(e.x), z = g(e.z), h = g(e.h), rx = g(F.rx), rz = g(F.rz), q = near(x, z, rx, rz, h); return { x, z, h, rx, rz, on: !!q && !!q.e.bridge, o: q ? half(Math.abs(q.s)) : w }; }; let a = null, p = null;
      for (let k = 0; k <= m + 1; k++) {
        const v = k <= m ? at(k / m) : null; if (v && v.on) { if (!a) a = v; p = v; continue; } if (!a) continue;
        if (p !== a) { const X = (q, y) => [q.x + q.rx * q.o * sd, y, q.z + q.rz * q.o * sd], A = X(a, 0), B = X(p, 0), L = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1, lo = mouth((A[0] + B[0]) / 2, (A[2] + B[2]) / 2, a.h, (B[0] - A[0]) / L, (B[2] - A[2]) / L), br = old(a.x, a.z); st.mat = br ? M.BRICK : M.CONCRETE; quad(st, X(a, lo ?? hAt(A[0], A[2]) - 0.8), X(p, lo ?? hAt(B[0], B[2]) - 0.8), X(p, p.h + 0.12), X(a, a.h + 0.12), [a.rx * sd, 0, a.rz * sd], br ? BRICK : CONCRETE); }
        a = null;
      }
    }
  }

  for (const e of edges) {
    if (!e.F || e.emb || e.tunnel) continue; const { F, nl, nr } = e, n = e.x.length;
    if (e.bridge) { if (e.oL) for (let i = 0; i < n - 1; i++) { const P = (k, o) => [e.x[k] + F.rx[k] * o * F.sc[k], e.h[k] + 0.1, e.z[k] + F.rz[k] * o * F.sc[k]]; decks.push(...P(i, -e.oL[i]), ...P(i + 1, -e.oL[i + 1]), ...P(i + 1, e.oR[i + 1]), ...P(i, e.oR[i])); } continue; }
    const w = e.zone ? 2.55 : e.kind === 3 ? 1.55 : 2.5, dy = e.zone ? -0.1 : e.kind === 3 ? -0.4 : -0.33;
    for (const sd of [-1, 1]) {
      const N = sd < 0 ? nl : nr, P = []; let any = false;
      for (let i = 0; i < n; i++) {
        const V = (k) => { const o = w * F.sc[k]; return { x: e.x[k] + F.rx[k] * o * sd, z: e.z[k] + F.rz[k] * o * sd, y: e.h[k] + dy, top: e.h[k], nx: F.rx[k] * sd, nz: F.rz[k] * sd, seg: k }; }, a = V(i); P.push(a); if (a.y - hAt(a.x, a.z) >= LOW) any = true; if (i === n - 1) break;
        if (N[i] && N[i + 1]) { a.open = true; continue; } const b = V(i + 1), m = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / STEP);
        for (let q = 1; q < m; q++) { const t = q / m, L = (k) => a[k] + (b[k] - a[k]) * t, l = Math.hypot(L('nx'), L('nz')) || 1, p = { x: L('x'), z: L('z'), y: L('y'), top: L('top'), nx: L('nx') / l, nz: L('nz') / l, seg: i, mid: true }; P.push(p); if (p.y - hAt(p.x, p.z) >= LOW) any = true; }
      }
      if (!any) continue; for (let i = 0; i < P.length; i++) if (!P[i].open || (i && !P[i - 1].open)) P[i].f = foot(P[i]);
      // je Stück: 0 nichts, 1 Böschung, 2 Mauer
      const S = new Uint8Array(P.length); for (let i = 0; i < P.length - 1; i++) {
        const a = P[i], b = P[i + 1]; if (a.open || (a.d < LOW && b.d < LOW)) continue; if ([0, 0.5].some(t => crossing(a.x + (b.x - a.x) * t + a.nx * 0.3, a.z + (b.z - a.z) * t + a.nz * 0.3, a.top)) || crossing(b.x + b.nx * 0.3, b.z + b.nz * 0.3, b.top)) continue; S[i] = a.f && b.f ? 1 : 2;
      }
      // kurze Böschungsstücke zwischen zwei Mauern: durchgehende Mauer
      for (let i = 0; i < P.length - 1; i++) { if (S[i] !== 1 || !i || S[i - 1] !== 2) continue; let j = i, l = 0; while (j < P.length - 1 && S[j] === 1) { l += Math.hypot(P[j + 1].x - P[j].x, P[j + 1].z - P[j].z); j++; } if (l < SHORT && j < P.length - 1 && S[j] === 2) for (let q = i; q < j; q++) S[q] = 2; i = j - 1; }
      for (let i = 0; i < P.length - 1; i++) {
        if (!S[i]) continue; const a = P[i]; let j = i + 1;   // gerade weiter, solange sich nichts ändert
        while (P[j].mid && S[j] === S[i] && (S[i] === 2 || Math.abs(P[j].f.o - (a.f.o + P[j + 1].f.o) / 2) < 0.5)) j++;
        if (S[i] === 1) slope(a, P[j]); else wall(a, P[j]); i = j - 1;
      }
      for (let i = 1; i < P.length - 1; i++) if (S[i - 1] !== S[i] && (S[i - 1] === 1 || S[i] === 1)) cheek(P[i]);
      for (const [i, s, clip] of [[0, S[0], e.clipA], [P.length - 1, S[P.length - 2], e.clipB]]) { const p = P[i], u = i ? n - 1 : 0, k = Math.round(e.x[u] * 8) + ',' + Math.round(e.z[u] * 8); if (s !== 1 || clip) continue; const v = i ? n - 2 : 1; p.ix = e.x[v] - e.x[u]; p.iz = e.z[v] - e.z[u]; const l = ends.get(k); if (l) l.push(p); else ends.set(k, [p]); }
      if (lateral && e.kind !== 3) flank(e, sd, N, w);
    }
    // Dammkrone: trägt Fahrzeuge, die die Böschung hinauffahren
    const X = (N, i) => N[i] ? half(N[i]) : w; for (let i = 0; i < n - 1; i++) { if (Math.max(e.h[i] - hAt(e.x[i], e.z[i]), e.h[i + 1] - hAt(e.x[i + 1], e.z[i + 1])) < 0.6) continue; const T = (k, o) => [e.x[k] + F.rx[k] * o * F.sc[k], e.h[k] + 0.05, e.z[k] + F.rz[k] * o * F.sc[k]]; banks.push(...T(i, -X(nl, i)), ...T(i + 1, -X(nl, i + 1)), ...T(i + 1, X(nr, i + 1)), ...T(i, X(nr, i))); }
  }
  // Enden: geht die Böschung im nächsten Gleisstück weiter? Sonst Wange (z. B. am Widerlager einer Brücke)
  // (zwei Gleise, die hier nur zusammenlaufen, führen sie nicht fort: ix, iz zeigt ins jeweilige Gleis hinein)
  for (const l of ends.values()) for (const p of l) if (!l.some(q => q !== p && q.nx * p.nx + q.nz * p.nz > 0.5 && q.ix * p.ix + q.iz * p.iz < 0)) cheek(p);
  return decks;
}
