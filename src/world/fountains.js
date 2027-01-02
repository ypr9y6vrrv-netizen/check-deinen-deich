// Fontänen in städtischen Brunnen: Tropfen auf Wurfbahnen, vollständig im Shader bewegt (keine Arbeit je Bild auf der CPU).
import * as THREE from 'three';

const N = 900;   // Tropfen je Fontäne
export function jetsMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: 400 }, uColor: { value: new THREE.Color(0.8, 0.84, 0.88) } }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aV; uniform float uTime, uScale; varying float vA, vV, vN;
void main() {
  float life = aV.y / 4.905, t = fract(uTime / life + aV.w) * life, s = t / life;
  vec4 mv = modelViewMatrix * vec4(position + vec3(aV.x * t, aV.y * t - 4.905 * t * t, aV.z * t), 1.0);
  float d = max(-mv.z, 0.5);
  float k = fract(aV.w * 7.31), nebel = step(0.6, k);   // feine Tropfen, dazwischen Sprühnebel
  float r = mix((0.045 + 0.075 * s) * (0.7 + k), 0.4 + 0.75 * s, nebel); vN = nebel;
  vV = abs(aV.y - 9.81 * t) * (1.0 - nebel); vA = mix(mix(0.7, 0.34, s), 0.075 * (1.0 - 0.85 * s), nebel) * (1.0 - smoothstep(170.0, 260.0, d));
  float px = r * uScale / d, deck = clamp(px / 2.4, 0.0, 1.0); vA *= deck * deck;   // kleiner als ein paar Bildpunkte: blasser statt grob
  gl_PointSize = clamp(max(px, 2.4), 1.0, 64.0);
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `uniform vec3 uColor; varying float vA, vV, vN;
void main() {
  // schnelle Tropfen ziehen einen senkrechten Strich, langsame am Scheitel sind rund
  vec2 q = gl_PointCoord - 0.5; q.x *= 1.0 + min(vV, 9.0) * 0.32; float a = 1.0 - smoothstep(0.0, 0.25, dot(q, q)); a *= mix(1.0, a * a, vN);
  gl_FragColor = vec4(uColor, a * vA);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
}
// list: je Fontäne x, y, z, Höhe, Streuung
export function jetsMesh(list, mat) {
  const n = list.length / 5, p = new Float32Array(n * N * 3), v = new Float32Array(n * N * 4); let s = 7;
  const r = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < n; i++) for (let q = 0; q < N; q++) {
    const o = i * N + q, f = r() ** 1.4, h = list[i * 5 + 3] * (0.72 + 0.28 * r()) * (1 - 0.3 * f * f), a = r() * 6.283, w = list[i * 5 + 4] * f;   // die meisten Tropfen bleiben nah am Strahl
    p[o * 3] = list[i * 5]; p[o * 3 + 1] = list[i * 5 + 1]; p[o * 3 + 2] = list[i * 5 + 2];
    v[o * 4] = Math.cos(a) * w; v[o * 4 + 1] = Math.sqrt(19.62 * h); v[o * 4 + 2] = Math.sin(a) * w; v[o * 4 + 3] = r();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aV', new THREE.BufferAttribute(v, 4));
  g.computeBoundingSphere(); g.boundingSphere.radius += 9;
  const m = new THREE.Points(g, mat); m.renderOrder = 5; m.name = 'fontaenen'; return m;
}
