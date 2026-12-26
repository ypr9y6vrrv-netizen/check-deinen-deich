// Vegetation einer Kachel: Dichtekarten für Bäume, Büsche und Gras aus der OSM-Landbedeckung,
// daraus die Standorte aller Bäume und Büsche (Wälder in echter Dichte, Parks, Gärten, Waldränder, Obstwiesen)
import { classifyRings } from './mvt.js';
import { hash32 } from '../shared/geo.js';
import { VT, GRASS_S } from '../shared/veg.js';
import { pavedMask } from './ground.js';

// [Bäume, Büsche, Gras] je Klasse, 0–255
const LC = {
  wood: [255, 34, 70], forest: [255, 34, 70],
  scrub: [24, 235, 170], heath: [8, 130, 150], fell: [0, 25, 90], tundra: [0, 18, 80],
  grassland: [3, 10, 235], grass: [3, 7, 225], meadow: [4, 9, 255], wet_meadow: [3, 30, 255], village_green: [12, 8, 110], recreation_ground: [12, 10, 90],
  park: [42, 48, 90], garden: [36, 95, 70], allotments: [32, 120, 170], golf_course: [20, 22, 130], flowerbed: [0, 50, 120],
  farmland: [0, 0, 95], farm: [0, 4, 95], orchard: [1, 0, 170], vineyard: [0, 0, 70], plant_nursery: [10, 70, 90],
  wetland: [6, 70, 255], bog: [5, 55, 220], swamp: [95, 90, 200], marsh: [0, 22, 255], reedbed: [0, 0, 255], saltmarsh: [0, 6, 180], mangrove: [200, 70, 90],
  tidalflat: [0, 0, 0], saltern: [0, 0, 0],
  sand: [0, 4, 15], beach: [0, 0, 4], dune: [0, 28, 70],
  rock: [0, 2, 10], bare_rock: [0, 2, 10], scree: [0, 3, 18], glacier: [0, 0, 0], ice: [0, 0, 0],
};
const RES = [17, 36, 34];   // Gärten: kurzer Rasen, nur wenige Büschel
const LU = {
  residential: RES, suburb: RES, neighbourhood: RES, quarter: RES,
  commercial: [3, 6, 10], retail: [3, 6, 6], industrial: [4, 8, 16], railway: [2, 10, 60], garages: [0, 0, 8], bus_station: [0, 0, 5],
  cemetery: [72, 62, 170], school: [14, 20, 30], university: [18, 24, 34], college: [14, 20, 34], kindergarten: [14, 30, 34], hospital: [14, 20, 34], library: [8, 10, 60],
  military: [4, 15, 160], quarry: [0, 4, 15], stadium: [0, 4, 30], pitch: [0, 0, 0], playground: [12, 20, 70], track: [0, 0, 0], theme_park: [14, 30, 100], zoo: [30, 50, 120], dam: [0, 0, 30],
};
const BASE = { temperate: [2, 5, 200], arid: [1, 6, 70], outback: [3, 12, 80], desert: [0, 1, 6], arctic: [0, 0, 25] };
const GRASS_F = { temperate: 1, arid: 0.55, outback: 0.6, desert: 0.25, arctic: 0.35 };

const rgb = (a) => `rgb(${a[0]},${a[1]},${a[2]})`;

