// Einschnitte (Tröge): Rampen vor Tunneln und Senken unter Brücken liegen tiefer als das Gelände. Das grobe Geländeraster kann einen so
// schmalen Graben nicht abbilden; es bleibt dort unverändert, bekommt entlang der Fahrbahn einen sauberen Ausschnitt, und die Seiten
// werden gebaut: in der Stadt Stützmauern mit Geländer, auf dem Land Böschungen.
import { axisVectors } from './junctions.js';
import { beam } from './bridges.js';
import { RectGrid } from './plots.js';
import { extraAt } from './auxlanes.js';
import { M } from '../shared/surf.js';

// Welche Abschnitte liegen in einem Einschnitt? Gerechnet auf dem Netz (reicht in die Nachbarkacheln): von Tunnelmündern und
// Unterführungen aus die Rampe hinauf, bis sie das Gelände erreicht. Ergebnis je Kante: tro (1 je Höhenpunkt)
export function markTroughs(net, at, cross, tot, ground) {
  const P = {}, todo = [];
  const dep = (e, j) => { net.at(e, j * e.ds, P); const o = e.hw + 5, a = ground(P.x - P.dz * o, P.z + P.dx * o), b = ground(P.x + P.dz * o, P.z - P.dx * o); return Math.min(a, b) - tot[e.p0 + j]; };
  const fits = (e) => !e.br && !(e.kind === 1 && e.al);
  for (const e of net.E) if (e.br === 2) for (const s of [0, 1]) for (const o of at.get(s ? e.nb : e.na) || []) if (o.e.kind === e.kind && fits(o.e)) { const j = o.s ? o.e.m : 0, d = dep(o.e, j); if (d > 1.4) todo.push([o.e, j, o.s ? -1 : 1, 50 + d * 24]); }
  for (const c of cross) if (fits(c.V)) { const j = Math.max(0, Math.min(c.V.m, Math.round(c.sV / c.V.ds))), d = dep(c.V, j); if (d > 1) todo.push([c.V, j, 1, 50 + d * 24], [c.V, j, -1, 50 + d * 24]); }
  while (todo.length) {
    let [e, j, dir, left] = todo.pop(); if (!e.tro) e.tro = new Float32Array(e.m + 1); let first = true;
    for (;;) {
      if (j < 0 || j > e.m) { for (const o of at.get(dir > 0 ? e.nb : e.na) || []) if (o.e !== e && o.e.kind === e.kind && fits(o.e)) todo.push([o.e, o.s ? o.e.m : 0, o.s ? -1 : 1, left]); break; }
      if ((e.tro[j] >= left && !first) || left <= 0 || dep(e, j) < 0.35) break; first = false; e.tro[j] = Math.max(e.tro[j], left); left -= e.ds; j += dir;
    }
  }
}

const WALL = [0.7, 0.69, 0.66], CAP = [0.8, 0.79, 0.76], FLOOR = [0.6, 0.59, 0.57], GRAVEL = [0.5, 0.48, 0.46], RAIL = [0.62, 0.66, 0.69], POST = [0.5, 0.53, 0.56];

