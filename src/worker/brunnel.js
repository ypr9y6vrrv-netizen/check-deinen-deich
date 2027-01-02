// Brücken & Tunnel: Ketten über Kachelgrenzen hinweg verfolgen und Höhenprofile berechnen
import { getNetTile } from './tiles.js';
import { ensureDem, demHeight } from './dem.js';
import { classifyRings } from './mvt.js';
import { TILE_M, hash32 } from '../shared/geo.js';

const STEP = 10; // Meter zwischen Profilstützpunkten

// Größte Steigung, die das Gelände einer Strecke geben darf. Steilere Stellen sind Fehler der Höhendaten: Hochhäuser,
// Baumkronen und Böschungskanten stehen darin als Buckel.
const SLOPE = { motorway: 0.07, trunk: 0.08, primary: 0.1, secondary: 0.12, tertiary: 0.14, raceway: 0.12, minor: 0.18, busway: 0.12, service: 0.22, track: 0.28 };
const RAIL_SLOPE = [0.04, 0.05, 0.05, 0.08];
export const maxSlope = (prof) => prof.cls === 'rail' ? (prof.lrt ? 0.085 : RAIL_SLOPE[prof.kind]) : prof.ramp ? 0.09 : SLOPE[prof.cls] || 0.18;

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

// Ketten gibt es für Straßen (T.roads), Gleise (T.railNet) und Fußwegbrücken (T.stege); NL nennt die Liste
const partKey = (NL, tx, ty, ri, pi) => (NL === 'roads' ? '' : NL === 'stege' ? 'f' : 's') + tx + '/' + ty + ':' + ri + ':' + pi;

const TOUCH2 = 2.25;   // (1,5 Kacheleinheiten)² – Teilstücke, die sich so nah kommen, gelten als verbunden

// Alle Teilstücke derselben Art (Brücke/Tunnel), die den Punkt P berühren, als „Arme“ (Richtung vom Punkt weg).
// Ein Teilstück, das durch P hindurchläuft (P liegt mitten darauf), ergibt zwei Arme, die zusammengehören.
function armsAt(NL, T, tx, ty, E, brunnel, P) {
  const arms = [], list = T[NL];
  for (let ri = 0; ri < list.length; ri++) {
    const r = list[ri];
    if (r.brunnel !== brunnel || !r.prof) continue;
    for (let pi = 0; pi < r.parts.length; pi++) {
      const g = partGlobal(r.parts[pi], tx, ty, E);
      const npt = g.length / 2;
      if (npt < 2) continue;
      const key = partKey(NL, tx, ty, ri, pi);
      const d2s = (g[0] - P[0]) ** 2 + (g[1] - P[1]) ** 2, d2e = (g[npt * 2 - 2] - P[0]) ** 2 + (g[npt * 2 - 1] - P[1]) ** 2;
      const dir = (ax, ay, bx, by) => { const l = Math.hypot(bx - ax, by - ay) || 1; return [(bx - ax) / l, (by - ay) / l]; };
      if (d2s <= TOUCH2 || d2e <= TOUCH2) {
        if (d2s <= TOUCH2) { const [dx, dy] = dir(g[0], g[1], g[2], g[3]); arms.push({ key, ri, pi, g, kind: 'start', dx, dy, pair: null }); }
        if (d2e <= TOUCH2 && npt > 1) { const [dx, dy] = dir(g[npt * 2 - 2], g[npt * 2 - 1], g[npt * 2 - 4], g[npt * 2 - 3]); arms.push({ key, ri, pi, g, kind: 'end', dx, dy, pair: null }); }
        continue;
      }
      const n = nearestOnLine(g, P[0], P[1]);
      if (n.d2 > TOUCH2) continue;
      const i = n.seg;
      const [dx, dy] = dir(g[i * 2], g[i * 2 + 1], g[i * 2 + 2], g[i * 2 + 3]);
      const a = { key, ri, pi, g, kind: 'mid', dx, dy, pair: null }, b = { key, ri, pi, g, kind: 'mid', dx: -dx, dy: -dy, pair: null };
      a.pair = b; b.pair = a;
      arms.push(a, b);
    }
  }
  // Geradeste Fortsetzungen paaren (gleiches Ergebnis, egal von welchem Arm aus man kommt)
  const pairs = [];
  for (let i = 0; i < arms.length; i++) for (let j = i + 1; j < arms.length; j++) {
    const a = arms[i], b = arms[j];
    if (a.pair || b.pair || a.key === b.key) continue;
    const st = -(a.dx * b.dx + a.dy * b.dy);   // 1 = genau gegenüber
    if (st > 0.5) pairs.push([st, a, b]);
  }
  pairs.sort((p, q) => q[0] - p[0] || (p[1].key + p[2].key < q[1].key + q[2].key ? -1 : 1));
  for (const [, a, b] of pairs) if (!a.pair && !b.pair) { a.pair = b; b.pair = a; }
  return arms;
}

