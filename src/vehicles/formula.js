// Formel-1-Auto nach dem Reglement 2026 als prozedurales 3D-Modell (Vorbild: Red Bull RB22):
// Monocoque mit schmaler Pfeil-Nase, Cockpit mit Fahrer, Lenkrad und Halo, eng anliegende Seitenkästen mit
// tiefem Unterschnitt, Airbox mit Überrollbügel, Motorabdeckung mit Finne, Unterboden mit Diffusor,
// Frontflügel (Hauptblatt + 2 Klappen) und Heckflügel mit beweglichen Klappen (aktive Aerodynamik),
// Push-Rod-Aufhängung vorn und hinten, 18-Zoll-Räder mit Radabdeckungen, Regenlicht an der Crashstruktur.
// Lackierung als Farbflächen nach Vorbild (hochglänzendes Blau, Rot, Gelb) – keine Logos.
import * as THREE from 'three';
import { mergeGeos } from '../world/assets.js';
import { tireGeo, rimGeo } from './body.js';
import { loft, airfoil, extrudeSide, extrudeTop } from './decal.js';
import { contactShadowMesh, glowTexture, carbonTexture } from './textures.js';

const hasDOM = typeof document !== 'undefined';
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- Geometrie-Helfer
// Wicklung umdrehen (nach einer Spiegelung)
function flip(g) {
  if (g.index) {
    const a = g.index.array;
    for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; }
    g.index.needsUpdate = true;
  } else {
    for (const k in g.attributes) {
      const at = g.attributes[k], n = at.itemSize, arr = at.array;
      for (let i = 0; i + 2 < at.count; i += 3) for (let c = 0; c < n; c++) { const t = arr[(i + 1) * n + c]; arr[(i + 1) * n + c] = arr[(i + 2) * n + c]; arr[(i + 2) * n + c] = t; }
      at.needsUpdate = true;
    }
  }
  return g;
}
// Kopie auf der anderen Fahrzeugseite (x gespiegelt, Normalen bleiben korrekt)
function mirrored(g) { return flip(g.clone().scale(-1, 1, 1)); }
const both = (g) => [g, mirrored(g)];

// Wicklung so drehen, dass die Normalen nach außen zeigen (geschlossene Körper)
function orient(g) {
  const p = g.attributes.position.array, ix = g.index.array;
  let cx = 0, cy = 0, cz = 0; const nv = p.length / 3;
  for (let i = 0; i < p.length; i += 3) { cx += p[i]; cy += p[i + 1]; cz += p[i + 2]; }
  cx /= nv; cy /= nv; cz /= nv;
  let vol = 0;
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3;
    const ax = p[a] - cx, ay = p[a + 1] - cy, az = p[a + 2] - cz, bx = p[b] - cx, by = p[b + 1] - cy, bz = p[b + 2] - cz, qx = p[c] - cx, qy = p[c + 1] - cy, qz = p[c + 2] - cz;
    vol += ax * (by * qz - bz * qy) - ay * (bx * qz - bz * qx) + az * (bx * qy - by * qx);
  }
  if (vol < 0) flip(g);
  return g;
}

// Flügelprofil (Sehne 1, Vorderkante bei z = 0, Wölbung nach unten = Abtrieb)
function wingProfile(thick = 0.1, camber = 0.05, n = 10) {
  return airfoil(1, thick, camber, n, 0).map(([z, y]) => [z + 0.35, y]);
}
// Flügelelement: Profil entlang x durch Stationen { x, y, z (Vorderkante), c (Sehne), a (Winkel, + = Hinterkante oben) }
function wingGeo(prof, st) {
  const n = prof.length, pos = [], idx = [];
  for (const s of st) {
    const c = Math.cos(s.a), sn = Math.sin(s.a);
    for (const [pz, py] of prof) {
      const z = pz * s.c, y = py * s.c;
      pos.push(s.x, s.y + y * c + z * sn, s.z + z * c - y * sn);
    }
  }
  for (let j = 0; j + 1 < st.length; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + (i + 1) % n, c = (j + 1) * n + i, d = (j + 1) * n + (i + 1) % n;
    idx.push(a, b, c, b, d, c);
  }
  for (const j of [0, st.length - 1]) { const o = j * n; for (let i = 1; i + 1 < n; i++) idx.push(o, o + i, o + i + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  orient(g);
  g.computeVertexNormals();
  return g;
}

// Strebe zwischen zwei Punkten mit flachem (Flügel-)Querschnitt: Breite w waagerecht, Dicke t
function strut(p0, p1, w, t, seg = 10) {
  const d = new THREE.Vector3().subVectors(p1, p0), len = d.length();
  d.normalize();
  let side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0));
  if (side.lengthSq() < 1e-6) side.set(1, 0, 0); else side.normalize();
  const n = new THREE.Vector3().crossVectors(side, d).normalize();
  const g = new THREE.CylinderGeometry(1, 1, 1, seg, 1, false);
  const m = new THREE.Matrix4().makeBasis(side.multiplyScalar(w / 2), d.clone().multiplyScalar(len), n.multiplyScalar(t / 2));
  m.setPosition(new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5));
  g.applyMatrix4(m);
  return g;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Röhre entlang Punkten (Halo)
