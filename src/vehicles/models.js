// Prozedurale 3D-Modelle: Hypercars, Lkw mit Anhängern und Verkehrsfahrzeuge
import * as THREE from 'three';
import { mergeGeos } from '../world/assets.js';
import { buildBody, prof, roundBox, mergeTinted, tireGeo, rimGeo } from './body.js';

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
function cyl(r, len, x, y, z, color = '#ccc', seg = 14) {
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1, true); g.rotateX(Math.PI / 2); g.translate(x, y, z);
  return paint(g, color);
}
function paint(g, color) {
  const c = color instanceof THREE.Color ? color : Array.isArray(color) ? new THREE.Color(color[0], color[1], color[2]) : new THREE.Color(color);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (g.index === null) { const ix = []; for (let i = 0; i < n; i++) ix.push(i); g.setIndex(ix); }
  return g;
}
// Teil mit Farbe und Tönungs-Kennung (Verkehr: 1 Lack, 2 Aufliegerplane, 0 fest, -1 Glas, 3 Metall)
function tp(g, color, tint) { paint(g, color); g.userData.tint = tint; return g; }

// ---------- Räder
function wheelGeos(r, width, rimColor = '#b9bcc2', spokes = 5, opts = {}) {
  const tire = tireGeo(r, width, 36, opts.rimR || 0.7);
  const rim = mergeGeos(rimGeo(r, width, spokes, { color: rimColor, style: opts.style, rimR: opts.rimR, concave: opts.concave }));
  const ri = r * (opts.rimR || 0.7);
  const caliper = new THREE.BoxGeometry(0.05, r * 0.26, r * 0.42); caliper.translate(width * 0.5 * 0.38, ri * 0.74, -r * 0.12);
  return { tire, rim, caliper: paint(caliper, opts.caliper || '#c21d1d') };
}

const MAT_CACHE = {};
function mats() {
  if (MAT_CACHE.glass) return MAT_CACHE;
  MAT_CACHE.glass = new THREE.MeshPhysicalMaterial({ color: 0x0b0f14, metalness: 0.1, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.4 });
  MAT_CACHE.dark = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.6, metalness: 0.2 });
  MAT_CACHE.wheel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.8 });
  MAT_CACHE.tire = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.92, metalness: 0 });
  MAT_CACHE.chrome = new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.12, metalness: 1 });
  MAT_CACHE.vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 });
  return MAT_CACHE;
}

function lightMat(color, intensity = 1) {
  return new THREE.MeshStandardMaterial({ color: 0x111111, emissive: new THREE.Color(color), emissiveIntensity: intensity, roughness: 0.3 });
}

// Stilvarianten (Anteile von Länge/Höhe/Breite); podF/podR: Kotflügel-Wölbung vorne/hinten (Anteil von H)
const STYLES = {
  default: { nose: 0.36, hood: 0.52, cowl: 0.6, deck: 0.7, tail: 0.6, ws: 0.30, roofA: 0.42, roofB: 0.58, rear: 0.76, roofH: 1.0, cabW: 0.72, waist: 0.93, haunch: 1.0, podF: 0.03, podR: 0.03 },
  bugatti: { nose: 0.42, hood: 0.52, cowl: 0.6, deck: 0.72, tail: 0.66, ws: 0.32, roofA: 0.44, roofB: 0.57, rear: 0.74, cabW: 0.7, waist: 0.9, haunch: 1.0, podF: 0.05, podR: 0.03, rearWin: 'paint' },
  veyron: { nose: 0.45, hood: 0.56, cowl: 0.62, deck: 0.73, tail: 0.68, ws: 0.31, roofA: 0.43, roofB: 0.56, rear: 0.72, cabW: 0.72, waist: 0.95, haunch: 0.99, podF: 0.03, podR: 0.02, rearWin: 'paint' },
  koenigsegg: { nose: 0.34, hood: 0.48, cowl: 0.58, deck: 0.66, tail: 0.52, ws: 0.28, roofA: 0.40, roofB: 0.56, rear: 0.78, cabW: 0.68, waist: 0.92, haunch: 1.0, podF: 0.05, podR: 0.03 },
  rimac: { nose: 0.36, hood: 0.48, cowl: 0.58, deck: 0.66, tail: 0.6, ws: 0.3, roofA: 0.43, roofB: 0.58, rear: 0.8, cabW: 0.72, waist: 0.95, haunch: 1.0, podF: 0.04, podR: 0.03 },
  wedge: { nose: 0.3, hood: 0.46, cowl: 0.56, deck: 0.7, tail: 0.66, ws: 0.31, roofA: 0.42, roofB: 0.55, rear: 0.74, cabW: 0.7, waist: 0.9, haunch: 1.0, podF: 0.04, podR: 0.03 },
  longtail: { nose: 0.32, hood: 0.44, cowl: 0.54, deck: 0.62, tail: 0.5, ws: 0.28, roofA: 0.4, roofB: 0.54, rear: 0.82, cabW: 0.66, waist: 0.9, haunch: 0.98, podF: 0.05, podR: 0.03 },
  lmp: { nose: 0.3, hood: 0.34, cowl: 0.38, deck: 0.62, tail: 0.6, ws: 0.27, roofA: 0.38, roofB: 0.52, rear: 0.78, roofH: 1.0, cabW: 0.52, waist: 0.82, haunch: 1.0, podF: 0.12, podR: 0.04, rearWin: 'paint', sideEnd: 0.15 },
  amg: { nose: 0.38, hood: 0.48, cowl: 0.56, deck: 0.7, tail: 0.66, ws: 0.3, roofA: 0.42, roofB: 0.58, rear: 0.76, cabW: 0.66, waist: 0.88, haunch: 1.0, podF: 0.06, podR: 0.04, rearWin: 'paint' },
  mclaren: { nose: 0.36, hood: 0.5, cowl: 0.58, deck: 0.68, tail: 0.62, ws: 0.3, roofA: 0.42, roofB: 0.58, rear: 0.77, cabW: 0.68, waist: 0.9, haunch: 1.0, podF: 0.04, podR: 0.03 },
  ferrari: { nose: 0.32, hood: 0.44, cowl: 0.56, deck: 0.7, tail: 0.64, ws: 0.31, roofA: 0.44, roofB: 0.58, rear: 0.76, cabW: 0.7, waist: 0.9, haunch: 1.0, podF: 0.07, podR: 0.04, roof: 'black' },
  porsche: { nose: 0.38, hood: 0.5, cowl: 0.58, deck: 0.72, tail: 0.66, ws: 0.32, roofA: 0.45, roofB: 0.56, rear: 0.74, roofH: 0.94, cabW: 0.7, waist: 0.92, haunch: 1.0, podF: 0.05, podR: 0.03, roof: 'black' },
  pagani: { nose: 0.36, hood: 0.48, cowl: 0.58, deck: 0.7, tail: 0.64, ws: 0.31, roofA: 0.43, roofB: 0.58, rear: 0.76, cabW: 0.66, waist: 0.88, haunch: 1.0, podF: 0.05, podR: 0.04, roof: 'black' },
  lambo: { nose: 0.3, hood: 0.44, cowl: 0.54, deck: 0.7, tail: 0.68, ws: 0.28, roofA: 0.4, roofB: 0.56, rear: 0.8, cabW: 0.7, waist: 0.94, haunch: 1.0, podF: 0.02, podR: 0.02 },
};

const C_PAINT = { c: [1, 1, 1] }, C_GLASS = { c: [0.02, 0.025, 0.03], glass: true }, C_BLACK = { c: [0.03, 0.03, 0.033] };
const C_UNDER = { c: [0.03, 0.03, 0.03] }, C_WELL = { c: [0.012, 0.012, 0.012] }, C_CARBON = { c: [0.045, 0.045, 0.05] };

