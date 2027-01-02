// Instanz-Darstellung der Verkehrs- und Parkfahrzeuge: je Bauteil drei Detailstufen (nah, mittel, fern) mit eingebauten Leuchten,
// gemeinsame Kontaktschatten und Lichtkegel. Listen entstehen erst, wenn sie gebraucht werden, und wachsen bei Bedarf.
import * as THREE from 'three';
import { trafficMaterial } from './street.js';
import { contactShadowParts } from './textures.js';
import { GLOW } from '../env/glow.js';

// Karosserie und Leuchten in einer Geometrie: kind −1 = Karosserie, sonst Leuchtenart (parts.js)
export function withLights(geo, lights) {
  const a = geo.attributes, b = lights ? lights.attributes : null, n = a.position.count, m = b ? b.position.count : 0, cat = (x, y, s) => { const o = new Float32Array((n + m) * s); o.set(x); if (y) o.set(y, n * s); return o; };
  const nor = m ? new Float32Array(m * 3) : null; if (nor) for (let i = 0; i < m; i++) nor[i * 3 + 1] = 1;
  const kind = new Float32Array(n + m).fill(-1); if (m) kind.set(b.kind.array, n);
  const ia = geo.index.array, ib = m ? lights.index.array : [], idx = new Uint32Array(ia.length + ib.length); idx.set(ia); for (let i = 0; i < ib.length; i++) idx[ia.length + i] = ib[i] + n;
  const g = new THREE.BufferGeometry(), A = (k, v, s) => g.setAttribute(k, new THREE.BufferAttribute(v, s));
  A('position', cat(a.position.array, m && b.position.array, 3), 3); A('normal', cat(a.normal.array, nor, 3), 3); A('color', cat(a.color.array, m && b.color.array, 3), 3); A('tint', cat(a.tint.array, null, 1), 1); A('kind', kind, 1);
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = geo.boundingSphere; return g;
}

const MATS = new Map();
export function vehicleMaterial(accent = '#ffffff') { let m = MATS.get(accent); if (!m) MATS.set(accent, m = trafficMaterial(accent, true)); return m; }
let SHADOW_ONLY = null;   // wirft nur Schatten (vereinfachte Form der nahen Fahrzeuge)
const shadowOnly = () => SHADOW_ONLY || (SHADOW_ONLY = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));

// Sichtkegel der Kamera für Frustum-Culling der Instanzen. Fahrzeuge außerhalb des Bildes (mit Rand von 30 m, damit Schatten
// und Leuchten am Bildrand nicht abreißen) werden gar nicht in die Instanzliste geschrieben.
export const VIEW = { on: false, fr: new THREE.Frustum(), pv: new THREE.Matrix4(), s: new THREE.Sphere(new THREE.Vector3(), 30) };
export function setView(cam) { cam.updateMatrixWorld(); VIEW.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); VIEW.fr.setFromProjectionMatrix(VIEW.pv); VIEW.on = true; }

// Wachsende Instanzliste
export class InstList {
  constructor(parent, geo, mat, { cast = false, receive = true, lights = false, color = true, order = 0, cap = 12, cull = false } = {}) {
    this.parent = parent; this.n = 0; this.cap = cap; this.lights = lights; this.cull = cull;
    // eigene Geometrie-Hülle: Formdaten geteilt, Schaltzustand der Leuchten je Liste
    let g = geo; if (lights) { g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.boundingSphere = geo.boundingSphere; }
    const m = this.mesh = new THREE.InstancedMesh(g, mat, cap); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = receive; m.renderOrder = order;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (color) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); }
    if (lights) this._al(); parent.add(m);
  }
  _al(old) { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); if (old) a.array.set(old); this.aL = a; this.mesh.geometry.setAttribute('aL', a); }
  _grow() {
    const m = this.mesh; this.cap *= 2; const G = (o, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * s), s); a.array.set(o.array); a.setUsage(THREE.DynamicDrawUsage); return a; };
    m.instanceMatrix = G(m.instanceMatrix, 16); if (m.instanceColor) m.instanceColor = G(m.instanceColor, 3); if (this.lights) this._al(this.aL.array);
  }
  add(m4, c, l0 = 0, l1 = 0, l2 = 0, l3 = 0) {
    if (this.cull && VIEW.on) {   // außerhalb des Sichtkegels: nicht zeichnen
      const e = m4.elements, w = this.parent.matrixWorld.elements, S = VIEW.s.center;
      S.set(w[0] * e[12] + w[4] * e[13] + w[8] * e[14] + w[12], w[1] * e[12] + w[5] * e[13] + w[9] * e[14] + w[13], w[2] * e[12] + w[6] * e[13] + w[10] * e[14] + w[14]);
      if (!VIEW.fr.intersectsSphere(VIEW.s)) return;
    }
    if (this.n >= this.cap) this._grow(); const i = this.n++, m = this.mesh; m4.toArray(m.instanceMatrix.array, i * 16); if (c && m.instanceColor) { const q = m.instanceColor.array; q[i * 3] = c.r; q[i * 3 + 1] = c.g; q[i * 3 + 2] = c.b; }
    if (this.lights) { const q = this.aL.array, k = i * 4; q[k] = l0; q[k + 1] = l1; q[k + 2] = l2; q[k + 3] = l3; }
  }
  flush() {
    const m = this.mesh, n = this.n; m.count = n; m.visible = n > 0; if (n) { const U = (a, s) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * s); a.needsUpdate = true; }; U(m.instanceMatrix, 16); if (m.instanceColor) U(m.instanceColor, 3); if (this.lights) U(this.aL, 4); }
  }
  dispose() { this.parent.remove(this.mesh); this.mesh.dispose(); }
}