// c: { roads, rails, hAt, struct, soil, plots, wide, coll } → { cuts, floor }: Ausschnitte für das Gelände (konvexe Vierecke
// { q: [[x, z] × 4], x0, x1, z0, z1 }) und die Flächen darin mit Höhen für die Fahrphysik (4 × x, y, z)
export function buildTroughs(c) {
  const { hAt, struct: st, soil, plots, wide, coll } = c, list = [], cuts = [], floor = [], grid = new RectGrid(24);
  for (const [L, rail] of [[c.roads, false], [c.rails || [], true]]) for (const e of L) {
    if (!e.tro || !e.tro.some(v => v)) continue; const n = e.x.length, V = axisVectors({ x: e.x, z: e.z }, e.tanA || null, e.tanB || null), hw = rail ? 1.7 : e.prof.width / 2, sw = !rail && e.sw ? Math.max(e.sw[0], e.sw[1]) : 0, lift = rail ? -0.36 : (e.lift || 0.1) - 0.02;
    const W = [new Float32Array(n), new Float32Array(n)], B = [new Float32Array(n), new Float32Array(n)], at = (i, s, o) => [e.x[i] + V.rx[i] * o * s * V.sc[i], e.z[i] + V.rz[i] * o * s * V.sc[i]]; let earth = true;
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const k = s < 0 ? 0 : 1; B[k][i] = rail ? 2.75 : hw + (e.xl || e.xr ? extraAt(e, s, e.cum0[i]) : 0) + (sw ? sw + 0.15 : 0.7); }
    // Böschung nur, wo neben dem Weg genug freies Land ist
    for (let i = 0; i < n && earth; i++) if (e.tro[i]) { if (plots.urbanAt(e.x[i], e.z[i]) > 0.3) earth = false; for (const s of [-1, 1]) { const k = s < 0 ? 0 : 1, p = at(i, s, B[k][i]), d = Math.max(0, hAt(p[0], p[1]) - e.h[i]), w = B[k][i] + Math.min(9, d * 1.35); for (let o = B[k][i] + 1.5; o <= w + 2 && earth; o += 2) { const q = at(i, s, o); if (plots.at(q[0], q[1])) earth = false; wide.each(q[0], q[1], (r, a, u, dd, h) => { if (r !== e && dd < r.prof.width / 2 + 1 && !r.brunnel) earth = false; }); } W[k][i] = w; } }
    if (!earth) { W[0].set(B[0]); W[1].set(B[1]); } else for (let i = 0; i < n; i++) if (e.tro[i]) e.tro[i] = 2;   // 2: Böschung statt Mauer
    const T = { e, n, V, W, B, at, earth, rail, hw, sw, lift }; list.push(T);
    for (let i = 0; i < n - 1; i++) if (e.tro[i] && e.tro[i + 1]) {
      const q = [at(i, -1, W[0][i]), at(i, 1, W[1][i]), at(i + 1, 1, W[1][i + 1]), at(i + 1, -1, W[0][i + 1])], xs = q.map(p => p[0]), zs = q.map(p => p[1]), C = { q, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), e, h: (e.h[i] + e.h[i + 1]) / 2 }; if (C.x1 - C.x0 > 60 || C.z1 - C.z0 > 60) continue; cuts.push(C); grid.add(C.x0, C.z0, C.x1, C.z1, C);
    }
  }
  const inside = (x, z, C) => { let s = 0; for (let a = 0; a < 4; a++) { const p = C.q[a], q = C.q[(a + 1) & 3], v = (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]); if (Math.abs(v) < 1e-6) continue; if (s && v * s < 0) return false; s = v; } return true; };
  // Schließt hier eine andere Fahrbahn oder ein anderer Einschnitt etwa auf derselben Höhe an? (keine Mauer)
  const open = (x, z, y, e) => { const c0 = grid.at(x, z); if (c0) for (const C of c0) if (C.e !== e && Math.abs(C.h - y) < 2.6 && inside(x, z, C)) return true; let hit = false; wide.each(x, z, (r, i, u, d, h) => { if (!hit && r !== e && Math.abs(h - y) < 1.1 && d < r.prof.width / 2 + 0.3) hit = true; }); return hit; };
  // Unterkante eines Überbaus über diesem Punkt (Mauern enden darunter)
  const lid = (x, z, y) => { let t = Infinity; wide.each(x, z, (r, i, u, d, h) => { if (r.brunnel === 'bridge' && h > y + 3 && d < r.prof.width / 2 + 2.4) t = Math.min(t, h - (r.info && r.info.chain && r.info.chain.style ? r.info.chain.style.deckT : 1.4) - 0.05); }); if (c.railLid) t = Math.min(t, c.railLid(x, z, y)); return t; };
  const quad = (b, A, B, C, D, n, col) => { const v = (p) => b.v(p[0], p[1], p[2], n[0], n[1], n[2], 0, 0, col[0], col[1], col[2]), i = v(A); v(B); v(C); v(D); b.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  for (const T of list) {
    const { e, n, V, W, B, at, earth, rail, hw, sw, lift } = T; let acc = 0;
    for (let i = 0; i < n - 1; i++) {
      if (!e.tro[i] || !e.tro[i + 1]) continue; const j = i + 1, l = Math.hypot(e.x[j] - e.x[i], e.z[j] - e.z[i]); if (l < 0.05) continue;
      const fl = (s, q, o, y) => { const p = at(q, s, o); floor.push(p[0], y, p[1]); }, y0 = e.h[i] + lift, y1 = e.h[j] + lift; fl(-1, i, B[0][i] + 0.05, y0); fl(1, i, B[1][i] + 0.05, y0); fl(1, j, B[1][j] + 0.05, y1); fl(-1, j, B[0][j] + 0.05, y1);
      for (const s of [-1, 1]) {
        const k = s < 0 ? 0 : 1, a = at(i, s, W[k][i]), b = at(j, s, W[k][j]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, nx = V.rx[i] * s, nz = V.rz[i] * s, ym = (e.h[i] + e.h[j]) / 2;
        if (open(mx + nx * 0.15, mz + nz * 0.15, ym, e)) {   // dort schließt eine andere Fahrbahn an: nur den Boden schließen
          const f0 = hw - 0.05, i0 = at(i, s, f0), i1 = at(j, s, f0), y0 = e.h[i] + lift - 0.1, y1 = e.h[j] + lift - 0.1; st.mat = rail ? M.GRAVEL : M.CONCRETE; quad(st, [i0[0], y0, i0[1]], [i1[0], y1, i1[1]], [b[0], y1, b[1]], [a[0], y0, a[1]], [0, 1, 0], rail ? GRAVEL : FLOOR); continue;
        }
        const dn = sw ? 0.06 : 0, ya = e.h[i] + lift, yb = e.h[j] + lift, f0 = rail ? hw : hw + (e.xl || e.xr ? extraAt(e, s, e.cum0[i]) : 0) - 0.05, i0 = at(i, s, f0), i1 = at(j, s, f0), ga = hAt(a[0] + nx * 0.3, a[1] + nz * 0.3), gb = hAt(b[0] + nx * 0.3, b[1] + nz * 0.3);
        if (earth) {
          const q0 = at(i, s, B[k][i] - 0.2), q1 = at(j, s, B[k][j] - 0.2); floor.push(q0[0], ya, q0[1], q1[0], yb, q1[1], b[0], Math.max(gb, yb - 0.04), b[1], a[0], Math.max(ga, ya - 0.04), a[1]); const dx = W[k][i] - B[k][i] + 0.2, g = Math.max(0, (ga - ya)) / Math.max(0.3, dx), m = Math.hypot(g, 1), N = [-nx * g / m, 1 / m, -nz * g / m];
          quad(soil, [i0[0], ya, i0[1]], [i1[0], yb, i1[1]], [q1[0], yb - 0.04, q1[1]], [q0[0], ya - 0.04, q0[1]], [0, 1, 0], WALL); quad(soil, [q0[0], ya - 0.04, q0[1]], [q1[0], yb - 0.04, q1[1]], [b[0], Math.max(gb, yb - 0.04), b[1]], [a[0], Math.max(ga, ya - 0.04), a[1]], N, WALL);
          quad(soil, [a[0], Math.max(ga, ya - 0.04), a[1]], [b[0], Math.max(gb, yb - 0.04), b[1]], [b[0] + nx * 1.6, gb - 0.5, b[1] + nz * 1.6], [a[0] + nx * 1.6, ga - 0.5, a[1] + nz * 1.6], [0, 1, 0], WALL); continue;
        }
        const La = lid(a[0], a[1], e.h[i]), Lb = lid(b[0], b[1], e.h[j]), under = La < Infinity || Lb < Infinity, ta = Math.min(Math.max(ga, ya + 0.1) + 0.28, La), tb = Math.min(Math.max(gb, yb + 0.1) + 0.28, Lb), H = Math.max(ta - ya, tb - yb);
        st.mat = rail ? M.GRAVEL : M.CONCRETE; quad(st, [i0[0], ya - dn, i0[1]], [i1[0], yb - dn, i1[1]], [b[0], yb - dn, b[1]], [a[0], ya - dn, a[1]], [0, 1, 0], rail ? GRAVEL : FLOOR); st.mat = M.CONCRETE;
        quad(st, [a[0], ya - 0.5, a[1]], [b[0], yb - 0.5, b[1]], [b[0], tb, b[1]], [a[0], ta, a[1]], [-nx, 0, -nz], WALL);
        const o = 0.42, A2 = [a[0] + nx * o, a[1] + nz * o], B2 = [b[0] + nx * o, b[1] + nz * o]; quad(st, [a[0], ta, a[1]], [b[0], tb, b[1]], [B2[0], tb, B2[1]], [A2[0], ta, A2[1]], [0, 1, 0], CAP);
        quad(st, [A2[0], Math.min(ga, ta) - 0.6, A2[1]], [B2[0], Math.min(gb, tb) - 0.6, B2[1]], [B2[0], tb, B2[1]], [A2[0], ta, A2[1]], [nx, 0, nz], WALL);
        if (coll && !under && H > 0.9) { coll.off.push(coll.pts.length / 2); coll.pts.push(a[0], a[1], b[0], b[1], B2[0], B2[1], A2[0], A2[1]); coll.h.push(Math.min(ga, gb) - 0.2, Math.max(ta, tb) + 1); }
        if (under || H < 1.3) continue; st.mat = M.METAL; const R = (p, y) => [p[0] + nx * 0.2, y, p[1] + nz * 0.2], m = Math.max(1, Math.round(l / 2.4)); beam(st, R(a, ta + 1), R(b, tb + 1), 0.06, 0.06, RAIL, null); beam(st, R(a, ta + 0.55), R(b, tb + 0.55), 0.04, 0.05, RAIL, null);
        for (let q = 0; q < m; q++) { const t = q / m, p = R([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ta + (tb - ta) * t); beam(st, p, [p[0], p[1] + 1, p[2]], 0.05, 0.05, POST, [nx, nz]); }
      }
      acc += l;
    }
  }
  // Stirnwände: Wo der Einschnitt vor einem Tunnel endet, schließt eine Wand neben und über der Röhre den Graben ab
  const tun = new Map(); for (const [L, rail] of [[c.roads, false], [c.rails || [], true]]) for (const e of L) if (rail ? e.tunnel : e.brunnel === 'tunnel') for (const k of [e.keyA, e.keyB]) if (!tun.has(k)) tun.set(k, e);
  for (const T of list) {
    const { e, n, V, W, at, rail, lift } = T;
    for (const [i, key, dir] of [[0, e.keyA, -1], [n - 1, e.keyB, 1]]) {
      const t = e.tro[i] && tun.get(key); if (!t) continue; const y = e.h[i] + lift, o0 = rail ? 2.6 : t.prof.width / 2 + 0.95, H = rail ? 5.6 : t.prof.rank <= 4 ? 4.2 : t.prof.rank >= 8 ? 5.3 : 4.8, fx = V.rz[i] * dir, fz = -V.rx[i] * dir, N = [-fx, 0, -fz];
      const top = (o, s) => { const p = at(i, s, o); return Math.max(y + 0.3, hAt(p[0] + fx * 0.6, p[1] + fz * 0.6)) + 0.28; }, P = (o, s, h) => { const p = at(i, s, o); return [p[0] + fx * 0.05, h, p[1] + fz * 0.05]; }; st.mat = M.CONCRETE;
      for (const s of [-1, 1]) { const o1 = W[s < 0 ? 0 : 1][i] + 0.4; for (let o = o0; o < o1 - 0.05; o += 2.5) { const q = Math.min(o1, o + 2.5); quad(st, P(o, s, y - 0.5), P(q, s, y - 0.5), P(q, s, top(q, s)), P(o, s, top(o, s)), N, WALL); } }
      if (top(0, 1) > y + H + 0.05) quad(st, P(o0, -1, y + H), P(o0, 1, y + H), P(o0, 1, top(o0, 1)), P(o0, -1, top(o0, -1)), N, WALL);
    }
  }
  return { cuts, floor };
}
