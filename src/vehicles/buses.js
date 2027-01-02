// Busse nach realen Vorbildern (gerundete öffentliche Maße, vereinfachte Formen, ohne Markenzeichen): Stadtbusse, Gelenkbusse mit
// echtem Knick, Überland-, Reise-, Schulbus und Doppeldecker. Lackierung: Hauptfarbe = Instanzfarbe, Zweitfarbe = Material (tint 4).
// ax: Achsen ab Bug (m), doors: [Mitte ab Bug, Breite], joint: Mitte des Gelenks ab Bug. Teile wie in street.js beschrieben (Ursprung = feste Achse).
import * as THREE from 'three';
import { buildBody, prof, mergeTinted } from './body.js';
import { Projector, rrect, stroke, loft } from './decal.js';
import { W1, BLK, DRK, GLS, ALU, RED, tp, B, RB, CX, CY, Q4, wheel, plate, lightGeo, LB, LC, text, textWidth, plane, quads } from './parts.js';

const PAINT = { c: [1, 1, 1], tint: 1 }, GLASS = { c: GLS, tint: -1 }, BLACK = { c: [0.022, 0.022, 0.025], tint: 0 }, UND = { c: [0.03, 0.03, 0.03], tint: 0 }, WELL = { c: [0.012, 0.012, 0.012], tint: 0 }, ACC = { c: [1, 1, 1], tint: 4 };
const u_ = (s, z) => s === 'R' ? -z : z, WHT = [0.86, 0.86, 0.85];

export const BUS_MODELS = {
  citaro: { label: 'Mercedes-Benz Citaro (Solobus)', name: 'bus', L: 12.13, W: 2.55, H: 3.0, ax: [2.7, 8.6], doors: [[0.98, 1.15], [5.65, 1.3], [10.0, 1.3]], roof: 'ac', head: 'oval', liv: 'dach' },
  citaroG: { label: 'Mercedes-Benz Citaro G (Gelenkbus)', name: 'busG', L: 18.13, W: 2.55, H: 3.0, ax: [2.7, 8.6, 14.65], joint: 11.15, doors: [[0.98, 1.15], [5.65, 1.3], [12.9, 1.3], [16.2, 1.3]], roof: 'ac', head: 'oval', liv: 'dach' },
  ecitaro: { label: 'Mercedes-Benz eCitaro (Elektrobus)', name: 'bus', L: 12.13, W: 2.55, H: 3.05, ax: [2.7, 8.6], doors: [[0.98, 1.15], [5.65, 1.3], [10.0, 1.3]], roof: 'voll', head: 'slim', liv: 'band', rake: 0.022 },
  lion: { label: 'MAN Lion’s City 12 (Solobus)', name: 'bus', L: 12.18, W: 2.55, H: 3.02, ax: [2.7, 8.7], doors: [[0.98, 1.15], [5.75, 1.3], [10.05, 1.3]], roof: 'ac', head: 'slim', liv: 'heck', rake: 0.02 },
  lionG: { label: 'MAN Lion’s City 18 (Gelenkbus)', name: 'busG', L: 18.06, W: 2.55, H: 3.02, ax: [2.7, 8.5, 14.6], joint: 11.05, doors: [[0.98, 1.15], [5.6, 1.3], [12.8, 1.3], [16.1, 1.3]], roof: 'ac', head: 'slim', liv: 'heck', rake: 0.02 },
  urbino: { label: 'Solaris Urbino 12 electric', name: 'bus', L: 12.0, W: 2.55, H: 3.05, ax: [2.7, 8.6], doors: [[0.98, 1.15], [5.6, 1.3], [9.95, 1.3]], roof: 'battery', head: 'round', liv: 'band', rake: 0.036 },
  urbinoG: { label: 'Solaris Urbino 18 electric', name: 'busG', L: 18.0, W: 2.55, H: 3.05, ax: [2.7, 8.6, 14.6], joint: 11.1, doors: [[0.98, 1.15], [5.6, 1.3], [12.85, 1.3], [16.1, 1.3]], roof: 'battery', head: 'round', liv: 'band', rake: 0.036 },
  intouro: { label: 'Mercedes-Benz Intouro (Überlandbus)', name: 'bus', L: 12.64, W: 2.55, H: 3.3, ax: [2.8, 9.1], doors: [[1.0, 0.95], [7.05, 1.25]], roof: 'ac', head: 'oval', liv: 'band', belt: 1.42, floor: 0.34, single: 1, land: 1 },
  reise: { label: 'Setra S 515 HD (Reisebus)', name: 'bus', L: 12.3, W: 2.55, H: 3.62, ax: [2.8, 8.9], doors: [[1.05, 0.9], [7.0, 0.8]], roof: 'flach', head: 'slim', liv: 'welle', belt: 1.85, floor: 0.34, single: 1, coach: 1, rake: 0.035 },
  xcel: { label: 'New Flyer Xcelsior (US-Stadtbus)', name: 'bus', L: 12.5, W: 2.6, H: 3.05, ax: [2.75, 9.85], doors: [[1.0, 1.1], [7.0, 1.2]], roof: 'ac', head: 'round', liv: 'band', rake: 0.008, us: 1 },
  erga: { label: 'Isuzu Erga (japanischer Stadtbus)', name: 'bus', L: 11.1, W: 2.49, H: 2.95, ax: [2.4, 8.4], doors: [[0.95, 1.0], [5.2, 1.2]], roof: 'ac', head: 'round', liv: 'band', rake: 0.01 },
  dd: { label: 'Wright New Routemaster (Doppeldecker)', name: 'busDD', L: 11.2, W: 2.52, H: 4.38, ax: [2.5, 8.5], doors: [[0.98, 0.95], [5.4, 1.2]], dd: true, liv: 'voll', head: 'round' },
  schul: { label: 'Schulbus (USA)', name: 'bus', L: 11.6, W: 2.44, H: 3.15, ax: [1.35, 7.9], doors: [], school: true },
};

