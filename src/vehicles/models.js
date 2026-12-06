// Prozedurale 3D-Modelle: Hypercars (Loft-Karosserie), Lkw, Anhänger und Verkehrsfahrzeuge
import * as THREE from 'three';
import { mergeGeos } from '../world/assets.js';

// Glatte Interpolation durch Stützpunkte [[t, v], ...]
function prof(points) {
  return (t) => {
    if (t <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++) {
      if (t <= points[i][0]) {
        const a = points[i - 1], b = points[i];
        const x = (t - a[0]) / (b[0] - a[0]);
        const s = x * x * (3 - 2 * x);
        return a[1] + (b[1] - a[1]) * s;
      }
    }
    return points[points.length - 1][1];
  };
}

// Loft: Querschnitte entlang z; je Querschnitt Superellipse (oben/unten eigener Exponent)
function loft({ z0, z1, n = 44, m = 20, top, bottom, width, nTop = 2.6, nBot = 4, xOff = () => 0, color = [1, 1, 1], capStart = true, capEnd = true, cut = null }) {
  const pos = [], col = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const z = z0 + (z1 - z0) * t;
    const yt = top(t), yb = bottom(t), w = Math.max(0.001, width(t));
    const mid = (yt + yb) / 2, hh = Math.max(0.001, (yt - yb) / 2);
    for (let j = 0; j < m; j++) {
      const phi = j / m * Math.PI * 2 - Math.PI / 2; // unten Mitte beginnend
      const c = Math.cos(phi), s = Math.sin(phi);
      const ex = s > 0 ? 2 / nTop : 2 / nBot;
      const x = w * Math.sign(c) * Math.pow(Math.abs(c), ex) + xOff(t);
      let y = mid + hh * Math.sign(s) * Math.pow(Math.abs(s), s > 0 ? 2 / nTop : 2 / nBot);
      if (cut) y = Math.max(y, cut(t));
      pos.push(x, y, z); col.push(...color);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = i * m + j, b = i * m + (j + 1) % m, c = (i + 1) * m + j, d = (i + 1) * m + (j + 1) % m;
    idx.push(a, c, b, b, c, d);
  }
  const addCap = (ring, rev) => {
    const ci = pos.length / 3;
    let cx = 0, cy = 0, cz = 0;
    for (let j = 0; j < m; j++) { cx += pos[(ring + j) * 3]; cy += pos[(ring + j) * 3 + 1]; cz += pos[(ring + j) * 3 + 2]; }
    pos.push(cx / m, cy / m, cz / m); col.push(...color);
    for (let j = 0; j < m; j++) { const a = ring + j, b = ring + (j + 1) % m; if (rev) idx.push(ci, b, a); else idx.push(ci, a, b); }
  };
  if (capStart) addCap(0, false);
  if (capEnd) addCap(n * m, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Orientierung prüfen: Normale der Seitenfläche soll nach außen zeigen
  const nrm = g.attributes.normal;
  const k = Math.floor(n / 2) * m + Math.floor(m / 4) * 0; // Punkt unten-mitte -> Normale nach unten (y<0)
  if (nrm.getY(k) > 0) {
    const ia = g.index.array; for (let q = 0; q < ia.length; q += 3) { const t = ia[q + 1]; ia[q + 1] = ia[q + 2]; ia[q + 2] = t; }
    g.computeVertexNormals();
  }
  return g;
}

function box(w, h, d, x, y, z, color, rx = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  g.translate(x, y, z);
  return paint(g, color);
}
function rb(w, h, d, x, y, z, color, rot = {}) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rot.rx) g.rotateX(rot.rx);
  if (rot.rz) g.rotateZ(rot.rz);
  if (rot.ry) g.rotateY(rot.ry);
  g.translate(x, y, z);
  return paint(g, color);
}
function cyl(r, len, x, y, z) {
  const g = new THREE.CylinderGeometry(r, r, len, 14, 1, true); g.rotateX(Math.PI / 2); g.translate(x, y, z);
  return paint(g, '#ccc');
}
function paint(g, color) {
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (g.index === null) { const ix = []; for (let i = 0; i < n; i++) ix.push(i); g.setIndex(ix); }
  return g;
}

// ---------- Räder
function wheelGeos(r, width, rimColor = '#b9bcc2', spokes = 5) {
  const tire = new THREE.CylinderGeometry(r, r, width, 28, 1); tire.rotateZ(Math.PI / 2);
  paint(tire, '#141414');
  const sidewall = new THREE.TorusGeometry(r * 0.83, r * 0.13, 6, 28); sidewall.rotateY(Math.PI / 2); sidewall.translate(width * 0.46, 0, 0);
  paint(sidewall, '#1d1d1d');
  const rim = new THREE.CylinderGeometry(r * 0.68, r * 0.68, width * 0.9, 24, 1, true); rim.rotateZ(Math.PI / 2);
  paint(rim, '#2a2a2c');
  const disc = new THREE.CircleGeometry(r * 0.7, 24); disc.rotateY(Math.PI / 2); disc.translate(width * 0.47, 0, 0);
  paint(disc, '#222');
  const parts = [tire, sidewall, rim, disc];
  for (let i = 0; i < spokes; i++) {
    const sp = new THREE.BoxGeometry(0.05, r * 1.28, r * 0.16);
    sp.translate(width * 0.49, 0, 0); sp.rotateX(i / spokes * Math.PI * 2);
    parts.push(paint(sp, rimColor));
  }
  const hub = new THREE.CylinderGeometry(r * 0.16, r * 0.16, 0.06, 12); hub.rotateZ(Math.PI / 2); hub.translate(width * 0.5, 0, 0);
  parts.push(paint(hub, rimColor));
  const brake = new THREE.CylinderGeometry(r * 0.6, r * 0.6, 0.03, 24); brake.rotateZ(Math.PI / 2); brake.translate(width * 0.3, 0, 0);
  parts.push(paint(brake, '#5a5c60'));
  const lip = new THREE.TorusGeometry(r * 0.69, 0.012, 4, 32); lip.rotateY(Math.PI / 2); lip.translate(width * 0.5, 0, 0);
  parts.push(paint(lip, rimColor));
  const caliper = new THREE.BoxGeometry(0.06, r * 0.45, r * 0.35); caliper.translate(width * 0.36, r * 0.32, 0);
  return { wheel: mergeGeos(parts), caliper: paint(caliper, '#c21d1d') };
}

