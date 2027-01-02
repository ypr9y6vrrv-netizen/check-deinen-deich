// Tunnelröhren, die zusammenlaufen (Einfahrt, Gabelung, Richtungsfahrbahnen): Die tiefere Decke endet an der Wand der höheren
// Röhre, darüber schließt eine Schürze bis zu deren Decke. So ragt nichts in den Lichtraum
import { trimmedAxis, axisVectors } from './junctions.js';
import { tubeHeight, cutTriangle } from './terrain.js';
import { RectGrid } from './plots.js';

// Höhe der gezeichneten Fahrbahn über der Achse: Rampen liegen unter der Hauptfahrbahn
export const liftOf = (pr) => 0.06 + (pr.rank - (pr.ramp ? 3 : 0)) * 0.012;

export class Bores {
  constructor(edges) {
    this.g = new RectGrid(24);
    for (const e of edges) {
      if (e.brunnel !== 'tunnel') continue;
      const G = trimmedAxis(e), n = G.x.length; if (n < 2 || G.cum[n - 1] < 0.05) continue;
      const V = axisVectors(G, e.trimA > 0.01 ? null : e.tanA, e.trimB > 0.01 ? null : e.tanB), w = e.prof.width / 2 + 1, top = liftOf(e.prof) + tubeHeight(e) - 0.1;
      for (let i = 0; i < n - 1; i++) {
        const dx = G.x[i + 1] - G.x[i], dz = G.z[i + 1] - G.z[i], L = Math.hypot(dx, dz); if (L < 0.05) continue;
        const side = (j, s) => [G.x[j] + V.rx[j] * w * V.sc[j] * s, G.z[j] + V.rz[j] * w * V.sc[j] * s], q = [side(i, -1), side(i + 1, -1), side(i + 1, 1), side(i, 1)];
        const B = { e, x: G.x[i], z: G.z[i], dx: dx / L, dz: dz / L, w, a0: 0, a1: L, h0: G.h[i], h1: G.h[i + 1], c0: G.h[i] + top, c1: G.h[i + 1] + top, x0: Math.min(...q.map(p => p[0])), x1: Math.max(...q.map(p => p[0])), z0: Math.min(...q.map(p => p[1])), z1: Math.max(...q.map(p => p[1])) };
        if (q.every((p, a) => { const r = q[(a + 1) & 3], t = q[(a + 2) & 3]; return (r[0] - p[0]) * (t[1] - r[1]) - (r[1] - p[1]) * (t[0] - r[0]) > 0; })) B.q = q;
        this.g.add(B.x0, B.z0, B.x1, B.z1, B);
      }
    }
  }
  // Röhren anderer Tunnel, die in das Viereck Q (Ecken [x, y, z]) ragen; h = Höhe der eigenen Fahrbahn in der Mitte
  near(Q, e, h) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, mx = 0, mz = 0; for (const p of Q) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); mx += p[0] / Q.length; mz += p[2] / Q.length; }
    const c = this.g.c, out = new Set();
    for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) for (const B of this.g.m.get(i * 65536 + j) || []) {
      if (B.e === e || out.has(B) || B.x1 < x0 || B.x0 > x1 || B.z1 < z0 || B.z0 > z1) continue;
      const a = Math.max(0, Math.min(1, ((mx - B.x) * B.dx + (mz - B.z) * B.dz) / B.a1)); const y = B.h0 + (B.h1 - B.h0) * a; if (Math.abs(y - h) < 2.6) { out.add(B); B.y = y; }
    }
    return out;
  }
  // Teile der Fläche Q außerhalb der Nachbarröhren (Decke: nur soweit deren Decke höher liegt)
  cut(Q, near) {
    if (!near.size) return [Q];
    return [[Q[0], Q[1], Q[2]], [Q[0], Q[2], Q[3]]].flatMap(T => cutTriangle(T, near) || [T]);
  }
}
