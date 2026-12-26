// Bausteine für Verkehrsfahrzeuge (Pkw, Lkw, Busse): farbige Teile mit Oberflächen-Kennung, Leuchten mit Funktion,
// Räder, Kennzeichen, Hüllen aus Schnitten und eine einfache Strichschrift.
// Oberfläche (tint): 1 Lack (Instanzfarbe), 2 abgeleitete Farbe, 0 Kunststoff, −1 Glas, 3 Metall, 4 Zweitfarbe, 5 Lack in fester Farbe
import * as THREE from 'three';
import { roundBox } from './body.js';

export const W1 = [1, 1, 1], BLK = [0.026, 0.026, 0.028], DRK = [0.055, 0.055, 0.06], GLS = [0.04, 0.05, 0.062], ALU = [0.62, 0.63, 0.65], STEEL = [0.4, 0.41, 0.43], PLATE = [0.84, 0.84, 0.82], RED = [0.34, 0.014, 0.012];

export function tp(g, c, tint = 0) {
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c[0]; a[i * 3 + 1] = c[1]; a[i * 3 + 2] = c[2]; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.userData.tint = tint;
  if (!g.index) { const ix = new Array(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(ix); }
  return g;
}
export const B = (w, h, d, x, y, z, c, t = 0, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); return tp(g.translate(x, y, z), c, t); };
export const RB = (w, h, d, r, x, y, z, c, t = 0, bv = 0.04, seg = 3) => tp(roundBox(w, h, d, r, x, y, z, bv, seg), c, t);
export const CX = (r, w, x, y, z, c, t = 0, seg = 12) => tp(new THREE.CylinderGeometry(r, r, w, seg).rotateZ(Math.PI / 2).translate(x, y, z), c, t);
export const CY = (r, h, x, y, z, c, t = 0, seg = 12, r2 = r) => tp(new THREE.CylinderGeometry(r2, r, h, seg).translate(x, y, z), c, t);
export const CZ = (r, l, x, y, z, c, t = 0, seg = 12) => tp(new THREE.CylinderGeometry(r, r, l, seg).rotateX(Math.PI / 2).translate(x, y, z), c, t);

// Viereck aus vier Ecken; out: Richtung, in die die Vorderseite zeigen soll
export function Q4(p, c, t = 0, out = null) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); let ix = [0, 1, 2, 0, 2, 3];
  if (out) {
    const [a, b, d] = p, nx = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), nz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
    if (nx * out[0] + ny * out[1] + nz * out[2] < 0) ix = [0, 2, 1, 0, 3, 2];
  }
  g.setIndex(ix); g.computeVertexNormals(); return tp(g, c, t);
}
// Rechteck flach auf einer Fahrzeugseite: face 'R' (x+), 'L' (x−), 'F' (Bug), 'B' (Heck), 'T' (oben); u nach rechts aus Sicht des Betrachters, d Ebene
export const FACE = { R: { p: (u, v, d) => [d, v, -u], n: [1, 0, 0] }, L: { p: (u, v, d) => [-d, v, u], n: [-1, 0, 0] }, F: { p: (u, v, d) => [-u, v, d], n: [0, 0, -1] }, B: { p: (u, v, d) => [u, v, d], n: [0, 0, 1] }, T: { p: (u, v, d) => [u, d, -v], n: [0, 1, 0] } };
export const flat = (face, d, pts, c, t = 0) => { const F = FACE[face]; return Q4(pts.map(([u, v]) => F.p(u, v, d)), c, t, F.n); };
export const plane = (face, d, u, v, w, h, c, t = 0) => flat(face, d, [[u - w / 2, v - h / 2], [u + w / 2, v - h / 2], [u + w / 2, v + h / 2], [u - w / 2, v + h / 2]], c, t);

