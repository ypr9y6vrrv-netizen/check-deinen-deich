// Physikalisches Himmelsmodell (Rayleigh-, Mie- und Ozon-Streuung, angelehnt an Hillaire 2020):
// - Durchlässigkeit: optische Weglängen je Höhe/Richtung (CPU, einmalig) – Dunst wird zur Laufzeit eingerechnet
// - Mehrfachstreuung: kleine Tabelle (CPU, einmalig)
// - Himmelsansicht: 192×108-Tabelle je Bild auf der GPU (Richtung relativ zur Sonne bzw. zum Mond)
// Längen in km, Streukoeffizienten je km. Strahlungswerte gelten für Sonnen-Bestrahlungsstärke 1.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

export const RG = 6360, RT = 6460;
const BETA_R = [5.802e-3, 13.558e-3, 33.1e-3];
const BETA_MS = 3.996e-3, BETA_ME = 4.44e-3;
const BETA_O = [0.650e-3, 1.881e-3, 0.085e-3];
const HR = 8, HM = 1.2, MIE_G = 0.8, GROUND_ALBEDO = 0.3;
export const TW = 256, TH = 64, MSN = 32, SKY_W = 192, SKY_H = 108;

const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const ozone = (h) => Math.max(0, 1 - Math.abs(h - 25) / 15);

// ---------------------------------------------------------------- CPU-Tabellen
// Durchlässigkeit: je Texel die optischen Weglängen (Rayleigh, Mie, Ozon) bis zum Atmosphärenrand
function buildTransLengths() {
  const out = new Float32Array(TW * TH * 4);
  const H = Math.sqrt(RT * RT - RG * RG);
  const N = 40;
  for (let j = 0; j < TH; j++) {
    const rho = H * j / (TH - 1), r = Math.sqrt(rho * rho + RG * RG);
    for (let i = 0; i < TW; i++) {
      const dmin = RT - r, dmax = rho + H, d = dmin + (i / (TW - 1)) * (dmax - dmin);
      const mu = d === 0 ? 1 : clamp((H * H - rho * rho - d * d) / (2 * r * d), -1, 1);
      let lr = 0, lm = 0, lo = 0, tPrev = 0;
      for (let k = 1; k <= N; k++) {
        const t = d * (k / N) * (k / N), dt = t - tPrev, tm = (t + tPrev) / 2;
        tPrev = t;
        const h = Math.sqrt(r * r + tm * tm + 2 * r * mu * tm) - RG;
        lr += Math.exp(-h / HR) * dt; lm += Math.exp(-h / HM) * dt; lo += ozone(h) * dt;
      }
      const o = (j * TW + i) * 4;
      out[o] = lr; out[o + 1] = lm; out[o + 2] = lo; out[o + 3] = 1;
    }
  }
  return out;
}

// Weglängen (Rayleigh, Mie, Ozon) ab Radius r in Richtung mu (cos Zenitwinkel) – bilinear aus der Tabelle
function transLengths(L, r, mu, o) {
  const H = Math.sqrt(RT * RT - RG * RG);
  const rho = Math.sqrt(Math.max(0, r * r - RG * RG));
  const disc = r * r * (mu * mu - 1) + RT * RT;
  const d = Math.max(0, -r * mu + Math.sqrt(Math.max(disc, 0)));
  const dmin = RT - r, dmax = rho + H;
  const x = clamp((d - dmin) / (dmax - dmin), 0, 1) * (TW - 1), y = clamp(rho / H, 0, 1) * (TH - 1);
  const i0 = Math.min(TW - 2, Math.floor(x)), j0 = Math.min(TH - 2, Math.floor(y)), fx = x - i0, fy = y - j0;
  for (let c = 0; c < 3; c++) {
    const a = L[(j0 * TW + i0) * 4 + c], b = L[(j0 * TW + i0 + 1) * 4 + c], e = L[((j0 + 1) * TW + i0) * 4 + c], f = L[((j0 + 1) * TW + i0 + 1) * 4 + c];
    o[c] = (a * (1 - fx) + b * fx) * (1 - fy) + (e * (1 - fx) + f * fx) * fy;
  }
  return o;
}

// Liegt die Sonne von r aus gesehen unter dem Erdrand? (weicher Übergang über den Sonnendurchmesser)
function sunVis(r, mu) {
  const muH = -Math.sqrt(Math.max(0, 1 - (RG / r) * (RG / r)));
  return clamp((mu - muH) / 0.01 + 0.5, 0, 1);
}