const roofGear = (p, S, z0, z1, H, near, rear) => {
  const box = (w, h, d, z, c = WHT) => p.push(near ? RB(w, h, d, 0.12, 0, H + h / 2 - 0.02, z, c, 5, 0.05, 2) : B(w, h, d, 0, H + h / 2 - 0.02, z, c, 5)), L = z1 - z0;
  if (S.roof === 'ac') { box(1.75, 0.3, 3.3, rear ? z1 - 3.2 : z0 + L * 0.42); if (!rear) box(0.95, 0.13, 1.0, z0 + 2.0); }
  else if (S.roof === 'battery') { const n = Math.max(1, Math.round((L - 2.6) / 2.25)); for (let i = 0; i < n; i++) box(S.W - 0.62, 0.34, 2.05, z0 + (rear && S.joint ? 1.6 : 2.4) + (i + 0.5) * (L - 3) / n, [0.72, 0.73, 0.75]); }
  else if (S.roof === 'voll') box(S.W - 0.34, 0.36, L - (S.joint ? 1.2 : 1.0), (z0 + z1) / 2 + 0.2, [0.8, 0.8, 0.8]);
  else box(1.8, 0.16, 2.6, z0 + L * 0.55);
};
// Türen: zwei Glasflügel, Rahmen, Fuge, Griffstange innen
const busDoor = (p, S, hw, z, w, y0, y1, near) => {
  p.push(plane('R', hw + 0.012, -z, (y0 + y1) / 2, w, y1 - y0, [0.02, 0.02, 0.022], 0)); const n = w > 1 ? 2 : 1, lw = (w - 0.06) / n;
  for (let i = 0; i < n; i++) { const c = z - w / 2 + 0.03 + (i + 0.5) * lw; p.push(plane('R', hw + 0.02, -c, (y0 + y1) / 2 + 0.01, lw - 0.06, y1 - y0 - 0.14, GLS, -1)); if (near) p.push(B(0.02, 1.0, 0.03, hw + 0.03, y0 + 0.95, c + (i ? -1 : 1) * (lw / 2 - 0.07), [0.75, 0.55, 0.05], 0)); }
};
// Gelenkbalg: Rippen, dazu eine Drehtrommel in der Gelenkmitte, die beim Knicken die Lücke füllt. dir: Richtung vom Wagenende zur Gelenkmitte
const bellows = (p, W, H, z, dir, near) => {
  const L = 0.62, y0 = 0.42; p.push(B(W - 0.04, H - y0 - 0.02, L, 0, (H + y0) / 2, z + dir * L / 2, [0.035, 0.035, 0.038], 0)); if (near) for (let i = 0; i < 4; i++) p.push(B(W + 0.03, H - y0 + 0.03, 0.06, 0, (H + y0) / 2, z + dir * (0.08 + i * 0.15), [0.07, 0.07, 0.075], 0));
  if (dir > 0) { p.push(CY(W / 2 - 0.03, H - y0 - 0.06, 0, (H + y0) / 2, z + L, [0.045, 0.045, 0.048], 0, near ? 20 : 10)); p.push(CY(W / 2 - 0.3, 0.05, 0, H + 0.03, z + L, [0.5, 0.51, 0.53], 3, near ? 16 : 8)); }
};

