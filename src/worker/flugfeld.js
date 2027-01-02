// Flughäfen: eingeebnetes Gelände, Start- und Landebahnen mit Markierungen, Rollwege, Vorfelder, Standplätze, Fluggastbrücken und Lampen.
// Bahnen und Standplätze kommen aus der Flughafenkarte (src/world/flughafen.js), Rollwege und Vorfelder aus den Kacheln (Ebene aeroway).
import earcut from 'earcut';
import { M } from '../shared/surf.js';
import { hash32 } from '../shared/geo.js';
import { classifyRings } from './mvt.js';
import { demRaw, demHat, ensureDem, ebene } from './dem.js';
import { MeshBuf } from './meshbuf.js';
import { RectGrid, inPoly } from './plots.js';

const glatt = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const segDist = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0; return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y); };
const innen = (H, x, y) => { let c = false; for (let i = 0, j = H.length - 1; i < H.length; j = i++) if ((H[i][1] > y) !== (H[j][1] > y) && x < (H[j][0] - H[i][0]) * (y - H[i][1]) / (H[j][1] - H[i][1]) + H[i][0]) c = !c; return c; };

// ---- Gelände: Die Höhendaten haben auf Flughäfen Wellen von mehreren Metern (sie sehen auch Häuser und Bäume). Echte Bahnen steigen gleichmäßig.
// F.b: Bahnen { a, b (Mercator), w, … }, F.h: Hülle um Bahnen und Standplätze, F.s: Maßstab am Ort (Meter je Mercatormeter)
const fertig = new Map();
export function einebnen(F) { let p = fertig.get(F.id); if (!p) { p = rechnen(F); fertig.set(F.id, p); p.catch(() => fertig.delete(F.id)); } return p; }
async function rechnen(F) {
  const s = F.s, gross = F.k > 1, R0 = gross ? 180 : 70, R1 = gross ? 480 : 220, SIG = gross ? 170 : 110, D = gross ? 40 : 25, d = D / s; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const H = F.h, P = [...H, ...F.b.flatMap(q => [q.a, q.b])]; for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const rand = (R1 + 3 * SIG + D) / s; x0 -= rand; y0 -= rand; x1 += rand; y1 += rand; await ensureDem(x0 - 40, y0 - 40, x1 + 40, y1 + 40);
  const n = Math.ceil((x1 - x0) / d) + 1, m = Math.ceil((y1 - y0) / d) + 1, roh = new Float32Array(n * m), q = 12 / s;
  // Meer (und Lücken in den Daten) zählt nicht mit, solange der Flughafen selbst höher liegt
  const mitte = F.b.flatMap(r => [0.1, 0.3, 0.5, 0.7, 0.9].map(t => demRaw(r.a[0] + (r.b[0] - r.a[0]) * t, r.a[1] + (r.b[1] - r.a[1]) * t))).sort((a, b) => a - b), med = mitte[mitte.length >> 1] || 0, meer = med > 1 ? 0.3 : -99;
  const g = new Float32Array(n * m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = x0 + i * d, y = y0 + j * d, L = [demRaw(x, y), demRaw(x - q, y - q), demRaw(x + q, y - q), demRaw(x - q, y + q), demRaw(x + q, y + q)].sort((a, b) => a - b); roh[j * n + i] = (L[1] + L[2]) / 2; g[j * n + i] = L[2] > meer && demHat(x, y) ? 1 : 0; }
  const r = Math.ceil(SIG * 2.6 / D), K = Array.from({ length: r + 1 }, (_, i) => Math.exp(-0.5 * (i * D / SIG) ** 2)); let b = null;
  for (let lauf = 0; lauf < 3; lauf++) {   // in den späteren Läufen zählen Ausreißer (Häuser, Bäume, Gräben) kaum noch
    const G = Float32Array.from(g); if (b) for (let i = 0; i < G.length; i++) { const u = roh[i] - b[i]; G[i] *= u > 0 ? 1 / (1 + (u / 1.1) ** 2) : 1 / (1 + (u / 2.4) ** 2); }
    let A = new Float32Array(n * m), W = new Float32Array(n * m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { let a = 0, w = 0; for (let e = Math.max(0, i - r), z = Math.min(n - 1, i + r); e <= z; e++) { const k = K[Math.abs(e - i)] * G[j * n + e]; a += roh[j * n + e] * k; w += k; } A[j * n + i] = a; W[j * n + i] = w; }
    const B = new Float32Array(n * m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { let a = 0, w = 0; for (let e = Math.max(0, j - r), z = Math.min(m - 1, j + r); e <= z; e++) { const k = K[Math.abs(e - j)]; a += A[e * n + i] * k; w += W[e * n + i] * k; } B[j * n + i] = w > 1e-6 ? a / w : roh[j * n + i]; } b = B;
  }
  const lies = (x, y) => { const u = Math.max(0, Math.min(n - 1.001, (x - x0) / d)), v = Math.max(0, Math.min(m - 1.001, (y - y0) / d)), i = Math.floor(u), j = Math.floor(v), e = u - i, t = v - j, o = j * n + i; return (b[o] * (1 - e) + b[o + 1] * e) * (1 - t) + (b[o + n] * (1 - e) + b[o + n + 1] * e) * t; };
  // Längsschnitt jeder Bahn, zusätzlich in Längsrichtung geglättet. An Kreuzungen gleichen sich die Bahnen einander an
  const PR = F.b.map(e => { const L = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) * s, c = Math.max(3, Math.round(L / 40) + 1), z = Array.from({ length: c }, (_, i) => lies(e.a[0] + (e.b[0] - e.a[0]) * i / (c - 1), e.a[1] + (e.b[1] - e.a[1]) * i / (c - 1))), sg = Math.min(260, L * 0.16) / (L / (c - 1)), k = Math.ceil(sg * 2.6);
    const at = i => i < 0 ? 2 * z[0] - z[Math.min(c - 1, -i)] : i >= c ? 2 * z[c - 1] - z[Math.max(0, 2 * (c - 1) - i)] : z[i]; return { L, c, h: z.map((_, i) => { let a = 0, w = 0; for (let e2 = -k; e2 <= k; e2++) { const f = Math.exp(-0.5 * (e2 / sg) ** 2); a += at(i + e2) * f; w += f; } return a / w; }) }; });
  const hoehe = (i, t) => { const p = PR[i], u = Math.max(0, Math.min(p.c - 1.001, t * (p.c - 1))), o = Math.floor(u); return p.h[o] + (p.h[o + 1] - p.h[o]) * (u - o); };
  for (let lauf = 0; lauf < 3; lauf++) for (let i = 0; i < F.b.length; i++) for (let j = i + 1; j < F.b.length; j++) {
    const X = kreuz(F.b[i].a, F.b[i].b, F.b[j].a, F.b[j].b); if (!X) continue; const h0 = hoehe(i, X[0]), h1 = hoehe(j, X[1]), h = (h0 + h1) / 2; for (const [o, t, v] of [[i, X[0], h - h0], [j, X[1], h - h1]]) { const p = PR[o]; for (let e = 0; e < p.c; e++) p.h[e] += v * Math.exp(-0.5 * (((e / (p.c - 1) - t) * p.L) / 280) ** 2); }
  }
  F.hoehen = PR.map(p => p.h); const w = new Float32Array(n * m), out = new Float32Array(n * m), nah = gross ? 70 : 25, fern = gross ? 330 : 120;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const x = x0 + i * d, y = y0 + j * d, o = j * n + i; let D0 = innen(H, x, y) ? 0 : Infinity; if (D0) for (let e = 0, f = H.length - 1; e < H.length; f = e++) D0 = Math.min(D0, segDist(x, y, H[f], H[e]) * s);
    w[o] = 1 - glatt(R0, R1, D0); if (w[o] <= 0) { out[o] = b[o]; continue; } let a = b[o], W = 1;
    F.b.forEach((e, k) => { const dx = e.b[0] - e.a[0], dy = e.b[1] - e.a[1], t = Math.max(0, Math.min(1, ((x - e.a[0]) * dx + (y - e.a[1]) * dy) / (dx * dx + dy * dy))), dd = Math.max(0, Math.hypot(e.a[0] + dx * t - x, e.a[1] + dy * t - y) * s - e.w / 2), u = 1 - glatt(nah, fern, dd); if (u <= 0) return; const z = u / (1.002 - u); a += hoehe(k, t) * z; W += z; }); out[o] = a / W;
  }
  for (let j = 0; j < m; j++) for (const i of [0, n - 1]) w[j * n + i] = 0; for (let i = 0; i < n; i++) for (const j of [0, m - 1]) w[j * n + i] = 0;
  ebene({ x0, y0, x1: x0 + (n - 1) * d, y1: y0 + (m - 1) * d, n, m, d, b: out, w }); return F.hoehen;
}
function kreuz(a, b, c, d) { const ux = b[0] - a[0], uy = b[1] - a[1], vx = d[0] - c[0], vy = d[1] - c[1], q = ux * vy - uy * vx; if (Math.abs(q) < 1e-9) return null; const t = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / q, u = ((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) / q; return t > 0 && t < 1 && u > 0 && u < 1 ? [t, u] : null; }

// ---- Vielecke: Ecken [x, z, …Werte]
const halb = (p, f) => { const s = p.map(f), A = [], B = [], n = p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, u = s[i], v = s[j]; if (u <= 1e-4) A.push(p[i]); if (u >= -1e-4) B.push(p[i]); if ((u < -1e-4 && v > 1e-4) || (u > 1e-4 && v < -1e-4)) { const t = u / (u - v), q = p[i].map((c, k) => c + (p[j][k] - c) * t); A.push(q); B.push(q); } } return [A.length > 2 && s.some(v => v < -1e-4) ? A : null, B.length > 2 && s.some(v => v > 1e-4) ? B : null]; };
const stutzen = (p, S) => { for (const f of [v => -v[0], v => v[0] - S, v => -v[1], v => v[1] - S]) { p = halb(p, f)[0]; if (!p) return null; } return p; };
// konvexes Vieleck ohne den Teil im konvexen Vieleck q (Ecken in einheitlichem Umlauf)
function ohne(L, q) { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, ar = 0; q.forEach(([x, z], i) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); const n = q[(i + 1) % q.length]; ar += x * n[1] - n[0] * z; }); const sg = Math.sign(ar), out = [];
  for (let p of L) { if (p.every(v => v[0] < x0) || p.every(v => v[0] > x1) || p.every(v => v[1] < z0) || p.every(v => v[1] > z1)) { out.push(p); continue; } const R = []; for (let i = 0; i < q.length && p; i++) { const a = q[i], b = q[(i + 1) % q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, [ein, aus] = halb(p, v => -((b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0])) / l * sg); if (aus) R.push(aus); p = ein; } out.push(...R); } return out; }

