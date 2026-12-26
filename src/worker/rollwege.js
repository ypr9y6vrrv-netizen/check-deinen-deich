// Rollverkehr eines Flughafens: aus den Rollwegen der Karte (alle Kacheln des Geländes) ein Netz bauen und darin für jeden Umlauf des Flugplans
// (src/air/plan.js) Wege suchen: Landebahn → Abrollweg → Standplatz und nach der Abfertigung Zurückschieben → Rollweg → Startbahn.
// Der Plan wiederholt sich alle M Takte; Umläufe, die sich dabei zu nahe kämen, bekommen einen anderen Platz oder werden früher zurückgeschoben.
import { TILE_M, hash32 } from '../shared/geo.js';
import { rollLinien } from './tiles.js';
import { RectGrid } from './plots.js';
import { einebnen } from './flugfeld.js';
import { flugplan, strahl, LEISTUNG, AUFSETZEN } from '../air/plan.js';

const DS = 4, SCHRITT = 3;   // Punktabstand der Wege (m), Zeitschritt der Abstandsprüfung (s)
const weg2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), aufKante = (v, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((v[0] - a[0]) * dx + (v[1] - a[1]) * dz) / l)) : 0; return [t, Math.hypot(a[0] + dx * t - v[0], a[1] + dz * t - v[1])]; };

// Linienzüge [{ p: [[x, z] …], bahn }] an Kreuzungen und Einmündungen teilen → { K: Knoten [x, z, Kanten], E: Kanten { a, b, p, l, bahn, da, db } }
function netz(L) {
  const G = new RectGrid(50), T = L.map(l => l.p.map(() => [])), S = L.map(l => new Uint8Array(l.p.length)); L.forEach((l, i) => { S[i][0] = S[i][l.p.length - 1] = 1; for (let j = 0; j + 1 < l.p.length; j++) { const a = l.p[j], b = l.p[j + 1], n = Math.max(1, Math.ceil(weg2(a, b) / 45)); for (let e = 0; e < n; e++) { const x0 = a[0] + (b[0] - a[0]) * e / n, z0 = a[1] + (b[1] - a[1]) * e / n, x1 = a[0] + (b[0] - a[0]) * (e + 1) / n, z1 = a[1] + (b[1] - a[1]) * (e + 1) / n; G.add(Math.min(x0, x1) - 2, Math.min(z0, z1) - 2, Math.max(x0, x1) + 2, Math.max(z0, z1) + 2, i * 4096 + j); } } });
  const seen = new Set(); for (const c of G.m.values()) for (const u of c) for (const v of c) {
    if (u >> 12 === v >> 12) continue; const ky = u * 67108864 + v; if (seen.has(ky)) continue; seen.add(ky); const i = u >> 12, j = u & 4095, q = v >> 12, r = v & 4095, a = L[i].p[j], b = L[i].p[j + 1], c0 = L[q].p[r], d = L[q].p[r + 1];
    const ux = b[0] - a[0], uz = b[1] - a[1], vx = d[0] - c0[0], vz = d[1] - c0[1], den = ux * vz - uz * vx; if (Math.abs(den) > 1e-6) { const t = ((c0[0] - a[0]) * vz - (c0[1] - a[1]) * vx) / den, w = ((c0[0] - a[0]) * uz - (c0[1] - a[1]) * ux) / den; if (t > 0 && t < 1 && w > 0 && w < 1) T[i][j].push(t); }
    for (const [p, k] of [[c0, r], [d, r + 1]]) { const [t, dd] = aufKante(p, a, b); if (dd > 1.5) continue; S[q][k] = 1; if (t > 1e-3 && t < 0.999) T[i][j].push(t); }
  }
  const K = [], F = new Map(), knoten = (p) => { const u = Math.round(p[0] / 2), w = Math.round(p[1] / 2); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = F.get((u + i) * 65536 + w + j); if (k !== undefined && weg2(K[k], p) < 2) return k; } K.push([p[0], p[1], []]); F.set(u * 65536 + w, K.length - 1); return K.length - 1; };
  const E = [], richt = (p) => { let d = 0, i = 0; while (i + 1 < p.length && d < 12) { d += weg2(p[i], p[i + 1]); i++; } const l = weg2(p[0], p[i]) || 1; return [(p[i][0] - p[0][0]) / l, (p[i][1] - p[0][1]) / l]; };
  L.forEach((l, i) => { let c = [l.p[0]]; const zu = (q) => { c.push(q); let len = 0; for (let e = 1; e < c.length; e++) len += weg2(c[e - 1], c[e]); if (len > 1) { const a = knoten(c[0]), b = knoten(q); if (a !== b || len > 20) { K[a][2].push(E.length); if (b !== a) K[b][2].push(E.length); E.push({ a, b, p: c, l: len, bahn: l.bahn, da: richt(c), db: richt(c.slice().reverse()) }); } } c = [q]; };
    for (let j = 0; j + 1 < l.p.length; j++) { const a = l.p[j], b = l.p[j + 1]; let alt = 0; for (const t of T[i][j].sort((x, y) => x - y)) if (t - alt > 1e-4) { zu([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); alt = t; } if (S[i][j + 1]) zu(b); else c.push(b); } });
  return { K, E };
}