export function buildCar(spec, envMap) {
  if (spec.truck) return buildTruck(spec, envMap);
  const M = mats();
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
  const wheelW = 0.32, xWheel = hw - 0.19;
  const group = new THREE.Group();
  group.name = spec.name;
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(spec.look.color), vertexColors: true, metalness: 0.55, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.2 });
  const accentMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(spec.look.accent), metalness: 0.4, roughness: 0.35, clearcoat: 0.6 });
  const tF = tAt(-a), tR = tAt(b);
  const roofH = H * st.roofH;
  const top = prof([[0, H * st.nose], [0.07, H * (st.nose + 0.08)], [tF, H * st.hood], [st.ws, H * st.cowl], [st.rear, H * st.deck], [0.93, H * st.deck * 0.98], [1, H * st.tail]]);
  const yb = prof([[0, clear + 0.08], [0.06, clear + 0.015], [0.15, clear], [0.85, clear], [0.95, clear + 0.06], [1, clear + 0.15]]);
  const A0 = { z: -a, r, R: r + 0.055 }, A1 = { z: b, r, R: r + 0.065 };
  const colors = { paint: C_PAINT, glass: C_GLASS, under: C_UNDER, well: C_WELL, skirt: C_CARBON };
  if (st.roof === 'black') { colors.roof = C_BLACK; colors.aPillar = C_BLACK; colors.rail = C_BLACK; }
  colors.rearWin = st.rearWin === 'paint' ? C_PAINT : C_GLASS;
  const B = buildBody({
    zF, zR, splitGlass: true,
    axles: [A0, A1], xIn: xWheel - wheelW / 2 - 0.07,
    yb,
    wS: prof([[0, hw * 0.8], [0.045, hw * 0.93], [tF - 0.03, hw * 0.99], [tF + 0.03, hw], [(tF + tR) / 2, hw * st.waist], [tR, hw * st.haunch], [0.95, hw * 0.965], [1, hw * 0.885]]),
    yWide: () => r + 0.14,
    yC: top,
    crown: () => 0.04 * H,
    pods: [
      { axle: A0, z: -a, lz: 0.72, x: xWheel, w: 0.3, h: H * st.podF },
      { axle: A1, z: b, lz: 0.85, x: xWheel, w: 0.34, h: H * st.podR },
    ],
    rc: 0.09, rcy: 0.07, tumble: 0.055, tuck: 0.05, skirt: 0.1, lipT: 0.03, fenderMin: 0.05,
    gh: {
      ws: st.ws, roofA: st.roofA, roofB: st.roofB, rear: st.rear, sideEnd: st.roofB + (st.rear - st.roofB) * (st.sideEnd ?? 0.3),
      bw: prof([[st.ws, hw * st.cabW], [st.roofA, hw * st.cabW * 0.95], [st.roofB, hw * st.cabW * 0.9], [st.rear, hw * st.cabW * 0.76]]),
      tw: prof([[st.ws, hw * st.cabW * 0.8], [st.roofA, hw * st.cabW * 0.78], [st.roofB, hw * st.cabW * 0.74], [st.rear, hw * st.cabW * 0.6]]),
      yRoof: prof([[st.ws, roofH * 0.97], [st.roofA, roofH], [(st.roofA + st.roofB) / 2, roofH * 1.006], [st.roofB, roofH * 0.99], [st.rear, roofH * 0.95]]),
      crown: 0.05, rc: 0.1, rcy: 0.85, bulge: 0.02, wsPow: 0.85,
    },
    colors,
    res: { n: 70, body: 15, arch: 16, gs: 4, gc: 4, gr: 6 },
  });
  const bodyMesh = new THREE.Mesh(B.geo, [bodyMat, M.glass]);
  bodyMesh.castShadow = true; bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Anbauteile auf der Oberfläche
  const surfY = (x, t) => B.topY(Math.abs(x), t);
  const sideX = (t, y) => B.sideAt(t, y);
  const zFl = zF + 0.2;
  const nose = (w, h, d, x, z, dy = 0, rot = {}) => rb(w, h, d, x, surfY(x, tAt(z)) - h * 0.3 + dy, z, '#fff', rot);
  const yTail = (x) => surfY(x, 1) - 0.06;
  const zRl = zR + 0.012;
  const tailL = (w, h, x, yRefX = x, dy = 0, rot = {}) => rb(w, h, 0.04, x, yTail(yRefX) - h / 2 + dy, zRl, '#f00', rot);
  const sideBox = (w, h, d, sd, t, y, color = '#050505') => rb(w, h, d, sd * (sideX(t, y) - w * 0.25), y, zAt(t), color);
  const head = lightMat('#ffffff', 2.5), tail = lightMat('#ff1010', 1.2);
  const H_ = [], T_ = [], D_ = [], C_ = [];
  const both = (fn) => { fn(1); fn(-1); };
  const id = spec.id;
  const ybR = yb(1), yTopR = surfY(0, 1);
  if (id === 'chiron-ss' || id === 'tourbillon') {
    both(sd => { for (let k = 0; k < 4; k++) H_.push(nose(0.07, 0.05, 0.08, sd * (hw * 0.48 + k * 0.085), zFl + k * 0.035)); });
    if (id === 'chiron-ss') T_.push(tailL(W * 0.86, 0.035, 0, hw * 0.4));
    else both(sd => T_.push(tailL(0.5, 0.05, sd * hw * 0.5, sd * hw * 0.5, 0, { rz: sd * 0.12 })));
    D_.push(rb(0.03, 0.06, L * 0.3, 0, B.roofAt(0.5) + 0.02, zAt(0.5), spec.look.color)); // Mittelfinne
    both(sd => D_.push(sideBox(0.05, 0.24, 0.34, sd, 0.6, H * 0.46)));
    D_.push(rb(W * 0.72, 0.17, 0.04, 0, ybR + 0.1, zR + 0.015, '#0a0a0a')); // Diffusor/Gitter
    for (let k = -3; k <= 3; k++) D_.push(rb(0.02, 0.2, 0.4, k * 0.2, clear + 0.1, zR - 0.22, '#151515'));
  } else if (id === 'veyron-ss') {
    both(sd => { for (let k = 0; k < 2; k++) H_.push(nose(0.13, 0.08, 0.1, sd * (hw * 0.52 + k * 0.16), zFl + k * 0.05)); });
    both(sd => T_.push(tailL(0.42, 0.05, sd * hw * 0.55)));
    both(sd => D_.push(rb(0.18, 0.16, 0.6, sd * 0.24, B.roofAt(0.6) + 0.06, zAt(0.6), '#0a0a0a'))); // Hutzen
  } else if (id === 'jesko-absolut') {
    both(sd => H_.push(nose(0.4, 0.05, 0.1, sd * hw * 0.6, zFl, 0, { ry: sd * 0.25 })));
    both(sd => { T_.push(tailL(0.14, 0.14, sd * hw * 0.62)); T_.push(tailL(0.1, 0.1, sd * hw * 0.38, sd * hw * 0.62, -0.02)); });
    both(sd => { D_.push(rb(0.24, 0.02, 0.14, sd * (sideX(tAt(zF + 0.3), H * 0.3) + 0.06), H * 0.3, zF + 0.3, '#111', { rz: sd * 0.25 })); D_.push(sideBox(0.05, 0.3, 0.5, sd, 0.6, H * 0.45)); });
    D_.push(rb(0.3, 0.1, 0.9, 0, B.roofAt(0.62) + 0.04, zAt(0.62), '#111')); // Dach-Lufthutze
  } else if (id === 'nevera') {
    both(sd => H_.push(nose(0.46, 0.03, 0.12, sd * hw * 0.6, zFl, 0.005, { ry: sd * 0.15 })));
    T_.push(tailL(W * 0.88, 0.03, 0, hw * 0.4));
    both(sd => D_.push(sideBox(0.05, 0.22, 0.6, sd, 0.6, H * 0.42)));
  } else if (id === 'venom-f5' || id === 'tuatara') {
    both(sd => H_.push(nose(0.34, 0.04, 0.16, sd * hw * 0.62, zFl, 0, { ry: sd * 0.4 })));
    both(sd => T_.push(tailL(0.5, 0.04, sd * hw * 0.5, sd * hw * 0.5, 0, { rz: sd * -0.08 })));
    if (id === 'tuatara') both(sd => D_.push(rb(0.04, 0.3, 1.1, sd * hw * 0.55, surfY(hw * 0.55, 0.88) + 0.12, zAt(0.88), spec.look.color)));
    else D_.push(rb(0.28, 0.1, 0.8, 0, B.roofAt(0.6) + 0.04, zAt(0.6), '#111'));
    both(sd => D_.push(sideBox(0.05, 0.28, 0.55, sd, 0.6, H * 0.46)));
  } else if (id === 'valkyrie') {
    both(sd => H_.push(nose(0.16, 0.05, 0.1, sd * hw * 0.8, zFl + 0.1, 0.01)));
    T_.push(rb(0.04, 0.1, 0.04, 0, surfY(0, tAt(zR - 0.3)) + 0.12, zR - 0.3, '#f00'));
    both(sd => T_.push(tailL(0.03, 0.12, sd * hw * 0.6)));
    both(sd => D_.push(rb(0.3, 0.06, 1.0, sd * hw * 0.5, surfY(hw * 0.5, tAt(zF + 0.7)) - 0.02, zF + 0.7, '#050505'))); // Venturi-Öffnungen
  } else if (id === 'amg-one') {
    both(sd => H_.push(nose(0.3, 0.05, 0.1, sd * hw * 0.62, zFl, 0, { ry: sd * 0.2 })));
    both(sd => T_.push(tailL(0.36, 0.05, sd * hw * 0.6)));
    D_.push(rb(0.5, 0.14, 0.03, 0, yb(0) + 0.14, zF - 0.01, '#050505')); // Kühlergrill
  } else if (id === 'p1') {
    both(sd => H_.push(nose(0.36, 0.06, 0.12, sd * hw * 0.62, zFl, 0, { ry: sd * 0.35, rz: sd * 0.15 })));
    T_.push(tailL(W * 0.84, 0.035, 0, hw * 0.4, 0.02, { rx: 0.2 }));
    both(sd => D_.push(sideBox(0.06, 0.3, 0.6, sd, 0.58, H * 0.48)));
    both(sd => D_.push(rb(0.05, 0.02, 0.9, sd * hw * 0.45, surfY(hw * 0.45, 0.22) + 0.005, zAt(0.22), '#050505')));
  } else if (id === 'laferrari') {
    both(sd => H_.push(nose(0.4, 0.05, 0.14, sd * hw * 0.65, zFl + 0.1, 0, { ry: sd * 0.5 })));
    both(sd => { T_.push(tailL(0.14, 0.1, sd * hw * 0.7)); T_.push(tailL(0.1, 0.08, sd * hw * 0.48, sd * hw * 0.7)); });
    D_.push(rb(W * 0.5, 0.03, 0.16, 0, surfY(0, 0.02) - 0.07, zF + 0.02, '#111')); // Nasenflügel
    both(sd => D_.push(sideBox(0.06, 0.3, 0.7, sd, 0.55, H * 0.44)));
  } else if (id === '918') {
    both(sd => { for (let k = 0; k < 4; k++) H_.push(nose(0.06, 0.05, 0.06, sd * (hw * 0.62 + (k % 2) * 0.09), zFl - 0.04 + Math.floor(k / 2) * 0.08)); });
    T_.push(tailL(W * 0.86, 0.03, 0, hw * 0.4));
  } else if (id === 'huayra-bc') {
    both(sd => { for (let k = 0; k < 3; k++) H_.push(nose(0.08, 0.06, 0.06, sd * (hw * 0.58 + k * 0.1), zFl + k * 0.03)); });
    both(sd => { for (let k = 0; k < 2; k++) T_.push(tailL(0.1, 0.1, sd * (hw * 0.55 + k * 0.14), sd * hw * 0.6)); });
    const ye = (ybR + yTopR) / 2;
    for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2 + Math.PI / 4; C_.push(cyl(0.05, 0.14, 0.08 * Math.cos(ang), ye + 0.08 * Math.sin(ang), zR - 0.04)); }
  } else if (id === 'revuelto') {
    both(sd => { H_.push(nose(0.32, 0.03, 0.1, sd * hw * 0.6, zFl, 0, { ry: sd * 0.35 })); H_.push(nose(0.03, 0.12, 0.1, sd * hw * 0.6, zFl + 0.05, -0.04)); });
    both(sd => { T_.push(tailL(0.3, 0.03, sd * hw * 0.6)); T_.push(tailL(0.03, 0.12, sd * hw * 0.6, sd * hw * 0.6, -0.03)); });
    D_.push(rb(0.26, 0.12, 0.04, 0, (ybR + yTopR) / 2 + 0.06, zR + 0.012, '#0a0a0a'));
    both(sd => D_.push(sideBox(0.05, 0.3, 0.7, sd, 0.6, H * 0.46)));
  } else {
    both(sd => H_.push(nose(0.42, 0.06, 0.14, sd * hw * 0.62, zFl)));
    T_.push(tailL(W * 0.86, 0.05, 0, hw * 0.4));
  }
  // Frontsplitter, Lufteinlass unten, Heckgitter, Außenspiegel, Kennzeichen
  D_.push(rb(W * 0.84, 0.02, 0.22, 0, yb(0) - 0.012, zF + 0.07, '#0d0d0d'));
  D_.push(rb(W * 0.46, 0.1, 0.02, 0, yb(0) + 0.08, zF - 0.008, '#050505'));
  if (id !== 'chiron-ss') {
    // dunkle Heckschürze unter der Leuchtenlinie
    const yTop = yTail(hw * 0.5) - 0.07, hP = Math.max(0.08, yTop - (ybR + 0.015));
    D_.push(rb(W * 0.8, hP, 0.02, 0, ybR + 0.015 + hP / 2, zR + 0.004, '#0b0b0c'));
  }
  const tm = st.ws + 0.035, belt = B.beltAt(tm);
  both(sd => {
    D_.push(rb(0.19, 0.085, 0.13, sd * (belt.x + 0.17), belt.y + 0.12, zAt(tm), spec.look.color));
    D_.push(rb(0.012, 0.08, 0.1, sd * (belt.x + 0.17 + 0.095), belt.y + 0.12, zAt(tm), '#0a0a0a'));
    D_.push(rb(0.12, 0.02, 0.04, sd * (belt.x + 0.06), belt.y + 0.08, zAt(tm), '#111'));
  });
  D_.push(rb(0.52, 0.11, 0.01, 0, (ybR + yTopR) / 2 - 0.05, zR + 0.02, '#e8e8e8'));
  group.add(new THREE.Mesh(mergeGeos(H_), head));
  group.add(new THREE.Mesh(mergeGeos(T_), tail));
  const detailMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.4, roughness: 0.35, clearcoat: 0.8 });
  const dm = new THREE.Mesh(mergeGeos(D_), detailMat); dm.castShadow = true; group.add(dm);
  if (C_.length) group.add(new THREE.Mesh(mergeGeos(C_), M.chrome));
  // Bugatti-Hufeisen und C-Linie
  const extras = [];
  if (spec.look.style === 'bugatti' || spec.look.style === 'veyron') {
    const yg = (yb(0) + surfY(0, 0)) / 2 + 0.01;
    const grille = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.026, 8, 20, Math.PI * 1.6), M.chrome);
    grille.rotation.z = Math.PI * 0.7; grille.position.set(0, yg, zF - 0.014);
    group.add(grille);
    const gin = new THREE.Mesh(new THREE.CircleGeometry(0.125, 20), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.6 }));
    gin.rotation.y = Math.PI; gin.position.set(0, yg, zF - 0.006); group.add(gin);
    if (id !== 'veyron-ss') {
      // C-Linie: Bogen entlang der Seitenfläche (nach vorn offen)
      const zc = -a + wb * 0.43, yc = H * 0.35, Rc = H * 0.22;
      const cMat = new THREE.MeshPhysicalMaterial({ color: spec.look.accent, metalness: 0.9, roughness: 0.2, clearcoat: 0.5 });
      for (const s of [1, -1]) {
        const pts = [];
        for (let i = 0; i <= 24; i++) {
          const th = (105 - 210 * i / 24) * Math.PI / 180;
          const z = zc + Rc * Math.cos(th) * 1.2, y = yc + Rc * Math.sin(th);
          pts.push(new THREE.Vector3(s * (sideX(tAt(z), y) + 0.006), y, z));
        }
        const cl = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.016, 6, false), cMat);
        group.add(cl);
      }
    }
  }
  if (spec.look.style === 'amg') {
    extras.push(box(0.26, 0.2, 1.3, 0, B.roofAt(0.5) + 0.08, zAt(0.5), spec.look.color));
    extras.push(box(0.03, 0.3, 1.2, 0, surfY(0, 0.82) + 0.14, zAt(0.82), spec.look.color));
  }
  if (spec.look.style === 'porsche') {
    for (const s of [1, -1]) extras.push(box(0.1, 0.06, 0.1, s * 0.22, surfY(0.22, 0.7) + 0.02, zAt(0.7), '#333'));
  }
  if (spec.look.style === 'lmp') {
    extras.push(box(0.03, 0.32, 1.3, hw * 0.6, surfY(hw * 0.6, 0.86) + 0.12, zAt(0.86), spec.look.color));
    extras.push(box(0.03, 0.32, 1.3, -hw * 0.6, surfY(hw * 0.6, 0.86) + 0.12, zAt(0.86), spec.look.color));
  }
  if (extras.length) { const em = new THREE.Mesh(mergeGeos(extras), new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.3, clearcoat: 1 })); em.castShadow = true; group.add(em); }
  // Heckflügel
  let wing = null;
  const wingType = spec.look.wing;
  if (wingType) {
    wing = new THREE.Group();
    const big = wingType === 'longtail' || wingType === 'lmp' || wingType === 'f1';
    const span = W * (big ? 0.92 : 0.78), chord = big ? 0.42 : 0.3;
    const pg = paint(new THREE.BoxGeometry(span, 0.035, chord), '#ffffff');
    const plane = new THREE.Mesh(pg, wingType === 'active' ? bodyMat : accentMat);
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
      wing.position.set(0, surfY(0, tAt(zR - 0.35)) + 0.42, zR - 0.35);
    } else {
      wing.position.set(0, surfY(0, 0.95) + 0.025, zR - 0.22);
    }
    wing.userData.active = wingType === 'active' || wingType === 'small' || wingType === 'flaps';
    wing.userData.baseY = wing.position.y;
    group.add(wing);
  }
  // Auspuff
  if (id !== 'huayra-bc') {
    const exh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.15, 14, 1, true), M.chrome);
    exh.rotation.x = Math.PI / 2; exh.position.set(0, ybR + 0.12, zR - 0.02); group.add(exh);
  }
  // Räder
  const wg = wheelGeos(r, wheelW, spec.look.rim || '#c0c3c8', spec.look.style === 'bugatti' ? 10 : 5, { caliper: spec.look.caliper || (spec.look.style === 'porsche' ? '#e8c21a' : '#c21d1d'), style: spec.look.style === 'bugatti' ? 'many' : spec.look.style === 'lambo' || spec.look.style === 'pagani' ? 'y' : 'twin' });
  const wheels = [];
  for (const [z, s, front] of [[-a, 1, true], [-a, -1, true], [b, 1, false], [b, -1, false]]) {
    const pivot = new THREE.Group();
    pivot.position.set(s * xWheel, r, z);
    const spin = new THREE.Group();
    const tm2 = new THREE.Mesh(wg.tire, M.tire), rm = new THREE.Mesh(wg.rim, M.wheel);
    tm2.castShadow = true; rm.castShadow = true;
    spin.add(tm2); spin.add(rm);
    if (s < 0) spin.scale.x = -1;
    pivot.add(spin);
    const cal = new THREE.Mesh(wg.caliper, M.vc); if (s < 0) cal.scale.x = -1;
    pivot.add(cal);
    group.add(pivot);
    wheels.push({ pivot, spin, front, side: s });
  }
  // Scheinwerferlicht (Spotlights, nachts)
  const lights = makeHeadlights(group, zF, surfY(hw * 0.6, tAt(zFl)) - 0.03, hw);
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