const MAT_CACHE = {};
function mats(envMap) {
  if (MAT_CACHE.glass) return MAT_CACHE;
  MAT_CACHE.glass = new THREE.MeshPhysicalMaterial({ color: 0x0b0f14, metalness: 0.1, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.4 });
  MAT_CACHE.dark = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.6, metalness: 0.2 });
  MAT_CACHE.wheel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.6 });
  MAT_CACHE.chrome = new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.12, metalness: 1 });
  MAT_CACHE.vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 });
  void envMap;
  return MAT_CACHE;
}

function lightMat(color, intensity = 1) {
  return new THREE.MeshStandardMaterial({ color: 0x111111, emissive: new THREE.Color(color), emissiveIntensity: intensity, roughness: 0.3 });
}

// Stilvarianten
const STYLES = {
  default: { nose: 0.36, hood: 0.52, cowl: 0.6, deck: 0.7, tail: 0.6, ws: 0.30, roofA: 0.42, roofB: 0.58, rear: 0.76, roofH: 1.0, cabW: 0.72, waist: 0.93, haunch: 1.0, nTop: 2.6 },
  bugatti: { nose: 0.42, hood: 0.56, cowl: 0.62, deck: 0.72, tail: 0.66, ws: 0.32, roofA: 0.44, roofB: 0.57, rear: 0.74, cabW: 0.7, waist: 0.9, haunch: 1.0, nTop: 2.4 },
  veyron: { nose: 0.45, hood: 0.58, cowl: 0.64, deck: 0.73, tail: 0.68, ws: 0.31, roofA: 0.43, roofB: 0.56, rear: 0.72, cabW: 0.72, waist: 0.95, haunch: 0.99, nTop: 2.2 },
  koenigsegg: { nose: 0.34, hood: 0.5, cowl: 0.6, deck: 0.66, tail: 0.52, ws: 0.28, roofA: 0.40, roofB: 0.56, rear: 0.78, cabW: 0.68, waist: 0.92, haunch: 1.0 },
  rimac: { nose: 0.36, hood: 0.5, cowl: 0.6, deck: 0.66, tail: 0.6, ws: 0.3, roofA: 0.43, roofB: 0.58, rear: 0.8, cabW: 0.72, waist: 0.95, haunch: 1.0 },
  wedge: { nose: 0.3, hood: 0.48, cowl: 0.58, deck: 0.7, tail: 0.66, ws: 0.31, roofA: 0.42, roofB: 0.55, rear: 0.74, cabW: 0.7, waist: 0.9, haunch: 1.0, nTop: 3.2 },
  longtail: { nose: 0.32, hood: 0.45, cowl: 0.56, deck: 0.62, tail: 0.5, ws: 0.28, roofA: 0.4, roofB: 0.54, rear: 0.82, cabW: 0.66, waist: 0.9, haunch: 0.98 },
  lmp: { nose: 0.3, hood: 0.36, cowl: 0.4, deck: 0.62, tail: 0.6, ws: 0.27, roofA: 0.38, roofB: 0.52, rear: 0.78, roofH: 1.0, cabW: 0.52, waist: 0.82, haunch: 1.0, nTop: 2.2 },
  amg: { nose: 0.38, hood: 0.5, cowl: 0.58, deck: 0.7, tail: 0.66, ws: 0.3, roofA: 0.42, roofB: 0.58, rear: 0.76, cabW: 0.66, waist: 0.88, haunch: 1.0 },
  mclaren: { nose: 0.36, hood: 0.52, cowl: 0.6, deck: 0.68, tail: 0.62, ws: 0.3, roofA: 0.42, roofB: 0.58, rear: 0.77, cabW: 0.68, waist: 0.9, haunch: 1.0 },
  ferrari: { nose: 0.32, hood: 0.48, cowl: 0.58, deck: 0.7, tail: 0.64, ws: 0.31, roofA: 0.44, roofB: 0.58, rear: 0.76, cabW: 0.7, waist: 0.9, haunch: 1.0, nTop: 2.3 },
  porsche: { nose: 0.38, hood: 0.52, cowl: 0.6, deck: 0.72, tail: 0.66, ws: 0.32, roofA: 0.45, roofB: 0.56, rear: 0.74, roofH: 0.94, cabW: 0.7, waist: 0.92, haunch: 1.0 },
  pagani: { nose: 0.36, hood: 0.5, cowl: 0.6, deck: 0.7, tail: 0.64, ws: 0.31, roofA: 0.43, roofB: 0.58, rear: 0.76, cabW: 0.66, waist: 0.88, haunch: 1.0, nTop: 2.2 },
  lambo: { nose: 0.3, hood: 0.46, cowl: 0.56, deck: 0.7, tail: 0.68, ws: 0.28, roofA: 0.4, roofB: 0.56, rear: 0.8, cabW: 0.7, waist: 0.94, haunch: 1.0, nTop: 3.6 },
};