// Kette am Ende „end“ fortsetzen. cur = { key, kind }: das Teilstück, auf dem man an end ankommt, und welches seiner Enden.
// Ergebnis: weitere Punkte, ob die Kette dort ins Gelände übergeht (portal) oder an eine andere Brücke/einen Tunnel
// anschließt (branch: deren Teilstück und Punkt – dort gilt deren Höhe).
async function extend(NL, end, prev, tx, ty, E, brunnel, visited, depth, cur) {
  const none = (portal) => ({ pts: [], portal, branch: null });
  if (depth > 12) return none(false);
  const lu = end[0] - tx * E, lv = end[1] - ty * E;
  const inside = lu >= 0 && lu <= E && lv >= 0 && lv <= E;
  const ntx = inside ? tx : Math.floor(end[0] / E), nty = inside ? ty : Math.floor(end[1] / E);
  let T;
  try { T = await getNetTile(ntx, nty); } catch (e) { return none(false); }
  if (!T || T.extent !== E) return none(false);
  // Ob „end“ ein echter Knoten ist, entscheidet die Kachel, in der er liegt (gleiches Ergebnis von beiden Seiten einer
  // Kachelgrenze). Nur ein Punkt direkt auf dem Rand dieser Kachel ist ein bloßer Schnitt der Kachelgrenze.
  const lu2 = end[0] - ntx * E, lv2 = end[1] - nty * E;
  const clip = lu2 < 1 || lu2 > E - 1 || lv2 < 1 || lv2 > E - 1;
  let take = null;   // { g, seg, forward, key, whole }
  const pointBranch = (arms, me) => {
    const others = arms.filter(a => a !== me && (!me || a.key !== me.key));
    if (!others.length) return none(true);
    // Abzweig: hier schließt diese Kette an eine durchgehende an – deren Höhe gilt
    const thr = others.find(a => a.pair && a.pair !== me) || others[0];
    return { pts: [], portal: false, branch: { tx: ntx, ty: nty, ri: thr.ri, pi: thr.pi, P: end } };
  };
  if (clip) {
    // Fortsetzung desselben Straßenzugs in der Nachbarkachel (überlappt im Randstreifen)
    const dirx = end[0] - prev[0], diry = end[1] - prev[1];
    const dl = Math.hypot(dirx, diry) || 1;
    let best = null;
    for (let ri = 0; ri < T[NL].length; ri++) {
      const r = T[NL][ri];
      if (r.brunnel !== brunnel || !r.prof) continue;
      for (let pi = 0; pi < r.parts.length; pi++) {
        const vk = partKey(NL, ntx, nty, ri, pi);
        if (visited.has(vk)) continue;
        const g = partGlobal(r.parts[pi], ntx, nty, E);
        const n = nearestOnLine(g, end[0], end[1]);
        if (n.d2 > TOUCH2) continue;
        const sx = g[n.seg * 2 + 2] - g[n.seg * 2], sy = g[n.seg * 2 + 3] - g[n.seg * 2 + 1];
        const dot = (sx * dirx + sy * diry) / ((Math.hypot(sx, sy) || 1) * dl);
        if (Math.abs(dot) < 0.7) continue;
        const score = Math.abs(dot) - Math.sqrt(n.d2) * 0.1;
        if (!best || score > best.score) best = { score, g, n, dot, vk };
      }
    }
    if (!best) return none(true);
    const npt = best.g.length / 2;
    const atStart = best.n.seg === 0 && best.n.t < 0.01, atEnd = best.n.seg === npt - 2 && best.n.t > 0.99;
    take = { g: best.g, seg: best.n.seg, forward: atStart ? true : atEnd ? false : best.dot >= 0, key: best.vk };
  } else {
    // Echter Knoten (oder Ende eines Randstücks der Nachbarkachel, das hier mitten auf der Straße liegt)
    const arms = armsAt(NL, T, ntx, nty, E, brunnel, end);
    let me;
    if (ntx === tx && nty === ty) me = arms.find(a => a.key === cur.key && a.kind === cur.kind) || arms.find(a => a.key === cur.key && a.kind !== 'mid');
    else {
      // aus der Nachbarkachel hereingekommen: der eigene Straßenzug ist der Arm, der zurück in Ankunftsrichtung zeigt
      const ux = end[0] - prev[0], uy = end[1] - prev[1], ul = Math.hypot(ux, uy) || 1;
      let bd = 0.8;
      for (const a of arms) { const d = -(a.dx * ux + a.dy * uy) / ul; if (d > bd) { bd = d; me = a; } }
    }
    if (!me) return pointBranch(arms, null);
    if (me.kind === 'mid') {
      // Punkt liegt mitten auf dem Straßenzug (Kachelschnitt): auf ihm weiter, in Richtung des Gegenarms
      if (visited.has(me.key)) return none(false);
      const g = me.g, n = nearestOnLine(g, end[0], end[1]);
      const sx = g[n.seg * 2 + 2] - g[n.seg * 2], sy = g[n.seg * 2 + 3] - g[n.seg * 2 + 1];
      take = { g, seg: n.seg, forward: sx * me.pair.dx + sy * me.pair.dy >= 0, key: me.key };
    } else {
      if (ntx !== tx || nty !== ty) visited.add(me.key);   // derselbe Straßenzug, in der Nachbarkachel abgelegt
      if (!me.pair || me.pair.kind === 'mid') return pointBranch(arms, me);
      const b = me.pair;
      if (visited.has(b.key)) return none(false);
      take = { g: b.g, seg: b.kind === 'start' ? 0 : b.g.length / 2 - 2, forward: b.kind === 'start', key: b.key, whole: true };
    }
  }
  visited.add(take.key);
  const { g } = take;
  const npt = g.length / 2;
  const pts = [];
  if (take.whole) {
    if (take.forward) { for (let i = 1; i < npt; i++) pts.push([g[i * 2], g[i * 2 + 1]]); }
    else { for (let i = npt - 2; i >= 0; i--) pts.push([g[i * 2], g[i * 2 + 1]]); }
  } else if (take.forward) { for (let i = take.seg + 1; i < npt; i++) pts.push([g[i * 2], g[i * 2 + 1]]); }
  else { for (let i = take.seg; i >= 0; i--) pts.push([g[i * 2], g[i * 2 + 1]]); }
  if (pts.length === 0) return none(true);
  const last = pts[pts.length - 1];
  const prevP = pts.length > 1 ? pts[pts.length - 2] : end;
  const rec = await extend(NL, last, prevP, ntx, nty, E, brunnel, visited, depth + 1, { key: take.key, kind: take.forward ? 'end' : 'start' });
  return { pts: pts.concat(rec.pts), portal: rec.portal, branch: rec.branch };
}

function smoothstep(a, b, x) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

// Profil an die Kettenenden binden (dort exakt die Geländehöhe der Anschlussstraßen) und die Steigung auf G begrenzen –
// ohne Stufe an den Enden. Zuerst in das von beiden Enden mit Steigung G erreichbare Band klemmen, dann glätten:
// Brücken heben an (kleinste G-steile Kurve über dem Wunschprofil), Tunnel senken ab (größte darunter).
// Lassen sich die Enden mit G gar nicht verbinden, geht es geradlinig von Ende zu Ende.
function anchorProfile(prof, hA, hB, step, G, raise) {
  const ns = prof.length, L = (ns - 1) * step;
  if (Math.abs(hB - hA) > G * L) { for (let i = 0; i < ns; i++) prof[i] = hA + (hB - hA) * i / (ns - 1); return prof; }
  for (let i = 0; i < ns; i++) {
    const d = i * step;
    const lo = Math.max(hA - G * d, hB - G * (L - d)), hi = Math.min(hA + G * d, hB + G * (L - d));
    prof[i] = Math.max(lo, Math.min(hi, prof[i]));
  }
  const s = G * step;
  if (raise) {
    for (let i = 1; i < ns; i++) prof[i] = Math.max(prof[i], prof[i - 1] - s);
    for (let i = ns - 2; i >= 0; i--) prof[i] = Math.max(prof[i], prof[i + 1] - s);
  } else {
    for (let i = 1; i < ns; i++) prof[i] = Math.min(prof[i], prof[i - 1] + s);
    for (let i = ns - 2; i >= 0; i--) prof[i] = Math.min(prof[i], prof[i + 1] + s);
  }
  prof[0] = hA; prof[ns - 1] = hB;
  return prof;
}

// Feste Höhen übernehmen (Überdeckung mit einer durchgehenden Brücke am Abzweig) und von dort aus mit höchstens G Steigung
// ins übrige Profil auslaufen lassen; die Kettenenden bleiben
function pinProfile(prof, pins, step, G) {
  if (!pins.some(p => p !== null)) return;
  const ns = prof.length, s = G * step, hA = prof[0], hB = prof[ns - 1];
  for (let i = 0; i < ns; i++) if (pins[i] !== null) prof[i] = pins[i];
  for (let i = 1; i < ns; i++) if (pins[i] === null) prof[i] = Math.max(prof[i - 1] - s, Math.min(prof[i - 1] + s, prof[i]));
  for (let i = ns - 2; i >= 0; i--) if (pins[i] === null) prof[i] = Math.max(prof[i + 1] - s, Math.min(prof[i + 1] + s, prof[i]));
  if (pins[0] === null) prof[0] = hA;
  if (pins[ns - 1] === null) prof[ns - 1] = hB;
}