// Ziffern und Buchstaben der Bahnkennung als Striche im Feld 3 × 9 m (nach oben = in Landerichtung), Strichbreite 0,8 m
const Z = { 0: [[0, 0, 3, 0, 3, 9, 0, 9, 0, 0]], 1: [[1.5, 0, 1.5, 9], [0.5, 7.4, 1.5, 9]], 2: [[3, 0, 0, 0, 0, 1.2, 3, 5.2, 3, 9, 0, 9, 0, 7]], 3: [[0, 1.6, 0, 0, 3, 0, 3, 4.6, 1, 4.6], [3, 4.6, 3, 9, 0, 9, 0, 7.4]], 4: [[2.3, 0, 2.3, 9, 0, 3, 3.2, 3]], 5: [[0, 1.6, 0, 0, 3, 0, 3, 5, 0, 5, 0, 9, 3, 9]], 6: [[0, 4.8, 3, 4.8, 3, 0, 0, 0, 0, 9, 3, 9, 3, 7.6]], 7: [[0, 9, 3, 9, 1, 0]], 8: [[0, 0, 3, 0, 3, 9, 0, 9, 0, 0], [0, 4.7, 3, 4.7]], 9: [[0, 1.4, 0, 0, 3, 0, 3, 9, 0, 9, 0, 4.2, 3, 4.2]],
  L: [[0, 9, 0, 0, 3, 0]], R: [[0, 0, 0, 9, 3, 9, 3, 4.6, 0, 4.6], [1.2, 4.6, 3, 0]], C: [[3, 1.6, 3, 0, 0, 0, 0, 9, 3, 9, 3, 7.4]] };
const GELB = [0.93, 0.7, 0.06], WEISS = [0.86, 0.86, 0.84], ROT = [0.78, 0.09, 0.07];

// Standplatz: Haltepunkt der Bugradlinie, Richtung der Nase, Klasse 0 (Sportflugzeug) … 5 (A380)
export const SPANN = [13, 24, 36, 52, 65, 80];

