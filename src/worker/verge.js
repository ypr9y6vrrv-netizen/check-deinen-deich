// Straßenränder bis ins Gelände: Erdböschung mit dem Boden der Kachel (dieselbe Textur wie das Gelände), wo Platz ist, sonst
// Stützmauer mit Abdeckung und Geländer. Verglichen wird mit dem gezeichneten Gelände, nicht mit den Rohhöhen.
import { MeshBuf } from './meshbuf.js';
import { beam } from './bridges.js';
import { M } from '../shared/surf.js';
import { RectGrid } from './plots.js';

const WALL = [0.7, 0.69, 0.66], CONC = WALL, CAP = [0.8, 0.79, 0.76], RAIL = [0.62, 0.66, 0.69], POST = [0.5, 0.53, 0.56], NEAR = 2.5, MAX = 13, STEP = 2.3, SLOPE = 0.62;   // Böschung 1 : 1,6

// Liegen die Punkte zwischen a und b (höchstens 13 m) auf einer Geraden?
function straight(P, a, b) {
  const p = P[a], q = P[b], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l > 13 || l < 0.02 || p.nx * q.nx + p.nz * q.nz < 0.998) return false;
  for (let i = a + 1; i < b; i++) { const o = P[i], t = ((o.x - p.x) * dx + (o.z - p.z) * dz) / (l * l); if (Math.abs((o.x - p.x) * dz - (o.z - p.z) * dx) / l > 0.02 || Math.abs(p.y + (q.y - p.y) * t - o.y) > 0.03) return false; }
  return true;
}

export class Verge {
  // hAt: gezeichnetes Gelände, wide: Fahrbahnen (großer Suchradius), plots: Grundstücke, rail(x, z): liegt dort ein Gleis?
  constructor({ struct, hAt, wide, plots, rail }) { this.struct = struct; this.hAt = hAt; this.wide = wide; this.plots = plots; this.rail = rail; this.soil = new MeshBuf(); this.quads = []; this.skin = []; this.tails = []; }   // quads: für die Fahrphysik, skin: alle Böschungsflächen (Fußwege liegen darauf)

  // Darf an dieser Stelle eine Böschung liegen (keine Fahrbahn auf gleicher oder tieferer Ebene, kein Haus, kein Gleis)?
  _free(x, z, y, gap = 0.5) {
    if (this.plots.at(x, z) || (this.rail && this.rail(x, z, y))) return false; let ok = true;
    this.wide.each(x, z, (e, i, u, d, h) => { if (ok && h < y + 2 && d < e.prof.width / 2 + gap) ok = false; }); return ok;
  }
  // deep: auch Fahrbahnen im Einschnitt daneben, samt ihrer Stützmauer; span: so viel tiefer darf sie liegen
  _road(x, z, y, deep = false, span = 3) { let hit = false; this.wide.each(x, z, (e, i, u, d, h) => { if (h < y + 0.4 && (h > y - span ? d < e.prof.width / 2 + 0.05 : deep) && d < e.prof.width / 2 + (deep && h < y - 1.2 ? 0.75 : 0.05)) hit = true; }); return hit; }

  // Liegt dicht neben dem Rand eine Fahrbahn, die nur wenig tiefer ist?
  _beside(p) { return [0.8, 1.7, 2.5, 3.1].some(o => this._road(p.x + p.nx * o, p.z + p.nz * o, p.y, false, STEP)); }

