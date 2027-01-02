// Brücken-Geometrie: Überbau (Kappen, Gesims, Hohlkasten-Unterseite), Geländer bzw. Schutzwand, Pfeiler,
// Widerlager und die Tragwerke der Hauptöffnung (Schrägseil-Pylone mit Seilfächern, Hängebrücke, Stabbogen,
// Fachwerk, Bogen unter der Fahrbahn). Alles wird aus der Brückenkette abgeleitet und ist damit über
// Kachelgrenzen hinweg gleich; jedes Bauteil baut genau die Kachel, in der sein Ankerpunkt liegt.
import { facing } from './portals.js';
import { tubeHeight } from './terrain.js';
import { profileAt } from './brunnel.js';
import { M } from '../shared/surf.js';

export const C = {
  concrete: [0.75, 0.74, 0.71], fascia: [0.82, 0.81, 0.78], under: [0.56, 0.56, 0.54], walk: [0.68, 0.67, 0.64],
  rail: [0.66, 0.69, 0.72], post: [0.5, 0.53, 0.56], barrier: [0.78, 0.78, 0.75], cable: [0.9, 0.91, 0.92], abut: [0.7, 0.69, 0.66], portal: [0.68, 0.68, 0.65],
};
const STEEL = [[0.3, 0.5, 0.41], [0.68, 0.24, 0.19], [0.55, 0.6, 0.65], [0.28, 0.41, 0.6], [0.88, 0.89, 0.87]];

// ------------------------------------------------------------------ Grundkörper
const FACES = [[1, 1, 1, -1, 1], [-1, 1, -1, -1, -1], [1, 1, -1, 1, 1], [1, -1, -1, -1, -1]];   // Seiten eines Balkens: Eckfaktoren, Vorzeichen der Normale
// Balken zwischen zwei Punkten, Querschnitt w (waagerecht quer) × t (senkrecht dazu), vier Seiten
export function beam(buf, a, b, w, t, col, side) {
  let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const L = Math.hypot(dx, dy, dz);
  if (L < 1e-3) return;
  dx /= L; dy /= L; dz /= L;
  let sx, sy = 0, sz;
  if (side) { sx = side[0]; sz = side[1]; } else { sx = -dz; sz = dx; }
  let sl = Math.hypot(sx, sz);
  if (sl < 1e-4) { sx = 1; sz = 0; sl = 1; }
  sx /= sl; sz /= sl;
  // u = d × s (steht senkrecht auf Achse und Seitenvektor)
  let ux = dy * sz - dz * sy, uy = dz * sx - dx * sz, uz = dx * sy - dy * sx;
  const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
  if (uy < 0) { ux = -ux; uy = -uy; uz = -uz; }
  const hw = w / 2, ht = t / 2;
  for (let f = 0; f < 4; f++) {
    const F = FACES[f], s1 = F[0] * hw, t1 = F[1] * ht, s2 = F[2] * hw, t2 = F[3] * ht, k = F[4], nx = f < 2 ? sx * k : ux * k, ny = f < 2 ? 0 : uy * k, nz = f < 2 ? sz * k : uz * k, i0 = buf.count;
    for (let q = 0; q < 4; q++) { const p = q === 0 || q === 3 ? a : b, a1 = q < 2 ? s1 : s2, a2 = q < 2 ? t1 : t2; buf.v(p[0] + sx * a1 + ux * a2, p[1] + sy * a1 + uy * a2, p[2] + sz * a1 + uz * a2, nx, ny, nz, 0, 0, col[0], col[1], col[2]); }
    buf.i.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  }
  // Stirnflächen dicker Balken (Tunnelrahmen, Pylone, Leitwände): sonst sieht man von oben hinein
  if (Math.min(w, t) >= 0.3) for (let s = -1; s <= 1; s += 2) {
    const p = s < 0 ? a : b, i0 = buf.count; for (let q = 0; q < 4; q++) { const a1 = q < 2 ? hw : -hw, a2 = q === 0 || q === 3 ? ht : -ht; buf.v(p[0] + sx * a1 + ux * a2, p[1] + sy * a1 + uy * a2, p[2] + sz * a1 + uz * a2, dx * s, dy * s, dz * s, 0, 0, col[0], col[1], col[2]); }
    buf.i.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  }
}

