// Knoten wiederherstellen: In den Kacheln sind durchgehende Straßen geglättet. Dabei verschwindet oft der gemeinsame Punkt mit einer
// einmündenden oder querenden Straße – sie endet dann bis zu einen Meter neben der Linie, und Kreuzung, Abbiegen und Route fehlen.
// Hier bekommt die durchgehende Linie den Punkt zurück (Lot auf die Linie, sie bleibt gerade); das Ende der anderen rückt dorthin.
const TOL = 2.4;     // so weit (Kacheleinheiten, 4096 je Kachel) liegen Linie und Punkt nach dem Glätten höchstens auseinander
const CELL = 48;

const key = (u, v) => Math.round((u + 1024) * 8) * 131072 + Math.round((v + 1024) * 8);
const r8 = (x) => Math.round(x * 8) / 8;

// Zellen, die eine Strecke (mit Rand m) berührt
function cells(ax, ay, bx, by, m, fn) {
  const j0 = Math.floor((Math.min(ay, by) - m) / CELL), j1 = Math.floor((Math.max(ay, by) + m) / CELL), dy = by - ay;
  for (let j = j0; j <= j1; j++) {
    let x0 = Math.min(ax, bx), x1 = Math.max(ax, bx);
    if (j1 > j0 && Math.abs(dy) > 1e-6) {
      let t0 = (j * CELL - m - ay) / dy, t1 = ((j + 1) * CELL + m - ay) / dy; if (t0 > t1) { const q = t0; t0 = t1; t1 = q; } t0 = Math.max(0, t0); t1 = Math.min(1, t1); if (t0 > t1) continue;
      const a = ax + (bx - ax) * t0, b = ax + (bx - ax) * t1; x0 = Math.min(a, b); x1 = Math.max(a, b);
    }
    for (let i = Math.floor((x0 - m) / CELL), e = Math.floor((x1 + m) / CELL); i <= e; i++) fn((i + 64) * 4096 + j + 64);
  }
}

function gridOf(lines, m) {
  const G = new Map();
  lines.forEach((L, li) => { const p = L.p; for (let i = 0; i + 3 < p.length; i += 2) cells(p[i], p[i + 1], p[i + 2], p[i + 3], m, (c) => { const g = G.get(c); if (g) g.push(li, i); else G.set(c, [li, i]); }); });
  return G;
}

// Punkte umziehen (move: Schlüssel → [u, v]) und neue Punkte einfügen (ins: Zeile → [[Abschnitt, t, u, v]])
function rebuild(lines, move, ins) {
  const to = (u, v) => { let q = null; for (let n = 0; n < 6; n++) { const w = move.get(key(u, v)); if (!w || (w[0] === u && w[1] === v)) break; q = w; [u, v] = w; } return q; };
  lines.forEach((L, li) => {
    const p = L.p, add = ins.get(li), out = []; if (add) add.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let q = 0, changed = !!add;
    const push = (u, v) => { const w = to(u, v); if (w) { changed = true; [u, v] = w; } const n = out.length; if (n && out[n - 2] === u && out[n - 1] === v) return; out.push(u, v); };
    for (let i = 0; i < p.length; i += 2) { push(p[i], p[i + 1]); if (add) while (q < add.length && add[q][0] === i) { push(add[q][2], add[q][3]); q++; } }
    if (changed && out.length >= 4) { L.p = out; L.dirty = true; }
  });
}

