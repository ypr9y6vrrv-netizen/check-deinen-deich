// Deiche: Erdkörper mit ebener Krone und flachen Böschungen entlang der Deichlinien der Karte (src/world/deiche.js).
//  1. planDikes: Stützpunkte alle 14 m, Höhe der Krone aus Klasse, Gewässer in der Nähe und Höhendaten. Alles hängt nur von der Lage ab,
//     Nachbarkacheln rechnen also dasselbe
//  2. lift: Straßen, die auf dem Deich verlaufen, liegen auf seiner Krone; Abzweige bekommen Rampen (net.js). Wo die Karte keinen Deich
//     einzeichnet, verrät ihn oft der Straßenname (Lekdijk, Hausdeich …): namedDikes hebt solche Straßen auf einen Damm
//  3. trim: Den verwaschenen Buckel der Höhendaten auf den Deichkörper zurechtstutzen (terrain.js)
//  4. feet, build: Böschungsfüße im gezeichneten Gelände, Durchfahrten mit Wangenmauern, wo eine Straße quert, Flächen für die Fahrphysik
import { TILE_M, hash32 } from '../shared/geo.js';
import { ensureDem, demHeight } from './dem.js';
import { RectGrid } from './plots.js';
import { M } from '../shared/surf.js';

const STEP = 14, RAND = 620, KRONE = 1.5, FLACH = 3, STEIL = 1.3, WEIT = 48;   // Stützpunktabstand, Planung über die Kachel hinaus, halbe Kronenbreite, Böschung 1 : 3 bis 1 : 1,3, größter Abstand des Fußes (m)
const CONC = [0.72, 0.71, 0.68], CAP = [0.8, 0.79, 0.76], BRICK = [0.56, 0.33, 0.27];
const lerp = (a, i, t) => a[i] + (a[i + 1] - a[i]) * t;

export async function planDikes(L, { tx, ty, s, levels, far }) {
  if (!L || !L.length) return null; const S = TILE_M * s, u = S / 2048, mx0 = tx * TILE_M, my0 = ty * TILE_M, rand = far ? 60 : RAND, step = far ? STEP * 2 : STEP, C = [];
  for (const l of L) {
    const p = l.p, n = p.length / 2, D = new Float64Array(n); D[0] = l.a * u; for (let i = 1; i < n; i++) D[i] = D[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]) * u;
    const at = []; if (l.von) at.push(D[0]); for (let q = Math.ceil(D[0] / step); q * step < D[n - 1]; q++) if (!(l.von && q * step < D[0] + step * 0.4) && !(l.bis && q * step > D[n - 1] - step * 0.4)) at.push(q * step); if (l.bis) at.push(D[n - 1]); if (at.length < 2) continue;
    let k = 0, X = [], Z = []; for (const d of at) { while (k < n - 2 && D[k + 1] < d) k++; const t = Math.max(0, Math.min(1, (d - D[k]) / (D[k + 1] - D[k] || 1))); X.push((p[k * 2] + (p[k * 2 + 2] - p[k * 2]) * t) * u); Z.push((p[k * 2 + 1] + (p[k * 2 + 3] - p[k * 2 + 1]) * t) * u); }
    for (let q = 0; q < 2; q++) { const m = (A) => A.map((v, i) => i && i < A.length - 1 ? (A[i - 1] + 2 * v + A[i + 1]) / 4 : v); X = m(X); Z = m(Z); }   // Knicke runden
    // nur Abschnitte nahe der Kachel
    for (let i = 0; i < X.length;) {
      const near = (i) => X[i] > -rand && Z[i] > -rand && X[i] < S + rand && Z[i] < S + rand; if (!near(i)) { i++; continue; } let j = i; while (j + 1 < X.length && near(j + 1)) j++;
      if (j > i) C.push({ id: l.c, k: l.k, von: l.von && i === 0, bis: l.bis && j === X.length - 1, x: X.slice(i, j + 1), z: Z.slice(i, j + 1), d: at.slice(i, j + 1), n: j - i + 1 }); i = j + 1;
    }
  }
  if (!C.length) return null; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const c of C) for (let i = 0; i < c.n; i++) { x0 = Math.min(x0, c.x[i]); x1 = Math.max(x1, c.x[i]); z0 = Math.min(z0, c.z[i]); z1 = Math.max(z1, c.z[i]); }
  await ensureDem(mx0 + (x0 - 60) / s, my0 + (z0 - 60) / s, mx0 + (x1 + 60) / s, my0 + (z1 + 60) / s);
  return new Dikes(C, S, (x, z) => demHeight(mx0 + x / s, my0 + z / s), levels, far, step, mx0 * s, my0 * s);
}

// Wie viel offenes Wasser liegt ringsum (0 … etwa 40 von 64 Prüfpunkten)? An großen Flüssen und am Meer stehen hohe Deiche. W: water.js, Levels
function openWater(W, S, x, z) {
  if (!W || !W.art) return 0; const P = (W.W - 2) / (W.far ? 1 : 3); let n = 0;
  for (let q = 0; q < 16; q++) for (const r of [60, 130, 220, 330]) {
    const a = q * Math.PI / 8 + r, i = Math.floor(((x + Math.cos(a) * r) / S + W.o) * P) + 1, j = Math.floor(((z + Math.sin(a) * r) / S + W.o) * P) + 1; if (i < 0 || j < 0 || i >= W.W || j >= W.W) continue;
    const k = j * W.W + i, d = W.kind[k]; if (W.art[k] > 1 && d !== 3) n += d === 5 ? 1.6 : 1;
  }
  return n;
}