// ---------------------------------------------------------------- Wasser unter Brücken
// Wasserflächen einer Kachel (je Kachel einmal aufbereitet): Art 1 = Fluss/Meer/Hafen/Kanal (schiffbar), 2 = See, 3 = Teich
const waterCache = new WeakMap();
export function waterOf(T) {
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
export function waterKind(list, x, y) {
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
    if (T === undefined) { try { T = await getNetTile(tx, ty); } catch (e) { T = null; } tiles.set(key, T); }
    if (T && T.extent === E) kind[i] = waterKind(waterOf(T), gx - tx * E, gy - ty * E);
  }
  const runs = [];
  for (let i = 0; i < ns;) {
    if (!kind[i]) { i++; continue; }
    let j = i, k = kind[i];
    const lv = [];
    while (j < ns && kind[j]) { k = Math.min(k, kind[j]); lv.push(terr[j]); j++; }
    lv.sort((a, b) => a - b);
    runs.push({ d0: i * step, d1: (j - 1) * step, kind: k, level: lv[Math.floor(lv.length / 2)], lo: lv[0] });
    i = j;
  }
  let main = null;
  for (const r of runs) {
    const W = r.d1 - r.d0, score = W * (r.kind === 1 ? 3 : r.kind === 2 ? 1.5 : 1);
    if (!main || score > main.score) main = { ...r, W, score };
  }
  return { kind, runs, main };
}

// Tunnel dicht an einem Fluss oder See: Das Land zwischen Röhre und Ufer liegt tiefer als das über ihr (water.js: shape).
// Je Profilpunkt die Höhe dieses Landes an der Außenwand (Infinity: kein Ufer in der Nähe); half: halbe Breite der Röhre
async function shoreAlong(pos, ns, E, unitM, half) {
  const cap = new Float32Array(ns).fill(Infinity), tiles = new Map(), mu = TILE_M / E;
  const wet = async (gx, gy) => {
    const tx = Math.floor(gx / E), ty = Math.floor(gy / E), key = tx + '/' + ty; let T = tiles.get(key);
    if (T === undefined) { try { T = await getNetTile(tx, ty); } catch (e) { T = null; } tiles.set(key, T); }
    const k = T && T.extent === E ? waterKind(waterOf(T), gx - tx * E, gy - ty * E) : 0; return k === 1 || k === 2;
  };
  for (let i = 0; i < ns; i++) {
    const a = Math.max(0, i - 1) * 2, b = Math.min(ns - 1, i + 1) * 2, dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], l = Math.hypot(dx, dy) * unitM || 1;
    for (const sd of [-1, 1]) {
      let at = 0, lv = Infinity;
      for (let o = 6; o <= (at ? at + 24 : 48); o += 6) { const gx = pos[i * 2] - dy / l * o * sd, gy = pos[i * 2 + 1] + dx / l * o * sd; if (await wet(gx, gy)) { at = at || o; lv = Math.min(lv, demHeight(gx * mu, gy * mu)); } else if (at) break; }
      if (at) { const d = Math.max(0, at - 3 - half); cap[i] = Math.min(cap[i], lv + 3 + 0.1 * d + 0.4 * Math.max(0, d - 16)); }
    }
  }
  return cap;
}