export function buildCar(spec, envMap) {
  if (spec.truck) return buildTruck(spec, envMap);
  const M = mats(envMap);
  const st = { ...STYLES.default, ...(STYLES[spec.look.style] || {}) };
  const { L, W, H } = spec.dims;
  const wb = spec.wheelbase;
  const a = wb * (1 - spec.wf), b = wb * spec.wf;
  const ohF = (L - wb) * 0.44, ohR = (L - wb) * 0.56;
  const zF = -(a + ohF), zR = b + ohR;
  const zAt = (t) => zF + (zR - zF) * t;
  const tAt = (z) => (z - zF) / (zR - zF);
  const r = spec.tire.r;
  const clear = 0.1;
  const hw = W / 2;
  const group = new THREE.Group();
  group.name = spec.name;
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(spec.look.color), metalness: 0.55, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.2 });
  const accentMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(spec.look.accent), metalness: 0.4, roughness: 0.35, clearcoat: 0.6 });
  const tF = tAt(-a), tR = tAt(b);
  const top = prof([[0, H * st.nose], [0.07, H * (st.nose + 0.08)], [tF, H * st.hood], [st.ws, H * st.cowl], [st.rear, H * st.deck], [0.93, H * st.deck * 0.98], [1, H * st.tail]]);
  const bottom = prof([[0, clear + 0.08], [0.08, clear], [0.92, clear], [1, clear + 0.12]]);
  const width = prof([[0, hw * 0.78], [0.08, hw * 0.95], [tF, hw * 0.99], [(tF + tR) / 2, hw * st.waist], [tR, hw * st.haunch], [0.95, hw * 0.96], [1, hw * 0.86]]);
  const body = loft({ z0: zF, z1: zR, top, bottom, width, nTop: st.nTop, nBot: 5 });
  const bodyMesh = new THREE.Mesh(body, bodyMat);
  bodyMesh.castShadow = true; bodyMesh.receiveShadow = true;
  group.add(bodyMesh);
  // Kabine (Glas)
  const roofH = H * st.roofH;
  const cTop = prof([[st.ws, H * st.cowl - 0.02], [st.roofA, roofH], [st.roofB, roofH * 0.99], [st.rear, H * st.deck + 0.01]]);
  const cBot = (t) => top(t) - 0.12;
  const cW = prof([[st.ws, hw * st.cabW * 0.98], [st.roofA, hw * st.cabW * 0.82], [st.roofB, hw * st.cabW * 0.8], [st.rear, hw * st.cabW * 0.7]]);
  const cabin = loft({ z0: zAt(st.ws), z1: zAt(st.rear), n: 24, m: 18, top: (t) => cTop(st.ws + (st.rear - st.ws) * t), bottom: (t) => cBot(st.ws + (st.rear - st.ws) * t), width: (t) => cW(st.ws + (st.rear - st.ws) * t), nTop: 2.2, nBot: 6 });
  const cabMesh = new THREE.Mesh(cabin, M.glass); cabMesh.castShadow = true; group.add(cabMesh);
  // Dachfläche in Wagenfarbe
  const rA = st.roofA - 0.02, rB = st.roofB + 0.03;
  const roof = loft({ z0: zAt(rA), z1: zAt(rB), n: 10, m: 14, top: (t) => cTop(rA + (rB - rA) * t) + 0.012, bottom: (t) => cTop(rA + (rB - rA) * t) - 0.05, width: (t) => cW(rA + (rB - rA) * t) * 0.78, nTop: 2.2, nBot: 2.2 });
  const roofMesh = new THREE.Mesh(roof, bodyMat); roofMesh.castShadow = true; group.add(roofMesh);
  // Seitenschweller / Diffusor / Splitter (dunkel)
  const dark = mergeGeos([
    box(W * 0.96, 0.06, 0.5, 0, clear + 0.02, zF + 0.3, '#111'),
    box(W * 0.9, 0.12, 0.45, 0, clear + 0.1, zR - 0.25, '#111'),
    box(0.06, 0.1, wb * 0.75, hw * 0.97, clear + 0.06, (b - a) / 2, '#111'),
    box(0.06, 0.1, wb * 0.75, -hw * 0.97, clear + 0.06, (b - a) / 2, '#111'),
    box(W * 0.5, 0.12, 0.08, 0, H * 0.26, zF + 0.04, '#0a0a0a'),
  ]);
  group.add(new THREE.Mesh(dark, M.vc));
  // Radhäuser (dunkle Innenflächen)
  for (const [z, s] of [[-a, 1], [-a, -1], [b, 1], [b, -1]]) {
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.12, 0.36, 18, 1, false, 0, Math.PI), M.dark);
    arch.rotation.z = Math.PI / 2; arch.rotation.x = 0;
    arch.position.set(s * (hw - 0.2), r, z);
    group.add(arch);
  }
  // Scheinwerfer, Rückleuchten und modelltypische Details
  const head = lightMat('#ffffff', 2.5), tail = lightMat('#ff1010', 1.2);
  const H_ = [], T_ = [], D_ = [], C_ = [];
  const yF = top(0.05) - 0.07, yT = top(0.985) - 0.06, zFl = zF + 0.2, zRl = zR - 0.03;
  const both = (fn) => { fn(1); fn(-1); };
  const id = spec.id;
  if (id === 'chiron-ss' || id === 'tourbillon') {
    // Vier LED-Linsen je Seite, Hufeisen, durchgehendes Leuchtband hinten (Chiron) / Rundlichter (Tourbillon)
    both(sd => { for (let k = 0; k < 4; k++) H_.push(rb(0.07, 0.05, 0.08, sd * (hw * 0.5 + k * 0.085), yF - k * 0.012, zFl + k * 0.035, '#fff')); });
    if (id === 'chiron-ss') T_.push(rb(W * 0.9, 0.04, 0.05, 0, yT, zRl, '#f00'));
    else both(sd => T_.push(rb(0.5, 0.05, 0.05, sd * hw * 0.5, yT, zRl, '#f00', { rz: sd * 0.12 })));
    D_.push(rb(0.03, 0.12, L * 0.45, 0, roofH + 0.04, zAt(0.5), spec.look.color)); // Mittelfinne
    both(sd => D_.push(rb(0.04, 0.24, 0.34, sd * hw * 0.92, H * 0.48, zAt(0.58), '#050505'))); // seitl. Lufteinlass
    D_.push(rb(W * 0.7, 0.16, 0.06, 0, H * 0.22, zR - 0.04, '#0a0a0a')); // Diffusor
    for (let k = -3; k <= 3; k++) D_.push(rb(0.02, 0.2, 0.4, k * 0.2, clear + 0.12, zR - 0.22, '#151515'));
  } else if (id === 'veyron-ss') {
    both(sd => { for (let k = 0; k < 2; k++) H_.push(rb(0.13, 0.11, 0.08, sd * (hw * 0.55 + k * 0.16), yF, zFl + k * 0.05, '#fff')); });
    both(sd => T_.push(rb(0.42, 0.05, 0.05, sd * hw * 0.55, yT, zRl, '#f00')));
    both(sd => D_.push(rb(0.18, 0.18, 0.7, sd * 0.24, roofH + 0.06, zAt(0.56), '#0a0a0a'))); // Dach-Hutzen
  } else if (id === 'jesko-absolut') {
    both(sd => H_.push(rb(0.4, 0.05, 0.1, sd * hw * 0.6, yF, zFl, '#fff', { ry: sd * 0.25 })));
    both(sd => { T_.push(rb(0.14, 0.14, 0.04, sd * hw * 0.62, yT - 0.05, zRl, '#f00')); T_.push(rb(0.1, 0.1, 0.04, sd * hw * 0.38, yT - 0.05, zRl, '#f00')); });
    both(sd => { D_.push(rb(0.24, 0.02, 0.14, sd * hw * 0.85, H * 0.3, zF + 0.3, '#111', { rz: sd * 0.25 })); D_.push(rb(0.05, 0.3, 0.5, sd * hw * 0.94, H * 0.45, zAt(0.6), '#050505')); });
    D_.push(rb(0.3, 0.12, 0.9, 0, roofH + 0.06, zAt(0.62), '#111')); // Dach-Lufthutze
  } else if (id === 'nevera') {
    both(sd => H_.push(rb(0.46, 0.025, 0.12, sd * hw * 0.6, yF + 0.02, zFl, '#fff', { ry: sd * 0.15 })));
    T_.push(rb(W * 0.92, 0.03, 0.05, 0, yT, zRl, '#f00'));
    both(sd => D_.push(rb(0.05, 0.22, 0.6, sd * hw * 0.95, H * 0.42, zAt(0.6), '#050505')));
  } else if (id === 'venom-f5' || id === 'tuatara') {
    both(sd => H_.push(rb(0.34, 0.04, 0.16, sd * hw * 0.62, yF, zFl, '#fff', { ry: sd * 0.4 })));
    both(sd => T_.push(rb(0.5, 0.04, 0.05, sd * hw * 0.5, yT, zRl, '#f00', { rz: sd * -0.08 })));
    if (id === 'tuatara') both(sd => D_.push(rb(0.04, 0.3, 1.1, sd * hw * 0.55, H * st.deck + 0.1, zAt(0.88), spec.look.color)));
    else D_.push(rb(0.28, 0.1, 0.8, 0, roofH + 0.05, zAt(0.6), '#111'));
    both(sd => D_.push(rb(0.05, 0.28, 0.55, sd * hw * 0.94, H * 0.46, zAt(0.6), '#050505')));
  } else if (id === 'valkyrie') {
    both(sd => H_.push(rb(0.16, 0.05, 0.1, sd * hw * 0.78, yF + 0.05, zFl + 0.1, '#fff')));
    T_.push(rb(0.04, 0.1, 0.04, 0, roofH * 0.8, zRl - 0.3, '#f00'));
    both(sd => T_.push(rb(0.03, 0.12, 0.04, sd * hw * 0.6, yT, zRl, '#f00')));
    both(sd => D_.push(rb(0.4, 0.4, 1.2, sd * hw * 0.68, H * 0.3, zF + 0.75, '#050505'))); // Venturi-Tunnel vorne
  } else if (id === 'amg-one') {
    both(sd => H_.push(rb(0.3, 0.05, 0.1, sd * hw * 0.62, yF, zFl, '#fff', { ry: sd * 0.2 })));
    both(sd => T_.push(rb(0.36, 0.05, 0.05, sd * hw * 0.6, yT, zRl, '#f00')));
    D_.push(rb(0.4, 0.1, 0.4, 0, H * 0.32, zF + 0.1, '#050505')); // Kühlergrill
  } else if (id === 'p1') {
    both(sd => H_.push(rb(0.36, 0.06, 0.12, sd * hw * 0.62, yF, zFl, '#fff', { ry: sd * 0.35, rz: sd * 0.15 })));
    T_.push(rb(W * 0.84, 0.035, 0.05, 0, yT + 0.03, zRl, '#f00', { rx: 0.2 }));
    both(sd => D_.push(rb(0.06, 0.3, 0.6, sd * hw * 0.93, H * 0.48, zAt(0.58), '#050505')));
    both(sd => D_.push(rb(0.04, 0.05, 1.2, sd * hw * 0.5, top(0.3) + 0.02, zAt(0.2), '#050505')));
  } else if (id === 'laferrari') {
    both(sd => H_.push(rb(0.4, 0.05, 0.14, sd * hw * 0.65, yF + 0.03, zFl + 0.1, '#fff', { ry: sd * 0.5 })));
    both(sd => { T_.push(rb(0.14, 0.1, 0.04, sd * hw * 0.7, yT, zRl, '#f00')); T_.push(rb(0.1, 0.08, 0.04, sd * hw * 0.48, yT, zRl, '#f00')); });
    D_.push(rb(W * 0.5, 0.03, 0.16, 0, H * 0.38, zF + 0.12, '#111')); // Nasenflügel
    both(sd => D_.push(rb(0.06, 0.3, 0.7, sd * hw * 0.92, H * 0.44, zAt(0.55), '#050505')));
  } else if (id === '918') {
    both(sd => { for (let k = 0; k < 4; k++) H_.push(rb(0.06, 0.06, 0.06, sd * (hw * 0.62 + (k % 2) * 0.09), yF + Math.floor(k / 2) * 0.08, zFl + 0.05, '#fff')); });
    T_.push(rb(W * 0.86, 0.03, 0.05, 0, yT, zRl, '#f00'));
  } else if (id === 'huayra-bc') {
    both(sd => { for (let k = 0; k < 3; k++) H_.push(rb(0.08, 0.08, 0.06, sd * (hw * 0.6 + k * 0.1), yF + (k === 1 ? 0.04 : 0), zFl + k * 0.03, '#fff')); });
    both(sd => { for (let k = 0; k < 2; k++) T_.push(rb(0.1, 0.1, 0.04, sd * (hw * 0.55 + k * 0.14), yT, zRl, '#f00')); });
    for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2 + Math.PI / 4; C_.push(cyl(0.05, 0.14, 0.08 * Math.cos(ang), H * 0.42 + 0.08 * Math.sin(ang), zR - 0.04)); }
  } else if (id === 'revuelto') {
    both(sd => { H_.push(rb(0.32, 0.03, 0.1, sd * hw * 0.6, yF, zFl, '#fff', { ry: sd * 0.35 })); H_.push(rb(0.03, 0.12, 0.1, sd * hw * 0.6, yF - 0.05, zFl + 0.05, '#fff')); });
    both(sd => { T_.push(rb(0.3, 0.03, 0.04, sd * hw * 0.6, yT, zRl, '#f00')); T_.push(rb(0.03, 0.12, 0.04, sd * hw * 0.6, yT - 0.05, zRl, '#f00')); });
    D_.push(rb(0.26, 0.12, 0.06, 0, H * 0.45, zR - 0.02, '#0a0a0a'));
    both(sd => D_.push(rb(0.05, 0.3, 0.7, sd * hw * 0.93, H * 0.46, zAt(0.6), '#050505')));
  } else {
    both(sd => H_.push(rb(0.42, 0.06, 0.14, sd * hw * 0.62, yF, zFl, '#fff')));
    T_.push(rb(W * 0.86, 0.05, 0.06, 0, yT, zRl, '#f00'));
  }
  // Außenspiegel, Türfuge, Kennzeichenfläche
  both(sd => { D_.push(rb(0.18, 0.08, 0.12, sd * (hw * st.cabW + 0.12), H * st.cowl + 0.04, zAt(st.ws + 0.03), spec.look.color)); D_.push(rb(0.04, 0.02, 0.06, sd * (hw * st.cabW + 0.03), H * st.cowl + 0.02, zAt(st.ws + 0.03), '#111')); });
  D_.push(rb(0.52, 0.11, 0.01, 0, H * 0.3, zR + 0.005, '#e8e8e8'));
  group.add(new THREE.Mesh(mergeGeos(H_), head));
  group.add(new THREE.Mesh(mergeGeos(T_), tail));
  const detailMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.4, roughness: 0.35, clearcoat: 0.8 });
  group.add(new THREE.Mesh(mergeGeos(D_), detailMat));
  if (C_.length) group.add(new THREE.Mesh(mergeGeos(C_), M.chrome));
  // Bugatti-Hufeisen und C-Linie
  const extras = [];
  if (spec.look.style === 'bugatti' || spec.look.style === 'veyron') {
    const grille = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 20, Math.PI * 1.6), M.chrome);
    grille.rotation.z = Math.PI * 0.7; grille.position.set(0, H * 0.27, zF + 0.05);
    group.add(grille);
    if (id !== 'veyron-ss') for (const s of [1, -1]) {
      const cl = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.025, 6, 24, Math.PI * 1.0), new THREE.MeshPhysicalMaterial({ color: spec.look.accent, metalness: 0.9, roughness: 0.2 }));
      cl.rotation.y = Math.PI / 2; cl.rotation.z = Math.PI * 0.42;
      cl.position.set(s * hw * st.waist * 0.99, H * 0.4, -a + wb * 0.42);
      group.add(cl);
    }
  }
  if (spec.look.style === 'amg') {
    extras.push(box(0.28, 0.32, 1.6, 0, H * 1.0 + 0.1, zAt(0.5), spec.look.color));
    extras.push(box(0.03, 0.35, 1.2, 0, H * 0.82, zAt(0.82), spec.look.color));
  }
  if (spec.look.style === 'porsche') {
    for (const s of [1, -1]) extras.push(box(0.1, 0.06, 0.1, s * 0.22, H * st.deck + 0.03, zAt(0.7), '#333'));
  }
  if (spec.look.style === 'lmp') {
    extras.push(box(0.03, 0.32, 1.3, hw * 0.6, H * st.deck + 0.12, zAt(0.86), spec.look.color));
    extras.push(box(0.03, 0.32, 1.3, -hw * 0.6, H * st.deck + 0.12, zAt(0.86), spec.look.color));
  }
  if (extras.length) group.add(new THREE.Mesh(mergeGeos(extras), new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.3, clearcoat: 1 })));
  // Heckflügel
  let wing = null;
  const wingType = spec.look.wing;
  if (wingType) {
    wing = new THREE.Group();
    const big = wingType === 'longtail' || wingType === 'lmp' || wingType === 'f1';
    const span = W * (big ? 0.92 : 0.78), chord = big ? 0.42 : 0.3;
    const plane = new THREE.Mesh(new THREE.BoxGeometry(span, 0.035, chord), wingType === 'active' ? bodyMat : accentMat);
    plane.castShadow = true;
    plane.rotation.x = -0.08;
    wing.add(plane);
    if (big) {
      for (const s of [1, -1]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.2), accentMat);
        strut.position.set(s * span * 0.28, -0.2, 0.05);
        wing.add(strut);
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, chord * 1.2), accentMat);
        plate.position.set(s * span / 2, -0.06, 0);
        wing.add(plate);
      }
      wing.position.set(0, H * st.deck + 0.4, zR - 0.35);
    } else {
      wing.position.set(0, top(0.95) + 0.02, zR - 0.22);
    }
    wing.userData.active = wingType === 'active' || wingType === 'small' || wingType === 'flaps';
    wing.userData.baseY = wing.position.y;
    group.add(wing);
  }
  // Auspuff
  const exh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.15, 12), M.chrome);
  exh.rotation.x = Math.PI / 2; exh.position.set(0, H * 0.3, zR - 0.02); group.add(exh);
  // Räder
  const wg = wheelGeos(r, 0.32, spec.look.rim || '#c0c3c8', spec.look.style === 'bugatti' ? 10 : 5);
  const wheels = [];
  for (const [z, s, front] of [[-a, 1, true], [-a, -1, true], [b, 1, false], [b, -1, false]]) {
    const pivot = new THREE.Group();
    pivot.position.set(s * (hw - 0.19), r, z);
    const spin = new THREE.Mesh(wg.wheel, M.wheel);
    spin.castShadow = true;
    if (s < 0) spin.scale.x = -1;
    pivot.add(spin);
    const cal = new THREE.Mesh(wg.caliper, M.vc); if (s < 0) cal.scale.x = -1;
    pivot.add(cal);
    group.add(pivot);
    wheels.push({ pivot, spin, front, side: s });
  }
  // Scheinwerferlicht (Spotlights, nachts)
  const lights = makeHeadlights(group, zF, H * 0.32, hw);
  return { group, wheels, wing, headMat: head, tailMat: tail, bodyMat, lights, len: L, zF, zR, trailers: [] };
}

