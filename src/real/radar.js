// Blitzer: Gehäuse am Straßenrand, Messung beim Vorbeifahren und der Blitz. Die Standorte kommen mit den Kacheln (worker/radar.js).
// Aufgestellt sind sie in jedem Modus; Geld kostet es nur im realistischen (real.js).
import * as THREE from 'three';
import { CAM_N } from '../worker/radar.js';
import { makeGlowTexture } from '../world/assets.js';
import { hdrGlow } from '../env/glow.js';
import { tolerance } from './rules.js';

const SHOW = 650, CAP = 16;
// Kleine Bauteile mit Eckfarben: Ursprung am Fuß, die Kamera schaut nach −z (dem gemessenen Auto entgegen)
class Shape {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  quad(a, b, c, d, col) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, k = this.p.length / 3; for (const q of [a, b, c, d]) { this.p.push(...q); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(...col); } this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  // Kasten bzw. Stumpf: unten w0 × d0, oben w1 × d1, Mitte (x, z)
  box(x, z, w0, d0, w1, d1, y0, y1, col, top = col) {
    const A = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => [[x + a * w0 / 2, y0, z + b * d0 / 2], [x + a * w1 / 2, y1, z + b * d1 / 2]]);
    for (let k = 0; k < 4; k++) { const a = A[k], b = A[(k + 1) % 4]; this.quad(a[0], b[0], b[1], a[1], col); } this.quad(A[0][1], A[1][1], A[2][1], A[3][1], top);
  }
  drum(x, z, r0, r1, y0, y1, col, n = 14, cap = true) {
    const P = (k, r, y) => [x + Math.sin(k / n * 6.28319) * r, y, z + Math.cos(k / n * 6.28319) * r]; for (let k = 0; k < n; k++) { const i = this.p.length / 3; for (const [q, r, y] of [[k, r0, y0], [k + 1, r0, y0], [k + 1, r1, y1], [k, r1, y1]]) { const a = q / n * 6.28319; this.p.push(...P(q, r, y)); this.n.push(Math.sin(a), 0, Math.cos(a)); this.c.push(...col); } this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); }
    if (cap) { const i = this.p.length / 3; this.p.push(x, y1, z); this.n.push(0, 1, 0); this.c.push(...col); for (let k = 0; k <= n; k++) { this.p.push(...P(k, r1, y1)); this.n.push(0, 1, 0); this.c.push(...col); } for (let k = 0; k < n; k++) this.i.push(i, i + 1 + k, i + 2 + k); }
  }
  // Fenster in der Vorderseite (bei z, schaut nach −z)
  pane(x, y, z, w, h, col) { this.quad([x + w / 2, y - h / 2, z], [x - w / 2, y - h / 2, z], [x - w / 2, y + h / 2, z], [x + w / 2, y + h / 2, z], col); }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(this.i); return g; }
}
const GREY = [0.36, 0.385, 0.39], LIGHT = [0.5, 0.53, 0.52], GLASS = [0.012, 0.014, 0.018], ANTH = [0.052, 0.058, 0.066], RED = [0.34, 0.03, 0.025], CONC = [0.42, 0.41, 0.39], REFL = [0.8, 0.5, 0.02];
// Höhe des Blitzes je Bauart
const LENS = [2.05, 2.95, 3.3, 1.02];
const MAKE = [
  // Säule: dunkler Turm mit zwei umlaufenden Glasringen
  (S) => { S.box(0, 0, 0.74, 0.74, 0.74, 0.74, -0.3, 0.05, CONC); S.drum(0, 0, 0.3, 0.3, 0.06, 1.15, ANTH, 18, false); S.drum(0, 0, 0.292, 0.292, 1.15, 1.62, GLASS, 18, false); S.drum(0, 0, 0.3, 0.3, 1.62, 1.82, ANTH, 18, false); S.drum(0, 0, 0.292, 0.292, 1.82, 2.28, GLASS, 18, false); S.drum(0, 0, 0.3, 0.3, 2.28, 2.72, ANTH, 18, false); S.drum(0, 0, 0.3, 0.2, 2.72, 2.86, ANTH, 18); },
  // Starenkasten auf dem Mast: Kamera oben, Blitz darunter
  (S) => { S.drum(0, 0, 0.17, 0.17, -0.2, 0.05, CONC, 10); S.drum(0, 0, 0.075, 0.075, 0.05, 2.5, GREY, 10, false); S.box(0, 0.02, 0.5, 0.62, 0.5, 0.62, 2.48, 3.24, LIGHT); S.box(0, 0, 0.58, 0.74, 0.5, 0.64, 3.24, 3.31, GREY); S.pane(0, 3.05, -0.294, 0.3, 0.2, GLASS); S.pane(0, 2.71, -0.294, 0.38, 0.26, RED); S.pane(0, 2.71, -0.296, 0.24, 0.13, [0.75, 0.72, 0.68]); },
  // Rotlicht: hoher Mast mit zwei Kästen übereinander
  (S) => { S.drum(0, 0, 0.19, 0.19, -0.2, 0.05, CONC, 10); S.drum(0, 0, 0.09, 0.09, 0.05, 2.9, GREY, 10, false); S.box(0, 0.02, 0.54, 0.7, 0.54, 0.7, 2.86, 3.72, LIGHT); S.box(0, 0, 0.62, 0.82, 0.54, 0.72, 3.72, 3.79, GREY); S.pane(0, 3.52, -0.334, 0.34, 0.22, GLASS); S.pane(0, 3.1, -0.334, 0.42, 0.3, RED); S.pane(0, 3.1, -0.336, 0.27, 0.15, [0.75, 0.72, 0.68]); S.box(0, -0.12, 0.3, 0.24, 0.3, 0.24, 2.05, 2.5, GREY); S.pane(0, 2.28, -0.244, 0.2, 0.26, RED); },
  // Anhänger: gepanzerter, abgeschrägter Kasten dicht über dem Boden
  (S) => { S.box(0, 0, 1.36, 2.7, 1.42, 2.86, 0.1, 0.72, ANTH); S.box(0, 0, 1.42, 2.86, 0.98, 2.2, 0.72, 1.28, ANTH, [0.075, 0.08, 0.09]); S.box(0, 0, 1.2, 2.3, 1.2, 2.3, 0, 0.12, GLASS); for (const s of [-1, 1]) { S.quad([-s * 0.3, 0.8, s * 1.401], [s * 0.3, 0.8, s * 1.401], [s * 0.26, 1.18, s * 1.172], [-s * 0.26, 1.18, s * 1.172], GLASS); S.quad([s * 0.38, 0.3, s * 1.375], [s * 0.6, 0.3, s * 1.375], [s * 0.6, 0.42, s * 1.392], [s * 0.38, 0.42, s * 1.392], REFL); S.quad([-s * 0.6, 0.3, s * 1.375], [-s * 0.38, 0.3, s * 1.375], [-s * 0.38, 0.42, s * 1.392], [-s * 0.6, 0.42, s * 1.392], REFL); S.quad([s * 0.71, 0.45, s * 0.5], [s * 0.71, 0.45, -s * 0.5], [s * 0.72, 0.6, -s * 0.5], [s * 0.72, 0.6, s * 0.5], [0.45, 0.46, 0.47]); } },
];

