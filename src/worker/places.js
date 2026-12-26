// Orte mit eigener Gestaltung: Tankstellen, Parkplätze, Raststätten, Supermärkte und Busbahnhöfe – aus den Punkten,
// Parkgassen und Häusern der Karte. planPlaces (vor den Häusern) legt fest, welches Haus was ist; buildPlaces baut den Rest.
import { M } from '../shared/surf.js';
import { hash32 } from '../shared/geo.js';
import { KERB } from '../shared/roadclasses.js';
import { classifyRings } from './mvt.js';
import { RectGrid, inPoly } from './plots.js';
import { weltMarken } from './wahrzeichen.js';
import { fremd } from './faith.js';
import { levelsOf, STOFF } from './design.js';
import { within } from './drape.js';
import { box, wall, obb } from './buildings.js';
import { trimmedAxis } from './junctions.js';
import { MARK_COLORS } from './roadlayout.js';
import { hexToRgb } from './meshbuf.js';
import { railKind } from './tiles.js';

const H = (h) => hexToRgb(h);
// Hausfarben nach Namen (nur Farben und Schriftzug, keine Logos): Grund, Zweitfarbe, Schrift
const FUEL = [
  [/aral/i, '#0a63b0', '#f4f6f8', '#ffffff'], [/shell/i, '#f6c913', '#d42a1f', '#d42a1f'], [/esso|exxon/i, '#f3f3f1', '#d2232f', '#1d4a9b'], [/total/i, '#f4f4f4', '#e2382b', '#e2382b'],
  [/jet/i, '#ffd400', '#1b4f9c', '#1b4f9c'], [/omv/i, '#14386b', '#6cbf3c', '#ffffff'], [/star/i, '#d9232e', '#f4f4f4', '#ffffff'], [/hem/i, '#f2f2f0', '#1d8a4c', '#1d8a4c'], [/avia/i, '#d4202c', '#f4f4f2', '#ffffff'],
  [/^bp|\bbp\b/i, '#0c8a43', '#f5df1b', '#f5df1b'], [/agip|eni/i, '#f5cf1c', '#1c1c1c', '#1c1c1c'], [/q1/i, '#e8641e', '#2b2b2b', '#ffffff'], [/orlen/i, '#d62430', '#ffffff', '#ffffff'], [/westfalen/i, '#e2601c', '#f4f4f4', '#ffffff'], [/repsol/i, '#f28c1e', '#c62f2a', '#ffffff'], [/cepsa/i, '#d2232f', '#ffffff', '#ffffff'],
  [/texaco|caltex/i, '#1c1c1c', '#d42432', '#ffffff'], [/chevron/i, '#2a5ca8', '#d42432', '#ffffff'], [/mobil/i, '#f4f4f4', '#1e4b9a', '#1e4b9a'], [/7.?eleven/i, '#1c8a52', '#e8641e', '#ffffff'], [/circle k/i, '#d92a1c', '#f0831f', '#ffffff'], [/valero/i, '#1b7f8c', '#f2c51d', '#ffffff'], [/eneos/i, '#f08a1c', '#c4262e', '#ffffff'], [/idemitsu|apollo/i, '#d3202f', '#f4f4f4', '#ffffff'], [/petronas/i, '#0f9d8c', '#f4f4f4', '#ffffff'], [/rai?ffeisen/i, '#1f7a43', '#f2d21d', '#ffffff'], [/bft|freie/i, '#2560a8', '#f4f4f4', '#ffffff'], [/sprint/i, '#1f58a6', '#e84a24', '#ffffff'], [/conoco|sunoco|phillips/i, '#c8232c', '#f4c81d', '#ffffff'], [/okq8|preem|q8/i, '#1d4f9b', '#f3d21a', '#ffffff'],
];
const MARKET = [
  [/rewe/i, '#c8202f', '#ffffff'], [/edeka/i, '#f7d317', '#1b4a9c'], [/aldi/i, '#1f3f86', '#ffffff'], [/lidl/i, '#1a56a6', '#fbe122'], [/penny/i, '#c6202c', '#ffffff'], [/netto/i, '#fbdc1c', '#c8202c'], [/kaufland/i, '#e11f26', '#ffffff'], [/famila|combi/i, '#d8202c', '#ffffff'], [/norma/i, '#d9202a', '#ffffff'], [/tegut/i, '#e2601e', '#ffffff'], [/globus/i, '#1f8a46', '#ffffff'], [/real/i, '#1d4e9e', '#ffffff'], [/denn|bio|alnatura/i, '#4e8f3a', '#ffffff'], [/nahkauf|markant|sky|coop/i, '#d9552a', '#ffffff'], [/tesco/i, '#1c4f9f', '#ffffff'], [/sainsbury/i, '#e2741e', '#ffffff'], [/carrefour/i, '#1b57a3', '#ffffff'], [/monoprix|auchan|leclerc|intermarch/i, '#d3202e', '#ffffff'], [/spar/i, '#17803f', '#ffffff'], [/billa/i, '#f5d51a', '#d2202c'], [/migros/i, '#ec6a1f', '#ffffff'], [/walmart/i, '#1f64b5', '#fbc52c'], [/kroger|h-?e-?b|target|safeway/i, '#c9202c', '#ffffff'], [/whole foods|trader/i, '#1f6b45', '#ffffff'], [/life|seiyu|maruetsu|summit/i, '#2b8a4d', '#ffffff'], [/family ?mart|lawson|ministop/i, '#1b8ac2', '#ffffff'],
];
const brand = (tab, name, seed, def) => { for (const r of tab) if (r[0].test(name)) return r; const q = def[Math.floor(hash32(seed, 3, 81) * def.length)]; return [null, ...q]; };
const FUEL_DEF = [['#2560a8', '#f4f4f4', '#ffffff'], ['#1f7a43', '#f4f4f4', '#ffffff'], ['#c8202c', '#f4f4f4', '#ffffff'], ['#e8641e', '#f4f4f4', '#ffffff']];
const MARKET_DEF = [['#4e6f3a', '#ffffff'], ['#8a3a2c', '#ffffff'], ['#2f5f8f', '#ffffff'], ['#b5762a', '#ffffff'], ['#5b6168', '#ffffff']];

const ringDist = (o, x, z) => { let d = Infinity; for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2) { const ax = o[j], az = o[j + 1], dx = o[i] - ax, dz = o[i + 1] - az, l2 = dx * dx + dz * dz, t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0; d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return d; };