// Kürzeste Wege über gerichtete Kanten (Zustand 2·Kante + Richtung); scharfe Kehren sind verboten. start: [[Zustand, Kosten] …] → { C: Kosten am Anfang der Kante, V: Vorgänger }
function suchen(N, start, meiden) {
  const { K, E } = N, n = E.length * 2, C = new Float64Array(n).fill(Infinity), V = new Int32Array(n).fill(-1), H = []; const auf = (c, s) => { let i = H.length; H.push([c, s]); while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, ab = () => { const r = H[0], e = H.pop(); if (H.length) { H[0] = e; let i = 0; for (;;) { let m = i, l = 2 * i + 1; if (l < H.length && H[l][0] < H[m][0]) m = l; if (++l < H.length && H[l][0] < H[m][0]) m = l; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return r; };
  for (const [s, c] of start) if (c < C[s]) { C[s] = c; auf(c, s); }
  while (H.length) { const [c, s] = ab(); if (c > C[s]) continue; const e = E[s >> 1], vor = !(s & 1), k = vor ? e.b : e.a, d = vor ? e.db : e.da, w = c + e.l * (e.bahn >= 0 ? 2.2 : 1) * (meiden && meiden.has(s >> 1) ? 1.6 : 1);
    for (const f of K[k][2]) { if (f === s >> 1) continue; const g = E[f]; for (let r = 0; r < 2; r++) { if ((r ? g.b : g.a) !== k) continue; const q = r ? g.db : g.da, cs = -(d[0] * q[0] + d[1] * q[1]); if (cs < -0.45) continue; const z = w + (1 - cs) * 35 + (g.bahn >= 0 && e.bahn < 0 ? 60 : 0), t = f * 2 + r; if (z < C[t]) { C[t] = z; V[t] = s; auf(z, t); } } } }
  return { C, V };
}
const kette = (N, R, s) => { const S = []; for (; s >= 0; s = R.V[s]) S.push(s); return S.reverse(); }, punkte = (N, s) => { const p = N.E[s >> 1].p; return s & 1 ? p.slice().reverse() : p; };
// Teil einer Kante bis zur Strecke d
const bis = (p, d) => { const o = [p[0]]; for (let i = 0; i + 1 < p.length; i++) { const l = weg2(p[i], p[i + 1]); if (l >= d) { if (l > 0) o.push([p[i][0] + (p[i + 1][0] - p[i][0]) * d / l, p[i][1] + (p[i + 1][1] - p[i][1]) * d / l]); return o; } d -= l; o.push(p[i + 1]); } return o; };

// Gleichmäßig verteilte Punkte, Ecken gerundet (gleitendes Mittel, an den Enden schmaler)
function glatt(P, r = 16) {
  const h = 2, Q = [P[0]]; let rest = h; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], l = weg2(a, b); let d = rest; for (; d <= l; d += h) Q.push([a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l]); rest = d - l; } const e = P[P.length - 1]; if (weg2(Q[Q.length - 1], e) > 0.4) Q.push(e); else Q[Q.length - 1] = e;
  const n = Q.length, m = Math.round(r / h); let O = Q; for (let lauf = 0; lauf < 2; lauf++) { const X = [0], Y = [0]; for (const q of O) { X.push(X[X.length - 1] + q[0]); Y.push(Y[Y.length - 1] + q[1]); } O = O.map((_, i) => { const w = Math.min(m, i, n - 1 - i); return [(X[i + w + 1] - X[i - w]) / (2 * w + 1), (Y[i + w + 1] - Y[i - w]) / (2 * w + 1)]; }); }
  const R = [O[0]]; let d = 0, z = DS; for (let i = 0; i + 1 < n; i++) { const l = weg2(O[i], O[i + 1]); while (z <= d + l) { const t = (z - d) / l; R.push([O[i][0] + (O[i + 1][0] - O[i][0]) * t, O[i][1] + (O[i + 1][1] - O[i][1]) * t]); z += DS; } d += l; } R.ende = d - (z - DS); if (R.ende > 0.05) { const a = R[R.length - 1], u = weg2(a, O[n - 1]) || 1; R.push([a[0] + (O[n - 1][0] - a[0]) * DS / u, a[1] + (O[n - 1][1] - a[1]) * DS / u]); } R.lang = d; return R;   // letzter Punkt ein Stück über das Ende hinaus, damit der Abstand gleich bleibt
}
// Geschwindigkeiten und Zeiten je Punkt; lim(i): Höchstgeschwindigkeit, bremsen(i): Verzögerung
function zeiten(P, lim, v0, v1, bremsen, gas = 0.5, ab = 0) {   // ab: vorher vergeht keine Zeit (das Bugrad steht beim Anrollen schon dort)
  const n = P.length, v = new Float64Array(n); for (let i = 0; i < n; i++) v[i] = lim(i); for (let i = 0; i <= ab; i++) v[i] = Math.min(v[i], v0); v[n - 1] = Math.min(v[n - 1], v1); for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * bremsen(i) * DS)); for (let i = 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * gas * DS));
  const t = new Float64Array(n); for (let i = ab + 1; i < n; i++) t[i] = t[i - 1] + 2 * DS / Math.max(0.5, v[i - 1] + v[i]); return t;
}
const kurve = (P) => { const n = P.length, w = P.map((p, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(n - 1, i + 2)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }); return P.map((_, i) => { const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2); let d = Math.abs(w[b] - w[a]); if (d > Math.PI) d = 2 * Math.PI - d; const k = d / ((b - a) * DS); return Math.max(3.2, Math.min(40, Math.sqrt(0.62 / Math.max(k, 1e-5)))); }); };

