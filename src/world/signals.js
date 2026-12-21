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

export class Signals {
  constructor(scene, world) {
    this.world = world;
    this.t = 0;
    this.cap = 600;
    const pole = new THREE.CylinderGeometry(0.07, 0.08, 3.4, 8); pole.translate(0, 1.7, 0);
    const box = new THREE.BoxGeometry(0.34, 1.0, 0.28); box.translate(0, 3.0, 0);
    const lamp = new THREE.SphereGeometry(0.1, 10, 8); lamp.scale(1, 1, 0.5);
    this.poleMesh = new THREE.InstancedMesh(pole, new THREE.MeshStandardMaterial({ color: 0x5a5d60, roughness: 0.6, metalness: 0.5 }), this.cap);
    this.boxMesh = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: 0x1a1b1c, roughness: 0.7 }), this.cap);
    this.lamps = [0, 1, 2].map(() => { const m = new THREE.InstancedMesh(lamp, hdrGlow(new THREE.MeshBasicMaterial({ toneMapped: false })), this.cap); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 3), 3); return m; });
    for (const m of [this.poleMesh, this.boxMesh, ...this.lamps]) { m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
    this.poleMesh.castShadow = true; this.boxMesh.castShadow = true;
    this.items = [];
    this.timer = 0;
    this.enabled = true;
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1); this._y = new THREE.Vector3(0, 1, 0);
  }

  state(node, dx, dz) { const s = nodeSignal(node); return s ? signalState(s, dx, dz, this.t) : -1; }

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
        const d = linkDir(l);
        if (l.e.len < 24 && innerEdge(l.e)) continue;   // Verbindungsstück innerhalb einer großen Kreuzung
        const back = Math.min(l.e.len * 0.45, (l.atStart ? l.e.stopA : l.e.stopB) || (l.e.width || 7) / 2 + 5);
        const side = lht ? -1 : 1;
        const rx = -d.z * side, rz = d.x * side;
        const off = (l.e.width || 7) / 2 + 1.0;
        const x = n.x - d.x * back + rx * off, z = n.z - d.z * back + rz * off;
        const y = n.y + 0.05;
        this.items.push({ x, y, z, dx: d.x, dz: d.z, sig });
        if (this.items.length >= this.cap) return;
      }
    }
  }

  update(dt, px, pz, origin, lht) {
    this.t += dt;
    this.timer -= dt;
    if (this.timer <= 0) { this.timer = 0.5; this._collect(px, pz, lht); }
    const on = [[1, 0.08, 0.05], [1, 0.62, 0.05], [0.15, 1, 0.35]], off = [[0.18, 0.04, 0.03], [0.18, 0.13, 0.03], [0.03, 0.16, 0.06]];
    const M = this._m, q = this._q, v = this._v;
    let k = 0;
    for (const it of this.items) {
      const st = signalState(it.sig, it.dx, it.dz, this.t);
      q.setFromAxisAngle(this._y, Math.atan2(it.dx, it.dz)); // Lampen zeigen zum ankommenden Verkehr
      v.set(it.x - origin.x, it.y, it.z - origin.z);
      M.compose(v, q, this._s);
      this.poleMesh.setMatrixAt(k, M); this.boxMesh.setMatrixAt(k, M);
      const lit = [st === 2 || st === 3, st === 1 || st === 3, st === 0];
      for (let j = 0; j < 3; j++) {
        const ly = 3.32 - j * 0.31;
        v.set(it.x - origin.x - it.dx * 0.15, it.y + ly, it.z - origin.z - it.dz * 0.15);
        M.compose(v, q, this._s);
        this.lamps[j].setMatrixAt(k, M);
        const c = lit[j] ? on[j] : off[j];
        this.lamps[j].instanceColor.setXYZ(k, c[0] * (lit[j] ? 3 : 1), c[1] * (lit[j] ? 3 : 1), c[2] * (lit[j] ? 3 : 1));
      }
      k++;
    }
    for (const m of [this.poleMesh, this.boxMesh, ...this.lamps]) { m.count = k; m.instanceMatrix.needsUpdate = true; }
    for (const m of this.lamps) m.instanceColor.needsUpdate = true;
  }
}
