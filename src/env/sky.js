// Himmel: Atmosphäre (aus den Tabellen), Sonnenscheibe, Mond mit Phase, Sterne, Haufen- und Federwolken.
// Für die Ansicht wird der Himmel in halber Auflösung in ein HDR-Bild gerechnet (Hintergrund der Szene),
// für die Umgebungs-Reflexionen gibt es eine Kuppel mit vereinfachten Wolken.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { ATMO_GLSL, RG } from './atmosphere.js';

// ---------------------------------------------------------------- Rauschtextur (kachelbar, einmalig auf der GPU)
const NOISE_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}
float gnoise(vec2 p, float per) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(hash2(mod(i, per)), f);
  float b = dot(hash2(mod(i + vec2(1.0, 0.0), per)), f - vec2(1.0, 0.0));
  float c = dot(hash2(mod(i + vec2(0.0, 1.0), per)), f - vec2(0.0, 1.0));
  float d = dot(hash2(mod(i + vec2(1.0, 1.0), per)), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 uv, float per, int oct) {
  float s = 0.0, a = 0.5, n = 0.0;
  for (int i = 0; i < 6; i++) {
    if (i >= oct) break;
    s += a * gnoise(uv * per, per); n += a; per *= 2.0; a *= 0.5;
  }
  return clamp(s / n * 1.35 + 0.5, 0.0, 1.0);
}
float worley(vec2 p, float per) {
  vec2 i = floor(p), f = fract(p);
  float md = 1.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 n = vec2(float(x), float(y));
    vec2 o = hash2(mod(i + n, per)) * 0.5 + 0.5;
    md = min(md, length(n + o - f));
  }
  return md;
}
void main() {
  vec2 uv = vUv;
  float r = fbm(uv, 4.0, 6);
  float g = fbm(uv + 0.37, 8.0, 5);
  float w = (1.0 - worley(uv * 6.0, 6.0)) * 0.55 + (1.0 - worley(uv * 12.0, 12.0)) * 0.3 + (1.0 - worley(uv * 24.0, 24.0)) * 0.15;
  float a = fbm(uv + 0.71, 16.0, 4);
  gl_FragColor = vec4(r, g, clamp((w - 0.25) * 1.6, 0.0, 1.0), a);
}
`;

function makeNoise(renderer) {
  const rt = new THREE.WebGLRenderTarget(256, 256, { depthBuffer: false, stencilBuffer: false });
  const t = rt.texture;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  const m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: NOISE_FRAG, depthTest: false, depthWrite: false });
  const q = new FullScreenQuad(m), prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt); q.render(renderer); renderer.setRenderTarget(prev);
  q.dispose(); m.dispose();
  return t;
}

// ---------------------------------------------------------------- Himmel (GLSL)
export const SKY_GLSL = /* glsl */`
${ATMO_GLSL}
uniform sampler2D uSkyLUT, uMoonLUT, uNoise;
uniform vec3 uSunDir, uMoonDir;
uniform float uSunE, uMoonE, uSunDisc;
uniform float uCamAltKm;
uniform vec2 uCamXZ;          // Kameraposition (km, Welt) für die Wolkenlage
uniform vec2 uWind;           // aufsummierte Wolkendrift (km)
uniform float uTime;
uniform float uCover, uCloudDens, uCloudDark, uCirrus, uOvercast, uHazeSky;
uniform vec3 uSunCloud, uSunCirrus, uAmbTop, uAmbBot, uMoonCol;
uniform float uStars, uPixelAngle, uFlash;