// ---------- Strichschrift (Raster 4 × 6)
const O_ = [[1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 1], [3, 0], [1, 0]], P_ = [[0, 0], [0, 6], [3, 6], [4, 5], [4, 3.8], [3, 2.8], [0, 2.8]];
const GLYPH = {
  A: [[[0, 0], [0, 4], [2, 6], [4, 4], [4, 0]], [[0, 2.4], [4, 2.4]]], B: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3.2], [0, 3.2]], [[3, 3.2], [4, 2.2], [4, 1], [3, 0], [0, 0]]],
  C: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1]]], D: [[[0, 0], [0, 6], [2.6, 6], [4, 4.6], [4, 1.4], [2.6, 0], [0, 0]]],
  E: [[[4, 6], [0, 6], [0, 0], [4, 0]], [[0, 3.1], [3.2, 3.1]]], F: [[[4, 6], [0, 6], [0, 0]], [[0, 3.1], [3.2, 3.1]]], G: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2.8], [2.2, 2.8]]],
  H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]], I: [[[0, 0], [0, 6]]], J: [[[3.4, 6], [3.4, 1], [2.4, 0], [1, 0], [0, 1]]], K: [[[0, 0], [0, 6]], [[4, 6], [0, 2.6]], [[1.4, 3.8], [4, 0]]],
  L: [[[0, 6], [0, 0], [3.8, 0]]], M: [[[0, 0], [0, 6], [2, 3], [4, 6], [4, 0]]], N: [[[0, 0], [0, 6], [4, 0], [4, 6]]], O: [O_], P: [P_], Q: [O_, [[2.6, 1.4], [4.2, -0.4]]], R: [P_, [[2, 2.8], [4, 0]]],
  S: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 4], [1, 3.2], [3, 2.8], [4, 2], [4, 1], [3, 0], [1, 0], [0, 1]]], T: [[[0, 6], [4, 6]], [[2, 6], [2, 0]]], U: [[[0, 6], [0, 1], [1, 0], [3, 0], [4, 1], [4, 6]]],
  V: [[[0, 6], [2, 0], [4, 6]]], W: [[[0, 6], [1, 0], [2, 4], [3, 0], [4, 6]]], X: [[[0, 0], [4, 6]], [[0, 6], [4, 0]]], Y: [[[0, 6], [2, 3], [4, 6]], [[2, 3], [2, 0]]], Z: [[[0, 6], [4, 6], [0, 0], [4, 0]]],
  0: [O_], 1: [[[0.6, 4.8], [2, 6], [2, 0]]], 2: [[[0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [0, 0], [4, 0]]], 3: [[[0, 5.4], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3.2], [1.4, 3.2]], [[3, 3.2], [4, 2.2], [4, 1], [3, 0], [1, 0], [0, 0.6]]],
  4: [[[3, 0], [3, 6], [0, 1.8], [4, 1.8]]], 5: [[[4, 6], [0.3, 6], [0, 3.4], [3, 3.6], [4, 2.8], [4, 1], [3, 0], [1, 0], [0, 0.8]]], 6: [[[3.6, 6], [1.4, 6], [0, 4], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2.4], [3, 3.4], [0, 3]]],
  7: [[[0, 6], [4, 6], [1.4, 0]]], 8: [[[1, 3.2], [0, 4.2], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4.2], [3, 3.2], [1, 3.2], [0, 2.2], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2.2], [3, 3.2]]], 9: [[[0.4, 0], [2.6, 0], [4, 2], [4, 5], [3, 6], [1, 6], [0, 5], [0, 3.6], [1, 2.6], [4, 3]]],
  '-': [[[0.6, 3], [3.4, 3]]], '.': [[[0, 0], [0, 0.6]]], '/': [[[0, 0], [3, 6]]], '&': [[[4, 0], [1, 4.4], [1.4, 6], [2.6, 6], [2.8, 4.6], [0, 1.4], [1, 0], [2.6, 0], [4, 2]]],
};
const GW = (ch) => ch === ' ' ? 2.2 : ch === 'I' || ch === '.' ? 0 : ch === '1' ? 2.4 : 4;
export function textWidth(str, h, gap = 1.7) { let w = 0; for (const ch of str) w += GW(ch) + gap; return (w - gap) * h / 6; }
// Linienzüge des Textes: Mitte (u, v), Höhe h → [[[u,v],…],…]
export function textLines(str, u, v, h, gap = 1.7) {
  const s = h / 6, out = []; let x = u - textWidth(str, h, gap) / 2; const y = v - h / 2;
  for (const ch of str) { const G = GLYPH[ch]; if (G) for (const L of G) out.push(L.map(([a, b]) => [x + a * s, y + b * s])); x += (GW(ch) + gap) * s; }
  return out;
}
export function strokeQuads(lines, sw) {
  const q = [];
  for (const L of lines) for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ex = dx / l * sw / 2, ey = dy / l * sw / 2, nx = -ey, ny = ex; q.push([[a[0] - ex + nx, a[1] - ey + ny], [a[0] - ex - nx, a[1] - ey - ny], [b[0] + ex - nx, b[1] + ey - ny], [b[0] + ex + nx, b[1] + ey + ny]]); }
  return q;
}
// Viele Vierecke derselben Fläche als ein Teil
export function quads(face, d, list, c, t = 0) {
  const F = FACE[face], pos = [], nor = [], ix = [];
  for (const q of list) {
    const k = pos.length / 3; for (const [u, v] of q) { pos.push(...F.p(u, v, d)); nor.push(...F.n); }
    let a = 0; for (let i = 0; i < 4; i++) { const m = q[i], n = q[(i + 1) % 4]; a += m[0] * n[1] - n[0] * m[1]; }
    // Drehsinn: gegen den Uhrzeigersinn aus Sicht des Betrachters ist vorn
    if (a > 0) ix.push(k, k + 1, k + 2, k, k + 2, k + 3); else ix.push(k, k + 2, k + 1, k, k + 3, k + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix); return tp(g, c, t);
}
export const text = (face, d, str, u, v, h, sw, c, t = 0, gap = 1.7) => quads(face, d, strokeQuads(textLines(str, u, v, h, gap), sw), c, t);

// ---------- Leuchten: Farbe und Funktion je Eckpunkt
// kind: 0 Tagfahr-/Abblendlicht, 1 Rück-/Bremslicht, 2 Blinker rechts, 3 Blinker links, 4 Anzeige (immer an), 5 nur Bremslicht, 6 Umrisslicht (nachts), 7 Blaulicht/Rundumlicht
export const LC = { head: [1, 0.96, 0.88], tail: [1, 0.07, 0.045], ind: [1, 0.42, 0.04], text: [1, 0.55, 0.08], mark: [1, 0.5, 0.08], blue: [0.1, 0.3, 1], white: [1, 0.98, 0.94] };
export const LB = (w, h, d, x, y, z, c, kind) => ({ g: new THREE.BoxGeometry(w, h, d).translate(x, y, z), c, kind });
export const LQ = (face, d, list, c, kind) => ({ g: quads(face, d, list, W1), c, kind });
export const sideKind = (x) => x > 0 ? 2 : 3;   // Blinker nach Fahrzeugseite
export function lightGeo(list) {
  let nv = 0; const pos = [], col = [], kin = [], idx = [];
  for (const { g, c, kind } of list) {
    const p = g.attributes.position.array, n = p.length / 3;
    for (let i = 0; i < n; i++) { pos.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); col.push(...c); kin.push(typeof kind === 'function' ? kind(p[i * 3]) : kind); }
    if (g.index) for (const i of g.index.array) idx.push(i + nv); else for (let i = 0; i < n; i++) idx.push(i + nv);
    nv += n;
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.setAttribute('kind', new THREE.Float32BufferAttribute(kin, 1)); o.setIndex(idx); o.computeBoundingSphere(); return o;
}

// ---------- Rad (Achse X, Außenseite +x). lod 0 fein, 1 einfach; o: { truck, dual, style, spokes, fine (fahrbarer Lkw: Profilrillen, Handlöcher) }
export function wheel(r, w, x, y, z, sd, lod, o = {}) {
  const parts = [], seg = lod ? 10 : o.fine ? 44 : 20, ri = r * (o.truck ? 0.6 : 0.68), hw = w / 2, V = (a, b) => new THREE.Vector2(a, b);
  const lathe = (pts, c, t) => parts.push(tp(new THREE.LatheGeometry(pts, seg).rotateZ(-Math.PI / 2), c, t));
  const groove = (k) => [V(r, hw * k - 0.012), V(r - 0.014, hw * k - 0.007), V(r - 0.014, hw * k + 0.007), V(r, hw * k + 0.012)];
  lathe(lod ? [V(ri, -hw), V(r, -hw), V(r, hw), V(ri, hw)] : o.fine ? [V(ri, -hw * 0.9), V(r * 0.93, -hw), V(r * 0.985, -hw * 0.94), V(r, -hw * 0.84), ...(o.dual ? [-0.72, -0.4, -0.18] : [-0.6, -0.2]).flatMap(groove), ...(o.dual ? [V(r, -hw * 0.09), V(r * 0.9, -hw * 0.03), V(r * 0.9, hw * 0.03), V(r, hw * 0.09)] : []), ...(o.dual ? [0.18, 0.4, 0.72] : [0.2, 0.6]).flatMap(groove), V(r, hw * 0.84), V(r * 0.985, hw * 0.94), V(r * 0.93, hw), V(r * 0.8, hw * 0.97), V(ri, hw * 0.92)] : [V(ri, -hw * 0.9), V(r * 0.93, -hw), V(r * 0.99, -hw * 0.86), V(r, -hw * 0.4), V(r, hw * 0.4), V(r * 0.99, hw * 0.86), V(r * 0.93, hw), V(ri, hw * 0.92)], [0.026, 0.026, 0.027], 0);
  if (o.truck) {
    const c = o.rim || ALU;
    if (o.dual) lathe([V(ri, hw * 0.94), V(ri * 0.9, hw * 0.97), V(ri * 0.84, hw * 0.3), V(ri * 0.5, hw * 0.22), V(ri * 0.44, hw * 0.55), V(0.001, hw * 0.6)], c, 3);
    else lathe([V(ri, hw * 0.92), V(ri * 0.9, hw * 0.98), V(ri * 0.8, hw * 0.55), V(ri * 0.62, hw * 0.75), V(ri * 0.4, hw * 0.75), V(ri * 0.36, hw * 1.04), V(0.001, hw * 1.04)], c, 3);
    if (!lod) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; parts.push(CX(0.018, 0.05, hw * (o.dual ? 0.25 : 0.8), Math.cos(a) * ri * 0.52, Math.sin(a) * ri * 0.52, STEEL, 3, o.fine ? 8 : 5)); if (o.fine) parts.push(CX(ri * 0.085, 0.02, hw * (o.dual ? 0.3 : 0.665), Math.cos(a + 0.31) * ri * 0.72, Math.sin(a + 0.31) * ri * 0.72, BLK, 0, 12)); }
  } else if (lod) lathe([V(ri, hw * 0.88), V(ri * 0.88, hw * 0.94), V(ri * 0.3, hw * 0.74), V(ri * 0.14, hw * 0.88), V(0.001, hw * 0.88)], o.style === 2 ? [0.12, 0.12, 0.13] : [0.46, 0.47, 0.49], 3);
  else {
    lathe([V(ri, hw * 0.9), V(ri * 0.95, hw * 0.98), V(ri * 0.88, hw * 0.86), V(ri * 0.86, hw * 0.2)], o.style === 2 ? [0.12, 0.12, 0.13] : [0.55, 0.56, 0.58], 3);
    lathe([V(ri * 0.88, hw * 0.24), V(0.001, hw * 0.24)], [0.045, 0.045, 0.05], 0);
    lathe([V(ri * 0.62, hw * 0.3), V(0.001, hw * 0.3)], [0.3, 0.3, 0.31], 3);   // Bremsscheibe
    const n = [5, 7, 10][(o.style || 0) % 3], c = o.style === 2 ? [0.13, 0.13, 0.14] : [0.6, 0.61, 0.63], sw = n === 5 ? 0.3 : n === 7 ? 0.2 : 0.13;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, g = new THREE.BoxGeometry(0.03, ri * 0.74, r * sw), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const u = p.getY(q) / (ri * 0.74) + 0.5; p.setX(q, p.getX(q) + hw * (0.72 + 0.14 * u)); p.setY(q, ri * (0.16 + 0.74 * u)); p.setZ(q, p.getZ(q) * (0.62 + 0.38 * u)); } g.rotateX(a); parts.push(tp(g, c, 3)); }
    parts.push(CX(ri * 0.2, 0.03, hw * 0.72, 0, 0, c, 3, 10));
  }
  for (const g of parts) { if (sd < 0) flipX(g); g.translate(x, y, z); }
  return parts;
}
export function flipX(g) { g.scale(-1, 1, 1); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } return g; }

