// Baukasten für Flugzeuge und Schiffe: sammelt Dreiecke mit Farbe, Flächenart und Bauteilkoordinaten.
// Achsen wie bei den Autos: x nach rechts, y nach oben, vorn = −z. Einheit Meter, Maßstab 1:1.
import * as THREE from 'three';

// Flächenarten (Attribut „art“, ausgewertet in lack.js)
export const A = {
  MATT: 0, RUMPF: 1, LEITWERK: 2, TRIEBWERK: 3, METALL: 4, GLAS: 5, GUMMI: 6, FLUEGEL: 7, SPITZE: 8, SCHRIFT: 9,
  ROT: 10, GRUEN: 11, WEISS: 12, BLITZ: 13, RUNDUM: 14, SCHEINWERFER: 15, FENSTER: 16, FAN: 17,
  STAHL: 18, DECK: 19, CONTAINER: 20, BALKON: 21, HAUT: 22, BLAU: 23,
};
export const FAHRWERK = 64;   // zusätzlich zur Art: Dieses Teil fährt nach dem Start ein
export const DREHT = 128;     // zusätzlich zur Art: Luftschraube oder Rotor, dreht sich bei laufendem Motor um teil.xyz (teil.w: 0 Längsachse, 1 Hochachse)

const c3 = new Map();
export const farbe = (h) => { if (Array.isArray(h)) return h; let c = c3.get(h); if (!c) { const q = new THREE.Color(h); c3.set(h, c = [q.r, q.g, q.b]); } return c; };