// Punkte der Karte deuten. Liefert { marks (Haus-Nr. → Art, Name, Farbe), fuel, markets, zob, parking, signs }
export function planPlaces(T, plots, R = {}, K = null) {
  const k = plots.k, S = plots.size, marks = new Map(), out = { marks, fuel: [], markets: [], zob: [], parking: [], labels: [] }, named = new Set();
  const around = (x, z, r) => plots.around(x, z, r).map(b => [inPoly(b, x, z) ? -ringDist(b.outer, x, z) : ringDist(b.outer, x, z), b]).filter(q => q[0] <= r).sort((a, b) => a[0] - b[0]);
  const low = (b) => b.H === 5 || b.H <= 10 || b.minH >= 2.5;
  // Einzeln erfasste Teile eines Gotteshauses (Türme, Seitenschiffe, Turmhelme): was ihn berührt und eine eigene Höhe hat. Wo ringsum alle
  // Häuser vermessen sind, zählen nur aufgesetzte und eingeschlossene Teile, sonst würden Nachbarhäuser zur Kirche
  const teile = (b) => {
    // Dieselbe eigens eingetragene Farbe (kein Baustoff, kein Allerweltston): gehört sicher dazu
    const f = String(b.p.colour || '').toLowerCase(), gleich = /^#[0-9a-f]{6}$/.test(f) && !STOFF[f] && !/^#(d9d0c9|d6d6d6|(.)\2{5})$/.test(f) ? (q) => String(q.p.colour || '').toLowerCase() === f : () => false;
    const near = plots.around(b.cx, b.cz, 90), L = [b], own = new Set(L), rest = near.filter(q => q !== b && !q.skip && !marks.has(q.i) && q.H !== 5 && (gleich(q) || q.minH > 0.5 || !levelsOf(q.H) || (q.area < 460 && q.H > 28) || inPoly(b, q.cx, q.cz)));
    const apart = near.filter(q => q !== b && q.minH < 0.5 && ringDist(b.outer, q.cx, q.cz) > 25), dense = apart.length > 4 && apart.filter(q => q.H !== 5 && !levelsOf(q.H)).length > apart.length * 0.4;
    const touch = (m, q) => { if (q.x0 > m.x1 + 1 || q.x1 < m.x0 - 1 || q.z0 > m.z1 + 1 || q.z1 < m.z0 - 1) return false; for (const [A, B] of [[m, q], [q, m]]) for (let i = 0; i < A.outer.length; i += 2) if (inPoly(B, A.outer[i], A.outer[i + 1]) || ringDist(B.outer, A.outer[i], A.outer[i + 1]) < 0.7) return true; return false; };
    for (let i = 0; i < L.length && L.length < 80; i++) for (const q of rest) if (!own.has(q) && touch(L[i], q) && (q.minH > 0.5 || !dense || gleich(q) || (q.area < 460 && q.H > 28) || inPoly(b, q.cx, q.cz)) && q.area < Math.max(2600, b.area * 4)) { own.add(q); L.push(q); }
    return L.slice(1);
  };
  // Freistehende Burg: alle Häuser, die an ihr hängen (Palas, Torbau, Türme), auch ohne eigene Höhe. In der Stadt bliebe das nicht bei der Burg
  const verbund = (L, x, z) => {
    const A = L.slice(), own = new Set(A), rest = plots.around(x, z, 130).filter(q => !own.has(q) && !q.skip && !marks.has(q.i) && q.area > 12), g = rest.length < 45 ? 14 : 3;
    for (let i = 0; i < A.length; i++) for (const q of rest) if (!own.has(q) && q.x0 < A[i].x1 + g && q.x1 > A[i].x0 - g && q.z0 < A[i].z1 + g && q.z1 > A[i].z0 - g) { own.add(q); A.push(q); if (A.length > L.length + 40) return L; }
    return A;
  };
  // Gemeinsame Farbe und Größe einer Baugruppe
  const gruppe = (L) => { const F = new Map(); let hoch = 0; for (const q of L) { hoch = Math.max(hoch, q.H); const c = q.p.colour; if (typeof c === 'string' && c) F.set(c, (F.get(c) || 0) + q.area + (q.H - q.minH) * 12); } let farbe = '', m = 0; for (const [c, a] of F) if (a > m) { m = a; farbe = c; } return { farbe, gross: hoch > 75 || L.some(q => q.area > 2600) }; };
  // Abstand eines Hauses von den Gleisen der Eisenbahn (nur nahe dem Punkt x, z)
  const track = (b, x, z) => {
    let d = Infinity;
    for (const r of T.rails) {
      if (r.brunnel === 'tunnel' || railKind(r.props) > 1) continue;
      for (const p of r.parts) for (let i = 0; i + 3 < p.length; i += 2) {
        const ax = p[i] * k, az = p[i + 1] * k, dx = p[i + 2] * k - ax, dz = p[i + 3] * k - az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)); if (Math.hypot(ax + dx * t - x, az + dz * t - z) > 130) continue;
        const n = Math.max(1, Math.ceil(Math.sqrt(l2) / 8)); for (let q = 0; q <= n; q++) { const X = ax + dx * q / n, Z = az + dz * q / n; if (Math.hypot(X - x, Z - z) < 150) d = Math.min(d, ringDist(b.outer, X, Z)); }
      }
    }
    return d;
  };
  weltMarken(plots, marks);
  for (const p of T.pois) {
    const x = p.u * k, z = p.v * k, own = x >= 0 && z >= 0 && x < S && z < S, seed = Math.round(x) * 7 + Math.round(z);
    if (p.cls === 'fuel' && p.sub === 'fuel') {
      const nb = around(x, z, 34), host = nb.length && nb[0][0] < 0 ? nb[0][1] : null, br = brand(FUEL, p.name, seed, FUEL_DEF);
      if (host && !low(host)) { marks.set(host.i, { kind: '', name: p.name || 'Tankstelle', col: H(br[1]), fg: br[3], bg: br[1] }); continue; }
      const s = nb.filter(([, b]) => low(b) && b.area > 34 && b.area < 1300 && !marks.has(b.i));
      let can = s.find(([d, b]) => b.minH >= 2.5 && d < 16) || s.find(([d, b]) => d < 7 && b.area > 45 && b.area < 900 && (d < 0 || b.area < 420 || s.length > 1)) || null;
      if (can && s.length === 1 && can[0] > 0.5 && can[1].area < 230 && !(can[1].minH >= 2.5)) can = null;   // einziges Haus daneben: der Shop
      const shop = s.find(([d, b]) => (!can || b !== can[1]) && b.area < 620 && d < 30 && !(b.minH >= 2.5)) || null;
      if (can) marks.set(can[1].i, { skip: true });
      if (shop) marks.set(shop[1].i, { kind: 'kiosk', name: p.name || 'Shop', col: H(br[1]), bg: br[1], fg: br[3] });
      if (own) out.fuel.push({ x, z, name: p.name || 'Tankstelle', br, can: can && can[1], shop: shop && shop[1], seed });
    } else if (p.cls === 'grocery' && (p.sub === 'supermarket' || p.sub === 'department_store')) {
      const nb = around(x, z, 16), host = nb.length ? nb[0][1] : null, br = brand(MARKET, p.name, seed, MARKET_DEF); if (!host || marks.has(host.i)) continue;
      const big = host.area > 330 && host.area < 14000 && (host.H === 5 || host.H <= 11) && !host.minH;
      if (big) { marks.set(host.i, { kind: 'market', name: p.name, col: H(br[1]), bg: br[1], fg: br[2] }); if (own) out.markets.push({ x, z, b: host, name: p.name, br, seed }); }
      else if (own && p.name) out.labels.push({ x, z, b: host, t: p.name, bg: br[1], fg: br[2], w: 1 });
    } else if (p.cls === 'bus' && p.sub === 'bus_station') { if (own) out.zob.push({ x, z, name: p.name || 'ZOB', seed }); }
    else if (p.cls === 'railway' && (p.sub === 'station' || p.sub === 'halt') && p.name) {
      // Empfangsgebäude: nicht zu hohes Haus gleich neben den Gleisen, möglichst groß und nah am Bahnhofspunkt
      let best = null;
      for (const [d, b] of around(x, z, 75)) {
        if (b.skip || b.area < 110 || b.area > 9000 || b.minH > 2.5 || (b.H !== 5 && b.H > 28) || marks.has(b.i)) continue;
        const s = d - Math.min(26, b.area / 28); if ((!best || s < best.s) && track(b, x, z) < 26) best = { s, b };
      }
      if (!best || named.has(p.name)) continue;
      named.add(p.name); marks.set(best.b.i, { kind: 'station', name: p.name, bg: R.de ? '#17357e' : R.uk ? '#f4f4f2' : '#22364d', fg: R.uk ? '#1b2636' : '#ffffff' });
    } else if (p.cls === 'parking' && p.sub === 'parking') { if (own) out.parking.push({ x, z, name: p.name, seed }); }
    else if (p.cls === 'place_of_worship') {   // Kirche, Moschee, Tempel, Schrein: Bauart nach Glauben und Gegend (faith.js)
      const kreuz = p.sub === 'christian' || ((p.sub === '' || p.sub === 'place_of_worship') && (!K || !K.g || K.g === 'orth')), nb = around(x, z, 6), b = nb.length ? nb[0][1] : null, small = kreuz ? 90 : /^(shinto|buddhist|hindu|taoist)$/.test(p.sub) || (K && /^(shinto|buddha|hindu|tao)$/.test(K.g)) ? 24 : 60;
      // Andachtsraum in einem Krankenhaus, Einkaufszentrum, Flughafen oder einer Schule: Das Haus drumherum bleibt, was es ist
      const land = b ? plots.landAt(b.cx, b.cz) || '' : '', gast = b && (b.flug || b.area > (/hospital/.test(land) ? 900 : /school|kindergarten/.test(land) ? 1500 : /retail|industrial|university|college/.test(land) ? 3200 : 9e9));
      if (b && !gast && b.area > small && p.sub !== 'multifaith' && !b.skip && !marks.has(b.i) && b.H >= 3.5 && !fremd(p.sub, K, b.area, hash32(seed, 5, 83))) {
        const L = [b, ...teile(b)], main = L.reduce((m, q) => q.minH < 0.6 && q.area > m.area ? q : m, b), turm = L.some(q => q !== main && q.area < 460 && q.H > Math.max(16, main.H * 1.25)), G = gruppe(L);
        for (const q of L) marks.set(q.i, { ...G, kind: q === main ? (kreuz ? 'church' : 'faith') : 'faithpart', sub: kreuz ? 'christian' : p.sub, cult: kreuz ? 'church' : 'faith', seed, turm, main });
      }
    }
    else if (p.cls === 'castle' || (p.cls === 'attraction' && p.sub === 'castle')) {   // Burg oder Schloss: Türme mit Turmhelm, in Japan mit gestaffelten Dächern
      let b = null; for (const [, q] of around(x, z, 45)) if (!q.skip && !marks.has(q.i) && q.minH < 1 && q.area > 60 && (!b || q.area > b.area)) b = q;
      if (b && p.sub !== 'ruins') { const L = verbund([b, ...teile(b)], x, z), G = gruppe(L); for (const q of L) { const s = Math.sqrt(q.area), schlank = q.minH > 6 || (q.area < 260 && q.H > s * 1.7); marks.set(q.i, { ...G, kind: q !== b && schlank ? 'faithpart' : 'schloss', sub: '', cult: K && K.g && K.g !== 'orth' ? 'faith' : 'church', welt: true, seed, main: b }); } }
    }
    else if (own && p.name && !/^(parking|railway|entrance|bus|campsite)$/.test(p.cls)) {
      const nb = around(x, z, 9); if (nb.length) out.labels.push({ x, z, b: nb[0][1], t: p.name, w: /^(police|fire_station|town_hall|hospital|school|lodging|library|cinema|theatre)$/.test(p.cls) ? 2 : 0, cls: p.cls });
    }
  }
  return out;
}

