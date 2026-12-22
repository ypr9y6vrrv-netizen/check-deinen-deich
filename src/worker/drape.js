// Beläge genau auf das Gelände legen. Das Geländenetz knickt an seinen Maschenkanten: Ein ebenes Viereck darüber würde auf Kuppen vom
// Boden durchstoßen und in Senken schweben. Deshalb wird es entlang dieser Knicke und der Böschungen am Straßenrand geteilt.
import { cellIndex, cellsNear } from '../shared/grid.js';

const E = 1e-4;
// Konvexes Vieleck an der Geraden f = 0 teilen → [Teil mit f ≤ 0, Teil mit f ≥ 0]. Ecken: Zahlenfelder, deren Werte linear verlaufen
function halves(p, f) {
  const s = p.map(f), n = p.length; let lo = false, hi = false; for (const v of s) { if (v < -E) lo = true; else if (v > E) hi = true; }
  if (!lo || !hi) return hi ? [null, p] : [p, null];
  const A = [], B = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, u = s[i], v = s[j]; if (u <= E) A.push(p[i]); if (u >= -E) B.push(p[i]);
    if ((u < -E && v > E) || (u > E && v < -E)) { const t = u / (u - v), a = p[i], b = p[j], q = a.map((c, k) => c + (b[k] - c) * t); A.push(q); B.push(q); }
  }
  return [A.length > 2 ? A : null, B.length > 2 ? B : null];
}
// Teil eines Vielecks (Ecken [x, z, …]), der im Dreieck a b c (Ecken [x, z, …]) liegt; null: keiner
export function within(p, a, b, c) {
  const den = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(den) < 1e-4) return null; const sg = den > 0 ? 1 : -1;
  for (const [u, v] of [[a, b], [b, c], [c, a]]) { const dx = v[0] - u[0], dz = v[1] - u[1], l = Math.hypot(dx, dz) || 1; p = halves(p, (q) => ((q[0] - u[0]) * dz - (q[1] - u[1]) * dx) / l * sg)[0]; if (!p) return null; }
  return p;
}
const split = (L, f) => { const o = []; for (const p of L) for (const q of halves(p, f)) if (q) o.push(q); return o; };

export class Drape {
  // hAt: Geländehöhe, cs: Maschenweite des Geländes, skin: Böschungen (Vierecke, je 4 × x, y, z), size: Kachelbreite
  constructor(hAt, cs, skin, size) {
    const K = skin && skin.length ? skin : null; this.hAt = hAt; this.cs = cs; this.K = K;
    this.KI = K && cellIndex(size, 6, K.length / 12, (i, b) => { const o = i * 12; b[0] = Math.min(K[o], K[o + 3], K[o + 6], K[o + 9]); b[2] = Math.max(K[o], K[o + 3], K[o + 6], K[o + 9]); b[1] = Math.min(K[o + 2], K[o + 5], K[o + 8], K[o + 11]); b[3] = Math.max(K[o + 2], K[o + 5], K[o + 8], K[o + 11]); });
  }

  // Stücke eines Vielecks (Ecken [x, z, …eigene Werte]), über denen der Boden jeweils eben ist: Ecken [x, z, Bodenhöhe, …eigene Werte].
  // null: Der Boden darunter hat keinen Knick
  pieces(P, hAt = this.hAt) {
    const cs = this.cs; let L = [P.map(v => [v[0], v[1], 0, ...v.slice(2)])], x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, d0 = Infinity, d1 = -Infinity;
    for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); d0 = Math.min(d0, x + z); d1 = Math.max(d1, x + z); }
    for (let i = Math.floor(x0 / cs) + 1; i * cs < x1; i++) L = split(L, v => v[0] - i * cs);
    for (let i = Math.floor(z0 / cs) + 1; i * cs < z1; i++) L = split(L, v => v[1] - i * cs);
    for (let i = Math.floor(d0 / cs) + 1; i * cs < d1; i++) L = split(L, v => (v[0] + v[1] - i * cs) * 0.7071);
    const S = this.KI ? this._skins(x0, z0, x1, z1) : null; if (L.length < 2 && !S) return null;
    for (const p of L) for (const v of p) v[2] = hAt(v[0], v[1]);
    if (S) for (const t of S) { const N = []; for (const p of L) this._over(p, t, N); L = N; }
    return L;
  }

  // Dreiecke der Böschungen, die das Rechteck berühren
  _skins(x0, z0, x1, z1) {
    const { K, KI } = this, seen = new Set(), out = [];
    cellsNear(KI, (x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2, (i) => {
      if (seen.has(i)) return; seen.add(i); const o = i * 12;
      for (let k = 1; k < 3; k++) {
        const a = [K[o], K[o + 1], K[o + 2]], b = [K[o + k * 3], K[o + k * 3 + 1], K[o + k * 3 + 2]], c = [K[o + k * 3 + 3], K[o + k * 3 + 4], K[o + k * 3 + 5]];
        if (Math.min(a[0], b[0], c[0]) > x1 || Math.max(a[0], b[0], c[0]) < x0 || Math.min(a[2], b[2], c[2]) > z1 || Math.max(a[2], b[2], c[2]) < z0) continue;
        const ux = b[0] - a[0], uz = b[2] - a[2], vx = c[0] - a[0], vz = c[2] - a[2], den = ux * vz - vx * uz; if (Math.abs(den) < 1e-3) continue;
        const sg = den > 0 ? 1 : -1, side = (p, q) => { const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1; return (v) => ((v[0] - p[0]) * dz - (v[1] - p[2]) * dx) / l * sg; };   // ≤ 0: innen
        out.push({ E: [side(a, b), side(b, c), side(c, a)], y: (v) => { const px = v[0] - a[0], pz = v[1] - a[2]; return a[1] + ((px * vz - vx * pz) * (b[1] - a[1]) + (ux * pz - px * uz) * (c[1] - a[1])) / den; } });
      }
    });
    return out.length ? out : null;
  }

  // Wo die Böschung t über dem bisherigen Boden liegt, gilt ihre Höhe
  _over(p, t, out) {
    let q = p; const rest = []; for (const f of t.E) { const [a, b] = halves(q, f); if (b) rest.push(b); if (!a) { out.push(p); return; } q = a; }
    const [lo, hi] = halves(q, (v) => t.y(v) - v[2]); let m = 0; if (hi) for (const v of hi) m = Math.max(m, t.y(v) - v[2]);
    if (m < 0.01 || m > 5) { out.push(p); return; }
    out.push(...rest, hi.map(v => { const w = v.slice(); w[2] = t.y(v); return w; })); if (lo) out.push(lo);
  }
}
