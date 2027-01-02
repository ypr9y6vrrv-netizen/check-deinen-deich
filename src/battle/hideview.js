// Versteckspiel in der 3D-Welt: die Wand am Rand des Spielgebiets und die Lichtsäulen über angezeigten Spielern
import * as THREE from 'three';

const H = 170, DEEP = 60;                       // Höhe der Wand über und unter der Kamera (m)
const OUT = '\n  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n}';

function wallMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uR: { value: 1000 }, uCol: { value: new THREE.Color('#7a5cff') }, uK: { value: 1 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vP; varying float vD; uniform float uR;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = vec2(uv.x * 6.2831853 * uR, (position.y + ${DEEP.toFixed(1)}) ); vD = distance(w.xz, cameraPosition.xz);
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `varying vec2 vP; varying float vD; uniform float uTime, uK; uniform vec3 uCol;
float line(float v, float w) { float d = abs(fract(v) - 0.5) * 2.0, f = fwidth(v) * 2.0; return smoothstep(1.0 - w - f, 1.0 - w + f, d) * (1.0 - smoothstep(0.35, 1.2, f)); }
void main() {
  float h = clamp(vP.y / ${(H + DEEP).toFixed(1)}, 0.0, 1.0), nah = 1.0 - smoothstep(30.0, 1100.0, vD);
  float g = max(line(vP.x / 14.0 + vP.y / 24.0, 0.07), line(vP.x / 14.0 - vP.y / 24.0, 0.07));
  float welle = 0.5 + 0.5 * sin(vP.y * 0.09 - uTime * 2.2);
  float a = (0.07 + 0.30 * g * (0.5 + 0.5 * welle) + 0.06 * welle) * pow(1.0 - h, 1.3) * (0.18 + 0.82 * nah * nah) * uK;
  gl_FragColor = vec4(uCol * a * 1.6, 1.0);${OUT}`,
  });
}

function beamMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color('#ff2d20') }, uTime: { value: 0 } }, transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide,   // vor hellem Himmel deckend statt nur aufhellend
    vertexShader: 'varying vec3 vN, vV; varying float vH; void main() { vec4 v = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -v.xyz; vH = position.y; gl_Position = projectionMatrix * v; }',
    fragmentShader: `varying vec3 vN, vV; varying float vH; uniform vec3 uCol; uniform float uTime;
void main() {
  float r = abs(dot(normalize(vN), normalize(vV))), a = 0.62 * r * r * (1.0 - vH * vH) * (0.85 + 0.15 * sin(uTime * 6.0));
  gl_FragColor = vec4((uCol + 0.35 * r * r * r * r) * a * 1.35, a * 0.8);${OUT}`,
  });
}

export class HideView {
  constructor(app) { this.app = app; this.t = 0; this.wall = null; this.z = null; this.list = []; this.beams = new Map(); }

  zone(z) { this.z = z; }
  beacons(list) { this.list = list; }

  _wall() {
    const g = new THREE.CylinderGeometry(1, 1, H + DEEP, 256, 1, true); g.translate(0, (H + DEEP) / 2 - DEEP, 0);
    const m = new THREE.Mesh(g, wallMaterial()); m.frustumCulled = false; m.renderOrder = 6; m.name = 'spielgebiet'; return m;
  }
  _beam(c) {
    if (!this.geo) { this.geo = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true); this.geo.translate(0, 0.5, 0); }
    const m = new THREE.Mesh(this.geo, beamMaterial()); m.material.uniforms.uCol.value.set(c); m.frustumCulled = false; m.renderOrder = 7; m.name = 'saeule'; return m;
  }

  update(dt) {
    const a = this.app, O = a.world.origin, cam = a.camera, C = cam.position; this.t = (this.t + dt) % 3600;
    // Wand nur zeichnen, wenn sie in Sichtweite ist
    const z = this.z, gap = z ? Math.abs(Math.hypot(C.x + O.x - z.x, C.z + O.z - z.z) - z.r) : 1e9, far = cam.far * 0.95;
    if (z && gap < Math.min(1100, far)) {
      if (!this.wall) { this.wall = this._wall(); a.scene.add(this.wall); }
      const w = this.wall, U = w.material.uniforms; w.visible = true; w.position.set(z.x - O.x, C.y, z.z - O.z); w.scale.set(z.r, 1, z.r);
      U.uTime.value = this.t; U.uR.value = z.r; U.uCol.value.set(z.f > 0 ? '#ff3da8' : '#6a6cff');
    } else if (this.wall) this.wall.visible = false;
    // Lichtsäulen: weit entfernte rücken auf der Sichtlinie heran, damit sie nicht hinter der Sichtgrenze verschwinden
    const seen = new Set();
    for (const m of this.list) {
      seen.add(m.u); let e = this.beams.get(m.u);
      if (e && e.c !== m.c) { this._drop(m.u, e); e = null; }
      if (!e) { e = { c: m.c, mesh: this._beam(m.c) }; a.scene.add(e.mesh); this.beams.set(m.u, e); }
      const dx = m.x - O.x - C.x, dz = m.z - O.z - C.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, far * 0.6 / d);
      e.mesh.position.set(C.x + dx * k, m.y - 3 * k, C.z + dz * k); const r = Math.max(1.3, d * 0.0062) * k; e.mesh.scale.set(r, Math.max(60, Math.min(700, d * 0.35 + 90)) * k, r);
      e.mesh.material.uniforms.uTime.value = this.t;
    }
    for (const [u, e] of this.beams) if (!seen.has(u)) this._drop(u, e);
  }

  _drop(u, e) { this.app.scene.remove(e.mesh); e.mesh.material.dispose(); this.beams.delete(u); }
  clear() {
    this.z = null; this.list = []; for (const [u, e] of [...this.beams]) this._drop(u, e);
    if (this.wall) { this.app.scene.remove(this.wall); this.wall.geometry.dispose(); this.wall.material.dispose(); this.wall = null; }
  }
}