// Kennzeichen: Schild, blaues Feld, angedeutete Schrift. s: Blickrichtung (−1 vorn, 1 hinten)
export function plate(p, x, y, z, s, eu = true, w = 0.52, h = 0.112) {
  p.push(B(w, h, 0.014, x, y, z, PLATE, 0)); const face = s < 0 ? 'F' : 'B', d = z + s * 0.009;
  if (eu) p.push(plane(face, d, (s < 0 ? -x : x) - w / 2 + 0.028, y, 0.045, h * 0.9, [0.02, 0.09, 0.45], 0));
  const q = []; for (let i = 0; i < 7; i++) if (i !== 2) { const u = (s < 0 ? -x : x) - w / 2 + 0.095 + i * (w - 0.13) / 7; q.push([[u - 0.014, y - h * 0.28], [u + 0.014, y - h * 0.28], [u + 0.014, y + h * 0.28], [u - 0.014, y + h * 0.28]]); }
  p.push(quads(face, d, q, [0.04, 0.04, 0.045], 0));
}

// Hülle aus waagerechten Schnitten (Fahrerhäuser, Busfronten): sec [{ y, f (Bug z), b (Heck z), w (halbe Breite), r (Eckradius vorn), q (Eckradius hinten), bow }]
// Gleiche Höhe zweimal = scharfe Kante. n: Stufen je Ecke
export function shell(sec, n = 5, caps = true) {
  const rows = sec.map(s => {
    const R = Math.max(0.01, Math.min(s.r ?? 0.3, s.w * 0.9)), Q = Math.max(0.01, s.q ?? 0.05), bow = s.bow ?? 0.05, fz = (x) => s.f + bow * (x / s.w) ** 2, h = [];
    for (const u of [0, 0.5, 1]) h.push([(s.w - R) * u, fz((s.w - R) * u)]);
    const zc = fz(s.w - R) + R; for (let i = 1; i <= n; i++) { const a = i / n * Math.PI / 2; h.push([s.w - R + R * Math.sin(a), zc - R * Math.cos(a)]); }
    h.push([s.w, Math.max(zc, s.b - Q)]); for (let i = 1; i <= 2; i++) { const a = i / 2 * Math.PI / 2; h.push([s.w - Q + Q * Math.cos(a), s.b - Q + Q * Math.sin(a)]); }
    h.push([0, s.b]);
    return [...h, ...h.slice(1, -1).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => [x, s.y, z]);
  });
  const m = rows[0].length, pos = rows.flat(2), ix = [];
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < m; i++) { const a = j * m + i, b = j * m + (i + 1) % m, c = a + m, d = b + m; ix.push(a, c, b, b, c, d); }
  if (caps) for (const [j, up] of [[0, false], [rows.length - 1, true]]) { const k = pos.length / 3; for (const v of rows[j]) pos.push(...v); for (let i = 1; i + 1 < m; i++) if (up) ix.push(k, k + i + 1, k + i); else ix.push(k, k + i, k + i + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

// Kotflügel: Bogen über dem Rad (Achse X), von a0 bis a1 (Winkel, 0 = hinten, π = vorn), Breite w um x
export function fender(r, w, x, y, z, c, t = 0, n = 8, a0 = 0.05, a1 = Math.PI - 0.05, th = 0.035) {
  const pos = [], ix = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, cs = Math.cos(a), sn = Math.sin(a); for (const [q, s] of [[r, -1], [r + th, -1], [r + th, 1], [r, 1]]) pos.push(x + s * w / 2, y + sn * q, z + cs * q); }
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4, e = a + 4, f = b + 4; ix.push(a, b, e, b, f, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); const h = g.toNonIndexed(); h.computeVertexNormals(); return tp(h, c, t);
}