// Ein Wagenkasten von a0 bis a1 (m ab Bug); zc: Lage der festen Achse ab Bug
function coachPart(S, a0, a1, axles, zc, d, info) {
  const near = !d, { W, H } = S, hw = W / 2, r = 0.485, zF = a0 - zc, zR = a1 - zc, L = zR - zF, front = a0 === 0, rear = Math.abs(a1 - S.L) < 0.01, axZ = axles.map(a => a - zc), yB = S.belt ?? 1.12, y0 = S.floor ?? 0.3, rake = (S.rake ?? 0.015) * 12 / L, T = (z) => (z - zF) / L;
  const doors = S.doors.filter(([c]) => c > a0 && c < a1).map(([c, w]) => [c - zc, w]), pillars = [], free = (z) => !doors.some(([c, w]) => Math.abs(c - z) < w / 2 + 0.3);
  const step = S.coach ? 1.75 : 1.42; for (let z = zF + (front ? 2.0 : 0.95); z < zR - 0.85; z += step) if (free(z)) pillars.push([T(z), T(z + 0.085)]);
  const body = buildBody({
    zF, zR, tint: true, axles: axZ.map(z => ({ z, r, R: r + 0.07 })), xIn: hw - 0.42, yb: prof([[0, front ? y0 + 0.06 : y0], [0.02, y0], [0.98, y0], [1, rear ? y0 + 0.08 : y0]]),
    wS: prof(front ? [[0, hw * 0.955], [0.008, hw * 0.985], [0.022, hw], [0.99, hw], [1, rear ? hw * 0.98 : hw]] : [[0, hw], [0.985, hw], [1, rear ? hw * 0.975 : hw]]), yWide: () => 0.95,
    yC: prof(front ? [[0, yB - 0.18], [0.03, yB], [1, yB + 0.02]] : [[0, yB + 0.02], [1, yB + 0.02]]), crown: () => 0.01, pods: [], rc: 0.05, rcy: 0.05, tumble: 0.012, tuck: 0.02, skirt: 0, lipT: 0.02, fenderMin: 0.06, sill: 0.02,
    gh: { ws: 0.002, roofA: front ? Math.max(0.006, rake) : 0.0035, roofB: rear ? 0.9955 : 0.9975, rear: 0.9995, sideEnd: rear ? 0.982 : 0.99, pillars, bw: () => hw - 0.082, tw: () => hw - 0.112, yRoof: prof(front ? [[0.002, H * 0.955], [Math.max(0.006, rake), H], [1, H]] : [[0, H], [1, H]]), crown: 0.06, rc: 0.17, rcy: 0.9, bulge: 0, wsPow: 0.55 },
    colors: { paint: PAINT, glass: GLASS, under: UND, well: WELL, skirt: PAINT, bPillar: BLACK, aPillar: front ? BLACK : PAINT, cPillar: PAINT, rail: S.liv === 'dach' ? ACC : PAINT, rearWin: rear ? PAINT : BLACK, roof: S.liv === 'dach' ? ACC : PAINT },
    res: near ? { n: Math.round(L * 2.6), body: 4, arch: 8, gs: 2, gc: 3, gr: 3 } : { n: Math.round(L * 0.8), body: 3, arch: 4, gs: 2, gc: 2, gr: 2, crisp: false },
  });
  const p = [body.geo], li = info.li, cuts = axZ.map(z => [z - r - 0.1, z + r + 0.1]), yT = H - 0.36;
  // Seite: Glasband bis unter das Dach (schwarz hinterlegt), Zweitfarbe, Klappen
  const run = (za, zb, fn, sk = cuts) => { let a = za; for (const [c0, c1] of [...sk.slice().sort((m, n) => m[0] - n[0]), [zb, zb]]) { if (Math.min(c0, zb) - a > 0.25) fn(a, Math.min(c0, zb)); a = Math.max(a, c1); } };
  for (const s of ['R', 'L']) {
    const D = hw + 0.004, sk = s === 'R' ? [...cuts, ...doors.map(([c, w]) => [c - w / 2 - 0.02, c + w / 2 + 0.02])] : cuts, pl = (a, b, y, h, c, t, dd = D) => p.push(plane(s, dd, u_(s, (a + b) / 2), y, b - a, h, c, t));
    if (S.liv === 'band') { run(zF + (front ? 0.35 : 0), zR - (rear ? 0.12 : 0), (a, b) => pl(a, b, y0 + 0.36, 0.24, W1, 4), sk); if (rear) pl(zR - 1.5, zR - 0.1, 1.85, H - 2.35 + 0.9, W1, 4); }
    else if (S.liv === 'dach') run(zF + (front ? 0.35 : 0), zR - (rear ? 0.12 : 0), (a, b) => pl(a, b, y0 + 0.2, 0.16, W1, 4), sk);
    else if (S.liv === 'heck') { if (rear) run(Math.max(zF, zR - 3.0), zR - 0.1, (a, b) => pl(a, b, (y0 + yB) / 2 + 0.02, yB - y0 - 0.1, W1, 4), sk); if (rear) pl(zR - 1.35, zR - 0.1, (yB + H) / 2 - 0.1, H - yB - 0.35, W1, 4); if (front) run(zF + 0.35, zF + 2.2, (a, b) => pl(a, b, y0 + 0.2, 0.16, W1, 4), sk); }
    else if (S.liv === 'welle') { const q = []; for (let i = 0; i < 16; i++) { const f = (t) => [zF + 2.2 + t * (L - 2.6), y0 + 0.15 + 0.85 * t * t * (3 - 2 * t)], [z1, y1] = f(i / 16), [z2, y2] = f((i + 1) / 16), h1 = 0.1 + 0.3 * i / 16, h2 = 0.1 + 0.3 * (i + 1) / 16; if (cuts.some(([a, b]) => z2 > a - 0.1 && z1 < b + 0.1) && y1 < 1.15) continue; const Q = [[u_(s, z1), y1], [u_(s, z2), y2], [u_(s, z2), y2 + h2], [u_(s, z1), y1 + h1]]; q.push(Q); } p.push(quads(s, D + 0.002, q, W1, 4)); }
    if (near) { run(zF + (front ? 0.4 : 0.1), zR - 0.15, (a, b) => { const q = []; for (let z = a + 1.1; z < b - 0.4; z += 1.25) q.push([[u_(s, z) - 0.006, y0 + 0.06], [u_(s, z) + 0.006, y0 + 0.06], [u_(s, z) + 0.006, yB - 0.06], [u_(s, z) - 0.006, yB - 0.06]]); if (q.length) p.push(quads(s, D + 0.004, q, [0.05, 0.05, 0.055], 0)); }, sk); const q = []; for (const [t] of pillars) { const z = zF + t * L; q.push([[u_(s, z) - 0.62, yT - 0.4], [u_(s, z) + 0.62, yT - 0.4], [u_(s, z) + 0.62, yT - 0.385], [u_(s, z) - 0.62, yT - 0.385]]); } void q; }
  }
  for (const [c, w] of doors) busDoor(p, S, hw, c, w, y0 + 0.08, S.coach ? 2.35 : Math.min(2.5, H - 0.5), near);
  roofGear(p, S, zF, zR, H, near, rear);
  const P = new Projector([body.geo]), dec = (view, sh, c, t = 0, o = {}) => { const g = P.decal(view, sh, { off: 0.01, maxLen: near ? 0.35 : 0.8, fit: near ? 0.18 : 0.4, mirror: false, ...o }); if (g.attributes.position.count) p.push(tp(g, c, t)); };
  if (front) {
    // Front: Zielanzeige hinter Glas, dunkle Maske, Scheinwerfer, Stoßfänger, Wischer, Spiegel
    dec('front', [rrect(0, H - 0.3, W - 0.42, 0.42, 0.08, 2)], [0.016, 0.016, 0.018], -1); dec('front', [rrect(0, yB - 0.28, W * 0.56, 0.14, 0.03, 1)], [0.02, 0.02, 0.022], 0); dec('front', [rrect(0, y0 + 0.22, W * 0.9, 0.22, 0.05, 1)], [0.045, 0.045, 0.05], 0);
    const yh = y0 + 0.5, HS = { oval: [rrect(0.92, yh, 0.42, 0.19, 0.09, 3)], slim: [[[0.66, yh - 0.05], [1.12, yh - 0.03], [1.2, yh + 0.14], [1.05, yh + 0.12], [0.7, yh + 0.06]]], round: [rrect(0.98, yh, 0.19, 0.19, 0.095, 4), rrect(0.74, yh - 0.02, 0.15, 0.15, 0.075, 4)] }[S.head] || [];
    dec('front', HS, [0.06, 0.065, 0.075], -1, { mirror: true, off: 0.012 }); if (near) { dec('front', stroke([[-hw + 0.1, y0 + 0.36], [hw - 0.1, y0 + 0.36]], 0.014), BLK); for (const x of [-0.55, 0.35]) dec('front', stroke([[x - 0.42, yB + 0.12], [x + 0.42, yB + 0.2]], 0.03), BLK, 0, { off: 0.02 }); dec('front', [rrect(0, yB - 0.2, 0.16, 0.16, 0.08, 3)], ALU, 3, { off: 0.02 }); plate(p, 0, y0 + 0.22, zF - 0.02, -1, !S.us); }
    const lg = (sh, c, k) => { const g = P.decal('front', sh, { off: 0.024, maxLen: 0.3, fit: 0.15, mirror: true }); if (g.attributes.position.count) li.push({ g, c, kind: k }); };
    lg(S.head === 'slim' ? stroke([[0.7, yh], [1.05, yh + 0.03], [1.16, yh + 0.11]], 0.03) : [rrect(S.head === 'oval' ? 0.98 : 0.98, yh, 0.13, 0.12, 0.05, 2)], LC.head, 0); lg([rrect(S.head === 'round' ? 1.12 : 0.78, yh - 0.09, 0.12, 0.05, 0, 1)], LC.ind, (x) => x > 0 ? 2 : 3);
    for (const s of [1, -1]) { const high = S.coach; p.push(near ? RB(0.11, 0.62, 0.2, 0.05, s * (hw + 0.2), high ? H - 0.95 : 2.3, zF - (high ? 0.14 : -0.12), BLK, 0, 0.03, 2) : B(0.11, 0.6, 0.2, s * (hw + 0.2), high ? H - 0.95 : 2.3, zF - (high ? 0.14 : -0.12), BLK, 0)); p.push(B(0.26, 0.05, 0.05, s * (hw + 0.08), high ? H - 0.6 : 2.64, zF + (high ? -0.02 : 0.18), BLK, 0)); }
    const h = P.hit('front', 0, H - 0.3), zt = (h ? h.p[2] : zF) - 0.02, tw = Math.min(0.2, 0.2 * (W - 0.6) / textWidth(info.line, 0.2)); li.push({ g: text('F', zt, info.line, 0, H - 0.3, tw, tw * 0.15, W1), c: LC.text, kind: 4 }); if (doors.length) { const z = doors[0][0] + 1.35; p.push(plane('R', hw + 0.006, -z, H - 0.58, 1.0, 0.24, BLK, 0)); li.push({ g: text('R', hw + 0.012, info.nr, -z, H - 0.58, 0.16, 0.024, W1), c: LC.text, kind: 4 }); }
  }
  if (rear) {
    dec('rear', [rrect(0, (yB + H) / 2 + 0.1, W - 0.6, H - yB - 0.75, 0.1, 2)], GLS, -1); dec('rear', [rrect(0, y0 + 0.22, W * 0.92, 0.2, 0.04, 1)], [0.045, 0.045, 0.05], 0); dec('rear', [rrect(-0.25, yB - 0.28, 1.2, 0.42, 0.04, 1)], [0.03, 0.03, 0.032], 0); if (near) for (let i = 0; i < 6; i++) dec('rear', [rrect(-0.25, yB - 0.45 + i * 0.068, 1.14, 0.02, 0, 1)], [0.09, 0.09, 0.095], 0, { off: 0.014 });
    for (const s of [1, -1]) { p.push(B(0.13, 0.62, 0.05, s * (hw - 0.12), yB - 0.02, zR - 0.002, RED, 5)); li.push(LB(0.1, 0.26, 0.03, s * (hw - 0.12), yB + 0.12, zR + 0.02, LC.tail, 1), LB(0.1, 0.13, 0.03, s * (hw - 0.12), yB - 0.12, zR + 0.02, LC.ind, s > 0 ? 2 : 3)); }
    if (near) plate(p, 0.62, y0 + 0.42, zR + 0.012, 1, !S.us); p.push(B(0.6, 0.24, 0.03, 0, H - 0.42, zR + 0.004, BLK, 0)); li.push({ g: text('B', zR + 0.024, info.nr, 0, H - 0.42, 0.16, 0.024, W1), c: LC.text, kind: 4 }); li.push(LB(0.3, 0.03, 0.02, 0, H - 0.22, zR + 0.012, LC.tail, 5));
  }
  if (S.joint) { if (!rear) bellows(p, W, H, zR, 1, near); if (!front) bellows(p, W, H, zF, -1, near); }
  for (const z of axZ) for (const s of [1, -1]) p.push(...wheel(r, z === axZ[0] && front ? 0.29 : 0.5, s * (hw - (z === axZ[0] && front ? 0.2 : 0.31)), r, z, s, d, { truck: true, dual: !(z === axZ[0] && front) }));
  for (const z of axZ) if (near) p.push(CX(0.08, W - 0.9, 0, r, z, BLK, 0, 6));
  return mergeTinted(p);
}
const miniBus = (S, z0, z1, axZ, front, rear) => {
  const { W, H } = S, hw = W / 2, yB = S.belt ?? 1.12, L = z1 - z0, zc = (z0 + z1) / 2, p = [B(W, H - 0.32, L, 0, (H + 0.32) / 2, zc, W1, 1), plane('T', H + 0.004, 0, -zc, W - 0.1, L, S.liv === 'dach' ? W1 : WHT, S.liv === 'dach' ? 4 : 5)];
  for (const s of ['R', 'L']) { p.push(plane(s, hw + 0.006, u_(s, zc), (yB + H - 0.4) / 2, L - (front || rear ? 0.6 : 0.1), H - 0.4 - yB, GLS, -1)); if (S.liv !== 'voll') p.push(plane(s, hw + 0.006, u_(s, zc), 0.62, L - 0.2, 0.2, W1, 4)); }
  if (front) p.push(plane('F', z0 - 0.006, 0, (yB + H) / 2 - 0.02, W - 0.2, H - yB - 0.1, GLS, -1)); if (rear) p.push(plane('B', z1 + 0.006, 0, (yB + H) / 2, W - 0.6, H - yB - 0.7, GLS, -1));
  if (S.roof === 'voll' || S.roof === 'battery') p.push(B(W - 0.5, 0.32, L - 2, 0, H + 0.15, zc + 0.4, [0.75, 0.75, 0.76], 5));
  for (const z of axZ) for (const s of [1, -1]) p.push(tp(new THREE.CircleGeometry(0.5, 8).rotateY(s * Math.PI / 2).translate(s * (hw + 0.012), 0.485, z), [0.03, 0.03, 0.031], 0));
  return mergeTinted(p);
};
const wheelsOf = (axZ, hw, front) => axZ.flatMap((z, i) => [1, -1].map(s => [s * (hw - 0.3), z, front && !i ? 0.3 : 0.5]));

