// Ampeln an städtischen Kreuzungen: Phasensteuerung, Darstellung (instanziert) und Abfrage für den Verkehr
import * as THREE from 'three';
import { hdrGlow } from '../env/glow.js';

const CYCLE = 44, GREEN = 18, YELLOW = 3, ALLRED = 1; // s – Achse A: 0..18 grün, 18..21 gelb, 21..22 rot/rot; Achse B danach

// Ist der Knoten eine Ampelkreuzung?
export function nodeSignal(n) {
  if (n._sig !== undefined) return n._sig;
  let sig = null;
  const L = n.links;
  if (L.length >= 3 && !n.clip) {
    // Ampel nur, wo sich in der Stadt mindestens drei größere Straßen treffen (dieselbe Regel wie für die Haltelinien im Kachel-Bau)
    let arms = 0, top = null, bad = false;
    for (const l of L) {
      const r = l.e.rank;
      if (r >= 8 || l.e.ramp || l.e.brunnel === 'tunnel') bad = true;
      if ((l.atStart ? l.e.ctlA : l.e.ctlB) === 1) arms++;
      if (!top || r > top.e.rank) top = l;
    }
    if (!bad && arms >= 2) {
      const d = linkDir(top);
      // Cluster (z. B. getrennte Richtungsfahrbahnen) teilen sich die Phase
      const gx = Math.round(n.x / 45), gz = Math.round(n.z / 45);
      const h = Math.abs(Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453) % 1;
      sig = { axis: Math.atan2(d.z, d.x), offset: h * CYCLE };
    }
  }
  n._sig = sig;
  return sig;
}

// Kurzes Stück zwischen zwei Ampelknoten derselben Kreuzung (getrennte Richtungsfahrbahnen): dort wird nicht gehalten
export const innerEdge = (e) => !!(e.len < 24 && e.nodeA && e.nodeB && nodeSignal(e.nodeA) && nodeSignal(e.nodeB));

// Richtung, aus der ein Fahrzeug auf den Knoten zufährt (Einheitsvektor in Fahrtrichtung)
export function linkDir(l) {
  const e = l.e, p = e.pts, n = e.n;
  if (l.atStart) { const dx = p[0] - p[3], dz = p[2] - p[5]; const L = Math.hypot(dx, dz) || 1; return { x: dx / L, z: dz / L }; }
  const dx = p[(n - 1) * 3] - p[(n - 2) * 3], dz = p[(n - 1) * 3 + 2] - p[(n - 2) * 3 + 2]; const L = Math.hypot(dx, dz) || 1;
  return { x: dx / L, z: dz / L };
}

// Zustand für Zufahrt mit Richtung (dx,dz): 0 grün, 1 gelb, 2 rot, 3 rot-gelb
export function signalState(sig, dx, dz, t) {
  const onA = Math.abs(Math.cos(Math.atan2(dz, dx) - sig.axis)) > 0.7071;
  let ph = ((t + sig.offset) % CYCLE + CYCLE) % CYCLE;
  if (!onA) ph = (ph + CYCLE / 2) % CYCLE;
  if (ph < GREEN) return 0;
  if (ph < GREEN + YELLOW) return 1;
  if (ph > CYCLE - ALLRED - 1.5) return 3;
  return 2;
}

// ---------------------------------------------------------------- Modelle
// kleine Geometrien zu einer zusammenfassen (nur Ort und Normale)
function merge(L) {
  const P = [], N = [], I = []; let b = 0;
  for (let g of L) { g = g.index ? g : g.toNonIndexed(); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); } if (g.index) for (const i of g.index.array) I.push(b + i); else for (let i = 0; i < p.count; i++) I.push(b + i); b += p.count; g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
