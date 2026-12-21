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
    // Lichtpunkte: weicher Hof, der ohne sichtbaren Rand ausläuft (ein 8-Bit-Bild ergäbe im hellen HDR-Licht eine harte Scheibe)
    if (mat.isPointsMaterial) sh.fragmentShader = sh.fragmentShader.replace('#include <map_particle_fragment>', 'float gR = min(1.0, 4.0 * dot(gl_PointCoord - 0.5, gl_PointCoord - 0.5)), gQ = 1.0 - gR; diffuseColor.a *= 1.25 * gQ * gQ * gQ / (1.0 + 22.0 * gR);');
    sh.fragmentShader = 'uniform float uGlowBoost;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.rgb *= uGlowBoost * ${k.toFixed(3)};`);
  };
  mat.customProgramCacheKey = () => 'hdrglow' + k.toFixed(3) + '|' + prevKey;
  return mat;
}