function pathPolys(ctx, polys) {
  ctx.beginPath();
  for (const p of polys) for (const ring of [p.outer, ...p.holes]) {
    ctx.moveTo(ring[0], ring[1]);
    for (let i = 2; i < ring.length; i += 2) ctx.lineTo(ring[i], ring[i + 1]);
    ctx.closePath();
  }
}
function pathLines(ctx, parts) {
  ctx.beginPath();
  for (const part of parts) {
    ctx.moveTo(part[0], part[1]);
    for (let i = 2; i < part.length; i += 2) ctx.lineTo(part[i], part[i + 1]);
  }
}
function inRing(r, x, y) {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const yi = r[i + 1], yj = r[j + 1];
    if ((yi > y) !== (yj > y) && x < (r[j] - r[i]) * (y - yi) / (yj - yi) + r[i]) c = !c;
  }
  return c;
}
function inPoly(p, x, y) {
  if (!inRing(p.outer, x, y)) return false;
  for (const h of p.holes) if (inRing(h, x, y)) return false;
  return true;
}
// weiches Wertrauschen (für zusammenhängende Bestände: Nadel-/Laubwald)
function vnoise(x, z, seed) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash32(ix, iz, seed), b = hash32(ix + 1, iz, seed), c = hash32(ix, iz + 1, seed), d = hash32(ix + 1, iz + 1, seed);
  return (a * (1 - sx) + b * sx) * (1 - sz) + (c * (1 - sx) + d * sx) * sz;
}

