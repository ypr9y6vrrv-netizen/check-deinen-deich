// Material der Flugzeuge und Schiffe: ein Shader für alle Flächenarten aus bau.js. Farbmuster, Kabinenfenster, Fugen, Fanschaufeln und Lampen entstehen
// im Shader aus den Bauteilkoordinaten, sind also aus jeder Nähe scharf und kosten keine Texturen. Je Instanz: drei Farben, Farbschema, Licht, Fahrwerk.
import * as THREE from 'three';
import { GLOW } from '../env/glow.js';
import { A } from './bau.js';

export const UHR = { value: 0 }, NACHT = { value: 0 };
export const NAMEN = ['NORDWIND', 'Hansa Sky', 'AEROLIA', 'blueJET', 'SOLARA', 'Transglobe', 'ALPINA AIR', 'Meridian', 'SKYLARK', 'Orient Star', 'PACIFICA', 'condora', 'AURORA', 'Atlantis', 'GLOBE CARGO', 'BelugaXL',
  'MARE LINE', 'NORDSTERN', 'OCEANIC', 'HANSEATIC', 'BLUE ANCHOR', 'PACIFIC STAR', 'EVERSEA', 'TRITON', 'Baltic Ferry', 'NORD-OSTSEE', 'SEAWAYS', 'Hafenlinie', 'Aurelia', 'Mein Meer', 'Royal Wave', 'Stella Maris'];
const SCHNITT = ['900', 'italic 800', '800', '900', 'italic 900', '700', '800', '700', 'italic 900', '800', '900', '800', '300', 'italic 700', '900', '800', '900', '900', '900', '900', '900', '900', '900', '900', 'italic 800', '800', '900', '700', 'italic 700', '700', 'italic 700', 'italic 600'];

