// Bahnhöfe liegen waagerecht: Alle Gleise an den Bahnsteigen eines Bahnhofs und die Gleise dazwischen bekommen eine gemeinsame Höhe.
// Das Geländemodell zeigt dort Hallendächer und Häuser, und jede Unterführung höbe sonst nur einzelne Gleise an.
//
// Die Höhe hängt nur an den Kartendaten und am Gelände, nicht an der Kachel, die gerade rechnet: Alle Nachbarkacheln werden ganz
// betrachtet, damit beide Seiten einer Kachelgrenze dasselbe Ergebnis haben.
//   untere Grenze: Straßen, über die der Bahnhof auf Brücken führt, brauchen Durchfahrtshöhe
//   obere Grenze:  Straßenbrücken über den Gleisen bleiben auf der Höhe ihrer Umgebung
import { TILE_M } from '../shared/geo.js';
import { ensureDem, demHeight } from './dem.js';
import { chainOf, profileAt, chainDistance } from './brunnel.js';
import { railKind } from './tiles.js';
import { obb } from './buildings.js';
import { platformAxis } from './platforms.js';
import { platformRings } from './station.js';

const SIDE = 13;        // m neben der Bahnsteigkante gehören Gleise noch zum Bahnhof
const ENDS = 14;        // m über die Bahnsteigenden hinaus
const DECK = 1.55;      // m Überbau einer Brücke mit Luft darunter
const quant = (a, q) => { if (!a.length) return NaN; const b = a.slice().sort((x, y) => x - y), f = q * (b.length - 1), i = Math.floor(f); return i + 1 < b.length ? b[i] + (b[i + 1] - b[i]) * (f - i) : b[i]; };

// Punkte und Strecken in einem Raster suchen
class Cells {
  constructor(size) { this.s = size; this.m = new Map(); }
  add(x0, z0, x1, z1, v) { const s = this.s; for (let i = Math.floor(Math.min(x0, x1) / s); i <= Math.floor(Math.max(x0, x1) / s); i++) for (let j = Math.floor(Math.min(z0, z1) / s); j <= Math.floor(Math.max(z0, z1) / s); j++) { const k = i * 100003 + j; let a = this.m.get(k); if (!a) this.m.set(k, a = []); a.push(v); } }
  each(x, z, r, f) { const s = this.s, seen = new Set(); for (let i = Math.floor((x - r) / s); i <= Math.floor((x + r) / s); i++) for (let j = Math.floor((z - r) / s); j <= Math.floor((z + r) / s); j++) { const a = this.m.get(i * 100003 + j); if (a) for (const v of a) if (!seen.has(v)) { seen.add(v); f(v); } } }
}

