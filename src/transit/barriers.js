// Bahnübergänge: bewegte Schrankenbäume (rot-weiß) und Lichtzeichen. Die Masten, Kreuze und Lampengehäuse baut der Worker.
import * as THREE from 'three';
import { hdrGlow } from '../env/glow.js';

const CAP = 48, SEG = 16, STEP = 0.55, UP = 1.48;     // Bäume in Sichtweite, Teilstücke je Baum, Länge eines Teilstücks, Winkel offen
export class Barriers {
  constructor(group) {
    this.gates = [];
    const g = new THREE.BoxGeometry(0.09, 0.13, 1).translate(0, 0, 0.5); this.arm = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.1 }), CAP * SEG);
    const red = new THREE.Color('#c4161c'), white = new THREE.Color('#eeeeea'); for (let i = 0; i < CAP * SEG; i++) this.arm.setColorAt(i, i % SEG % 2 ? white : red);
    this.weight = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.34, 0.75).translate(0, 0, -0.62), new THREE.MeshStandardMaterial({ color: '#3a3d41', roughness: 0.7 }), CAP);
    this.lamp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.105, 10, 7).scale(1, 1, 0.5), hdrGlow(new THREE.MeshBasicMaterial({ toneMapped: false })), CAP);
    this.red = new THREE.Color(1.0, 0.07, 0.05); this.yellow = new THREE.Color(1.0, 0.62, 0.05);
    for (const m of [this.arm, this.weight, this.lamp]) { m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(m); } this.arm.castShadow = true;
    for (let i = 0; i < CAP; i++) this.lamp.setColorAt(i, this.red);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1);
  }
  // Kachel: 14 Werte je Schranke (siehe worker/tracks.js), Übergänge der Kachel für den Schließzustand
  add(tile, arr, crossings) {
    for (let i = 0; i + 13 < arr.length; i += 14) {
      const cx = arr[i + 6] + tile.ox, cz = arr[i + 7] + tile.oz, by = crossings.filter(c => Math.hypot(c.x - cx, c.z - cz) < 20); if (!by.length) continue;
      this.gates.push({ tile, x: arr[i] + tile.ox, y: arr[i + 1], z: arr[i + 2] + tile.oz, rot: Math.atan2(arr[i + 3], arr[i + 4]), len: arr[i + 5], main: arr[i + 8] > 0, lx: arr[i + 9] + tile.ox, ly: arr[i + 10], lz: arr[i + 11] + tile.oz, lr: Math.atan2(arr[i + 12], arr[i + 13]), by, a: UP, t: 0 });
    }
  }
  remove(tile) { this.gates = this.gates.filter(g => g.tile !== tile); }
  move(a, b) { for (const g of this.gates) if (g.tile === a) g.tile = b; }
  hide() { this.arm.count = this.weight.count = this.lamp.count = 0; }
  // Lichtzeichen: 3 s gelb, dann rot; der Baum senkt sich 3 s nach Rot und braucht etwa 6 s
  render(dt, P, origin, r = 420) {
    let na = 0, nl = 0; const m = this._m, q = this._q, e = this._e, p = this._p, s = this._s;
    for (const g of this.gates) {
      const shut = g.by.some(c => c.shut); g.t = shut ? g.t + dt : 0; const goal = shut && g.t > (g.main ? 5 : 0.5) ? 0.02 : UP; if (g.a !== goal) g.a = goal < g.a ? Math.max(goal, g.a - dt * 0.26) : Math.min(goal, g.a + dt * 0.3);
      if (Math.abs(g.x - P.x) > r || Math.abs(g.z - P.z) > r || na >= CAP || nl >= CAP) continue;
      if (g.len > 0) {
        e.set(-g.a, g.rot, 0); q.setFromEuler(e); const n = Math.min(SEG, Math.max(3, Math.round(g.len / STEP))), l = g.len / n, dx = Math.sin(g.rot) * Math.cos(g.a), dz = Math.cos(g.rot) * Math.cos(g.a), dy = Math.sin(g.a);
        for (let i = 0; i < SEG; i++) { if (i < n) { s.set(1 - i / n * 0.35, 1 - i / n * 0.35, l); p.set(g.x - origin.x + dx * l * i, g.y + 1.0 + dy * l * i, g.z - origin.z + dz * l * i); } else s.set(0, 0, 0); m.compose(p, q, s); this.arm.setMatrixAt(na * SEG + i, m); }
        s.set(1, 1, 1); p.set(g.x - origin.x, g.y + 1.0, g.z - origin.z); m.compose(p, q, s); this.weight.setMatrixAt(na, m); na++;
      }
      if (g.main && shut) { const yel = g.t < 3; e.set(0, g.lr, 0); q.setFromEuler(e); s.set(1, 1, 1); p.set(g.lx - origin.x, g.ly + (yel ? -0.14 : 0.14), g.lz - origin.z); m.compose(p, q, s); this.lamp.setMatrixAt(nl, m); this.lamp.setColorAt(nl++, yel ? this.yellow : this.red); }
    }
    this.arm.count = na * SEG; this.weight.count = na; this.lamp.count = nl; for (const x of [this.arm, this.weight, this.lamp]) if (x.count) x.instanceMatrix.needsUpdate = true; if (nl) this.lamp.instanceColor.needsUpdate = true;
  }
}
