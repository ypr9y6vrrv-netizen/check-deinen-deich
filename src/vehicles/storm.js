// Fahrzeuge der Sturmjagd: TIV 1, TIV 2, Dominator 3, DOW7 und RaXPol, nach den Vorbildern vereinfacht nachgebaut.
// Jedes Modell hat bewegliche Teile (Schürzen, Erdspieße, Stützen, Radarschüssel): storm.pose(f, azimut) mit f = 0 fahrbereit … 1 verankert.
import * as THREE from 'three';
import { wheel } from './parts.js';
import { mergeTinted } from './body.js';
import { contactShadowMesh } from './textures.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.45, ...o });
function mats() {
  return {
    steel: std(0x565c61, { roughness: 0.48, metalness: 0.75 }), dark: std(0x25282b, { roughness: 0.6 }), black: std(0x101113, { roughness: 0.8, metalness: 0.1 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0b1116, roughness: 0.05, metalness: 0.2, clearcoat: 1 }),
    white: std(0xdfe2e4, { roughness: 0.4, metalness: 0.15 }), blue: std(0x14367a), red: std(0xa31b1b), alu: std(0xb8bdc2, { roughness: 0.3, metalness: 0.9 }),
    orange: std(0xd9711a), tire: std(0x15151a, { roughness: 0.95, metalness: 0, vertexColors: true }), rim: std(0x8a8f94, { roughness: 0.3, metalness: 0.9, vertexColors: true }),
  };
}

// Körper aus einem Seitenprofil [[z, y], …] (vorn = −z), Breite w, mit gefasten Kanten
function slab(g, mat, prof, w, x = 0, bevel = 0.04) {
  const s = new THREE.Shape(); prof.forEach(([z, y], i) => i ? s.lineTo(-z, y) : s.moveTo(-z, y));
  const geo = new THREE.ExtrudeGeometry(s, { depth: w - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1 });
  geo.rotateY(Math.PI / 2); geo.translate(x - w / 2 + bevel, 0, 0);
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m;
}
function box(g, mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m; }
function cyl(g, mat, r0, r1, h, x, y, z, seg = 20, rx = 0, rz = 0) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m; }
function decal(g, text, fg, x, y, z, w, h, side) {
  if (typeof document === 'undefined') return;
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const q = c.getContext('2d');
  q.fillStyle = fg; q.font = 'bold 84px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(text, 256, 68, 500);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6 })); m.position.set(x, y, z); m.rotation.y = side * Math.PI / 2; g.add(m);
}

function axle(group, list, M, r, z, w, track, o = {}) {
  for (const s of [1, -1]) {
    const tire = [], rim = [];
    for (const g of wheel(r, w, 0, 0, 0, s, 0, { truck: true, fine: true, dual: o.dual })) (g.userData.tint === 3 ? rim : tire).push(g);
    const pivot = new THREE.Group(), spin = new THREE.Group(); pivot.position.set(s * track / 2, r, z);
    for (const [l, m] of [[tire, M.tire], [rim, M.rim]]) { if (!l.length) continue; const geo = mergeTinted(l); geo.deleteAttribute('tint'); const q = new THREE.Mesh(geo, m); q.castShadow = m === M.tire; spin.add(q); }
    pivot.add(spin); group.add(pivot); list.push({ pivot, spin, front: !!o.front, side: s });
  }
}

// Scheinwerfer, Rückleuchten, Lichtkegel
function lamps(g, zF, zR, y, w) {
  const head = std(0x141414, { emissive: new THREE.Color('#fff3da'), emissiveIntensity: 1 }), tail = std(0x140404, { emissive: new THREE.Color('#ff1010'), emissiveIntensity: 0.6 });
  for (const s of [1, -1]) { box(g, head, 0.28, 0.14, 0.06, s * (w / 2 - 0.3), y, zF); box(g, tail, 0.2, 0.22, 0.06, s * (w / 2 - 0.2), y + 0.1, zR); }
  const spot = new THREE.SpotLight(0xfff4e0, 0, 130, 0.5, 0.45, 1.4); spot.position.set(0, y, zF); spot.target.position.set(0, 0, zF - 30); g.add(spot, spot.target);
  return { head, tail, spot };
}

