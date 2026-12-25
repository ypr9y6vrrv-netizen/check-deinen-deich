// Regen: Tropfenstreifen um die Kamera (Bewegung relativ zur Fahrt), Spritzer auf der Fahrbahn, Gischt hinter dem Auto.
// Tropfen und Spritzer laufen ganz im Shader (keine Arbeit je Bild auf der CPU), die Gischt ist ein kleiner Partikelvorrat.
import * as THREE from 'three';

const DROP_VERT = /* glsl */`
attribute vec4 aSeed;
uniform vec3 uCam, uBox, uVel, uCamVel;
uniform float uTime, uLen, uWidth;
varying float vA;
varying vec2 vUv;
void main() {
  float sp = 0.85 + 0.3 * aSeed.w;
  vec3 v = uVel * sp;
  vec3 p = aSeed.xyz * uBox + v * uTime;
  p = mod(p - uCam + 0.5 * uBox, uBox) - 0.5 * uBox + uCam;
  vec3 rel = v - uCamVel;
  vec3 axis = rel * uLen;
  vec3 toCam = normalize(cameraPosition - p);
  vec3 sideD = cross(axis, toCam);
  float sl = length(sideD);
  vec3 side = sl > 1e-5 ? sideD / sl * uWidth : vec3(uWidth, 0.0, 0.0);
  vec3 pos = p + axis * (position.y - 0.5) + side * position.x;
  vUv = vec2(position.x + 0.5, position.y);
  float d = length(cameraPosition - p);
  vA = smoothstep(0.6, 2.5, d) * (1.0 - smoothstep(uBox.x * 0.3, uBox.x * 0.5, d));
  gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
}
`;
const DROP_FRAG = /* glsl */`
uniform vec3 uColor;
uniform float uOpacity;
varying float vA;
varying vec2 vUv;
void main() {
  float a = 1.0 - abs(vUv.x - 0.5) * 2.0;
  a *= smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.65, 1.0, vUv.y));
  gl_FragColor = vec4(uColor, a * vA * uOpacity);
}
`;

// Spritzer: flache Ringe auf der Fahrbahnebene um das Auto, Lage je Zyklus neu gewürfelt
const SPLASH_VERT = /* glsl */`
attribute vec4 aSeed;
uniform vec3 uCenter, uNormal;
uniform float uTime, uRadius;
varying vec2 vQ;
varying float vPh;
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() {
  float cyc = uTime * (2.2 + aSeed.z * 1.6) + aSeed.w * 7.0;
  float k = floor(cyc);
  vPh = fract(cyc);
  float ang = h1(k * 1.7 + aSeed.x * 91.0) * 6.2832, rr = sqrt(h1(k * 2.3 + aSeed.y * 57.0)) * uRadius + 1.5;
  vec3 c = uCenter + vec3(cos(ang) * rr, 0.0, sin(ang) * rr);
  c.y = uCenter.y - (uNormal.x * (c.x - uCenter.x) + uNormal.z * (c.z - uCenter.z)) / max(uNormal.y, 0.3) + 0.04;
  float s = 0.025 + vPh * 0.1;
  vQ = position.xz * 2.0;
  gl_Position = projectionMatrix * viewMatrix * vec4(c + vec3(position.x, 0.0, position.z) * s * 2.0, 1.0);
}
`;
const SPLASH_FRAG = /* glsl */`
uniform vec3 uColor;
uniform float uOpacity;
varying vec2 vQ;
varying float vPh;
void main() {
  float d = length(vQ);
  float ring = smoothstep(0.55, 0.8, d) * (1.0 - smoothstep(0.8, 1.0, d));
  float dot0 = (1.0 - smoothstep(0.0, 0.3, d)) * (1.0 - smoothstep(0.0, 0.18, vPh));
  gl_FragColor = vec4(uColor, (ring * 0.6 + dot0 * 0.8) * (1.0 - vPh) * (1.0 - vPh) * uOpacity);
}
`;

function makeSprayTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class RainFX {
  constructor(scene) {
    this.scene = scene;
    this.max = 12000;
    // Tropfen
    const q = new THREE.InstancedBufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
    q.setIndex([0, 1, 2, 0, 2, 3]);
    const seed = new Float32Array(this.max * 4);
    for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
    q.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
    q.instanceCount = 0;
    this.dropU = {
      uCam: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(44, 26, 44) }, uVel: { value: new THREE.Vector3(0, -9, 0) }, uCamVel: { value: new THREE.Vector3() },
      uTime: { value: 0 }, uLen: { value: 0.022 }, uWidth: { value: 0.045 }, uColor: { value: new THREE.Color(0.6, 0.65, 0.7) }, uOpacity: { value: 0.3 },
    };
    this.drops = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: this.dropU, vertexShader: DROP_VERT, fragmentShader: DROP_FRAG, transparent: true, depthWrite: false }));
    this.drops.frustumCulled = false; this.drops.renderOrder = 5;
    scene.add(this.drops);
    // Spritzer
    const sq = new THREE.InstancedBufferGeometry();
    sq.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5], 3));
    sq.setIndex([0, 2, 1, 0, 3, 2]);
    const ss = new Float32Array(700 * 4);
    for (let i = 0; i < ss.length; i++) ss[i] = Math.random();
    sq.setAttribute('aSeed', new THREE.InstancedBufferAttribute(ss, 4));
    sq.instanceCount = 0;
    this.splU = { uCenter: { value: new THREE.Vector3() }, uNormal: { value: new THREE.Vector3(0, 1, 0) }, uTime: { value: 0 }, uRadius: { value: 16 }, uColor: { value: new THREE.Color(0.7, 0.75, 0.8) }, uOpacity: { value: 0.35 } };
    this.splash = new THREE.Mesh(sq, new THREE.ShaderMaterial({ uniforms: this.splU, vertexShader: SPLASH_VERT, fragmentShader: SPLASH_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.splash.frustumCulled = false; this.splash.renderOrder = 4;
    scene.add(this.splash);
    // Gischt hinter dem Auto (Partikel)
    this.np = 220;
    this.sp = { pos: new Float32Array(this.np * 3), vel: new Float32Array(this.np * 3), life: new Float32Array(this.np), grav: new Float32Array(this.np), size: new Float32Array(this.np), alpha: new Float32Array(this.np) };
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(this.sp.pos, 3).setUsage(THREE.DynamicDrawUsage));
    pg.setAttribute('aSize', new THREE.BufferAttribute(this.sp.size, 1).setUsage(THREE.DynamicDrawUsage));
    pg.setAttribute('aAlpha', new THREE.BufferAttribute(this.sp.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.sprayU = { uTex: { value: makeSprayTexture() }, uColor: { value: new THREE.Color(0.8, 0.82, 0.85) }, uScale: { value: 400 } };
    this.spray = new THREE.Points(pg, new THREE.ShaderMaterial({
      uniforms: this.sprayU, transparent: true, depthWrite: false,
      vertexShader: 'attribute float aSize; attribute float aAlpha; uniform float uScale; varying float vA; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vA = aAlpha; gl_PointSize = aSize * uScale / max(-mv.z, 0.5); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D uTex; uniform vec3 uColor; varying float vA; void main() { vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(uColor, t.a * vA); }',
    }));
    this.spray.frustumCulled = false; this.spray.renderOrder = 6;
    scene.add(this.spray);
    this.next = 0; this.emitAcc = 0;
    this.time = 0;
    this.density = 0.6;
  }

  setQuality(q) { this.density = { minimal: 0.15, sparsam: 0.25, low: 0.35, medium: 0.6, high: 0.8, ultra: 1 }[q] || 0.6; }

  // rain/wet 0..1, cam: Kamera, carV: Geschwindigkeit des Fahrzeugs (m/s, Welt), car: {x,y,z,fx,fz,u,pitch,roll,rearOff,width} in Szenenkoordinaten
  update(dt, { rain, wet, wind, camera, camVel, ambient, sunCol, inTunnel, car }) {
    this.time += dt;
    const on = rain * (inTunnel ? 0 : 1);
    // Tropfen
    const n = Math.round(this.max * this.density * Math.min(1, on * 1.15));
    this.drops.geometry.instanceCount = n;
    this.drops.visible = n > 0;
    const u = this.dropU;
    u.uTime.value = this.time % 3600;
    u.uCam.value.copy(camera.position);
    u.uCamVel.value.copy(camVel);
    u.uVel.value.set(wind * 3.5, -(8.5 + rain * 1.5), wind * 2.2);
    // Farbe: Umgebungslicht, etwas Sonne (Gegenlicht lässt Tropfen aufblitzen)
    u.uColor.value.copy(ambient).multiplyScalar(1.05).add(new THREE.Color(sunCol.r, sunCol.g, sunCol.b).multiplyScalar(0.02));
    u.uOpacity.value = 0.25 + 0.25 * rain;
    // Spritzer
    const ns = Math.round(700 * this.density * Math.min(1, on));
    this.splash.geometry.instanceCount = car && wet > 0.2 ? ns : 0;
    this.splash.visible = this.splash.geometry.instanceCount > 0;
    if (car) {
      this.splU.uTime.value = this.time % 3600;
      this.splU.uCenter.value.set(car.x, car.y, car.z);
      const cp = Math.cos(car.pitch), sp = Math.sin(car.pitch);
      // Fahrbahnebene aus Längsneigung (Querneigung vernachlässigt)
      this.splU.uNormal.value.set(-car.fx * sp, cp, -car.fz * sp).normalize();
      this.splU.uColor.value.copy(ambient).multiplyScalar(0.7);
      this.splU.uOpacity.value = 0.2 * Math.min(1, on);
    }
    // Gischt
    const S = this.sp;
    const speed = car ? Math.abs(car.u) : 0;
    if (car && wet > 0.15 && speed > 6 && !inTunnel) {
      this.emitAcc += dt * Math.min(140, speed * 2.2) * wet;
      while (this.emitAcc >= 1) {
        this.emitAcc -= 1;
        const i = this.next; this.next = (this.next + 1) % this.np;
        const side = Math.random() < 0.5 ? -1 : 1;
        const rx = -car.fz, rz = car.fx;
        S.pos[i * 3] = car.x - car.fx * car.rearOff + rx * side * car.width * 0.42;
        S.pos[i * 3 + 1] = car.y + 0.25;
        S.pos[i * 3 + 2] = car.z - car.fz * car.rearOff + rz * side * car.width * 0.42;
        const vk = 0.35 + Math.random() * 0.3;
        S.vel[i * 3] = car.vx * vk + (Math.random() - 0.5) * 2 + rx * side * 1.5;
        S.vel[i * 3 + 1] = 0.8 + Math.random() * 1.8;
        S.vel[i * 3 + 2] = car.vz * vk + (Math.random() - 0.5) * 2 + rz * side * 1.5;
        S.life[i] = 1; S.grav[i] = 1.5;
      }
    }
    // Fahrt durchs Wasser: Fontänen an den Rädern
    if (car && car.wade > 0.03 && speed > 1.2) {
      this.wadeAcc = Math.min(12, (this.wadeAcc || 0) + dt * Math.min(170, 20 + speed * 12) * Math.min(1, car.wade * 4));
      while (this.wadeAcc >= 1) {
        this.wadeAcc -= 1; const i = this.next; this.next = (this.next + 1) % this.np; const side = Math.random() < 0.5 ? -1 : 1, f = Math.random() < 0.7 ? 1 : -1, rx = -car.fz, rz = car.fx, v = Math.min(9, speed);
        S.pos[i * 3] = car.x + car.fx * car.rearOff * 0.85 * f + rx * side * car.width * 0.5; S.pos[i * 3 + 1] = car.y + car.wade + 0.05; S.pos[i * 3 + 2] = car.z + car.fz * car.rearOff * 0.85 * f + rz * side * car.width * 0.5;
        S.vel[i * 3] = car.vx * 0.5 + rx * side * (0.6 + Math.random() * v * 0.45) + (Math.random() - 0.5); S.vel[i * 3 + 1] = 1 + Math.random() * v * 0.62; S.vel[i * 3 + 2] = car.vz * 0.5 + rz * side * (0.6 + Math.random() * v * 0.45) + (Math.random() - 0.5);
        S.life[i] = 1; S.grav[i] = 9;
      }
    }
    for (let i = 0; i < this.np; i++) {
      if (S.life[i] <= 0) { S.alpha[i] = 0; continue; }
      S.life[i] -= dt / 0.9;
      const k = Math.exp(-dt * 2.2);
      S.vel[i * 3] *= k; S.vel[i * 3 + 2] *= k; S.vel[i * 3 + 1] -= dt * S.grav[i];
      S.pos[i * 3] += S.vel[i * 3] * dt; S.pos[i * 3 + 1] += S.vel[i * 3 + 1] * dt; S.pos[i * 3 + 2] += S.vel[i * 3 + 2] * dt;
      const l = Math.max(0, S.life[i]);
      const wet = S.grav[i] > 5; S.size[i] = wet ? 0.35 + (1 - l) * 1.1 : 0.5 + (1 - l) * 2.4;
      S.alpha[i] = l * l * (wet ? 0.6 : 0.28);
    }
    this.spray.geometry.attributes.position.needsUpdate = true;
    this.spray.geometry.attributes.aSize.needsUpdate = true;
    this.spray.geometry.attributes.aAlpha.needsUpdate = true;
    this.sprayU.uColor.value.copy(ambient).multiplyScalar(0.85);
    this.sprayU.uScale.value = window.innerHeight * (window.devicePixelRatio || 1) * 0.5 / Math.tan(camera.fov * Math.PI / 360);
  }

  // Ursprung verschoben: Gischt-Partikel mitnehmen
  shift(dx, dz) {
    const S = this.sp;
    for (let i = 0; i < this.np; i++) { S.pos[i * 3] -= dx; S.pos[i * 3 + 2] -= dz; }
  }
}
