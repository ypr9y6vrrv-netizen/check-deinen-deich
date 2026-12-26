// Dächer auf rechteckigen Häusern: Sattel, Walm, Krüppelwalm, Mansarde, Mansardgiebel (Scheunen), Fußwalm (Ostasien, auch geschwungen),
// Treppen- und Schweifgiebel, Zwerchgiebel, Gauben, Dachfenster, Kamine, Rinnen, Firste, Solaranlagen.
// Querschnitt: t = Abstand von der Wandflucht nach innen (negativ: Überstand), Y(t) = Höhe über der Traufwand
import { hash32 } from '../shared/geo.js';
import { M, M_WIN, FACADE0 } from '../shared/surf.js';
import { face, box, round } from './forms.js';
import { PAL } from './culture.js';

export const WHITE = [0.93, 0.92, 0.89], GUTTER = [0.62, 0.65, 0.67], WOODC = [0.8, 0.77, 0.7], DARKW = [0.45, 0.36, 0.28], SOLAR = [0.1, 0.13, 0.2];
const CHIM = [0.72, 0.42, 0.34], CHIMG = [0.62, 0.6, 0.57], POT = [0.74, 0.46, 0.34];
const pick = (l, q) => l[Math.min(l.length - 1, Math.floor(q * l.length))], mul = (c, k) => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];

