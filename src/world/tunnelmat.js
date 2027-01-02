// Material der Tunnelröhren und Stützmauern (Netz aus worker/roehre.js) und das Tunnellicht auf Fahrbahn und Markierung.
// Paneele, Fugen, Farbstreifen, Schmutz und der Schein der Leuchten entstehen je Bildpunkt; es gibt dafür keine einzelne Lampe als Lichtquelle.
import * as THREE from 'three';
import { M, M_ALL } from '../shared/surf.js';

export const TUN = { value: 1 };      // Stärke des Tunnellichts (main.js passt sie an Tag, Nacht und die Lage der Kamera an)
const F = (v) => v.toFixed(3);
// Beleuchtung am Boden: am Portal heller. d = Abstand zum Portal (0…1 = 60 m)
const LICHT = `uniform float uTun;
vec3 tuLamp(float d) { return vec3(1.0, 0.93, 0.8) * uTun * (1.0 + 0.7 * (1.0 - smoothstep(0.1, 0.75, d))); }
float tuDay(float d) { return max(0.07, exp(-d * 60.0 / 11.0)); }   // Rest des Tageslichts`;

// Fahrbahn und Markierungen: Der Alphawert der Farbe trägt den Abstand zum Portal (0: im Freien)
export function patchTunnelLight(mat, k = 0.42) {
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(mat, sh, r); sh.uniforms.uTun = TUN;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTun;').replace('#include <color_vertex>', '#include <color_vertex>\nvTun = color.a * 255.0 > 201.5 ? 0.0 : color.a * 255.0;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vTun;\n${LICHT}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat tuD = clamp((vTun - 1.0) / 200.0, 0.0, 1.0);\nif (vTun > 0.5) totalEmissiveRadiance += diffuseColor.rgb * tuLamp(tuD) * ${F(k)};`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nif (vTun > 0.5) { float a = tuDay(tuD); reflectedLight.indirectDiffuse *= a; reflectedLight.indirectSpecular *= a; }');
  };
  mat.customProgramCacheKey = () => 'tunlicht' + k + '|' + key;
  return mat;
}