// ---------- Lkw (Spieler)
function buildTruck(spec) {
  const M = mats();
  const group = new THREE.Group();
  const { W } = spec.dims;
  const wb = spec.wheelbase;
  const a = wb * (1 - spec.wf), b = wb * spec.wf;
  const r = spec.tire.r;
  const hw = W / 2;
  const cabCol = spec.look.color, acc = spec.look.accent;
  const parts = [], glass = [], chrome = [], dark = [];
  const us = spec.truck.cab === 'us';
  let zFront;
  if (us) {
    // Langhauber (Kenworth-Stil)
    zFront = -a - 1.62;
    parts.push(paint(roundBox(W * 0.84, 1.15, 2.5, 0.28, 0, 1.62, -a - 0.32, 0.12), cabCol));     // Motorhaube
    chrome.push(paint(roundBox(W * 0.6, 1.08, 0.12, 0.04, 0, 1.68, zFront + 0.02, 0.02), '#d8d8d8')); // Kühlergrill
    for (let i = 0; i < 9; i++) dark.push(box(W * 0.52, 0.03, 0.02, 0, 1.24 + i * 0.105, zFront - 0.045, '#222'));
    chrome.push(box(W * 1.0, 0.38, 0.3, 0, 0.92, zFront - 0.08, '#e6e6e6'));                          // Stoßfänger
    for (const s of [1, -1]) {
      // Kotflügel über den Lenkrädern
      const fg = new THREE.CylinderGeometry(r + 0.12, r + 0.12, 0.5, 18, 1, true, 0, Math.PI); fg.rotateZ(Math.PI / 2); fg.translate(s * (hw - 0.25), r, -a);
      parts.push(paint(fg, cabCol));
      chrome.push(paint(new THREE.CylinderGeometry(0.17, 0.17, 0.9, 14).translate(s * (hw - 0.05), 2.0, -a + 0.75), '#d0d0d0')); // Luftfilter
      chrome.push(paint(new THREE.CylinderGeometry(0.28, 0.28, 1.5, 16).rotateX(Math.PI / 2).translate(s * (hw - 0.2), 0.95, -a + 1.9), '#dcdcdc')); // Tanks
    }
    parts.push(paint(roundBox(W, 2.05, 1.95, 0.14, 0, 2.32, -a + 1.95, 0.06), cabCol));             // Kabine
    parts.push(paint(roundBox(W, 2.45, 1.7, 0.14, 0, 2.52, -a + 3.75, 0.06), cabCol));              // Schlafkabine
    dark.push(box(W * 1.02, 0.22, 1.2, 0, 1.05, -a + 1.95, '#2a2a2a'));                              // Trittbretter
    chrome.push(paint(roundBox(W * 1.08, 1.05, 0.14, 0.05, 0, 1.25, zFront - 0.3, 0.03), '#cfcfcf'));    // Bullbar
    glass.push(rb(W * 0.86, 0.78, 0.05, 0, 2.86, -a + 1.0, '#000', { rx: -0.3 }));
    for (const s of [1, -1]) glass.push(box(0.04, 0.72, 0.95, s * (hw + 0.005), 2.86, -a + 1.85, '#000'));
    for (const s of [1, -1]) { dark.push(box(0.08, 0.55, 0.22, s * (hw + 0.32), 2.75, -a + 1.15, '#1a1a1a')); dark.push(box(0.32, 0.04, 0.04, s * (hw + 0.15), 3.0, -a + 1.15, '#1a1a1a')); }
    for (const s of [1, -1]) chrome.push(paint(new THREE.CylinderGeometry(0.09, 0.09, 2.7, 12).translate(s * hw * 0.95, 3.35, -a + 2.85), '#d8d8d8')); // Auspuff
  } else {
    // Frontlenker (EU)
    zFront = -a - 1.25;
    parts.push(paint(roundBox(W, 2.6, 2.3, 0.16, 0, 2.38, -a - 0.1, 0.07), cabCol));
    parts.push(paint(roundBox(W * 0.96, 0.5, 1.7, 0.18, 0, 3.86, -a + 0.15, 0.1), cabCol));          // Dachspoiler
    dark.push(box(W * 0.99, 0.46, 0.3, 0, 0.92, zFront + 0.1, '#2a2a2a'));                             // Stoßfänger
    dark.push(box(W * 0.72, 0.8, 0.04, 0, 1.68, zFront - 0.008, '#151515'));                           // Kühlergrill
    for (let i = 0; i < 4; i++) chrome.push(box(W * 0.68, 0.04, 0.02, 0, 1.4 + i * 0.18, zFront - 0.03, '#bbb'));
    parts.push(box(W * 0.94, 0.14, 0.3, 0, 3.56, zFront - 0.1, acc));                                  // Sonnenblende
    glass.push(rb(W * 0.88, 1.0, 0.04, 0, 2.95, zFront - 0.006, '#000', { rx: -0.05 }));
    for (const s of [1, -1]) {
      glass.push(box(0.04, 0.8, 1.0, s * (hw + 0.004), 2.9, zFront + 0.8, '#000'));
      dark.push(box(0.1, 0.5, 0.2, s * (hw + 0.28), 2.75, zFront + 0.25, '#1a1a1a'));                  // Spiegel
      dark.push(box(0.3, 0.04, 0.04, s * (hw + 0.13), 2.98, zFront + 0.25, '#1a1a1a'));
      dark.push(box(0.55, 0.06, 0.28, s * (hw - 0.3), 0.66, zFront + 1.0, '#222'));                    // Stufen
      dark.push(box(0.55, 0.06, 0.28, s * (hw - 0.3), 0.36, zFront + 1.0, '#222'));
      parts.push(box(0.04, 2.2, 0.5, s * (hw - 0.02), 2.4, -a + 1.3, cabCol));                        // Windleitbleche
      parts.push(box(0.04, 0.55, 2.2, s * (hw - 0.05), 0.9, -a + 2.4, cabCol));                       // Seitenverkleidung
    }
    chrome.push(paint(new THREE.CylinderGeometry(0.3, 0.3, 1.3, 16).rotateX(Math.PI / 2).translate(hw - 0.4, 0.9, -a + 2.4), '#c8c8c8')); // Tank
  }
  dark.push(box(W * 0.55, 0.3, wb + 2.6, 0, 0.95, (b - a) / 2 + 0.5, '#1a1a1a'));                    // Rahmen
  dark.push(box(W * 0.8, 0.12, 1.2, 0, 1.18, b, '#202020'));                                          // Sattelplatte
  for (const s of [1, -1]) dark.push(box(0.6, 0.05, 2.3, s * (hw - 0.3), r * 2 + 0.12, b, '#141414')); // Kotflügel hinten
  const cab = new THREE.Mesh(mergeGeos(parts), new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.4, roughness: 0.35, clearcoat: 0.8 }));
  cab.castShadow = true; cab.receiveShadow = true;
  group.add(cab);
  group.add(new THREE.Mesh(mergeGeos(glass), M.glass));
  const dm = new THREE.Mesh(mergeGeos(dark), M.vc); dm.castShadow = true; group.add(dm);
  group.add(new THREE.Mesh(mergeGeos(chrome), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 1 })));
  const head = lightMat('#ffffff', 2.5), tail = lightMat('#ff1010', 1.2);
  group.add(new THREE.Mesh(mergeGeos([box(0.36, 0.16, 0.06, hw * 0.74, 1.08, zFront - 0.05, '#fff'), box(0.36, 0.16, 0.06, -hw * 0.74, 1.08, zFront - 0.05, '#fff')]), head));
  // Räder Zugmaschine (Vorderachse + Tandem)
  const wg = wheelGeos(r, 0.3, '#d9d9d9', 10, { style: 'many', rimR: 0.62, concave: 0.08, caliper: '#333' });
  const wheels = [];
  const axles = [[-a, true], [b - 0.65, false], [b + 0.65, false]];
  const mkWheel = (parent, x, z, s, front, list) => {
    const pivot = new THREE.Group(); pivot.position.set(x, r, z);
    const spin = new THREE.Group();
    const t1 = new THREE.Mesh(wg.tire, M.tire), r1 = new THREE.Mesh(wg.rim, M.wheel);
    t1.castShadow = true; spin.add(t1); spin.add(r1);
    if (s < 0) spin.scale.x = -1;
    pivot.add(spin); parent.add(pivot); list.push({ pivot, spin, front, side: s });
  };
  for (const [z, front] of axles) for (const s of [1, -1]) mkWheel(group, s * (hw - 0.22), z, s, front, wheels);
  // Anhänger (eigene Gruppen, Position wird aus der Physik gesetzt)
  const trailers = [];
  for (const t of spec.truck.trailers) {
    const tg = new THREE.Group();
    const tpp = [], tdark = [], tmet = [];
    const len = t.len;
    // Koordinaten: Achse bei z=0, Kupplung bei z=-axleBack, Heck bei z=len-axleBack
    const z0 = -t.axleBack - 0.4, z1 = len - t.axleBack - 0.4, zm = (z0 + z1) / 2;
    if (t.kind === 'curtain') {
      tpp.push(paint(roundBox(W, 2.75, len, 0.05, 0, 2.6, zm, 0.03), t.color));
      tmet.push(box(W * 1.012, 0.1, len, 0, 3.95, zm, '#a8abb0'));
      tdark.push(box(W * 1.01, 0.22, len, 0, 1.15, zm, '#333'));
      for (let zz = z0 + 1.2; zz < z1 - 0.5; zz += 1.25) tdark.push(box(W * 1.008, 2.6, 0.05, 0, 2.6, zz, '#888c92'));
      tmet.push(box(W * 1.01, 2.8, 0.08, 0, 2.6, z1 - 0.02, '#9a9da2'));
      tdark.push(box(0.03, 2.6, 0.02, 0, 2.6, z1 + 0.025, '#222'));
    } else {
      tpp.push(paint(roundBox(W, 1.6, len - 0.4, 0.05, 0, 2.0, zm, 0.03), t.color));
      tdark.push(box(W * 0.96, 0.1, len - 0.6, 0, 2.82, zm, '#6b5a46'));
      for (let zz = z0 + 0.6; zz < z1 - 0.4; zz += 0.9) tmet.push(box(W * 1.01, 1.55, 0.06, 0, 2.0, zz, '#8a8d92'));
    }
    tdark.push(box(W * 0.5, 0.3, len, 0, 1.05, zm, '#222'));
    for (const s of [1, -1]) {
      tmet.push(box(0.04, 0.07, Math.max(1, len * 0.4), s * (hw - 0.06), 0.82, z0 + len * 0.35, '#9a9a9a')); // Seitenschutz
      tdark.push(box(0.55, 0.05, 4.0, s * (hw - 0.3), r * 2 + 0.1, 0, '#141414'));                     // Kotflügel
    }
    tdark.push(box(W * 0.9, 0.12, 0.1, 0, 0.55, z1 + 0.05, '#b01818'));                                // Unterfahrschutz
    if (t.dolly) tdark.push(box(0.15, 0.15, t.dolly + 1.5, 0, 0.9, z0 - (t.dolly) / 2, '#333'));
    const tm = new THREE.Mesh(mergeGeos(tpp), M.vc); tm.castShadow = true; tm.receiveShadow = true; tg.add(tm);
    const tdm = new THREE.Mesh(mergeGeos(tdark), M.vc); tdm.castShadow = true; tg.add(tdm);
    tg.add(new THREE.Mesh(mergeGeos(tmet), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.7 })));
    const tw = [];
    const axZ = t.dolly ? [z0 - t.dolly + 0.2, z0 - t.dolly + 1.5, -0.65, 0.65] : [-1.3, 0, 1.3];
    for (const z of axZ) for (const s of [1, -1]) mkWheel(tg, s * (hw - 0.22), z, s, false, tw);
    const rl = new THREE.Mesh(mergeGeos([box(0.3, 0.12, 0.05, hw * 0.8, 1.2, z1 + 0.04, '#f00'), box(0.3, 0.12, 0.05, -hw * 0.8, 1.2, z1 + 0.04, '#f00')]), tail);
    tg.add(rl);
    trailers.push({ group: tg, wheels: tw });
  }
  const lights = makeHeadlights(group, zFront, 1.2, hw);
  return { group, wheels, wing: null, headMat: head, tailMat: tail, bodyMat: null, lights, len: spec.dims.L, zF: zFront - 0.2, zR: b + 1.5, trailers };
}

