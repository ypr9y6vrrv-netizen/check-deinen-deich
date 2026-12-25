// Navi: Route und gebaute Straßen zusammenbringen. Die Route kommt aus den Kartendaten, die Fahrbahnen im Spiel sind daraus gebaut, aber
// abgerundet, an Kreuzungen zurückgesetzt und auf mehrere Ebenen verteilt. Gesucht ist die Kette verbundener Fahrbahnen, die als Ganzes am besten
// zur Route passt (Viterbi) – nicht für jeden Punkt einzeln die nächste. So springt die Linie nie auf die Parallelstraße oder die Brücke darüber.
const STEP = 6;       // m zwischen zwei Prüfpunkten auf der Route
const CELL = 32, PAD = 12;
const NONE = 6.5;     // Kosten je Prüfpunkt ohne passende Fahrbahn
const BREAK = 11;     // Kosten für einen Wechsel auf eine Fahrbahn, die nicht anschließt
const REACH = 42;     // m: so weit wird hinter dem Ende einer Kante nach Anschlüssen gesucht (kurze Stücke in Kreuzungen)
const grids = new WeakMap();   // Kantenliste einer Kachel → Raster ihrer Abschnitte

function gridOf(edges) {
  let g = grids.get(edges); if (g) return g;
  grids.set(edges, g = new Map());
  for (const e of edges) {
    const p = e.pts;
    for (let i = 0; i < e.n - 1; i++) {
      const x0 = Math.min(p[i * 3], p[i * 3 + 3]) - PAD, x1 = Math.max(p[i * 3], p[i * 3 + 3]) + PAD, z0 = Math.min(p[i * 3 + 2], p[i * 3 + 5]) - PAD, z1 = Math.max(p[i * 3 + 2], p[i * 3 + 5]) + PAD;
      for (let a = Math.floor(x0 / CELL); a <= Math.floor(x1 / CELL); a++) for (let b = Math.floor(z0 / CELL); b <= Math.floor(z1 / CELL); b++) { const k = a * 1048576 + b; let l = g.get(k); if (!l) g.set(k, l = []); l.push(e, i); }
    }
  }
  return g;
}

export class RouteMatch {
  constructor(world) { this.world = world; this.links = new Map(); this.rev = -1; }

  // Fahrbahnen um (x, z), Fahrtrichtung (tx, tz): je Kante die nächste Stelle. z: Kartenstufe des Routenabschnitts (grob: größerer Umkreis)
  _cands(x, z, tx, tz, sg, out) {
    out.length = 0; const fine = (sg.z || 14) >= 14, R = fine ? PAD : sg.z >= 12 ? 26 : 46, sig = fine ? 2.6 : sg.z >= 12 ? 8 : 14, m = Math.ceil(Math.max(0, R - PAD) / CELL), gx = Math.floor(x / CELL), gz = Math.floor(z / CELL), best = this._best || (this._best = new Map()); best.clear();
    for (const t of this.world.tiles.values()) {
      if (t.state !== 'ready' || !t.edges || x < t.ox - 60 || z < t.oz - 60 || x > t.ox + t.size + 60 || z > t.oz + t.size + 60) continue;
      const g = gridOf(t.edges);
      for (let a = gx - m; a <= gx + m; a++) for (let b = gz - m; b <= gz + m; b++) {
        const l = g.get(a * 1048576 + b); if (!l) continue;
        for (let j = 0; j < l.length; j += 2) {
          const e = l[j], i = l[j + 1], p = e.pts, ax = p[i * 3], az = p[i * 3 + 2], dx = p[i * 3 + 3] - ax, dz = p[i * 3 + 5] - az, L2 = dx * dx + dz * dz; if (L2 < 1e-6) continue;
          let q = ((x - ax) * dx + (z - az) * dz) / L2; q = q < 0 ? 0 : q > 1 ? 1 : q; const d = Math.hypot(ax + dx * q - x, az + dz * q - z); if (d > R) continue;
          const o = best.get(e); if (o && o.d <= d) continue; const L = Math.sqrt(L2); let dot = (dx * tx + dz * tz) / L, dir = dot < 0 ? -1 : 1; if (e.oneway && e.oneway !== dir) { if (dot * e.oneway > -0.35) dir = e.oneway; else continue; }
          dot = Math.max(0, dot * dir); best.set(e, { e, dir, d, dot, s: e.cum[i] + (e.cum[i + 1] - e.cum[i]) * q });
        }
      }
    }
    for (const c of best.values()) {
      const e = c.e; c.c = 0.5 * (c.d / sig) ** 2 + (1 - c.dot) * 6 + (e.cls !== sg.cls ? 1.4 : 0) + (!!e.ramp !== !!sg.ramp ? 1 : 0) + ((e.brunnel === 'bridge' || e.brunnel === 'tunnel' ? e.brunnel : '') !== (sg.brunnel === 'bridge' || sg.brunnel === 'tunnel' ? sg.brunnel : '') ? 2.6 : 0);
      c.u = c.dir > 0 ? c.s : e.len - c.s; out.push(c);   // u: m seit Anfang der Kante in Fahrtrichtung
    }
    if (out.length > 9) { out.sort((a, b) => a.c - b.c); out.length = 9; }
    return out;
  }