export class Bau {
  constructor() { this.P = []; this.N = []; this.C = []; this.K = []; this.Q = []; this.I = []; this.col = [1, 1, 1]; this.art = 0; this.sp = false; }
  get n() { return this.K.length; }
  set(col, art = 0) { this.col = farbe(col); this.art = art; return this; }
  // Eckpunkt mit Bauteilkoordinaten a…d
  v(x, y, z, nx, ny, nz, a = 0, b = 0, c = 0, d = 0) { this.P.push(x, y, z); this.N.push(nx, ny, nz); this.C.push(this.col[0], this.col[1], this.col[2]); this.K.push(this.art); this.Q.push(a, b, c, d); return this.K.length - 1; }
  tri(a, b, c) { this.I.push(a, b, c); }
  // Dreieck so herum, dass es zu den Normalen seiner Ecken passt
  t(a, b, c) {
    const P = this.P, N = this.N, ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * nx + ny * ny + nz * nz < 1e-14) return;
    if (nx * (N[a * 3] + N[b * 3] + N[c * 3]) + ny * (N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1]) + nz * (N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]) < 0) this.I.push(a, c, b); else this.I.push(a, b, c);
  }
  // Ebenes Viereck a b c d (Punkte [x, y, z]); Normale zeigt von „innen“ weg, sonst nach Umlaufsinn
  quad(a, b, c, d, innen = null, q = null) {
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) { nx = (c[1] - a[1]) * (d[2] - a[2]) - (c[2] - a[2]) * (d[1] - a[1]); ny = (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]); nz = (c[0] - a[0]) * (d[1] - a[1]) - (c[1] - a[1]) * (d[0] - a[0]); l = Math.hypot(nx, ny, nz); if (l < 1e-9) return; }
    if (innen && nx * (a[0] + c[0] - 2 * innen[0]) + ny * (a[1] + c[1] - 2 * innen[1]) + nz * (a[2] + c[2] - 2 * innen[2]) < 0) l = -l; nx /= l; ny /= l; nz /= l;
    const k = [a, b, c, d].map((p, i) => this.v(p[0], p[1], p[2], nx, ny, nz, ...(q ? q[i] : []))); this.t(k[0], k[1], k[2]); this.t(k[0], k[2], k[3]);
  }
  // Quader: Mitte x, y, z, Kanten w (x), h (y), l (z); weg: Seiten weglassen (Zeichen aus „oulrvh“: oben, unten, links, rechts, vorn, hinten)
  box(x, y, z, w, h, l, weg = '') {
    const X = [x - w / 2, x + w / 2], Y = [y - h / 2, y + h / 2], Z = [z - l / 2, z + l / 2], m = [x, y, z];
    if (!weg.includes('o')) this.quad([X[0], Y[1], Z[0]], [X[1], Y[1], Z[0]], [X[1], Y[1], Z[1]], [X[0], Y[1], Z[1]], m); if (!weg.includes('u')) this.quad([X[0], Y[0], Z[0]], [X[1], Y[0], Z[0]], [X[1], Y[0], Z[1]], [X[0], Y[0], Z[1]], m);
    if (!weg.includes('l')) this.quad([X[0], Y[0], Z[0]], [X[0], Y[1], Z[0]], [X[0], Y[1], Z[1]], [X[0], Y[0], Z[1]], m); if (!weg.includes('r')) this.quad([X[1], Y[0], Z[0]], [X[1], Y[1], Z[0]], [X[1], Y[1], Z[1]], [X[1], Y[0], Z[1]], m);
    if (!weg.includes('v')) this.quad([X[0], Y[0], Z[0]], [X[1], Y[0], Z[0]], [X[1], Y[1], Z[0]], [X[0], Y[1], Z[0]], m); if (!weg.includes('h')) this.quad([X[0], Y[0], Z[1]], [X[1], Y[0], Z[1]], [X[1], Y[1], Z[1]], [X[0], Y[1], Z[1]], m);
  }
  // Gitter aus Reihen gleich vieler Punkte R[i][j] = [x, y, z, a, b, c, d]; Normalen gemittelt, innen: ungefähre Mitte je Reihe
  netz(R, { zu = false, innen = null, hart = false } = {}) {
    const n = R.length, m = R[0].length, id = [], S = new Float64Array(n * m * 3), at = (i, j) => R[i][j];
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < m + (zu ? 1 : 0); j++) {
      const k = (j + 1) % m, a = at(i, j), b = at(i, k), c = at(i + 1, k), d = at(i + 1, j), ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (innen) { const o = innen[i], p = innen[i + 1]; if (nx * (a[0] + b[0] + c[0] + d[0] - 2 * (o[0] + p[0])) + ny * (a[1] + b[1] + c[1] + d[1] - 2 * (o[1] + p[1])) + nz * (a[2] + b[2] + c[2] + d[2] - 2 * (o[2] + p[2])) < 0) { nx = -nx; ny = -ny; nz = -nz; } }
      if (hart) { const l = Math.hypot(nx, ny, nz) || 1, q = [a, b, c, d].map(p => this.v(p[0], p[1], p[2], nx / l, ny / l, nz / l, p[3], p[4], p[5], p[6])); this.t(q[0], q[1], q[2]); this.t(q[0], q[2], q[3]); continue; }
      for (const [r, s] of [[i, j], [i, k], [i + 1, k], [i + 1, j]]) { const o = (r * m + s) * 3; S[o] += nx; S[o + 1] += ny; S[o + 2] += nz; }
    }
    if (hart) return null; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const o = (i * m + j) * 3, l = Math.hypot(S[o], S[o + 1], S[o + 2]) || 1, p = R[i][j]; id.push(this.v(p[0], p[1], p[2], S[o] / l, S[o + 1] / l, S[o + 2] / l, p[3], p[4], p[5], p[6])); }
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < m + (zu ? 1 : 0); j++) { const k = (j + 1) % m, a = id[i * m + j], b = id[i * m + k], c = id[(i + 1) * m + k], d = id[(i + 1) * m + j]; this.t(a, b, c); this.t(a, c, d); }
    return id;
  }
  // Vieleck in einer Ebene (konvex) schließen
  deckel(L, nx, ny, nz) { const k = L.map(p => this.v(p[0], p[1], p[2], nx, ny, nz, p[3], p[4], p[5], p[6])); for (let i = 1; i + 1 < k.length; i++) this.t(k[0], k[i], k[i + 1]); }
  // Drehkörper um eine Achse parallel z: Profil [[z, r], …]; sy: Stauchung in y; unten: flacher Boden (737-Gondel)
  dreh(x, y, prof, seg, { sy = 1, unten = 1, a = 0 } = {}) {
    const R = prof.map(([z, r], i) => Array.from({ length: seg }, (_, j) => { const w = j / seg * 2 * Math.PI, s = Math.sin(w), c = -Math.cos(w); return [x + s * r, y + c * r * sy * (c < 0 ? unten : 1), z, a + i, j / seg]; }));
    return this.netz(R, { zu: true, innen: prof.map(([z], i) => { const q = prof[Math.min(prof.length - 1, i + 1)], p = prof[Math.max(0, i - 1)]; return [x, y, z + Math.sign((q[1] - p[1]) || 0) * 0.001]; }) });
  }
  // Rundstab von a nach b
  stab(a, b, r, seg = 6, r2 = r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); if (l < 1e-6) return; const w = d.map(v => v / l), h = Math.abs(w[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; let u = [w[1] * h[2] - w[2] * h[1], w[2] * h[0] - w[0] * h[2], w[0] * h[1] - w[1] * h[0]]; const q = Math.hypot(...u); u = u.map(v => v / q); const t = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]], K = [];
    for (let j = 0; j < seg; j++) { const g = j / seg * 2 * Math.PI, c = Math.cos(g), s = Math.sin(g), nx = u[0] * c + t[0] * s, ny = u[1] * c + t[1] * s, nz = u[2] * c + t[2] * s; K.push(this.v(a[0] + nx * r, a[1] + ny * r, a[2] + nz * r, nx, ny, nz), this.v(b[0] + nx * r2, b[1] + ny * r2, b[2] + nz * r2, nx, ny, nz)); }
    for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; this.t(K[j * 2], K[k * 2], K[k * 2 + 1]); this.t(K[j * 2], K[k * 2 + 1], K[j * 2 + 1]); }
  }
  // Rad mit Achse in x-Richtung
  rad(x, y, z, r, b, seg = 14, nabe = '#9a9da0') {
    const k0 = this.art & FAHRWERK, R = []; this.set('#17181a', A.GUMMI | k0); const pr = [[-b / 2, r * 0.62], [-b / 2, r * 0.9], [-b * 0.3, r], [b * 0.3, r], [b / 2, r * 0.9], [b / 2, r * 0.62]];
    for (const [o, q] of pr) R.push(Array.from({ length: seg }, (_, j) => { const w = j / seg * 2 * Math.PI; return [x + o, y + Math.sin(w) * q, z + Math.cos(w) * q]; })); this.netz(R, { zu: true, innen: pr.map(([o]) => [x + o * 0.2, y, z]) });
    this.set(nabe, A.METALL | k0); for (const s of [-1, 1]) this.deckel(Array.from({ length: seg }, (_, j) => { const w = j / seg * 2 * Math.PI; return [x + s * b * 0.42, y + Math.sin(w) * r * 0.63, z + Math.cos(w) * r * 0.63]; }), s, 0, 0);
  }
  // Leuchte: kleiner Achtflächner
  leuchte(x, y, z, r, art, col) { this.set(col, art); const p = [[r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r]].map(q => this.v(x + q[0], y + q[1], z + q[2], q[0] / r, q[1] / r, q[2] / r)); for (const [a, b, c] of [[0, 2, 4], [0, 2, 5], [0, 3, 4], [0, 3, 5], [1, 2, 4], [1, 2, 5], [1, 3, 4], [1, 3, 5]]) this.t(p[a], p[b], p[c]); }
  // Alles ab Eckpunkt n0/Index i0 zusätzlich gespiegelt (x → −x) anfügen; tausch: Flächenarten im Spiegelbild ersetzen
  spiegeln(n0, i0, tausch = null) {
    const n = this.n, d = n - n0, m = this.I.length; for (let k = n0; k < n; k++) { this.P.push(-this.P[k * 3], this.P[k * 3 + 1], this.P[k * 3 + 2]); this.N.push(-this.N[k * 3], this.N[k * 3 + 1], this.N[k * 3 + 2]); const a = this.K[k]; this.K.push(tausch && a in tausch ? tausch[a] : a); const c = tausch && a in tausch && tausch.farbe ? farbe(tausch.farbe[a]) : null; for (let q = 0; q < 3; q++) this.C.push(c ? c[q] : this.C[k * 3 + q]); for (let q = 0; q < 4; q++) this.Q.push(this.Q[k * 4 + q] * (q === 0 && a >= DREHT ? -1 : 1)); }
    for (let k = i0; k < m; k += 3) this.I.push(this.I[k] + d, this.I[k + 2] + d, this.I[k + 1] + d);
  }
  // Alles ab Eckpunkt n0 verschieben, vorher drehen (um x, dann um y) und strecken
  bewegen(n0, [dx, dy, dz], { rx = 0, ry = 0, rz = 0, s = 1 } = {}) {
    const M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), e = M.elements; for (let k = n0; k < this.n; k++) for (const [L, w] of [[this.P, 1], [this.N, 0]]) { const x = L[k * 3], y = L[k * 3 + 1], z = L[k * 3 + 2], q = w ? s : 1; L[k * 3] = (e[0] * x + e[4] * y + e[8] * z) * q + dx * w; L[k * 3 + 1] = (e[1] * x + e[5] * y + e[9] * z) * q + dy * w; L[k * 3 + 2] = (e[2] * x + e[6] * y + e[10] * z) * q + dz * w; }
  }
  geometrie() {
    const g = new THREE.BufferGeometry(), n = this.n, c = new Uint8Array(n * 3); for (let i = 0; i < n * 3; i++) c[i] = Math.max(0, Math.min(255, Math.round(Math.sqrt(this.C[i]) * 255)));   // Farben als Wurzel gespeichert (feinere Stufen im Dunkeln)
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3)); const N = new Int8Array(n * 3); for (let i = 0; i < n * 3; i++) N[i] = Math.round(this.N[i] * 127); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('farbe', new THREE.BufferAttribute(c, 3, true)); g.setAttribute('art', new THREE.BufferAttribute(new Uint8Array(this.K), 1)); g.setAttribute('teil', new THREE.BufferAttribute(new Float32Array(this.Q), 4));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
