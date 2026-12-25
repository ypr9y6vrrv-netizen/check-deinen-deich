// Kamera: Verfolger (nah/weit), Motorhaube, Stoßstange, Kino
import * as THREE from 'three';

export const CAM_MODES = [
  { id: 'chase', name: 'Verfolger' },
  { id: 'far', name: 'Verfolger weit' },
  { id: 'hood', name: 'Motorhaube' },
  { id: 'bumper', name: 'Stoßstange' },
  { id: 'cinema', name: 'Kino' },
];

const lerpAngle = (a, b, t) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * t; };

export class CameraRig {
  constructor(camera) {
    this.cam = camera;
    this.mode = 0;
    this.yaw = 0;
    this.pitchOff = 0; this.yawOff = 0;
    this.zoom = 1;
    this.baseFov = 62;
    this.pos = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.cine = null;
    this.shake = 0;
    this._v = new THREE.Vector3();
    this.first = true;
  }

  // Höhe, über der die Kamera bleiben muss: Boden oder Wasserspiegel
  _dry(world, x, z, h) { const w = world.waterAt ? world.waterAt(x, z, this._w || (this._w = {})) : null; return w ? Math.max(h, w.level) : h; }

  next() { this.mode = (this.mode + 1) % CAM_MODES.length; this.first = true; this.cine = null; return CAM_MODES[this.mode]; }
  set(i) { this.mode = i % CAM_MODES.length; this.first = true; this.cine = null; return CAM_MODES[this.mode]; }
  get name() { return CAM_MODES[this.mode].name; }
  // Name der aktuellen Ansicht – Modelle können eigene Kameras mitbringen (Formel 1: T-Cam, Nasenkamera)
  label(model) { const id = CAM_MODES[this.mode].id, c = model && model.cams && model.cams[id]; return (c && c.name) || CAM_MODES[this.mode].name; }
  snap() { this.first = true; }

