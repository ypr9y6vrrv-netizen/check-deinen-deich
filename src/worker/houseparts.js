// Zutaten am Haus: Treppen, Vordächer, Vorbauten, Veranden, Balkone aller Art, Feuertreppen, Erker, Eckbretter, Klimageräte und alles,
// was auf flachen Dächern steht. Meist nur in der Nähe sichtbar (dt), Geländer als eigenes Netz (rl, siehe world/surfaces.js)
import { hash32 } from '../shared/geo.js';
import { M, M_WIN, RAIL, DOOR } from '../shared/surf.js';
import { face, wall, box, round, panel, block, window1, rail, railing } from './forms.js';
import { WHITE, GUTTER } from './boxroof.js';

const STEP = [0.66, 0.65, 0.62], IRON = [0.13, 0.14, 0.15], WHITER = [0.92, 0.92, 0.9], WOODR = [0.4, 0.27, 0.17], STEELR = [0.55, 0.57, 0.59], GREY = [0.72, 0.72, 0.7], DARKW = [0.45, 0.36, 0.28];
const mul = (c, k) => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)], pick = (l, q) => l[Math.min(l.length - 1, Math.floor(q * l.length))];
const post = (mb, p, F, r, y0, y1, mat, col) => box(mb, p[0], p[2], F.tx, F.tz, r, r, y0, y1, mat, col, null);

// H: { b, D, S, K, R, h, n, front, party, F(i) Wandrahmen, map[i] Fassadenlage, y0, yg, yt, ground, gh, hr, mb, dt, rl, room(i, max, foot), hAt, doors, flat (Dachhöhe) }
export function dress(H) {
  const { D, front } = H;
  if (front >= 0 && !H.b.minH) entrance(H);
  if (D.lift > 1.5 && H.yg > H.y0 + 1) stilts(H);
  if (D.trim || D.weiss) trim(H);
  if (D.x.has('band')) band(H);
  if (D.x.has('erker')) bays(H);
  if (D.x.has('balk')) alpine(H);
  if (D.bal && H.balk > 0) balconies(H);
  if (D.x.has('ac')) aircon(H);
  if (H.pipe) pipes(H);
  if (H.flat !== null) roofKit(H);
}

