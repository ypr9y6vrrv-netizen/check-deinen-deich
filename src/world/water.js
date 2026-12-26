// Wasserflächen (worker/water.js): Strömung, Wellen, Spiegelung von Himmel und Ufer, durchscheinendes Flachwasser am Rand
import * as THREE from 'three';
import { WET } from '../env/wet.js';

const mod = (v, m) => ((v % m) + m) % m;
const PERIOD = 120;   // Vielfaches aller Kachelweiten der Wellentextur (m): So lange bleibt das Muster beim Umsetzen des Ursprungs liegen

// Kachelbare Wellen: R, G Neigung (x, z), B Höhe, A Flecken (Schaum, Windfelder)
function makeWaves(renderer) {
  const S = 256, h = new Float32Array(S * S), d = new Uint8Array(S * S * 4); let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let q = 0; q < 46; q++) {   // Summe ganzzahliger Sinuswellen, lange stärker als kurze
    const k = 2 + Math.floor(rnd() * rnd() * 26), a = rnd() * Math.PI * 2, kx = Math.round(Math.cos(a) * k), kz = Math.round(Math.sin(a) * k), l = Math.hypot(kx, kz) || 1, amp = 1 / Math.pow(l, 1.35), ph = rnd() * 6.283;
    for (let y = 0; y < S; y++) { const b = kz * y / S * 6.28319 + ph; for (let x = 0; x < S; x++) { const s = Math.sin(kx * x / S * 6.28319 + b); h[y * S + x] += amp * (s + 0.35 * s * s); } }
  }
  const patch = (x, y, f, sd) => { const u = x / S * f, v = y / S * f, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, r = (p, q) => { const n = Math.sin(((p % f) * 127.1 + (q % f) * 311.7 + sd) * 0.7123) * 43758.5453; return n - Math.floor(n); }, c = a * a * (3 - 2 * a), e = b * b * (3 - 2 * b); return (r(i, j) * (1 - c) + r(i + 1, j) * c) * (1 - e) + (r(i, j + 1) * (1 - c) + r(i + 1, j + 1) * c) * e; };
  let m = 0; const at = (x, y) => h[((y + S) % S) * S + (x + S) % S]; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) m = Math.max(m, Math.abs(at(x + 1, y) - at(x - 1, y)), Math.abs(at(x, y + 1) - at(x, y - 1)));
  let lo = Infinity, hi = -Infinity; for (const v of h) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const zahm = (v) => { const a = Math.abs(v); return a < 0.4 ? v : Math.sign(v) * (0.4 + 0.12 * Math.tanh((a - 0.4) / 0.12)); };   // einzelne steile Stellen kappen: Sie kehren mit jeder Kachel wieder und stehen sonst in Reihen auf dem Wasser
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const o = (y * S + x) * 4; d[o] = 128 + zahm((at(x + 1, y) - at(x - 1, y)) / m) * 127; d[o + 1] = 128 + zahm((at(x, y + 1) - at(x, y - 1)) / m) * 127; d[o + 2] = (h[y * S + x] - lo) / (hi - lo) * 255;
    d[o + 3] = 255 * Math.min(1, patch(x, y, 8, 1) * 0.5 + patch(x, y, 24, 5) * 0.3 + patch(x, y, 64, 9) * 0.2);
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
}

export class WaterFX {
  constructor(renderer) { this.waves = makeWaves(renderer); this.none = null; this.U = { uTime: { value: 0 }, uOff: { value: new THREE.Vector2() }, uRain: { value: 0 }, uWaves: { value: this.waves }, uWet: WET }; }
  setOrigin(o) { this.U.uOff.value.set(mod(o.x, PERIOD), mod(o.z, PERIOD)); }
  update(dt, rain) { this.U.uTime.value = (this.U.uTime.value + dt) % 7200; this.U.uRain.value = rain || 0; }

  // Karte einer Kachel: Abstand zum Ufer (R) und Tiefe (G) je Rasterpunkt
  chartTexture(c) { const t = new THREE.DataTexture(c.data, c.n, c.n, THREE.RGFormat); t.unpackAlignment = 1; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }

  // chart: Karte der Kachel (null: ferne Kachel), size: Kantenlänge (m), plain: einfache Fassung für schwache Rechner
  material(chart, size, n, plain) {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0, transparent: !!chart }), U = this.U, fine = !!chart && !plain;
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U); if (chart) { sh.uniforms.uShore = { value: chart }; sh.uniforms.uGrid = { value: new THREE.Vector2((n - 1) / size, n) }; }
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
attribute vec4 flow; uniform vec2 uOff; varying vec2 vPos; varying vec3 vW; varying vec2 vFlow;${chart ? ' uniform vec2 uGrid; varying vec2 vShore;' : ''}`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
        .replace('#include <project_vertex>', `#include <project_vertex>
vW = (modelMatrix * vec4(transformed, 1.0)).xyz; vPos = vW.xz + uOff; vFlow = flow.xy;${chart ? ' vShore = (position.xz * uGrid.x + 0.5) / uGrid.y;' : ''}`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
uniform float uTime, uRain; uniform sampler2D uWaves; varying vec2 vPos; varying vec3 vW; varying vec2 vFlow;${chart ? ' uniform sampler2D uShore; uniform vec2 uGrid; varying vec2 vShore;' : ''}
vec2 wv(vec2 p) { return texture2D(uWaves, p).rg * 2.0 - 1.004; }
// Gegen sichtbare Wiederholungen (Punkte in geraden Reihen): Jeder Fleck Wasser liest die Kachel an einer anderen Stelle, dazwischen wird übergeblendet
vec2 wGx = vec2(0.0), wGy = vec2(0.0); struct Fleck { vec2 a, b; float k; }; Fleck wGross, wKlein;
Fleck wFleck(float w) { float i = textureLod(uWaves, vPos / w, 3.5).a * 6.0, a = floor(i); return Fleck(fract(vec2(0.7548777, 0.5698403) * a), fract(vec2(0.7548777, 0.5698403) * (a + 1.0)), smoothstep(0.25, 0.75, i - a)); }
vec2 wz(vec2 p, vec2 gx, vec2 gy, Fleck f) { return (mix(textureGrad(uWaves, p + f.a, gx, gy).rg, textureGrad(uWaves, p + f.b, gx, gy).rg, f.k) * 2.0 - 1.004) / length(vec2(f.k, 1.0 - f.k)); }
vec2 wl(vec2 a, vec2 t, Fleck f) { mat2 m = mat2(a.x, -a.y, a.y, a.x), k = m / 120.0; return (wz(k * vPos + t, k * wGx, k * wGy, f) * m) / length(a); }   // gedrehte Lage: Kachelweite 120 m / |a|, a ganzzahlig (siehe PERIOD)
vec2 wq(vec2 p, float w) { return wz(p / w, wGx / w, wGy / w, wKlein); }
vec2 wSlope = vec2(0.0); float wAmp = 0.0, wDist = 20.0, wDep = 4.0, wFoam = 0.0, wVar = 0.0;`)
        .replace('#include <color_fragment>', `
{
  float far = length(vViewPosition), sp = length(vFlow); wAmp = vColor.a; wGx = dFdx(vPos); wGy = dFdy(vPos); ${plain ? 'wKlein = wFleck(60.0); wGross = wKlein;' : 'wGross = wFleck(120.0); wKlein = wFleck(40.0);'}   // große Flecken für lange Wellen, kleine für kurze
  ${chart ? 'vec2 sh0 = texture2D(uShore, vShore).rg; wDist = (sh0.r * 255.0 - 128.0) * 0.1; wDep = sh0.g * 5.1 - 1.5;' : ''}
  // Wind: lange und kurze Wellen in wechselnden Richtungen, in Flecken verschieden stark; dicht am Ufer ruhiger
  float gust = texture2D(uWaves, vPos / 120.0 + uTime * vec2(0.004, 0.0027)).a, calm = ${chart ? 'smoothstep(-0.5, 6.0, wDist)' : '1.0'};
  float wind = wAmp * (0.35 + 1.1 * gust) * mix(0.35, 1.0, calm);
  vec2 s = wl(vec2(10.0, 2.0), uTime * vec2(0.055, 0.031), wGross) * ${plain ? '0.5' : '0.38 + wl(vec2(-4.0, 7.0), uTime * vec2(0.036, -0.044), wGross) * 0.32'} + wl(vec2(2.0, 3.0), uTime * vec2(-0.021, 0.028), wGross) * 0.42;
  ${plain ? '' : 'if (far < 160.0) s += (wl(vec2(29.0, 7.0), uTime * vec2(-0.12, 0.09), wKlein) * 0.5 + wl(vec2(37.0, -33.0), uTime * vec2(0.14, 0.17), wKlein) * 0.3) * (1.0 - smoothstep(40.0, 160.0, far));'}
  wSlope = s * wind * 0.17;
  // Strömung: zwei zeitversetzte Lagen wandern mit dem Wasser und lösen sich ab
  if (sp > 0.03) {
    vec2 v = vFlow * 1.5; float a = fract(uTime / 6.0), b = fract(uTime / 6.0 + 0.5), k = abs(a - 0.5) * 2.0;
    vec2 pa = vPos - v * a * 6.0, pb = vPos - v * b * 6.0 + 1.1, q = ${plain ? 'mix(wq(pa, 6.0), wq(pb, 6.0), k) * 0.85' : 'mix(wq(pa, 3.0), wq(pb, 3.0), k) * 0.6 + mix(wq(pa + 1.6, 8.0), wq(pb + 4.6, 8.0), k) * 0.6'};
    float fast = sp * (1.0 + 0.7 * (1.0 - smoothstep(0.0, 1.1, wDep))); wSlope += q * fast * 0.13;   // über flachem Grund kräuselt es sich stärker
    ${fine ? 'wFoam = smoothstep(0.62, 0.95, q.x * 0.5 + 0.5 + fast * 0.12) * smoothstep(0.5, 0.95, sp) * (1.0 - smoothstep(0.7, 1.9, wDep)) * 0.22;   // Schaum nur, wo es schnell über flachen Grund geht' : ''}
  }
  if (uRain > 0.02) { wSlope += wv(vPos * 1.9 + uTime * vec2(1.7, -1.3)) * wv(vPos * 1.3 - uTime * vec2(1.1, 1.9)) * uRain * 0.5 * (1.0 - smoothstep(20.0, 90.0, far)); }
  // In der Ferne gehen die Wellen in Rauigkeit über, sonst flimmert es
  float keep = 1.0 / (1.0 + far * far / 9000.0); wVar = (1.0 - keep) * (wAmp * 0.085 + sp * 0.03) + uRain * 0.12; wSlope *= mix(0.22, 1.0, keep);
  diffuseColor.rgb = vColor.rgb * 0.21;
  ${chart ? `// Am Rand scheint der Grund durch
  float shal = 1.0 - smoothstep(0.0, 1.3, wDep); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.062, 0.06, 0.042), shal * 0.5 * (1.0 - wAmp * 0.6));
  diffuseColor.a = min(1.0, (1.0 - exp(-max(0.0, wDep + 0.015) * 7.0)) * 1.02);   // ab gut einem halben Meter ganz deckend: Tunnellichter darunter schienen sonst durch
  if (wAmp > 0.75) {   // Meer: Brandung läuft auf den Strand zu
    float wave = fract(uTime * 0.09 + wDist * 0.045 + texture2D(uWaves, vPos / 60.0).a * 0.8), br = smoothstep(0.72, 0.95, wave) * (1.0 - smoothstep(0.95, 1.0, wave)), edge = 1.0 - smoothstep(0.0, 11.0, wDist);
    float lace = texture2D(uWaves, vPos / 5.0 + uTime * 0.02).a; wFoam = max(wFoam, (wAmp - 0.75) * 4.0 * clamp(br * edge * smoothstep(0.3, 0.62, lace) * 0.9 + (1.0 - smoothstep(0.0, 0.35, wDep)) * smoothstep(0.38, 0.6, lace) * 0.75, 0.0, 1.0));
  }
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.65, 0.66), wFoam); diffuseColor.a = max(diffuseColor.a, wFoam * smoothstep(-0.02, 0.05, wDep));` : ''}
}`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness * 0.6 + wVar + wFoam * 0.7, 0.045, 0.55);')
        .replace('#include <normal_fragment_begin>', 'vec3 nonPerturbedNormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); vec3 normal = normalize((viewMatrix * vec4(-wSlope.x, 1.0, -wSlope.y, 0.0)).xyz);')
        .replace('#include <normal_fragment_maps>', '')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = material.specularColorBlended = vec3(0.022);')
        // Die Umgebungskarte trägt am Horizont Häuser und Bäume (für den Autolack). Über freiem Wasser spiegelt sich dort der Himmel; Ufer rechnet die Karte unten
        .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );', 'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix ); reflectVec = normalize(vec3(reflectVec.x, 0.17 + abs(reflectVec.y) * 0.85, reflectVec.z));'))
        .replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, vec3(260.0));\n#include <opaque_fragment>')   // Sonnenglitzern läuft sonst über
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
${chart && !plain ? `{   // Ufer im Spiegelbild: dem gespiegelten Strahl folgen, bis er über Land niedriger ist als Böschung und Bewuchs
  vec3 R = reflect(normalize(vW - cameraPosition), normalize(vec3(-wSlope.x * 1.6, 1.0, -wSlope.y * 1.6))); float lh = length(R.xz);
  if (R.y > 0.0 && lh > 0.15) {
    vec2 dir = R.xz / lh; float rise = R.y / lh, t = 0.4, hit = 0.0, town = 0.0; vec2 tex = dir * uGrid.x / uGrid.y;
    for (int i = 0; i < ${fine ? 6 : 4}; i++) {
      vec2 sh1 = textureLod(uShore, vShore + tex * t, 0.0).rg; float d = (sh1.r * 255.0 - 128.0) * 0.1; if (d < 0.7) { float n = textureLod(uWaves, (vPos + dir * t) / 24.0, 2.0).a, kai = step(0.8, sh1.g), top = mix(0.9 + n * n * 5.5, 3.0 + n * 9.0, kai), h = 1.0 - smoothstep(top * 0.75, top * 1.15 + 0.2, t * rise); if (h > hit) { hit = h; town = kai; } } t += max(d * 0.95, 1.5); if (t > 70.0) break;
    }
    radiance = mix(radiance, (irradiance + iblIrradiance) * mix(vec3(0.042, 0.052, 0.026), vec3(0.058, 0.053, 0.046), town), hit * 0.85);   // hinter Kaimauern stehen Häuser
  }
}` : ''}`);
    };
    mat.customProgramCacheKey = () => 'wasser-8' + (chart ? 'n' : 'f') + (plain ? 'e' : 'v'); return mat;
  }
}

// Wasser an einer Stelle der Kachel (lx, lz): out = { level, depth, dist } oder null. Die Tiefe ist über der Wasserlinie negativ, dist zählt ab der Uferkante
export function waterIn(t, lx, lz, out) {
  const c = t.chart; if (!c) return null; const M = c.n - 1, u = Math.max(0, Math.min(M - 1e-3, lx / t.size * M)), v = Math.max(0, Math.min(M - 1e-3, lz / t.size * M)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (j * c.n + i) * 2, w = c.n * 2, D = c.data;
  const lerp = (o) => (D[q + o] * (1 - a) + D[q + 2 + o] * a) * (1 - b) + (D[q + w + o] * (1 - a) + D[q + w + 2 + o] * a) * b, dist = (lerp(0) - 128) / 10; if (dist <= 0) return null;
  const V = t.N + 1, x = Math.min(t.N - 1e-6, lx / t.cs), z = Math.min(t.N - 1e-6, lz / t.cs), p = Math.floor(x), r = Math.floor(z), f = x - p, g = z - r, k = r * V + p, L = c.lev, h = f + g <= 1 ? L[k] + (L[k + 1] - L[k]) * f + (L[k + V] - L[k]) * g : L[k + V + 1] + (L[k + V] - L[k + V + 1]) * (1 - f) + (L[k + 1] - L[k + V + 1]) * (1 - g);
  if (h !== h) return null; out.level = h; out.depth = lerp(1) / 50 - 1.5; out.dist = dist; return out;
}
