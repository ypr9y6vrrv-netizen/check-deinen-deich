// Werkzeuge für realistische Fahrzeugdetails:
// - Projector: legt 2D-Formen (Lichter, Einlässe, Fugen, Lackflächen) passgenau auf gewölbte Flächen
// - Formen-Helfer (abgerundete Rechtecke, Ellipsen, Linienzüge als dünne Streifen)
// - loft / extrude / airfoil: einfache 3D-Bauteile (Hutzen, Spiegel, Finnen, Flügelprofile)
import * as THREE from 'three';

// Blickrichtungen: u/v = Bildkoordinaten, d = Tiefenachse, s = Strahlrichtung entlang d
export const VIEWS = {
  front: { u: 0, v: 1, d: 2, s: 1 },   // von vorn (z klein) nach hinten
  rear: { u: 0, v: 1, d: 2, s: -1 },   // von hinten (z groß) nach vorn
  side: { u: 2, v: 1, d: 0, s: -1 },   // von rechts (x groß) nach links; links = gespiegelt
  top: { u: 0, v: 2, d: 1, s: -1 },    // von oben nach unten
  bottom: { u: 0, v: 2, d: 1, s: 1 },
};

export class Projector {
  constructor(geos) {
    const P = [], N = [];
    for (const g of geos) {
      if (!g.attributes.normal) g.computeVertexNormals();
      const pos = g.attributes.position.array, nor = g.attributes.normal.array;
      const idx = g.index ? g.index.array : null;
      const n = idx ? idx.length : pos.length / 3;
      for (let i = 0; i < n; i++) {
        const k = idx ? idx[i] : i;
        P.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
        N.push(nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2]);
      }
    }
    this.P = new Float32Array(P); this.N = new Float32Array(N); this.nt = P.length / 9;
    this.grids = {};
  }

  // Dreieck entfernen bzw. ergänzen (Öffnungen in der Karosserie); add liefert seine Nummer
  kill(t) { this.P.fill(0, t * 9, t * 9 + 9); }
  add(p, n) {
    const t = this.nt++, o = t * 9;
    if (o + 9 > this.P.length) for (const k of ['P', 'N']) { const q = new Float32Array(Math.ceil(this[k].length * 1.4) + 900); q.set(this[k]); this[k] = q; }
    this.P.set(p, o); this.N.set(n, o);
    for (const view in this.grids) {
      const G = this.grids[view], V = G.V, u = [p[V.u], p[3 + V.u], p[6 + V.u]], v = [p[V.v], p[3 + V.v], p[6 + V.v]], c = (x, m) => Math.max(0, Math.min(m - 1, Math.floor(x / G.cs)));
      const i0 = c(Math.min(...u) - G.u0, G.nu), i1 = c(Math.max(...u) - G.u0, G.nu), j0 = c(Math.min(...v) - G.v0, G.nv), j1 = c(Math.max(...v) - G.v0, G.nv);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = i + j * G.nu; (G.cells[q] || (G.cells[q] = [])).push(t); }
    }
    return t;
  }

  _grid(view) {
    if (this.grids[view]) return this.grids[view];
    const V = VIEWS[view], P = this.P, cs = 0.04;
    let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity;
    for (let i = 0; i < this.nt * 9; i += 3) {
      const u = P[i + V.u], v = P[i + V.v];
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    const nu = Math.ceil((u1 - u0) / cs) + 1, nv = Math.ceil((v1 - v0) / cs) + 1;
    const cells = new Array(nu * nv);
    for (let t = 0; t < this.nt; t++) {
      const o = t * 9;
      let a0 = Infinity, b0 = Infinity, a1 = -Infinity, b1 = -Infinity;
      for (let k = 0; k < 3; k++) {
        const u = P[o + k * 3 + V.u], v = P[o + k * 3 + V.v];
        if (u < a0) a0 = u; if (u > a1) a1 = u; if (v < b0) b0 = v; if (v > b1) b1 = v;
      }
      const i0 = Math.floor((a0 - u0) / cs), i1 = Math.floor((a1 - u0) / cs), j0 = Math.floor((b0 - v0) / cs), j1 = Math.floor((b1 - v0) / cs);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = i + j * nu; (cells[c] || (cells[c] = [])).push(t); }
    }
    return (this.grids[view] = { V, u0, v0, cs, nu, nv, cells });
  }

  // Erster Treffer eines Strahls; liefert Punkt und interpolierte Normale
  hit(view, u, v) {
    const G = this._grid(view), V = G.V, P = this.P, N = this.N;
    const iu = Math.floor((u - G.u0) / G.cs), iv = Math.floor((v - G.v0) / G.cs);
    if (iu < 0 || iv < 0 || iu >= G.nu || iv >= G.nv) return null;
    const list = G.cells[iu + iv * G.nu];
    if (!list) return null;
    let best = -1, bestK = Infinity, b1 = 0, b2 = 0, b3 = 0;
    for (const t of list) {
      const o = t * 9;
      const au = P[o + V.u], av = P[o + V.v], bu = P[o + 3 + V.u], bv = P[o + 3 + V.v], cu = P[o + 6 + V.u], cv = P[o + 6 + V.v];
      const det = (bv - cv) * (au - cu) + (cu - bu) * (av - cv);
      if (Math.abs(det) < 1e-12) continue;
      const l1 = ((bv - cv) * (u - cu) + (cu - bu) * (v - cv)) / det;
      const l2 = ((cv - av) * (u - cu) + (au - cu) * (v - cv)) / det;
      const l3 = 1 - l1 - l2;
      if (l1 < -1e-7 || l2 < -1e-7 || l3 < -1e-7) continue;
      const d = l1 * P[o + V.d] + l2 * P[o + 3 + V.d] + l3 * P[o + 6 + V.d];
      const key = V.s > 0 ? d : -d;
      if (key < bestK) { bestK = key; best = t; b1 = l1; b2 = l2; b3 = l3; }
    }
    if (best < 0) return null;
    const o = best * 9;
    const p = [0, 0, 0], n = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      p[k] = b1 * P[o + k] + b2 * P[o + 3 + k] + b3 * P[o + 6 + k];
      n[k] = b1 * N[o + k] + b2 * N[o + 3 + k] + b3 * N[o + 6 + k];
    }
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    n[0] /= l; n[1] /= l; n[2] /= l;
    return { p, n };
  }

  // 2D-Formen auf die Fläche legen. shapes: [[u,v],...] oder { outer, holes }
  // opts: off (Abstand über der Fläche), maxLen (Unterteilung), fit (größte Kantenlänge im Raum), mirror (x spiegeln; Seitenansicht: beide Seiten)
  decal(view, shapes, opts = {}) {
    const off = opts.off ?? 0.004, maxLen = opts.maxLen ?? 0.05;
    const mirror = opts.mirror ?? (view === 'side' || view === 'top');
    const pos = [], nor = [], uvs = [];
    // Texturkoordinaten: Bildkoordinaten in Metern, oder auf ein Rechteck [u0, v0, w, h] normiert
    const R = opts.uvRect;
    const uvOf = (q) => R ? [(q[0] - R[0]) / R[2], (q[1] - R[1]) / R[3]] : [q[0], q[1]];
    const cache = new Map();
    const proj = (q) => {
      const key = q[0].toFixed(5) + ',' + q[1].toFixed(5);
      if (cache.has(key)) return cache.get(key);
      const h = this.hit(view, q[0], q[1]);
      cache.set(key, h);
      return h;
    };
    for (const sh of (Array.isArray(shapes) && Array.isArray(shapes[0]) && typeof shapes[0][0] === 'number' ? [shapes] : shapes)) {
      const outer = sh.outer || sh, holes = sh.holes || [];
      for (const tri of triangulate(outer, holes)) {
        const list = subdivide(tri, maxLen);
        // opts.fit: an stark gekrümmten Stellen weiter teilen, bis die Kanten auch im Raum kurz genug sind
        for (let i = 0; i < list.length; i++) {
          const tr = list[i], h = tr.map(proj);
          if (!h[0] || !h[1] || !h[2]) continue;
          if (opts.fit && list.length < 4000) {
            const l = [0, 1, 2].map(k => Math.hypot(h[k].p[0] - h[(k + 1) % 3].p[0], h[k].p[1] - h[(k + 1) % 3].p[1], h[k].p[2] - h[(k + 1) % 3].p[2])), m = Math.max(...l), k = l.indexOf(m);
            if (m > opts.fit && Math.sqrt(dist2(tr[k], tr[(k + 1) % 3])) > 0.004) { const a = tr[k], b = tr[(k + 1) % 3], c = tr[(k + 2) % 3], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; list.push([a, mid, c], [mid, b, c]); continue; }
          }
          const v = h.map(x => [x.p[0] + x.n[0] * off, x.p[1] + x.n[1] * off, x.p[2] + x.n[2] * off]);
          // Ausrichtung nach der Flächennormale
          const ax = v[1][0] - v[0][0], ay = v[1][1] - v[0][1], az = v[1][2] - v[0][2];
          const bx = v[2][0] - v[0][0], by = v[2][1] - v[0][1], bz = v[2][2] - v[0][2];
          const fx = ay * bz - az * by, fy = az * bx - ax * bz, fz = ax * by - ay * bx;
          const nx = h[0].n[0] + h[1].n[0] + h[2].n[0], ny = h[0].n[1] + h[1].n[1] + h[2].n[1], nz = h[0].n[2] + h[1].n[2] + h[2].n[2];
          const order = fx * nx + fy * ny + fz * nz >= 0 ? [0, 1, 2] : [0, 2, 1];
          for (const k of order) { pos.push(...v[k]); nor.push(...h[k].n); uvs.push(...uvOf(tr[k])); }
        }
      }
    }
    if (mirror) {
      const n = pos.length;
      for (let i = 0; i < n; i += 9) {
        // gespiegelt: x negieren, Reihenfolge umkehren
        for (const k of [0, 2, 1]) { pos.push(-pos[i + k * 3], pos[i + k * 3 + 1], pos[i + k * 3 + 2]); nor.push(-nor[i + k * 3], nor[i + k * 3 + 1], nor[i + k * 3 + 2]); uvs.push(uvs[(i / 3 + k) * 2], uvs[(i / 3 + k) * 2 + 1]); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    return g;
  }
}

// ---------- Dreiecke

function signedArea(pts) { let a = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += (pts[j][0] - pts[i][0]) * (pts[j][1] + pts[i][1]); return a / 2; }

export function triangulate(outer, holes = []) {
  let o = outer.slice();
  if (o.length > 2 && dist2(o[0], o[o.length - 1]) < 1e-12) o.pop();
  if (signedArea(o) < 0) o.reverse();
  const hs = holes.map(h => { const c = h.slice(); return signedArea(c) > 0 ? c.reverse() : c; });
  const all = [...o, ...hs.flat()];
  const faces = THREE.ShapeUtils.triangulateShape(o.map(p => new THREE.Vector2(p[0], p[1])), hs.map(h => h.map(p => new THREE.Vector2(p[0], p[1]))));
  return faces.map(f => [all[f[0]], all[f[1]], all[f[2]]]);
}
const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

// Längste Kante halbieren, bis alle Kanten kurz genug sind
function subdivide(tri, maxLen, depth = 0) {
  const l = [dist2(tri[0], tri[1]), dist2(tri[1], tri[2]), dist2(tri[2], tri[0])];
  const m = Math.max(...l);
  if (m <= maxLen * maxLen || depth > 12) return [tri];
  const k = l.indexOf(m), a = tri[k], b = tri[(k + 1) % 3], c = tri[(k + 2) % 3];
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  return [...subdivide([a, mid, c], maxLen, depth + 1), ...subdivide([mid, b, c], maxLen, depth + 1)];
}

// ---------- Formen (Bildkoordinaten u, v)

export function rrect(cu, cv, w, h, r = 0, n = 4, rot = 0) {
  const hw = w / 2, hh = h / 2, rr = Math.min(r, hw, hh), pts = [];
  const corner = (x, y, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; pts.push([x + rr * Math.cos(a), y + rr * Math.sin(a)]); } };
  if (rr < 1e-4) pts.push([hw, -hh], [hw, hh], [-hw, hh], [-hw, -hh]);
  else { corner(hw - rr, -hh + rr, -Math.PI / 2); corner(hw - rr, hh - rr, 0); corner(-hw + rr, hh - rr, Math.PI / 2); corner(-hw + rr, -hh + rr, Math.PI); }
  return xf(pts, cu, cv, rot);
}
export function ell(cu, cv, ru, rv, n = 24, rot = 0) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pts.push([ru * Math.cos(a), rv * Math.sin(a)]); }
  return xf(pts, cu, cv, rot);
}
export function ring(cu, cv, r0, r1, n = 28) { return { outer: ell(cu, cv, r1, r1, n), holes: [ell(cu, cv, r0, r0, n).reverse()] }; }
// Parallelogramm/Trapez: Unterkante (u0..u1 bei v0), Oberkante (u2..u3 bei v1)
export function quad(a, b, c, d) { return [a, b, c, d]; }
function xf(pts, cu, cv, rot) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return pts.map(([x, y]) => [cu + x * c - y * s, cv + x * s + y * c]);
}
// Geschlossenen Linienzug glätten (Chaikin)
export function smooth(pts, it = 2, closed = true) {
  let p = pts;
  for (let k = 0; k < it; k++) {
    const q = [];
    const n = p.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = p[i], b = p[(i + 1) % n];
      q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    if (!closed) { q.unshift(p[0]); q.push(p[n - 1]); }
    p = q;
  }
  return p;
}
// Offener Linienzug als Streifen der Breite w (je Segment ein Viereck mit Überlappung an den Knicken)
export function stroke(pts, w) {
  const out = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const ex = dx / l * w * 0.3, ey = dy / l * w * 0.3;
    const nx = -dy / l * w / 2, ny = dx / l * w / 2;
    out.push([[a[0] - ex + nx, a[1] - ey + ny], [a[0] - ex - nx, a[1] - ey - ny], [b[0] + ex - nx, b[1] + ey - ny], [b[0] + ex + nx, b[1] + ey + ny]]);
  }
  return out;
}
// Bogen (für Linien)
export function arc(cu, cv, ru, rv, a0, a1, n = 16) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cu + ru * Math.cos(a), cv + rv * Math.sin(a)]); }
  return pts;
}
// Kubische Bézierkurve als Punkte
export function bez(p0, p1, p2, p3, n = 16) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    pts.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
  return pts;
}

