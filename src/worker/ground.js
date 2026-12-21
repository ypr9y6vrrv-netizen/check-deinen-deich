// Bodentextur einer Kachel (Landnutzung, Wald, Felder, Wasser, Straßen) per OffscreenCanvas
import { hash32 } from '../shared/geo.js';
import { classifyRings } from './mvt.js';

const BASE = {
  temperate: '#7f9358', outback: '#b5653a', desert: '#d2b07a', arid: '#b9a678', arctic: '#e9eef0',
};
const FIELD = {
  temperate: ['#a5a15e', '#8f9f52', '#b8a96c', '#7e994e', '#c4b47a', '#9aa85a', '#6f8c47', '#b39d5f', '#8a7552', '#9b8458', '#77914a', '#a8995c'],
  outback: ['#b9743f', '#a9653a', '#c08048'],
  desert: ['#cfb27d', '#c7a570'],
  arid: ['#b8a676', '#a99c6c', '#c2ae7c'],
  arctic: ['#d9e0e2'],
};
const LANDCOVER = { wood: '#3d5a2c', forest: '#3d5a2c', grass: '#86a35a', wetland: '#6c8b66', sand: '#d9c89a', beach: '#e2d3a5', ice: '#eef4f7', rock: '#8e8b85', bare_rock: '#8e8b85', scree: '#a29d95', farmland: null };
const LANDUSE = {
  residential: '#a9a497', suburb: '#a9a497', neighbourhood: '#a9a497', commercial: '#a39f9c', retail: '#a89c99', industrial: '#9b9aa0',
  railway: '#8f8a82', cemetery: '#7f9e6a', military: '#9a9b86', quarry: '#b2aca2', stadium: '#7aa660', pitch: '#6ea85a',
  school: '#b1a998', university: '#b1a998', college: '#b1a998', hospital: '#b3a8a4', playground: '#8bb06a', theme_park: '#9cb57a',
  zoo: '#8aa96a', garages: '#9a978f', dam: '#8f8f8f', track: '#9c7d5e', bus_station: '#9a978f', library: '#b1a998', kindergarten: '#b1a998',
};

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

export function paintGround(T, size, E, k, biome, tileX, tileY, rails3d = false) {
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

  // Landbedeckung
  if (L.landcover) for (const f of L.landcover.features) {
    const polys = polysOf(f); if (!polys) continue;
    const cls = f.props.class, sub = f.props.subclass;
    let col = LANDCOVER[sub] !== undefined ? LANDCOVER[sub] : LANDCOVER[cls];
    if (cls === 'farmland' || col === null) col = fields[Math.floor(hash32(f.id || polys[0].outer[0], polys[0].outer[1], tileX) * fields.length)];
    if (!col) col = '#86a35a';
    pathPolys(ctx, polys); ctx.fillStyle = col; ctx.fill('evenodd');
    if (cls === 'farmland') {
      // Feldstruktur: Saatreihen bzw. Furchen (je Feld eigene Richtung und Abstand), Fahrgassen, dunklerer Ackerrand
      ctx.save(); ctx.clip('evenodd');
      const hf = hash32(f.id || 1, 3), hg = hash32(f.id || 1, 11);
      const ang = hf * Math.PI;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const b = polys[0].outer; let mnx = Infinity, mny = Infinity, mxx = -Infinity, mxy = -Infinity;
      for (let i = 0; i < b.length; i += 2) { mnx = Math.min(mnx, b[i]); mxx = Math.max(mxx, b[i]); mny = Math.min(mny, b[i + 1]); mxy = Math.max(mxy, b[i + 1]); }
      const cx = (mnx + mxx) / 2, cy = (mny + mxy) / 2, R = Math.hypot(mxx - mnx, mxy - mny) / 2 + 1;
      const row = (3 + hg * 5) * mU;
      const lines = (gap, w, col, a) => {
        ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w;
        ctx.beginPath();
        for (let o = -R; o < R; o += gap) { ctx.moveTo(cx + ca * -R - sa * o, cy + sa * -R + ca * o); ctx.lineTo(cx + ca * R - sa * o, cy + sa * R + ca * o); }
        ctx.stroke();
      };
      lines(row, row * 0.45, '#000', 0.13);                          // Reihen/Furchen
      lines(row * 6, row * 0.4, '#fff', 0.06);                        // hellere Bänder
      if (hg > 0.35) lines(18 * mU, 0.9 * mU, '#5b4a33', 0.25);       // Fahrgassen (Traktorspuren)
      ctx.restore();
      pathPolys(ctx, polys); ctx.globalAlpha = 0.28; ctx.strokeStyle = '#4f5a32'; ctx.lineWidth = 3.5 * mU; ctx.stroke();   // Ackerrand
      ctx.globalAlpha = 1;
    }
  }
  // Landnutzung
  if (L.landuse) for (const f of L.landuse.features) {
    const polys = polysOf(f); if (!polys) continue;
    const col = LANDUSE[f.props.class];
    if (!col) continue;
    pathPolys(ctx, polys); ctx.fillStyle = col; ctx.fill('evenodd');
  }
  // Parks
  if (L.park) for (const f of L.park.features) {
    const polys = polysOf(f); if (!polys) continue;
    pathPolys(ctx, polys); ctx.fillStyle = f.props.class === 'national_park' || f.props.class === 'nature_reserve' ? 'rgba(80,120,60,0.15)' : '#7da55c'; ctx.fill('evenodd');
  }
  // Flughafen
  if (L.aeroway) for (const f of L.aeroway.features) {
    if (f.type === 3) { const polys = polysOf(f); if (!polys) continue; pathPolys(ctx, polys); ctx.fillStyle = f.props.class === 'aerodrome' ? '#97a874' : '#707274'; ctx.fill('evenodd'); }
    else if (f.type === 2) { pathLines(ctx, f.geom); ctx.strokeStyle = '#6a6c6e'; ctx.lineWidth = (f.props.class === 'runway' ? 45 : 22) * mU; ctx.lineCap = 'butt'; ctx.stroke(); }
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

  // Wasser
  if (L.water) {
    for (const f of L.water.features) {
      const polys = polysOf(f); if (!polys) continue;
      if (f.props.brunnel === 'tunnel') continue;
      pathPolys(ctx, polys);
      ctx.fillStyle = '#3c6a86'; ctx.fill('evenodd');
      ctx.strokeStyle = 'rgba(200,190,160,0.5)'; ctx.lineWidth = 1.5 * mU; ctx.stroke();
    }
  }
  if (L.waterway) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const f of L.waterway.features) {
      if (f.type !== 2 || f.props.brunnel === 'tunnel') continue;
      const c = f.props.class;
      const w = c === 'river' ? 14 : c === 'canal' ? 10 : c === 'stream' ? 3 : 1.6;
      pathLines(ctx, f.geom); ctx.strokeStyle = '#3c6a86'; ctx.lineWidth = w * mU; ctx.stroke();
    }
  }
  // Gebäudeschatten (Ambient Occlusion am Boden)
  if (L.building) {
    ctx.fillStyle = 'rgba(40,38,35,0.45)'; ctx.strokeStyle = 'rgba(40,38,35,0.25)'; ctx.lineWidth = 2.5 * mU;
    for (const f of L.building.features) {
      const polys = polysOf(f); if (!polys) continue;
      pathPolys(ctx, polys); ctx.fill('evenodd'); ctx.stroke();
    }
  }
  // Bahnstrecken
  ctx.lineCap = 'butt';
  for (const rl of T.rails) {
    if (rails3d && rl.net) continue;   // als 3D-Gleis gebaut (transit.js)
    pathLines(ctx, rl.parts);
    ctx.strokeStyle = '#6a625a'; ctx.lineWidth = 3.2 * mU; ctx.stroke();
    ctx.strokeStyle = '#8e8a86'; ctx.lineWidth = 0.6 * mU; ctx.setLineDash([0.4 * mU, 0.6 * mU]); ctx.stroke(); ctx.setLineDash([]);
  }
  // Straßen (Unterlage; die 3D-Fahrbahn liegt darüber)
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const byRank = T.roads.filter(r => r.brunnel !== 'tunnel' && r.brunnel !== 'bridge').sort((a, b) => (a.prof ? a.prof.rank : 0) - (b.prof ? b.prof.rank : 0));
  for (const r of byRank) {
    if (!r.prof) {
      if (r.props.class === 'path') { pathLines(ctx, r.parts); ctx.strokeStyle = 'rgba(190,175,140,0.9)'; ctx.lineWidth = 1.6 * mU; ctx.stroke(); }
      else if (r.props.class === 'pier') { pathLines(ctx, r.parts); ctx.strokeStyle = '#9b9488'; ctx.lineWidth = 5 * mU; ctx.stroke(); }
      continue;
    }
    pathLines(ctx, r.parts);
    ctx.strokeStyle = r.prof.slot === 5 ? '#9f8a66' : '#4b4d50';
    ctx.lineWidth = (r.prof.width + 1.2) * mU; ctx.stroke();
  }
  return cv;
}