// ---------------------------------------------------------------- Eingang
function entrance(H) {
  const { D, dt, rl, h, front, yg, K } = H, F = H.F(front), house = D.type === 'house', veranda = D.x.has('ver'), porch = D.x.has('porch') || veranda;
  if (porch && house && D.lift < 1.5 && verandah(H, F, veranda)) return;
  for (const [a, w] of H.doors.slice(0, 5)) {
    const free = H.room(front, 3, true), dg = Math.min(1.1, free), g = H.hAt(F.at(a, 0.9, 0)[0], F.at(a, 0.9, 0)[2]), rise = yg - g;
    if (rise > 0.12 && free > 0.55) stoop(H, F, a, w + 0.5, yg, Math.min(free, 3), D.x.has('stiege') ? D.plain : M.CONCRETE, D.x.has('stiege') ? mul(D.plainC, 0.95) : STEP);
    if (D.lift < 1.5 && !D.shop && (house || D.type === 'block') && free > 0.9 && !K.heiss && !D.alt && h(121) < (house ? 0.42 : 0.6) * H.rich) {   // Vordach
      const y = yg + 2.42, d = Math.min(house ? 0.95 : 1.4, dg + 0.2), c = pick([GREY, [0.42, 0.44, 0.46], WHITER], h(122)); block(dt, F, a - w / 2 - 0.35, a + w / 2 + 0.35, 0, d, y, y + 0.11, M.PLAIN, c, { under: true }); if (!house) for (const s of [-1, 1]) post(dt, F.at(a + s * (w / 2 + 0.25), d - 0.1, 0), F, 0.04, yg - 0.3, y, M.METAL, STEELR);
    }
  }
}
// Stufen vor einer Tür: von yg hinab zum Gelände, höchstens d tief
function stoop(H, F, a, w, yg, d, mat, col) {
  const { dt, rl, D } = H; let n = 1, g = yg, run = 0.3; for (let q = 0; q < 3; q++) { const p = F.at(a, Math.min(d, n * run + 0.5), 0); g = Math.min(yg - 0.05, H.hAt(p[0], p[2]) + 0.03); n = Math.max(1, Math.min(12, Math.round((yg - g) / 0.185))); run = Math.min(0.3, (d - 0.15) / n); } if (run < 0.12) return;
  const x0 = a - w / 2, x1 = a + w / 2, st = (yg - g) / n; if (n < 2) { block(dt, F, x0, x1, 0, Math.min(d, 0.95), g - 0.4, yg - 0.02, mat, col); return; }
  const side = [F.at(x1, 0, g - 0.5)], uv = [[0, 0]];
  for (let i = 0; i < n; i++) { const y = yg - i * st, d0 = i * run, d1 = (i + 1) * run; dt.mat = mat; const p = F.at(x0, d1, 0), q = F.at(x1, d1, 0); wall(dt, q[0], q[2], p[0], p[2], F.nx, F.nz, i === n - 1 ? g - 0.4 : y - st, y, 0, w, 0, st, col); face(dt, [F.at(x0, d0, y), F.at(x1, d0, y), F.at(x1, d1, y), F.at(x0, d1, y)], [[0, 0], [w, 0], [w, run], [0, run]], mul(col, 1.06), 0, 1, 0); }
  for (const [x, s] of [[x0, -1], [x1, 1]]) { const P = [F.at(x, 0, g - 0.5), F.at(x, n * run, g - 0.5), F.at(x, n * run, g + st)], U = [[0, 0], [n * run, 0], [n * run, 0.5]]; if (n > 1) { P.push(F.at(x, run, yg), F.at(x, 0, yg)); U.push([run, 1], [0, 1]); } dt.mat = mat; face(dt, P, U, mul(col, 0.92), F.tx * s, 0, F.tz * s); }
  if (n > 3) for (const x of [x0 + 0.04, x1 - 0.04]) { const p = F.at(x, 0.05, 0), q = F.at(x, n * run, 0); rail(rl, p[0], p[2], q[0], q[2], yg, g + st * 0.5, 0.92, D.alt ? RAIL.ZIER : RAIL.EISEN, IRON); }
}
// Vorbau (Dach auf Stützen vor der Schauseite) oder Veranda (auch an den Seiten)
function verandah(H, F, around) {
  const { D, dt, rl, yg, h, front, n } = H, free = H.room(front, 3.2, true), d = Math.min(D.x.has('stelz') ? 2.2 : 2.3, free - 0.4); if (d < 1.4 || H.l(front) < 3.4) return false;
  const l = F.l, gA = H.hAt(...XZ(F.at(l * 0.2, d, 0))), gB = H.hAt(...XZ(F.at(l * 0.8, d, 0))), low = Math.min(gA, gB); if (yg - low > 1.6 || Math.max(gA, gB) > yg + 0.35) return false;
  const door = H.doors[0] || [l / 2, 1], full = around || l < 10 || h(123) < 0.5, a0 = full ? 0 : Math.max(0, Math.min(l * 0.45, door[0] - l * 0.28)), a1 = full ? l : Math.min(l, a0 + l * 0.55), wood = D.trim || D.plain === M.WOOD, col = wood ? WHITER : mul(D.wall, 1.02);
  const walls = [[F, a0, a1, 0, 0, true]]; if (around && n === 4) for (const s of [-1, 1]) { const i = (front + s + n) % n, G = H.F(i), r = H.room(i, 3, true); if (H.party[i] || r < d + 0.3) continue; walls[0][s < 0 ? 4 : 3] = d; walls.push([G, 0, Math.min(G.l, G.l), s < 0 ? d : 0, s < 0 ? 0 : d, false]); }
  const top = Math.min(H.yt - 0.05 + (H.eave ?? 0), yg + (H.gh || 2.8) + 0.12), lay = D.roofLay === M.FLATROOF || D.roofLay === M.CONCRETE ? M.SEAM : D.roofLay, drop = 0.42;
  for (const [G, x0, x1, eL, eR, main] of walls) {
    const X0 = x0 - (main ? eL : eL ? d : 0), X1 = x1 + (main ? eR : eR ? d : 0), w = x1 - x0; let g = Infinity; for (const q of [0, 0.5, 1]) g = Math.min(g, H.hAt(...XZ(G.at(x0 + w * q, d, 0))));
    // Boden, Dach (an den Ecken auf Gehrung), Stirnbrett
    block(dt, G, main ? X0 : x0, main ? X1 : x1, 0, d, g - 0.4, yg + 0.03, wood ? M.WOOD : M.CONCRETE, wood ? [0.62, 0.58, 0.52] : STEP);
    const o = 0.28, L0 = eL ? d + o : o, L1 = eR ? d + o : o, len = Math.hypot(d + o, drop), T = [G.at(x0 - (eL ? 0 : o), 0, top), G.at(x1 + (eR ? 0 : o), 0, top), G.at(x1 + L1, d + o, top - drop), G.at(x0 - L0, d + o, top - drop)], U = [[x0, len], [x1, len], [x1 + L1, 0], [x0 - L0, 0]];
    dt.mat = lay; face(dt, T, U, D.roofCol, G.nx, 1, G.nz); dt.mat = M.WOOD; face(dt, T.map(p => [p[0], p[1] - 0.07, p[2]]), U, mul(col, 0.92), 0, -1, 0);
    const p = G.at(x0 - L0, d + o, 0), q = G.at(x1 + L1, d + o, 0); dt.mat = M.WOOD; wall(dt, q[0], q[2], p[0], p[2], G.nx, G.nz, top - drop - 0.2, top - drop + 0.02, 0, q[0] - p[0], 0, 0.2, col);
    // Pfosten und Brüstung
    const m = Math.max(1, Math.round((X1 - X0) / 2.7)), thick = D.K === 'craftsman', r = thick ? 0.16 : 0.075, at = (k) => X0 + 0.14 + (X1 - X0 - 0.28) * k / m;
    for (let k = 0; k <= m; k++) { if (!main && (eL ? k === 0 : k === m) && (eL || eR)) continue; post(dt, G.at(at(k), d - 0.14, 0), G, r, yg, top - drop + 0.02, wood ? M.WOOD : M.PLASTER, col); if (thick) post(dt, G.at(at(k), d - 0.14, 0), G, 0.26, yg, yg + 1, M.RUBBLE, [0.66, 0.6, 0.52]); }
    if (H.rich > 0.4 && (wood || h(124) < 0.5)) for (let k = 0; k < m; k++) { const s0 = at(k), s1 = at(k + 1); if (main && door[0] > s0 - 0.4 && door[0] < s1 + 0.4) continue; const A = G.at(s0, d - 0.14, 0), B = G.at(s1, d - 0.14, 0); rail(rl, A[0], A[2], B[0], B[2], yg + 0.03, yg + 0.03, 0.85, RAIL.HOLZ, col); }
    if (main && yg - g > 0.14) { const G2 = { ...G, at: (a, e, y) => G.at(a, e + d, y) }; stoop(H, G2, door[0], 1.6, yg + 0.02, Math.min(1.8, free - d + 0.4), wood ? M.WOOD : M.CONCRETE, STEP); }
  }
  return true;
}
const XZ = (p) => [p[0], p[2]];
// Haus auf Pfählen: Stützen, Bodenplatte steht im Hauptnetz (buildings.js), Treppe zur Tür
function stilts(H) {
  const { D, dt, rl, n, y0, yg } = H, c = D.plain === M.WOOD || D.plain === M.LAP ? DARKW : [0.75, 0.73, 0.69];
  for (let i = 0; i < n; i++) { const F = H.F(i), m = Math.max(1, Math.round(F.l / 3)); for (let k = 0; k < m; k++) { const p = F.at(0.15 + (F.l - 0.3) * k / m, -0.15, 0); post(dt, p, F, 0.1, H.hAt(p[0], p[2]) - 0.5, yg, M.WOOD, c); } }
  const F = H.F(H.front), [a] = H.doors[0] || [F.l / 2]; const free = H.room(H.front, 3.4, true); if (free < 1.6) return;
  const p0 = F.at(a, Math.min(free, 3), 0), g = H.hAt(p0[0], p0[2]), run = Math.min(free, (yg - g) * 1.05), w = 0.55; dt.mat = M.WOOD; block(dt, F, a - w - 0.2, a + w + 0.2, 0, 0.9, yg - 0.1, yg, M.WOOD, c, { under: true });
  const m = Math.max(4, Math.round((yg - g) / 0.24)); for (let k = 1; k < m; k++) { const y = yg - (yg - g) * k / m, d = 0.9 + (run - 0.5) * k / m; face(dt, [F.at(a - w, d - 0.14, y), F.at(a + w, d - 0.14, y), F.at(a + w, d + 0.14, y), F.at(a - w, d + 0.14, y)], [[0, 0], [1, 0], [1, 0.3], [0, 0.3]], c, 0, 1, 0); }
  for (const s of [-w, w]) { const A = F.at(a + s, 0.9, 0), B = F.at(a + s, 0.4 + run, 0); rail(rl, A[0], A[2], B[0], B[2], yg - 0.1, g, 0.95, RAIL.HOLZ, D.trim ? WHITER : WOODR); }
}