// ---------- 3D-Bauteile

// Röhre aus Querschnitten (Superellipse) entlang z: sections [{ z, x, y, w, h, p }] (Mitte x/y, Halbachsen w/h)
export function loft(sections, n = 18, caps = true) {
  const pos = [], idx = [];
  const m = sections.length;
  for (const s of sections) {
    const p = s.p || 2.5;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      const X = s.w * Math.sign(c) * Math.abs(c) ** (2 / p), Y = s.h * Math.sign(sn) * Math.abs(sn) ** (2 / p);
      pos.push((s.x || 0) + X, s.y + Y, s.z);
    }
  }
  for (let j = 0; j + 1 < m; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + (i + 1) % n, c = (j + 1) * n + i, d = (j + 1) * n + (i + 1) % n;
    idx.push(a, c, b, b, c, d);
  }
  if (caps) {
    for (const [j, front] of [[0, true], [m - 1, false]]) {
      const s = sections[j], ci = pos.length / 3;
      pos.push(s.x || 0, s.y, s.z);
      for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; if (front) idx.push(ci, a, b); else idx.push(ci, b, a); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  orientOutward(g);
  g.computeVertexNormals();
  return g;
}

// Wicklung so drehen, dass die Normalen nach außen zeigen (geschlossene Körper)
function orientOutward(g) {
  const p = g.attributes.position.array, ix = g.index.array;
  let cx = 0, cy = 0, cz = 0; const nv = p.length / 3;
  for (let i = 0; i < p.length; i += 3) { cx += p[i]; cy += p[i + 1]; cz += p[i + 2]; }
  cx /= nv; cy /= nv; cz /= nv;
  let vol = 0;
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3;
    const ax = p[a] - cx, ay = p[a + 1] - cy, az = p[a + 2] - cz, bx = p[b] - cx, by = p[b + 1] - cy, bz = p[b + 2] - cz, qx = p[c] - cx, qy = p[c + 1] - cy, qz = p[c + 2] - cz;
    vol += ax * (by * qz - bz * qy) - ay * (bx * qz - bz * qx) + az * (bx * qy - by * qx);
  }
  if (vol < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
}

// 2D-Form in der Seitenansicht (u = z, v = y) quer (entlang x) extrudiert; Mitte bei x
export function extrudeSide(pts, thick, x = 0, bevel = 0) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, thick - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 });
  // Form-x -> z, Form-y -> y, Extrusion -> x
  g.rotateY(-Math.PI / 2);
  g.translate(x + (thick - 2 * bevel) / 2, 0, 0);
  return g;
}
// 2D-Form in der Draufsicht (u = x, v = z) senkrecht (entlang y) extrudiert; Unterkante bei y
export function extrudeTop(pts, thick, y = 0) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 4 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  return g;
}
// 2D-Form in der Frontansicht (u = x, v = y) entlang z extrudiert; Vorderkante bei z
export function extrudeFront(pts, thick, z = 0) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, z);
  return g;
}

// Flügelprofil (Sehne entlang z, Vorderkante vorn = -z), Punkte für extrudeSide
export function airfoil(chord, thick = 0.12, camber = 0.04, n = 14, aoa = 0) {
  const up = [], lo = [];
  for (let i = 0; i <= n; i++) {
    const x = (1 - Math.cos(i / n * Math.PI)) / 2;
    const yt = 5 * thick * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    const yc = camber * (x < 0.4 ? (2 * 0.4 * x - x * x) / 0.16 : ((1 - 0.8) + 2 * 0.4 * x - x * x) / 0.36);
    up.push([x, yc + yt]); lo.push([x, yc - yt]);
  }
  const pts = [...up, ...lo.reverse().slice(1, -1)].map(([x, y]) => [(x - 0.35) * chord, -y * chord]);
  // Abtrieb: Profil umgedreht (Wölbung nach unten), Anstellwinkel
  const c = Math.cos(aoa), s = Math.sin(aoa);
  return pts.map(([z, y]) => [z * c - y * s, z * s + y * c]);
}
