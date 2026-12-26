// Flugverkehr: geparkte, rollende, startende und landende Flugzeuge in Originalgröße, Platzrunden auf kleinen Flugplätzen, Reiseflugzeuge
// mit Kondensstreifen und die Lampen der Flughäfen. Wer wann wo ist, folgt allein aus der Uhrzeit (plan.js): Online sehen alle dasselbe.
import * as THREE from 'three';
import { hash32 } from '../shared/geo.js';
import { spine, boxes } from '../shared/umriss.js';
import { flughafen, flughafenIn } from '../world/flughafen.js';
import { contactList } from '../vehicles/instances.js';
import { GLOW } from '../env/glow.js';
import { LEISTUNG, AUFSETZEN, flugplan, strahl } from './plan.js';
import { MUSTER, bauFlugzeug } from './typen.js';
import { KLEINE, bauKlein } from './kleine.js';
import { lack, Flotte, UHR, NACHT } from './lack.js';

const DS = 4, PI = Math.PI, G3 = Math.tan(3 * PI / 180), klemm = (v, a, b) => v < a ? a : v > b ? b : v, glatt = (a, b, v) => { v = klemm((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, ZEIT = 0.5;

// ---- Fluggesellschaften (erfunden): [Name (lack.js), Farbschema, Schnitt, Neigung, Farben Leitwerk / Streifen / Rumpf, Gegenden, Muster, Gewicht]
const LINIEN = [
  [0, 1, 0.8, 0.05, '#0b2a5b', '#f2b705', '#f6f7f8', 'E', 'a320 a350 b748 a388 e190 atr', 1.3], [1, 0, 0.78, 0.05, '#0a1f55', '#c9d2dc', '#f7f8f9', 'E', 'a320 b738 a350 b748 a388 e190', 1.3], [2, 5, 0.82, 0.06, '#0d2c6c', '#d6202a', '#f8f8f8', 'EF', 'a320 a350 b77w e190 atr', 1.1],
  [3, 1, 0.78, 0.05, '#1464d2', '#7fd0ff', '#f5f8fb', 'EN', 'a320 e190 b738', 1], [4, 2, 0.8, 0.05, '#d9361d', '#d9361d', '#f6b90f', 'E', 'b738 a320', 0.8], [5, 3, 0.75, 0.05, '#1a3a8f', '#c8102e', '#eef0f2', 'NS', 'a350 b77w b748 b738 a320 e190', 1.4],
  [6, 0, 0.8, 0.05, '#d8131f', '#f4f4f4', '#f8f8f8', 'E', 'a320 e190 atr b77w', 0.8], [7, 5, 0.8, 0.05, '#0b4d36', '#c9a227', '#f7f7f4', 'MAF', 'a350 b77w a388 a320', 1], [8, 1, 0.8, 0.05, '#e4002b', '#ff8a00', '#f8f8f8', 'EAOS', 'a320 b738', 1.1],
  [9, 3, 2, 0.05, '#8a1538', '#c7a252', '#f3f0e8', 'MA', 'b77w a388 a350 a320', 1.2], [10, 1, 0.8, 0.05, '#006b77', '#19c3c8', '#f6f8f8', 'OA', 'a350 b77w a388 b738 atr a320', 1.1], [11, 1, 0.76, 0.05, '#ee7f1a', '#ffd08a', '#fbfaf7', 'E', 'a320 b738 a350', 0.7],
  [12, 0, 0.8, 0.05, '#5b2a86', '#44d7b6', '#f7f7fa', 'EN', 'a320 e190 atr a350', 0.8], [13, 3, 2, 0.05, '#0067b1', '#00a3e0', '#f7f9fb', 'NES', 'b738 b77w a350 e190 a320', 1.2], [14, 4, 0.8, 0.05, '#d4551c', '#3a3f45', '#f1f2f3', 'ENAMSOF', 'b748 b77w b738', 0.35], [15, 6, 2, 0.05, '#0a3a8c', '#ffffff', '#f7f8f9', '-', 'beluga', 1],
].map(([n, s, cut, nk, a, b, c, geg, typen, w]) => ({ a: rgb(a), b: rgb(b), c: rgb(c), p: [s, cut, nk, n], geg, typen: typen.split(' '), w }));
const PRIVAT = [['#12233f', '#b9975b', '#f7f7f5'], ['#6d1021', '#c9ccd0', '#fafafa'], ['#23262a', '#8c9297', '#f3f3f1'], ['#0f4a7a', '#8fc7e8', '#ffffff']].map(([a, b, c]) => ({ a: rgb(a), b: rgb(b), c: rgb(c), p: [3, 2, 0.05, -1] }));
const KLEINE_FARBEN = [['#b3121c', '#22262b', '#f5f5f3'], ['#114a9c', '#f0b51a', '#f6f7f8'], ['#1e7a3c', '#22262b', '#f5f6f4'], ['#f08a12', '#22262b', '#fbfaf6'], ['#23262a', '#c01420', '#f4f4f2']].map(([a, b, c]) => ({ a: rgb(a), b: rgb(b), c: rgb(c), p: [3, 2, 0.05, -1] }));
const HUB_FARBEN = [['#1c1e21', '#ffffff', '#f2b90c'], ['#f3f4f5', '#f3f4f5', '#c3121f'], ['#0c3f94', '#ffffff', '#e9edf1'], ['#ffffff', '#f08a12', '#d9540f']].map(([a, b, c]) => ({ a: rgb(a), b: rgb(b), c: rgb(c), p: [2, 0.62, 0.1, -1] }));
function rgb(h) { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }
const gegend = (la, lo) => lo < -30 ? (la > 13 ? 'N' : 'S') : lo < 34 ? (la > 34 ? 'E' : 'F') : lo < 62 ? (la > 42 ? 'E' : la > 10 ? 'M' : 'F') : la > -11 ? 'A' : 'O';
function linie(typ, geg, h) {
  if (typ === 'gjet') return PRIVAT[Math.floor(h * 97) % PRIVAT.length]; if (typ === 'c172') return KLEINE_FARBEN[Math.floor(h * 97) % KLEINE_FARBEN.length]; if (typ === 'h145') return HUB_FARBEN[Math.floor(h * 97) % HUB_FARBEN.length];
  let g = 0; const W = LINIEN.map(l => { const w = l.typen.includes(typ) ? l.w * (l.geg.includes(geg) ? 5 : 1) : 0; g += w; return w; }); h *= g; for (let i = 0; i < W.length; i++) if ((h -= W[i]) < 0) return LINIEN[i]; return LINIEN[0];
}
// Muster für einen Standplatz der Größenklasse k (siehe SPANN in worker/flugfeld.js)
function musterFuer(k, h, groß, geg) {
  const w = (L) => { let g = 0; for (const q of L) g += q[1]; let v = h * g; for (const q of L) if ((v -= q[1]) < 0) return q[0]; return L[0][0]; };
  if (k === 9) return 'h145'; if (k < 2) return 'c172'; if (k > 4) return w([['a388', 3], ['b748', 3], ['b77w', 2], ['a350', 2]]); if (k > 3) return w([['a350', 4], ['b77w', 4], ['a320', 1]]);
  return groß > 2 ? w([['a320', geg === 'N' ? 3 : 5], ['b738', geg === 'N' ? 5 : 3], ['e190', 1.6], ['atr', 0.7]]) : groß > 1 ? w([['a320', 3], ['b738', 3], ['atr', 2], ['e190', 1.5], ['gjet', 2]]) : w([['gjet', 5], ['atr', 1]]);
}

// ---- Bewegungstabellen, einmal je Muster gerechnet
const STEIG = new Map();
// Startlauf und Steigflug: je halbe Sekunde [Strecke, Höhe, Nickwinkel, Fahrwerk]; das Hauptfahrwerk hebt nach P.sr Metern ab
function steigen(typ) {
  let T = STEIG.get(typ); if (T) return T; const P = LEISTUNG[typ], a = P.vr ** 2 / (2 * P.sr), dt = 0.05, st = P.st * PI / 180, nk = P.nk * PI / 180, vm = Math.min(128, P.vr * 1.4); let v = 0, s = 0, h = 0, g = 0, n = 0, luft = -1; T = [];
  for (let i = 0, t = 0; t < 330; i++, t += dt) {
    if (i % 10 === 0) T.push([s, h, n, luft < 0 ? 1 : 1 - glatt(3.5, 11, luft)]);
    if (luft < 0) { v += a * dt; if (v > P.vr * 0.955) n = Math.min(nk, n + 0.055 * dt); if (v >= P.vr) luft = 0; } else { luft += dt; v = Math.min(vm, v + 0.55 * dt); g = Math.min(st, g + 0.024 * dt); n += (g + 0.055 + (nk - st) * Math.max(0, 1 - luft / 40) * 0.5 - n) * Math.min(1, dt * 0.6); }
    s += v * Math.cos(g) * dt; h += v * Math.sin(g) * dt;
  }
  STEIG.set(typ, T); return T;
}
// Strecke bis zum Aufsetzen tau Sekunden vorher (weiter draußen schneller) und Höhe dort: 3°-Gleitpfad, der beim Abfangen ausläuft
const strecke = (P, tau) => { const e = Math.max(0, tau - 110); return P.va * (tau + 0.3 * e * e / (e + 60)); };
const sinkhoehe = (P, d) => { const a = P.va * 2.4, b = a * 1.02, f = (x) => ((x - a) + Math.hypot(x - a, b)) / 2; return G3 * (f(d) - f(0)); };

// ---- Hindernisse eines Musters als Kästen [Mitte x, z, halbe Breite, halbe Länge, Unterkante], Nullpunkt am Hauptfahrwerk, z nach hinten
const KASTEN = new Map();
function koerper(typ) {
  let K = KASTEN.get(typ); if (K) return K; K = []; const T = MUSTER[typ] || KLEINE[typ], s0 = T.haupt[0][1], q = (x, s, hx, hz, y) => K.push([x, s - s0, hx, hz, y]);
  if (typ === 'c172') { q(0, 4, 0.55, 3.8, 0.66); for (const e of [-1, 1]) { q(e * 1.27, 3.05, 0.15, 0.25, 0); q(e * 3.2, 3.1, 2.4, 0.8, 2.1); } q(0, 1.35, 0.12, 0.2, 0); q(0, 7.4, 1.7, 0.5, 1.3); }
  else if (typ === 'h145') { q(0, 3.1, 0.95, 2.6, 0.5); q(0, 8.2, 0.35, 3.2, 1.6); for (const e of [-1, 1]) q(e * 1.1, 3.4, 0.12, 1.5, 0); }
  else {
    q(0, T.L * 0.45, T.W / 2 - 0.15, T.L * 0.4, T.mitte - T.H / 2 + 0.1); q(0, T.buggear[0], 0.45, T.buggear[1] + 0.2, 0);
    for (const e of [-1, 1]) {
      for (const [x, s, r, n] of T.haupt) if (x || e > 0) q(e * x, s, r * 1.15, r * (0.9 + (n - 1) * 1.25), 0);
      for (const [x, y, s, r, l] of T.tw || []) q(e * x, s + l / 2, r * 0.95, l / 2, y - r); for (const [x, y, s, r, l] of T.gondel || []) q(e * x, s + l / 2, r, l / 2, y - r);
      const F = T.fl; for (let i = 0; i + 1 < F.length; i++) { const [x0, y0, a0, c0] = F[i], [x1, y1, a1, c1] = F[i + 1], n = Math.max(1, Math.round((x1 - x0) / 5)); for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, s = a0 + (a1 - a0) * t, c = c0 + (c1 - c0) * t; q(e * (x0 + (x1 - x0) * t), s + c / 2, (x1 - x0) / n / 2, c / 2, y0 + (y1 - y0) * t - 0.25); } }
    }
  }
  KASTEN.set(typ, K); return K;
}
// Grundriss als Strecken (Rumpf, linker und rechter Flügel): passen zwei Flugzeuge nebeneinander?
function risse(q) { const P = LEISTUNG[q.typ] || { wb: 0, nase: 3.6, L: 11.7, sp: 10.8 }, mx = q.x - q.dx * P.wb, mz = q.z - q.dz * P.wb, p = (v, s) => [mx + q.dx * v - q.dz * s, mz + q.dz * v + q.dx * s]; return [[p(P.nase, 0), p(P.nase - P.L, 0)], [p(3, 0), p(-P.sp * 0.1, P.sp / 2)], [p(3, 0), p(-P.sp * 0.1, -P.sp / 2)]]; }
const pst = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = klemm(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(a[0] + dx * t - p[0], a[1] + dz * t - p[1]); };
const seite = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const abstand = (A, B) => { let m = Infinity; for (const [a, b] of A) for (const [c, d] of B) { if (seite(a, b, c) * seite(a, b, d) < 0 && seite(c, d, a) * seite(c, d, b) < 0) return 0; m = Math.min(m, pst(a, c, d), pst(b, c, d), pst(c, a, b), pst(d, a, b)); } return m; };

// ---- Platzrunde: geschlossener Rundkurs aus Bahn, Steigflug, Quer-, Gegen- und Endanflug → { n, T: [x, z, Höhe, dx, dz, Nicken, Rollen] × n im Halbsekundentakt }
function platzrunde(S, typ, links) {
  const P = LEISTUNG[typ], klein = typ === 'c172', R = klein ? 340 : 2300, K = klein ? 420 : 1900, H = klein ? 230 : 430, Sf = klein ? 1150 : 8800, frei = S.L - S.v, d0 = klein ? Math.min(110, frei * 0.14) : AUFSETZEN, ql = klein ? Math.min(330, frei * 0.62) : P.sr * 0.75 + 300, S1 = frei - d0 + (klein ? 420 : 2600), e = links ? -1 : 1;   // e: Seite der Runde
  const TX = S.x + S.ux * (S.v + d0), TZ = S.z + S.uz * (S.v + d0), B = PI / 2 * R, Q = [S1, B, K, B, S1 + Sf, B, K, B, Sf], U = Q.reduce((a, b) => a + b, 0), T = [], dq = klein ? 3 : 8, ort = [0, 0, 0, 0];
  const lage = (q) => { let x = 0, y = 0, w = 0, i = 0; for (; i < 8 && q > Q[i]; i++) { if (i % 2) { x += R * (Math.sin(w + PI / 2) - Math.sin(w)); y += R * (Math.cos(w) - Math.cos(w + PI / 2)); w += PI / 2; } else { x += Math.cos(w) * Q[i]; y += Math.sin(w) * Q[i]; } q -= Q[i]; } if (i % 2) { const f = w + q / R; x += R * (Math.sin(f) - Math.sin(w)); y += R * (Math.cos(w) - Math.cos(f)); w = f; } else { x += Math.cos(w) * q; y += Math.sin(w) * q; } y *= e; ort[0] = TX + S.ux * x - S.uz * y; ort[1] = TZ + S.uz * x + S.ux * y; ort[2] = w * e; ort[3] = i % 2; };
  const st = P.st * PI / 180, hoch = (q) => { const s = q - ql, g = 90; return s < 0 ? 0 : Math.min(H, Math.tan(st) * (s + g * (Math.exp(-s / g) - 1))); }, sink = (q) => klein ? Math.tan(4.5 * PI / 180) * ((z) => (z + Math.hypot(z, 85) - 85 + 0) / 2 * 1)(U - q - 40) + 0.9 : sinkhoehe(P, U - q), h = (q) => q < ql ? 0 : Math.max(0, Math.min(hoch(q), q > U / 2 ? klein ? Math.max(0, sink(q) - sink(U)) : sink(q) : H));
  let q = 0, t = 0, alt = -1; while (q < U) {
    const k = Math.floor(t / ZEIT); const hq = h(q); if (k > alt) { alt = k; lage(q); const g = Math.atan2(h(q + 20) - hq, 20), rest = U - q; T.push(ort[0], ort[1], hq, Math.cos(ort[2]) * S.ux - Math.sin(ort[2]) * S.uz, Math.cos(ort[2]) * S.uz + Math.sin(ort[2]) * S.ux, q < ql ? (q < 60 ? 0.05 * (1 - q / 60) : 0.09 * glatt(ql - 40, ql, q)) : rest < 25 * P.va / 10 ? 0.07 : g + 0.045, ort[3] * e * (klein ? 0.32 : 0.36)); }
    const v = q < ql ? P.va + (q < ql * 0.45 ? -0.2 * P.va * q / (ql * 0.45) : -0.2 * P.va + (P.vr - 0.8 * P.va) * (q - ql * 0.45) / (ql * 0.55)) : q < U - Sf ? P.vr * (1.05 + 0.25 * glatt(ql, S1 + B, q)) : P.va * (1 + 0.1 * glatt(0, Sf, U - q)); q += dq; t += dq / v;
  }
  return { n: T.length / 7, T: new Float32Array(T) };
}

// ---- Lichtpunkte: Lampen der Flughäfen (je Kachel fest) und Lichter der Flugzeuge
// Kleiner heller Kern (vK: Anteil am Punkt) mit schwachem Hof (vH), damit Lampen aus der Nähe Lampen bleiben und keine Bälle
export const PUNKT_FS = /* glsl */`varying vec3 vC; varying float vA, vK, vH; uniform float uGlowBoost; void main() { float r = 2.0 * length(gl_PointCoord - 0.5), k = 1.0 - smoothstep(vK * 0.55, vK, r), h = max(0.0, 1.0 - r); float a = vA * max(k, h * h * h * vH); if (a < 0.003) discard; gl_FragColor = vec4(mix(vC, vec3(1.0), 0.6 * k) * uGlowBoost * 1.5, a);
#include <colorspace_fragment>
}`;
const LAMPEN_VS = /* glsl */`attribute vec3 a; uniform float uN, uPx, uT; varying vec3 vC; varying float vA, vK, vH;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * viewMatrix * w; vec3 v = cameraPosition - w.xyz; float d = length(v), k = floor(a.x + 0.001), h = max(length(v.xz), 0.1), st = 1.0, r = 0.55, tag = 0.0;
  float q = dot(a.yz, a.yz) > 0.25 ? smoothstep(-0.02, 0.3, dot(v.xz / h, a.yz)) : 1.0; vec3 c = vec3(1.0, 0.86, 0.62);
  if (k == 1.0) c = vec3(0.08, 1.0, 0.42); else if (k == 2.0) c = vec3(1.0, 0.09, 0.05); else if (k == 3.0) { c = vec3(0.12, 0.3, 1.0); st = 0.7; r = 0.4; } else if (k == 4.0) { c = vec3(1.0, 0.62, 0.08); st *= 0.35 + 0.65 * step(0.5, fract(uT * 0.8)); } else if (k == 5.0) { c = vec3(0.1, 0.95, 0.4); st = 0.5; r = 0.3; }
  else if (k > 5.5 && k < 9.5) { float g = degrees(atan(v.y, h)), s = 2.5 + (k - 6.0) * 0.3333; c = mix(vec3(1.0, 0.07, 0.04), vec3(1.0, 0.94, 0.84), smoothstep(s - 0.04, s + 0.04, g)); st = 2.2; r = 1.3; tag = 0.55; }
  else if (k == 10.0) { float e = (a.x - 10.0) * 10000.0, f = fract(uT * 2.0 + e / 900.0); st = 3.0 * step(f, 0.07); r = 2.2; c = vec3(1.0); tag = 0.6; } else if (k == 11.0) { st = 1.5; r = 0.8; tag = 0.22; c = vec3(1.0, 0.93, 0.8); }
  float p1 = uPx * (0.1 + 0.11 * r) / max(d, 1.0), pk = max(p1, 2.0), px = max(pk, uPx * r * mix(0.5, 1.6, uN) / max(d, 1.0)); vC = c; vK = pk / px; vH = mix(0.1, 0.22, uN); vA = min(1.0, st * q * max(uN, min(1.0, tag * 1.7))) * (p1 < 2.0 ? pow(p1 / 2.0, 0.42) : 1.0); gl_PointSize = min(px, 110.0); if (vA < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
export const LICHT_VS = /* glsl */`attribute vec4 c; attribute float r; uniform float uPx, uN; varying vec3 vC; varying float vA, vK, vH; void main() { vec4 m = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; float px = uPx * r / max(-m.z, 1.0), pk = clamp(px * 0.13, 2.2, 16.0); vC = c.rgb; vA = min(1.0, c.a * (px < 2.2 ? pow(px / 2.2, 0.6) : 1.0)); px = clamp(px, 2.2, 160.0); vK = min(1.0, pk / px); vH = mix(0.16, 0.5, uN); gl_PointSize = px; }`;
// Kondensstreifen: Band hinter dem Flugzeug, auf eine Kugel um die Kamera gelegt (es liegt weit hinter der Sichtweite)
const STREIF_VS = /* glsl */`attribute vec4 iP; attribute vec4 iD; uniform float uR; varying vec2 vU; varying float vL; varying float vE; varying vec3 vN;
void main() { float t = position.x * position.x; vec3 q = iP.xyz - iD.xyz * (90.0 + t * iD.w); vec3 v = q - cameraPosition, s = normalize(cross(iD.xyz, v)); float b = 16.0 + 210.0 * pow(t, 0.8); q += s * position.y * b + vec3(0.0, -260.0 * t, 0.0); v = q - cameraPosition; vU = vec2(t, position.y); vL = iD.w * t; vE = normalize(v).y; vN = normalize(v); gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + vN * uR, 1.0); }`;
const STREIF_FS = /* glsl */`uniform vec3 uFarbe; uniform float uStark; uniform vec3 uSonne; varying vec2 vU; varying float vL; varying float vE; varying vec3 vN; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() { float t = vU.x, y = vU.y, z = smoothstep(0.0, 0.04, t), zwei = exp(-pow((abs(y) - 0.42) / 0.3, 2.0)), eins = exp(-y * y * 3.2) - 0.04, k = mix(zwei, eins, z) * (1.0 - smoothstep(0.75, 1.0, abs(y))); float w = n(vec2(vL / 260.0, y * 2.0)) * 0.65 + n(vec2(vL / 90.0, y * 4.0)) * 0.35;
  float a = k * mix(1.0, 0.25 + 1.1 * w, smoothstep(0.0, 0.25, t)) * (1.0 - smoothstep(0.35, 1.0, t)) * smoothstep(0.03, 0.2, vE) * uStark; float g = 0.75 + 1.6 * pow(max(0.0, dot(vN, uSonne)), 12.0); gl_FragColor = vec4(uFarbe * g, a * 0.8);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export class Luft {
  constructor(scene, world) {
    this.world = world; this.enabled = true; this.sparsam = false; this.group = new THREE.Group(); this.group.name = 'luft'; scene.add(this.group);
    this.hafen = new Map(); this.kacheln = new Map(); this.form = new Map(); this.plaetze = []; this.collisions = []; this.nahe = []; this.neu = false; this.warteT = 0; this.sucheT = 0; this.gen = -1; this.baut = 0; this.versatz = 0; this.laut = 0; this.reise = new Map();
    this.uhr = () => Date.now() / 1000 + this.versatz;
    const gemein = { uGlowBoost: GLOW, uPx: { value: 1000 } }, licht = (vs, u) => new THREE.ShaderMaterial({ uniforms: { ...gemein, ...u }, vertexShader: vs, fragmentShader: PUNKT_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.lampenMat = licht(LAMPEN_VS, { uN: NACHT, uT: UHR }); this.px = gemein.uPx; this.capL = 480; const g = this.lg = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.capL * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('c', new THREE.BufferAttribute(new Float32Array(this.capL * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('r', new THREE.BufferAttribute(new Float32Array(this.capL), 1).setUsage(THREE.DynamicDrawUsage)); g.setDrawRange(0, 0);
    this.lichter = new THREE.Points(g, licht(LICHT_VS, { uN: NACHT })); this.lichter.frustumCulled = false; this.lichter.renderOrder = 6; this.group.add(this.lichter);
    // Kondensstreifen
    const N = 48, sg = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let i = 0; i <= N; i++) for (const y of [-1, 1]) P.push(i / N, y, 0); for (let i = 0; i < N; i++) I.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); sg.setIndex(I); this.sP = new THREE.InstancedBufferAttribute(new Float32Array(32), 4); this.sD = new THREE.InstancedBufferAttribute(new Float32Array(32), 4); sg.setAttribute('iP', this.sP); sg.setAttribute('iD', this.sD); sg.instanceCount = 0;
    this.streifMat = new THREE.ShaderMaterial({ uniforms: { uR: { value: 1500 }, uFarbe: { value: new THREE.Color(1, 1, 1) }, uStark: { value: 1 }, uSonne: { value: new THREE.Vector3(0, 1, 0) } }, vertexShader: STREIF_VS, fragmentShader: STREIF_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide }); this.streifen = new THREE.Mesh(sg, this.streifMat); this.streifen.frustumCulled = false; this.streifen.renderOrder = -5; this.group.add(this.streifen);
    this.schatten = contactList(this.group);
    this._M = new THREE.Matrix4(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._q = new THREE.Quaternion(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1); this._v = new THREE.Vector3(); this._F = new THREE.Frustum(); this._K = new THREE.Sphere(); this._g = {}; this._o = {}; this._2 = [0, 0];
    world.on('tileAdded', (t) => this._kachel(t)); world.on('tileRemoved', (t) => { if (this.kacheln.delete(t.key)) this.neu = true; }); for (const t of world.tiles.values()) if (t.state === 'ready') this._kachel(t);
  }

  clear() { this.collisions.length = 0; this.hafen.clear(); this.plaetze = []; this.neu = true; this.sucheT = 0; this.warteT = 0; this.gen = this.world.generation; }

  // Neue Kachel: Lampen anzeigen, Standplätze merken
  _kachel(t) {
    const A = t.air; if (!A) return; if (A.lampen && t.group && !t._lampen) {
      const n = A.lampen.length / 6, p = new Float32Array(n * 3), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p.set(A.lampen.subarray(i * 6, i * 6 + 3), i * 3); a.set(A.lampen.subarray(i * 6 + 3, i * 6 + 6), i * 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 3)); g.computeBoundingSphere(); const m = t._lampen = new THREE.Points(g, this.lampenMat); m.renderOrder = 5; m.visible = this.enabled; t.group.add(m);
    }
    if (A.stand) { this.kacheln.set(t.key, t); this.neu = true; }
  }
  setEnabled(v) { this.enabled = v; for (const t of this.world.tiles.values()) if (t._lampen) t._lampen.visible = v; if (!v) { this.collisions.length = 0; this.nahe.length = 0; this.laut = 0; for (const f of this.form.values()) for (const L of f.L) if (L) { L.start(); L.ende(); } this.lg.setDrawRange(0, 0); this.streifen.geometry.instanceCount = 0; if (this.schatten) { this.schatten.n = 0; this.schatten.flush(); } } }

  // ---- Flughäfen der Umgebung laden: erst die Höhen der Bahnen, in der Nähe auch die Rollwege
  _suche(x, z) {
    const W = this.world, s = W.s, la = W.toLonLat(x, z), geg = gegend(la.lat, la.lon), X = x / s, Z = z / s, r = 26000 / s, da = new Set();
    for (const id of flughafenIn(X - r, Z - r, X + r, Z + r)) {
      const F = flughafen(id), B = F.box, dx = Math.max(B[0] - X, X - B[2], 0) * s, dz = Math.max(B[1] - Z, Z - B[3], 0) * s, d = Math.hypot(dx, dz); if (d > (F.k < 2 ? 7000 : 26000)) continue; const plan = flugplan(F); if (!plan) continue; da.add(id); let H = this.hafen.get(id);
      if (!H) this.hafen.set(id, H = { F, id, plan, x: F.x * s, z: F.y * s, s, geg, r: null, um: undefined, laedt: false, versuch: 0, mh: 0, A: strahl(F, plan.an, s), B: plan.ab ? strahl(F, plan.ab, s) : null, runde: null }); H.d = d;
    }
    for (const id of [...this.hafen.keys()]) if (!da.has(id)) { const H = this.hafen.get(id); if (Math.hypot(H.x - x, H.z - z) > 34000 || !(H.d < 30000)) this.hafen.delete(id); }
    if ([...this.hafen.values()].some(H => H.laedt)) return; let b = null; for (const H of this.hafen.values()) { if (H.versuch > 2) continue; const w = H.plan.art === 'linie' && H.d < 9500, offen = !H.r || (w && H.um === undefined); if (offen && (!b || H.d < b.H.d)) b = { H, w }; }
    if (!b) return; const { H, w } = b; H.laedt = true; H.versuch++; const gen = W.generation;
    W.flughafen(H.F, w).then((r) => { H.laedt = false; if (!r || gen !== W.generation) return; H.versuch = 0; H.r = r.hoehen; const L = r.hoehen.flat(); H.mh = L.reduce((a, c) => a + c, 0) / Math.max(1, L.length); if (w) { H.um = r.um || null; this.neu = true; } });
  }
  // Höhe der Bahn i, d Meter hinter dem Anfang des Strahls S
  _bahn(H, w, S, d) { const h = H.r[w.i]; if (!h) return H.mh; let t = klemm(d / S.L, 0, 1); if (w.d) t = 1 - t; const u = Math.min(h.length - 1.001, t * (h.length - 1)), i = Math.floor(u); return h[i] + (h[i + 1] - h[i]) * (u - i); }
  // Boden unter einem Punkt; ersatz, solange dort keine Kachel liegt
  _boden(x, z, ersatz) { const W = this.world, t = W.tileAt(x, z); if (!t || t.state !== 'ready') return ersatz; const h = W.terrainAt(x, z); if (h === null) return ersatz; const g = W.groundAt(x, z, h + 0.5, this._g); return g.known && Math.abs(g.h - h) < 1 ? g.h : h; }

  // ---- Lage eines Linienflugs: Umlauf m, Landung Nummer n (Anflug … Parken … Abflug). false: nicht zu sehen
  _flug(H, m, n, t, o) {
    const { plan } = H, U = H.um ? H.um[m] : undefined, typ = plan.um[m].typ, P = LEISTUNG[typ], a = t - plan.phase - n * plan.takt; if (a < -330 || U === null) return false; o.typ = typ; o.nr = n; o.bank = 0;
    if (a < 0) return this._anflug(H, P, -a, n, o); const b = a - (plan.M - 0.5) * plan.takt; if (b > 325) return false;
    if (!U) { if (b < 0) return false; return this._abflug(H, P, typ, b, n, 60, o); }
    if (b >= 0) return this._abflug(H, P, typ, b, n, U.x0, o);
    o.nick = 0; o.rad = 1; o.luft = false; o.an = 1; o.schein = 0; o.kab = 1;
    if (b < U.los) {
      if (a < U.an[U.an.length - 1]) { this._pfad(H, U.an, U.e[0], a, P, o); o.nick = 0.075 * (1 - glatt(0.6, 5, a)); o.schein = a < 60 ? 1 : 0.35; const w = U.an[U.an.length - 1] - a; if (w < 8) o.schein = 0; return true; }
      o.v = 0; o.hx = U.dx; o.hz = U.dz; o.x = H.x + U.x - U.dx * P.wb; o.z = H.z + U.z - U.dz * P.wb; o.an = 0; o.steht = true; this._nick(H, P, o); return true;
    }
    if (b < U.ab[2]) { const S = U.schub, e = S[S.length - 1]; this._rueck(H, S, U.e[2], Math.min(b, e), P, o); o.v = b < e ? -1.6 : 0; o.an = b > e - 25 ? 1 : 0; return true; }
    this._pfad(H, U.ab, U.e[1], b, P, o); o.schein = b > -40 ? 1 : 0.35; return true;
  }
  _such(A, t) { let a = 0, b = A.length / 3 - 1; if (t >= A[b * 3 + 2]) return b; while (b - a > 1) { const m = (a + b) >> 1; if (A[m * 3 + 2] <= t) a = m; else b = m; } const t0 = A[a * 3 + 2], t1 = A[b * 3 + 2]; return a + (t1 > t0 ? klemm((t - t0) / (t1 - t0), 0, 1) : 0); }
  _punkt(A, s, H) { const n = A.length / 3, i = klemm(Math.floor(s), 0, n - 2), u = s - i, o = this._2; o[0] = H.x + A[i * 3] + (A[i * 3 + 3] - A[i * 3]) * u; o[1] = H.z + A[i * 3 + 1] + (A[i * 3 + 4] - A[i * 3 + 1]) * u; return o; }
  // Rollen: Bugrad auf dem Pfad, Hauptfahrwerk einen Radstand dahinter
  _pfad(H, A, ende, t, P, o) { const s = Math.min(ende, this._such(A, t)), s2 = Math.min(ende, this._such(A, t + 0.5)); let p = this._punkt(A, s, H); const nx = p[0], nz = p[1]; p = this._punkt(A, s - P.wb / DS, H); this._achse(H, P, nx, nz, p[0], p[1], o); o.v = (s2 - s) * DS * 2; }
  // Zurückschieben: Hauptfahrwerk voraus auf dem Pfad, Bugrad dahinter
  _rueck(H, A, ende, t, P, o) { const s = Math.min(ende, this._such(A, t)); let p = this._punkt(A, s, H); const x = p[0], z = p[1]; p = this._punkt(A, s - P.wb / DS, H); this._achse(H, P, p[0], p[1], x, z, o); }
  _achse(H, P, nx, nz, x, z, o) { const l = Math.hypot(nx - x, nz - z) || 1; o.x = x; o.z = z; o.hx = (nx - x) / l; o.hz = (nz - z) / l; this._nick(H, P, o); }
  // Höhe und Neigung am Boden (nur in der Nähe genau)
  _nick(H, P, o) { const e = H.mh; if (this._weit(o.x, o.z) > 2500) { o.y = this._boden(o.x, o.z, e); return; } o.y = this._boden(o.x, o.z, e); const y = this._boden(o.x + o.hx * P.wb, o.z + o.hz * P.wb, o.y); o.nick += klemm((y - o.y) / P.wb, -0.05, 0.05); }
  _weit(x, z) { return Math.max(Math.abs(x - this.cx), Math.abs(z - this.cz)); }

  _anflug(H, P, tau, n, o) {
    const S = H.A, w = H.plan.an, ziel = S.v + AUFSETZEN, d = strecke(P, tau), gerade = 13500 + 5000 * hash32(H.id, n, 1), R = 3000; o.v = P.va; o.luft = true; o.an = 1; o.kab = 1; let q = -Math.min(d, gerade), x, z, hx = S.ux, hz = S.uz; x = H.x + S.x + S.ux * (ziel + q); z = H.z + S.z + S.uz * (ziel + q);
    if (d > gerade) { const e = hash32(H.id, n, 2) < 0.5 ? -1 : 1, max = 0.7 + hash32(H.id, n, 3), f = Math.min(max, (d - gerade) / R), rest = d - gerade - f * R, a = R * Math.sin(f), b = R * (1 - Math.cos(f)) * e, wx = Math.cos(f), wz = Math.sin(f) * e; x += -S.ux * a + S.uz * b; z += -S.uz * a - S.ux * b; hx = S.ux * wx - S.uz * wz; hz = S.uz * wx + S.ux * wz; x -= hx * rest; z -= hz * rest; if (f < max) o.bank = -e * 0.38; }
    const h = sinkhoehe(P, d), y0 = this._bahn(H, w, S, ziel), k = glatt(6, 40, h); o.x = x; o.z = z; o.hx = hx; o.hz = hz; o.y = y0 + h; if (k < 1 && this._weit(x, z) < 2500) o.y = (this._boden(x, z, y0) + h) * (1 - k) + o.y * k; o.nick = (P.va < 60 ? 0.012 : 0.042) + 0.035 * (1 - glatt(0, 14, h)); o.rad = 1 - glatt(8200, 10200, d); o.schein = d < 21000 ? 1 : 0; return true;
  }
  _abflug(H, P, typ, b, n, x0, o) {
    const T = steigen(typ), k = Math.min(T.length - 1.001, b / ZEIT), i = Math.floor(k), u = k - i, A = T[i], C = T[i + 1], s = A[0] + (C[0] - A[0]) * u, h = A[1] + (C[1] - A[1]) * u, S = H.B, w = H.plan.ab, d = x0 + s, knick = S.L + 1800 + 3500 * hash32(H.id, n, 5), R = 3400; o.v = (C[0] - A[0]) / ZEIT; o.luft = h > 0.05; o.an = 1; o.kab = 1; o.rad = A[3] + (C[3] - A[3]) * u; o.nick = A[2] + (C[2] - A[2]) * u; o.schein = h < 3000 ? 1 : 0;
    let hx = S.ux, hz = S.uz, x = H.x + S.x + S.ux * Math.min(d, knick), z = H.z + S.z + S.uz * Math.min(d, knick);
    if (d > knick) { const e = hash32(H.id, n, 6) < 0.5 ? -1 : 1, max = 0.3 + 1.5 * hash32(H.id, n, 7), f = Math.min(max, (d - knick) / R), rest = d - knick - f * R, a = R * Math.sin(f), q = R * (1 - Math.cos(f)) * e; x += S.ux * a - S.uz * q; z += S.uz * a + S.ux * q; const c = Math.cos(f), sn = Math.sin(f) * e; hx = S.ux * c - S.uz * sn; hz = S.uz * c + S.ux * sn; x += hx * rest; z += hz * rest; if (f < max) o.bank = e * 0.36 * glatt(0, 0.12, f) * glatt(0, 0.12, max - f + 0.02); }
    o.x = x; o.z = z; o.hx = hx; o.hz = hz; const y0 = this._bahn(H, w, S, Math.min(d, x0 + P.sr)); if (h < 0.05) { o.y = y0; if (this._weit(x, z) < 2500) o.y = this._boden(x, z, y0); } else { o.y = y0 + h; if (h < 30 && this._weit(x, z) < 2500) { const g = this._boden(x, z, y0); o.y = Math.max(o.y + (g - y0) * (1 - glatt(0, 30, h)), g); } } return true;
  }

  // ---- Zeichnen: Detailstufe nach Entfernung; was hinter der Sichtweite fliegt, rückt verkleinert auf deren Rand
  _flotte(typ, lod) {
    let f = this.form.get(typ); if (!f) { const T = MUSTER[typ] || KLEINE[typ]; f = { T, typ, L: [null, null, null], mat: lack({ fenster: T.fenster || null, fenster2: T.fenster2 || null, bein: T.mitte ? T.mitte - T.H * 0.2 : 0 }) }; this.form.set(typ, f); }
    if (!f.L[lod]) { if (this.baut > 0) { this.baut--; const g = (KLEINE[typ] ? bauKlein(typ, lod) : bauFlugzeug(typ, lod)).geometrie(); f.L[lod] = new Flotte(this.group, g, f.mat, { schatten: lod < 2, cap: lod ? 12 : 4 }); f.L[lod].start(); } else return f.L[2] || f.L[1] || f.L[0]; } return f.L[lod];
  }
  zeigen(typ, li, o, x, y, z, hx, hz, nick, bank, rad, an, schein, kab, id) {
    const O = this.O, C = this.cam, X = x - O.x, Z = z - O.z, dx = X - C.x, dy = y - C.y, dz = Z - C.z, d = Math.hypot(dx, dy, dz), T = LEISTUNG[typ], L = T ? T.L : 12, k = d > this.fern ? this.fern / d : 1; if (dy < d * -0.4 && d > 6000 || (k < 1 && dy < d * 0.004)) return;
    this._p.set(C.x + dx * k, C.y + dy * k, C.z + dz * k); this._K.center.copy(this._p); this._K.radius = L * 0.75 * k; const da = d < 120 || this._F.intersectsSphere(this._K); if (da) {
      const f = d / (L / 38), lod = f < this.lod0 ? 0 : f < this.lod1 ? 1 : 2, F = this._flotte(typ, lod); this._e.set(nick, Math.atan2(-hx, -hz), -bank); this._q.setFromEuler(this._e); this._s.setScalar(k); this._M.compose(this._p, this._q, this._s);
      if (F) { li.l = li.l || [0, 0, 0, 1]; li.l[0] = kab; li.l[1] = an; li.l[2] = schein; li.l[3] = rad; F.add(this._M, li); } this.zahl++;
      if (this.schatten && y - (o.grund ?? y) < 0.5 && d > 90 && d < 1500 && !this.sparsam && rad > 0.9 && T) { this._e.set(0, Math.atan2(-hx, -hz), 0); this._q.setFromEuler(this._e); const v = T.nase - T.L / 2; this._p.set(X + hx * v, y + 0.03, Z + hz * v); this.schatten.add(this._M.compose(this._p, this._q, this._v.set(L > 50 ? 5.6 : 3.6, 1, T.L * 0.9))); this._p.set(X + hx * 1, y + 0.03, Z + hz * 1); this.schatten.add(this._M.compose(this._p, this._q, this._v.set(T.sp * 0.8, 1, T.L * 0.14))); }
    }
    if (an > 0.5) this._leuchten(typ, T, C, dx, dy, dz, d, k, hx, hz, nick, bank, schein, id);
  }
  // Leuchtpunkte: Scheinwerfer (von vorn), Blitze, rotes Drehlicht, nachts Positionslichter
  _licht(x, y, z, r, g, b, a, gr) { const n = this.nl; if (n >= this.capL || a < 0.01) return; const A = this.lg.attributes; A.position.array[n * 3] = x; A.position.array[n * 3 + 1] = y; A.position.array[n * 3 + 2] = z; A.c.array[n * 4] = r; A.c.array[n * 4 + 1] = g; A.c.array[n * 4 + 2] = b; A.c.array[n * 4 + 3] = a; A.r.array[n] = gr; this.nl++; }
  _leuchten(typ, T, C, dx, dy, dz, d, k, hx, hz, nick, bank, schein, id) {
    if (d > 26000 || !T) return; const N = NACHT.value, X = C.x + dx * k, Y = C.y + dy * k, Z = C.z + dz * k, q = (v, s, h, r, g, b, a, gr) => { this._licht(X + (hx * v - hz * s) * k, Y + (h + v * nick + s * -Math.sin(bank)) * k, Z + (hz * v + hx * s) * k, r, g, b, a, gr * k); }, t = UHR.value, ph = id - Math.floor(id), f = (t * 0.86 + ph) % 1;
    const vorn = -(dx * hx + dz * hz) / (d || 1), str = schein > 0 ? Math.pow(Math.max(0, vorn), 5) * schein : 0; if (str > 0.02 && d > 25) { const s = (0.45 + 0.55 * N) * str, g = 5 + 0.0065 * d; for (const e of typ === 'c172' ? [0] : [-1, 1]) q(T.wb * 0.45 + 4, e * T.sp * 0.07, 2.5, 1, 0.95, 0.86, s, g * (typ === 'c172' ? 0.5 : 1)); }
    if (N > 0.05 || d > 400) { if (f < 0.05 || (f > 0.11 && f < 0.14)) for (const e of [-1, 1]) q(-T.sp * 0.1, e * T.sp / 2, T.L * 0.09, 1, 1, 1, 0.35 + 0.65 * N, 2.5 + 0.0045 * d); const w = Math.pow(Math.max(0, Math.sin(t * 6.1 + ph * 6.3)), 8); if (w > 0.1) q(0, 0, T.L * 0.15, 1, 0.12, 0.07, w * (0.15 + 0.8 * N), 2 + 0.003 * d); }
    if (N > 0.05) { q(-T.sp * 0.08, T.sp / 2, T.L * 0.09, 0.08, 1, 0.35, 0.7 * N, 1.4 + 0.0025 * d); q(-T.sp * 0.08, -T.sp / 2, T.L * 0.09, 1, 0.1, 0.06, 0.7 * N, 1.4 + 0.0025 * d); }
  }

  // ---- Standplätze der geladenen Kacheln belegen (wechselt alle paar Stunden); Plätze des Linienverkehrs bleiben frei
  _parken(t) {
    this.neu = false; const fest = [], L = this.plaetze = [], W = this.world; for (const H of this.hafen.values()) if (H.um) H.um.forEach((u, m) => { if (u) { const q = { typ: H.plan.um[m].typ, x: H.x + u.x, z: H.z + u.z, dx: u.dx, dz: u.dz, id: u.stand, fest: true }; q.R = risse(q); fest.push(q); } }); const ids = new Set(fest.map(q => q.id)), dicht = (q) => fest.some(o => Math.abs(o.x - q.x) < 110 && Math.abs(o.z - q.z) < 110 && abstand(o.R, q.R) < 4.2);
    for (const K of this.kacheln.values()) {
      if (K.state !== 'ready' || !K.air || !K.air.stand) continue; const S = K.air.stand, ll = W.toLonLat(K.ox + K.size / 2, K.oz + K.size / 2), geg = gegend(ll.lat, ll.lon), g = flughafenIn((K.ox - 60) / W.s, (K.oz - 60) / W.s, (K.ox + K.size + 60) / W.s, (K.oz + K.size + 60) / W.s).map(i => flughafen(i)), groß = Math.max(0, ...g.map(f => f.k)), mil = g.length > 0 && g.every(f => f.mil);
      for (let i = 0; i < S.length; i += 8) {
        const k = S[i + 5], id = S[i + 7]; if (ids.has(id) || mil) continue; const h = (n) => hash32(id, n, 31), ep = Math.floor(t / 9000 + h(1)), hp = hash32(id, ep, 7); if (hp > (k === 9 ? 0.42 : k < 2 ? 0.62 : 0.6)) continue; let kl = k, q = null;
        for (let v = 0; v < 3; v++) { const typ = musterFuer(kl, hash32(id, ep, 11 + v), groß, geg); q = { typ, x: K.ox + S[i], y: S[i + 2 - 1], z: K.oz + S[i + 2], dx: S[i + 3], dz: S[i + 4], id }; q.R = risse(q); if (!dicht(q)) break; q = null; if (kl > 2 && kl < 9) kl = 2; else break; } if (!q) continue;
        const P = LEISTUNG[q.typ]; q.li = { ...linie(q.typ, geg, hash32(id, ep, 17)), l: [0, 0, 0, 1] }; q.kab = hash32(id, ep, 19) < 0.45 ? 1 : 0.12; if (P) { q.mx = q.x - q.dx * P.wb; q.mz = q.z - q.dz * P.wb; } else { q.mx = q.x; q.mz = q.z; } q.wb = P ? P.wb : 0; q.nick = 0; q.my = q.y; q.genau = false; fest.push(q); L.push(q);
      }
    }
  }

  // ---- Reiseflugzeuge: je Feld von 40 km und Zeitfenster höchstens eins, in rund 10–11 km Höhe
  _hoch(t, env) {
    const F = 40000, T0 = 300, cx = this.O.x + this.cam.x, cz = this.O.z + this.cam.z, u = Math.floor(cx / F), w = Math.floor(cz / F), sl = Math.floor(t / T0); let n = 0; const P = this.sP.array, D = this.sD.array; if (!env || this.sparsam) { this.streifen.geometry.instanceCount = 0; return; }
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let e = 0; e < 2; e++) {
      const a = u + i, b = w + j, z = sl - e, h = (k) => hash32(a * 53 + k, b, z); if (h(1) > 0.42) continue; const v = 236 + 20 * h(2), ri = h(3) * 2 * PI, dx = Math.cos(ri), dz = Math.sin(ri), mit = (t - z * T0) - T0 * (0.5 + 0.5 * h(4)), px = (a + h(5)) * F + dx * v * mit, pz = (b + h(6)) * F + dz * v * mit, y = 9800 + 1500 * h(7), ex = px - cx, ez = pz - cz, d = Math.hypot(ex, ez); if (d > 42000 || n >= 8) continue;
      const lang = (4000 + 26000 * h(8) * h(9)) * (h(10) < 0.2 ? 0.1 : 1); P.set([ex + this.cam.x, y, ez + this.cam.z, 0], n * 4); D.set([dx, 0, dz, lang], n * 4); n++; if (d < 30000) { const typ = ['a320', 'b738', 'a350', 'b77w', 'a320', 'b748', 'a388'][Math.floor(h(11) * 7)], li = this.reise.get(a * 64 + b * 8 + z) || { ...linie(typ, gegend(...this.ort), h(12)), l: [0, 0, 0, 0] }; if (this.reise.size > 60) this.reise.clear(); this.reise.set(a * 64 + b * 8 + z, li); this._o.grund = 0; this.zeigen(typ, li, this._o, px, y, pz, dx, dz, 0.03, 0, 0, 1, 0, 1, z + h(13)); }
    }
    this.sP.needsUpdate = this.sD.needsUpdate = true; this.streifen.geometry.instanceCount = n; const U = this.streifMat.uniforms, f = env.fogInfo; U.uR.value = this.fern; if (f) { U.uFarbe.value.setRGB(f.ambient.r * 0.9 + f.sunCol.r * 0.075, f.ambient.g * 0.9 + f.sunCol.g * 0.075, f.ambient.b * 0.9 + f.sunCol.b * 0.075); U.uStark.value = klemm(1 - 1.5 * f.overcast, 0, 1) * klemm(f.vis / 18, 0, 1); } if (env.sunDir) U.uSonne.value.copy(env.sunDir);
  }

  // Je Bild. pl: eigenes Auto, O: Ursprung der Darstellung, N: Nacht 0 … 1
  update(dt, pl, O, N, camera, env, hoehe = 800) {
    if (this.gen !== this.world.generation) this.clear(); if (!this.enabled) return; const t = this.uhr(); UHR.value = t % 3600; NACHT.value = N; this.O = O; this.cam = camera.position; this.cx = O.x + this.cam.x; this.cz = O.z + this.cam.z; this.baut = 1; this.zahl = 0; this.nl = 0; this.nahe.length = 0; const ll = this.world.toLonLat(this.cx, this.cz); this.ort = [ll.lat, ll.lon];
    this.px.value = hoehe * camera.projectionMatrix.elements[5]; this.fern = Math.max(700, Math.min(9000, (env ? env.viewDist : 3000) * 0.56)); this.lod0 = this.sparsam ? 45 : 130; this.lod1 = this.sparsam ? 220 : 560; this._F.setFromProjectionMatrix(this._M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    this.sucheT -= dt; if (this.sucheT <= 0) { this.sucheT = 1.2; this._suche(pl.x, pl.z); } for (const f of this.form.values()) for (const L of f.L) if (L) L.start(); if (this.schatten) this.schatten.n = 0;
    const o = this._o; let laut = 0; const da = (li, id) => {
      this.zeigen(o.typ, li, o, o.x, o.y, o.z, o.hx, o.hz, o.nick, o.bank, o.rad, o.an, o.schein, o.kab, id); const e = Math.hypot(o.x - pl.x, o.y - (pl.y || 0), o.z - pl.z); if (e < 90 && !(o.y - (pl.y || 0) > 9)) this.nahe.push({ typ: o.typ, x: o.x, y: o.y, z: o.z, hx: o.hx, hz: o.hz, v: o.v });
      const P = LEISTUNG[o.typ]; if (o.an) { const vorn = ((pl.x - o.x) * o.hx + (pl.z - o.z) * o.hz) / (e || 1), k = (o.typ === 'c172' ? 0.12 : P.L > 50 ? 1.35 : 1) * (o.luft ? (o.rad < 0.5 || !o.anflug ? 1 : 0.55) : o.v > 20 ? 1 : 0.12) * (1.25 - 0.45 * vorn) * 130 / (130 + e); if (k * k > laut) laut = k * k; }
    };
    for (const H of this.hafen.values()) {
      if (!H.r) continue; const { plan } = H; o.grund = 0;
      if (plan.art === 'linie' && H.um !== null) {
        const n0 = Math.floor((t - plan.phase) / plan.takt); for (let m = 0; m < plan.M; m++) { const n = n0 - ((n0 - m) % plan.M + plan.M) % plan.M; for (const q of [n, n + plan.M]) { o.anflug = t < plan.phase + q * plan.takt; o.steht = false; if (!this._flug(H, m, q, t, o)) continue; const S = H.li || (H.li = new Map()); let li = S.get(q); if (!li) { if (S.size > 60) S.clear(); S.set(q, li = { ...(o.typ === 'beluga' ? LINIEN[15] : linie(o.typ, H.geg, hash32(H.id, q, 41))), l: [0, 0, 0, 1] }); } o.grund = o.luft ? -99 : o.y; da(li, hash32(H.id, q, 3)); } }
      } else {   // Platzrunden
        const w = plan.an, typ = plan.art === 'linie' ? 'a320' : 'c172'; if (!H.runde) H.runde = platzrunde(H.A, typ, hash32(H.id, 77) < 0.7); const R = H.runde, n = plan.art === 'linie' ? 2 : plan.n;
        for (let i = 0; i < n; i++) {
          const u = (((t + plan.phase + i * R.n * ZEIT / n) / ZEIT) % R.n + R.n) % R.n, a = Math.floor(u), b = (a + 1) % R.n, f = u - a, T = R.T, m = (k) => T[a * 7 + k] + (T[b * 7 + k] - T[a * 7 + k]) * f; o.typ = typ; o.x = H.x + m(0); o.z = H.z + m(1); o.hx = m(3); o.hz = m(4); const l = Math.hypot(o.hx, o.hz) || 1; o.hx /= l; o.hz /= l; const h = m(2); o.nick = m(5); o.bank = m(6); o.v = Math.hypot(T[b * 7] - T[a * 7], T[b * 7 + 1] - T[a * 7 + 1]) / ZEIT; if (o.v > 200) o.v = 0; o.rad = 1; o.an = 1; o.kab = 1; o.schein = 1; o.luft = h > 0.05; o.anflug = a > R.n * 0.7;
          const y0 = this._bahn(H, w, H.A, (o.x - H.x - H.A.x) * H.A.ux + (o.z - H.z - H.A.z) * H.A.uz); o.y = y0 + h; if (h < 40 && this._weit(o.x, o.z) < 2500) { const g = this._boden(o.x, o.z, y0); o.y = Math.max(o.y + (g - y0) * (1 - glatt(0, 40, h)), g); } o.grund = o.luft ? -99 : o.y; const S = H.li || (H.li = new Map()); let li = S.get(i); if (!li) S.set(i, li = { ...linie(typ, H.geg, hash32(H.id, i, 43)), l: [0, 0, 0, 1] }); da(li, hash32(H.id, i, 3));
        }
      }
    }
    // Geparkte Flugzeuge
    this.warteT += dt; if (this.neu && (this.warteT > 7 || ![...this.hafen.values()].some(H => H.plan.art === 'linie' && H.d < 6000 && H.um === undefined && H.versuch < 3))) { this.warteT = 0; this._parken(t); } const max = this.sparsam ? 1300 : 6000;
    for (const q of this.plaetze) {
      const d = Math.max(Math.abs(q.mx - this.cx), Math.abs(q.mz - this.cz)); if (d > max) continue; if (!q.genau && d < 700) { q.genau = true; q.my = this._boden(q.mx, q.mz, q.y); if (q.wb) q.nick = klemm((this._boden(q.x, q.z, q.y) - q.my) / q.wb, -0.05, 0.05); } o.grund = q.my; this.zeigen(q.typ, q.li, o, q.mx, q.my, q.mz, q.dx, q.dz, q.nick, 0, 1, 0, 0, q.kab, q.id * 0.37);
      if (Math.abs(q.mx - pl.x) < 90 && Math.abs(q.mz - pl.z) < 90) this.nahe.push({ typ: q.typ, x: q.mx, y: q.my, z: q.mz, hx: q.dx, hz: q.dz, v: 0 });
    }
    this._hoch(t, env); for (const f of this.form.values()) for (const L of f.L) if (L) L.ende(); if (this.schatten) this.schatten.flush(); this.laut += (Math.min(1, Math.sqrt(laut)) - this.laut) * Math.min(1, dt * 3);
    const g = this.lg, n = this.nl; g.setDrawRange(0, n); if (n) for (const [k, s] of [['position', 3], ['c', 4], ['r', 1]]) { const a = g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * s); a.needsUpdate = true; } this._stoss(pl);
  }

  // ---- Zusammenstoß mit dem eigenen Fahrzeug: Fahrwerk, Triebwerke, Rumpf und Flügel, soweit sie tiefer hängen als das Fahrzeug hoch ist
  _stoss(pl) {
    const C = this.collisions; C.length = 0; if (!this.nahe.length) return; const y = pl.y || 0;
    for (const f of this.nahe) { let best = null; if (Math.abs(f.y - y) > 9) continue;
      for (const B of boxes(pl)) for (const u of spine(B.len, B.w)) { const x = B.x + B.hx * u - f.x, z = B.z + B.hz * u - f.z, a = -(x * f.hx + z * f.hz), q = -x * f.hz + z * f.hx, r = B.w / 2;
        for (const [mx, mz, hw, hl, y0] of koerper(f.typ)) { if (f.y + y0 > y + (B.h || pl.h || 1.4)) continue; const ex = q - mx, ez = a - mz, cx = klemm(ex, -hw, hw), cz = klemm(ez, -hl, hl), dx = ex - cx, dz = ez - cz, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue; let nx, nz, pen;
          if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; pen = r - d; } else { const px = hw - Math.abs(ex), pz = hl - Math.abs(ez); if (px < pz) { nx = Math.sign(ex) || 1; nz = 0; pen = px + r; } else { nx = 0; nz = Math.sign(ez) || 1; pen = pz + r; } }
          if (!best || pen > best.pen) best = { pen, nx: nx * -f.hz - nz * f.hx, nz: nx * f.hx - nz * f.hz, v: { type: { mass: f.typ === 'c172' ? 900 : f.typ === 'h145' ? 3000 : 60000, name: 'flugzeug' }, v: f.v || 0, hx: f.hx, hz: f.hz } }; } }
      if (best) C.push(best); }
  }
}
