// Hilti-Passat: VW Passat Variant (B8) im roten Firmenkleid
import * as THREE from 'three';
import { wheel } from './parts.js';
import { mergeTinted } from './body.js';
import { contactShadowMesh } from './textures.js';

export function buildPassat(spec) {
  const group = new THREE.Group(), body = new THREE.Group(), wheels = []; group.add(body);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.2, ...o });
  const paint = new THREE.MeshPhysicalMaterial({ color: spec.look.color, roughness: 0.32, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0b1218, roughness: 0.05, metalness: 0.2, clearcoat: 1 }), black = std(0x121316, { roughness: 0.8 }), chrome = std(0xc9ced3, { roughness: 0.25, metalness: 0.9 });
  const W = spec.dims.W, L = spec.dims.L, zF = -L / 2, zR = L / 2, WR = 0.335, axles = [[-1.45, true], [1.34, false]];
  const add = (m) => { m.castShadow = m.receiveShadow = true; body.add(m); return m; };
  const box = (mat, w, h, d, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.x = rx; return add(m); };
  // Karosserie aus Querschnitten (vorn = −z), Maße nach dem Passat Variant B8
  // Verlauf über z: [z, Wert] …, weich interpoliert
  const curve = (pts) => (z) => { if (z <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return va + (vb - va) * (z - a) / (b - a); } return pts[pts.length - 1][1]; };
  const half = curve([[-2.385, 0.66], [-2.3, 0.79], [-2.1, 0.865], [-1.7, 0.91], [-0.5, 0.916], [1.5, 0.916], [2.05, 0.88], [2.28, 0.82], [2.385, 0.72]]);
  const belt = curve([[-2.385, 0.62], [-2.3, 0.72], [-2.05, 0.8], [-1.5, 0.89], [-0.95, 0.96], [0, 0.98], [1.6, 1.03], [2.25, 1.02], [2.385, 0.9]]);
  const sill = curve([[-2.385, 0.34], [-2.25, 0.23], [-1.9, 0.19], [1.9, 0.2], [2.2, 0.28], [2.385, 0.44]]);
  const ARCH = 0.4, floor = (z) => { let y = sill(z); for (const [a] of axles) if (Math.abs(z - a) < ARCH) y = Math.max(y, WR + Math.sqrt(ARCH * ARCH - (z - a) ** 2)); return y; };
  const zs = (a, b, extra = []) => [...new Set([...Array.from({ length: Math.ceil((b - a) / 0.05) + 1 }, (_, i) => Math.min(b, a + i * 0.05)), ...extra.filter(z => z >= a && z <= b)].map(z => +z.toFixed(3)))].sort((p, q) => p - q);
  // Fläche über die Querschnitte: sec(z) liefert Punkte [x, y] der rechten Seite; links wird gespiegelt
  const loft = (mat, list, sec) => {
    for (const s of [1, -1]) {
      const pos = [], ix = []; let n = 0;
      for (const z of list) { const pts = sec(z); n = pts.length; for (const [x, y] of pts) pos.push(s * x, y, z); }
      for (let i = 0; i < list.length - 1; i++) for (let j = 0; j < n - 1; j++) { const p = i * n + j, q = p + n; if (s > 0) ix.push(p, p + 1, q, q, p + 1, q + 1); else ix.push(p, q, p + 1, q, q + 1, p + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
      add(new THREE.Mesh(g, mat));
    }
  };
  for (const m of [paint, glass, black]) m.side = THREE.DoubleSide;
  // Unterkörper: Schweller, gewölbte Flanke, Charakterkante, Schulter, Haube/Ladekante
  const lower = (z) => { const w = half(z), y0 = floor(z), t = Math.max(belt(z), y0 + 0.08), m = (k) => y0 + (t - y0) * k; return [[0, y0], [w - 0.14, y0], [w - 0.03, y0 + 0.03], [w, m(0.3)], [w - 0.006, m(0.66)], [w + 0.004, m(0.72)], [w - 0.03, m(0.9)], [w - 0.09, t], [w * 0.55, t + 0.035], [0, t + 0.05]]; };
  const bodyZ = zs(zF, zR, axles.flatMap(([a]) => [a - ARCH, a - ARCH + 0.001, a + ARCH - 0.001, a + ARCH]));
  loft(paint, bodyZ, lower);
  for (const z of [zF, zR]) { const half2 = lower(z), sh = new THREE.Shape(); half2.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); [...half2].reverse().forEach(([x, y]) => sh.lineTo(-x, y)); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), paint); m.position.z = z; add(m); }
  // Kanzel: Frontscheibe, langes Kombidach, steile Heckscheibe
  const roof = curve([[-1.02, 0.985], [-0.7, 1.17], [-0.32, 1.38], [0.02, 1.455], [0.45, 1.49], [0.95, 1.485], [1.5, 1.45], [1.95, 1.385], [2.1, 1.3], [2.33, 1.04]]);
  const base = (z) => half(z) - 0.095, top = (z) => Math.max(roof(z), belt(z) + 0.01), inw = (z) => base(z) - (top(z) - belt(z)) * 0.36;
  const side = (z) => [[base(z), belt(z)], [inw(z), top(z) - 0.035]];
  const cap = (z) => [[inw(z), top(z) - 0.035], [inw(z) - 0.07, top(z)], [inw(z) * 0.5, top(z) + 0.022], [0, top(z) + 0.028]];
  loft(glass, zs(-1.0, 2.3), side);
  loft(glass, zs(-1.0, -0.12), cap); loft(paint, zs(-0.12, 1.98), cap); loft(glass, zs(1.98, 2.3), cap);
  // B-, C- und D-Säule, Dachholm, Fensterleiste, Reling
  const onSide = (a, b, k0, k1, out) => (z) => [k0, k1].map(k => [base(z) + (inw(z) - base(z)) * k + out, belt(z) + (top(z) - 0.035 - belt(z)) * k]);
  loft(black, zs(0.42, 0.53), onSide(0.42, 0.53, 0, 1, 0.004)); loft(black, zs(1.36, 1.43), onSide(1.36, 1.43, 0, 1, 0.004));
  // D-Säule: breit und schräg in Wagenfarbe; das hintere Seitenfenster läuft nach hinten spitz zu
  const pillar = (z) => Math.max(0, Math.min(0.97, 1 - (z - 1.62) / 0.42));
  loft(paint, zs(1.62, 2.31), (z) => [pillar(z), 1].map(k => [base(z) + (inw(z) - base(z)) * k + 0.006, belt(z) + (top(z) - 0.035 - belt(z)) * k]));
  const tube = (mat, r, pts) => { for (const s of [1, -1]) add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(s * x, y, z))), 48, r, 8), mat)); };
  const edge = (a, b, n = 14) => Array.from({ length: n }, (_, i) => { const z = a + (b - a) * i / (n - 1); return [inw(z) + 0.004, top(z) - 0.035, z]; });
  tube(paint, 0.028, edge(-1.0, 2.3, 30));
  tube(black, 0.016, edge(-0.95, 1.7, 24).map(([x, y, z]) => [x + 0.008, y - 0.028, z]));
  tube(chrome, 0.011, zs(-0.95, 2.2).filter((_, i) => i % 5 === 0).map(z => [base(z) + 0.006, belt(z) + 0.008, z]));
  tube(chrome, 0.016, edge(-0.15, 1.95, 20).map(([x, y, z], i, l) => [x - 0.06, y + (i && i < l.length - 1 ? 0.085 : 0.035), z]));
  // Außenspiegel, Türgriffe, Fugen, Seitenleiste, Radhäuser
  for (const s of [1, -1]) {
    box(black, 0.14, 0.05, 0.07, s * 0.87, 1.0, -0.72); box(black, 0.19, 0.035, 0.11, s * 0.985, 0.985, -0.72);
    const mir = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 12), paint); mir.scale.set(1.15, 0.72, 0.6); mir.position.set(s * 0.985, 1.045, -0.72); add(mir);
    for (const z of [0.2, 1.15]) box(chrome, 0.02, 0.028, 0.15, s * (half(z) + 0.004), 0.845, z);
    for (const z of [-0.86, 0.45, 1.42]) box(black, 0.004, 0.6, 0.008, s * (half(z) + 0.0045), 0.6, z);
    box(chrome, 0.012, 0.022, 1.95, s * (half(0) + 0.004), 0.34, -0.05);
    for (const [a] of axles) { const arc = new THREE.Mesh(new THREE.TorusGeometry(ARCH, 0.018, 8, 40, Math.PI), black); arc.rotation.y = Math.PI / 2; arc.position.set(s * (half(a) - 0.012), WR, a); add(arc); box(black, 0.02, 0.3, 0.7, s * 0.6, WR + 0.12, a); }
  }
  // Front: breiter Grill mit Chromlamellen, unterer Lufteinlass; Heck: Stoßfänger und Auspuffblenden
  box(black, 0.68, 0.17, 0.03, 0, 0.62, zF - 0.008); for (const y of [0.56, 0.6, 0.64, 0.685]) box(chrome, 0.68, 0.012, 0.02, 0, y, zF - 0.026);
  box(black, 1.1, 0.13, 0.03, 0, 0.42, zF - 0.008);
  box(black, 1.36, 0.14, 0.03, 0, 0.5, zR + 0.008);
  for (const s of [1, -1]) box(chrome, 0.24, 0.06, 0.03, s * 0.46, 0.47, zR + 0.02);
  // VW-Zeichen
  const logo = (y, z, ry) => {
    if (typeof document === 'undefined') return;
    const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d');
    q.fillStyle = '#0c2d5e'; q.beginPath(); q.arc(64, 64, 62, 0, 7); q.fill(); q.strokeStyle = '#eef2f6'; q.lineWidth = 8; q.lineJoin = 'round'; q.beginPath(); q.arc(64, 64, 56, 0, 7); q.stroke();
    q.beginPath(); q.moveTo(45, 14); q.lineTo(64, 56); q.lineTo(83, 14); q.moveTo(16, 40); q.lineTo(45, 108); q.lineTo(64, 70); q.lineTo(83, 108); q.lineTo(112, 40); q.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.075, 32), new THREE.MeshStandardMaterial({ map: t, roughness: 0.3, metalness: 0.4 })); m.position.set(0, y, z); m.rotation.y = ry; body.add(m);
  };
  logo(0.625, zF - 0.042, Math.PI); logo(0.87, zR + 0.03, 0);
  const head = std(0x1b1d20, { emissive: new THREE.Color('#fff3da'), emissiveIntensity: 1 }), tail = std(0x2a0306, { roughness: 0.15, emissive: new THREE.Color('#d80a14'), emissiveIntensity: 0.35 });
  // Ausschnitt der Flanke zwischen zwei Höhenanteilen, knapp vor dem Blech
  const flank = (k0, k1) => (z) => { const w = half(z), y0 = floor(z), t = Math.max(belt(z), y0 + 0.08); return [k0, (k0 + k1) / 2, k1].map(k => [w - (k > 0.72 ? 0.03 * (k - 0.72) / 0.18 : 0) + 0.006, y0 + (t - y0) * k]); };
  head.side = tail.side = THREE.DoubleSide;
  loft(head, zs(zF, -2.08), flank(0.72, 0.9)); loft(tail, zs(2.02, zR), flank(0.68, 0.93));
  for (const s of [1, -1]) {
    box(head, 0.3, 0.07, 0.04, s * 0.5, 0.65, zF - 0.006); box(chrome, 0.31, 0.012, 0.03, s * 0.5, 0.694, zF - 0.012);
    box(tail, 0.4, 0.14, 0.03, s * 0.5, 0.82, zR + 0.006); box(black, 0.2, 0.025, 0.035, s * 0.46, 0.82, zR + 0.008);
  }
  box(black, 0.32, 0.02, 0.1, 0, 1.33, 2.14, 0.55); box(tail, 0.22, 0.022, 0.03, 0, 1.3, 2.185, 0.55);   // Dachspoiler mit drittem Bremslicht
  box(black, 0.02, 0.02, 0.42, 0.12, 1.14, 2.31, 0.9);   // Heckwischer
  // Beschriftung und Kennzeichen
  const label = (text, fg, bg, w, h, x, y, z, ry) => {
    if (typeof document === 'undefined') return;
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const q = c.getContext('2d');
    if (bg) { q.fillStyle = bg; q.fillRect(0, 0, 512, 128); }
    q.fillStyle = fg; q.font = '900 92px Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.translate(256, 70); q.scale(500 / q.measureText(text).width, 1); q.fillText(text, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5 })); m.position.set(x, y, z); m.rotation.y = ry; body.add(m);
  };
  for (const s of [1, -1]) {
    label('HILTI', '#ffffff', null, 0.98, 0.3, s * (W / 2 + 0.007), 0.73, -0.24, s * Math.PI / 2);
    label('0800-888 55 22', '#ffffff', null, 0.7, 0.175, s * (W / 2 + 0.007), 0.78, 0.9, s * Math.PI / 2);
    label('www.hilti.de', '#ffffff', null, 0.62, 0.155, s * (W / 2 + 0.007), 0.66, 0.9, s * Math.PI / 2);
  }
  label('HILTI', '#ffffff', null, 0.46, 0.115, 0.34, 0.715, zR + 0.03, 0);
  label('PASSAT', '#d7dce0', null, 0.34, 0.085, 0, 0.75, zR + 0.03, 0);
  label('HI LT 12345', '#111111', '#f2f2f2', 0.52, 0.12, 0, 0.6, zR + 0.03, 0);
  label('HI LT 12345', '#111111', '#f2f2f2', 0.52, 0.12, 0, 0.48, zF - 0.03, Math.PI);
  // Räder
  const tireM = std(0x15151a, { roughness: 0.95, metalness: 0, vertexColors: true }), silver = std(0xc4c9ce, { roughness: 0.28, metalness: 0.9 });
  for (const [z, front] of axles) for (const s of [1, -1]) {
    const tire = wheel(WR, 0.23, 0, 0, 0, s, 0, { fine: true }).filter(g => g.userData.tint !== 3);
    const pivot = new THREE.Group(), spin = new THREE.Group(); pivot.position.set(s * spec.track / 2, WR, z);
    const geo = mergeTinted(tire); geo.deleteAttribute('tint'); const q = new THREE.Mesh(geo, tireM); q.castShadow = true; spin.add(q);
    const part = (g, m, x) => { const o = new THREE.Mesh(g, m); o.position.x = s * x; spin.add(o); return o; };
    part(new THREE.CylinderGeometry(0.235, 0.235, 0.14, 32).rotateZ(Math.PI / 2), black, 0.02);
    part(new THREE.TorusGeometry(0.228, 0.016, 10, 40).rotateY(Math.PI / 2), silver, 0.112);
    for (let i = 0; i < 5; i++) for (const d of [-0.14, 0.14]) { const a = i * Math.PI * 2 / 5 + d, o = part(new THREE.BoxGeometry(0.02, 0.205, 0.032), silver, 0.108); o.position.y = Math.cos(a) * 0.125; o.position.z = Math.sin(a) * 0.125; o.rotation.x = a; }
    part(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 20).rotateZ(Math.PI / 2), silver, 0.11);
    pivot.add(spin); group.add(pivot); wheels.push({ pivot, spin, front, side: s });
  }
  const spot = new THREE.SpotLight(0xfff4e0, 0, 120, 0.5, 0.45, 1.4); spot.position.set(0, 0.7, zF); spot.target.position.set(0, 0, zF - 30); body.add(spot, spot.target);
  const sh = contactShadowMesh(W, zF, zR, axles.flatMap(([z]) => [[spec.track / 2, z, 0.4], [-spec.track / 2, z, 0.4]])); if (sh) group.add(sh);
  return { group, wheels, wing: null, headMat: head, tailMat: tail, markMat: null, bodyMat: paint, lights: { spot }, len: L, zF: zF - 0.05, zR, mid: 0, trailers: [], cams: { hood: { pos: [0, 1.35, -0.55] } } };
}
