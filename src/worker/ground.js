// Bodentextur einer Kachel (Landnutzung, Wald, Felder, Wasser, Straßen) per OffscreenCanvas
import { fillet, roundness } from '../shared/fillet.js';
import { hash32 } from '../shared/geo.js';
import { classifyRings } from './mvt.js';

const BASE = {
  temperate: '#74864c', outback: '#b0683f', desert: '#d0b07c', arid: '#b3a075', arctic: '#e4eaec',
};
const FIELD = {
  temperate: ['#9b9a58', '#84934c', '#b0a266', '#71894a', '#b9a970', '#8d9b54', '#647f42', '#a8945a', '#7f6b4c', '#8e7a53', '#6c8546', '#9e9156', '#75603f'],
  outback: ['#b9743f', '#a9653a', '#c08048'],
  desert: ['#cfb27d', '#c7a570'],
  arid: ['#b8a676', '#a99c6c', '#c2ae7c'],
  arctic: ['#d9e0e2'],
};
const LANDCOVER = { wood: '#5a5a38', forest: '#5a5a38', scrub: '#667341', heath: '#75704a', grass: '#748948', grassland: '#7c8c4c', meadow: '#7b8e4b', park: '#6b8545', garden: '#6b8448', recreation_ground: '#738a49', village_green: '#718949', allotments: '#6d7f48', golf_course: '#6a8a45', flowerbed: '#77804e', wetland: '#66794f', sand: '#d6c69b', beach: '#dccda3', ice: '#eef4f7', glacier: '#eef4f7', rock: '#8c7d6e', bare_rock: '#8c7d6e', scree: '#9c8d7c', farmland: null, orchard: '#76884a', vineyard: '#7f8850', plant_nursery: '#6f7f4a' };
// Siedlungsflächen: Grünflächen; wie viel davon gepflastert ist, richtet sich nach der Bebauungsdichte (siehe paved)
const LAWN = '#6d8147';
const LANDUSE = {
  residential: LAWN, suburb: LAWN, neighbourhood: LAWN, quarter: LAWN, commercial: '#6b6965', retail: '#696763', industrial: '#6c6a65',
  railway: '#76716a', cemetery: '#6d8450', military: '#838668', quarry: '#8f8877', stadium: '#6f8c4c', pitch: '#5f8a46',
  school: '#7b8559', university: '#7a8658', college: '#7a8658', hospital: '#76855a', playground: '#a39a72', theme_park: '#8a8f68',
  zoo: '#768856', garages: '#6e6c67', dam: '#8f8f8f', track: '#a4664e', bus_station: '#6b6965', library: '#838570', kindergarten: '#7b8a55', community_centre: '#848470',
};
// Anteil Pflaster je Nutzung: [ab Dichte, voll bei Dichte, höchstens]
const PAVED = { residential: [0.62, 0.95, 0.92], suburb: [0.62, 0.95, 0.92], neighbourhood: [0.62, 0.95, 0.92], quarter: [0.62, 0.95, 0.92], school: [0.3, 0.8, 0.6], university: [0.4, 0.9, 0.7], college: [0.4, 0.9, 0.7], hospital: [0.4, 0.9, 0.7] };

let noiseCanvas = null;
function noise() {
  if (noiseCanvas) return noiseCanvas;
  const S = 256;
  noiseCanvas = new OffscreenCanvas(S, S);
  const ctx = noiseCanvas.getContext('2d');
  const img = ctx.createImageData(S, S);
  // Mehrstufiges Wertrauschen
  const base = new Float32Array(S * S);
  for (const [f, a] of [[8, 0.5], [32, 0.3], [128, 0.2]]) {
    const g = new Float32Array((f + 1) * (f + 1));
    for (let i = 0; i < g.length; i++) g[i] = hash32(i, f, 7);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const fx = x / S * f, fy = y / S * f, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const gi = (a, b) => g[(b % f) * (f + 1) + (a % f)];
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const v = (gi(ix, iy) * (1 - sx) + gi(ix + 1, iy) * sx) * (1 - sy) + (gi(ix, iy + 1) * (1 - sx) + gi(ix + 1, iy + 1) * sx) * sy;
      base[y * S + x] += v * a;
    }
  }
  for (let i = 0; i < S * S; i++) {
    const v = Math.max(0, Math.min(255, base[i] * 255 + (hash32(i, 3) - 0.5) * 40));
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return noiseCanvas;
}