// ---------------------------------------------------------------- Wände
function trim(H) {   // Eckbretter und Fries an Holzhäusern
  const { dt, D, n, yg, yt } = H, c = H.trimC || WHITER, w = 0.13; if (hash32(H.S.a, H.S.b, 125) > H.rich) return; const y1 = yt - 0.02;
  for (let i = 0; i < n; i++) { if (H.party[i]) continue; const F = H.F(i); if (F.l < 1.7) continue; for (const [a, b] of [[0, w], [F.l - w, F.l]]) panel(dt, F, a, b, yg, y1, 0.022, M.WOOD, [0, 0, w, y1 - yg], c); }
  if (D.weiss && H.front >= 0) { const F = H.F(H.front), a = F.l / 2; for (const s of [-1, 1]) panel(dt, F, a + s * 2.2 - 0.09, a + s * 2.2 + 0.09, yg, yg + 3.5, 0.05, M.WOOD, [0, 0, 0.2, 3.5], c); panel(dt, F, a - 2.3, a + 2.3, yg + 3.42, yg + 3.6, 0.05, M.WOOD, [0, 0, 4.6, 0.2], c); }
}
function band(H) {   // farbiger Sockel und Eckstreifen (Portugal, Griechenland)
  const { dt, n, yg, yt, h, front } = H, c = pick([[0.27, 0.42, 0.63], [0.83, 0.64, 0.22], [0.55, 0.55, 0.53], [0.27, 0.42, 0.63], [0.66, 0.3, 0.22]], h(126)), y1 = yg + 0.72;
  for (let i = 0; i < n; i++) {
    if (H.party[i]) continue; const F = H.F(i); if (F.l < 1.7) continue; let a = 0; const D0 = i === front ? H.doors.map(d => [d[0] - d[1] / 2 - 0.12, d[0] + d[1] / 2 + 0.12]).sort((p, q) => p[0] - q[0]) : [];
    for (const [s, e] of [...D0, [F.l, F.l]]) { if (s - a > 0.1) panel(dt, F, a, s, yg - 0.05, y1, 0.018, M.PLASTER, [a, 0, s, 0.77], c); a = Math.max(a, e); }
    for (const [s, e] of [[0, 0.3], [F.l - 0.3, F.l]]) panel(dt, F, s, e, y1, yt - 0.02, 0.018, M.PLASTER, [0, 0, 0.3, yt - y1], c);
  }
}
// Erker mit schrägen Seiten über alle Geschosse (San Francisco, viktorianische Häuser)
function bays(H) {
  const { D, mb, front, yg, yt, gh, h } = H; if (front < 0) return; const F = H.F(front), m = H.map[front]; if (!m || F.l < 4.2) return; const free = H.room(front, 1), st = F.l / m.nb, W = M_WIN[D.up] ? D.up : 0; if (free < 0.75 || !W) return;
  const foot = H.room(front, 1.2, true) > 0.9 && !D.shop, dep = 0.72, door = H.doors[0] ? H.doors[0][0] : -9, list = []; for (let q = 0; q < m.nb; q++) { const a = (q + 0.5) * st; if ((foot && Math.abs(a - door) < 1.7) || (list.length && a - list[list.length - 1] < 3.3) || a < 1.25 || a > F.l - 1.25) continue; list.push(a); }
  const y0 = foot ? yg - 0.9 : yg + (gh || 3) - 0.35, y1 = yt - (H.flat !== null ? 0.55 : 0.12), w = Math.min(2.3, st * 1.05 + 0.35) / 2, wf = w - 0.5, ww = M_WIN[W];
  for (const a of list.slice(0, 3)) {
    const P = [F.at(a - w, 0, 0), F.at(a - wf, dep, 0), F.at(a + wf, dep, 0), F.at(a + w, 0, 0)], L = [[0, 1], [1, 2], [2, 3]];
    for (const [i, j] of L) {
      const p = P[i], q = P[j], l = Math.hypot(q[0] - p[0], q[2] - p[2]), tx = (q[0] - p[0]) / l, tz = (q[2] - p[2]) / l, G = { at: (s, d, y) => [p[0] + tx * s - tz * d * -1, y, p[2] + tz * s + tx * d * -1], nx: 0, nz: 0 }; let nx = tz, nz = -tx; if (nx * F.nx + nz * F.nz < 0) { nx = -nx; nz = -nz; } G.nx = nx; G.nz = nz; G.at = (s, d, y) => [p[0] + tx * s + nx * d, y, p[2] + tz * s + nz * d];
      mb.mat = D.plain; wall(mb, q[0], q[2], p[0], p[2], nx, nz, y0, y1, 0, l, 0, y1 - y0, D.plainC); const k = Math.min(1, (l - 0.1) / ww[4]);
      for (let r = foot ? -1 : 0; r < m.upN; r++) { const yf = r < 0 ? yg + 0.75 : m.yb + (r + 0.27) * m.rowH, hh = Math.min(ww[5], m.rowH * 0.62); if (yf + hh < y1 - 0.05) window1(mb, G, l / 2, yf, 0.03, W, D.wall, ww[4] * k, hh); }
    }
    const top = P.map(p => [p[0], y1, p[2]]), U = P.map(p => [p[0], p[2]]); mb.mat = M.SEAM; face(mb, top, U, D.roofLay === M.FLATROOF ? GUTTER : D.roofCol, 0, 1, 0); if (!foot) { mb.mat = D.plain; face(mb, P.map(p => [p[0], y0, p[2]]), U, D.plainC, 0, -1, 0); }
    if (H.trimC || D.trim) for (const y of [y1 - 0.16, foot ? 0 : y0]) if (y) for (const [i, j] of L) { const p = P[i], q = P[j], nx = F.nx * 0.02, nz = F.nz * 0.02; H.dt.mat = M.WOOD; wall(H.dt, q[0] + nx, q[2] + nz, p[0] + nx, p[2] + nz, F.nx, F.nz, y, y + 0.18, 0, 1, 0, 0.18, WHITER); }
  }
}
// Alpenbalkon mit Blumenkästen an Giebel- und Traufseite
function alpine(H) {
  const { D, dt, rl, h } = H; let k = 0; const order = [H.front, 1, 3, 0, 2].filter((v, i, a) => v >= 0 && a.indexOf(v) === i);
  for (const i of order) {
    if (k > 1 || H.party[i] || !H.map[i]) continue; const F = H.F(i), m = H.map[i], ev = i & 1 ? D.vo : D.eo, d = Math.min(1.15, ev - 0.1, H.room(i, 1.6) - 0.2); if (d < 0.7 || F.l < 4 || !m.upN || (k && h(127) < 0.5)) continue; k++;
    const a0 = 0.12, a1 = F.l - 0.12, c = D.plain === M.WOOD ? mul(D.plainC, 0.8) : [0.4, 0.27, 0.17];
    for (let r = 0; r < Math.min(m.upN, k > 1 ? 1 : 4); r++) {
      const y = m.yb + r * m.rowH - 0.04; block(dt, F, a0, a1, 0, d, y - 0.14, y, M.WOOD, c, { under: true }); railing(rl, F, a0, a1, 0, d - 0.03, y, 0.98, RAIL.ALPIN, D.plain === M.WOOD ? mul(D.wall, 0.95) : WOODR);
      if (hash32(H.S.a, H.S.b, 128) < 0.75) block(dt, F, a0 + 0.1, a1 - 0.1, d, d + 0.2, y + 0.72, y + 1.04, M.GRASS, pick([[0.95, 0.2, 0.22], [0.95, 0.3, 0.5], [0.9, 0.22, 0.2]], h(129)), { ends: false });
    }
    if (i & 1 && H.hr > 2.6 && !H.hipped) { const w = F.l * 0.2, y2 = H.yt + 0.15; block(dt, F, F.l / 2 - w, F.l / 2 + w, 0, d * 0.8, y2 - 0.12, y2, M.WOOD, c, { under: true }); railing(rl, F, F.l / 2 - w, F.l / 2 + w, 0, d * 0.8 - 0.03, y2, 0.95, RAIL.ALPIN, WOODR); }
  }
}
// Balkone vor den Obergeschossen; H.balk: höchstens so viele (Kachelbudget)
function balconies(H) {
  const { D, dt, rl, h, front, n, yg } = H, [art] = D.bal, tower = D.type === 'tower', sides = []; let left = H.balk; if (front < 0) return;
  const back = n === 4 ? (front + 2) % 4 : -1, all = art === 'platte' || art === 'glas'; sides.push(front); if (all || art === 'eisen' && tower) { if (back >= 0) sides.push(back); if (tower || h(130) < 0.3) for (let i = 0; i < n; i++) if (!sides.includes(i)) sides.push(i); } else if (art === 'holz' && back >= 0 && h(130) < 0.5) sides[0] = back; else if (art === 'wand' && back >= 0 && h(130) < 0.6) sides[0] = back;
  const lane = (F, a0, a1, d, y) => { for (const a of [a0, (a0 + a1) / 2, a1]) { const p = F.at(a, d, 0); if (H.onLane(p[0], p[2])) return true; } return false; };
  for (const i of sides) {
    const m = H.map[i]; if (!m || m.multi || H.party[i] || left <= 0) continue; const F = H.F(i), l = F.l, st = l / m.nb; if (l < 3.2 || !m.upN) continue; const free = H.room(i, 1.9), R = m.rowH, yF = (r) => m.yb + r * R + 0.06; if (free < 0.5) continue;
    if (art === 'leiter') { fire(H, F, m, st); return; }
    if (art === 'galerie') { gallery(H, F, m, free); return; }
    if (art === 'wand') {   // durchgehende Balkone mit geschlossener Brüstung (Japan)
      const d = Math.min(1.3, free - 0.1), a0 = 0.05, a1 = l - 0.05, c = mul(D.plainC, 1.04); if (d < 0.7) continue;
      for (let r = 0; r < m.upN && left > 0; r++, left--) { const y = yF(r); if (y < yg + 4.4 && lane(F, a0, a1, d)) continue; block(dt, F, a0, a1, 0.02, d, y - 0.2, y + 1.08, D.plain, c, { under: true, top: false }); const p = F.at(a0, d - 0.12, 0), q = F.at(a1, d - 0.12, 0); dt.mat = D.plain; wall(dt, p[0], p[2], q[0], q[2], -F.nx, -F.nz, y, y + 1.08, 0, l, 0, 1.1, c); face(dt, [F.at(a0, 0, y), F.at(a1, 0, y), F.at(a1, d, y), F.at(a0, d, y)], [[0, 0], [l, 0], [l, d], [0, d]], GREY, 0, 1, 0); face(dt, [F.at(a0, d - 0.12, y + 1.08), F.at(a1, d - 0.12, y + 1.08), F.at(a1, d, y + 1.08), F.at(a0, d, y + 1.08)], [[0, 0], [l, 0], [l, 0.1], [0, 0.1]], GREY, 0, 1, 0); }
      continue;
    }
    if (art === 'holz') {   // hölzerne Geschossveranden übereinander
      const w = Math.min(l * 0.5, 4.4), a = l * (0.3 + 0.4 * h(131)), a0 = Math.max(0.2, Math.min(l - w - 0.2, a - w / 2)), a1 = a0 + w, d = Math.min(2, H.room(i, 2.2, true) - 0.15), c = D.trim ? WHITER : [0.6, 0.47, 0.34]; if (d < 1.1) continue; const top = H.yt - 0.35;
      for (let r = 0; r < m.upN && left > 0; r++, left--) { const y = yF(r); block(dt, F, a0, a1, 0, d, y - 0.18, y, M.WOOD, c, { under: true }); railing(rl, F, a0 + 0.05, a1 - 0.05, 0, d - 0.06, y, 0.95, RAIL.HOLZ, c); }
      for (const x of [a0 + 0.1, a1 - 0.1]) { const p = F.at(x, d - 0.12, 0); post(dt, p, F, 0.08, H.hAt(p[0], p[2]) - 0.4, top, M.WOOD, c); } block(dt, F, a0 - 0.15, a1 + 0.15, 0, d + 0.15, top, top + 0.12, M.WOOD, c, { under: true }); continue;
    }
    const iron = art === 'eisen', d = Math.min(iron ? 0.62 : 1.35, free - 0.05), step = iron ? (h(132) < 0.35 ? 1 : 2) : m.nb < 4 ? 2 : h(133) < 0.55 ? 2 : 3, off = Math.floor(h(134) * step), cols = []; if (d < 0.45) continue;
    for (let q = off; q < m.nb; q += step) if (q * st > -0.1 && (q + 1) * st < l + 0.1) cols.push(q);
    const per = Math.max(1, Math.floor(left / Math.max(1, sides.length) / m.upN)), use = cols.length > per ? cols.filter((_, k) => k % Math.ceil(cols.length / per) === 0) : cols, w = Math.min(st * 0.92, iron ? 1.7 : 3) / 2, solid = !iron && art === 'platte' && h(135) < 0.35, cR = art === 'glas' ? [0.72, 0.8, 0.82] : iron ? IRON : pick([IRON, STEELR, WHITER], h(136)), slab = D.plain === M.PLASTER || D.plain === M.CONCRETE ? mul(D.plainC, 1.02) : [0.74, 0.73, 0.7];
    for (let r = 0; r < m.upN; r++) for (const q of use) {
      if (left <= 0) break; if (iron && step === 1 && hash32(H.S.a + q, r + H.S.b, 137) < 0.12) continue; const y = yF(r), a = (q + 0.5) * st, a0 = a - w, a1 = a + w; if (y < yg + 4.4 && lane(F, a0, a1, d)) continue; left--;
      block(dt, F, a0, a1, 0, d, y - (iron ? 0.1 : 0.17), y, M.CONCRETE, slab, { under: true });
      if (solid) { block(dt, F, a0, a1, d - 0.09, d, y, y + 0.95, M.PLASTER, D.wall, { back: true }); railing(rl, F, a0, a1, 0, d - 0.05, y, 0.95, RAIL.EISEN, cR, 5); }
      else railing(rl, F, a0 + 0.02, a1 - 0.02, 0, d - 0.03, y, 0.98, art === 'glas' ? RAIL.GLAS : iron ? RAIL.ZIER : RAIL.EISEN, cR);
    }
  }
}
function fire(H, F, m, st) {   // Feuertreppe (New York)
  const { rl, h, D } = H, w = 1.75, d = 0.95, a = Math.max(w + 0.1, Math.min(F.l - w - 0.1, (Math.floor(m.nb * (0.25 + 0.5 * h(131))) + 0.5) * st)), c = pick([IRON, [0.2, 0.13, 0.1], [0.3, 0.32, 0.32]], h(138)); if (F.l < 4 || H.room(H.front, 1.2) < 1) return;
  for (let r = 0; r < Math.min(m.upN, 9); r++) {
    const y = m.yb + r * m.rowH + 0.05; rl.mat = RAIL.ROST; face(rl, [F.at(a - w, 0, y), F.at(a + w, 0, y), F.at(a + w, d, y), F.at(a - w, d, y)], [[0, 0], [2 * w, 0], [2 * w, d], [0, d]], c, 0, 1, 0); railing(rl, F, a - w, a + w, 0, d, y, 0.95, RAIL.EISEN, c);
    if (r + 1 < Math.min(m.upN, 9)) { const s = r & 1 ? -1 : 1, x0 = a - s * 0.9, x1 = a + s * 0.95, y1 = y + m.rowH; rl.mat = RAIL.LEITER; face(rl, [F.at(x0, d * 0.35, y), F.at(x0, d * 0.35 + 0.6, y), F.at(x1, d * 0.35 + 0.6, y1), F.at(x1, d * 0.35, y1)], [[0, 0], [0.6, 0], [0.6, 3.6], [0, 3.6]], c, -s * F.tx, 0.6, -s * F.tz); }
  }
  const y = m.yb + 0.05; rl.mat = RAIL.LEITER; const A = F.at(a + 0.9, d, 0), B = F.at(a + 1.5, d, 0); wall(rl, B[0], B[2], A[0], A[2], F.nx, F.nz, y - 1.9, y, 0, 0.6, 0, 1.9, c);
}
function gallery(H, F, m, free) {   // schmiedeeiserne Galerien (New Orleans)
  const { dt, rl, yg, D } = H, d = Math.min(1.75, free - 0.1); if (d < 0.8) return; const l = F.l, c = pick([IRON, [0.16, 0.24, 0.2], WHITER], H.h(131)), top = H.yt - 0.35, np = Math.max(1, Math.round(l / 3));
  for (let r = 0; r < Math.min(m.upN, 3); r++) { const y = m.yb + r * m.rowH + 0.05; block(dt, F, 0, l, 0, d, y - 0.16, y, M.WOOD, GREY, { under: true }); railing(rl, F, 0.03, l - 0.03, 0, d - 0.03, y, 1, RAIL.ZIER, c); }
  for (let k = 0; k <= np; k++) { const p = F.at(0.06 + (l - 0.12) * k / np, d - 0.06, 0); post(dt, p, F, 0.045, H.hAt(p[0], p[2]) - 0.2, top, M.METAL, c); }
  dt.mat = M.SEAM; const T = [F.at(0, 0, top + 0.35), F.at(l, 0, top + 0.35), F.at(l, d + 0.15, top), F.at(0, d + 0.15, top)], U = [[0, 0], [l, 0], [l, d], [0, d]]; face(dt, T, U, D.roofLay === M.FLATROOF ? GUTTER : D.roofCol, F.nx, 1, F.nz); face(dt, T.map(p => [p[0], p[1] - 0.06, p[2]]), U, [0.75, 0.82, 0.82], 0, -1, 0);
}
// Klimageräte neben den Fenstern der Straßen- und Rückseite
function aircon(H) {
  const { D, dt, S, front, n } = H; if (front < 0) return; let left = Math.max(1, Math.round((D.type === 'house' ? 2 : 6) * H.rich)); const house = D.type === 'house';
  for (const i of [front, n === 4 ? (front + 2) % 4 : front]) { const m = H.map[i]; if (!m || H.party[i] || m.multi) continue; const F = H.F(i), st = F.l / m.nb; for (let k = 0; k < 14 && left > 0; k++) { const q = 1 + Math.floor(hash32(S.a + i, S.b + k, 140) * (m.nb - 1)), r = Math.floor(hash32(S.a + k, S.b + i, 141) * Math.min(m.upN, 8)); if (m.nb < 2) break; const y = m.yb + (r + 0.12) * m.rowH, a = q * st; if (a < 0.6 || a > F.l - 0.6 || (y - H.yg < 2.6 && H.room(i, 0.6) < 0.5)) continue; block(dt, F, a - 0.4, a + 0.4, 0.05, 0.38, y, y + 0.56, M.METAL, [0.86, 0.86, 0.84], { under: true }); left--; } if (house && h2(S) < 0.5) break; }
}
const h2 = (S) => hash32(S.a, S.b, 142);
function pipes(H) {   // Regenfallrohre
  const { dt, front, yt, ground, D } = H; for (const i of [front, (front + 2) % 4]) { if (i < 0 || H.party[i] || i & 1 && !H.hipped) continue; const F = H.F(i), a = H.h(143 + i) < 0.5 ? 0.18 : F.l - 0.28; block(dt, F, a, a + 0.1, 0.02, 0.12, ground - 0.2, yt - 0.02, M.METAL, D.trim ? WHITE : GUTTER, { top: false }); }
}