// ---------- Verkehrsfahrzeuge (Vertex-Farben + Tönungs-Kennung, für InstancedMesh mit Instanzfarbe)
const T_PAINT = { c: [1, 1, 1], tint: 1 }, T_GLASS = { c: [0.05, 0.06, 0.075], tint: -1 }, T_BLACK = { c: [0.035, 0.035, 0.038], tint: 0 };
const T_UNDER = { c: [0.03, 0.03, 0.03], tint: 0 }, T_WELL = { c: [0.014, 0.014, 0.014], tint: 0 }, T_PLAST = { c: [0.06, 0.06, 0.064], tint: 0 };

// Verkehrsrad: Reifen + Felgenschüssel (Metall), Achse X, Außenseite +x
function trafficWheel(r, w, x, y, z, side, near) {
  const parts = [];
  const segs = near ? 16 : 10;
  const tire = near ? tireGeo(r, w, segs, 0.66) : new THREE.CylinderGeometry(r, r, w, segs, 1).rotateZ(Math.PI / 2);
  parts.push(tp(tire, [0.03, 0.03, 0.03], 0));
  const ri = r * 0.66;
  const dish = new THREE.LatheGeometry([new THREE.Vector2(ri * 1.0, w * 0.42), new THREE.Vector2(ri * 0.88, w * 0.46), new THREE.Vector2(ri * 0.35, w * 0.38), new THREE.Vector2(ri * 0.12, w * 0.44), new THREE.Vector2(0.001, w * 0.44)], segs);
  dish.rotateZ(-Math.PI / 2);
  parts.push(tp(dish, [0.55, 0.56, 0.58], 3));
  const out = parts.map(g => { if (side < 0) g.scale(-1, 1, 1); g.translate(x, y, z); return g; });
  // Spiegelung dreht die Wicklung: Indizes umkehren
  if (side < 0) for (const g of out) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
  return out;
}

