// Schiffsverkehr in Originalgröße: Seeschiffe, Binnenschiffe und Fähren auf den Wasserstraßen der Welt (world/seewege.js), Schiffe am Kai, Containerbrücken
// und Containerlager. Wer wann wo fährt, folgt allein aus der Uhrzeit (fahrplan.js): Online sehen alle dasselbe. Nur das Ausweichen rechnet jeder für sich.
import * as THREE from 'three';
import { hash32 } from '../shared/geo.js';
import { quadHeight } from '../shared/grid.js';
import { spine, boxes } from '../shared/umriss.js';
import { seekarteLaden, seekarteDa, wegeIn, weg, kaisIn, felderIn, haefenIn, terminal } from '../world/seewege.js';
import { GLOW } from '../env/glow.js';
import { lack, Flotte, UHR, NACHT } from '../air/lack.js';
import { LICHT_VS, PUNKT_FS } from '../air/air.js';
import { KOPF, FARBE } from './anstrich.js';
import { MUSTER, bauSchiff } from './werft.js';
import { DOPPEL, fahrplan, anstrich, boxschiff, frachter, lastkahn, kreuzfahrer } from './fahrplan.js';

const PI = Math.PI, DS = 50, klemm = (v, a, b) => v < a ? a : v > b ? b : v, glatt = (a, b, v) => { v = klemm((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, drehe = (a) => a - 2 * PI * Math.round(a / (2 * PI)), NIX = { a: 0, b: 0, fein: false };
const KRANFARBEN = ['#1d4f9e', '#c8281e', '#e9eaea', '#2c6fb7', '#d8a11d', '#3d7d57'].map(rgb), GRAU = rgb('#c9ccce');
const klein = (L) => L < 60;

// Kielwasser: ein Streifen dicht über dem Wasser. Gerechnet wird in Metern ab Bug; das Rauschen hängt an der Welt, der Schaum bleibt also liegen
const KIEL_VS = /* glsl */`attribute vec4 iP; attribute vec4 iH; attribute vec4 iV; uniform vec2 uOrt; varying vec2 vK; varying vec2 vO; flat varying vec4 vH; flat varying vec4 vV;
  void main() { float L = iH.z, B = iH.w, v = iV.x, l = mix(-0.06 * L - 4.0, L * 1.06 + 4.0 + v * 26.0, position.y), w = B * 0.5 + 5.0 + v * 1.1 + max(l, 0.0) * 0.26 * smoothstep(0.4, 3.0, v), x = position.x * w; vec2 h = iH.xy, p = iP.xz + h * (L * 0.5 - l) + vec2(-h.y, h.x) * x;
    vec4 m = viewMatrix * vec4(p.x, iP.y, p.y, 1.0); m = viewMatrix * vec4(p.x, iP.y + 0.05 + length(m.xyz) * 0.0008, p.y, 1.0); gl_Position = projectionMatrix * m; vK = vec2(l, x); vO = p + uOrt; vH = iH; vV = iV; }`;
const KIEL_FS = /* glsl */`uniform vec3 uFarbe; uniform vec3 uTief; uniform float uT; varying vec2 vK; varying vec2 vO; flat varying vec4 vH; flat varying vec4 vV;
  float h(vec2 p) { p = mod(p, 512.0); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + 1.0), f.x), f.y); }
  void main() {
    float L = vH.z, B = vH.w, v = vV.x, l = vK.x, x = abs(vK.y), da = step(-1.0, l) * step(l, L + 1.0), hb = B * 0.5 * (1.0 - pow(1.0 - clamp(l / (0.27 * L), 0.0, 1.0), 2.2)) * (0.72 + 0.28 * clamp((L - l) / (0.2 * L), 0.0, 1.0)), a = x - hb;
    if (da > 0.5 && a < -0.4) discard; a = max(a, 0.0); float w = max(fwidth(vK.x), fwidth(vK.y)), grob = n(vO * 0.21), fein = mix(n(vO * 0.9 + uT * 0.05) * 0.6 + n(vO * 2.3) * 0.4, 0.5, smoothstep(0.4, 2.0, w)), f = 0.0, z = v / 7.0;
    float dunkel = 0.46 * exp(-a / (1.5 + vV.z * 0.22)) * smoothstep(-3.0 - B * 0.2, 1.0, l) * smoothstep(L + 5.0 + B * 0.3, L, l);
    if (v > 0.25) {
      f += exp(-a / (0.35 + 0.22 * v)) * smoothstep(-1.0, 0.012 * L + 1.0, l) * (1.0 - smoothstep(0.06 * L + v, 0.3 * L + v * 5.0, l)) * min(1.0, z * z * 1.5) * (0.45 + 0.9 * fein);   // Bugwelle
      f += exp(-a / 0.55) * da * min(0.5, z * 0.45) * smoothstep(0.35, 0.75, grob * 0.6 + fein * 0.5);
      float arm = (x - B * 0.5 - 0.8 - max(l, 0.0) * 0.2) / (0.7 + max(l, 0.0) * 0.028); f += exp(-arm * arm) * step(0.0, l) * exp(-l / (12.0 + v * 17.0)) * min(0.75, z * 0.8) * smoothstep(0.3, 0.72, grob * 0.55 + fein * 0.55);
      float s = l - L * 0.985; if (s > 0.0) { float b = B * 0.36 * (1.0 + s / (v * 24.0 + B)), in1 = 1.0 - smoothstep(b * 0.62, b * 1.12, x), zeit = s / (v * 9.0 + 3.0); f += in1 * exp(-zeit) * min(1.0, 0.35 + z * 0.75) * smoothstep(0.15 + zeit * 0.22, 0.75 + zeit * 0.12, grob * 0.5 + fein * 0.55); dunkel = max(dunkel, 0.14 * in1 * exp(-zeit * 0.4)); }
    }
    f = clamp(f, 0.0, 0.92); float al = 1.0 - (1.0 - f) * (1.0 - dunkel); al *= vV.y * (1.0 - smoothstep(0.86, 1.0, x / (B * 0.5 + 5.0 + v * 1.1 + max(l, 0.0) * 0.26 * smoothstep(0.4, 3.0, v)))); if (al < 0.004) discard;
    gl_FragColor = vec4(mix(uTief, uFarbe, f / max(f + dunkel * (1.0 - f), 1e-3)), al);
#include <colorspace_fragment>
  }`;

export class Schiffe {
  constructor(scene, world) {
    this.world = world; this.enabled = true; this.sparsam = false; this.group = new THREE.Group(); this.group.name = 'schiffe'; scene.add(this.group); this.mat = null; this.form = new Map(); this.wege = new Map(); this.kais = new Map(); this.collisions = []; this.nahe = []; this.fahrend = []; this.fest = []; this.zonen = []; this.festNr = 0;
    this.gen = -1; this.sucheT = 0; this.baut = 0; this.rechnet = 0; this.versatz = 0; this.laut = 0; this.toene = []; this.zahl = 0; this.weite = 3000; this.uhr = () => Date.now() / 1000 + this.versatz;
    this.capL = 700; const g = this.lg = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['c', 4], ['r', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(this.capL * s), s).setUsage(THREE.DynamicDrawUsage)); g.setDrawRange(0, 0); this.px = { value: 1000 };
    this.lichter = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uGlowBoost: GLOW, uPx: this.px, uN: NACHT }, vertexShader: LICHT_VS, fragmentShader: PUNKT_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.lichter.frustumCulled = false; this.lichter.renderOrder = 6; this.group.add(this.lichter);
    this.capK = 96; const k = new THREE.InstancedBufferGeometry(), P = [], I = [], N = 10; for (let i = 0; i <= N; i++) for (const x of [-1, 0, 1]) P.push(x, i / N, 0); for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const q = i * 3 + j; I.push(q, q + 1, q + 4, q, q + 4, q + 3); } k.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); k.setIndex(I); this.kA = ['iP', 'iH', 'iV'].map(n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.capK * 4), 4).setUsage(THREE.DynamicDrawUsage); k.setAttribute(n, a); return a; }); k.instanceCount = 0;
    this.kielMat = new THREE.ShaderMaterial({ uniforms: { uOrt: { value: new THREE.Vector2() }, uFarbe: { value: new THREE.Color(1, 1, 1) }, uTief: { value: new THREE.Color(0.01, 0.015, 0.016) }, uT: UHR }, vertexShader: KIEL_VS, fragmentShader: KIEL_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); this.kiel = new THREE.Mesh(k, this.kielMat); this.kiel.frustumCulled = false; this.kiel.renderOrder = -4; this.group.add(this.kiel);
    this._M = new THREE.Matrix4(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._q = new THREE.Quaternion(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1); this._F = new THREE.Frustum(); this._K = new THREE.Sphere(); this._o = {}; this._a = [0, 0]; this._b = [0, 0]; this._c = [0, 0]; this._sg = [];
  }

  clear() { this.wege.clear(); this.kais.clear(); this.collisions.length = this.nahe.length = this.fahrend.length = this.fest.length = 0; this.festNr++; this.sucheT = 0; this.gen = this.world.generation; }
  setEnabled(v) { this.enabled = v; if (v) return; this.collisions.length = this.nahe.length = 0; this.laut = 0; for (const f of this.form.values()) for (const L of f.L) if (L) { L.start(); L.ende(); } this.lg.setDrawRange(0, 0); this.kiel.geometry.instanceCount = 0; }

  // ---- Umgebung absuchen: Wege in Sichtweite mit ihren Schiffen, Kais, Containerlager und Häfen
  _suche(x, z, t) {
    if (!seekarteDa()) { seekarteLaden(); return; } const W = this.world, s = W.s, r = this.weite + 500, x0 = x - r, z0 = z - r, x1 = x + r, z1 = z + r, da = new Set(wegeIn(x0 / s, z0 / s, x1 / s, z1 / s));
    for (const id of this.wege.keys()) if (!da.has(id)) this.wege.delete(id);
    for (const id of da) {
      let G = this.wege.get(id); if (!G) { const w = weg(id), F = fahrplan(w), P = new Float64Array(w.p.length); for (let i = 0; i < P.length; i++) P[i] = w.p[i] * s; this.wege.set(id, G = { id, w, F, P, C: F.cum, L: F.L, st: new Map(), S: new Map(), iv: [], ab: [null, null], halte: F.S || [0, F.L] }); }
      // Teile des Weges im Umkreis, als Strecke ab Anfang
      const { P, C } = G, iv = G.iv = []; for (let i = 0; i + 1 < C.length; i++) {
        const ax = P[i * 2], az = P[i * 2 + 1], dx = P[i * 2 + 2] - ax, dz = P[i * 2 + 3] - az; let t0 = 0, t1 = 1; for (const [d, a, b] of [[dx, x0 - ax, x1 - ax], [dz, z0 - az, z1 - az]]) { if (Math.abs(d) < 1e-6) { if (a > 0 || b < 0) t1 = -1; continue; } const u = a / d, v = b / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
        if (t1 <= t0) continue; const l = C[i + 1] - C[i], a = C[i] + l * t0, b = C[i] + l * t1, q = iv[iv.length - 1]; if (q && a - q[1] < 30) q[1] = b; else iv.push([a, b]);
      }
      const o = this._o; for (let k = 0; k < G.F.n; k++) { let q = G.S.get(k); o.typ = q ? q.typ : G.F.typ(k); const M = MUSTER[o.typ], ok = G.F.lage(k, t - (q ? q.verzug : 0), o) && iv.some(([a, b]) => o.s > a - M.L && o.s < b + M.L); if (!ok) { G.S.delete(k); continue; } if (!q) G.S.set(k, this._schiff(G, k, o.typ, M)); }
    }
    // Anleger der Fähren: Seeschiffe und Frachter halten Abstand
    const Z = []; for (const G of this.wege.values()) if (G.F.faehre) for (const h of G.halte) { const p = this._ort(G, h, this._a); if (p[0] > x0 && p[0] < x1 && p[1] > z0 && p[1] < z1) Z.push([p[0], p[1], MUSTER[G.F.faehre].L * 0.75 + 8]); } if (Z.length !== this.zonen.length) this.festNr++; this.zonen = Z;
    // Kais: berechnet wird erst, wenn die Kacheln mit der genauen Uferlinie da sind
    const E = [x0 / s, z0 / s, x1 / s, z1 / s], neu = new Set(), will = (k, f) => { neu.add(k); if (!this.kais.has(k)) this.kais.set(k, { k, bau: f, fertig: false, n: 0 }); };
    for (const K of kaisIn(...E)) will('k' + K.id, () => this._kai('k' + K.id, K.id, K.art, K.c, K.a[0] * s, K.a[1] * s, K.b[0] * s, K.b[1] * s, K.kr, t)); for (const h of haefenIn(...E)) will('h' + h.id, () => this._hafen(h, t)); if (!this.sparsam) { for (const f of felderIn(...E)) will('f' + f.id, () => this._feld(f)); for (const K of kaisIn(...E)) if (terminal(K)) { const [a, b, c, d] = [K.a[0] * s, K.a[1] * s, K.b[0] * s, K.b[1] * s]; if ((c - a) ** 2 + (d - b) ** 2 > 22500) will('l' + K.id, this.kais.has('l' + K.id) ? null : this._lager('l' + K.id, K.id, K.c, a, b, c, d)); } }
    for (const [k, K] of this.kais) if (!neu.has(k) && !(K.eltern && this.kais.has(K.eltern))) { if (K.fertig && Math.hypot(K.x - x, K.z - z) < r + 1500) continue; this.kais.delete(k); if (K.fest) { this.fest = this.fest.filter(q => q.k !== k); this.festNr++; } }
  }
  _schiff(G, k, typ, M) {
    const h = (a) => hash32(G.id * 13 + a, k, 577), an = G.F.faehre ? hash32(Math.round(G.w.p[0] / 60000), Math.round(G.w.p[1] / 60000), 31) : h(1), li = anstrich(typ, an, G.F.faehre ? hash32(G.id, 5, 31) : h(2), rgb); li.l = [1, 0, 0, 1];
    return { G, k, typ, M, li, L: M.L, B: M.B, H: M.H || 0, nr: hash32(G.id, k, 5), ph: h(3) * 6.28, neu: 8, off: 0, soll: 0, aus: 0, gier: 0, kurs: 0, y: null, sicht: 0, ziel: 0, verzug: 0, brems: 0, halt: false, uhr: h(4) * 0.35, kreis: null, x: 0, z: 0, hx: 0, hz: -1, v: 0, vs: 0, schlepp: G.w.art === 0 && M.L > 280 && !G.w.ein };
  }

  // Punkt des Weges G, s Meter ab Anfang (über die Enden hinaus geradeaus weiter, Rundkurse laufen herum)
  _ort(G, s, o) { const { P, C } = G; if (G.w.zu) s = ((s % G.L) + G.L) % G.L; let a = 0, b = C.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (C[m] <= s) a = m; else b = m; } const u = (s - C[a]) / (C[b] - C[a] || 1); o[0] = P[a * 2] + (P[b * 2] - P[a * 2]) * u; o[1] = P[a * 2 + 1] + (P[b * 2 + 1] - P[a * 2 + 1]) * u; return o; }
  // Freies Wasser: Spiegel, NaN an Land oder an einem festgemachten Schiff, undefined ohne Kachel
  _frei(x, z, faehre = false) { const h = this.world.pegelAt(x, z); if (!(h === h)) return h; if (!faehre) for (const [a, b, r] of this.zonen) if (Math.abs(x - a) < r && Math.abs(z - b) < r) return NaN; for (const f of this.fest) { const dx = x - f.x, dz = z - f.z; if (Math.abs(dx * f.hx + dz * f.hz) < f.l && Math.abs(dx * -f.hz + dz * f.hx) < f.b) return NaN; } return h; }
  // Breite des Fahrwassers an Stelle i · DS: freies Wasser von a bis b Meter rechts der Linie
  _breite(G, i) {
    let q = G.st.get(i); const s = klemm(i * DS, 0, G.L), p = this._ort(G, s, this._a), x = p[0], z = p[1], t = this.world.tileAt(x, z); if (!t) return q || null; const fein = !!t.chart; if (q && (q.fein || !fein) && q.nr === this.festNr) return q; if (this.rechnet <= 0) return q || null; this.rechnet--;
    const e = this._ort(G, s - 22, this._b), ex = e[0], ez = e[1], f = this._ort(G, s + 22, this._c); let rx = -(f[1] - ez), rz = f[0] - ex; const l = Math.hypot(rx, rz) || 1; rx /= l; rz /= l; const st = fein ? 7 : 26, nass = (d) => { const v = this._frei(x + rx * d, z + rz * d, !!G.F.faehre); return v === v; }; let m = 0; if (!nass(0)) { m = NaN; for (let d = st; d < 180; d += st) { if (nass(d)) { m = d; break; } if (nass(-d)) { m = -d; break; } } }
    const kante = (r) => { let d = 0; while (d < 330 && nass(m + (d + st) * r)) d += st; if (fein && d < 330) for (let h = st / 2; h > 1; h /= 2) if (nass(m + (d + h) * r)) d += h; return m + d * r; }; q = m === m ? { a: kante(-1), b: kante(1), fein, nr: this.festNr } : { ...NIX, fein, nr: this.festNr }; G.st.set(i, q); return q;
  }
  // Liegt über dem Wasser an dieser Stelle eine Brücke, die tiefer ist als hoch Meter?
  _bruecke(x, z, y, hoch) {
    const W = this.world; for (const { e, i, J } of W._segsNear(x, z, this._sg)) { if (J || e.brunnel !== 'bridge') continue; const p = e.pts, ax = p[i * 3], az = p[i * 3 + 2], dx = p[i * 3 + 3] - ax, dz = p[i * 3 + 5] - az, l2 = dx * dx + dz * dz || 1, u = klemm(((x - ax) * dx + (z - az) * dz) / l2, 0, 1); if (Math.hypot(ax + dx * u - x, az + dz * u - z) > e.width / 2 + 3) continue; const h = p[i * 3 + 1] + (p[i * 3 + 4] - p[i * 3 + 1]) * u - 1.5 - y; if (h > 0.5 && h < hoch) return true; }
    const t = W.tileAt(x, z), F = t && t.stege; if (F) for (let i = 0, lx = x - t.ox, lz = z - t.oz; i < F.length; i += 4) { const h = F[i + 2] - y; if (h > 0.5 && h < hoch && Math.abs(F[i] - lx) < 9 && Math.abs(F[i + 1] - lz) < 9 && Math.hypot(F[i] - lx, F[i + 1] - lz) < F[i + 3] + 5) return true; }
    if (!t || !t.banks) return false; const h = quadHeight(t.bankIdx, t.banks, x - t.ox, z - t.oz, y + hoch); return h !== null && h - 1.5 - y > 0.5 && h - 1.5 - y < hoch;
  }

  // Anfang und Ende einer Fährlinie: so weit reicht sie vom Wasser aus an Land
  _anleger(G, e) {
    if (G.ab[e] !== null) return G.ab[e]; const p = (d) => this._ort(G, e ? G.L - d : d, this._a), a = p(0), t = this.world.tileAt(a[0], a[1]); if (!t || !t.chart) return 2; const typ = G.F.faehre, M = MUSTER[typ], lim = Math.min(170, G.L * 0.3); let d = 0;
    for (; d < lim; d += 1.5) { const q = p(d), v = this.world.waterAt(q[0], q[1], this._w || (this._w = {})); if (v && v.dist > (DOPPEL.has(typ) || M.L > 200 ? 0.4 : 1.2)) break; } return G.ab[e] = d >= lim ? 2 : DOPPEL.has(typ) || M.L > 200 ? d - 0.5 : d + 1;
  }

  // Mehrmals je Sekunde: Spur im Fahrwasser, Tiefe, Brücken, Ausweichen
  _pruefen(q, o) {
    const { G, L, B, M } = q, art = G.w.art, letzte = Math.ceil(G.L / DS); let A = -1e9, Z = 1e9, kennt = false; for (let i = Math.max(0, Math.floor((o.s - L * 0.5) / DS)); i <= Math.min(letzte, Math.ceil((o.s + L * 0.5) / DS)); i++) { const r = this._breite(G, i); if (!r) continue; kennt = true; A = Math.max(A, r.a); Z = Math.min(Z, r.b); }
    const m = L > 150 ? 8 : L > 60 ? 4 : 2, eng = kennt && Z - A < B + 2, breit = o.dir > 0 ? Z : -A; let soll = G.w.ein ? 0 : o.dir * (art === 0 ? klemm(kennt ? breit * 0.3 : 60, B * 0.6 + 8, 120) : art === 1 ? klemm(kennt ? breit * 0.36 : 25, B * 0.6 + 2, 45) : B * 0.75 + 4), an = 1;
    // Zum Wenden an den Rand des Fahrwassers, damit die anderen vorbeikommen
    const wende = o.dir * klemm(breit - L * 0.58, 0, 170);
    if (art === 2) { let d = Infinity; for (const h of G.halte) d = Math.min(d, Math.abs(h - o.s)); an = glatt(L * 0.8, L * 2.4 + 20, d); soll *= an; } else if (kennt && (o.ph || G.L - o.s < L * 2 + 300 || o.s < L * 2 + 300)) soll = (o.dir > 0) === (o.s > G.L / 2) || o.ph ? wende : soll; soll += q.aus * an;
    if (kennt && an > 0.5) soll = Z - A < B + 2 * m ? (A + Z) / 2 : klemm(soll, A + B / 2 + m, Z - B / 2 - m); q.soll = soll; if (q.neu > 0) q.off = soll;
    // Steht das ganze Schiff im Wasser, und passt es unter die Brücken?
    const W = this.world, x = q.x, z = q.z, y = q.y ?? 0; let ok = !(eng && an > 0.5); q.weil = ok ? '' : 'eng'; const tip = o.ph || art === 2 && an < 0.9 ? 0.2 : 0.47; for (const u of klein(L) ? [tip, 0, -0.4] : [tip, 0.25, 0, -0.25, -0.45]) { const h = W.pegelAt(x + q.hx * L * u, z + q.hz * L * u); if (h === undefined || (h !== h && !(art === 2 && an < 0.9))) { ok = false; q.weil = h === undefined ? 'fern' : 'Land'; break; } }
    const hoch = this._hoehe(q) * 0.66; if (ok && L > 25 && !(art === 2 && an < 0.9)) for (const u of [0.5, 0.25, 0, -0.25, -0.5]) if (this._bruecke(x + q.hx * (L * u + (u > 0.4 ? 12 : 0)), z + q.hz * (L * u + (u > 0.4 ? 12 : 0)), y, hoch * (u > 0.2 && M.gruppe !== 'kreuzfahrt' ? 0.75 : 1))) { ok = false; q.weil = 'Brücke'; break; }
    // Ausweichen: Das kleinere Schiff macht Platz – seitlich, wenn beide in einer Richtung liegen, sonst wartet es
    this._vorschau(q); let aus = 0, halt = false; const wd = DOPPEL.has(q.typ) ? 1 : o.dir; for (const r of this.fahrend) {
      if (r === q || r.L < L || (r.L === L && r.nr <= q.nr)) continue; const dx = x - r.x, dz = z - r.z, R = r.L + L + 700; if (dx * dx + dz * dz > R * R) continue; const gl = q.hx * r.hx + q.hz * r.hz, gx = Math.sqrt(Math.max(0, 1 - gl * gl)), el = (Math.abs(gl) * L + gx * B) / 2, eq = (gx * L + Math.abs(gl) * B) / 2, la = dx * r.hx + dz * r.hz, qu = dx * -r.hz + dz * r.hx, bb = (r.B + B) / 2;
      if (Math.abs(gl) > 0.82 && !(G.F.faehre && (r.v < 0.4 || an < 0.7))) { if (Math.abs(la) > (r.L + L) / 2 + (gl > 0 ? 170 : 90)) continue; const s = gl * wd > 0 ? 1 : -1, qz = qu * s + q.soll - q.off; if (Math.abs(qz) < bb + 13) { const rechts = qz >= 0 ? 1 : -1, frei = rechts > 0 ? Z - q.soll : q.soll - A, w = frei > bb + B ? rechts : -rechts; aus = w * (bb + 13) - qz; } if (Math.abs(la) < (r.L + L) / 2 && Math.abs(qu) < bb + 0.5) { ok = false; q.weil = 'Schiff'; } }
      else if (Math.abs(la) < r.L / 2 + el && Math.abs(qu) < r.B / 2 + eq) { ok = false; q.weil = 'Schiff quer'; }
      else if (r.vor && q.vor) { let geht = false, steht = false; for (let a = 0; a < 24; a += 4) { if (this._nah(q.vor[a], q.vor[a + 1], q.vor[a + 2], q.vor[a + 3], q, r, a)) geht = true; if (this._nah(x, z, q.hx, q.hz, q, r, a)) steht = true; } if (geht && !steht) halt = true; }
    }
    q.aus += (klemm(aus + (aus ? q.aus : 0), -90, 90) - q.aus) * 0.5; q.halt = halt && q.verzug < 200; q.ziel = ok ? 1 : 0; q.eng = eng;
    if (o.ph === 3 && q.kreis === null) { q.kreis = true; if (art < 2) for (let i = 0; i < 14; i++) { const w = i / 14 * 2 * PI, h = this._frei(x + Math.cos(w) * L * 0.54, z + Math.sin(w) * L * 0.54); if (!(h === h)) { q.kreis = false; break; } } } else if (o.ph !== 3) q.kreis = null; return kennt;
  }
  // Wo ist das Schiff in 10, 20 … 60 Sekunden? [x, z, Bugrichtung]; kommt es dabei dem Schiff r zu nah?
  _vorschau(q) {
    const { G } = q, V = q.vor || (q.vor = new Float64Array(24)), o = this._v || (this._v = {}), t = this.uhr() - q.verzug; o.typ = q.typ; const w = klein(q.L) ? Math.max(8, q.L * 0.35) : q.L * 0.35, ab = G.ab;
    for (let i = 0; i < 6; i++) { G.F.lage(q.k, t + 10 * (i + 1), o, ab[0] ?? 2, ab[1] ?? 2); const a = this._ort(G, o.s - w, this._a), ax = a[0], az = a[1], b = this._ort(G, o.s + w, this._b); let ex = b[0] - ax, ez = b[1] - az; const l = Math.hypot(ex, ez) || 1; ex /= l; ez /= l; const d = DOPPEL.has(q.typ) ? 1 : o.dir; V[i * 4] = (ax + b[0]) / 2 - ez * q.off; V[i * 4 + 1] = (az + b[1]) / 2 + ex * q.off; V[i * 4 + 2] = ex * d; V[i * 4 + 3] = ez * d; }
  }
  _nah(x, z, hx, hz, q, r, a) { const V = r.vor, dx = x - V[a], dz = z - V[a + 1], ux = V[a + 2], uz = V[a + 3], gl = Math.abs(hx * ux + hz * uz), gx = Math.sqrt(Math.max(0, 1 - gl * gl)); return Math.abs(dx * ux + dz * uz) < (r.L + gl * q.L + gx * q.B) / 2 + 20 && Math.abs(-dx * uz + dz * ux) < ((r.dreht ? r.L : r.B) + gx * q.L + gl * q.B) / 2 + 10; }
  // Höhe über Wasser: aus dem gebauten Modell, sonst geschätzt
  _hoehe(q) { const f = this.form.get(q.typ); return f && f.hoch ? f.hoch : q.H || (/binnen|fluss|hafen/.test(MUSTER[q.typ].gruppe) ? 5 + q.L * 0.04 : Math.min(60, 5 + q.L * 0.15)); }

  // ---- Kais: Wasserseite suchen, Liegeplätze belegen, Kräne aufstellen
  _kai(k, id, art, c, ax, az, bx, bz, kr, t) {
    const W = this.world, l = Math.hypot(bx - ax, bz - az); if (l < 24) return { fertig: true, x: ax, z: az, D: [] }; const ux = (bx - ax) / l, uz = (bz - az) / l, m = Math.max(4, Math.ceil(l / 12)), gr = art === 5 ? 96 : 66; for (const u of [0, 0.25, 0.5, 0.75, 1]) { const T = W.tileAt(ax + ux * l * u, az + uz * l * u); if (!T || !T.chart) return null; }
    const nass = (x, z) => { const h = W.pegelAt(x, z); return h === h && h !== undefined; }; let best = null;
    for (const e of [1, -1]) { const nx = -uz * e, nz = ux * e, K = []; let n = 0, su = 0; for (let i = 0; i <= m; i++) { const px = ax + ux * l * i / m, pz = az + uz * l * i / m; let d0 = null; if (!nass(px - nx * 40, pz - nz * 40)) for (let d = -36; d <= gr; d += 4) if (nass(px + nx * d, pz + nz * d) && nass(px + nx * (d + 14), pz + nz * (d + 14))) { d0 = d; for (let h = 2; h > 0.3; h /= 2) if (nass(px + nx * (d0 - h), pz + nz * (d0 - h))) d0 -= h; break; } K.push(d0); if (d0 !== null) { n++; su += Math.abs(d0); } } if (n < (m + 1) * 0.55) continue; const w = su / n + (1 - n / (m + 1)) * 60; if (!best || w < best.w) best = { w, nx, nz, K }; }
    const R = { fertig: true, x: (ax + bx) / 2, z: (az + bz) / 2, D: [], fest: false }; if (!best) return R; const { nx, nz, K } = best; R.land = [-nx, -nz]; const h = (a, b = 0) => hash32(id * 3 + 1, a, 4099 + b), ep = Math.floor(t / 26000 + h(1)), kante = (u0, u1, streng = true) => { let v = -1e9; for (let i = Math.max(0, Math.floor(u0 / l * m)); i <= Math.min(m, Math.ceil(u1 / l * m)); i++) { if (K[i] === null) { if (streng) return null; continue; } v = Math.max(v, K[i]); } return v < -1e8 ? null : v; }, ort = (u, d) => [ax + ux * u + nx * d, az + uz * u + nz * d];
    // Schiffe: von vorn nach hinten füllen, manche Plätze bleiben frei
    const leer = art === 1 ? 0.3 : art === 2 ? 0.4 : art === 4 ? 0.5 : 0.62, wasser = [...this.wege.values()].some(G => G.w.art < 2 && G.iv.length), S = []; let u = 5 + 12 * h(2), nr = 0;
    while (u < l - 16 && nr < 40) {
      nr++; const r = (n) => hash32(id * 3 + 1, ep * 64 + nr, 6007 + n), rest = l - u + (art === 2 ? 25 : 6); if (r(0) < (wasser ? leer : Math.min(0.85, leer + 0.25)) && !(art === 1 && l < 420 && nr === 1)) { u += 45 + r(1) * 90; continue; } let typ = null, d = null; for (let v = 0; v < 4 && !typ; v++) { const L1 = rest * (1 - v * 0.22); typ = art === 1 ? boxschiff(c || 3, r(2 + v), L1) : art === 2 ? kreuzfahrer(r(2 + v), L1) : art === 4 ? lastkahn(c || 5, r(2 + v), L1) : L1 < 95 && r(9) < 0.4 ? (L1 > 32 ? 's30' : null) : frachter(c || 2, r(2 + v), L1); if (!typ && art === 1) typ = frachter(1, r(3), L1); if (typ) { const e = kante(u - 2, u + MUSTER[typ].L + 2); d = e === null ? null : e + 1.1; if (d === null || !this._platz(ort, u, d, MUSTER[typ], nass)) typ = null; } }
      if (!typ) { u += 24; continue; } const M = MUSTER[typ], [x, z] = ort(u + M.L / 2, d + M.B / 2), vor = r(12) < 0.5 ? 1 : -1, y = W.pegelAt(x, z), li = anstrich(typ, r(13), r(14), rgb); li.l = [art === 2 ? 1 : 0.7, 0, 1, 1]; const q = { k, typ, li, x, y, z, hx: ux * vor, hz: uz * vor, l: M.L / 2 + 5, b: M.B / 2 + 4, L: M.L, B: M.B, schiff: true, ph: r(15) * 6.28, u0: u, u1: u + M.L, vor, s: 1 }; S.push(q); R.D.push(q); this.fest.push(q); this.festNr++; R.fest = true; u += M.L + 15 + 24 * r(16);
    }
    // Kräne: über einem Containerschiff Ausleger unten, sonst hochgeklappt; nicht dort, wo Brückenhaus oder Schornstein im Weg sind
    if (kr) { const br = !kr.wipp && kr.w > 12, s = kr.wipp ? 1 : c && c < 3 ? 0.72 : kr.w > 26 ? 1 : 0.85, n = Math.min(kr.n || 1, Math.floor(l * (kr.u1 - kr.u0) / (br ? 29 * s : 22)) || 1), fa = KRANFARBEN[Math.floor(h(3) * 5.999)], O = []; for (let i = 0; i < n; i++) {
      let v = l * (kr.u0 + (kr.u1 - kr.u0) * (i + 0.5 + 0.5 * (h(4, i) - 0.5)) / n), f = S.find(q => v > q.u0 + 12 && v < q.u1 - 12); if (f && MUSTER[f.typ].o.inseln) for (const [s0, sl] of MUSTER[f.typ].o.inseln) { const p = f.vor > 0 ? f.u1 - v : v - f.u0; if (p > s0 - 15 && p < s0 + sl + 15) { v += (p < s0 + sl / 2 ? s0 - 16 - p : s0 + sl + 16 - p) * (f.vor > 0 ? -1 : 1); break; } } if (O.some(w => Math.abs(w - v) < (br ? 27 * s : 14))) continue; O.push(v);
      const e = kante(v - 10, v + 10, false); if (e === null) continue; const tief = art === 5 && kr.v ? -e + 3 : 4, [x, z] = ort(v, e - (art === 5 ? Math.min(12, tief) : tief)); let y = Infinity, da = true; for (const a of [-9, 9]) for (const b of [0, br ? 30 : 10]) { const g = W.terrainAt(x + (ux * a - nx * b) * s, z + (uz * a - nz * b) * s); if (g === null) da = false; else y = Math.min(y, g); } if (!da) continue; const typ = br ? (f && f.L > 80 ? 'sts' : 'stsauf') : f ? 'wipp' : 'wippq'; R.D.push({ k, typ, li: { a: fa, b: GRAU, c: GRAU, p: [0, 0, 0, 16], l: [0.4, 1, 1, 1] }, x, y, z, hx: nx, hz: nz, L: MUSTER[typ].L * s, s, kran: br ? 30 : 10 });
    } } return R;
  }
  // Passt ein Schiff an diese Stelle? Alles muss freies Wasser sein, ohne Brücke darüber, abseits der Fahrwege und anderer Schiffe
  _platz(ort, u, d, M, nass) {
    const { L, B } = M; for (let i = 0; i <= 6; i++) for (const b of [0.6, B / 2, B + 6]) { const [x, z] = ort(u + L * (0.02 + 0.96 * i / 6), d + b); if (!nass(x, z)) return false; } const [mx, mz] = ort(u + L / 2, d + B / 2), [ex, ez] = ort(u + L, d + B / 2), hx = (ex - mx) / (L / 2), hz = (ez - mz) / (L / 2);
    for (const f of this.fest) { const dx = f.x - mx, dz = f.z - mz; if (dx * dx + dz * dz > (f.L + L) ** 2 / 2 + 900) continue; for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) { const px = f.x + f.hx * f.L * i / 8 - f.hz * f.B * s / 2, pz = f.z + f.hz * f.L * i / 8 + f.hx * f.B * s / 2, a = px - mx, b = pz - mz; if (Math.abs(a * hx + b * hz) < L / 2 + 7 && Math.abs(-a * hz + b * hx) < B / 2 + 5) return false; } }
    const y = this.world.pegelAt(mx, mz); for (const v of [0.05, 0.3, 0.5, 0.7, 0.95]) { const [x, z] = ort(u + L * v, d + B / 2); if (this._bruecke(x, z, y, Math.min(60, 6 + L * 0.16))) return false; }
    for (const G of this.wege.values()) { const w = G.w, r = w.art === 0 ? 14 + w.c * 5 : w.art === 1 ? 9 + Math.min(7, w.c) : 7 + [2, 3, 4, 6, 5, 8, 13, 16][w.c]; for (const [a, b] of G.iv) for (let s = a; s <= b; s += 12) { const p = this._ort(G, s, this._a), dx = p[0] - mx, dz = p[1] - mz, la = Math.abs(dx * hx + dz * hz) - L / 2, qu = Math.abs(-dx * hz + dz * hx) - B / 2; if (la > 400) { s += la - 60; continue; } if (la < r && qu < r) return false; } }
    return true;
  }
  // Hafen ohne eingezeichneten Kai: die längsten geraden Uferkanten im Umkreis nehmen
  _hafen(H, t) {
    const W = this.world, s = W.s, cx = H.x * s, cz = H.y * s, r = H.box ? 700 : 430; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const T = W.tileAt(cx + a * r, cz + b * r); if (!T || !T.chart) return null; } const P = [], da = new Set();
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const T = W.tileAt(cx + a * r, cz + b * r); if (da.has(T)) continue; da.add(T); const { data, n } = T.chart, g = T.size / (n - 1), i0 = Math.max(0, Math.ceil((cx - r - T.ox) / g)), i1 = Math.min(n - 1, Math.floor((cx + r - T.ox) / g)), j0 = Math.max(0, Math.ceil((cz - r - T.oz) / g)), j1 = Math.min(n - 1, Math.floor((cz + r - T.oz) / g)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = data[(j * n + i) * 2]; if (d > 128 && d <= 128 + g * 10.5) P.push([T.ox + i * g, T.oz + j * g]); } }
    const R = { fertig: true, x: cx, z: cz, D: [], fest: false }; let U = P; for (let v = 0; v < (H.box ? 3 : 1); v++) {
      const st = Math.max(1, Math.floor(U.length / 1400)), Q = U.filter((_, i) => i % st === 0); if (Q.length < 40) break; let b = null; const z = (i) => hash32(H.id * 3 + v, i, 77);
      for (let i = 0; i < 170; i++) { const p = Q[Math.floor(z(i) * Q.length)], q = Q[Math.floor(z(i + 500) * Q.length)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 110 || l > 700) continue; const ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, L = []; for (const c of Q) { const a = c[0] - p[0], e = c[1] - p[1]; if (Math.abs(-a * uz + e * ux) < 2.6) L.push(a * ux + e * uz); } L.sort((a, b2) => a - b2); let k = 0; for (let j = 1; j <= L.length; j++) if (j === L.length || L[j] - L[j - 1] > 14 + 4 * st) { const w = L[j - 1] - L[k], mi = (L[j - 1] + L[k]) / 2, wert = w - 0.3 * Math.hypot(p[0] + ux * mi - cx, p[1] + uz * mi - cz); if (w > (H.box ? 178 : 165) && (!b || wert > b.wert)) b = { wert, a: [p[0] + ux * L[k], p[1] + uz * L[k]], b: [p[0] + ux * L[j - 1], p[1] + uz * L[j - 1]], w }; k = j; } }
      if (!b) break; const K = this._kai('h' + H.id, 500000 + H.id * 4 + v, H.box ? 1 : 2, 4, ...b.a, ...b.b, H.box ? { u0: 0.05, u1: 0.95, n: klemm(Math.round(b.w / 130), 2, 9), w: 30, v: 4 } : null, t); if (K) { R.D.push(...K.D); R.fest = R.fest || K.fest; if (H.box && K.land && !this.sparsam) (R.kinder || (R.kinder = [])).push(['l' + 'h' + H.id + '.' + v, H.id * 4 + v + 700000, 4, ...b.a, ...b.b, K.land]); } const l = b.w || 1, ux = (b.b[0] - b.a[0]) / l, uz = (b.b[1] - b.a[1]) / l; U = U.filter(p => { const a = p[0] - b.a[0], e = p[1] - b.a[1], la = a * ux + e * uz; return la < -60 || la > l + 60 || Math.abs(-a * uz + e * ux) > 70; });
    } return R;
  }
  // Lager hinter einem Containerkai, zu dem die Karte keine Blöcke kennt: Reihen gleichlaufend zum Kai, so weit der Platz reicht. Je Aufruf eine Reihe
  _lager(key, id, c, ax, az, bx, bz, land = null) {
    const W = this.world, l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, reihen = c > 3 ? 9 : c > 2 ? 7 : c > 1 ? 5 : 3, R = { fertig: true, x: (ax + bx) / 2, z: (az + bz) / 2, D: [] }, h = (a, b) => hash32(id * 7 + 5, a, 8101 + b), fa = KRANFARBEN[Math.floor(h(0, 0) * 5.999)], kr = h(0, 1) < 0.55; let j = 0, F = null, S = null;
    return () => {
      const K = land ? { land } : this.kais.get('k' + id); if (!K || !land && !K.fertig) return null; if (!K.land) return R; const [nx, nz] = K.land; if (!F) {
        for (const u of [0, 0.5, 1]) for (const d of [0, 80 + reihen * 26]) { const T = W.tileAt(ax + ux * l * u + nx * d, az + uz * l * u + nz * d); if (!T || !T.chart) return null; }
        const s = W.s, m = l / 2 + 700; F = felderIn((R.x - m) / s, (R.z - m) / s, (R.x + m) / s, (R.z + m) / s); S = []; for (const k of this.kais.values()) for (const q of k.D || []) if (q.stapel && Math.hypot(q.x - R.x, q.z - R.z) < m) S.push(q);
      }
      const d = 82 + j * 25 + (j >> 1) * 9; for (let i = 0, u = 28; u < l - 24; i++, u += i % 5 ? 41.5 : 58) {
        const x = ax + ux * u + nx * d, z = az + uz * u + nz * d, v = h(i + 1, j + 2); if (v < 0.16) continue; if (F.some(f => { const a = x - f.x * W.s, b = z - f.y * W.s; return Math.abs(a * f.dx + b * f.dy) < f.l / 2 + 24 && Math.abs(-a * f.dy + b * f.dx) < f.w / 2 + 24; }) || S.some(q => { const a = x - q.x, b = z - q.z, gl = Math.abs(q.hx * ux + q.hz * uz), gx = Math.sqrt(Math.max(0, 1 - gl * gl)); return Math.abs(a * ux + b * uz) < 21 + gl * 21 + gx * 12 && Math.abs(-a * uz + b * ux) < 12 + gx * 21 + gl * 12; }) || !this._land(x, z, ux, uz, 20, 11.5)) continue;
        this._stapel(R.D, key, x, z, ux, uz, v, fa, kr && i % 4 === 1 && h(i, j + 60) < 0.7 ? (h(i, j + 80) - 0.5) * 26 : null, 1);
      }
      const E = this.kais.get(key); if (E) E.weiter = true; return ++j >= reihen ? R : null;
    };
  }
  _stapel(D, k, x, z, dx, dz, h, fa, portal, s) {
    const W = this.world; let y = Infinity, hoch = -Infinity; for (const [u, v] of [[-18, 0], [18, 0], [0, 10], [0, -10]]) { const g = W.terrainAt(x + dx * u - dz * v, z + dz * u + dx * v); if (g === null) return; y = Math.min(y, g); hoch = Math.max(hoch, g); } if (hoch - y > 1.6) return; const typ = ['stapela', 'stapelb', 'stapelc'][Math.floor(h * 97) % 3], um = h * 7 % 1 < 0.5 ? 1 : -1;
    D.push({ k, typ, li: { a: fa, b: rgb(['#7b2d22', '#1d3f7a', '#4b9bc9', '#c9cdd0'][Math.floor(h * 31) % 4]), c: GRAU, p: [0, h, h, 16 + Math.floor(h * 7.99)], l: [0, 0, 0.7, 1] }, x, y, z, hx: dx * um, hz: dz * um, L: 42, s: 1, stapel: true }); if (portal !== null) D.push({ k, typ: 'portal', li: { a: fa, b: GRAU, c: GRAU, p: [0, 0, h, 16], l: [0.4, 1, 1, 1] }, x: x + dx * portal, y, z: z + dz * portal, hx: dx, hz: dz, L: 35, s, portal: true });
  }
  // Containerlager: Stapelblöcke im Raster, dazwischen Portalkrane
  _feld(f) {
    const W = this.world, s = W.s, cx = f.x * s, cz = f.y * s, R = { fertig: true, x: cx, z: cz, D: [] }, T = W.tileAt(cx, cz); if (!T || T.far) return null; const qx = -f.dy, qz = f.dx, nl = Math.max(1, Math.floor((f.l + 3) / 41.5)), nq = Math.max(1, Math.floor((f.w + 4) / 25)), fa = KRANFARBEN[Math.floor(hash32(f.id, 1, 9) * 5.999)], kr = f.l > 90 && hash32(f.id, 2, 9) < 0.75; if (f.w < 15) return R;
    for (let j = 0; j < nq; j++) { let letzter = -9; for (let i = 0; i < nl; i++) {
      const a = (i - (nl - 1) / 2) * 41.5, b = (j - (nq - 1) / 2) * 25, x = cx + f.dx * a + qx * b, z = cz + f.dy * a + qz * b, h = hash32(f.id * 91 + i, j, 13); if (h < 0.13 || !this._land(x, z, f.dx, f.dy, 20, 11.5)) continue; let v = null; if (kr && i - letzter > 3 && hash32(f.id, i, j + 70) < 0.6) { letzter = i; v = (hash32(f.id, i, j + 90) - 0.5) * 26; } this._stapel(R.D, 'f' + f.id, x, z, f.dx, f.dy, h, fa, v, f.w > 31 ? 1 : 0.8);
    } } return R;
  }
  // Rechteck frei von Straßen, Gleisen, Häusern und Wasser?
  _land(x, z, dx, dz, l, b) { const W = this.world, y = W.terrainAt(x, z); if (y === null) return false; for (const u of [-1, -0.5, 0, 0.5, 1]) for (const v of [-1, 0, 1]) { const px = x + dx * l * u - dz * b * v, pz = z + dz * l * u + dx * b * v, h = W.pegelAt(px, pz); if (h === h) return false; for (const { e, i, J } of W._segsNear(px, pz, this._sg)) { if (J) { if (Math.hypot(px - J[0], pz - J[1]) < J[3] + 1) return false; continue; } if (e.brunnel === 'tunnel') continue; const p = e.pts, ax = p[i * 3], az = p[i * 3 + 2], ex = p[i * 3 + 3] - ax, ez = p[i * 3 + 5] - az, t = klemm(((px - ax) * ex + (pz - az) * ez) / (ex * ex + ez * ez || 1), 0, 1); if (Math.hypot(ax + ex * t - px, az + ez * t - pz) < e.width / 2 + 2) return false; } const t = W.tileAt(px, pz), B = t && t.bGrid.get(px - t.ox, pz - t.oz); if (B && B.length) return false; } return true; }

  // ---- Zeichnen
  _flotte(typ, lod) {
    let f = this.form.get(typ); if (!f) this.form.set(typ, f = { L: [null, null, null], lampen: null, hoch: 0 }); if (f.L[lod]) return f.L[lod]; if (this.baut <= 0) return f.L[2] || f.L[1] || f.L[0]; this.baut--; const b = bauSchiff(typ, lod), M = MUSTER[typ], g = b.geometrie(); f.hoch = g.boundingBox ? g.boundingBox.max.y : 0; if (b.lampen) f.lampen = b.lampen.map(([x, y, z, a]) => [x, y, M.L / 2 - z, a]);
    if (!this.mat) this.mat = lack({ schiff: { kopf: KOPF, farbe: FARBE } }); const n = f.L[lod] = new Flotte(this.group, g, this.mat, { schatten: lod < 2, cap: M.land ? 24 : lod ? 8 : 3 }); n.start(); return n;
  }
  _licht(x, y, z, r, g, b, a, gr) { const n = this.nl; if (n >= this.capL || a < 0.01) return; const A = this.lg.attributes; A.position.array.set([x, y, z], n * 3); A.c.array.set([r, g, b, a], n * 4); A.r.array[n] = gr; this.nl++; }
  // Schiff oder Hafengerät zeichnen; nick: Bug hoch, roll: nach Steuerbord
  zeigen(typ, li, x, y, z, hx, hz, L, s = 1, nick = 0, roll = 0) {
    const O = this.O, C = this.cam, X = x - O.x, Z = z - O.z, dx = X - C.x, dy = y - C.y, dz = Z - C.z, d = Math.hypot(dx, dy, dz); if (d > this.weite + L) return -1; this._K.center.set(X, y + L * 0.12, Z); this._K.radius = L * 0.62 + 6; if (d > L + 60 && !this._F.intersectsSphere(this._K)) return -1;
    const f = Math.max(0, d - L * 0.3) / (L / 38), F = this._flotte(typ, f < this.lod0 ? 0 : f < this.lod1 ? 1 : 2); this._e.set(nick, Math.atan2(-hx, -hz), -roll); this._q.setFromEuler(this._e); this._p.set(X, y, Z); this._s.setScalar(s); this._M.compose(this._p, this._q, this._s); if (F) F.add(this._M, li); this.zahl++; return d;
  }
  // Nachts: Topplichter, Seitenlichter und Hecklicht mit ihren Sektoren
  _laternen(typ, x, y, z, hx, hz, d, a) {
    const f = this.form.get(typ), N = NACHT.value; if (!f || !f.lampen || N < 0.05 || d > 9000) return; const X = x - this.O.x, Z = z - this.O.z, ex = this.cam.x - X, ez = this.cam.z - Z, l = Math.hypot(ex, ez) || 1, vorn = (ex * hx + ez * hz) / l, rechts = (-ex * hz + ez * hx) / l, k = a * N, g = 1 + 0.0022 * d;
    f.lampen.forEach(([px, py, pz, art], i) => { const q = [X + hx * pz - hz * px, y + py, Z + hz * pz + hx * px]; if (i === 0) { if (rechts < 0.1 && vorn > -0.42) this._licht(...q, 1, 0.12, 0.07, 0.8 * k, g); } else if (i === 1) { if (rechts > -0.1 && vorn > -0.42) this._licht(...q, 0.08, 1, 0.35, 0.8 * k, g); } else if (i === 2) { if (vorn > -0.42) this._licht(...q, 1, 0.95, 0.85, k, g * 1.2); } else if (vorn < -0.3) this._licht(...q, 1, 0.95, 0.85, 0.8 * k, g); void art; });
  }
  _kiel(x, y, z, hx, hz, L, B, v, a, H) { const n = this.nk; if (n >= this.capK || a < 0.02) return; if (v < 0) { hx = -hx; hz = -hz; v = -v; } this.kA[0].array.set([x - this.O.x, y, z - this.O.z, 0], n * 4); this.kA[1].array.set([hx, hz, L, B], n * 4); this.kA[2].array.set([v, a, H, 0], n * 4); this.nk++; }

  // Je Bild. pl: eigenes Auto, O: Ursprung der Darstellung, N: Nacht 0 … 1
  update(dt, pl, O, N, camera, env, hoehe = 800) {
    if (this.gen !== this.world.generation) this.clear(); if (!this.enabled) return; const t = this.uhr(), W = this.world; UHR.value = t % 3600; NACHT.value = N; this.O = O; this.cam = camera.position; const cx = O.x + this.cam.x, cz = O.z + this.cam.z, nah = (q, L) => Math.hypot(q.x - pl.x, q.z - pl.z) < 60 + L * 0.6; this.baut = 1; this.rechnet = 24; this.zahl = this.nl = this.nk = 0; this.nahe.length = this.toene.length = 0; this.weite = Math.max(900, Math.min(7000, env ? env.viewDist : 3000)); this.lod0 = this.sparsam ? 45 : 130; this.lod1 = this.sparsam ? 220 : 560;
    this.px.value = hoehe * camera.projectionMatrix.elements[5]; this._F.setFromProjectionMatrix(this._M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); this.sucheT -= dt; if (this.sucheT <= 0) { this.sucheT = 1.2; this._suche(cx, cz, t); } for (const f of this.form.values()) for (const L of f.L) if (L) L.start();
    const o = this._o, FL = this.fahrend; let laut = 0; const jetzt = []; let bau = 1; for (const K of this.kais.values()) if (!K.fertig) { if (!bau || (K.n && --K.n > 0)) continue; const r = K.bau(); K.n = K.weiter ? 1 : 40; if (!r) { if (K.weiter) bau--; } else { Object.assign(K, r); K.bau = null; bau--; for (const L of r.kinder || []) this.kais.set(L[0], { k: L[0], eltern: K.k, bau: this._lager(...L), fertig: false, n: 0 }); } }

    for (const G of this.wege.values()) for (const q of G.S.values()) {
      const { F } = G, { L, M, li } = q; o.typ = q.typ; q.brems += klemm((q.halt ? 1 : 0) - q.brems, -dt * 0.12, dt * (klein(L) ? 0.3 : 0.1)); q.verzug = q.brems > 0 ? Math.min(600, q.verzug + dt * q.brems) : Math.max(0, q.verzug - dt * 0.35);
      if (!(F.faehre ? F.lage(q.k, t - q.verzug, o, this._anleger(G, 0), this._anleger(G, 1)) : F.lage(q.k, t - q.verzug, o))) continue; const w = klein(L) ? Math.max(8, L * 0.35) : L * 0.35, a = this._ort(G, o.s - w, this._a), ax = a[0], az = a[1], b = this._ort(G, o.s + w, this._b); let ex = b[0] - ax, ez = b[1] - az, el = Math.hypot(ex, ez); const bug = DOPPEL.has(q.typ) ? 1 : o.dir;   // Doppelendfähren drehen nicht um
      // Kurs folgt der Linie, aber nie schneller, als ein Schiff drehen kann; am Ende der Fahrt dreht es auf der Stelle
      let kurs = el > w * 0.3 ? Math.atan2(ez * bug, ex * bug) : q.kurs; if (el < 1) { ex = Math.cos(q.kurs) * bug; ez = Math.sin(q.kurs) * bug; el = 1; } let blass = 1; const erst = q.neu > 0; if (o.ph === 3) { if (q.kreis === false) { blass = klemm(Math.abs(o.p - 0.5) * 8 - 0.4, 0, 1); if (o.p > 0.5) kurs += PI; } else kurs += PI * glatt(0, 1, o.p) * (q.nr < 0.5 ? 1 : -1); } else if (o.ph === 4) blass = 1 - glatt(0, 0.3, o.p); else blass = o.p;
      const rate = (klein(L) ? 0.25 : L < 120 ? 0.09 : 0.032) * dt; if (erst || (o.ph === 3 && q.kreis === false)) q.kurs = kurs; else q.kurs += klemm(drehe(kurs - q.kurs), -rate, rate); const sp = (0.05 + 0.1 * Math.abs(o.v)) * (q.eng || o.ph === 3 ? 2.5 : q.aus ? 1.5 : 1) * dt, off0 = q.off; q.off += klemm(q.soll - q.off, -sp, sp); q.gier += ((q.v > 0.5 && dt > 0 ? Math.atan((q.off - off0) / dt / Math.max(1, q.v)) : 0) * o.dir - q.gier) * Math.min(1, dt * 0.4);
      const rx = -ez / el, rz = ex / el; q.x = (ax + b[0]) / 2 + rx * q.off; q.z = (az + b[1]) / 2 + rz * q.off; q.hx = Math.cos(q.kurs + q.gier); q.hz = Math.sin(q.kurs + q.gier); q.v = Math.abs(o.v) * (1 - q.brems); const rück = o.v < 0 || o.um; q.vs = rück ? -q.v : q.v; q.dreht = o.ph === 3;
      q.uhr -= dt; if (q.uhr <= 0 || erst) { q.uhr = 0.33; const kennt = this._pruefen(q, o); if (erst) { q.neu = kennt ? 0 : q.neu - 1; q.x = (ax + b[0]) / 2 + rx * q.off; q.z = (az + b[1]) / 2 + rz * q.off; q.sicht = q.neu ? 0 : q.ziel; } let y = 0, n = 0; for (const u of [0.35, 0, -0.35]) { const h = W.pegelAt(q.x + q.hx * L * u, q.z + q.hz * L * u); if (h === h && h !== undefined) { y += h; n++; } } if (n) q.yz = y / n; }
      if (q.yz === undefined) continue; q.y = q.y === null ? q.yz : q.y + klemm(q.yz - q.y, -dt * 0.6, dt * 0.6); q.sicht += klemm(q.ziel - q.sicht, -dt * 0.6, dt * 0.6); const si = q.sicht * blass; if (si > 0.5 || q.ziel) jetzt.push(q); if (si < 0.03) continue;
      li.l[1] = N > 0.08 ? 1 : 0; li.l[2] = N * (M.gruppe === 'kreuzfahrt' || G.w.art === 2 ? 0.6 : 0.12); li.l[3] = si; const wo = klein(L) ? 0.016 : L < 120 ? 0.005 : 0.0025, nick = Math.sin(t * 0.83 + q.ph) * wo * 0.5, roll = Math.sin(t * 0.61 + q.ph * 1.7) * wo, d = this.zeigen(q.typ, li, q.x, q.y, q.z, q.hx, q.hz, L, 1, nick, roll), dd = Math.hypot(q.x - cx, q.z - cz);
      if (dd < 5200 && (d >= 0 || dd < L * 2 + 400)) this._kiel(q.x, q.y, q.z, q.hx * (rück ? -1 : 1), q.hz * (rück ? -1 : 1), L, q.B, q.v, si, this._hoehe(q)); if (N > 0.05 && d >= 0) this._laternen(q.typ, q.x, q.y, q.z, q.hx, q.hz, d, si); if (nah(q, L)) this.nahe.push(q);
      const k = Math.min(1.2, L / 180 + 0.12) * (0.25 + 0.75 * Math.min(1, q.v / 5)) * 60 / (60 + Math.max(0, dd - L * 0.4)); if (k > laut) laut = k;
      // Typhon: Fähren beim Ablegen, die anderen hin und wieder
      if (dd < 1500 && L > 25) { const T = F.faehre ? (o.ph ? 1 : 2) : 3 + Math.floor(t / 540 + q.nr * 7), los = F.faehre ? q.ton === 1 && T === 2 && L > 40 : q.ton > 2 && T !== q.ton && o.v > 1; if (los) this.toene.push({ g: 180 / (180 + dd), L }); q.ton = T; }
      // Zwei Schlepper begleiten die ganz großen Schiffe auf dem letzten Stück
      if (q.schlepp && G.L - o.s < 8500 && o.ph < 3 && q.v > 0.4) for (const e of [1, -1]) { if (!q.sl) { q.sl = anstrich('s30', q.nr, 0.3, rgb); q.sl.l = [1, 0, 0.4, 1]; } q.sl.l[1] = li.l[1]; q.sl.l[3] = si; const s = L / 2 + 42, X = q.x + q.hx * s * e + Math.sin(t * 0.07 + q.ph + e) * 3 * -q.hz, Z = q.z + q.hz * s * e + Math.sin(t * 0.07 + q.ph + e) * 3 * q.hx, h = W.pegelAt(X, Z); if (!(h === h)) continue; const w1 = e < 0 ? -1 : 1, g = this.zeigen('s30', q.sl, X, q.y, Z, q.hx * w1, q.hz * w1, 29.5, 1, 0, Math.sin(t * 0.9 + e) * 0.014); if (g >= 0) { this._kiel(X, q.y, Z, q.hx, q.hz, 29.5, 11, q.v, si, 10); if (N > 0.05) this._laternen('s30', X, q.y, Z, q.hx * w1, q.hz * w1, g, si); } }
    }
    this.fahrend = jetzt; FL.length = 0;

    // Festgemachte Schiffe, Kräne, Containerlager
    for (const K of this.kais.values()) {
      if (!K.fertig || !K.D.length || Math.hypot(K.x - cx, K.z - cz) > this.weite + 1500) continue; for (const q of K.D) {
        const dd = Math.hypot(q.x - cx, q.z - cz); if (dd > this.weite + q.L || (this.sparsam && !q.schiff && dd > 1200)) continue; let nick = 0, roll = 0; if (q.schiff) { roll = Math.sin(t * 0.55 + q.ph) * 0.0016; nick = 0; q.li.l[1] = 0; q.li.l[2] = N; } else { q.li.l[1] = N > 0.1 ? 1 : 0; q.li.l[2] = N; }
        const d = this.zeigen(q.typ, q.li, q.x, q.y, q.z, q.hx, q.hz, q.L, q.s, nick, roll); if (nah(q, q.L)) this.nahe.push(q); if (d < 0) continue; if (q.schiff) { if (dd < 2600) this._kiel(q.x, q.y, q.z, q.hx, q.hz, q.L, q.B, 0, 1, this._hoehe(q)); }
        if (N > 0.05 && d > 60) { const X = q.x - O.x, Z = q.z - O.z, g = 2 + 0.003 * d; if (q.kran && q.s && q.typ[0] === 's') { const f = Math.pow(Math.max(0, Math.sin(t * 2.1 + q.x)), 6); this._licht(X - q.hx * 5 * q.s, q.y + (q.typ === 'sts' ? 86 : 126) * q.s, Z - q.hz * 5 * q.s, 1, 0.14, 0.08, (0.25 + 0.75 * f) * N, g); for (const e of [-12, 8]) this._licht(X - q.hx * e, q.y + 50 * q.s, Z - q.hz * e, 1, 0.86, 0.62, 0.55 * N, g * 2.2); } else if (q.schiff && q.L > 90 && d < 4000) for (const u of [-0.3, 0.05, 0.38]) this._licht(X + q.hx * q.L * u, q.y + q.L * 0.09 + 4, Z + q.hz * q.L * u, 1, 0.88, 0.66, 0.35 * N, g * 1.6); }
      }
    }
    for (const f of this.form.values()) for (const L of f.L) if (L) L.ende(); this.laut += (Math.min(1, laut) - this.laut) * Math.min(1, dt * 2); this.kielMat.uniforms.uOrt.value.set(((O.x % 512) + 512) % 512, ((O.z % 512) + 512) % 512); const fi = env && env.fogInfo; if (fi) { this.kielMat.uniforms.uFarbe.value.setRGB(fi.ambient.r * 0.95 + fi.sunCol.r * 0.2 * fi.sunVis, fi.ambient.g * 0.95 + fi.sunCol.g * 0.2 * fi.sunVis, fi.ambient.b * 0.95 + fi.sunCol.b * 0.2 * fi.sunVis); this.kielMat.uniforms.uTief.value.setRGB(fi.ambient.r * 0.045, fi.ambient.g * 0.062, fi.ambient.b * 0.06); }
    const senden = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }; this.kiel.geometry.instanceCount = this.nk; if (this.nk) for (const a of this.kA) senden(a, this.nk); this.lg.setDrawRange(0, this.nl); if (this.nl) for (const k of ['position', 'c', 'r']) senden(this.lg.attributes[k], this.nl); this._stoss(pl);
  }

  // ---- Zusammenstoß mit dem eigenen Fahrzeug: Rümpfe, Kranbeine, Container
  _koerper(q) {
    if (q.kran) { const G = q.kran, x = G > 20 ? 9 : 4.6; return [0, 1].flatMap(e => [-1, 1].map(f => [f * x * q.s, e * G * q.s, 3.8 * q.s, 0.9 * q.s, 0, 60])); } if (q.stapel) return [[0, 0, 11.3, 19.2, 0, 13]]; if (q.portal) return [-1, 1].map(f => [f * 15.6 * q.s, 0, 0.7, 7.2, 0, 20]);
    const T = (MUSTER[q.typ].o.T || 3) + 4; return [[0, q.L * 0.09, q.B * 0.49, q.L * 0.4, -3, T], [0, -q.L * 0.37, q.B * 0.36, q.L * 0.07, -3, T], [0, -q.L * 0.45, q.B * 0.17, q.L * 0.04, -3, T]];
  }
  _stoss(pl) {
    const C = this.collisions; C.length = 0; const y = pl.y || 0; for (const f of this.nahe) {
      let best = null; if (y > f.y + 25 || y < f.y - 25) continue; for (const B of boxes(pl)) for (const u of spine(B.len, B.w)) {
        const x = B.x + B.hx * u - f.x, z = B.z + B.hz * u - f.z, a = -(x * f.hx + z * f.hz), q = -x * f.hz + z * f.hx, r = B.w / 2; if (Math.abs(a) > f.L + 40 || Math.abs(q) > f.L + 40) continue;
        for (const [mx, mz, hw, hl, y0, y1] of this._koerper(f)) { if (y > f.y + y1 || y + (B.h || pl.h || 1.4) < f.y + y0) continue; const ex = q - mx, ez = a - mz, cx = klemm(ex, -hw, hw), cz = klemm(ez, -hl, hl), dx = ex - cx, dz = ez - cz, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue; let nx, nz, pen; if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; pen = r - d; } else { const px = hw - Math.abs(ex), pz = hl - Math.abs(ez); if (px < pz) { nx = Math.sign(ex) || 1; nz = 0; pen = px + r; } else { nx = 0; nz = Math.sign(ez) || 1; pen = pz + r; } } if (!best || pen > best.pen) best = { pen, nx: nx * -f.hz - nz * f.hx, nz: nx * f.hx - nz * f.hz, v: { type: { mass: 900000, name: 'schiff' }, v: f.v || 0, hx: f.hx, hz: f.hz } }; }
      } if (best) C.push(best);
    }
  }
}
