// Brücken & Tunnel: Ketten über Kachelgrenzen hinweg verfolgen und Höhenprofile berechnen
import { getTileData } from './tiles.js';
import { ensureDem, demHeight } from './dem.js';
import { TILE_M } from '../shared/geo.js';

const STEP = 10; // Meter zwischen Profilstützpunkten

function partGlobal(part, tx, ty, E) {
  const out = new Float64Array(part.length);
  for (let i = 0; i < part.length; i += 2) { out[i] = tx * E + part[i]; out[i + 1] = ty * E + part[i + 1]; }
  return out;
}

// Nächster Punkt auf einem Polylinienzug: liefert {seg, t, dist2}
function nearestOnLine(g, px, py) {
  let best = { seg: -1, t: 0, d2: Infinity };
  for (let i = 0; i + 3 < g.length; i += 2) {
    const ax = g[i], ay = g[i + 1], bx = g[i + 2], by = g[i + 3];
    const dx = bx - ax, dy = by - ay; const l2 = dx * dx + dy * dy;
    let t = l2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = ax + dx * t - px, qy = ay + dy * t - py;
    const d2 = qx * qx + qy * qy;
    if (d2 < best.d2) best = { seg: i / 2, t, d2 };
  }
  return best;
}

async function extend(end, prev, tx, ty, E, brunnel, visited, depth) {
  // end, prev: [gx, gy]
  if (depth > 9) return { pts: [], portal: false };
  const lu = end[0] - tx * E, lv = end[1] - ty * E;
  const inside = lu >= 0 && lu <= E && lv >= 0 && lv <= E;
  const ntx = inside ? tx : Math.floor(end[0] / E), nty = inside ? ty : Math.floor(end[1] / E);
  let T;
  try { T = await getTileData(ntx, nty); } catch (e) { return { pts: [], portal: false }; }
  if (!T || T.extent !== E) return { pts: [], portal: false };
  const dirx = end[0] - prev[0], diry = end[1] - prev[1];
  const dl = Math.hypot(dirx, diry) || 1;
  let best = null;
  for (let ri = 0; ri < T.roads.length; ri++) {
    const r = T.roads[ri];
    if (r.brunnel !== brunnel || !r.prof) continue;
    for (let pi = 0; pi < r.parts.length; pi++) {
      const vk = ntx + '/' + nty + ':' + ri + ':' + pi;
      if (visited.has(vk)) continue;
      const g = partGlobal(r.parts[pi], ntx, nty, E);
      const n = nearestOnLine(g, end[0], end[1]);
      if (n.d2 > 2.25) continue;
      // Richtung prüfen
      const sx = g[n.seg * 2 + 2] - g[n.seg * 2], sy = g[n.seg * 2 + 3] - g[n.seg * 2 + 1];
      const sl = Math.hypot(sx, sy) || 1;
      const dot = (sx * dirx + sy * diry) / (sl * dl);
      // Am Endpunkt eines Teilstücks ist die Richtung nicht aussagekräftig (Knick): Endpunkte bevorzugen
      const atStart = n.seg === 0 && n.t < 0.01;
      const atEnd = n.seg === g.length / 2 - 2 && n.t > 0.99;
      let score = Math.abs(dot) + (atStart || atEnd ? 0.5 : 0) - Math.sqrt(n.d2) * 0.1;
      if (r.prof.cls === undefined) score -= 1;
      if (!best || score > best.score) best = { score, g, n, dot, vk, atStart, atEnd };
    }
  }
  if (!best) return { pts: [], portal: true };
  visited.add(best.vk);
  const { g, n } = best;
  const npt = g.length / 2;
  let forward;
  if (best.atStart) forward = true;
  else if (best.atEnd) forward = false;
  else forward = best.dot >= 0;
  const pts = [];
  if (forward) { for (let i = n.seg + 1; i < npt; i++) pts.push([g[i * 2], g[i * 2 + 1]]); }
  else { for (let i = n.seg; i >= 0; i--) pts.push([g[i * 2], g[i * 2 + 1]]); }
  if (pts.length === 0) return { pts: [], portal: true };
  const last = pts[pts.length - 1];
  const prevP = pts.length > 1 ? pts[pts.length - 2] : end;
  const rec = await extend(last, prevP, ntx, nty, E, brunnel, visited, depth + 1);
  return { pts: pts.concat(rec.pts), portal: rec.portal };
}

function smoothstep(a, b, x) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

