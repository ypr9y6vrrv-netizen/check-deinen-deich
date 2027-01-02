// Offene Auflieger für Aufträge: Plateau mit Holz, Stahl, Rohren oder Betonteilen und Tieflader mit Baumaschine.
// Bezugspunkt: Achsmitte z = 0, Bug bei negativem z (wie die Auflieger in trucks.js). Alle Formen sind frei gestaltet.
import * as THREE from 'three';
import { loft, extrudeSide } from './decal.js';
import { W1, BLK, DRK, GLS, ALU, STEEL, tp, B, RB, CX, CY, CZ, plane } from './parts.js';

const HOLZ = [0.42, 0.26, 0.13], SCHNITT = [0.72, 0.52, 0.3], GURT = [0.75, 0.3, 0.02], BOHLE = [0.2, 0.14, 0.09];
const gurte = (p, zs, w, y0, y1) => { for (const z of zs) { p.push(B(w + 0.03, 0.012, 0.05, 0, y1 + 0.008, z, GURT, 0)); for (const s of [1, -1]) p.push(B(0.012, y1 - y0, 0.05, s * (w / 2 + 0.012), (y0 + y1) / 2, z, GURT, 0)); } };

const LADUNG = {
  holz(p, y, z0, z1) {   // drei Stapel Rundholz zwischen Rungen
    const r = 0.17, L = 3.9; let k = 0; for (const zc of [z0 + 2.3, (z0 + z1) / 2, z1 - 2.3]) {
      for (let j = 0; j < 6; j++) for (let i = 0; i < 7 - (j % 2); i++) { const q = r * (0.86 + 0.14 * Math.sin(k++ * 2.7)), x = (i - (6 - (j % 2)) / 2) * 0.35, yy = y + 0.19 + j * 0.305, l = L + 0.2 * Math.sin(k * 1.9); p.push(tp(new THREE.CylinderGeometry(q, q * 1.05, l, 9, 1, true).rotateX(Math.PI / 2).translate(x, yy, zc), HOLZ.map(v => v * (0.8 + 0.3 * Math.abs(Math.sin(k)))), 0)); for (const s of [1, -1]) p.push(tp(new THREE.CircleGeometry(q, 9).rotateY(s > 0 ? 0 : Math.PI).translate(x, yy, zc + s * l / 2), SCHNITT, 0)); }
      for (const z of [zc - 1.3, zc + 1.3]) for (const s of [1, -1]) p.push(B(0.08, 2.1, 0.1, s * 1.24, y + 1.05, z, ALU, 3)); gurte(p, [zc - 0.7, zc + 0.7], 2.4, y, y + 1.95);
    }
  },
  stahl(p, y, z0, z1) {   // Stahlrollen in Mulden
    for (let i = 0; i < 4; i++) { const z = z0 + 2.2 + i * (z1 - z0 - 4.4) / 3, pts = [[0.3, -0.75], [0.3, 0.75], [0.72, 0.75], [0.76, 0.7], [0.76, -0.7], [0.72, -0.75], [0.3, -0.75]].reverse().map(q => new THREE.Vector2(q[0], q[1])); p.push(tp(new THREE.LatheGeometry(pts, 36).rotateZ(Math.PI / 2).translate(0, y + 0.86, z), [0.5, 0.52, 0.55], 3)); for (const s of [1, -1]) p.push(B(1.7, 0.2, 0.18, 0, y + 0.1, z + s * 0.52, BOHLE, 0)); for (const x of [-0.45, 0.45]) p.push(tp(new THREE.TorusGeometry(0.772, 0.012, 6, 36).rotateY(Math.PI / 2).translate(x, y + 0.86, z), GURT, 0)); }
  },
  rohre(p, y, z0, z1) {
    const L = z1 - z0 - 1.0, zc = (z0 + z1) / 2, r = 0.38; [[3, 0], [2, 1], [1, 2]].forEach(([n, j]) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.79, yy = y + 0.46 + j * 0.69, pts = [[r - 0.025, -L / 2], [r, -L / 2], [r, L / 2], [r - 0.025, L / 2], [r - 0.025, -L / 2]].reverse().map(q => new THREE.Vector2(q[0], q[1])); p.push(tp(new THREE.LatheGeometry(pts, 26).rotateX(Math.PI / 2).translate(x, yy, zc), [0.06, 0.2, 0.36], 5)); } }); for (const z of [zc - 4, zc, zc + 4]) { p.push(B(2.4, 0.08, 0.12, 0, y + 0.04, z, BOHLE, 0)); for (const s of [1, -1]) p.push(B(0.09, 1.3, 0.1, s * 1.22, y + 0.65, z, ALU, 3)); }
  },
  beton(p, y, z0, z1) {
    for (const zc of [(z0 * 3 + z1) / 4, (z0 + z1 * 3) / 4]) { for (let i = 0; i < 4; i++) { p.push(B(2.2, 0.24, 5.4, 0, y + 0.24 + i * 0.36, zc, [0.56, 0.56, 0.54], 0)); for (const z of [-1.8, 1.8]) p.push(B(2.1, 0.1, 0.12, 0, y + 0.07 + i * 0.36, zc + z, BOHLE, 0)); } gurte(p, [zc - 1.8, zc + 1.8], 2.24, y, y + 1.45); }
  },
  bagger(p, y, z0, z1) {   // Kettenbagger mit eingeklapptem Ausleger, Heck nach vorn
    const G = [0.85, 0.5, 0.02], zc = z0 + 3.2; for (const s of [1, -1]) { p.push(tp(extrudeSide([[zc - 2.0, y + 0.45], [zc - 1.75, y + 0.06], [zc + 1.75, y + 0.06], [zc + 2.0, y + 0.45], [zc + 1.75, y + 0.84], [zc - 1.75, y + 0.84]], 0.5).translate(s * 0.95 - 0.25, 0, 0), BLK, 0)); for (let i = 0; i < 6; i++) p.push(CX(0.16, 0.52, s * 0.95, y + 0.3, zc - 1.5 + i * 0.6, DRK, 0, 14)); for (const z of [-1.72, 1.72]) p.push(CX(0.3, 0.53, s * 0.95, y + 0.45, zc + z, [0.3, 0.3, 0.31], 3, 20)); }
    p.push(CY(0.62, 0.2, 0, y + 0.95, zc, DRK, 0, 24)); p.push(RB(2.4, 0.95, 2.9, 0.3, 0, y + 1.5, zc - 0.35, G, 5, 0.1, 4)); p.push(RB(0.92, 1.35, 1.5, 0.12, -0.7, y + 2.05, zc + 0.75, G, 5, 0.08, 3)); p.push(plane('L', 1.165, zc + 0.78, y + 2.2, 1.2, 0.8, GLS, -1), plane('B', zc + 1.505, -0.7, y + 2.15, 0.76, 0.95, GLS, -1), plane('R', -0.235, -(zc + 0.78), y + 2.3, 1.2, 0.6, GLS, -1)); for (let i = 0; i < 5; i++) p.push(B(1.5, 0.03, 0.02, 0.2, y + 1.3 + i * 0.1, zc - 1.81, BLK, 0));
    p.push(tp(extrudeSide([[zc + 0.7, y + 1.5], [zc + 2.5, y + 2.75], [zc + 4.9, y + 2.0], [zc + 5.0, y + 1.72], [zc + 2.6, y + 2.25], [zc + 0.95, y + 1.25]], 0.34).translate(0.28, 0, 0), G, 5)); p.push(tp(extrudeSide([[zc + 4.75, y + 2.3], [zc + 5.15, y + 2.15], [zc + 4.4, y + 0.75], [zc + 4.15, y + 0.85]], 0.26).translate(0.32, 0, 0), G, 5)); p.push(tp(extrudeSide([[zc + 4.6, y + 1.0], [zc + 3.9, y + 0.95], [zc + 3.3, y + 0.5], [zc + 3.45, y + 0.08], [zc + 4.3, y + 0.05], [zc + 4.75, y + 0.45]], 0.95).translate(-0.02, 0, 0), [0.22, 0.22, 0.23], 3));
    for (const [a, b] of [[[zc + 1.1, y + 1.15], [zc + 2.7, y + 2.35]], [[zc + 2.7, y + 2.85], [zc + 4.6, y + 2.4]]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new THREE.CylinderGeometry(0.06, 0.06, l, 12).rotateX(Math.PI / 2 - Math.atan2(b[1] - a[1], b[0] - a[0])).translate(0.45, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2); p.push(tp(g, STEEL, 3)); }
  },
};
export const MOTIVE = Object.keys(LADUNG);

