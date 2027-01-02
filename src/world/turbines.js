// Windkraftanlagen: Turm, Gondel, Rotor (dreht sich, Ausrichtung nach dem Wind), rote Nachtkennzeichnung
import * as THREE from 'three';
import { makeGlowTexture } from './assets.js';
import { hdrGlow } from '../env/glow.js';

const WHITE = [0.86, 0.87, 0.88];

function colored(geo, col, f = (y) => 1) {
  const p = geo.attributes.position, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = f(p.getY(i), i); a[i * 3] = col[0] * k; a[i * 3 + 1] = col[1] * k; a[i * 3 + 2] = col[2] * k; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}
function mergeSimple(list) {
  let nv = 0, ni = 0;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  let vo = 0, io = 0;
  for (const g of list) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, vo * 3); nor.set(g.attributes.normal.array, vo * 3); col.set(g.attributes.color.array, vo * 3);
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.array[i] + vo; else for (let i = 0; i < n; i++) idx[io++] = vo + i;
    vo += n; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  return out;
}

// Turm: Höhe 1 (= Nabenhöhe), konisch, unten Fundament
function towerGeo() {
  const t = colored(new THREE.CylinderGeometry(0.0125, 0.024, 1, 24, 6, true).translate(0, 0.5, 0), WHITE, (y) => y < 0.03 ? 0.8 : 0.97 + y * 0.03);
  const base = colored(new THREE.CylinderGeometry(0.034, 0.038, 0.012, 24).translate(0, 0.002, 0), [0.62, 0.62, 0.6]);
  return mergeSimple([t, base]);
}
// Gondel mit Nabe; Einheit = Rotordurchmesser, vorne = +X
function nacelleGeo() {
  const body = colored(new THREE.BoxGeometry(0.11, 0.036, 0.038).translate(-0.022, 0.019, 0), WHITE);
  const back = colored(new THREE.SphereGeometry(0.019, 12, 8).scale(0.6, 1, 1).translate(-0.077, 0.019, 0), WHITE);
  const hub = colored(new THREE.SphereGeometry(0.024, 16, 10).scale(1.5, 1, 1).translate(0.052, 0.019, 0), WHITE);
  return mergeSimple([body, back, hub]);
}
// Rotor: drei Blätter in der YZ-Ebene, Drehachse X, Ursprung = Nabenmitte
function rotorGeo() {
  const pos = [], nor = [], col = [], idx = [];
  const N = 10;
  for (let b = 0; b < 3; b++) {
    const a0 = b * Math.PI * 2 / 3;
    const base = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const r = 0.022 + (0.49 - 0.022) * i / N;
      const t = i / N;
      const chord = t < 0.2 ? 0.026 + t * 0.09 : 0.044 * (1 - (t - 0.2) / 0.8) + 0.007;
      const twist = 0.35 * (1 - t);
      // Profil: Vorderkante leicht nach vorn, Hinterkante dünn
      const lead = chord * 0.35, trail = chord * 0.65;
      const ca = Math.cos(a0), sa = Math.sin(a0);
      // radiale Richtung (0, ca, sa), tangentiale Richtung (0, -sa, ca)
      const pts = [[0.004 * Math.sin(twist), lead], [-0.004 * Math.sin(twist), -trail]];
      for (const [x, tdist] of pts) {
        pos.push(x + tdist * Math.sin(twist) * 0.3, r * ca - sa * tdist * Math.cos(twist), r * sa + ca * tdist * Math.cos(twist));
        nor.push(1, 0, 0);
        col.push(0.9, 0.9, 0.91);
      }
    }
    for (let i = 0; i < N; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

export class Turbines {
  constructor(world) {
    this.world = world;
    this.list = [];           // { x, z, hub, rotor, phase, w, stopped, y, active }
    this.ids = new Set();
    this.group = new THREE.Group(); this.group.name = 'turbines';
    world.root.add(this.group);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.05 });
    const bladeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.05, side: THREE.DoubleSide });
    this.geo = { tower: towerGeo(), nacelle: nacelleGeo(), rotor: rotorGeo() };
    this.mats = { mat, bladeMat };
    this.cap = 0;
    this.meshes = null;
    this.glowMat = hdrGlow(new THREE.PointsMaterial({ size: 11, map: makeGlowTexture(), color: new THREE.Color(1, 0.1, 0.06), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false, toneMapped: false }));
    this.glow = null;
    this.time = 0;
    this.windFrom = 250;
    this.dirty = true;
    this.active = [];
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.q2 = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3();
    this.ax = new THREE.Vector3(1, 0, 0); this.ay = new THREE.Vector3(0, 1, 0);
  }

  setWind(fromDeg) { this.windFrom = fromDeg; }

  add(items) {
    for (const it of items) {
      if (this.ids.has(it.id)) continue;
      this.ids.add(it.id);
      const h = Math.abs(Math.sin(it.id * 12.9898) * 43758.5453) % 1;
      this.list.push({ ...it, phase: h * 6.283, w: 72 / (it.rotor / 2) * (0.9 + h * 0.2), stopped: h < 0.04, y: null });
    }
    this.dirty = true;
  }

  clear() { this.list.length = 0; this.ids.clear(); this.dirty = true; }

  _ensure(n) {
    if (this.meshes && this.cap >= n) return;
    if (this.meshes) for (const m of Object.values(this.meshes)) { this.group.remove(m); m.dispose(); }
    if (this.glow) { this.group.remove(this.glow); this.glow.geometry.dispose(); }
    this.cap = Math.max(32, Math.ceil(n * 1.5));
    const mk = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, this.cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); return m; };
    this.meshes = { tower: mk(this.geo.tower, this.mats.mat), nacelle: mk(this.geo.nacelle, this.mats.mat), rotor: mk(this.geo.rotor, this.mats.bladeMat) };
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.cap * 2 * 3), 3));
    this.glow = new THREE.Points(pg, this.glowMat);
    this.glow.frustumCulled = false; this.glow.renderOrder = 6;
    this.group.add(this.glow);
  }

  update(dt, origin, night, camPos) {
    this.time += dt;
    const W = this.world;
    // aktive Anlagen: Kachel geladen (Geländehöhe bekannt)
    if (this.dirty || (this._chk = (this._chk || 0) + dt) > 1) {
      this._chk = 0; this.dirty = false;
      this.active.length = 0;
      for (const t of this.list) {
        if (t.y == null) { const y = W.tileAt(t.x, t.z) ? W.terrainAt(t.x, t.z) : null; if (y != null) t.y = y - 0.5; }
        else if (!W.tileAt(t.x, t.z)) t.y = null;
        if (t.y != null) this.active.push(t);
      }
      this._ensure(this.active.length);
    }
    if (!this.meshes) return;
    const n = this.active.length;
    const th = this.windFrom * Math.PI / 180, fx = Math.sin(th), fz = -Math.cos(th);
    const { m4, q, q2, v, s, ax, ay } = this;
    const gp = this.glow.geometry.attributes.position.array;
    const blink = ((this.time % 4) < 1 || ((this.time % 4) > 1.5 && (this.time % 4) < 2.5)) ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const t = this.active[i];
      const x = t.x - origin.x, z = t.z - origin.z, H = t.hub, D = t.rotor;
      const yaw = Math.atan2(-fz, fx) + (t.phase - 3.14) * 0.03;
      q.setFromAxisAngle(ay, yaw);
      m4.compose(v.set(x, t.y, z), q2.identity(), s.set(H, H, H)); this.meshes.tower.setMatrixAt(i, m4);
      m4.compose(v.set(x, t.y + H, z), q, s.set(D, D, D)); this.meshes.nacelle.setMatrixAt(i, m4);
      const spin = t.stopped ? t.phase : t.phase + this.time * t.w;
      q2.setFromAxisAngle(ax, spin); q2.premultiply(q);
      const cx = Math.cos(yaw), cz = -Math.sin(yaw);
      m4.compose(v.set(x + cx * D * 0.075, t.y + H + D * 0.019, z + cz * D * 0.075), q2, s.set(D, D, D)); this.meshes.rotor.setMatrixAt(i, m4);
      // Befeuerung: oben auf der Gondel und am halben Turm
      gp[i * 6] = x - cx * D * 0.05; gp[i * 6 + 1] = t.y + H + D * 0.045; gp[i * 6 + 2] = z - cz * D * 0.05;
      gp[i * 6 + 3] = x; gp[i * 6 + 4] = t.y + H * 0.5; gp[i * 6 + 5] = z;
    }
    for (const m of Object.values(this.meshes)) { m.count = n; m.instanceMatrix.needsUpdate = true; }
    this.glow.geometry.setDrawRange(0, n * 2);
    this.glow.geometry.attributes.position.needsUpdate = true;
    this.glowMat.opacity = Math.min(1, night * 1.3) * blink;
    void camPos;
  }
}