export async function rollwege(F, s) {
  const plan = flugplan(F), out = { id: F.id, s, hoehen: await einebnen(F), um: null }; if (!plan || plan.art !== 'linie') return out;
  const loc = (p) => [(p[0] - F.x) * s, (p[1] - F.y) * s], A = strahl(F, plan.an, s), B = strahl(F, plan.ab, s), { M, takt } = plan, r = 160 / F.s, x0 = Math.floor((F.box[0] - r) / TILE_M), x1 = Math.floor((F.box[2] + r) / TILE_M), y0 = Math.floor((F.box[1] - r) / TILE_M), y1 = Math.floor((F.box[3] + r) / TILE_M); if ((x1 - x0 + 1) * (y1 - y0 + 1) > 90) return out;
  // Rollwege aller Kacheln, am Kachelrand abgeschnitten; dazu die Bahnen selbst
  const L = [], jobs = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) jobs.push(rollLinien(x, y).then(l => { for (const p of l || []) L.push({ p: p.map(q => loc([(x + q[0]) * TILE_M, (y + q[1]) * TILE_M])), bahn: -1 }); })); await Promise.all(jobs); L.sort((a, b) => a.p[0][0] - b.p[0][0] || a.p[0][1] - b.p[0][1]); if (!L.length) return out;
  const BA = F.b.map((b, i) => ({ a: loc(b.a), e: loc(b.b), w: b.w, o: b.o, i })).filter(b => b.o < 2);
  for (const l of L) for (const vorn of [true, false]) {   // Rollweg endet am Bahnrand: bis zur Mittellinie verlängern
    const p = vorn ? l.p[0] : l.p[l.p.length - 1], q = vorn ? l.p[1] : l.p[l.p.length - 2]; for (const b of BA) { const [t, d] = aufKante(p, b.a, b.e); if (d < 1.5 || d > b.w / 2 + 24 || t <= 0 || t >= 1) continue; const lx = p[0] - q[0], lz = p[1] - q[1], ux = b.e[0] - b.a[0], uz = b.e[1] - b.a[1], den = lx * uz - lz * ux, w = den ? ((b.a[0] - p[0]) * uz - (b.a[1] - p[1]) * ux) / den : -1, l2 = Math.hypot(lx, lz); const z = w > 0 && w * l2 < 95 ? [p[0] + lx * w, p[1] + lz * w] : [b.a[0] + ux * t, b.a[1] + uz * t]; if (vorn) l.p.unshift(z); else l.p.push(z); break; }
  }
  for (const b of BA) L.push({ p: [b.a, b.e], bahn: b.i }); const N = netz(L), { K, E } = N;
  // Lage eines Knotens entlang einer Bahn
  const lage = (R, k) => (K[k][0] - R.x) * R.ux + (K[k][1] - R.z) * R.uz, aufBahn = (R, bi) => { const s2 = new Set(); E.forEach(e => { if (e.bahn === bi) { s2.add(e.a); s2.add(e.b); } }); return [...s2]; }, KA = aufBahn(A, plan.an.i), KB = aufBahn(B, plan.ab.i);
  // Landung: von jedem Abrollweg, den das Muster schafft; am Bahnende notfalls wenden und zurückrollen
  const landung = new Map(), start = new Map(), quellen = (R, KK, kosten, wende) => { const Q = []; for (const k of KK) { const d = lage(R, k), c = kosten(d); if (c < Infinity) for (const f of K[k][2]) { const e = E[f]; if (e.bahn >= 0) continue; for (let r2 = 0; r2 < 2; r2++) if ((r2 ? e.b : e.a) === k) { const q = r2 ? e.db : e.da, cs = (q[0] * R.ux + q[1] * R.uz) * (wende < 0 ? -1 : 1); if (cs > -0.5) Q.push([f * 2 + r2, c + (1 - cs) * 40]); } } } return Q; };
  const anW = (typ) => { let r2 = landung.get(typ); if (!r2) { const P = LEISTUNG[typ], ab = A.v + AUFSETZEN + P.lr * 0.92; r2 = suchen(N, quellen(A, KA, d => d < ab ? Infinity : (d - ab) * 0.45, 1)); landung.set(typ, r2); } return r2; };
  // Start (rückwärts gesucht: von der Bahn zum Platz): möglichst nah am Bahnanfang auf die Bahn
  const abW = (typ) => { let r2 = start.get(typ); if (!r2) { const P = LEISTUNG[typ], max = Math.max(60, B.L - P.sr * 1.2 - P.wb - 60); r2 = suchen(N, quellen(B, KB, d => d > max || d < -5 ? Infinity : d * 1.1, -1)); start.set(typ, r2); } return r2; };
  // Standplätze mit Anschluss an das Netz
  const G = new RectGrid(60); E.forEach((e, i) => { if (e.bahn >= 0) return; for (let j = 0; j + 1 < e.p.length; j++) { const a = e.p[j], b = e.p[j + 1]; G.add(Math.min(a[0], b[0]) - 12, Math.min(a[1], b[1]) - 12, Math.max(a[0], b[0]) + 12, Math.max(a[1], b[1]) + 12, [i, j]); } });
  const naechste = (p) => { let m = 1e9; const O = []; for (const [i, j] of G.at(p[0], p[1]) || []) { const [t, d] = aufKante(p, E[i].p[j], E[i].p[j + 1]); O.push([d, i, j, t]); m = Math.min(m, d); } return [m, O.filter(o => o[0] < m + 1.2)]; };
  const plaetze = F.st.map(q => {
    let P = q.p.map(loc); const d0 = naechste(P[0])[0], d1 = naechste(P[P.length - 1])[0]; if (d1 < 3 && d0 > d1 + 6) P.reverse(); let [m, O] = naechste(P[0]);
    if (m > 10) { const a = P[0], b = P.find(v => weg2(v, a) > 3) || P[P.length - 1], l = weg2(a, b) || 1, ux = (a[0] - b[0]) / l, uz = (a[1] - b[1]) / l; for (let d = 4; d < 75; d += 4) { const p = [a[0] + ux * d, a[1] + uz * d]; [m, O] = naechste(p); if (m < 3) { P = [p, ...P]; break; } } if (m > 3) return null; }
    const z = P[P.length - 1], v = P.slice().reverse().find(w => weg2(w, z) > 5) || P[0], l = weg2(v, z) || 1, nah = P.find(w => weg2(w, P[0]) > 6) || z, l2 = weg2(P[0], nah) || 1; return { q, P, dx: (z[0] - v[0]) / l, dz: (z[1] - v[1]) / l, ex: (nah[0] - P[0][0]) / l2, ez: (nah[1] - P[0][1]) / l2, an: O.map(([, i, j, t]) => { let d = 0; for (let e = 0; e < j; e++) d += weg2(E[i].p[e], E[i].p[e + 1]); d += weg2(E[i].p[j], E[i].p[j + 1]) * t; const a = E[i].p[j], b = E[i].p[j + 1], w = weg2(a, b) || 1; return { i, d, ux: (b[0] - a[0]) / w, uz: (b[1] - a[1]) / w }; }) };
  }).filter(Boolean);
  const besterAn = (R, S) => { let b = null; for (const a of S.an) for (let r2 = 0; r2 < 2; r2++) { const st = a.i * 2 + r2, c = R.C[st] + (r2 ? E[a.i].l - a.d : a.d), sg = r2 ? -1 : 1, cs = (a.ux * S.ex + a.uz * S.ez) * sg; if (R.C[st] === Infinity || cs < -0.55) continue; const k = c + (1 - cs) * 30; if (!b || k < b.k) b = { k, st, d: r2 ? E[a.i].l - a.d : a.d, sg, a }; } return b; };

  const anfahrt = (typ, S) => {
    const R = anW(typ), b = besterAn(R, S); if (!b) return null; const Q = kette(N, R, b.st), P = LEISTUNG[typ], k0 = (Q[0] & 1) ? E[Q[0] >> 1].b : E[Q[0] >> 1].a, ex = lage(A, k0), td = A.v + AUFSETZEN; const W = [[A.x + A.ux * td, A.z + A.uz * td], [A.x + A.ux * Math.max(td + 50, ex - 25), A.z + A.uz * Math.max(td + 50, ex - 25)]];
    Q.forEach((q, i) => W.push(...(i === Q.length - 1 ? bis(punkte(N, q), b.d) : punkte(N, q)))); W.push(...S.P); const p = glatt(W, P.L > 50 ? 22 : 15), n = p.length, kv = kurve(p), roll = ex - td - 40, vx = Math.min(24, kv[Math.min(n - 1, Math.round((ex - td + 20) / DS))]), a = Math.max(1.35, (P.va ** 2 - vx ** 2) / (2 * Math.max(200, roll - 180))); if (a > 3.2) return null;
    const t = zeiten(p, i => { const d = i * DS; return d < roll ? Math.max(Math.min(26, vx + 8), Math.sqrt(Math.max(0, P.va ** 2 - 2 * a * Math.max(0, d - 130)))) : d < roll + 160 ? Math.min(kv[i], 22) : (n - 1 - i) * DS < 22 ? Math.min(2.2, kv[i]) : Math.min(kv[i], 10.5); }, P.va, 0.4, i => i * DS < roll ? 3 : 0.75);
    const w0 = Math.round(P.wb / DS), T0 = t[w0]; for (let i = 0; i < n; i++) t[i] -= T0; return { p, t, n, e: p.lang / DS, dauer: t[n - 1] };
  };
  const abfahrt = (typ, S, warten) => {
    const R = abW(typ), P = LEISTUNG[typ]; let b = null; for (const a of S.an) for (let r2 = 0; r2 < 2; r2++) { const st = a.i * 2 + r2, sg = r2 ? -1 : 1, cs = -(a.ux * S.ex + a.uz * S.ez) * sg; if (R.C[st] === Infinity || cs < -0.6) continue; const d = r2 ? E[a.i].l - a.d : a.d, k = R.C[st] + d + (1 - cs) * 60; if (!b || k < b.k) b = { k, st, d, a, r2 }; } if (!b) return null;
    // Zurückschieben: Das Heck läuft auf dem Rollweg in die Gegenrichtung der Abfahrt
    const lang = P.wb + 44, e = E[b.a.i], rest = b.r2 ? bis(e.p.slice().reverse(), 1e9) : e.p, tail = [], j0 = S.P[0]; { let d = 0, soll = b.d; for (let i = 0; i + 1 < rest.length; i++) { const l = weg2(rest[i], rest[i + 1]); if (d + l > soll) tail.push(rest[i + 1]); d += l; } }
    let k = b.r2 ? e.a : e.b, dir = b.r2 ? e.da : e.db, len = 0, vor = j0; for (const q of tail) { len += weg2(vor, q); vor = q; } for (let g = 0; g < 6 && len < lang; g++) { let best = null; for (const f of K[k][2]) for (let r2 = 0; r2 < 2; r2++) { const q = E[f]; if ((r2 ? q.b : q.a) !== k || q.bahn >= 0) continue; const w = r2 ? q.db : q.da, cs = -(w[0] * dir[0] + w[1] * dir[1]); if (cs > 0.8 && (!best || cs > best.cs)) best = { cs, f, r2 }; } if (!best) break; const q = E[best.f], pp = best.r2 ? q.p.slice().reverse() : q.p; for (const v of pp.slice(1)) { len += weg2(vor, v); tail.push(v); vor = v; } k = best.r2 ? q.a : q.b; dir = best.r2 ? q.da : q.db; }
    if (len < lang) { const a = tail.length > 1 ? tail[tail.length - 2] : j0, q = tail[tail.length - 1] || [j0[0] + b.a.ux * (b.r2 ? -1 : 1), j0[1] + b.a.uz * (b.r2 ? -1 : 1)], l = weg2(a, q) || 1; tail.push([q[0] + (q[0] - a[0]) / l * (lang - len + 6), q[1] + (q[1] - a[1]) / l * (lang - len + 6)]); }
    const heck = bis([j0, ...tail], lang), S0 = S.P.slice().reverse(), sp = glatt([...S0, ...heck.slice(1)], P.L > 50 ? 20 : 13), sn = sp.length, ts = zeiten(sp, () => 1.7, 0.4, 0.4, () => 0.15, 0.12), sw = Math.round(P.wb / DS); { const a = ts[sw]; for (let i = 0; i < sn; i++) ts[i] = Math.max(0, ts[i] - a); }
    // Rollen: vom Ende des Schiebens zurück am Platz vorbei zur Startbahn
    const Q = kette(N, R, b.st), W = heck.slice().reverse(); const hin = Q.map((q, i) => i === Q.length - 1 ? bis(punkte(N, q), b.d) : punkte(N, q)).flat().reverse(); W.push(...hin); const k0 = (Q[0] & 1) ? E[Q[0] >> 1].b : E[Q[0] >> 1].a, ein = lage(B, k0), auf = Math.max(ein, 0) + P.wb + 48; W.push([B.x + B.ux * (ein + 30), B.z + B.uz * (ein + 30)], [B.x + B.ux * auf, B.z + B.uz * auf]);
    const p = glatt(W, P.L > 50 ? 22 : 15), n = p.length, kv = kurve(p); let h = n - 1; const halt = B.w / 2 + 62; while (h > 0 && Math.abs(-(p[h][0] - B.x) * B.uz + (p[h][1] - B.z) * B.ux) < halt) h--; const t = zeiten(p, i => i === h ? 0.8 : i > h ? Math.min(kv[i], 8) : Math.min(kv[i], 11), 0.4, 0.4, () => 0.6, 0.5, Math.min(n - 2, Math.round(P.wb / DS))); const rauf = t[n - 1] - t[h], vorH = Math.min(-rauf - 9, -takt / 2 + (plan.an.i === plan.ab.i ? 14 : 30));
    for (let i = h + 1; i < n; i++) t[i] += -9 - t[n - 1]; const hs = vorH - 8 - warten - t[h]; for (let i = 0; i <= h; i++) t[i] += hs; const los = t[0] - 42 - ts[sn - 1]; for (let i = 0; i < sn; i++) ts[i] += los; return { p, t, n, e: p.lang / DS, sp, ts, sn, se: sp.lang / DS, los, x0: auf - P.wb };
  };
  // Lage (Rumpfmitte) zur Zeit t, für die Abstandsprüfung
  const ort = (p, t, n, z, back) => { if (z < t[0] || z > t[n - 1]) return null; let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (t[m] <= z) a = m; else b = m; } const f = t[b] > t[a] ? (z - t[a]) / (t[b] - t[a]) : 0, s2 = Math.max(0, Math.min(n - 1.001, a + f - back / DS)), i = Math.floor(s2), u = s2 - i; return [p[i][0] + (p[i + 1][0] - p[i][0]) * u, p[i][1] + (p[i + 1][1] - p[i][1]) * u]; };
  const PER = M * takt, NT = Math.ceil(PER / SCHRITT), spur = (T, wann, ruf) => { for (let z = Math.ceil((wann + ruf.von) / SCHRITT); z * SCHRITT <= wann + ruf.bis; z++) { const q = ruf.f(z * SCHRITT - wann); if (q) { const i = ((z % NT) + NT) % NT; T[i * 2] = q[0]; T[i * 2 + 1] = q[1]; } } };
  const spurAn = (T, m, a, P) => spur(T, m * takt, { von: -30, bis: a.dauer, f: z => z < 0 ? [A.x + A.ux * (A.v + AUFSETZEN + z * P.va), A.z + A.uz * (A.v + AUFSETZEN + z * P.va)] : ort(a.p, a.t, a.n, z, P.wb * 0.6) }), spurAb = (T, m, b, P) => { const w = (m + M - 0.5) * takt, ac = P.vr ** 2 / (2 * P.sr); spur(T, w, { von: b.los, bis: P.vr / ac + 6, f: z => z >= 0 ? [B.x + B.ux * (b.x0 + ac * z * z / 2), B.z + B.uz * (b.x0 + ac * z * z / 2)] : ort(b.sp, b.ts, b.sn, z, P.wb * 0.4) || (z < b.t[0] ? b.p[Math.min(b.n - 1, Math.round(P.wb / DS / 2))] : ort(b.p, b.t, b.n, z, P.wb * 0.6)) }); };
  const belegt = [], stoss = (T, L1) => { let n = 0; for (const o of belegt) { const d = ((L1 + o.L) * 0.42 + 9) ** 2; for (let i = 0; i < NT; i++) { const x = T[i * 2] - o.T[i * 2], z = T[i * 2 + 1] - o.T[i * 2 + 1]; if (x * x + z * z < d) n++; } } return n; };
  const weg = new Set(), um = [];
  for (let m = 0; m < M; m++) {
    const typ = plan.um[m].typ, P = LEISTUNG[typ], L1 = plaetze.filter(q => !weg.has(q) && q.q.k >= P.kl).sort((a, b) => (Math.max(0, a.q.k - P.kl) - Math.max(0, b.q.k - P.kl)) * 0.6 + hash32(F.id, a.q.id, m) - hash32(F.id, b.q.id, m)).slice(0, 14); let best = null;
    for (const S of L1) {
      const a = anfahrt(typ, S); if (!a || a.dauer > takt * M * 0.45) continue; const Ta = new Float32Array(NT * 2).fill(NaN); spurAn(Ta, m, a, P); const na = stoss(Ta, P.L); if (best && na >= best.n) continue;
      for (const w of [0, 20, 40, 65, 90, 120, 160, 210]) { const b = abfahrt(typ, S, w); if (!b) break; if (-b.los > takt * (M - 0.5) - a.dauer - 90) break; const Tb = Float32Array.from(Ta); spurAb(Tb, m, b, P); const n = stoss(Tb, P.L); if (!best || n < best.n) best = { n, a, b, S, T: Tb }; if (!n) break; }
      if (best && !best.n) break;
    }
    if (!best || best.n > 6) { um.push(null); continue; } weg.add(best.S); belegt.push({ T: best.T, L: P.L }); const pack = (p, t, n) => { const o = new Float32Array(n * 3); for (let i = 0; i < n; i++) { o[i * 3] = p[i][0]; o[i * 3 + 1] = p[i][1]; o[i * 3 + 2] = t[i]; } return o; }, { a, b, S } = best, z = S.P[S.P.length - 1];
    um.push({ stand: S.q.id, k: S.q.k, x: z[0], z: z[1], dx: S.dx, dz: S.dz, an: pack(a.p, a.t, a.n), ab: pack(b.p, b.t, b.n), schub: pack(b.sp, b.ts, b.sn), e: [a.e, b.e, b.se], los: b.los, x0: b.x0, stoss: best.n });
  }
  if (um.filter(Boolean).length > 1) out.um = um; out.info = { kanten: E.length, plaetze: plaetze.length }; return out;
}
export const WEG_DS = DS;
