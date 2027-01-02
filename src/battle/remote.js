// Autos der Mitspieler: Modell in Wunschfarbe, weiche Bewegung (Wiedergabe mit kleinem Puffer, Interpolation
// zwischen den empfangenen Zuständen, kurze Vorausschätzung), Namensschild, Lichter, Räder, Kollisionen
import { ZAHL } from '../ui/icons.js';
import * as THREE from 'three';
import { buildCar } from '../vehicles/models.js';
import { carById } from '../vehicles/specs.js';
import { cleanColor, cleanText } from './protocol.js';

const WHITE = new THREE.Color('#ffffff');
const DELAY = 150;        // ms Wiedergabeverzögerung gegen Netzschwankungen
const STALE = 4000;       // ms ohne Daten → ausblenden
const lerpAng = (a, b, t) => { let d = b - a; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; return a + d * t; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Zustand des eigenen Autos für die Presence: [mx, my, y, theta, v, lenkung, flags, zeit, pitch, roll]
export function packState(app) {
  const c = app.car, s = app.world.s;
  const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
  const braking = c.brake > 0.05 && Math.abs(c.u) > 0.3;
  // Formel 1 (optional): Bit 4 = ERS lädt (Rücklicht blinkt), Bit 8 = Überholmodus; st[10] = Flügelstellung 0–100
  const f1 = c.ers ? (c.harvesting ? 4 : 0) | (c.overtake ? 8 : 0) : 0;
  const ae = c.ers ? Math.round((c.aeroOpen || 0) * 100) : 0;
  return [r2(c.x / s), r2(c.z / s), r2(c.y), r3(c.theta), r1(c.u), r2(c.delta), (braking ? 1 : 0) | (app.lightsOn ? 2 : 0) | f1, Math.round(performance.now()), r3(c.pitch - c.dynPitch), r3(c.roll + c.dynRoll), ae];
}

function nameTag(name, color) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 112;
  const g = cv.getContext('2d');
  g.font = `700 56px ${ZAHL}`;
  const w = Math.min(496, g.measureText(name).width + 70);
  const x0 = (512 - w) / 2;
  g.fillStyle = 'rgba(12,16,22,0.78)';
  g.beginPath(); g.roundRect(x0, 14, w, 84, 18); g.fill();
  g.fillStyle = color; g.beginPath(); g.roundRect(x0, 14, 22, 84, [18, 0, 0, 18]); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(name, 256 + 11, 58, w - 40);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true, fog: false });
  const sp = new THREE.Sprite(mat);
  sp.renderOrder = 990;
  sp.scale.set(4.6, 1, 1);
  return sp;
}

export class RemoteCars {
  constructor(app) {
    this.app = app;
    this.cars = new Map();   // Spieler-u → Eintrag
  }

  // Liste der anzuzeigenden Mitspieler: [{ u, n, c, car, s }]
  sync(list) {
    const now = performance.now();
    const seen = new Set();
    for (const q of list) {
      if (!q.u || !Array.isArray(q.s) || q.s.length < 8) continue;
      seen.add(q.u);
      let e = this.cars.get(q.u);
      const carId = carById(q.car).truck ? 'chiron-ss' : carById(q.car).id;
      const color = cleanColor(q.c), name = cleanText(q.n, 16) || 'Spieler';
      if (e && (e.carId !== carId || e.color !== color || e.name !== name)) { this._drop(e); e = null; }
      if (!e) e = this._make(q.u, carId, color, name);
      const s = q.s;
      const st = s.map(Number);
      if (!st.slice(0, 8).every(isFinite)) continue;
      if (st[7] !== e.lastT) {
        e.lastT = st[7];
        const off = now - st[7];
        e.offs.push(off); if (e.offs.length > 40) e.offs.shift();
        e.offset = Math.min(...e.offs);
        e.samples.push({ t: st[7], mx: st[0], my: st[1], y: st[2], th: st[3], v: st[4], st: st[5], fl: st[6] | 0, pi: st[8] || 0, ro: st[9] || 0, ae: st[10] || 0 });
        if (e.samples.length > 30) e.samples.shift();
        e.recv = now;
      }
    }
    for (const [u, e] of this.cars) if (!seen.has(u)) this._drop(e);
  }