  // Böschungsfuß für einen Randpunkt p { x, y, z, nx, nz (nach außen) }: { o, y, d } oder null (Mauer)
  _foot(p) {
    const t0 = this.hAt(p.x + p.nx * NEAR, p.z + p.nz * NEAR), d = p.y - t0;
    // Gleich neben einer etwas tieferen Fahrbahn (Kreuzungen am Hang) fällt der Rand als Böschung dorthin ab, statt dass dort eine Mauer steht
    const by = d >= 1.55 && d < STEP && this._beside(p);
    if (d < 1.55 || by) {   // steiler, wo daneben eine andere Fahrbahn liegt
      let o = NEAR; while (o > 0.5 && (this._road(p.x + p.nx * o, p.z + p.nz * o, p.y, true) || this._road(p.x + p.nx * o * 0.55, p.z + p.nz * o * 0.55, p.y, true))) o *= 0.6;
      if (by && p.y - this.hAt(p.x + p.nx * o, p.z + p.nz * o) > o * 1.4) return null;
      return { o, y: Math.min(p.y - 0.05, (o === NEAR ? t0 : this.hAt(p.x + p.nx * o, p.z + p.nz * o)) - 0.25), d };
    }
    let steep = null;   // niedriger Rand vor einem Hindernis: lieber eine steile Böschung (höchstens 45°) als ein Stück Mauer
    for (let o = NEAR; o <= MAX; o += 0.75) { const x = p.x + p.nx * o, z = p.z + p.nz * o; if (!this._free(x, z, p.y)) break; const t = this.hAt(x, z); if (p.y - t <= o * SLOPE) return { o: o + 0.4, y: this.hAt(x + p.nx * 0.4, z + p.nz * 0.4) - 0.25, d }; if (!steep && d < STEP && p.y - t <= o) steep = { o: o + 0.1, y: t - 0.2, d }; }
    return steep;
  }