function pathPolys(ctx, polys) {
  ctx.beginPath();
  for (const p of polys) {
    for (const ring of [p.outer, ...p.holes]) {
      ctx.moveTo(ring[0], ring[1]);
      for (let i = 2; i < ring.length; i += 2) ctx.lineTo(ring[i], ring[i + 1]);
      ctx.closePath();
    }
  }
}

function pathLines(ctx, parts) {
  ctx.beginPath();
  for (const part of parts) {
    ctx.moveTo(part[0], part[1]);
    for (let i = 2; i < part.length; i += 2) ctx.lineTo(part[i], part[i + 1]);
  }
}

// Hauptrichtung (längste Kante) und Ausdehnung quer/längs dazu
function frame(p) {
  const o = p.outer; let best = 0, ax = 1, ay = 0;
  for (let i = 0; i < o.length; i += 2) { const j = (i + 2) % o.length, dx = o[j] - o[i], dy = o[j + 1] - o[i + 1], l = dx * dx + dy * dy; if (l > best) { best = l; const q = Math.sqrt(l); ax = dx / q; ay = dy / q; } }
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let i = 0; i < o.length; i += 2) { const u = o[i] * ax + o[i + 1] * ay, v = -o[i] * ay + o[i + 1] * ax; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  return { ax, ay, u0, u1, v0, v1 };
}
// Pflanzreihen (Wein, Obst, Baumschule)
function rows(ctx, p, gap, col, a) {
  const f = frame(p); if ((f.v1 - f.v0) / gap > 900) return;
  ctx.save(); pathPolys(ctx, [p]); ctx.clip('evenodd'); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = gap * 0.5; ctx.lineCap = 'butt'; ctx.beginPath();
  for (let v = f.v0; v < f.v1; v += gap) { ctx.moveTo(f.u0 * f.ax - v * f.ay, f.u0 * f.ay + v * f.ax); ctx.lineTo(f.u1 * f.ax - v * f.ay, f.u1 * f.ay + v * f.ax); }
  ctx.stroke(); ctx.restore();
}
// Fläche über den Kachelrand hinweg: Ursprung und Richtung kommen von einer Kante, die den Rand kreuzt – die sehen beide Kacheln gleich
function sharedFrame(p, E) {
  const o = p.outer; let b = null;
  for (let i = 0; i < o.length; i += 2) {
    const j = (i + 2) % o.length, dx = o[j] - o[i], dy = o[j + 1] - o[i + 1];
    for (const c of [0, E]) for (const k of [0, 1]) {
      const a = o[i + k] - c, e = o[j + k] - c; if (a * e >= 0) continue; const s = o[i + 1 - k] + (k ? dx : dy) * a / (a - e); if (s < 0 || s > E) continue;
      const key = k * 1e9 + c * 1e4 + s; if (!b || key < b.key) { const l = Math.hypot(dx, dy) * ((k ? dy : dx) < 0 ? -1 : 1); b = { key, x: k ? s : c, y: k ? c : s, ax: dx / l, ay: dy / l }; }
    }
  }
  if (!b) return null; let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let i = 0; i < o.length; i += 2) { const x = o[i] - b.x, y = o[i + 1] - b.y, u = x * b.ax + y * b.ay, v = -x * b.ay + y * b.ax; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  return Object.assign(b, { u0, u1, v0, v1 });
}
// Ackerland: in Flurstücke geteilt, je Feld eigene Frucht, Saatrichtung, Fahrgassen; Raine dazwischen
function farmland(ctx, p, fields, mU, tx, ty, E, id) {
  const S = sharedFrame(p, E), f = S || frame(p), ox = S ? S.x : 0, oy = S ? S.y : 0, n = (id || 0) % 1000003;   // id: OSM-Kennung, in allen Kacheln gleich
  const h = S ? (a, b, c = 0) => hash32(n + a * 131, b * 97 + 5, c) : (a, b, c = 0) => hash32(Math.round(p.outer[0]) + a * 131 + tx, Math.round(p.outer[1]) + b * 97 + ty, c), { ax, ay } = f;
  const P = (u, v) => [ox + u * ax - v * ay, oy + u * ay + v * ax];
  const quad = (u0, u1, v0, v1) => { ctx.beginPath(); ctx.moveTo(...P(u0, v0)); ctx.lineTo(...P(u1, v0)); ctx.lineTo(...P(u1, v1)); ctx.lineTo(...P(u0, v1)); ctx.closePath(); };
  ctx.save(); pathPolys(ctx, [p]); ctx.clip('evenodd'); ctx.lineCap = 'butt';
  const small = (f.u1 - f.u0) * (f.v1 - f.v0) < 9e4 * mU * mU;
  // Stücke am Kachelrand tragen die Frucht, die sich allein aus der Kennung der Fläche ergibt: So passt sie zur Nachbarkachel
  const cuts = (Q, c) => { const a = Q.map(q => q[c]), lo = Math.min(...a), hi = Math.max(...a); return (lo < 1 && hi > -1) || (lo < E + 1 && hi > E - 1); };
  const parcel = (i, j, u, du, v, dv) => {
    const Q = [P(u, v), P(u + du, v), P(u + du, v + dv), P(u, v + dv)], rim = cuts(Q, 0) || cuts(Q, 1), q = rim ? hash32(n, 17, 3) : h(i, j, 3), g = rim ? hash32(n, 29, 4) : h(i, j, 4);
    ctx.globalAlpha = 1; ctx.fillStyle = fields[Math.floor(q * fields.length)]; quad(u, u + du, v, v + dv); ctx.fill();
    const lines = (gap, w, col, a) => { ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); for (let o = v + gap / 2; o < v + dv; o += gap) { ctx.moveTo(...P(u, o)); ctx.lineTo(...P(u + du, o)); } ctx.stroke(); };
    const row = (2.6 + g * 3.4) * mU; lines(row, row * 0.42, '#2b2410', 0.12);
    if (g > 0.3) lines(24 * mU, 0.9 * mU, '#5b4a33', 0.3);
    ctx.globalAlpha = 0.55; ctx.strokeStyle = '#66733f'; ctx.lineWidth = 2.6 * mU; quad(u, u + du, v, v + dv); ctx.stroke();
  };
  const wide = (i) => (60 + h(i, 1) * 150) * mU, long = (i, j) => (170 + h(i, j, 2) * 330) * mU;
  if (S) {
    // Streifen und Stücke vom gemeinsamen Ursprung aus in beide Richtungen
    const strip = (i, v, dv) => { let u = -h(i, 0, 6) * long(i, 0); for (let j = 0, a = u; a < f.u1 && j < 40; j++) { const du = long(i, j); if (a + du > f.u0) parcel(i, j, a, du, v, dv); a += du; } for (let j = -1, a = u; a > f.u0 && j > -40; j--) { const du = long(i, j); a -= du; if (a < f.u1) parcel(i, j, a, du, v, dv); } };
    for (let i = 0, v = 0; v < f.v1 && i < 60; i++) { const dv = wide(i); if (v + dv > f.v0) strip(i, v, dv); v += dv; }
    for (let i = -1, v = 0; v > f.v0 && i > -60; i--) { const dv = wide(i); v -= dv; if (v < f.v1) strip(i, v, dv); }
  } else for (let v = f.v0, i = 0; v < f.v1 && i < 60; i++) {
    const dv = small ? f.v1 - f.v0 + 1 : wide(i);
    for (let u = f.u0, j = 0; u < f.u1 && j < 40; j++) { const du = small ? f.u1 - f.u0 + 1 : long(i, j); parcel(i, j, u, du, v, dv); u += du; }
    v += dv;
  }
  ctx.restore();
  pathPolys(ctx, [p]); ctx.globalAlpha = 0.5; ctx.strokeStyle = '#5c6a38'; ctx.lineWidth = 3.4 * mU; ctx.stroke(); ctx.globalAlpha = 1;
}

