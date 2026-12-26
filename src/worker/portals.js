// Tunnelportale: Straßen und Gleise melden ihre Röhrenenden. Ein einzelnes Ende bekommt einen Rahmen mit Stirnwand
// (bridges.js), nebeneinanderliegende bekommen eine gemeinsame Wand – zurückliegende Röhren reichen dann bis dorthin.
import { beam, tunnelPortal, skyline, C } from './bridges.js';
import { M } from '../shared/surf.js';

const WALL = 2.6;   // Breite der Seitenpfeiler

// list: { x, z, y (Fahrbahn), dx, dz (in den Tunnel hinein), hw, H, cover (Gelände über der Fahrbahn), rail }
// onRoad(x, z, y): liegt dort eine Fahrbahn auf dieser Höhe?  over(x, z, y0, y1): Höhe einer Fahrbahn dazwischen oder null
export function buildPortals(list, buf, onRoad, over = null, tube = null) {
  for (const p of list) { p.W = p.hw + 1; p.top = Math.max(p.H + 0.9, Math.min(p.H + 2.4, p.cover + 0.75)); }
  // Gleisröhre, die innerhalb einer Straßenröhre beginnt: kein eigenes Portal
  const L = list.filter(b => !b.rail || !list.some(a => {
    if (a.rail || a.dx * b.dx + a.dz * b.dz < 0.9 || Math.abs(a.y - b.y) > 2.5) return false;
    const ex = b.x - a.x, ez = b.z - a.z, t = ex * a.dx + ez * a.dz; return t > -0.5 && t < 45 && Math.abs(ez * a.dx - ex * a.dz) < a.hw;
  }));
  const par = L.map((_, i) => i), find = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j]; if (a.dx * b.dx + a.dz * b.dz < 0.93 || Math.abs(a.y - b.y) > 3) continue;
    let dx = a.dx + b.dx, dz = a.dz + b.dz; const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    const ex = b.x - a.x, ez = b.z - a.z, s = Math.abs(ez * dx - ex * dz), t = Math.abs(ex * dx + ez * dz);
    if (s - a.W - b.W < 2 * WALL + 0.6 && t < 14 && t < 4 + s) par[find(i)] = find(j);
  }
  const groups = new Map(); L.forEach((p, i) => { const r = find(i); let g = groups.get(r); if (!g) groups.set(r, g = []); g.push(p); });
  for (const g of groups.values()) if (g.length < 2 || !joint(g, buf, onRoad, over, tube)) for (const p of g) tunnelPortal(buf, p, p.dx, p.dz, p.y, p.hw, p.H, p.cover, over, tube);
}