export class Radar {
  constructor(app) {
    this.app = app; this.items = []; this.t = 0; this.last = null; this.flashT = 0; this.onHit = null;
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15 });
    this.M = MAKE.map(f => { const S = new Shape(); f(S); const q = new THREE.InstancedMesh(S.geo(), mat, CAP); q.count = 0; q.frustumCulled = false; q.castShadow = true; q.receiveShadow = true; app.scene.add(q); return q; });
    // Blitz: ein Leuchtpunkt am Gehäuse (immer in der Szene, damit beim ersten Blitz nichts nachgeladen wird) und ein kurzes Aufhellen des Bildes
    this.spark = new THREE.Sprite(hdrGlow(new THREE.SpriteMaterial({ map: makeGlowTexture(), color: 0xffd9c8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false }))); this.spark.frustumCulled = false; this.spark.scale.setScalar(0.01); app.scene.add(this.spark);
    this.veil = document.createElement('div'); this.veil.className = 'blitz'; document.body.appendChild(this.veil);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._o = new THREE.Vector3(1, 1, 1); this._y = new THREE.Vector3(0, 1, 0);
  }

  _collect(px, pz) {
    this.items.length = 0;
    for (const t of this.app.world.tiles.values()) {
      const c = t.cams; if (!c || t.state !== 'ready' || px < t.ox - SHOW || px > t.ox + t.size + SHOW || pz < t.oz - SHOW || pz > t.oz + t.size + SHOW) continue;
      for (let i = 0; i < c.length; i += CAM_N) { const x = c[i] + t.ox, z = c[i + 2] + t.oz; if (Math.abs(x - px) < SHOW && Math.abs(z - pz) < SHOW) this.items.push({ x, y: c[i + 1], z, tx: c[i + 3], tz: c[i + 4], px: c[i + 5] + t.ox, pz: c[i + 6] + t.oz, lim: c[i + 7], kind: c[i + 8], w: c[i + 9], side: c[i + 10] }); }
    }
  }

  // Rotlicht-Blitzer an der Haltelinie bei (x, z) für die Fahrtrichtung (dx, dz)
  redCam(x, z, dx, dz) { return this.items.find(q => q.kind === 2 && q.tx * dx + q.tz * dz > 0.8 && Math.hypot(q.px - x, q.pz - z) < 32) || null; }

  flash(q, strong) {
    this.spark.position.set(q.x, q.y + LENS[q.kind], q.z); this.spark.userData = { x: q.x - q.tx * 0.5, y: q.y + LENS[q.kind], z: q.z - q.tz * 0.5 }; this.flashT = 0.2; q.off = 4;
    const V = this.veil; V.style.setProperty('--k', strong ? 0.62 : 0.3); V.classList.remove('on'); void V.offsetWidth; V.classList.add('on'); if (strong) this.app.audio.event({ type: 'signal', k: 'blitz' });
  }

  // drive: gerade unterwegs (nicht pausiert); live: realistischer Modus
  update(dt, drive, live) {
    const a = this.app, car = a.car, O = a.world.origin; if (!a.started || !O) return;
    this.t -= dt; if (this.t <= 0) { this.t = 0.5; const off = new Map(this.items.filter(q => q.off > 0).map(q => [q.x + '|' + q.z, q.off])); this._collect(car.x, car.z); if (off.size) for (const q of this.items) q.off = off.get(q.x + '|' + q.z) || 0; }
    const L = this.last, x = car.x + car.fx * car.L * 0.5, z = car.z + car.fz * car.L * 0.5;
    if (drive && L && Math.abs(x - L.x) + Math.abs(z - L.z) < 40) for (const q of this.items) {
      if (q.off > 0) { q.off -= dt; continue; } const rx = x - q.px, rz = z - q.pz, al = rx * q.tx + rz * q.tz; if (al < 0 || al > 40 || Math.abs(car.y - q.y) > 5) continue;
      const a0 = (L.x - q.px) * q.tx + (L.z - q.pz) * q.tz; if (a0 >= 0) continue; const u = -a0 / (al - a0), cx = L.x + (x - L.x) * u - q.px, cz = L.z + (z - L.z) * u - q.pz; if (Math.abs(cz * q.tx - cx * q.tz) > q.w + 0.8) continue;
      const v = Math.abs(car.u) * 3.6; if ((car.fx * q.tx + car.fz * q.tz) * Math.sign(car.u) < 0.7 || !q.lim || Math.floor(v - tolerance(v)) <= q.lim) continue;
      this.flash(q, live); if (this.onHit) this.onHit(q, v);
    }
    this.last = { x, z };
    // Darstellung
    const n = [0, 0, 0, 0]; for (const q of this.items) { const k = q.kind; if (n[k] >= CAP) continue; this._q.setFromAxisAngle(this._y, Math.atan2(q.tx, q.tz)); this._v.set(q.x - O.x, q.y, q.z - O.z); this.M[k].setMatrixAt(n[k]++, this._m.compose(this._v, this._q, this._o)); }
    this.M.forEach((m, k) => { m.count = n[k]; m.visible = n[k] > 0; if (n[k]) m.instanceMatrix.needsUpdate = true; });
    const s = this.spark; if (this.flashT > 0) { this.flashT = Math.max(0, this.flashT - dt); const f = this.flashT / 0.2, p = s.userData; s.position.set(p.x - O.x, p.y, p.z - O.z); s.scale.setScalar(2 + 7 * f); s.material.opacity = f; } else if (s.material.opacity) { s.material.opacity = 0; s.scale.setScalar(0.01); }
  }
}