// Straßen und Gleise unter einer Brückenkette: Bereiche (Kettenmeter), in denen kein Pfeiler stehen darf
async function crossingsAlong(NL, self, chain, cum, L, E, unitM) {
  let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
  for (const p of chain) { minx = Math.min(minx, p[0]); miny = Math.min(miny, p[1]); maxx = Math.max(maxx, p[0]); maxy = Math.max(maxy, p[1]); }
  const out = [], hwU = self.prof.width / 2 + 1, lvU = self.props.layer !== undefined ? +self.props.layer : 1;
  const test = (part, ox, oy, hw) => {
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
    for (let i = 0; i < part.length; i += 2) { const x = part[i] + ox, y = part[i + 1] + oy; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
    if (bx1 < minx || bx0 > maxx || by1 < miny || by0 > maxy) return;
    for (let j = 0; j + 3 < part.length; j += 2) {
      const cx = part[j] + ox, cy = part[j + 1] + oy, dx2 = part[j + 2] - part[j], dy2 = part[j + 3] - part[j + 1], l2 = Math.hypot(dx2, dy2) || 1;
      for (let i = 0; i < chain.length - 1; i++) {
        const ax = chain[i][0], ay = chain[i][1], dx1 = chain[i + 1][0] - ax, dy1 = chain[i + 1][1] - ay;
        const den = dx1 * dy2 - dy1 * dx2;
        if (Math.abs(den) < 1e-9) continue;
        const t = ((cx - ax) * dy2 - (cy - ay) * dx2) / den, u = ((cx - ax) * dy1 - (cy - ay) * dx1) / den;
        if (t < 0 || t > 1 || u < 0 || u > 1) continue;
        const sin = Math.max(0.18, Math.abs(den) / (l2 * (Math.hypot(dx1, dy1) || 1))), cot = Math.sqrt(Math.max(0, 1 - sin * sin)) / sin;
        const d = cum[i] + (cum[i + 1] - cum[i]) * t, half = Math.min(48, (hw + 2.4) / sin + hwU * 0.62 * cot);
        out.push([d - half, d + half]);
      }
    }
  };
  for (let ty = Math.floor(miny / E); ty <= Math.floor(maxy / E); ty++) for (let tx = Math.floor(minx / E); tx <= Math.floor(maxx / E); tx++) {
    let T;
    try { T = await getNetTile(tx, ty); } catch (e) { continue; }
    if (!T || T.extent !== E) continue;
    const below = (r) => !r.brunnel || (r.brunnel === 'bridge' && (r.props.layer !== undefined ? +r.props.layer : 1) < lvU);
    for (const r of T.roads) if (r.prof && below(r)) for (const part of r.parts) test(part, tx * E, ty * E, r.prof.width / 2);
    for (const r of T.rails) if (below(r)) for (const part of r.parts) test(part, tx * E, ty * E, 2.2);
  }
  // Überschneidungen zusammenfassen
  out.sort((a, b) => a[0] - b[0]);
  const res = [];
  for (const q of out) { const l = res[res.length - 1]; if (l && q[0] < l[1] + 2.5) l[1] = Math.max(l[1], q[1]); else res.push([q[0], q[1]]); }
  return res;
}

// Lichte Höhe über dem Wasser: schiffbare Gewässer je nach Breite (Seehäfen bis ~55 m, Flüsse im Binnenland gut 13 m über
// Mittelwasser, damit bei Hochwasser noch gut 9 m bleiben), Seen, Teiche
function clearanceOf(run) {
  const W = run.d1 - run.d0;
  if (run.kind === 1) return W < 30 ? 3.5 : W < 80 ? 5.5 : W < 150 ? 7.5 : Math.max(10, run.level > 5 ? Math.min(13.5, W * 0.06) : Math.min(55, W * 0.12));
  if (run.kind === 2) return W > 40 ? 4 : 2.5;
  return 1.5;
}

// Bauart und Aufteilung einer Brücke (für alle Kacheln gleich, da nur aus der Kette abgeleitet)
// Eisenbahnbrücken: über breites Wasser Stabbögen oder Fachwerke hintereinander (je gut 100 m), sonst Träger; Stützen, Gewölbe
// und Überbau baut tracks.js. Bauart und Farbe hängen vom Ort ab, damit nebeneinanderliegende Gleise gleich aussehen
function railStyle(c, maxH) {
  const A = c.chain[0], B = c.chain[c.chain.length - 1], h = hash32(Math.round((A[0] + B[0]) / 6400), Math.round((A[1] + B[1]) / 6400), 23), L = c.L, mains = [];
  for (const r of (c.water ? c.water.runs : [])) { const W = r.d1 - r.d0; if (W < 42) continue; const n = Math.max(1, Math.round(W / 112)), a = Math.max(4, r.d0 - 3), b = Math.min(L - 4, r.d1 + 3); for (let q = 0; q < n; q++) mains.push({ d0: a + (b - a) * q / n, d1: a + (b - a) * (q + 1) / n }); }
  mains.sort((a, b) => a.d0 - b.d0);
  return { type: mains.length ? (h < 0.55 ? 'arch' : 'truss') : L < 30 && maxH < 9 ? 'slab' : 'beam', seed: h, piers: [], pylons: [], main: mains[0] || null, mains, deckT: 1.2, anchors: null, walk: false, barrier: false };
}

function bridgeStyle(c, maxH) {
  if (c.rail) return railStyle(c, maxH);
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
  st.piers.sort((x, y) => x - y);
  // Pfeiler nicht auf Fahrbahnen oder Gleise unter der Brücke stellen: an den nächsten freien Rand rücken
  const blocked = c.under || [], fixed = new Set(st.main && type !== 'archDeck' ? [st.main.d0, st.main.d1] : []), out = [];
  for (const d of st.piers) {
    let q = d;
    const b = blocked.find(o => d > o[0] && d < o[1]);
    if (b) q = d - b[0] < b[1] - d ? (b[0] > 5 ? b[0] : b[1]) : (b[1] < L - 5 ? b[1] : b[0]);
    if (q <= 3 || q >= L - 3) continue;
    if (!fixed.has(d) && out.some(o => Math.abs(o - q) < 9)) continue;
    out.push(q);
  }
  st.piers = out;
  return st;
}

async function buildChain(NL, tx, ty, T, ri, pi, s, onMembers, stack) {
  const E = T.extent, rail = NL === 'railNet', steg = NL === 'stege';
  const r = T[NL][ri];
  const g = partGlobal(r.parts[pi], tx, ty, E);
  const n = g.length / 2;
  const selfKey = partKey(NL, tx, ty, ri, pi);
  const visited = new Set([selfKey]);
  const P = []; for (let i = 0; i < n; i++) P.push([g[i * 2], g[i * 2 + 1]]);
  if (n < 2) return null;
  const fwd = await extend(NL, P[n - 1], P[n - 2], tx, ty, E, r.brunnel, visited, 0, { key: selfKey, kind: 'end' });
  const bwd = await extend(NL, P[0], P[1], tx, ty, E, r.brunnel, visited, 0, { key: selfKey, kind: 'start' });
  if (onMembers) onMembers([...visited]);
  let chain = bwd.pts.slice().reverse().concat(P, fwd.pts);
  // Doppelte Punkte entfernen
  const c2 = [chain[0]];
  for (let i = 1; i < chain.length; i++) { const a = c2[c2.length - 1], b = chain[i]; if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > 0.05) c2.push(b); }
  chain = c2;
  // Orientierung normieren, damit jede Kachel dieselbe Kette gleich berechnet
  const A = chain[0], B = chain[chain.length - 1];
  let endA = bwd, endB = fwd;
  if (A[0] > B[0] || (A[0] === B[0] && A[1] > B[1])) { chain.reverse(); endA = fwd; endB = bwd; }
  const unitM = TILE_M / E * s;
  const cum = new Float64Array(chain.length);
  for (let i = 1; i < chain.length; i++) cum[i] = cum[i - 1] + Math.hypot(chain[i][0] - chain[i - 1][0], chain[i][1] - chain[i - 1][1]) * unitM;
  const L = cum[cum.length - 1];
  // Höhendaten laden
  let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
  for (const p of chain) { minx = Math.min(minx, p[0]); miny = Math.min(miny, p[1]); maxx = Math.max(maxx, p[0]); maxy = Math.max(maxy, p[1]); }
  const mPerUnit = TILE_M / E;
  await ensureDem(minx * mPerUnit, miny * mPerUnit, maxx * mPerUnit, maxy * mPerUnit);
  const ns = Math.max(2, Math.ceil(L / (steg ? (L < 60 ? 2 : 4) : STEP)) + 1);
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
  // Enden: im Gelände die Geländehöhe; an einem Abzweig die Höhe der durchgehenden Brücke bzw. des Tunnels dort.
  // Solange sich die abzweigende Fahrbahn noch mit der durchgehenden überdeckt, bekommt sie deren Höhe (pins) – sonst
  // stünde zwischen beiden eine Stufe quer über der Fahrbahn.
  // Hochhäuser stehen in den Höhendaten als Buckel: sie heben weder die Enden noch die Fahrbahn dazwischen an.
  const ground = openTerrain(terr, step, 60);
  let hA = terr[0], hB = terr[ns - 1];
  // Endet ein Tunnel im Untergrund (Tiefgarage, oder an weiteren Tunneln, deren Höhe noch nicht feststeht), bleibt er unten; nur wo eine Straße
  // anschließt, kommt er heraus
  const tief = r.brunnel === 'tunnel' && !rail ? (r.prof.cls === 'service' ? 4.5 : r.prof.rank <= 4 ? 5.6 : 6.8) : 0, zu = [false, false];
  if (tief) for (const [i, p, e] of [[0, chain[0], endA], [1, chain[chain.length - 1], endB]]) if (!await strasseAn(NL, p, E)) { zu[i] = true; if (i) hB = ground[ns - 1] - tief; else hA = ground[0] - tief; }
  if (!endA.branch && !zu[0]) hA = await portalGround(NL, chain[0], E, unitM, hA);
  if (!endB.branch && !zu[1]) hB = await portalGround(NL, chain[chain.length - 1], E, unitM, hB);
  const pins = new Array(ns).fill(null), anC = [null, null];
  for (const [br, set, fromA] of [[endA.branch, (h) => { hA = h; }, true], [endB.branch, (h) => { hB = h; }, false]]) {
    if (!br) continue;
    const other = await getChain(NL, br.tx, br.ty, br.ri, br.pi, s, stack);
    if (!other) continue; anC[fromA ? 0 : 1] = other;
    const at = chainDistance(other, br.P[0], br.P[1]);
    if (at.d2 < TOUCH2 * 4) set(profileAt(other, at.d));
    const reach = ((r.prof.width + ((other.prof0 && other.prof0.width) || r.prof.width)) / 2 - 0.4) / unitM;
    for (let q = 0; q < ns; q++) {
      const i = fromA ? q : ns - 1 - q;
      const o = chainDistance(other, pos[i * 2], pos[i * 2 + 1]);
      if (Math.sqrt(o.d2) > reach) break;
      pins[i] = profileAt(other, o.d);
    }
  }
  const prof = new Float32Array(ns);
  const G = rail ? 0.03 : 0.05;
  let water = null, under = null, hoehe = null;
  if (steg) {
    for (let i = 0; i < ns; i++) { const t = i / (ns - 1); prof[i] = Math.max(hA + (hB - hA) * t, Math.min(terr[i], ground[i]) + 0.3 * Math.sin(Math.PI * t)); }
    water = await waterAlong(pos, ns, step, E, terr); under = await crossingsAlong(NL, r, chain, cum, L, E, unitM);
    hoehe = await stegProfil({ chain, cum, L, step, prof, ground, pos, water, under, members: visited, hA, hB, an: [!!endA.branch, !!endB.branch], anC }, E, unitM, s, stack);
  } else if (r.brunnel === 'bridge') {
    // Grundlinie gerade von Ende zu Ende – kein pauschaler Buckel mehr (er wirkte wie eine Rampe); nur über dem Gelände
    for (let i = 0; i < ns; i++) {
      const t = i / (ns - 1);
      prof[i] = Math.max(hA + (hB - hA) * t, Math.min(terr[i], ground[i]) + 0.6 * Math.sin(Math.PI * t));
    }
    // Lichte Höhe über Gewässern (Schifffahrt), begrenzt durch die erreichbare Rampenneigung von den Enden aus.
    // Die Durchfahrtshöhe über Straßen und Bahnen stellt net.js her (dort steigen auch die Auffahrten mit).
    water = await waterAlong(pos, ns, step, E, terr);
    const Gw = rail ? 0.025 : 0.045;
    const needs = water.runs.map(run => ({ d0: run.d0 - 8, d1: run.d1 + 8, h: run.level + clearanceOf(run) + 1.5 }));
    under = await crossingsAlong(NL, r, chain, cum, L, E, unitM);
    for (const q of needs) {
      for (let i = 0; i < ns; i++) {
        const d = i * step;
        if (d < q.d0 || d > q.d1) continue;
        const reach = Math.min(hA + Gw * d, hB + Gw * (L - d));
        prof[i] = Math.max(prof[i], Math.min(q.h, reach));
      }
    }
    anchorProfile(prof, hA, hB, step, G, true);
    pinProfile(prof, pins, step, G);
  } else {
    // Tunnel liegen dicht unter dem Gelände (Stadttunnel gut 7 m); nur unter Gewässern tauchen sie tief ab
    water = await waterAlong(pos, ns, step, E, ground);
    const dip = Math.min(L * 0.006, 5), far = 80 / s; if (!rail) await ensureDem(minx * mPerUnit - far, miny * mPerUnit - far, maxx * mPerUnit + far, maxy * mPerUnit + far);
    const shore = rail ? null : await shoreAlong(pos, ns, E, unitM, r.prof.width / 2 + 1);
    for (let i = 0; i < ns; i++) {
      const t = i / (ns - 1);
      const dEnd = Math.min(i * step, L - i * step);
      const clear = !rail && r.prof.cls === 'service' ? 4.5 * smoothstep(0, 34, dEnd) : !rail && r.prof.rank <= 4 ? 6 * smoothstep(0, 46, dEnd) : 7.5 * smoothstep(0, 70, dEnd);
      prof[i] = Math.min(hA + (hB - hA) * t - dip * Math.sin(Math.PI * t), (shore && ground[i] - shore[i] < 14 ? Math.min(ground[i], shore[i]) : ground[i]) - clear);
    }
    // Beginnt der Tunnel dicht am Ufer, darf seine Rampe steiler sein: Sonst ragte die Röhre aus dem Wasser (Alter Elbtunnel, in Wirklichkeit mit Fahrkörben)
    const svc = !rail && r.prof.cls === 'service', cap = rail ? 0.04 : svc ? 0.22 : Math.max(0.05, maxSlope(r.prof) * 0.75), roof = rail ? 6 : svc ? 4.4 : 6; let g = rail ? G : svc ? 0.12 : r.prof.ramp || r.prof.rank <= 4 ? 0.09 : r.prof.rank < 8 ? 0.075 : 0.06;
    for (const q of water.runs) {
      const W = q.d1 - q.d0, pond = q.kind === 3, deep = pond ? (svc ? 5.2 : 7.3) : svc ? 9.5 : q.kind === 1 ? (W > 150 ? 24 : W > 50 ? 15 : 10.5) : 9.5;   // Teiche und Zierbecken sind flach
      for (let i = 0; i < ns; i++) if (i * step > q.d0 - 10 && i * step < q.d1 + 10) prof[i] = Math.min(prof[i], q.level - deep);
      if (W > 8 && !pond) for (const [h, d] of [[hA, q.d0 + 6], [hB, L - q.d1 + 6]]) g = Math.max(g, Math.min(cap, (h - q.level + roof) / Math.max(10, d)));
    }
    anchorProfile(prof, hA, hB, step, g, false);
  }
  const c = { chain, cum, L, step, prof, terr, ground, pos, brunnel: r.brunnel, portalA: endA.portal, portalB: endB.portal, prof0: r.prof, water, under, rail, members: visited };
  c.profRoad = r.prof;
  if (steg) Object.assign(c, hoehe);
  else if (r.brunnel === 'bridge') {
    let maxH = 0;
    for (let i = 0; i < ns; i++) maxH = Math.max(maxH, prof[i] - ground[i]);
    c.style = bridgeStyle({ ...c, prof: r.prof }, maxH);
  }
  return c;
}

