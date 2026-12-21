// Prozedurale Texturen und Materialien (Fahrbahn-Atlas, Fassaden, Bäume, Laternen)
import * as THREE from 'three';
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

// Fahrbahn-Atlas: Beläge ohne Markierungen (die sind eigene Geometrie), je Belag 256 px breit, 512 px = 24 m lang
// 0 Autobahn-Asphalt · 1 Landstraßen-Asphalt · 2 Stadtasphalt (Flicken, Risse, Schächte) · 3 Betonplatten · 4 Schotter · 5 Rennasphalt
export function makeRoadAtlas(renderer) {
  const SW = 256, H = 512, N = SURF_COUNT, period = SURF_PERIOD;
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
    for (let q = 0; q < 26; q++) {
      const y = rnd() * H, h = 30 + rnd() * 120, x = x0 + rnd() * SW * 0.8, w = 30 + rnd() * 120;
      ctx.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${alpha * (0.4 + rnd() * 0.6)})`;
      ctx.fillRect(x, y, Math.min(w, x0 + SW - x), h);
    }
  };
  const wrapRect = (x, y, w, h, fill) => { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); if (y + h > H) ctx.fillRect(x, y - H, w, h); };
  for (let s = 0; s < N; s++) {
    const x0 = s * SW;
    const base = ['#46484b', '#3e4043', '#434548', '#8e8c86', '#8a785a', '#353638'][s];
    ctx.fillStyle = base; ctx.fillRect(x0, 0, SW, H);
    if (s === 4) {
      // Schotter: Steinchen, dunklere Fahrspuren, Grasnarbe in der Mitte
      grain(ctx, x0, 0, SW, H, 70, 41);
      speckle(x0, 2600, 'rgba(210,195,165,0.55)', 'rgba(60,48,32,0.5)', 2.4);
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
      speckle(x0, 900, 'rgba(255,255,255,0.12)', 'rgba(0,0,0,0.12)');
      ctx.fillStyle = 'rgba(0,0,0,0.07)'; ctx.fillRect(x0 + SW * 0.22, 0, SW * 0.1, H); ctx.fillRect(x0 + SW * 0.68, 0, SW * 0.1, H);
      continue;
    }
    grain(ctx, x0, 0, SW, H, s === 5 ? 14 : 22, 7 + s);
    mottle(x0, s === 2 ? 0.05 : 0.03);
    speckle(x0, s === 0 ? 1800 : 1300, 'rgba(255,255,255,0.10)', 'rgba(0,0,0,0.16)');
    // dunklere Rollspuren (bei Asphalt mit Spurrillen leicht sichtbar)
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    for (const f of [0.15, 0.33, 0.62, 0.8]) ctx.fillRect(x0 + SW * f, 0, SW * 0.07, H);
    if (s === 5) {
      // Gummiabrieb auf der Ideallinie
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x0 + SW * 0.35, 0, SW * 0.3, H);
      continue;
    }
    if (s >= 1) {
      // Flickstellen und Risse
      const patches = s === 2 ? 9 : 3;
      for (let q = 0; q < patches; q++) {
        const w = 20 + rnd() * 90, h = 25 + rnd() * 140, x = x0 + rnd() * (SW - w), y = rnd() * H;
        wrapRect(x, y, w, h, rnd() < 0.6 ? 'rgba(20,20,22,0.35)' : 'rgba(255,255,255,0.05)');
      }
      ctx.strokeStyle = 'rgba(15,15,15,0.55)'; ctx.lineWidth = 1.1;
      const cracks = s === 2 ? 14 : 6;
      for (let q = 0; q < cracks; q++) {
        let x = x0 + rnd() * SW, y = rnd() * H;
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let k = 0; k < 6; k++) { x = Math.max(x0, Math.min(x0 + SW, x + (rnd() - 0.5) * 22)); y += 6 + rnd() * 18; ctx.lineTo(x, y); }
        ctx.stroke();
      }
    }
    if (s === 2) {
      // Schachtdeckel und Straßenablauf am Rand
      for (let q = 0; q < 2; q++) {
        const x = x0 + SW * (0.3 + rnd() * 0.4), y = rnd() * H, r = 0.32 * pxM;
        ctx.fillStyle = '#2b2c2e'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(120,120,120,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r * 0.7, 0, Math.PI * 2); ctx.stroke();
      }
      for (const x of [x0 + 2, x0 + SW - 10]) {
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

// Gleisbett von oben: Schotter mit Betonschwellen (alle 0,6 m) und zwei Schienen (Spur 1,435 m), 4,2 m breit, 6 m lang je
// Wiederholung. Ganz links ein schmaler einfarbiger Streifen (Straßenbahn in der Fahrbahn, Farbe kommt aus den Vertexfarben).
export function makeRailTexture(renderer) {
  const W = 256, H = 256, widthM = 4.2, periodM = 6;
  const c = canvas(W, H), ctx = c.getContext('2d');
  const pxX = W / widthM, pxY = H / periodM;
  let seed = 4711;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Schotter
  ctx.fillStyle = '#6f6a63'; ctx.fillRect(0, 0, W, H);
  grain(ctx, 0, 0, W, H, 46, 91);
  for (let q = 0; q < 3200; q++) {
    const x = rnd() * W, y = rnd() * H, r = 0.8 + rnd() * 2;
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(210,205,195,0.55)' : 'rgba(40,36,32,0.55)';
    ctx.fillRect(x, y, r, r);
  }
  // Schwellen: 2,6 m lang, 0,26 m breit, alle 0,6 m
  for (let y = 0; y < H; y += 0.6 * pxY) {
    const x0 = (widthM - 2.6) / 2 * pxX, w = 2.6 * pxX, h = 0.26 * pxY;
    ctx.fillStyle = '#8c8a86'; ctx.fillRect(x0, y, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x0, y + h * 0.7, w, h * 0.3);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x0, y, w, h * 0.2);
  }
  // Schienen (Kopf hell, Fuß dunkel) bei ±0,7175 m
  for (const sd of [-1, 1]) {
    const cx = (widthM / 2 + sd * 0.7175) * pxX;
    ctx.fillStyle = '#2d2b29'; ctx.fillRect(cx - 0.09 * pxX, 0, 0.18 * pxX, H);
    ctx.fillStyle = '#a3a6a9'; ctx.fillRect(cx - 0.04 * pxX, 0, 0.08 * pxX, H);
  }
  // Mittelstreifen (verschmutzt, dunkler)
  ctx.fillStyle = 'rgba(30,25,20,0.16)'; ctx.fillRect(W * 0.38, 0, W * 0.24, H);
  // einfarbiger Streifen für Straßenbahn-Pflaster
  ctx.fillStyle = '#8f8f8f'; ctx.fillRect(0, 0, 6, H);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

// Fassaden-Atlas: 4 Stile nebeneinander (je 512 px = 12 m breit, 12,8 m hoch)
// 0 modern verputzt · 1 Altbau · 2 Glas-Büro · 3 Wohnhaus/Backstein
export function makeFacade(renderer) {
  const S = 512, N = 4;
  const c = canvas(S * N, S), e = canvas(S * N, S);
  const ctx = c.getContext('2d'), ex = e.getContext('2d');
  ex.fillStyle = '#000'; ex.fillRect(0, 0, S * N, S);
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lit = (x, y, w, h, p = 0.38) => {
    if (rnd() >= p) return;
    const warm = rnd();
    ex.fillStyle = warm < 0.7 ? `rgb(255,${200 + Math.floor(rnd() * 30)},${120 + Math.floor(rnd() * 50)})` : warm < 0.9 ? 'rgb(235,240,255)' : 'rgb(140,170,255)';
    ex.globalAlpha = 0.55 + rnd() * 0.45; ex.fillRect(x, y, w, h); ex.globalAlpha = 1;
  };
  const glass = (x, y, w, h, a = '#4a5866', b = '#6e7f8f') => {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, a);
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x, y, w, h * 0.3);
  };
  // 0: modern verputzt
  {
    const o = 0; ctx.fillStyle = '#f2f2f2'; ctx.fillRect(o, 0, S, S); grain(ctx, o, 0, S, S, 14, 3);
    const cw = S / 4, fh = S / 4;
    for (let f = 0; f < 4; f++) for (let q = 0; q < 4; q++) {
      const x = o + q * cw + cw * 0.2, y = f * fh + fh * 0.2, w = cw * 0.6, h = fh * 0.58;
      ctx.fillStyle = '#9a9a9a'; ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
      glass(x, y, w, h); ctx.fillStyle = '#8a8a8a'; ctx.fillRect(x + w / 2 - 1.5, y, 3, h);
      ctx.fillStyle = '#d4d4d4'; ctx.fillRect(x - 5, y + h + 3, w + 10, 5);
      lit(x, y, w, h);
    }
  }
  // 1: Altbau – hohe Fenster mit Stuck, Gesimse
  {
    const o = S; ctx.fillStyle = '#f4f1ea'; ctx.fillRect(o, 0, S, S); grain(ctx, o, 0, S, S, 10, 2);
    const cw = S / 4, fh = S / 3.5;
    for (let f = 0; f < 4; f++) {
      const y0 = f * fh;
      ctx.fillStyle = '#d9d4c8'; ctx.fillRect(o, y0 + fh - 10, S, 8); // Gesims
      ctx.fillStyle = '#c9c3b5'; ctx.fillRect(o, y0 + fh - 3, S, 3);
      for (let q = 0; q < 4; q++) {
        const x = o + q * cw + cw * 0.28, y = y0 + fh * 0.2, w = cw * 0.44, h = fh * 0.62;
        ctx.fillStyle = '#e2ddd0'; ctx.fillRect(x - 8, y - 18, w + 16, 12); // Verdachung
        ctx.fillStyle = '#cfc9bb'; ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
        glass(x, y, w, h, '#3d4750', '#5f6c78');
        ctx.fillStyle = '#efefef'; ctx.fillRect(x + w / 2 - 2, y, 4, h); ctx.fillRect(x, y + h * 0.3, w, 4);
        ctx.fillStyle = '#ddd7ca'; ctx.fillRect(x - 8, y + h + 6, w + 16, 6);
        lit(x, y, w, h, 0.45);
      }
    }
  }
  // 2: Glas-Büro – Vorhangfassade
  {
    const o = S * 2; ctx.fillStyle = '#c8ccd0'; ctx.fillRect(o, 0, S, S);
    const cw = S / 6, fh = S / 3.6;
    for (let f = 0; f < 4; f++) for (let q = 0; q < 6; q++) {
      const x = o + q * cw + 3, y = f * fh + fh * 0.12, w = cw - 6, h = fh * 0.8;
      glass(x, y, w, h, '#33475a', '#7d95aa');
      lit(x, y, w, h, 0.3);
    }
    ctx.fillStyle = 'rgba(40,50,60,0.6)'; for (let f = 0; f < 4; f++) ctx.fillRect(o, f * fh, S, fh * 0.1);
  }
  // 3: Wohnhaus/Backstein – Fugenraster, kleinere Fenster
  {
    const o = S * 3; ctx.fillStyle = '#efefef'; ctx.fillRect(o, 0, S, S);
    ctx.fillStyle = 'rgba(0,0,0,0.13)';
    for (let y = 0; y < S; y += 8) { ctx.fillRect(o, y, S, 1.5); for (let x = (y / 8) % 2 ? 0 : 12; x < S; x += 24) ctx.fillRect(o + x, y, 1.5, 8); }
    grain(ctx, o, 0, S, S, 18, 3);
    const cw = S / 3, fh = S / 4;
    for (let f = 0; f < 4; f++) for (let q = 0; q < 3; q++) {
      const x = o + q * cw + cw * 0.3, y = f * fh + fh * 0.25, w = cw * 0.4, h = fh * 0.5;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
      glass(x, y, w, h, '#3a434c', '#5a6672');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x + w / 2 - 2, y, 4, h);
      ctx.fillStyle = '#bdbdbd'; ctx.fillRect(x - 6, y + h + 4, w + 12, 5);
      lit(x, y, w, h, 0.35);
    }
  }
  const mk = (cv, srgb) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  };
  return { map: mk(c, true), emissive: mk(e, true) };
}

// Shader-Anpassung: u wiederholt sich je Stil, Stil steckt in v (v + Stil·1000)
export function patchFacadeMaterial(mat) {
  mat.onBeforeCompile = (sh) => {
    const fn = `
vec2 facUv(vec2 uv) { float st = floor(uv.y / 1000.0); return vec2((fract(uv.x) * 0.996 + 0.002 + st) / 4.0, fract(uv.y - st * 1000.0)); }
vec4 facTex(sampler2D t, vec2 uv) { vec2 g = vec2(0.25, 1.0); return textureGrad(t, facUv(uv), dFdx(uv) * g, dFdy(uv) * g); }
`;
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', fn + 'void main() {')
      .replace('#include <map_fragment>', 'vec4 sampledDiffuseColor = facTex(map, vMapUv); diffuseColor *= sampledDiffuseColor;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= facTex(emissiveMap, vEmissiveMapUv).rgb;');
  };
  return mat;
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

export function makeTreeGeometries() {
  const trunk = colorize(new THREE.CylinderGeometry(0.18, 0.28, 3, 6).translate(0, 1.5, 0), '#5a4330');
  const crown = new THREE.IcosahedronGeometry(2.6, 1);
  crown.scale(1, 1.15, 1).translate(0, 5.2, 0);
  // leichte Unregelmäßigkeit
  const p = crown.attributes.position;
  for (let i = 0; i < p.count; i++) { const f = 0.85 + Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1) * 0.3; p.setXYZ(i, p.getX(i) * f, 5.2 + (p.getY(i) - 5.2) * f, p.getZ(i) * f); }
  crown.computeVertexNormals();
  colorize(crown, '#4b6b2e');
  const decid = mergeGeos([trunk, crown]);
  const trunk2 = colorize(new THREE.CylinderGeometry(0.15, 0.25, 3, 6).translate(0, 1.5, 0), '#4a3628');
  const c1 = colorize(new THREE.ConeGeometry(2.4, 5.5, 7).translate(0, 5, 0), '#2f4a2a');
  const c2 = colorize(new THREE.ConeGeometry(1.8, 4.5, 7).translate(0, 7.6, 0), '#34522d');
  const c3 = colorize(new THREE.ConeGeometry(1.1, 3.2, 7).translate(0, 9.8, 0), '#3a5a31');
  const conifer = mergeGeos([trunk2, c1, c2, c3]);
  return [decid, conifer];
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
