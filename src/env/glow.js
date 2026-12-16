// Leuchtende Materialien (Lampen, Ampeln, Fenster-Lichter, Navi-Band), die nicht dem Tonwert-Ausgleich unterliegen
// sollen: Im HDR-Bild (Nachbearbeitung) werden sie um GLOW verstärkt, damit sie hell bleiben und schimmern.
export const GLOW = { value: 1 };

// k: eigener Faktor (z. B. große Lichthöfe der Laternen schwächer)
export function hdrGlow(mat, k = 1) {
  const prev = mat.onBeforeCompile;
  const prevKey = prev ? prev.toString() : '';
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(mat, sh, r);
    sh.uniforms.uGlowBoost = GLOW;
    sh.fragmentShader = 'uniform float uGlowBoost;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.rgb *= uGlowBoost * ${k.toFixed(3)};`);
  };
  mat.customProgramCacheKey = () => 'hdrglow' + k.toFixed(3) + '|' + prevKey;
  return mat;
}