// ---------------------------------------------------------------- Fußwegbrücken
// Nächste gleichlaufende Straßen- oder Bahnbrücke je Profilpunkt: Höhe h (NaN: keine), Abstand a (m, + rechts der Kette), halbe Breite b, Straße?
async function daneben(pos, ns, E, unitM, s, stack) {
  const h = new Float32Array(ns).fill(NaN), a = new Float32Array(ns), b = new Float32Array(ns), str = new Uint8Array(ns), D = new Float32Array(ns).fill(Infinity), r = 24 / unitM; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < ns * 2; i += 2) { x0 = Math.min(x0, pos[i]); x1 = Math.max(x1, pos[i]); y0 = Math.min(y0, pos[i + 1]); y1 = Math.max(y1, pos[i + 1]); }
  for (let ty = Math.floor((y0 - r) / E); ty <= Math.floor((y1 + r) / E); ty++) for (let tx = Math.floor((x0 - r) / E); tx <= Math.floor((x1 + r) / E); tx++) {
    let T; try { T = await getNetTile(tx, ty); } catch (e) { continue; } if (!T || T.extent !== E) continue;
    for (const NL of ['railNet', 'roads']) for (let ri = 0; ri < T[NL].length; ri++) {
      const q = T[NL][ri]; if (q.brunnel !== 'bridge' || !q.prof) continue;
      for (let pi = 0; pi < q.parts.length; pi++) {
        const g = partGlobal(q.parts[pi], tx, ty, E); let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity; for (let i = 0; i < g.length; i += 2) { u0 = Math.min(u0, g[i]); u1 = Math.max(u1, g[i]); v0 = Math.min(v0, g[i + 1]); v1 = Math.max(v1, g[i + 1]); }
        if (u0 > x1 + r || u1 < x0 - r || v0 > y1 + r || v1 < y0 - r) continue; let O = null;
        for (let i = 0; i < ns; i++) {
          const px = pos[i * 2], py = pos[i * 2 + 1], n = nearestOnLine(g, px, py), d = Math.sqrt(n.d2); if (n.seg < 0 || d > r || d >= D[i]) continue; const o = n.seg * 2, sx = g[o + 2] - g[o], sy = g[o + 3] - g[o + 1], sl = Math.hypot(sx, sy) || 1, i0 = Math.max(0, i - 1) * 2, i1 = Math.min(ns - 1, i + 1) * 2, cx = pos[i1] - pos[i0], cy = pos[i1 + 1] - pos[i0 + 1], cl = Math.hypot(cx, cy) || 1;
          if (Math.abs(sx * cx + sy * cy) < 0.94 * sl * cl) continue; const qx = g[o] + sx * n.t - px, qy = g[o + 1] + sy * n.t - py; if (d * unitM > 1 && Math.abs(qx * sx + qy * sy) > 0.3 * d * sl) continue;   // quer dazu, oder jenseits ihres Endes
          if (!O && !(O = await getChain(NL, tx, ty, ri, pi, s, stack))) break; D[i] = d; h[i] = profileAt(O, chainDistance(O, px, py).d); a[i] = (qy * cx - qx * cy) / cl * unitM; b[i] = q.prof.width / 2; str[i] = NL === 'roads' ? 1 : 0;
        }
      }
    }
  }
  return { h, a, b, str };
}