  _make(u, carId, color, name) {
    const spec = carById(carId);
    const M = buildCar({ ...spec, look: { ...spec.look, color } }, null);
    // Eigene Scheinwerfer-Lichtquellen weglassen (jede weitere Lichtquelle kostet in jedem Material Leistung)
    if (M.lights && M.lights.spot) { M.group.remove(M.lights.spot); M.group.remove(M.lights.spot.target); M.lights.spot.dispose(); }
    M.group.visible = false;
    this.app.scene.add(M.group);
    const tag = nameTag(name, color);
    tag.visible = false;
    this.app.scene.add(tag);
    const e = { u, carId, spec, color, name, M, tag, samples: [], offs: [], offset: 0, lastT: null, recv: 0, wheelRot: 0, pose: null };
    this.cars.set(u, e);
    return e;
  }

  _drop(e) {
    this.app.scene.remove(e.M.group); this.app.scene.remove(e.tag);
    e.M.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    e.tag.material.map.dispose(); e.tag.material.dispose();
    this.cars.delete(e.u);
  }

  clear() { for (const e of [...this.cars.values()]) this._drop(e); }

  // Position zur Wiedergabezeit bestimmen und Modelle setzen
  update(dt) {
    const app = this.app, W = app.world, now = performance.now();
    const s = W.s, O = W.origin, cam = app.camera.position;
    for (const e of this.cars.values()) {
      const S = e.samples;
      const vis = S.length && now - e.recv < STALE && s;
      e.M.group.visible = !!vis; e.tag.visible = !!vis;
      if (!vis) { e.pose = null; continue; }
      const tp = now - e.offset - DELAY;   // Wiedergabezeit in der Uhr des Senders
      let a = S[0], b = S[S.length - 1], t = 0;
      if (tp <= a.t) { b = a; }
      else if (tp >= b.t) { a = b; }
      else for (let i = 0; i < S.length - 1; i++) if (S[i].t <= tp && S[i + 1].t >= tp) { a = S[i]; b = S[i + 1]; t = (tp - a.t) / Math.max(1, b.t - a.t); break; }
      let mx = a.mx + (b.mx - a.mx) * t, my = a.my + (b.my - a.my) * t, y = a.y + (b.y - a.y) * t;
      const th = lerpAng(a.th, b.th, t), v = a.v + (b.v - a.v) * t;
      // Kurz vorausschätzen, wenn neue Daten ausbleiben (höchstens 0,5 s)
      if (a === b && tp > b.t) {
        const ex = Math.min(0.5, (tp - b.t) / 1000);
        mx += Math.cos(th) * v * ex / s; my += -Math.sin(th) * v * ex / s;
      }
      const x = mx * s, z = my * s;
      e.pose = { x, z, y, th, v, hx: Math.cos(th), hz: -Math.sin(th) };
      const g = e.M.group;
      g.position.set(x - O.x, y, z - O.z);
      g.rotation.set(a.pi + (b.pi - a.pi) * t, th - Math.PI / 2, -(a.ro + (b.ro - a.ro) * t), 'YXZ');
      e.wheelRot += v * dt / (e.spec.tire.r || 0.35);
      const steer = a.st + (b.st - a.st) * t;
      for (const w of e.M.wheels) { if (w.front) w.pivot.rotation.y = steer; w.spin.rotation.x = -e.wheelRot; }
      const fl = b.fl;
      if (e.M.formula) {
        // Formel 1: Flügel wie beim Fahrer, Rücklicht blinkt beim Laden, leuchtet bei Regen/Nacht, Überholmodus heller
        const ae = a.ae + (b.ae - a.ae) * t;
        if (e.M.setAero) e.M.setAero(ae / 100);
        const blink = (now % 250) < 125;
        if (e.M.tailMat) e.M.tailMat.emissiveIntensity = fl & 4 ? (blink ? 7 : 0.12) : fl & 8 ? 5 : fl & 2 ? 3.5 : 0.12;
      } else {
        if (e.M.tailMat) e.M.tailMat.emissiveIntensity = fl & 1 ? 7 : fl & 2 ? 1.8 : 0.4;
        if (e.M.headMat) e.M.headMat.emissiveIntensity = fl & 2 ? 5 : 0.8;
      }
      if (e.M.syncGlow) e.M.syncGlow(app._darkF ?? 0);
      if (e.M.setWheelBlur) e.M.setWheelBlur(clamp((Math.abs(v) / (e.spec.tire.r || 0.35) - 18) / 34, 0, 1));
      // Namensschild über dem Dach, mit der Entfernung wachsend (bleibt lesbar)
      const dist = Math.hypot(g.position.x - cam.x, g.position.y - cam.y, g.position.z - cam.z);
      // tagOf (Versteckspiel): undefined = normal, null = kein Schild, sonst { c, far }: gefärbt, bei far über jede Entfernung
      const q = this.tagOf ? this.tagOf(e.u) : undefined, far = q && q.far, k = clamp(dist / 22, 0.75, far ? 400 : 10);
      e.tag.position.set(g.position.x, y + e.spec.dims.H + 0.8 + k * 0.4, g.position.z);
      e.tag.scale.set(4.6 * k * 0.55, k * 0.55, 1);
      if (far) { const n = Math.min(1, app.camera.far * 0.6 / dist); e.tag.position.sub(cam).multiplyScalar(n).add(cam); e.tag.scale.multiplyScalar(n); }   // auf der Sichtlinie vor die Sichtgrenze holen
      e.tag.visible = q !== null && (far || dist < 1500);
      if (e.tagC !== (q ? q.c : '')) { e.tagC = q ? q.c : ''; e.tag.material.color.set(q ? q.c : '#ffffff').lerp(WHITE, q ? 0.3 : 0); }
    }
  }

