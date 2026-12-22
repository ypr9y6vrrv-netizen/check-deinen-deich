// Straßenränder bis ins Gelände: Erdböschung mit dem Boden der Kachel (dieselbe Textur wie das Gelände), wo Platz ist, sonst
// Stützmauer mit Abdeckung und Geländer. Verglichen wird mit dem gezeichneten Gelände, nicht mit den Rohhöhen.
import { MeshBuf } from './meshbuf.js';
import { beam } from './bridges.js';
import { M } from '../shared/surf.js';
import { RectGrid } from './plots.js';

const WALL = [0.7, 0.69, 0.66], CAP = [0.8, 0.79, 0.76], RAIL = [0.62, 0.66, 0.69], POST = [0.5, 0.53, 0.56], NEAR = 2.5, MAX = 13, SLOPE = 0.62;   // Böschung 1 : 1,6

// Liegen die Punkte zwischen a und b (höchstens 13 m) auf einer Geraden?
function straight(P, a, b) {
  const p = P[a], q = P[b], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l > 13 || l < 0.02 || p.nx * q.nx + p.nz * q.nz < 0.998) return false;
  for (let i = a + 1; i < b; i++) { const o = P[i], t = ((o.x - p.x) * dx + (o.z - p.z) * dz) / (l * l); if (Math.abs((o.x - p.x) * dz - (o.z - p.z) * dx) / l > 0.02 || Math.abs(p.y + (q.y - p.y) * t - o.y) > 0.03) return false; }
  return true;
}

export class Verge {
  // hAt: gezeichnetes Gelände, wide: Fahrbahnen (großer Suchradius), plots: Grundstücke, rail(x, z): liegt dort ein Gleis?
  constructor({ struct, hAt, wide, plots, rail }) { this.struct = struct; this.hAt = hAt; this.wide = wide; this.plots = plots; this.rail = rail; this.soil = new MeshBuf(); this.quads = []; }

  // Darf an dieser Stelle eine Böschung liegen (keine Fahrbahn auf gleicher oder tieferer Ebene, kein Haus, kein Gleis)?
  _free(x, z, y) {
    if (this.plots.at(x, z) || (this.rail && this.rail(x, z, y))) return false; let ok = true;
    this.wide.each(x, z, (e, i, u, d, h) => { if (ok && h < y + 2 && d < e.prof.width / 2 + 0.5) ok = false; }); return ok;
  }
  // deep: auch Fahrbahnen im Einschnitt daneben, samt ihrer Stützmauer
  _road(x, z, y, deep = false) { let hit = false; this.wide.each(x, z, (e, i, u, d, h) => { if (h < y + 0.4 && (h > y - 3 ? d < e.prof.width / 2 + 0.05 : deep) && d < e.prof.width / 2 + (deep && h < y - 1.2 ? 0.75 : 0.05)) hit = true; }); return hit; }

  // Böschungsfuß für einen Randpunkt p { x, y, z, nx, nz (nach außen) }: { o, y, d } oder null (Mauer)
  _foot(p) {
    const t0 = this.hAt(p.x + p.nx * NEAR, p.z + p.nz * NEAR), d = p.y - t0;
    if (d < 1.55) {   // steiler, wo daneben eine andere Fahrbahn liegt
      let o = NEAR; while (o > 0.5 && (this._road(p.x + p.nx * o, p.z + p.nz * o, p.y, true) || this._road(p.x + p.nx * o * 0.55, p.z + p.nz * o * 0.55, p.y, true))) o *= 0.6;
      return { o, y: Math.min(p.y - 0.05, (o === NEAR ? t0 : this.hAt(p.x + p.nx * o, p.z + p.nz * o)) - 0.25), d };
    }
    for (let o = NEAR; o <= MAX; o += 0.75) { const x = p.x + p.nx * o, z = p.z + p.nz * o; if (!this._free(x, z, p.y)) return null; const t = this.hAt(x, z); if (p.y - t <= o * SLOPE) return { o: o + 0.4, y: this.hAt(x + p.nx * 0.4, z + p.nz * 0.4) - 0.25, d }; }
    return null;
  }