// Stegnetz (Pfahldörfer, Bungalows über der Lagune, Bootshäfen): Zweigen über dem Wasser mehrere Stege ab oder hängt die Kette dort an einem niedrigen Steg, bleibt sie flach.
// Echte Brücken von Ufer zu Ufer haben höchstens ein paar Abzweige (Passerelle des Deux Rives, Margaretenbrücke)
async function stegnetz(q, E) {
  const { pos, water } = q, ns = q.prof.length, nass = (d) => water.runs.some(w => w.d1 - w.d0 > 12 && d > w.d0 + 4 && d < w.d1 - 4), orte = [], tiles = new Set(); if (q.anC.some(c => c && c.hoch)) return false; if (q.anC.some((c, i) => c && c.hoch === false && water.kind[i ? ns - 1 : 0])) return true;
  for (let i = 0; i < ns; i++) tiles.add(Math.floor(pos[i * 2] / E) + '/' + Math.floor(pos[i * 2 + 1] / E));
  for (const k of tiles) {
    const [tx, ty] = k.split('/').map(Number); let T; try { T = await getNetTile(tx, ty); } catch (e) { continue; } if (!T || T.extent !== E) continue;
    for (let ri = 0; ri < T.stege.length; ri++) for (let pi = 0; pi < T.stege[ri].parts.length; pi++) { const g = T.stege[ri].parts[pi]; if (g.length < 4 || q.members.has(partKey('stege', tx, ty, ri, pi))) continue; for (const e of [0, g.length - 2]) { const c = chainDistance(q, tx * E + g[e], ty * E + g[e + 1]); if (c.d2 <= TOUCH2 && nass(c.d) && !orte.some(o => Math.abs(o - c.d) < 3)) orte.push(c.d); } }
  }
  return orte.length >= (q.an[0] || q.an[1] ? 2 : Math.max(4, water.runs.reduce((a, w) => a + w.d1 - w.d0, 0) / 60));
}