export function buildTrafficTypes() {
  const types = [];
  const car = (name, o) => {
    const { L, W, H, r } = o, hw = W / 2;
    const zF = -L / 2, zR = L / 2, zFa = zF + o.ohF, zRa = zFa + o.wb;
    const clear = o.clear ?? 0.15;
    const xw = hw - (o.inset ?? 0.2), ww = o.ww ?? 0.22;
    const A0 = { z: zFa, r, R: r + 0.05 }, A1 = { z: zRa, r, R: r + 0.05 };
    const yC = prof(o.top.map(([t, f]) => [t, f * H]));
    const g = o.gh;
    const mk = (near) => buildBody({
      zF, zR, tint: true,
      axles: [{ ...A0 }, { ...A1 }], xIn: xw - ww / 2 - 0.06,
      yb: prof([[0, clear + 0.14], [0.05, clear + 0.05], [0.12, clear], [0.88, clear], [0.95, clear + 0.05], [1, clear + 0.14]]),
      wS: prof([[0, hw * 0.86], [0.035, hw * 0.95], [0.1, hw], [0.9, hw], [0.97, hw * 0.96], [1, hw * (o.tailW ?? 0.9)]]),
      yWide: () => clear + (o.wide ?? 0.42),
      yC, crown: () => o.crown ?? 0.04,
      pods: [],
      rc: o.rc ?? 0.07, rcy: o.rcy ?? 0.06, tumble: o.tumble ?? 0.035, tuck: 0.06, skirt: o.skirt || 0, lipT: 0.025, fenderMin: 0.05,
      gh: {
        ws: g.ws, roofA: g.roofA, roofB: g.roofB, rear: g.rear, sideEnd: g.sideEnd, pillars: g.pillars,
        bw: prof([[g.ws, hw * g.bw[0]], [g.rear, hw * g.bw[1]]]), tw: prof([[g.ws, hw * g.tw[0]], [g.roofB, hw * g.tw[1]], [g.rear, hw * g.tw[2]]]),
        yRoof: prof(g.roof.map(([t, f]) => [t, f * H])), crown: g.crown ?? 0.04, rc: g.rc ?? 0.09, rcy: 0.8, bulge: 0.015, wsPow: g.wsPow || 1, rwPow: g.rwPow || 1,
      },
      colors: { paint: T_PAINT, glass: T_GLASS, under: T_UNDER, well: T_WELL, skirt: o.skirt ? T_PLAST : T_PAINT, bPillar: T_BLACK, aPillar: o.aPillar || T_PAINT, cPillar: o.cPillar || T_PAINT, rearWin: o.rearWin || T_GLASS, roof: o.roofC || T_PAINT },
      res: near ? { n: 24, body: 7, arch: 8, gs: 3, gc: 3, gr: 4, bend: 0.05 } : { n: 12, body: 4, arch: 5, gs: 2, gc: 2, gr: 3, crisp: false },
    });
    const Bn = mk(true), Bf = mk(false);
    const extras = (B, near) => {
      const p = [B.geo];
      for (const z of [zFa, zRa]) for (const s of [1, -1]) p.push(...trafficWheel(r, ww, s * xw, r, z, s, near));
      const yF = B.topY(hw * 0.62, 0.02) - 0.07;
      // Kühlergrill, Kennzeichen vorn/hinten, Spiegel
      p.push(tp(new THREE.BoxGeometry(W * 0.42, o.grilleH ?? 0.12, 0.02).translate(0, yF - 0.06, zF - 0.006), [0.03, 0.03, 0.035], 0));
      p.push(tp(new THREE.BoxGeometry(0.5, 0.11, 0.012).translate(0, clear + 0.2, zF - 0.012), [0.85, 0.85, 0.85], 0));
      p.push(tp(new THREE.BoxGeometry(0.5, 0.11, 0.012).translate(0, (B.geomAt(1).yb + B.topY(0, 1)) / 2 - 0.02, zR + 0.008), [0.85, 0.85, 0.85], 0));
      if (near) {
        const tm = g.ws + (g.roofA - g.ws) * 0.15, belt = B.beltAt(tm);
        for (const s of [1, -1]) p.push(tp(new THREE.BoxGeometry(0.18, 0.11, 0.1).translate(s * (belt.x + 0.14), belt.y + 0.08, B.zAt(tm)), [1, 1, 1], 1));
      }
      return mergeTinted(p);
    };
    const geo = extras(Bn, true), geoFar = extras(Bf, false);
    const headY = Bn.topY(hw * 0.62, 0.02) - 0.07, tailY = Bn.topY(hw * 0.66, 0.985) - 0.08;
    const lights = mergeGeos([
      box(0.32, 0.09, 0.08, hw * 0.64, headY, zF + 0.035, '#fff6e0'), box(0.32, 0.09, 0.08, -hw * 0.64, headY, zF + 0.035, '#fff6e0'),
      box(0.34, 0.1, 0.06, hw * 0.68, tailY, zR - 0.015, '#ff1a10'), box(0.34, 0.1, 0.06, -hw * 0.68, tailY, zR - 0.015, '#ff1a10'),
    ]);
    types.push({ name, L, W, H, geo, geoFar, lights, headY, tailY });
  };
  car('limousine', {
    L: 4.8, W: 1.84, H: 1.45, r: 0.33, wb: 2.85, ohF: 0.92, clear: 0.14,
    top: [[0, 0.46], [0.04, 0.56], [0.13, 0.64], [0.3, 0.69], [0.55, 0.705], [0.79, 0.72], [0.95, 0.72], [1, 0.66]],
    gh: { ws: 0.3, roofA: 0.45, roofB: 0.67, rear: 0.8, sideEnd: 0.74, pillars: [[0.545, 0.565]], bw: [0.86, 0.84], tw: [0.74, 0.72, 0.68], roof: [[0.3, 0.97], [0.45, 1], [0.56, 1.005], [0.67, 0.99], [0.8, 0.95]] },
  });
  car('kompakt', {
    L: 4.25, W: 1.79, H: 1.47, r: 0.32, wb: 2.62, ohF: 0.86, clear: 0.14, tailW: 0.94,
    top: [[0, 0.44], [0.05, 0.55], [0.14, 0.62], [0.28, 0.67], [0.6, 0.69], [0.92, 0.7], [1, 0.66]],
    gh: { ws: 0.28, roofA: 0.43, roofB: 0.83, rear: 0.97, sideEnd: 0.88, pillars: [[0.565, 0.585]], bw: [0.86, 0.84], tw: [0.75, 0.73, 0.66], roof: [[0.28, 0.97], [0.43, 1], [0.6, 1.005], [0.83, 0.98], [0.97, 0.78]], rwPow: 0.8 },
  });
  car('kombi', {
    L: 4.9, W: 1.85, H: 1.5, r: 0.33, wb: 2.85, ohF: 0.92, clear: 0.14, tailW: 0.94,
    top: [[0, 0.45], [0.04, 0.55], [0.13, 0.62], [0.29, 0.67], [0.6, 0.69], [0.93, 0.7], [1, 0.66]],
    gh: { ws: 0.29, roofA: 0.43, roofB: 0.92, rear: 0.99, sideEnd: 0.925, pillars: [[0.53, 0.55], [0.75, 0.77]], bw: [0.86, 0.84], tw: [0.75, 0.74, 0.7], roof: [[0.29, 0.97], [0.43, 1], [0.7, 1.0], [0.92, 0.985], [0.99, 0.86]] },
  });
  car('suv', {
    L: 4.75, W: 1.93, H: 1.72, r: 0.38, wb: 2.85, ohF: 0.9, clear: 0.21, skirt: 0.2, inset: 0.22, ww: 0.24, wide: 0.5, tailW: 0.94,
    top: [[0, 0.46], [0.04, 0.56], [0.13, 0.62], [0.3, 0.65], [0.6, 0.665], [0.93, 0.675], [1, 0.62]],
    gh: { ws: 0.3, roofA: 0.43, roofB: 0.9, rear: 0.98, sideEnd: 0.9, pillars: [[0.535, 0.56], [0.74, 0.76]], bw: [0.87, 0.85], tw: [0.77, 0.76, 0.72], roof: [[0.3, 0.97], [0.43, 1], [0.7, 1.0], [0.9, 0.985], [0.98, 0.88]] },
  });
  car('transporter', {
    L: 5.9, W: 2.0, H: 2.5, r: 0.36, wb: 3.66, ohF: 0.95, clear: 0.18, inset: 0.21, ww: 0.23, wide: 0.6, tailW: 0.98, rc: 0.08, crown: 0.03, tumble: 0.02,
    top: [[0, 0.3], [0.04, 0.37], [0.1, 0.42], [0.14, 0.46], [0.5, 0.465], [1, 0.465]],
    gh: { ws: 0.135, roofA: 0.245, roofB: 0.985, rear: 0.999, sideEnd: 0.33, bw: [0.9, 0.92], tw: [0.86, 0.9, 0.9], roof: [[0.135, 0.9], [0.245, 1], [0.6, 1.0], [0.985, 0.995], [0.999, 0.99]], crown: 0.05, rc: 0.12 },
    rearWin: T_PAINT,
  });
  // Lkw (Sattelzug) und Bus
  types.push(buildSemi());
  types.push(buildBus());
  return types;
}

