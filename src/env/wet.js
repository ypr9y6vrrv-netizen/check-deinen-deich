// Nässe nach Regen: Oberflächen werden dunkler und glänzender, auf Straßen bilden sich Pfützen (spiegeln den Himmel)
import * as THREE from 'three';

export const WET = { value: 0 };
export const WET_OFF = { value: new THREE.Vector2() };      // Weltversatz (mod 64 m), damit Pfützen beim Umsetzen des Ursprungs liegen bleiben
export const WET_NOISE = { value: null };

// kind: 'road' (Pfützen), 'marks', 'struct', 'facade'
export function patchWet(mat, kind) {
  const prev = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey();   // unterscheidet auch Varianten derselben Funktion (Ersatz: ihr Quelltext)
  const dark = { road: 0.42, marks: 0.25, struct: 0.3, facade: 0.18 }[kind] || 0.25;
  const rough = { road: 0.3, marks: 0.25, struct: 0.45, facade: 0.55 }[kind] || 0.4;
  const puddles = kind === 'road';
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(mat, sh, r);
    sh.uniforms.uWet = WET; sh.uniforms.uWetOff = WET_OFF; sh.uniforms.uWetNoise = WET_NOISE;
    if (puddles) {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vWetPos;\nuniform vec2 uWetOff;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWetPos = (modelMatrix * vec4(transformed, 1.0)).xz + uWetOff;');
    }
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uWet;\n${puddles ? 'varying vec2 vWetPos;\nuniform sampler2D uWetNoise;' : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
if (uWet > 0.001) {
  float pud = 0.0;
  ${puddles ? `pud = texture2D(uWetNoise, vWetPos * (1.0 / 64.0)).g * 0.75 + texture2D(uWetNoise, vWetPos * (1.0 / 16.0)).a * 0.25;
  pud = smoothstep(0.6, 0.7, pud) * smoothstep(0.25, 0.9, uWet);` : ''}
  diffuseColor.rgb *= 1.0 - uWet * ${dark.toFixed(2)} - pud * 0.3;
  roughnessFactor = mix(roughnessFactor, mix(${rough.toFixed(2)}, 0.03, pud), uWet);
}`);
  };
  mat.customProgramCacheKey = () => 'wet-' + kind + '|' + prevKey;
  return mat;
}
