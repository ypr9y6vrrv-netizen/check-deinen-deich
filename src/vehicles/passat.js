// Hilti-Passat: VW Passat Variant (B8) im roten Firmenkleid, vereinfacht nachgebaut
import * as THREE from 'three';
import { wheel } from './parts.js';
import { mergeTinted } from './body.js';
import { contactShadowMesh } from './textures.js';

export function buildPassat(spec) {
  const group = new THREE.Group(), body = new THREE.Group(), wheels = []; group.add(body);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.2, ...o });
  const paint = new THREE.MeshPhysicalMaterial({ color: spec.look.color, roughness: 0.32, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0b1218, roughness: 0.05, metalness: 0.2, clearcoat: 1 }), black = std(0x121316, { roughness: 0.8 }), chrome = std(0xc9ced3, { roughness: 0.25, metalness: 0.9 });
  const W = spec.dims.W, L = spec.dims.L, zF = -L / 2, zR = L / 2, WR = 0.32, axles = [[-1.45, true], [1.34, false]];
  const add = (m) => { m.castShadow = m.receiveShadow = true; body.add(m); return m; };
  const box = (mat, w, h, d, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.x = rx; return add(m); };
  // Seitenprofil [z, y], vorn = −z
  const extrude = (mat, shape, w, bevel) => { const g = new THREE.ExtrudeGeometry(shape, { depth: w - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 16 }); g.rotateY(Math.PI / 2); g.translate(-w / 2 + bevel, 0, 0); return add(new THREE.Mesh(g, mat)); };
  const path = (pts) => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(-z, y) : s.moveTo(-z, y)); return s; };
  // Unterkörper mit Radausschnitten
  const low = new THREE.Shape(); low.moveTo(2.32, 0.28);
  for (const [z] of axles) { low.lineTo(-z + 0.4, 0.28); low.absarc(-z, WR, 0.4, 0, Math.PI, false); low.lineTo(-z - 0.4, 0.28); }
  for (const [z, y] of [[2.33, 0.34], [2.37, 0.9], [2.2, 1.0], [-0.95, 0.99], [-2.15, 0.82], [-2.33, 0.66], [-2.32, 0.34]]) low.lineTo(-z, y);
  extrude(paint, low, W, 0.05);
  // Kombi-Dach, Fensterband, B- und C-Säule
  extrude(glass, path([[-0.95, 0.98], [-0.15, 1.4], [1.75, 1.39], [2.22, 0.99]]), W - 0.22, 0.04);
  extrude(paint, path([[-0.2, 1.38], [0.1, 1.46], [1.6, 1.45], [2.0, 1.36], [1.75, 1.38]]), W - 0.2, 0.03);
  for (const s of [1, -1]) {
    for (const z of [0.42, 1.38]) box(paint, 0.03, 0.42, 0.09, s * (W / 2 - 0.1), 1.19, z);
    box(chrome, 0.02, 0.03, 2.7, s * (W / 2 - 0.085), 1.0, 0.62); box(black, 0.04, 0.16, 2.1, s * (W / 2 + 0.005), 0.36, -0.05);
    box(chrome, 0.02, 0.02, 1.5, s * (W / 2 - 0.2), 1.51, 0.85);
    box(paint, 0.2, 0.12, 0.16, s * (W / 2 + 0.08), 1.04, -0.68);   // Außenspiegel
    for (const z of [0.05, 1.0]) box(chrome, 0.02, 0.03, 0.15, s * (W / 2 + 0.006), 0.87, z);
  }
  box(black, 1.1, 0.16, 0.05, 0, 0.66, zF - 0.03); for (const y of [0.62, 0.69]) box(chrome, 1.12, 0.015, 0.05, 0, y, zF - 0.04);
  box(black, 1.4, 0.2, 0.05, 0, 0.4, zF - 0.01);
  const head = std(0x1b1d20, { emissive: new THREE.Color('#fff3da'), emissiveIntensity: 1 }), tail = std(0x300505, { emissive: new THREE.Color('#ff1010'), emissiveIntensity: 0.6 });
  for (const s of [1, -1]) { box(head, 0.36, 0.09, 0.08, s * (W / 2 - 0.26), 0.69, zF - 0.02); box(tail, 0.32, 0.14, 0.06, s * (W / 2 - 0.22), 0.86, zR + 0.03); }
  // Beschriftung und Kennzeichen
  const label = (text, fg, bg, w, h, x, y, z, ry) => {
    if (typeof document === 'undefined') return;
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const q = c.getContext('2d');
    if (bg) { q.fillStyle = bg; q.fillRect(0, 0, 512, 128); }
    q.fillStyle = fg; q.font = 'italic 900 100px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(text, 256, 70, 490);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5 })); m.position.set(x, y, z); m.rotation.y = ry; body.add(m);
  };
  for (const s of [1, -1]) label('HILTI', '#ffffff', null, 1.5, 0.38, s * (W / 2 + 0.012), 0.72, -0.05, s * Math.PI / 2);
  label('HILTI', '#ffffff', null, 0.8, 0.2, 0, 0.78, zR + 0.05, 0);
  label('HI LT 1234', '#111111', '#f2f2f2', 0.52, 0.12, 0, 0.55, zR + 0.05, 0);
  label('HI LT 1234', '#111111', '#f2f2f2', 0.52, 0.12, 0, 0.52, zF - 0.05, Math.PI);
  // Räder
  const tireM = std(0x15151a, { roughness: 0.95, metalness: 0, vertexColors: true }), rimM = std(0xb4bac0, { roughness: 0.3, metalness: 0.9, vertexColors: true });
  for (const [z, front] of axles) for (const s of [1, -1]) {
    const tire = [], rim = [];
    for (const g of wheel(WR, 0.23, 0, 0, 0, s, 0, { fine: true })) (g.userData.tint === 3 ? rim : tire).push(g);
    const pivot = new THREE.Group(), spin = new THREE.Group(); pivot.position.set(s * spec.track / 2, WR, z);
    for (const [l, m] of [[tire, tireM], [rim, rimM]]) { if (!l.length) continue; const geo = mergeTinted(l); geo.deleteAttribute('tint'); const q = new THREE.Mesh(geo, m); q.castShadow = true; spin.add(q); }
    pivot.add(spin); group.add(pivot); wheels.push({ pivot, spin, front, side: s });
  }
  const spot = new THREE.SpotLight(0xfff4e0, 0, 120, 0.5, 0.45, 1.4); spot.position.set(0, 0.7, zF); spot.target.position.set(0, 0, zF - 30); body.add(spot, spot.target);
  const sh = contactShadowMesh(W, zF, zR, axles.flatMap(([z]) => [[spec.track / 2, z, 0.4], [-spec.track / 2, z, 0.4]])); if (sh) group.add(sh);
  return { group, wheels, wing: null, headMat: head, tailMat: tail, markMat: null, bodyMat: paint, lights: { spot }, len: L, zF: zF - 0.05, zR, mid: 0, trailers: [], cams: { hood: { pos: [0, 1.35, -0.55] } } };
}