// Straßenstück (Kacheleinheiten) wie die Fahrbahn runden
function rounded(part, k, E, prof) {
  const P = []; for (let i = 0; i < part.length; i += 2) P.push([part[i] * k, part[i + 1] * k]);
  const o = roundness(prof), m = o.tmax + 2, at = (q) => P[q][0] < m || P[q][1] < m || P[q][0] > E * k - m || P[q][1] > E * k - m;
  return fillet(P, o, at).flatMap(q => [q[0] / k, q[1] / k]);
}

export function paintGround(T, size, E, k, biome, tileX, tileY, rails3d = false, plots = null, edges = [], bed = null, dikes = null, flug = null) {
  const cv = new OffscreenCanvas(size, size);
  const ctx = cv.getContext('2d');
  const sc = size / E;
  const mU = 1 / k; // Einheiten pro Meter
  ctx.fillStyle = BASE[biome] || BASE.temperate;
  ctx.fillRect(0, 0, size, size);
  ctx.setTransform(sc, 0, 0, sc, 0, 0);
  const L = T.layers;
  const fields = FIELD[biome] || FIELD.temperate;
  const polysOf = (f) => (f.type === 3 && f.geom) ? classifyRings(f.geom) : null;
  // Dichte Stadt ohne eingetragene Nutzung: Pflaster statt Wiese (Parks und Grünflächen kommen darüber)
  const pave = plots && biome !== 'arctic' ? pavedMask(plots, [115, 114, 111]) : null;
  if (pave) { ctx.globalAlpha = 0.95; ctx.drawImage(pave, 0, 0, E, E); ctx.globalAlpha = 1; }

  // Landbedeckung
  if (L.landcover) for (const f of L.landcover.features) {
    const polys = polysOf(f); if (!polys) continue;
    const cls = f.props.class, sub = f.props.subclass;
    const col = LANDCOVER[sub] !== undefined ? LANDCOVER[sub] : LANDCOVER[cls];
    if (cls === 'farmland' && !(sub === 'orchard' || sub === 'vineyard' || sub === 'plant_nursery') || col === null) { for (const p of polys) farmland(ctx, p, fields, mU, tileX, tileY, E, f.id); continue; }
    pathPolys(ctx, polys); ctx.fillStyle = col || '#748948'; ctx.fill('evenodd');
    if (sub === 'vineyard' || sub === 'orchard' || sub === 'plant_nursery') for (const p of polys) rows(ctx, p, (sub === 'vineyard' ? 2.4 : 5) * mU, sub === 'vineyard' ? '#4f6a2f' : '#5d7a3a', 0.6);
  }
  // Landnutzung (Wohngebiete zuerst, kleinere Nutzungen darüber)
  const arid = biome !== 'temperate' && biome !== 'arctic';
  if (L.landuse) for (const f of L.landuse.features) {
    const polys = polysOf(f); if (!polys) continue;
    const cls = f.props.class; let col = LANDUSE[cls];
    if (!col) continue;
    if (arid && col === LAWN) col = '#b5a27c';
    pathPolys(ctx, polys); ctx.fillStyle = col; ctx.fill('evenodd');
    const pv = pave && PAVED[cls];
    if (pv) { ctx.save(); ctx.clip('evenodd'); ctx.globalAlpha = pv[2]; ctx.drawImage(pave, 0, 0, E, E); ctx.restore(); }
    if (cls === 'pitch') {   // Spielfeld: Mähstreifen und Linien
      const o = polys[0].outer; if (polys[0].area * k * k > 1500) { ctx.save(); pathPolys(ctx, polys); ctx.clip('evenodd'); let ax = o[2] - o[0], ay = o[3] - o[1]; const l = Math.hypot(ax, ay) || 1; ax /= l; ay /= l; ctx.globalAlpha = 0.1; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5 * mU; ctx.beginPath(); for (let q = -30; q < 30; q++) { const x = o[0] + ax * q * 10 * mU, y = o[1] + ay * q * 10 * mU; ctx.moveTo(x + ay * 300 * mU, y - ax * 300 * mU); ctx.lineTo(x - ay * 300 * mU, y + ax * 300 * mU); } ctx.stroke(); ctx.restore(); ctx.globalAlpha = 0.75; pathPolys(ctx, polys); ctx.strokeStyle = '#eee'; ctx.lineWidth = 0.5 * mU; ctx.stroke(); ctx.globalAlpha = 1; }
    }
  }
  // Parks
  if (L.park) for (const f of L.park.features) {
    const polys = polysOf(f); if (!polys) continue;
    pathPolys(ctx, polys); ctx.fillStyle = f.props.class === 'national_park' || f.props.class === 'nature_reserve' ? 'rgba(80,120,60,0.12)' : '#6c8747'; ctx.fill('evenodd');
  }
  // Flughafen
  if (L.aeroway) for (const f of L.aeroway.features) {
    const c = f.props.class, gross = flug ? Math.max(...flug.F.map(q => q.k)) : 2; if (gross < 1 && c !== 'aerodrome' && c !== 'helipad') continue;
    if (f.type === 3) { const polys = polysOf(f); if (!polys) continue; pathPolys(ctx, polys); ctx.fillStyle = c === 'aerodrome' ? (arid ? '#b9a883' : biome === 'arctic' ? '#8c8f78' : '#7f9058') : gross > 1 ? '#8f8d88' : '#6f6f6e'; ctx.fill('evenodd'); }
    else if (f.type === 2 && !(flug && c === 'runway')) { pathLines(ctx, f.geom); ctx.strokeStyle = '#66686a'; ctx.lineWidth = (c === 'runway' ? 45 : gross > 2 ? 24 : gross > 1 ? 18 : 10) * mU; ctx.lineCap = 'butt'; ctx.stroke(); }
  }
  // Start- und Landebahnen in echter Breite; Graspisten als gemähte Streifen
  if (flug) for (const F of flug.F) for (const b of F.b) {
    const P = (q) => [(q[0] - flug.mx0) * flug.s / k, (q[1] - flug.my0) * flug.s / k], a = P(b.a), e = P(b.b), zug = (w, col, al) => { ctx.globalAlpha = al; ctx.strokeStyle = col; ctx.lineWidth = w * mU; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...e); ctx.stroke(); ctx.globalAlpha = 1; };
    if (Math.max(a[0], e[0]) < -E * 0.1 || Math.min(a[0], e[0]) > E * 1.1 || Math.max(a[1], e[1]) < -E * 0.1 || Math.min(a[1], e[1]) > E * 1.1) continue;
    if (b.o < 2) { if (b.w > 27) zug(b.w + (b.w > 43 ? 15 : 6), '#5f6163', 1); zug(b.w, b.o ? '#8d8b86' : '#626466', 1); } else if (b.o === 2) { zug(b.w, arid ? '#a59a6c' : '#8a9f58', 0.75); } else zug(b.w, arid ? '#b0906a' : '#94866c', 0.8);
  }
  // Rauschen für Struktur
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.35;
  const pat = ctx.createPattern(noise(), 'repeat');
  ctx.fillStyle = pat;
  ctx.save(); ctx.scale(size / 512, size / 512); ctx.fillRect(0, 0, 512, 512); ctx.restore();
  ctx.globalAlpha = 0.25;
  ctx.save(); ctx.scale(size / 2048, size / 2048); ctx.fillRect(0, 0, 2048, 2048); ctx.restore();
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.setTransform(sc, 0, 0, sc, 0, 0);

  // Gewässer: Boden unter dem Wasser (das Wasser selbst ist eine eigene Fläche, water.js)
  if (bed) {
    const c = new OffscreenCanvas(bed.n, bed.n), q = c.getContext('2d'), im = q.createImageData(bed.n, bed.n), u = E / (bed.n - 1); im.data.set(bed.data); q.putImageData(im, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.drawImage(c, -u / 2, -u / 2, bed.n * u, bed.n * u);
  } else {   // ferne Kacheln. Erst alle Ränder, dann alle Flächen: Geteilte Flüsse bekommen keine Naht
    const wet = (L.water ? L.water.features : []).filter(f => !f.basin && f.props.brunnel !== 'tunnel').map(f => [f, polysOf(f)]).filter(q => q[1]), ways = (L.waterway ? L.waterway.features : []).filter(f => f.type === 2 && f.geom && f.props.brunnel !== 'tunnel');
    const wide = (c) => c === 'river' ? 9 : c === 'canal' ? 7 : c === 'stream' ? 4.4 : 3; ctx.lineCap = ctx.lineJoin = 'round';
    for (const [w, col, sand, wide1] of [[7, 'rgba(94,98,58,0.4)', 'rgba(203,187,146,0.55)', 26], [3.2, 'rgba(92,84,58,0.6)', '#c9b78c', 15]]) {
      for (const [f, polys] of wet) { const sea = f.props.class === 'ocean'; pathPolys(ctx, polys); ctx.strokeStyle = sea ? sand : col; ctx.lineWidth = (sea ? wide1 : w) * mU; ctx.stroke(); }
      for (const f of ways) { pathLines(ctx, f.geom); ctx.strokeStyle = col; ctx.lineWidth = (wide(f.props.class) + w * 0.4) * mU; ctx.stroke(); }
    }
    for (const [f, polys] of wet) { pathPolys(ctx, polys); ctx.fillStyle = f.props.class === 'ocean' ? '#a8976f' : '#57513c'; ctx.fill('evenodd'); }
    for (const f of ways) { pathLines(ctx, f.geom); ctx.strokeStyle = '#57513c'; ctx.lineWidth = (wide(f.props.class) - 1.4) * mU; ctx.stroke(); }
  }
  // Deiche: Gras bis zum Fuß, vom Mähen etwas heller; an der Krone ein Trampelpfad
  if (dikes) {
    const cols = biome === 'temperate' ? ['#6f8a45', '#7b9450'] : biome === 'arctic' ? ['#cfd8d6', '#dbe2e2'] : ['#8d8a55', '#9a9560'];
    for (const [i, a] of [[0, 1], [1, 0.45]]) { ctx.globalAlpha = a; ctx.fillStyle = cols[i]; ctx.beginPath(); for (const p of dikes.shapes(i)) { ctx.moveTo(p[0] * mU, p[1] * mU); for (let q = 2; q < p.length; q += 2) ctx.lineTo(p[q] * mU, p[q + 1] * mU); ctx.closePath(); } ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  // Dichte Stadt: zwischen Gehweg und Hauswand ist alles gepflastert
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [u0, extra, al] of [[0.6, 2.2, 0.55], [0.7, 6, 0.95]]) {
    ctx.beginPath(); let any = false, lw = 0;
    const flush = () => { if (any) { ctx.globalAlpha = al; ctx.strokeStyle = arid ? '#a3977f' : '#7d7b77'; ctx.lineWidth = lw * mU; ctx.stroke(); } ctx.beginPath(); any = false; };
    for (const e of [...edges].sort((a, b) => a.prof.width - b.prof.width)) {
      if (!e.sw || e.urb < u0) continue;
      const w = Math.round(e.prof.width + 2 * (Math.max(e.sw[0], e.sw[1]) + extra)); if (w !== lw) { flush(); lw = w; }
      any = true; ctx.moveTo(e.x[0] * mU, e.z[0] * mU); for (let i = 1; i < e.x.length; i++) ctx.lineTo(e.x[i] * mU, e.z[i] * mU);
    }
    flush();
  }
  // Plätze: helles Pflaster
  ctx.globalAlpha = 1;
  if (T.plazas.length) { pathPolys(ctx, T.plazas); ctx.fillStyle = arid ? '#b9ab8e' : '#908c85'; ctx.fill('evenodd'); ctx.strokeStyle = 'rgba(70,66,60,0.35)'; ctx.lineWidth = 0.7 * mU; ctx.stroke(); }
  // Um die Häuser: gepflasterte Wege und Terrassen, Zufahrten zur Straße, dunkler Rand an der Wand
  if (plots) {
    const U = mU;
    const ringPath = (r) => { ctx.moveTo(r[0] * U, r[1] * U); for (let i = 2; i < r.length; i += 2) ctx.lineTo(r[i] * U, r[i + 1] * U); ctx.closePath(); };
    ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
    const pv = arid ? '#a3977f' : '#7a7873';
    ctx.strokeStyle = pv; ctx.fillStyle = pv; ctx.globalAlpha = 0.85; ctx.lineWidth = 3.2 * U;
    ctx.beginPath(); for (const b of plots.list) if (!b.minH && b.area > 30) ringPath(b.outer); ctx.stroke();
    ctx.beginPath(); for (const b of plots.list) if (b.roof) ringPath(b.outer); ctx.fill();   // unter Straßendächern ist gepflastert
    // Zufahrten (yards.js legt das Pflaster darüber; hier nur für die Ferne)
    ctx.globalAlpha = 0.9; ctx.lineWidth = 2.6 * U; ctx.beginPath();
    for (const b of plots.list) if (b.drive) { ctx.moveTo(b.drive[0] * U, b.drive[1] * U); ctx.lineTo(b.drive[2] * U, b.drive[3] * U); }
    ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(46,42,36,0.5)'; ctx.strokeStyle = 'rgba(40,38,34,0.3)'; ctx.lineWidth = 1.7 * U;
    ctx.beginPath(); for (const b of plots.list) if (!b.minH && !b.roof) ringPath(b.outer); ctx.fill(); ctx.stroke();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  }
  // Bahnstrecken: grauer Schotterstreifen; was als 3D-Gleis gebaut wird (tracks.js), liegt darüber
  ctx.lineCap = 'butt';
  const track3d = (rl) => rails3d && /^(rail|light_rail|subway|tram|narrow_gauge|preserved)$/.test(rl.props.subclass);
  for (const [w, al] of [[10, 0.45], [6.6, 0.95]]) { ctx.globalAlpha = al; ctx.strokeStyle = '#7b766f'; ctx.lineWidth = w * mU; ctx.beginPath(); for (const rl of T.rails) if (track3d(rl) && rl.props.subclass !== 'tram' && rl.brunnel !== 'bridge') for (const p of rl.parts) { ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); } ctx.stroke(); }
  ctx.globalAlpha = 1;
  for (const rl of T.rails) {
    if (track3d(rl)) continue;
    pathLines(ctx, rl.parts);
    ctx.strokeStyle = '#6a625a'; ctx.lineWidth = 3.2 * mU; ctx.stroke();
    ctx.strokeStyle = '#8e8a86'; ctx.lineWidth = 0.6 * mU; ctx.setLineDash([0.4 * mU, 0.6 * mU]); ctx.stroke(); ctx.setLineDash([]);
  }
  // Straßen (Unterlage; die 3D-Fahrbahn liegt darüber)
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const byRank = T.roads.filter(r => r.brunnel !== 'tunnel' && r.brunnel !== 'bridge').sort((a, b) => (a.prof ? a.prof.rank : 0) - (b.prof ? b.prof.rank : 0) || (a.prof ? a.prof.width - b.prof.width : 0));
  let col = '', lw = 0, parts = [];   // gleiche Farbe und Breite: ein gemeinsamer Pfad
  const flush = () => { if (parts.length) { pathLines(ctx, parts); ctx.strokeStyle = col; ctx.lineWidth = lw * mU; ctx.stroke(); } parts = []; };
  for (const r of byRank) {
    const c = r.prof ? (r.prof.slot === 5 ? '#94825f' : '#5e5d5a') : r.props.class === 'path' ? 'rgba(158,148,126,0.85)' : r.props.class === 'pier' ? '#9b9488' : '', w = r.prof ? r.prof.width + 1.2 : c === '#9b9488' ? 5 : 2;
    if (!c) continue; if (c !== col || w !== lw) { flush(); col = c; lw = w; }
    for (const p of r.parts) parts.push(r.prof ? rounded(p, k, E, r.prof) : p);   // Anstrich folgt den gerundeten Fahrbahnen
  }
  flush();
  return cv;
}

