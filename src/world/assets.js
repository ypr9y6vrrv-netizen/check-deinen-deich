// Prozedurale Texturen und Materialien (Fahrbahn-Atlas, Fassaden, Bäume, Laternen)
import * as THREE from 'three';
import { RAIL_SLOTS, RAIL_W, RAIL_LEN } from '../shared/railtex.js';
import { SURF_COUNT, SURF_PERIOD } from '../worker/roadlayout.js';

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function grain(ctx, x, y, w, h, amount, seed = 1) {
  const img = ctx.getImageData(x, y, w, h);
  let s = seed;
  for (let i = 0; i < img.data.length; i += 4) {
    s = (s * 16807) % 2147483647;
    const n = ((s / 2147483647) - 0.5) * amount;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, x, y);
}

// Fahrbahn-Atlas: Beläge ohne Markierungen (die sind eigene Geometrie), je Belag 256 px breit, 1024 px = 48 m lang
// 0 Autobahn-Asphalt · 1 Landstraßen-Asphalt · 2 Stadtasphalt (Flicken, Risse, Schächte) · 3 Betonplatten · 4 Schotter · 5 Rennasphalt
// 6 Schotter ohne Fahrspuren (Kreuzungen von Feldwegen)
export function makeRoadAtlas(renderer) {
  const SW = 256, H = 1024, N = SURF_COUNT, period = SURF_PERIOD;
  const c = canvas(SW * N, H);
  const ctx = c.getContext('2d');
  const pxM = H / period;
  let seed = 977;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Gesteinskörnung: helle und dunkle Punkte
  const speckle = (x0, count, light, dark, size = 1.6) => {
    for (let q = 0; q < count; q++) {
      const x = x0 + rnd() * SW, y = rnd() * H, r = size * (0.4 + rnd());
      ctx.fillStyle = rnd() < 0.5 ? light : dark;
      ctx.fillRect(x, y, r, r);
    }
  };
  // Leichte Längsstruktur (Walzspuren) und großflächige Farbschwankung
  const mottle = (x0, alpha) => {
    for (let q = 0; q < 52; q++) {
      const y = rnd() * H, h = 30 + rnd() * 120, x = x0 + rnd() * SW * 0.8, w = 30 + rnd() * 120;
      ctx.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${alpha * (0.4 + rnd() * 0.6)})`;
      ctx.fillRect(x, y, Math.min(w, x0 + SW - x), h);
    }
  };
  const wrapRect = (x, y, w, h, fill) => { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); if (y + h > H) ctx.fillRect(x, y - H, w, h); };
  for (let s = 0; s < N; s++) {
    const x0 = s * SW;
    const base = ['#66676a', '#5d5e61', '#626366', '#a19f99', '#a18d6a', '#48494c', '#a18d6a'][s];
    ctx.fillStyle = base; ctx.fillRect(x0, 0, SW, H);
    if (s === 4 || s === 6) {
      // Schotter: Steinchen, dunklere Fahrspuren, Grasnarbe in der Mitte
      grain(ctx, x0, 0, SW, H, 70, 41);
      speckle(x0, 5200, 'rgba(210,195,165,0.55)', 'rgba(60,48,32,0.5)', 2.4);
      if (s === 6) { ctx.fillStyle = 'rgba(46,38,24,0.09)'; ctx.fillRect(x0, 0, SW, H); continue; }
      ctx.fillStyle = 'rgba(40,30,20,0.18)'; ctx.fillRect(x0 + SW * 0.18, 0, SW * 0.14, H); ctx.fillRect(x0 + SW * 0.68, 0, SW * 0.14, H);
      ctx.fillStyle = 'rgba(70,95,40,0.22)'; ctx.fillRect(x0 + SW * 0.42, 0, SW * 0.16, H);
      continue;
    }
    if (s === 3) {
      // Betonplatten: Querfugen alle 5 m, leicht unterschiedliche Platten, Längsfuge in der Mitte
      grain(ctx, x0, 0, SW, H, 18, 43);
      for (let y = 0; y < H; y += 5 * pxM) {
        ctx.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 + rnd() * 0.04})`; ctx.fillRect(x0, y, SW, 5 * pxM);
        ctx.fillStyle = 'rgba(35,35,35,0.55)'; ctx.fillRect(x0, y, SW, 1.5);
      }
      ctx.fillStyle = 'rgba(35,35,35,0.4)'; ctx.fillRect(x0 + SW / 2 - 0.75, 0, 1.5, H);
      speckle(x0, 1800, 'rgba(255,255,255,0.12)', 'rgba(0,0,0,0.12)');
      ctx.fillStyle = 'rgba(0,0,0,0.07)'; ctx.fillRect(x0 + SW * 0.22, 0, SW * 0.1, H); ctx.fillRect(x0 + SW * 0.68, 0, SW * 0.1, H);
      continue;
    }
    grain(ctx, x0, 0, SW, H, s === 5 ? 14 : 22, 7 + s);
    mottle(x0, s === 2 ? 0.05 : 0.03);
    speckle(x0, s === 0 ? 3600 : 2600, 'rgba(255,255,255,0.10)', 'rgba(0,0,0,0.16)');
    // dunklere Rollspuren (bei Asphalt mit Spurrillen leicht sichtbar)
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    if (s === 5) for (const f of [0.15, 0.33, 0.62, 0.8]) ctx.fillRect(x0 + SW * f, 0, SW * 0.07, H);   // sonst je Fahrstreifen im Shader
    if (s <= 2) {   // Staub und Splitt am Fahrbahnrand
      const g = ctx.createLinearGradient(x0, 0, x0 + SW, 0);
      for (const [t, a] of [[0, 0.2], [0.03, 0.1], [0.08, 0], [0.92, 0], [0.97, 0.1], [1, 0.2]]) g.addColorStop(t, `rgba(120,100,70,${a})`);
      ctx.fillStyle = g; ctx.fillRect(x0, 0, SW, H);
    }
    if (s === 5) {
      // Gummiabrieb auf der Ideallinie
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x0 + SW * 0.35, 0, SW * 0.3, H);
      continue;
    }
    if (s >= 1) {
      // Flickstellen (Aufgrabungen am Rand, mit vergossener Naht) und Risse
      const patches = s === 2 ? 5 : 2;
      for (let q = 0; q < patches; q++) {
        const w = 26 + rnd() * 60, h = 30 + rnd() * 110, x = rnd() < 0.5 ? x0 : x0 + SW - w, y = rnd() * H, dark = rnd() < 0.65;
        wrapRect(x, y, w, h, dark ? 'rgba(20,20,22,0.17)' : 'rgba(255,255,255,0.045)');
        const seam = 'rgba(14,14,15,0.4)', ix = x === x0 ? x + w - 1.5 : x; wrapRect(ix, y, 1.5, h, seam); wrapRect(x, y, w, 1.5, seam); wrapRect(x, (y + h) % H, w, 1.5, seam);
      }
      ctx.strokeStyle = 'rgba(15,15,15,0.34)';
      const cracks = s === 2 ? 9 : 6;
      for (let q = 0; q < cracks; q++) {
        let x = x0 + rnd() * SW, y = rnd() * H;
        ctx.lineWidth = 0.7 + rnd() * 0.5; ctx.beginPath(); ctx.moveTo(x, y); const zug = (rnd() - 0.5) * 3;
        for (let k = 0; k < 16; k++) { x = Math.max(x0 + 1, Math.min(x0 + SW - 1, x + zug + (rnd() - 0.5) * 8)); y += 2 + rnd() * 7; ctx.lineTo(x, y); if (rnd() < 0.16) { ctx.lineTo(x + (rnd() - 0.5) * 16, y + 4 + rnd() * 8); ctx.moveTo(x, y); } }
        ctx.stroke();
      }
    }
    if (s === 2) {
      // Schachtdeckel und Straßenablauf am Rand
      for (let q = 0; q < 3; q++) {
        const x = x0 + SW * ((rnd() < 0.5 ? 0.24 : 0.72) + rnd() * 0.04), y = rnd() * H, r = 0.32 * pxM;
        ctx.fillStyle = '#2b2c2e'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(120,120,120,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r * 0.7, 0, Math.PI * 2); ctx.stroke();
      }
      for (const x of [x0 + 2, x0 + SW - 10, x0 + 2, x0 + SW - 10]) {
        const y = rnd() * H;
        ctx.fillStyle = '#26272a'; ctx.fillRect(x, y, 8, 0.5 * pxM);
        ctx.fillStyle = 'rgba(140,140,140,0.35)'; for (let k = 1; k < 5; k++) ctx.fillRect(x, y + k * 0.1 * pxM, 8, 1);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

// Gleisbett von oben (Spur 1,435 m, Schwellen alle 0,6 m), sieben Bauarten
export function makeRailTexture(renderer) {
  // Streifen nebeneinander (shared/railtex.js): Betonschwellen, Holzschwellen, feste Fahrbahn, Straßenpflaster, Rasengleis, Schotter, Plattenbelag
  const W = 256, H = 512, c = canvas(W * RAIL_SLOTS, H), ctx = c.getContext('2d'), pxX = W / RAIL_W, pxY = H / RAIL_LEN;
  let seed = 4711; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const X = (slot, o) => slot * W + (RAIL_W / 2 + o) * pxX, clipTo = (slot) => { ctx.save(); ctx.beginPath(); ctx.rect(slot * W, 0, W, H); ctx.clip(); };
  // Schotter: einzelne Steine mit Licht- und Schattenseite, am Rand und über die Periode hinweg fortgesetzt
  const gravel = (slot, base, light, dark, n, weeds = 0) => {
    clipTo(slot); ctx.fillStyle = base; ctx.fillRect(slot * W, 0, W, H);
    for (let q = 0; q < n; q++) {
      const x = slot * W + rnd() * W, y = rnd() * H, r = 1.3 + rnd() * 1.9, a = rnd() * 6.3, t = rnd();
      for (const oy of [0, y < 5 ? H : y > H - 5 ? -H : 0]) { ctx.save(); ctx.translate(x, y + oy); ctx.rotate(a); ctx.fillStyle = 'rgba(24,21,19,0.5)'; ctx.fillRect(-r * 0.8, -r * 0.5, r * 2, r * 1.6); ctx.fillStyle = t < 0.45 ? light : t < 0.8 ? base : dark; ctx.fillRect(-r, -r * 0.7, r * 1.9, r * 1.4); ctx.restore(); if (!oy) break; }
    }
    for (let q = 0; q < weeds; q++) { ctx.fillStyle = `rgba(${70 + rnd() * 40},${88 + rnd() * 34},${40 + rnd() * 20},0.5)`; const x = slot * W + rnd() * W, y = rnd() * H, s = 2 + rnd() * 5; ctx.fillRect(x, y, s, s * 0.8); }
    ctx.restore();
  };
  const sleepers = (slot, col, len, wid, jitter, fix) => {
    for (let q = 0; q < 10; q++) {
      const y = (q + 0.5) * 0.6 * pxY, h = wid * pxY, x0 = X(slot, -len / 2), w = len * pxX, v = (rnd() - 0.5) * jitter;
      ctx.fillStyle = 'rgba(15,13,11,0.45)'; ctx.fillRect(x0 - 2, y - h / 2 - 2, w + 4, h + 6);
      ctx.fillStyle = `rgb(${col.map(k => Math.round(k + v)).join(',')})`; ctx.fillRect(x0, y - h / 2, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fillRect(x0, y - h / 2, w, 2.5); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(x0, y + h / 2 - 3, w, 3);
      if (fix) { ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(X(slot, -0.35), y - h / 2, 0.7 * pxX, h); }
      for (let g = 0; g < 26; g++) { ctx.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.1)'; ctx.fillRect(x0 + rnd() * w, y - h / 2 + rnd() * h, 2 + rnd() * 8, 1); }
      for (const s of [-1, 1]) for (const d of [-0.11, 0.11]) { ctx.fillStyle = '#2e2a27'; ctx.fillRect(X(slot, s * 0.7535 + d) - 3, y - 4, 6, 8); }
    }
    // Rost und Bremsstaub entlang der Schienen
    for (const s of [-1, 1]) { const g = ctx.createLinearGradient(X(slot, s * 0.7535 - 0.34), 0, X(slot, s * 0.7535 + 0.34), 0); g.addColorStop(0, 'rgba(74,46,30,0)'); g.addColorStop(0.5, 'rgba(74,46,30,0.55)'); g.addColorStop(1, 'rgba(74,46,30,0)'); ctx.fillStyle = g; ctx.fillRect(X(slot, s * 0.7535 - 0.34), 0, 0.68 * pxX, H); }
    ctx.fillStyle = 'rgba(28,24,20,0.13)'; ctx.fillRect(X(slot, -0.3), 0, 0.6 * pxX, H);
  };
  gravel(0, '#837d75', '#a7a199', '#5f5a54', 5200); sleepers(0, [158, 154, 147], 2.6, 0.27, 12, true);
  gravel(1, '#6d655b', '#8b8277', '#4c463f', 5200, 420); sleepers(1, [84, 67, 54], 2.6, 0.25, 26, false);
  // feste Fahrbahn: Betonplatte mit Querfugen und Schienenstützpunkten
  clipTo(2); ctx.fillStyle = '#9a9893'; ctx.fillRect(2 * W, 0, W, H); for (let q = 0; q < 1600; q++) { ctx.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.06)'; ctx.fillRect(2 * W + rnd() * W, rnd() * H, 2 + rnd() * 9, 2 + rnd() * 5); }
  for (let q = 0; q < 10; q++) { const y = (q + 0.5) * 0.6 * pxY; for (const s of [-1, 1]) { ctx.fillStyle = '#807e79'; ctx.fillRect(X(2, s * 0.7535 - 0.22), y - 0.12 * pxY, 0.44 * pxX, 0.24 * pxY); ctx.fillStyle = '#35312e'; for (const d of [-0.12, 0.12]) ctx.fillRect(X(2, s * 0.7535 + d) - 3, y - 4, 6, 8); } } ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(2 * W, H * 0.5 - 1, W, 2.5); ctx.restore();
  // Rillenschienen: Kopf blank, daneben die Rille
  const grooved = (slot) => { for (const s of [-1, 1]) { ctx.fillStyle = '#2b2927'; ctx.fillRect(X(slot, s * 0.7535 - 0.075), 0, 0.15 * pxX, H); ctx.fillStyle = '#b4b7ba'; ctx.fillRect(X(slot, s * 0.7535 + s * 0.012 - 0.032), 0, 0.064 * pxX, H); ctx.fillStyle = '#141312'; ctx.fillRect(X(slot, s * 0.7535 - s * 0.045 - 0.018), 0, 0.036 * pxX, H); } };
  clipTo(3); ctx.fillStyle = '#6a6967'; ctx.fillRect(3 * W, 0, W, H); for (let q = 0; q < 5200; q++) { const v = 70 + rnd() * 74; ctx.fillStyle = `rgba(${v},${v},${v},0.4)`; ctx.fillRect(3 * W + rnd() * W, rnd() * H, 1.5 + rnd() * 1.5, 1.5); }
  ctx.fillStyle = 'rgba(20,20,20,0.35)'; for (let q = 0; q < 2; q++) ctx.fillRect(3 * W, q * H / 2, W, 2); for (const o of [-1.16, 1.16]) ctx.fillRect(X(3, o) - 1, 0, 2, H); ctx.restore(); grooved(3);
  clipTo(4); ctx.fillStyle = '#66803f'; ctx.fillRect(4 * W, 0, W, H); for (let q = 0; q < 9000; q++) { const g = rnd(); ctx.fillStyle = `rgba(${72 + g * 66},${100 + g * 56},${46 + g * 26},0.55)`; ctx.fillRect(4 * W + rnd() * W, rnd() * H, 1.3, 2 + rnd() * 4); } ctx.fillStyle = '#8d8b85'; for (const s of [-1, 1]) { ctx.fillRect(X(4, s * 0.7535 - 0.13), 0, 0.26 * pxX, H); ctx.fillRect(X(4, s * 1.5) - 0.12 * pxX, 0, 0.24 * pxX, H); } ctx.restore(); grooved(4);
  gravel(5, '#7f7971', '#a09a92', '#5c5751', 5200);
  // Fußgängerzone: Granitplatten im Verband, Rillenschienen
  clipTo(6); ctx.fillStyle = '#5d5b57'; ctx.fillRect(6 * W, 0, W, H);
  for (let r = 0; r < 20; r++) for (let q = -1; q < 8; q++) { const v = 134 + rnd() * 26, w = 0.6 * pxX, h = H / 20, x = 6 * W + (q + (r % 2) * 0.5) * w; ctx.fillStyle = `rgb(${v | 0},${(v * 0.975) | 0},${(v * 0.935) | 0})`; ctx.fillRect(x + 1, r * h + 1, w - 2, h - 2); }
  for (let q = 0; q < 3000; q++) { const v = rnd() < 0.5 ? 40 : 210; ctx.fillStyle = `rgba(${v},${v},${v},0.13)`; ctx.fillRect(6 * W + rnd() * W, rnd() * H, 1.5 + rnd() * 2, 1.5); }
  ctx.restore(); grooved(6);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

// Geometrie eines Baums (Vertex-Farben) – Laub- und Nadelbaum
function colorize(geo, col) {
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  const c = new THREE.Color(col);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

export function mergeGeos(geos) {
  let total = 0, idxTotal = 0;
  const prepared = geos.map(g => { const ng = g.index ? g : g; return ng; });
  for (const g of prepared) { total += g.attributes.position.count; idxTotal += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
  // Texturkoordinaten nur, wenn mindestens ein Teil welche hat (fehlende = 0)
  const uv = prepared.some(g => g.attributes.uv) ? new Float32Array(total * 2) : null;
  const idx = new Uint32Array(idxTotal);
  let vo = 0, io = 0;
  for (const g of prepared) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, vo * 3);
    nor.set(g.attributes.normal.array, vo * 3);
    if (uv && g.attributes.uv && g.attributes.uv.itemSize === 2) uv.set(g.attributes.uv.array, vo * 2);
    if (g.attributes.color) col.set(g.attributes.color.array, vo * 3); else col.fill(1, vo * 3, (vo + n) * 3);
    if (g.index) { for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.array[i] + vo; }
    else { for (let i = 0; i < n; i++) idx[io++] = vo + i; }
    vo += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  return out;
}

export function makeLampGeometry() {
  const pole = colorize(new THREE.CylinderGeometry(0.07, 0.1, 7.5, 6).translate(0, 3.75, 0), '#5d6166');
  const arm = colorize(new THREE.BoxGeometry(0.08, 0.08, 1.6).translate(0, 7.45, -0.75), '#5d6166');
  const head = colorize(new THREE.BoxGeometry(0.35, 0.12, 0.6).translate(0, 7.4, -1.45), '#40444a');
  return mergeGeos([pole, arm, head]);
}

// Weicher Leuchtpunkt-Sprite für Lichter
export function makeGlowTexture() {
  const S = 64; const c = canvas(S, S); const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,0.75)'); g.addColorStop(0.45, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