// Maske für Baumstandorte (Wald + Parks, ohne Straßen/Gebäude/Wasser)
export function treeMask(T, E, k) {
  const S = 256;
  const cv = new OffscreenCanvas(S, S);
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(S / E, 0, 0, S / E, 0, 0);
  const L = T.layers;
  const mU = 1 / k;
  let any = false;
  if (L.landcover) for (const f of L.landcover.features) {
    if (f.type !== 3 || !f.geom || f.props.class !== 'wood' && f.props.class !== 'forest') continue;
    pathPolys(ctx, classifyRings(f.geom)); ctx.fillStyle = '#fff'; ctx.fill('evenodd'); any = true;
  }
  if (L.park) for (const f of L.park.features) {
    if (f.type !== 3 || !f.geom) continue;
    if (f.props.class === 'national_park' || f.props.class === 'nature_reserve' || f.props.class === 'protected_area') continue;
    pathPolys(ctx, classifyRings(f.geom)); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill('evenodd'); any = true;
  }
  if (L.landuse) for (const f of L.landuse.features) {
    if (f.type !== 3 || !f.geom || f.props.class !== 'cemetery') continue;
    pathPolys(ctx, classifyRings(f.geom)); ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fill('evenodd'); any = true;
  }
  if (!any) return null;
  ctx.globalCompositeOperation = 'destination-out';
  ctx.lineCap = 'round';
  for (const r of T.roads) {
    pathLines(ctx, r.parts); ctx.strokeStyle = '#000'; ctx.lineWidth = ((r.prof ? r.prof.width : 2) + 5) * mU; ctx.stroke();
  }
  for (const rl of T.rails) { pathLines(ctx, rl.parts); ctx.lineWidth = 8 * mU; ctx.stroke(); }
  if (L.building) for (const f of L.building.features) { if (f.type === 3 && f.geom) { pathPolys(ctx, classifyRings(f.geom)); ctx.fillStyle = '#000'; ctx.fill('evenodd'); ctx.lineWidth = 3 * mU; ctx.stroke(); } }
  if (L.water) for (const f of L.water.features) { if (f.type === 3 && f.geom) { pathPolys(ctx, classifyRings(f.geom)); ctx.fill('evenodd'); } }
  const data = ctx.getImageData(0, 0, S, S).data;
  const out = new Uint8Array(S * S);
  for (let i = 0; i < out.length; i++) out[i] = data[i * 4 + 3];
  return { S, data: out };
}