  // Reihe von Randpunkten; open(i): dort schließt eine andere Fahrbahn an (nichts bauen); rails: Geländer auf Mauern
  run(P, open = null, rails = true) {
    const n = P.length; if (n < 2) return; const F = P.map((p, i) => (open && open(i) ? false : this._foot(p)));
    for (let i = 0; i < n - 1; i++) {
      const a = P[i], b = P[i + 1], fa = F[i], fb = F[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z); if (fa === false || fb === false || l < 0.02) continue;
      if (l > 4 && this._road((a.x + b.x) / 2 + (a.nx + b.nx) * 0.4, (a.z + b.z) / 2 + (a.nz + b.nz) * 0.4, Math.max(a.y, b.y))) continue;   // Einmündung oder Kehre dazwischen
      if (fa && fb) { if (fa.d < 0.2 && fb.d < 0.2) continue; this._slope(a, b, fa, fb); } else { this._wall(a, b, rails); if (fa && fa.d > 0.4) this._cheek(a, fa); if (fb && fb.d > 0.4) this._cheek(b, fb); }
    }
  }

  // Außenkante eines Gehwegs: kurze Böschung bis auf das Gelände, damit dort keine Stufe steht
  rim(P) {
    let pa = null, fa = null, last = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; if (pa && i < P.length - 1 && straight(P, last, i + 1)) continue;   // gerade Stücke bis 13 m in einem Stück
      const f = this._lip(p), l = pa ? Math.hypot(p.x - pa.x, p.z - pa.z) : 0;
      if (fa && f && l > 0.02 && (l < 3 || this._free((pa.x + pa.nx * fa.o + p.x + p.nx * f.o) / 2, (pa.z + pa.nz * fa.o + p.z + p.nz * f.o) / 2, p.y))) this._slope(pa, p, fa, f, 0.2);
      pa = p; fa = f; last = i;
    }
  }

  _lip(p) {
    const d = p.y - this.hAt(p.x + p.nx * 0.6, p.z + p.nz * 0.6); if (d < 0.08 || d > 1.6) return null;
    const o = Math.max(0.45, Math.min(2.6, d * 1.9)); for (const q of [0.4, 1]) if (!this._free(p.x + p.nx * o * q, p.z + p.nz * o * q, p.y)) return null;   // auch keine eigene Fahrbahn (spitze Ecken)
    return { o, y: Math.min(p.y - 0.05, this.hAt(p.x + p.nx * o, p.z + p.nz * o) - 0.06), d };
  }

  _slope(a, b, fa, fb, drive = 1) {
    const s = this.soil, A = [a.x, a.y - 0.03, a.z], B = [b.x, b.y - 0.03, b.z], C = [b.x + b.nx * fb.o, fb.y, b.z + b.nz * fb.o], D = [a.x + a.nx * fa.o, fa.y, a.z + a.nz * fa.o];
    const no = (p, f) => { const g = Math.max(0, p.y - f.y) / f.o, l = Math.hypot(g, 1); return [p.nx * g / l, 1 / l, p.nz * g / l]; }, na = no(a, fa), nb = no(b, fb);
    const v = (p, q) => s.v(p[0], p[1], p[2], q[0], q[1], q[2], 0, 0, 1, 1, 1), i0 = v(A, na), i1 = v(B, nb), i2 = v(C, nb), i3 = v(D, na); s.i.push(i0, i1, i2, i0, i2, i3);
    if (fa.d > drive || fb.d > drive) this.quads.push(...A, ...B, ...C, ...D);   // auch für die Fahrphysik
  }

  // Abschluss einer Böschung, die in eine Mauer übergeht
  _cheek(p, f) {
    const s = this.struct, g = Math.min(this.hAt(p.x, p.z), f.y) - 0.6, tx = -p.nz, tz = p.nx; s.mat = M.CONCRETE;
    const i0 = s.v(p.x, p.y - 0.05, p.z, tx, 0, tz, 0, 0, ...WALL), i1 = s.v(p.x + p.nx * f.o, f.y, p.z + p.nz * f.o, tx, 0, tz, 0, 0, ...WALL), i2 = s.v(p.x, g, p.z, tx, 0, tz, 0, 0, ...WALL); s.i.push(i0, i1, i2);
  }

  _wall(a, b, rails) {
    const s = this.struct, ga = this.hAt(a.x + a.nx * 0.3, a.z + a.nz * 0.3), gb = this.hAt(b.x + b.nx * 0.3, b.z + b.nz * 0.3), H = Math.max(a.y - ga, b.y - gb); if (H < 0.25) return; s.mat = M.CONCRETE;
    const l = Math.hypot(b.x - a.x, b.z - a.z), nx = (a.nx + b.nx) / 2, nz = (a.nz + b.nz) / 2, q = [[a, Math.min(ga, a.y) - 0.8], [b, Math.min(gb, b.y) - 0.8]];
    const v = (p, y) => s.v(p.x + p.nx * 0.25, y, p.z + p.nz * 0.25, nx, 0, nz, 0, 0, ...WALL), i0 = v(a, q[0][1]), i1 = v(b, q[1][1]), i2 = v(b, b.y + 0.12), i3 = v(a, a.y + 0.12); s.i.push(i0, i1, i2, i0, i2, i3);
    // Kappe
    const c = (p, o, y, n) => s.v(p.x + p.nx * o, y, p.z + p.nz * o, ...n, 0, 0, ...CAP), U = [0, 1, 0], I = [-nx, 0, -nz]; let j0 = c(a, 0.02, a.y + 0.12, U), j1 = c(b, 0.02, b.y + 0.12, U), j2 = c(b, 0.34, b.y + 0.12, U), j3 = c(a, 0.34, a.y + 0.12, U); s.i.push(j0, j1, j2, j0, j2, j3);
    j0 = c(a, 0.02, a.y - 0.06, I); j1 = c(b, 0.02, b.y - 0.06, I); j2 = c(b, 0.02, b.y + 0.12, I); j3 = c(a, 0.02, a.y + 0.12, I); s.i.push(j0, j1, j2, j0, j2, j3);
    if (!rails || H < 1.2 || l < 0.4) return; s.mat = M.METAL; const R = (p, y) => [p.x + p.nx * 0.18, p.y + y, p.z + p.nz * 0.18], m = Math.max(1, Math.round(l / 2.4)), A = R(a, 0), B = R(b, 0);
    beam(s, R(a, 1.1), R(b, 1.1), 0.06, 0.06, RAIL, null); beam(s, R(a, 0.62), R(b, 0.62), 0.04, 0.05, RAIL, null);
    for (let k = 0; k < m; k++) { const f = k / m, x = A[0] + (B[0] - A[0]) * f, y = A[1] + (B[1] - A[1]) * f, z = A[2] + (B[2] - A[2]) * f; beam(s, [x, y + 0.1, z], [x, y + 1.1, z], 0.05, 0.05, POST, [nx, nz]); }
  }
}

// Liegt nahe (x, z) ein Gleis auf gleicher oder tieferer Ebene? (Böschungen decken keine Gleise zu)
export function railAt(edges) {
  const g = new RectGrid(30); for (const e of edges) if (!e.tunnel) for (let i = 0; i < e.x.length - 1; i++) g.add(Math.min(e.x[i], e.x[i + 1]) - 3, Math.min(e.z[i], e.z[i + 1]) - 3, Math.max(e.x[i], e.x[i + 1]) + 3, Math.max(e.z[i], e.z[i + 1]) + 3, [e, i]);
  return (x, z, y) => { const c = g.at(x, z); if (c) for (const [e, i] of c) { const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], l2 = dx * dx + dz * dz, t = l2 > 0 ? Math.max(0, Math.min(1, ((x - e.x[i]) * dx + (z - e.z[i]) * dz) / l2)) : 0; if (Math.hypot(e.x[i] + dx * t - x, e.z[i] + dz * t - z) < 2.4 && e.h[i] < y + 2) return true; } return false; };
}