// Sattelzug: Fahrerhaus (Lack = Instanzfarbe), Plane (eigene Farbe aus der Instanzfarbe abgeleitet)
function buildSemi() {
  const W = 2.55, hw = W / 2;
  const zc = -8.25;
  const mk = (near) => {
    const p = [];
    // Fahrerhaus
    p.push(tp(roundBox(2.5, 2.55, 2.25, 0.16, 0, 1.05 + 2.55 / 2, zc + 1.125, 0.07), [1, 1, 1], 1));
    p.push(tp(roundBox(2.4, 0.42, 1.75, 0.2, 0, 3.8, zc + 1.2, 0.1), [1, 1, 1], 1));
    p.push(tp(new THREE.BoxGeometry(2.2, 1.0, 0.04).rotateX(-0.05).translate(0, 2.88, zc - 0.006), [0.05, 0.06, 0.075], -1));
    p.push(tp(new THREE.BoxGeometry(1.85, 0.72, 0.04).translate(0, 1.72, zc - 0.008), [0.03, 0.03, 0.035], 0));
    p.push(tp(new THREE.BoxGeometry(2.48, 0.44, 0.3).translate(0, 0.92, zc + 0.1), [0.08, 0.08, 0.085], 0));
    p.push(tp(new THREE.BoxGeometry(2.3, 0.13, 0.28).translate(0, 3.48, zc - 0.1), [1, 1, 1], 1));
    for (const s of [1, -1]) {
      p.push(tp(new THREE.BoxGeometry(0.03, 0.78, 0.95).translate(s * (hw - 0.025), 2.85, zc + 0.78), [0.05, 0.06, 0.075], -1));
      p.push(tp(new THREE.BoxGeometry(0.09, 0.5, 0.18).translate(s * 1.5, 2.7, zc + 0.22), [0.05, 0.05, 0.055], 0));
      p.push(tp(new THREE.BoxGeometry(0.28, 0.04, 0.04).translate(s * 1.36, 2.95, zc + 0.22), [0.05, 0.05, 0.055], 0));
      p.push(tp(new THREE.BoxGeometry(0.04, 2.2, 0.45).translate(s * 1.23, 2.3, zc + 2.45), [1, 1, 1], 1));
      p.push(tp(new THREE.BoxGeometry(0.04, 0.5, 1.7).translate(s * 1.18, 0.9, -5.2), [1, 1, 1], 1));
      p.push(tp(new THREE.BoxGeometry(0.6, 0.05, 1.2).translate(s * 0.98, 1.12, -3.55), [0.05, 0.05, 0.05], 0));
    }
    // Rahmen, Tank, Sattelplatte
    p.push(tp(new THREE.BoxGeometry(0.9, 0.3, 6.6).translate(0, 0.95, -5.0), [0.06, 0.06, 0.06], 0));
    p.push(tp(new THREE.CylinderGeometry(0.3, 0.3, 1.2, near ? 14 : 8).rotateX(Math.PI / 2).translate(0.82, 0.85, -5.4), [0.6, 0.62, 0.64], 3));
    p.push(tp(new THREE.BoxGeometry(1.0, 0.1, 1.0).translate(0, 1.16, -3.6), [0.05, 0.05, 0.05], 0));
    // Auflieger (Plane)
    p.push(tp(roundBox(2.55, 2.72, 13.6, 0.04, 0, 1.28 + 1.36, 1.45, 0.03), [1, 1, 1], 2));
    p.push(tp(new THREE.BoxGeometry(2.57, 0.1, 13.6).translate(0, 3.98, 1.45), [0.55, 0.56, 0.58], 3));
    p.push(tp(new THREE.BoxGeometry(2.57, 0.2, 13.6).translate(0, 1.22, 1.45), [0.12, 0.12, 0.13], 0));
    p.push(tp(new THREE.BoxGeometry(2.57, 2.8, 0.08).translate(0, 2.62, 8.22), [0.45, 0.46, 0.48], 3));
    p.push(tp(new THREE.BoxGeometry(0.03, 2.6, 0.02).translate(0, 2.62, 8.27), [0.05, 0.05, 0.05], 0));
    p.push(tp(new THREE.BoxGeometry(1.0, 0.25, 12.4).translate(0, 1.0, 2.0), [0.06, 0.06, 0.06], 0));
    p.push(tp(new THREE.BoxGeometry(2.3, 0.12, 0.1).translate(0, 0.55, 8.2), [0.5, 0.06, 0.05], 0));
    for (const s of [1, -1]) {
      p.push(tp(new THREE.BoxGeometry(0.04, 0.07, 5.0).translate(s * 1.22, 0.82, 0.8), [0.5, 0.5, 0.52], 3));
      p.push(tp(new THREE.BoxGeometry(0.12, 0.95, 0.12).translate(s * 0.8, 0.62, -3.0), [0.06, 0.06, 0.06], 0));
      p.push(tp(new THREE.BoxGeometry(0.56, 0.05, 4.2).translate(s * 0.98, 1.12, 5.9), [0.05, 0.05, 0.05], 0));
    }
    for (const [z, wide] of [[-7.35, 0.32], [-3.55, 0.55], [4.6, 0.38], [5.9, 0.38], [7.2, 0.38]]) for (const s of [1, -1]) p.push(...trafficWheel(0.52, wide, s * (hw - 0.05 - wide / 2), 0.52, z, s, near));
    return mergeTinted(p);
  };
  const lights = mergeGeos([
    box(0.34, 0.15, 0.06, 0.92, 1.0, zc - 0.07, '#fff6e0'), box(0.34, 0.15, 0.06, -0.92, 1.0, zc - 0.07, '#fff6e0'),
    box(0.3, 0.14, 0.05, 1.0, 1.15, 8.28, '#ff1a10'), box(0.3, 0.14, 0.05, -1.0, 1.15, 8.28, '#ff1a10'),
    box(0.06, 0.06, 0.04, 1.25, 3.9, 8.27, '#ff1a10'), box(0.06, 0.06, 0.04, -1.25, 3.9, 8.27, '#ff1a10'),
  ]);
  return { name: 'sattelzug', L: 16.5, W, H: 4.0, geo: mk(true), geoFar: mk(false), lights, truck: true, cabTint: true, headY: 1.0, tailY: 1.15 };
}