function singleDeck(S, info) {
  const cut = S.joint ? [[0, S.joint, S.ax.slice(0, 2), S.ax[1]], [S.joint, S.L, S.ax.slice(2), S.ax[2]]] : [[0, S.L, S.ax, S.ax[1]]];
  const parts = cut.map(([a0, a1, ax, zc], i) => {
    const gap = S.joint ? 0.62 : 0, A0 = i ? a0 + gap : a0, A1 = S.joint && !i ? a1 - gap : a1, li = [], z0 = A0 - zc, z1 = A1 - zc, axZ = ax.map(a => a - zc), full = { ...S };
    // Wagenkasten endet am Balg; der Balg reicht bis zur Gelenkmitte
    const g = (d) => coachPart({ ...full, _: 0 }, A0, A1, ax, zc, d, { ...info, li: d ? [] : li });
    const geo = g(0), geoFar = g(1);
    return { geo, geoFar, geoMini: miniBus(S, a0 - zc, a1 - zc, axZ, !i, i === cut.length - 1), lights: lightGeo(li.length ? li : [LB(0.01, 0.01, 0.01, 0, 1, 0, LC.tail, 1)]), W: S.W, H: S.H + 0.3, z0: a0 - zc, z1: a1 - zc, zA: i ? S.joint - zc : S.ax[0] - zc, zB: 0, zH: S.joint ? S.joint - zc : 0, wheels: wheelsOf(axZ, S.W / 2, !i), z0_: z0, z1_: z1 };
  });
  return parts;
}