// Höhenverlauf einer Fußwegbrücke (schreibt q.prof): über breiten Flüssen so hoch, dass Schiffe darunter durchpassen, über Straßen und Gleisen gut 5 m,
// neben einer Straßen- oder Bahnbrücke so hoch wie diese. Treppen dürfen steil sein. hoch: gilt für diese Brücke; sonst wölbt shore.js den Steg
// einfach von Ufer zu Ufer (kleine Brücken, Stege am Ufer entlang, Zugänge zu Anlegern)
async function stegProfil(q, E, unitM, s, stack) {
  const { prof, pos, step, water, L } = q, ns = prof.length, kind = water.kind, aus = { hoch: false, treppe: null, auf: null, neben: null, spann: 0, fest: [q.an[0], q.an[1]], style: { piers: [] }, linie: null }; if (!water.runs.length || await stegnetz(q, E)) return aus;
  const N = await daneben(pos, ns, E, unitM, s, stack), treppe = new Uint8Array(ns), tiles = new Map(), nass = async (gx, gy) => { const tx = Math.floor(gx / E), ty = Math.floor(gy / E), k = tx + '/' + ty; let T = tiles.get(k); if (T === undefined) { try { T = await getNetTile(tx, ty); } catch (e) { T = null; } tiles.set(k, T); } return !!(T && T.extent === E && waterKind(waterOf(T), gx - tx * E, gy - ty * E)); };
  let stufen = false; for (const m of q.members) { const z = /^f(-?\d+)\/(-?\d+):(\d+):(\d+)$/.exec(m); if (!z) continue; let T; try { T = await getNetTile(+z[1], +z[2]); } catch (e) { continue; } const f = T && T.stege[+z[3]]; if (!f || !f.prof.stufen) continue; stufen = true; const g = partGlobal(f.parts[+z[4]], +z[1], +z[2], E), a = chainDistance(q, g[0], g[1]).d, b = chainDistance(q, g[g.length - 2], g[g.length - 1]).d; for (let i = Math.max(0, Math.round(Math.min(a, b) / step)); i <= Math.min(ns - 1, Math.round(Math.max(a, b) / step)); i++) treppe[i] = 1; }
  const imWasser = (i) => { if (!kind[i]) return false; const w = water.runs[i ? water.runs.length - 1 : 0]; return w.d1 - w.d0 > 20 || !water.runs.some(v => v !== w && v.d1 - v.d0 > 40); };   // ein schmaler Streifen am Ufer zählt nicht
  // Lichte Höhe über den Gewässern: [von, bis, Wasserspiegel, Höhe darüber, breites Gewässer]
  const frei = []; for (const w of water.runs) {
    const W = w.d1 - w.d0; if (W < 30) { if (stufen && W > 1.5) frei.push([w.d0, w.d1, Math.min(w.level, w.lo + 0.4), W < 12 ? 2.4 + W * 0.05 : 3 + (W - 12) * 0.2, W >= 20 ? w : null]); continue; } if (w.kind !== 1) continue; let quer = 0, n = 0;
    for (let i = Math.ceil((w.d0 + 14) / step); i * step < w.d1 - 14; i++) { const a = Math.max(0, i - 1) * 2, b = Math.min(ns - 1, i + 1) * 2, dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], l = Math.hypot(dx, dy) * unitM || 1, o = 15 / l; n++; if (await nass(pos[i * 2] - dy * o, pos[i * 2 + 1] + dx * o) && await nass(pos[i * 2] + dy * o, pos[i * 2 + 1] - dx * o)) quer++; }
    if (n && quer < n * 0.6) return aus;   // läuft am Ufer entlang
    aus.spann = Math.max(aus.spann, W); frei.push([w.d0, w.d1, stufen ? Math.min(w.level, w.lo + 0.4) : w.level, Math.min(12.5, clearanceOf(w)) + 0.9, w]);
  }
  // Höhenverlauf für die Höhen H der Nachbarbrücke; null: bleibt ein einfacher Steg. Mit den endgültigen Höhen aus net.js und den Wasserspiegeln des
  // Spiels (pegel: Gewässerabschnitt → Höhe oder NaN) rechnet stegKetten ein zweites Mal
  const roh = Float32Array.from(prof), linie = (H, pegel = () => NaN) => {
    const will = Float32Array.from(roh), prof = new Float32Array(ns), fest = [q.an[0], q.an[1]], auf = new Uint8Array(ns); let hA = q.hA, hB = q.hB, mehr = 0, steil = false;
    // Enden auf einer Straßenbrücke liegen auf deren Höhe; endet die Kette sonst im Wasser, führt sie nur zu einem Anleger
    const an = (i) => N.str[i] && H[i] === H[i] && Math.abs(N.a[i]) < N.b[i] + 3.5 && H[i] > q.ground[i] + 1.2; if (!fest[0] && an(0)) { hA = H[0]; fest[0] = true; } if (!fest[1] && an(ns - 1)) { hB = H[ns - 1]; fest[1] = true; }
    if ((imWasser(0) && !fest[0]) || (imWasser(ns - 1) && !fest[1])) return null;
    const heben = (a, b, h) => { for (let i = Math.max(0, Math.floor(a / step)); i <= Math.min(ns - 1, Math.ceil(b / step)); i++) { mehr = Math.max(mehr, h - will[i]); will[i] = Math.max(will[i], h); } }; for (const [a, b, l, h, w] of frei) { const p = w ? pegel(w) : NaN; heben(a, b, (p === p ? p : l) + h); }
    if (water.runs.some(w => w.d1 - w.d0 >= 8)) { for (let i = 0; i < ns; i++) if (H[i] === H[i]) { mehr = Math.max(mehr, H[i] - will[i]); will[i] = Math.max(will[i], H[i]); } if (mehr >= 0.7) for (const [a, b] of q.under || []) heben(a, b, q.ground[Math.max(0, Math.min(ns - 1, Math.round((a + b) / 2 / step)))] + 5.3); }
    // Liegt schon die Linie von Ufer zu Ufer hoch über dem Wasser, bleibt es bei ihr (eine einzelne kurze Brücke baut shore.js ebenso aus Holz)
    const hoch = water.runs.some(w => w.d1 - w.d0 >= 8 && (L >= 26 || q.members.size > 1) && roh[Math.min(ns - 1, Math.round((w.d0 + w.d1) / 2 / step))] > w.level + 2);
    if (mehr < 0.7 && !stufen && !hoch) return null;
    // Liegt die große Brücke daneben schon am Ende des Wegs viel höher, führt eine Treppe hinauf
    if (!stufen) for (const [i0, dir, h, f] of [[0, 1, hA, fest[0]], [ns - 1, -1, hB, fest[1]]]) { if (f) continue; let m = 0; for (let i = i0, n = 0; n * step < 45 && i >= 0 && i < ns; i += dir, n++) if (H[i] === H[i] && Math.abs(N.a[i]) < N.b[i] + 9) { m = H[i] - h - n * step * 0.08; break; } if (m < 3) continue; steil = true; for (let i = i0, n = Math.ceil(m / 0.42 / step); n >= 0 && i >= 0 && i < ns; i += dir, n--) auf[i] = 1; }
    // Was von beiden Enden aus zu erreichen ist (Rampe bis 8 %, Treppe bis 1 : 2), dann geglättet
    const G = (i) => (treppe[i] || treppe[i + 1] || (auf[i] && auf[i + 1]) ? 0.5 : 0.08) * step; let u = hA; const kann = new Float32Array(ns); for (let i = 0; i < ns; i++) { kann[i] = u; u += G(i); } u = hB; for (let i = ns - 1; i >= 0; i--) { kann[i] = Math.min(kann[i], u); if (i) u += G(i - 1); }
    for (let i = 0; i < ns; i++) prof[i] = Math.min(kann[i], will[i]); prof[0] = hA; prof[ns - 1] = hB; for (let i = 1; i < ns; i++) prof[i] = Math.max(prof[i], prof[i - 1] - G(i - 1)); for (let i = ns - 2; i >= 0; i--) prof[i] = Math.max(prof[i], prof[i + 1] - G(i));
    for (let n = 0; n < (stufen ? 1 : 4); n++) { let v = prof[0]; for (let i = 1; i < ns - 1; i++) { const m = (v + 2 * prof[i] + prof[i + 1]) / 4; v = prof[i]; prof[i] = m; } }
    // Pfeiler: an Land alle gut 25 m, an den Ufern, in breitem Wasser alle 60 bis 75 m; keine auf Straßen und Gleisen, keine neben einer großen Brücke (dort Konsolen)
    const P = [], reihe = (a, b, w) => { const n = Math.max(1, Math.round((b - a) / w)); for (let i = 1; i < n; i++) P.push(a + (b - a) * i / n); }; let d = 0; for (const w of water.runs) { if (w.d1 - w.d0 < 8) continue; reihe(d, w.d0, 26); P.push(w.d0 - 1.5, w.d1 + 1.5); reihe(w.d0, w.d1, 68); d = w.d1; } reihe(d, L, 26);
    const piers = P.filter(v => { const i = Math.max(0, Math.min(ns - 1, Math.round(v / step))); return v > 5 && v < L - 5 && !(H[i] === H[i] && Math.abs(H[i] - prof[i]) < 3) && !(q.under || []).some(o => v > o[0] && v < o[1]); });
    return { hoch: true, prof, fest, treppe: stufen ? treppe : null, auf: steil ? auf : null, neben: { ...N, h: H }, style: { piers } };
  };
  aus.neben = N; aus.linie = linie; const f = linie(N.h); if (f) { const { prof: neu, ...rest } = f; prof.set(neu); Object.assign(aus, rest); } return aus;
}