// c: { tileM, biome, lat, wx0, wz0, hAt(lx,lz), rnd, maxTrees, streetTrees, plots, edges, paved (Vierecke in Metern) }
export function buildVegetation(T, E, k, c) {
  const S = GRASS_S, N = S * S;
  const cv = new OffscreenCanvas(S, S);
  const g = cv.getContext('2d', { willReadFrequently: true });
  const biome = c.biome || 'temperate';
  g.fillStyle = rgb(BASE[biome] || BASE.temperate);
  g.fillRect(0, 0, S, S);
  g.setTransform(S / E, 0, 0, S / E, 0, 0);
  const mU = 1 / k;
  const L = T.layers;
  const fill = (f, d) => { const polys = classifyRings(f.geom); if (!polys.length) return null; pathPolys(g, polys); g.fillStyle = rgb(d); g.fill('evenodd'); return polys; };
  if (L.landuse) for (const f of L.landuse.features) { if (f.type === 3 && f.geom) { const d = LU[f.props.class]; if (d) fill(f, d); } }
  // Gepflasterte Höfe der dichten Stadt: kaum Gras und Büsche
  if (c.plots && biome !== 'arctic') { g.globalCompositeOperation = 'multiply'; g.drawImage(pavedMask(c.plots, [200, 120, 0]), 0, 0, E, E); g.globalCompositeOperation = 'source-over'; }
  const orchards = [];
  if (L.landcover) for (const f of L.landcover.features) {
    if (f.type !== 3 || !f.geom) continue;
    const p = f.props, d = LC[p.subclass] || LC[p.class];
    if (!d) continue;
    const polys = fill(f, d);
    if (polys && p.subclass === 'orchard') orchards.push(polys);
  }
  if (L.park) for (const f of L.park.features) { if (f.type === 3 && f.geom && (f.props.class === 'park' || f.props.class === 'garden')) fill(f, LC.park); }

  // Ufergehölz: Erlen, Weiden und Büsche begleiten Bäche, Flüsse und Seen
  const NAT = { river: 9, canal: 0, stream: 7.5, ditch: 0, drain: 0 }, W = c.water; if (W && biome !== 'arctic') {
    g.globalCompositeOperation = 'lighten'; g.lineCap = g.lineJoin = 'round';
    if (L.water) for (const f of L.water.features) if (f.type === 3 && f.geom && f.props.brunnel !== 'tunnel' && (f.props.class === 'river' || f.props.class === 'lake' || f.props.class === 'pond')) { pathPolys(g, classifyRings(f.geom)); g.strokeStyle = 'rgb(38,92,0)'; g.lineWidth = 15 * mU; g.stroke(); }
    if (L.waterway) for (const f of L.waterway.features) { const w = NAT[f.props.class]; if (!w || f.type !== 2 || !f.geom || f.props.brunnel === 'tunnel') continue; pathLines(g, f.geom); g.strokeStyle = f.props.class === 'stream' ? 'rgb(70,120,0)' : 'rgb(42,100,0)'; g.lineWidth = w * 2 * mU; g.stroke(); }
    if (c.plots) { g.globalCompositeOperation = 'multiply'; g.drawImage(pavedMask(c.plots, [90, 60, 255]), 0, 0, E, E); }
  }

  // Deiche: gemähtes Gras, keine Bäume und Büsche
  if (c.dikes && biome !== 'arctic') { g.fillStyle = 'rgb(0,0,215)'; g.beginPath(); for (const p of c.dikes.shapes(0)) { g.moveTo(p[0] * mU, p[1] * mU); for (let q = 2; q < p.length; q += 2) g.lineTo(p[q] * mU, p[q + 1] * mU); g.closePath(); } g.fill(); }

  // Containerterminals: befestigte Fläche hinter dem Kai, nur auf Gewerbegebiet
  if (c.hafen && L.landuse) {
    const A = []; for (const f of L.landuse.features) if (f.type === 3 && f.geom && f.props.class === 'industrial') A.push(...classifyRings(f.geom)); if (A.length) { g.save(); pathPolys(g, A); g.clip('evenodd'); g.fillStyle = 'rgb(0,0,0)'; for (const q of c.hafen.K) { if (q.length === 3) { g.beginPath(); g.arc(q[0] * c.hafen.s * mU, q[1] * c.hafen.s * mU, q[2] * c.hafen.s * mU, 0, 7); g.fill(); continue; } const [ax, az, bx, bz] = q.map(v => v * c.hafen.s * mU), l = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / l, uz = (bz - az) / l, e = 30 * mU, w = 330 * mU; g.beginPath(); for (const [i, [u, v]] of [[-e, -w], [l + e, -w], [l + e, w], [-e, w]].entries()) g[i ? 'lineTo' : 'moveTo'](ax + ux * u - uz * v, az + uz * u + ux * v); g.closePath(); g.fill(); } g.restore(); }
  }

  // Aussparungen: Straßen, Bahn, Gebäude (Gras darf bis an den Rand, Bäume nicht). Was im Wasser stünde, fällt beim Pflanzen weg
  g.globalCompositeOperation = 'multiply';
  g.lineCap = 'round'; g.lineJoin = 'round';
  const GRASS_ONLY = 'rgb(0,0,255)', NONE = 'rgb(0,0,0)';
  // Ab hier wird nur noch multipliziert, die Reihenfolge ist also egal: je Farbe und Strichbreite ein gemeinsamer Pfad (Tausende einzelne Striche dauern beim Rastern ein Vielfaches)
  const strokes = new Map(), line = (col, w, parts) => { const q = Math.max(1, Math.round(w * 5)), key = col + q; let a = strokes.get(key); if (!a) strokes.set(key, a = { col, w: q / 5, parts: [] }); for (const p of parts) a.parts.push(p); };
  for (const r of T.roads) {
    if (r.brunnel === 'tunnel') continue;
    const w = r.prof ? r.prof.width : r.props.class !== 'path' ? 3 : r.props.subclass === 'pedestrian' ? 5 : r.props.subclass === 'path' ? 1.7 : 2.4;
    line(GRASS_ONLY, w + (r.prof ? 7 : 3.5), r.parts);
    if (r.brunnel !== 'bridge') line(NONE, w + 0.9, r.parts);
  }
  // Gehwege, Radwege und Parkstreifen neben der Fahrbahn; Plätze
  for (const e of c.edges || []) if (e.sw || ((e.xl || e.xr) && e.brunnel !== 'tunnel')) {
    const p = new Float32Array(e.x.length * 2); for (let i = 0; i < e.x.length; i++) { p[i * 2] = e.x[i] * mU; p[i * 2 + 1] = e.z[i] * mU; }
    if (e.sw) line(NONE, e.prof.width + 2 * Math.max(e.sw[0], e.sw[1]) + 0.4, [p]);
    else { line(GRASS_ONLY, e.prof.width + 13, [p]); line(NONE, e.prof.width + 6.2, [p]); }   // Beschleunigungsstreifen
  }
  // Einschnitte vor Tunneln und unter Brücken
  g.strokeStyle = NONE; for (const C of c.cuts || []) { g.beginPath(); C.q.forEach((p, i) => i ? g.lineTo(p[0] * mU, p[1] * mU) : g.moveTo(p[0] * mU, p[1] * mU)); g.closePath(); g.fillStyle = NONE; g.fill(); g.lineWidth = 2.4 * mU; g.stroke(); }
  if (T.plazas.length) { pathPolys(g, T.plazas); g.fillStyle = 'rgb(20,0,0)'; g.fill('evenodd'); }
  if (c.paved && c.paved.length) {   // in Portionen: Sehr lange Pfade füllt die Zeichenfläche nur langsam
    g.fillStyle = NONE; for (let i = 0; i < c.paved.length; i += 300) {
      g.beginPath(); for (let j = i; j < Math.min(i + 300, c.paved.length); j++) { const q = c.paved[j]; g.moveTo(q[0] * mU, q[1] * mU); g.lineTo(q[2] * mU, q[3] * mU); g.lineTo(q[4] * mU, q[5] * mU); g.lineTo(q[6] * mU, q[7] * mU); g.closePath(); }
      g.fill();
    }
  }
  for (const st of c.shallowTunnels || []) {
    g.beginPath(); g.moveTo(st.ax * mU, st.az * mU); g.lineTo(st.bx * mU, st.bz * mU);
    g.strokeStyle = NONE; g.lineWidth = st.w * mU; g.stroke();
  }
  for (const rl of T.rails) {
    line(GRASS_ONLY, 11, rl.parts);
    if (rl.props.brunnel !== 'bridge') line(NONE, 4.5, rl.parts);
  }
  // Bahnsteige (liegen höher als das Gelände, Büsche wüchsen durch den Belag)
  for (const pl of T.platforms || []) {
    if (pl.type === 3) { pathPolys(g, classifyRings(pl.parts)); g.fillStyle = g.strokeStyle = NONE; g.lineWidth = 2.4 * mU; g.fill('evenodd'); g.stroke(); }
    else if (pl.type === 2) { pathLines(g, pl.parts); g.strokeStyle = NONE; g.lineWidth = 7 * mU; g.stroke(); }
  }
  if (L.building) {   // Häuser in Portionen (Innenhöfe laufen andersherum und bleiben frei)
    let P = []; const flush = () => {
      if (!P.length) return; pathPolys(g, P); P = [];
      g.strokeStyle = GRASS_ONLY; g.lineWidth = 7 * mU; g.stroke();
      g.fillStyle = NONE; g.fill();
      g.strokeStyle = NONE; g.lineWidth = 1.6 * mU; g.stroke();
    };
    for (const f of L.building.features) if (f.type === 3 && f.geom) { for (const p of classifyRings(f.geom)) P.push(p); if (P.length >= 60) flush(); }
    flush();
  }
  if (L.water) for (const f of L.water.features) {
    if (f.type !== 3 || !f.geom || f.props.brunnel === 'tunnel') continue;
    pathPolys(g, classifyRings(f.geom)); g.fillStyle = W && !f.basin ? GRASS_ONLY : NONE; g.fill('evenodd');   // Gras wächst die Böschung hinunter bis ans Wasser (world/vegetation.js)
  }
  if (L.aeroway) for (const f of L.aeroway.features) {
    if (!f.geom) continue;
    if (f.type === 3) { pathPolys(g, classifyRings(f.geom)); g.fillStyle = f.props.class === 'aerodrome' ? GRASS_ONLY : NONE; g.fill('evenodd'); }
    else if (f.type === 2 && f.props.class !== 'runway') { pathLines(g, f.geom); g.strokeStyle = NONE; g.lineWidth = 26 * mU; g.stroke(); }
  }
  if (c.flug) for (const F of c.flug.F) for (const b of F.b) { const P = (q) => [(q[0] - c.flug.mx0) * c.flug.s / k, (q[1] - c.flug.my0) * c.flug.s / k]; for (const [w, col] of [[b.w + (F.k > 1 ? 160 : 40), GRASS_ONLY], [b.w + (b.o < 2 && b.w > 27 ? 17 : 1), NONE]]) { g.strokeStyle = col; g.lineWidth = w * mU; g.beginPath(); g.moveTo(...P(b.a)); g.lineTo(...P(b.b)); g.stroke(); } }
  for (const q of strokes.values()) { pathLines(g, q.parts); g.strokeStyle = q.col; g.lineWidth = q.w * mU; g.stroke(); }
  const img = g.getImageData(0, 0, S, S).data;
  const tree = new Uint8Array(N), bush = new Uint8Array(N), grass = new Uint8Array(N);
  const gf = GRASS_F[biome] || 1;
  for (let i = 0; i < N; i++) { tree[i] = img[i * 4]; bush[i] = img[i * 4 + 1]; grass[i] = Math.round(img[i * 4 + 2] * gf); }
  // Waldmantel: Büsche an Waldrändern (innen dicht, außen lockerer)
  for (let y = 2; y < S - 2; y++) for (let x = 2; x < S - 2; x++) {
    const i = y * S + x, t = tree[i];
    const nMin = Math.min(tree[i - 2], tree[i + 2], tree[i - 2 * S], tree[i + 2 * S]);
    const nMax = Math.max(tree[i - 2], tree[i + 2], tree[i - 2 * S], tree[i + 2 * S]);
    if (t >= 150 && nMin < 40 && grass[i] > 0) bush[i] = Math.max(bush[i], 190);
    else if (t < 40 && nMax >= 150 && bush[i] > 0) bush[i] = Math.max(bush[i], 110);
  }

  const TWm = c.tileM, ppm = S / TWm, pixA = (TWm / S) ** 2;
  const at = (arr, lx, lz) => arr[Math.min(S - 1, Math.max(0, Math.floor(lz * ppm))) * S + Math.min(S - 1, Math.max(0, Math.floor(lx * ppm)))];
  const rnd = c.rnd, hAt = c.hAt;
  const out = [];
  const maxTrees = c.maxTrees || 20000;
  // Bäume: gejittertes Raster, Dichte aus der Karte; bei Überschreitung des Budgets weiter auseinander und etwas größer
  let sumT = 0, sumB = 0;
  for (let i = 0; i < N; i++) { sumT += tree[i]; sumB += bush[i]; }
  const A_T = 50, A_B = 15;
  const aT = A_T * Math.max(1, sumT / 255 * pixA / A_T / maxTrees);
  const growT = Math.min(1.25, Math.sqrt(aT / A_T));
  const lat = Math.abs(c.lat || 50);
  const conShare = biome === 'arctic' ? 0.9 : biome !== 'temperate' ? 0.25 : lat > 58 ? 0.78 : lat > 50 ? 0.45 : lat > 44 ? 0.32 : 0.25;
  const warm = biome !== 'temperate' && biome !== 'arctic';
  let st = Math.sqrt(aT), n = Math.ceil(TWm / st), count = 0;
  for (let j = 0; j < n && count < maxTrees; j++) for (let i = 0; i < n; i++) {
    const lx = (i + rnd()) * st, lz = (j + rnd()) * st, r0 = rnd();
    if (lx >= TWm || lz >= TWm) continue;
    const d = at(tree, lx, lz);
    if (d === 0 || r0 * 255 >= d || (W && W.at(lx, lz) < 0.7)) continue;
    const wx = c.wx0 + lx, wz = c.wz0 + lz, r = rnd();
    let type, h;
    if (d >= 150) {
      if (vnoise(wx / 420, wz / 420, 11) < conShare) {
        type = vnoise(wx / 650, wz / 650, 23) < 0.58 ? (r < 0.88 ? VT.SPRUCE : r < 0.95 ? VT.BIRCH : VT.BROAD) : (r < 0.86 ? VT.PINE : r < 0.94 ? VT.BIRCH : VT.SPRUCE);
      } else {
        type = r < 0.6 ? VT.BROAD : r < 0.8 ? VT.OAK : r < 0.91 ? VT.BIRCH : VT.SPRUCE;
      }
      h = (type === VT.SPRUCE ? 22 : type === VT.PINE ? 20 : type === VT.BIRCH ? 16 : 20) * (0.75 + rnd() * 0.45);
    } else {
      type = r < 0.48 ? VT.BROAD : r < 0.7 ? VT.OAK : r < 0.81 ? VT.BIRCH : r < 0.91 ? VT.SPRUCE : VT.POPLAR;
      h = (type === VT.POPLAR ? 21 : type === VT.SPRUCE ? 13 : 12) * (0.68 + rnd() * 0.5);
    }
    if (warm && (type === VT.SPRUCE || type === VT.BIRCH)) type = VT.PINE;
    out.push(lx, hAt(lx, lz) - 0.3, lz, h * growT, type);
    count++;
  }
  // Büsche
  const maxBush = Math.round(maxTrees * 0.6);
  const aB = A_B * Math.max(1, sumB / 255 * pixA / A_B / maxBush);
  st = Math.sqrt(aB); n = Math.ceil(TWm / st); count = 0;
  for (let j = 0; j < n && count < maxBush; j++) for (let i = 0; i < n; i++) {
    const lx = (i + rnd()) * st, lz = (j + rnd()) * st, r0 = rnd();
    if (lx >= TWm || lz >= TWm) continue;
    const d = at(bush, lx, lz);
    if (d === 0 || r0 * 255 >= d || (W && W.at(lx, lz) < 0.9)) continue;
    out.push(lx, hAt(lx, lz) - 0.15, lz, 1.1 + rnd() * rnd() * 2.6, VT.BUSH);
    count++;
  }
  // Obstwiesen/Plantagen: Reihen entlang der längsten Kante
  for (const polys of orchards) for (const p of polys) {
    const o = p.outer;
    let best = 0, ax = 1, ay = 0;
    for (let i = 0; i < o.length; i += 2) {
      const j = (i + 2) % o.length, dx = o[j] - o[i], dy = o[j + 1] - o[i + 1], l = dx * dx + dy * dy;
      if (l > best) { best = l; const q = Math.sqrt(l); ax = dx / q; ay = dy / q; }
    }
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let i = 0; i < o.length; i += 2) { const u = o[i] * ax + o[i + 1] * ay, v = -o[i] * ay + o[i + 1] * ax; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const du = 5 * mU, dv = 7 * mU;
    if ((u1 - u0) / du * (v1 - v0) / dv > 6000) continue;
    for (let v = v0 + dv / 2; v < v1; v += dv) for (let u = u0 + du / 2; u < u1; u += du) {
      const x = u * ax - v * ay, y = u * ay + v * ax;
      if (!inPoly(p, x, y)) continue;
      const lx = x * k, lz = y * k;
      if (lx < 0 || lz < 0 || lx >= TWm || lz >= TWm || at(tree, lx, lz) === 0 || rnd() < 0.06 || (W && W.at(lx, lz) < 1.5)) continue;
      out.push(lx, hAt(lx, lz) - 0.2, lz, 4.2 + rnd() * 2.2, VT.FRUIT);
    }
  }
  // Straßenbäume (aus dem Straßenbau; Typ + 8 = entfällt, wenn OSM echte Baumstandorte liefert)
  const stt = c.streetTrees;
  if (stt) for (let i = 0; i < stt.length; i += 5) {
    const r = rnd();
    out.push(stt[i], Math.max(stt[i + 1] - 0.1, hAt(stt[i], stt[i + 2])), stt[i + 2], 7.5 + stt[i + 3] * 7, 8 + (r < 0.7 ? VT.BROAD : r < 0.9 ? VT.OAK : VT.BIRCH));
  }
  return { veg: new Float32Array(out), grass };
}