// Senkrechter Zylinder (runde Stütze)
function column(buf, x, z, y0, y1, r, col, seg = 10) {
  const i0 = buf.count;
  for (let s = 0; s <= seg; s++) {
    const a = s / seg * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
    buf.v(x + c * r, y0, z + sn * r, c, 0, sn, 0, 0, col[0], col[1], col[2]);
    buf.v(x + c * r, y1, z + sn * r, c, 0, sn, 0, 0, col[0], col[1], col[2]);
  }
  for (let s = 0; s < seg; s++) { const a = i0 + s * 2; buf.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
}

// ------------------------------------------------------------------ Kette abfragen
// Punkt der Kette bei Distanz d in lokalen Metern + Richtung (Einheitsvektor)
export function chainAt(c, d, ctx) {
  const ns = c.prof.length;
  const f = Math.max(0, Math.min(ns - 1, d / c.step));
  const i = Math.min(ns - 2, Math.floor(f)), t = f - i;
  const gx = c.pos[i * 2] + (c.pos[i * 2 + 2] - c.pos[i * 2]) * t, gy = c.pos[i * 2 + 1] + (c.pos[i * 2 + 3] - c.pos[i * 2 + 1]) * t;
  let dx = c.pos[i * 2 + 2] - c.pos[i * 2], dz = c.pos[i * 2 + 3] - c.pos[i * 2 + 1];
  const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  return { x: (gx - ctx.tx * ctx.E) * ctx.k, z: (gy - ctx.ty * ctx.E) * ctx.k, dx, dz, rx: -dz, rz: dx, h: profileAt(c, d), i };
}

function inWater(c, d) {
  const w = c.water;
  if (!w) return null;
  for (const r of w.runs) if (d >= r.d0 - 2 && d <= r.d1 + 2) return r;
  return null;
}

export const DEFAULT_STYLE = (pr) => ({ type: 'beam', deckT: 1.6, piers: [], pylons: [], main: null, walk: pr.rank >= 4 && pr.rank <= 7, barrier: pr.cls === 'motorway' || pr.cls === 'trunk' });
function deckWidth(st, hw) { return hw + (st.walk ? 2.2 : st.barrier ? 1.3 : 0.8); }

// ------------------------------------------------------------------ Überbau einer Brückenkante
// G: Achse (gekürzt) mit Höhen der Fahrbahnoberfläche; V: Rechts-Vektoren (rx, rz, sc)
// open(i, side): schließt dort eine andere Fahrbahn an (Auffahrt, Abzweig)? Dann an dieser Seite keine Kappe, kein Geländer
// extra(i, side): Zusatzbreite (Beschleunigungsstreifen)
export function bridgeDeck(buf, G, V, pr, st, steelCol, open = null, extra = null) {
  const n = G.x.length, hw = pr.width / 2;
  const W = deckWidth(st, hw), cap = W - hw;
  const T = st.deckT, box = st.type === 'slab' || st.type === 'arch' || st.type === 'truss' ? 0.96 : 0.66;
  const { rx, rz, sc } = V;
  buf.mat = M.CONCRETE;
  const wd = (i, off) => extra ? off + Math.sign(off) * extra(i, off < 0 ? -1 : 1) : off;
  const P = (i, o, dy) => { const off = wd(i, o); return [G.x[i] + rx[i] * off * sc[i], G.h[i] + dy, G.z[i] + rz[i] * off * sc[i]]; };
  const op = open ? Array.from({ length: n }, (_, i) => [open(i, -1), open(i, 1)]) : null;
  const shut = (i, j, s) => op && (op[i][s > 0 ? 1 : 0] || op[j][s > 0 ? 1 : 0]);
  for (let i = 0; i < n - 1; i++) {
    const j = i + 1;
    for (const s of [-1, 1]) {
      if (shut(i, j, s)) continue;
      // Kappe (Gehweg bzw. Bankett) mit Bordstein
      buf.mat = st.walk ? M.SLABS : M.CONCRETE;
      quad(buf, P(i, s * (hw + 0.02), 0.2), P(j, s * (hw + 0.02), 0.2), P(j, s * W, 0.2), P(i, s * W, 0.2), st.walk ? C.walk : C.concrete, [0, 1, 0]);
      buf.mat = M.CONCRETE;
      quad(buf, P(i, s * (hw + 0.02), -0.05), P(j, s * (hw + 0.02), -0.05), P(j, s * (hw + 0.02), 0.2), P(i, s * (hw + 0.02), 0.2), C.concrete, null);
      // Gesims (Außenkante) und Steg schräg nach unten zum Hohlkasten
      quad(buf, P(i, s * W, 0.2), P(j, s * W, 0.2), P(j, s * W, -0.45), P(i, s * W, -0.45), C.fascia, null);
      quad(buf, P(i, s * W, -0.45), P(j, s * W, -0.45), P(j, s * W * box, -T), P(i, s * W * box, -T), C.under, null);
    }
    // Unterseite
    quad(buf, P(i, -W * box, -T), P(j, -W * box, -T), P(j, W * box, -T), P(i, W * box, -T), C.under, [0, -1, 0]);
  }
  // Geländer: Pfosten alle 2,5 m, Handlauf und Knieleiste; an Autobahnen zusätzlich Betonschutzwand innen
  let acc = 0;
  for (let i = 0; i < n - 1; i++) {
    const j = i + 1;
    const seg = G.cum[j] - G.cum[i];
    for (const s of [-1, 1]) {
      if (shut(i, j, s)) continue;
      const a = P(i, s * (W - 0.12), 1.3), b = P(j, s * (W - 0.12), 1.3);
      buf.mat = M.METAL;
      beam(buf, a, b, 0.08, 0.1, C.rail, null);
      beam(buf, P(i, s * (W - 0.12), 0.75), P(j, s * (W - 0.12), 0.75), 0.05, 0.06, C.rail, null);
      buf.mat = M.CONCRETE;
      if (st.barrier) beam(buf, P(i, s * (hw + 0.35), 0.62), P(j, s * (hw + 0.35), 0.62), 0.45, 0.85, C.barrier, null);
    }
    buf.mat = M.METAL;
    for (let d = (2.5 - acc) % 2.5; d < seg; d += 2.5) {
      const t = seg > 0 ? d / seg : 0;
      for (const s of [-1, 1]) {
        if (shut(i, j, s)) continue;
        const off = wd(i, s * (W - 0.12));
        const x = G.x[i] + (G.x[j] - G.x[i]) * t + (rx[i] + (rx[j] - rx[i]) * t) * off;
        const z = G.z[i] + (G.z[j] - G.z[i]) * t + (rz[i] + (rz[j] - rz[i]) * t) * off;
        const y = G.h[i] + (G.h[j] - G.h[i]) * t;
        beam(buf, [x, y + 0.2, z], [x, y + 1.35, z], 0.07, 0.07, C.post, [rx[i], rz[i]]);
      }
    }
    acc = (acc + seg) % 2.5;
  }
  void steelCol;
}

// Stirnfläche des Überbaus an einem Ende der Kante (dort schließt eine Kreuzung an oder die Brücke hört auf)
export function deckEnd(buf, G, V, pr, st, last) {
  const hw = pr.width / 2, W = deckWidth(st, hw), T = st.deckT, box = st.type === 'slab' || st.type === 'arch' || st.type === 'truss' ? 0.96 : 0.66, i = last ? G.x.length - 1 : 0, k = last ? i - 1 : 1, l = Math.hypot(G.x[i] - G.x[k], G.z[i] - G.z[k]) || 1, nx = (G.x[i] - G.x[k]) / l, nz = (G.z[i] - G.z[k]) / l;
  buf.mat = M.CONCRETE; const v = (o, dy) => buf.v(G.x[i] + V.rx[i] * o * V.sc[i], G.h[i] + dy, G.z[i] + V.rz[i] * o * V.sc[i], nx, 0, nz, 0, 0, ...C.fascia);
  const a = v(-W, 0.2), b = v(-W, -0.45), c = v(-W * box, -T), d = v(W * box, -T), e = v(W, -0.45), f = v(W, 0.2), g = v(hw, 0.2), h = v(hw, -0.02), p = v(-hw, -0.02), q = v(-hw, 0.2); buf.i.push(a, b, p, a, p, q, b, c, p, c, d, p, d, h, p, d, e, h, e, f, h, f, g, h);
}

// Kreuzung oder Gabelung auf einer Brücke: Unterseite der Platte, an den freien Rändern Kappe, Gesims und Geländer
export function forkDeck(buf, r, J, hAt) {
  const air = J.ends.filter(q => q.e.brunnel === 'bridge'); if (!air.length || !hAt || (r.h - hAt(r.x, r.z) < 0.8 && !r.ring.some(p => p[1] - hAt(p[0], p[2]) > 1.2))) return;
  const style = (q) => (q.e.info && q.e.info.chain && q.e.info.chain.style) || DEFAULT_STYLE(q.e.prof), T = Math.min(...air.map(q => style(q).deckT)), n = r.ring.length; buf.mat = M.CONCRETE;
  const c = buf.v(r.x, r.h - T, r.z, 0, -1, 0, 0, 0, ...C.under), I = r.ring.map(p => buf.v(p[0], p[1] - T, p[2], 0, -1, 0, 0, 0, ...C.under)); for (let i = 0; i < n; i++) buf.i.push(c, I[i], I[(i + 1) % n]);
  for (const cb of r.curbs) {
    const wA = cb.a.e.brunnel === 'bridge', wB = cb.b.e.brunnel === 'bridge', A = cb.pts, m = A.length; if (!wA && !wB) continue; const w = [];
    for (let i = 0; i < m; i++) { const a = A[Math.max(0, i - 1)], b = A[Math.min(m - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; let nx = (b[2] - a[2]) / l, nz = -(b[0] - a[0]) / l; if (nx * (A[i][0] - r.x) + nz * (A[i][2] - r.z) < 0) { nx = -nx; nz = -nz; } w.push([nx, nz]); }
    const P = (i, o, y) => [A[i][0] + w[i][0] * o, A[i][1] + y, A[i][2] + w[i][1] * o], D = 0.5;
    for (let i = 0; i + 1 < m; i++) {
      const N = [w[i][0], 0, w[i][1]]; buf.mat = M.CONCRETE; quad(buf, P(i, 0, 0.19), P(i + 1, 0, 0.19), P(i + 1, D, 0.19), P(i, D, 0.19), C.concrete, [0, 1, 0]); quad(buf, P(i, 0, -0.05), P(i + 1, 0, -0.05), P(i + 1, 0, 0.19), P(i, 0, 0.19), C.concrete, [-N[0], 0, -N[2]]);
      quad(buf, P(i, D, 0.19), P(i + 1, D, 0.19), P(i + 1, D, -0.45), P(i, D, -0.45), C.fascia, N); quad(buf, P(i, D, -0.45), P(i + 1, D, -0.45), P(i + 1, 0, -T), P(i, 0, -T), C.under, [N[0] * 0.8, -0.6, N[2] * 0.8]);
      buf.mat = M.METAL; beam(buf, P(i, D - 0.12, 1.3), P(i + 1, D - 0.12, 1.3), 0.08, 0.1, C.rail, null); beam(buf, P(i, D - 0.12, 0.75), P(i + 1, D - 0.12, 0.75), 0.05, 0.06, C.rail, null); beam(buf, P(i, D - 0.12, 0.2), P(i, D - 0.12, 1.35), 0.07, 0.07, C.post, w[i]);
    }
    beam(buf, P(m - 1, D - 0.12, 0.2), P(m - 1, D - 0.12, 1.35), 0.07, 0.07, C.post, w[m - 1]);
  }
}

function quad(buf, a, b, c, d, col, nrm) {
  let nx, ny, nz;
  if (nrm) [nx, ny, nz] = nrm;
  else {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  }
  const i0 = buf.count;
  for (const p of [a, b, c, d]) buf.v(p[0], p[1], p[2], nx, ny, nz, 0, 0, col[0], col[1], col[2]);
  buf.i.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
}

// ------------------------------------------------------------------ Pfeiler, Widerlager, Tragwerke einer Kette
// ranges: Kettendistanzen [von, bis), die diese Kachel baut; lift: Höhe der Fahrbahn über dem Profil
// Steht ein Pfeiler (Radius r, von y0 bis y1) auf einer Fahrbahn, die unter der Brücke liegt?
export function onRoadway(wide) {
  if (!wide) return () => false;
  return (x, z, y0, y1, r) => { let hit = false; wide.each(x, z, (e, i, u, d, h) => { if (!hit && h > y0 - 2.5 && h < y1 - 1.2 && d < e.prof.width / 2 + r) hit = true; }); return hit; };
}

// Oberkante einer Tunnelröhre an dieser Stelle (sonst −∞): Widerlager und Mauern enden darüber
export function tubeTops(tubes) {
  return (x, z) => { let t = -Infinity; if (tubes) tubes.each(x, z, (e, i, u, d, h) => { if (d < e.prof.width / 2 + 1.1) t = Math.max(t, h + tubeHeight(e) + 0.05); }); return t; };
}

// Flügelmauer schräg hinter dem Widerlager: Sie hält die Böschung der Rampe, ihre Oberkante fällt mit dieser (oder dem Gelände) ab.
// So steht nirgends eine Mauer frei auf der Wiese
function wing(buf, ctx, p, dir, s, off, y, shut) {
  const ground = ctx.hAt || ctx.terrainFn, fill = (x, z) => Math.max(ground(x, z), ctx.bank ? ctx.bank(x, z, y) : -Infinity), T = 0.35;
  let ux = -p.dx * dir * 2 + p.rx * s, uz = -p.dz * dir * 2 + p.rz * s; const l = Math.hypot(ux, uz); ux /= l; uz /= l;
  let nx = -uz, nz = ux; if (nx * p.rx * s + nz * p.rz * s < 0) { nx = -nx; nz = -nz; }   // Vorderseite: vom Weg fort
  const x0 = p.x + p.rx * s * off, z0 = p.z + p.rz * s * off, P = [];
  for (let i = 0; i <= 8; i++) {
    const x = x0 + ux * i, z = z0 + uz * i; if (shut(x, z) || shut(x + nx * 0.4, z + nz * 0.4)) break;
    const low = Math.min(ground(x, z), ground(x + nx * 0.3, z + nz * 0.3)), top = i ? Math.min(P[i - 1].top, fill(x - nx * 0.7, z - nz * 0.7) + 0.25) : y - 0.2; P.push({ x, z, low: low - 0.7, top }); if (i && top - low < 0.35) break;
  }
  buf.mat = M.CONCRETE; const q = (A, B, D, E, N, c) => { const v = (a) => buf.v(a[0], a[1], a[2], N[0], N[1], N[2], 0, 0, c[0], c[1], c[2]), k = v(A); v(B); v(D); v(E); buf.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1], F = (o, h) => [o.x, h, o.z], K = (o, h) => [o.x - nx * T, h, o.z - nz * T];
    q(F(a, a.low), F(b, b.low), F(b, b.top), F(a, a.top), [nx, 0, nz], C.abut); q(K(a, a.low), K(b, b.low), K(b, b.top), K(a, a.top), [-nx, 0, -nz], C.abut); q(F(a, a.top), F(b, b.top), K(b, b.top), K(a, a.top), [0, 1, 0], C.concrete);
    if (i + 2 === P.length) q(F(b, b.low), K(b, b.low), K(b, b.top), F(b, b.top), [ux, 0, uz], C.abut);
  }
}

export function bridgeStructures(buf, c, ranges, ctx, lift) {
  const st = c.style;
  if (!st) return;
  const pr = c.profRoad, hw = pr.width / 2, W = deckWidth(st, hw);
  const mine = (d) => ranges.some(([a, b]) => d >= a && d < b);
  const terrain = (x, z) => ctx.terrainFn(x, z), under = onRoadway(ctx.wide), tops = tubeTops(ctx.tubes);
  const steel = STEEL[Math.floor(st.seed * 997) % STEEL.length];
  const deckY = (d) => profileAt(c, d) + lift;
  buf.mat = M.CONCRETE;
  // Bogen unter der Fahrbahn (Talbrücke): Höhe des Bogens bei d
  let archUnder = null;
  if (st.type === 'archDeck' && st.main) {
    const a = chainAt(c, st.main.d0, ctx), b = chainAt(c, st.main.d1, ctx);
    const ya = terrain(a.x, a.z), yb = terrain(b.x, b.z);
    const top = deckY((st.main.d0 + st.main.d1) / 2) - st.deckT - 1.5;
    archUnder = (d) => { const u = (d - st.main.d0) / (st.main.d1 - st.main.d0); const base = ya + (yb - ya) * u; return base + (top - (ya + yb) / 2) * 4 * u * (1 - u); };
  }
  // Pfeiler
  const blocked = onRoadway(ctx.wide), full = 2 * W;
  // Standorte der Säulen quer zur Brücke: möglichst unter dem Überbau, sonst neben die Straße gerückt (Rahmen), sonst keine
  const stand = (p, y0, y1) => {
    const one = full <= 14, r = one ? Math.max(0.6, Math.min(1.5, 0.45 + (y1 - y0) * 0.02)) : Math.max(0.7, Math.min(1.6, 0.5 + (y1 - y0) * 0.02)), at = (o) => blocked(p.x + p.rx * o, p.z + p.rz * o, y0, y1, r + 0.5);
    if (one && !at(0)) return { r, o: [0], frame: false, moved: 0 };
    const o = []; let moved = one ? 2 : 0;
    for (const s of [-1, 1]) { const b = one ? Math.max(2.2, hw * 0.6) : full * 0.28; let f = null; for (let e = 0; e <= 9 && f === null; e += 0.75) { if (!at(s * (b + e))) f = b + e; else if (!one && b - e > 1.5 && !at(s * (b - e))) f = b - e; } if (f === null) moved += 20; else { moved += Math.abs(f - b); o.push(s * f); } }
    return { r, o, frame: true, moved };
  };
  for (const d0 of st.piers) {
    if (!mine(d0)) continue;
    let d = d0, p = chainAt(c, d, ctx), T0 = null;
    if (ctx.wide && !inWater(c, d0)) {   // Straßen, die schräg oder längs darunter liegen: Pfeiler etwas verschieben
      let best = Infinity; for (const v of [0, 2.5, -2.5, 5, -5, 7.5, -7.5]) { const dd = d0 + v; if (dd < 2 || dd > c.L - 2) continue; const q = chainAt(c, dd, ctx), y1 = deckY(dd) - st.deckT, t = stand(q, terrain(q.x, q.z) - 0.5, y1), m = t.moved + Math.abs(v) * 0.25; if (m < best) { best = m; d = dd; p = q; T0 = t; } if (m < 0.01) break; }
      if (T0 && !T0.o.length) continue;
    }
    const yTop = deckY(d) - st.deckT;
    const wr = inWater(c, d);
    let base = wr ? wr.level - 2.5 : terrain(p.x, p.z) - 0.5;
    if (archUnder && d > st.main.d0 + 1 && d < st.main.d1 - 1) base = archUnder(d);
    const H = yTop - base;
    if (H < 1.2) continue;
    if (wr && full > 9) {
      // Strompfeiler: Wandscheibe mit spitzen Vorköpfen
      beam(buf, [p.x, base, p.z], [p.x, yTop, p.z], full * 0.72, 2.6, C.concrete, [p.rx, p.rz]);
      for (const s of [-1, 1]) beam(buf, [p.x + p.rx * s * full * 0.4, base, p.z + p.rz * s * full * 0.4], [p.x + p.rx * s * full * 0.4, wr.level + 1.5, p.z + p.rz * s * full * 0.4], 1.8, 1.8, C.concrete, [p.dx, p.dz]);
    } else {
      const t = T0 || stand(p, base, yTop), top = t.frame ? 1.3 : 1.1; for (const o of t.o) column(buf, p.x + p.rx * o, p.z + p.rz * o, base, yTop - top, t.r, C.concrete);
      // Riegel über den Säulen, bei weit außen stehenden Säulen bis zu ihnen verlängert
      const half = t.frame ? full * 0.43 : full * 0.4, l = Math.min(-half, ...t.o.map((o) => o - t.r)), r = Math.max(half, ...t.o.map((o) => o + t.r)), m = (l + r) / 2, X = p.x + p.rx * m, Z = p.z + p.rz * m;
      beam(buf, [X, yTop - top, Z], [X, yTop, Z], r - l, t.frame ? 2.2 : 2.0, C.concrete, [p.rx, p.rz]);
    }
  }
  // Widerlager an den Brückenenden (wo die Brücke ins Gelände übergeht)
  if (!ctx.noAbut) for (const [d, dir] of [[0, 1], [c.L, -1]]) {
    if (!mine(Math.min(Math.max(d, 0), c.L - 0.001))) continue;
    const p = chainAt(c, Math.min(Math.max(d, 0.01), c.L - 0.01), ctx);
    const y = deckY(d);
    const g = terrain(p.x, p.z);
    if (y - g < 0.6) continue;
    const back = [p.x - p.dx * dir * 1.5, 0, p.z - p.dz * dir * 1.5];
    // in Stücken quer zur Brücke: nie auf einer Fahrbahn darunter, über einem Tunnel nur bis zu dessen Decke
    const full = 2 * W + 1.2, m = Math.max(3, Math.ceil(full / 1.2)), low = []; for (let q = 0; q < m; q++) { const o = -full / 2 + full * (q + 0.5) / m, x = back[0] + p.rx * o, z = back[2] + p.rz * o; low.push(under(x, z, g - 1, y, 0.2) ? null : Math.max(g - 1, tops(x, z))); }
    for (let q = 0; q < m;) { let r = q; while (r < m && low[r] === low[q]) r++; if (low[q] !== null && y - 0.2 - low[q] > 0.2) { const o = -full / 2 + full * (q + r) / 2 / m; beam(buf, [back[0] + p.rx * o, low[q], back[2] + p.rz * o], [back[0] + p.rx * o, y - 0.2, back[2] + p.rz * o], full * (r - q) / m, 3, C.abut, [p.rx, p.rz]); } q = r; }
    if (y - g > 1.1) for (const s of [-1, 1]) wing(buf, ctx, p, dir, s, W + 0.4, y, (x, z) => under(x, z, g - 1, y, 0.2) || tops(x, z) > g);
  }
  if (!st.main || c.skipMain) return;
  const m = st.main, span = m.d1 - m.d0;
  // Zwillingsbrücken (je Richtung ein Überbau): gemeinsames Tragwerk über beide Fahrbahnen
  const offs = c.twinOffs || [];
  const sMin = ctx.side ? ctx.side[0] : Math.min(0, ...offs) - W, sMax = ctx.side ? ctx.side[1] : Math.max(0, ...offs) + W;   // side: Ebenen des Tragwerks bei Eisenbahnbrücken
  const sC = (sMin + sMax) / 2;
  const Wt = (sMax - sMin) / 2;
  const chainAt0 = chainAt;
  const chainAtS = (cc, d, cx) => { const p = chainAt0(cc, d, cx); p.x += p.rx * sC; p.z += p.rz * sC; return p; };
  const sideOff = ctx.side ? Wt : Wt + 0.6;
  // ---------------------------------------------------------------- Schrägseilbrücke
  if (st.type === 'cable') {
    const Hp = Math.max(40, Math.min(150, span * 0.26));
    for (const dp of st.pylons) {
      const p = chainAtS(c, dp, ctx);
      const y0 = deckY(dp);
      const wr = inWater(c, dp);
      const base = wr ? wr.level - 2 : terrain(p.x, p.z) - 0.5;
      const apex = [p.x, y0 + Hp, p.z];
      const H0 = Math.max(4, y0 - base);
      const b = (Wt + 2.2) * (Hp + H0) / Hp;   // A-Form: Beine außerhalb der Fahrbahn
      if (mine(dp)) {
        for (const s of [-1, 1]) beam(buf, [p.x + p.rx * s * b, base, p.z + p.rz * s * b], apex, 3.0, 3.6, C.concrete, null);
        // Querriegel unter der Fahrbahn
        const k = (y0 - st.deckT - base) / (Hp + H0);
        beam(buf, [p.x + p.rx * b * (1 - k), y0 - st.deckT - 0.8, p.z + p.rz * b * (1 - k)], [p.x - p.rx * b * (1 - k), y0 - st.deckT - 0.8, p.z - p.rz * b * (1 - k)], 3, 2.2, C.concrete, null);
      }
      // Seilfächer zur Feldmitte und zur Uferseite, zwei Seilebenen an den Fahrbahnrändern
      const toMid = dp === st.pylons[0] ? 1 : -1;
      const nCab = Math.max(4, Math.floor((span * 0.46 - 18) / 13));
      for (const dir of [toMid, -toMid]) {
        for (let q = 0; q < nCab; q++) {
          const dd = dp + dir * (18 + q * 13);
          if (dd < 1 || dd > c.L - 1 || !mine(dd)) continue;
          const a = chainAtS(c, dd, ctx);
          const ya = deckY(dd) + 0.3;
          const hTop = Hp * (0.97 - 0.3 * (1 - q / nCab));
          for (const s of [-1, 1]) {
            const f = 1 - (H0 + hTop) / (Hp + H0);   // Lage auf dem schrägen Pylonbein in dieser Höhe
            const topX = p.x + p.rx * s * b * f, topZ = p.z + p.rz * s * b * f;
            buf.mat = M.PLAIN;
            beam(buf, [a.x + a.rx * s * (Wt - 0.4), ya, a.z + a.rz * s * (Wt - 0.4)], [topX, y0 + hTop, topZ], 0.34, 0.34, C.cable, null);
            buf.mat = M.CONCRETE;
          }
        }
      }
    }
    return;
  }
  // ---------------------------------------------------------------- Hängebrücke
  if (st.type === 'suspension') {
    const f = span / 10, Ht = Math.max(span * 0.11 + 10, f + 8);
    const [t0, t1] = st.pylons, [a0, a1] = st.anchors;
    const yT0 = deckY(t0) + Ht, yT1 = deckY(t1) + Ht;
    const cableY = (d) => {
      if (d <= t0) return deckY(a0) + 1 + (yT0 - deckY(a0) - 1) * Math.max(0, (d - a0) / Math.max(1, t0 - a0));
      if (d >= t1) return deckY(a1) + 1 + (yT1 - deckY(a1) - 1) * Math.max(0, (a1 - d) / Math.max(1, a1 - t1));
      const u = (d - t0) / (t1 - t0);
      return yT0 + (yT1 - yT0) * u - 4 * f * u * (1 - u);
    };
    const col = st.seed < 0.35 ? STEEL[1] : C.concrete;
    if (st.seed < 0.35) buf.mat = M.PLAIN;
    for (const dp of st.pylons) {
      if (!mine(dp)) continue;
      const p = chainAtS(c, dp, ctx);
      const wr = inWater(c, dp);
      const base = wr ? wr.level - 2 : terrain(p.x, p.z) - 0.5;
      const top = deckY(dp) + Ht;
      for (const s of [-1, 1]) beam(buf, [p.x + p.rx * s * sideOff, base, p.z + p.rz * s * sideOff], [p.x + p.rx * s * sideOff, top + 2, p.z + p.rz * s * sideOff], 3.4, 4.2, col, [p.dx, p.dz]);
      for (const yy of [top + 1, deckY(dp) + Ht * 0.55, deckY(dp) - st.deckT - 1]) beam(buf, [p.x + p.rx * sideOff, yy, p.z + p.rz * sideOff], [p.x - p.rx * sideOff, yy, p.z - p.rz * sideOff], 2.6, 2.6, col, null);
    }
    buf.mat = M.PLAIN;
    for (let d = a0; d < a1; d += 10) {
      const d2 = Math.min(a1, d + 10);
      if (!mine(d)) continue;
      const pa = chainAtS(c, d, ctx), pb = chainAtS(c, d2, ctx);
      for (const s of [-1, 1]) {
        beam(buf, [pa.x + pa.rx * s * sideOff, cableY(d), pa.z + pa.rz * s * sideOff], [pb.x + pb.rx * s * sideOff, cableY(d2), pb.z + pb.rz * s * sideOff], 0.8, 0.8, C.cable, null);
        // Hänger senkrecht zur Fahrbahn
        if (d > t0 + 4 && d < t1 - 4) beam(buf, [pa.x + pa.rx * s * sideOff, deckY(d) + 0.2, pa.z + pa.rz * s * sideOff], [pa.x + pa.rx * s * sideOff, cableY(d), pa.z + pa.rz * s * sideOff], 0.12, 0.12, C.cable, [pa.dx, pa.dz]);
      }
    }
    return;
  }
  // ---------------------------------------------------------------- Stabbogen über der Fahrbahn
  if (st.type === 'arch') {
    const Ha = Math.max(ctx.side ? 11 : 8, Math.min(60, span * 0.19));
    const ay = (d) => { const u = (d - m.d0) / span; return deckY(d) + Ha * 4 * u * (1 - u); };
    const step = Math.max(4, span / 24);
    buf.mat = M.PLAIN;
    for (let d = m.d0; d < m.d1 - 0.01; d += step) {
      const d2 = Math.min(m.d1, d + step);
      if (!mine(d)) continue;
      const pa = chainAtS(c, d, ctx), pb = chainAtS(c, d2, ctx);
      for (const s of [-1, 1]) {
        beam(buf, [pa.x + pa.rx * s * sideOff, ay(d), pa.z + pa.rz * s * sideOff], [pb.x + pb.rx * s * sideOff, ay(d2), pb.z + pb.rz * s * sideOff], 1.1, 1.6, steel, null);
        if (d > m.d0 + 1) beam(buf, [pa.x + pa.rx * s * sideOff, deckY(d), pa.z + pa.rz * s * sideOff], [pa.x + pa.rx * s * sideOff, ay(d), pa.z + pa.rz * s * sideOff], 0.14, 0.14, C.cable, [pa.dx, pa.dz]);
      }
      // Windverband oben zwischen den Bögen
      const u = (d - m.d0) / span;
      if (4 * u * (1 - u) * Ha > (ctx.side ? 8 : Ha * 0.8)) beam(buf, [pa.x + pa.rx * sideOff, ay(d), pa.z + pa.rz * sideOff], [pa.x - pa.rx * sideOff, ay(d), pa.z - pa.rz * sideOff], 0.7, 0.9, steel, null);
    }
    return;
  }
  // ---------------------------------------------------------------- Fachwerk
  if (st.type === 'truss') {
    const Ht = Math.max(ctx.side ? 8.2 : 6, Math.min(12, span * 0.12));
    const N = Math.max(3, Math.round(span / 8)), P = span / N;
    buf.mat = M.PLAIN;
    for (let q = 0; q < N; q++) {
      const d = m.d0 + q * P, d2 = d + P;
      if (!mine(d)) continue;
      const pa = chainAtS(c, d, ctx), pb = chainAtS(c, d2, ctx);
      const ya = deckY(d) - 0.2, yb = deckY(d2) - 0.2;
      for (const s of [-1, 1]) {
        const A = [pa.x + pa.rx * s * sideOff, ya, pa.z + pa.rz * s * sideOff], B = [pb.x + pb.rx * s * sideOff, yb, pb.z + pb.rz * s * sideOff];
        const At = [A[0], ya + Ht, A[2]], Bt = [B[0], yb + Ht, B[2]];
        beam(buf, A, B, 0.6, 0.7, steel, null);                                     // Untergurt
        if (q > 0 && q < N - 1) beam(buf, At, Bt, 0.6, 0.7, steel, null);           // Obergurt
        if (q === 0) beam(buf, A, Bt, 0.6, 0.7, steel, null);                       // schräge Endpfosten
        else if (q === N - 1) beam(buf, At, B, 0.6, 0.7, steel, null);
        else {
          beam(buf, A, At, 0.4, 0.4, steel, null);                                  // Pfosten
          beam(buf, q % 2 ? A : At, q % 2 ? Bt : B, 0.35, 0.35, steel, null);       // Diagonale
        }
      }
      if (q > 0 && q < N - 1) beam(buf, [pa.x + pa.rx * sideOff, ya + Ht, pa.z + pa.rz * sideOff], [pa.x - pa.rx * sideOff, ya + Ht, pa.z - pa.rz * sideOff], 0.4, 0.5, steel, null);
    }
    return;
  }
  // ---------------------------------------------------------------- Bogen unter der Fahrbahn
  if (st.type === 'archDeck' && archUnder) {
    const step = Math.max(5, span / 26);
    for (let d = m.d0; d < m.d1 - 0.01; d += step) {
      const d2 = Math.min(m.d1, d + step);
      if (!mine(d)) continue;
      const pa = chainAtS(c, d, ctx), pb = chainAtS(c, d2, ctx);
      for (const s of [-1, 1]) beam(buf, [pa.x + pa.rx * s * Wt * 0.45, archUnder(d), pa.z + pa.rz * s * Wt * 0.45], [pb.x + pb.rx * s * Wt * 0.45, archUnder(d2), pb.z + pb.rz * s * Wt * 0.45], 2.4, 2.2, C.concrete, null);
    }
  }
}

// Parallele Brückenketten (eine je Richtung) mit gleicher Hauptöffnung paaren: die mit dem kleinsten Schlüssel baut
// das Tragwerk über beide Überbauten (twinOffs = seitliche Lage der anderen Achsen), die anderen nur ihren Überbau
export function pairTwins(chains, unitM) {
  const big = chains.filter(c => c.style && c.style.main && c.style.type !== 'beam');
  const info = big.map(c => {
    const d = (c.style.main.d0 + c.style.main.d1) / 2, ns = c.prof.length;
    const f = Math.max(0, Math.min(ns - 2, Math.floor(d / c.step)));
    let dx = c.pos[f * 2 + 2] - c.pos[f * 2], dz = c.pos[f * 2 + 3] - c.pos[f * 2 + 1];
    const l = Math.hypot(dx, dz) || 1;
    return { c, x: c.pos[f * 2], z: c.pos[f * 2 + 1], dx: dx / l, dz: dz / l, key: c.chain[0][0] * 1e7 + c.chain[0][1] };
  });
  for (const a of info) { a.c.twinOffs = null; a.c.skipMain = false; }
  for (const a of info) {
    for (const b of info) {
      if (a === b || a.c.style.type !== b.c.style.type) continue;
      const dist = Math.hypot(b.x - a.x, b.z - a.z) * unitM;
      if (dist > 70 || Math.abs(a.dx * b.dx + a.dz * b.dz) < 0.9) continue;
      if (b.key < a.key) { a.c.skipMain = true; continue; }
      const lat = ((b.x - a.x) * -a.dz + (b.z - a.z) * a.dx) * unitM;   // + = rechts von a
      (a.c.twinOffs || (a.c.twinOffs = [])).push(lat);
    }
  }
}

// ------------------------------------------------------------------ Tunnelportal
// Rahmen mit Stirnwand am Tunnelende: p = Achspunkt, (dx, dz) zeigt in den Tunnel hinein
// cover: Gelände über dem Portal (Höhe über der Fahrbahn); die Brüstung steht knapp darüber
export function tunnelPortal(buf, p, dx, dz, y, hw, H, cover = H + 1.5, over = null, tube = null, X = null) {
  const rx = -dz, rz = dx, W = hw + 1.0, wall = 2.6, top = Math.max(H + 0.9, Math.min(H + 2.4, cover + 0.75));
  const at = (s, back) => [p.x + rx * s - dx * back, p.z + rz * s - dz * back], face = (s0, s1, y0, y1, back, depth, col) => { const [x, z] = at((s0 + s1) / 2, back); beam(buf, [x, y0, z], [x, y1, z], s1 - s0, depth, col, [rx, rz]); };
  buf.mat = M.CONCRETE;
  // Seitenpfeiler und Sturz (Stirnfläche nach außen), oben das Gesims
  const I = W - 0.04;   // etwas vor der Wand der Röhre, sonst flimmern beide
  for (const [s0, s1, low] of [[-W - wall, -I, -1], [-I, I, H], [I, W + wall, -1]]) for (const [u, v, t] of skyline((s) => at(s, 0.6), s0, s1, y, top, over, low < 0 && tube && ((x, z) => tube(x, z, y, p.e)))) {
    if (t < low + 0.15) continue; if (X) facing(X.tun, at(u, 1.415), at(v, 1.415), y + low, y + t, y, u, v, [-dx, -dz]); face(u, v, y + low - (low < 0 ? 0 : 0.02), y + t, 0.6, 1.6, C.portal); if (t === top) face(u - (u === -W - wall ? 0.3 : 0), v + (v === W + wall ? 0.3 : 0), y + top - 0.2, y + top + 0.35, 1.0, 2.2, C.fascia);
  }
}
// Oberkante einer Stirnwand in Stücken [von, bis, Höhe]: Wo oben eine Fahrbahn über die Wand oder dicht daneben führt, endet sie
// unter deren Belag. over(x, z, y0, y1): Höhe einer Fahrbahn an dieser Stelle zwischen y0 und y1 (oder null); tube(x, z): Röhre eines
// Nachbartunnels (dort steht nichts)
export function skyline(at, s0, s1, y, top, over, tube = null) {
  const n = over || tube ? Math.max(1, Math.round((s1 - s0) / 0.65)) : 1, out = [];
  for (let i = 0; i < n; i++) {
    const a = s0 + (s1 - s0) * i / n, b = i === n - 1 ? s1 : s0 + (s1 - s0) * (i + 1) / n, q = at((a + b) / 2), h = tube && tube(q[0], q[1]) ? y - 9 : over ? over(q[0], q[1], y + 1.2, y + top + 0.5) : null, t = h === null ? top : Math.min(top - 0.01, h - y - 0.12), p = out[out.length - 1];
    if (p && (p[2] === t || (p[2] !== top && t !== top && Math.abs(p[2] - t) < 0.12))) p[1] = b; else out.push([a, b, t]);
  }
  return out;
}