function makeHeadlights(group, zF, y, hw) {
  const spot = new THREE.SpotLight(0xfff4e0, 0, 140, 0.48, 0.45, 1.4);
  spot.position.set(0, y, zF + 0.2);
  spot.target.position.set(0, 0, zF - 30);
  spot.castShadow = false;
  group.add(spot); group.add(spot.target);
  void hw;
  return { spot };
}

// ---------- Lkw
function buildTruck(spec, envMap) {
  const M = mats(envMap);
  const group = new THREE.Group();
  const { W, H } = spec.dims;
  const wb = spec.wheelbase;
  const a = wb * (1 - spec.wf), b = wb * spec.wf;
  const r = spec.tire.r;
  const hw = W / 2;
  const cabCol = spec.look.color;
  const parts = [];
  const us = spec.truck.cab === 'us';
  if (us) {
    // Langhauber (Kenworth-Stil)
    parts.push(box(W * 0.86, 1.25, 2.4, 0, 1.55, -a - 0.3, cabCol));               // Motorhaube
    parts.push(box(W * 0.98, 0.7, 0.2, 0, 1.0, -a - 1.55, '#d8d8d8'));             // Stoßfänger
    parts.push(box(W * 0.62, 1.1, 0.1, 0, 1.7, -a - 1.52, '#c0c0c0'));             // Kühlergrill
    parts.push(box(W, 2.0, 1.9, 0, 2.3, -a + 1.95, cabCol));                       // Kabine
    parts.push(box(W, 2.4, 1.6, 0, 2.5, -a + 3.6, cabCol));                        // Schlafkabine
    parts.push(box(W * 1.02, 0.25, 1.3, 0, 0.95, -a + 0.4, '#e3e3e3'));            // Trittbretter/Tanks
    parts.push(box(W * 1.08, 1.0, 0.12, 0, 1.25, -a - 1.75, '#d0d0d0'));          // Bullbar
    for (const s of [1, -1]) parts.push(box(0.5, 0.5, 1.4, s * hw * 0.9, 1.0, -a + 1.4, '#cfcfcf')); // Tanks
  } else {
    // Frontlenker (EU)
    parts.push(box(W, 2.6, 2.3, 0, 2.35, -a - 0.1, cabCol));
    parts.push(box(W * 0.98, 0.5, 0.25, 0, 0.9, -a - 1.2, '#2a2a2a'));
    parts.push(box(W * 0.7, 0.9, 0.06, 0, 1.6, -a - 1.26, spec.look.accent));
    parts.push(box(W * 0.9, 0.4, 0.2, 0, 3.9, -a + 0.2, cabCol));
  }
  parts.push(box(W * 0.55, 0.3, wb + 2.6, 0, 0.95, (b - a) / 2 + 0.5, '#1a1a1a'));  // Rahmen
  const cab = new THREE.Mesh(mergeGeos(parts), new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.4, roughness: 0.35, clearcoat: 0.8 }));
  cab.castShadow = true; cab.receiveShadow = true;
  group.add(cab);
  // Frontscheibe
  const wsZ = us ? -a + 1.0 : -a - 1.27;
  const ws = new THREE.Mesh(new THREE.BoxGeometry(W * 0.9, 0.95, 0.05), M.glass);
  ws.position.set(0, us ? 2.75 : 2.9, wsZ); ws.rotation.x = us ? -0.25 : -0.05; group.add(ws);
  for (const s of [1, -1]) { const sw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.8, 1.0), M.glass); sw.position.set(s * hw * 1.0, us ? 2.75 : 2.9, us ? -a + 1.6 : -a - 0.6); group.add(sw); }
  if (us) for (const s of [1, -1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.6, 10), M.chrome); st.position.set(s * hw * 0.95, 3.3, -a + 2.8); group.add(st); }
  const head = lightMat('#ffffff', 2.5), tail = lightMat('#ff1010', 1.2);
  group.add(new THREE.Mesh(mergeGeos([box(0.35, 0.18, 0.08, hw * 0.75, 1.1, us ? -a - 1.62 : -a - 1.25, '#fff'), box(0.35, 0.18, 0.08, -hw * 0.75, 1.1, us ? -a - 1.62 : -a - 1.25, '#fff')]), head));
  // Räder Zugmaschine (Vorderachse + Tandem)
  const wg = wheelGeos(r, 0.3, '#d9d9d9', 10);
  const wheels = [];
  const axles = [[-a, true], [b - 0.65, false], [b + 0.65, false]];
  for (const [z, front] of axles) for (const s of [1, -1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * (hw - 0.22), r, z);
    const spin = new THREE.Mesh(wg.wheel, M.wheel); spin.castShadow = true; if (s < 0) spin.scale.x = -1; pivot.add(spin);
    group.add(pivot); wheels.push({ pivot, spin, front, side: s });
  }
  // Anhänger (eigene Gruppen, Position wird aus der Physik gesetzt)
  const trailers = [];
  for (const t of spec.truck.trailers) {
    const tg = new THREE.Group();
    const tp = [];
    const len = t.len;
    // Koordinaten: Achse bei z=0, Kupplung bei z=-axleBack, Heck bei z=len-axleBack
    const z0 = -t.axleBack - 0.4, z1 = len - t.axleBack - 0.4;
    if (t.kind === 'curtain') {
      tp.push(box(W, 2.8, len, 0, 2.6, (z0 + z1) / 2, t.color));
      tp.push(box(W * 1.01, 0.25, len, 0, 1.15, (z0 + z1) / 2, '#333'));
    } else {
      tp.push(box(W, 1.6, len - 0.4, 0, 2.0, (z0 + z1) / 2, t.color));
      tp.push(box(W * 0.96, 0.1, len - 0.6, 0, 2.82, (z0 + z1) / 2, '#6b5a46'));
      tp.push(box(W * 0.5, 0.3, len, 0, 1.05, (z0 + z1) / 2, '#222'));
    }
    if (t.dolly) tp.push(box(0.15, 0.15, t.dolly + 1.5, 0, 0.9, z0 - (t.dolly) / 2, '#333'));
    const tm = new THREE.Mesh(mergeGeos(tp), M.vc); tm.castShadow = true; tm.receiveShadow = true; tg.add(tm);
    const tw = [];
    const axZ = t.dolly ? [z0 - t.dolly + 0.2, z0 - t.dolly + 1.5, -0.65, 0.65] : [-1.3, 0, 1.3];
    for (const z of axZ) for (const s of [1, -1]) {
      const pivot = new THREE.Group(); pivot.position.set(s * (hw - 0.22), r, z);
      const spin = new THREE.Mesh(wg.wheel, M.wheel); if (s < 0) spin.scale.x = -1; pivot.add(spin); tg.add(pivot); tw.push({ pivot, spin, front: false, side: s });
    }
    const rl = new THREE.Mesh(mergeGeos([box(0.3, 0.12, 0.05, hw * 0.8, 1.2, z1 + 0.02, '#f00'), box(0.3, 0.12, 0.05, -hw * 0.8, 1.2, z1 + 0.02, '#f00')]), tail);
    tg.add(rl);
    trailers.push({ group: tg, wheels: tw });
  }
  const lights = makeHeadlights(group, us ? -a - 1.6 : -a - 1.25, 1.2, hw);
  return { group, wheels, wing: null, headMat: head, tailMat: tail, bodyMat: null, lights, len: spec.dims.L, zF: us ? -a - 1.8 : -a - 1.3, zR: b + 1.5, trailers };
}