// Alle Instanzlisten eines Fahrzeugtyps; set.add(part, lod, …) mit lod 0 nah, 1 mittel, 2 fern
export class TypeSet {
  constructor(parent, type, accent) { this.parent = parent; this.type = type; this.mat = vehicleMaterial(accent); this.lists = type.parts.map(() => [null, null, null, null]); }
  _list(i, k) {
    const P = this.type.parts[i], C = P._full || (P._full = {}); let g;
    if (k === 0) g = C.n || (C.n = withLights(P.geo, P.lights)); else if (k === 2) g = C.m || (C.m = withLights(P.geoMini, null)); else g = C.f || (C.f = withLights(P.geoFar, P.lights));
    return (this.lists[i][k] = k === 3 ? new InstList(this.parent, C.f || (C.f = withLights(P.geoFar, P.lights)), shadowOnly(), { cast: true, receive: false, color: false }) : new InstList(this.parent, g, this.mat, { cast: k === 1, lights: true, cull: true }));
  }
  begin() { for (const L of this.lists) for (const l of L) if (l) l.n = 0; }
  add(i, lod, m4, col, l0, l1, l2, l3) { (this.lists[i][lod] || this._list(i, lod)).add(m4, col, l0, l1, l2, l3); }
  // Schattenform der nahen Fahrzeuge: etwas kleiner als die Karosserie, damit sie sich nicht selbst beschattet
  shadow(i, m4) { (this.lists[i][3] || this._list(i, 3)).add(m4.scale(SHRINK)); }
  flush() { for (const L of this.lists) for (const l of L) if (l) l.flush(); }
  dispose() { for (const L of this.lists) for (const l of L) if (l) l.dispose(); }
}
const SHRINK = new THREE.Vector3(0.97, 0.985, 0.985);

// Kontaktschatten für alle Fahrzeuge: weiche Fläche, je Instanz auf Breite × Länge gestreckt
export function contactList(parent) {
  const q = contactShadowParts(1.85, -2.25, 2.25, []); if (!q) return null;
  q.geo.scale(1 / 1.85, 1, 1 / 4.5); return new InstList(parent, q.geo, q.mat, { receive: false, color: false, order: 1, cap: 64 });
}

// Lichtkegel der Scheinwerfer auf der Fahrbahn (nachts), Ursprung am Bug, 1 Einheit = 1 m
export function poolList(parent) {
  if (typeof document === 'undefined') return null;
  const W = 64, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), im = c.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const v = 1 - (j + 0.5) / H, u = (i + 0.5) / W * 2 - 1, d = v * 22, w = 0.9 + d * 0.16;   // v: 0 am Bug … 1 = 22 m voraus
    const lobe = (m) => { const q = (u * 3.6 - m) / w; return Math.exp(-q * q * 1.6); };
    const a = Math.min(1, d / 2.2) * Math.exp(-d / 8.5) * (lobe(0.62) + lobe(-0.62)) * Math.max(0, 1 - Math.pow(Math.abs(u), 6)) * Math.max(0, 1 - v * v * v * v);
    const k = (j * W + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = Math.min(255, a * 190); im.data[k + 3] = 255;
  }
  c.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1, 0.93, 0.8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, opacity: 0 });
  const L = new InstList(parent, new THREE.PlaneGeometry(7.2, 22).rotateX(-Math.PI / 2).translate(0, 0.03, -11), mat, { receive: false, color: false, order: 2, cap: 64 }); L.mat = mat; return L;
}
void GLOW;