// list: [{ parts: [[u, v, …]], code }] – nur Linien mit gleichem code treffen sich. cross: auch Kreuzungen ohne gemeinsamen Punkt.
// Geänderte Teile werden in parts ersetzt. Ergebnis: Zahl der wiederhergestellten Einmündungen und Kreuzungen
export function joinLines(list, { cross = null, tol = TOL } = {}) {
  const lines = []; for (const o of list) o.parts.forEach((p, pi) => { if (p.length >= 4) lines.push({ o, pi, p, code: o.code, x: !cross || cross(o) }); });
  if (lines.length < 2) return { ends: 0, crossings: 0 };
  let G = gridOf(lines, tol), ends = 0, crossings = 0;
  const has = (p, k) => { for (let i = 0; i < p.length; i += 2) if (key(p[i], p[i + 1]) === k) return true; return false; };
  // 1) Enden, die auf einem Abschnitt einer anderen Linie liegen
  let move = new Map(), ins = new Map(); const done = new Set(), put = (li, e) => { const a = ins.get(li); if (a) a.push(e); else ins.set(li, [e]); };
  lines.forEach((L, li) => {
    const p = L.p, n = p.length;
    for (const e of [0, n - 2]) {
      const u = p[e], v = p[e + 1], k = key(u, v), g = G.get((Math.floor(u / CELL) + 64) * 4096 + Math.floor(v / CELL) + 64); if (!g || done.has(k + L.code)) continue; done.add(k + L.code);
      let best = null, bd = tol;
      for (let q = 0; q < g.length; q += 2) {
        const M = lines[g[q]], i = g[q + 1], b = M.p; if (M.code !== L.code || g[q] === li && (i === e || i + 2 === e)) continue;
        const dx = b[i + 2] - b[i], dy = b[i + 3] - b[i + 1], l2 = dx * dx + dy * dy; if (l2 < 1e-9) continue; let t = ((u - b[i]) * dx + (v - b[i + 1]) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = Math.hypot(b[i] + dx * t - u, b[i + 1] + dy * t - v);
        if (d < bd && !has(b, k)) { bd = d; best = { li: g[q], i, t, l: Math.sqrt(l2), dx, dy }; }
      }
      if (!best) continue; const b = lines[best.li].p, a = best.t * best.l, near = a < 2.2 ? best.i : best.l - a < 2.2 ? best.i + 2 : -1; let T;
      if (near >= 0) T = [b[near], b[near + 1]]; else { T = [r8(b[best.i] + best.dx * best.t), r8(b[best.i + 1] + best.dy * best.t)]; put(best.li, [best.i, best.t, T[0], T[1]]); }
      if (key(T[0], T[1]) !== k) move.set(k, T); ends++;
    }
  });
  // Ringe im Umzug (A → B → A) auflösen
  for (const [k, w] of [...move]) { const v = move.get(key(w[0], w[1])); if (v && key(v[0], v[1]) === k) move.delete(k); }
  if (ends) rebuild(lines, move, ins);
  // 2) Linien, die sich kreuzen, ohne dort einen gemeinsamen Punkt zu haben
  if (cross) {
    G = gridOf(lines, 0.01); move = new Map(); ins = new Map(); const seen = new Set(), cnt = new Map(); for (const L of lines) for (let i = 0; i < L.p.length; i += 2) { const k = key(L.p[i], L.p[i + 1]); cnt.set(k, (cnt.get(k) || 0) + 1); }
    for (const g of G.values()) for (let a = 0; a < g.length; a += 2) { const A = lines[g[a]]; if (!A.x) continue; const i = g[a + 1], p = A.p, ax = p[i], ay = p[i + 1], rx = p[i + 2] - ax, ry = p[i + 3] - ay, la = Math.hypot(rx, ry);
      for (let b = a + 2; b < g.length; b += 2) {
        const B = lines[g[b]]; if (!B.x || B.code !== A.code || B === A) continue; const j = g[b + 1], q = B.p, cx = q[j], cy = q[j + 1], sx = q[j + 2] - cx, sy = q[j + 3] - cy, den = rx * sy - ry * sx, lb = Math.hypot(sx, sy); if (Math.abs(den) < 0.17 * la * lb || la < 1e-6 || lb < 1e-6) continue;
        const t = ((cx - ax) * sy - (cy - ay) * sx) / den, u = ((cx - ax) * ry - (cy - ay) * rx) / den; if (t < 0 || t > 1 || u < 0 || u > 1) continue; const id = g[a] * 1e10 + i * 1e5 + g[b] + j / 1e5; if (seen.has(id)) continue; seen.add(id);
        const na = t * la < 2.2 ? i : (1 - t) * la < 2.2 ? i + 2 : -1, nb = u * lb < 2.2 ? j : (1 - u) * lb < 2.2 ? j + 2 : -1, ka = na >= 0 ? key(p[na], p[na + 1]) : 0, kb = nb >= 0 ? key(q[nb], q[nb + 1]) : 0;
        if (na >= 0 && nb >= 0) { if (ka === kb) continue; if ((cnt.get(kb) || 0) <= (cnt.get(ka) || 0)) move.set(kb, [p[na], p[na + 1]]); else move.set(ka, [q[nb], q[nb + 1]]); crossings++; continue; }
        if ((na >= 0 && has(q, ka)) || (nb >= 0 && has(p, kb))) continue; const X = na >= 0 ? [p[na], p[na + 1]] : nb >= 0 ? [q[nb], q[nb + 1]] : [r8(ax + rx * t), r8(ay + ry * t)];
        if (na < 0) put(g[a], [i, t, X[0], X[1]]); if (nb < 0) put(g[b], [j, u, X[0], X[1]]); crossings++;
      } }
    for (const [k, w] of [...move]) { const v = move.get(key(w[0], w[1])); if (v && key(v[0], v[1]) === k) move.delete(k); }
    if (crossings) rebuild(lines, move, ins);
  }
  for (const L of lines) if (L.dirty) L.o.parts[L.pi] = L.p;
  return { ends, crossings };
}

// Straßen einer Kachel ([{ parts, props, prof }]): Brücken, Tunnel und Ebenen treffen sich nur untereinander, Autobahnen kreuzen nie.
// Spielwelt und Navi benutzen beide diese Regel, damit sie dieselben Knoten haben
export function joinRoads(list) {
  const tier = (p) => (p.brunnel === 'bridge' || p.brunnel === 'tunnel' ? p.brunnel : '') + '|' + (p.layer || 0);
  return joinLines(list.map(r => ({ parts: r.parts, code: tier(r.props), r })), { cross: (o) => o.r.prof.rank < 9 && !(o.r.prof.ramp && o.r.props.class === 'motorway') });
}
