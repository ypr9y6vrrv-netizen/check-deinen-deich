// Zwickel zwischen zwei Fahrbahnen, die sich trennen oder dicht nebeneinander laufen (Gabelungen, Rampen, Abbiegespuren, Parallelstraßen):
// Dort trafen sich zwei Böschungen in einem offenen Graben. Stattdessen liegt ein Belag von Rand zu Rand – in der Stadt Pflaster, an
// Schnellstraßen Asphalt mit Sperrfläche, draußen Gras. Beide Seiten zeichnen ihn über die ganze Breite; weil Höhe, Farbe und
// Textur (uv = Kachelkoordinaten) übereinstimmen, fällt das nicht auf, und an den Enden bleibt nirgends eine Lücke.
import { M } from '../shared/surf.js';
import { KERB } from '../shared/roadclasses.js';
import { MARK_COLORS } from './roadlayout.js';
import { extraAt } from './auxlanes.js';
import { axisVectors } from './junctions.js';
import { at, stations } from './walks.js';

const PAVER = [0.63, 0.62, 0.6], TAR = [0.36, 0.36, 0.38], GRASS = [0.64, 0.75, 0.41], STEP = 2.5, APRON = 0.95;
const clamp = (v) => Math.max(0, Math.min(1, v));
// So hoch liegt der gezeichnete Belag an der Stelle a über der Achse (an Kreuzungen auf deren Höhe überblendet, siehe roads.js)
function liftAt(e, a) { let l = e.lift; if (e.jA) l += (e.jA.lift - e.lift) * clamp(1 - (a - e.trimA) / 6); if (e.jB) l += (e.jB.lift - e.lift) * clamp(1 - (e.len - e.trimB - a) / 6); return l; }

// c: { pave, marks, wide (RoadIndex), plots, rail, hAt, add (Viereck für Wege und Fahrphysik), end (Böschung am Ende) }
export function buildGores(edges, c) {
  for (const e of edges) {
    if (e.brunnel || e.prof.rank < 2 || !e.lift || !(e.len > 1)) continue;
    // Die ganze Achse bis zum Knoten: Auch zwischen den Flächen zweier Kreuzungen (Querung zweier Richtungsfahrbahnen) bleibt sonst ein Loch
    const G = { x: e.x, z: e.z, h: e.h, cum: e.cum0 }, D = stations(G, axisVectors(G, e.tanA, e.tanB), STEP), n = D.length, pt = {};
    for (const s of [-1, 1]) {
      const k = s > 0 ? 1 : 0, probe = (q) => sunk(e, q.d) ? null : span(e, q, s, k, c), S = D.map(probe); if (!S.some(q => q)) continue;
      // Grenze zwischen zwei Stellen genau einkreisen: [letzte Stelle von der Art der ersten, erste andere, wo diese liegt]
      const kind = (q) => q ? q.t : q === 0 ? -1 : -2, edge = (d0, d1, k0) => { let a = null, b; for (let t = 0; t < 6; t++) { const m = (d0 + d1) / 2, w = probe(at(G, m, pt)); if (kind(w) === k0) { d0 = m; a = w; } else { d1 = m; b = w; } } return [a, b, d1]; };
      let R = null, from = -1; const end = (to) => { if (R) lay(e, R, s, from, to, c); R = null; };   // from/to: Art der Nachbarstelle (−1: berührt sich, −2: keine Lücke, 9: Kreuzung, 8: Kachelgrenze)
      for (let i = 0; i < n; i++) {
        const q = S[i], kq = kind(q); if (!i) { if (q) { R = [q]; from = e.jA ? 9 : 8; } continue; }
        let k = kind(S[i - 1]), d0 = D[i - 1].d;
        for (let t = 0; t < 4 && k !== kq; t++) {   // zwischen zwei Stellen kann sich die Art mehrmals ändern
          const [a, b, d1] = edge(d0, D[i].d, k), kb = b === undefined ? kq : kind(b); if (R) { if (a && a.d - R[R.length - 1].d > 0.03) R.push(a); end(kb); }
          if (b) { R = [b]; from = k; } d0 = d1; k = kb;
        }
        if (q) { if (!R) { R = []; from = k; } if (!R.length || q.d - R[R.length - 1].d > 0.03) R.push(q); }
      }
      end(e.jB ? 9 : 8);
    }
  }
}
const weight = (e) => (e.prof.ramp ? 0 : 1000) + e.prof.rank * 50 + e.prof.width + ((e.x[0] * 7.3 + e.z[0] * 3.1) % 1 + 1) % 1;