// Straßen, die nach einem Deich heißen: Name endet auf Deich, Dijk, Dyke … (nicht „Am Deich“, „Hinterm Deich“, „Deichstraße“)
const WORT = /(deich|dijk|\bdike|dyke|\blevee|\bdigue|\bargine|\bdige)(?:[ -](?:west|oost|noord|zuid|nord|süd|ost|links|rechts|[a-z]{1,2}))?$/i, NEBEN = /^(am|an|hinter|hinterm|unter|unterm|vor|vorm|beim|bei|zum|zur|achter|onder|langs|bij|naast|van|old|alte?r?)\b/i;
export const dikeName = (n) => !!n && WORT.test(n) && !NEBEN.test(n);
// tiles: [{ T, ox, oz }] (net.js), k: Meter je Kacheleinheit, ground(x, z): Höhendaten, levels: Gewässer, dikes: eingezeichnete Deiche. Ergebnis: { lift(net, F) } oder null
export function namedDikes(tiles, { k, S, ground, levels, dikes }) {
  const g = new RectGrid(40), O = []; let any = false;
  for (const { T, ox, oz } of tiles) {
    for (const f of T.layers.transportation_name ? T.layers.transportation_name.features : []) if (f.type === 2 && f.geom && !/motorway|trunk|path|rail|transit|ferry|aerialway/.test(f.props.class) && dikeName(f.props.name)) for (const p of f.geom) for (let i = 2; i < p.length; i += 2) {
      const ax = p[i - 2] * k + ox, az = p[i - 1] * k + oz, dx = p[i] * k + ox - ax, dz = p[i + 1] * k + oz - az, l = Math.hypot(dx, dz); if (l < 0.5) continue; any = true; g.add(Math.min(ax, ax + dx) - 6, Math.min(az, az + dz) - 6, Math.max(ax, ax + dx) + 6, Math.max(az, az + dz) + 6, [ax, az, dx / l, dz / l, l]);
    }
    // In der Innenstadt ist der alte Deich längst eine gewöhnliche Straße
    for (const f of T.layers.place ? T.layers.place.features : []) if (f.type === 1 && f.geom && (f.props.class === 'city' || f.props.class === 'town')) O.push([f.geom[0][0] * k + ox, f.geom[0][1] * k + oz, f.props.class === 'city' ? 1500 : 450]);
  }
  if (!any) return null;
  return { lift(net, F) {
    const P = {}, on = (x, z, dx, dz) => { for (const q of g.at(x, z) || []) { const u = (x - q[0]) * q[2] + (z - q[1]) * q[3]; if (u > -4 && u < q[4] + 4 && Math.abs((x - q[0]) * q[3] - (z - q[1]) * q[2]) < 5 && Math.abs(q[2] * dx + q[3] * dz) > 0.9) return true; } return false; };
    for (const e of net.E) {
      if (e.kind || e.br || e.dk || !(e.a0 < e.a1)) continue; const y = new Float64Array(e.m + 1).fill(NaN); let n = 0;
      for (let i = 0; i <= e.m; i++) {
        net.at(e, i * e.ds, P); const { x, z, dx, dz } = P; if (!on(x, z, dx, dz) || O.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2]) || (dikes && dikes.near(x, z, 45))) continue;
        const side = (q) => Math.min(ground(x - dz * 24 * q, z + dx * 24 * q), ground(x - dz * 38 * q, z + dx * 38 * q)), a = side(-1), b = side(1); y[i] = Math.max(Math.min(a, b) + 1.7 + 3 * Math.min(1, openWater(levels, S, x, z) / 13), Math.max(a, b) + 0.5, ground(x, z)); n++;
      }
      if (n * e.ds < 40 && n <= e.m) continue; if (!n) continue; e.dk = new Uint8Array(e.m + 1);
      for (let i = 0; i <= e.m; i++) if (y[i] === y[i]) { let v = 0, w = 0; for (let j = Math.max(0, i - 6); j <= Math.min(e.m, i + 6); j++) if (y[j] === y[j]) { const q = 7 - Math.abs(j - i); v += y[j] * q; w += q; } F.set(e.p0 + i, v / w + 0.3); e.dk[i] = 1; }
    }
  } };
}

// Gleitendes Mittel über ± r Punkte
const glatt = (a, r) => { const n = a.length, o = new Float64Array(n); for (let i = 0; i < n; i++) { let v = 0, m = 0; for (let j = Math.max(0, i - r); j <= Math.min(n - 1, i + r); j++) { const w = r + 1 - Math.abs(j - i); v += a[j] * w; m += w; } o[i] = v / m; } return o; };