function tube(pts, r, seg = 40, rad = 10) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), seg, r, rad, false);
}

// ---------- Texturen
function coverTexture(base, ring, accent) {
  if (!hasDOM) return null;
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d'), c = N / 2;
  g.fillStyle = base; g.fillRect(0, 0, N, N);
  // Speichenschatten unter der Abdeckung, heller Ring, drei geschwungene Akzente (zeigen die Drehung)
  const grd = g.createRadialGradient(c, c, 4, c, c, c);
  grd.addColorStop(0, 'rgba(255,255,255,0.10)'); grd.addColorStop(0.6, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.35)');
  g.fillStyle = grd; g.fillRect(0, 0, N, N);
  g.strokeStyle = ring; g.lineWidth = 7; g.beginPath(); g.arc(c, c, c * 0.8, 0, Math.PI * 2); g.stroke();
  g.fillStyle = accent;
  for (let k = 0; k < 3; k++) {
    const a0 = k * Math.PI * 2 / 3;
    g.beginPath();
    g.arc(c, c, c * 0.74, a0, a0 + 0.55);
    g.arc(c, c, c * 0.52, a0 + 0.75, a0 + 0.2, true);
    g.closePath(); g.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function numberTexture(num) {
  if (!hasDOM) return null;
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 160;
  const g = cv.getContext('2d');
  g.font = 'bold 132px "Arial Black", "Segoe UI", Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 10; g.strokeStyle = 'rgba(10,14,30,0.9)'; g.lineJoin = 'round';
  g.strokeText(String(num), 64, 86);
  g.fillStyle = '#ffffff'; g.fillText(String(num), 64, 86);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function buildFormula(spec) {
  const F = spec.formula || {};
  const a = spec.wheelbase * (1 - spec.wf), b = spec.wheelbase * spec.wf;
  const zFA = -a, zRA = b;                            // Vorder-/Hinterachse
  const r = spec.tire.r, rimR = 0.2286 / r;           // 18-Zoll-Felge
  const wF = 0.28, wR = 0.375;                        // Reifenbreiten 2026
  const xF = (spec.trackF || spec.track) / 2, xR = (spec.trackR || spec.track) / 2;
  const zF = zFA - 1.05, zR = zRA + 0.85;             // Frontflügel-Vorderkante, Heck
  const group = new THREE.Group();
  group.name = spec.name;

  // ---------- Materialien
  const deco = (m) => { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; return m; };
  const carb = carbonTexture();
  const M = {
    paint: new THREE.MeshPhysicalMaterial({ color: new THREE.Color(spec.look.color), metalness: 0.3, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.15 }),
    red: new THREE.MeshPhysicalMaterial({ color: new THREE.Color(spec.look.accent || '#e8112d'), metalness: 0.15, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.05 }),
    yellow: new THREE.MeshPhysicalMaterial({ color: 0xffc21a, metalness: 0.1, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 }),
    carbon: new THREE.MeshPhysicalMaterial({ color: carb ? 0x9ea2a8 : 0x17181b, map: carb, roughness: 0.38, metalness: 0.25, clearcoat: 0.9, clearcoatRoughness: 0.1 }),
    black: new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.75, metalness: 0.1 }),
    floor: new THREE.MeshStandardMaterial({ color: carb ? 0x34373c : 0x0e0f11, map: carb, roughness: 0.62, metalness: 0.15 }),
    hole: deco(new THREE.MeshStandardMaterial({ color: 0x020203, roughness: 1, metalness: 0 })),
    metal: new THREE.MeshStandardMaterial({ color: 0x8d9096, roughness: 0.32, metalness: 0.95 }),
    pipe: new THREE.MeshStandardMaterial({ color: 0x6b5a4a, roughness: 0.4, metalness: 0.9 }),
    mirror: new THREE.MeshStandardMaterial({ color: 0xdfe6ee, roughness: 0.03, metalness: 1 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.78, metalness: 0 }),
    wheel: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.8 }),
    helmet: new THREE.MeshPhysicalMaterial({ color: 0xeceef1, roughness: 0.25, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }),
    visor: new THREE.MeshPhysicalMaterial({ color: 0x111317, roughness: 0.05, metalness: 0.6, clearcoat: 1 }),
    screen: new THREE.MeshStandardMaterial({ color: 0x05070a, emissive: 0x3fe08a, emissiveIntensity: 0.5, roughness: 0.2 }),
  };
  const tail = new THREE.MeshStandardMaterial({ color: 0x220202, emissive: new THREE.Color('#ff1a0d'), emissiveIntensity: 0.15, roughness: 0.3 });
  const parts = new Map();
  const add = (mat, ...gs) => { if (!parts.has(mat)) parts.set(mat, []); for (const g of gs.flat()) if (g) parts.get(mat).push(g); };

  // ---------- Monocoque, Nase, Motorabdeckung (Querschnitte entlang der Länge)
  const S = (z, y, w, h, p = 2.6) => ({ z, x: 0, y, w, h, p });
  const noseTip = [
    S(zFA - 0.83, 0.235, 0.036, 0.03, 2.1),           // schmale Pfeilspitze
    S(zFA - 0.79, 0.24, 0.054, 0.043, 2.2),
  ];
  const bodySec = [
    noseTip[1],
    S(zFA - 0.66, 0.262, 0.080, 0.062, 2.3),
    S(zFA - 0.50, 0.290, 0.098, 0.076, 2.4),
    S(zFA - 0.28, 0.335, 0.120, 0.094, 2.5),
    S(zFA - 0.04, 0.390, 0.145, 0.114, 2.6),
    S(zFA + 0.25, 0.444, 0.175, 0.138, 2.8),
    S(zFA + 0.55, 0.478, 0.215, 0.152, 3.0),
    S(zFA + 0.85, 0.468, 0.255, 0.158, 3.2),          // Cockpit vorn (Lenkrad)
    S(zFA + 1.20, 0.450, 0.300, 0.175, 3.2),          // Cockpit
    S(zFA + 1.55, 0.455, 0.330, 0.200, 3.2),          // Tank hinter dem Fahrer
    S(zFA + 1.90, 0.470, 0.315, 0.238, 3.0),          // Motor unter der Airbox
    S(zFA + 2.30, 0.455, 0.255, 0.222, 2.8),
    S(zFA + 2.70, 0.425, 0.180, 0.188, 2.6),
    S(zRA - 0.35, 0.400, 0.122, 0.150, 2.4),          // Getriebe („Colaflasche“)
    S(zRA + 0.05, 0.380, 0.098, 0.114, 2.4),
    S(zRA + 0.40, 0.370, 0.082, 0.084, 2.4),          // Crashstruktur
    S(zRA + 0.66, 0.365, 0.062, 0.058, 2.3),
    S(zRA + 0.73, 0.365, 0.044, 0.040, 2.2),
  ];
  add(M.yellow, loft(noseTip, 28, true));
  add(M.paint, loft(bodySec, 32, true));
  // Cockpitöffnung mit Kopfstützen-Polstern (dunkel), Fahrer, Lenkrad
  const zCk0 = zFA + 0.80, zCk1 = zFA + 1.47, yRim = 0.622;
  {
    const pts = [];
    for (let i = 0; i < 40; i++) {
      const t = i / 40 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      const hw = 0.235 * Math.sign(c) * Math.abs(c) ** 0.55, zz = (zCk0 + zCk1) / 2 + (zCk1 - zCk0) / 2 * Math.sign(s) * Math.abs(s) ** 0.7;
      pts.push([hw, zz]);
    }
    add(M.hole, extrudeTop(pts, 0.03, yRim - 0.006));
    // seitliche Kopfstützen (U-Form um den Helm)
    for (const s of [1, -1]) add(M.black, strut(V(s * 0.2, yRim + 0.02, zCk1 - 0.38), V(s * 0.2, yRim + 0.02, zCk1 - 0.02), 0.07, 0.07, 8));
    add(M.black, strut(V(-0.19, yRim + 0.025, zCk1 - 0.03), V(0.19, yRim + 0.025, zCk1 - 0.03), 0.07, 0.07, 8));
  }
  const helmetZ = zFA + 1.18, helmetY = 0.745;
  {
    const hg = new THREE.SphereGeometry(0.13, 28, 20); hg.scale(1, 1, 1.1); hg.translate(0, helmetY, helmetZ); add(M.helmet, hg);
    const top = new THREE.SphereGeometry(0.1312, 28, 10, 0, Math.PI * 2, 0, 0.78); top.scale(1, 1, 1.1); top.translate(0, helmetY, helmetZ); add(M.paint, top);
    const vis = new THREE.SphereGeometry(0.1318, 24, 8, Math.PI * 1.5 - 0.95, 1.9, 1.18, 0.4); vis.scale(1, 1, 1.1); vis.translate(0, helmetY, helmetZ); add(M.visor, vis);
    // Lenkrad (rechteckig mit Griffen und Anzeige), oberer Teil schaut über den Cockpitrand
    const sw = new THREE.BoxGeometry(0.27, 0.13, 0.04); sw.rotateX(-0.42); sw.translate(0, yRim + 0.02, zCk0 + 0.12); add(M.carbon, sw);
    const sc = new THREE.PlaneGeometry(0.1, 0.05); sc.rotateX(-0.42); sc.translate(0, yRim + 0.03, zCk0 + 0.145); add(M.screen, sc);
  }

  // ---------- Halo (Titanbügel mit Mittelstrebe), lackiert
  {
    const zf = zCk0 - 0.07, zb = zCk1 + 0.04;
    const hoop = [V(-0.24, 0.64, zb), V(-0.255, 0.72, zb - 0.06), V(-0.27, 0.81, zb - 0.26), V(-0.265, 0.86, zf + 0.3), V(-0.19, 0.885, zf + 0.09), V(0, 0.893, zf),
      V(0.19, 0.885, zf + 0.09), V(0.265, 0.86, zf + 0.3), V(0.27, 0.81, zb - 0.26), V(0.255, 0.72, zb - 0.06), V(0.24, 0.64, zb)];
    add(M.paint, tube(hoop, 0.024, 72, 10));
    add(M.paint, tube([V(0, 0.893, zf), V(0, 0.83, zf - 0.08), V(0, 0.72, zf - 0.2), V(0, 0.6, zf - 0.27)], 0.026, 16, 10));
  }

  // ---------- Airbox mit Überrollbügel und T-Kamera, Finne
  const zAB = zCk1 + 0.06;
  add(M.paint, loft([
    { z: zAB, x: 0, y: 0.79, w: 0.10, h: 0.15, p: 2.4 },
    { z: zAB + 0.12, x: 0, y: 0.785, w: 0.12, h: 0.155, p: 2.5 },
    { z: zAB + 0.38, x: 0, y: 0.75, w: 0.15, h: 0.15, p: 2.6 },
    { z: zAB + 0.70, x: 0, y: 0.69, w: 0.17, h: 0.11, p: 2.6 },
    { z: zAB + 0.95, x: 0, y: 0.645, w: 0.15, h: 0.06, p: 2.6 },
  ], 24, true));
  add(M.hole, loft([{ z: zAB - 0.004, x: 0, y: 0.84, w: 0.062, h: 0.075, p: 2.2 }, { z: zAB + 0.002, x: 0, y: 0.84, w: 0.062, h: 0.075, p: 2.2 }], 20, true));
  add(M.red, loft([{ z: zAB - 0.002, x: 0, y: 0.79, w: 0.103, h: 0.153, p: 2.4 }, { z: zAB + 0.03, x: 0, y: 0.79, w: 0.106, h: 0.156, p: 2.4 }], 24, false));
  add(M.black, new THREE.BoxGeometry(0.075, 0.035, 0.1).translate(0, 0.955, zAB + 0.1));
  add(M.paint, extrudeSide([[zAB + 0.25, 0.86], [zAB + 0.25, 0.7], [zRA - 0.2, 0.53], [zRA - 0.25, 0.58], [zAB + 0.9, 0.74], [zAB + 0.5, 0.84]], 0.008, 0));

  // ---------- Seitenkästen (eng anliegend, tiefer Unterschnitt), Einlässe, seitliche Crashstruktur, Spiegel
  const P = (z, x, y, w, h, p = 2.8) => ({ z, x, y, w, h, p });
  const pod = loft([
    P(zFA + 1.10, 0.44, 0.505, 0.150, 0.102, 3.4),
    P(zFA + 1.17, 0.447, 0.50, 0.160, 0.114, 3.2),
    P(zFA + 1.45, 0.455, 0.475, 0.170, 0.150, 3.0),
    P(zFA + 1.85, 0.44, 0.435, 0.170, 0.170, 2.8),
    P(zFA + 2.30, 0.395, 0.38, 0.140, 0.165, 2.6),
    P(zFA + 2.70, 0.32, 0.32, 0.090, 0.135, 2.4),
    P(zFA + 3.00, 0.255, 0.27, 0.050, 0.095, 2.2),
  ], 26, true);
  add(M.paint, both(pod));
  const mouth = loft([P(zFA + 1.098, 0.445, 0.51, 0.128, 0.078, 3.4), P(zFA + 1.104, 0.445, 0.51, 0.128, 0.078, 3.4)], 24, true);
  add(M.hole, both(mouth));
  // rote Kante oben am Seitenkasten (Lackierung)
  add(M.red, both(loft([
    P(zFA + 1.12, 0.535, 0.598, 0.03, 0.007, 2.2), P(zFA + 1.45, 0.55, 0.613, 0.035, 0.007, 2.2), P(zFA + 1.85, 0.525, 0.593, 0.035, 0.007, 2.2), P(zFA + 2.3, 0.455, 0.535, 0.03, 0.006, 2.2),
  ], 12, true)));
  add(M.carbon, both(wingGeo(wingProfile(0.16, 0.02), [
    { x: 0.55, y: 0.565, z: zFA + 1.05, c: 0.2, a: 0.05 }, { x: 0.68, y: 0.57, z: zFA + 1.08, c: 0.15, a: 0.05 },
  ])));
  {
    const housing = new THREE.BoxGeometry(0.15, 0.058, 0.07); housing.translate(0.5, 0.705, zCk0 - 0.12);
    const glass = new THREE.PlaneGeometry(0.135, 0.046); glass.translate(0.5, 0.705, zCk0 - 0.084);
    add(M.paint, both(housing));
    add(M.mirror, both(glass));
    add(M.carbon, both(strut(V(0.31, 0.6, zCk0 - 0.1), V(0.47, 0.69, zCk0 - 0.12), 0.03, 0.012, 8)));
    add(M.carbon, both(strut(V(0.42, 0.53, zCk0 - 0.02), V(0.53, 0.685, zCk0 - 0.11), 0.025, 0.01, 8)));
  }

  // ---------- Unterboden mit Kantenflügel, Diffusor
  {
    const z0 = zFA + 0.62, z1 = zRA - 0.28;
    const half = [[0.2, z0], [0.62, z0 + 0.22], [0.7, z0 + 0.5], [0.7, zRA - 0.9], [0.62, zRA - 0.55], [0.53, zRA - 0.38], [0.5, z1]];
    const pts = [...half, ...half.slice().reverse().map(([x, z]) => [-x, z])];
    add(M.floor, extrudeTop(pts, 0.018, 0.035));
    add(M.floor, both(extrudeSide([[z0 + 0.45, 0.05], [zRA - 0.95, 0.05], [zRA - 0.95, 0.075], [z0 + 0.5, 0.09]], 0.008, 0.695)));
    // Diffusor: Rampe nach hinten oben (Mitte höher als außen), Seitenwände, Trennwände
    add(M.floor, extrudeSide([[z1, 0.05], [zRA + 0.45, 0.25], [zRA + 0.45, 0.266], [z1, 0.068]], 0.62, 0));
    add(M.floor, both(extrudeSide([[z1, 0.05], [zRA + 0.4, 0.19], [zRA + 0.4, 0.206], [z1, 0.068]], 0.2, 0.4)));
    add(M.floor, both(extrudeSide([[z1 - 0.05, 0.035], [zRA + 0.4, 0.035], [zRA + 0.4, 0.2], [z1, 0.06]], 0.01, 0.5)));
    for (const x of [0.31, 0.15]) add(M.floor, both(extrudeSide([[z1, 0.035], [zRA + 0.45, 0.035], [zRA + 0.45, 0.255], [z1 + 0.1, 0.07]], 0.008, x)));
  }

  // ---------- Frontflügel: Hauptblatt über die ganze Breite, je Seite zwei bewegliche Klappen, Endplatten, Nasenstützen
  const halfSpan = 0.885, zLE = zF + 0.01;
  const mainY = (x) => 0.085 + 0.045 * sm(0.25, halfSpan, Math.abs(x));
  const mainC = (x) => 0.40 - 0.08 * sm(0.3, halfSpan, Math.abs(x));
  const mainZ = (x) => zLE + 0.03 * Math.abs(x) / halfSpan;
  const mainA = (x) => 0.06 + 0.05 * sm(0.3, halfSpan, Math.abs(x));
  const prof = wingProfile(0.09, 0.055, 10);
  {
    const st = [];
    for (const x of [-halfSpan, -0.7, -0.5, -0.32, -0.15, 0, 0.15, 0.32, 0.5, 0.7, halfSpan]) st.push({ x, y: mainY(x), z: mainZ(x), c: mainC(x), a: mainA(x) });
    add(M.paint, wingGeo(prof, st));
  }
  const flaps = [];
  const makeFlap = (side, k) => {
    // k = 0: erste Klappe, 1: zweite (oberste) Klappe
    const xs = [0.14, 0.3, 0.5, 0.7, halfSpan - 0.004];
    const st = xs.map(x => {
      const dz = k ? 0.42 : 0.29, dy = k ? 0.105 : 0.052;
      return { x: side * x, y: mainY(x) + dy + 0.02 * sm(0.4, halfSpan, x), z: mainZ(x) + dz - 0.03 * sm(0.4, halfSpan, x), c: (k ? 0.165 : 0.2) - 0.02 * sm(0.4, halfSpan, x), a: (k ? 0.58 : 0.32) + 0.12 * sm(0.3, halfSpan, x) };
    });
    // Drehpunkt: Vorderkante in Spannweitenmitte
    const mid = st[2], pivot = new THREE.Group();
    pivot.position.set(mid.x, mid.y, mid.z);
    const g = wingGeo(prof, st); g.translate(-mid.x, -mid.y, -mid.z);
    const mesh = new THREE.Mesh(g, k ? M.red : M.paint); mesh.castShadow = true;
    pivot.add(mesh); group.add(pivot);
    flaps.push({ pivot, max: k ? 0.42 : 0.26 });
  };
  for (const side of [1, -1]) { makeFlap(side, 0); makeFlap(side, 1); }
  add(M.paint, both(extrudeSide([[zF, 0.035], [zF + 0.58, 0.035], [zF + 0.62, 0.1], [zF + 0.6, 0.29], [zF + 0.4, 0.33], [zF + 0.14, 0.25], [zF, 0.12]], 0.012, halfSpan + 0.006)));
  add(M.red, both(extrudeSide([[zF + 0.33, 0.27], [zF + 0.6, 0.27], [zF + 0.6, 0.29], [zF + 0.4, 0.33], [zF + 0.3, 0.305]], 0.014, halfSpan + 0.006)));
  add(M.carbon, both(strut(V(0.05, 0.21, zFA - 0.72), V(0.05, 0.1, zFA - 0.74), 0.05, 0.012, 8)));

  // ---------- Heckflügel (Hauptblatt + bewegliche Klappe), Endplatten, Schwanenhals-Stütze, Auspuff, Regenlicht
  const rwSpan = 0.47, rwZ = zRA + 0.38, rwY = 0.79;
  const rprof = wingProfile(0.1, 0.07, 10);
  add(M.paint, wingGeo(rprof, [-rwSpan, -0.25, 0, 0.25, rwSpan].map(x => ({ x, y: rwY - 0.012 * (1 - Math.abs(x) / rwSpan), z: rwZ, c: 0.34, a: 0.18 }))));
  const rflap = new THREE.Group();
  {
    const fz = rwZ + 0.25, fy = 0.835;
    rflap.position.set(0, fy, fz);
    const g = wingGeo(rprof, [-rwSpan, 0, rwSpan].map(x => ({ x, y: 0, z: 0, c: 0.2, a: 0.55 })));
    const mesh = new THREE.Mesh(g, M.red); mesh.castShadow = true;
    rflap.add(mesh); group.add(rflap);
    flaps.push({ pivot: rflap, max: 0.5 });
  }
  {
    const ep = [[rwZ - 0.02, 0.52], [zR - 0.06, 0.5], [zR + 0.005, 0.6], [zR + 0.01, 0.88], [zR - 0.03, 0.945], [zR - 0.12, 0.962], [rwZ + 0.06, 0.962], [rwZ - 0.04, 0.93], [rwZ - 0.07, 0.84], [rwZ - 0.07, 0.62]];
    add(M.paint, both(extrudeSide(ep, 0.012, rwSpan + 0.006)));
    add(M.red, both(extrudeSide([[rwZ - 0.075, 0.66], [zR + 0.012, 0.66], [zR + 0.012, 0.7], [rwZ - 0.075, 0.7]], 0.014, rwSpan + 0.006)));
  }
  add(M.carbon, extrudeSide([[zRA + 0.18, 0.4], [zRA + 0.28, 0.4], [rwZ + 0.12, 0.835], [rwZ + 0.03, 0.84]], 0.02, 0));
  {
    const ex = new THREE.CylinderGeometry(0.045, 0.05, 0.2, 20, 1, true); ex.rotateX(Math.PI / 2); ex.translate(0, 0.5, zRA + 0.52);
    add(M.pipe, ex);
    add(M.hole, new THREE.CircleGeometry(0.043, 20).translate(0, 0.5, zRA + 0.6));
  }
  const rl = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.065, 0.012).translate(0, 0.365, zRA + 0.735), tail);
  group.add(rl);

  // ---------- Push-Rod-Aufhängung (aerodynamisch verkleidete Lenker), Antriebswellen
  const wb = (p0, p1) => strut(p0, p1, 0.055, 0.016, 10);
  for (const s of [1, -1]) {
    const xu = s * (xF - wF / 2 + 0.005);   // Radträger innen am Rad
    add(M.carbon,
      wb(V(s * 0.13, 0.5, zFA - 0.22), V(xu, 0.5, zFA)), wb(V(s * 0.16, 0.53, zFA + 0.24), V(xu, 0.5, zFA)),
      wb(V(s * 0.12, 0.3, zFA - 0.3), V(xu, 0.2, zFA + 0.01)), wb(V(s * 0.16, 0.3, zFA + 0.3), V(xu, 0.2, zFA + 0.01)),
      strut(V(xu, 0.22, zFA + 0.03), V(s * 0.16, 0.56, zFA + 0.1), 0.035, 0.025, 8),
      strut(V(s * 0.14, 0.4, zFA - 0.08), V(xu, 0.38, zFA - 0.1), 0.03, 0.016, 8));
    const xr = s * (xR - wR / 2 + 0.005);
    add(M.carbon,
      wb(V(s * 0.12, 0.47, zRA - 0.32), V(xr, 0.5, zRA)), wb(V(s * 0.1, 0.46, zRA + 0.12), V(xr, 0.5, zRA)),
      wb(V(s * 0.12, 0.22, zRA - 0.4), V(xr, 0.18, zRA + 0.01)), wb(V(s * 0.1, 0.22, zRA + 0.1), V(xr, 0.18, zRA + 0.01)),
      strut(V(xr, 0.2, zRA - 0.03), V(s * 0.11, 0.5, zRA - 0.15), 0.035, 0.025, 8),
      strut(V(s * 0.11, 0.3, zRA + 0.15), V(xr, 0.3, zRA + 0.13), 0.03, 0.016, 8));
    add(M.metal, strut(V(s * 0.09, r, zRA), V(xr, r, zRA), 0.055, 0.055, 12));
  }

  // ---------- Startnummer auf der Nase und an der Finne
  const numTex = numberTexture(F.number ?? 3);
  if (numTex) {
    const nm = deco(new THREE.MeshStandardMaterial({ map: numTex, transparent: true, roughness: 0.3, metalness: 0.05 }));
    // Nase (lesbar von vorn), Airbox-Seiten
    const n1 = new THREE.PlaneGeometry(0.085, 0.106); n1.rotateX(-Math.PI / 2); n1.rotateY(Math.PI); n1.rotateX(-0.3); n1.translate(0, 0.453, zFA - 0.22);
    const n2 = new THREE.PlaneGeometry(0.09, 0.112); n2.rotateY(Math.PI / 2); n2.translate(0.153, 0.755, zAB + 0.38);
    const n3 = new THREE.PlaneGeometry(0.09, 0.112); n3.rotateY(-Math.PI / 2); n3.translate(-0.153, 0.755, zAB + 0.38);
    add(nm, n1, n2, n3);
  }

  // ---------- Zusammenführen je Material
  for (const [mat, gs] of parts) {
    const m = new THREE.Mesh(mergeGeos(gs), mat);
    m.castShadow = mat !== M.hole && !mat.transparent; m.receiveShadow = true;
    group.add(m);
  }

  // ---------- Räder: 18-Zoll-Felge mit Radabdeckung, Slicks mit Farbring (Mischung), Bremsbelüftung
  const coverTex = coverTexture('#16234f', '#3e63c9', spec.look.accent || '#e8112d');
  const coverMat = new THREE.MeshPhysicalMaterial({ color: coverTex ? 0xffffff : 0x16234f, map: coverTex, roughness: 0.3, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xd8262b, roughness: 0.55 });
  const wheels = [];
  const ri = r * rimR;
  const mk = (w) => ({
    tire: tireGeo(r, w, 64, rimR, { grooves: 0 }),
    rim: mergeGeos(rimGeo(r, w, 10, { color: '#1c1e23', inner: '#0e0f11', rimR, concave: 0.02, detail: false, disc: false, segs: 40 })),
    cover: new THREE.CircleGeometry(ri * 0.95, 48).rotateY(Math.PI / 2).translate(w / 2 * 0.82, 0, 0),
    band: new THREE.RingGeometry(r * 0.79, r * 0.83, 64).rotateY(Math.PI / 2).translate(w / 2 + 0.003, 0, 0),
    nut: new THREE.CylinderGeometry(0.034, 0.034, 0.05, 6).rotateZ(Math.PI / 2).translate(w / 2 * 0.82 + 0.02, 0, 0),
    duct: new THREE.CylinderGeometry(ri * 0.9, ri * 0.92, w * 0.55, 32, 1, false).rotateZ(Math.PI / 2).translate(-w * 0.18, 0, 0),
  });
  const WG = { f: mk(wF), r: mk(wR) };
  for (const [z, s, front] of [[zFA, 1, true], [zFA, -1, true], [zRA, 1, false], [zRA, -1, false]]) {
    const G = front ? WG.f : WG.r;
    const pivot = new THREE.Group();
    pivot.position.set(s * (front ? xF : xR), r, z);
    const spin = new THREE.Group();
    const tm = new THREE.Mesh(G.tire, M.tire), rm = new THREE.Mesh(G.rim, M.wheel), cm = new THREE.Mesh(G.cover, coverMat), bm = new THREE.Mesh(G.band, bandMat), nm = new THREE.Mesh(G.nut, M.yellow);
    tm.castShadow = true; tm.receiveShadow = true; rm.castShadow = true;
    spin.add(tm, rm, cm, bm, nm);
    if (s < 0) spin.scale.x = -1;
    pivot.add(spin);
    const fixed = new THREE.Group();
    const dm = new THREE.Mesh(G.duct, M.carbon); dm.receiveShadow = true;
    fixed.add(dm);
    if (s < 0) fixed.scale.x = -1;
    pivot.add(fixed);
    group.add(pivot);
    wheels.push({ pivot, spin, front, side: s });
  }
  const csm = contactShadowMesh(1.5, zF + 0.2, zR - 0.3, [[xF, zFA, wF], [-xF, zFA, wF], [xR, zRA, wR], [-xR, zRA, wR]]);
  if (csm) group.add(csm);

  // ---------- Lichtschimmer am Regenlicht
  const glowTex = glowTexture();
  let glow = null;
  if (glowTex) {
    glow = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xff2a14, map: glowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: true }));
    glow.scale.set(0.42, 0.42, 1); glow.position.set(0, 0.365, zRA + 0.76); glow.renderOrder = 3; glow.visible = false;
    group.add(glow);
  }
  const syncGlow = (dark = 1) => {
    if (!glow) return;
    const v = sm(0.5, 6, tail.emissiveIntensity) * (0.35 + 0.65 * dark);
    glow.material.opacity = v * 0.9; glow.visible = v > 0.01;
  };

  // Echte F1-Autos haben keine Scheinwerfer; damit man nachts etwas sieht, gibt es trotzdem einen Lichtkegel
  const spot = new THREE.SpotLight(0xfff4e0, 0, 120, 0.5, 0.5, 1.4);
  spot.position.set(0, 0.42, zFA - 0.4);
  spot.target.position.set(0, 0, zFA - 30);
  group.add(spot); group.add(spot.target);

  // Aktive Aerodynamik: k = 0 Kurven-Modus, 1 Gerade-Modus (Klappen flach)
  const setAero = (k) => { for (const f of flaps) f.pivot.rotation.x = f.max * k; };

  return {
    group, wheels, wing: null, headMat: null, tailMat: tail, bodyMat: M.paint, lights: { spot }, len: spec.dims.L, zF, zR, trailers: [],
    setWheelBlur: null, syncGlow, setAero, formula: true, flapPivots: flaps.map(f => f.pivot),
    // Kameras: T-Cam über der Airbox, Frontkamera vor dem Cockpit (Blick über Nase und Vorderräder)
    // (Abstand zu Helm und Nase über der Nahebene der Kamera von 0,5 m)
    cams: { hood: { pos: [0, 1.1, zAB + 0.42], name: 'T-Cam' }, bumper: { pos: [0, 0.72, zFA + 0.42], name: 'Frontkamera' } },
  };
}