export function tunnelMaterial(set) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTun = TUN; sh.uniforms.uSurf = set.U.uSurf; sh.uniforms.uSurfTab = set.U.uSurfTab;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nflat varying int vKind;\nflat varying float vCode;\nvarying vec4 vTu;\nvarying vec3 vCol;')
      .replace('#include <color_vertex>', 'vColor = vec4(1.0);\nvKind = int(color.a * 255.0 + 0.5); vCode = floor(color.b * 255.0 + 0.5); vCol = pow(color.rgb, vec3(2.2));\nvTu = vec4(uv, color.r * 10.0, color.g);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uSurf;
uniform highp ivec4 uSurfTab[${Math.ceil(M_ALL / 4)}];
flat varying int vKind;
flat varying float vCode;
varying vec4 vTu;
varying vec3 vCol;
${LICHT}
float tuH(vec2 p) { vec3 a = fract(vec3(p.xyx) * 0.1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
float tuB(float d, float w, float f) { return clamp((min(w * 0.5, d + f * 0.5) - max(-w * 0.5, d - f * 0.5)) / f, 0.0, 1.0); }   // Balken der Breite w
float tuR(float x, float d, float w, float f) { return mix(tuB((fract(x / d + 0.5) - 0.5) * d, w, f), w / d, smoothstep(d * 0.5, d, f)); }   // Reihe im Abstand d`)
      .replace('#include <color_fragment>', `vec2 tp = vTu.xy, tf = max(fwidth(tp), vec2(1e-4)); float tuRough = 0.88, tuDist = vTu.w; vec3 tuC = vec3(0.3), tuE = vec3(0.0);
bool tuOk = ((uSurfTab[0].y >> 24) & 1) != 0 && vKind != 5;
vec3 tx = tuOk ? textureGrad(uSurf, vec3(tp / 4.0, ${M.CONCRETE}.0), dFdx(tp) / 4.0, dFdy(tp) / 4.0).rgb / 0.42 : vec3(1.0);
float mac = tuOk ? texture(uSurf, vec3(tp / vec2(17.0, 9.0) + 0.37, ${M.CONCRETE}.0)).g / 0.42 - 1.0 : 0.0;
float col1 = tuH(vec2(floor(tp.x / 0.37), vCode)), streak = smoothstep(0.72, 1.0, col1) * (0.5 + 0.5 * cos((fract(tp.x / 0.37) - 0.5) * 6.2832)) * (1.0 - smoothstep(0.15, 0.5, tf.x));
float pulse = mix(0.5 + 0.5 * cos(tp.x * 1.256637), 0.5, smoothstep(1.5, 4.0, tf.x));   // Leuchten alle 5 m
if (vKind == 0) {
  float H = vTu.z, h = tp.y / H, style = floor(vCode / 16.0), pal = mod(vCode, 16.0);
  if (style < 0.5) {   // schlichter Beton mit gestrichenem Sockel
    tuC = mix(vec3(0.43, 0.42, 0.4) * tx, vec3(0.16, 0.17, 0.18), tuB(tp.y - 0.25, 1.1, tf.y) * 0.85); tuC *= 1.0 - 0.5 * tuR(tp.x, 5.0, 0.025, tf.x);
  } else {
    float top = max(2.7, H - 1.25); vec3 st = pal < 0.5 ? vec3(0.02, 0.13, 0.36) : pal < 1.5 ? vec3(0.02, 0.28, 0.2) : pal < 2.5 ? vec3(0.5, 0.2, 0.02) : pal < 3.5 ? vec3(0.03, 0.27, 0.38) : vec3(0.36, 0.04, 0.04);
    vec2 cell = floor(vec2(tp.x / 2.5, (tp.y - 0.95) / ((top - 0.95) * 0.5)));
    vec3 pan = mix(vec3(0.66, 0.67, 0.64), vec3(0.72, 0.68, 0.58), step(style, 1.5)) * (0.94 + 0.09 * tuH(cell + vCode));
    float jo = max(tuR(tp.x, 2.5, 0.022, tf.x), max(tuB(tp.y - (0.95 + top) * 0.5, 0.022, tf.y), tuB(tp.y - top, 0.03, tf.y)));
    pan = mix(pan, st, tuB(tp.y - top + 0.32, 0.34, tf.y)); pan = mix(pan, st, tuB(tp.y - top + 0.62, 0.07, tf.y));
    pan *= 1.0 - 0.42 * (1.0 - smoothstep(0.9, 2.3, tp.y + mac * 2.2)) - 0.22 * streak * smoothstep(0.9, top, tp.y); pan = mix(pan, vec3(0.03), jo * 0.8);
    float inP = smoothstep(0.95 - tf.y, 0.95 + tf.y, tp.y) * (1.0 - smoothstep(top - tf.y, top + tf.y, tp.y));
    vec3 foot = vec3(0.07, 0.075, 0.08) * tx * (1.0 - 0.5 * tuR(tp.x, 5.0, 0.03, tf.x)), up = vec3(0.24, 0.24, 0.235) * tx * (1.0 - 0.45 * tuR(tp.x, 5.0, 0.025, tf.x));
    up = mix(up, vec3(0.05), tuB(tp.y - H + 0.34, 0.2, tf.y)); up = mix(up, vec3(0.34, 0.35, 0.36), tuB(tp.y - H + 0.24, 0.035, tf.y));   // Kabeltrasse
    tuC = mix(tp.y < 1.5 ? foot : up, pan, inP); tuRough = mix(0.85, 0.36 + 0.3 * (1.0 - smoothstep(0.9, 2.3, tp.y)), inP);
    float led = tuB((fract(tp.x / 12.5 + 0.5) - 0.5) * 12.5, 0.16, tf.x) * tuB(tp.y - 0.8, 0.07, tf.y); tuE += vec3(1.0, 0.55, 0.08) * led * 2.2 * min(1.0, uTun);   // Leitlicht
  }
  float q = (h - 0.66) / 0.42; tuE += tuC * tuLamp(tuDist) * (0.2 + 0.4 * exp(-q * q) * (0.72 + 0.5 * pulse));
} else if (vKind == 1) {
  float row = vTu.z, d = abs(abs(tp.y) - row), jo = max(tuR(tp.x, 5.0, 0.03, tf.x), 0.6 * tuR(tp.y, 2.5, 0.02, tf.y));
  tuC = vec3(0.17, 0.168, 0.16) * tx * (1.0 + mac * 1.5) * (1.0 - 0.5 * jo) * (1.0 - 0.3 * exp(-d * d * 1.5));
  tuE += tuC * tuLamp(tuDist) * (0.2 + 0.55 * exp(-d * d / 0.35) * (0.35 + 0.9 * pulse));
} else if (vKind == 2) {
  tuC = vec3(0.36, 0.355, 0.34) * tx * (1.0 - 0.5 * tuR(tp.x, 1.5, 0.02, tf.x)) * (1.0 + mac); if (tp.y < 0.12) tuC = mix(tuC, mod(floor(tp.x / 1.0), 2.0) < 0.5 ? vec3(0.62, 0.61, 0.57) : tuC, 0.75);
  tuE += tuC * tuLamp(tuDist) * 0.42;
} else if (vKind == 3) {   // Stützmauer im Freien: Strukturbeton zwischen glatten Rändern, Ablaufspuren, Spritzwasser
  float H = max(0.3, vTu.z), up = H - tp.y, fld = mod(vCode, 2.0), nah = 1.0 - smoothstep(0.05, 0.16, tf.x), mid = smoothstep(0.55, 0.6, tp.y) * smoothstep(0.42, 0.47, up) * smoothstep(0.16, 0.2, abs(fract(tp.x / 5.0 + 0.5) - 0.5) * 5.0);
  tuC = vec3(0.37, 0.362, 0.34) * tx * (0.95 + 0.1 * tuH(vec2(floor(tp.x / 5.0), 3.0 + vCode)));
  float rib = sin(tp.x * 6.2832 / 0.3); tuC *= mix(1.0, fld < 0.5 ? 0.86 + 0.2 * smoothstep(-0.5, 0.6, rib) : 1.0 - 0.35 * tuR(tp.y, 0.9, 0.02, tf.y) - 0.3 * tuR(tp.x + 0.625, 1.25, 0.018, tf.x), mid * nah); tuC *= mix(1.0, 0.95, mid * (1.0 - nah));
  tuC *= 1.0 - 0.62 * tuR(tp.x, 5.0, 0.03, tf.x);
  tuC *= 1.0 - 0.34 * streak * exp(-up / (0.5 + 2.6 * tuH(vec2(floor(tp.x / 0.37), 9.0)))) - 0.16 * exp(-up * 2.2);
  tuC = mix(tuC, vec3(0.1, 0.105, 0.08), (1.0 - smoothstep(0.0, 0.75, tp.y + mac * 1.6)) * 0.55); tuC *= 1.0 + mac * 0.8;
  float q = (up - 1.1) / 1.1; tuE += tuC * tuLamp(0.5) * vTu.w * (0.1 + 0.45 * exp(-q * q) * (0.5 + 0.8 * pulse)) * 0.8;
} else { tuC = vCol; tuRough = 0.5; tuDist = tp.x / 60.0; tuE += tuC * tuLamp(tuDist) * (0.36 + 2.2 * tp.y); }
diffuseColor.rgb = tuC;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = tuRough;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += tuE;')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n{ float a = vKind == 3 ? 1.0 - 0.7 * vTu.w : tuDay(tuDist); reflectedLight.indirectDiffuse *= a; reflectedLight.indirectSpecular *= a; }');
  };
  mat.customProgramCacheKey = () => 'roehre1';
  return mat;
}