// Teile, die beim Verankern abgesenkt werden: Schürzen (seitlich, vorn, hinten) und Erdspieße
function skirts(body, M, w, z0, z1, y, h) {
  const list = [];
  for (const s of [1, -1]) list.push({ m: box(body, M.dark, 0.07, h, z1 - z0, s * (w / 2 + 0.01), y, (z0 + z1) / 2), y });
  for (const z of [z0, z1]) list.push({ m: box(body, M.dark, w - 0.1, h, 0.07, 0, y, z), y });
  return list;
}
function spike(body, M, x, y, z) { const g = new THREE.Group(); cyl(g, M.alu, 0.07, 0.07, 1.0, 0, 0, 0, 10); cyl(g, M.dark, 0.07, 0.005, 0.3, 0, -0.65, 0, 10); g.position.set(x, y, z); body.add(g); return { m: g, y }; }

// Radarschüssel (Parabel) auf Drehsockel
function dish(parent, M, d, x, y, z) {
  const turn = new THREE.Group(); turn.position.set(x, y, z); parent.add(turn);
  cyl(turn, M.alu, 0.45, 0.55, 0.35, 0, 0.17, 0);
  for (const s of [1, -1]) box(turn, M.white, 0.16, 1.25, 0.35, s * (d / 2 * 0.62), 0.9, 0);
  const tilt = new THREE.Group(); tilt.position.y = 1.35; turn.add(tilt);
  const pts = []; for (let i = 0; i <= 16; i++) { const r = d / 2 * i / 16; pts.push(new THREE.Vector2(r, 0.45 * (r / (d / 2)) ** 2)); }
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), std(0xe8eaec, { roughness: 0.35, metalness: 0.2, side: THREE.DoubleSide }));
  bowl.rotation.x = -Math.PI / 2; bowl.position.z = 0.2; bowl.castShadow = true; tilt.add(bowl);
  cyl(tilt, M.alu, 0.04, 0.04, 0.8, 0, 0, -0.55, 8, Math.PI / 2); box(tilt, M.dark, 0.2, 0.2, 0.18, 0, 0, -0.95);
  const feed = new THREE.Vector3(0, 0, -0.95), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5, from = new THREE.Vector3(Math.cos(a) * d * 0.42, Math.sin(a) * d * 0.42, -0.18), v = feed.clone().sub(from), m = cyl(tilt, M.alu, 0.015, 0.015, v.length(), 0, 0, 0, 6); m.position.copy(from).addScaledVector(v, 0.5); m.quaternion.setFromUnitVectors(up, v.normalize()); }
  return { turn, tilt };
}