// running: Fahrgestell aus trucks.js. tief: abgesenkte Ladefläche zwischen Schwanenhals und Achsen
export const offenParts = (running, o) => (p, li, d) => {
  const zf = -9.3, zr = 4.3, tief = o.kind === 'tief', y = tief ? 1.14 : 1.3; running(p, li, d, { zf, zr, floor: tief ? 1.02 : 1.2, W: 2.55, guard: !tief });
  if (tief) {
    p.push(B(2.5, 0.16, zr + 6.3, 0, 1.06, (zr - 6.3) / 2, W1, 1)); p.push(B(2.4, 0.02, zr + 6.2, 0, 1.145, (zr - 6.3) / 2, BOHLE, 0)); p.push(tp(extrudeSide([[zf, 1.2], [zf, 1.46], [-6.5, 1.46], [-5.9, 1.14], [-5.9, 0.98], [-6.7, 1.1]], 2.3).translate(-1.15, 0, 0), W1, 1));
    for (const s of [1, -1]) { p.push(tp(extrudeSide([[zr - 0.1, 0.9], [zr + 0.05, 0.9], [zr + 0.25, 2.3], [zr + 0.12, 2.32]], 0.7).translate(s * 0.75 - 0.35, 0, 0), ALU, 3)); p.push(plane('B', zr + 0.3, s * 1.0, 1.9, 0.42, 0.42, [0.8, 0.1, 0.03], 5)); } p.push(CY(0.07, 0.14, 1.05, 1.53, zf + 0.3, [0.9, 0.42, 0.02], 0, 14));
  } else {
    p.push(B(2.52, 0.12, zr - zf, 0, 1.23, (zf + zr) / 2, W1, 1)); p.push(B(2.44, 0.02, zr - zf - 0.1, 0, 1.295, (zf + zr) / 2, BOHLE, 0)); p.push(B(2.5, 1.5, 0.08, 0, 2.05, zf + 0.06, ALU, 3)); for (let i = 0; i < 5; i++) p.push(B(0.06, 1.5, 0.05, -1.1 + i * 0.55, 2.05, zf + 0.12, STEEL, 3));
  }
  (LADUNG[o.ladung] || (tief ? LADUNG.bagger : LADUNG.stahl))(p, y, tief ? -5.8 : zf + 0.2, zr);
};
void CZ; void loft;