// H: { b, D, S, K, h, o (Rechteck), kind, party[4], yt, mb, dt, detail, far, front (Wand), behind, map (Fassadenlage je Wand), room }
export function boxRoof(H) {
  const { b, D, S, K, h, o, party, yt, mb, dt, far } = H, { cx, cz, ux, uz, hl, hw } = o, wx = -uz, wz = ux, det = H.detail && !far;
  const P = (a, w, y) => [cx + ux * a + wx * w, yt + y, cz + uz * a + wz * w];
  let kind = H.kind; const lay = D.roofLay, rc = mul(D.roofCol, 0.93 + h(81) * 0.12), thatch = lay === M.THATCH, church = !!D.cult, stepped = kind === 'gable' && (D.x.has('stufe') || D.x.has('volute'));
  const curl = D.x.has('curl') && !far && !party.some(q => q);
  let tan = D.pitch, tTop = hw; const maxH = church ? 16 : thatch ? 9 : 6.6;
  if (hw * tan > maxH) { if (kind === 'hip' || kind === 'irimoya') tTop = Math.max(1, maxH / tan); else tan = maxH / hw; }
  // Querschnitt
  let prof = [[0, 0], [tTop, tTop * tan]], t1 = -9;
  if (kind === 'mansard') { const a = Math.min(1.25, hw * 0.4), c = a * 2.08; tTop = Math.min(hw, 7); prof = [[0, 0], [a, c], [tTop, c + (tTop - a) * (D.alt && R3(K) ? 0.42 : 0.3)]]; t1 = tTop; }
  else if (kind === 'gambrel') { const a = hw * 0.36; prof = [[0, 0], [a, a * 1.65], [hw, a * 1.65 + (hw - a) * 0.52]]; }
  else if (kind === 'hip') { t1 = tTop; if (curl) prof = bent([0, 0.45, 1]); }
  else if (kind === 'irimoya') { t1 = hw * 0.46; prof = curl ? bent([0, 0.46, 0.74, 1]) : [[0, 0], [t1, t1 * tan], [hw, hw * tan]]; }
  else if (curl) prof = bent([0, 0.42, 1]);
  function bent(l) { const H0 = tTop * tan; return l.map(s => [tTop * s, H0 * (0.74 * s + 0.26 * s * s)]); }
  const s0 = prof[1][1] / prof[1][0], sE = kind === 'mansard' ? 0 : curl ? s0 * 0.62 : s0, hr = prof[prof.length - 1][1], hipped = t1 > 0 && kind !== 'halfhip';
  const Y = (t) => { if (t <= 0) return t * sE; for (let q = 1; q < prof.length; q++) if (t <= prof[q][0] + 1e-9) { const c = prof[q - 1], e = prof[q]; return c[1] + (e[1] - c[1]) * (t - c[0]) / (e[0] - c[0]); } return hr; };
  // Überstände: an Brandwänden keine, sonst höchstens so weit wie Platz ist (Nachbarhaus, Fahrbahn)
  const over = (e, v) => party[e] ? 0 : v > 0.3 && !far ? Math.min(v, Math.max(0.12, H.room(e, v + 0.15) - 0.15)) : v, eo = kind === 'mansard' ? 0.12 : D.eo, vo = stepped ? 0 : D.vo;
  const side = [0, 0, 0, 0]; for (let e = 0; e < 4; e++) side[e] = { e, end: e & 1, s: e === 0 || e === 3 ? -1 : 1, party: party[e], hip: hipped && (!(e & 1) || !party[e]), eo: over(e, e & 1 ? (hipped ? eo : vo) : eo) };
  const [S0, E1, S1, E0] = side, top = kind === 'irimoya' ? Math.min(0.55, vo + 0.2) : 0;
  // Grenze einer Dachfläche an der Nachbarseite N beim Einzug t; up: oberer Giebelteil des Fußwalms
  const lim = (N, t, up) => { const m = N.end ? hl : hw; if (N.end && (!N.hip || up)) return up && N.hip ? hl - t1 + top : hl + (stepped ? -0.12 : N.eo); return t < 0 ? m + Math.min(-t, N.eo) : m - t; };
  const pt = (L, u, t, y) => L.end ? P(L.s * (hl - t), u, y) : P(u, L.s * (hw - t), y), nb = (L) => L.end ? [S0, S1] : [E0, E1];
  const LIFT = 0.42, cut = [0, 1.1, 2.6], lift = (d, t) => curl && t < Math.max(t1, hw * 0.4) ? LIFT * Math.max(0, 1 - d / 2.6) ** 2 * Math.max(0, 1 - (t + eo) / (Math.max(t1, hw * 0.4) + eo)) ** 2 : 0;
  // Stützstellen längs einer Dachfläche beim Einzug t: [u, Anhebung]
  const line = (L, t, up) => {
    const [A, B] = nb(L), a = -lim(A, t, up), e = lim(B, t, up); if (!curl) return [[a, 0], [e, 0]];
    const k = Math.min(1, Math.max(0, e - a) / 5.6), r = []; for (const d of cut) r.push([a + d * k, lift(d, t)]); for (let q = 2; q >= 0; q--) r.push([e - cut[q] * k, lift(cut[q], t)]); return r;
  };

  // ---- Dachflächen
  mb.mat = lay;
  if (kind === 'halfhip') halfHip();
  else for (const L of side) {
    if (L.end && !L.hip) continue; const T = [-L.eo, ...prof.map(p => p[0])].filter((t, i) => i || t < -0.01); let v = 0;
    for (let j = 0; j + 1 < T.length; j++) {
      const ta = T[j], tb = T[j + 1], up = tb > t1 + 1e-6 && kind === 'irimoya'; if (L.end && tb > t1 + 1e-6) break;
      const A = line(L, ta, up), B = line(L, tb, up), len = Math.hypot(tb - ta, Y(tb) - Y(ta)); mb.mat = lay;
      for (let q = 0; q + 1 < A.length; q++) {
        const F = [pt(L, A[q][0], ta, Y(ta) + A[q][1]), pt(L, A[q + 1][0], ta, Y(ta) + A[q + 1][1]), pt(L, B[q + 1][0], tb, Y(tb) + B[q + 1][1]), pt(L, B[q][0], tb, Y(tb) + B[q][1])];
        face(mb, F, [[A[q][0] * L.s, v], [A[q + 1][0] * L.s, v], [B[q + 1][0] * L.s, v + len], [B[q][0] * L.s, v + len]], rc, (L.end ? ux : wx) * L.s, 0.8, (L.end ? uz : wz) * L.s);
      }
      v += len;
    }
  }
  if (tTop < hw - 0.02) { const a = hipped ? 0 : 1, l0 = E0.hip ? hl - tTop : hl + E0.eo * a, l1 = E1.hip ? hl - tTop : hl + E1.eo * a, w = hw - tTop; mb.mat = M.FLATROOF; if (l0 + l1 > 0.1) face(mb, [P(-l0, -w, hr), P(l1, -w, hr), P(l1, w, hr), P(-l0, w, hr)], [[-l0, -w], [l1, -w], [l1, w], [-l0, w]], pick(PAL.flat, h(82)), 0, 1, 0); }

  // Sattel mit abgewalmter Spitze (Krüppelwalm): Giebel bis zum Anteil 1 − hh der Höhe, darüber Walm
  function halfHip() {
    const hh = 0.42, i = hw * hh * 0.8, sl = Math.hypot(1, tan);
    for (const L of [S0, S1]) {
      const s = L.s, r0 = -hl + (party[3] ? 0 : i), r1 = hl - (party[1] ? 0 : i), e0 = -hl - E0.eo, e1 = hl + E1.eo, pts = [[e0, -1], [e1, -1]]; if (!party[1]) pts.push([e1, 1 - hh]); pts.push([r1, 1], [r0, 1]); if (!party[3]) pts.push([e0, 1 - hh]);
      face(mb, pts.map(([a, f]) => f < 0 ? P(a, s * (hw + L.eo), -L.eo * tan) : P(a, s * hw * (1 - f), hr * f)), pts.map(([a, f]) => [a * s, f < 0 ? 0 : (L.eo + hw * f) * sl]), rc, wx * s, 1, wz * s);
    }
    for (const E of [E0, E1]) if (!E.party) { const s = E.s, ab = s * (hl + E.eo), rr = s * (hl - i), y = hr * (1 - hh), w = hw * hh; mb.mat = lay; face(mb, [P(ab, -w, y), P(ab, w, y), P(rr, 0, hr)], [[-w, 0], [w, 0], [0, Math.hypot(ab - rr, hr - y)]], rc, ux * s, 1, uz * s); }
  }

  // ---- Giebelwände
  const gab = D.gab >= FACADE0 ? D.gab : D.plain, gabC = gab >= FACADE0 ? D.wall : D.plainC;
  for (const E of [E0, E1]) {
    if (E.hip && kind !== 'irimoya') continue; const s = E.s, up = kind === 'irimoya', a = s * (up ? hl - t1 : hl), hh = kind === 'halfhip' && !E.party ? 0.42 : 0;
    let G; const q0 = up ? t1 : 0;
    if (stepped && !(E.party && H.behind(...P2(a, -hw), ...P2(a, hw), yt + hr) === 2)) G = crown();
    else { G = [[0, q0 ? Y(q0) : 0]]; const R1 = []; for (const [t, y] of prof) if (t >= q0 - 1e-6) R1.push(hh && t > 0 ? [hw * hh, hr * (1 - hh)] : [hw - t, y]); for (const [w, y] of R1) G.push([w, y]); for (let q = R1.length - 1; q >= 0; q--) if (R1[q][0] > 1e-3 || q === 0) G.push([-R1[q][0], R1[q][1]]); }
    const pty = E.party, bh = pty ? H.behind(...P2(a, -hw), ...P2(a, hw), yt + hr) : 0; if (bh === 2) continue;
    const mp = !pty && gab >= FACADE0 && H.map[E.e], m0 = pty && gab >= FACADE0 ? D.plain : gab, k = bh === 1 ? s * 0.03 : 0;
    const uv = G.map(([w, y]) => { const f = (w * s + hw) / (2 * hw); return mp ? [mp.uL + (mp.uR - mp.uL) * (1 - f), mp.vT + y / mp.rowH / 4] : [w + hw, y]; });
    mb.mat = m0 >= FACADE0 && !mp ? D.plain : m0; const col = pty ? mul(D.plainC, 0.93) : mb.mat >= FACADE0 ? D.wall : D.plainC;
    face(mb, G.map(([w, y]) => P(a - k, w, y)), uv, col, ux * s, 0, uz * s);
    if (stepped && G.crown) {   // freistehende Giebelscheibe: Rückseite und Abdeckung
      mb.mat = D.plain; const ab = a - s * 0.34; face(mb, G.map(([w, y]) => P(ab, w, y)), G.map(([w, y]) => [w + hw, y]), mul(D.plainC, 0.95), -ux * s, 0, -uz * s);
      if (det) { const tile = D.x.has('stufe') && K.id.startsWith('cn'); dt.mat = tile ? M.BARREL : M.CONCRETE; const cc = tile ? rc : [0.8, 0.77, 0.7]; for (let q = 1; q + 1 < G.length; q++) { const [w0, y0] = G[q], [w1, y1] = G[q + 1], l = Math.hypot(w1 - w0, y1 - y0); if (Math.abs(w1 - w0) < 0.02 || l < 0.05) continue; const e = tile ? 0.16 : 0.05; face(dt, [P(a + s * e, w0, y0 + 0.05), P(a + s * e, w1, y1 + 0.05), P(ab - s * e, w1, y1 + 0.05), P(ab - s * e, w0, y0 + 0.05)], [[0, 0], [l, 0], [l, 0.4], [0, 0.4]], cc, 0, 1, 0); } }
    }
    if (!pty && !up && !far) windows(E, a);
    if (up && det) { dt.mat = M.WOOD; const w = hw - t1; for (let q = -2; q <= 2; q++) { const x = q * w / 3.2, y0 = Y(t1), y1 = Y(hw - Math.abs(x)) - 0.12; if (y1 - y0 > 0.15) face(dt, [P(a + s * 0.03, x - 0.05, y0), P(a + s * 0.03, x + 0.05, y0), P(a + s * 0.03, x + 0.05, y1), P(a + s * 0.03, x - 0.05, y1)], [[0, 0], [0.1, 0], [0.1, 1], [0, 1]], DARKW, ux * s, 0, uz * s); } }
  }
  function P2(a, w) { const p = P(a, w, 0); return [p[0], p[2]]; }
  // Treppen- oder Schweifgiebel (Umriss von rechts über die Spitze nach links; Mitte der Basis zuerst)
  function crown() {
    const L = [], cn = K.id.startsWith('cn');
    if (D.x.has('stufe')) { const n = cn ? 3 : Math.max(3, Math.min(6, Math.round(hw / 0.95))); for (let j = 0; j < n; j++) { const y = hr * (j + 1) / n + (j === n - 1 ? 0.45 : 0.3); L.push([hw * (1 - j / n), y], [j === n - 1 ? 0 : hw * (1 - (j + 1) / n), y]); } }
    else { const a = 0.7 * hw, c = 0.36 * hw; L.push([hw, 0.22 * hr], [hw * 0.93, 0.3 * hr], [hw * 0.8, 0.37 * hr], [a, 0.5 * hr], [a, 0.62 * hr], [a * 0.9, 0.7 * hr], [a * 0.7, 0.77 * hr], [c, 0.92 * hr], [c, 1.04 * hr], [c * 0.72, 1.14 * hr], [c * 0.36, 1.19 * hr], [0, 1.21 * hr]); }
    const G = [[0, 0], [hw, 0], ...L.filter((p, i) => !i || p[0] !== L[i - 1][0] || p[1] !== L[i - 1][1])], n = G.length; for (let i = n - 1; i > 0; i--) if (G[i][0] > 1e-6) G.push([-G[i][0], G[i][1]]); G.crown = true; return G;
  }
  // Giebelfenster: je Dachgeschoss eine Reihe, zur Spitze hin weniger
  function windows(E, a) {
    const W = M_WIN[D.up] && gab < FACADE0 ? D.up : 0; if (!W || hr < 1.7 || D.type === 'garage' || D.type === 'shed' || D.type === 'barn') return; const [u0, v0, u1, v1, w0, h0] = M_WIN[W], s = E.s, e = s * 0.045;
    const k = Math.min(1, 1.15 / w0, 1.45 / h0), ww = w0 * k, wh = h0 * k, lim2 = kind === 'halfhip' ? hr * 0.62 : hr; mb.mat = W; let row = 0;
    for (let y = hr < 2.6 ? 0.2 : 0.45; y + wh < lim2 - 0.2 && row < 4; y += Math.max(2.5, D.sh * 0.9), row++) {
      let av = 0; for (let q = 0; q < 20; q++) { const w = hw * (1 - q / 20); if (Y(hw - w) >= y + wh + 0.12) { av = w; break; } } av -= 0.25; if (av * 2 < ww) break;
      const n = Math.max(1, Math.min(4, Math.floor((av * 2 + 1.1) / (ww + 1.1)))), st = n > 1 ? Math.min(2.6, (av * 2 - ww) / (n - 1)) : 0; if (n === 1 && row === 0 && av * 2 < ww + 0.1) break;
      for (let q = 0; q < n; q++) { const m = (q - (n - 1) / 2) * st, l = s > 0 ? m + ww / 2 : m - ww / 2, r = s > 0 ? m - ww / 2 : m + ww / 2; face(mb, [P(a + e, l, y), P(a + e, r, y), P(a + e, r, y + wh), P(a + e, l, y + wh)], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], D.wall, ux * s, 0, uz * s); }
    }
  }
  if (far) return { hr, tan };

  // ---- Zwerchgiebel über der Schauseite
  const plain = kind === 'gable' || kind === 'hip' || kind === 'halfhip'; let cross = 0, cs = 0;
  if (plain && !curl && D.cross && h(107) < D.cross && hr > 1.5 && hl > 3.4) {
    const L = H.front === 0 ? S0 : H.front === 2 ? S1 : null;
    if (L && !L.party) {
      const tg = Math.max(tan, D.crossTan || Math.min(1, tan + 0.15)), g = Math.min(hl * 0.36, hr * 0.94 / tg, 1.7 + h(108) * 1.3), y = g * tg, d = y / tan, s = L.s, room = hl - g - (hipped ? hw * 0.55 : 0.4); if (g > 1.1 && room > 0) {
        const a = D.crossMid ? 0 : (h(109) - 0.5) * 2 * Math.min(room, hl * 0.5), vg = Math.min(0.3, D.vo), ew = Math.min(0.25, eo), Q = (x, w, yy) => P(x, s * w, yy), m = gab >= FACADE0 && !H.map[L.e] ? D.plain : gab, mp = m >= FACADE0 ? H.map[L.e] : null; cross = g; cs = a;
        const fu = (x) => { const f = (s > 0 ? x + hl : hl - x) / (2 * hl); return mp.uL + (mp.uR - mp.uL) * f; }, T = [[a - g, 0], [a + g, 0], [a, y]]; mb.mat = m; face(mb, T.map(([x, yy]) => Q(x, hw + 0.03, yy)), T.map(([x, yy]) => mp ? [fu(x), mp.vT + yy / mp.rowH / 4] : [x, yy]), m >= FACADE0 ? D.wall : D.plainC, wx * s, 0, wz * s);
        const W = M_WIN[D.up] && !mp ? D.up : 0; if (W && y > 1.5) { const [u0, v0, u1, v1, w0, h0] = M_WIN[W], k = Math.min(1, (y * 0.56) / h0, g * 0.9 / w0), ww = w0 * k / 2, e = s; mb.mat = W; face(mb, [Q(a - ww * e, hw + 0.06, 0.18), Q(a + ww * e, hw + 0.06, 0.18), Q(a + ww * e, hw + 0.06, 0.18 + h0 * k), Q(a - ww * e, hw + 0.06, 0.18 + h0 * k)], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], D.wall, wx * s, 0, wz * s); }
        mb.mat = lay; for (const t of [-1, 1]) { const x = a + t * (g + ew), ye = -ew * tg, w1 = hw + vg, len = Math.hypot(g + ew, y - ye); face(mb, [Q(x, w1, ye + 0.03), Q(a, w1, y + 0.03), Q(a, hw - d, y + 0.03), Q(x, hw + ew * tg / tan, ye + 0.03)], [[0, 0], [0, len], [vg + d, len], [vg, 0]], rc, ux * t * 0.6, 1, uz * t * 0.6);
          if (det) { dt.mat = thatch ? lay : M.WOOD; face(dt, [Q(x, w1, ye - 0.17), Q(x, w1, ye + 0.03), Q(a, w1, y + 0.03), Q(a, w1, y - 0.17)], [[0, 0], [0, 0.2], [len, 0.2], [len, 0]], thatch ? mul(rc, 0.8) : WHITE, wx * s, 0, wz * s); mb.mat = lay; } }
      }
    }
  }
  if (!det) return { hr, tan };

  // ---- Traufkasten, Rinne, Ortgang, First
  const th = thatch ? 0.36 : lay === M.GRASS ? 0.3 : 0.17, fas = thatch ? lay : lay === M.GRASS ? M.WOOD : M.METAL, fasC = thatch ? mul(rc, 0.72) : lay === M.GRASS ? DARKW : D.trim ? WHITE : D.x.has('balk') || K.id.startsWith('jp') || curl ? DARKW : GUTTER, sofC = D.x.has('balk') || curl ? DARKW : WOODC;
  for (const L of side) {
    if (L.end && !L.hip) continue; if (L.party || stepped && L.eo < 0.05) continue; const t = -L.eo, A = line(L, t, false), B = line(L, 0, false), ox = (L.end ? ux : wx) * L.s, oz = (L.end ? uz : wz) * L.s, ye = Y(t), flat = L.eo < 0.55 && !thatch;
    for (let q = 0; q + 1 < A.length; q++) {
      const [a, la] = A[q], [e, le] = A[q + 1], [c, lc] = B[q], [f, lf] = B[q + 1]; if (Math.abs(e - a) < 0.05) continue;
      dt.mat = fas; face(dt, [pt(L, a, t, ye - th + la), pt(L, e, t, ye - th + le), pt(L, e, t, ye + le), pt(L, a, t, ye + la)], [[a, 0], [e, 0], [e, th], [a, th]], fasC, ox, 0, oz);
      if (L.eo > 0.08) { dt.mat = thatch ? lay : M.WOOD; const yi = flat ? ye - th : -th; face(dt, [pt(L, c, 0, yi + (flat ? la : lc)), pt(L, f, 0, yi + (flat ? le : lf)), pt(L, e, t, ye - th + le), pt(L, a, t, ye - th + la)], [[c, 0], [f, 0], [e, L.eo], [a, L.eo]], thatch ? mul(rc, 0.6) : sofC, 0, -1, 0); }
    }
  }
  const board = thatch ? lay : M.WOOD, bCol = thatch ? mul(rc, 0.75) : D.hallRoof ? GUTTER : D.trim ? WHITE : D.x.has('balk') || curl || h(84) < 0.5 ? DARKW : WHITE, bh = thatch ? 0.34 : 0.2;
  if (!stepped) for (const E of [E0, E1]) {
    if (E.party || (E.hip && kind !== 'irimoya')) continue; const up = kind === 'irimoya', s = E.s, a1 = s * (up ? hl - t1 : hl), a2 = s * (up ? hl - t1 + top : hl + E.eo), hh = kind === 'halfhip' ? 0.42 : 0; if (Math.abs(a2 - a1) < 0.02) continue;
    for (const L of [S0, S1]) {
      const T = hh ? [-L.eo, hw * (1 - hh)] : up ? prof.filter(p => p[0] >= t1 - 1e-6).map(p => p[0]) : [-L.eo, ...prof.map(p => p[0])], X = T.filter((t, i) => !i || t > T[i - 1] + 0.01); if (X.length > 1 && !up && X[1] === 0 && prof.length === 2) X.splice(1, 1);
      for (let j = 0; j + 1 < X.length; j++) {
        const w0 = L.s * (hw - X[j]), w1 = L.s * (hw - X[j + 1]), y0 = Y(X[j]), y1 = Y(X[j + 1]), len = Math.hypot(w1 - w0, y1 - y0);
        dt.mat = board; face(dt, [P(a2, w0, y0 - bh), P(a2, w0, y0), P(a2, w1, y1), P(a2, w1, y1 - bh)], [[0, 0], [0, bh], [len, bh], [len, 0]], bCol, ux * s, 0, uz * s);
        dt.mat = thatch ? lay : M.WOOD; face(dt, [P(a1, w0, y0 - 0.04), P(a2, w0, y0 - 0.04), P(a2, w1, y1 - 0.04), P(a1, w1, y1 - 0.04)], [[0, 0], [E.eo, 0], [E.eo, len], [0, len]], thatch ? mul(rc, 0.6) : D.x.has('balk') ? DARKW : WOODC, wx * L.s * tan, -1, wz * L.s * tan);
      }
    }
    if (D.x.has('balk') && E.eo > 0.6) for (const w of [0, -hw * 0.5, hw * 0.5, -hw + 0.1, hw - 0.1]) { const y = Y(hw - Math.abs(w)) - 0.07, x = (a1 + a2 - s * 0.12) / 2, p = P(x, w, 0); box(dt, p[0], p[2], ux, uz, Math.abs(a2 - a1) / 2 - 0.06, 0.09, yt + y - 0.24, yt + y, M.WOOD, DARKW, null, null, true, s > 0 ? 3 : 1); }   // Pfettenköpfe
  }
  const ridgeA = E0.hip ? kind === 'irimoya' ? hl - t1 + top : hl - tTop : hl + (stepped ? -0.34 : E0.eo) - (kind === 'halfhip' && !party[3] ? E0.eo + hw * 0.336 : 0), ridgeB = E1.hip ? kind === 'irimoya' ? hl - t1 + top : hl - tTop : hl + (stepped ? -0.34 : E1.eo) - (kind === 'halfhip' && !party[1] ? E1.eo + hw * 0.336 : 0);
  if (tTop > hw - 0.02 && ridgeA + ridgeB > 0.8 && lay !== M.SEAM && lay !== M.FLATROOF) {
    const asia = lay === M.BARREL && (curl || /^(jp|kr|cn|tw)/.test(K.id)), w = thatch ? 0.42 : asia ? 0.16 : 0.15, sl = Y(hw) - Y(hw - w); dt.mat = asia ? M.PLASTER : thatch ? lay : lay === M.CORR ? M.METAL : lay; const c = asia ? mul(rc, 0.85) : mul(rc, thatch ? 0.7 : 0.86), hi = asia ? 0.34 : thatch ? 0.14 : 0.07;
    for (const s of [-1, 1]) face(dt, [P(-ridgeA, s * w, hr - sl + (asia ? 0 : hi)), P(ridgeB, s * w, hr - sl + (asia ? 0 : hi)), P(ridgeB, asia ? s * w : 0, hr + hi), P(-ridgeA, asia ? s * w : 0, hr + hi)], [[0, 0], [ridgeA + ridgeB, 0], [ridgeA + ridgeB, 0.3], [0, 0.3]], c, wx * s, asia ? 0 : 1, wz * s);
    if (asia) { dt.mat = lay; face(dt, [P(-ridgeA - 0.1, -w - 0.04, hr + hi), P(ridgeB + 0.1, -w - 0.04, hr + hi), P(ridgeB + 0.1, w + 0.04, hr + hi), P(-ridgeA - 0.1, w + 0.04, hr + hi)], [[0, 0], [ridgeA + ridgeB, 0], [ridgeA + ridgeB, 0.4], [0, 0.4]], rc, 0, 1, 0); for (const [x, t] of [[-ridgeA, -1], [ridgeB, 1]]) { const p = P(x, 0, 0); box(dt, p[0], p[2], ux, uz, 0.1, w + 0.08, yt + hr - 0.25, yt + hr + 0.62, M.PLASTER, c); } }
  }

  // ---- Kamine
  const home = D.type === 'house' || D.type === 'block' || D.type === 'station', rich = H.rich;
  if (home && b.area > 40 && h(85) < D.ch) {
    const brick = D.plain === M.BRICK || D.x.has('pots') || D.x.has('aussen') || h(88) < 0.5, m = brick ? M.BRICK : D.plain === M.RUBBLE || D.plain === M.ASHLAR ? D.plain : M.PLASTER, c = brick ? D.plain === M.BRICK ? D.plainC : CHIM : m === M.PLASTER ? CHIMG : D.plainC;
    if (D.x.has('aussen') && plain && !party[1] && !E1.hip && H.room(1, 1.2) > 1) {   // Außenkamin an der Giebelwand
      const w = (h(86) - 0.5) * hw * 0.5, p = P(hl + 0.22, w, 0), q = P(hl + 0.22, w, 0); box(dt, p[0], p[2], ux, uz, 0.24, 0.75, H.ground - 0.5, yt + hr * 0.25, M.BRICK, c); box(dt, q[0], q[2], ux, uz, 0.24, 0.42, yt + hr * 0.25, yt + hr + 0.7, M.BRICK, c, M.PLAIN, [0.25, 0.25, 0.25]);
    } else if (D.x.has('pots') && kind === 'gable') {   // Schornsteinkopf auf der Giebelwand mit Tonrohren
      const two = !S.row && h(87) < 0.5; for (const E of two ? [E0, E1] : [h(86) < 0.5 ? E0 : E1]) { const p = P(E.s * (hl - 0.4), 0, 0), k = 2 + Math.floor(h(110) * 2.6), len = 0.26 + k * 0.2; box(dt, p[0], p[2], ux, uz, 0.3, len, yt + Y(hw - len) - 0.3, yt + hr + 0.95, m, c, M.CONCRETE, [0.6, 0.58, 0.54]); if (hash32(S.a, S.b, 111) < rich) for (let q = 0; q < k; q++) { const r = P(E.s * (hl - 0.4), (q - (k - 1) / 2) * 0.4, 0); round(dt, r[0], r[2], 0.13, 0.1, yt + hr + 0.95, yt + hr + 1.4, 4, M.PLASTER, POT); } }
    } else {
      const a = (h(86) - 0.5) * (hipped ? Math.max(0.4, hl - hw) : hl) * 1.1, w = (h(87) < 0.5 ? -1 : 1) * hw * 0.22, p = P(a, w, 0); if (Math.abs(a - cs) > cross + 0.6 || !cross) box(dt, p[0], p[2], ux, uz, 0.42, 0.3, yt + Y(hw - Math.abs(w)) - 0.5, yt + hr + 0.75, m, c, M.PLAIN, [0.25, 0.25, 0.25]);
    }
  }
  // ---- Gauben, Dachfenster, Solaranlage
  if (home && plain && !curl && !(thatch && b.nass) && tan > 0.6 && hr > 2.3 && hl > 2.6) for (const L of [S0, S1]) {
    if (L.party) continue; const s = L.s, q = h(89 + s), f = 0.24, aM = hipped ? hl - hw * f - 1.9 : hl - 1.5; if (aM < 0) continue;
    const nd = Math.max(1, Math.min(5, Math.floor((aM * 2 + 2.2) / 4))), at = (i) => nd > 1 ? -aM + i * 2 * aM / (nd - 1) : 0, free = (a, w) => !(cross && (s < 0) === (H.front === 0) && Math.abs(a - cs) < cross + w);
    if (q < D.dorm && !(D.solar && q > 0.98)) { const art = gaube(K, h(112)); for (let i = 0; i < nd; i++) if (free(at(i), 1.3)) dormer(L, at(i), f, art); }
    else if (!thatch && Math.abs(b.lat ?? 90) > 23.5 && q < D.dorm + (D.skylight ?? 0.34)) { for (let i = 0; i < nd; i++) if (free(at(i), 0.8) && hash32(S.a + i, S.b + s, 90) < 0.7) skylight(L, at(i)); }
  }
  if (home && plain && !curl && !thatch && D.solar && tan < 1.2 && hl > 3) for (const L of [S0, S1]) if (!L.party && h(113 + L.s) < D.solar && !(cross && (L.s < 0) === (H.front === 0))) {
    const s = L.s, m = (hipped ? hl - hw * 0.8 : hl) * 0.78, off = 0.1, sl = Math.hypot(1, tan), N = (a, f) => { const p = P(a, s * hw * (1 - f), hr * f); return [p[0] + wx * s * off * tan / sl, p[1] + off / sl, p[2] + wz * s * off * tan / sl]; }; if (m < 1) continue;
    dt.mat = M.F_GLASS; const u = Math.max(1, Math.round(m * 2 / 1.1)) / 32; face(dt, [N(-m, 0.2), N(m, 0.2), N(m, 0.8), N(-m, 0.8)], [[0.003, 0.02], [0.122, 0.02], [0.122, 0.18], [0.003, 0.18]], SOLAR, wx * s, 1, wz * s);
    dt.mat = M.PLAIN; for (let i = 1; i < u * 32; i++) { const a = -m + i * 2 * m / (u * 32); const e = 0.02, p = [N(a - e, 0.2), N(a + e, 0.2), N(a + e, 0.8), N(a - e, 0.8)]; for (const v of p) v[1] += 0.012; if (i % 2 === 0) face(dt, p, [[0, 0], [1, 0], [1, 1], [0, 1]], [0.55, 0.57, 0.6], wx * s, 1, wz * s); }
  }
  return { hr, tan, cross, cs };

  function skylight(L, a) {
    const s = L.s, sl = Math.hypot(1, tan), f0 = 0.42, f1 = f0 + 1.15 / (hw * sl), w = 0.42, off = 0.06; if (f1 > 0.9) return;
    const N = (q, f) => { const p = P(q, s * hw * (1 - f), hr * f); return [p[0] + wx * s * off * tan / sl, p[1] + off / sl, p[2] + wz * s * off * tan / sl]; };
    dt.mat = M.F_GLASS; face(dt, [N(a - w, f0), N(a + w, f0), N(a + w, f1), N(a - w, f1)], [[0.003, 0.02], [0.122, 0.02], [0.122, 0.18], [0.003, 0.18]], WHITE, wx * s, 1, wz * s);
  }
  // Gaube: 'schlepp' mit flach geneigtem Dach, 'spitz' mit eigenem Giebel, 'kasten' mit Flachdach
  function dormer(L, a, f, art) {
    const s = L.s, W = M_WIN[D.up] ? D.up : M.F_HOUSE, [u0, v0, u1, v1, w0, h0] = M_WIN[W], k = Math.min(1, 1.3 / h0), ww = Math.min(1.05, w0 * k / 2) * (art === 'kasten' ? 1.7 : 1), hh = h0 * k, yF = hr * f, wF = hw * (1 - f), Q = (x, w, y) => P(x, s * w, y);
    const top = yF + hh, back = art === 'spitz' ? hh / tan : hh / (tan - (art === 'kasten' ? 0.03 : 0.18)), yB = yF + back * tan, wB = wF - back; if (wB < hw * 0.06) return; const chk = D.plain === M.BRICK ? M.SLATE : D.plain, cc = chk === M.SLATE ? mul(rc, 0.9) : D.plainC;
    dt.mat = W; const e = s; face(dt, [Q(a - ww * e, wF, yF), Q(a + ww * e, wF, yF), Q(a + ww * e, wF, top), Q(a - ww * e, wF, top)], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], D.wall, wx * s, 0, wz * s);
    dt.mat = chk; for (const t of [-1, 1]) face(dt, [Q(a + t * ww, wF, yF), Q(a + t * ww, wF, top), Q(a + t * ww, wB, art === 'spitz' ? top : yB)], [[0, 0], [0, hh], [back, hh]], cc, ux * t, 0, uz * t);
    const o = 0.18, v = 0.22; dt.mat = lay === M.THATCH ? M.TILES : lay;
    if (art === 'spitz') {
      const g = ww + o, yr = g * 0.9, bk = (hh + yr) / tan; dt.mat = chk; face(dt, [Q(a - ww, wF, top), Q(a + ww, wF, top), Q(a, wF, top + ww * 0.9)], [[0, 0], [2 * ww, 0], [ww, ww]], D.plain === M.BRICK ? WHITE : D.plainC, wx * s, 0, wz * s);
      for (const t of [-1, 1]) { dt.mat = lay === M.THATCH ? M.TILES : lay; face(dt, [Q(a + t * g, wF + v, top - o * 0.9 + 0.03), Q(a, wF + v, top + ww * 0.9 + 0.03), Q(a, wF - (hh + ww * 0.9) / tan, top + ww * 0.9 + 0.03), Q(a + t * g, wF - (hh - o * 0.9) / tan, top - o * 0.9 + 0.03)], [[0, 0], [0, g * 1.35], [bk, g * 1.35], [bk, 0]], rc, ux * t, 1, uz * t); }
      return;
    }
    if (art === 'kasten') { dt.mat = M.SEAM; face(dt, [Q(a - ww - o, wF + v, top + 0.05), Q(a + ww + o, wF + v, top + 0.05), Q(a + ww + o, wB, yB + 0.05), Q(a - ww - o, wB, yB + 0.05)], [[0, 0], [2 * ww, 0], [2 * ww, back], [0, back]], PAL.zinc[0], 0, 1, 0); dt.mat = M.WOOD; face(dt, [Q(a - ww - o, wF + v, top - 0.15), Q(a + ww + o, wF + v, top - 0.15), Q(a + ww + o, wF + v, top + 0.05), Q(a - ww - o, wF + v, top + 0.05)], [[0, 0], [2 * ww, 0], [2 * ww, 0.2], [0, 0.2]], WHITE, wx * s, 0, wz * s); return; }
    face(dt, [Q(a - ww - o, wF + v, top - 0.04), Q(a + ww + o, wF + v, top - 0.04), Q(a + ww + o, wB, yB + 0.06), Q(a - ww - o, wB, yB + 0.06)], [[0, 0], [2 * ww, 0], [2 * ww, back], [0, back]], rc, 0, 1, 0);
    dt.mat = M.WOOD; face(dt, [Q(a - ww - o, wF + v, top - 0.05), Q(a + ww + o, wF + v, top - 0.05), Q(a + ww + o, wB, yB + 0.05), Q(a - ww - o, wB, yB + 0.05)], [[0, 0], [2 * ww, 0], [2 * ww, back], [0, back]], WOODC, 0, -1, 0);
  }
}
const R3 = (K) => K.id.startsWith('fr');
const gaube = (K, q) => /^nl|^be/.test(K.id) ? q < 0.75 ? 'kasten' : 'spitz' : /^(gb|ie|us|ca|fr|no|se|lu)/.test(K.id) ? q < 0.85 ? 'spitz' : 'kasten' : q < 0.42 ? 'schlepp' : q < 0.8 ? 'spitz' : 'kasten';