export function transmittanceCPU(L, r, mu, mieScale, out = [0, 0, 0]) {
  const l = transLengths(L, r, mu, [0, 0, 0]), v = sunVis(r, mu);
  for (let c = 0; c < 3; c++) out[c] = Math.exp(-(BETA_R[c] * l[0] + BETA_ME * mieScale * l[1] + BETA_O[c] * l[2])) * v;
  return out;
}

// Mehrfachstreuung (Hillaire 2020): Psi_ms je Höhe und Sonnenstand, isotrop
function buildMultiScatter(L) {
  const out = new Float32Array(MSN * MSN * 4);
  const DIRS = [];
  const nd = 36;
  for (let i = 0; i < nd; i++) {   // gleichmäßig verteilte Richtungen (Fibonacci)
    const y = 1 - 2 * (i + 0.5) / nd, rr = Math.sqrt(1 - y * y), ph = i * 2.399963;
    DIRS.push([Math.cos(ph) * rr, y, Math.sin(ph) * rr]);
  }
  const N = 14, tl = [0, 0, 0];
  for (let j = 0; j < MSN; j++) {
    const r = RG + (RT - RG) * clamp((j + 0.5) / MSN, 0.002, 0.998);
    for (let i = 0; i < MSN; i++) {
      const mus = -1 + 2 * (i + 0.5) / MSN;
      const sun = [Math.sqrt(1 - mus * mus), mus, 0];
      const L2 = [0, 0, 0], F = [0, 0, 0];
      for (const w of DIRS) {
        // Schnitt mit Boden bzw. Atmosphärenrand ab (0, r, 0)
        const b = r * w[1];
        const cg = r * r - RG * RG, dg = b * b - cg;
        let tMax, ground = false;
        if (dg >= 0 && -b - Math.sqrt(dg) > 0) { tMax = -b - Math.sqrt(dg); ground = true; }
        else tMax = -b + Math.sqrt(b * b - (r * r - RT * RT));
        const dt = tMax / N;
        const thr = [1, 1, 1];
        for (let k = 0; k < N; k++) {
          const t = (k + 0.5) * dt;
          const px = w[0] * t, py = r + w[1] * t, pz = w[2] * t;
          const pr = Math.sqrt(px * px + py * py + pz * pz), h = pr - RG;
          const dR = Math.exp(-h / HR), dM = Math.exp(-h / HM), dO = ozone(h);
          const muS = (px * sun[0] + py * sun[1] + pz * sun[2]) / pr;
          transLengths(L, pr, muS, tl);
          const vis = sunVis(pr, muS);
          for (let c = 0; c < 3; c++) {
            const ss = BETA_R[c] * dR + BETA_MS * dM;
            const st = BETA_R[c] * dR + BETA_ME * dM + BETA_O[c] * dO;
            const Ts = Math.exp(-(BETA_R[c] * tl[0] + BETA_ME * tl[1] + BETA_O[c] * tl[2])) * vis;
            const ex = Math.exp(-st * dt), integ = st > 1e-9 ? (1 - ex) / st : dt;
            L2[c] += thr[c] * ss * Ts / (4 * Math.PI) * integ;
            F[c] += thr[c] * ss * integ;
            thr[c] *= ex;
          }
        }
        if (ground) {
          const px = w[0] * tMax, py = r + w[1] * tMax, pz = w[2] * tMax;
          const pr = Math.sqrt(px * px + py * py + pz * pz);
          const muS = (px * sun[0] + py * sun[1] + pz * sun[2]) / pr;
          const Tg = transmittanceCPU(L, pr, muS, 1, [0, 0, 0]);
          for (let c = 0; c < 3; c++) L2[c] += thr[c] * Tg[c] * Math.max(0, muS) * GROUND_ALBEDO / Math.PI;
        }
      }
      const o = (j * MSN + i) * 4;
      for (let c = 0; c < 3; c++) { const l2 = L2[c] / nd, f = F[c] / nd; out[o + c] = l2 / Math.max(1e-4, 1 - f); }
      out[o + 3] = 1;
    }
  }
  return out;
}