// c: { T, k, size, edges, rails (Gleiskanten), plots, plan, near (RoadNear), wide (RoadIndex, weiter Umkreis), hAt, R (regionOf), lht,
//      pave, marks, lights, dt, mb (Häuser), coll ({pts, off, h}), parked, lamps, trees, walks, paved, front (Vorplätze der Häuser), drape }  →  { lots, signs, fuel }
export function buildPlaces(c) {
  const { T, k, size, edges, plots, plan, near, wide, hAt, drape, dem, R, lht, pave, marks, lights, dt, coll, parked, lamps, trees, walks, paved, front } = c;
  const lots = [], signs = [], fuel = [], WHITE = MARK_COLORS.WHITE;   // fuel: Tankstellen mit ihren Zapfsäulen (zum Tanken)
  const house = (x, z) => { const b = plots.at(x, z); return !!b && b.minH < 2.6 && (!b.skip || b.hall); };
  const own = (x, z, m = 1) => x > m && z > m && x < size - m && z < size - m;
  // Gleise und Wasser
  const rg = new RectGrid(20), wg = [];
  for (const r of T.rails) for (const p of r.parts) for (let i = 0; i + 3 < p.length; i += 2) { const s = [p[i] * k, p[i + 1] * k, p[i + 2] * k, p[i + 3] * k]; rg.add(Math.min(s[0], s[2]) - 4, Math.min(s[1], s[3]) - 4, Math.max(s[0], s[2]) + 4, Math.max(s[1], s[3]) + 4, s); }
  const rail = (x, z) => { const a = rg.at(x, z); if (a) for (const s of a) { const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz, t = l2 ? Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2)) : 0; if (Math.hypot(s[0] + dx * t - x, s[1] + dz * t - z) < 3.4) return true; } return false; };
  if (T.layers.water) for (const f of T.layers.water.features) if (f.type === 3 && f.geom && f.props.brunnel !== 'tunnel') for (const p of classifyRings(f.geom)) { const q = { outer: Float64Array.from(p.outer, v => v * k), holes: p.holes.map(h => Float64Array.from(h, v => v * k)), x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 }; for (let i = 0; i < q.outer.length; i += 2) { q.x0 = Math.min(q.x0, q.outer[i]); q.x1 = Math.max(q.x1, q.outer[i]); q.z0 = Math.min(q.z0, q.outer[i + 1]); q.z1 = Math.max(q.z1, q.outer[i + 1]); } wg.push(q); }
  const water = (x, z) => { for (const q of wg) if (inPoly(q, x, z)) return true; return false; };
  // Straße an diesem Punkt? minR: ab diesem Rang; Gehwege zählen mit, Einschnitte (Rampe zu Tunnel oder Tiefgarage) sperren immer
  const road = (x, z, minR = 2, grow = 0.3, not = null) => { let hit = false; const g = hAt(x, z); wide.each(x, z, (e, i, u, d, h) => { if (hit || h - g > 3.6) return; if (h < g - 1 && e.tro && (e.tro[i] || e.tro[i + 1]) && d < e.prof.width / 2 + 0.9) hit = true; if (e === not || e.prof.rank < minR) return; const w = e.sw && e.sw.length ? Math.max(e.sw[0], e.sw[1]) : e.brunnel ? 2.2 : 0; if (d < e.prof.width / 2 + Math.max(grow, w ? w + 0.2 : 0)) hit = true; }); return hit; };   // Brücken: samt Gehweg der Platte
  const free = (x, z, minR = 2, grow = 0.3, not = null) => own(x, z) && !house(x, z) && !rail(x, z) && !road(x, z, minR, grow, not) && !water(x, z) && front.at(x, z) === null;
  // belegte Fläche (Raster 1,2 m): Stellplätze und Anlagen überlappen nie
  const CN = Math.ceil(size / 1.2), used = new Uint16Array(CN * CN), ci = (x, z) => Math.max(0, Math.min(CN - 1, Math.floor(z / 1.2))) * CN + Math.max(0, Math.min(CN - 1, Math.floor(x / 1.2)));
  const mark = (F, a0, a1, b0, b1, id = 1) => { for (let a = a0 + 0.3; a < a1; a += 0.9) for (let b = b0 + 0.3; b < b1; b += 0.9) { const p = P(F, a, b); used[ci(p[0], p[1])] = id; } };
  const P = (F, a, b) => [F.x + F.ux * a - F.uz * b, F.z + F.uz * a + F.ux * b];   // a längs, b quer (rechts)
  const rot = (hx, hz) => Math.atan2(-hx, -hz);
  // Beläge dürfen etwas über die Kachel hinausreichen: dort zählt der Höhenunterschied des Geländemodells
  const lotY = (x, z) => { if (own(x, z, 0)) return hAt(x, z) + 0.07; const a = Math.max(0, Math.min(size, x)), b = Math.max(0, Math.min(size, z)); return hAt(a, b) + dem(x, z) - dem(a, b) + 0.09; };
  const rect = (F, a0, a1, b0, b1, y0, y1) => { const r = [P(F, a0, b0), P(F, a1, b0), P(F, a1, b1), P(F, a0, b1)]; coll.off.push(coll.pts.length / 2); for (const p of r) coll.pts.push(p[0], p[1]); coll.h.push(y0, y1); };

  // Belag: Viereck (Ecken im Uhrzeigersinn von oben) mit Höhen; gilt auch für die Fahrphysik. Wo das Gelände darunter Knicke hat, wird es
  // geteilt: on > 0 legt es genau so viele Meter über den Boden, sonst hebt es sich nur, wo der Boden hindurchragte
  function quad(p, y, mat, col, on = 0) {
    pave.mat = mat; paved.push(p.map(v => [v[0], v[1]]).flat()); const v3 = (x, h, z) => pave.v(x, h, z, 0, 1, 0, x, z, col[0], col[1], col[2]);
    const L = drape.pieces(p.map((v, i) => [v[0], v[1], y[i]]));
    if (L && L.some(q => q.some(v => on ? Math.abs(v[2] + on - v[3]) > 0.008 : v[2] + 0.03 > v[3]))) {
      for (const q of L) {
        const Y = q.map(v => on ? v[2] + on : Math.max(v[3], v[2] + 0.05)), V = q.map((v, i) => v3(v[0], Y[i], v[1]));
        for (let j = 1; j + 1 < q.length; j++) { pave.i.push(V[0], V[j + 1], V[j]); lots.push(q[0][0], Y[0], q[0][1], q[j][0], Y[j], q[j][1], q[j + 1][0], Y[j + 1], q[j + 1][1], q[j + 1][0], Y[j + 1], q[j + 1][1]); }
      }
      return;
    }
    const n = pave.count; p.forEach((v, i) => { v3(v[0], y[i], v[1]); lots.push(v[0], y[i], v[1]); }); pave.i.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  // Fläche im Rahmen F, in Felder geteilt; ok(x, z): nur freie Felder
  function area(F, a0, a1, b0, b1, mat, col, ok = null, yAt = lotY, cell = 5) {
    const na = Math.max(1, Math.round((a1 - a0) / cell)), nb = Math.max(1, Math.round((b1 - b0) / cell)), G = []; let cnt = 0;
    for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { const p = P(F, a0 + (a1 - a0) * i / na, b0 + (b1 - b0) * j / nb); G.push([p[0], p[1], yAt(p[0], p[1])]); }
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) {
      const q = [G[j * (na + 1) + i], G[j * (na + 1) + i + 1], G[(j + 1) * (na + 1) + i + 1], G[(j + 1) * (na + 1) + i]];
      if (ok && !(ok((q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2) && q.every(p => ok(p[0], p[1])))) continue;
      quad(q, q.map(p => p[2]), mat, col, yAt === lotY && q.every(p => own(p[0], p[1], 0)) ? 0.07 : 0); cnt++;
    }
    return cnt;
  }
  // Verlegte Beläge ab Eintrag n0, die das Rechteck berühren, als Dreiecke: f(a, b, c), Ecken [x, z, Höhe]
  const laid = (n0, x0, z0, x1, z1, f) => {
    for (let o = n0; o < lots.length; o += 12) {
      if (Math.min(lots[o], lots[o + 3], lots[o + 6], lots[o + 9]) > x1 || Math.max(lots[o], lots[o + 3], lots[o + 6], lots[o + 9]) < x0 || Math.min(lots[o + 2], lots[o + 5], lots[o + 8], lots[o + 11]) > z1 || Math.max(lots[o + 2], lots[o + 5], lots[o + 8], lots[o + 11]) < z0) continue;
      const [a, b, c, d] = [0, 3, 6, 9].map(k => [lots[o + k], lots[o + k + 2], lots[o + k + 1]]); f(a, b, c); f(a, c, d);
    }
  };
  const level = (a, b, c, x, z) => { const ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - a[0], vz = c[1] - a[1], px = x - a[0], pz = z - a[1]; return a[2] + ((px * vz - vx * pz) * (b[2] - a[2]) + (ux * pz - px * uz) * (c[2] - a[2])) / (ux * vz - vx * uz); };
  // Höhe des Belags an einem Punkt; y: wenn dort keiner liegt
  const topY = (n0, x, z, y) => { let h = -1e9; laid(n0, x, z, x, z, (a, b, c) => { if (within([[x - 0.01, z - 0.01], [x + 0.01, z - 0.01], [x, z + 0.01]], a, b, c)) h = Math.max(h, level(a, b, c, x, z)); }); return h > -1e8 ? h : y; };
  // Farbstrich genau auf dem Belag: an dessen Dreiecken geteilt, sonst verschwände er stellenweise darunter
  function line(n0, x0, z0, x1, z1, w, col = WHITE) {
    const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l * w / 2, nz = (x1 - x0) / l * w / 2, S = [[x0 - nx, z0 - nz], [x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz]], ax = Math.abs(nx), az = Math.abs(nz);
    laid(n0, Math.min(x0, x1) - ax, Math.min(z0, z1) - az, Math.max(x0, x1) + ax, Math.max(z0, z1) + az, (a, b, c) => {
      const p = within(S, a, b, c); if (!p) return; const V = p.map(v => marks.v(v[0], level(a, b, c, v[0], v[1]) + 0.018, v[1], 0, 1, 0, 0, 0, ...col)); for (let j = 1; j + 1 < V.length; j++) marks.i.push(V[0], V[j], V[j + 1]);
    });
  }
  const panel = (mb, cx, cz, nx, nz, w, h, y, col, mat = M.PLAIN) => { mb.mat = mat; const tx = nz, tz = -nx; wall(mb, cx - tx * w / 2, cz - tz * w / 2, cx + tx * w / 2, cz + tz * w / 2, nx, nz, y, y + h, 0, w, 0, h, col); };
  const sign = (o) => { if (signs.length < 900) signs.push(o); };
  // Mast mit Schild (Parkplatz, ZOB …)
  function post(x, z, nx, nz, t, bg, fg, w = 0.62, h = 0.62, top = 2.9) { const y = hAt(x, z); box(dt, x, z, nx, nz, 0.035, 0.035, y - 0.2, y + top, M.METAL, [0.62, 0.64, 0.66]); sign({ x: x + nx * 0.06, y: y + top - h / 2, z: z + nz * 0.06, nx, nz, w, h, t, bg, fg, k: 'P', two: 1 }); }

  // ------------------------------------------------------------------ Tankstellen
  for (const f of plan.fuel) {
    const r = near.near(f.x, f.z, 70, (e) => e.prof.rank >= 4) || near.near(f.x, f.z, 70);
    let F = null, hl, hw;
    if (f.can) { const o = obb(f.can.outer); if (o) { F = { x: o.cx, z: o.cz, ux: o.ux, uz: o.uz }; hl = o.hl; hw = o.hw; } }
    if (!F) {
      const ux = r ? r.tx : 1, uz = r ? r.tz : 0; hl = 8.5 + hash32(f.seed, 1, 82) * 4; hw = 4.6;
      const sd = r ? Math.sign((f.x - r.x) * -uz + (f.z - r.z) * ux) || 1 : 1;
      for (const [a, b] of [[0, 0], [0, 4], [0, -4], [6, 0], [-6, 0], [6, 4], [-6, 4], [0, 8], [10, 2], [-10, 2], [0, 12], [12, 8], [-12, 8]]) {
        const q = { x: f.x + ux * a - uz * b * sd, z: f.z + uz * a + ux * b * sd, ux, uz }; let ok = true;
        for (const u of [-1, -0.5, 0, 0.5, 1]) for (const v of [-1.25, 0, 1.25]) { const p = P(q, u * hl, v * hw); if (!free(p[0], p[1], 4, 0.6)) ok = false; }
        if (ok) { F = q; break; }
      }
      if (!F) { fuel.push({ x: f.x, z: f.z, y: hAt(f.x, f.z), name: f.name, s: f.seed, p: [] }); continue; }   // kein Platz für Dach und Säulen: getankt wird am Punkt der Karte
    }
    const [, c1, c2, fg] = f.br, main = H(c1), sec = H(c2); hl = Math.min(hl, 26); hw = Math.min(hw, 13);
    const ok = (x, z) => own(x, z, -14) && !house(x, z) && !rail(x, z) && !road(x, z, 4, 0.1) && !water(x, z);
    let y = -1e9; for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const p = P(F, u * hl, v * hw); y = Math.max(y, hAt(p[0], p[1]) + 0.07); }
    area(F, -hl - 9, hl + 9, -hw - 9, hw + 9, M.ASPHALT, [0.47, 0.47, 0.47], ok); mark(F, -hl - 6, hl + 6, -hw - 6, hw + 6);
    // Dach
    const yd = y + 4.7;
    box(dt, F.x, F.z, F.ux, F.uz, hl + 0.05, hw + 0.05, yd, yd + 0.22, M.PLAIN, sec); box(dt, F.x, F.z, F.ux, F.uz, hl + 0.12, hw + 0.12, yd + 0.22, yd + 0.85, M.PLAIN, main, M.FLATROOF, [0.66, 0.66, 0.65]);
    { dt.mat = M.PLAIN; const q = [P(F, -hl, -hw), P(F, hl, -hw), P(F, hl, hw), P(F, -hl, hw)], n = dt.count; for (const p of q) dt.v(p[0], yd + 0.02, p[1], 0, -1, 0, p[0], p[1], 0.9, 0.9, 0.89); dt.i.push(n, n + 2, n + 1, n, n + 3, n + 2); }
    const site = { x: F.x, z: F.z, y, name: f.name, s: f.seed, p: [] }; fuel.push(site);
    // Säuleninseln quer zum Dach, Zapfsäulen, Stützen, Leuchten
    const ni = Math.max(1, Math.round((hl * 2 - 2) / 7.4)), st = hl * 2 / ni, hb = Math.max(1.1, Math.min(hw - 0.9, 2.7)), S = { x: 0, z: 0, ux: -F.uz, uz: F.ux };
    for (let i = 0; i < ni; i++) {
      const a = -hl + (i + 0.5) * st, p = P(F, a, 0), on = road(p[0], p[1], 2, -0.9);
      for (const b of [-hw * 0.5, hw * 0.5]) { const q = P(F, a + st * 0.24, b), n = lights.count; for (const [u, v] of [[-0.45, -0.45], [0.45, -0.45], [0.45, 0.45], [-0.45, 0.45]]) lights.v(q[0] + F.ux * u - F.uz * v, yd - 0.01, q[1] + F.uz * u + F.ux * v, 0, -1, 0, 0, 0, 1, 0.97, 0.9); lights.i.push(n, n + 2, n + 1, n, n + 3, n + 2); }
      const posts = hw > 6 ? [-hw * 0.55, hw * 0.55] : [0];
      for (const b of posts) { const q = P(F, a, b); if (!road(q[0], q[1], 2, -1.2)) { box(dt, q[0], q[1], F.ux, F.uz, 0.17, 0.17, y - 0.3, yd, M.METAL, [0.86, 0.87, 0.88]); } }
      if (on) continue;
      site.p.push(p[0], p[1]); S.x = p[0]; S.z = p[1]; box(dt, p[0], p[1], S.ux, S.uz, hb, 0.55, y - 0.2, y + 0.17, M.CONCRETE, [0.8, 0.79, 0.76]); rect(S, -hb, hb, -0.5, 0.5, y - 0.5, y + 1.9);
      for (const b of hb > 1.7 ? [-hb * 0.58, hb * 0.58] : [0.62]) pump(P(S, b, 0), S, y + 0.17, main);
      { const q = P(S, hb - 0.25, 0); box(dt, q[0], q[1], S.ux, S.uz, 0.09, 0.09, y, y + 1, M.METAL, [0.93, 0.8, 0.12]); const w = P(S, -hb + 0.25, 0); box(dt, w[0], w[1], S.ux, S.uz, 0.09, 0.09, y, y + 1, M.METAL, [0.93, 0.8, 0.12]); }
      // tankende Autos
      for (const s of [-1, 1]) if (hash32(f.seed + i, s + 5, 83) < 0.42) { const q = P(F, a + s * 1.95, (hash32(f.seed + i, s, 84) - 0.5) * 1.2); if (!road(q[0], q[1], 4, 0.3)) parked.push(q[0], lotY(q[0], q[1]), q[1], rot(S.ux * s, S.uz * s), hash32(f.seed + i, s + 9, 85)); }
    }
    const tw = Math.min(hl * 1.5, Math.max(2.4, f.name.length * 0.42));
    for (const s of [-1, 1]) { const p = P(F, 0, s * (hw + 0.16)); sign({ x: p[0], y: yd + 0.54, z: p[1], nx: -F.uz * s, nz: F.ux * s, w: tw, h: 0.56, t: f.name, bg: c1, fg, k: 'T' }); }
    // Preismast an der Straße
    if (r) {
      const sx = F.x - r.x, sz = F.z - r.z, s = Math.sign(sx * -r.tz + sz * r.tx) || 1, off = r.e.prof.width / 2 + (r.e.walk ? r.e.walk.tw : 0.6) + 1.4;
      for (const o of [hl + 6, -hl - 6, hl + 12, -hl - 12, 2]) {
        const q = [r.x + r.tx * o - r.tz * off * s, r.z + r.tz * o + r.tx * off * s]; if (!free(q[0], q[1], 2, 0.8)) continue;
        const g = hAt(q[0], q[1]), n = [r.tx, r.tz], B = { x: q[0], z: q[1], ux: -r.tz, uz: r.tx };
        box(dt, q[0], q[1], B.ux, B.uz, 0.95, 0.14, g + 0.9, g + 5.9, M.PLAIN, main, M.PLAIN, sec); for (const b of [-0.7, 0.7]) { const w = P(B, b, 0); box(dt, w[0], w[1], B.ux, B.uz, 0.07, 0.07, g - 0.2, g + 0.9, M.METAL, [0.5, 0.52, 0.54]); }
        rect(B, -0.95, 0.95, -0.14, 0.14, g - 0.5, g + 6);
        for (const d of [-1, 1]) sign({ x: q[0] + n[0] * 0.17 * d, y: g + 3.4, z: q[1] + n[1] * 0.17 * d, nx: n[0] * d, nz: n[1] * d, w: 1.8, h: 4.9, t: f.name, bg: c1, fg, k: 'price', s: f.seed });
        break;
      }
    }
    // Shop, falls die Karte keinen kennt
    if (!f.shop) {
      const s = r ? Math.sign((F.x - r.x) * -F.uz + (F.z - r.z) * F.ux) || 1 : 1;
      for (const [a, b, sw] of [[0, (hw + 11.5) * s, 0], [0, -(hw + 11.5) * s, 0], [hl + 12, 0, 1], [-hl - 12, 0, 1], [hl * 0.6, (hw + 11.5) * s, 0]]) {
        const q = P(F, a, b), K = sw ? { x: q[0], z: q[1], ux: F.uz, uz: -F.ux } : { x: q[0], z: q[1], ux: F.ux, uz: F.uz }; let fr = true;
        for (const u of [-6.2, -3, 0, 3, 6.2]) for (const v of [-4.2, 0, 4.2]) { const p = P(K, u, v); if (!free(p[0], p[1], 2, 0.8)) fr = false; }
        if (!fr) continue;
        const d = Math.sign((F.x - q[0]) * -K.uz + (F.z - q[1]) * K.ux) || 1; shop(K, d, f.name, main, c1, fg); break;
      }
    }
  }
  function pump(p, S, y, col) {
    const nx = -S.uz, nz = S.ux; box(dt, p[0], p[1], S.ux, S.uz, 0.44, 0.24, y, y + 1.5, M.PLAIN, [0.84, 0.85, 0.86]); box(dt, p[0], p[1], S.ux, S.uz, 0.47, 0.27, y + 1.5, y + 1.78, M.PLAIN, col);
    for (const s of [-1, 1]) {
      const cx = p[0] + nx * 0.25 * s, cz = p[1] + nz * 0.25 * s; panel(dt, cx, cz, nx * s, nz * s, 0.6, 0.34, y + 1.08, [0.13, 0.16, 0.17]); panel(dt, cx, cz, nx * s, nz * s, 0.74, 0.5, y + 0.45, [0.34, 0.35, 0.37]);
      for (let q = 0; q < 3; q++) { const o = (q - 1) * 0.22; box(dt, cx + S.ux * o + nx * 0.05 * s, cz + S.uz * o + nz * 0.05 * s, S.ux, S.uz, 0.035, 0.05, y + 0.55, y + 0.85, M.PLAIN, [[0.12, 0.12, 0.12], [0.15, 0.48, 0.24], [0.16, 0.25, 0.5]][q]); }
    }
  }
  // Tankstellenshop: Flachbau mit Glasfront zur Säule hin (d: Seite)
  function shop(K, d, name, col, bg, fg) {
    const L = 6, W = 4, g = Math.min(...[[-L, -W], [L, -W], [L, W], [-L, W]].map(([a, b]) => { const p = P(K, a, b); return hAt(p[0], p[1]); })), top = Math.max(...[[-L, -W], [L, W], [0, 0]].map(([a, b]) => { const p = P(K, a, b); return hAt(p[0], p[1]); })) + 4.2, mb = c.mb;
    const q = [P(K, -L, -W), P(K, L, -W), P(K, L, W), P(K, -L, W)];
    for (let i = 0; i < 4; i++) {
      const a = q[i], b = q[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, front = nx * -K.uz * d + nz * K.ux * d > 0.9, nb = Math.round(l / 4);
      mb.mat = M.CONCRETE; wall(mb, a[0], a[1], b[0], b[1], nx, nz, g - 1, top - 4.05, 0, l, 0, 1, [0.56, 0.55, 0.52]);
      mb.mat = M.G_MARKET; const v = front ? 1 : 3; wall(mb, a[0], a[1], b[0], b[1], nx, nz, top - 4.05, top - 0.6, 0, nb / 4, v / 4 + 0.001, (v + 1) / 4 - 0.001, [0.9, 0.9, 0.88]);
      mb.mat = M.PLAIN; wall(mb, a[0], a[1], b[0], b[1], nx, nz, top - 0.6, top, 0, l, 0, 0.6, col);
      if (front) sign({ x: (a[0] + b[0]) / 2 + nx * 0.06, y: top - 0.3, z: (a[1] + b[1]) / 2 + nz * 0.06, nx, nz, w: Math.min(6, name.length * 0.4 + 1), h: 0.5, t: name, bg, fg, k: 'T' });
    }
    mb.mat = M.FLATROOF; const n = mb.count; for (const p of q) mb.v(p[0], top - 0.1, p[1], 0, 1, 0, p[0], p[1], 0.6, 0.59, 0.57); mb.i.push(n, n + 2, n + 1, n, n + 3, n + 2);
    rect(K, -L, L, -W, W, g - 0.5, top); mark(K, -L - 1, L + 1, -W - 1, W + 1);
  }

  // Tankstellen knapp jenseits der Kachelgrenze: ihr Vorplatz reicht herüber, hier wächst nichts
  for (const p of T.pois) if (p.cls === 'fuel' && p.sub === 'fuel') { const x = p.u * k, z = p.v * k; if (!own(x, z, 0) && own(x, z, -28)) paved.push([x - 17, z - 17, x + 17, z - 17, x + 17, z + 17, x - 17, z + 17]); }

  // ------------------------------------------------------------------ Stellplätze entlang der Parkgassen
  const BAY = 2.5, DEP = 4.9, IN = 2.95;
  const mw = edges.filter(e => e.prof.cls === 'motorway' && !e.prof.ramp && e.brunnel !== 'tunnel');
  const nearMw = (x, z) => { let d = 1e9; for (const e of mw) for (let i = 0; i < e.x.length; i++) d = Math.min(d, Math.hypot(e.x[i] - x, e.z[i] - z)); return d; };
  // Vergebene Stellplätze als Vierecke: Keiner überschneidet einen anderen, auch nicht im Knick einer Gasse oder zwischen zwei Gassen
  const bays = new RectGrid(12), box4 = (Q) => [Math.min(Q[0][0], Q[1][0], Q[2][0], Q[3][0]), Math.min(Q[0][1], Q[1][1], Q[2][1], Q[3][1]), Math.max(Q[0][0], Q[1][0], Q[2][0], Q[3][0]), Math.max(Q[0][1], Q[1][1], Q[2][1], Q[3][1])];
  const range = (Q, nx, nz) => { let lo = 1e9, hi = -1e9; for (const v of Q) { const d = v[0] * nx + v[1] * nz; lo = Math.min(lo, d); hi = Math.max(hi, d); } return [lo, hi]; };
  const beside = (A, B) => { for (const S of [A, B]) for (let i = 0; i < 4; i++) { const p = S[i], q = S[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l, a = range(A, nx, nz), b = range(B, nx, nz); if (a[1] < b[0] + 0.12 || b[1] < a[0] + 0.12) return true; } return false; };
  const taken = (Q) => { const b = box4(Q); for (const x of [b[0], b[2]]) for (const z of [b[1], b[3]]) for (const R of bays.at(x, z) || []) if (!beside(Q, R)) return true; return false; };
  const aisles = edges.filter(e => !e.brunnel && e.props && e.props.service === 'parking_aisle').sort((a, b) => (b.len || 0) - (a.len || 0)), aisleAt = [];
  const sampler = (e) => { const G = trimmedAxis(e), L = G.cum[G.cum.length - 1]; let i = 0; return { L, at: (d) => { d = Math.max(0, Math.min(L, d)); while (i > 0 && G.cum[i] > d) i--; while (i < G.x.length - 2 && G.cum[i + 1] < d) i++; const l = G.cum[i + 1] - G.cum[i] || 1, t = (d - G.cum[i]) / l, tx = (G.x[i + 1] - G.x[i]) / l, tz = (G.z[i + 1] - G.z[i]) / l; return { x: G.x[i] + (G.x[i + 1] - G.x[i]) * t, z: G.z[i] + (G.z[i + 1] - G.z[i]) * t, h: G.h[i] + (G.h[i + 1] - G.h[i]) * t + (e.lift || 0.08), tx, tz }; } }; };
  for (const e of aisles) {
    const S = sampler(e), L = S.L; if (L < 6) continue;
    const sd = Math.round(e.x[0] * 2) * 13 + Math.round(e.z[0] * 2), fill = 0.3 + hash32(sd, 1, 86) * 0.55, m = S.at(L / 2); aisleAt.push([m.x, m.z, L]);
    for (const s of [-1, 1]) {
      const id = 2 + aisleAt.length * 2 + (s > 0 ? 1 : 0), n = Math.floor((L - 1.6) / BAY), d0 = (L - n * BAY) / 2, kind = new Uint8Array(n), laid0 = lots.length;   // 1 quer, 2 längs
      const F0 = (d) => { const a = S.at(d); return { x: a.x, z: a.z, ux: a.tx * s, uz: a.tz * s, h: a.h, tx: a.tx, tz: a.tz }; };   // quer nach außen: b > 0
      const place = (d, len, w) => { const A = F0(d), B = F0(d + w); return [P(A, 0, IN), P(B, 0, IN), P(B, 0, IN + len), P(A, 0, IN + len)]; };
      const across = (x, z) => { let hit = false; wide.each(x, z, (g, i, u, r) => { if (g === e && r < Math.min(3.1, e.prof.width / 2 + 0.25)) hit = true; }); return hit; };   // ein anderes Stück derselben Gasse
      const test = (d, len, w) => {
        const F = F0(d + w / 2), A = S.at(d), B = S.at(d + w); if (A.tx * B.tx + A.tz * B.tz < 0.985) return false;
        const Q = place(d, len, w); if (Math.hypot(Q[2][0] - Q[3][0], Q[2][1] - Q[3][1]) < w * 0.9 || taken(Q)) return false;   // im Knick innen zu schmal oder schon vergeben
        for (const a of [-w / 2 + 0.25, 0, w / 2 - 0.25]) for (const b of [IN + 0.3, IN + len * 0.5, IN + len - 0.25]) { const p = P(F, a, b); if (used[ci(p[0], p[1])] === 1 || across(p[0], p[1]) || !free(p[0], p[1], 2, 0.25, e)) return false; }
        const o = P(F, 0, IN + len); return Math.abs(hAt(o[0], o[1]) - F.h) < 0.9;
      };
      const claim = (d, len, w) => { const F = F0(d + w / 2), Q = place(d, len, w); mark(F, -w / 2, w / 2, IN, IN + len, id); bays.add(...box4(Q), Q); };
      for (let i = 0; i < n; i++) if (test(d0 + i * BAY, DEP, BAY)) { kind[i] = 1; claim(d0 + i * BAY, DEP, BAY); }
      // wo quer kein Platz ist: Längsparker (je 5,8 m ≈ zwei Felder)
      for (let i = 0; i + 1 < n; i++) if (!kind[i] && !kind[i + 1] && test(d0 + i * BAY, 2.1, BAY * 2)) { kind[i] = kind[i + 1] = 2; claim(d0 + i * BAY, 2.1, BAY * 2); i++; }
      for (let i = 0; i < n;) {
        if (!kind[i]) { i++; continue; }
        let j = i; while (j + 1 < n && kind[j + 1] === kind[i]) j++;
        row(F0, d0 + i * BAY, j - i + 1, kind[i] === 1 ? DEP : 2.1, kind[i], e, fill, sd + s * 31 + i, L, laid0, [!i || !kind[i - 1], j === n - 1 || !kind[j + 1]]);
        i = j + 1;
      }
    }
    // Asphalt zwischen Gasse und Stellplätzen liegt in row(); Laternen auf großen Plätzen
    if (L > 38) for (let d = 14; d < L - 8; d += 34) { const F = S.at(d), p = P({ x: F.x, z: F.z, ux: F.tx, uz: F.tz }, 0, IN + DEP - 0.1); if (used[ci(p[0], p[1])] && lamps.length < 9600) lamps.push(p[0], hAt(p[0], p[1]), p[1], Math.atan2(F.tz, -F.tx)); }
  }
  // Eine Reihe gleicher Stellplätze: Belag, Linien, Autos, Bäume
  function row(F0, d, n, len, kind, e, fill, sd, L, n0, open) {
    const w = BAY, hwE = e ? e.prof.width / 2 - 0.1 : 0, yo = (F, p) => Math.max(hAt(p[0], p[1]) + 0.05, F.h - 0.02);
    const pt = (q) => { const F = F0(d + q * w), a = P(F, 0, hwE), b = P(F, 0, IN), c1 = P(F, 0, IN + len); return { F, a, b, c: c1, ya: F.h - 0.02, yb: F.h - 0.025, yc: yo(F, c1) }; };
    const s = F0(d).ux * F0(d).tx + F0(d).uz * F0(d).tz > 0 ? 1 : -1, R = []; for (let q = 0; q <= n; q++) R.push(pt(q));
    // Bis zu vier Plätze je Viereck, solange die Gasse dort gerade und gleichmäßig geneigt ist
    const flat = (i, j) => {
      for (let k = i + 1; k < j; k++) { const t = (k - i) / (j - i), A = R[i], B = R[j], C = R[k]; for (const [v, y] of [['a', 'ya'], ['c', 'yc']]) if (Math.hypot(A[v][0] + (B[v][0] - A[v][0]) * t - C[v][0], A[v][1] + (B[v][1] - A[v][1]) * t - C[v][1]) > 0.04 || Math.abs(A[y] + (B[y] - A[y]) * t - C[y]) > 0.015) return false; }
      return true;
    };
    for (let q = 0; q < n;) {
      let m = Math.min(n, q + 4); while (m > q + 1 && !flat(q, m)) m--; const A = s > 0 ? [R[q], R[m]] : [R[m], R[q]]; q = m;
      quad([A[0].a, A[1].a, A[1].b, A[0].b], [A[0].ya, A[1].ya, A[1].yb, A[0].yb], M.ASPHALT, [0.46, 0.46, 0.46]); quad([A[0].b, A[1].b, A[1].c, A[0].c], [A[0].yb, A[1].yb, A[1].yc, A[0].yc], kind === 1 && fill > 0.6 ? M.PAVERS : M.ASPHALT, [0.53, 0.53, 0.52]);
    }
    // Höhe des Belags an einer Stelle quer zur Gasse
    const yL = (F, b) => { const t = Math.max(0, Math.min(1, (b - IN) / len)), p = P(F, 0, b); return topY(n0, p[0], p[1], F.h - 0.025 + (yo(F, P(F, 0, IN + len)) - F.h + 0.025) * t); };
    for (let q = 0; q <= n; q += kind === 2 ? 2 : 1) { const F = F0(d + q * w), o = (!q && open[0] ? 0.055 : q === n && open[1] ? -0.055 : 0) * s, a = P(F, o, IN), b = P(F, o, IN + len); line(n0, a[0], a[1], b[0], b[1], 0.11); }
    for (let q = 0; q < n; q += kind === 2 ? 2 : 1) {
      const h = hash32(sd, q, 87), F = F0(d + (q + (kind === 2 ? 1 : 0.5)) * w);
      if (kind === 1 && L > 34 && q % 9 === 7 && h < 0.75) {   // Bauminsel
        const I = { ...F }, y = yL(F, IN + len * 0.5); const c2 = P(I, 0, IN + len * 0.5); box(pave, c2[0], c2[1], F.ux, F.uz, 1.05, len * 0.46, y - 0.2, y + 0.12, M.CONCRETE, [0.71, 0.7, 0.67], M.GRASS, [0.64, 0.75, 0.41]); trees.push(c2[0], y, c2[1], 0.45 + h * 0.4, 0); continue;
      }
      if (h > fill) continue;
      const b = IN + len * 0.5 + (hash32(sd, q, 88) - 0.5) * (kind === 1 ? 0.4 : 0.1), p = P(F, (hash32(sd, q, 89) - 0.5) * 0.24, b), fl = hash32(sd, q, 90) < 0.7 ? 1 : -1, nx = -F.uz, nz = F.ux;
      parked.push(p[0], yL(F, b) + 0.005, p[1], (kind === 1 ? rot(nx * fl, nz * fl) : rot(F.ux * fl, F.uz * fl)) + (hash32(sd, q, 92) - 0.5) * 0.05, hash32(sd, q, 91));
    }
  }

  // ------------------------------------------------------------------ Parkplätze ohne eingezeichnete Gassen
  // Freies Rechteck um einen Punkt, an der nächsten Straße ausgerichtet; wächst, bis etwas im Weg ist
  function clearing(x, z, max, minR = 2) {
    const r = near.near(x, z, 60); let F = null; const ux = r ? r.tx : 1, uz = r ? r.tz : 0;
    for (const [a, b] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5], [9, 6], [-9, 6], [9, -6], [-9, -6]]) { const p = [x + ux * a - uz * b, z + uz * a + ux * b]; if (free(p[0], p[1], minR, 1) && !used[ci(p[0], p[1])]) { F = { x: p[0], z: p[1], ux, uz }; break; } }
    if (!F) return null;
    const e = [1, 1, 1, 1], go = [1, 1, 1, 1];   // a−, a+, b−, b+
    const edge = (q, v) => { const [lo, hi] = q < 2 ? [-e[2], e[3]] : [-e[0], e[1]]; for (let t = lo; ; t = Math.min(hi, t + 1.8)) { const p = q === 0 ? P(F, -v, t) : q === 1 ? P(F, v, t) : q === 2 ? P(F, t, -v) : P(F, t, v); if (!free(p[0], p[1], minR, 0.9) || used[ci(p[0], p[1])]) return false; if (t >= hi) return true; } };
    for (let it = 0; it < 60 && go.some(q => q); it++) for (let q = 0; q < 4; q++) { if (!go[q]) continue; const v = e[q] + 1.6; if (v > (q < 2 ? max[0] : max[1]) || !edge(q, v)) go[q] = 0; else e[q] = v; }
    return { F, a0: -e[0], a1: e[1], b0: -e[2], b1: e[3], r };
  }
  function lot(p, max, opt = {}) {
    const C = clearing(p.x, p.z, max); if (!C) return false;
    let { F, a0, a1, b0, b1, r } = C; let la = a1 - a0, lb = b1 - b0;
    if (lb > la) { F = { x: F.x, z: F.z, ux: -F.uz, uz: F.ux }; [a0, a1, b0, b1] = [b0, b1, -a1, -a0]; [la, lb] = [lb, la]; }
    if (la < 11 || lb < 5.2) return false;
    // Gefälle: nur wo es eben genug ist
    const hs = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([a, b]) => { const q = P(F, a, b); return hAt(q[0], q[1]); }); if (Math.max(...hs) - Math.min(...hs) > 0.07 * (la + lb)) return false;
    const truck = opt.truck && lb >= 25.5, D = truck ? 17.5 : 5, B = truck ? 3.7 : BAY, G = truck ? 8 : 6, sd = p.seed, fill = 0.25 + hash32(sd, 4, 93) * 0.6;
    // Aufteilung quer: Reihen und Gassen
    const rows = []; let b = b0;
    if (lb < D + 4.6) { if (truck) return false; rows.push([b0, 1]); b = b0 + D; b1 = Math.min(b1, b0 + D + (lb > 8 ? lb - D : 0)); }
    else { while (true) { if (b + D + G * 0.8 > b1 + 0.01) break; rows.push([b, 1]); b += D + G; if (b + D <= b1 + 0.01) { rows.push([b, -1]); b += D; } else { break; } } b1 = Math.min(b1, Math.max(b, b0 + D + 4.6)); }
    const n0 = lots.length; area(F, a0, a1, b0, b1, M.ASPHALT, [0.47, 0.47, 0.465]); mark(F, a0, a1, b0, b1);
    const n = Math.floor((la - 0.6) / B), s0 = a0 + (la - n * B) / 2;
    for (const [bb, dir] of rows) {
      for (let i = 0; i <= n; i++) { const q = P(F, s0 + i * B, bb + 0.05), w = P(F, s0 + i * B, bb + D); line(n0, q[0], q[1], w[0], w[1], 0.11); }
      for (let i = 0; i < n; i++) {
        const h = hash32(sd + i, Math.round(bb * 3), 94); if (!truck && la > 30 && i % 8 === 5 && h < 0.6) { const q = P(F, s0 + (i + 0.5) * B, bb + D / 2), y = topY(n0, q[0], q[1], lotY(q[0], q[1])); box(pave, q[0], q[1], F.ux, F.uz, 1.05, 2.1, y - 0.2, y + 0.12, M.CONCRETE, [0.71, 0.7, 0.67], M.GRASS, [0.64, 0.75, 0.41]); trees.push(q[0], y, q[1], 0.4 + h * 0.5, 0); continue; }
        if (h > (truck ? 0.62 : fill)) continue;
        const q = P(F, s0 + (i + 0.5) * B + (h - 0.3) * 0.2, bb + D / 2), f = truck ? dir : hash32(sd + i, Math.round(bb * 3), 95) < 0.65 ? -dir : dir, hx = -F.uz * f, hz = F.ux * f, y = topY(n0, q[0], q[1], lotY(q[0], q[1]));
        parked.push(q[0], y, q[1], rot(hx, hz), (truck ? 2 : 0) + hash32(sd + i, Math.round(bb), 96));
      }
    }
    // Zufahrt zur Straße und Schild
    if (r && r.d < 26) {
      const mid = P(F, (a0 + a1) / 2, (b0 + b1) / 2), s = (mid[0] - r.x) * r.tx + (mid[1] - r.z) * r.tz, lim = Math.max(-la / 2, Math.min(la / 2, 0)), ex = r.x + r.tx * (s + lim), ez = r.z + r.tz * (s + lim), L = Math.hypot(mid[0] - ex, mid[1] - ez) || 1, A = { x: ex, z: ez, ux: (mid[0] - ex) / L, uz: (mid[1] - ez) / L };
      const w0 = r.e.prof.width / 2 + (r.e.walk ? r.e.walk.tw : 0) - 0.1; let ok = true; for (let q = w0 + 1; q < L - Math.min(la, lb) / 2; q += 2) for (const o of [-2.6, 2.6]) { const w = P(A, q, o); if (house(w[0], w[1]) || rail(w[0], w[1]) || water(w[0], w[1])) ok = false; }
      if (ok && L - lb / 2 > w0) area(A, w0, L - Math.min(la, lb) / 2 + 1, -2.8, 2.8, M.ASPHALT, [0.47, 0.47, 0.465], (x, z) => own(x, z, 0) && !used[ci(x, z)]);
    }
    const q = P(F, a0 + 0.4, b0 + 0.4); if (free(q[0], q[1], 2, 0.2)) post(q[0], q[1], r ? r.tx : F.ux, r ? r.tz : F.uz, 'P', '#1d56a8', '#ffffff');
    return true;
  }
  for (const p of plan.parking) {
    if (aisleAt.some(a => Math.hypot(a[0] - p.x, a[1] - p.z) < 26 + a[2] * 0.5)) { sideSign(p); continue; }
    const u = plots.urbanAt(p.x, p.z), rest = mw.length && u < 0.38 && nearMw(p.x, p.z) < 260;
    if (rest && lot(p, [42, 17], { truck: hash32(p.seed, 7, 97) < 0.6 })) continue;
    lot(p, u > 0.75 ? [16, 9] : [24, 17]);
  }
  function sideSign(p) { const r = near.near(p.x, p.z, 30, (e) => e.props && e.props.service !== 'parking_aisle'); if (!r) return; const s = Math.sign((p.x - r.x) * -r.tz + (p.z - r.z) * r.tx) || 1, o = r.e.prof.width / 2 + (r.e.walk ? r.e.walk.tw : 0) + 0.7, x = r.x - r.tz * o * s, z = r.z + r.tx * o * s; if (free(x, z, 2, 0.3)) post(x, z, r.tx, r.tz, 'P', '#1d56a8', '#ffffff'); }

  // Raststätten: Lkw-Stellplätze schräg an den Fahrgassen neben der Autobahn
  if (mw.length) for (const e of edges) {
    if (e.brunnel || e.prof.cls !== 'service' || (e.props && e.props.service) || (e.len || 0) < 45 || e.urb > 0.35) continue;
    const S = sampler(e), m = S.at(S.L / 2); if (nearMw(m.x, m.z) > 240 || !plan.parking.some(p => Math.hypot(p.x - m.x, p.z - m.z) < 260)) continue;
    const sd = Math.round(m.x * 2) * 3 + Math.round(m.z), ca = Math.cos(0.87), sa = Math.sin(0.87), W = 3.7, step = W / sa, D = 18;
    for (const s of [-1, 1]) {
      const run = []; const flush = () => { if (run.length >= 3) trucks(run, sd + s); run.length = 0; };
      for (let d = 8; d < S.L - 14; d += step) {
        const A = S.at(d), B = S.at(d + step); const dx = A.tx * ca - A.tz * sa * s, dz = A.tz * ca + A.tx * sa * s, o0 = 2.4; const base = (Q) => [Q.x - Q.tz * o0 * s, Q.z + Q.tx * o0 * s];
        const a = base(A), b = base(B); let ok = A.tx * B.tx + A.tz * B.tz > 0.99;
        for (let q = 0.8; q <= D && ok; q += 2.2) for (const w of [0.1, 0.9]) { const x = a[0] + (b[0] - a[0]) * w + dx * q, z = a[1] + (b[1] - a[1]) * w + dz * q; if (used[ci(x, z)] || !free(x, z, 1, 0.4, e)) { ok = false; break; } }
        if (!ok || Math.abs(hAt(a[0] + dx * D, a[1] + dz * D) - A.h) > 1.1) { flush(); continue; }
        run.push([a, b, dx, dz]); for (let q = 0.5; q < D; q += 0.9) for (let w = 0.05; w < 1; w += 0.22) used[ci(a[0] + (b[0] - a[0]) * w + dx * q, a[1] + (b[1] - a[1]) * w + dz * q)] = 1;
      }
      flush();
      function trucks(run, sd2) {
        const n0 = lots.length, lines = [];
        run.forEach(([a, b, dx, dz], i) => {
          const c0 = [a[0] + dx * D, a[1] + dz * D], c1 = [b[0] + dx * D, b[1] + dz * D], h = [a[0] + dx * 9, a[1] + dz * 9], g = [b[0] + dx * 9, b[1] + dz * 9], Q = (p) => p.map(v => lotY(v[0], v[1])), o = s > 0 ? [[a, b, g, h], [h, g, c1, c0]] : [[b, a, h, g], [g, h, c0, c1]];
          for (const p of o) quad(p, Q(p), M.CONCRETE, [0.56, 0.56, 0.55]);
          lines.push([a, c0]); if (i === run.length - 1) lines.push([b, c1]);
          if (hash32(sd2, i, 98) < 0.6) { const x = (a[0] + b[0]) / 2 + dx * 8.9, z = (a[1] + b[1]) / 2 + dz * 8.9; parked.push(x, topY(n0, x, z, lotY(x, z)), z, rot(-dx, -dz), 2 + hash32(sd2, i, 99)); }
        });
        for (const [a, c] of lines) line(n0, a[0], a[1], c[0], c[1], 0.13);
      }
    }
  }

  // ------------------------------------------------------------------ Supermärkte: Einkaufswagen, Werbemast, Parkplatz
  for (const m of plan.markets) {
    const b = m.b; if (!b.ring || b.front === undefined || b.front < 0) continue;
    const g = b.ring, i = b.front, j = (i + 1) % (g.length / 2), dx = g[j * 2] - g[i * 2], dz = g[j * 2 + 1] - g[i * 2 + 1], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l, mx = (g[i * 2] + g[j * 2]) / 2, mz = (g[i * 2 + 1] + g[j * 2 + 1]) / 2;
    // Unterstand für Einkaufswagen
    for (const t of [0.24, -0.24, 0.4, -0.4]) {
      const x = mx + dx * t + nx * 3.2, z = mz + dz * t + nz * 3.2, K = { x, z, ux: dx / l, uz: dz / l }; let ok = true; for (const a of [-2.4, 0, 2.4]) for (const q of [-1.4, 1.4]) { const p = P(K, a, q); if (used[ci(p[0], p[1])] || !free(p[0], p[1], 2, 0.4)) ok = false; } if (!ok) continue;
      const y = Math.max(hAt(x, z), hAt(...P(K, 2.4, 0))) + 0.05; area(K, -2.6, 2.6, -1.6, 1.6, M.PAVERS, [0.6, 0.59, 0.57]);
      for (const a of [-2.3, 2.3]) for (const q of [-1.2, 1.2]) { const p = P(K, a, q); box(dt, p[0], p[1], K.ux, K.uz, 0.05, 0.05, y - 0.2, y + 2.3, M.METAL, [0.6, 0.62, 0.64]); }
      box(dt, x, z, K.ux, K.uz, 2.5, 1.45, y + 2.3, y + 2.42, M.METAL, [0.66, 0.72, 0.75]); for (const q of [-0.7, 0.05, 0.8]) { const p = P(K, 0, q); box(dt, p[0], p[1], K.ux, K.uz, 1.9, 0.27, y + 0.35, y + 0.95, M.METAL, [0.72, 0.74, 0.76]); const w = P(K, 1.95, q); box(dt, w[0], w[1], K.ux, K.uz, 0.05, 0.28, y + 0.95, y + 1.05, M.PLAIN, H(m.br[1])); }
      break;
    }
    const r = near.near(mx + nx * 6, mz + nz * 6, 80, (e) => e.prof.rank >= 4);
    if (r && b.area > 500) {
      const s = Math.sign((mx - r.x) * -r.tz + (mz - r.z) * r.tx) || 1, off = r.e.prof.width / 2 + (r.e.walk ? r.e.walk.tw : 0.6) + 1.6;
      for (const o of [0, 9, -9, 18, -18, 27, -27]) {
        const q = [r.x + r.tx * o - r.tz * off * s, r.z + r.tz * o + r.tx * off * s]; if (!free(q[0], q[1], 2, 0.9) || used[ci(q[0], q[1])]) continue;
        const y = hAt(q[0], q[1]), B = { x: q[0], z: q[1], ux: -r.tz, uz: r.tx }; box(dt, q[0], q[1], B.ux, B.uz, 0.16, 0.16, y - 0.3, y + 4.6, M.METAL, [0.55, 0.57, 0.6]); box(dt, q[0], q[1], B.ux, B.uz, 1.35, 0.17, y + 4.6, y + 6.9, M.PLAIN, H(m.br[1])); rect(B, -0.2, 0.2, -0.2, 0.2, y - 0.5, y + 6);
        for (const d of [-1, 1]) sign({ x: q[0] + r.tx * 0.19 * d, y: y + 5.75, z: q[1] + r.tz * 0.19 * d, nx: r.tx * d, nz: r.tz * d, w: 2.6, h: 2.1, t: m.name, bg: m.br[1], fg: m.br[2], k: 'T' });
        break;
      }
    }
    if (!aisleAt.some(a => Math.hypot(a[0] - mx, a[1] - mz) < 70 + a[2] * 0.5)) lot({ x: mx + nx * 13, z: mz + nz * 13, seed: m.seed }, [26, 17]);
  }

  // ------------------------------------------------------------------ Busbahnhöfe (ZOB): Bussteige mit Dach, wartende Busse
  for (const zb of plan.zob) {
    const r = near.near(zb.x, zb.z, 70, (e) => e.prof.rank >= 3); let ux = r ? r.tx : 1, uz = r ? r.tz : 0;
    // Ausrichtung nach den Fahrgassen des Busbahnhofs
    { let best = 0; const L = edges.filter(e => (e.prof.cls === 'service' || e.prof.cls === 'busway') && !e.brunnel && Math.hypot(e.x[0] - zb.x, e.z[0] - zb.z) < 90); for (const e of L) for (let i = 0; i < e.x.length - 1; i++) { const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], l = Math.hypot(dx, dz); if (l > best) { best = l; ux = dx / l; uz = dz / l; } } }
    const F = { x: zb.x, z: zb.z, ux, uz }, can = (a, b) => { const p = P(F, a, b); return free(p[0], p[1], 4, 0.8) && !used[ci(p[0], p[1])]; };
    const isl = []; const lim = 34;
    for (let b = -33; b <= 33; b += 1.1) {   // Steige quer durchsuchen: lange, freie Streifen abseits der Fahrgassen
      if (isl.length && b - isl[isl.length - 1].b < 10.5) continue;
      let best = null, a0 = null;
      for (let a = -lim; a <= lim + 2; a += 2) { let ok = a <= lim; if (ok) for (const o of [-1.9, 0, 1.9]) { const p = P(F, a, b + o); if (!can(a, b + o) || road(p[0], p[1], 2, 0.2)) { ok = false; break; } } if (ok && a0 === null) a0 = a; if (!ok && a0 !== null) { if (!best || a - 2 - a0 > best[1] - best[0]) best = [a0, a - 2]; a0 = null; } }
      if (best && best[1] - best[0] >= 14) isl.push({ b, a0: best[0], a1: best[1] });
    }
    if (!isl.length) continue;
    const bA = isl[0].b - 7, bB = isl[isl.length - 1].b + 7, aA = Math.min(...isl.map(q => q.a0)) - 6, aB = Math.max(...isl.map(q => q.a1)) + 6;
    area(F, aA, aB, bA, bB, M.ASPHALT, [0.44, 0.44, 0.44], (x, z) => own(x, z, 0) && !house(x, z) && !rail(x, z) && !water(x, z) && !road(x, z, 4, 0.1)); let nr = 1;
    for (const q of isl) {
      const am = (q.a0 + q.a1) / 2, hl = (q.a1 - q.a0) / 2, m = P(F, am, q.b); let y = -1e9; for (const a of [q.a0, am, q.a1]) { const p = P(F, a, q.b); y = Math.max(y, hAt(p[0], p[1])); } y += 0.25;
      box(pave, m[0], m[1], F.ux, F.uz, hl, 1.75, y - 0.9, y, M.CONCRETE, [0.76, 0.75, 0.72], M.SLABS, [0.68, 0.67, 0.65]); const lp = [P(F, q.a0, q.b - 1.75), P(F, q.a1, q.b - 1.75), P(F, q.a1, q.b + 1.75), P(F, q.a0, q.b + 1.75)]; lots.push(...lp.flatMap(p => [p[0], y, p[1]])); mark(F, q.a0 - 1, q.a1 + 1, q.b - 2, q.b + 2);
      // Dach: Mittelstützen, leicht ansteigende Glasflügel
      const L0 = q.a0 + 2, L1 = q.a1 - 2, y1 = y + 3.3; for (let a = L0 + 1; a <= L1 - 0.5; a += 6.5) { const p = P(F, a, q.b); box(dt, p[0], p[1], F.ux, F.uz, 0.1, 0.1, y, y1 + 0.1, M.METAL, [0.45, 0.48, 0.52]); }
      for (const s of [-1, 1]) { const A = P(F, L0, q.b), B = P(F, L1, q.b), C2 = P(F, L1, q.b + 2.6 * s), D2 = P(F, L0, q.b + 2.6 * s); for (const up of [1, -1]) { dt.mat = M.METAL; const n = dt.count, o = up > 0 ? 0.1 : 0; for (const [p, yy, u, v] of [[A, y1 + o, 0, 0], [B, y1 + o, L1 - L0, 0], [C2, y1 + 0.45 + o, L1 - L0, 2.6], [D2, y1 + 0.45 + o, 0, 2.6]]) dt.v(p[0], yy, p[1], 0, up, 0, u, v, ...(up > 0 ? [0.72, 0.77, 0.8] : [0.82, 0.84, 0.85])); if (s * up > 0) dt.i.push(n, n + 1, n + 2, n, n + 2, n + 3); else dt.i.push(n, n + 2, n + 1, n, n + 3, n + 2); } }
      for (let a = L0 + 3.5; a < L1 - 2; a += 13) { const p = P(F, a, q.b); box(dt, p[0], p[1], F.ux, F.uz, 0.9, 0.22, y + 0.4, y + 0.47, M.WOOD, [0.56, 0.42, 0.31]); const w = P(F, a + 3, q.b); box(dt, w[0], w[1], F.ux, F.uz, 0.3, 0.09, y, y + 2, M.PLAIN, [0.2, 0.32, 0.5]); }
      for (const s of [-1, 1]) {   // Haltebuchten mit Nummer, einzelne Busse warten
        for (let a = q.a0 + 1; a + 13 < q.a1 + 2; a += 15) { const t = P(F, a + 1, q.b + s * 1.2); box(dt, t[0], t[1], F.ux, F.uz, 0.04, 0.04, y, y + 2.75, M.METAL, [0.6, 0.62, 0.64]); sign({ x: t[0] - F.ux * 0.06, y: y + 2.45, z: t[1] - F.uz * 0.06, nx: -F.ux, nz: -F.uz, w: 0.55, h: 0.55, t: String(nr++), bg: '#1b2f4a', fg: '#ffffff', k: 'P', two: 1 });
          if (hash32(zb.seed, nr, 101) < 0.45) { const p = P(F, a + 7, q.b + s * 3.25), e1 = P(F, a + 1, q.b + s * 3.25), e2 = P(F, a + 13, q.b + s * 3.25); if ([p, e1, e2].every(w => own(w[0], w[1]) && !house(w[0], w[1]) && !road(w[0], w[1], 4, 0.5))) parked.push(p[0], lotY(p[0], p[1]), p[1], rot(-F.ux * s * (lht ? -1 : 1), -F.uz * s * (lht ? -1 : 1)), 3 + hash32(zb.seed, nr, 102)); } } }
      const lw = []; for (let a = q.a0 + 1; a <= q.a1 - 1; a += 4) { const p = P(F, a, q.b + 0.9); lw.push(p[0], y, p[1]); } walks.add(lw, 1.6, 6); const l2 = []; for (let a = q.a0 + 1; a <= q.a1 - 1; a += 4) { const p = P(F, a, q.b - 0.9); l2.push(p[0], y, p[1]); } walks.add(l2, 1.6, 6);
    }
    const q0 = isl[0], e0 = P(F, q0.a0 - 1.2, q0.b); post(e0[0], e0[1], -F.ux, -F.uz, zb.name, '#1b2f4a', '#ffffff', 2.4, 0.7, 3.6);
  }

  // ------------------------------------------------------------------ Namen an Häusern: Läden über dem Schaufenster, Behörden, Hotels
  labels();
  function labels() {
    const L = plan.labels.filter(l => l.b.ring && l.b.D && !l.b.skip && l.b.own).sort((a, b) => b.w - a.w), seen = new Map();
    for (const l of L) {
      const b = l.b, g = b.ring, n = g.length / 2; let best = null;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, dx = g[j * 2] - g[i * 2], dz = g[j * 2 + 1] - g[i * 2 + 1], w = Math.hypot(dx, dz); if (w < 2.2) continue;
        const nx = dz / w, nz = -dx / w; let t = ((l.x - g[i * 2]) * dx + (l.z - g[i * 2 + 1]) * dz) / (w * w); t = Math.max(1.4 / w, Math.min(1 - 1.4 / w, t));
        const x = g[i * 2] + dx * t, z = g[i * 2 + 1] + dz * t, d = Math.hypot(x - l.x, z - l.z), bl = plots.at(x + nx * 1.2, z + nz * 1.2, b); if (bl && !bl.skip) continue;
        const r = near.near(x + nx * 3, z + nz * 3, 26), s = d + (r ? r.d * 0.35 - (nx * (r.x - x) + nz * (r.z - z) > 0 ? 6 : 0) : 14); if (!best || s < best.s) best = { s, x, z, nx, nz, w, tx: dx / w, tz: dz / w };
      }
      if (!best) continue;
      // Schilder derselben Wand nicht übereinander
      const y = b.base + (l.w === 2 ? Math.min(4.6, b.D.W - 0.6) : Math.min(3.45, b.D.W - 0.4)), width = Math.min(best.w * 0.8, Math.max(1.5, Math.min(6, l.t.length * 0.27 + 0.5))), k0 = b.i + ':' + Math.round(best.nx * 4) + ':' + Math.round(best.nz * 4), a = seen.get(k0) || []; if (a.some(q => Math.hypot(q[0] - best.x, q[1] - best.z) < (q[2] + width) / 2 + 0.2)) continue; a.push([best.x, best.z, width]); seen.set(k0, a);
      const h = hash32(Math.round(l.x * 3), Math.round(l.z * 3), 103), st = l.bg ? [l.bg, l.fg] : l.w === 2 ? (l.cls === 'police' ? ['#1b3f7a', '#ffffff'] : l.cls === 'fire_station' ? ['#b3202a', '#ffffff'] : ['#e9e7e1', '#2b2b2b']) : [['#26282b', '#f2efe6'], ['#f1eee6', '#2a2a2a'], ['#5a1f26', '#f3e4c8'], ['#1f3d36', '#f0ead8'], ['#23364f', '#f4f4f4'], ['#c9a24a', '#2a2118'], ['#7a2b20', '#fff4e0'], ['#d8d3c6', '#3a3328']][Math.floor(h * 8)];
      sign({ x: best.x + best.nx * 0.13, y, z: best.z + best.nz * 0.13, nx: best.nx, nz: best.nz, w: width, h: l.w === 2 ? 0.62 : 0.5, t: l.t, bg: st[0], fg: st[1], k: 'T' });
    }
  }
  return { lots, signs, fuel };
}
