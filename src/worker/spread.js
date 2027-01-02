// Richtungsfahrbahnen auseinanderrücken: In der Karte liegen die Achsen zweier Richtungsfahrbahnen (und benachbarter Tunnelröhren) oft
// näher beieinander, als beide Fahrbahnen breit sind. Ohne Ausgleich überdeckten sie sich, und Mittelleitplanke bzw. Trennwand stünden auf
// der Gegenfahrbahn. Jede Achse weicht so weit nach außen aus, dass ein Mittelstreifen bleibt; angeschlossene Straßen und Auffahrten gehen
// weich mit (Federnetz über Knoten hinweg). Rechnet je Kachel mit dem Netz der Nachbarkacheln – beide Seiten einer Grenze erhalten dasselbe.
const STEP = 8, CELL = 32, REACH = 260;   // m: Punktabstand, Suchraster, so weit laufen Verschiebungen höchstens aus
const STIFF = 30, REST = 0.3;             // Federstärke zwischen Nachbarpunkten, Zug zurück zur Kartenlage
const ramp = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Fahrbahnen, die ausweichen: Autobahnen und Schnellstraßen; im Tunnel auch große Stadtstraßen
const counts = (e) => !e.kind && !e.prof.ramp && !!e.prof.oneway && e.L > 1 && (e.prof.rank >= 8 || (e.prof.rank >= 7 && e.prof.cls === 'trunk') || (e.br === 2 && e.prof.rank >= 5));