// Stadtbus (Niederflur): große Fensterbänder mit Säulen, steile Frontscheibe, Türen rechts, Dachaufbau
function buildBus() {
  const L = 12, W = 2.55, H = 3.1, hw = W / 2, r = 0.5;
  const zF = -L / 2, zR = L / 2, zFa = zF + 2.7, zRa = zFa + 5.85;
  const pillars = [];
  for (let z = zF + 1.3; z < zR - 0.8; z += 1.35) { const t = (z - zF) / L; pillars.push([t, t + 0.09 / L]); }
  const mk = (near) => {
    const B = buildBody({
      zF, zR, tint: true,
      axles: [{ z: zFa, r, R: r + 0.06 }, { z: zRa, r, R: r + 0.06 }], xIn: hw - 0.42,
      yb: prof([[0, 0.38], [0.02, 0.32], [0.98, 0.32], [1, 0.4]]),
      wS: prof([[0, hw * 0.97], [0.012, hw], [0.99, hw], [1, hw * 0.98]]),
      yWide: () => 1.0, yC: prof([[0, 0.95], [0.03, 1.12], [1, 1.14]]), crown: () => 0.01, pods: [],
      rc: 0.05, rcy: 0.05, tumble: 0.012, tuck: 0.02, skirt: 0, lipT: 0.02, fenderMin: 0.06, sill: 0.02,
      gh: {
        ws: 0.003, roofA: 0.02, roofB: 0.996, rear: 0.9995, sideEnd: 0.985, pillars,
        bw: () => hw - 0.012 - 0.05 - 0.02, tw: () => hw - 0.012 - 0.05 - 0.05, yRoof: prof([[0.003, H * 0.97], [0.02, H], [1, H]]), crown: 0.07, rc: 0.2, rcy: 0.9, bulge: 0, wsPow: 0.7,
      },
      colors: { paint: T_PAINT, glass: T_GLASS, under: T_UNDER, well: T_WELL, skirt: T_PAINT, bPillar: T_BLACK, aPillar: T_BLACK, cPillar: T_PAINT, rail: T_PAINT, rearWin: T_GLASS },
      res: near ? { n: 40, body: 5, arch: 8, gs: 3, gc: 3, gr: 3 } : { n: 14, body: 3, arch: 4, gs: 2, gc: 2, gr: 2, crisp: false },
    });
    const p = [B.geo];
    // Türen (rechts, Glas bis unten), Zielanzeige-Rahmen, Dach-Klimaanlage, Stoßfänger
    for (const z of [zF + 0.75, zF + 5.6, zF + 9.1]) {
      p.push(tp(new THREE.BoxGeometry(0.02, 1.95, 1.15).translate(hw + 0.004, 0.42 + 0.975, z), [0.05, 0.06, 0.075], -1));
      p.push(tp(new THREE.BoxGeometry(0.025, 2.0, 0.035).translate(hw + 0.006, 1.4, z), [0.04, 0.04, 0.04], 0));
    }
    p.push(tp(roundBox(1.7, 0.28, 3.4, 0.12, 0, H + 0.12, -1.2, 0.06), [0.92, 0.92, 0.92], 0));
    p.push(tp(new THREE.BoxGeometry(2.5, 0.3, 0.12).translate(0, 0.5, zF + 0.02), [0.06, 0.06, 0.065], 0));
    p.push(tp(new THREE.BoxGeometry(2.5, 0.3, 0.12).translate(0, 0.52, zR - 0.02), [0.06, 0.06, 0.065], 0));
    for (const z of [zFa, zRa]) for (const s of [1, -1]) p.push(...trafficWheel(r, 0.3, s * (hw - 0.22), r, z, s, near));
    return mergeTinted(p);
  };
  const lights = mergeGeos([
    box(0.3, 0.14, 0.05, 0.92, 0.78, zF - 0.01, '#fff6e0'), box(0.3, 0.14, 0.05, -0.92, 0.78, zF - 0.01, '#fff6e0'),
    box(0.25, 0.3, 0.05, 1.05, 0.95, zR + 0.01, '#ff1a10'), box(0.25, 0.3, 0.05, -1.05, 0.95, zR + 0.01, '#ff1a10'),
    box(1.9, 0.22, 0.03, 0, H - 0.2, zF + 0.02, '#ffa21a'),
  ]);
  return { name: 'bus', L, W, H: 3.2, geo: mk(true), geoFar: mk(false), lights, truck: true, bus: true, headY: 0.78, tailY: 0.95 };
}