// Doppeldecker (London-Typ): gerundeter Aufbau, zwei Fensterbänder, runde Front mit Treppenfenster
function doubleDecker(S, info) {
  const { L, W, H } = S, hw = W / 2, r = 0.485, zc = S.ax[1], zF = -zc, zR = L - zc, axZ = S.ax.map(a => a - zc), li = [];
  const mk = (d) => {
    const p = [], n = d ? 12 : 26, y0 = 0.32, yA = 1.12, near = !d; let a = zF + 0.05;
    const sec = (z, k) => ({ z, y: (H + yA) / 2, w: hw * k, h: (H - yA) / 2 * (k < 1 ? 0.5 + k / 2 : 1), p: 9 }); p.push(tp(loft([sec(zF, 0.86), sec(zF + 0.06, 0.95), sec(zF + 0.22, 1), sec(zR - 0.22, 1), sec(zR - 0.06, 0.96), sec(zR, 0.88)], n), W1, 1));
    for (const [c0, c1] of [...axZ.map(z => [z - r - 0.1, z + r + 0.1]), [zR - 0.04, zR]]) { if (c0 - a > 0.05) p.push(near ? RB(W - 0.01, yA - y0 + 0.1, c0 - a, 0.1, 0, (y0 + yA) / 2 + 0.05, (a + c0) / 2, W1, 1, 0.04, 2) : B(W - 0.01, yA - y0 + 0.1, c0 - a, 0, (y0 + yA) / 2 + 0.05, (a + c0) / 2, W1, 1)); a = c1; }
    p.push(B(W - 0.9, 0.7, L - 0.4, 0, 0.75, (zF + zR) / 2, BLK, 0)); const dz = S.doors.map(([c, w]) => [c - zc - w / 2 - 0.06, c - zc + w / 2 + 0.06]);
    for (const s of ['R', 'L']) { const band = (y, h, za, zb, sk) => { let q = za; for (const [c0, c1] of [...sk, [zb, zb]]) { if (c0 - q > 0.4) { p.push(plane(s, hw + 0.004, u_(s, (q + c0) / 2), y, c0 - q, h, [0.02, 0.02, 0.022], 0)); const m = Math.max(1, Math.round((c0 - q) / 1.3)), w = (c0 - q) / m; for (let i = 0; i < m; i++) p.push(plane(s, hw + 0.01, u_(s, q + (i + 0.5) * w), y, w - 0.05, h - 0.06, GLS, -1)); } q = c1; } }; band(3.48, 0.95, zF + 0.5, zR - 0.5, []); band(1.85, 1.05, zF + 0.5, zR - 1.0, s === 'R' ? dz : []); }
    for (const [c, w] of S.doors) busDoor(p, S, hw, c - zc, w, 0.4, 2.38, near);
    const F = 'F', f = zF - 0.01; p.push(plane(F, f, 0, 1.78, W - 0.6, 1.0, GLS, -1)); p.push(plane(F, f, 0, 3.45, W - 0.55, 0.95, GLS, -1)); p.push(plane(F, f, 0, 2.62, 1.8, 0.34, [0.016, 0.016, 0.018], -1)); p.push(B(W - 0.2, 0.3, 0.12, 0, 0.5, zF + 0.05, DRK, 0)); p.push(B(W - 0.2, 0.3, 0.12, 0, 0.5, zR - 0.05, DRK, 0));
    p.push(plane('B', zR + 0.006, 0, 3.45, 1.5, 0.8, GLS, -1)); p.push(plane('B', zR + 0.006, 0, 1.9, 1.4, 0.8, GLS, -1)); p.push(near ? RB(1.4, 0.18, 2.4, 0.1, 0, H + 0.04, zR - 3, WHT, 5, 0.04, 2) : B(1.4, 0.18, 2.4, 0, H + 0.04, zR - 3, WHT, 5));
    for (const s of [1, -1]) { p.push(B(0.3, 0.16, 0.05, s * 0.88, 0.8, zF - 0.002, [0.06, 0.065, 0.075], -1)); p.push(B(0.13, 0.62, 0.05, s * (hw - 0.18), 1.05, zR + 0.002, RED, 5)); p.push(B(0.1, 0.55, 0.18, s * (hw + 0.17), 2.35, zF + 0.1, BLK, 0)); p.push(B(0.24, 0.04, 0.04, s * (hw + 0.06), 2.64, zF + 0.16, BLK, 0)); if (near) { li.push(LB(0.14, 0.1, 0.03, s * 0.94, 0.8, zF - 0.03, LC.head, 0), LB(0.1, 0.06, 0.03, s * 0.74, 0.8, zF - 0.03, LC.ind, s > 0 ? 2 : 3), LB(0.1, 0.26, 0.03, s * (hw - 0.18), 1.18, zR + 0.03, LC.tail, 1), LB(0.1, 0.13, 0.03, s * (hw - 0.18), 0.94, zR + 0.03, LC.ind, s > 0 ? 2 : 3)); } }
    if (near) { li.push({ g: text(F, f - 0.012, info.line, 0, 2.62, Math.min(0.2, 0.2 * 1.6 / textWidth(info.line, 0.2)), 0.028, W1), c: LC.text, kind: 4 }); li.push({ g: text('B', zR + 0.02, info.nr, 0, 2.62, 0.2, 0.03, W1), c: LC.text, kind: 4 }); p.push(plane('B', zR + 0.008, 0, 2.62, 0.8, 0.32, BLK, 0)); plate(p, 0, 0.72, zF - 0.012, -1, false); plate(p, 0, 0.72, zR + 0.012, 1, false); }
    for (const z of axZ) for (const s of [1, -1]) p.push(...wheel(r, z === axZ[0] ? 0.29 : 0.5, s * (hw - (z === axZ[0] ? 0.2 : 0.31)), r, z, s, d, { truck: true, dual: z !== axZ[0] })); return mergeTinted(p);
  };
  const geo = mk(0), geoFar = mk(1), S2 = { ...S, belt: 1.35, roof: '' }, m = miniBus(S2, zF, zR, axZ, true, true);
  return [{ geo, geoFar, geoMini: m, lights: lightGeo(li), W, H, z0: zF, z1: zR, zA: axZ[0], zB: 0, zH: 0, wheels: wheelsOf(axZ, hw, true) }];
}