  // Eigenes Auto aus den anderen herausschieben (jede Seite rechnet für ihr eigenes Auto)
  collide(car) {
    const hits = [];
    const P = { x: car.x, z: car.z, hx: car.fx, hz: car.fz, len: car.spec.dims.L, w: car.spec.dims.W };
    const pr = P.w * 0.5, poffs = [-P.len / 2 + pr, 0, P.len / 2 - pr];
    for (const e of this.cars.values()) {
      const q = e.pose;
      if (!q || Math.abs(q.x - P.x) > 12 || Math.abs(q.z - P.z) > 12 || Math.abs(q.y - car.y) > 3) continue;
      const cr = e.spec.dims.W * 0.5, L = e.spec.dims.L;
      let best = null;
      for (const o of [-L / 2 + cr, 0, L / 2 - cr]) {
        const cx = q.x + q.hx * o, cz = q.z + q.hz * o;
        for (const po of poffs) {
          const dx = P.x + P.hx * po - cx, dz = P.z + P.hz * po - cz;
          const d = Math.hypot(dx, dz), pen = cr + pr - d;
          if (pen > 0 && (!best || pen > best.pen)) best = { pen, nx: d > 1e-4 ? dx / d : 1, nz: d > 1e-4 ? dz / d : 0 };
        }
      }
      if (!best) continue;
      const m1 = car.m || 1600, m2 = e.spec.mass || 1600;
      car.x += best.nx * best.pen * 0.6; car.z += best.nz * best.pen * 0.6;
      const rvx = q.hx * q.v, rvz = q.hz * q.v;
      const vn = (car.vx - rvx) * best.nx + (car.vz - rvz) * best.nz;
      if (vn < 0) {
        const j = -(1 + 0.3) * vn / (1 / m1 + 1 / m2);
        car._setWorldVel(car.vx + best.nx * j / m1, car.vz + best.nz * j / m1);
        car.yawRate += (Math.random() - 0.5) * Math.min(2, -vn * 0.08);
        hits.push({ v: -vn, who: e.name });
      }
    }
    return hits;
  }

  // Für die Minikarte
  markers() {
    const out = [];
    for (const [u, e] of this.cars) if (e.pose && e.M.group.visible) out.push({ u, x: e.pose.x, z: e.pose.z, th: e.pose.th, c: e.color, n: e.name });
    return out;
  }
}
