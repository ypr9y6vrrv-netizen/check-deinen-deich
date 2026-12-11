// Prozedurale Texturen und Materialien (Fahrbahn-Atlas, Fassaden, Bäume, Laternen)
import * as THREE from 'three';
import { SLOT_LAYOUT, SLOT_COUNT } from '../shared/roadclasses.js';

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

// Fahrbahn-Atlas: 8 Slots à 256 px breit, 512 px = 36 m Länge
export function makeRoadAtlas(renderer) {
  const SW = 256, H = 512, period = 36;
  const c = canvas(SW * SLOT_COUNT, H);
  const ctx = c.getContext('2d');
  const pxM = H / period;
  const white = '#e9e9e4', yellow = '#e3c04a';
  for (let s = 0; s < SLOT_COUNT; s++) {
    const L = SLOT_LAYOUT[s];
    const x0 = s * SW;
    const ppm = SW / L.w; // Pixel pro Meter quer
    const X = (m) => x0 + m * ppm;
    // Belag
    const base = s === 5 ? '#8c7a5c' : s === 4 ? '#4d4f52' : s === 7 ? '#3d3e40' : '#3f4144';
    ctx.fillStyle = base; ctx.fillRect(x0, 0, SW, H);
    grain(ctx, x0, 0, SW, H, s === 5 ? 60 : 26, 7 + s);
    // Spurrillen / Abnutzung
    if (s !== 5) {
      ctx.globalAlpha = 0.12; ctx.fillStyle = '#000';
      const wheel = (m) => ctx.fillRect(X(m) - 0.45 * ppm, 0, 0.9 * ppm, H);
      if (L.lanes) {
        const lw = (L.w - (L.margin || 0.5) - (L.shoulder || 0.5)) / L.lanes;
        for (let q = 0; q < L.lanes; q++) { const c0 = (L.margin || 0.5) + lw * (q + 0.5); wheel(c0 - 0.9); wheel(c0 + 0.9); }
      } else if (s === 2 || s === 4) { wheel(L.w * 0.25 - 0.9); wheel(L.w * 0.25 + 0.9); wheel(L.w * 0.75 - 0.9); wheel(L.w * 0.75 + 0.9); }
      ctx.globalAlpha = 1;
    }
    const line = (m, w, col = white) => { ctx.fillStyle = col; ctx.fillRect(X(m) - w * ppm / 2, 0, Math.max(1.5, w * ppm), H); };
    const dash = (m, w, on, off, col = white) => {
      ctx.fillStyle = col;
      for (let v = 0; v < period; v += on + off) ctx.fillRect(X(m) - w * ppm / 2, v * pxM, Math.max(1.5, w * ppm), on * pxM);
    };
    if (s === 0 || s === 1) {
      const mg = L.margin, lw = (L.w - L.margin - L.shoulder) / L.lanes;
      line(mg, 0.15);
      for (let q = 1; q < L.lanes; q++) dash(mg + lw * q, 0.15, 6, 12);
      line(mg + lw * L.lanes, 0.25);
      // Seitenstreifen etwas heller
      ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(X(mg + lw * L.lanes + 0.15), 0, (L.shoulder - 0.15) * ppm, H);
    } else if (s === 2) {
      line(0.3, 0.12); line(L.w - 0.3, 0.12);
      dash(L.w / 2, 0.12, 3, 6);
    } else if (s === 3) {
      line(0.4, 0.15); line(L.w - 0.4, 0.15);
      line(L.w / 2 - 0.15, 0.12); line(L.w / 2 + 0.15, 0.12);
      dash(L.w * 0.25 + 0.1, 0.12, 6, 12); dash(L.w * 0.75 - 0.1, 0.12, 6, 12);
    } else if (s === 6) {
      line(0.5, 0.15); line(L.w - 0.75, 0.2);
    } else if (s === 7) {
      for (let v = 0; v < period; v += 2) {
        ctx.fillStyle = (v / 2) % 2 ? '#d22' : '#eee';
        ctx.fillRect(X(0), v * pxM, 1.0 * ppm, 2 * pxM); ctx.fillRect(X(L.w - 1.0), v * pxM, 1.0 * ppm, 2 * pxM);
      }
      line(1.2, 0.15); line(L.w - 1.2, 0.15);
    } else if (s === 4) {
      ctx.globalAlpha = 0.25; line(0.2, 0.1); line(L.w - 0.2, 0.1); ctx.globalAlpha = 1;
    }
    void yellow;
  }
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