// schnelle Umwandlung Float32 -> Float16 (Bitmuster)
const _f32 = new Float32Array(1), _u32 = new Uint32Array(_f32.buffer);
function toHalf(v) {
  _f32[0] = v;
  const x = _u32[0], sign = (x >>> 16) & 0x8000, e = ((x >>> 23) & 0xff) - 127 + 15, m = x & 0x7fffff;
  if (e <= 0) return sign;
  if (e >= 31) return sign | 0x7bff;
  return sign | (e << 10) | (m >>> 13);
}
function halfTex(data, w, h) {
  const hd = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++) hd[i] = toHalf(Math.min(65000, data[i]));
  const t = new THREE.DataTexture(hd, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- GLSL
// Gemeinsame Funktionen für Himmel, Wolken und Nebel
export const ATMO_GLSL = /* glsl */`
#define RG ${RG.toFixed(1)}
#define RT ${RT.toFixed(1)}
#define PI_A 3.14159265
const vec3 BETA_R = vec3(${BETA_R.map(v => v.toExponential(4)).join(', ')});
const float BETA_MS = ${BETA_MS.toExponential(4)};
const float BETA_ME = ${BETA_ME.toExponential(4)};
const vec3 BETA_O = vec3(${BETA_O.map(v => v.toExponential(4)).join(', ')});
uniform sampler2D uTransLUT;
uniform sampler2D uMsLUT;
uniform float uMieScale;

vec3 transmittanceA(float r, float mu) {
  float H = sqrt(RT * RT - RG * RG);
  float rho = sqrt(max(0.0, r * r - RG * RG));
  float d = max(0.0, -r * mu + sqrt(max(r * r * (mu * mu - 1.0) + RT * RT, 0.0)));
  float dmin = RT - r, dmax = rho + H;
  vec2 uv = vec2(clamp((d - dmin) / (dmax - dmin), 0.0, 1.0), clamp(rho / H, 0.0, 1.0));
  uv = uv * (1.0 - 1.0 / vec2(${TW}.0, ${TH}.0)) + 0.5 / vec2(${TW}.0, ${TH}.0);
  vec3 l = texture(uTransLUT, uv).rgb;
  float muH = -sqrt(max(0.0, 1.0 - (RG / r) * (RG / r)));
  float vis = clamp((mu - muH) / 0.01 + 0.5, 0.0, 1.0);
  return exp(-(BETA_R * l.x + BETA_ME * uMieScale * l.y + BETA_O * l.z)) * vis;
}
vec3 multiScatA(float r, float mu) {
  vec2 uv = vec2(mu * 0.5 + 0.5, (r - RG) / (RT - RG));
  uv = uv * (1.0 - 1.0 / ${MSN}.0) + 0.5 / ${MSN}.0;
  return texture(uMsLUT, uv).rgb;
}
float phaseR(float c) { return 3.0 / (16.0 * PI_A) * (1.0 + c * c); }
float phaseM(float c, float g) {   // Cornette-Shanks
  float g2 = g * g;
  return 3.0 / (8.0 * PI_A) * ((1.0 - g2) * (1.0 + c * c)) / ((2.0 + g2) * pow(max(1.0 + g2 - 2.0 * g * c, 1e-4), 1.5));
}
// Abstand bis zur Kugel mit Radius R (von innen), -1 wenn kein Schnitt
float sphereFar(vec3 ro, vec3 rd, float R) {
  float b = dot(ro, rd), c = dot(ro, ro) - R * R, d = b * b - c;
  if (d < 0.0) return -1.0;
  return -b + sqrt(d);
}
float sphereNear(vec3 ro, vec3 rd, float R) {
  float b = dot(ro, rd), c = dot(ro, ro) - R * R, d = b * b - c;
  if (d < 0.0) return -1.0;
  float t = -b - sqrt(d);
  return t > 0.0 ? t : -1.0;
}
// Himmelsansicht-Tabelle: u = Azimut-Abstand zur Lichtquelle (0..pi), v = Höhenwinkel (wurzelförmig um den Horizont verdichtet)
vec2 skyViewUV(vec3 dir, vec3 light) {
  float el = asin(clamp(dir.y, -1.0, 1.0));
  vec2 a = dir.xz, b = light.xz;
  float la = length(a), lb = length(b);
  float cphi = (la > 1e-5 && lb > 1e-5) ? clamp(dot(a, b) / (la * lb), -1.0, 1.0) : 1.0;
  float u = acos(cphi) / PI_A;
  float c = sign(el) * sqrt(abs(el) / (0.5 * PI_A));
  float v = 0.5 + 0.5 * c;
  return vec2(u, v) * (1.0 - 1.0 / vec2(${SKY_W}.0, ${SKY_H}.0)) + 0.5 / vec2(${SKY_W}.0, ${SKY_H}.0);
}
`;

// Fragment-Shader der Himmelsansicht-Tabelle (ein Texel = eine Blickrichtung)
const SKYVIEW_FRAG = /* glsl */`
precision highp float;
${ATMO_GLSL}
uniform float uCamR;       // Radius der Kamera (km)
uniform float uLightEl;    // Höhenwinkel der Lichtquelle (rad)
varying vec2 vUv;
void main() {
  vec2 uv = (vUv - 0.5 / vec2(${SKY_W}.0, ${SKY_H}.0)) / (1.0 - 1.0 / vec2(${SKY_W}.0, ${SKY_H}.0));
  float phi = uv.x * PI_A;
  float c = uv.y * 2.0 - 1.0;
  float el = sign(c) * c * c * 0.5 * PI_A;
  vec3 dir = vec3(cos(el) * cos(phi), sin(el), cos(el) * sin(phi));
  vec3 L = vec3(cos(uLightEl), sin(uLightEl), 0.0);
  vec3 ro = vec3(0.0, uCamR, 0.0);
  float tG = sphereNear(ro, dir, RG);
  float tT = sphereFar(ro, dir, RT);
  float tMax = tG > 0.0 ? tG : tT;
  float cosT = dot(dir, L);
  float pR = phaseR(cosT), pM = phaseM(cosT, ${MIE_G.toFixed(2)});
  vec3 lum = vec3(0.0), thr = vec3(1.0);
  const int N = 30;
  float tPrev = 0.0;
  for (int i = 1; i <= N; i++) {
    float f = float(i) / float(N);
    float t = tMax * f * f;
    float dt = t - tPrev, tm = 0.5 * (t + tPrev);
    tPrev = t;
    vec3 p = ro + dir * tm;
    float r = length(p), h = r - RG;
    float dR = exp(-h / ${HR.toFixed(1)}), dM = exp(-h / ${HM.toFixed(2)}) * uMieScale;
    float dO = max(0.0, 1.0 - abs(h - 25.0) / 15.0);
    vec3 sR = BETA_R * dR, sM = vec3(BETA_MS * dM);
    vec3 ext = BETA_R * dR + BETA_ME * dM + BETA_O * dO;
    float muS = dot(p, L) / r;
    vec3 Ts = transmittanceA(r, muS);
    vec3 S = (sR * pR + sM * pM) * Ts + (sR + sM) * multiScatA(r, muS);
    vec3 ex = exp(-ext * dt);
    lum += thr * (S - S * ex) / max(ext, vec3(1e-7));
    thr *= ex;
  }
  gl_FragColor = vec4(lum, 1.0);
}
`;

// Mehrfachstreuung auf der GPU (gleiches Verfahren wie buildMultiScatter, 64 Richtungen × 20 Schritte)
const MS_FRAG = /* glsl */`
precision highp float;
${ATMO_GLSL}
varying vec2 vUv;
void main() {
  vec2 uv = (vUv - 0.5 / ${MSN}.0) / (1.0 - 1.0 / ${MSN}.0);
  float mus = uv.x * 2.0 - 1.0;
  float r = RG + (RT - RG) * clamp(uv.y, 0.002, 0.998);
  vec3 sun = vec3(sqrt(max(0.0, 1.0 - mus * mus)), mus, 0.0);
  vec3 ro = vec3(0.0, r, 0.0);
  vec3 L2 = vec3(0.0), F = vec3(0.0);
  const int ND = 64, N = 20;
  for (int i = 0; i < ND; i++) {
    float y = 1.0 - 2.0 * (float(i) + 0.5) / float(ND), rr = sqrt(1.0 - y * y), ph = float(i) * 2.399963;
    vec3 w = vec3(cos(ph) * rr, y, sin(ph) * rr);
    float tG = sphereNear(ro, w, RG);
    float tMax = tG > 0.0 ? tG : sphereFar(ro, w, RT);
    float dt = tMax / float(N);
    vec3 thr = vec3(1.0);
    for (int k = 0; k < N; k++) {
      vec3 p = ro + w * ((float(k) + 0.5) * dt);
      float pr = length(p), h = pr - RG;
      float dR = exp(-h / ${HR.toFixed(1)}), dM = exp(-h / ${HM.toFixed(2)}), dO = max(0.0, 1.0 - abs(h - 25.0) / 15.0);
      vec3 ss = BETA_R * dR + BETA_MS * dM;
      vec3 st = BETA_R * dR + BETA_ME * dM + BETA_O * dO;
      vec3 Ts = transmittanceA(pr, dot(p, sun) / pr);
      vec3 ex = exp(-st * dt), integ = (1.0 - ex) / max(st, vec3(1e-9));
      L2 += thr * ss * Ts / (4.0 * PI_A) * integ;
      F += thr * ss * integ;
      thr *= ex;
    }
    if (tG > 0.0) {
      vec3 p = ro + w * tG;
      float pr = length(p), muS = dot(p, sun) / pr;
      L2 += thr * transmittanceA(pr, muS) * max(0.0, muS) * ${GROUND_ALBEDO.toFixed(2)} / PI_A;
    }
  }
  L2 /= float(ND); F /= float(ND);
  gl_FragColor = vec4(L2 / max(vec3(1e-4), 1.0 - F), 1.0);
}
`;

function fromHalf(h) {
  const s = (h & 0x8000) ? -1 : 1, e = (h >> 10) & 0x1f, m = h & 0x3ff;
  if (e === 0) return s * m * 5.960464477539063e-8;
  if (e === 31) return s * 65504;
  return s * Math.pow(2, e - 15) * (1 + m / 1024);
}

// ---------------------------------------------------------------- Laufzeit
export class Atmosphere {
  constructor(renderer) {
    this.renderer = renderer;
    const t0 = performance.now();
    this.L = buildTransLengths();
    this.transLUT = halfTex(this.L, TW, TH);
    this.mieScale = { value: 1 };
    this.uniforms = { uTransLUT: { value: this.transLUT }, uMsLUT: { value: null }, uMieScale: this.mieScale };
    if (renderer) {
      // Mehrfachstreuung auf der GPU, für die CPU-Farben einmal zurücklesen
      const rt = new THREE.WebGLRenderTarget(MSN, MSN, { type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false });
      rt.texture.minFilter = rt.texture.magFilter = THREE.LinearFilter; rt.texture.generateMipmaps = false;
      const m = new THREE.ShaderMaterial({ uniforms: { ...this.uniforms, uMieScale: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: MS_FRAG, depthTest: false, depthWrite: false });
      const q = new FullScreenQuad(m), prev = renderer.getRenderTarget();
      renderer.setRenderTarget(rt); q.render(renderer); renderer.setRenderTarget(prev);
      const buf = new Uint16Array(MSN * MSN * 4);
      let ok = false;
      try { renderer.readRenderTargetPixels(rt, 0, 0, MSN, MSN, buf); ok = buf.some(v => v !== 0); } catch (e) { void e; }
      if (ok) { this.ms = new Float32Array(buf.length); for (let i = 0; i < buf.length; i++) this.ms[i] = fromHalf(buf[i]); }
      else this.ms = buildMultiScatter(this.L);
      this.msLUT = rt.texture;
      q.dispose(); m.dispose();
    } else {
      this.ms = buildMultiScatter(this.L);
      this.msLUT = halfTex(this.ms, MSN, MSN);
    }
    this.uniforms.uMsLUT.value = this.msLUT;
    this.buildMs = performance.now() - t0;
    const mk = () => {
      const rt = new THREE.WebGLRenderTarget(SKY_W, SKY_H, { type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false });
      rt.texture.minFilter = rt.texture.magFilter = THREE.LinearFilter;
      rt.texture.wrapS = THREE.ClampToEdgeWrapping; rt.texture.wrapT = THREE.ClampToEdgeWrapping;
      rt.texture.generateMipmaps = false;
      return rt;
    };
    this.sunRT = mk(); this.moonRT = mk();
    this.mat = new THREE.ShaderMaterial({
      uniforms: { ...this.uniforms, uCamR: { value: RG + 0.01 }, uLightEl: { value: 0.3 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: SKYVIEW_FRAG, depthTest: false, depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.mat);
    this.tmp = [0, 0, 0];
  }

  // Himmelsansicht-Tabellen für Sonne und Mond neu berechnen
  update(camAltM, sunEl, moonEl, moonOn) {
    const r = this.renderer, prev = r.getRenderTarget();
    const u = this.mat.uniforms;
    u.uCamR.value = RG + Math.max(0.005, camAltM / 1000 + 0.002);
    u.uLightEl.value = sunEl;
    r.setRenderTarget(this.sunRT); this.quad.render(r);
    if (moonOn) { u.uLightEl.value = moonEl; r.setRenderTarget(this.moonRT); this.quad.render(r); }
    r.setRenderTarget(prev);
  }

  // Durchlässigkeit vom Punkt (Höhe über NN in km) zur Lichtquelle (Höhenwinkel el) – RGB
  transmittance(altKm, el, out = [0, 0, 0]) {
    const r = RG + Math.max(0.001, altKm);
    return transmittanceCPU(this.L, r, Math.sin(el), this.mieScale.value, out);
  }

  // Himmelsstrahldichte (Bestrahlungsstärke 1) in Richtung (el, phi relativ zur Lichtquelle) – CPU, für Licht-/Nebelfarben
  radiance(altKm, lightEl, el, phi, out = [0, 0, 0]) {
    const r0 = RG + Math.max(0.005, altKm);
    const dir = [Math.cos(el) * Math.cos(phi), Math.sin(el), Math.cos(el) * Math.sin(phi)];
    const L = [Math.cos(lightEl), Math.sin(lightEl), 0];
    const b = r0 * dir[1];
    const dg = b * b - (r0 * r0 - RG * RG);
    const tG = dg >= 0 && -b - Math.sqrt(dg) > 0 ? -b - Math.sqrt(dg) : -1;
    const tMax = tG > 0 ? tG : -b + Math.sqrt(b * b - (r0 * r0 - RT * RT));
    const cosT = dir[0] * L[0] + dir[1] * L[1];
    const pR = 3 / (16 * Math.PI) * (1 + cosT * cosT);
    const g = MIE_G, g2 = g * g;
    const pM = 3 / (8 * Math.PI) * ((1 - g2) * (1 + cosT * cosT)) / ((2 + g2) * Math.pow(Math.max(1 + g2 - 2 * g * cosT, 1e-4), 1.5));
    const lum = [0, 0, 0], thr = [1, 1, 1], tl = [0, 0, 0], ms = [0, 0, 0];
    const N = 24, mie = this.mieScale.value;
    let tPrev = 0;
    for (let i = 1; i <= N; i++) {
      const t = tMax * (i / N) * (i / N), dt = t - tPrev, tm = (t + tPrev) / 2;
      tPrev = t;
      const px = dir[0] * tm, py = r0 + dir[1] * tm, pz = dir[2] * tm;
      const pr = Math.sqrt(px * px + py * py + pz * pz), h = pr - RG;
      const dR = Math.exp(-h / HR), dM = Math.exp(-h / HM) * mie, dO = ozone(h);
      const muS = (px * L[0] + py * L[1]) / pr;
      transLengths(this.L, pr, muS, tl);
      const vis = sunVis(pr, muS);
      this._ms(pr, muS, ms);
      for (let c = 0; c < 3; c++) {
        const sR = BETA_R[c] * dR, sM = BETA_MS * dM;
        const ext = BETA_R[c] * dR + BETA_ME * dM + BETA_O[c] * dO;
        const Ts = Math.exp(-(BETA_R[c] * tl[0] + BETA_ME * mie * tl[1] + BETA_O[c] * tl[2])) * vis;
        const S = (sR * pR + sM * pM) * Ts + (sR + sM) * ms[c];
        const ex = Math.exp(-ext * dt);
        lum[c] += thr[c] * S * (ext > 1e-9 ? (1 - ex) / ext : dt);
        thr[c] *= ex;
      }
    }
    out[0] = lum[0]; out[1] = lum[1]; out[2] = lum[2];
    return out;
  }

  _ms(r, mu, o) {
    const x = clamp(mu * 0.5 + 0.5, 0, 1) * MSN - 0.5, y = clamp((r - RG) / (RT - RG), 0, 1) * MSN - 0.5;
    const i0 = clamp(Math.floor(x), 0, MSN - 2), j0 = clamp(Math.floor(y), 0, MSN - 2);
    const fx = clamp(x - i0, 0, 1), fy = clamp(y - j0, 0, 1), M = this.ms;
    for (let c = 0; c < 3; c++) {
      const a = M[(j0 * MSN + i0) * 4 + c], b = M[(j0 * MSN + i0 + 1) * 4 + c], e = M[((j0 + 1) * MSN + i0) * 4 + c], f = M[((j0 + 1) * MSN + i0 + 1) * 4 + c];
      o[c] = (a * (1 - fx) + b * fx) * (1 - fy) + (e * (1 - fx) + f * fx) * fy;
    }
    return o;
  }
}