// ---------- Verkehrsfahrzeuge (zusammengeführte Geometrien mit Vertex-Farben, für InstancedMesh)
export function buildTrafficTypes() {
  const types = [];
  const mk = (name, L, W, H, opts) => {
    const parts = [];
    const hw = W / 2, zF = -L / 2, zR = L / 2;
    const st = { nose: 0.5, hood: 0.62, cowl: 0.66, ws: 0.3, roofA: 0.42, roofB: 0.72, rear: 0.9, deck: 0.66, tail: 0.62, ...opts };
    const top = prof([[0, H * st.nose], [0.08, H * st.hood], [st.ws, H * st.cowl], [st.rear, H * st.deck], [1, H * st.tail]]);
    const bottom = prof([[0, 0.25], [0.1, 0.18], [0.9, 0.18], [1, 0.25]]);
    const width = prof([[0, hw * 0.85], [0.1, hw], [0.9, hw], [1, hw * 0.9]]);
    parts.push(loft({ z0: zF, z1: zR, n: 16, m: 12, top, bottom, width, nTop: 3, nBot: 5, color: [1, 1, 1] }));
    const cTop = prof([[st.ws, H * st.cowl], [st.roofA, H], [st.roofB, H], [st.rear, H * st.deck]]);
    const glassC = [0.06, 0.08, 0.1];
    parts.push(loft({ z0: zF + L * st.ws, z1: zF + L * st.rear, n: 10, m: 10, top: (t) => cTop(st.ws + (st.rear - st.ws) * t), bottom: (t) => top(st.ws + (st.rear - st.ws) * t) - 0.1, width: (t) => hw * (0.9 - 0.08 * t), nTop: 3, nBot: 6, color: glassC }));
    parts.push(loft({ z0: zF + L * (st.roofA - 0.03), z1: zF + L * (st.roofB + 0.03), n: 6, m: 10, top: () => H + 0.015, bottom: () => H - 0.05, width: () => hw * 0.82, nTop: 3, nBot: 3, color: [1, 1, 1] }));
    const wr = opts.wr || 0.33;
    for (const z of [zF + L * 0.18, zR - L * 0.18]) for (const s of [1, -1]) {
      const w = new THREE.CylinderGeometry(wr, wr, 0.24, 12); w.rotateZ(Math.PI / 2); w.translate(s * (hw - 0.1), wr, z); parts.push(paint(w, '#151515'));
    }
    const geo = mergeGeos(parts);
    const lights = mergeGeos([
      box(0.3, 0.1, 0.05, hw * 0.65, top(0.05) - 0.12, zF + 0.05, '#fff6e0'), box(0.3, 0.1, 0.05, -hw * 0.65, top(0.05) - 0.12, zF + 0.05, '#fff6e0'),
      box(0.32, 0.1, 0.05, hw * 0.7, top(0.97) - 0.12, zR - 0.02, '#ff1a10'), box(0.32, 0.1, 0.05, -hw * 0.7, top(0.97) - 0.12, zR - 0.02, '#ff1a10'),
    ]);
    types.push({ name, L, W, H, geo, lights, headY: top(0.05) - 0.12, tailY: top(0.97) - 0.12 });
  };
  mk('limousine', 4.8, 1.84, 1.45, {});
  mk('kompakt', 4.25, 1.79, 1.47, { ws: 0.28, roofB: 0.8, rear: 0.97, deck: 0.9, tail: 0.85, hood: 0.6 });
  mk('kombi', 4.9, 1.85, 1.5, { roofB: 0.88, rear: 0.97, deck: 0.92, tail: 0.88 });
  mk('suv', 4.75, 1.93, 1.72, { nose: 0.55, hood: 0.66, cowl: 0.7, roofB: 0.86, rear: 0.97, deck: 0.92, tail: 0.86, wr: 0.38 });
  mk('transporter', 5.9, 2.0, 2.5, { nose: 0.45, hood: 0.5, cowl: 0.55, ws: 0.14, roofA: 0.24, roofB: 0.97, rear: 0.99, deck: 0.98, tail: 0.97, wr: 0.36 });
  // Lkw (Sattelzug) und Bus als Kastenformen
  const semi = (name, color2) => {
    const parts = [];
    parts.push(box(2.5, 2.6, 2.3, 0, 2.35, -7.1, '#ffffff'));
    parts.push(box(2.3, 0.9, 0.08, 0, 1.25, -8.27, '#222'));
    parts.push(paint(new THREE.BoxGeometry(2.3, 0.95, 0.05).translate(0, 2.85, -8.27), '#0d1218'));
    parts.push(box(2.55, 2.8, 13.6, 0, 2.65, 0.9, color2));
    parts.push(box(1.2, 0.3, 16, 0, 1.0, -0.6, '#1a1a1a'));
    for (const z of [-7.4, -4.6, -3.4, 4.6, 5.9, 7.2]) for (const s of [1, -1]) {
      const w = new THREE.CylinderGeometry(0.52, 0.52, 0.3, 12); w.rotateZ(Math.PI / 2); w.translate(s * 1.05, 0.52, z); parts.push(paint(w, '#151515'));
    }
    const lights = mergeGeos([box(0.3, 0.16, 0.05, 0.9, 1.1, -8.3, '#fff6e0'), box(0.3, 0.16, 0.05, -0.9, 1.1, -8.3, '#fff6e0'), box(0.3, 0.14, 0.05, 1.0, 1.2, 7.72, '#ff1a10'), box(0.3, 0.14, 0.05, -1.0, 1.2, 7.72, '#ff1a10')]);
    types.push({ name, L: 16.5, W: 2.55, H: 4.0, geo: mergeGeos(parts), lights, truck: true, cabTint: true, headY: 1.1, tailY: 1.2 });
  };
  semi('sattelzug', '#e8e8e8');
  const bus = [];
  bus.push(box(2.55, 2.9, 12, 0, 1.75, 0, '#ffffff'));
  bus.push(paint(new THREE.BoxGeometry(2.57, 1.0, 11.2).translate(0, 2.2, 0.2), '#101820'));
  for (const z of [-3.9, 3.6]) for (const s of [1, -1]) { const w = new THREE.CylinderGeometry(0.5, 0.5, 0.3, 12); w.rotateZ(Math.PI / 2); w.translate(s * 1.1, 0.5, z); bus.push(paint(w, '#151515')); }
  types.push({ name: 'bus', L: 12, W: 2.55, H: 3.2, geo: mergeGeos(bus), lights: mergeGeos([box(0.3, 0.16, 0.05, 0.9, 0.7, -6.02, '#fff6e0'), box(0.3, 0.16, 0.05, -0.9, 0.7, -6.02, '#fff6e0'), box(0.3, 0.14, 0.05, 1.0, 0.9, 6.02, '#ff1a10'), box(0.3, 0.14, 0.05, -1.0, 0.9, 6.02, '#ff1a10')]), truck: true, bus: true, headY: 0.7, tailY: 0.9 });
  return types;
}