// Liegt die Stelle a der Kante innerhalb einer Kreuzungsfläche?
const mid = (e, a) => a < e.trimA - 0.05 || a > e.len - e.trimB + 0.05;
// Verläuft die Kante an der Stelle a im Einschnitt? Dort stehen Stützmauern (trough.js)
function sunk(e, a) { if (!e.tro) return false; const c = e.cum0; for (let i = 0; i < c.length - 1; i++) if (a <= c[i + 1] || i === c.length - 2) return !!(e.tro[i] || e.tro[i + 1]); return false; }

// Breite des erhöhten Streifens (Gehweg, Mittelinsel) auf der Seite k genau an der Stelle a
function strip(e, k, a) { const S = e.swk && e.swk[k]; if (!S) return 0; for (let i = 0; i < S.length - 2; i += 2) if (S[i] <= a && S[i + 2] >= a) return S[i + 1] + (S[i + 3] - S[i + 1]) * (a - S[i]) / (S[i + 2] - S[i] || 1); return 0; }

// Lücke neben der Stelle q: { d, a: [x, y, z] eigener Rand, b: Rand gegenüber, g: Breite, r: Nachbar, t: Gehweg auf der eigenen (1) und auf der anderen Seite (2) }, 0: Die Ränder berühren sich, null: keine Lücke zum Füllen
function span(e, q, s, k, c) {
  const d = q.d, sw = strip(e, k, d), o0 = e.prof.width / 2 + extraAt(e, s, d) + sw, nx = q.rx * s, nz = q.rz * s, h0 = q.h, ja = mid(e, d), y = h0 + liftAt(e, d) - (ja ? 0.03 : 0), X = (o) => q.x + nx * q.sc * o, Z = (o) => q.z + nz * q.sc * o;
  const reach = e.urb > 0.42 ? 3.6 : 2.4, own = sw > 0.05; let near = false;
  c.wide.each(X(o0 + reach / 2), Z(o0 + reach / 2), (r, i, u, d, h) => { if (!near && r !== e && !r.brunnel && Math.abs(h - h0) < 0.8 && d < r.prof.width / 2 + reach / 2 + 4) near = true; }); if (!near) return null;
  // Rand der anderen Fahrbahn (samt Gehweg oder Zusatzstreifen), etwa gleich gerichtet und gleich hoch
  const hit = (o) => {
    const x = X(o), z = Z(o), C = []; let b = null; c.wide.each(x, z, (r, i, u, d, h) => {   // je Straße zählt nur das nächstgelegene Stück
      if (r === e || r.brunnel || r.prof.rank < 2 || Math.abs(h - h0) > 0.8 || d > r.prof.width / 2 + 9) return; const p = C.find(p => p[0] === r); if (!p) C.push([r, i, u, d, h]); else if (d < p[3] - 1e-6) { p[1] = i; p[2] = u; p[3] = d; p[4] = h; }
    });
    for (const [r, i, u, d, h] of C) {
      const dx = r.x[i + 1] - r.x[i], dz = r.z[i + 1] - r.z[i], l = Math.hypot(dx, dz); if (l < 0.01 || Math.abs(dx * q.rz - dz * q.rx) < 0.62 * l) continue;
      if ((u <= 0 && i === 0 || u >= 1 && i === r.x.length - 2) && Math.abs(((x - r.x[i]) * dx + (z - r.z[i]) * dz) / l - u * l) > 0.3) continue;   // hinter ihrem Ende
      const m = dx * (z - r.z[i]) - dz * (x - r.x[i]) > 0 ? 1 : 0, a = r.cum0[i] + l * u, w = strip(r, m, a); if (d > r.prof.width / 2 + extraAt(r, m ? 1 : -1, a) + w) continue;
      b = r.tro && (r.tro[i] || r.tro[i + 1]) ? { no: true } : { r, y: h + liftAt(r, a) - (mid(r, a) ? 0.03 : 0) + (w > 0.05 ? KERB : 0), w, j: mid(r, a) }; break;
    } return b;
  };
  if (hit(o0 + 0.03)) return 0; let o = 0.03, b = null; while (o < reach) { const p = Math.min(reach, o + 0.3); if ((b = hit(o0 + p))) break; o = p; } if (!b || b.no) return null;
  let u = o, v = Math.min(reach, o + 0.3); for (let t = 0; t < 4; t++) { const m = (u + v) / 2, w = hit(o0 + m); if (w && !w.no) { v = m; b = w; } else u = m; }
  // Dazwischen kein Gleis, kein Haus, und der Boden liegt tiefer als die Ränder (aber kein Einschnitt)
  const m = o0 + v / 2, x = X(m), z = Z(m), y0 = y + (own ? KERB : 0), low = Math.min(y0, b.y) - c.hAt(x, z); if (low < 0.03 || low > 3 || (c.rail && c.rail(x, z, h0)) || c.plots.at(x, z)) return null;
  if ((e.urb <= 0.42 && low < 0.12 && v > 0.8) || (own && b.w > 0.05 && v > 0.9)) return null;   // zwischen zwei Gehwegen bleibt ein Grünstreifen
  // In einer Kreuzung ist der Rand ausgerundet: Dort liegt zusätzlich eine Schürze unter dem Asphalt (A, B)
  const A = X(o0 - 0.06), Az = Z(o0 - 0.06), B = X(o0 + v + 0.14), Bz = Z(o0 + v + 0.14);
  return { d, a: [A, y0 - 0.012, Az], b: [B, b.y - 0.018, Bz], g: v, r: b.r, t: (own ? 1 : 0) + (b.w > 0.05 ? 2 : 0), A: ja && !own ? [X(o0 - APRON), y0 - 0.1, Z(o0 - APRON)] : null, B: b.j && b.w <= 0.05 ? [X(o0 + v + APRON), b.y - 0.1, Z(o0 + v + APRON)] : null };
}