// Schriftfeld: je Name eine Zeile 1024 × 128 (nur Deckung)
let TX = null;
function schrift() {
  if (TX) return TX; if (typeof document === 'undefined') return (TX = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat));
  const W = 1024, H = 128, cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * NAMEN.length / 2; const c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#fff'; c.textBaseline = 'alphabetic';
  NAMEN.forEach((n, i) => { const x = i % 2 * W, y = (i >> 1) * H; let s = 118; const F = () => { c.font = `${SCHNITT[i]} ${s}px "Helvetica Neue", Arial, "Segoe UI", sans-serif`; return c.measureText(n).width; }; while (F() > W - 20 && s > 30) s -= 4; c.fillText(n, x + 8, y + H / 2 + s * 0.35); });
  const im = c.getImageData(0, 0, cv.width, cv.height).data, d = new Uint8Array(cv.width * cv.height); for (let i = 0; i < d.length; i++) d[i] = im[i * 4]; const t = TX = new THREE.DataTexture(d, cv.width, cv.height, THREE.RedFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

const KOPF = /* glsl */`
  attribute vec3 farbe; attribute float art; attribute vec4 teil; attribute vec3 iA; attribute vec3 iB; attribute vec3 iC; attribute vec4 iP; attribute vec4 iL;
  flat varying float vArt; varying vec4 vTeil; flat varying vec3 vA; flat varying vec3 vB; flat varying vec3 vC; flat varying vec4 vP; flat varying vec4 vL; flat varying float vPh; uniform float uBein; uniform float uT;`;
const FKOPF = /* glsl */`
  flat varying float vArt; varying vec4 vTeil; flat varying vec3 vA; flat varying vec3 vB; flat varying vec3 vC; flat varying vec4 vP; flat varying vec4 vL; flat varying float vPh;
  uniform float uT; uniform float uNacht; uniform float uGlowBoost; uniform vec4 uF1; uniform vec4 uF2; uniform sampler2D uText;
  float gH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  // Kante bei 0, über die Breite eines Bildpunkts geglättet
  float gK(float d) { float w = max(fwidth(d), 1e-5); return clamp(0.5 - d / w, 0.0, 1.0); }
  // Linie der halben Breite b um 0; dünner als ein Bildpunkt wird sie blasser statt zu flimmern
  float gL(float d, float b) { float w = max(fwidth(d), 1e-5); return clamp((b - abs(d)) / w + 0.5, 0.0, 1.0) * min(1.0, 2.0 * b / w); }
  const float uZeile = ${(2 / NAMEN.length).toFixed(6)}; float gR, gM; vec3 gE;`;
// Farbe, Rauheit (gR), Metall (gM) und Leuchten (gE) je Flächenart
const ANFANG = /* glsl */`
  { vec3 c = diffuseColor.rgb; float a = vArt; gR = 0.6; gM = 0.05; gE = vec3(0.0); vec4 q = vTeil;`;
// Flächen, die Flugzeuge und Schiffe gemeinsam haben
const GEMEIN = /* glsl */`
  if (a == ${A.METALL}.0) { gR = 0.32; gM = 0.85;
    } else if (a == ${A.GLAS}.0) { gR = 0.05; gE += vec3(0.25, 0.2, 0.12) * vL.x * uNacht * 0.15;
  } else if (a == ${A.GUMMI}.0) { gR = 0.85;
  } else if (a == ${A.SCHRIFT}.0) { float i = vP.w, sp = mod(i, 2.0), ze = floor(i / 2.0); vec2 uv = vec2((q.x + sp) * 0.5, (ze + 1.0 - q.y) / ${(NAMEN.length / 2).toFixed(1)}); if (texture2D(uText, uv).r < 0.5) discard; 
    #ifdef SCHIFF
    c = q.z > 1.5 || q.z < 0.5 && (vP.x == 1.0 || vP.x == 3.0) ? vA : q.z > 0.5 || dot(vA, vec3(0.3, 0.6, 0.1)) < 0.4 ? vec3(0.9) : vB; gR = 0.4;
    #else
    c = vP.x == 2.0 || vP.x == 3.0 && dot(vC, vec3(0.33)) < 0.3 ? vec3(0.95) : dot(vA, vec3(0.3, 0.6, 0.1)) > 0.42 ? vB : vA; gR = 0.3;
    #endif
    
  } else if (a >= ${A.ROT}.0 && a <= ${A.SCHEINWERFER}.0) {
    float an = 0.0, f = fract(uT * 0.86 + vPh); if (a <= ${A.WEISS}.0) an = vL.y * 0.9; else if (a == ${A.BLITZ}.0) an = vL.y * (step(f, 0.035) + step(abs(f - 0.12), 0.018)) * 3.0; else if (a == ${A.RUNDUM}.0) an = vL.y * pow(max(0.0, sin(uT * 6.1 + vPh * 6.3)), 8.0) * 2.0; else an = vL.z * 2.2;
    vec3 k = c; c = c * 0.25 + 0.03; gR = 0.3; gE += k * an * mix(1.0, uGlowBoost, min(1.0, an));
  }`;
const FLUG = /* glsl */`
  else if (a == ${A.RUMPF}.0) {
    float s = q.x, h = q.y, n = q.z, u = q.w, S = vP.x; c = vC; float t = u - vP.y - n * vP.z;
    if (S == 1.0) c = mix(c, vA, gK(n + 0.42 - 0.75 * smoothstep(0.45, 1.0, u)));
    if (S == 2.0) c = mix(c, vB, gK(n + 0.5));
    if (S == 3.0) { c = mix(c, vA, gL(h, 0.42)); c = mix(c, vB, gL(h + 0.56, 0.07)); }
    if (S == 5.0) for (float i = 0.0; i < 3.0; i++) c = mix(c, i == 1.0 ? vB : vA, gL(t + 0.07 + i * 0.035, 0.011));
    if (S == 6.0) { vec2 e = vec2(s - 8.9, h - 2.75); c = mix(c, vec3(0.02, 0.1, 0.36), gK(n + 0.55 - 0.5 * smoothstep(7.5, 1.5, s) + 0.25 * smoothstep(20.0, 45.0, s))); c = mix(c, vec3(0.03, 0.2, 0.55), gK((length(e * vec2(1.0, 0.8)) - 1.0) * 1.0)); c = mix(c, vec3(0.01), gK(length((e - vec2(-0.12, 0.0)) * vec2(1.0, 0.8)) - 0.6)); c = mix(c, vec3(1.0), gK(length(e - vec2(-0.4, 0.42)) - 0.2)); c = mix(c, vec3(0.02, 0.1, 0.36), gL(length(e * vec2(0.9, 0.85) + vec2(0.0, 0.35)) - 1.75, 0.09) * step(0.55, e.y)); }
    if (S != 3.0 && S != 6.0) { c = mix(c, vA, gK(-t)); c = mix(c, vB, gL(t + 0.008, 0.008) * step(0.5, S)); }
    if (S == 0.0) c = mix(c, vec3(0.5, 0.52, 0.54), gK(n + 0.72));
    float fug = max(gL(mod(s, 4.9) - 2.45, 0.009), gL(n - 0.33, 0.0016) * 0.7); c *= 1.0 - 0.3 * fug; c *= 0.97 + 0.06 * gH(vec2(floor(s / 4.9), floor(n * 3.0)));
    gR = 0.26; gM = 0.02;
    if (uF1.z > 0.0 && S != 4.0) for (float i = 0.0; i < 2.0; i++) {
      float z0 = i < 0.5 ? uF1.x : uF2.y, z1 = i < 0.5 ? uF1.y : uF2.z, y = h - (i < 0.5 ? 0.0 : uF2.x); if (z1 <= z0 || s < z0 || s > z1 || abs(y) > uF2.w * 1.6) continue;
      float x = mod(s - z0, uF1.z) - uF1.z * 0.5, k = floor((s - z0) / uF1.z), r = uF1.w * 0.75, d = length(max(abs(vec2(x, y)) - vec2(uF1.w, uF2.w) + r, 0.0)) - r, w = max(fwidth(s), fwidth(h)), m;
      float fern = smoothstep(uF1.z * 0.35, uF1.z * 0.9, w); m = mix(1.0 - smoothstep(-0.5, 0.5, d / max(w, 1e-4)), clamp((uF2.w - abs(y)) / max(w, 1e-4) + 0.5, 0.0, 1.0) * uF1.w * 1.7 / uF1.z, fern);
      c = mix(c, vec3(0.62), (1.0 - smoothstep(0.0, 0.03, abs(d - 0.012))) * (1.0 - fern) * 0.5); vec2 id = vec2(k + i * 97.0, vPh * 91.0 + sign(vViewPosition.x)); float an = step(0.16, gH(id));
      c = mix(c, vec3(0.018, 0.022, 0.028), m); gR = mix(gR, 0.08, m); gE += vec3(1.0, 0.8, 0.52) * m * an * (0.5 + 0.7 * gH(id + 7.0)) * vL.x * uNacht * 1.3; }
  } else if (a == ${A.LEITWERK}.0) {
    c = vP.x == 2.0 ? vA : vA; float k = mod(vP.w, 6.0), H = q.z, Y = q.w; vec2 p = vec2(H, abs(Y) * sign(Y)); float g = uF1.x > -0.5 ? 1.0 : 1.0; vec3 w = vP.x == 2.0 ? vC : vec3(0.92);
    float R = 1.0; if (k == 0.0) c = mix(c, w, gL(length(p) - 1.25, 0.16) + gK(length(p - vec2(0.0, 0.0)) - 0.62)); else if (k == 1.0) { for (float i = -1.0; i < 2.0; i++) c = mix(c, i == 0.0 ? w : vB, gL(p.x * 0.55 + p.y + i * 0.95, 0.27)); }
    else if (k == 2.0) c = mix(c, w, gL(p.y - abs(p.x * 0.45) + 0.3, 0.22) * step(abs(p.x), 1.7)); else if (k == 3.0) c = mix(c, vB, gK(length(p + vec2(0.0, 1.5)) - 1.9)); else if (k == 4.0) { float an = atan(p.y, p.x), st = cos(floor(0.5 + an / 1.2566) * 1.2566 - an) * length(p); c = mix(c, w, gK(st - 0.62)); } else c = mix(c, vB, gK(p.y - p.x * 0.4));
    c *= 1.0 - 0.45 * gL(q.x - 0.7, 0.0035); gR = 0.26;
  } else if (a == ${A.TRIEBWERK}.0) { c = mod(vP.w, 3.0) == 1.0 ? vA : vP.x == 2.0 ? vC : vec3(0.88, 0.89, 0.9); c *= 1.0 - 0.35 * gL(q.x - 3.2, 0.02); gR = 0.28;
  } else if (a == ${A.FLUEGEL}.0) {
    float t = q.x, m = q.w; c *= 0.94 + 0.08 * gH(vec2(floor(q.y / 1.9), q.z)); if (t < 0.13 && q.z > 0.0) { c = vec3(0.62, 0.64, 0.66); } c *= 1.0 - 0.4 * gL((t - 0.13) * m, 0.012) - 0.45 * gL((t - 0.74) * m, 0.014) - 0.25 * gL((t - 0.6) * m, 0.01) * step(0.0, q.z); c *= 1.0 - 0.25 * gL(mod(q.y, 3.8) - 1.9, 0.01) * step(0.6, t); gR = 0.38; gM = 0.12;
  } else if (a == ${A.SPITZE}.0) { c = vP.x == 6.0 ? vec3(0.9) : vA; gR = 0.27;
  } else if (a == ${A.FAN}.0) {
    if (q.y > 1.5 || q.x > 4.5) { c = vec3(0.1); c = mix(c, vec3(0.85), gL(fract(q.y + q.x * 0.23 + uT * 0.0) - 0.5, 0.06) * step(4.5, q.x)); gR = 0.4; }
    else { float w = q.x * 3.5014 + q.y * 1.1, b = fract(w), run = vL.y; float p = 0.25 + 0.75 * smoothstep(0.0, 0.8, b) * (1.0 - smoothstep(0.86, 1.0, b)); p = mix(p, 0.55 + 0.08 * sin(q.x * 9.0 - uT * 23.0), step(0.5, run)); c = vec3(0.17, 0.18, 0.2) * p * (0.35 + 0.65 * smoothstep(0.15, 0.5, q.y)); gR = 0.4; gM = 0.6; }
  }`;

const STD = { fenster: null };
// fenster: { y, von, bis, pitch, b, h }, fenster2: { dy, von, bis } des Musters; schiff: { kopf, farbe } mit den Schiffsflächen (sea/anstrich.js)
export function lack({ fenster = null, fenster2 = null, schiff = null, bein = 3 } = STD) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0, side: schiff ? THREE.DoubleSide : THREE.FrontSide }), F = fenster || {}, G = fenster2 || {}, u = { uT: UHR, uNacht: NACHT, uGlowBoost: GLOW, uBein: { value: bein }, uText: { value: null }, uF1: { value: new THREE.Vector4(F.von || 0, F.bis || 0, fenster ? F.pitch : 0, F.b || 0.115) }, uF2: { value: new THREE.Vector4(G.dy || 0, G.von || 0, G.bis || 0, F.h || 0.168) } };
  m.onBeforeCompile = (sh) => {
    u.uText.value = schrift(); Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + KOPF)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float a = art; if (a >= 63.5 && a < 127.5) { a -= 64.0; transformed.y += (1.0 - iL.w) * uBein; if (iL.w < 0.02) transformed = vec3(0.0, uBein, 0.0); } if (a >= 127.5) { a -= 128.0; float w = uT * (teil.w > 0.5 ? 31.0 : 47.0) * step(0.5, iL.y), cs = cos(w), sn = sin(w); vec3 d = transformed - teil.xyz; if (teil.w > 0.5) d.xz = mat2(cs, sn, -sn, cs) * d.xz; else d.xy = mat2(cs, sn, -sn, cs) * d.xy; transformed = teil.xyz + d; } vArt = a; vTeil = teil; vA = iA; vB = iB; vC = iC; vP = iP; vL = iL; vPh = fract(iP.y * 7.31 + iP.w * 0.137 + iA.r * 3.7 + iA.b * 1.9); }`)
      .replace('#include <color_vertex>', 'vColor = farbe * farbe;').replace('#include <color_pars_vertex>', 'varying vec3 vColor;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + FKOPF + (schiff ? schiff.kopf || '' : '')).replace('#include <color_pars_fragment>', 'varying vec3 vColor;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vColor;' + ANFANG + (schiff ? ' if (vL.w < gB()) discard;' : '') + GEMEIN + (schiff ? schiff.farbe : FLUG) + ' diffuseColor.rgb = c; }')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gM;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gE;');
  };
  if (schiff) m.defines = { ...m.defines, SCHIFF: '' }; m.customProgramCacheKey = () => 'grosslack' + (schiff ? 's' : ''); return m;
}

// Instanzliste für Bauten aus bau.js: add(Matrix, { a, b, c (Farben), p: [Schema, Schnitt, Neigung, Name], l: [Kabine, Lampen, Scheinwerfer, Fahrwerk] })
export class Flotte {
  constructor(eltern, geo, mat, { schatten = false, cap = 6 } = {}) {
    this.eltern = eltern; this.n = 0; this.cap = cap; const g = this.g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.boundingSphere = geo.boundingSphere;
    const m = this.mesh = new THREE.InstancedMesh(g, mat, cap); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = schatten; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this._neu(); eltern.add(m);
  }
  _neu(alt) { for (const [k, s] of [['iA', 3], ['iB', 3], ['iC', 3], ['iP', 4], ['iL', 4]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * s), s); a.setUsage(THREE.DynamicDrawUsage); if (alt) a.array.set(alt[k]); this.g.setAttribute(k, a); } }
  add(M, o) {
    if (this.n >= this.cap) { const alt = {}; for (const k of ['iA', 'iB', 'iC', 'iP', 'iL']) alt[k] = this.g.attributes[k].array; const im = this.mesh.instanceMatrix.array; this.cap *= 2; this.mesh.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 16), 16); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.instanceMatrix.array.set(im); this._neu(alt); }
    const i = this.n++, A1 = this.g.attributes; M.toArray(this.mesh.instanceMatrix.array, i * 16); A1.iA.array.set(o.a, i * 3); A1.iB.array.set(o.b, i * 3); A1.iC.array.set(o.c, i * 3); A1.iP.array.set(o.p, i * 4); A1.iL.array.set(o.l, i * 4);
  }
  start() { this.n = 0; }
  ende() { const m = this.mesh, n = this.n; m.count = n; m.visible = n > 0; if (!n) return; const U = (a, s) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * s); a.needsUpdate = true; }; U(m.instanceMatrix, 16); for (const k of ['iA', 'iB', 'iC']) U(this.g.attributes[k], 3); U(this.g.attributes.iP, 4); U(this.g.attributes.iL, 4); }
  dispose() { this.eltern.remove(this.mesh); this.mesh.dispose(); }
}