async function buildChain(tx, ty, T, ri, pi, s) {
  const E = T.extent;
  const r = T.roads[ri];
  const g = partGlobal(r.parts[pi], tx, ty, E);
  const n = g.length / 2;
  const visited = new Set([tx + '/' + ty + ':' + ri + ':' + pi]);
  const P = []; for (let i = 0; i < n; i++) P.push([g[i * 2], g[i * 2 + 1]]);
  if (n < 2) return null;
  const fwd = await extend(P[n - 1], P[n - 2], tx, ty, E, r.brunnel, visited, 0);
  const bwd = await extend(P[0], P[1], tx, ty, E, r.brunnel, visited, 0);
  let chain = bwd.pts.slice().reverse().concat(P, fwd.pts);
  // Doppelte Punkte entfernen
  const c2 = [chain[0]];
  for (let i = 1; i < chain.length; i++) { const a = c2[c2.length - 1], b = chain[i]; if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > 0.05) c2.push(b); }
  chain = c2;
  // Orientierung normieren, damit jede Kachel dieselbe Kette gleich berechnet
  const A = chain[0], B = chain[chain.length - 1];
  if (A[0] > B[0] || (A[0] === B[0] && A[1] > B[1])) chain.reverse();
  const unitM = TILE_M / E * s;
  const cum = new Float64Array(chain.length);
  for (let i = 1; i < chain.length; i++) cum[i] = cum[i - 1] + Math.hypot(chain[i][0] - chain[i - 1][0], chain[i][1] - chain[i - 1][1]) * unitM;
  const L = cum[cum.length - 1];
  // Höhendaten laden
  let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
  for (const p of chain) { minx = Math.min(minx, p[0]); miny = Math.min(miny, p[1]); maxx = Math.max(maxx, p[0]); maxy = Math.max(maxy, p[1]); }
  const mPerUnit = TILE_M / E;
  await ensureDem(minx * mPerUnit, miny * mPerUnit, maxx * mPerUnit, maxy * mPerUnit);
  const ns = Math.max(2, Math.ceil(L / STEP) + 1);
  const step = L / (ns - 1);
  const terr = new Float32Array(ns);
  const pos = new Float64Array(ns * 2);
  let seg = 0;
  for (let i = 0; i < ns; i++) {
    const d = i * step;
    while (seg < chain.length - 2 && cum[seg + 1] < d) seg++;
    const l = cum[seg + 1] - cum[seg];
    const t = l > 0 ? Math.min(1, Math.max(0, (d - cum[seg]) / l)) : 0;
    const gx = chain[seg][0] + (chain[seg + 1][0] - chain[seg][0]) * t;
    const gy = chain[seg][1] + (chain[seg + 1][1] - chain[seg][1]) * t;
    pos[i * 2] = gx; pos[i * 2 + 1] = gy;
    terr[i] = demHeight(gx * mPerUnit, gy * mPerUnit);
  }
  const hA = terr[0], hB = terr[ns - 1];
  const prof = new Float32Array(ns);
  const G = 0.05;
  if (r.brunnel === 'bridge') {
    const hump = Math.min(L * 0.015, 4);
    for (let i = 0; i < ns; i++) {
      const t = i / (ns - 1);
      prof[i] = Math.max(hA + (hB - hA) * t + hump * Math.sin(Math.PI * t), terr[i] + 1.0 * Math.sin(Math.PI * t));
    }
    // Steigung begrenzen (nur anheben)
    for (let i = 1; i < ns; i++) prof[i] = Math.max(prof[i], prof[i - 1] - G * step);
    for (let i = ns - 2; i >= 0; i--) prof[i] = Math.max(prof[i], prof[i + 1] - G * step);
  } else {
    const dip = Math.min(L * 0.03, 30);
    for (let i = 0; i < ns; i++) {
      const t = i / (ns - 1);
      const dEnd = Math.min(i * step, L - i * step);
      const clear = 7.5 * smoothstep(0, 70, dEnd);
      prof[i] = Math.min(hA + (hB - hA) * t - dip * Math.sin(Math.PI * t), terr[i] - clear);
    }
    for (let i = 1; i < ns; i++) prof[i] = Math.min(prof[i], prof[i - 1] + G * step);
    for (let i = ns - 2; i >= 0; i--) prof[i] = Math.min(prof[i], prof[i + 1] + G * step);
  }
  prof[0] = hA; prof[ns - 1] = hB;
  return { chain, cum, L, step, prof, terr, pos, brunnel: r.brunnel, portalA: bwd.portal, portalB: fwd.portal };
}

// Höhe aus einem Profil an Kettendistanz d
export function profileAt(c, d) {
  const f = Math.max(0, Math.min(c.prof.length - 1, d / c.step));
  const i = Math.min(c.prof.length - 2, Math.floor(f));
  const t = f - i;
  return c.prof[i] * (1 - t) + c.prof[i + 1] * t;
}

// Projektion eines globalen Punkts auf eine Kette -> Distanz
export function chainDistance(c, gx, gy) {
  let best = Infinity, bd = 0;
  const ch = c.chain;
  for (let i = 0; i < ch.length - 1; i++) {
    const ax = ch[i][0], ay = ch[i][1], bx = ch[i + 1][0], by = ch[i + 1][1];
    const dx = bx - ax, dy = by - ay; const l2 = dx * dx + dy * dy;
    let t = l2 > 0 ? ((gx - ax) * dx + (gy - ay) * dy) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = ax + dx * t - gx, qy = ay + dy * t - gy;
    const d2 = qx * qx + qy * qy;
    if (d2 < best) { best = d2; bd = c.cum[i] + (c.cum[i + 1] - c.cum[i]) * t; }
  }
  return { d: bd, d2: best };
}

// Alle Brücken/Tunnel einer Kachel auflösen: Map "ri:pi" -> Kette
export async function resolveBrunnels(tx, ty, T, s) {
  const E = T.extent;
  const result = new Map();
  const chains = [];
  for (let ri = 0; ri < T.roads.length; ri++) {
    const r = T.roads[ri];
    if (!r.brunnel || !r.prof) continue;
    for (let pi = 0; pi < r.parts.length; pi++) {
      const key = ri + ':' + pi;
      if (result.has(key)) continue;
      // Gehört das Teilstück schon zu einer bekannten Kette?
      const part = r.parts[pi];
      const g0x = tx * E + part[0], g0y = ty * E + part[1];
      const gnx = tx * E + part[part.length - 2], gny = ty * E + part[part.length - 1];
      let found = null;
      for (const c of chains) {
        if (c.brunnel !== r.brunnel) continue;
        if (chainDistance(c, g0x, g0y).d2 < 0.5 && chainDistance(c, gnx, gny).d2 < 0.5) { found = c; break; }
      }
      if (!found) {
        try { found = await buildChain(tx, ty, T, ri, pi, s); } catch (e) { console.warn('Kettenfehler', e); found = null; }
        if (found) chains.push(found);
      }
      if (found) result.set(key, found);
    }
  }
  return { map: result, chains };
}