export function spreadRoads(net, at) {
  const cand = net.E.filter(counts); if (cand.length < 2) return 0;
  const P = {}, pts = new Map(), key = (x, z) => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL), cells = new Map();
  const sample = (e) => {
    let q = pts.get(e); if (q) return q; const n = Math.max(1, Math.ceil(e.L / STEP)), m = n + 1;
    q = { e, n: m, x: new Float64Array(m), z: new Float64Array(m), tx: new Float64Array(m), tz: new Float64Array(m), vx: new Float64Array(m), vz: new Float64Array(m), gx: new Float64Array(m), gz: new Float64Array(m), w: new Float64Array(m).fill(REST), hit: [] };
    for (let i = 0; i < m; i++) { net.at(e, e.L * i / n, P); q.x[i] = P.x; q.z[i] = P.z; q.tx[i] = P.dx; q.tz[i] = P.dz; } pts.set(e, q); return q;
  };
  for (const e of cand) { const q = sample(e); for (let i = 0; i + 1 < q.n; i++) { const k = key((q.x[i] + q.x[i + 1]) / 2, (q.z[i] + q.z[i + 1]) / 2); let a = cells.get(k); if (!a) cells.set(k, a = []); a.push(q, i); } }
  // Paare: Punkt i von A gegen Abschnitt j von B
  const pairs = [], start = new Set();
  for (const e of cand) {
    const A = pts.get(e);
    for (let i = 0; i < A.n; i++) {
      const x = A.x[i], z = A.z[i], cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), best = new Map();
      for (let a = cx - 1; a <= cx + 1; a++) for (let b = cz - 1; b <= cz + 1; b++) { const L = cells.get(a * 65536 + b); if (!L) continue; for (let k = 0; k < L.length; k += 2) {
        const B = L[k], j = L[k + 1], f = B.e; if (f === e || f.lvl !== e.lvl) continue; const tube = e.br === 2 && f.br === 2, dx = B.x[j + 1] - B.x[j], dz = B.z[j + 1] - B.z[j], l = Math.hypot(dx, dz) || 1, c = (dx * A.tx[i] + dz * A.tz[i]) / l;
        if (Math.abs(c) < 0.96) continue; const same = c * e.prof.oneway * f.prof.oneway > 0; if (same && !tube) continue;
        const u = ((x - B.x[j]) * dx + (z - B.z[j]) * dz) / (l * l); if (u < -0.03 || u > 1.03) continue; const ox = x - B.x[j] - dx * u, oz = z - B.z[j] - dz * u, d = Math.hypot(ox, oz), need = e.hw + f.hw + (tube ? 1.1 : e.prof.rank >= 7 ? 1.7 : 0.6);
        if (d < 0.5 || d >= need) continue; const g = ramp(0.33, 0.52, d / need), id = same ? 1 : 0; if (g < 0.02) continue; const o = best.get(id + (ox * -A.tz[i] + oz * A.tx[i] > 0 ? 2 : 0)); if (!o || d < o.d) best.set(id + (ox * -A.tz[i] + oz * A.tx[i] > 0 ? 2 : 0), { A, i, B, j, u: Math.max(0, Math.min(1, u)), nx: ox / d, nz: oz / d, d, need, g });
      } }
      for (const o of best.values()) { pairs.push(o); start.add(e); }
    }
  }
  if (!pairs.length) return 0;
  // betroffene Kanten: über Knoten hinweg, bis die Verschiebung ausgeklungen ist
  const dist = new Map(), todo = [...start]; for (const e of todo) dist.set(e, 0);
  for (let h = 0; h < todo.length; h++) { const e = todo[h], d = dist.get(e) + (start.has(e) ? 0 : e.L); if (d > REACH) continue; for (const n of [net.find(e.na), net.find(e.nb)]) for (const o of at.get(n) || []) { const f = o && o.e ? o.e : o; if (!f || typeof f !== 'object' || f.kind !== 0 || (dist.has(f) && dist.get(f) <= d)) continue; dist.set(f, d); todo.push(f); } }
  const Q = [...dist.keys()].map(sample), nodes = new Map();
  for (const q of Q) { q.a = net.find(q.e.na); q.b = net.find(q.e.nb); for (const n of [q.a, q.b]) if (!nodes.has(n)) nodes.set(n, { x: 0, z: 0, L: [] }); nodes.get(q.a).L.push(q, 0); nodes.get(q.b).L.push(q, q.n - 1); }
  const relax = (rounds) => {
    for (let r = 0; r < rounds; r++) {
      for (const q of Q) { const { vx, vz, gx, gz, w, n } = q, dir = r & 1; for (let k = 1; k < n - 1; k++) { const i = dir ? n - 1 - k : k, s = w[i] + 2 * STIFF; vx[i] = (w[i] * gx[i] + STIFF * (vx[i - 1] + vx[i + 1])) / s; vz[i] = (w[i] * gz[i] + STIFF * (vz[i - 1] + vz[i + 1])) / s; } }
      for (const N of nodes.values()) {   // Knoten: gemeinsamer Wert aller Enden
        let s = 0, x = 0, z = 0; for (let k = 0; k < N.L.length; k += 2) { const q = N.L[k], i = N.L[k + 1], j = i ? i - 1 : 1, big = q.e.prof.rank >= 7 && !q.e.prof.ramp ? 1 : 0.25, c = STIFF * big; s += c + q.w[i] * big; x += c * q.vx[j] + q.w[i] * big * q.gx[i]; z += c * q.vz[j] + q.w[i] * big * q.gz[i]; }
        N.x = x / s; N.z = z / s; for (let k = 0; k < N.L.length; k += 2) { N.L[k].vx[N.L[k + 1]] = N.x; N.L[k].vz[N.L[k + 1]] = N.z; }
      }
    }
  };
  for (let t = 0; t < 7; t++) {
    for (const q of Q) { q.w.fill(REST); q.gx.fill(0); q.gz.fill(0); }
    for (const p of pairs) {
      const { A, B, i, j, u } = p, bx = B.vx[j] * (1 - u) + B.vx[j + 1] * u, bz = B.vz[j] * (1 - u) + B.vz[j + 1] * u, now = p.d + (A.vx[i] - bx) * p.nx + (A.vz[i] - bz) * p.nz, more = (p.need - now) * 0.5 * p.g;
      if (A.w[i] === REST) { A.w[i] = 1.6; A.gx[i] = A.vx[i]; A.gz[i] = A.vz[i]; } A.gx[i] += p.nx * more; A.gz[i] += p.nz * more;
    }
    relax(t ? 30 : 60);
  }
  // Linien neu aufbauen: Stützpunkte der Karte bleiben, lange Geraden erhalten Zwischenpunkte
  let moved = 0;
  for (const q of Q) {
    let far = 0; for (let i = 0; i < q.n; i++) far = Math.max(far, Math.hypot(q.vx[i], q.vz[i])); if (far < 0.02) { const N = nodes; if (Math.hypot(N.get(q.a).x, N.get(q.a).z) + Math.hypot(N.get(q.b).x, N.get(q.b).z) < 0.002) continue; }
    const e = q.e, S = e.src, c0 = e.c, x = [], z = [], d = [], c = [], step = e.L / (q.n - 1);
    const put = (s, X, Z, D) => { const f = Math.min(q.n - 1, s / step), i = Math.min(q.n - 2, Math.floor(f)), t = f - i; x.push(X + q.vx[i] * (1 - t) + q.vx[i + 1] * t); z.push(Z + q.vz[i] * (1 - t) + q.vz[i + 1] * t); d.push(D); };
    for (let i = 0; i < c0.length; i++) {
      if (i) { const l = c0[i] - c0[i - 1], k = Math.ceil(l / (STEP + 0.01)); for (let h = 1; h < k; h++) { const t = h / k; put(c0[i - 1] + l * t, e.x[i - 1] + (e.x[i] - e.x[i - 1]) * t, e.z[i - 1] + (e.z[i] - e.z[i - 1]) * t, S.d[i - 1] + (S.d[i] - S.d[i - 1]) * t); } }
      put(c0[i], e.x[i], e.z[i], S.d[i]);
    }
    c.push(0); for (let i = 1; i < x.length; i++) c.push(c[i - 1] + Math.max(0.01, Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1])));
    S.x = e.x = x; S.z = e.z = z; S.d = d; S.c = e.c = c; e.L = c[c.length - 1]; e.ds = e.L / e.m; e.a1 = e.L; moved = Math.max(moved, far);
  }
  return moved;
}