const LY = 0.3;   // Abstand der Lampen
// Signalgeber mit n Lampen: Gehäuse, Blenden (Schuten) und Kontrastblende; Ursprung in der Mitte, vorn = −z
function headGeo(n, plate) {
  const L = [], h = n * LY + 0.02, add = (g, x, y, z) => { g.translate(x, y, z); L.push(g); }; add(new THREE.BoxGeometry(0.29, h, 0.2), 0, 0, 0.04);
  if (plate) add(new THREE.BoxGeometry(0.62, h + 0.32, 0.02), 0, 0, 0.12);
  for (let j = 0; j < n; j++) { const y = ((n - 1) / 2 - j) * LY; for (const r of [0.125, 0.112]) { const g = new THREE.CylinderGeometry(r, r, 0.2, 10, 1, true, Math.PI * 0.42, Math.PI * 1.16); g.rotateX(-Math.PI / 2); g.rotateZ(Math.PI); add(g, 0, y, -0.15); } }
  return merge(L);
}

export class Signals {
  constructor(scene, world) {
    this.world = world; this.t = 0; this.cap = 700; this.items = []; this.timer = 0; this.enabled = true;
    const mat = (o) => new THREE.MeshStandardMaterial(o), steel = mat({ color: 0x7d8286, roughness: 0.55, metalness: 0.55 }), black = mat({ color: 0x191a1b, roughness: 0.65, side: THREE.DoubleSide });
    const inst = (g, m, cap, shadow = true) => { const q = new THREE.InstancedMesh(g, m, cap); q.count = 0; q.frustumCulled = false; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.castShadow = shadow; scene.add(q); return q; };
    const pole = new THREE.CylinderGeometry(0.055, 0.065, 3.5, 8); pole.translate(0, 1.75, 0);
    const mast = merge([(() => { const g = new THREE.CylinderGeometry(0.075, 0.11, 6.1, 9); g.translate(0, 3.05, 0); return g; })(), (() => { const g = new THREE.CylinderGeometry(0.17, 0.2, 0.18, 9); g.translate(0, 0.09, 0); return g; })()]);
    const arm = new THREE.CylinderGeometry(0.05, 0.068, 1, 8); arm.rotateZ(Math.PI / 2); arm.translate(0.5, 0, 0);   // Ausleger der Länge 1 in +x
    const lamp = new THREE.SphereGeometry(0.1, 12, 6, 0, 6.2832, 0, Math.PI / 2); lamp.rotateX(-Math.PI / 2); lamp.scale(1, 1, 0.35);
    this.M = { pole: inst(pole, steel, this.cap), mast: inst(mast, steel, this.cap), arm: inst(arm, steel, this.cap), head: inst(headGeo(3, false), black, this.cap * 2), over: inst(headGeo(3, true), black, this.cap), ped: inst(headGeo(2, false), black, this.cap), lamp: inst(lamp, hdrGlow(new THREE.MeshBasicMaterial({ toneMapped: false })), this.cap * 8, false) };
    this.M.lamp.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 8 * 3), 3);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1); this._y = new THREE.Vector3(0, 1, 0);
  }

  state(node, dx, dz) { const s = nodeSignal(node); return s ? signalState(s, dx, dz, this.t) : -1; }
  // Seit wie vielen Sekunden zeigt die Zufahrt Rot? (−1: kein Rot)
  redFor(node, dx, dz) { const s = nodeSignal(node); if (!s || signalState(s, dx, dz, this.t) !== 2) return -1; let q = 0; while (q < CYCLE && signalState(s, dx, dz, this.t - q) === 2) q += 0.25; return q - 0.25; }

  // Ampelstandorte in der Nähe einsammeln
  _collect(px, pz, lht) {
    this.items.length = 0;
    const R = 380;
    for (const n of this.world.graph.nodes.values()) {
      if (Math.abs(n.x - px) > R || Math.abs(n.z - pz) > R) continue;
      const sig = nodeSignal(n);
      if (!sig) continue;
      for (const l of n.links) {
        if (l.e.oneway === 1 && l.atStart) continue; // Einbahnstraße weg vom Knoten: keine Zufahrt
        if (l.e.oneway === -1 && !l.atStart) continue;
        if (l.e.len < 24 && innerEdge(l.e)) continue;   // Verbindungsstück innerhalb einer großen Kreuzung
        const big = l.e.rank >= 6 || l.e.lanes >= 2, ped = !l.e.oneway && l.e.rank >= 5, m = l.atStart ? l.e.postA : l.e.postB;
        if (m === 0) continue;   // kein freier Platz neben der Fahrbahn
        if (m) { this.items.push({ x: m[0], y: m[1], z: m[2], dx: m[3], dz: m[4], rx: m[5], rz: m[6], reach: big ? m[7] - (l.e.oneway ? 0 : m[8] * l.e.width / 4) : 0, ped, sig }); if (this.items.length >= this.cap) return; continue; }
        const d = linkDir(l);
        const back = Math.min(l.e.len * 0.45, (l.atStart ? l.e.stopA : l.e.stopB) || (l.e.width || 7) / 2 + 5);
        const side = lht ? -1 : 1, w = l.e.width || 7;
        const rx = -d.z * side, rz = d.x * side, off = w / 2 + 0.75;
        const x = n.x - d.x * back + rx * off, z = n.z - d.z * back + rz * off;
        // breite oder wichtige Straßen: Mast mit Ausleger, zweiter Signalgeber über der Fahrbahn
        const reach = big ? off - (l.e.oneway ? 0 : w / 4) : 0;
        this.items.push({ x, y: n.y + 0.12, z, dx: d.x, dz: d.z, rx, rz, reach, ped, sig });
        if (this.items.length >= this.cap) return;
      }
    }
  }

  update(dt, px, pz, origin, lht) {
    this.t += dt;
    this.timer -= dt;
    if (this.timer <= 0) { this.timer = 0.5; this._collect(px, pz, lht); }
    const on = [[2.1, 0.07, 0.04], [1.9, 0.92, 0.03], [0.03, 1.35, 0.5]], off = [[0.16, 0.035, 0.03], [0.16, 0.115, 0.03], [0.03, 0.14, 0.055]];
    const m4 = this._m, q = this._q, v = this._v, s1 = this._s, M = this.M, n = { pole: 0, mast: 0, arm: 0, head: 0, over: 0, ped: 0, lamp: 0 };
    const set = (k, x, y, z) => { v.set(x, y, z); m4.compose(v, q, s1); M[k].setMatrixAt(n[k]++, m4); };
    // Signalgeber bei (x, y, z), Blick gegen (fx, fz): Gehäuse und Lampen
    const head = (k, x, y, z, fx, fz, L) => {
      q.setFromAxisAngle(this._y, Math.atan2(-fx, -fz)); set(k, x, y, z);
      L.forEach((c, j) => { if (n.lamp >= this.cap * 8) return; const i = n.lamp; set('lamp', x + fx * 0.065, y + ((L.length - 1) / 2 - j) * LY, z + fz * 0.065); M.lamp.instanceColor.setXYZ(i, c[0], c[1], c[2]); });
    };
    for (const it of this.items) {
      const st = signalState(it.sig, it.dx, it.dz, this.t), x = it.x - origin.x, y = it.y, z = it.z - origin.z, L = [st === 2 || st === 3 ? on[0] : off[0], st === 1 || st === 3 ? on[1] : off[1], st === 0 ? on[2] : off[2]];
      q.identity(); set(it.reach ? 'mast' : 'pole', x, y, z);
      if (it.reach) {
        q.setFromAxisAngle(this._y, Math.atan2(it.rz, -it.rx)); s1.x = it.reach + 0.35; set('arm', x, y + 5.86, z); s1.x = 1;
        head('over', x - it.rx * it.reach, y + 5.72, z - it.rz * it.reach, -it.dx, -it.dz, L);
      }
      head('head', x - it.dx * 0.16, y + 2.95, z - it.dz * 0.16, -it.dx, -it.dz, L);
      // Fußgänger queren diese Zufahrt, wenn sie Rot hat
      if (it.ped) { const walk = st === 2; head('ped', x + it.dx * 0.06 - it.rx * 0.16, y + 2.45, z + it.dz * 0.06 - it.rz * 0.16, -it.rx, -it.rz, [walk ? off[0] : on[0], walk ? on[2] : off[2]]); }
    }
    for (const k in M) { M[k].count = n[k]; M[k].instanceMatrix.needsUpdate = true; }
    M.lamp.instanceColor.needsUpdate = true;
  }
}