const DESIGN = {
  // TIV 1: kantiger Aufbau auf Ford-Pritschenwagen, runder IMAX-Turm hinten auf dem Dach
  tiv1(g, body, M, W) {
    slab(body, M.steel, [[-3.1, 0.75], [-3.15, 1.35], [-1.9, 1.62], [-1.15, 2.55], [2.0, 2.6], [3.0, 1.9], [3.05, 0.75]], 2.35);
    for (const s of [1, -1]) { for (const z of [-0.75, 0.35]) box(body, M.glass, 0.04, 0.42, 0.75, s * 1.19, 2.08, z); box(body, M.dark, 0.06, 0.1, 5.4, s * 1.19, 1.42, 0); decal(body, 'TIV', '#e8e8e8', s * 1.22, 1.75, 1.6, 1.2, 0.3, s); }
    box(body, M.glass, 1.9, 0.62, 0.05, 0, 2.12, -1.52, -0.66);
    cyl(body, M.dark, 0.78, 0.86, 0.62, 0, 2.9, 1.0, 14); cyl(body, M.steel, 0.55, 0.78, 0.22, 0, 3.32, 1.0, 14); box(body, M.glass, 0.7, 0.34, 0.06, 0, 2.95, 0.2);
    box(body, M.black, 2.1, 0.3, 0.2, 0, 0.9, -3.2);
    return { wheels: [[-2.1, true], [1.9, false]], r: 0.46, track: 2.1, skirt: [-2.9, 2.9, 0.98, 0.5], spikes: [], hood: [0, 2.45, -1.35] };
  },
  // TIV 2: keilförmig, drei Achsen, schräge Panzerplatten, Drehturm mit Kamerafenster, zwei Erdspieße
  tiv2(g, body, M, W) {
    slab(body, M.steel, [[-3.55, 0.8], [-3.6, 1.12], [-2.25, 1.55], [-1.2, 2.55], [1.6, 2.7], [3.35, 1.75], [3.45, 0.8]], 2.45, 0, 0.09);
    for (const s of [1, -1]) {
      for (const [z, d] of [[-0.6, 0.8], [0.55, 0.8]]) box(body, M.glass, 0.04, 0.45, d, s * 1.25, 2.12, z);
      for (const z of [-2.3, 0, 2.3]) box(body, M.dark, 0.1, 0.09, 1.5, s * 1.25, 1.45, z);
      decal(body, 'TIV 2', '#d9d9d9', s * 1.29, 1.72, 2.0, 1.4, 0.35, s);
    }
    box(body, M.glass, 1.95, 0.8, 0.05, 0, 2.11, -1.69, -0.76);
    cyl(body, M.steel, 0.82, 0.9, 0.75, 0, 3.05, 0.55, 12); cyl(body, M.dark, 0.5, 0.82, 0.2, 0, 3.52, 0.55, 12); box(body, M.glass, 0.85, 0.45, 0.06, 0, 3.1, -0.33); box(body, M.alu, 0.04, 0.9, 0.04, 0.95, 3.5, 2.0);
    box(body, M.black, 2.2, 0.35, 0.22, 0, 0.95, -3.66);
    return { wheels: [[-2.45, true], [1.25, false], [2.6, false]], r: 0.5, track: 2.2, skirt: [-3.4, 3.35, 1.02, 0.55], spikes: [[-0.85, 3.6], [0.85, 3.6]], hood: [0, 2.55, -1.5] };
  },
  // Dominator 3: F-350 mit flacher Panzerkeilnase, Gitterfenster, Messmast und Sondenraketen auf dem Dach
  dom3(g, body, M, W) {
    slab(body, M.dark, [[-3.3, 0.72], [-3.35, 0.95], [-1.9, 1.5], [-0.95, 2.3], [1.2, 2.34], [1.9, 1.75], [3.0, 1.55], [3.05, 0.72]], 2.4, 0, 0.1);
    for (const s of [1, -1]) {
      for (const z of [-0.55, 0.45]) { box(body, M.glass, 0.04, 0.36, 0.7, s * 1.22, 1.9, z); box(body, M.black, 0.05, 0.04, 0.78, s * 1.23, 1.9, z); }
      box(body, M.red, 0.05, 0.14, 4.6, s * 1.215, 1.32, 0); box(body, M.white, 0.05, 0.05, 4.6, s * 1.22, 1.2, 0); decal(body, 'DOMINATOR', '#f2f2f2', s * 1.235, 1.55, 0.9, 2.2, 0.36, s);
    }
    box(body, M.glass, 1.85, 0.66, 0.05, 0, 1.94, -1.4, -0.87);
    box(body, M.black, 1.5, 0.1, 1.6, 0, 2.42, 0.2);
    for (const x of [-0.55, -0.2, 0.2, 0.55]) cyl(body, M.alu, 0.07, 0.07, 0.9, x, 2.72, 0.75, 10, -0.35);
    cyl(body, M.alu, 0.025, 0.025, 1.3, -0.8, 3.05, -0.4, 8); cyl(body, M.white, 0.12, 0.12, 0.08, -0.8, 3.72, -0.4, 10); box(body, M.white, 0.4, 0.03, 0.03, -0.8, 3.55, -0.4);
    box(body, M.orange, 1.0, 0.1, 0.2, 0, 2.47, -0.7);
    return { wheels: [[-2.25, true], [2.0, false]], r: 0.47, track: 2.12, skirt: [-3.15, 2.9, 1.0, 0.45], spikes: [[-0.8, 3.15], [0.8, 3.15]], hood: [0, 2.2, -1.3], lower: 0.22 };
  },
  // DOW7: Lkw mit Haube, Gerätekabine und 2,44-m-Schüssel hinten; vier Hydraulikstützen
  dow7(g, body, M, W) {
    box(body, M.dark, 1.3, 0.3, 8.6, 0, 1.0, 0.4);
    slab(body, M.white, [[-4.6, 0.95], [-4.65, 1.95], [-3.5, 2.05], [-3.3, 1.0]], 2.1);
    slab(body, M.white, [[-3.5, 1.0], [-3.45, 2.3], [-3.05, 3.05], [-1.7, 3.05], [-1.65, 1.0]], 2.45);
    for (const s of [1, -1]) box(body, M.glass, 0.04, 0.6, 1.1, s * 1.23, 2.45, -2.4); box(body, M.glass, 2.2, 0.72, 0.05, 0, 2.66, -3.27, -0.49);
    box(body, M.white, 2.45, 1.95, 2.55, 0, 2.15, -0.15); for (const s of [1, -1]) { box(body, M.blue, 0.03, 0.4, 2.55, s * 1.235, 1.65, -0.15); decal(body, 'DOPPLER ON WHEELS 7', '#14367a', s * 1.245, 2.35, -0.15, 2.4, 0.45, s); }
    box(body, M.dark, 2.45, 0.18, 2.9, 0, 1.25, 2.85);
    return { wheels: [[-3.75, true], [2.2, false], [3.55, false]], r: 0.53, track: 2.15, jacks: [[-1.55, 1.25], [4.5, 1.25]], dish: [2.44, 0, 1.34, 2.9], hood: [0, 2.75, -3.2] };
  },
  // RaXPol: Allrad-Lkw mit flacher Pritsche, weiße 2,4-m-Schüssel auf schnellem Drehsockel
  raxpol(g, body, M, W) {
    box(body, M.dark, 1.2, 0.28, 7.6, 0, 0.98, 0.3);
    slab(body, M.red, [[-4.15, 0.9], [-4.2, 1.85], [-3.0, 1.98], [-2.85, 0.9]], 2.15);
    slab(body, M.white, [[-3.0, 0.95], [-2.95, 2.1], [-2.55, 2.85], [-1.15, 2.85], [-1.1, 0.95]], 2.35);
    for (const s of [1, -1]) { box(body, M.glass, 0.04, 0.55, 1.15, s * 1.18, 2.28, -1.85); decal(body, 'RaXPol · OU', '#1a1a1a', s * 1.19, 1.5, -1.95, 1.5, 0.35, s); }
    box(body, M.glass, 2.1, 0.66, 0.05, 0, 2.48, -2.77, -0.49);
    box(body, M.alu, 2.45, 0.2, 4.6, 0, 1.3, 1.6); box(body, M.white, 2.2, 0.9, 1.1, 0, 1.85, -0.3);
    return { wheels: [[-3.35, true], [2.45, false]], r: 0.54, track: 2.15, jacks: [[0.4, 1.3], [3.7, 1.3]], dish: [2.4, 0, 1.4, 2.3], hood: [0, 2.55, -2.7] };
  },
};