function joint(g, buf, onRoad, over, tube) {
  let dx = 0, dz = 0, ox = 0, oz = 0; for (const p of g) { dx += p.dx; dz += p.dz; ox += p.x / g.length; oz += p.z / g.length; }
  const l = Math.hypot(dx, dz); dx /= l; dz /= l; const rx = -dz, rz = dx, at = (s, t) => [ox + rx * s + dx * t, oz + rz * s + dz * t];
  // Stirnlinie t = a + b·s: folgt den Röhrenenden (schiefe Unterführungen), liegt vor allen
  let ss = 0, st = 0; for (const p of g) { p.s = (p.x - ox) * rx + (p.z - oz) * rz; p.t = (p.x - ox) * dx + (p.z - oz) * dz; ss += p.s * p.s; st += p.s * p.t; }
  const b = ss > 1 ? Math.max(-0.8, Math.min(0.8, st / ss)) : 0; let a = Infinity;
  for (const p of g) { p.ds = p.dx * rx + p.dz * rz; p.dt = p.dx * dx + p.dz * dz; p.c = [-1, 1].map(q => { const s = p.s + p.dt * q * p.W, t = p.t - p.ds * q * p.W; a = Math.min(a, t - b * s); return { s, t }; }); }
  for (const p of g) for (const c of p.c) { c.len = (c.t - a - b * c.s) / (p.dt - b * p.ds); c.fs = c.s - c.len * p.ds; if (!(c.len < 16)) return false; }
  // Verlängerte Röhrenwände: offen, wo sie in der Nachbarröhre lägen; nie quer über eine andere Fahrbahn
  const walls = [];
  for (const p of g) p.c.forEach((c) => {
    if (c.len < 0.15) return; const n = Math.max(1, Math.ceil(c.len / 2)); let from = -1;
    for (let i = 0; i <= n; i++) {
      const d = c.len * (i + 0.5) / n, s = c.s - p.ds * d, t = c.t - p.dt * d;
      const shut = i < n && !g.some(o => o !== p && Math.abs((s - o.s) * o.dt - (t - o.t) * o.ds) < o.W - 0.15);
      if (shut && from < 0) from = i; if (!shut && from >= 0) { walls.push([p, c, c.len * from / n, c.len * i / n]); from = -1; }
    }
  });
  for (const [p, c, d0, d1] of walls) for (let d = d0 + 0.5; d < d1; d += 1.5) { const q = at(c.s - p.ds * d, c.t - p.dt * d); if (onRoad && onRoad(q[0], q[1], p.y)) return false; }

  const base = Math.min(...g.map(p => p.y)) - 1, top = Math.max(...g.map(p => p.y + p.top)), roof = Math.max(...g.map(p => p.y + Math.max(p.H + 0.08, Math.min(p.H + 1.7, p.cover))));
  const quad = (A, B, D, E, n) => { const i = buf.count; for (const v of [A, B, D, E]) buf.v(v[0], v[1], v[2], n[0], n[1], n[2], 0, 0, ...C.portal); buf.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const P = (q, y) => [q[0], y, q[1]], k = Math.hypot(1, b), ux = (rx + dx * b) / k, uz = (rz + dz * b) / k, mx = (dx - rx * b) / k, mz = (dz - rz * b) / k;
  buf.mat = M.CONCRETE;
  for (const [p, c, d0, d1] of walls) { const A = at(c.s - p.ds * d0, c.t - p.dt * d0), B = at(c.s - p.ds * d1, c.t - p.dt * d1); quad(P(A, p.y - 1), P(B, p.y - 1), P(B, roof), P(A, roof), [p.dz, 0, -p.dx]); }
  for (const p of g) {
    const [q0, q1] = p.c, A = at(q0.s, q0.t), B = at(q1.s, q1.t), F0 = at(q0.fs, a + b * q0.fs), F1 = at(q1.fs, a + b * q1.fs);
    quad(P(A, p.y + p.H), P(B, p.y + p.H), P(B, roof), P(A, roof), [p.dx, 0, p.dz]);   // Kante zum Gelände
    if (Math.max(q0.len, q1.len) < 0.15) continue;
    quad(P(F0, p.y + p.H), P(F1, p.y + p.H), P(B, p.y + p.H), P(A, p.y + p.H), [0, -1, 0]); quad(P(F0, roof), P(F1, roof), P(B, roof), P(A, roof), [0, 1, 0]);
  }
  // Stirnwand: Pfeiler zwischen den Öffnungen, Sturz darüber
  const cuts = []; for (const p of g) { p.a0 = Math.min(p.c[0].fs, p.c[1].fs); p.a1 = Math.max(p.c[0].fs, p.c[1].fs); cuts.push(p.a0, p.a1); }
  const s0 = Math.min(...cuts) - WALL, s1 = Math.max(...cuts) + WALL; cuts.push(s0, s1); cuts.sort((x, y) => x - y);
  const parts = []; for (let i = 0; i + 1 < cuts.length; i++) {
    if (cuts[i + 1] - cuts[i] < 0.02) continue; const m = (cuts[i] + cuts[i + 1]) / 2, over = g.filter(p => m > p.a0 && m < p.a1), low = over.length ? Math.max(...over.map(p => p.y + p.H)) : base, e = parts[parts.length - 1];
    if (e && Math.abs(e.low - low) < 0.01) e.s1 = cuts[i + 1]; else parts.push({ s0: cuts[i], s1: cuts[i + 1], low, over });
  }
  const slab = (x0, x1, y0, y1, out, depth, col) => { const s = (x0 + x1) / 2, q = at(s, a + b * s), x = q[0] - mx * out, z = q[1] - mz * out; beam(buf, [x, y0, z], [x, y1, z], (x1 - x0) * k, depth, col, [ux, uz]); };
  parts.forEach((q, i) => {
    for (const [u, v, t] of skyline((s) => at(s, a + b * s), q.s0, q.s1, base, top - base, over, !q.over.length && tube && ((x, z) => tube(x, z, base + 1, null)))) {
      if (base + t < q.low + 0.15) continue; slab(u, v, q.low - (q.over.length ? 0.02 : 0), base + t, 0.6, 1.6, C.portal);
      if (t === top - base) slab(u - (u === s0 ? 0.3 / k : 0), v + (v === s1 ? 0.3 / k : 0), top - 0.2, top + 0.35, 1.0, 2.2, C.fascia);
    }
    // Zwischenraum zweier Röhren von oben schließen
    if (q.over.length || !i || i === parts.length - 1) return;
    const near = (s, side) => { let r = null; for (const p of g) { const v = side < 0 ? p.a1 : p.a0; if (Math.abs(v - s) < 0.05 && (!r || p.t > r.t)) r = p; } return r; }, lp = near(q.s0, -1), rp = near(q.s1, 1); if (!lp || !rp) return;
    const c0 = lp.c.reduce((x, y) => x.fs > y.fs ? x : y), c1 = rp.c.reduce((x, y) => x.fs < y.fs ? x : y); if (Math.max(c0.len, c1.len) < 0.15) return;
    const A = at(c0.s, c0.t), B = at(c1.s, c1.t); quad(P(at(q.s0, a + b * q.s0), roof), P(at(q.s1, a + b * q.s1), roof), P(B, roof), P(A, roof), [0, 1, 0]); quad(P(A, base), P(B, base), P(B, roof), P(A, roof), [dx, 0, dz]);
  });
  return true;
}