// c: { T, k, size, mx0, my0, s, felder, hAt, drape, plots, wide, marks, struct, glass, signs, coll, paved, detail, seed }
export function bauFlugfeld(c) {
  const { T, k, size: S, mx0, my0, s, felder, hAt, drape, plots, marks, struct, glass, signs, coll, paved } = c, L = T.layers.aeroway, mb = new MeshBuf(), lampen = [], loc = (p) => [(p[0] - mx0) * s, (p[1] - my0) * s], own = (x, z, m = 0) => x >= m && z >= m && x < S - m && z < S - m;
  const RN = 512, raster = new Uint8Array(RN * RN), rc = S / RN; let etwas = false;
  const malen = (p, wert) => { let z0 = Infinity, z1 = -Infinity; for (const v of p) { z0 = Math.min(z0, v[1]); z1 = Math.max(z1, v[1]); } for (let j = Math.max(0, Math.ceil(z0 / rc - 0.5)), e = Math.min(RN - 1, Math.floor(z1 / rc - 0.5)); j <= e; j++) { const z = (j + 0.5) * rc; let a = Infinity, b = -Infinity; for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i + 1) % p.length]; if ((u[1] <= z) === (v[1] <= z)) continue; const x = u[0] + (v[0] - u[0]) * (z - u[1]) / (v[1] - u[1]); a = Math.min(a, x); b = Math.max(b, x); } for (let i = Math.max(0, Math.ceil(a / rc - 0.5)), f = Math.min(RN - 1, Math.floor(b / rc - 0.5)); i <= f; i++) { raster[j * RN + i] = wert; etwas = true; } } };
  // Belag: konvexes Vieleck [x, z, u, v, r, g, b] auf das Gelände legen. art: M.ASPHALT oder M.CONCRETE
  const legen = (p, art, lift, wert = 1) => { p = stutzen(p, S); if (!p) return; mb.mat = art; malen(p, wert); if (p.length === 4) paved.push([p[0][0], p[0][1], p[1][0], p[1][1], p[2][0], p[2][1], p[3][0], p[3][1]]); else for (let i = 1; i + 1 < p.length; i++) paved.push([p[0][0], p[0][1], p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], p[0][0], p[0][1]]);
    for (const q of drape.pieces(p) || [p.map(v => [v[0], v[1], hAt(v[0], v[1]), ...v.slice(2)])]) { const V = q.map(v => mb.v(v[0], v[2] + lift, v[1], 0, 1, 0, v[3], v[4], v[5], v[6], v[7])); for (let i = 1; i + 1 < V.length; i++) mb.i.push(V[0], V[i + 1], V[i]); } };
  // Farbstrich (konvexes Vieleck [x, z])
  const farbe = (p, col, lift = 0.075) => { p = stutzen(p, S); if (!p) return; for (const q of drape.pieces(p) || [p.map(v => [v[0], v[1], hAt(v[0], v[1])])]) { const V = q.map(v => marks.v(v[0], v[2] + lift, v[1], 0, 1, 0, 0, 0, ...col)); for (let i = 1; i + 1 < V.length; i++) marks.i.push(V[0], V[i + 1], V[i]); } };
  const strich = (x0, z0, x1, z1, w, col, lift) => { const l = Math.hypot(x1 - x0, z1 - z0); if (l < 0.02) return; const nx = -(z1 - z0) / l * w / 2, nz = (x1 - x0) / l * w / 2; farbe([[x0 - nx, z0 - nz], [x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz]], col, lift); };
  const zug = (P, w, col, lift) => { for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = i + 2 < P.length ? w * 0.35 : 0; strich(a[0], a[1], b[0] + (b[0] - a[0]) / l * e, b[1] + (b[1] - a[1]) / l * e, w, col, lift); } };
  const lampe = (x, z, h, art, dx = 0, dz = 0) => { if (own(x, z)) lampen.push(x, hAt(x, z) + h, z, art, dx, dz); };
  const F0 = felder.find(f => f.k > 0) || felder[0], gk = Math.max(...felder.map(f => f.k)), gras = felder.every(f => f.b.every(b => b.o > 1));

  // ---- Bahnen
  const B = []; for (const F of felder) F.b.forEach((b, i) => { const a = loc(b.a), e = loc(b.b), l = Math.hypot(e[0] - a[0], e[1] - a[1]); if (l < 60) return; const ux = (e[0] - a[0]) / l, uz = (e[1] - a[1]) / l, w = b.w; const Q = { b, F, i, a, e, l, ux, uz, w, sch: b.o < 2 && w >= 44 ? 7.5 : b.o < 2 && w >= 28 ? 3 : 0 };
    Q.P = (t, q) => [a[0] + ux * t - uz * q, a[1] + uz * t + ux * q]; Q.eck = (t0, t1, q0, q1) => [Q.P(t0, q0), Q.P(t1, q0), Q.P(t1, q1), Q.P(t0, q1)]; const r = Q.eck(0, l, -w / 2 - Q.sch, w / 2 + Q.sch); Q.voll = r; if (r.some(p => own(p[0], p[1], -S * 0.02)) || trifft(r, S)) B.push(Q); });
  function trifft(q, G) { let L = [[[0, 0], [G, 0], [G, G], [0, G]]]; const n = ohne(L, q); return n.length !== 1 || n[0].length !== 4; }
  const F = F0, drehung = F.b.length ? (() => { const g = F.b.reduce((m, b) => Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]) > Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]) ? b : m), l = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]); return [(g.b[0] - g.a[0]) / l, (g.b[1] - g.a[1]) / l]; })() : [1, 0];
  const uv = (x, z) => [x * drehung[0] + z * drehung[1], -x * drehung[1] + z * drehung[0]];
  const schon = [];   // Bahnen, die schon liegen: Kreuzungen werden nicht doppelt gezeichnet
  B.sort((p, q) => (p.b.o > 1) - (q.b.o > 1) || q.w * q.l - p.w * p.l);
  for (const R of B) {
    const { b, l, w, P, sch } = R, hart = b.o < 2;
    if (hart) {
      const beton = b.o === 1, base = beton ? [0.72, 0.71, 0.68] : [0.4, 0.4, 0.405], alt = 0.94 + 0.12 * hash32(R.F.id, R.i, 5), art = beton ? M.CONCRETE : M.ASPHALT, X = [-w / 2 - sch, -w / 2, -w * 0.3, -w * 0.13, w * 0.13, w * 0.3, w / 2, w / 2 + sch].filter((v, i, a) => !i || v > a[i - 1] + 0.01), n = Math.max(1, Math.round(l / 45));
      const gummi = (t, q) => { let g = 0; for (const [u, d] of [[t - b.da, 1], [l - b.db - t, 1]]) { void d; const m = l > 2000 ? 420 : 300; g = Math.max(g, Math.exp(-(((u - m) / (m * 0.55)) ** 2))); } return g * Math.exp(-((Math.abs(q) / (w * 0.21)) ** 4)) * Math.min(1, l / 1500); };
      const col = (t, q) => { const rand = Math.abs(q) > w / 2 + 0.01, g = 1 - 0.55 * gummi(t, q) * (beton ? 1.1 : 0.8), f = (rand ? (beton ? 0.62 : 0.88) : 1) * alt * g; return base.map(v => v * f); };
      for (let i = 0; i < n; i++) for (let j = 0; j + 1 < X.length; j++) { const t0 = l * i / n, t1 = l * (i + 1) / n, rand = j === 0 && sch || j + 2 === X.length && sch, ar = rand ? M.ASPHALT : art, E = [[t0, X[j]], [t1, X[j]], [t1, X[j + 1]], [t0, X[j + 1]]].map(([t, q]) => { const p = P(t, q), m = Math.max(-w / 2, Math.min(w / 2, q)); return [p[0], p[1], t, q, ...(rand ? col(t, (Math.sign(q) || 1) * (w / 2 + 1)) : col(t, m))]; }); let Q = [E]; for (const o of schon) Q = ohne(Q, o); for (const p of Q) legen(p, ar, 0.05, 2); }
      schon.push(R.voll); bemalen(R); lichter(R);
    } else {   // Gras oder Schotter: gemähter Streifen mit weißen Eckmarken
      for (const p of [stutzen(R.voll, S)]) if (p) malen(p, 3); paved.push(R.voll.flat()); for (let t = 0; t <= l; t += Math.max(60, l / Math.round(l / 90))) for (const q of [-w / 2, w / 2]) { const p = P(t, q); strich(p[0] - R.ux * 1.5, p[1] - R.uz * 1.5, p[0] + R.ux * 1.5, p[1] + R.uz * 1.5, 0.9, WEISS, 0.05); } R.grün = b.o === 2;
    }
  }
  function bemalen(R) {
    const { b, l, w, P, eck } = R, st = (t0, t1, q0, q1) => farbe(eck(Math.min(t0, t1), Math.max(t0, t1), q0, q1), WEISS), da = b.da, db = b.db, LL = l - da - db, gr = w >= 40 && LL > 1500, um = b.n;
    if (LL < 350) return; if (w >= 28 || LL > 1100) for (const q of [-1, 1]) for (let t = da; t < l - db; t += 60) st(t, Math.min(l - db, t + 60.2), q > 0 ? w / 2 - (gr ? 1.2 : 0.8) : -w / 2 + 0.3, q > 0 ? w / 2 - 0.3 : -w / 2 + (gr ? 1.2 : 0.8));
    const N = w >= 58 ? 16 : w >= 44 ? 12 : w >= 29 ? 8 : w >= 22 ? 6 : 4, sb = Math.min(1.8, (w - 5) / (N * 2)), sg = (w - 6 - N * sb) / (N + 1), balken = LL > 900, hz = LL > 900 ? 9 : 6, sk = hz / 9;
    for (const ende of [0, 1]) {
      const T0 = ende ? l - db : da, D = ende ? -1 : 1, at = (t) => T0 + D * t, nr = ((ende ? um + 17 : um - 1) % 36) + 1, bu = b.l ? (ende ? (b.l === 1 ? 'R' : b.l === 3 ? 'L' : 'C') : ' LCR'[b.l]) : '';
      if (balken) for (let i = 0; i < N; i++) { const mid = i >= N / 2 ? 1.5 * sg : 0, q = -w / 2 + 3 + sg * 0.5 + i * (sb + sg) + (mid ? sg : 0); st(at(6), at(36), q, q + sb); }
      st(at(0), at(1.8), -w / 2 + 0.4, w / 2 - 0.4);
      // Kennung: zwei Ziffern, darunter der Buchstabe
      let t = balken ? 48 : 12; const zeile = (txt, t0) => { const br = 3 * sk, ab = 2.3 * sk, ge = txt.length * br + (txt.length - 1) * ab; [...txt].forEach((ch, i) => { for (const p of Z[ch] || []) for (let a = 0; a + 3 < p.length; a += 2) { const X0 = -ge / 2 + i * (br + ab), E = [[p[a], p[a + 1]], [p[a + 2], p[a + 3]]].map(([x, y]) => { const v = P(at(t0 + y * sk), D * (X0 + x * sk)); return v; }), dx = E[1][0] - E[0][0], dz = E[1][1] - E[0][1], m = Math.hypot(dx, dz) || 1, e = 0.4 * sk; strich(E[0][0] - dx / m * e, E[0][1] - dz / m * e, E[1][0] + dx / m * e, E[1][1] + dz / m * e, 0.85 * sk, WEISS); } }); };
      if (bu) { zeile(bu, t); t += hz + 6; } zeile(String(nr).padStart(2, '0'), t); t += hz + 12;
      if (!ende) R.t0 = da + t; else R.t1 = l - db - t;
      // Zielpunkt und Aufsetzzone
      const ziel = LL >= 2400 ? 400 : LL >= 1200 ? 300 : LL >= 800 ? 150 : 0; if (ziel && w >= 22) { const br = w >= 44 ? 9 : w >= 28 ? 6 : 4, ab = w >= 44 ? 9 : w >= 28 ? 6 : 3; for (const q of [-1, 1]) st(at(ziel), at(ziel + (LL >= 2400 ? 60 : 45)), q > 0 ? ab : -ab - br, q > 0 ? ab + br : -ab); }
      if (gr) for (const [d, z] of [[150, 3], [300, 3], [450, 2], [600, 2], [750, 1], [900, 1]]) { if (Math.abs(d - ziel) < 90 || d > LL / 2 - 150) continue; for (const q of [-1, 1]) for (let i = 0; i < z; i++) { const a = 9 + i * 3.3; st(at(d), at(d + 22.5), q > 0 ? a : -a - 1.8, q > 0 ? a + 1.8 : -a); } }
      // versetzte Schwelle: Pfeile auf der Strecke davor
      const vor = ende ? db : da; if (vor > 40) for (let d = 25; d < vor - 10; d += 45) { const a = at(-d - 22), e = at(-d); st(a, e, -0.25, 0.25); for (const q of [-1, 1]) { const p0 = P(e, 0), p1 = P(at(-d - 6), q * 2.6); strich(p0[0], p0[1], p1[0], p1[1], 0.6, WEISS); } }
    }
    const bm = gr ? 0.45 : 0.3, t0 = R.t0, t1 = R.t1, n = Math.max(1, Math.round((t1 - t0 + 20) / 50)), sch = (t1 - t0 + 20) / n; for (let i = 0; i < n; i++) st(t0 + i * sch, t0 + i * sch + sch * 0.6, -bm, bm);
  }
  // Lampen: 0 weiß, 1 grün, 2 rot, 3 blau, 4 gelb, 5 grün Mittellinie, 6–9 PAPI, 10 Anflugblitz, 11 weiß gerichtet
  function lichter(R) {
    const { b, l, w, P, ux, uz } = R, LL = l - b.da - b.db; if (LL < 700 || (R.F.k < 1 && LL < 1000)) return; const n = Math.round(l / 60);
    for (let i = 0; i <= n; i++) for (const q of [-w / 2 - 1.5, w / 2 + 1.5]) { const t = l * i / n, p = P(t, q); lampe(p[0], p[1], 0.35, t < b.da - 1 || t > l - b.db + 1 ? 2 : 0); }
    for (const ende of [0, 1]) { const T0 = ende ? l - b.db : b.da, D = ende ? -1 : 1, m = Math.max(6, Math.round(w / 3)); for (let i = 0; i <= m; i++) { const q = -w / 2 + w * i / m, p = P(T0 - D * 0.8, q), z = P(ende ? l + 0.8 : -0.8, q); lampe(p[0], p[1], 0.25, 1, -ux * D, -uz * D); lampe(z[0], z[1], 0.25, 2, ux * D, uz * D); }
      if (LL > 1200) { for (let i = 0; i < 4; i++) { const p = P(T0 + D * (LL > 2200 ? 400 : 300), D * -(w / 2 + 15 + i * 9)); lampe(p[0], p[1], 0.6, 9 - i, -ux * D, -uz * D); if (own(p[0], p[1])) { kasten(p[0], p[1], ux, uz, 0.5, 0.7, hAt(p[0], p[1]) + 0.25, 0.4, [0.85, 0.45, 0.1]); } } }   // PAPI links der Bahn: außen die steilste Lampe
      if (R.F.k > 1 && LL > 1600) for (let d = 60; d <= (R.F.k > 2 ? 900 : 420); d += 30) { const m0 = d % 150 === 0 ? 5 : 1; for (let i = -m0; i <= m0; i++) { const p = P(T0 - D * d, i * 1.6); lampe(p[0], p[1], 0.5 + d * 0.002, 11, -ux * D, -uz * D); } if (d % 60 === 0 && R.F.k > 2) { const p = P(T0 - D * d, 0); lampe(p[0], p[1], 0.6 + d * 0.002, 10 + d / 10000, -ux * D, -uz * D); } } }
    if (R.F.k > 2 && LL > 2300) for (let t = b.da + 15; t < l - b.db; t += 30) { const p = P(t, 0.3), rest = Math.min(t - b.da, l - b.db - t); lampe(p[0], p[1], 0.1, rest < 300 ? 2 : rest < 900 && Math.round(t / 30) % 2 ? 2 : 0, 0, 0); }
    for (const [t, e] of [[Math.min(350, l * 0.2), 1], [l - Math.min(350, l * 0.2), -1]]) { const p = P(t, e * (w / 2 + 50)); if (own(p[0], p[1], 3) && !plots.at(p[0], p[1])) windsack(p[0], p[1], R); }
  }
  function kasten(x, z, ux, uz, hl, hw, y, h, col, mat = M.PLAIN, buf = struct) {
    const E = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([a, q]) => [x + ux * a - uz * q, z + uz * a + ux * q]); buf.mat = mat; for (let i = 0; i < 4; i++) { const a = E[i], e = E[(i + 1) % 4], l = Math.hypot(e[0] - a[0], e[1] - a[1]), nx = (e[1] - a[1]) / l, nz = -(e[0] - a[0]) / l, n = buf.count; buf.v(a[0], y, a[1], nx, 0, nz, 0, 0, ...col); buf.v(e[0], y, e[1], nx, 0, nz, l, 0, ...col); buf.v(e[0], y + h, e[1], nx, 0, nz, l, h, ...col); buf.v(a[0], y + h, a[1], nx, 0, nz, 0, h, ...col); buf.i.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    for (const [yy, ny] of [[y + h, 1], [y, -1]]) { const n = buf.count; for (const p of E) buf.v(p[0], yy, p[1], 0, ny, 0, p[0], p[1], ...col); buf.i.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  }
  // Balken mit rechteckigem Querschnitt zwischen zwei Punkten (auch schräg)
  function balken(a, b, w, h, col, mat, buf = struct, w2 = w, h2 = h) {
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; const R = [[a, w, h], [b, w2, h2]].map(([p, bw, bh]) => [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([q, v]) => [p[0] + nx * q * bw / 2, p[1] + v * bh, p[2] + nz * q * bw / 2])); buf.mat = mat;
    const N = [[0, -1, 0], [nx, 0, nz], [0, 1, 0], [-nx, 0, -nz]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, n = buf.count, L = Math.hypot(l, b[1] - a[1]), br = i % 2 ? h : w; [[R[0][i], 0, 0], [R[1][i], L, 0], [R[1][j], L, br], [R[0][j], 0, br]].forEach(([p, u, v]) => buf.v(...p, ...N[i], u, v, ...col)); buf.i.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    for (const [e, sg] of [[0, -1], [1, 1]]) { const n = buf.count; R[e].forEach((p, i) => buf.v(...p, dx / l * sg, 0, dz / l * sg, i === 1 || i === 2 ? w : 0, i > 1 ? h : 0, ...col)); buf.i.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  }
  function windsack(x, z, R) {
    const y = hAt(x, z), w = hash32(R.F.id, 3, 9) * 6.28, dx = Math.cos(w), dz = Math.sin(w); kasten(x, z, 1, 0, 0.06, 0.06, y - 0.3, 6.6, [0.85, 0.85, 0.85], M.METAL);
    for (let i = 0; i < 5; i++) balken([x + dx * i * 0.72, y + 5.75 - i * 0.1, z + dz * i * 0.72], [x + dx * (i + 1) * 0.72, y + 5.7 - i * 0.12, z + dz * (i + 1) * 0.72], 0.7 - i * 0.09, 0.7 - i * 0.09, i % 2 ? [0.92, 0.92, 0.9] : [0.93, 0.36, 0.05], M.PLAIN, struct, 0.61 - i * 0.09, 0.61 - i * 0.09);
  }

  // ---- Vorfelder: Flächen der Kachel, Zelle für Zelle auf das Gelände gelegt
  const cs = drape.cs, N = Math.round(S / cs), V = [], HK = [], W0 = [];   // V: Vorfelder [Ringe] in Metern, W0: Abstellwiesen der Grasplätze
  if (L) for (const f of L.features) if (f.type === 3 && f.geom && /^(apron|helipad|taxiway|runway)$/.test(f.props.class)) for (const p of classifyRings(f.geom)) { const o = [p.outer, ...p.holes].map(r => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2] * k, r[i * 2 + 1] * k])); const Q = { art: f.props.class, o, x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity }; for (const [x, z] of o[0]) { Q.x0 = Math.min(Q.x0, x); Q.x1 = Math.max(Q.x1, x); Q.z0 = Math.min(Q.z0, z); Q.z1 = Math.max(Q.z1, z); } if (Q.art === 'runway' && B.some(R => innenIn(R.voll, (Q.x0 + Q.x1) / 2, (Q.z0 + Q.z1) / 2))) continue; if (Q.art === 'helipad') HK.push(Q); if (gras && Q.art === 'apron') { W0.push(Q); continue; } V.push(Q); }
  function innenIn(q, x, z) { return innen(q, x, z); }
  const inV = (x, z) => V.some(Q => x > Q.x0 && x < Q.x1 && z > Q.z0 && z < Q.z1 && Q.o.reduce((c2, r) => innen(r, x, z) ? !c2 : c2, false));
  const beton = [0.74, 0.73, 0.7], teer = [0.47, 0.47, 0.47], sw = Math.min(...B.filter(R => R.b.o < 2).map(R => R.w), 60);
  const flaeche = (Q, art, col, lift) => {
    const i0 = Math.max(0, Math.floor(Q.x0 / cs)), i1 = Math.min(N - 1, Math.floor(Q.x1 / cs)), j0 = Math.max(0, Math.floor(Q.z0 / cs)), j1 = Math.min(N - 1, Math.floor(Q.z1 / cs)); if (i1 < i0 || j1 < j0) return; const W = i1 - i0 + 1, rand = new Uint8Array(W * (j1 - j0 + 1)), v = (x, z) => [x, z, ...uv(x, z), ...col];
    for (const r of Q.o) for (let a = 0, b = r.length - 1; a < r.length; b = a++) { const p = r[b], q = r[a], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / (cs * 0.2))); for (let e = 0; e <= n; e++) { const x = p[0] + (q[0] - p[0]) * e / n, z = p[1] + (q[1] - p[1]) * e / n; for (const [ox, oz] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) { const i = Math.floor((x + ox) / cs) - i0, j = Math.floor((z + oz) / cs) - j0; if (i >= 0 && j >= 0 && i < W && j <= j1 - j0) rand[j * W + i] = 1; } } }
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i * cs, z = j * cs; let P; if (!rand[(j - j0) * W + i - i0]) { if (!Q.o.reduce((c2, r) => innen(r, x + cs / 2, z + cs / 2) ? !c2 : c2, false)) continue; P = [[v(x, z), v(x + cs, z), v(x + cs, z + cs), v(x, z + cs)]]; }
      else { const cl = r => { let p = r; for (const f of [q => x - q[0], q => q[0] - x - cs, q => z - q[1], q => q[1] - z - cs]) { p = halb(p, f)[0]; if (!p) return null; } return p; }, o = cl(Q.o[0]); if (!o) continue; const fl = o.flatMap(q => q), ho = []; for (const h of Q.o.slice(1)) { const q = cl(h); if (q) { ho.push(fl.length / 2); fl.push(...q.flatMap(e => e)); } } const t = earcut(fl, ho.length ? ho : null, 2); P = []; for (let e = 0; e < t.length; e += 3) P.push([0, 1, 2].map(q => v(fl[t[e + q] * 2], fl[t[e + q] * 2 + 1]))); }
      for (const o of schon) P = ohne(P, o); for (const p of P) legen(p, art, lift);
    }
  };
  const vb = gk > 1; for (const Q of V) if (Q.art !== 'helipad') flaeche(Q, Q.art === 'apron' && vb ? M.CONCRETE : M.ASPHALT, Q.art === 'apron' && vb ? beton : teer, 0.028);

  // ---- Rollwege
  const rb = gk > 2 ? 23 : gk > 1 ? 18 : 10, RW = []; if (L) for (const f of L.features) if (f.type === 2 && f.geom && f.props.class === 'taxiway') for (const g of f.geom) { const p = []; for (let i = 0; i < g.length; i += 2) { const q = [g[i] * k, g[i + 1] * k], o = p[p.length - 1]; if (!o || Math.hypot(q[0] - o[0], q[1] - o[1]) > 0.3) p.push(q); } if (p.length > 1) RW.push({ p, ref: f.props.ref || '' }); }
  const fest = !gras; if (fest) for (const r of RW) {
    const p = r.p, n = p.length, h = rb / 2, col = vb ? [0.45, 0.45, 0.455] : teer, v = (q) => [q[0], q[1], ...uv(q[0], q[1]), ...col], N2 = p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l1 = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1, l2 = Math.hypot(b[0] - q[0], b[1] - q[1]) || 1; let tx = (i ? (q[0] - a[0]) / l1 : 0) + (i < n - 1 ? (b[0] - q[0]) / l2 : 0), tz = (i ? (q[1] - a[1]) / l1 : 0) + (i < n - 1 ? (b[1] - q[1]) / l2 : 0); const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; const c0 = i && i < n - 1 ? Math.max(0.55, ((q[0] - a[0]) / l1 * tx + (q[1] - a[1]) / l1 * tz)) : 1; return [-tz / c0, tx / c0]; });
    for (let i = 0; i + 1 < n; i++) { const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(l / 60)); for (let e = 0; e < m; e++) { const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, N2[i][0] + (N2[i + 1][0] - N2[i][0]) * t, N2[i][1] + (N2[i + 1][1] - N2[i][1]) * t], u = at(e / m), w = at((e + 1) / m); if ([0, 0.5, 1].every(t => { const q = at((e + t) / m); return inV(q[0], q[1]); })) continue; let Q = [[[u[0] - u[2] * h, u[1] - u[3] * h], [w[0] - w[2] * h, w[1] - w[3] * h], [w[0] + w[2] * h, w[1] + w[3] * h], [u[0] + u[2] * h, u[1] + u[3] * h]].map(v)]; for (const o of schon) Q = ohne(Q, o); for (const q of Q) legen(q, M.ASPHALT, 0.038); } }
    zug(p, vb ? 0.3 : 0.18, GELB, 0.085);
    if (vb) { let rest = 12; for (let i = 0; i + 1 < n; i++) { const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = rest; t < l; t += 30) { const x = a[0] + (b[0] - a[0]) * t / l, z = a[1] + (b[1] - a[1]) * t / l; if (B.some(R => R.b.o < 2 && innen(R.voll, x, z))) continue; if (gk > 2) lampe(x, z, 0.1, 5); if (!inV(x, z)) for (const e of [-1, 1]) lampe(x - (b[1] - a[1]) / l * e * (h + 1), z + (b[0] - a[0]) / l * e * (h + 1), 0.3, 3); rest = t + 30 - l; } if (rest > 30 || rest < 0) rest = 12; } }
  }
  // Rollhalt: Linien quer über den Rollweg, bevor er die Bahn erreicht, mit Schildern
  if (fest && vb) for (const R of B) if (R.b.o < 2) for (const r of RW) for (let i = 0; i + 1 < r.p.length; i++) {
    const [a, b] = [r.p[i], r.p[i + 1]], f = (q) => (q[0] - R.a[0]) * -R.uz + (q[1] - R.a[1]) * R.ux, g = (q) => (q[0] - R.a[0]) * R.ux + (q[1] - R.a[1]) * R.uz, H = R.w >= 40 ? 82 : 60, fa = f(a), fb = f(b);
    for (const e of [-H, H]) { if ((fa - e) * (fb - e) >= 0) continue; const t = (e - fa) / (fb - fa), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, w = g([x, z]); if (w < -30 || w > R.l + 30 || !own(x, z)) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), zu = Math.sign(e) * (fb - fa) < 0 ? 1 : -1, dx = (b[0] - a[0]) / l * zu, dz = (b[1] - a[1]) / l * zu; if (Math.abs(fb - fa) / l < 0.5) continue; const nx = -dz, nz = dx, h = rb / 2;   // (dx, dz): auf die Bahn zu
      for (const [d, voll] of [[-0.9, 1], [-0.3, 1], [0.3, 0], [0.9, 0]]) { const X = x + dx * d, Y = z + dz * d; if (voll) strich(X - nx * h, Y - nz * h, X + nx * h, Y + nz * h, 0.3, GELB, 0.09); else for (let q = -h; q < h - 0.5; q += 1.8) strich(X + nx * q, Y + nz * q, X + nx * Math.min(h, q + 0.9), Y + nz * Math.min(h, q + 0.9), 0.3, GELB, 0.09); }
      const kn = [R.b.n, (R.b.n + 17) % 36 + 1].map((v, q) => String(v).padStart(2, '0') + (R.b.l ? (q ? ' RCL' : ' LCR')[R.b.l] : '')), text = w < R.l / 2 ? kn.join('-') : kn.reverse().join('-'); for (const q of [-1, 1]) { const X = x + nx * q * (h + 6), Y = z + nz * q * (h + 6); lampe(x + nx * q * (h + 1.5), z + nz * q * (h + 1.5), 0.4, 4, -dx, -dz); if (!own(X, Y, 1) || plots.at(X, Y)) continue; const y = hAt(X, Y), sc = 3.3; kasten(X, Y, nx, nz, sc / 2, 0.12, y + 0.35, 1.05, [0.16, 0.16, 0.17]); for (const o of [-1.2, 1.2]) kasten(X + nx * o, Y + nz * o, nx, nz, 0.05, 0.05, y - 0.2, 0.6, [0.5, 0.5, 0.5]); if (signs.length < 900) signs.push({ x: X - dx * 0.14, y: y + 0.87, z: Y - dz * 0.14, nx: -dx, nz: -dz, w: sc - 0.1, h: 0.95, t: text, bg: '#b3121d', fg: '#ffffff', k: 'T' }); } }
  }

  // ---- Standplätze: gelbe Einrolllinie, Haltebalken, rote Begrenzung; Fluggastbrücke zum Gebäude
  const stand = [], wandAt = wandSuche(plots);
  for (const F of felder) for (const q of F.st || []) {
    const p = q.p.map(loc), e = p[p.length - 1]; if (!own(e[0], e[1])) continue; let P = p; const a = p[0], nT = (v) => { let d = Infinity; for (const r of RW) for (let i = 0; i + 1 < r.p.length; i++) d = Math.min(d, segDist(v[0], v[1], r.p[i], r.p[i + 1])); return d; };
    if (RW.length) { const d0 = nT(a), d1 = nT(e); if (d1 < 2.5 && d0 > d1 + 6) P = p.slice().reverse(); }   // rückwärts gezeichnet: Der Haltepunkt ist das Ende, das nicht am Rollweg liegt
    const z = P[P.length - 1]; let vi = P.length - 2; while (vi > 0 && Math.hypot(P[vi][0] - z[0], P[vi][1] - z[1]) < 6) vi--; const v = P[vi], l = Math.hypot(z[0] - v[0], z[1] - v[1]); if (l < 1) continue; const dx = (z[0] - v[0]) / l, dz = (z[1] - v[1]) / l, kl = q.k; if (!own(z[0], z[1], 1)) continue;
    zug(P, kl > 1 ? 0.25 : 0.15, GELB, 0.08); const nx = -dz, nz = dx; if (kl > 1) { strich(z[0] - nx * 1.6, z[1] - nz * 1.6, z[0] + nx * 1.6, z[1] + nz * 1.6, 0.3, GELB, 0.085); const hw = SPANN[kl] / 2 + 2.2, vor = 9, L0 = kl > 3 ? 62 : 32; if (c.detail) { const E = [[-L0, -hw], [vor, -hw], [vor, hw], [-L0, hw]].map(([t, w]) => [z[0] + dx * t + nx * w, z[1] + dz * t + nz * w]); if (!E.some(p2 => plots.at(p2[0], p2[1]))) zug(E, 0.2, ROT, 0.07); } }
    const y = hAt(z[0], z[1]), S0 = { x: z[0], y, z: z[1], dx, dz, k: kl, br: 0, id: q.id }; if (kl > 1 && vb) S0.br = bruecke(S0, wandAt); stand.push(S0);
  }
  // Vorfelder ohne eingezeichnete Standplätze (die meisten kleinen Flugplätze): Abstellreihen längs der längsten Kante
  if (felder.reduce((n, f) => n + (f.st || []).length, 0) < 3) for (const Q of gras ? W0 : V) if (Q.art === 'apron') {
    const r = Q.o[0], [br, vor, hin] = vb ? [42, 5, 43] : [13.5, 4.5, 6.5]; let m = 0, ux = 1, uz = 0; for (let a = 0, b = r.length - 1; a < r.length; b = a++) { const x = r[a][0] - r[b][0], z = r[a][1] - r[b][1], l = Math.hypot(x, z); if (l > m) { m = l; ux = x / l; uz = z / l; } } if (m < br * 1.2) continue;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity; for (const [x, z] of r) { const u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const nah = gras ? [Q] : V.filter(o => o.x0 < Q.x1 && o.x1 > Q.x0 && o.z0 < Q.z1 && o.z1 > Q.z0), drin = (x, z) => nah.some(o => o.o.reduce((c2, g) => innen(g, x, z) ? !c2 : c2, false)), frei = (x, z) => { let d = Infinity; for (const w of RW) for (let i = 0; i + 1 < w.p.length; i++) d = Math.min(d, segDist(x, z, w.p[i], w.p[i + 1])); return d; };
    const nu = Math.floor((u1 - u0) / br), tief = vor + hin + (vb ? 24 : 5.5), nv = Math.max(1, Math.round((v1 - v0) / tief)); let zahl = 0, sg = 1; if (vb) { const um = (u0 + u1) / 2, vm = (v0 + v1) / 2, w = (e) => { let d = 99; for (const f of [-0.3, 0, 0.3]) { const u = um + (u1 - u0) * f, h = wandAt(u * ux - vm * uz, u * uz + vm * ux, -uz * e, ux * e, 90); if (h) d = Math.min(d, h.d); } return d; }; sg = w(1) < w(-1) ? 1 : -1; }
    for (let j = 0; j < nv && zahl < (vb ? 8 : 26); j++) for (let i = 0; i < nu && zahl < (vb ? 8 : 26); i++) {
      const e = vb ? sg : j % 2 ? -1 : 1, u = u0 + (u1 - u0 - nu * br) / 2 + (i + 0.5) * br, v = vb ? (e > 0 ? v1 - vor - 3 - j * tief : v0 + vor + 3 + j * tief) : v0 + (j + 0.5) * (v1 - v0) / nv, dx = -uz * e, dz = ux * e, P = (t, q) => [u * ux - v * uz + dx * t + ux * q, u * uz + v * ux + dz * t + uz * q], z = P(0, 0); if (!own(z[0], z[1], 1)) continue; const hb = br / 2 - (vb ? 2.5 : 1);
      if ([[vor, 0], [0, 0], [-hin, 0], [-hin * 0.4, -hb], [-hin * 0.4, hb], [-hin * 0.75, -hb * 0.6], [-hin * 0.75, hb * 0.6]].some(([t, q]) => { const p = P(t, q); return !drin(p[0], p[1]) || plots.at(p[0], p[1]) || frei(p[0], p[1]) < (vb ? 9 : 5.5); })) continue;
      const a = P(vb ? -hin * 0.9 : -3.6, 0); if (!gras) strich(a[0], a[1], z[0], z[1], vb ? 0.25 : 0.15, GELB, 0.08); const q0 = P(0, -1.6), q1 = P(0, 1.6); if (!gras) strich(q0[0], q0[1], q1[0], q1[1], vb ? 0.3 : 0.15, GELB, 0.08); zahl++;
      stand.push({ x: z[0], y: hAt(z[0], z[1]), z: z[1], dx, dz, k: vb ? 2 : 0, br: 0, id: 100000 + Math.floor(hash32(Math.round(mx0 / 100) + Math.round(z[0] / s), Math.round(my0 / 100) + Math.round(z[1] / s), 23) * 8e6) });
    }
  }
  // Fluggastbrücke: vom nächsten Gebäude vorn links zur ersten Tür links
  function bruecke(P, wand) {
    const nx = P.dz, nz = -P.dx, gr = P.k > 3, tw = gr ? 3.35 : 2.35, ts = gr ? 5.0 : 3.5, T0 = [P.x + nx * tw + P.dx * -0.2, P.y + ts - 0.25, P.z + nz * tw + P.dz * -0.2]; let best = null;   // (nx, nz): links der Nase
    for (const w of [-0.95, -0.7, -0.45, -0.2, 0.05, 0.3, 0.6]) { const ca = Math.cos(w), sa = Math.sin(w), rx = nx * ca * 0.75 + P.dx * (0.65 + sa), rz = nz * ca * 0.75 + P.dz * (0.65 + sa), l = Math.hypot(rx, rz), h = wand(T0[0], T0[2], rx / l, rz / l, 62); if (h && h.d > 9 && (!best || h.d < best.d)) best = { ...h, rx: rx / l, rz: rz / l }; }
    if (!best) return 0; const d = best.d, X = (t) => [T0[0] + best.rx * t, T0[2] + best.rz * t], hoch = Math.min(P.y + 5.1, T0[1] + (d - 8) * 0.09), m = Math.max(0.5, d - 4.5), g = X(m), WE = [0.83, 0.84, 0.85], GR = [0.42, 0.44, 0.47];
    if (plots.at(g[0], g[1]) || [0.25, 0.5, 0.75].some(t => plots.at(...X(m * t)))) return 0; const a = X(1.2), b = X(m * 0.52), c2 = X(m * 0.47);
    balken([a[0], T0[1], a[1]], [b[0], T0[1] + (hoch - T0[1]) * 0.52, b[1]], 2.5, 2.6, WE, M.METAL); balken([c2[0], T0[1] + (hoch - T0[1]) * 0.47 - 0.15, c2[1]], [g[0], hoch - 0.15, g[1]], 3.0, 3.0, WE, M.METAL); const w = X(d + 0.4); balken([g[0], hoch - 0.2, g[1]], [w[0], hoch - 0.2, w[1]], 3.0, 3.2, WE, M.METAL);
    kasten(T0[0] + best.rx * 0.6, T0[2] + best.rz * 0.6, P.dx, P.dz, 1.9, 1.5, T0[1] - 0.12, 2.95, GR, M.PLAIN);   // Kopf am Flugzeug
    { const q = X(m), n = 10; struct.mat = M.PLAIN; for (let i = 0; i < n; i++) { const u = i / n * 6.2832, v = (i + 1) / n * 6.2832, k0 = struct.count, r = 2.1; for (const [e, y] of [[u, hoch - 0.4], [v, hoch - 0.4], [v, hoch + 3.1], [u, hoch + 3.1]]) struct.v(q[0] + Math.cos(e) * r, y, q[1] + Math.sin(e) * r, Math.cos(e), 0, Math.sin(e), 0, 0, ...WE); struct.i.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3); const k1 = struct.count; struct.v(q[0], hoch + 3.1, q[1], 0, 1, 0, 0, 0, ...WE); struct.v(q[0] + Math.cos(u) * r, hoch + 3.1, q[1] + Math.sin(u) * r, 0, 1, 0, 0, 0, ...WE); struct.v(q[0] + Math.cos(v) * r, hoch + 3.1, q[1] + Math.sin(v) * r, 0, 1, 0, 0, 0, ...WE); struct.i.push(k1, k1 + 1, k1 + 2); } kasten(q[0], q[1], 1, 0, 0.45, 0.45, hAt(q[0], q[1]) - 0.3, hoch - hAt(q[0], q[1]), GR, M.CONCRETE); fest2(q[0], q[1], 0.5); }
    { const q = X(m * 0.3), y0 = hAt(q[0], q[1]), y1 = T0[1] + (hoch - T0[1]) * 0.3, px = -best.rz, pz = best.rx; for (const e of [-1, 1]) { kasten(q[0] + px * e * 1.25, q[1] + pz * e * 1.25, best.rx, best.rz, 0.16, 0.16, y0 + 0.7, y1 - y0 - 0.6, [0.9, 0.72, 0.1]); kasten(q[0] + px * e * 1.25, q[1] + pz * e * 1.25, px, pz, 0.55, 0.22, y0, 1.05, [0.1, 0.1, 0.11]); } kasten(q[0], q[1], px, pz, 1.5, 0.3, y0 + 0.75, 0.35, [0.9, 0.72, 0.1]); fest2(q[0], q[1], 1.6); }
    if (glass) for (const e of [-1, 1]) { const px = -best.rz * e, pz = best.rx * e, n = glass.count, u = X(m * 0.56), v = X(m * 0.94), yy = (t) => T0[1] + (hoch - T0[1]) * t + 0.95, o = 1.52; glass.mat = M.PLAIN; for (const [q, y] of [[u, yy(0.56)], [v, yy(0.94)], [v, yy(0.94) + 1.15], [u, yy(0.56) + 1.15]]) glass.v(q[0] + px * o, y, q[1] + pz * o, px, 0, pz, 0, 0, 0.35, 0.45, 0.52); glass.i.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    return 1;
  }
  function fest2(x, z, r) { let auf = false; if (c.wide) c.wide.each(x, z, (e, i, u, d, h) => { if (d < e.prof.width / 2 + r && Math.abs(h - hAt(x, z)) < 3) auf = true; }); if (auf) return;   // nie mitten auf einer Betriebsstraße
    coll.off.push(coll.pts.length / 2); for (const [a, b] of [[-r, -r], [r, -r], [r, r], [-r, r]]) coll.pts.push(x + a, z + b); const y = hAt(x, z); coll.h.push(y - 0.5, y + 3); }
  // Hubschrauberlandeplätze: Kreis mit H
  if (L) for (const Q of HK) { const x = (Q.x0 + Q.x1) / 2, z = (Q.z0 + Q.z1) / 2, r = Math.min(9, Math.max(3.5, Math.min(Q.x1 - Q.x0, Q.z1 - Q.z0) * 0.42)); if (!own(x, z, r) || plots.at(x, z)) continue; flaeche(Q, M.ASPHALT, teer, 0.03); for (let i = 0; i < 24; i++) { const u = i / 24 * 6.2832, v = (i + 1) / 24 * 6.2832; strich(x + Math.cos(u) * r, z + Math.sin(u) * r, x + Math.cos(v) * r, z + Math.sin(v) * r, 0.3, WEISS, 0.07); } const h = r * 0.42; for (const e of [-1, 1]) strich(x + e * h * 0.7, z - h, x + e * h * 0.7, z + h, r * 0.1, WEISS, 0.07); strich(x - h * 0.7, z, x + h * 0.7, z, r * 0.1, WEISS, 0.075); for (let i = 0; i < 8; i++) lampe(x + Math.cos(i * 0.7854) * (r + 0.6), z + Math.sin(i * 0.7854) * (r + 0.6), 0.2, 1); stand.push({ x, y: hAt(x, z), z, dx: 0, dz: 1, k: 9, br: 0, id: Math.round(x) * 7 + Math.round(z) }); }

  // Für den Hauptthread: Standplätze, Lampen, Raster der befestigten Flächen
  return { netz: mb, daten: { stand: stand.length ? new Float32Array(stand.flatMap(q => [q.x, q.y, q.z, q.dx, q.dz, q.k, q.br, q.id])) : null, lampen: lampen.length ? new Float32Array(lampen) : null, raster: etwas ? raster : null, RN } };
}