// Rundbauten: Jurte, Rundhütte (Kegeldach über rundem Grundriss)
export function coneRoof(mb, dt, o, r, yt, D, rc, det) {
  const thatch = D.roofLay === M.THATCH, e = thatch ? 0.55 : 0.12, H = r * D.pitch, n = 14, k = H / r;
  round(mb, o.cx, o.cz, r + e, 0, yt - e * k, yt + H, n, D.roofLay, rc);
  if (!thatch) round(mb, o.cx, o.cz, 0.5, 0.42, yt + H - 0.5 * k, yt + H - 0.5 * k + 0.22, 8, M.WOOD, [0.6, 0.35, 0.2], true);
  if (det && thatch) { round(dt, o.cx, o.cz, 0.34, 0.1, yt + H - 0.24, yt + H + 0.32, 6, M.THATCH, mul(rc, 0.7), true); round(dt, o.cx, o.cz, r + e, r + e, yt - e * k - 0.22, yt - e * k, n, M.THATCH, mul(rc, 0.65)); }
}
// Trulli: Steinkegel mit Kalkspitze über quadratischen Räumen
export function trulli(mb, dt, o, yt, D, rc, det) {
  const m = Math.max(1, Math.round(o.hl / o.hw)), w = Math.min(o.hw, o.hl / m), lidC = [0.93, 0.93, 0.91]; mb.mat = M.PLASTER;
  const P = (a, b) => [o.cx + o.ux * a - o.uz * b, o.cz + o.uz * a + o.ux * b], c = [[-o.hl, -o.hw], [o.hl, -o.hw], [o.hl, o.hw], [-o.hl, o.hw]].map(q => P(...q)); face(mb, c.map(p => [p[0], yt, p[1]]), c.map(p => [p[0], p[1]]), lidC, 0, 1, 0);
  for (let i = 0; i < m; i++) { const p = P(-o.hl + (i + 0.5) * 2 * o.hl / m, 0), r = w * 0.93, H = r * D.pitch * 1.05; round(mb, p[0], p[1], r, 0.12, yt, yt + H, 12, M.SLATE, rc); round(mb, p[0], p[1], r * 0.3, 0.1, yt + H * 0.74, yt + H * 1.02, 8, M.PLASTER, lidC, true); if (det) round(dt, p[0], p[1], 0.2, 0.12, yt + H * 1.02, yt + H * 1.02 + 0.3, 6, M.PLASTER, lidC, true); }
}