  // Anschlüsse hinter dem Ende von e in Richtung dir: Schlüssel (Kante, Richtung) → { e, dir, gap (m Zwischenstücke), via (Vorgänger) }
  _after(e, dir) {
    const k = e.id * 2 + (dir > 0 ? 1 : 0); let M = this.links.get(k); if (M) return M;
    this.links.set(k, M = new Map()); const G = this.world.graph, q = []; const push = (e2, d2, gap, via) => { const id = e2.id * 2 + (d2 > 0 ? 1 : 0), o = M.get(id); if (o && o.gap <= gap) return; const n = { e: e2, dir: d2, gap, via }; M.set(id, n); q.push(n); };
    for (const x of G.exits(e, dir > 0)) push(x.e, x.dir, 0, null);
    for (let i = 0; i < q.length && q.length < 60; i++) { const n = q[i]; if (n.gap + n.e.len > REACH) continue; for (const x of G.exits(n.e, n.dir > 0)) push(x.e, x.dir, n.gap + n.e.len, n); }
    return M;
  }

  // Wechselkosten von a nach b bei Routenabstand D
  _step(a, b, D) {
    if (a.e === b.e && a.dir === b.dir) { const p = b.u - a.u; if (p > -4) return Math.abs(p - D) * 0.22; }
    const n = this._after(a.e, a.dir).get(b.e.id * 2 + (b.dir > 0 ? 1 : 0)); if (n) { const p = a.e.len - a.u + n.gap + b.u; if (p < D + 34) return 0.15 + Math.abs(p - D) * 0.22; }
    return BREAK;
  }

  // Route R zwischen d0 und d1 (m) → Stücke in Fahrtrichtung: { e, dir, a, b (m auf der Kante in Fahrtrichtung), d0, d1 (m auf der Route) }; e null: dort
  // ist keine passende Fahrbahn gebaut. cut: schließt nicht an das vorige Stück an
  chain(R, d0, d1) {
    const G = this.world.graph; if (this.rev !== G.rev) { this.rev = G.rev; this.links.clear(); }
    const cum = R.cum, n = R.n; let lo = 0, hi = n - 1; const s0 = Math.max(0, Math.ceil(d0 / STEP) * STEP); while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s0) lo = m; else hi = m; }
    let i = lo, si = 0; while (si < R.segs.length - 1 && R.segs[si].d1 < s0) si++;
    const S = []; let prev = null;
    for (let d = s0; ; d += STEP) {
      const last = d >= Math.min(d1, R.len); if (last) d = Math.min(d1, R.len); while (i < n - 2 && cum[i + 1] < d) i++; while (si < R.segs.length - 1 && R.segs[si].d1 < d) si++;
      const l = cum[i + 1] - cum[i], t = l > 0 ? Math.min(1, Math.max(0, (d - cum[i]) / l)) : 0; let tx = R.wx[i + 1] - R.wx[i], tz = R.wz[i + 1] - R.wz[i]; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
      const c = this._cands(R.wx[i] + (R.wx[i + 1] - R.wx[i]) * t, R.wz[i] + (R.wz[i + 1] - R.wz[i]) * t, tx, tz, R.segs[si], []); c.push({ e: null, c: NONE });
      for (const q of c) {
        if (!prev) { q.v = q.c; q.p = null; continue; }
        let bv = Infinity, bp = null; for (const o of prev.c) { const w = o.v + (!q.e ? (o.e ? 2.5 : 0) : !o.e ? 2.5 : this._step(o, q, d - prev.d)); if (w < bv) { bv = w; bp = o; } } q.v = bv + q.c; q.p = bp;
      }
      S.push(prev = { d, c }); if (last) break;
    }
    let q = prev.c.reduce((a, b) => b.v < a.v ? b : a); const path = []; for (let k = S.length - 1; k >= 0; k--) { path.push(q); q = q.p; } path.reverse();
    // Folge der Zustände → Stücke; Zwischenstücke in Kreuzungen einfügen
    const out = []; let P = null;
    path.forEach((c, k) => {
      const d = S[k].d;
      if (!c.e) { if (P && !P.e) P.d1 = d; else { out.push(P = { e: null, d0: P ? P.d1 : d, d1: d }); } return; }
      if (P && P.e === c.e && P.dir === c.dir && c.u > P.b - 4) { P.b = Math.max(P.b, c.u); P.d1 = d; return; }
      const from = P, n = from && from.e ? this._after(from.e, from.dir).get(c.e.id * 2 + (c.dir > 0 ? 1 : 0)) : null;
      if (n && from.e.len - from.b + n.gap + c.u < STEP + 60) {
        const gap = from.e.len - from.b + n.gap + c.u || 1, D = d - from.d1, mid = []; for (let v = n.via; v; v = v.via) mid.unshift(v); let g = from.e.len - from.b, dd = from.d1; from.b = from.e.len; from.d1 = dd + D * g / gap;
        for (const v of mid) { out.push(P = { e: v.e, dir: v.dir, a: 0, b: v.e.len, d0: dd + D * g / gap, d1: dd + D * (g + v.e.len) / gap }); g += v.e.len; }
        out.push(P = { e: c.e, dir: c.dir, a: 0, b: c.u, d0: dd + D * g / gap, d1: d });
      } else out.push(P = { e: c.e, dir: c.dir, a: c.u, b: c.u, d0: d, d1: d, cut: !!from });
    });
    return out;
  }
}

// Führt die Kante e (Richtung dir) binnen max Metern geradewegs auf eine der Kanten in own?
export function joins(graph, e, dir, own, max) {
  const seen = new Set(), q = [[e, dir, 0]];
  for (let i = 0; i < q.length && i < 200; i++) { const [a, d, l] = q[i]; for (const x of graph.exits(a, d > 0)) { const k = x.e.id * 2 + (x.dir > 0 ? 1 : 0); if (seen.has(k)) continue; seen.add(k); if (own.has(k)) return true; if (l + x.e.len < max) q.push([x.e, x.dir, l + x.e.len]); } }
  return false;
}