// Häuser auf dem Flughafen: Abfertigungsgebäude (Flugsteige oder viele Läden) und Hangars (große Häuser am Vorfeld) bekommen ihre eigene Bauart
// Liegt ein Punkt der Kachel auf dem Flughafengelände (Hülle um Bahnen und Standplätze)?
const flughafenLand = (felder, { mx0, my0, s }, x, z) => felder.some(f => f.k > 1 && innen(f.h, mx0 + x / s, my0 + z / s));
// bau: Gebäude aus flugbaudaten.js [x, y, Art, Geschosse, Höhe, Name] in Mercatormetern; lage: { mx0, my0, s } der Kachel
export function flugBauten(T, k, plots, shops, felder, lage) {
  const L = T.layers.aeroway, gross = Math.max(...felder.map(f => f.k)), terminals = [], parken = [];
  for (const f of felder) for (const [mx, my, art, st, hoehe, name] of f.bau || []) {
    const x = (mx - lage.mx0) * lage.s, z = (my - lage.my0) * lage.s, hier = plots.all(x, z).filter(b => !b.skip && b.minH < 2.6).sort((p, q) => q.area - p.area), groesstes = hier[0] || plots.around(x, z, 5).filter(b => !b.skip && b.minH < 2.6 && b.area > 250)[0]; if (!groesstes) continue;
    const H = hoehe > 3 ? hoehe : st ? st * 3.2 + 0.8 : 0, kurz = name && (name.replace(/\s*[([].*$|,.*$|\s+(modernization|renovation|construction).*$/i, '').trim() || name);
    for (const b of [groesstes, ...hier.slice(1).filter(o => o.area > groesstes.area * 0.6)]) {   // manche Häuser stehen doppelt in der Karte (Umriss und Gebäudeteil)
      if ((b.flug && b.fname) || b.area < 120) continue; if (kurz && b === groesstes) b.fname = kurz; b.miet = art === 4;
      if (art === 1) { b.flug = 'terminal'; terminals.push(b); if (b.H === 5 && (H > 7 || b.area > 1500)) b.H = H > 7 ? H : 11.5; }
      else if (art === 2 || (art === 4 && b.area > 2500)) { b.flug = 'parkhaus'; parken.push(b); if (b.H < 5.5) b.H = Math.max(H, b.area > 5000 ? 12.8 : 9.7); }
      else if (art === 3) { b.flug = 'hotel'; if (b.H === 5) b.H = H || (b.area > 500 ? 16.5 : 7); } else if (art === 4) b.flug = 'miet'; else if (art === 5) b.flug = 'station';
    }
  }
  if (gross > 1) for (const b of plots.list) if (!b.flug && !b.skip && b.H !== 5 && b.area < 900 && b.minH < 3) {   // Kontrolltürme; Treppen- und Aufzugtürme an Parkhäusern und Terminals
    const w = Math.sqrt(b.area), nah = [...terminals, ...parken].some(t => b.cx > t.x0 - 30 && b.cx < t.x1 + 30 && b.cz > t.z0 - 30 && b.cz < t.z1 + 30);
    if (b.H > 30 && b.H < 125 && b.H > w * 2.2 && b.area > 40 && flughafenLand(felder, lage, b.cx, b.cz)) b.flug = 'kontrollturm'; else if (nah && b.area < 260 && b.H > 7 && b.H < 45) b.flug = 'huette'; }
  if (!L || gross < 1) return; const V = [], G = []; for (const f of L.features) if (f.geom) { if (f.type === 3 && f.props.class === 'apron') for (const p of classifyRings(f.geom)) V.push(p.outer.map(v => v * k)); else if (f.type === 1 && f.props.class === 'gate') for (const g of f.geom) for (let i = 0; i < g.length; i += 2) G.push([g[i] * k, g[i + 1] * k]); }
  if (!V.length && !G.length) return; const nah = (b, m) => { for (const o of V) for (let i = 0; i < o.length; i += 2) { const j = (i + 2) % o.length, dx = o[j] - o[i], dz = o[j + 1] - o[i + 1], l = dx * dx + dz * dz; if (Math.max(o[i], o[j]) < b.x0 - m || Math.min(o[i], o[j]) > b.x1 + m || Math.max(o[i + 1], o[j + 1]) < b.z0 - m || Math.min(o[i + 1], o[j + 1]) > b.z1 + m) continue; for (let q = 0; q < b.outer.length; q += 2) { const t = l ? Math.max(0, Math.min(1, ((b.outer[q] - o[i]) * dx + (b.outer[q + 1] - o[i + 1]) * dz) / l)) : 0; if (Math.hypot(o[i] + dx * t - b.outer[q], o[i + 1] + dz * t - b.outer[q + 1]) < m) return true; } } return false; };
  const drin = (x, z) => V.some(o => inPoly({ outer: o, holes: [] }, x, z));
  for (const b of plots.list) { if (b.flug || b.skip || b.minH > 2.5 || (b.H !== 5 && b.H > 45)) continue; if (b.area < 350) { if (gross > 1 && b.area > 8 && (drin(b.cx, b.cz) || nah(b, 14))) b.flug = 'huette'; continue; } const g = gross > 1 && b.area > 900 ? G.filter(q => q[0] > b.x0 - 12 && q[0] < b.x1 + 12 && q[1] > b.z0 - 12 && q[1] < b.z1 + 12).length : 0; if (g > 0 || (gross > 1 && b.area > 1500 && shops && shops(b) > 2 && nah(b, 90))) { b.flug = 'terminal'; terminals.push(b); } else if (nah(b, 45)) b.flug = 'hall'; }
  // Aufbauten und Gebäudeteile auf dem Terminal gehören dazu
  if (terminals.length) for (const b of plots.list) if (!b.flug && !b.skip && b.minH > 2.5 && (nah(b, 40) || terminals.some(t => b.x0 > t.x0 - 6 && b.x1 < t.x1 + 6 && b.z0 > t.z0 - 6 && b.z1 < t.z1 + 6 && inPoly(t, b.cx, b.cz)))) b.flug = 'terminal';
}

// Gebäudewand in einer Richtung: Abstand bis zum ersten Haus
function wandSuche(plots) { return (x, z, rx, rz, max) => { for (let d = 3; d < max; d += 1) { const b = plots.at(x + rx * d, z + rz * d); if (b && b.minH < 5 && !b.skip && b.area > 150) { let a = d - 1; while (a < d && !plots.at(x + rx * a, z + rz * a)) a += 0.1; return { d: a, b }; } } return null; }; }