  update(dt, car, model, world, origin, mouse, lookBack) {
    const id = CAM_MODES[this.mode].id;
    const spec = car.spec;
    const truck = !!spec.truck;
    const px = car.x - origin.x, pz = car.z - origin.z, py = car.y;
    const fx = Math.cos(car.theta), fz = -Math.sin(car.theta);
    const sp = car.speed;
    // Maus / rechter Stick: Umschauen
    if (mouse) {
      this.yawOff -= mouse.dx * 0.005; this.pitchOff = Math.max(-0.4, Math.min(0.9, this.pitchOff + mouse.dy * 0.004));
      if (mouse.wheel) this.zoom = Math.max(0.6, Math.min(2.5, this.zoom * (1 + mouse.wheel * 0.1)));
      if (!mouse.down && mouse.idle > 1500) { this.yawOff *= Math.exp(-dt * 2.5); this.pitchOff *= Math.exp(-dt * 2.5); }
    }
    const cam = this.cam;
    let fov = this.baseFov;
    const H = spec.dims.H, L = spec.dims.L;
    if (id === 'chase' || id === 'far') {
      // Kamera folgt der Bewegungsrichtung mit Verzögerung
      let heading = car.theta;
      if (sp > 3 && car.u > 0) {
        const vh = Math.atan2(-car.vz, car.vx);
        heading = lerpAngle(car.theta, vh, 0.35);
      }
      if (car.u < -1) heading = car.theta;
      if (this.first) this.yaw = heading;
      this.yaw = lerpAngle(this.yaw, heading, 1 - Math.exp(-dt * (truck ? 2.2 : 4.5)));
      const back = lookBack ? Math.PI : 0;
      const yaw = this.yaw + this.yawOff + back;
      const far = id === 'far';
      let dist, height;
      const inTunnel = !!(car.onRoad && car.onRoad.brunnel === 'tunnel');
      if (truck) {   // hinter dem ganzen Zug; im Tunnel dicht über das Dach des Aufliegers
        const T = (car.trailers || []).reduce((l, t) => l + t.len, 0); this.tun = this.first ? +inTunnel : (this.tun || 0) + (inTunnel - (this.tun || 0)) * (1 - Math.exp(-dt * 2));
        dist = far ? 22 + T * 0.85 : 23; height = far ? 9 + T * 0.32 : 8.4; dist += (13 - dist) * this.tun;
      }
      else { dist = (far ? 9.5 : 5.6) + L * 0.35; height = (far ? 3.6 : 1.85) + H * 0.35; }
      dist *= this.zoom; height *= Math.sqrt(this.zoom);
      height += Math.sin(this.pitchOff) * dist * 0.8;
      const cx = px - Math.cos(yaw) * dist, cz = pz + Math.sin(yaw) * dist;
      let cy = py + height;
      // nicht unter das Gelände / gegen Tunneldecke
      const g = world.groundAt(cx + origin.x, cz + origin.z, py + 2, this._g || (this._g = {}));
      if (g.known) {
        if (inTunnel) cy = Math.min(cy, py + (truck ? 4.35 : 3.2));
        else cy = Math.max(cy, this._dry(world, cx + origin.x, cz + origin.z, g.h) + 0.8);
      }
      const t = this.first ? 1 : 1 - Math.exp(-dt * 12);
      this.pos.lerp(this._v.set(cx, cy, cz), t);
      if (this.first) this.pos.set(cx, cy, cz);
      this.look.set(px + Math.cos(yaw) * (truck ? 8 : 3), py + (truck ? 3 : H * 0.75), pz - Math.sin(yaw) * (truck ? 8 : 3));
      cam.position.copy(this.pos);
      cam.lookAt(this.look);
      fov = this.baseFov + Math.min(16, sp * 0.13);
    } else if (id === 'hood' || id === 'bumper') {
      const o = model.group;
      const zF = model.zF;
      const C = model.cams && model.cams[id];
      const local = C ? new THREE.Vector3(C.pos[0], C.pos[1], C.pos[2]) : id === 'hood'
        ? new THREE.Vector3(0, truck ? 2.9 : H * 0.92, truck ? zF + 1.6 : zF * 0.35)
        : new THREE.Vector3(0, truck ? 1.3 : 0.42, zF - 0.1);
      o.updateMatrixWorld();
      const p = local.applyMatrix4(o.matrixWorld);
      cam.position.copy(p);
      const yaw = car.theta + this.yawOff + (lookBack ? Math.PI : 0);
      const dir = new THREE.Vector3(Math.cos(yaw), Math.sin(-car.pitch * 0.8 + this.pitchOff * -0.5), -Math.sin(yaw));
      cam.lookAt(p.x + dir.x * 10, p.y + dir.y * 10, p.z + dir.z * 10);
      cam.rotateZ(-car.roll * 0.6 + car.dynRoll * 0.5);
      fov = this.baseFov + 6 + Math.min(18, sp * 0.15);
      this.first = false;
    } else {
      // Kino: Kamera steht am Straßenrand und schaut dem Auto nach
      if (!this.cine || Math.hypot(this.cine.x - px, this.cine.z - pz) > 140 + sp * 1.2 || this.first) {
        const ahead = 60 + sp * 2.2;
        const side = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 8);
        const cx = px + fx * ahead - fz * side, cz = pz + fz * ahead + fx * side;
        const g = world.groundAt(cx + origin.x, cz + origin.z, py + 5, {});
        this.cine = { x: cx, z: cz, y: (g.known ? this._dry(world, cx + origin.x, cz + origin.z, g.h) : py) + 1.6 + Math.random() * 3 };
      }
      cam.position.set(this.cine.x, this.cine.y, this.cine.z);
      cam.lookAt(px, py + 0.8, pz);
      const d = Math.hypot(this.cine.x - px, this.cine.z - pz);
      fov = Math.max(14, Math.min(60, 2 * Math.atan(9 / Math.max(1, d)) * 180 / Math.PI * 1.4));
    }
    // Erschütterung bei hoher Geschwindigkeit / Aufprall
    this.shake = Math.max(this.shake * Math.exp(-dt * 6), car.crash * 0.02);
    const sh = this.shake + (sp > 60 ? (sp - 60) * 0.00012 : 0);
    if (sh > 0) { cam.position.x += (Math.random() - 0.5) * sh; cam.position.y += (Math.random() - 0.5) * sh; }
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
    this.first = false;
  }
}