float gLod = 0.0;   // Mip-Stufe der Rauschtextur für den aktuellen Strahl (Entfernung)
float hash13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 hash33(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
float hg(float c, float g) { float g2 = g * g; return (1.0 - g2) / (4.0 * PI_A * pow(max(1.0 + g2 - 2.0 * g * c, 1e-4), 1.5)); }

vec3 atmosphere(vec3 dir) {
  vec3 c = texture(uSkyLUT, skyViewUV(dir, uSunDir)).rgb * uSunE;
  if (uMoonE > 0.0) c += texture(uMoonLUT, skyViewUV(dir, uMoonDir)).rgb * uMoonE;
  return c;
}

// Abstand zur Höhe hKm (über NN) entlang dir, Kamera in Höhe uCamAltKm
float distToAlt(vec3 dir, float hKm) {
  float rc = RG + uCamAltKm, rh = RG + hKm, mu = dir.y;
  return -rc * mu + sqrt(max(rc * rc * mu * mu - rc * rc + rh * rh, 0.0));
}
float altAt(vec3 dir, float t) { float rc = RG + uCamAltKm; return sqrt(rc * rc + t * t + 2.0 * rc * t * dir.y) - RG; }

// ---- Haufenwolken: 2D-Felder mit Höhenprofil, Selbstschatten durch Lichtschritte zur Sonne
float cloudBase() { return max(1.5, uCamAltKm + 0.7); }
float cloudTop() { return cloudBase() + mix(1.4, 2.6, uCloudDark); }
float cloudColumn(vec2 xz) {
  vec2 uv = (xz + uWind) * (1.0 / 38.0);
  float a = textureLod(uNoise, uv, gLod).r, b = textureLod(uNoise, uv * 3.1 + vec2(0.31, 0.67), gLod + 1.6).g;
  float base = a * 0.6 + b * 0.4;
  float th = 1.0 - uCover;
  return (base - th) / max(1.0 - th, 0.06);
}
float cloudDensity(vec3 p, float hf, float detail) {
  float v = cloudColumn(p.xz);
  if (v <= 0.0) return 0.0;
  // Säulenhöhe nach Stärke: kräftige Stellen türmen sich auf, Ränder bleiben flach
  float top = clamp(0.25 + v * 1.1, 0.0, 1.0);
  float prof = smoothstep(0.0, 0.08, hf) * (1.0 - smoothstep(top * 0.45, top, hf));
  float d = min(v * 1.6, 1.0) * prof;
  if (detail > 0.0 && d > 0.0) {
    vec2 duv = (p.xz + uWind * 1.35) * (1.0 / 4.2) + vec2(hf * 0.23, -hf * 0.17);
    float det = textureLod(uNoise, duv, gLod + 3.2).b * 0.7 + textureLod(uNoise, duv * 3.7, gLod + 5.1).a * 0.3;
    d -= (1.0 - det) * (0.55 - 0.35 * d) * detail;
  }
  return clamp(d, 0.0, 1.0);
}
vec4 cumulus(vec3 dir, float jitter, int steps, int lsteps, out float tHit) {
  tHit = 1e9;
  if (dir.y < 0.003 || uCover < 0.01) return vec4(0.0, 0.0, 0.0, 1.0);
  float cb = cloudBase(), ct = cloudTop();
  float t0 = distToAlt(dir, cb), t1 = distToAlt(dir, ct);
  t1 = min(t1, t0 + 10.0);
  if (t0 > 90.0) return vec4(0.0, 0.0, 0.0, 1.0);
  steps = min(steps * 2, max(steps, int((t1 - t0) / 0.45)));   // flache Blicke: mehr Schritte
  float dt = (t1 - t0) / float(steps);
  gLod = max(0.0, log2(max(1.0, uPixelAngle * t0 * 256.0 / 38.0 * 1.5)));
  float cosT = dot(dir, uSunDir);
  float ph = mix(hg(cosT, 0.62), hg(cosT, -0.2), 0.35) * 4.0 * PI_A;   // Silberrand zur Sonne hin
  float sigma = mix(9.0, 16.0, uCloudDark);
  vec3 col = vec3(0.0); float T = 1.0;
  vec3 sunL = uSunCloud * pow(1.0 - uOvercast, 1.5);
  for (int i = 0; i < 28; i++) {
    if (i >= steps) break;
    float t = t0 + (float(i) + jitter) * dt;
    float alt = altAt(dir, t);
    float hf = clamp((alt - cb) / (ct - cb), 0.0, 1.0);
    vec3 p = vec3(uCamXZ.x + dir.x * t, alt, uCamXZ.y + dir.z * t);
    float d = cloudDensity(p, hf, 1.0);
    if (d > 0.005) {
      tHit = min(tHit, t);
      // Licht: wenige Schritte Richtung Sonne
      float od = 0.0, s = 0.0;
      for (int k = 1; k <= 4; k++) {
        if (k > lsteps) break;
        float ds = 0.18 * float(k);
        s += ds;
        vec3 q = p + uSunDir * s;
        float hq = clamp((q.y - cb) / (ct - cb), 0.0, 1.0);
        od += cloudDensity(q, hq, 0.0) * ds;
      }
      float lightT = exp(-od * sigma * 0.9);
      float powder = 1.0 - exp(-d * sigma * 0.35);
      vec3 amb = mix(uAmbBot, uAmbTop, hf * hf) * (0.65 + 0.35 * hf);
      vec3 S = sunL * lightT * ph * mix(0.55, 1.0, powder) + amb;
      float st = d * sigma;
      float ex = exp(-st * dt);
      col += T * S * (1.0 - ex);
      T *= ex;
      if (T < 0.02) break;
    }
  }
  return vec4(col, T);
}

// ---- Federwolken (Zirren) in ~9 km: dünn, lange Streifen, bleiben nach Sonnenuntergang am längsten rot
vec4 cirrus(vec3 dir) {
  if (dir.y < 0.003 || uCirrus < 0.01) return vec4(0.0, 0.0, 0.0, 1.0);
  float t = distToAlt(dir, 9.0);
  if (t > 260.0) return vec4(0.0, 0.0, 0.0, 1.0);
  vec2 xz = uCamXZ + dir.xz * t + uWind * 2.2;
  vec2 w = normalize(vec2(0.8, 0.6));
  vec2 st = vec2(dot(xz, w), dot(xz, vec2(-w.y, w.x)));
  vec2 uv = st * vec2(1.0 / 140.0, 1.0 / 28.0);
  float cl = max(0.0, log2(max(1.0, uPixelAngle * t * 256.0 / 28.0 * 1.5)));
  float n = textureLod(uNoise, uv, cl).g * 0.6 + textureLod(uNoise, uv * vec2(2.3, 4.1) + 0.2, cl + 2.0).a * 0.4;
  float m = textureLod(uNoise, xz * (1.0 / 220.0), max(0.0, cl - 3.0)).r;
  float a = smoothstep(0.52, 0.85, n * (0.6 + 0.8 * m)) * uCirrus * 0.75;
  float cosT = dot(dir, uSunDir);
  vec3 c = uSunCirrus * (0.35 + 2.2 * hg(cosT, 0.55) * 4.0 * PI_A * 0.25) + uAmbTop * 0.9;
  return vec4(c * a, 1.0 - a);
}

vec3 starField(vec3 dir) {
  vec3 p = dir * 150.0, c = floor(p);
  vec3 h = hash33(c);
  if (h.x < 0.955) return vec3(0.0);
  vec3 sp = normalize(c + 0.3 + 0.4 * hash33(c + 17.0));
  float d = acos(clamp(dot(dir, sp), -1.0, 1.0)) / max(uPixelAngle, 1e-5);
  float mag = pow(h.y, 7.0) * 7.0 + 0.18;
  float tw = 0.7 + 0.3 * sin(uTime * (1.5 + h.z * 5.0) + h.y * 60.0);
  return mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.86, 0.66), h.z) * exp(-d * d * 1.4) * mag * tw;
}

