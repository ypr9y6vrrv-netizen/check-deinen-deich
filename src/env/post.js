// Kino-Bild: Szene in HDR (mit Kantenglättung und Tiefe) rendern, dann
//  1) Luftperspektive + Wetternebel mit Sonnenglühen (je Pixel nach Entfernung und Höhe)
//  2) Lichtstrahlen (Sonne durch Wolken-, Baum- und Häuserlücken)
//  3) Bloom (Leuchten heller Stellen: Sonne, Lampen, Scheinwerfer)
//  4) filmische Tonwertkurve, Farbstimmung, Vignette, feines Korn
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { SKY_GLSL } from './sky.js';
import { GLOW } from './glow.js';

const QUAD_VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const RAY_VERT = /* glsl */`
uniform mat4 uInvProj, uCamWorld;
varying vec2 vUv;
varying vec3 vRayV;   // Blickstrahl im Kamerasystem mit z = -1
varying vec3 vDir;    // Blickrichtung in der Welt
void main() {
  vec4 v = uInvProj * vec4(position.xy, 1.0, 1.0);
  vec3 r = v.xyz / v.w;
  vRayV = r / -r.z;
  vDir = (uCamWorld * vec4(vRayV, 0.0)).xyz;
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const FOG_FRAG = /* glsl */`
precision highp float;
${SKY_GLSL}
#include <packing>
uniform sampler2D tColor, tDepth;
uniform float uNear, uFar, uCamY, uAirK, uFogSigma, uFogH, uFogBase, uViewDist, uRain;
uniform vec3 uSunCol, uFogAmb;
varying vec2 vUv;
varying vec3 vRayV, vDir;
// mittlere Dichte exp(-h/H) längs einer Strecke von Höhe y0 nach y1
float hAvg(float y0, float y1, float H) {
  float dy = y1 - y0;
  if (abs(dy) < 1.0) return exp(-y0 / H);
  return H * (exp(-y0 / H) - exp(-y1 / H)) / dy;
}
float hgF(float c, float g) { float g2 = g * g; return (1.0 - g2) / pow(max(1.0 + g2 - 2.0 * g * c, 1e-4), 1.5); }
// Durchlässigkeit der Luft bis zur Entfernung dist: xyz Luftperspektive – Rayleigh (blau) und Dunst (Mie), höhenabhängig –, w Wetternebel (Dunst, Nebel, Regen) über dem Boden
vec4 luft(float dy, float dist) {
  float y1 = uCamY + dy * dist;
  vec3 sigma = BETA_R * 1e-3 * hAvg(uCamY, y1, 8000.0) + vec3(BETA_ME * uMieScale * 1e-3) * hAvg(uCamY, y1, 1200.0);
  return vec4(exp(-sigma * dist * uAirK), exp(-uFogSigma * dist * hAvg(max(uCamY - uFogBase, 0.0), max(y1 - uFogBase, 0.0), uFogH)));
}
// Überlaufende oder ungültige Farbwerte (Sonnenblitze auf Wasser und Lack) abfangen: Der Glanz-Weichzeichner macht daraus sonst schwarze Blöcke
vec3 farbe(ivec2 p) {
  vec3 c = texelFetch(tColor, p, 0).rgb;
  return vec3(c.r >= 0.0 ? min(c.r, 30000.0) : 0.0, c.g >= 0.0 ? min(c.g, 30000.0) : 0.0, c.b >= 0.0 ? min(c.b, 30000.0) : 0.0);
}
void main() {
  ivec2 size = textureSize(tColor, 0), px = ivec2(vUv * vec2(size));
  vec3 col = farbe(px);
  float depth = texture(tDepth, vUv).x;
  vec3 dir = normalize(vDir);
  float cosT = dot(dir, uSunDir);
  // Licht im Wetternebel: Himmel/Umgebung + Sonne (stark nach vorn streuend: Glühen um die Sonne)
  float ovs = (1.0 - uOvercast) * (1.0 - uOvercast);
  vec3 fogLight = uFogAmb + uSunCol * (0.01 + 0.025 * hgF(cosT, 0.72)) * ovs;
  if (depth >= 0.999999) {
    // Rand ferner Häuser und Bäume vor dem Himmel: Die Kantenglättung mischt deren Farbe ohne Dunst hinein (dunkle Striche). Je dichter der Dunst dort ist, desto mehr zählt der Himmel daneben
    float fern = 0.0; ivec2 weg = ivec2(0);
    for (int i = 0; i < 4; i++) {
      ivec2 o = i == 0 ? ivec2(1, 0) : i == 1 ? ivec2(-1, 0) : i == 2 ? ivec2(0, 1) : ivec2(0, -1);
      float q = texelFetch(tDepth, clamp(px + o, ivec2(0), size - 1), 0).x;
      if (q < 0.999999 && q > fern) { fern = q; weg = o; }
    }
    if (fern > 0.0) {
      float d = length(vRayV) * -perspectiveDepthToViewZ(fern, uNear, uFar); vec4 L = luft(dir.y, d); ivec2 q = clamp(px - weg, ivec2(0), size - 1);
      col = mix(texelFetch(tDepth, q, 0).x >= 0.999999 ? farbe(q) : skyAir(dir), col, L.y * L.w * (1.0 - smoothstep(uViewDist * 0.72, uViewDist * 0.97, d)));
    }
    // Himmel: nur der Wetternebel liegt davor (die Atmosphäre steckt schon im Himmelsbild)
    float up = max(dir.y, 0.02);
    float tF = uFogSigma * uFogH * exp(-max(uCamY - uFogBase, 0.0) / uFogH) / up;
    float T = exp(-tF);
    gl_FragColor = vec4(col * T + fogLight * (1.0 - T), 1.0);
    return;
  }
  float vz = perspectiveDepthToViewZ(depth, uNear, uFar);
  float dist = length(vRayV) * (-vz);
  vec4 L = luft(dir.y, dist);
  vec3 Ta = L.xyz;
  float Tf = L.w;
  vec3 skyH = skyAir(normalize(vec3(dir.x, max(dir.y, 0.012), dir.z)));
  vec3 c = col * Ta + skyH * (1.0 - Ta);
  c = c * Tf + fogLight * (1.0 - Tf);
  // Weltrand verbergen
  float e = smoothstep(uViewDist * 0.72, uViewDist * 0.97, dist);
  c = mix(c, skyH * mix(1.0, Tf, 0.5) + fogLight * (1.0 - Tf) * 0.5, e);
  gl_FragColor = vec4(c, 1.0);
}
`;

// Bloom: 13-Abgriff-Verkleinerung (erste Stufe mit Karis-Mittel gegen Glühwürmchen und weicher Schwelle)
const DOWN_FRAG = /* glsl */`
precision highp float;
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uFirst, uThreshold, uExposure;
varying vec2 vUv;
vec3 s(vec2 o) { return texture(tSrc, vUv + uTexel * o).rgb; }
float lumi(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 karis(vec3 c) { return c / (1.0 + lumi(c) * uExposure * 0.25); }
void main() {
  vec3 a = s(vec2(-2.0, 2.0)), b = s(vec2(0.0, 2.0)), c = s(vec2(2.0, 2.0));
  vec3 d = s(vec2(-2.0, 0.0)), e = s(vec2(0.0)), f = s(vec2(2.0, 0.0));
  vec3 g = s(vec2(-2.0, -2.0)), h = s(vec2(0.0, -2.0)), i = s(vec2(2.0, -2.0));
  vec3 j = s(vec2(-1.0, 1.0)), k = s(vec2(1.0, 1.0)), l = s(vec2(-1.0, -1.0)), m = s(vec2(1.0, -1.0));
  vec3 o;
  if (uFirst > 0.5) {
    o = karis((j + k + l + m) * 0.25) * 0.5
      + karis((a + b + d + e) * 0.25) * 0.125 + karis((b + c + e + f) * 0.25) * 0.125
      + karis((d + e + g + h) * 0.25) * 0.125 + karis((e + f + h + i) * 0.25) * 0.125;
    // weiche Schwelle (in belichteten Werten): nur Helles leuchtet deutlich
    float br = lumi(o) * uExposure;
    float soft = clamp(br - uThreshold * 0.5, 0.0, uThreshold);
    soft = soft * soft / (4.0 * uThreshold + 1e-4);
    float w = max(soft, br - uThreshold) / max(br, 1e-4);
    o *= w;
  } else {
    o = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  }
  gl_FragColor = vec4(o, 1.0);
}
`;
const UP_FRAG = /* glsl */`
precision highp float;
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uScale;
varying vec2 vUv;
vec3 s(vec2 o) { return texture(tSrc, vUv + uTexel * o).rgb; }
void main() {
  vec3 o = s(vec2(-1.0, 1.0)) + 2.0 * s(vec2(0.0, 1.0)) + s(vec2(1.0, 1.0))
    + 2.0 * s(vec2(-1.0, 0.0)) + 4.0 * s(vec2(0.0)) + 2.0 * s(vec2(1.0, 0.0))
    + s(vec2(-1.0, -1.0)) + 2.0 * s(vec2(0.0, -1.0)) + s(vec2(1.0, -1.0));
  gl_FragColor = vec4(o / 16.0 * uScale, 1.0);
}
`;

// Lichtstrahlen: Maske (heller Himmel nahe der Sonne, nicht verdeckt) und radiales Verwischen zur Sonne hin
const RAYMASK_FRAG = /* glsl */`
precision highp float;
uniform sampler2D tColor, tDepth;
uniform vec2 uSunUV;
uniform float uAspect, uExposure;
varying vec2 vUv;
void main() {
  float d = texture(tDepth, vUv).x;
  vec3 c = texture(tColor, vUv).rgb;
  vec2 dv = (vUv - uSunUV) * vec2(uAspect, 1.0);
  float w = exp(-dot(dv, dv) * 11.0);
  float sky = d >= 0.999999 ? 1.0 : 0.0;
  // helle Himmelsstellen zählen, sehr Helles (Sonnenscheibe) begrenzen
  vec3 m = c * uExposure;
  m = m / (1.0 + dot(m, vec3(0.2126, 0.7152, 0.0722)) * 0.6);
  gl_FragColor = vec4(m * sky * w, 1.0);
}
`;
const RAYBLUR_FRAG = /* glsl */`
precision highp float;
uniform sampler2D tSrc;
uniform vec2 uSunUV;
uniform float uLen;
varying vec2 vUv;
void main() {
  const int N = 28;
  vec2 delta = (vUv - uSunUV) * uLen / float(N);
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec2 uv = vUv - delta * j;
  vec3 acc = vec3(0.0);
  float w = 1.0, ws = 0.0;
  for (int i = 0; i < N; i++) {
    acc += texture(tSrc, uv).rgb * w; ws += w;
    w *= 0.955; uv -= delta;
  }
  gl_FragColor = vec4(acc / ws, 1.0);
}
`;

const FINAL_FRAG = /* glsl */`
precision highp float;
uniform sampler2D tColor, tBloom, tRays;
uniform float uExposure, uBloom, uRays, uTime, uVignette, uGrain, uSat, uContrast, uFlash, uWarm, uSharp;
uniform vec3 uRayCol;
varying vec2 vUv;
vec3 RRTAndODTFit(vec3 v) {
  vec3 a = v * (v + 0.0245786) - 0.000090537;
  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return a / b;
}
vec3 aces(vec3 c) {
  const mat3 IN = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
  const mat3 OUT = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
  return clamp(OUT * RRTAndODTFit(IN * c), 0.0, 1.0);
}
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main() {
  vec3 c = texture(tColor, vUv).rgb;
  // Nachschärfen innerhalb der Nachbarfarben (holt Asphalt und Fassaden aus dem Weichen, ohne helle Säume)
  if (uSharp > 0.0) {
    vec2 px = 1.0 / vec2(textureSize(tColor, 0));
    vec3 n1 = texture(tColor, vUv + vec2(0.0, px.y)).rgb, n2 = texture(tColor, vUv - vec2(0.0, px.y)).rgb, n3 = texture(tColor, vUv + vec2(px.x, 0.0)).rgb, n4 = texture(tColor, vUv - vec2(px.x, 0.0)).rgb;
    vec3 lo = min(c, min(min(n1, n2), min(n3, n4))), hi = max(c, max(max(n1, n2), max(n3, n4)));
    c = clamp(c + (c - (n1 + n2 + n3 + n4) * 0.25) * uSharp, lo, hi);
  }
  c += texture(tBloom, vUv).rgb * uBloom;
  c += texture(tRays, vUv).rgb * uRayCol * uRays;
  c *= uExposure / 0.6 * (1.0 + uFlash * 0.5);
  c = aces(c);
  // Farbstimmung: Sättigung, sanfte S-Kurve, Schatten leicht kühl, Lichter leicht warm
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSat);
  vec3 sc = c * c * (3.0 - 2.0 * c);
  c = mix(c, sc, uContrast);
  vec3 cool = vec3(0.995, 1.0, 1.012), warm = vec3(1.03, 1.0, 0.955);
  c *= mix(cool, warm, smoothstep(0.15, 0.75, l)) * uWarm + (1.0 - uWarm);
  // Vignette
  vec2 q = vUv - 0.5;
  c *= 1.0 - uVignette * smoothstep(0.15, 0.75, dot(q, q) * 2.0);
  gl_FragColor = linearToOutputTexel(vec4(clamp(c, 0.0, 1.0), 1.0));
  // feines Korn (verhindert auch Stufen im Himmelsverlauf)
  float n = hash12(gl_FragCoord.xy + fract(uTime * 7.31) * 397.0) + hash12(gl_FragCoord.yx * 1.37 + fract(uTime * 3.17) * 211.0) - 1.0;
  gl_FragColor.rgb += n * uGrain;
}
`;

function rt(w, h, opts = {}) {
  const t = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false, ...opts });
  t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter;
  t.texture.generateMipmaps = false;
  t.texture.wrapS = t.texture.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export class PostFX {
  constructor(renderer, env) {
    this.r = renderer;
    this.env = env;
    this.enabled = true;
    this.w = 0; this.h = 0; this.samples = 4;
    this.sceneRT = null;
    this.fogRT = rt(4, 4);
    this.mips = [];
    this.rayA = rt(4, 4); this.rayB = rt(4, 4);
    this.black = rt(1, 1);
    const sky = env.skyR.uniforms;
    this.cam = { uInvProj: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() } };
    this.fogMat = new THREE.ShaderMaterial({
      uniforms: { ...sky, ...this.cam, tColor: { value: null }, tDepth: { value: null }, uNear: { value: 0.5 }, uFar: { value: 12000 }, uCamY: { value: 0 },
        uAirK: { value: 3 }, uFogSigma: { value: 0 }, uFogH: { value: 900 }, uFogBase: { value: 0 }, uViewDist: { value: 3000 }, uRain: { value: 0 },
        uSunCol: { value: new THREE.Color() }, uFogAmb: { value: new THREE.Color() } },
      vertexShader: RAY_VERT, fragmentShader: FOG_FRAG, depthTest: false, depthWrite: false,
    });
    this.downMat = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 0 }, uThreshold: { value: 1.1 }, uExposure: { value: 1 } }, vertexShader: QUAD_VERT, fragmentShader: DOWN_FRAG, depthTest: false, depthWrite: false });
    this.upMat = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uScale: { value: 1 } }, vertexShader: QUAD_VERT, fragmentShader: UP_FRAG, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
    this.maskMat = new THREE.ShaderMaterial({ uniforms: { tColor: { value: null }, tDepth: { value: null }, uSunUV: { value: new THREE.Vector2() }, uAspect: { value: 1 }, uExposure: { value: 1 } }, vertexShader: QUAD_VERT, fragmentShader: RAYMASK_FRAG, depthTest: false, depthWrite: false });
    this.rayMat = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null }, uSunUV: { value: new THREE.Vector2() }, uLen: { value: 0.6 } }, vertexShader: QUAD_VERT, fragmentShader: RAYBLUR_FRAG, depthTest: false, depthWrite: false });
    this.finalMat = new THREE.ShaderMaterial({
      uniforms: { tColor: { value: null }, tBloom: { value: null }, tRays: { value: null }, uExposure: { value: 0.6 }, uBloom: { value: 0.06 }, uRays: { value: 0 }, uRayCol: { value: new THREE.Color(1, 0.9, 0.7) },
        uTime: { value: 0 }, uVignette: { value: 0.22 }, uGrain: { value: 0.012 }, uSat: { value: 1.08 }, uContrast: { value: 0.12 }, uFlash: { value: 0 }, uWarm: { value: 1 }, uSharp: { value: 0.45 } },
      vertexShader: QUAD_VERT, fragmentShader: FINAL_FRAG, depthTest: false, depthWrite: false, toneMapped: false,
    });
    this.quad = new FullScreenQuad(this.fogMat);
    this._v = new THREE.Vector3(); this._sz = new THREE.Vector2();
    this.time = 0;
    this.fogBase = null;
  }

  _alloc(w, h) {
    this.w = w; this.h = h;
    if (this.sceneRT) { this.sceneRT.depthTexture.dispose(); this.sceneRT.dispose(); }
    // Kantenglättung je nach Bildgröße (sehr große Bilder: weniger Abtastungen)
    this.samples = w * h > 4.2e6 ? 0 : w * h > 2.3e6 ? 2 : 4;
    const dt = new THREE.DepthTexture(w, h);
    dt.type = THREE.UnsignedIntType;
    this.sceneRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.samples, depthTexture: dt, stencilBuffer: false });
    this.sceneRT.texture.minFilter = this.sceneRT.texture.magFilter = THREE.LinearFilter;
    this.sceneRT.texture.generateMipmaps = false;
    this.fogRT.setSize(w, h);
    for (const m of this.mips) m.dispose();
    this.mips = [];
    let mw = Math.max(1, w >> 1), mh = Math.max(1, h >> 1);
    for (let i = 0; i < 6 && mw >= 4 && mh >= 4; i++) { this.mips.push(rt(mw, mh)); mw >>= 1; mh >>= 1; }
    this.rayA.setSize(Math.max(4, w >> 2), Math.max(4, h >> 2)); this.rayB.setSize(Math.max(4, w >> 2), Math.max(4, h >> 2));
  }

  _pass(mat, target) {
    this.quad.material = mat;
    this.r.setRenderTarget(target);
    this.quad.render(this.r);
  }

  // Szene mit Nachbearbeitung auf den Bildschirm bringen
  render(scene, camera, dt, info) {
    const r = this.r;
    r.getDrawingBufferSize(this._sz);
    const w = Math.max(4, this._sz.x | 0), h = Math.max(4, this._sz.y | 0);
    if (w !== this.w || h !== this.h || !this.sceneRT) this._alloc(w, h);
    this.time += dt;
    // Leuchtmaterialien: im Bild etwa so hell wie ohne Nachbearbeitung (unabhängig von der Belichtung), etwas über Weiß zum Schimmern
    GLOW.value = 1.7 * 0.6 / Math.max(0.2, this.env.exposure);
    // 1) Szene in HDR
    r.setRenderTarget(this.sceneRT);
    r.render(scene, camera);
    const autoClear = r.autoClear;
    r.autoClear = false;
    const env = this.env, fi = env.fogInfo;
    // 2) Luftperspektive und Nebel
    this.cam.uInvProj.value.copy(camera.projectionMatrixInverse);
    this.cam.uCamWorld.value.copy(camera.matrixWorld);
    const fu = this.fogMat.uniforms;
    fu.tColor.value = this.sceneRT.texture; fu.tDepth.value = this.sceneRT.depthTexture;
    fu.uNear.value = camera.near; fu.uFar.value = camera.far;
    fu.uCamY.value = camera.position.y;
    const ground = info && info.groundY !== undefined ? info.groundY : camera.position.y - 2;
    this.fogBase = this.fogBase === null ? ground : this.fogBase + (ground - this.fogBase) * Math.min(1, dt * 0.5);
    fu.uFogBase.value = this.fogBase;
    // Sichtweite (Koschmieder): 3,9 / Sichtweite; nur der Anteil, den die normale Luftperspektive nicht abdeckt
    const vis = Math.max(0.05, fi.vis) * 1000;
    fu.uFogSigma.value = vis < 30000 ? Math.max(0, 3.912 / vis - 3.912 / 30000) : 0;
    fu.uFogH.value = fi.fogH;
    fu.uViewDist.value = env.viewDist;
    fu.uRain.value = fi.rain;
    fu.uAirK.value = 3.0;
    fu.uSunCol.value.copy(fi.sunCol);
    // dichter Nebel ist hell (streut viel Licht); bei Sichtweiten unter 2 km heller
    fu.uFogAmb.value.copy(fi.ambient).multiplyScalar(0.9 + 0.7 * Math.max(0, 1 - fi.vis / 2));
    this._pass(this.fogMat, this.fogRT);
    // 3) Bloom
    const exposure = env.exposure;
    const dm = this.downMat.uniforms, um = this.upMat.uniforms;
    let src = this.fogRT;
    for (let i = 0; i < this.mips.length; i++) {
      dm.tSrc.value = src.texture; dm.uTexel.value.set(1 / src.width, 1 / src.height);
      dm.uFirst.value = i === 0 ? 1 : 0; dm.uExposure.value = exposure;
      this._pass(this.downMat, this.mips[i]);
      src = this.mips[i];
    }
    for (let i = this.mips.length - 1; i > 0; i--) {
      const s = this.mips[i], t = this.mips[i - 1];
      um.tSrc.value = s.texture; um.uTexel.value.set(1 / s.width, 1 / s.height); um.uScale.value = 1;
      this._pass(this.upMat, t);
    }
    // 4) Lichtstrahlen (nur wenn die Sonne vor der Kamera und nicht zu hoch steht)
    const fm = this.finalMat.uniforms;
    const sd = env.sunDir;
    const p = this._v.copy(camera.position).addScaledVector(sd, 1000).project(camera);
    const fwd = camera.getWorldDirection(this._v2 || (this._v2 = new THREE.Vector3())).dot(sd);
    const onScreen = fwd > 0 ? 1 - THREE.MathUtils.smoothstep(Math.max(Math.abs(p.x), Math.abs(p.y)), 0.9, 1.6) : 0;
    const low = 1 - THREE.MathUtils.smoothstep(Math.asin(Math.max(-1, Math.min(1, sd.y))) * 180 / Math.PI, 25, 55);
    const raysK = onScreen * low * fi.sunVis * THREE.MathUtils.smoothstep(sd.y, -0.03, 0.02) * (1 - fi.overcast);
    if (raysK > 0.01) {
      const su = new THREE.Vector2(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
      const mm = this.maskMat.uniforms;
      mm.tColor.value = this.fogRT.texture; mm.tDepth.value = this.sceneRT.depthTexture; mm.uSunUV.value.copy(su); mm.uAspect.value = w / h; mm.uExposure.value = exposure;
      this._pass(this.maskMat, this.rayA);
      const ru = this.rayMat.uniforms;
      ru.tSrc.value = this.rayA.texture; ru.uSunUV.value.copy(su); ru.uLen.value = 0.75;
      this._pass(this.rayMat, this.rayB);
      ru.tSrc.value = this.rayB.texture; ru.uLen.value = 0.3;
      this._pass(this.rayMat, this.rayA);
      fm.tRays.value = this.rayA.texture;
      fm.uRayCol.value.setRGB(fi.sunCol.r, fi.sunCol.g, fi.sunCol.b).multiplyScalar(1 / Math.max(1e-3, Math.max(fi.sunCol.r, fi.sunCol.g, fi.sunCol.b))).lerp(new THREE.Color(1, 1, 1), 0.35);
    } else fm.tRays.value = this.black.texture;
    // 5) Zusammensetzen
    fm.tColor.value = this.fogRT.texture; fm.tBloom.value = this.mips.length ? this.mips[0].texture : this.black.texture;
    fm.uExposure.value = exposure;
    fm.uRays.value = raysK * 0.38 / Math.max(0.3, exposure);
    fm.uTime.value = this.time;
    fm.uFlash.value = fi.flash || 0;
    fm.uBloom.value = 0.08 + 0.02 * env.nightF + 0.05 * Math.min(1, Math.max(0, fi.haze - 1.5) / 2);
    fm.uSat.value = 1.06 + 0.06 * (1 - fi.overcast) - 0.12 * fi.rain;
    fm.uWarm.value = 1 - 0.6 * fi.overcast;
    this._pass(this.finalMat, null);
    r.autoClear = autoClear;
  }

  dispose() {
    if (this.sceneRT) { this.sceneRT.depthTexture.dispose(); this.sceneRT.dispose(); }
    for (const t of [this.fogRT, this.rayA, this.rayB, this.black, ...this.mips]) t.dispose();
  }
}