class Dikes {
  constructor(C, S, dem, levels, far, step, wx, wz) {
    this.C = C; this.S = S; this.dem = dem; this.W = levels; this.far = far; this.wx = wx; this.wz = wz; const r = far ? 4 : 8;
    // Dichtes Netz aus vielen Deichen (Reisfelder, Teichwirtschaft): Das sind nur niedrige Dämme zwischen den Feldern
    const N = new Map(), fach = (x, z) => [Math.floor((wx + x) / 200), Math.floor((wz + z) / 200)]; for (const c of C) for (let i = 0; i < c.n; i++) { const [a, b] = fach(c.x[i], c.z[i]), k = a * 1048576 + b; let q = N.get(k); if (!q) N.set(k, q = new Set()); q.add(c.id); }
    const klein = (x, z) => { const [a, b] = fach(x, z), q = new Set(); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const v of N.get((a + i) * 1048576 + b + j) || []) q.add(v); return Math.max(0.32, Math.min(1, 1 - (q.size - 7) / 10)); };
    for (const c of C) {
      const n = c.n, T = c.tx = new Float64Array(n), U = c.tz = new Float64Array(n);
      for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = c.x[b] - c.x[a], dz = c.z[b] - c.z[a], l = Math.hypot(dx, dz) || 1; T[i] = dx / l; U[i] = dz / l; }
      const ax = new Float64Array(n), gl = new Float64Array(n), gr = new Float64Array(n), H = new Float64Array(n), F = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const side = (sd) => { let m = Infinity; for (const o of [26, 40]) m = Math.min(m, dem(c.x[i] - U[i] * o * sd, c.z[i] + T[i] * o * sd)); return m; };
        ax[i] = dem(c.x[i], c.z[i]); gl[i] = side(-1); gr[i] = side(1);
        H[i] = c.k > 9 ? (c.k - 10) / 10 : c.k === 1 ? 6.2 : c.k === 2 ? 2.4 : c.k === 3 ? 1.9 : 2.2 + 3.6 * Math.min(1, openWater(levels, S, c.x[i], c.z[i]) / 13);
        F[i] = c.k ? 1 : klein(c.x[i], c.z[i]); H[i] *= F[i];
        const b = ax[i] - Math.max(gl[i], gr[i]); if (c.k < 10 && b > 1.2) H[i] = Math.max(H[i], Math.min(7, b * 1.35));   // was die Höhendaten vom Deich zeigen, ist nur ein Teil seiner Höhe
      }
      const K = glatt(ax.map((a, i) => Math.max(Math.min(gl[i], gr[i]) + H[i], Math.max(gl[i], gr[i]) + 0.8 * F[i], a)), r);
      c.gl = glatt(gl, r >> 1); c.gr = glatt(gr, r >> 1); c.y = K; c.wl = new Float64Array(n).fill(KRONE); c.wr = new Float64Array(n).fill(KRONE); c.H = H;
    }
    this._index(); this._enden(step);
  }

  _index() { const g = this.g = new RectGrid(40); for (const c of this.C) for (let i = 0; i < c.n - 1; i++) g.add(Math.min(c.x[i], c.x[i + 1]) - WEIT, Math.min(c.z[i], c.z[i + 1]) - WEIT, Math.max(c.x[i], c.x[i + 1]) + WEIT, Math.max(c.z[i], c.z[i + 1]) + WEIT, [c, i]); }

  // Alle Deichstücke nahe (x, z): fn(c, i, t, Abstand mit Vorzeichen, rechts positiv)
  _each(x, z, fn) {
    const L = this.g.at(x, z); if (!L) return;
    for (const [c, i] of L) {
      const ax = c.x[i], az = c.z[i], dx = c.x[i + 1] - ax, dz = c.z[i + 1] - az, l2 = dx * dx + dz * dz || 1, q = ((x - ax) * dx + (z - az) * dz) / l2; if ((q < -0.02 && i === 0) || (q > 1.02 && i === c.n - 2)) continue;
      const t = q < 0 ? 0 : q > 1 ? 1 : q, ex = x - ax - dx * t, ez = z - az - dz * t; fn(c, i, t, Math.hypot(ex, ez) * (ez * dx - ex * dz >= 0 ? 1 : -1));
    }
  }

  // Freie Enden laufen flach aus; wo ein anderer Deich anschließt, geht die Krone in ihn über
  _enden(step) {
    const zu = (x, z, c, i0) => { let hit = null; this._each(x, z, (d, i, t, o) => { if (Math.abs(o) < 14 && (d !== c || Math.abs(d.d[i] - c.d[i0]) > 90) && (!hit || Math.abs(o) < hit.o)) hit = { o: Math.abs(o), y: lerp(d.y, i, t) }; }); return hit; }, A = [];
    for (const c of this.C) for (const e of [0, 1]) if (e ? c.bis : c.von) { const i = e ? c.n - 1 : 0; A.push([c, e, zu(c.x[i], c.z[i], c, i)]); }
    for (const [c, e, h] of A) {
      const n = c.n, at = (q) => e ? n - 1 - q : q, i0 = at(0), len = h ? 60 : Math.max(30, 10 * (c.y[i0] - Math.max(c.gl[i0], c.gr[i0]))), dy = h ? h.y - c.y[i0] : 0;
      for (let q = 0; q < n; q++) { const i = at(q), f = Math.min(1, Math.abs(c.d[i] - c.d[i0]) / len); if (f >= 1) break; if (h) c.y[i] += dy * (1 - f); else { const g = Math.max(c.gl[i], c.gr[i]); if (c.y[i] > g) c.y[i] = g - 0.3 + (c.y[i] - g + 0.3) * f * (2 - f); } }
    }
    void step;
  }

  // Straßen am Deich: Höhenpunkt → Sollhöhe (F). Auf der Krone liegen sie auf ihr (e.dk 1), dicht daneben auf einer Berme, die der Böschung
  // genug Platz lässt (2); quert eine den Deich, fährt sie über ihn hinweg (3). Die Rampen legt net.js an
  lift(net, F) {
    const P = {};
    for (const e of net.E) {
      if (e.kind || e.br || !(e.a0 < e.a1)) continue; const Y = new Float64Array(e.m + 1).fill(NaN), A = new Uint8Array(e.m + 1); let any = false;
      for (let i = 0; i <= e.m; i++) {
        net.at(e, i * e.ds, P); let y = -Infinity, k = 0; this._each(P.x, P.z, (c, q, t, o) => {
          const a = Math.abs(o); if (a > e.hw + 14) return; const cy = lerp(c.y, q, t) + 0.3, para = Math.abs(lerp(c.tx, q, t) * P.dx + lerp(c.tz, q, t) * P.dz) > 0.84; let v, w;
          if (!para) { if (a > 2.5 + e.ds / 2) return; v = cy; w = 3; } else if (a < e.hw + 3.2) { v = cy; w = 1; } else { v = cy - (a - e.hw - 2.2) / STEIL; w = 2; }
          if (v > y) { y = v; k = w; }
        });
        if (k && (k === 1 || y > this.trim(P.x, P.z, this.dem(P.x, P.z)) + 0.3)) { Y[i] = y; A[i] = k; any = true; }
      }
      if (!any) continue; const dk = new Uint8Array(e.m + 1); let hit = false;
      for (let i = 0; i <= e.m;) {
        if (!A[i]) { i++; continue; } let j = i, last = i, over = A[i] === 3; while (j < e.m && (j + 1 - last) * e.ds < 24) { j++; if (A[j]) { last = j; if (A[j] === 3) over = true; } }
        const len = (last - i) * e.ds, rand = i === 0 || last === e.m; if (over || len >= 45 || (rand && len >= Math.min(18, e.L * 0.6))) { hit = true; for (let q = i, k = A[i]; q <= last; q++) { k = A[q] || k; dk[q] = k; if (A[q]) F.set(e.p0 + q, Y[q]); } } i = last + 1;
      }
      if (hit) e.dk = dk;
    }
  }
  // Verläuft bei (x, z) ein eingezeichneter Deich?
  near(x, z, r) { let hit = false; this._each(x, z, (c, i, t, o) => { if (Math.abs(o) < r) hit = true; }); return hit; }

  // Krone unter den fertigen Straßen: genau unter der Fahrbahn und so breit wie sie. Wo eine Straße den Deich quert, senkt sie sich bis auf deren Höhe
  roads(L) {
    const g = new RectGrid(24), X = []; let any = false;
    for (const e of L) if (e.dk) for (let i = 0; i < e.x.length - 1; i++) if (e.dk[i] && e.dk[i + 1]) {
      if (e.dk[i] === 3 || e.dk[i + 1] === 3) X.push([e, i]); if (e.dk[i] !== 1 || e.dk[i + 1] !== 1) continue; any = true; const r = e.prof.width / 2 + 8; g.add(Math.min(e.x[i], e.x[i + 1]) - r, Math.min(e.z[i], e.z[i + 1]) - r, Math.max(e.x[i], e.x[i + 1]) + r, Math.max(e.z[i], e.z[i + 1]) + r, [e, i]);
    }
    if (!any && !X.length) return; for (const c of this.C) c.D = new Float64Array(c.n).fill(NaN);
    if (any) for (const c of this.C) {
      const n = c.n, on = c.on = new Uint8Array(n); let some = false;
      for (let i = 0; i < n; i++) {
        let y = Infinity; for (const [e, k] of g.at(c.x[i], c.z[i]) || []) {
          const dx = e.x[k + 1] - e.x[k], dz = e.z[k + 1] - e.z[k], l2 = dx * dx + dz * dz || 1, q = ((c.x[i] - e.x[k]) * dx + (c.z[i] - e.z[k]) * dz) / l2; if (q < -0.6 || q > 1.6) continue; const t = Math.max(0, Math.min(1, q));
          const o = -(e.x[k] + dx * t - c.x[i]) * c.tz[i] + (e.z[k] + dz * t - c.z[i]) * c.tx[i], hw = e.prof.width / 2; if (Math.abs(o) > hw + 4.5) continue; const w = hw + (e.walk ? e.walk.tw || 0 : 0) + 1.1;
          y = Math.min(y, e.h[k] + (e.h[k + 1] - e.h[k]) * t - 0.3); c.wl[i] = Math.max(c.wl[i], w - o); c.wr[i] = Math.max(c.wr[i], w + o); on[i] = 1;
        }
        if (y < Infinity) { c.D[i] = y - c.y[i]; some = true; }
      }
      if (some) for (const w of [c.wl, c.wr]) { const v = Float64Array.from(w); for (let i = 0; i < n; i++) w[i] = Math.max(v[i], ((v[i - 1] ?? v[i]) + (v[i + 1] ?? v[i])) / 2); }
    }
    // Überfahrten: Die Krone senkt oder hebt sich dort, wo die Straßenachse sie schneidet, auf Straßenhöhe
    for (const [e, k] of X) {
      const ax = e.x[k], az = e.z[k], dx = e.x[k + 1] - ax, dz = e.z[k + 1] - az, seen = new Set(); for (let q = 0; q <= 1; q += 0.5) for (const h of this.g.at(ax + dx * q, az + dz * q) || []) {
        if (seen.has(h)) continue; seen.add(h); const [c, i] = h, ex = c.x[i + 1] - c.x[i], ez = c.z[i + 1] - c.z[i], det = dx * ez - dz * ex; if (Math.abs(det) < 1e-6) continue; const px = c.x[i] - ax, pz = c.z[i] - az, u = (px * ez - pz * ex) / det, t = (px * dz - pz * dx) / det; if (u < 0 || u > 1 || t < 0 || t > 1) continue;
        const d = e.h[k] + (e.h[k + 1] - e.h[k]) * u - 0.3 - lerp(c.y, i, t); if (Math.abs(d) > 2) continue; for (const j of [i, i + 1]) if (c.D[j] !== c.D[j] || (!(c.on && c.on[j]) && d < c.D[j])) c.D[j] = d;
      }
    }
    for (const c of this.C) {
      const n = c.n, D = c.D; let a = -1; if (!D.some(v => v === v)) continue;
      for (let i = 0; i <= n; i++) {   // dazwischen gleichmäßig, dahinter über 80 m auslaufend
        if (i < n && D[i] !== D[i]) continue; const m = i - a - 1; if (m > 0) for (let q = 1; q <= m; q++) { const j = a + q, u = a >= 0 ? D[a] : 0, v = i < n ? D[i] : 0, fa = a >= 0 ? Math.max(0, 1 - q / 6) : 0, fb = i < n ? Math.max(0, 1 - (m + 1 - q) / 6) : 0; c.y[j] += a >= 0 && i < n && m < 12 ? u + (v - u) * q / (m + 1) : u * fa + v * fb; } a = i;
      }
      for (let i = 0; i < n; i++) if (D[i] === D[i]) c.y[i] += D[i];
    }
  }

  // Platz neben dem Deich. roads: alle Fahrbahnen (auch dicht hinter der Grenze), rails: Gleise, plots: Häuser. Zwischen zwei Straßen ist der Deich
  // nur so hoch, wie seine Böschungen dort Platz haben
  space({ roads = [], rails = [], plots }) {
    const K = this.kor = new RectGrid(16), bei = this.bei = new RectGrid(24); this.plots = plots;
    // Fahrbahnen, die nicht auf der Krone liegen: Quert eine den Deich, bleibt ihr Streifen frei; daneben wird die Böschung steiler
    const seg = (x, z, h, i, hw, kind) => {
      const dx = x[i + 1] - x[i], dz = z[i + 1] - z[i], l = Math.hypot(dx, dz); if (l < 0.05) return; const ux = dx / l, uz = dz / l, mx = (x[i] + x[i + 1]) / 2, mz = (z[i] + z[i + 1]) / 2; let near = false; this._each(mx, mz, () => { near = true; }); if (!near) return;
      const e = 0.4 + hw * 0.22, P = [[-e, -hw], [l + e, -hw], [l + e, hw], [-e, hw]].map(([a, o]) => [x[i] + ux * a - uz * o, z[i] + uz * a + ux * o]), q = { P, ax: x[i], az: z[i], ux, uz, l, hw, ha: h[i], hb: h[i + 1], kind }; const X = P.map(p => p[0]), Z = P.map(p => p[1]); q.x0 = Math.min(...X); q.x1 = Math.max(...X); q.z0 = Math.min(...Z); q.z1 = Math.max(...Z);
      K.add(q.x0, q.z0, q.x1, q.z1, q); bei.add(q.x0 - 2, q.z0 - 2, q.x1 + 2, q.z1 + 2, q);
    };
    for (const e of roads) if (e.brunnel !== 'tunnel') for (let i = 0; i < e.x.length - 1; i++) if (!(e.dk && e.dk[i] === 1 && e.dk[i + 1] === 1)) seg(e.x, e.z, e.h, i, e.prof.width / 2 + (e.walk ? (e.walk.tw || 0) + (e.walk.park ? 2.2 : 0) : 0) + 0.35, 0);
    for (const e of rails) if (!e.tunnel && e.h) for (let i = 0; i < e.x.length - 1; i++) seg(e.x, e.z, e.h, i, 2.5, 1);
    for (const c of this.C) {
      const n = c.n, Y = Float64Array.from(c.y); let any = false;
      for (let i = 0; i < n; i++) { if (c.on && c.on[i]) continue; let y = c.y[i]; const lo = Math.max(c.gl[i], c.gr[i]) + 0.7; for (const sd of [-1, 1]) { const w = (sd < 0 ? c.wl : c.wr)[i]; for (let o = w + 0.6; o < 14; o += 0.8) { const h = this._hit(c, i, sd, o, y - (o - w) / STEIL); if (h === null) continue; const v = h + Math.max(0, o - 0.9 - w) / STEIL; if (v < y - 0.1) { y = v; any = true; } break; } } Y[i] = Math.min(c.y[i], Math.max(y, lo)); }
      if (!any) continue; for (let i = 1; i < n; i++) Y[i] = Math.min(Y[i], Math.max(Y[i - 1] + 1.3, c.on && c.on[i] ? c.y[i] : 0)); for (let i = n - 2; i >= 0; i--) Y[i] = Math.min(Y[i], Math.max(Y[i + 1] + 1.3, c.on && c.on[i] ? c.y[i] : 0)); c.y = Y;
    }
  }
  // Hindernis neben dem Deich beim Abstand o auf der Seite sd, das tiefer liegt als y: Höhe der Fahrbahn (oder des Bodens am Haus), sonst null
  _hit(c, i, sd, o, y) {
    const x = c.x[i] - c.tz[i] * sd * o, z = c.z[i] + c.tx[i] * sd * o; let r = null; if (this.plots && this.plots.at(x, z)) r = sd < 0 ? c.gl[i] : c.gr[i];
    else for (const q of this.bei.at(x, z) || []) if (Math.abs(q.ux * c.tx[i] + q.uz * c.tz[i]) > 0.72) { const a = (x - q.ax) * q.ux + (z - q.az) * q.uz, b = Math.abs((z - q.az) * q.ux - (x - q.ax) * q.uz), h = q.ha + (q.hb - q.ha) * Math.max(0, Math.min(1, a / q.l)) - 0.35; if (a > -1 && a < q.l + 1 && b < q.hw + 0.4 && h < y - 0.1) { r = h; break; } }
    return r;
  }

  // Geländehöhe h (Höhendaten) am Punkt (x, z), höchstens knapp unter dem Deichkörper und daneben auf der Höhe des Umlands
  trim(x, z, h) {
    let lim = Infinity; this._each(x, z, (c, i, t, o) => { const a = Math.abs(o); if (a > WEIT - 2) return; const y = lerp(c.y, i, t) - Math.max(0, a - lerp(o < 0 ? c.wl : c.wr, i, t)) / FLACH - 0.4, g = lerp(o < 0 ? c.gl : c.gr, i, t); lim = Math.min(lim, Math.max(y, g) + Math.max(0, a - 26) * 0.3); });
    return lim < h ? lim : h;
  }

  // Böschungsfüße. ground: gezeichnetes Gelände
  feet(ground) {
    const S = this.S, low = this.low = (x, z) => x >= 0 && z >= 0 && x <= S && z <= S ? ground(x, z) : this.trim(x, z, this.dem(x, z)) - 0.15;
    for (const c of this.C) {
      const n = c.n; for (const sd of [-1, 1]) {
        const w = sd < 0 ? c.wl : c.wr, N = new Float64Array(n), f = new Float64Array(n), yf = new Float64Array(n);
        for (let i = 0; i < n; i++) {
          const nx = -c.tz[i] * sd, nz = c.tx[i] * sd, y = c.y[i]; N[i] = FLACH; if (this.far) continue;
          for (let o = w[i] + 0.6; o < WEIT - 6; o += 1.2) {
            const g = low(c.x[i] + nx * o, c.z[i] + nz * o), v = y - (o - w[i]) / FLACH; if (v <= g) break; const h = this._hit(c, i, sd, o, v); if (h === null) continue;
            N[i] = Math.max(STEIL, Math.min(FLACH, (o - 0.7 - w[i]) / Math.max(0.5, y - Math.max(g, h)))); break;
          }
        }
        for (let q = 0; q < 2; q++) { for (let i = 1; i < n; i++) N[i] = Math.min(N[i], N[i - 1] + 0.4); for (let i = n - 2; i >= 0; i--) N[i] = Math.min(N[i], N[i + 1] + 0.4); }
        for (let i = 0; i < n; i++) {
          const nx = -c.tz[i] * sd, nz = c.tx[i] * sd, y = c.y[i], w0 = w[i], m = N[i]; let o0 = w0, g0 = y - low(c.x[i] + nx * w0, c.z[i] + nz * w0); f[i] = w0 + 0.4; if (g0 <= 0) { yf[i] = y - 0.35; continue; }
          f[i] = WEIT - 3; for (let o = w0 + 0.8; o < WEIT - 2; o += 1.1) { const g = y - (o - w0) / m - low(c.x[i] + nx * o, c.z[i] + nz * o); if (g <= 0) { f[i] = o0 + (o - o0) * g0 / (g0 - g); break; } o0 = o; g0 = g; } f[i] = Math.max(f[i] + 0.5, w0 + 0.4); yf[i] = y - (f[i] - w0) / m;
        }
        if (sd < 0) { c.fl = f; c.yl = yf; } else { c.fr = f; c.yr = yf; }
      }
    }
    return this;
  }

  // Höhe der Deichoberfläche an (x, z); −Infinity: kein Deich (auch in den Durchfahrten)
  at(x, z) {
    let r = -Infinity; this._each(x, z, (c, i, t, o) => { const a = Math.abs(o), L = o < 0, w = lerp(L ? c.wl : c.wr, i, t), f = lerp(L ? c.fl : c.fr, i, t); if (a > f) return; const y = lerp(c.y, i, t), v = a <= w ? y : y + (lerp(L ? c.yl : c.yr, i, t) - y) * (a - w) / (f - w || 1); if (v > r) r = v; });
    if (r > -Infinity) for (const q of this.kor.at(x, z) || []) { const a = (x - q.ax) * q.ux + (z - q.az) * q.uz, b = Math.abs((z - q.az) * q.ux - (x - q.ax) * q.uz); if (b < q.hw && a > -0.5 && a < q.l + 0.5 && q.ha + (q.hb - q.ha) * Math.max(0, Math.min(1, a / q.l)) < r - 0.05) return -Infinity; }
    return r;
  }
  // Liegt (x, z) auf einem Deich (rand: so weit über den Fuß hinaus)?
  on(x, z, rand = 0) { let r = false; this._each(x, z, (c, i, t, o) => { if (!r && Math.abs(o) < lerp(o < 0 ? c.fl : c.fr, i, t) + rand && lerp(c.y, i, t) > lerp(o < 0 ? c.yl : c.yr, i, t) + 0.5) r = true; }); return r; }

  // Grundriss der Deichstücke nahe der Kachel als Vierecke [x, z, …]. art 0: bis zum Fuß, 1: obere Hälfte der Böschungen und Krone
  *shapes(art = 0) {
    const S = this.S, p = (c, i, o) => [c.x[i] - c.tz[i] * o, c.z[i] + c.tx[i] * o], w = (f, k) => art ? k + (f - k) * 0.5 : f + 1;
    for (const c of this.C) for (let i = 0, j = 1; j < c.n; i++, j++) {
      if (Math.max(c.x[i], c.x[j]) < -WEIT || Math.max(c.z[i], c.z[j]) < -WEIT || Math.min(c.x[i], c.x[j]) > S + WEIT || Math.min(c.z[i], c.z[j]) > S + WEIT) continue;
      yield [...p(c, i, -w(c.fl[i], c.wl[i])), ...p(c, j, -w(c.fl[j], c.wl[j])), ...p(c, j, w(c.fr[j], c.wr[j])), ...p(c, i, w(c.fr[i], c.wr[i]))];
    }
  }

  // Körper bauen. soil: Boden mit der Kacheltextur, st: Bauwerke (null: ferne Kachel), banks, skin: Vierecke für Fahrphysik und Beläge, coll: Hindernisse
  build({ soil, st = null, banks = null, skin = null, coll = null }) {
    const S = this.S; let n = 0; soil.mat = M.GRASS;
    for (const c of this.C) for (let i = 0; i < c.n - 1; i++) {
      const p = (k, o, y) => [c.x[k] - c.tz[k] * o, y, c.z[k] + c.tx[k] * o, 0], j = i + 1, FL = [p(i, -c.fl[i], c.yl[i]), p(j, -c.fl[j], c.yl[j])], KL = [p(i, -c.wl[i], c.y[i]), p(j, -c.wl[j], c.y[j])], KR = [p(i, c.wr[i], c.y[i]), p(j, c.wr[j], c.y[j])], FR = [p(i, c.fr[i], c.yr[i]), p(j, c.fr[j], c.yr[j])];
      const mx = (c.x[i] + c.x[j]) / 2, mz = (c.z[i] + c.z[j]) / 2, own = mx >= 0 && mz >= 0 && mx < S && mz < S, R = [FL, KL, KR, FR].flat(), X = R.map(q => q[0]), Z = R.map(q => q[2]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z); if (!own && (x1 < 0 || z1 < 0 || x0 > S || z0 > S)) continue;
      const cor = []; if (st || banks) { const seen = new Set(), k = this.kor.c; for (let a = Math.floor(x0 / k); a <= Math.floor(x1 / k); a++) for (let b = Math.floor(z0 / k); b <= Math.floor(z1 / k); b++) for (const q of this.kor.m.get(a * 65536 + b) || []) if (!seen.has(q) && q.x0 < x1 && q.x1 > x0 && q.z0 < z1 && q.z1 > z0) { seen.add(q); cor.push(q); } }
      const tx = (c.tx[i] + c.tx[j]) / 2, tz = (c.tz[i] + c.tz[j]) / 2, slope = (sd, f, w, yf) => { const g = ((c.y[i] - yf[i]) / (f[i] - w[i]) + (c.y[j] - yf[j]) / (f[j] - w[j])) / 2, l = Math.hypot(g, 1); return [-tz * sd * g / l, 1 / l, tx * sd * g / l]; };
      for (const [q, N, dy] of [[[FL[0], FL[1], KL[1], KL[0]], slope(-1, c.fl, c.wl, c.yl), Math.max(c.y[i] - c.yl[i], c.y[j] - c.yl[j])], [[KL[0], KL[1], KR[1], KR[0]], [0, 1, 0], 9], [[KR[0], KR[1], FR[1], FR[0]], slope(1, c.fr, c.wr, c.yr), Math.max(c.y[i] - c.yr[i], c.y[j] - c.yr[j])]]) {
        if (dy < 0.36) continue; let L = [q.map(v => v.slice())]; for (const k of cor) { const o = []; for (const g of L) minus(g, k, o); L = o; if (!L.length) break; }
        for (const g of L) {
          if (own) { this._poly(soil, g, N); n++; if (st) for (let a = 0; a < g.length; a++) if (g[a][3]) this._wall(st, coll, g[a], g[(a + 1) % g.length], cor); }
          if (banks) for (let a = 1; a + 1 < g.length; a += 2) { const A = g[0], B = g[a], D = g[a + 1], E = g[Math.min(a + 2, g.length - 1)], v = [A[0], A[1], A[2], B[0], B[1], B[2], D[0], D[1], D[2], E[0], E[1], E[2]]; banks.push(...v); if (skin) skin.push(...v); }
        }
      }
    }
    return n;
  }
  _poly(b, g, N) {
    const id = g.map(p => b.v(p[0], p[1], p[2], N[0], N[1], N[2], 0, 0, 1, 1, 1)); let s = 0; for (let i = 0; i < g.length; i++) { const p = g[i], q = g[(i + 1) % g.length]; s += p[0] * q[2] - q[0] * p[2]; }
    for (let i = 1; i + 1 < g.length; i++) if (s > 0) b.i.push(id[0], id[i + 1], id[i]); else b.i.push(id[0], id[i], id[i + 1]);
  }
  // Wange an einer Durchfahrt: Mauer von der Straße bis zur Deichoberfläche mit Abdeckplatte
  _wall(st, coll, a, b, cor) {
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); if (l < 0.05) return; const mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2; let nx = dz / l, nz = -dx / l, hit = null;
    for (const s of [1, -1]) { for (const q of cor) { const x = mx + nx * s * 0.25, z = mz + nz * s * 0.25, u = (x - q.ax) * q.ux + (z - q.az) * q.uz, v = Math.abs((z - q.az) * q.ux - (x - q.ax) * q.uz); if (q.cut && v < q.hw - 0.02 && u > -0.4 - q.hw * 0.22 && u < q.l + 0.4 + q.hw * 0.22) { hit = [q, s]; break; } } if (hit) break; } if (!hit) return; nx *= hit[1]; nz *= hit[1];
    const q = hit[0], road = (x, z) => q.ha + (q.hb - q.ha) * Math.max(0, Math.min(1, ((x - q.ax) * q.ux + (z - q.az) * q.uz) / q.l)), ya = Math.min(road(a[0], a[2]), this.low(a[0], a[2])) - 0.7, yb = Math.min(road(b[0], b[2]), this.low(b[0], b[2])) - 0.7, H = Math.max(a[1] - ya, b[1] - yb) - 0.7; if (H < 0.12) return;
    const br = hash32(Math.round((this.wx + mx) / 300), Math.round((this.wz + mz) / 300), 5) < 0.6, col = br ? BRICK : CONC, up = H > 0.7 ? 0.14 : 0.02; st.mat = br ? M.BRICK : M.CONCRETE; const v = (p, y, o, N, c, u, w) => st.v(p[0] + nx * o, y, p[2] + nz * o, ...N, u, w, ...c);
    const N = [nx, 0, nz], F = [v(a, ya, 0, N, col, 0, 0), v(b, yb, 0, N, col, l, 0), v(b, b[1] + up, 0, N, col, l, b[1] - yb), v(a, a[1] + up, 0, N, col, 0, a[1] - ya)]; st.i.push(F[0], F[1], F[2], F[0], F[2], F[3]); if (H < 0.7) return;
    st.mat = M.CONCRETE; const U = [0, 1, 0], G = [v(a, a[1] + up, 0.05, U, CAP, 0, 0), v(b, b[1] + up, 0.05, U, CAP, l, 0), v(b, b[1] + up, -0.4, U, CAP, l, 0.45), v(a, a[1] + up, -0.4, U, CAP, 0, 0.45)], I = [-nx, 0, -nz], J = [v(a, a[1] - 0.2, -0.4, I, CAP, 0, 0), v(b, b[1] - 0.2, -0.4, I, CAP, l, 0), v(b, b[1] + up, -0.4, I, CAP, l, 0.3), v(a, a[1] + up, -0.4, I, CAP, 0, 0.3)]; for (const Q of [G, J]) st.i.push(Q[0], Q[1], Q[2], Q[0], Q[2], Q[3]);
    if (coll && H > 0.9) { const k = 0.3; coll.off.push(coll.pts.length / 2); coll.pts.push(a[0], a[2], b[0], b[2], b[0] - nx * k, b[2] - nz * k, a[0] - nx * k, a[2] - nz * k); coll.h.push(Math.min(ya, yb) + 0.4, Math.max(a[1], b[1]) + 0.1); }
  }
}