const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
// Eine zusammenhängende Reihe solcher Lücken belegen. from/to: Wie geht es davor und dahinter weiter? Wo ein Gehweg oder eine Kreuzung anschließt,
// reicht der Belag ein Stück darunter; wo die Lücke zu breit wird, läuft er als Böschung ins Gelände aus
function lay(e, S, s, from, to, c) {
  if (S.length < 2) return; const P = S.slice(), n = P.length, wide = Math.max(...S.map(q => q.g)), len = P[n - 1].d - P[0].d;
  if (len < 0.12 || wide < 0.05 || (len < 3 && from === -2 && to === -2)) return;
  // Zwischenpunkte auf geraden Strecken entfallen
  const R = [P[0]]; let a = 0; for (let i = 1; i < n - 1; i++) {
    const p = P[a], q = P[i + 1], o = P[i]; let ok = q.d - p.d < 40 && !p.A === !q.A && !p.B === !q.B && !p.A === !o.A && !p.B === !o.B; for (let j = a + 1; j <= i && ok; j++) { const o = P[j], t = (o.d - p.d) / (q.d - p.d), A = mix(p.a, q.a, t), B = mix(p.b, q.b, t); ok = Math.hypot(A[0] - o.a[0], A[2] - o.a[2]) < 0.025 && Math.hypot(B[0] - o.b[0], B[2] - o.b[2]) < 0.05 && Math.abs(A[1] - o.a[1]) < 0.012 && Math.abs(B[1] - o.b[1]) < 0.015; }
    if (!ok) { R.push(P[i]); a = i; }
  } R.push(P[n - 1]);
  const ext = (p, q) => { const L = p.A || p.B ? 1.4 : 0.35, t = -L / Math.max(L, Math.abs(q.d - p.d)), A = mix(p.a, q.a, t), B = mix(p.b, q.b, t), dy = L * 0.06; A[1] -= dy; B[1] -= dy; const low = (P, Q) => { if (!P) return null; const o = Q ? mix(P, Q, t) : P.slice(); o[1] -= dy; return o; }; return { d: p.d + (q.d - p.d) * t, a: A, b: B, g: p.g, r: p.r, A: low(p.A, q.A), B: low(p.B, q.B) }; };
  const R0 = R[0], R1 = R[R.length - 1], Q0 = R[1], Q1 = R[R.length - 2], on = (k) => k === 9 || k === -1 || (k > 0 && (k & ~S[0].t) !== 0); if (on(from)) R.unshift(ext(R0, Q0)); if (on(to)) R.push(ext(R1, Q1));
  const fast = e.prof.rank >= 8 || S.some(q => q.r.prof.rank >= 8) || (e.prof.ramp && S[0].r.prof.ramp), town = Math.max(e.urb, S[0].r.urb || 0) > 0.42, mb = c.pave;
  const look = (g, t) => fast || (g < 0.75 && !t) ? [M.ASPHALT, TAR] : town ? [M.PAVERS, PAVER] : g > 1.1 ? [M.GRASS, GRASS] : [M.ASPHALT, TAR];
  for (let i = 1; i < R.length; i++) {
    const p = R[i - 1], q = R[i], [mat, col] = look(Math.max(p.g, q.g), S[0].t); mb.mat = mat; const v = (o) => mb.v(o[0], o[1], o[2], 0, 1, 0, o[0], o[2], ...col), i0 = v(p.a), i1 = v(p.b), i2 = v(q.b), i3 = v(q.a);
    if (s > 0) mb.i.push(i0, i1, i2, i0, i2, i3); else mb.i.push(i0, i2, i1, i0, i3, i2); c.add([...p.a, ...q.a, ...q.b, ...p.b]);
    for (const [P, Q, j0, j1, f] of [[p.A, q.A, i0, i3, s < 0], [p.B, q.B, i1, i2, s > 0]]) if (P && Q) { const k0 = v(P), k1 = v(Q); if (f) mb.i.push(j0, k0, k1, j0, k1, j1); else mb.i.push(j0, k1, k0, j0, j1, k1); }
  }
  for (const [p, q, k] of [[R0, Q0, from], [R1, Q1, to]]) if (k === -2 && p.g > 0.3) { const l = Math.hypot(p.a[0] - q.a[0], p.a[2] - q.a[2]) || 1; c.end(p.a, p.b, (p.a[0] - q.a[0]) / l, (p.a[2] - q.a[2]) / l); }
  // Sperrfläche: schräge weiße Balken zwischen Schnellstraße und Rampe (nur eine der beiden Seiten zeichnet sie)
  if (!fast || !c.marks || wide < 1 || weight(e) < weight(S[0].r)) return;
  const T = (d, f) => { let i = 0; while (i < R.length - 2 && R[i + 1].d < d) i++; const p = R[i], q = R[i + 1], t = Math.max(0, Math.min(1, (d - p.d) / (q.d - p.d || 1))), A = mix(p.a, q.a, t), B = mix(p.b, q.b, t), o = mix(A, B, f); o[1] += 0.022; return o; };
  const d0 = S[0].d, d1 = S[S.length - 1].d, W = (d) => { let i = 0; while (i < S.length - 1 && S[i].d < d) i++; return S[i].g; }, dir = e.prof.oneway ? e.prof.oneway : 1;
  for (let d = d0 + 0.6; d < d1; d += 3) {
    const g = W(d); if (g < 0.7) continue; const f0 = 0.3 / (g + 0.2), f1 = 1 - 0.4 / (g + 0.2), k = -dir * g * 0.7, e0 = d, e1 = d + k; if (Math.min(e0, e1) < d0 || Math.max(e0, e1) + 0.5 > d1 || f1 - f0 < 0.2) continue;
    const Q = [T(e0, f0), T(e0 + 0.5, f0), T(e1 + 0.5, f1), T(e1, f1)].map(o => c.marks.v(o[0], o[1], o[2], 0, 1, 0, 0, 0, ...MARK_COLORS.WHITE)); c.marks.i.push(Q[0], Q[1], Q[2], Q[0], Q[2], Q[3]);
  }
}