// tiles: [{ T, tx, ty, ox, oz }] (eigene Kachel und Nachbarn, ganz); clear: Lichtraum über Gleisen je Art; reach: m um die eigene Kachel
// → { at(x, z, dx, dz, kind) → Höhe oder null, list } oder null, wenn es keinen Bahnhof gibt
export async function stationLevels(tiles, tx, ty, s, k, clear, reach) {
  const S = TILE_M * s, mx0 = tx * TILE_M, my0 = ty * TILE_M, dem = (x, z) => demHeight(mx0 + x / s, my0 + z / s), P = [];
  // ---- Bahnsteige als Folge von Schnitten { x, z, tx, tz, nx, nz, w }
  for (const t of tiles) for (const p of platformRings(t.T, k)) {
    const r = p.ring || p.line; for (let i = 0; i < r.length; i += 2) { r[i] += t.ox; r[i + 1] += t.oz; }
    let sl; if (p.ring) { const o = obb(r); if (!o || o.hl < 18 || o.hl > 260 || o.hw < 0.7) continue; sl = platformAxis(r, o).sl; } else sl = along(r);
    if (sl.length < 4) continue; const a = sl[0], b = sl[sl.length - 1]; if (Math.hypot(a.x - b.x, a.z - b.z) < 36) continue; P.push({ sl, hits: [], kind: 9, up: 0, g: null });
  }
  if (!P.length) return null;
  const sg = new Cells(48); for (const p of P) for (const q of p.sl) sg.add(q.x, q.z, q.x, q.z, { p, q });
  const nearAny = (x0, z0, x1, z1, r) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 40)); for (let i = 0; i <= n; i++) { let hit = false; sg.each(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, r, () => { hit = true; }); if (hit) return true; } return false; };

  // ---- oberirdische Gleise in der Nähe
  const rails = new Cells(24), segs = [];
  for (const t of tiles) t.T.railNet.forEach((r, ri) => {
    const kind = railKind(r.props); if (r.brunnel === 'tunnel' || kind > 2 || !r.prof || r.prof.lrt) return;
    r.parts.forEach((part, pi) => { for (let i = 0; i + 3 < part.length; i += 2) { const x0 = part[i] * k + t.ox, z0 = part[i + 1] * k + t.oz, x1 = part[i + 2] * k + t.ox, z1 = part[i + 3] * k + t.oz, l = Math.hypot(x1 - x0, z1 - z0); if (l < 0.02 || !nearAny(x0, z0, x1, z1, 60)) continue; const g = { x0, z0, x1, z1, dx: (x1 - x0) / l, dz: (z1 - z0) / l, l, kind, up: r.brunnel === 'bridge', lay: +r.props.layer || 0, t, ri, pi }; segs.push(g); rails.add(x0, z0, x1, z1, g); } });
  });
  if (!segs.length) return null;
  for (const p of P) {
    let n = 0; for (const q of p.sl) {
      let any = false; for (const sd of [-1, 1]) {
        const x = q.x + q.nx * sd * (q.w / 2 + 1.7), z = q.z + q.nz * sd * (q.w / 2 + 1.7); let b = null;
        rails.each(x, z, 3, (g) => { if (Math.abs(g.dx * q.tx + g.dz * q.tz) < 0.85) return; const t = Math.max(0, Math.min(g.l, (x - g.x0) * g.dx + (z - g.z0) * g.dz)), hx = g.x0 + g.dx * t, hz = g.z0 + g.dz * t, d = Math.hypot(hx - x, hz - z); if (d < (q.w > 0.5 ? 2.4 : 3) && (!b || d < b.d)) b = { d, g, x: hx, z: hz }; });
        if (b) { p.hits.push(b); p.kind = Math.min(p.kind, b.g.kind); if (b.g.up) p.up++; any = true; }
      }
      if (any) n++;
    }
    p.ok = n >= Math.max(2, p.sl.length * 0.35); p.up = p.hits.length ? p.up / p.hits.length : 0; p.cls = p.kind === 2 ? 2 : 0; p.par = p;
  }

  // ---- Bahnsteige nebeneinander und hintereinander gehören zu einem Bahnhof (Turmbahnhöfe: jede Ebene für sich)
  const root = (p) => { while (p.par !== p) p = p.par = p.par.par; return p; };
  for (const p of P) if (p.ok) for (const q of p.sl) sg.each(q.x, q.z, 48, ({ p: o, q: v }) => {
    if (o === p || !o.ok || o.cls !== p.cls || Math.abs(q.tx * v.tx + q.tz * v.tz) < 0.94) return; const dx = v.x - q.x, dz = v.z - q.z, a = Math.abs(dx * q.tx + dz * q.tz), b = Math.abs(dx * q.nx + dz * q.nz);
    if ((b < (q.w + v.w) / 2 + 25 && a < 10 && Math.abs(o.up - p.up) < 0.6) || (a < 46 && b < 12)) { const u = root(p), w = root(o); if (u !== w) w.par = u; }
  });
  const G = new Map(); for (const p of P) if (p.ok) { const r = root(p); let g = G.get(r); if (!g) G.set(r, g = { P: [], cls: p.cls, y: null, need: [], cap: [] }); g.P.push(p); p.g = g; }
  if (globalThis.__bhf) globalThis.__bhf(P);
  const list = [...G.values()].filter(g => g.P.some(p => p.sl.some(q => q.x > -reach && q.z > -reach && q.x < S + reach && q.z < S + reach))); if (!list.length) return null;
  // Schnitt, neben dem ein Punkt liegt: kleinster Abstand zur Bahnsteigkante
  const slice = (x, z, side, ends, cls, only) => {
    let b = null; sg.each(x, z, Math.max(48, side + 12), ({ p, q }) => { if (!p.g || (cls !== undefined && p.cls !== cls) || (only && p.g !== only)) return; const dx = x - q.x, dz = z - q.z, a = Math.abs(dx * q.tx + dz * q.tz), l = Math.abs(dx * q.nx + dz * q.nz) - q.w / 2, end = q === p.sl[0] || q === p.sl[p.sl.length - 1]; if (a > (end ? ends : 5) || l > side) return; const d = Math.max(0, l) + a * 0.05; if (!b || d < b.d) b = { d, p, q }; });
    return b;
  };

  // ---- Höhe je Bahnhof
  const box = (g, m) => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const p of g.P) for (const q of p.sl) { x0 = Math.min(x0, q.x); z0 = Math.min(z0, q.z); x1 = Math.max(x1, q.x); z1 = Math.max(z1, q.z); } return [x0 - m, z0 - m, x1 + m, z1 + m]; };
  await Promise.all(list.map(g => { const b = g.box = box(g, 230); return ensureDem(mx0 + b[0] / s, my0 + b[1] / s, mx0 + b[2] / s, my0 + b[3] / s); }));
  const chains = new Map(), chain = (NL, t, ri, pi) => { const key = NL + t.tx + '/' + t.ty + ':' + ri + ':' + pi; let c = chains.get(key); if (!c) chains.set(key, c = chainOf(NL, t.tx, t.ty, t.T, ri, pi, s).catch(() => null)); return c; };
  const onChain = (c, t, x, z) => { const E = t.T.extent; return profileAt(c, chainDistance(c, t.tx * E + (x - t.ox) / k, t.ty * E + (z - t.oz) / k).d); };
  // Straßen in den Bahnhofsbereichen
  const roads = new Cells(40), hit = (b, x0, z0, x1, z1) => Math.max(x0, x1) > b[0] && Math.min(x0, x1) < b[2] && Math.max(z0, z1) > b[1] && Math.min(z0, z1) < b[3];
  for (const t of tiles) t.T.roads.forEach((r, ri) => {
    if (!r.prof || r.prof.rank < 2 || r.brunnel === 'tunnel') return;
    r.parts.forEach((part, pi) => { for (let i = 0; i + 3 < part.length; i += 2) { const x0 = part[i] * k + t.ox, z0 = part[i + 1] * k + t.oz, x1 = part[i + 2] * k + t.ox, z1 = part[i + 3] * k + t.oz; if (!list.some(g => hit(g.box, x0, z0, x1, z1))) continue; const l = Math.hypot(x1 - x0, z1 - z0); if (l > 0.02) roads.add(x0, z0, x1, z1, { x0, z0, x1, z1, dx: (x1 - x0) / l, dz: (z1 - z0) / l, l, r, up: r.brunnel === 'bridge', t, ri, pi }); } });
  });
  const cut = (a, b) => { const den = a.dx * b.dz - a.dz * b.dx; if (Math.abs(den) < 0.2) return null; const qx = b.x0 - a.x0, qz = b.z0 - a.z0, u = (qx * b.dz - qz * b.dx) / den, v = (qx * a.dz - qz * a.dx) / den; return u >= -0.5 && u <= a.l + 0.5 && v >= -0.5 && v <= b.l + 0.5 ? { x: a.x0 + a.dx * u, z: a.z0 + a.dz * u } : null; };
  // Höhe einer Straße unter dem Bahnhof: das Gelände an den beiden Stellen, an denen sie ihn verlässt
  const street = (g, r, c) => {
    const H = []; for (const sd of [-1, 1]) for (let q = 16; q <= 190; q += 8) { const at = (d) => dem(c.x + r.dx * sd * d, c.z + r.dz * sd * d); if (slice(c.x + r.dx * sd * q, c.z + r.dz * sd * q, SIDE + 7, 24, undefined, g)) continue; H.push(Math.min(at(q), at(q + 12), at(q + 24))); break; }
    return H.length ? H.reduce((a, b) => a + b, 0) / H.length : NaN;
  };
  for (const g of list) {
    // Achse des Bahnhofs
    let ax = 0, az = 0, cx = 0, cz = 0, n = 0; const f = g.P[0].sl[0]; for (const p of g.P) for (const q of p.sl) { const v = q.tx * f.tx + q.tz * f.tz < 0 ? -1 : 1; ax += q.tx * v; az += q.tz * v; cx += q.x; cz += q.z; n++; } const l = Math.hypot(ax, az) || 1; g.ax = ax / l; g.az = az / l; if (g.ax < 0 || (g.ax === 0 && g.az < 0)) { g.ax = -g.ax; g.az = -g.az; } g.cx = cx / n; g.cz = cz / n;
    // Höhe der Gleise an den Bahnsteigen ohne Ausgleich
    const H = []; let up = 0; for (const p of g.P) for (const h of p.hits) { let y = dem(h.x, h.z); if (h.g.up) { up++; const c = await chain('railNet', h.g.t, h.g.ri, h.g.pi); if (c) y = onChain(c, h.g.t, h.x, h.z); } H.push([(h.x - g.cx) * g.ax + (h.z - g.cz) * g.az, y]); }
    g.up = up / Math.max(1, H.length); g.base = quant(H.map(h => h[1]), 0.35);
    let ms = 0, mh = 0, a = 0, b = 0; for (const [q, y] of H) { ms += q; mh += y; } ms /= H.length; mh /= H.length; for (const [q, y] of H) { a += (q - ms) * (y - mh); b += (q - ms) * (q - ms); } g.inc = b > 900 ? Math.max(-0.003, Math.min(0.003, a / b)) : 0;
    // Kreuzungen im Bahnhof und gleich dahinter
    for (const e of segs) {
      const mx = (e.x0 + e.x1) / 2, mz = (e.z0 + e.z1) / 2; if (!hit(g.box, e.x0, e.z0, e.x1, e.z1)) continue; const sl = slice(mx, mz, SIDE, 40 + e.l / 2, g.cls, g); if (!sl || Math.abs(sl.q.tx * e.dx + sl.q.tz * e.dz) < 0.9) continue;
      const near = []; roads.each(mx, mz, e.l / 2 + 1, (r) => { const c = cut(e, r); if (c) near.push([r, c]); });
      for (const [r, c] of near) {
        if (e.up && !r.up) { const h = street(g, r, c); if (Number.isFinite(h) && r.r.prof.rank >= 3) g.need.push(h + (r.r.prof.rank >= 4 ? 4.6 : 4.3) + DECK); }
        else if (r.up && !e.up) { const q = await chain('roads', r.t, r.ri, r.pi); if (q) g.cap.push(onChain(q, r.t, c.x, c.z) - clear[e.kind] - DECK); }
      }
      if (e.up) rails.each(mx, mz, e.l / 2 + 1, (o) => { if (o === e || o.up || o.lay >= e.lay || Math.abs(o.dx * e.dx + o.dz * e.dz) > 0.9) return; const c = cut(e, o); if (c) (g.over || (g.over = [])).push([o, c]); });
    }
  }
  const level = (g, extra = -Infinity) => {
    let y = g.base; if (g.up > 0.6 && !g.need.length && extra === -Infinity) y += 4.4;   // Hochbahn ohne Straße genau unter dem Bahnsteig
    // Straßenbrücken über dem Bahnhof: die Gleise liegen tiefer, einen Teil des Lichtraums gewinnt die Brücke mit ihren Auffahrten
    const cap = g.cap.length ? quant(g.cap, 0.25) : Infinity, lo = Math.max(g.need.length ? quant(g.need, 0.8) : -Infinity, extra), hi = cap + Math.min(3, 0.8 + 0.35 * Math.max(0, y - cap - 0.8));
    return lo > hi ? (g.need.length >= g.cap.length || extra > hi ? lo : hi) : Math.max(lo, Math.min(hi, y));
  };
  for (const g of list) g.y = level(g);
  const on = (g, x, z) => g.y + ((x - g.cx) * g.ax + (z - g.cz) * g.az) * g.inc;
  for (let pass = 0; pass < 2; pass++) for (const g of list) if (g.over) { const N = g.over.map(([o, c]) => { const b = slice(c.x, c.z, SIDE, ENDS, undefined); return (b && b.p.g !== g && b.p.g.y !== null ? on(b.p.g, c.x, c.z) : dem(c.x, c.z)) + clear[o.kind] + DECK; }); g.y = level(g, quant(N, 0.8)); }
  return {
    list, on,
    at(x, z, dx, dz, kind) { const b = slice(x, z, SIDE, ENDS, kind === 2 ? 2 : 0); return b && b.p.g.y !== null && Math.abs(b.q.tx * dx + b.q.tz * dz) > 0.88 ? on(b.p.g, x, z) : null; },
  };
}