// Konvexes Vieleck g (Ecken [x, y, z, Schnittkante?]) ohne den Streifen einer Fahrbahn k; liegt die Fahrbahn dort auf dem Deich, bleibt es ganz
function minus(g, k, out) {
  let mx = 0, my = 0, mz = 0; for (const p of g) { mx += p[0]; my += p[1]; mz += p[2]; } mx /= g.length; my /= g.length; mz /= g.length; void mx; void mz;
  // Höhe der Fahrbahn an den Ecken gegen die Oberfläche: nur schneiden, wo sie tiefer liegt
  let deep = false; for (const p of g) { const a = Math.max(0, Math.min(k.l, (p[0] - k.ax) * k.ux + (p[2] - k.az) * k.uz)); if (k.ha + (k.hb - k.ha) * a / k.l < p[1] - 0.04) deep = true; } if (!deep) { out.push(g); return; }
  const P = k.P; let rest = g, cut = false; const parts = [];
  for (let i = 0; i < 4 && rest; i++) {
    const a = P[i], b = P[(i + 1) % 4], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, f = (p) => ((p[0] - a[0]) * dz - (p[2] - a[1]) * dx) / l;   // > 0: außen
    const n = rest.length, s = rest.map(f), A = [], B = []; let inn = false, outer = false; for (const v of s) { if (v < -0.01) inn = true; else if (v > 0.01) outer = true; }
    if (!inn) { rest = null; break; } if (!outer) continue;   // ganz außen: nichts zu schneiden (das Vieleck bleibt, siehe unten)
    for (let q = 0; q < n; q++) {
      const r = (q + 1) % n, u = s[q], v = s[r], p = rest[q]; if (u <= 0) A.push(p); if (u >= 0) B.push(p.slice());
      if ((u < 0 && v > 0) || (u > 0 && v < 0)) { const t = u / (u - v), o = rest[r], c = [p[0] + (o[0] - p[0]) * t, p[1] + (o[1] - p[1]) * t, p[2] + (o[2] - p[2]) * t]; A.push([...c, u < 0 ? 0 : p[3]]); B.push([...c, u < 0 ? p[3] : 1]); }
    }
    parts.push(B); rest = A.length > 2 ? A : null; cut = true;
  }
  if (!rest) { out.push(g); return; }   // berührt den Streifen nicht
  void cut; k.cut = true; for (const p of parts) if (p.length > 2 && area(p) > 0.02) out.push(p);
}
const area = (g) => { let s = 0; for (let i = 0; i < g.length; i++) { const p = g[i], q = g[(i + 1) % g.length]; s += p[0] * q[2] - q[0] * p[2]; } return Math.abs(s) / 2; };
