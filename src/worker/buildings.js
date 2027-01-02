// 3D-Gebäude aus OSM-Grundrissen: Entwurf nach Größe, Lage, Landnutzung und Baukultur der Gegend (design.js, culture.js), dann Wände,
// Dach (boxroof.js, roofs.js), Zutaten (houseparts.js) und Gotteshäuser (faith.js).
// Echte Höhen, wo die Karte sie kennt; sonst die übliche Höhe der Nachbarschaft (viele Häuser haben keine Angabe).
import { tolerant } from './tolerant.js';
import { MeshBuf } from './meshbuf.js';
import { hash32 } from '../shared/geo.js';
import { M, M_LAYER, M_WIN, RAIL, DOOR, FACADE0 } from '../shared/surf.js';
import { hipRoof } from './roofs.js';
import { inRing, inPoly } from './plots.js';
import { findGates, inGate, openings, gateway, streetRoof } from './passages.js';
import { obb, turn, corners, clearBox, face, wall, spans, box, lid, frame, panel, block, window1 } from './forms.js';
import { design, pick, levelsOf, viertelIn } from './design.js';
import { boxRoof, coneRoof, trulli, WHITE, GUTTER, WOODC } from './boxroof.js';
import { dress, awning } from './houseparts.js';
import { buildFaith, kappe } from './faith.js';
import { wahrzeichen } from './wahrzeichen.js';
import { aufWasser, unterbau, baueSchiff, schiffHoehe, schiffeIn, schiffsteile } from './aufwasser.js';
import { PAL, cultureAt } from './culture.js';

export { obb, wall, box };

const PLINTH = [0.56, 0.55, 0.52], MAUER = [0.68, 0.63, 0.55], CHIM = [0.72, 0.42, 0.34], ZINC = [0.62, 0.66, 0.7];
const mul = (c, k) => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)], mod4 = (v) => ((v % 4) + 4) % 4;
// Giebel zur Straße: Treppen- und Schweifgiebel alter Städte (sonst stehen Reihenhäuser mit der Traufe zur Straße)
const SCHAU = new Set(['grachten', 'flandern', 'giebelziegel', 'giebelputz']);

// Rundungen und Vorsprünge aus vielen kurzen Kanten: Die Fenster laufen über die Kanten hinweg.
// Ergebnis je Kante: { pos: Abstand vom linken Ende (von außen gesehen), total } oder null
function chainsOf(rg, n, party) {
  const len = [], dx = [], dz = [], out = new Array(n).fill(null); if (n < 5) return out;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, x = rg[j * 2] - rg[i * 2], z = rg[j * 2 + 1] - rg[i * 2 + 1], l = Math.hypot(x, z); len.push(l); dx.push(x / (l || 1)); dz.push(z / (l || 1)); }
  const ok = (i) => len[i] < 4.5 && len[i] > 0.02 && !(party && party[i]), soft = (i, j) => dx[i] * dx[j] + dz[i] * dz[j] > 0.89;
  let s = 0; for (let i = 0; i < n; i++) { const p = (i + n - 1) % n; if (!ok(i) || !ok(p) || !soft(p, i)) { s = i; break; } }
  for (let k = 0; k < n;) {
    if (!ok((s + k) % n)) { k++; continue; } let m = 1, total = len[(s + k) % n];
    while (k + m < n && ok((s + k + m) % n) && soft((s + k + m - 1) % n, (s + k + m) % n)) { total += len[(s + k + m) % n]; m++; }
    if (m > 1 && total >= 3) for (let q = m - 1, pos = 0; q >= 0; q--) { const e = (s + k + q) % n; out[e] = { pos, total }; pos += len[e]; }
    k += m;
  }
  return out;
}