  // Reihe von Randpunkten { x, y, z, nx, nz (nach außen) }; open(x, z, y, i): Schließt dort (bei Stück i) eine andere Fahrbahn an? Dann bleibt
  // der Rand offen, die Grenze wird genau eingekreist. rails: Geländer auf Mauern; cut: Die Reihe geht an ihren Enden nirgends weiter.
  // low(x, z, y): Höhe der Fahrbahn daneben – liegt sie etwas tiefer, schließt eine Bordkante den Absatz
  run(P, open = null, rails = true, cut = false, low = null) {
    const n = P.length; if (n < 2) return; const D = P.map(p => p.y - this.hAt(p.x + p.nx * NEAR, p.z + p.nz * NEAR)), F = new Array(n), L = [];   // L: Stücke { a, b, fa, fb, k: 1 Böschung, 2 Mauer, 3 schlichte Bordkante }
    const shut = (p, i) => !open || !open(p.x + p.nx * 0.5, p.z + p.nz * 0.5, p.y, i), foot = (i) => F[i] === undefined ? (F[i] = this._foot(P[i])) : F[i];
    const mix = (a, b, t) => { const nx = a.nx + (b.nx - a.nx) * t, nz = a.nz + (b.nz - a.nz) * t, l = Math.hypot(nx, nz) || 1; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, nx: nx / l, nz: nz / l }; };
    for (let i = 0; i < n - 1; i++) {
      const a = P[i], b = P[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z); if (l < 0.02 || (D[i] < 0.2 && D[i + 1] < 0.2)) continue;
      const m = Math.max(1, Math.ceil(l / 2)), on = (t) => shut(t <= 0 ? a : t >= 1 ? b : mix(a, b, t), i), edge = (u, v) => { for (let q = 0; q < 5; q++) { const h = (u + v) / 2; if (on(h)) u = h; else v = h; } return u; };   // u: Rand, v: offen
      const put = (t0, t1) => {
        if (t0 * l < 0.2) t0 = 0; if ((1 - t1) * l < 0.2) t1 = 1; if ((t1 - t0) * l < 0.12) return; const A = t0 > 0 ? mix(a, b, t0) : a, B = t1 < 1 ? mix(a, b, t1) : b, len = (t1 - t0) * l;
        // Kehre dazwischen; liegt dort aber eine deutlich tiefere Fahrbahn, steht am Rand eine Mauer
        const M = len > 4 && [(A.x + B.x) / 2 + (A.nx + B.nx) * 0.4, (A.z + B.z) / 2 + (A.nz + B.nz) * 0.4, Math.max(A.y, B.y)]; if (M && this._road(...M, false, 1.2)) return;
        const fa = t0 > 0 ? this._foot(A) : foot(i), fb = t1 < 1 ? this._foot(B) : foot(i + 1); let k = fa && fb && !(M && this._road(...M)) ? 1 : 2; if (k === 1 && fa.d < 0.2 && fb.d < 0.2) return;
        if (k === 1) this._slope(A, B, fa, fb); else if (!(k = this._wall(A, B, rails))) return; L.push({ a: A, b: B, fa, fb, k });
      };
      let u = null, was = on(0), o = was ? null : 0; if (was) u = 0; const step = (t0, t1) => {
        if (!low || (t1 - t0) * l < 0.1) return; const k = Math.max(1, Math.ceil((t1 - t0) * l / 1.8)), S = []; for (let q = 0; q <= k; q++) { const t = t0 + (t1 - t0) * q / k, p = t <= 0 ? a : t >= 1 ? b : mix(a, b, t); S.push([p, low(p.x + p.nx * 0.2, p.z + p.nz * 0.2, p.y)]); }
        for (let q = 1; q <= k; q++) if (S[q][1] === null) S[q][1] = S[q - 1][1]; for (let q = k - 1; q >= 0; q--) if (S[q][1] === null) S[q][1] = S[q + 1][1];   // am Rand der Nachbarfahrbahn gilt deren letzte Höhe, sonst bliebe dort eine Lücke
        for (let q = 0; q < k; q++) { const [p, y] = S[q], [r, v] = S[q + 1]; if (y !== null && v !== null && Math.max(p.y - y, r.y - v) > 0.06) this._step(p, r, y, v); }
      };
      for (let q = 1; q <= m; q++) { const now = on(q / m); if (now && !was) { u = edge(q / m, (q - 1) / m); step(o, u); o = null; } else if (!now && was) { o = edge((q - 1) / m, q / m); put(u, o); u = null; } was = now; } if (u !== null) put(u, 1); if (o !== null) step(o, 1);
    }
    // Wo eine Böschung oder Mauer endet, schließt eine Wange sie quer zur Straße ab; am Ende der Reihe nur, wenn sie nicht nebenan weitergeht (close)
    for (let q = 0; q <= L.length; q++) {
      const u = q ? L[q - 1] : null, v = q < L.length ? L[q] : null; if (u && v && u.b === v.a) { if (u.k !== v.k) { const f = u.k === 1 ? u.fb : v.k === 1 ? v.fa : null; if (!f) this._stop(u.b, null, false); else if (f.d > 0.4) this._cheek(u.b, f, true); } continue; }
      if (u && u.k < 3) { if (u.b === P[n - 1] && !cut) this.tails.push([u.b, u.k === 1 ? u.fb : null]); else this._stop(u.b, u.k === 1 ? u.fb : null, false); }
      if (v && v.k < 3) { if (v.a === P[0] && !cut) this.tails.push([v.a, v.k === 1 ? v.fa : null]); else this._stop(v.a, v.k === 1 ? v.fa : null, false); }
    }
  }

  // Bordkante zwischen zwei Fahrbahnen, die sich berühren, aber etwas verschieden hoch liegen (ya, yb: Höhe der tieferen)
  _step(a, b, ya, yb) {
    const s = this.struct, nx = (a.nx + b.nx) / 2, nz = (a.nz + b.nz) / 2, v = (p, y) => s.v(p.x + p.nx * 0.01, y, p.z + p.nz * 0.01, nx, 0, nz, 0, 0, ...CAP); s.mat = M.CONCRETE;
    const i0 = v(a, Math.min(a.y, ya) - 0.15), i1 = v(b, Math.min(b.y, yb) - 0.15), i2 = v(b, b.y + 0.004), i3 = v(a, a.y + 0.004); s.i.push(i0, i1, i2, i0, i2, i3);
  }

  // Freies Ende schließen: f: Fuß der Böschung, null: Mauer
  _stop(p, f, hard) { if (f) { if (f.d > 0.4) this._cheek(p, f, hard); return; } const g = this.hAt(p.x + p.nx * 0.3, p.z + p.nz * 0.3); if (p.y - g > 0.25) this._face(p, { x: p.x + p.nx * 0.34, y: p.y, z: p.z + p.nz * 0.34 }, g - 0.8, 0.12, [-p.nz, 0, p.nx], this.struct); }
  // Senkrechte Fläche zwischen zwei Punkten, von y0 bis zu deren Höhe + up
  _face(p, q, y0, up, N, s) { const c = s === this.struct ? CONC : [1, 1, 1]; if (s === this.struct) s.mat = M.CONCRETE; const v = (a, y) => s.v(a.x, y, a.z, ...N, 0, 0, ...c), i0 = v(p, y0), i1 = v(q, y0), i2 = v(q, q.y + up), i3 = v(p, p.y + up); s.i.push(i0, i1, i2, i0, i2, i3); }

  // Enden der Reihen verbinden, nachdem alle gebaut sind (D: Kachelbreite, dahinter geht es in der Nachbarkachel weiter)
  close(D = 0) {
    const T = this.tails, g = new Map(), key = (x, z) => Math.floor(x / 3) * 100003 + Math.floor(z / 3); T.forEach((t, i) => { const k = key(t[0].x, t[0].z), a = g.get(k); if (a) a.push(i); else g.set(k, [i]); });
    T.forEach(([p, f], i) => {
      if (D && (p.x < 0.6 || p.z < 0.6 || p.x > D - 0.6 || p.z > D - 0.6)) return; let hit = -1, step = -1;
      for (let q = 0; q < 9; q++) for (const j of g.get(key(p.x + (q % 3 - 1) * 3, p.z + (Math.floor(q / 3) - 1) * 3)) || []) {
        const o = T[j][0], dx = o.x - p.x, dz = o.z - p.z; if (j === i || Math.abs(o.y - p.y) > 0.4 || o.nx * p.nx + o.nz * p.nz < 0.6) continue;
        if (Math.hypot(dx, dz) < 0.7) { hit = j; break; } if (Math.abs(dx * p.nz - dz * p.nx) < 0.5 && Math.abs(dx * p.nx + dz * p.nz) < 2.8) step = j;   // derselbe Knoten, aber breiter oder schmaler: Absatz
      }
      if (hit >= 0) { if (f && f.d > 0.4 && !T[hit][1]) this._cheek(p, f, true); return; }
      this._stop(p, f, true); if (step > i) { const o = T[step][0]; this._face(p, o, Math.min(this.hAt(p.x, p.z), this.hAt(o.x, o.z)) - 0.6, -0.03, [-p.nz, 0, p.nx], this.struct); }
    });
  }

  // Außenkante eines Gehwegs: kurze Böschung bis auf das Gelände, damit dort keine Stufe steht
  rim(P) {
    const D = P.map(p => p.y - this.hAt(p.x + p.nx * 0.6, p.z + p.nz * 0.6)); let pa = null, fa = null, last = 0, on = false;
    const even = (a, b) => { const l = Math.hypot(P[b].x - P[a].x, P[b].z - P[a].z) || 1; for (let i = a + 1; i < b; i++) { const t = Math.hypot(P[i].x - P[a].x, P[i].z - P[a].z) / l; if (Math.abs(D[a] + (D[b] - D[a]) * t - D[i]) > 0.1) return false; } return true; };   // steigt oder fällt das Gelände daneben gleichmäßig?
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; if (pa && i < P.length - 1 && straight(P, last, i + 1) && even(last, i + 1)) continue;   // gerade Stücke bis 13 m in einem Stück
      const f = this._lip(p, D[i]), l = pa ? Math.hypot(p.x - pa.x, p.z - pa.z) : 0;
      if (fa && f && !(fa.flat && f.flat) && l > 0.02 && (l < 3 || this._free((pa.x + pa.nx * fa.o + p.x + p.nx * f.o) / 2, (pa.z + pa.nz * fa.o + p.z + p.nz * f.o) / 2, p.y, 0.15))) { if (!on && fa.d > 0.15) this._cheek(pa, fa, false); this._slope(pa, p, fa, f, 0.2); on = true; }
      else if (on && pa) { if (fa.d > 0.15) this._cheek(pa, fa, false); on = false; }
      pa = p; fa = f; last = i;
    }
    if (on && fa.d > 0.15) this._cheek(pa, fa, false);   // Enden schließen
  }

  // Ende eines Belags zwischen zwei Fahrbahnen (gore.js): Böschung von der Kante a–b in Richtung (nx, nz) ins Gelände
  tip(a, b, nx, nz) { const P = [a, b].map(p => ({ x: p[0], y: p[1], z: p[2], nx, nz })), F = P.map(p => { const h = this.hAt(p.x + nx * 1.6, p.z + nz * 1.6); return { o: 1.6, y: Math.min(p.y - 0.05, h - 0.12), d: p.y - h }; }); if (F[0].d > 0.02 || F[1].d > 0.02) this._slope(P[0], P[1], F[0], F[1]); }

  // d: So hoch liegt der Rand über dem Gelände. flat: fast eben, dort läuft die Böschung des Nachbarpunkts aus
  _lip(p, d) {
    if (d > 1.6) return null; const flat = d < 0.08, o = Math.max(0.45, Math.min(2.6, d * 1.9)); for (const q of [0.4, 1]) if (!this._free(p.x + p.nx * o * q, p.z + p.nz * o * q, p.y, 0.15)) return null;   // auch keine eigene Fahrbahn (spitze Ecken)
    return { o, y: Math.min(p.y - 0.05, this.hAt(p.x + p.nx * o, p.z + p.nz * o) - 0.06), d, flat };
  }

  _slope(a, b, fa, fb, drive = 1) {
    const s = this.soil, A = [a.x, a.y - 0.03, a.z], B = [b.x, b.y - 0.03, b.z], C = [b.x + b.nx * fb.o, fb.y, b.z + b.nz * fb.o], D = [a.x + a.nx * fa.o, fa.y, a.z + a.nz * fa.o];
    const no = (p, f) => { const g = Math.max(0, p.y - f.y) / f.o * Math.min(1, 0.35 + Math.max(0, f.d) * 0.5), l = Math.hypot(g, 1); return [p.nx * g / l, 1 / l, p.nz * g / l]; }, na = no(a, fa), nb = no(b, fb);
    const v = (p, q) => s.v(p[0], p[1], p[2], q[0], q[1], q[2], 0, 0, 1, 1, 1), i0 = v(A, na), i1 = v(B, nb), i2 = v(C, nb), i3 = v(D, na); s.i.push(i0, i1, i2, i0, i2, i3);
    if (fa.d > drive || fb.d > drive) this.quads.push(...A, ...B, ...C, ...D);   // auch für die Fahrphysik
    if (fa.d > 0.1 || fb.d > 0.1) this.skin.push(...A, ...B, ...C, ...D);
  }

  // Abschluss einer Böschung quer zur Straße: Beton neben einer Mauer oder Brücke, sonst Erde
  _cheek(p, f, hard) {
    const s = hard ? this.struct : this.soil, WALL = hard ? CONC : [1, 1, 1], g = Math.min(this.hAt(p.x, p.z), f.y) - 0.6, tx = -p.nz, tz = p.nx; if (hard) s.mat = M.CONCRETE;
    const i0 = s.v(p.x, p.y - 0.05, p.z, tx, 0, tz, 0, 0, ...WALL), i1 = s.v(p.x + p.nx * f.o, f.y, p.z + p.nz * f.o, tx, 0, tz, 0, 0, ...WALL), i2 = s.v(p.x, g, p.z, tx, 0, tz, 0, 0, ...WALL); s.i.push(i0, i1, i2);
  }

  _wall(a, b, rails) {
    const s = this.struct, ga = this.hAt(a.x + a.nx * 0.3, a.z + a.nz * 0.3), gb = this.hAt(b.x + b.nx * 0.3, b.z + b.nz * 0.3), H = Math.max(a.y - ga, b.y - gb); if (H < 0.25) return 0; s.mat = M.CONCRETE;
    // mitten zwischen zwei Fahrbahnen: nur die senkrechte Kante, ohne Abdeckung und Geländer
    if (H < STEP && (this._beside(a) || this._beside(b))) { this._face({ x: a.x + a.nx * 0.02, y: a.y, z: a.z + a.nz * 0.02 }, { x: b.x + b.nx * 0.02, y: b.y, z: b.z + b.nz * 0.02 }, Math.min(ga, gb) - 0.6, 0.002, [(a.nx + b.nx) / 2, 0, (a.nz + b.nz) / 2], s); return 3; }
    const l = Math.hypot(b.x - a.x, b.z - a.z), nx = (a.nx + b.nx) / 2, nz = (a.nz + b.nz) / 2, q = [[a, Math.min(ga, a.y) - 0.8], [b, Math.min(gb, b.y) - 0.8]];
    const v = (p, y) => s.v(p.x + p.nx * 0.25, y, p.z + p.nz * 0.25, nx, 0, nz, 0, 0, ...WALL), i0 = v(a, q[0][1]), i1 = v(b, q[1][1]), i2 = v(b, b.y + 0.12), i3 = v(a, a.y + 0.12); s.i.push(i0, i1, i2, i0, i2, i3);
    // Kappe
    const c = (p, o, y, n) => s.v(p.x + p.nx * o, y, p.z + p.nz * o, ...n, 0, 0, ...CAP), U = [0, 1, 0], I = [-nx, 0, -nz]; let j0 = c(a, 0.02, a.y + 0.12, U), j1 = c(b, 0.02, b.y + 0.12, U), j2 = c(b, 0.34, b.y + 0.12, U), j3 = c(a, 0.34, a.y + 0.12, U); s.i.push(j0, j1, j2, j0, j2, j3);
    j0 = c(a, 0.02, a.y - 0.06, I); j1 = c(b, 0.02, b.y - 0.06, I); j2 = c(b, 0.02, b.y + 0.12, I); j3 = c(a, 0.02, a.y + 0.12, I); s.i.push(j0, j1, j2, j0, j2, j3);
    if (!rails || H < 1.2 || l < 0.4) return 2; s.mat = M.METAL; const R = (p, y) => [p.x + p.nx * 0.18, p.y + y, p.z + p.nz * 0.18], m = Math.max(1, Math.round(l / 2.4)), A = R(a, 0), B = R(b, 0);
    beam(s, R(a, 1.1), R(b, 1.1), 0.06, 0.06, RAIL, null); beam(s, R(a, 0.62), R(b, 0.62), 0.04, 0.05, RAIL, null);
    for (let k = 0; k < m; k++) { const f = k / m, x = A[0] + (B[0] - A[0]) * f, y = A[1] + (B[1] - A[1]) * f, z = A[2] + (B[2] - A[2]) * f; beam(s, [x, y + 0.1, z], [x, y + 1.1, z], 0.05, 0.05, POST, [nx, nz]); } return 2;
  }
}

// Liegt nahe (x, z) ein Gleis auf gleicher oder tieferer Ebene? (Böschungen decken keine Gleise zu)
export function railAt(edges) {
  const g = new RectGrid(30); for (const e of edges) if (!e.tunnel) for (let i = 0; i < e.x.length - 1; i++) g.add(Math.min(e.x[i], e.x[i + 1]) - 3, Math.min(e.z[i], e.z[i + 1]) - 3, Math.max(e.x[i], e.x[i + 1]) + 3, Math.max(e.z[i], e.z[i + 1]) + 3, [e, i]);
  return (x, z, y) => { const c = g.at(x, z); if (c) for (const [e, i] of c) { const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], l2 = dx * dx + dz * dz, t = l2 > 0 ? Math.max(0, Math.min(1, ((x - e.x[i]) * dx + (z - e.z[i]) * dz) / l2)) : 0; if (Math.hypot(e.x[i] + dx * t - x, e.z[i] + dz * t - z) < 2.4 && e.h[i] < y + 2) return true; } return false; };
}