export function buildStorm(spec) {
  const M = mats(), group = new THREE.Group(), body = new THREE.Group(), wheels = []; group.add(body);
  const D = DESIGN[spec.storm](group, body, M, spec.dims.W);
  for (const [z, front] of D.wheels) axle(group, wheels, M, D.r, z, 0.38, D.track, { front, dual: !front && spec.storm === 'dow7' });
  const zF = -spec.dims.L / 2, zR = spec.dims.L / 2, L = lamps(body, zF + 0.02, zR - 0.02, 1.15, spec.dims.W - 0.1);
  const sh = contactShadowMesh(spec.dims.W, zF, zR, D.wheels.flatMap(([z]) => [[D.track / 2, z, 0.5], [-D.track / 2, z, 0.5]])); if (sh) group.add(sh);
  const flaps = D.skirt ? skirts(body, M, spec.dims.W - 0.1, D.skirt[0], D.skirt[1], D.skirt[2], D.skirt[3]) : [];
  const spikes = (D.spikes || []).map(([x, z]) => spike(body, M, x, 1.55, z));
  const jacks = [];
  for (const [z] of D.jacks || []) for (const s of [1, -1]) {
    const arm = box(body, M.alu, 0.9, 0.14, 0.14, s * 0.75, 1.05, z), leg = new THREE.Group(); cyl(leg, M.alu, 0.06, 0.06, 0.85, 0, 0.3, 0, 10); cyl(leg, M.dark, 0.2, 0.2, 0.07, 0, -0.14, 0, 12); body.add(leg); leg.position.set(s * 0.9, 0.85, z); jacks.push({ arm, leg, s });
  }
  const R = D.dish ? dish(body, M, D.dish[0], D.dish[1], D.dish[2], D.dish[3]) : null;
  // f: 0 … 1 (erst Schürzen und Karosserie ab, dann Spieße bzw. Stützen)
  const pose = (f, az = 0) => {
    const a = Math.min(1, f * 1.6), b = Math.max(0, Math.min(1, f * 1.6 - 0.6));
    body.position.y = -(D.lower || 0) * a;
    for (const k of flaps) k.m.position.y = k.y - (k.y - D.skirt[3] / 2 - 0.04) * a * 0.96 + (D.lower || 0) * a;
    for (const k of spikes) k.m.position.y = k.y - 1.45 * b;
    for (const k of jacks) { k.arm.position.x = k.s * (0.75 + 0.55 * a); k.leg.position.x = k.s * (0.9 + 0.8 * a); k.leg.position.y = 0.85 - 0.68 * b; }
    if (R) { R.turn.rotation.y = -az; R.tilt.rotation.x = 0.03 * f; }
  };
  pose(0, 0);
  return { group, wheels, wing: null, headMat: L.head, tailMat: L.tail, markMat: null, bodyMat: null, lights: { spot: L.spot }, len: spec.dims.L, zF: zF - 0.1, zR, mid: 0, trailers: [],
    cams: { hood: { pos: D.hood } }, storm: { pose } };
}