// Abstand eines Punkts vom Umriss
const rand = (o, x, z) => { let d = Infinity; for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2) { const ax = o[j], az = o[j + 1], dx = o[i] - ax, dz = o[i + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return d; };

// detail: Kamine, Gauben, Dachrinnen, Balkone … in einen eigenen Puffer dt, Geländer in rl (nur in der Nähe sichtbar; yards.js und places.js
// ergänzen dt). K: Baukultur des Ortes (cultureAt), lat: Breite
export function buildBuildings(plots, { hAt, region: R, culture: K = cultureAt(10, 53.5), lat = 50, roads = null, shops = null, marks = null, detail = true, far = false, edges = null, wide = null, bruecke = null, wasser = null }) {
  const mb = new MeshBuf(), dt = new MeshBuf(), rl = new MeshBuf();
  const coll = [], collOff = [], collH = [];
  const signs = [];
  const tueren = [];   // Haus- und Ladentüren für die Anwohner: x, y, z, Normale nx, nz, Art (1 Laden)
  const L = plots.list, ctx = { plots, R, K, lat, roads, shops, marks, viertel: viertelIn(plots) };
  if (!L.length) return { mb, dt, rl, count: 0, coll: { pts: coll, off: collOff, h: collH }, signs, tueren: [] };

  // Fahrbahn näher als m am Punkt?
  const onLane = wide && !far ? (x, z, m) => { let hit = false; wide.each(x, z, (e, i, u, d) => { if (e.brunnel !== 'bridge' && d < e.prof.width / 2 + m) hit = true; }); return hit; } : null;
  // 1. Umriss: rechteckige Häuser als Rechteck, sonst wie in der Karte
  const roofs = [];
  for (const b of L) if (b.roof || (marks && marks.get(b.i) && marks.get(b.i).skip)) { b.skip = true; if (b.roof && b.own && !(marks && marks.get(b.i) && marks.get(b.i).skip)) roofs.push(b); }
  const steckt = (o, b) => inRing(o.outer, b.cx, b.cz) || inRing(b.outer, o.cx, o.cz);   // ein Teil im anderen: Stufen desselben Turms
  const foreign = (b) => (x, z) => { if (inRing(b.outer, x, z)) return false; for (const o of plots.all(x, z)) if (o !== b && !o.skip && o.minH < 2.5 && !steckt(o, b)) return true; return false; };
  const vieleck = (b) => { const P = b.outer; if (P.length < 12) return false; let a = 1e9, c = 0; for (let i = 0; i < P.length; i += 2) { const d = Math.hypot(P[i] - b.cx, P[i + 1] - b.cz); a = Math.min(a, d); c = Math.max(c, d); } return c < a * 1.15; };   // Achteck: kein Rechteck
  if (wasser) schiffsteile(plots, L, wasser);
  for (const b of L) {
    if (b.skip) { b.par = b.i; continue; }
    b.box = b.outer.length <= 60 && b.holes.length === 0 ? obb(b.outer) : null;
    b.rect = !!b.box && b.area / b.box.area > 0.8 && b.box.hw > 1.2 && !vieleck(b);
    if (b.rect && b.area > 320 && b.area / b.box.area < 0.97) for (const [x, z] of corners(b.box)) if (rand(b.outer, x, z) > 2.6) { b.rect = false; break; }   // schiefwinklige große Häuser nicht über ihren Grundriss hinaus bauen
    if (b.rect && onLane) { const o = clearBox(b.box, (x, z) => !inRing(b.outer, x, z) && onLane(x, z, 0.25)); if (o) b.box = o; else b.rect = false; }
    if (b.rect && !far && b.area / b.box.area < 0.985) { const o = clearBox(b.box, foreign(b), 0.35); if (o) b.box = o; else b.rect = false; }
    b.par = b.i;
  }
  // Buden und Schuppen mitten auf der Fahrbahn (ungenaue Karte) entfallen
  if (wide && !far) for (const b of L) if (!b.skip && !b.minH && b.area < 60) { let hit = false; wide.each(b.cx, b.cz, (e, i, u, d) => { if (!e.brunnel && d < e.prof.width / 2 - 0.3) hit = true; }); if (hit) b.skip = true; }
  const gates = edges ? findGates(plots, edges) : new Map();
  // 2. Hausreihen: aneinandergebaute kleine Häuser gleicher Größe bekommen dieselbe Bauart
  const find = (i) => { while (L[i].par !== i) i = L[i].par = L[L[i].par].par; return i; };
  if (!far) for (const b of L) {
    if (b.skip || !b.rect || b.area < 30 || b.area > 170 || b.minH) continue;
    const c = corners(b.box); let hit = 0;
    for (let q = 0; q < 4; q++) {
      const p = c[q], r = c[(q + 1) % 4], l = Math.hypot(r[0] - p[0], r[1] - p[1]); if (l < 4) continue;
      const o = plots.at((p[0] + r[0]) / 2 + (r[1] - p[1]) / l * 0.8, (p[1] + r[1]) / 2 - (r[0] - p[0]) / l * 0.8, b);
      if (o && !o.skip && o.rect && o.area >= 30 && o.area < 170 && o.area / b.area > 0.62 && o.area / b.area < 1.6 && o.H === b.H) { const x = find(b.i), y = find(o.i); if (x !== y) L[x].par = y; hit++; }
    }
    b.rowHit = hit;
  }
  const rows = new Map(); if (!far) for (const b of L) if (b.rowHit) { const r = find(b.i); rows.set(r, (rows.get(r) || 0) + 1); }
  // Bauteile, unter denen in der Karte etwas fehlt (Turmaufsätze ohne Zwischenstück, Obergeschosse ohne Erdgeschoss), bis auf das nächste Bauteil
  // oder den Boden verlängern, sonst schweben sie. Frei bleiben dünne Dächer, Bauteile über Straßen und Gleisen und alles, was seitlich
  // an einem höheren Bauteil hängt (Übergang, Erker)
  const under = (b, x, z) => { let h = 0; for (const o of plots.around(x, z, 0.5)) if (o !== b && !o.skip && o.minH < b.minH - 0.3 && inRing(o.outer, x, z)) h = Math.max(h, Math.min(o.H, b.minH)); return h; };
  const tall = (b, x, z) => { for (const o of plots.around(x, z, 0.5)) if (o !== b && !o.skip && o.minH < b.minH && o.H > b.minH + 0.5 && inRing(o.outer, x, z)) return true; return false; };
  const traegt = (b) => { for (const q of plots.around(b.cx, b.cz, 0.5)) if (q !== b && !q.skip && Math.abs(q.minH - b.H) < 0.8 && q.H - q.minH > 1 && q.area > b.area * 0.25 && inRing(q.outer, b.cx, b.cz)) return true; return false; };   // dünne Platte, auf der etwas steht (Turmhaube)
  for (const b of L) {
    if (b.skip || b.minH < 2.6 || (b.H - b.minH < 2.5 && !traegt(b)) || b.over !== undefined || b.pass) continue; const P = b.outer, mid = inRing(P, b.cx, b.cz), c = mid ? under(b, b.cx, b.cz) : Infinity; let low = c;
    if (!(b.minH >= 6 && b.area <= 900 && mid && c >= 4.6 && b.minH - c >= 0.6)) {   // sonst: Ruht es irgendwo auf?
      let rest = mid && b.minH - c < 0.8; const n = P.length / 2, st = Math.max(1, Math.floor(n / 12)); for (let i = 0; i < n && !rest; i += st) for (const f of [0.35, 0.85]) { const x = b.cx + (P[i * 2] - b.cx) * f, z = b.cz + (P[i * 2 + 1] - b.cz) * f; if (!inRing(P, x, z)) continue; const h = under(b, x, z); if (b.minH - h < 0.8) { rest = true; break; } low = Math.min(low, h); }
      if (rest || low === Infinity) continue;
    }
    let held = false; for (let i = 0; i < P.length && !held; i += 2) {
      const dx = P[i] - b.cx, dz = P[i + 1] - b.cz, l = Math.hypot(dx, dz) || 1, j = (i + 2) % P.length, ex = P[j] - P[i], ez = P[j + 1] - P[i + 1], m = Math.hypot(ex, ez) || 1, x = P[i] + ex / 2, z = P[i + 1] + ez / 2;
      held = tall(b, P[i] + dx / l * 0.4, P[i + 1] + dz / l * 0.4) || tall(b, x + ez / m * 0.5, z - ex / m * 0.5) || tall(b, x - ez / m * 0.5, z + ex / m * 0.5);
    }
    if (!held) b.low = low;
  }
  for (const b of L) if (b.low !== undefined) b.minH = b.low;
  // Unterstes Bauteil, auf dem dieses steht: Aufeinandergestapelte Teile eines Hochhauses bekommen dieselbe Fassade
  const wurzel = (b) => { let r = null; for (const q of plots.around(b.cx, b.cz, 1)) if (q !== b && !q.skip && q.minH < b.minH && q.area > b.area * 0.3 && (inRing(q.outer, b.cx, b.cz) || inRing(b.outer, q.cx, q.cz)) && (!r || q.minH < r.minH || (q.minH === r.minH && q.area > r.area))) r = q; return r; };
  const spitze = (r) => { if (r.top0 === undefined) { r.top0 = r.H; for (const q of plots.around(r.cx, r.cz, 1)) if (!q.skip && q.minH > 1 && q.H > r.top0) r.top0 = q.H; } return r.top0; };
  // Was ganz im Wasser steht (Schiffe, Hausboote, Pfahlbauten …), beginnt am Wasserspiegel oder auf seinem Steg, nicht auf dem Grund (aufwasser.js)
  if (wasser) for (const b of L) if (!b.skip && b.over === undefined && b.cap === undefined && b.deck === undefined && !b.pass && !(marks && marks.has(b.i))) { const q = wasser(b); if (q) { if (b.minH < 0.5) b.nass = q; b.tief = b.gipfel = b.nass && q.steg !== null ? q.steg : q.y; } }
  const schiffe = wasser ? schiffeIn(plots, L) : null;
  // Tiefster und höchster Boden unter dem Grundriss
  const boden = (b) => { if (b.tief !== undefined) return; const o = b.outer, st = Math.max(2, Math.floor(o.length / 20) * 2), m = hAt(b.cx, b.cz); let y = m, z = inRing(o, b.cx, b.cz) ? m : -Infinity; for (let i = 0; i < o.length; i += st) { const q = hAt(o[i], o[i + 1]); if (q < y) y = q; if (q > z) z = q; } b.tief = y; b.gipfel = z; };
  // Aufgesetzte Bauteile rechnen ihre Höhe vom selben Boden aus wie das Teil, auf dem sie stehen: sonst klafft am Hang eine Fuge
  const traeger = (b) => { let r = null; for (const q of plots.around(b.cx, b.cz, 1)) if (q !== b && !q.skip && q.minH < b.minH - 0.3 && Math.abs(q.H - b.minH) < 1.2 && (inRing(q.outer, b.cx, b.cz) || inRing(b.outer, q.cx, q.cz)) && (!r || q.area > r.area)) r = q; return r; };
  const sohle = (b, n = 0) => { boden(b); if (b.minH <= 0.5 || n > 8) return b.tief; const t = traeger(b) || wurzel(b); return t ? sohle(t, n + 1) : b.tief; };
  // last: Fläche, auf der weitere Stockwerke stehen – dort endet das Haus flach und genau in der eingetragenen Höhe
  for (const b of L) if (!b.skip) { if (b.grund) b.last = b.area; if (b.minH > 0.5) { const t = traeger(b) || wurzel(b); if (t) { t.traegt = true; if (Math.abs(t.H - b.minH) < 1.2) t.last = (t.last || 0) + Math.min(b.area, t.area); } } }
  // Obergeschosse sehen aus wie das Haus darunter, schmale Streifen (Staffelgeschosse, einzeln erfasste Vorsprünge) wie das große Haus daneben
  const streifen = (b) => { const P = b.outer; let u = 0; for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length; u += Math.hypot(P[j] - P[i], P[j + 1] - P[i + 1]); } const w = u / 4 - Math.sqrt(Math.max(0, u * u / 16 - b.area)); return w < 2.6 && b.area > w * 5; };
  const vorbild = (b) => {
    if (b.skip || b.H === 5 || b.H - b.minH < 2.6 || (marks && marks.has(b.i))) return null; let r = null;
    if (b.minH > 2.6) { r = b.area > 40 ? wurzel(b) : null; if (!r || r.H === 5 || r.H >= 36 || r.minH > 0.5 || b.H - b.minH > r.H * 1.3) return null; }
    else {
      if (b.minH > 0.5 || b.H < 7 || !streifen(b)) return null; const P = b.outer;
      for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length, dx = P[j] - P[i], dz = P[j + 1] - P[i + 1], l = Math.hypot(dx, dz); if (l >= 3) for (const d of [-4, -2, -0.6, 0.6, 2, 4]) { const q = plots.at(P[i] + dx / 2 + dz / l * d, P[i + 1] + dz / 2 - dx / l * d, b); if (q && !q.skip && q.H !== 5 && q.minH < 0.5 && q.area > b.area * 2.5 && q.area > 150 && (!r || q.area > r.area)) r = q; } }
    }
    return r && !(marks && marks.has(r.i)) && (!b.p.colour || b.p.colour === r.p.colour) ? r : null;
  };
  if (!far) for (const b of L) { const q = vorbild(b); if (q) { b.wie = q; if (b.minH < 0.5) q.last = q.area; } }
  // 3. Bauart und Höhe
  const stil = (b) => {
    const S = { a: Math.round(b.cx * 2), b: Math.round(b.cz * 2), row: false, g: 0 };
    const root = far ? b.i : find(b.i); S.row = (rows.get(root) || 0) >= 3; S.g = S.row ? Math.round(L[root].cx * 2) + 7919 * Math.round(L[root].cz * 2) : S.a + 7919 * S.b;
    if (b.H >= 30) { const w = (b.minH > 0.5 && wurzel(b)) || b; S.w = { a: Math.round(w.cx * 2), b: Math.round(w.cz * 2), x: w.cx, z: w.cz, top: spitze(w) }; }
    return S;
  };
  const entwurf = (b, S) => {
    const D = design(b, S, ctx), eigen = (D) => D.cult || D.funk || D.mark; if (!b.wie || eigen(D)) return D; const V = design(b.wie, stil(b.wie), ctx); if (eigen(V) || !V.up || V.up === M.F_HALL) return D;
    for (const k of ['s', 'K', 'alt', 'trim', 'up', 'ax', 'sh', 'wall', 'plain', 'plainC', 'gab', 'raw', 'x']) D[k] = V[k];
    D.W = Math.max(2.4, b.H - b.minH); D.n = Math.max(1, Math.round(D.W / D.sh)); D.bal = null; D.roof = 'flat'; if (V.roof === 'flat') { D.roofLay = V.roofLay; D.roofCol = V.roofCol; } else { D.roofLay = M.FLATROOF; D.roofCol = [0.6, 0.59, 0.57]; }
    if (b.minH < 0.5) { D.type = 'block'; D.gf = V.gf; D.gv = V.gv; D.gh = V.gh; D.shop = V.shop; D.band = V.band; } return D;
  };
  const plan = (b) => {
    const S = stil(b);
    // Basis: niedrigste Geländehöhe unter dem Grundriss; Bauteile über einer Straße lassen die Durchfahrt frei
    const o = b.outer; boden(b); b.low0 = b.base = b.minH > 0.5 ? sohle(b) : b.tief; b.lat = lat; if (b.deck !== undefined && b.cap === undefined && b.deck - b.base > 4 && (b.H === 5 || b.H < b.deck - b.base + 2 || b.deckLen > 20)) b.cap = b.deck - 1.6;   // mehr als 20 m Hochstraße: Das Haus steht unter ihr
    // Große Flughafengebäude: In den Höhendaten steht oft ein Buckel, wo das Haus steht. Das Dach liegt immer über dem Gelände im Grundriss
    if (b.flug && b.minH < 0.5 && b.area > 1200) { const d = Math.max(8, Math.sqrt(b.area / 120)); let m = -Infinity; for (let z = b.z0 + d / 2; z < b.z1; z += d) for (let x = b.x0 + d / 2; x < b.x1; x += d) if (inRing(o, x, z)) m = Math.max(m, hAt(x, z)); if (m + 1.5 > b.base + b.H) b.H = Math.min(b.H + 16, m + 1.5 - b.base); }
    // Liegt die Hochstraße dafür zu niedrig, hat die Karte ihre Plattform oder ihr Vordach als Haus geführt (Vorfahrt am Flughafen): Es stünde mitten auf der Fahrbahn
    if ((b.deckLen > 20 || (b.H === 5 && b.deckRand > 20 && b.area < b.deckRand * 15)) && b.cap === undefined && b.deck - b.base > -0.5 && b.H < b.deck - b.base + 7 && !(bruecke && bruecke(b))) return false;
    if (b.cap !== undefined) { b.H = Math.max(2.4, b.cap - b.base); if (Math.abs(b.H - 5) < 0.01) b.H = 4.98; b.flat = true; }   // Haus unter Gleisen oder einer Brücke
    if (b.over !== undefined) { const m = b.over + 4.7 - b.base; if (m > b.minH && m < b.minH + 9) { if (b.H - m > 2.6) b.minH = m; else if (b.minH <= 2.5) { b.H = m + Math.max(0.6, b.H - b.minH); b.minH = m; } } }   // niedrige Vordächer rücken ganz nach oben
    const D = entwurf(b, S), G = gates.get(b), home = D.type === 'house' || D.type === 'block'; b.S = S; b.D = D;
    if (b.nass) aufWasser(b, D, S, { K, plots, far, schiffe });
    if (b.flat) { D.roof = 'flat'; D.W = Math.min(D.W, b.H - b.minH); }
    // Am Hang liegt das Erdgeschoss auf der Höhe der Straßenseite, darunter ein Sockel bis zum tiefsten Punkt
    if (D.road && !b.minH && !b.nass && !G && b.cap === undefined && b.area < 700 && (home || D.type === 'garage' || D.type === 'barn')) {
      const r = D.road; let best = Infinity, px = b.cx, pz = b.cz; for (let i = 0; i < o.length; i += 2) { const j = (i + 2) % o.length; for (const t of [0, 0.5]) { const x = o[i] + (o[j] - o[i]) * t, z = o[i + 1] + (o[j + 1] - o[i + 1]) * t, d = (x - r.x) ** 2 + (z - r.z) ** 2; if (d < best) { best = d; px = x; pz = z; } } }
      b.base += Math.max(0, Math.min(1.6, hAt(px, pz) - b.base));
    }
    // Auch an der Bergseite bleibt die Traufe über dem Gelände: erst ein höherer Sockel, dann weitere Geschosse, zuletzt eine Stützmauer
    if (!b.minH && b.cap === undefined && !b.traegt && !b.pass && !(D.mark && D.mark.welt)) {
      const fehlt = b.gipfel + Math.min(2.2, D.W * 0.7) - b.base - D.W - (G ? 0 : D.lift || 0); if (fehlt > 0.05) {
        const sh = D.sh || 2.95, n = D.up && D.up !== M.F_HALL && !D.cult && fehlt > 1.2 ? Math.min(5, Math.ceil((fehlt - 0.3) / sh)) : 0; D.W += n * sh; if (!G) b.base += Math.max(0, Math.min(10, fehlt - n * sh)); }
    }
    // Häuser auf Brücken (Krämerbrücke, Ponte Vecchio, Rialto) stehen auf der Fahrbahn, darunter fließt das Wasser durch. Was die Karte als Haus führt
    // und nicht höher ist als die Fahrbahn, ist die Brücke selbst
    const br = bruecke && !b.nass && b.cap === undefined && b.over === undefined && !G && !b.pass ? bruecke(b) : null; if (br) {
      const dh = br.deck - br.level - 0.05, kennt = b.H !== 5; if (kennt && b.H < dh + 1.5) return false; b.low0 = b.base = br.level;
      if (b.minH < dh) { if (kennt) { D.W = Math.max(3, D.W - dh + b.minH); b.H = Math.max(b.H, dh + 3); } b.minH = dh; b.platte = true; }
    }
    // Dachform nach dem Grundriss
    let roof = D.roof; b.round = '';
    if (roof === 'jurte' || roof === 'huette' || roof === 'kegel') { if (!b.rect || far || G) roof = b.rect ? 'hip' : 'flat'; else if (roof !== 'kegel') b.round = roof; }
    const up = far && !b.rect && roof !== 'flat' ? 1.2 : 0; if (up) roof = 'flat';
    if (roof !== 'flat' && b.holes.length) roof = b.area > 160 ? 'skirt' : 'flat';   // Hof in der Mitte: nur außen eine Dachschräge
    if (roof !== 'flat' && roof !== 'skirt' && roof !== 'mansard' && !b.rect) roof = 'hip';   // Winkelhäuser
    if (b.rect && !D.hallRoof && !D.cult) { if (b.box.hw > (D.pitch < 0.62 ? 15 : 10.5) && (roof === 'gable' || roof === 'halfhip')) roof = R.old && D.type === 'block' ? 'mansard' : 'hip'; if (roof === 'gambrel' && b.box.hw > 8.5) roof = 'gable'; }
    b.roofKind = roof; b.useBox = b.rect && roof !== 'flat';
    // Brüstung um flache Dächer: hoch, wo man auf dem Dach lebt
    D.par = roof !== 'flat' || b.flat || far || D.cultPart ? 0 : home && !b.minH && b.area > 30 && D.n <= 4 && (K.heiss || D.x.has('treppe')) ? 0.9 : !b.minH && b.area > 60 ? 0.45 : b.area > 200 ? 0.6 : 0;
    if (D.par === 0.9 && (b.H === 5 || levelsOf(b.H))) D.W += 0.9;
    if (G || b.minH || b.cap !== undefined) D.lift = 0;
    b.top = b.base + b.minH + D.lift + D.W;
    // Durchfahrt: Über ihr muss das Haus noch Decke und Dach haben, sonst ragen ihre Wände heraus. Schuppen auf der Straße entfallen,
    // und wo die Straße am Hang über dem Dach liegt, gibt es keine Durchfahrt
    if (G) {
      const keep = []; let need = 0;
      for (const g of G) {
        let lo = Infinity, hi = -Infinity; if (!g.deck) for (let i = 0; i + 1 < g.p.length; i++) { const p = g.p[i], q = g.p[i + 1], m = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]))); for (let k = 0; k <= m; k++) { const t = k / m; if (!inPoly(b, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)) continue; const y = p[2] + (q[2] - p[2]) * t; lo = Math.min(lo, y); hi = Math.max(hi, y); } }
        if (lo < Infinity && lo > b.top - 0.6) continue; keep.push(g); if (hi > -Infinity) need = Math.max(need, hi + Math.min(g.H, 3.3) + 0.55 - b.top);
      }
      if (need > 0 && b.minH < 0.5) { if (b.area < 70) return false; if (need < 4.5) { D.W += need; b.top += need; } }
      if (!keep.length) gates.delete(b); else if (keep.length < G.length) gates.set(b, keep);
    }
    b.top += up;
    if (b.useBox) { const c = corners(b.box), xs = c.map(p => p[0]), zs = c.map(p => p[1]); b.fx0 = Math.min(...xs); b.fx1 = Math.max(...xs); b.fz0 = Math.min(...zs); b.fz1 = Math.max(...zs); }
    else { b.fx0 = b.x0; b.fx1 = b.x1; b.fz0 = b.z0; b.fz1 = b.z1; }
    return true;
  };
  for (const b of L) if (!b.skip && !tolerant('Hausentwurf', () => plan(b))) b.skip = true;
  // Was laut Karte aufliegt, liegt auch auf: Endet das gebaute Haus darunter tiefer als eingetragen (Geschosse sind meist niedriger als in der Karte
  // gerechnet, geneigte Dächer beginnen an der Traufe), reicht das obere Teil bis zu ihm hinunter
  if (!far) for (const b of L.filter(b => !b.skip && b.minH > 2.6 && b.over === undefined && !b.pass && !b.platte).sort((a, c) => a.base + a.minH - c.base - c.minH)) {
    const P = b.outer, y = b.base + b.minH, n = P.length / 2, st = Math.max(1, Math.floor(n / 10)); let ziel = Infinity;
    for (let i = -1; i < n; i += i < 0 ? 1 : st) for (const f of i < 0 ? [0] : [0.4, 0.92]) {
      const x = i < 0 ? b.cx : b.cx + (P[i * 2] - b.cx) * f, z = i < 0 ? b.cz : b.cz + (P[i * 2 + 1] - b.cz) * f; if (!inRing(P, x, z)) continue; let karte = -Infinity, echt = -Infinity;
      for (const o of plots.around(x, z, 0.5)) if (o !== b && !o.skip && o.D && o.base + o.minH < y - 0.3 && inPoly(o, x, z)) { karte = Math.max(karte, o.base + o.H); echt = Math.max(echt, o.D.cap || o.D.cult ? Math.max(o.top, o.base + o.H) : o.top); }
      if (karte > y - 0.9) ziel = Math.min(ziel, echt);
    }
    const f = y - ziel; if (f < 0.12 || f > 40) continue; const D = b.D; b.minH -= f;
    if (b.H - b.minH - f >= 2.5 || D.cap || D.cult) { D.W += f; if (D.up) D.n = Math.max(1, Math.round(D.W / (D.sh || 3.2))); } else { b.H -= f; b.top -= f; }
  }

  // Zwei gleich hohe Flachdächer übereinander (Haus und Bauteil, doppelt erfasste Häuser) flimmern: das kleinere liegt etwas tiefer
  const flatOf = (b) => !b.skip && b.D && b.roofKind === 'flat';
  for (const b of L) if (flatOf(b)) {
    let k = 0; for (const o of plots.within(b.fx0, b.fz0, b.fx1, b.fz1)) if (o !== b && flatOf(o) && Math.abs(o.top - b.top) < 0.03 && (o.area > b.area || (o.area === b.area && o.i < b.i)) && (inPoly(o, b.cx, b.cz) || inPoly(b, o.cx, o.cz) || [0, 1, 2, 3].some(q => { const i = Math.floor(b.outer.length / 8 * q) * 2; return inPoly(o, b.outer[i] * 0.9 + b.cx * 0.1, b.outer[i + 1] * 0.9 + b.cz * 0.1); }))) k++;
    if (k) b.down = Math.min(3, k) * 0.045;
  }
  for (const b of L) if (b.down) { b.top -= b.down; b.D.W -= b.down; }

  // Liegt der Punkt im sichtbaren Grundriss (Rechteck bei geneigtem Dach, sonst Umriss aus der Karte)?
  const inFoot = (b, x, z) => {
    if (x < b.fx0 || x > b.fx1 || z < b.fz0 || z > b.fz1) return false; if (!b.useBox) return inPoly(b, x, z);
    const o = b.box, dx = x - o.cx, dz = z - o.cz; return Math.abs(dx * o.ux + dz * o.uz) <= o.hl && Math.abs(dz * o.ux - dx * o.uz) <= o.hw;
  };
  // Häuser überlappen sich in der Karte oft (Umriss und Bauteile) oder teilen sich eine Wand. Je Wand: Wo verdeckt sie ein anderes
  // Haus, wo steht dessen Wand in derselben Ebene (die niedrigere entfällt, sonst flimmern beide), wo ist es Brandwand?
  // Ergebnis: party 0 frei, 1 ganz verdeckt, 2 am Nachbarn, aber höher; cut: Abschnitte [von, bis, oben, unten] ohne Wand
  // Wessen Wand bleibt, muss von beiden Seiten aus gleich entschieden werden – sonst lassen beide Häuser sie weg
  const low = (b) => b.minH < 0.5 ? -Infinity : b.base + b.minH, wins = (o, b) => o.top !== b.top ? o.top > b.top : low(o) !== low(b) ? low(o) < low(b) : o.i < b.i;
  const eins = (o, b) => b.wie === o || o.wie === b || (!!b.wie && b.wie === o.wie);   // Teile desselben Hauses: keine Brandwand dazwischen
  const WAY = 0.35, hides = (b, N, x0, z0, x1, z1, l, ya, yb) => {
    const tx = (x1 - x0) / l, tz = (z1 - z0) / l, nx = tz, nz = -tx, ax = Math.min(x0, x1) - 0.6, bx = Math.max(x0, x1) + 0.6, az = Math.min(z0, z1) - 0.6, bz = Math.max(z0, z1) + 0.6;
    const C = N.filter(o => o.fx0 < bx && o.fx1 > ax && o.fz0 < bz && o.fz1 > az), G = new Map(); if (!C.length) return null;
    for (const o of C) { const g = gates.get(o); if (g) G.set(o, g); }   // neben einer Durchfahrt im Nachbarhaus sieht man die Wand
    let adj = false, twin = false, dach = -Infinity;   // dach: höchster Nachbar an dieser Wand
    const from = (s) => {   // ab welcher Höhe ist die Wand hier verdeckt?
      const x = x0 + tx * s, z = z0 + tz * s; let r = Infinity; adj = twin = false;
      for (const o of C) {
        const g = G.get(o); if (g && inGate(g, x, z)) continue; const lo = low(o);
        if (!eins(o, b) && inFoot(o, x + nx * 0.55, z + nz * 0.55)) { adj = true; if (o.top > dach) dach = o.top; }
        if (inFoot(o, x + nx * 0.12, z + nz * 0.12)) { if (o.top >= yb - 0.05 && lo < r) r = lo; }
        else if (lo < r && inFoot(o, x - nx * 0.12, z - nz * 0.12) && wins(o, b)) { r = lo; twin = true; }
      }
      return r <= ya + 0.3 ? -Infinity : r;
    };
    const X = []; { const m = Math.max(2, Math.min(64, Math.ceil(l / 0.7))); if (l > 1) X.push(0.012); for (let k = 0; k < m; k++) X.push(l * (k + 0.5) / m); if (l > 1) X.push(l - 0.012); }   // auch dicht an den Enden: Dort überlappen sich Häuser oft um eine Handbreit, oder es bleibt eine Fuge
    const m = X.length, S = []; let all = true, blind = true;
    for (let k = 0; k < m; k++) { const r = from(X[k]); S.push([r, twin]); if (r !== -Infinity) { all = false; if (!adj && (l <= 1 || (k && k < m - 1))) blind = false; } }
    if (all) return { party: 1, cut: [], twin: [] };
    const cut = [], ends = []; for (let k = 0; k < m;) {
      const [r, w] = S[k]; let q = k + 1; while (q < m && S[q][0] === r) q++;
      if (r !== Infinity) {
        const edge = (i, j) => { if (j < 0) return 0; if (j >= m) return l; let a = X[i], c = X[j]; for (let n = 0; n < 6; n++) { const h = (a + c) / 2; if (from(h) === r) a = h; else c = h; } return a; };
        const a = edge(k, k - 1), e = edge(q - 1, q); if (e - a > 0.05) { cut.push([a, e, Infinity, r]); if (w || S[q - 1][1]) { if (a > 0.05) ends.push([a, 1, r]); if (e < l - 0.05) ends.push([e, -1, r]); } }
      }
      k = q;
    }
    return { party: blind ? 2 : 0, cut, ends, frei: yb - dach };
  };

  // 4. Geometrie
  let count = 0, own = 0, balk = 1400; for (const b of L) if (b.own && !b.skip) own++;
  const det = detail && !far, rich = Math.max(0.25, Math.min(1, 1.15 - own / 6000));   // Zutaten sparsamer, wo sehr viele Häuser stehen
  const lane = (x, z, m, foot) => { if (!wide || far) return false; let hit = false; wide.each(x, z, (e, i, u, d) => { if (e.brunnel !== 'bridge' && d < e.prof.width / 2 + m + (foot && e.walk ? e.walk.tw : 0)) hit = true; }); return hit; };
  const erect = (b) => {
    const D = b.D, S = b.S, h = (n) => hash32(S.a, S.b, n), y0 = b.base + b.minH, yt = b.top, roof = b.roofKind, useBox = b.useBox;
    if ((b.minH < 2.5 || b.platte) && D.W > 1.5) {
      collOff.push(coll.length / 2); for (let i = 0; i < b.outer.length; i++) coll.push(b.outer[i]);
      collH.push(b.minH ? y0 : b.low0, yt);
    }
    if (b.nass && !far && (b.nass.kind === 'schiff' || b.nass.kind === 'dock')) { if (D.W <= 1.5) { collOff.push(coll.length / 2); for (const v of b.outer) coll.push(v); collH.push(0, 0); } collH[collH.length - 2] = b.nass.y - 1; collH[collH.length - 1] = b.nass.y + schiffHoehe(b.nass); baueSchiff(b, { mb, dt, rl, signs }); return; }
    if (D.bein) {   // Beine eines Aussichtsturms (CN Tower, Space Needle): unten weit, oben am Schaft
      const [ax, az] = D.bein, P = b.outer, n = P.length / 2, f = (v, t, c) => c + (v - c) * (1 - 0.72 * Math.pow(t, 0.62)), K = far ? 2 : 6, Q = (i, t) => [f(P[i * 2], t, ax), y0 + (yt - y0) * t, f(P[i * 2 + 1], t, az)]; mb.mat = D.plain;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1]), F = frame(P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1]); for (let k = 0; k < K; k++) { const a = k / K, c = (k + 1) / K; face(mb, [Q(i, a), Q(j, a), Q(j, c), Q(i, c)], [[0, a * (yt - y0)], [l, a * (yt - y0)], [l, c * (yt - y0)], [0, c * (yt - y0)]], D.wall, F.nx, 0, F.nz); } }
      return;
    }
    if (far) { D.gf = 0; if (!D.up && !/^(parkhaus|kontrollturm)$/.test(D.type)) D.up = /^(church|faith|garage|barn|shed)$/.test(D.type) ? 0 : M.F_HALL; }
    let bx = b.box, ring = useBox ? corners(bx).flat() : b.outer; const rr = b.round ? Math.min(bx.hl, bx.hw) : 0;
    if (b.round) { ring = []; for (let i = 0; i < 14; i++) { const a = i / 7 * Math.PI; ring.push(bx.cx + Math.cos(a) * rr, bx.cz + Math.sin(a) * rr); } }
    const n = ring.length / 2;
    // Nachbarwände: verdeckt (weglassen) oder Brandwand ohne Fenster
    const party = new Uint8Array(n), mates = far || b.round ? [] : [...plots.within(b.fx0 - 0.6, b.fz0 - 0.6, b.fx1 + 0.6, b.fz1 + 0.6)].filter(o => o !== b && !o.skip && o.D && o.top > y0 + 0.3 && o.base + o.minH < yt - 0.3 && o.fx0 < b.fx1 + 0.6 && o.fx1 > b.fx0 - 0.6 && o.fz0 < b.fz1 + 0.6 && o.fz1 > b.fz0 - 0.6);
    const hidden = (rg, m) => { if (!mates.length) return null; const r = []; for (let i = 0; i < m; i++) { const j = (i + 1) % m, l = Math.hypot(rg[j * 2] - rg[i * 2], rg[j * 2 + 1] - rg[i * 2 + 1]); r.push(l < 0.02 ? null : hides(b, mates, rg[i * 2], rg[i * 2 + 1], rg[j * 2], rg[j * 2 + 1], l, y0, yt)); } return r; };
    let cover = hidden(ring, n); if (cover) for (let i = 0; i < n; i++) if (cover[i]) party[i] = cover[i].party;
    // Steht an dieser Kante bis zur Höhe y1 die Wand eines Nachbarn? 2: überall (das Dach braucht dort keinen Giebel), 1: teilweise (Giebel etwas zurücksetzen)
    const behind = (x0, z0, x1, z1, y1) => {
      const l = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / l * 0.12, nz = -(x1 - x0) / l * 0.12, N = l > 0.05 ? mates.filter(o => o.top >= y1 - 0.05 && low(o) < yt + 0.05) : []; if (!N.length) return 0; const m = Math.max(2, Math.ceil(l / 1.2)); let c = 0;
      for (let k = 0; k < m; k++) { const t = (k + 0.5) / m, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (N.some(o => inFoot(o, x + nx, z + nz) || inFoot(o, x - nx, z - nz))) c++; } return c === m ? 2 : c ? 1 : 0;
    };
    // Rechteck um 90° drehen: der First läuft quer, alle Wandnummern rücken um eins weiter
    const swing = () => { bx = turn(bx); ring = corners(bx).flat(); const p = [party[1], party[2], party[3], party[0]]; for (let q = 0; q < 4; q++) party[q] = p[q]; if (cover) cover = [cover[1], cover[2], cover[3], cover[0]]; };
    // Schauseite: Wand, die am ehesten zur nächsten Straße zeigt
    const show = () => {
      let best = -Infinity, front = -1; const r = D.road;
      for (let i = 0; i < n; i++) {
        if (party[i]) continue;
        const j = (i + 1) % n, dx = ring[j * 2] - ring[i * 2], dz = ring[j * 2 + 1] - ring[i * 2 + 1], l = Math.hypot(dx, dz); if (l < 2.6 && !b.round) continue;
        let s = Math.min(l, 14) * 0.03;
        if (r) { const mx = (ring[i * 2] + ring[j * 2]) / 2, mz = (ring[i * 2 + 1] + ring[j * 2 + 1]) / 2, ex = r.x - mx, ez = r.z - mz, e = Math.hypot(ex, ez) || 1; s += (dz / l * ex - dx / l * ez) / e - e * 0.01; }
        if (s > best) { best = s; front = i; }
      }
      return front;
    };
    // Firstrichtung: Brandwände sind immer die Giebelseiten (Reihenhäuser); Schaugiebel stehen zur Straße
    let front = show(); const gabled = useBox && (roof === 'gable' || roof === 'halfhip');
    if (gabled && SCHAU.has(D.K)) { if (front >= 0 && !(front & 1) && bx.hl < 9) { swing(); front = show(); } }
    else if (gabled && (party[0] || party[2]) && !(party[1] || party[3]) && bx.hl < 11 && !D.x.has('stufe') && !D.x.has('volute')) { swing(); front = show(); }
    b.front = front; b.ring = ring;

    // Rahmen je Wand (a läuft von außen gesehen von links nach rechts) und der freie Platz davor
    const frames = [], F = (i) => frames[i] || (frames[i] = frame(ring[i * 2], ring[i * 2 + 1], ring[(i + 1) % n * 2], ring[(i + 1) % n * 2 + 1])), rooms = [];
    const blocked = (x, z, foot) => { for (const o of plots.all(x, z)) if (o !== b && !o.skip && o.minH < 6) return true; return lane(x, z, 0.3, foot); };
    const room = (e, max, foot = false) => {
      const k = e * 2 + (foot ? 1 : 0), c = rooms[k]; if (c && (c[1] || c[0] >= max)) return Math.min(c[0], max);
      const f = F(e), A = f.l < 4 ? [0.25, 0.75] : f.l < 9 ? [0.12, 0.5, 0.88] : [0.06, 0.35, 0.65, 0.94]; let d = c ? c[0] : 0, hit = false;
      while (d < max - 1e-6) { const t = Math.min(max, d + 0.4); for (const q of A) { const p = f.at(f.l * q, t, 0); if (blocked(p[0], p[2], foot)) { hit = true; break; } } if (hit) break; d = t; }
      rooms[k] = [d, hit]; return d;
    };
    const inside = (x, z, r) => { for (const [i, j] of [[r, r], [-r, r], [r, -r], [-r, -r]]) if (!inRing(b.outer, x + i, z + j) || b.holes.some(q => inRing(q, x + i, z + j))) return false; return true; };
    const free = (x, z, r) => { if (lane(x, z, r)) return false; for (const [i, j] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) for (const o of plots.all(x + i, z + j)) if (o !== b && !o.skip) return false; return true; };
    let lift = far ? 0 : D.lift; if (lift > 0 && lift < 1.5 && (front < 0 || room(front, 1.6, true) < 1)) lift = 0;   // kein Platz für die Vortreppe
    const yg = y0 + lift, stilt = lift > 1.5, gate = gates.get(b);
    const H = { b, D, S, K, R, h, n, ring, front, party, F, l: (i) => F(i).l, map: [], y0, yg, yt, ground: b.nass ? y0 : b.low0, gh: 0, hr: 0, hipped: false, eave: 0, flat: null, mb, dt, rl, hAt: b.nass ? () => y0 : hAt, o: bx, kind: roof, detail, far, rich, doors: [], balk: 0, pipe: false, behind, room, inside, free, lane, onLane: (x, z) => lane(x, z, 0.3) };

    const uOff = Math.floor(h(71) * 40), vOff = 1 + Math.floor(h(72) * 40), dark = mul(D.plainC, 0.93), home = D.type === 'house' || D.type === 'block';
    const strip = far ? 0 : D.par || D.knee || 0, knee = strip && !D.par, LU = M_LAYER[D.up], LG = M_LAYER[D.gf];
    const GA = !D.gf ? 0 : LG === M.G_HOME || LG === M.G_BRICK || LG === M.G_STONE || LG === M.G_LEHM || LG === M.G_LATTICE ? 1 : LG === M.G_DOOR ? 2 : LG === M.G_ARCH ? 3 : LG === M.G_ROLL ? 4 : LG === M.G_SHOP ? 5 : LG === M.G_OFFICE ? 6 : 7;
    { const total = yt - strip - yg; let g = D.gf ? D.gh || D.sh : 0; if (g && total - g < 1.5) g = GA === 7 ? Math.min(total, g) : total; H.gh = g; }
    const gh = H.gh;
    // Wandstück von a0 bis a1 mit Aussparungen (Durchfahrten, verdeckte Abschnitte)
    const put = (f, op, a0, a1, ya, yb, uL, uR, v0, v1, mat, c, d = 0) => {
      if (a1 - a0 < 0.02 || yb - ya < 0.02) return; mb.mat = mat;
      const part = (s, e, lo, hi) => { if (e - s < 0.03 || hi - lo < 0.03) return; const p = f.at(s, d, 0), q = f.at(e, d, 0), fs = (s - a0) / (a1 - a0), fe = (e - a0) / (a1 - a0); wall(mb, q[0], q[2], p[0], p[2], f.nx, f.nz, lo, hi, uL + (uR - uL) * fs, uL + (uR - uL) * fe, v0 + (v1 - v0) * (lo - ya) / (yb - ya), v0 + (v1 - v0) * (hi - ya) / (yb - ya), c); };
      if (!op) { const p = f.at(a0, d, 0), q = f.at(a1, d, 0); wall(mb, q[0], q[2], p[0], p[2], f.nx, f.nz, ya, yb, uL, uR, v0, v1, c); return; }
      for (const [s, e, Q] of op) { const s1 = Math.max(s, a0), e1 = Math.min(e, a1); if (e1 - s1 < 0.03) continue; let y = ya; for (const [lo, hi] of Q) { if (lo > y) part(s1, e1, y, Math.min(yb, lo)); y = Math.max(y, hi); } if (y < yb) part(s1, e1, y, yb); }
    };
    // Haustüren: Fensterachse der Tür (mehrere an langen Häusern)
    const ser = S.row ? hash32(S.g, 91, 76) : h(76), mid = D.crossMid || D.x.has('ver') || D.x.has('porch');
    const bays = (nb, per) => { if (nb <= per + 1) return [mid ? (nb - 1) >> 1 : S.row ? (ser < 0.5 ? 0 : nb - 1) : Math.min(nb - 1, Math.floor(ser * nb))]; const r = []; for (let q = per >> 1; q < nb; q += per) r.push(q); return r; };
    const door = (f, nb, q, w) => H.doors.push([(q + 0.5) * f.l / nb, w]);
    // Erdgeschoss einer Wand: Stücke [Achse von, bis, Variante, Spaltenversatz] oder null (die Fassade läuft bis zum Boden)
    const groundOf = (i, f, nb, a0, isFront, shopSide, back) => {
      const r = (k) => hash32(S.a + i * 5, S.b, k);
      if (GA === 1) {
        if (!isFront) return [[0, nb, D.type === 'house' && back && r(77) < 0.5 ? 2 : 3, Math.floor(r(78) * 4)]];
        const P = []; let p = 0; for (const q of bays(nb, 6)) { const v = r(170 + q) < 0.5 ? 0 : 1, s = nb <= 4 ? 0 : Math.max(p, q - 1), e = nb <= 4 ? nb : Math.min(nb, q + 2); if (s > p) P.push([p, s, 3, a0]); P.push([s, e, v, mod4((v ? 2 : 1) - q)]); door(f, nb, q, 1.25); p = e; }
        if (p < nb) P.push([p, nb, 3, a0]); return P;
      }
      if (GA === 2) {
        if (!isFront) return [[0, nb, back ? 2 : 3, back ? 0 : Math.floor(r(78) * 4)]];
        if (nb <= 2) { const q = bays(nb, 3)[0]; door(f, nb, q, 1.25); return [[0, nb, q ? 1 : 0, 0]]; }
        const P = []; let p = 0; for (const q of bays(nb, D.type === 'house' ? 9 : D.K === 'newyork' ? 7 : 3)) { if (q > p) P.push([p, q, 2, 0]); P.push([q, q + 1, 0, mod4(-q)]); door(f, nb, q, 1.25); p = q + 1; } if (p < nb) P.push([p, nb, 2, 0]); return P;
      }
      if (GA === 3) {
        if (!isFront && !(D.shop && shopSide)) return null; const Q = isFront ? bays(nb, 7) : [], P = []; let p = 0;
        if (D.shop) { for (const q of Q) { const s = Math.max(p, q - 1), e = Math.min(nb, q + 2); if (s > p) P.push([p, s, 3, a0 & 2]); P.push([s, e, 0, mod4(1 - q)]); door(f, nb, q, 2); p = e; } if (p < nb) P.push([p, nb, 3, a0 & 2]); return P; }
        for (let q = 0; q < nb; q++) { const t = Q.includes(q); P.push([q, q + 1, t ? 0 : 3, mod4((t || hash32(S.a + q, S.b + i, 81) < 0.7 ? 1 : 3) - q)]); if (t) door(f, nb, q, 2); } return P;
      }
      if (GA === 4) {
        if (!isFront && !(D.shop && shopSide)) return null; if (D.shop) return [[0, nb, r(78) < 0.5 ? 0 : 1, a0]];
        const q = bays(nb, 99)[0]; door(f, nb, q, 1.2); return [[0, nb, 2, mod4(1 - q)]];
      }
      if (GA === 5) return isFront || shopSide ? [[0, nb, Math.floor(r(78) * 4), 0]] : null;
      if (GA === 6) { const v = Math.floor(hash32(S.a + i, S.b, 80) * 4); if (isFront) { const q = mod4([1, 0, 3, 2][v] - a0); if (q < nb) door(f, nb, q, 1.8); } return [[0, nb, v, a0]]; }
      const v = isFront ? D.gv[0] : D.gv[1 + Math.floor(hash32(S.a + i * 3, S.b, 79) * 3)]; return [[0, nb, v, LG === M.G_MARKET ? 0 : a0]];
    };
    const roundGround = () => GA === 1 ? 3 : GA === 2 ? 2 : GA === 3 ? (D.shop ? 3 : -1) : GA === 4 ? (D.shop ? 0 : -1) : GA === 5 ? Math.floor(h(78) * 4) : GA === 6 ? Math.floor(h(80) * 4) : D.gv[1];
    const FN = front >= 0 ? F(front) : null;
    const walls = (rg, m, pty, cov, top, outer) => {
      const chain = far ? [] : chainsOf(rg, m, pty), yk = top - strip;
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % m, x0 = rg[i * 2], z0 = rg[i * 2 + 1], x1 = rg[j * 2], z1 = rg[j * 2 + 1], l = Math.hypot(x1 - x0, z1 - z0);
        if (l < 0.02 || (pty && pty[i] === 1)) continue; const hid = cov && cov[i]; if (hid && hid.party === 1) continue;
        const f = outer ? F(i) : frame(x0, z0, x1, z1), ways = gate ? openings(gate, x0, z0, x1, z1, top) : []; let op = null;
        if (ways.length || (hid && hid.cut.length)) op = spans(hid ? [...ways, ...hid.cut] : ways, l).map(([a, e, Q]) => [l - e, l - a, Q]);
        // schmale Fuge an den Enden verdeckter Abschnitte schließen
        if (hid) for (const [s, d, r] of hid.ends) { const ex = x0 + (x1 - x0) * s / l, ez = z0 + (z1 - z0) * s / l, tx = (x1 - x0) / l * d, tz = (z1 - z0) / l * d, y = Math.max(y0 - 0.5, r), ix = ex - f.nx * WAY, iz = ez - f.nz * WAY; mb.mat = D.plain; if (d > 0) wall(mb, ex, ez, ix, iz, tx, tz, y, top, 0, WAY, 0, top - y, dark); else wall(mb, ix, iz, ex, ez, tx, tz, y, top, 0, WAY, 0, top - y, dark); }
        const isFront = outer && i === front, C = chain[i], ya = far && !b.minH ? b.low0 - 1.5 : yg;
        // Sockel bis unter das Gelände, 2 cm vor der Wand (in derselben Ebene flimmerten beide)
        if (!b.minH && !far && !stilt) { const y = yg + (D.gf || !D.up || lift || strip === 0.9 ? 0.02 : 0.22), mauer = b.base - b.low0 > 1.8, zk = D.plain === M.BRICK, stone = zk || lift > 0.3 || b.base - b.low0 > 0.5; put(f, op, 0, l, b.low0 - (b.nass ? 0.12 : 1.5), y, 0, l, 0, y - b.low0 + 1.5, mauer && !zk ? M.RUBBLE : stone ? D.plain : M.CONCRETE, mauer && !zk ? MAUER : stone ? mul(D.plainC, zk ? 0.8 : 0.86) : PLINTH, 0.02); }
        if (b.platte && !b.nass && !far) put(f, op, 0, l, y0 - 0.95, y0 + 0.04, 0, l, 0, 1, M.RUBBLE, MAUER, 0.05);   // die Brücke trägt das Haus
        const wand = pty && pty[i] === 2 && !(hid && hid.frei > (b.H - b.minH > 30 ? 4 : 8)), blind = wand || (l < 1.7 && !C && !b.round);
        if (blind || (!D.gf && !D.up)) {
          put(f, op, 0, l, ya, top, 0, l, 0, top - ya, D.plain, wand ? dark : D.plainC); if (blind || far) continue;
          if (isFront && (D.door || D.gate) && !op) gateOn(f, l); else if (D.type === 'barn' && l > 6 && top - ya > 3.2 && h(174) < 0.8) { const k = Math.min(9, Math.floor(l / 3.4)); for (let q = 0; q < k; q++) window1(mb, f, (q + 0.5) * l / k, yg + 1.35, 0.025, M.F_HOUSE, WHITE, 1, 0.72); }
          else if (isFront && D.type === 'garage' && l > 2.4 && top - ya > 2.2) {   // Nebengebäude: Tür und kleines Fenster
            const a = l * (h(177) < 0.5 ? 0.3 : 0.7); panel(mb, f, a - 0.5, a + 0.5, yg, yg + Math.min(2.05, top - yg - 0.15), 0.03, M.G_HOME, DOOR, D.wall); H.doors.push([a, 1]); if (l > 3.6) window1(mb, f, l - a, yg + 1, 0.03, M.F_HOUSE, D.wall, 1, 0.9);
          } else if (isFront && D.type === 'shed' && l > 1.7) panel(mb, f, l / 2 - 0.42, l / 2 + 0.42, yg, yg + Math.min(1.85, top - yg - 0.15), 0.03, D.plain, [0, 0, 0.84, 1.85], mul(D.plainC, 0.72));
          else if (isFront && b.round) { panel(mb, f, l / 2 - 0.5, l / 2 + 0.5, yg, yg + 1.75, 0.03, M.G_HOME, DOOR, D.wall); H.doors.push([l / 2, 1]); }
          continue;
        }
        const nb = Math.max(1, Math.round((C ? C.total : l) / D.ax)), qa = C ? C.pos / C.total * nb : 0, qb = C ? (C.pos + l) / C.total * nb : nb;   // Fensterachsen dieser Wand
        let a0 = C ? Math.floor(h(73) * 4) : Math.floor(hash32(S.a + i * 17, S.b, 73) * 4); if (LU === M.F_BALCONY) a0 = nb >= 3 ? 0 : 3;
        const uL = uOff + (a0 + qa) / 4, uR = uOff + (a0 + qb) / 4; let yb = ya;
        if (gh) {
          const shopSide = D.road && l > 7 && !isFront && facesRoad(D.road, x0, z0, x1, z1, f.nx, f.nz) && plots.at((x0 + x1) / 2 + f.nx * 3, (z0 + z1) / 2 + f.nz * 3, b) === null, back = !!FN && outer && f.nx * FN.nx + f.nz * FN.nz < -0.7;
          const v = C ? roundGround() : 0, P = C ? (v < 0 ? null : [[qa, qb, v, GA === 5 ? 0 : a0]]) : groundOf(i, f, nb, a0, isFront, shopSide, back);
          if (P) for (const [q0, q1, w, ga] of P) put(f, op, l * (q0 - qa) / (qb - qa), l * (q1 - qa) / (qb - qa), ya, yg + gh, uOff + (ga + q0) / 4, uOff + (ga + q1) / 4, w / 4 + 0.001, (w + 1) / 4 - 0.001, D.gf, D.wall);
          else if (D.up) put(f, op, 0, l, ya, yg + gh, uL, uR, vOff - 0.25, vOff, D.up, D.wall);
          else put(f, op, 0, l, ya, yg + gh, 0, l, 0, gh, D.plain, D.plainC);
          yb = yg + gh;
          if (det && D.shop && isFront && !C && GA > 2 && GA < 6 && (K.heiss || R.med || h(175) < 0.35)) for (let q = 0; q + 2 <= nb; q += 2) if (hash32(S.a + q, S.b, 176) < 0.4 * rich) awning(H, f, q * l / nb + 0.25, (q + 2) * l / nb - 0.25, yg + gh * 0.74);
        }
        const hi = yk - yb; let upN = 0, rowH = D.sh;
        if (hi > 0.05) {
          if (D.band) put(f, op, 0, l, yb, yk, 0, l, 0, hi, M.PLAIN, D.band);
          else if (!D.up) put(f, op, 0, l, yb, yk, 0, l, 0, hi, D.plain, D.plainC);
          else if (LU === M.F_HALL) put(f, op, 0, l, yb, yk, uL, uR, gh ? 0.14 : 0, 0.999, D.up, D.wall);
          else { upN = Math.max(1, Math.round(hi / D.sh)); rowH = hi / upN; put(f, op, 0, l, yb, yk, uL, uR, vOff, vOff + upN / 4, D.up, D.wall); }
        }
        if (strip > 0.02) { if (knee && D.up && LU !== M.F_HALL) put(f, op, 0, l, yk, top, uL, uR, vOff + upN / 4, vOff + (upN + strip / rowH) / 4, D.up, D.wall); else put(f, op, 0, l, yk, top, 0, l, 0, strip, D.band ? M.PLAIN : D.plain, D.band || D.plainC); }
        if (outer) H.map[i] = { uL, uR, vT: vOff + (upN + (knee ? strip / rowH : 0)) / 4, rowH, nb, upN, yb, multi: !!C };
        // Häuser ohne eigenes Erdgeschossbild: Haustür zwischen zwei Fenstern
        if (isFront && !far && (!b.minH || b.nass) && home && (!D.gf || C) && l > 1.6) {
          const k = Math.max(1, Math.min(nb - 1, Math.round(nb / 2 + (mid ? 0 : (ser - 0.5) * (nb - 2))))), a = nb > 1 && !C ? k * l / nb : l / 2;
          if (!op || !op.some(([s, e, Q]) => Q.length && a > s - 0.7 && a < e + 0.7)) { panel(mb, f, a - 0.6, a + 0.6, yg, yg + Math.min(2.16, yt - yg - 0.25), 0.025, M.G_HOME, DOOR, D.wall); H.doors.push([a, 1.25]); }
        }
      }
    };
    // Garagen- oder Scheunentor: Ausschnitt der Hallenfassade, an Holzscheunen Brettertüren mit Kreuz
    const gateOn = (f, l) => {
      const w = Math.min(l - 0.5, D.gate ? 4.2 : l > 5 ? 4.8 : 2.6), hh = Math.min(yt - yg - 0.15, D.gate ? 3.4 : 2.25), a = l / 2;
      if (D.weiss) { panel(mb, f, a - w / 2, a + w / 2, yg, yg + hh, 0.03, M.WOOD, [0, 0, w, hh], mul(D.plainC, 0.9)); if (det) { rl.mat = RAIL.KREUZ; face(rl, [f.at(a - w / 2, 0.05, yg), f.at(a + w / 2, 0.05, yg), f.at(a + w / 2, 0.05, yg + hh), f.at(a - w / 2, 0.05, yg + hh)], [[0, 0], [2, 0], [2, 1], [0, 1]], WHITE, f.nx, 0, f.nz); } }
      else panel(mb, f, a - w / 2, a + w / 2, yg, yg + hh, 0.04, M.G_HALL, [0.105, 0.5, 0.425, 0.72], [0.86, 0.86, 0.84]);
      H.doors.push([a, w]);
    };
    if (!D.ersatz || far) walls(ring, n, party, cover, yt, true);
    if (H.doors.length && FN) b.doorF = 1 - H.doors[0][0] / FN.l;
    if (!far && !b.nass && FN) {
      const m = marks && marks.get(b.i), laden = !!(m && (m.kind === 'market' || m.kind === 'kiosk')) || !!D.shop;
      if (H.doors.length || laden) { const p = FN.at(H.doors.length ? H.doors[0][0] : FN.l / 2, 0.35, yg); tueren.push(p[0], p[1], p[2], FN.nx, FN.nz, laden ? 1 : 0); }
    }
    const rc = mul(D.roofCol, 0.93 + h(81) * 0.12), flatC = pick(PAL.flat, h(82)), mans = D.roof === 'mansard' && (roof === 'mansard' || roof === 'skirt');
    const skirt = roof === 'skirt' ? skirtRoof() : null, hy = skirt ? skirt.h : 0;
    for (const hr of b.holes) walls(hr, hr.length / 2, null, hidden(hr, hr.length / 2), yt + hy, false);
    if (gate) for (const g of gate) gateway(mb, b, g, yt, gate, ring, (x, z) => inFoot(b, x, z));
    // Bauteil über dem Boden (Obergeschoss, Vordach, Steg): von unten sieht man seine Unterseite, wo es nicht ganz auf einem anderen Haus steht
    if (b.nass && b.platte && !far) unterbau({ b, mb, dt, rl, ring, hAt, detail: det, front, doors: H.doors, frei: (f) => { const p = f.at(f.l / 2, 0.8, 0); return plots.at(p[0], p[2], b) === null; } });
    else if (b.minH > 0.5 && !far) {
      const on = [...plots.within(b.fx0, b.fz0, b.fx1, b.fz1)].filter(o => o !== b && !o.skip && o.D && o.top > y0 - 0.3 && o.base + o.minH < y0 - 0.3), held = (x, z) => on.some(o => inFoot(o, x, z)); let open = !on.length || !held(b.cx, b.cz);
      for (let i = 0; i < n && !open; i++) { const j = (i + 1) % n, x0 = ring[i * 2], z0 = ring[i * 2 + 1], x1 = ring[j * 2], z1 = ring[j * 2 + 1], l = Math.hypot(x1 - x0, z1 - z0); if (l < 0.3) continue; const m = Math.ceil(l / 1.5); for (let q = 0; q < m && !open; q++) { const t = (q + 0.5) / m; open = !held(x0 + (x1 - x0) * t - (z1 - z0) / l * 0.6, z0 + (z1 - z0) * t + (x1 - x0) / l * 0.6); } }
      if (b.platte) lid(mb, ring, useBox ? null : b.holes, y0 - 0.95, M.RUBBLE, MAUER, true); else if (open) lid(mb, ring, useBox ? null : b.holes, y0, M.PLAIN, mul(D.wall, 0.86), true);
    }
    if (stilt) lid(mb, ring, useBox ? null : b.holes, yg, M.WOOD, [0.5, 0.42, 0.34], true);

    // ---- Dach
    if (b.round) coneRoof(mb, dt, bx, rr, yt, D, rc, det);
    else if (roof === 'kegel') trulli(mb, dt, bx, yt, D, rc, det);
    else if (useBox) { H.o = bx; const r = boxRoof(H); H.hr = r.hr; H.tan = r.tan; H.hipped = roof === 'hip' || roof === 'irimoya'; H.eave = -D.eo * r.tan; }
    else if (skirt) { roofFaces(skirt); lid(mb, skirt.top.flat(), b.holes, yt + skirt.h, M.FLATROOF, flatC); H.hr = skirt.h; }
    else if (roof === 'hip' || roof === 'mansard') {
      const wt = slopes(), eo = mans ? 0 : Math.min(D.eo, 0.6), r = hipRoof(ring, wt, mans ? [[0, 0], [1.25, 2.6], [7, 4.3]] : [[0, 0], [11, 11 * Math.min(D.pitch, D.cult ? 1.1 : 0.85)]], far ? 0 : eo);
      if (!r) lid(mb, ring, b.holes, yt, M.FLATROOF, rc);
      else {
        roofFaces(r); H.hr = r.h; if (r.top) lid(mb, r.top.flat(), null, yt + r.h, r.t > 4 || D.roofLay === M.SEAM ? M.FLATROOF : D.roofLay, r.t > 4 ? flatC : rc);
        if (det) { eaves(r); if (r.h > 2.2 && b.area > 90 && D.ch > 0.3) chimneys(r.top || [[b.cx, b.cz]], yt + r.h); }
      }
    } else if (!D.ersatz || far) {
      const yr = yt - D.par, green = !far && R.eu && !R.med && D.type !== 'part' && h(83) < 0.06; H.flat = yr;
      lid(mb, ring, b.holes, yr, green ? M.GRASS : M.FLATROOF, green ? [0.55, 0.57, 0.37] : rc);
      if (det) {   // Brüstung: Innenseite und Abdeckung
        if (D.par) for (const rg of [ring, ...b.holes]) { const m = rg.length / 2, T = 0.24; for (let i = 0; i < m; i++) { const j = (i + 1) % m, x0 = rg[i * 2], z0 = rg[i * 2 + 1], x1 = rg[j * 2], z1 = rg[j * 2 + 1], l = Math.hypot(x1 - x0, z1 - z0); if (l < 0.6 || (rg === ring && party[i] && behind(x0, z0, x1, z1, yt) === 2)) continue; const f = frame(x0, z0, x1, z1), p = f.at(0, -T, 0), q = f.at(l, -T, 0); dt.mat = D.plain; wall(dt, p[0], p[2], q[0], q[2], -f.nx, -f.nz, yr, yt, 0, l, 0, D.par, dark); dt.mat = home ? M.CONCRETE : M.METAL; face(dt, [f.at(0, 0, yt), f.at(l, 0, yt), f.at(l, -T, yt), f.at(0, -T, yt)], [[0, 0], [l, 0], [l, T], [0, T]], home ? mul(D.plainC, 1.02) : GUTTER, 0, 1, 0); } }
        if (b.area > 240 && !b.minH && !b.flat && !D.cult) units(b, D, yr, h);
      }
    }
    if (D.cap) { kappe(mb, b, ring, yt, D, far); H.hr = D.cap.h; }
    if (det && (mans || (D.alt && (roof === 'flat' || roof === 'skirt')))) cornices();
    if (det && mans && D.type === 'block') dormers();
    if (D.cult && !far) buildFaith({ ...H, o: bx || obb(b.outer) });
    if (det) {
      if (D.bal && balk > 0 && h(139) < D.bal[1]) H.balk = Math.min(balk, D.type === 'tower' ? 48 : 24);
      H.pipe = n === 4 && useBox && home && front >= 0 && D.roofLay !== M.THATCH && h(143) < 0.55 * rich; const r0 = rl.count; dress(H); balk -= (rl.count - r0) / 12;
    }
    if (D.type === 'part' && !far && marks && marks.spire && marks.spire(b)) box(dt, b.cx, b.cz, 1, 0, 0.2, 0.2, yt, yt + 4, M.METAL, [0.7, 0.6, 0.3]);
    if (D.mark && D.mark.name && FN) { const p = FN.at(FN.l / 2, 0.12, 0); signs.push({ x: p[0], y: y0 + Math.min(D.W - 0.55, (D.gh || 3) + 0.55), z: p[2], nx: FN.nx, nz: FN.nz, t: D.mark.name, bg: D.mark.bg || '#e9e7e1', fg: D.mark.fg || '#2b2b2b', w: Math.min(FN.l * 0.7, 9, D.mark.name.length * 0.62 + 1), h: 0.95, k: 'T' }); }

    // Welche Kanten eines freien Grundrisses als Dachfläche ansteigen: nicht die Brandwände, bei Satteldachhäusern auch nicht die kurzen Giebelseiten
    function slopes() {
      const wt = Array.from(party, q => q ? 0 : 1); if (wt.every(q => !q)) return wt.fill(1); if (mans || D.roof === 'hip' || D.roof === 'irimoya') return wt;
      const E = []; for (let i = 0; i < n; i++) { const f = F(i); E.push(f); }
      const bend = (i, j) => E[i].tx * E[j].tz - E[i].tz * E[j].tx;   // > 0: Ecke nach außen
      for (let i = 0; i < n; i++) { const p = (i + n - 1) % n, q = (i + 1) % n; if (wt[i] && E[i].l < 12 && E[i].l > 2.4 && E[i].l < E[p].l && E[i].l < E[q].l && bend(p, i) > 0.8 && bend(i, q) > 0.8 && wt[p] && wt[q]) wt[i] = 0; }
      return wt;
    }
    function roofFaces(r) {
      const seen = new Set();
      for (const g of r.faces) {
        const pty = party[g.e], bh = g.w ? 0 : pty ? behind(g.p[0][0], g.p[0][1], g.p[1][0], g.p[1][1], yt + g.p[2][2]) : 0; if (bh === 2) continue;
        const f = F(g.e), uv = g.p.map(p => { const px = p[0] - f.x, pz = p[1] - f.z, a = px * f.tx + pz * f.tz, inw = -(px * f.nx + pz * f.nz); return [a, g.w ? Math.sign(inw || 1) * Math.hypot(inw, p[2]) : p[2]]; });
        mb.mat = g.w ? D.roofLay : D.plain; face(mb, g.p.map(p => [p[0] - f.nx * bh * 0.03, yt + p[2], p[1] - f.nz * bh * 0.03]), uv, g.w ? rc : pty ? dark : D.plainC, f.nx, g.w ? 0.8 : 0, f.nz);
        if (!g.w && !pty && !far && !seen.has(g.e)) { seen.add(g.e); if (M_WIN[D.up] && D.type !== 'garage' && f.l * 0.5 * D.pitch > 2.4) window1(mb, f, f.l / 2, yt + 0.4, 0.03, D.up, D.wall); }   // Giebelfenster
      }
    }
    // Rinnen und Dachkasten am Überstand, sonst ein Gesims
    function eaves(r) {
      if (!r.eave) { cornices(); return; }
      const y = yt - r.drop, th = D.roofLay === M.THATCH ? 0.34 : 0.17, w = D.roofLay === M.THATCH;
      for (let i = 0; i < n; i++) { if (party[i] || !r.faces[0]) continue; const f = F(i), A = r.eave[i], B = r.eave[(i + 1) % n]; if (Math.hypot(B[0] - A[0], B[1] - A[1]) < 0.3 || (A[0] - ring[i * 2]) * f.nx + (A[1] - ring[i * 2 + 1]) * f.nz < 0.05) continue; const l = f.l, C0 = [ring[i * 2], ring[i * 2 + 1]], C1 = [ring[(i + 1) % n * 2], ring[(i + 1) % n * 2 + 1]];
        dt.mat = w ? D.roofLay : M.METAL; face(dt, [[A[0], y - th, A[1]], [B[0], y - th, B[1]], [B[0], y, B[1]], [A[0], y, A[1]]], [[0, 0], [l, 0], [l, th], [0, th]], w ? mul(rc, 0.72) : D.trim ? WHITE : GUTTER, f.nx, 0, f.nz);
        dt.mat = w ? D.roofLay : M.WOOD; face(dt, [[C0[0], y - th, C0[1]], [C1[0], y - th, C1[1]], [B[0], y - th, B[1]], [A[0], y - th, A[1]]], [[0, 0], [l, 0], [l, 0.5], [0, 0.5]], w ? mul(rc, 0.6) : WOODC, 0, -1, 0); }
    }
    // Hauptgesims unter dem Dachrand
    function cornices() {
      const big = roof === 'flat' && D.alt, us = D.K === 'newyork' || D.K === 'brownstone' || D.K === 'uszeile', d = big ? 0.42 : 0.3, th = big ? 0.55 : 0.3, col = us ? pick([[0.3, 0.2, 0.16], [0.24, 0.3, 0.26], [0.42, 0.38, 0.33], D.plainC], h(171)) : D.plain === M.BRICK ? [0.8, 0.77, 0.7] : mul(D.plainC, 1.05);
      for (let i = 0; i < n; i++) { if (party[i]) continue; const f = F(i); if (f.l < 1.5 || !zurStrasse(i)) continue; const p = (i + n - 1) % n, q = (i + 1) % n, out = (j) => !party[j] && F(j).l > 1.5; const eL = out(q) && F(i).tx * F(q).tz - F(i).tz * F(q).tx > 0.4 ? d : 0, eR = out(p) && F(p).tx * F(i).tz - F(p).tz * F(i).tx > 0.4 ? d : 0; if (blocked(...((v) => [v[0], v[2]])(f.at(f.l / 2, d + 0.1, 0)), false)) continue; block(dt, f, -eL, f.l + eR, 0, d, yt - th, yt + 0.02, M.PLASTER, col, { under: true, ends: rich > 0.7 || eL > 0 || eR > 0 }); }
    }
    // In dicht bebauten Städten bekommen nur die Straßenseiten Gesims und Gauben, die Hofseiten nicht
    function zurStrasse(i) { if (rich > 0.7 || i === front) return true; const f = F(i), p = f.at(f.l / 2, 1, 0); return !!(roads && roads.near(p[0], p[2], 13)); }
    // Haus um einen Hof: außen Dachschräge, innen ein flacher Streifen bis zur (höheren) Hofwand
    function skirtRoof() {
      let dm = Infinity; for (const q of b.holes) for (let i = 0; i < q.length; i += 2) for (let k = 0; k < n; k++) { const f = F(k), a = Math.max(0, Math.min(f.l, (q[i] - f.x) * f.tx + (q[i + 1] - f.z) * f.tz)); dm = Math.min(dm, Math.hypot(q[i] - f.x - f.tx * a, q[i + 1] - f.z - f.tz * a)); }
      const d = Math.min(5, dm - 0.7); if (d < 1.5) return null; const wt = Array.from(party, q => q ? 0 : 1); if (wt.every(q => !q)) return null;
      const r = hipRoof(ring, wt, D.roof === 'mansard' ? [[0, 0], [1.25, 2.6], [Math.max(1.4, d), 2.6 + (d - 1.25) * 0.3]] : [[0, 0], [d, d * Math.min(D.pitch, 1)]]); if (!r || !r.top) return null;
      const T = r.top.flat(); for (const q of b.holes) for (let i = 0; i < q.length; i += 2) if (!inRing(T, q[i], q[i + 1])) return null; return r;
    }
    function chimneys(top, y) {
      const k = 1 + Math.floor(h(91) * 2.4), brick = D.plain === M.BRICK || h(88) < 0.5, m = brick ? M.BRICK : M.PLASTER, c = brick ? D.plain === M.BRICK ? D.plainC : CHIM : mul(D.plainC, 0.92);
      for (let i = 0; i < k; i++) { const p = top[Math.floor(hash32(S.a, S.b, 92 + i) * top.length)], x = p[0] * 0.75 + b.cx * 0.25, z = p[1] * 0.75 + b.cz * 0.25; if (!inRing(b.outer, x, z)) continue; box(dt, x, z, 1, 0, 0.5, 0.35, y - 1.2, y + 1.1, m, c, M.PLAIN, [0.25, 0.25, 0.25]); }
    }
    // Gauben im steilen Teil eines Mansarddachs, über den Fensterachsen
    function dormers() {
      const W = M_WIN[D.up] ? D.up : M.F_HOUSE, [u0, v0, u1, v1, w0, h0] = M_WIN[W], k = Math.min(1.05 / w0, 1.55 / h0, 1.1), w = w0 * k / 2 + 0.08, hh = h0 * k, step = D.K === 'haussmann' ? 1 : 2, off = h(93) < 0.5 ? 0 : 1, zinc = D.plain === M.BRICK ? mul(rc, 0.9) : ZINC;
      for (let i = 0; i < n; i++) {
        const m = H.map[i]; if (party[i] || !m || m.multi) continue; const f = F(i), st = f.l / m.nb; if (f.l < 5 || !zurStrasse(i)) continue;
        for (let q = step > 1 ? off : 0; q < m.nb; q += step) {
          const a = (q + 0.5) * st; if (a < 1.9 || a > f.l - 1.9) continue; const d0 = -0.3, y1 = yt + 0.42, y2 = y1 + hh; panel(dt, f, a - w, a + w, y1, y2, d0, W, [u0, v0, u1, v1], D.wall);
          dt.mat = M.SEAM; for (const s of [-1, 1]) face(dt, [f.at(a + s * w, d0, y1), f.at(a + s * w, d0, y2), f.at(a + s * w, -1.02, y2)], [[0, 0], [0, hh], [0.8, hh]], zinc, f.tx * s, 0, f.tz * s);
          face(dt, [f.at(a - w - 0.14, d0 + 0.14, y2), f.at(a + w + 0.14, d0 + 0.14, y2), f.at(a + w + 0.14, -1.15, y2 + 0.16), f.at(a - w - 0.14, -1.15, y2 + 0.16)], [[0, 0], [1.6, 0], [1.6, 1.2], [0, 1.2]], zinc, 0, 1, 0);
          if (rich > 0.6) panel(dt, f, a - w - 0.14, a + w + 0.14, y2 - 0.12, y2 + 0.01, d0 + 0.14, M.PLASTER, [0, 0, 1.6, 0.13], WHITE);
        }
      }
    }
  };
  for (const b of L) if (b.own && !b.skip) { count++; tolerant('Haus', () => erect(b)); }

  // Weltbekannte Bauwerke: Eiffelturm, Quadriga, Zifferblätter …
  if (marks && marks.welt) for (const w of marks.welt) if (w.own) tolerant('Wahrzeichen', () => wahrzeichen(w, { mb, dt, hAt, far, wand: (pts, lo, hi) => { collOff.push(coll.length / 2); coll.push(...pts); collH.push(lo, hi); } }));

  // 5. Dächer über Straßen
  if (!far) for (const b of roofs) {
    let y = hAt(b.cx, b.cz); const lane = (x, z, m) => { let hit = false; if (wide) wide.each(x, z, (e, i, u, d, h) => { if (e.brunnel !== 'bridge' && d < e.prof.width / 2 + m) { hit = true; y = Math.max(y, h); } }); return hit; };
    for (let x = b.x0 + 1; x < b.x1; x += 4) for (let z = b.z0 + 1; z < b.z1; z += 4) if (inRing(b.outer, x, z)) lane(x, z, 0);
    const y0 = y + 4.7; streetRoof(mb, b, y0, (x, z) => !lane(x, z, 0.8), hAt, (pts, lo, hi) => { collOff.push(coll.length / 2); coll.push(...pts); collH.push(lo, hi); }); count++;
  }

  function facesRoad(r, x0, z0, x1, z1, nx, nz) { const ex = r.x - (x0 + x1) / 2, ez = r.z - (z0 + z1) / 2, e = Math.hypot(ex, ez) || 1; return (nx * ex + nz * ez) / e > 0.55 && e < 40; }
  // Technik auf Flachdächern: Aufzug, Lüftung, Lichtkuppeln
  function units(b, D, y, h) {
    const o = b.box || { ux: 1, uz: 0, hl: Math.sqrt(b.area) / 2, hw: Math.sqrt(b.area) / 2, cx: b.cx, cz: b.cz };
    const inside = (x, z, r) => { for (const [i, j] of [[r, r], [-r, r], [r, -r], [-r, -r]]) if (!inRing(b.outer, x + i, z + j) || b.holes.some(q => inRing(q, x + i, z + j))) return false; return true; };
    const k = Math.min(5, 1 + Math.floor(b.area / 420));
    for (let i = 0; i < k; i++) {
      const a = (hash32(b.S.a, b.S.b, 94 + i * 3) - 0.5) * 1.5 * o.hl, w = (hash32(b.S.a, b.S.b, 95 + i * 3) - 0.5) * 1.4 * o.hw, x = o.cx + o.ux * a - o.uz * w, z = o.cz + o.uz * a + o.ux * w, q = hash32(b.S.a, b.S.b, 96 + i * 3);
      if (!inside(x, z, 3.4)) continue;
      if (D.type === 'hall' || D.type === 'market' || q > 0.6) box(dt, x, z, o.ux, o.uz, 1.1 + q, 0.8, y, y + 1.1, M.METAL, [0.78, 0.8, 0.81]);
      else box(dt, x, z, o.ux, o.uz, 1.6 + q * 2, 1.7, y, y + 2.7, M.PLAIN, D.wall.map(c => c * 0.92), M.FLATROOF, [0.55, 0.54, 0.52]);
    }
    if (D.type === 'hall' && D.roof === 'flat') for (let a = -o.hl + 5; a < o.hl - 4; a += 9) for (const w of o.hw > 9 ? [-o.hw * 0.5, o.hw * 0.5] : [0]) { const x = o.cx + o.ux * a - o.uz * w, z = o.cz + o.uz * a + o.ux * w; if (inside(x, z, 1.6) && (a + o.hl) < 160) box(dt, x, z, o.ux, o.uz, 1.1, 0.6, y, y + 0.4, M.PLAIN, [0.8, 0.84, 0.87]); }
  }

  return {
    mb, dt, rl, count, signs, tueren, coll: { pts: coll, off: collOff, h: collH },   // Puffer: places.js und yards.js ergänzen sie noch
  };
}