// Ketten der Fußwegbrücken einer Kachel, die mehr brauchen als einen einfachen Steg: Map Linienzug → Kette
// deck(x, z, dx, dz): endgültige Höhe der gleichlaufenden Brücke an diesem Ort (net.js), sonst null; levels: Wasserspiegel (water.js)
export async function stegKetten(tx, ty, T, s, deck = null, levels = null) {
  const out = new Map(), E = T.extent, u = TILE_M / E * s, neu = new Map();
  // Bahnhöfe und Kreuzungen heben Brücken nach der ersten Rechnung noch an: der Fußweg daneben geht mit
  const nach = (c) => {
    if (!deck || !c.linie || !c.neben) return c; let v = neu.get(c); if (v) return v; const h = c.neben.h, n = h.length, D = new Float32Array(n).fill(NaN), X = (i) => (c.pos[i * 2] - tx * E) * u, Z = (i) => (c.pos[i * 2 + 1] - ty * E) * u; let da = false, grob = false;
    const pegel = (w) => { let y = 0, m = 0; if (levels) for (const t of [0.3, 0.5, 0.7]) { const i = Math.max(0, Math.min(n - 1, Math.round((w.d0 + (w.d1 - w.d0) * t) / c.step))), l = levels.level(X(i), Z(i)); if (l === l) { y += l; m++; } } return m ? y / m : NaN; };
    for (const w of c.water.runs) if (w.d1 - w.d0 >= 20 && Math.abs(pegel(w) - w.level) > 0.3) da = grob = true;
    for (let i = 0; i < n; i++) { if (h[i] !== h[i]) continue; const a = Math.max(0, i - 1) * 2, b = Math.min(n - 1, i + 1) * 2, y = deck(X(i), Z(i), c.pos[b] - c.pos[a], c.pos[b + 1] - c.pos[a + 1]); if (y !== null) { D[i] = y - h[i]; da = true; if (Math.abs(D[i]) > 0.15) grob = true; } }
    v = c; if (da && grob) { let l = NaN; for (let i = 0; i < n; i++) if (D[i] === D[i]) l = D[i]; else if (l === l) D[i] = l; l = NaN; for (let i = n - 1; i >= 0; i--) if (D[i] === D[i]) l = D[i]; else D[i] = l; const f = c.linie(h.map((q, i) => D[i] === D[i] ? q + D[i] : q), pegel); if (f) v = { ...c, ...f }; } neu.set(c, v); return v;
  };
  for (let ri = 0; ri < T.stege.length; ri++) for (let pi = 0; pi < T.stege[ri].parts.length; pi++) {
    const p = T.stege[ri].parts[pi]; let l = 0, rand = false; for (let i = 0; i < p.length; i += 2) { if (i) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) * u; if (p[i] < 1 || p[i + 1] < 1 || p[i] > E - 1 || p[i + 1] > E - 1) rand = true; } if (l < 3 && !rand) continue;
    let c = await chainOf('stege', tx, ty, T, ri, pi, s); if (c) c = nach(c); if (c && c.hoch) out.set(p, c);
  }
  return out;
}

// Kurze Buckel (Häuser) aus einem Geländeverlauf entfernen: Öffnung mit dem Radius r (m); Hügel bleiben
function openTerrain(terr, step, r) {
  const n = terr.length, w = Math.max(1, Math.round(r / step)), lo = new Float32Array(n), out = new Float32Array(n);
  for (let i = 0; i < n; i++) { let m = Infinity; for (let j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) m = Math.min(m, terr[j]); lo[i] = m; }
  for (let i = 0; i < n; i++) { let m = -Infinity; for (let j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) m = Math.max(m, lo[j]); out[i] = m; }
  return out;
}

// Geländehöhe am Brückenkopf bzw. Tunnelmund: höchstens so hoch, wie sie über die Anschlussstrecken (bis 130 m) mit deren
// größter Steigung erreichbar ist
async function portalGround(NL, P, E, unitM, h0) {
  const tx = Math.floor(P[0] / E), ty = Math.floor(P[1] / E), mPerUnit = TILE_M / E, REACH = 130;
  let T;
  try { T = await getNetTile(tx, ty); } catch (e) { return h0; }
  if (!T || T.extent !== E) return h0;
  const r = REACH / unitM, near = [];
  for (const q of T[NL]) if (q.prof && !q.brunnel) for (const part of q.parts) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < part.length; i += 2) { const x = part[i] + tx * E, y = part[i + 1] + ty * E; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 > P[0] - r && x0 < P[0] + r && y1 > P[1] - r && y0 < P[1] + r) near.push({ g: partGlobal(part, tx, ty, E), slope: maxSlope(q.prof), seen: false });
  }
  if (!near.length) return h0;
  await ensureDem((P[0] - r) * mPerUnit, (P[1] - r) * mPerUnit, (P[0] + r) * mPerUnit, (P[1] + r) * mPerUnit);
  let h = h0;
  const queue = [[P[0], P[1], 0, 0]];   // Punkt, Strecke (m), dafür erlaubter Höhenunterschied
  while (queue.length) {
    const [px, py, d0, a0] = queue.shift();
    for (const q of near) {
      if (q.seen) continue;
      const n = nearestOnLine(q.g, px, py);
      if (n.d2 > TOUCH2) continue;
      q.seen = true;
      const last = q.g.length / 2 - 1;
      for (const dir of [1, -1]) {
        let x = px, y = py, d = d0, a = a0;
        for (let i = dir > 0 ? n.seg + 1 : n.seg; i >= 0 && i <= last && d < REACH; i += dir) {
          const bx = q.g[i * 2], by = q.g[i * 2 + 1], l = Math.hypot(bx - x, by - y) * unitM, k = Math.max(1, Math.ceil(l / 10));
          for (let j = 1; j <= k && d + l * j / k < REACH; j++) h = Math.min(h, demHeight((x + (bx - x) * j / k) * mPerUnit, (y + (by - y) * j / k) * mPerUnit) + a + q.slope * l * j / k);
          x = bx; y = by; d += l; a += q.slope * l;
          if (d < REACH && queue.length < 60) queue.push([x, y, d, a]);
        }
      }
    }
  }
  return h;
}

// Schließt an diesem Punkt eine Straße außerhalb des Tunnels an?
async function strasseAn(NL, P, E) {
  const tx = Math.floor(P[0] / E), ty = Math.floor(P[1] / E); let T; try { T = await getNetTile(tx, ty); } catch (e) { return true; } if (!T || T.extent !== E) return true;
  const x = P[0] - tx * E, y = P[1] - ty * E; for (const q of T[NL]) if (q.prof && q.brunnel !== 'tunnel') for (const p of q.parts) if (nearestOnLine(p, x, y).d2 <= TOUCH2) return true;
  return false;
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

// Ketten je Arbeiter einmal berechnen und für alle Teilstücke merken (gleiche Höhen in allen Kacheln). Hängt eine Kette
// über einen Abzweig von einer anderen ab, wird diese zuerst berechnet; Kreise (Abhängigkeit von sich selbst) brechen ab.
let CHAIN_ID = 0;
const chainReg = new Map();   // "tx/ty:ri:pi" → { id, p }
function getChain(NL, tx, ty, ri, pi, s, stack = new Set()) {
  const key = partKey(NL, tx, ty, ri, pi);
  const reg = chainReg.get(key);
  if (reg) return stack.has(reg.id) ? Promise.resolve(null) : reg.p;
  const id = ++CHAIN_ID;
  let resolve;
  const entry = { id, p: new Promise(r => { resolve = r; }) };
  chainReg.set(key, entry);
  (async () => {
    let c = null;
    try {
      const T = await getNetTile(tx, ty);
      c = await buildChain(NL, tx, ty, T, ri, pi, s, (members) => { for (const m of members) if (!chainReg.has(m)) chainReg.set(m, entry); }, new Set([...stack, id]));
    } catch (e) { console.warn('Kettenfehler', e); }
    resolve(c);
  })();
  if (chainReg.size > 60000) chainReg.clear();   // Speicher begrenzen (wird bei Bedarf neu berechnet)
  return entry.p;
}

// Kette eines Teilstücks (NL: 'roads' oder 'railNet'). Gehört es nicht wirklich zur gemerkten Kette (z. B. ein abweichendes
// Randstück), bekommt es eine eigene.
export async function chainOf(NL, tx, ty, T, ri, pi, s) {
  const c = await getChain(NL, tx, ty, ri, pi, s);
  if (!c || c.members.has(partKey(NL, tx, ty, ri, pi))) return c;
  try { return await buildChain(NL, tx, ty, T, ri, pi, s, null, new Set()); } catch (e) { return null; }
}