// Material für Verkehrsfahrzeuge: Instanzfarbe nur auf Lack (tint 1) bzw. abgeleitete Planenfarbe (tint 2);
// Glas spiegelt (glatt), Metall glänzt, Kunststoff/Reifen matt
export function trafficMaterial() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float tint;\nvarying float vTint;')
      .replace('#include <color_vertex>', `
        vColor = vec4(1.0);
        #ifdef USE_COLOR
          vColor.rgb *= color;
        #endif
        vTint = tint;
        #ifdef USE_INSTANCING_COLOR
        {
          vec3 ic = instanceColor.rgb;
          float h = fract(sin(dot(ic, vec3(12.9898, 78.233, 37.719)) * 91.7) * 43758.5453);
          vec3 tc = h < 0.38 ? vec3(0.8, 0.81, 0.82) : h < 0.5 ? vec3(0.42, 0.44, 0.47) : h < 0.6 ? vec3(0.05, 0.12, 0.36) : h < 0.68 ? vec3(0.42, 0.03, 0.025)
                  : h < 0.76 ? vec3(0.04) : h < 0.84 ? vec3(0.6, 0.48, 0.2) : h < 0.92 ? vec3(0.06, 0.22, 0.08) : vec3(0.75, 0.62, 0.05);
          vColor.rgb *= (tint > 0.5 && tint < 1.5) ? ic : (tint > 1.5 && tint < 2.5) ? tc : vec3(1.0);
        }
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTint;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = vTint < -0.5 ? 0.05 : vTint > 2.5 ? 0.3 : vTint > 1.5 ? 0.7 : vTint > 0.5 ? 0.33 : 0.75;`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = vTint < -0.5 ? 0.0 : vTint > 2.5 ? 0.85 : vTint > 1.5 ? 0.0 : vTint > 0.5 ? 0.35 : 0.05;`);
  };
  return mat;
}