// ---------------------------------------------------------------- Flachdach
function roofKit(H) {
  const { b, D, S, dt, rl, K, h, flat: y, yt } = H, o = H.o || { ux: 1, uz: 0, hl: Math.sqrt(b.area) / 2, hw: Math.sqrt(b.area) / 2, cx: b.cx, cz: b.cz }; if (b.minH > 6 && D.type === 'part') return;
  const at = (k, r) => { for (let q = 0; q < 6; q++) { const a = (hash32(S.a + k * 7, S.b + q, 150) - 0.5) * 2 * Math.max(0, o.hl - r), w = (hash32(S.a + q, S.b + k * 5, 151) - 0.5) * 2 * Math.max(0, o.hw - r), x = o.cx + o.ux * a - o.uz * w, z = o.cz + o.uz * a + o.ux * w; if (H.inside(x, z, r)) return [x, z]; } return null; };
  const south = b.lat < 0 ? -1 : 1, poor = K.blech; if (hash32(S.a, S.b, 152) > Math.max(0.35, H.rich)) return;
  if (D.x.has('treppe') && b.area > 45 && h(153) < 0.6) {   // Dachausstieg
    const p = at(1, 2); if (p) { box(dt, p[0], p[1], o.ux, o.uz, 1.6, 1.25, y, y + 2.35, D.plain, D.plainC, M.FLATROOF, [0.66, 0.65, 0.62]); const F = { nx: o.uz, nz: -o.ux, at: (a, d, yy) => [p[0] + o.ux * -a + o.uz * (1.25 + d), yy, p[1] + o.uz * -a - o.ux * (1.25 + d)] }; panel(dt, F, -0.5, 0.5, y, y + 2, 0.03, M.G_HOME, DOOR, D.wall); }
  }
  if (D.x.has('tank')) for (let k = 0, m = b.area > 260 ? 3 : h(154) < 0.35 ? 2 : 1; k < m; k++) { const p = at(2 + k, 1); if (!p) continue; const c = K.id === 'eg' || /^(golf|jo|il|lb|iq|ir|dz|ma)/.test(K.id) ? [0.88, 0.88, 0.85] : /^(hk|tw|kr|cn)/.test(K.id) ? [0.72, 0.74, 0.75] : h(155) < 0.7 ? [0.12, 0.12, 0.13] : [0.2, 0.36, 0.6], st = 0.35 + h(156) * 1; box(dt, p[0], p[1], o.ux, o.uz, 0.55, 0.55, y, y + st, M.CONCRETE, STEP); round(dt, p[0], p[1], 0.6, 0.6, y + st, y + st + 1.1, 8, M.PLAIN, c); round(dt, p[0], p[1], 0.6, 0.2, y + st + 1.1, y + st + 1.32, 8, M.PLAIN, c, true); }
  if (D.x.has('therm')) for (let k = 0, m = b.area > 200 ? 4 : 1; k < m; k++) {   // Warmwasser: Kollektor nach Süden, Speicher quer darüber
    const p = at(6 + k, 1.3); if (!p) continue; const A = (a, d, yy) => [p[0] + a, y + yy, p[1] + d * south]; dt.mat = M.F_GLASS; face(dt, [A(-0.95, 0.7, 0.2), A(0.95, 0.7, 0.2), A(0.95, -0.4, 1.25), A(-0.95, -0.4, 1.25)], [[0.003, 0.02], [0.122, 0.02], [0.122, 0.18], [0.003, 0.18]], [0.1, 0.13, 0.2], 0, 1, south); box(dt, p[0], p[1] - 0.6 * south, 1, 0, 0.75, 0.26, y + 1.05, y + 1.55, M.METAL, [0.88, 0.88, 0.87], M.METAL, [0.88, 0.88, 0.87], true); for (const a of [-0.8, 0.8]) { const q = A(a, -0.55, 0); post(dt, q, { tx: 1, tz: 0 }, 0.025, y, y + 1.1, M.METAL, STEELR); }
  }
  if (D.x.has('stahl') && h(157) < 0.75) {   // Säulenstümpfe mit Bewehrung für das nächste Geschoss
    const R = H.ring, n = R.length / 2; for (let i = 0; i < Math.min(n, 8); i++) { const x = R[i * 2] + Math.sign(b.cx - R[i * 2]) * 0.28, z = R[i * 2 + 1] + Math.sign(b.cz - R[i * 2 + 1]) * 0.28; if (!H.inside(x, z, 0.05)) continue; const e = 0.4 + hash32(S.a + i, S.b, 158) * 0.7; box(dt, x, z, o.ux, o.uz, 0.13, 0.13, y, y + e, M.CONCRETE, STEP); for (const [ux, uz] of [[o.ux, o.uz], [-o.uz, o.ux]]) rail(rl, x - ux * 0.12, z - uz * 0.12, x + ux * 0.12, z + uz * 0.12, y + e, y + e, 0.9, RAIL.STAHL, [0.42, 0.26, 0.18]); }
  }
  if (D.x.has('sat')) for (let k = 0, m = Math.min(6, 1 + Math.floor(b.area / 90)); k < m; k++) { const p = at(12 + k, 0.5); if (!p) continue; const P = [], U = []; for (let q = 0; q < 8; q++) { const a = q / 8 * Math.PI * 2, c = Math.cos(a) * 0.48, s = Math.sin(a) * 0.48; P.push([p[0] + c, y + 1.05 + s * 0.82, p[1] - s * 0.57 * south]); U.push([c, s]); } dt.mat = M.METAL; face(dt, P, U, GREY, 0, 0.57, south); post(dt, [p[0], 0, p[1] - 0.12 * south], { tx: 1, tz: 0 }, 0.03, y, y + 1, M.METAL, STEELR); }
  if (D.x.has('fass') && b.area > 90 && yt - H.y0 > 14 && h(159) < 0.55) {   // hölzerner Wassertank auf Stelzen
    const p = at(20, 2.2); if (p) { const q = y + 2.6, c = pick([[0.5, 0.38, 0.27], [0.44, 0.36, 0.3], [0.56, 0.45, 0.34]], h(160)); for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) post(dt, [p[0] + i * 1.05, 0, p[1] + j * 1.05], { tx: 1, tz: 0 }, 0.08, y, q, M.METAL, [0.25, 0.25, 0.26]); round(dt, p[0], p[1], 1.6, 1.55, q, q + 3, 12, M.WOOD, c); round(dt, p[0], p[1], 1.75, 0, q + 3, q + 4.1, 12, M.METAL, [0.42, 0.42, 0.42]); round(dt, p[0], p[1], 1.7, 1.7, q - 0.15, q, 12, M.WOOD, DARKW, true); }
  }
  if (D.x.has('ac')) for (let k = 0; k < Math.min(3, Math.floor(b.area / 110)); k++) { const p = at(24 + k, 1); if (p) box(dt, p[0], p[1], o.ux, o.uz, 0.45, 0.35, y, y + 0.85, M.METAL, [0.84, 0.84, 0.82]); }
}
// Markisen über Läden
export function awning(H, F, a0, a1, y) {
  const { dt, h } = H, d = Math.min(1.25, H.room(H.front, 1.4) - 0.1); if (d < 0.7) return; const c = pick([[0.62, 0.16, 0.14], [0.16, 0.34, 0.25], [0.2, 0.3, 0.48], [0.8, 0.72, 0.58], [0.5, 0.2, 0.3], [0.75, 0.55, 0.2]], hash32(Math.round(a0 * 9) + H.S.a, H.S.b, 161));
  dt.mat = M.PLAIN; const T = [F.at(a0, 0.05, y), F.at(a1, 0.05, y), F.at(a1, d, y - 0.55), F.at(a0, d, y - 0.55)], U = [[0, 0], [a1 - a0, 0], [a1 - a0, d], [0, d]]; face(dt, T, U, c, F.nx, 1, F.nz); face(dt, T.map(p => [p[0], p[1] - 0.02, p[2]]), U, mul(c, 0.7), 0, -1, 0); const p = F.at(a0, d, 0), q = F.at(a1, d, 0); wall(dt, q[0], q[2], p[0], p[2], F.nx, F.nz, y - 0.78, y - 0.55, 0, a1 - a0, 0, 0.23, c);
}