// Bahnsteigkante als Linie: Schnitte ohne Breite alle ~6 m
function along(l) {
  const out = []; for (let i = 0; i + 3 < l.length; i += 2) { const dx = l[i + 2] - l[i], dz = l[i + 3] - l[i + 1], d = Math.hypot(dx, dz); if (d < 0.1) continue; const n = Math.max(1, Math.round(d / 6)), tx = dx / d, tz = dz / d; for (let q = 0; q < n; q++) { const t = (q + 0.5) / n; out.push({ s: 0, w: 0, x: l[i] + dx * t, z: l[i + 1] + dz * t, tx, tz, nx: -tz, nz: tx }); } }
  return out;
}

// Gleise vor und hinter dem Bahnhof laufen mit höchstens der Neigung g auf dessen Höhe zu. fixed: Höhenpunkt → Sollhöhe.
// Liefert je Höhenpunkt 1, wo dabei ein Gleis tiefer gelegt wurde (dort fehlt sonst Durchfahrtshöhe über einer Straße)
// apart: Knoten, deren Enden verschiedene Sollwerte haben dürfen (H ist dann eine Verschiebung, die sie erst zusammenführt)
export function levelRamps(net, at, H, fixed, grade, kind = 1, apart = null) {
  const E = net.E.filter(e => e.kind === kind), lo = new Float64Array(net.np).fill(-1e9), hi = new Float64Array(net.np).fill(1e9), low = new Uint8Array(net.np); for (const [p, y] of fixed) { lo[p] = y; hi[p] = y; }
  const nodes = []; for (const [id, Q] of at) { if (apart && apart.has(id)) continue; const J = Q.filter(q => q.e.kind === kind); if (J.length > 1) nodes.push(J.map(q => q.e.p0 + (q.s ? q.e.m : 0))); }
  // An einem Knoten gilt für alle Enden derselbe Wert
  for (const J of nodes) { let a = 0, n = 0; for (const p of J) if (fixed.has(p)) { a += fixed.get(p); n++; } if (n) for (const p of J) { fixed.set(p, a / n); lo[p] = hi[p] = a / n; } }
  const G = E.map(e => grade(e) * e.ds), tie = []; for (const e of E) if (e.al) for (const [i, t] of e.al) if (t.e.kind === kind) tie.push(e.p0 + i, t.e.p0 + Math.max(0, Math.min(t.e.m, Math.round(t.s / t.e.ds))));
  for (let it = 0; it < 60; it++) {
    let ch = 0;
    for (let k = 0; k < E.length; k++) {
      const e = E[k], g = G[k], p = e.p0, q = p + e.m;
      for (let i = p + 1; i <= q; i++) { const a = lo[i - 1] - g, b = hi[i - 1] + g; if (a > lo[i] + 1e-4) { lo[i] = a; ch = 1; } if (b < hi[i] - 1e-4) { hi[i] = b; ch = 1; } }
      for (let i = q - 1; i >= p; i--) { const a = lo[i + 1] - g, b = hi[i + 1] + g; if (a > lo[i] + 1e-4) { lo[i] = a; ch = 1; } if (b < hi[i] - 1e-4) { hi[i] = b; ch = 1; } }
    }
    for (const J of nodes) {
      let a = -1e9, b = 1e9; for (let i = 0; i < J.length; i++) { a = Math.max(a, lo[J[i]]); b = Math.min(b, hi[J[i]]); }
      for (let i = 0; i < J.length; i++) { const p = J[i]; if (a > lo[p] + 1e-4) { lo[p] = a; ch = 1; } if (b < hi[p] - 1e-4) { hi[p] = b; ch = 1; } }
    }
    for (let k = 0; k < tie.length; k += 2) for (let z = 0; z < 2; z++) { const p = tie[k + z], q = tie[k + 1 - z]; if (lo[q] > lo[p] + 1e-4) { lo[p] = lo[q]; ch = 1; } if (hi[q] < hi[p] - 1e-4) { hi[p] = hi[q]; ch = 1; } }
    if (!ch) break;
  }
  let n = 0; for (let p = 0; p < net.np; p++) { if (lo[p] < -1e8) continue; const a = fixed.get(p), v = a !== undefined ? a : lo[p] > hi[p] ? (lo[p] + hi[p]) / 2 : Math.max(lo[p], Math.min(hi[p], H[p])); if (v < H[p] - 0.02) low[p] = 1; if (Math.abs(v - H[p]) > 0.02) n++; H[p] = v; }
  low.changed = n; return low;
}