vec3 moonDisc(vec3 dir) {
  float cm = dot(dir, uMoonDir);
  const float mR = 0.0095;
  vec3 col = vec3(0.0);
  if (cm > cos(mR * 1.15)) {
    vec3 up = abs(uMoonDir.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 tx = normalize(cross(up, uMoonDir)), ty = cross(uMoonDir, tx);
    vec2 q = vec2(dot(dir, tx), dot(dir, ty)) / mR;
    float rr = dot(q, q);
    float aa = 1.0 - smoothstep(1.0 - 2.0 * uPixelAngle / mR, 1.0, sqrt(rr));
    if (rr < 1.0) {
      vec3 n = normalize(q.x * tx + q.y * ty - sqrt(1.0 - rr) * uMoonDir);
      float lit = smoothstep(-0.04, 0.12, dot(n, uSunDir));
      float mar = textureLod(uNoise, q * 0.16 + vec2(0.43, 0.27), 0.0).r;
      float alb = mix(0.62, 1.0, smoothstep(0.38, 0.62, mar));
      col = uMoonCol * alb * (lit + 0.012) * aa;
    }
  }
  return col;
}

// Wolkenschicht als (Licht, Durchlässigkeit); Dunst bis zur Wolke ist eingerechnet:
// Endfarbe = (Himmel + Hintergrund) * a + rgb
vec4 cloudLayer(vec3 dir, float jitter, int steps, int lsteps) {
  float tc;
  vec4 cu = cumulus(dir, jitter, steps, lsteps, tc);
  vec4 ci = cirrus(dir);
  float fade = 1.0 - exp(-tc / mix(45.0, 22.0, uHazeSky));
  float Tq = mix(cu.a, 1.0, fade);
  return vec4(ci.rgb * Tq + cu.rgb * (1.0 - fade), ci.a * Tq);
}
uniform vec3 uNightSky;
// Atmosphäre mit Wetteranpassung (bedeckt: grau und gleichmäßig, Dunst: zum Horizont heller), Nachthimmel
vec3 skyAir(vec3 dir) {
  vec3 sky = atmosphere(dir);
  float lum = dot(sky, vec3(0.2126, 0.7152, 0.0722));
  sky = mix(sky, vec3(lum) * vec3(0.92, 0.96, 1.0) * mix(1.0, 1.6, smoothstep(0.0, 0.6, dir.y)), uOvercast * 0.85);
  sky = mix(sky, vec3(lum) * vec3(1.0, 0.98, 0.95) * 1.1, uHazeSky * (1.0 - smoothstep(0.0, 0.5, dir.y)) * 0.6);
  // Nachtleuchten: Luftleuchten oben, Stadtlicht zum Horizont hin
  float hz = 1.0 - smoothstep(0.0, 0.35, max(dir.y, 0.0));
  sky += uNightSky * (0.45 + 0.55 * (1.0 - max(dir.y, 0.0))) + uNightSky * vec3(4.2, 2.3, 1.0) * hz * hz;
  return sky;
}
vec3 skyBack(vec3 dir) {
  vec3 bg = vec3(0.0);
  float cs = dot(dir, uSunDir);
  const float sR = 0.0075;
  if (cs > cos(sR * 1.3) && uSunDisc > 0.0) {
    float a = acos(clamp(cs, -1.0, 1.0)) / sR;
    float limb = 1.0 - 0.55 * (1.0 - sqrt(max(0.0, 1.0 - min(a * a, 1.0))));
    float edge = 1.0 - smoothstep(1.0 - 1.5 * uPixelAngle / sR, 1.0, a);
    bg += transmittanceA(RG + uCamAltKm + 0.01, dir.y) * uSunDisc * limb * edge;
  }
  if (uStars > 0.0 && dir.y > -0.02) bg += starField(dir) * uStars;
  if (uMoonE > 0.0 || uMoonCol.x > 0.0) bg += moonDisc(dir);
  return bg * (1.0 - uOvercast);
}
vec3 skyFinal(vec3 dir, vec4 cl, bool full) {
  vec3 col = skyAir(dir);
  if (full) col += skyBack(dir);
  col = col * cl.a + cl.rgb;
  col += vec3(0.55, 0.6, 0.85) * uFlash * (1.0 - cl.a * 0.7) * smoothstep(-0.05, 0.3, dir.y);
  return col;
}
`;

const QUAD_VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const DIR_VERT = /* glsl */`
uniform mat4 uInvProj, uCamWorld;
varying vec3 vDir;
varying vec2 vUv;
void main() {
  vec4 v = uInvProj * vec4(position.xy, 1.0, 1.0);
  vDir = (uCamWorld * vec4(v.xyz / v.w, 0.0)).xyz;
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;
// 1) Wolken in reduzierter Auflösung
const CLOUD_FRAG = /* glsl */`
precision highp float;
${SKY_GLSL}
varying vec3 vDir;
uniform int uSteps, uLSteps;
void main() {
  vec3 dir = normalize(vDir);
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  gl_FragColor = cloudLayer(dir, j, uSteps, uLSteps);
}
`;
// 2) Weichzeichnen (trennbar, 5 Abgriffe) gegen das Raster der versetzten Abtastung
const BLUR_FRAG = /* glsl */`
precision highp float;
uniform sampler2D uTex;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec4 c = texture(uTex, vUv) * 0.3829;
  c += (texture(uTex, vUv + uStep) + texture(uTex, vUv - uStep)) * 0.2417;
  c += (texture(uTex, vUv + 2.0 * uStep) + texture(uTex, vUv - 2.0 * uStep)) * 0.0668;
  gl_FragColor = c;
}
`;
// 3) Himmel in voller Auflösung: Atmosphäre, Sonne, Mond, Sterne, darüber die Wolken
const COMPOSE_FRAG = /* glsl */`
precision highp float;
${SKY_GLSL}
uniform sampler2D uClouds;
uniform vec4 uDunst;   // Nebelfarbe der Szene (ohne Nachbearbeitung), w: an/aus
varying vec3 vDir;
varying vec2 vUv;
void main() {
  vec3 dir = normalize(vDir);
  // Unter dem Horizont (dort, wo keine Kachel mehr geladen ist) geht die Dunstfarbe des Horizonts weiter: genau die Farbe,
  // in die das ferne Gelände ausläuft. Ohne das stünde dort ein dunkelblauer Streifen mit ausgefransten hellen Kanten.
  gl_FragColor = vec4(skyFinal(normalize(vec3(dir.x, max(dir.y, 0.012), dir.z)), texture(uClouds, vUv), dir.y > -0.02), 1.0);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uDunst.rgb, uDunst.w * (1.0 - smoothstep(0.012, 0.08, dir.y)));
}
`;
const SKY_DOME_FRAG = /* glsl */`
precision highp float;
${SKY_GLSL}
varying vec3 vDir;
void main() {
  vec3 dir = normalize(vDir);
  dir = normalize(vec3(dir.x, max(dir.y, 0.012), dir.z));
  // Umgebungslicht: Blau des Himmels abgemildert (Weißabgleich wie bei Auge und Kamera, sonst sind alle Schatten tiefblau)
  vec3 c = skyFinal(dir, cloudLayer(dir, 0.5, 5, 1), false);
  gl_FragColor = vec4(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 0.62), 1.0);
}
`;
const SKY_DOME_VERT = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = (modelMatrix * vec4(position, 0.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const rtOpts = { type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false };
function makeRT() {
  const rt = new THREE.WebGLRenderTarget(4, 4, rtOpts);
  rt.texture.minFilter = rt.texture.magFilter = THREE.LinearFilter;
  rt.texture.generateMipmaps = false;
  return rt;
}

export class SkyRenderer {
  constructor(renderer, atmo) {
    this.renderer = renderer;
    this.atmo = atmo;
    this.noise = makeNoise(renderer);
    const U = this.uniforms = {
      ...atmo.uniforms,
      uSkyLUT: { value: atmo.sunRT.texture }, uMoonLUT: { value: atmo.moonRT.texture }, uNoise: { value: this.noise },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uMoonDir: { value: new THREE.Vector3(0, -1, 0) },
      uSunE: { value: 20 }, uMoonE: { value: 0 }, uSunDisc: { value: 1500 },
      uCamAltKm: { value: 0.01 }, uCamXZ: { value: new THREE.Vector2() }, uWind: { value: new THREE.Vector2() }, uTime: { value: 0 },
      uCover: { value: 0.35 }, uCloudDens: { value: 1 }, uCloudDark: { value: 0 }, uCirrus: { value: 0.3 }, uOvercast: { value: 0 }, uHazeSky: { value: 0 },
      uSunCloud: { value: new THREE.Vector3(1, 1, 1) }, uSunCirrus: { value: new THREE.Vector3(1, 1, 1) },
      uAmbTop: { value: new THREE.Vector3(0.3, 0.4, 0.6) }, uAmbBot: { value: new THREE.Vector3(0.2, 0.2, 0.2) }, uMoonCol: { value: new THREE.Vector3(0, 0, 0) },
      uStars: { value: 0 }, uPixelAngle: { value: 0.002 }, uFlash: { value: 0 }, uNightSky: { value: new THREE.Vector3() },
    };
    const cam = { uInvProj: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() } };
    this.cam = cam;
    this.cloudMat = new THREE.ShaderMaterial({ uniforms: { ...U, ...cam, uSteps: { value: 8 }, uLSteps: { value: 2 } }, vertexShader: DIR_VERT, fragmentShader: CLOUD_FRAG, depthTest: false, depthWrite: false });
    this.blurMat = new THREE.ShaderMaterial({ uniforms: { uTex: { value: null }, uStep: { value: new THREE.Vector2() } }, vertexShader: QUAD_VERT, fragmentShader: BLUR_FRAG, depthTest: false, depthWrite: false });
    this.composeMat = new THREE.ShaderMaterial({ uniforms: { ...U, ...cam, uClouds: { value: null }, uDunst: { value: new THREE.Vector4() } }, vertexShader: DIR_VERT, fragmentShader: COMPOSE_FRAG, depthTest: false, depthWrite: false });
    this.quad = new FullScreenQuad(this.cloudMat);
    this.cloudRT = makeRT(); this.cloudRT2 = makeRT(); this.rt = makeRT();
    this.domeMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: SKY_DOME_VERT, fragmentShader: SKY_DOME_FRAG, side: THREE.BackSide, depthWrite: false, depthTest: false });
    this.scale = 0.5;
  }

  setQuality(q) {
    const s = { minimal: [3, 1, 0.2], sparsam: [4, 1, 0.25], low: [5, 1, 0.33], medium: [8, 2, 0.5], high: [10, 3, 0.5], ultra: [13, 4, 0.66] }[q] || [8, 2, 0.5];
    this.cloudMat.uniforms.uSteps.value = s[0]; this.cloudMat.uniforms.uLSteps.value = s[1]; this.scale = s[2];
    this.outScale = q === 'minimal' ? 0.5 : 1;   // Performance-Modus: Himmel in halber Auflösung (weich genug, wird hochskaliert)
  }

  _pass(mat, rt) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(rt);
    this.quad.render(this.renderer);
  }

  // Himmel für die aktuelle Kamera rechnen (vor dem Szenenbild); liefert die Textur für den Hintergrund
  render(camera) {
    const r = this.renderer;
    const size = r.getDrawingBufferSize(this._sz || (this._sz = new THREE.Vector2()));
    const W = Math.max(64, Math.round(size.x * (this.outScale || 1))), H = Math.max(36, Math.round(size.y * (this.outScale || 1)));
    const w = Math.max(96, Math.round(W * this.scale)), h = Math.max(54, Math.round(H * this.scale));
    if (this.cloudRT.width !== w || this.cloudRT.height !== h) { this.cloudRT.setSize(w, h); this.cloudRT2.setSize(w, h); }
    if (this.rt.width !== W || this.rt.height !== H) this.rt.setSize(W, H);
    this.cam.uInvProj.value.copy(camera.projectionMatrixInverse);
    this.cam.uCamWorld.value.copy(camera.matrixWorld);
    this.uniforms.uPixelAngle.value = camera.fov * Math.PI / 180 / h;
    const prev = r.getRenderTarget();
    this._pass(this.cloudMat, this.cloudRT);
    const bu = this.blurMat.uniforms;
    bu.uTex.value = this.cloudRT.texture; bu.uStep.value.set(1 / w, 0); this._pass(this.blurMat, this.cloudRT2);
    bu.uTex.value = this.cloudRT2.texture; bu.uStep.value.set(0, 1 / h); this._pass(this.blurMat, this.cloudRT);
    this.uniforms.uPixelAngle.value = camera.fov * Math.PI / 180 / H;
    this.composeMat.uniforms.uClouds.value = this.cloudRT.texture;
    this._pass(this.composeMat, this.rt);
    r.setRenderTarget(prev);
    return this.rt.texture;
  }

  domeMesh(radius = 100) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), this.domeMat);
    m.frustumCulled = false;
    return m;
  }
}

export { RG };