// Pflasteranteil als kleines Bild (weich vergrößert): nach Bebauungsdichte, mit Flecken
export function pavedMask(plots, col) {
  const S = 192, cv = new OffscreenCanvas(S, S), c = cv.getContext('2d', { willReadFrequently: true }), img = c.createImageData(S, S), st = plots.size / S, ox = (plots.tx || 0) * S, oy = (plots.ty || 0) * S;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = plots.urbanAt((i + 0.5) * st, (j + 0.5) * st), n = (hash32((ox + i) >> 2, (oy + j) >> 2, 5) - 0.5) * 0.36;
    // Viele kleine Häuschen (Ferienhütten, Kleingärten) machen noch keine Stadt: gepflastert ist nur, wo auch viel Fläche überbaut ist
    const t = Math.max(0, Math.min(1, (u + n - 0.7) / 0.08)) * (u > 0.5 ? Math.max(0, Math.min(1, (plots.coverAt((i + 0.5) * st, (j + 0.5) * st) - 0.12) / 0.07)) : 0), q = (j * S + i) * 4, v = (hash32(ox + i, oy + j, 9) - 0.5) * 9;
    img.data[q] = col[0] + v; img.data[q + 1] = col[1] + v; img.data[q + 2] = col[2] + v; img.data[q + 3] = 255 * t * t * (3 - 2 * t);
  }
  c.putImageData(img, 0, 0);
  return cv;
}