// US-Schulbus: Haube, hoher Kasten, schwarze Zierleisten
function schoolBus(S) {
  const { L, W, H } = S, hw = W / 2, zc = S.ax[1], zF = -zc, zR = L - zc, axZ = S.ax.map(a => a - zc), li = [], z0 = zF + 2.35, r = 0.485;
  const mk = (d) => {
    const p = [], near = !d, zm = (z0 + zR) / 2, box = (w, h, l, q, x, y, z, c, t) => p.push(near ? RB(w, h, l, q, x, y, z, c, t, 0.05, 2) : B(w, h, l, x, y, z, c, t));
    p.push(tp(loft([{ z: z0, y: 1.95, w: hw, h: 1.18, p: 6 }, { z: zR - 0.1, y: 1.95, w: hw, h: 1.18, p: 6 }, { z: zR, y: 1.95, w: hw - 0.06, h: 1.12, p: 6 }], d ? 12 : 24), W1, 1)); p.push(tp(loft([{ z: zF + 0.1, y: 1.18, w: 0.72, h: 0.42, p: 5 }, { z: zF + 0.5, y: 1.24, w: 0.92, h: 0.5, p: 5 }, { z: z0 + 0.05, y: 1.36, w: 1.08, h: 0.6, p: 5 }], d ? 10 : 18), W1, 1)); box(W - 0.3, 0.3, 0.2, 0.08, 0, 0.62, zF + 0.05, BLK, 0); p.push(plane('F', zF + 0.09, 0, 1.18, 1.0, 0.6, [0.05, 0.05, 0.055], 0));
    p.push(plane('F', z0 - 0.012, 0, 2.3, W - 0.5, 0.86, GLS, -1)); p.push(plane('F', z0 - 0.014, 0, 2.93, 1.5, 0.2, BLK, 0)); for (const s of ['R', 'L']) { const n = 11, a = z0 + (s === 'R' ? 1.15 : 0.5), w = (zR - 0.35 - a) / n; for (let i = 0; i < n; i++) p.push(plane(s, hw + 0.004, u_(s, a + (i + 0.5) * w), 2.35, w - 0.12, 0.66, GLS, -1)); for (const y of [1.12, 1.5, 1.86]) p.push(plane(s, hw + 0.006, u_(s, zm), y, zR - z0 - 0.2, 0.05, BLK, 0)); if (s === 'R') p.push(plane(s, hw + 0.012, -(z0 + 0.55), 1.62, 0.8, 1.9, GLS, -1)); } p.push(plane('B', zR + 0.006, 0, 1.7, 0.9, 1.7, [0.9, 0.9, 0.9], 1)); p.push(plane('B', zR + 0.01, 0, 2.2, 0.7, 0.6, GLS, -1)); p.push(B(W - 0.1, 0.24, 0.16, 0, 0.65, zR + 0.06, BLK, 0)); p.push(B(W - 0.9, 0.4, L - 1, 0, 0.68, (zF + zR) / 2 + 0.3, BLK, 0));
    p.push(text('F', z0 - 0.024, 'SCHOOL BUS', 0, 2.93, 0.15, 0.028, [0.85, 0.5, 0.02], 0)); p.push(text('B', zR + 0.014, 'SCHOOL BUS', 0, 2.86, 0.17, 0.03, BLK, 0)); for (const s of [1, -1]) { p.push(CX(0.14, 0.05, s * 1.28, 2.1, z0 - 0.1, BLK, 0, 8)); if (near) { li.push(LB(0.2, 0.16, 0.03, s * 0.84, 1.15, zF + 0.2, LC.head, 0), LB(0.18, 0.18, 0.03, s * 0.98, 1.3, zR + 0.03, LC.tail, 1), LB(0.18, 0.18, 0.03, s * 0.98, 1.06, zR + 0.03, LC.ind, s > 0 ? 2 : 3), LB(0.12, 0.08, 0.03, s * 0.9, 0.98, zF + 0.24, LC.ind, s > 0 ? 2 : 3)); } }
    for (const z of axZ) for (const s of [1, -1]) p.push(...wheel(r, z === axZ[0] ? 0.29 : 0.5, s * (hw - (z === axZ[0] ? 0.2 : 0.31)), r, z, s, d, { truck: true, dual: z !== axZ[0], rim: [0.05, 0.05, 0.05] })); return mergeTinted(p);
  };
  const geo = mk(0), geoFar = mk(1), S2 = { ...S, belt: 1.95, roof: '', liv: 'voll' };
  return [{ geo, geoFar, geoMini: miniBus(S2, zF + 1.2, zR, axZ, true, true), lights: lightGeo(li), W, H, z0: zF, z1: zR, zA: axZ[0], zB: 0, zH: 0, wheels: wheelsOf(axZ, hw, true) }];
}

const CACHE = {};
// line: Anzeige vorn („112 HAUPTBAHNHOF“), nr: Liniennummer seitlich und am Heck
export function busType(key, line = '112 HAUPTBAHNHOF', nr = '112') {
  const id = key + '|' + line; if (CACHE[id]) return CACHE[id];
  const S = BUS_MODELS[key], info = { line, nr }, parts = S.dd ? doubleDecker(S, info) : S.school ? schoolBus(S) : singleDeck(S, info);
  return (CACHE[id] = { name: S.name, key, label: S.label, L: S.L, W: S.W, H: S.H + 0.3, parts, truck: true, bus: true, headY: 0.8, tailY: 1.05, mass: S.joint ? 26000 : S.dd ? 18000 : 15000, frontOh: S.ax[0] });
}
void Q4;
