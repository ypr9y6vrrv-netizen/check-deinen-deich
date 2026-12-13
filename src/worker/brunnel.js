// Brücken & Tunnel: Ketten über Kachelgrenzen hinweg verfolgen und Höhenprofile berechnen
import { getTileData } from './tiles.js';
import { ensureDem, demHeight } from './dem.js';
import { classifyRings } from './mvt.js';
import { TILE_M, hash32 } from '../shared/geo.js';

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

// ---------------------------------------------------------------- Wasser unter Brücken
// Wasserflächen einer Kachel (je Kachel einmal aufbereitet): Art 1 = Fluss/Meer/Hafen/Kanal (schiffbar), 2 = See, 3 = Teich
const waterCache = new WeakMap();
function waterOf(T) {
  let w = waterCache.get(T);
  if (w) return w;
  w = [];
  const L = T.layers && T.layers.water;
  if (L) for (const f of L.features) {
    if (f.type !== 3 || !f.geom) continue;
    const cl = f.props.class;
    if (cl === 'swimming_pool' || f.props.brunnel === 'tunnel') continue;
    const kind = (cl === 'river' || cl === 'ocean' || cl === 'dock' || cl === 'canal') ? 1 : cl === 'pond' ? 3 : 2;
    for (const poly of classifyRings(f.geom)) {
      const o = poly.outer;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < o.length; i += 2) { if (o[i] < x0) x0 = o[i]; if (o[i] > x1) x1 = o[i]; if (o[i + 1] < y0) y0 = o[i + 1]; if (o[i + 1] > y1) y1 = o[i + 1]; }
      w.push({ x0, y0, x1, y1, outer: o, holes: poly.holes, kind });
    }
  }
  waterCache.set(T, w);
  return w;
}
function ringHas(r, x, y) {
  let inside = false;
  for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) {
    const xi = r[i], yi = r[i + 1], xj = r[j], yj = r[j + 1];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
function waterKind(list, x, y) {
  let best = 0;
  for (const p of list) {
    if (x < p.x0 || x > p.x1 || y < p.y0 || y > p.y1) continue;
    if (!ringHas(p.outer, x, y)) continue;
    let hole = false;
    for (const h of p.holes) if (ringHas(h, x, y)) { hole = true; break; }
    if (!hole && (best === 0 || p.kind < best)) best = p.kind;
  }
  return best;
}

// Wasser entlang der Kette (je Profilpunkt) → zusammenhängende Abschnitte; größter schiffbarer = Hauptöffnung
async function waterAlong(pos, ns, step, E, terr) {
  const kind = new Uint8Array(ns);
  const tiles = new Map();
  for (let i = 0; i < ns; i++) {
    const gx = pos[i * 2], gy = pos[i * 2 + 1];
    const tx = Math.floor(gx / E), ty = Math.floor(gy / E);
    const key = tx + '/' + ty;
    let T = tiles.get(key);
    if (T === undefined) { try { T = await getTileData(tx, ty); } catch (e) { T = null; } tiles.set(key, T); }
    if (T && T.extent === E) kind[i] = waterKind(waterOf(T), gx - tx * E, gy - ty * E);
  }
  const runs = [];
  for (let i = 0; i < ns;) {
    if (!kind[i]) { i++; continue; }
    let j = i, k = kind[i];
    const lv = [];
    while (j < ns && kind[j]) { k = Math.min(k, kind[j]); lv.push(terr[j]); j++; }
    lv.sort((a, b) => a - b);
    runs.push({ d0: i * step, d1: (j - 1) * step, kind: k, level: lv[Math.floor(lv.length / 2)] });
    i = j;
  }
  let main = null;
  for (const r of runs) {
    const W = r.d1 - r.d0, score = W * (r.kind === 1 ? 3 : r.kind === 2 ? 1.5 : 1);
    if (!main || score > main.score) main = { ...r, W, score };
  }
  return { kind, runs, main };
}

// Lichte Höhe über dem Wasser: schiffbare Gewässer je nach Breite (Seehäfen bis ~55 m), Seen, Teiche
function clearanceOf(run) {
  const W = run.d1 - run.d0;
  if (run.kind === 1) return W < 30 ? 3.5 : W < 80 ? 5.5 : W < 150 ? 7.5 : Math.max(10, Math.min(55, W * 0.12));
  if (run.kind === 2) return W > 40 ? 4 : 2.5;
  return 1.5;
}

// Bauart und Aufteilung einer Brücke (für alle Kacheln gleich, da nur aus der Kette abgeleitet)
function bridgeStyle(c, maxH) {
  const L = c.L, m = c.water && c.water.main, pr = c.prof;
  const A = c.chain[0], B = c.chain[c.chain.length - 1];
  const rnd = hash32(Math.round(A[0] * 7 + B[0] * 3), Math.round(A[1] * 5 + B[1] * 11), Math.round(L));
  const W = m ? m.d1 - m.d0 : 0;
  let type = 'beam';
  const main = pr.rank >= 6 && !pr.ramp;   // große Tragwerke nur für Hauptfahrbahnen, nicht für Rampen
  if (L < 30 && W < 20) type = 'slab';
  else if (main && m && m.kind === 1 && W >= 650 && L > 1300) type = 'suspension';
  else if (main && m && m.kind === 1 && W >= 170 && L > 450) type = 'cable';
  else if (m && W >= 30 && W <= 230 && L < 700) type = rnd < 0.4 ? 'arch' : rnd < 0.7 ? 'truss' : 'beam';
  else if (!m && maxH > 35 && L > 250 && rnd < 0.35) type = 'archDeck';   // hohe Talbrücke als Bogen unter der Fahrbahn
  const S = Math.max(30, Math.min(55, 28 + 0.35 * maxH));
  const st = { type, seed: rnd, piers: [], pylons: [], main: null, deckT: 0, anchors: null, walk: pr.rank >= 4 && pr.rank <= 7, barrier: pr.cls === 'motorway' || pr.cls === 'trunk' };
  if (type === 'slab') { st.deckT = 0.9; return st; }
  if (type === 'cable') { st.main = { d0: m.d0 - 12, d1: m.d1 + 12 }; st.pylons = [st.main.d0, st.main.d1]; st.deckT = 2.6; }
  else if (type === 'suspension') { st.main = { d0: m.d0 - 18, d1: m.d1 + 18 }; st.pylons = [st.main.d0, st.main.d1]; const span = st.main.d1 - st.main.d0; st.anchors = [Math.max(0, st.main.d0 - span * 0.32), Math.min(L, st.main.d1 + span * 0.32)]; st.deckT = 3.0; }
  else if (type === 'arch' || type === 'truss') { st.main = { d0: m.d0 - 4, d1: m.d1 + 4 }; st.deckT = 1.4; }
  else if (type === 'archDeck') { const a = L * 0.22, b = L * 0.78; st.main = { d0: a, d1: b }; st.deckT = 1.8; }
  else st.deckT = Math.max(1.3, Math.min(3.2, S / 18));
  if (st.main) { st.main.d0 = Math.max(4, st.main.d0); st.main.d1 = Math.min(L - 4, st.main.d1); }
  // Pfeiler: gleichmäßig außerhalb der Hauptöffnung, an deren Enden; breite Gewässer bei Balkenbrücken mit Strompfeilern
  const place = (a, b, span) => {
    const n = Math.max(1, Math.round((b - a) / span));
    for (let q = 1; q < n; q++) st.piers.push(a + (b - a) * q / n);
  };
  if (st.main) {
    place(0, st.main.d0, S); place(st.main.d1, L, S);
    st.piers.push(st.main.d0, st.main.d1);
    if (type === 'archDeck') place(st.main.d0, st.main.d1, S);   // Ständer auf dem Bogen
  } else if (m && W > 1.6 * S) {
    place(0, Math.max(1, m.d0 - 2), S); st.piers.push(m.d0 - 2, m.d1 + 2);
    place(m.d0 - 2, m.d1 + 2, Math.min(110, Math.max(70, W / Math.ceil(W / 90)))); place(m.d1 + 2, L, S);
  } else if (m && W > 8) {
    place(0, m.d0 - 2, S); st.piers.push(m.d0 - 2, m.d1 + 2); place(m.d1 + 2, L, S);
  } else place(0, L, S);
  st.piers = st.piers.filter(d => d > 3 && d < L - 3).sort((x, y) => x - y);
  return st;
}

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
  let water = null;
  if (r.brunnel === 'bridge') {
    const hump = Math.min(L * 0.015, 4);
    for (let i = 0; i < ns; i++) {
      const t = i / (ns - 1);
      prof[i] = Math.max(hA + (hB - hA) * t + hump * Math.sin(Math.PI * t), terr[i] + 1.0 * Math.sin(Math.PI * t));
    }
    // Lichte Höhe über Gewässern (Schifffahrt), begrenzt durch die erreichbare Rampenneigung von den Enden aus
    water = await waterAlong(pos, ns, step, E, terr);
    const Gw = 0.045;
    for (const run of water.runs) {
      const need = run.level + clearanceOf(run) + 1.5;
      for (let i = 0; i < ns; i++) {
        const d = i * step;
        if (d < run.d0 - 8 || d > run.d1 + 8) continue;
        const reach = Math.min(hA + Gw * d, hB + Gw * (L - d));
        prof[i] = Math.max(prof[i], Math.min(need, reach));
      }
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
  const c = { chain, cum, L, step, prof, terr, pos, brunnel: r.brunnel, portalA: bwd.portal, portalB: fwd.portal, prof0: r.prof, water };
  c.prof = prof; c.profRoad = r.prof;
  if (r.brunnel === 'bridge') {
    let maxH = 0;
    for (let i = 0; i < ns; i++) maxH = Math.max(maxH, prof[i] - terr[i]);
    c.style = bridgeStyle({ ...c, prof: r.prof }, maxH);
  }
  return c;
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
