// Fahrzeuge im Straßenverkehr als Instanz-Modelle: Pkw nach heutigen Bauformen (Lkw: trucks.js, Busse: buses.js).
// Je Teil drei Detailstufen (nah · mittel · ganz einfach) und Leuchten mit Funktion (Brems-, Blink-, Abblendlicht).
// Typ: { name, L, W, H, parts: [Teil…], headY, tailY, truck, bus, mass }
// Teil: { geo, geoFar, geoMini, lights, z0, z1 (vorderes/hinteres Ende), zA (Vorderachse/Zugpunkt), zB (Hinterachse), zH (Kupplung für das nächste Teil), wheels }
import * as THREE from 'three';
import { buildBody, prof, mergeTinted, roundBox } from './body.js';
import { Projector, rrect, ell, stroke, extrudeSide } from './decal.js';
import { GLOW } from '../env/glow.js';
import { W1, BLK, DRK, GLS, ALU, PLATE, RED, tp, B, RB, Q4, wheel, plate, lightGeo, LB, LC, sideKind, text, plane, strokeQuads, textLines, flipX } from './parts.js';

const T_PAINT = { c: [1, 1, 1], tint: 1 }, T_GLASS = { c: GLS, tint: -1 }, T_BLACK = { c: [0.03, 0.03, 0.033], tint: 0 };
const T_UNDER = { c: [0.03, 0.03, 0.03], tint: 0 }, T_WELL = { c: [0.012, 0.012, 0.012], tint: 0 }, T_PLAST = { c: [0.05, 0.05, 0.053], tint: 0 };

// ---------- Ganz einfaches Pkw-Modell (≈ 130 Dreiecke): ferne und viele geparkte Autos
function miniCar(o) {
  const { L, W, H, r } = o, hw = W / 2, g = o.gh, zF = -L / 2, Z = (t) => zF + t * L, y0 = (o.clear ?? 0.15) + 0.1, p = [], P = [1, 1, 1];
  const topAt = prof(o.top.map(([t, f]) => [t, f * H])), ws = (t) => hw * (t < 0.06 ? 0.84 + t * 2.3 : t > 0.96 ? 0.98 - (t - 0.96) * 1.6 : 0.985);
  const st = [0, 0.06, g.ws, Math.min(0.94, g.rear), 1];
  for (let i = 0; i + 1 < st.length; i++) {
    const a = st[i], b = st[i + 1], za = Z(a), zb = Z(b), ya = topAt(a), yb = topAt(b), xa = ws(a), xb = ws(b);
    for (const s of [1, -1]) p.push(Q4([[s * xa, y0, za], [s * xb, y0, zb], [s * xb * 0.97, yb - 0.03, zb], [s * xa * 0.97, ya - 0.03, za]], P, 1, [s, 0, 0]));
    p.push(Q4([[-xa * 0.97, ya - 0.03, za], [xa * 0.97, ya - 0.03, za], [xb * 0.97, yb - 0.03, zb], [-xb * 0.97, yb - 0.03, zb]], P, 1, [0, 1, 0]));
  }
  p.push(Q4([[-ws(0), y0, zF], [ws(0), y0, zF], [ws(0) * 0.97, topAt(0) - 0.03, zF], [-ws(0) * 0.97, topAt(0) - 0.03, zF]], P, 1, [0, 0, -1])); p.push(Q4([[-ws(1), y0, -zF], [ws(1), y0, -zF], [ws(1) * 0.97, topAt(1) - 0.03, -zF], [-ws(1) * 0.97, topAt(1) - 0.03, -zF]], P, 1, [0, 0, 1]));
  p.push(B(W * 0.93, 0.16, L * 0.97, 0, y0 - 0.06, 0, BLK, 0));
  const roof = prof(g.roof.map(([t, f]) => [t, f * H])), bw = hw * g.bw[0], tw = hw * g.tw[0], yA = topAt(g.ws) - 0.03, yR = topAt(Math.min(0.99, g.rear)) - 0.03, A = [Z(g.ws), yA, bw], C = [Z(g.roofA), roof(g.roofA) - 0.03, tw], D = [Z(g.roofB), roof(g.roofB) - 0.03, hw * g.tw[1]], E = [Z(g.rear), yR, hw * g.bw[1]];
  const q = (a, b, c, t, out) => p.push(Q4([[-a[2], a[1], a[0]], [a[2], a[1], a[0]], [b[2], b[1], b[0]], [-b[2], b[1], b[0]]], c, t, out)), van = !!o.rearWin, rc = o.roofC ? o.roofC.c : P, rt = o.roofC ? o.roofC.tint : 1;
  q(A, C, GLS, -1, [0, 0.5, -1]); q(C, D, rc, rt, [0, 1, 0]); q(D, E, van ? P : GLS, van ? 1 : -1, [0, 0.5, 1]);
  const se = g.sideEnd ?? 0.9;
  for (const s of [1, -1]) {
    const f = (a) => [s * a[2], a[1], a[0]]; p.push(Q4([f(A), f(E), f(D), f(C)], van ? P : GLS, van ? 1 : -1, [s, 0.2, 0]));
    if (van) p.push(Q4([[s * (bw + 0.02), yA + 0.03, A[0] + 0.2], [s * (bw + 0.02), topAt(se), Z(se)], [s * (tw + 0.035), roof(se) - 0.34, Z(se)], [s * (tw + 0.035), roof(g.roofA) - 0.36, C[0]]], GLS, -1, [s, 0, 0]));
  }
  const zFa = zF + o.ohF, zRa = zFa + o.wb;
  for (const z of [zFa, zRa]) for (const s of [1, -1]) { p.push(tp(new THREE.CircleGeometry(r + 0.04, 8).rotateY(s * Math.PI / 2).translate(s * (hw * 0.985 + 0.012), r, z), [0.02, 0.02, 0.021], 0)); p.push(tp(new THREE.CircleGeometry(r * 0.6, 6).rotateY(s * Math.PI / 2).translate(s * (hw * 0.985 + 0.02), r, z), [0.34, 0.35, 0.37], 3)); }
  const yh = topAt(0.02) - 0.1, yt = topAt(0.985) - 0.1;
  for (const s of [1, -1]) { p.push(Q4([[s * hw * 0.45, yh - 0.05, zF - 0.01], [s * hw * 0.83, yh - 0.05, zF - 0.01], [s * hw * 0.83, yh + 0.04, zF - 0.01], [s * hw * 0.45, yh + 0.04, zF - 0.01]], [0.5, 0.52, 0.55], 3, [0, 0, -1])); p.push(Q4([[s * hw * 0.5, yt - 0.06, -zF + 0.01], [s * hw * 0.86, yt - 0.06, -zF + 0.01], [s * hw * 0.86, yt + 0.04, -zF + 0.01], [s * hw * 0.5, yt + 0.04, -zF + 0.01]], [0.36, 0.02, 0.018], 5, [0, 0, 1])); }
  p.push(Q4([[-0.26, y0 + 0.12, zF - 0.012], [0.26, y0 + 0.12, zF - 0.012], [0.26, y0 + 0.23, zF - 0.012], [-0.26, y0 + 0.23, zF - 0.012]], PLATE, 0, [0, 0, -1])); p.push(Q4([[-0.26, y0 + 0.22, -zF + 0.012], [0.26, y0 + 0.22, -zF + 0.012], [0.26, y0 + 0.33, -zF + 0.012], [-0.26, y0 + 0.33, -zF + 0.012]], PLATE, 0, [0, 0, 1]));
  return p;
}

// ---------- Leuchtenformen: [x als Anteil der halben Breite, y in m über der Leuchtenlinie], rechte Seite
const HEAD = {
  slim: { lens: [[0.4, -0.05], [0.66, -0.02], [0.96, 0.05], [0.985, -0.02], [0.9, -0.09], [0.5, -0.1]], drl: [[0.45, -0.085], [0.62, -0.092], [0.87, -0.08], [0.965, -0.015]] },
  block: { lens: [[0.5, 0], [0.94, 0.035], [0.975, -0.09], [0.86, -0.14], [0.54, -0.13]], drl: [[0.55, -0.115], [0.84, -0.125], [0.95, -0.075], [0.93, 0.01]] },
  split: { lens: [[0.42, 0.01], [0.95, 0.045], [0.975, 0.01], [0.9, -0.03], [0.45, -0.035]], drl: [[0.46, -0.015], [0.9, 0.008]], low: [0.74, -0.2, 0.2, 0.12] },
  round: { lens: Array.from({ length: 14 }, (_, i) => [0.7 + Math.cos(i / 7 * Math.PI) * 0.135, -0.06 + Math.sin(i / 7 * Math.PI) * 0.1]), drl: Array.from({ length: 9 }, (_, i) => [0.7 + Math.cos(Math.PI * (1 + i / 8)) * 0.115, -0.06 + Math.sin(Math.PI * (1 + i / 8)) * 0.085]) },
  van: { lens: [[0.56, -0.02], [0.93, 0.08], [0.975, -0.12], [0.88, -0.25], [0.6, -0.2]], drl: [[0.6, -0.18], [0.87, -0.225], [0.955, -0.11]] },
};
const TAIL = {
  bar: { lens: [[0, 0.02], [0.94, 0.045], [0.975, -0.03], [0.93, -0.085], [0.62, -0.075], [0.56, -0.035], [0, -0.035]], lit: [[0, -0.006], [0.6, 0.0], [0.94, 0.012], [0.945, -0.05]] },
  ell: { lens: [[0.44, 0.0], [0.95, 0.045], [0.98, -0.12], [0.84, -0.15], [0.74, -0.07], [0.46, -0.06]], lit: [[0.5, -0.025], [0.88, 0.0], [0.93, -0.105]] },
  block: { lens: [[0.5, 0.01], [0.95, 0.045], [0.98, -0.12], [0.9, -0.155], [0.53, -0.13]], lit: [[0.56, -0.03], [0.93, -0.005], [0.94, -0.1], [0.6, -0.095]] },
  vert: { lens: [[0.79, 0.3], [0.945, 0.3], [0.985, 0.02], [0.96, -0.14], [0.76, -0.12], [0.75, 0.02]], lit: [[0.88, 0.26], [0.92, 0.02], [0.8, -0.05]], ind: [0.84, -0.09] },
  van: { lens: [[0.87, 0.36], [0.98, 0.36], [0.985, -0.16], [0.86, -0.16]], lit: [[0.925, 0.32], [0.925, 0.08]], ind: [0.925, -0.06] },
};

function makeCar(name, o) {
  const { L, W, H, r } = o, hw = W / 2, zF = -L / 2, zR = L / 2, zFa = zF + o.ohF, zRa = zFa + o.wb, clear = o.clear ?? 0.15, g = o.gh, ww = o.ww ?? 0.22, xw = hw - ww / 2 - (o.inset ?? 0.035);
  const A0 = { z: zFa, r, R: r + 0.045 }, A1 = { z: zRa, r, R: r + 0.045 }, yC = prof(o.top.map(([t, f]) => [t, f * H])), tl = o.tailW ?? 0.93;
  const mk = (near) => buildBody({
    zF, zR, tint: true, axles: [{ ...A0 }, { ...A1 }], xIn: xw - ww / 2 - 0.06,
    yb: prof([[0, clear + 0.13], [0.03, clear + 0.06], [0.1, clear], [0.9, clear], [0.965, clear + 0.07], [1, clear + 0.16]]),
    wS: prof(near ? [[0, hw * (o.noseW ?? 0.76)], [0.014, hw * 0.87], [0.04, hw * 0.945], [0.1, hw * 0.99], [0.16, hw], [0.86, hw], [0.95, hw * 0.975], [0.985, hw * tl], [1, hw * tl * 0.93]] : [[0, hw * 0.84], [0.04, hw * 0.95], [0.12, hw], [0.9, hw], [1, hw * tl]]),
    yWide: () => clear + (o.wide ?? 0.44), yC, crown: () => o.crown ?? 0.045, pods: near && o.pods !== false ? [{ axle: A0, z: zFa, lz: 0.5, x: hw * 0.84, w: 0.22, h: 0.012 }, { axle: A1, z: zRa, lz: 0.55, x: hw * 0.86, w: 0.2, h: 0.012 }] : [],
    rc: o.rc ?? 0.06, rcy: o.rcy ?? 0.05, tumble: o.tumble ?? 0.04, tuck: 0.07, skirt: o.skirt ?? 0.1, lipT: 0.025, fenderMin: 0.05,
    gh: {
      ws: g.ws, roofA: g.roofA, roofB: g.roofB, rear: g.rear, sideEnd: g.sideEnd, pillars: g.pillars,
      bw: prof([[g.ws, hw * g.bw[0]], [g.rear, hw * g.bw[1]]]), tw: prof([[g.ws, hw * g.tw[0]], [g.roofB, hw * g.tw[1]], [g.rear, hw * g.tw[2]]]),
      yRoof: prof(g.roof.map(([t, f]) => [t, f * H])), crown: g.crown ?? 0.045, rc: g.rc ?? 0.1, rcy: 0.8, bulge: 0.018, wsPow: g.wsPow || 0.92, rwPow: g.rwPow || 1,
    },
    colors: { paint: T_PAINT, glass: T_GLASS, under: T_UNDER, well: T_WELL, skirt: T_PLAST, bPillar: T_BLACK, aPillar: o.aPillar || T_PAINT, cPillar: o.cPillar || T_PAINT, rearWin: o.rearWin || T_GLASS, roof: o.roofC || T_PAINT },
    res: near ? { n: 26, body: 8, arch: 8, gs: 3, gc: 3, gr: 5, bend: 0.05 } : { n: 10, body: 4, arch: 4, gs: 2, gc: 2, gr: 3, crisp: false },
  });
  const Bn = mk(true), Bf = mk(false), yH = Bn.topY(hw * 0.6, 0.015) - (o.headDrop ?? 0.05), yT = (o.tailY ? o.tailY * H : Bn.topY(hw * 0.66, 0.985) - 0.06), hs = HEAD[o.head || 'slim'], ts = TAIL[o.tail || 'ell'];
  const Pj = new Projector([Bn.geo]), X = (pts, y) => pts.map(([a, b]) => [a * hw, y + b]);
  // ---- nah: Fugen, Leuchten, Grill, Stoßfänger, Griffe, Spiegel, Felgen
  const p = [Bn.geo], dec = (view, sh, c, t = 0, opt = {}) => { const q = Pj.decal(view, sh, { off: 0.0065, maxLen: view === 'side' || view === 'top' ? 0.1 : 0.065, mirror: true, ...opt }); if (q.attributes.position.count) p.push(tp(q, c, t)); };
  const one = { mirror: false }, LINE = [0.014, 0.014, 0.016], strip = { maxLen: 0.1 }, lip = { fit: 0.06, off: 0.0125, maxLen: 0.09 };   // lip: an der stark gekrümmten Unterkante der Stoßfänger feiner
  // Bug
  dec('front', [X(hs.lens, yH)], [0.05, 0.055, 0.062], -1, { fit: 0.07, off: 0.0095 });
  if (hs.low) dec('front', [rrect(hs.low[0] * hw, yH + hs.low[1], hs.low[2] + 0.05, hs.low[3] + 0.04, 0.03)], [0.03, 0.03, 0.033], -1);
  if (o.grille !== 'closed') {
    const gw = (o.grilleW ?? 0.86) * hw, gh = o.grilleH ?? 0.12, gy = yH + (o.grilleY ?? -0.085), G = rrect(0, gy, gw, gh, o.grilleR ?? 0.035);
    dec('front', [G], [0.018, 0.018, 0.02], 0, one); if (o.chrome) dec('front', stroke([...G, G[0]], 0.012), ALU, 3, { ...one, off: 0.011 });
    const nb = Math.max(2, Math.round(gh / 0.045)); for (let i = 1; i < nb; i++) dec('front', [rrect(0, gy - gh / 2 + gh * i / nb, gw * 0.93, 0.009, 0)], [0.08, 0.08, 0.085], 0, { ...one, off: 0.011 });
  }
  dec('front', [rrect(0, clear + 0.178, hw * 1.16, 0.114, 0.03)], [0.018, 0.018, 0.02], 0, { ...one, ...lip }); dec('front', [rrect(hw * 0.73, clear + 0.205, hw * 0.17, 0.1, 0.03)], [0.022, 0.022, 0.024], 0, lip);
  dec('front', [ell(0, yH - 0.035 + (o.grille === 'closed' ? 0 : -0.045), 0.042, 0.042, 10)], ALU, 3, { ...one, off: 0.013 });
  // Heck
  const zP = (y) => { const h = Pj.hit('rear', 0, y); return h ? h.p[2] : zR; }, yPl = o.plateY ? o.plateY : (yT + clear + 0.18) / 2 + 0.02;
  dec('rear', [X(ts.lens, yT)], RED, 5, { fit: 0.07, off: 0.0095 });
  dec('rear', [rrect(0, clear + 0.182, hw * 1.42, 0.126, 0.035)], [0.024, 0.024, 0.026], 0, { ...one, ...lip }); dec('rear', stroke([[-hw * 0.9, clear + 0.42], [hw * 0.9, clear + 0.42]], 0.012), LINE, 0, { ...one, ...strip });
  dec('rear', [ell(0, yT - 0.005, 0.042, 0.042, 10)], ALU, 3, { ...one, off: 0.013 }); if (!o.ev) for (const s of o.exh || [0.62]) dec('rear', [rrect(hw * s, clear + 0.15, 0.13, 0.055, 0.025)], [0.5, 0.5, 0.52], 3, { off: 0.01 });
  if (o.hatch !== false) dec('rear', stroke([[hw * 0.7, yT + 0.05], [hw * 0.72, clear + 0.42]], 0.011), LINE, 0, strip);
  // Seite: Türfugen, Griffe, Schweller, Tankklappe
  const sD = (o.doors || []).map(d => zFa + d), yB0 = clear + 0.16, belt = (z) => Bn.beltAt(Bn.tAt(z)).y - 0.012;
  for (const z of sD) { const arch = Math.abs(z - zRa) < r + 0.36; dec('side', stroke(arch ? [[z, belt(z)], [z, r + 0.42], [z - 0.12, r + 0.2], [zRa - r - 0.08, yB0 + 0.03]] : [[z, belt(z)], [z + 0.015, yB0 + 0.3], [z, yB0]], 0.012), LINE, 0, strip); }
  if (sD.length > 1) {
    const a = Math.min(...sD), b = Math.min(Math.max(...sD), zRa - r - 0.08); dec('side', stroke([[a, yB0], [b, yB0]], 0.012), LINE, 0, strip);
    for (let i = 1; i < sD.length; i++) { const z = sD[i] - 0.19, y = belt(z) - 0.095; dec('side', [rrect(z, y, 0.21, 0.052, 0.02, 2)], [0.03, 0.03, 0.032], 0); dec('side', [rrect(z, y + 0.004, 0.19, 0.022, 0.01, 2)], o.chrome ? ALU : W1, o.chrome ? 3 : 1, { off: 0.022 }); }
  }
  const wsZ = Bn.zAt(g.ws), seZ = Bn.zAt(g.sideEnd);
  if (o.chrome) dec('side', stroke([[wsZ + 0.25, belt(wsZ + 0.25) + 0.004], [seZ, belt(seZ) + 0.004]], 0.015), ALU, 3, strip);
  if (o.crease !== false) dec('side', stroke([[zFa + r + 0.15, belt(zFa + r + 0.15) - 0.15], [zRa - r + 0.05, belt(zRa) - 0.13]], 0.012), [0.62, 0.62, 0.62], 1, strip);
  if (o.rub) dec('side', [rrect((zFa + zRa) / 2, clear + 0.36, o.wb - 2 * r - 0.24, 0.09, 0.02, 2)], DRK, 0, { off: 0.014, ...strip });
  // Motorhaube, Scheibenwischer, Dach
  dec('top', stroke([[hw * 0.74, zF + 0.28], [hw * 0.8, (zF + wsZ) / 2], [hw * 0.8, wsZ - 0.05]], 0.012), LINE, 0, strip);
  for (const x of [-0.5, 0.12]) dec('top', stroke([[hw * x, wsZ + 0.07], [hw * (x + 0.62), wsZ + 0.16]], 0.018), BLK, 0, { ...one, off: 0.016, ...strip });
  if (o.sun) dec('top', [rrect(0, (Bn.zAt(g.roofA) + Bn.zAt(g.roofB)) / 2, hw * 1.12, (Bn.zAt(g.roofB) - Bn.zAt(g.roofA)) * 0.78, 0.08)], GLS, -1, { ...one, maxLen: 0.3 });
  if (o.fin !== false) p.push(tp(extrudeSide([[0, 0], [0.19, 0], [0.17, 0.075], [0.12, 0.07]], 0.03, 0).translate(0, Bn.roofAt(g.roofB - 0.02) - 0.004, Bn.zAt(g.roofB) - 0.26), W1, 1));
  const rails = (q) => { if (o.rails) for (const s of [1, -1]) { const z0 = Bn.zAt(g.roofA) + 0.1, z1 = Bn.zAt(g.roofB) - 0.05, x = s * hw * (g.tw[0] - 0.045), y = Bn.roofAt((g.roofA + g.roofB) / 2) - 0.005; q.push(B(0.03, 0.03, z1 - z0, x, y + 0.03, (z0 + z1) / 2, [0.5, 0.51, 0.53], 3)); if (q === p) for (const z of [z0 + 0.05, z1 - 0.05]) q.push(B(0.032, 0.06, 0.08, x, y, z, DRK, 0)); } };
  const mirrors = (q) => { const tm = g.ws + (g.roofA - g.ws) * (o.mir ?? 0.32), b = Bn.beltAt(tm), z = Bn.zAt(tm), k = o.mirS || 1; for (const s of [1, -1]) { if (q === p) { q.push(tp(roundBox(0.2 * k, 0.13 * k, 0.12, 0.05, s * (b.x + 0.15), b.y + 0.1 * k, z, 0.03, 1), o.mirC || W1, o.mirC ? 0 : 1)); q.push(plane('B', z + 0.063, s * (b.x + 0.15), b.y + 0.1 * k, 0.16 * k, 0.1 * k, [0.25, 0.27, 0.3], -1)); q.push(B(0.1, 0.03, 0.05, s * (b.x + 0.04), b.y + 0.045, z, DRK, 0)); } else q.push(B(0.2 * k, 0.12 * k, 0.11, s * (b.x + 0.13), b.y + 0.1 * k, z, o.mirC || W1, o.mirC ? 0 : 1)); } };
  rails(p); mirrors(p); plate(p, 0, clear + (o.plateF ?? 0.29), zF - 0.012, -1, !o.us); plate(p, 0, yPl, zP(yPl) + 0.012, 1, !o.us, o.us ? 0.32 : 0.52, o.us ? 0.15 : 0.112);
  if (o.wiper) dec('rear', stroke([[0, yC(1) + 0.09], [-0.26, yC(1) + 0.17]], 0.016), BLK, 0, { ...one, off: 0.018, ...strip });
  for (const z of [zFa, zRa]) for (const s of [1, -1]) p.push(...wheel(r, ww, s * xw, r, z, s, 0, { style: o.rim ?? 0 }));
  // ---- mittel: gleiche Form, wenige aufgesetzte Teile
  const f = [Bf.geo], Pf = new Projector([Bf.geo]), low = (view, sh, c, t) => { const q = Pf.decal(view, sh, { off: 0.02, maxLen: 0.2, mirror: true, fit: 0.13 }); if (q.attributes.position.count) f.push(tp(q, c, t)); };
  low('front', [X(hs.lens, yH)], [0.09, 0.1, 0.11], -1); low('rear', [X(ts.lens, yT)], RED, 5);
  if (o.grille !== 'closed') f.push(B((o.grilleW ?? 0.86) * hw, o.grilleH ?? 0.12, 0.03, 0, yH + (o.grilleY ?? -0.085), zF + 0.008, [0.025, 0.025, 0.027], 0));
  f.push(B(hw * 1.1, 0.12, 0.03, 0, clear + 0.18, zF + 0.012, BLK, 0)); f.push(B(hw * 1.35, 0.13, 0.03, 0, clear + 0.22, zR - 0.012, BLK, 0)); f.push(plane('F', zF - 0.012, 0, clear + (o.plateF ?? 0.29), 0.5, 0.11, PLATE, 0)); f.push(plane('B', zP(yPl) + 0.012, 0, yPl, 0.5, 0.11, PLATE, 0));
  mirrors(f); rails(f); for (const z of [zFa, zRa]) for (const s of [1, -1]) f.push(...wheel(r, ww, s * xw, r, z, s, 1, { style: o.rim ?? 0 }));
  // ---- Leuchten
  const li = [], lit = (view, sh, c, kind, off = 0.012) => { const q = Pj.decal(view, sh, { off, maxLen: 0.07, mirror: true, fit: 0.09 }); if (q.attributes.position.count) li.push({ g: q, c, kind }); };
  lit('front', stroke(X(hs.drl, yH), 0.02), LC.head, 0); { const c = hs.lens.reduce((a, q) => [a[0] + q[0] / hs.lens.length, a[1] + q[1] / hs.lens.length], [0, 0]); lit('front', [rrect((hs.low ? hs.low[0] : c[0]) * hw, yH + (hs.low ? hs.low[1] : c[1]), hs.low ? hs.low[2] : 0.15, hs.low ? hs.low[3] : 0.05, 0.02, 1)], LC.head, 0); }
  lit('rear', stroke(X(ts.lit, yT), 0.034), LC.tail, 1); { const [ax, ay] = ts.ind || [0.86, -0.095]; lit('rear', [rrect(ax * hw, yT + ay, 0.12, 0.034, 0, 1)], LC.ind, sideKind, 0.016); lit('front', [rrect(0.86 * hw, yH - 0.075, 0.1, 0.022, 0, 1)], LC.ind, sideKind, 0.016); }
  { const h = Pj.hit('rear', 0, Bn.roofAt(g.roofB) - 0.05); if (h) li.push(LB(0.34, 0.022, 0.012, 0, h.p[1], h.p[2] + 0.012, LC.tail, 5)); }
  const mini = miniCar(o);
  // Schrift auf beiden Seiten (links seitenrichtig: gespiegelt aufgelegt und zurückgespiegelt)
  const sideText = (str, z, y, h, sw, c, t) => { const Q = strokeQuads(textLines(str, 0, 0, h), sw), at = (sg) => tp(Pj.decal('side', Q.map(q => q.map(([a, b]) => [z + sg * a, y + b])), { off: 0.013, maxLen: 0.12, mirror: false }), c, t); p.push(at(-1), flipX(at(1))); };
  if (o.extra) o.extra({ p, f, m: mini, li, dec, sideText, B: Bn, Pj, zF, zR, hw, zFa, zRa, H, L, W, clear });
  const part = { geo: mergeTinted(p), geoFar: mergeTinted(f), geoMini: mergeTinted(mini), lights: lightGeo(li), z0: zF, z1: zR, zA: zFa, zB: zRa, W, wheels: [[xw, zFa, ww], [-xw, zFa, ww], [xw, zRa, ww], [-xw, zRa, ww]] };
  return { name, L, W, H, parts: [part], headY: yH, tailY: yT, mass: o.mass || 1500, truck: !!o.heavy };
}

// Türfugen ab Vorderachse (m): vordere Tür, B-Säule, hintere Tür
const D4 = (r, a, b) => [r + 0.36, a, b];
const LIMO = {
  L: 4.85, W: 1.86, H: 1.45, r: 0.335, wb: 2.86, ohF: 0.9, clear: 0.14, mass: 1650, head: 'slim', tail: 'ell', hatch: false, chrome: 1, grilleH: 0.17, grilleW: 0.72, grilleY: -0.12, rim: 0, doors: [0.7, 1.72, 2.62], exh: [0.6],
  top: [[0, 0.43], [0.02, 0.5], [0.05, 0.56], [0.14, 0.625], [0.29, 0.672], [0.55, 0.69], [0.79, 0.712], [0.95, 0.722], [0.985, 0.7], [1, 0.62]],
  gh: { ws: 0.285, roofA: 0.445, roofB: 0.64, rear: 0.82, sideEnd: 0.745, pillars: [[0.532, 0.552]], bw: [0.87, 0.83], tw: [0.72, 0.7, 0.64], roof: [[0.285, 0.95], [0.445, 0.992], [0.54, 1.002], [0.64, 0.985], [0.82, 0.92]], rwPow: 0.92 },
};
const KOMBI = {
  L: 4.86, W: 1.85, H: 1.48, r: 0.335, wb: 2.84, ohF: 0.9, clear: 0.14, tailW: 0.95, mass: 1700, head: 'slim', tail: 'bar', rails: 1, wiper: 1, rim: 1, doors: [0.7, 1.7, 2.6], grilleH: 0.15, grilleW: 0.8, grilleY: -0.1,
  top: [[0, 0.42], [0.02, 0.49], [0.05, 0.55], [0.14, 0.612], [0.285, 0.655], [0.6, 0.678], [0.93, 0.695], [0.98, 0.68], [1, 0.61]],
  gh: { ws: 0.28, roofA: 0.43, roofB: 0.9, rear: 0.988, sideEnd: 0.905, pillars: [[0.52, 0.54], [0.735, 0.752]], bw: [0.87, 0.85], tw: [0.73, 0.71, 0.66], roof: [[0.28, 0.95], [0.43, 0.99], [0.62, 1.0], [0.9, 0.968], [0.988, 0.84]], rwPow: 0.85 },
};
const TRANSP = {
  L: 5.93, W: 2.02, H: 2.62, r: 0.36, wb: 3.66, ohF: 1.0, clear: 0.2, ww: 0.235, wide: 0.6, tailW: 0.98, rc: 0.07, crown: 0.03, tumble: 0.02, mass: 2900, heavy: 0, head: 'van', tail: 'van', headDrop: 0.03, tailY: 0.46, plateY: 0.62, mirS: 1.7, mirC: DRK, pods: false, fin: false, grilleH: 0.2, grilleW: 0.8, grilleY: -0.18, rub: 1, doors: [0.42, 1.42, 2.72], rim: 1, crease: false, exh: [], plateF: 0.22,
  top: [[0, 0.33], [0.02, 0.38], [0.05, 0.41], [0.11, 0.445], [0.15, 0.47], [0.5, 0.475], [1, 0.475]],
  gh: { ws: 0.13, roofA: 0.255, roofB: 0.985, rear: 0.999, sideEnd: 0.345, bw: [0.9, 0.93], tw: [0.84, 0.9, 0.9], roof: [[0.13, 0.86], [0.255, 0.99], [0.4, 1.0], [0.985, 0.995], [0.999, 0.99]], crown: 0.05, rc: 0.13 }, rearWin: T_PAINT,
};
// Schilder und Balken auf dem Dach, Streifen an der Seite
const roofBox = (q, w, h, d, z, B0, c, t = 0) => q.push(B(w, h, d, 0, B0.roofAt(B0.tAt(z)) + h / 2 - 0.01, z, c, t));
const sideBand = (E, y, h, c, t = 5, z0 = null, z1 = null) => { const a = z0 ?? E.zFa + 0.42, b = z1 ?? E.zRa - 0.42; E.dec('side', [rrect((a + b) / 2, y, b - a, h, 0)], c, t, { off: 0.008, maxLen: 0.12 }); };
const BLUE = [0.01, 0.1, 0.42], NEON = [0.62, 0.72, 0.02];
const TAXI = (E, us) => {
  const z = (E.B.zAt(0.5)), y = E.B.roofAt(0.5) + 0.075; for (const q of [E.p, E.f, E.m]) roofBox(q, 0.46, 0.15, 0.13, z, E.B, [0.9, 0.62, 0.02], 0);
  for (const s of ['F', 'B']) E.p.push(text(s, z + (s === 'F' ? -0.068 : 0.068), 'TAXI', 0, y, 0.085, 0.014, BLK, 0)); E.li.push(LB(0.44, 0.13, 0.115, 0, y, z, [1, 0.75, 0.2], 6)); void us;
};
const SIREN = (E, z, w = 1.15) => { for (const q of [E.p, E.f, E.m]) { roofBox(q, w, 0.09, 0.24, z, E.B, [0.05, 0.12, 0.4], -1); roofBox(q, w * 0.3, 0.1, 0.2, z, E.B, [0.5, 0.5, 0.52], 3); } const y = E.B.roofAt(E.B.tAt(z)) + 0.04; for (const s of [1, -1]) E.li.push(LB(w * 0.3, 0.07, 0.25, s * w * 0.33, y, z, LC.blue, 7)); };

const CARS = {
  limousine: () => makeCar('limousine', LIMO),
  kombi: () => makeCar('kombi', KOMBI),
  kompakt: () => makeCar('kompakt', {
    L: 4.28, W: 1.79, H: 1.47, r: 0.32, wb: 2.63, ohF: 0.84, clear: 0.14, tailW: 0.95, mass: 1300, head: 'slim', tail: 'ell', wiper: 1, rim: 1, doors: [0.68, 1.66, 2.42], grilleH: 0.07, grilleW: 0.9, grilleY: -0.055,
    top: [[0, 0.41], [0.02, 0.48], [0.06, 0.55], [0.15, 0.615], [0.28, 0.66], [0.6, 0.685], [0.9, 0.7], [0.97, 0.69], [1, 0.62]],
    gh: { ws: 0.275, roofA: 0.435, roofB: 0.83, rear: 0.965, sideEnd: 0.845, pillars: [[0.56, 0.582]], bw: [0.87, 0.85], tw: [0.735, 0.715, 0.66], roof: [[0.275, 0.95], [0.435, 0.99], [0.6, 1.0], [0.83, 0.97], [0.965, 0.82]], rwPow: 0.8 },
  }),
  klein: () => makeCar('klein', {
    L: 3.98, W: 1.74, H: 1.46, r: 0.3, wb: 2.52, ohF: 0.78, clear: 0.14, tailW: 0.95, mass: 1100, head: 'block', tail: 'block', wiper: 1, rim: 0, doors: [0.62, 1.58, 2.32], grilleH: 0.07, grilleW: 0.7, grilleY: -0.07, ww: 0.195,
    top: [[0, 0.43], [0.02, 0.5], [0.06, 0.575], [0.15, 0.64], [0.27, 0.68], [0.6, 0.7], [0.9, 0.71], [0.97, 0.7], [1, 0.62]],
    gh: { ws: 0.255, roofA: 0.41, roofB: 0.84, rear: 0.97, sideEnd: 0.855, pillars: [[0.555, 0.58]], bw: [0.87, 0.85], tw: [0.74, 0.72, 0.66], roof: [[0.255, 0.95], [0.41, 0.99], [0.6, 1.0], [0.84, 0.972], [0.97, 0.82]], rwPow: 0.75 },
  }),
  suv: () => makeCar('suv', {
    L: 4.76, W: 1.94, H: 1.69, r: 0.375, wb: 2.86, ohF: 0.88, clear: 0.2, skirt: 0.2, ww: 0.25, wide: 0.52, tailW: 0.95, mass: 2100, head: 'slim', tail: 'bar', rails: 1, wiper: 1, chrome: 1, rim: 0, doors: [0.74, 1.76, 2.62], grilleH: 0.24, grilleW: 0.82, grilleY: -0.15, exh: [0.66], headDrop: 0.06,
    top: [[0, 0.45], [0.02, 0.53], [0.05, 0.58], [0.14, 0.622], [0.29, 0.65], [0.6, 0.668], [0.92, 0.685], [0.98, 0.67], [1, 0.6]],
    gh: { ws: 0.285, roofA: 0.425, roofB: 0.88, rear: 0.978, sideEnd: 0.88, pillars: [[0.525, 0.548], [0.735, 0.752]], bw: [0.88, 0.86], tw: [0.755, 0.735, 0.68], roof: [[0.285, 0.95], [0.425, 0.99], [0.62, 1.0], [0.88, 0.968], [0.978, 0.85]], rwPow: 0.85 },
  }),
  crossover: () => makeCar('crossover', {
    L: 4.3, W: 1.83, H: 1.58, r: 0.345, wb: 2.62, ohF: 0.84, clear: 0.18, skirt: 0.17, ww: 0.225, wide: 0.48, tailW: 0.95, mass: 1450, head: 'split', tail: 'bar', rails: 1, wiper: 1, rim: 2, doors: [0.7, 1.66, 2.42], grilleH: 0.09, grilleW: 0.8, grilleY: -0.1, roofC: T_BLACK, headDrop: 0.03,
    top: [[0, 0.45], [0.02, 0.53], [0.06, 0.585], [0.15, 0.632], [0.28, 0.66], [0.6, 0.682], [0.92, 0.7], [0.98, 0.685], [1, 0.61]],
    gh: { ws: 0.27, roofA: 0.42, roofB: 0.84, rear: 0.968, sideEnd: 0.85, pillars: [[0.545, 0.568]], bw: [0.88, 0.86], tw: [0.745, 0.725, 0.67], roof: [[0.27, 0.95], [0.42, 0.99], [0.6, 1.0], [0.84, 0.968], [0.968, 0.83]], rwPow: 0.8 },
  }),
  coupe: () => makeCar('coupe', {
    L: 4.6, W: 1.87, H: 1.35, r: 0.345, wb: 2.7, ohF: 0.86, clear: 0.12, tailW: 0.94, mass: 1550, head: 'slim', tail: 'bar', hatch: false, rim: 2, doors: [0.72, 2.02], grilleH: 0.13, grilleW: 0.7, grilleY: -0.13, exh: [0.55, 0.68], ww: 0.245,
    top: [[0, 0.44], [0.02, 0.51], [0.06, 0.575], [0.16, 0.645], [0.32, 0.69], [0.6, 0.71], [0.82, 0.745], [0.95, 0.748], [0.985, 0.72], [1, 0.64]],
    gh: { ws: 0.315, roofA: 0.485, roofB: 0.62, rear: 0.875, sideEnd: 0.72, pillars: [], bw: [0.86, 0.8], tw: [0.69, 0.67, 0.6], roof: [[0.315, 0.95], [0.485, 0.992], [0.56, 1.0], [0.62, 0.985], [0.875, 0.86]], rwPow: 0.95 },
  }),
  estrom: () => makeCar('estrom', {
    L: 4.72, W: 1.85, H: 1.445, r: 0.34, wb: 2.88, ohF: 0.84, clear: 0.15, tailW: 0.94, mass: 1800, ev: 1, grille: 'closed', head: 'slim', tail: 'bar', hatch: false, sun: 1, rim: 2, doors: [0.7, 1.74, 2.64],
    top: [[0, 0.42], [0.02, 0.48], [0.06, 0.545], [0.15, 0.625], [0.26, 0.665], [0.55, 0.685], [0.82, 0.715], [0.95, 0.718], [0.985, 0.695], [1, 0.62]],
    gh: { ws: 0.245, roofA: 0.43, roofB: 0.62, rear: 0.86, sideEnd: 0.76, pillars: [[0.52, 0.538]], bw: [0.87, 0.82], tw: [0.715, 0.69, 0.62], roof: [[0.245, 0.95], [0.43, 0.99], [0.53, 1.0], [0.62, 0.985], [0.86, 0.88]], rwPow: 0.95 },
  }),
  van: () => makeCar('van', {
    L: 4.68, W: 1.87, H: 1.68, r: 0.33, wb: 2.84, ohF: 0.88, clear: 0.15, tailW: 0.96, mass: 1750, head: 'block', tail: 'vert', rails: 1, wiper: 1, rim: 1, doors: [0.66, 1.72, 2.68], grilleH: 0.1, grilleW: 0.8, grilleY: -0.09, headDrop: 0.04,
    top: [[0, 0.41], [0.02, 0.48], [0.06, 0.54], [0.14, 0.595], [0.22, 0.63], [0.6, 0.655], [0.93, 0.665], [0.98, 0.65], [1, 0.57]],
    gh: { ws: 0.2, roofA: 0.385, roofB: 0.92, rear: 0.988, sideEnd: 0.92, pillars: [[0.52, 0.543], [0.745, 0.765]], bw: [0.88, 0.87], tw: [0.755, 0.745, 0.71], roof: [[0.2, 0.95], [0.385, 0.99], [0.62, 1.0], [0.92, 0.975], [0.988, 0.87]], rwPow: 0.75 },
  }),
  kasten: () => makeCar('kasten', {
    L: 4.5, W: 1.86, H: 1.83, r: 0.325, wb: 2.76, ohF: 0.88, clear: 0.16, tailW: 0.97, mass: 1700, head: 'block', tail: 'vert', rub: 1, rim: 1, doors: [0.62, 1.56, 2.42], grilleH: 0.09, grilleW: 0.8, grilleY: -0.08, mirC: DRK, mirS: 1.2, fin: false, rearWin: T_PAINT, crease: false,
    top: [[0, 0.38], [0.02, 0.445], [0.06, 0.5], [0.15, 0.555], [0.22, 0.585], [0.6, 0.6], [0.94, 0.605], [1, 0.58]],
    gh: { ws: 0.21, roofA: 0.37, roofB: 0.955, rear: 0.996, sideEnd: 0.54, pillars: [], bw: [0.89, 0.9], tw: [0.78, 0.8, 0.79], roof: [[0.21, 0.94], [0.37, 0.99], [0.6, 1.0], [0.955, 0.985], [0.996, 0.95]], rwPow: 0.6 },
  }),
  transporter: () => makeCar('transporter', TRANSP),
  // Wohnmobil: Fahrerhaus eines Transporters, breiter Aufbau mit Alkoven
  wohnmobil: () => makeCar('wohnmobil', { ...TRANSP, L: 6.95, wb: 4.0, mass: 3400, rub: 0, doors: [0.42, 1.42], tailY: 0.42,
    top: [[0, 0.33], [0.02, 0.37], [0.045, 0.4], [0.1, 0.44], [0.13, 0.47], [0.5, 0.475], [1, 0.475]], gh: { ...TRANSP.gh, ws: 0.11, roofA: 0.215, sideEnd: 0.29 },
    extra: (E) => {
      const z0 = E.B.zAt(0.3), z1 = E.zR + 0.02, w = 2.28, zc = (z0 + z1) / 2, y0 = 0.78, y1 = 2.98, WB = [0.86, 0.86, 0.84];
      for (const q of [E.p, E.f, E.m]) { const box3 = (bw, bh, bl, r, x, y, z, c, t) => q.push(q === E.p ? RB(bw, bh, bl, r, x, y, z, c, t, 0.05) : B(bw, bh, bl, x, y, z, c, t)); box3(w, y1 - y0, z1 - z0, 0.12, 0, (y0 + y1) / 2, zc, WB, 5); box3(w, 0.62, 1.5, 0.3, 0, 2.62, z0 - 0.62, WB, 5); q.push(B(w - 0.1, 0.34, z1 - z0 - 0.4, 0, 0.62, zc + 0.1, DRK, 0)); for (const s of ['R', 'L']) { const u = (z) => s === 'R' ? -z : z; q.push(plane(s, w / 2 + 0.006, u(zc), 1.5, z1 - z0 - 0.3, 0.09, [0.1, 0.24, 0.45], 5)); q.push(plane(s, w / 2 + 0.007, u(zc - 0.9), 2.1, 0.95, 0.5, GLS, -1)); q.push(plane(s, w / 2 + 0.007, u(zc + 1.1), 2.1, 0.8, 0.5, GLS, -1)); } q.push(plane('B', z1 + 0.006, 0, 2.3, 1.1, 0.5, GLS, -1)); q.push(plane('R', w / 2 + 0.008, -(zc + 0.15), 1.62, 0.62, 1.75, [0.74, 0.74, 0.73], 5)); }
      for (const s of [1, -1]) { E.p.push(B(0.16, 0.36, 0.03, s * 0.98, 1.0, z1 + 0.012, RED, 5)); E.li.push(LB(0.13, 0.15, 0.03, s * 0.98, 1.08, z1 + 0.03, LC.tail, 1)); E.li.push(LB(0.13, 0.08, 0.03, s * 0.98, 0.93, z1 + 0.03, LC.ind, s > 0 ? 2 : 3)); }
      E.p.push(B(0.7, 0.1, 0.5, 0, y1 + 0.05, zc, WB, 5)); E.p.push(B(1.6, 0.05, 1.0, 0, y1 + 0.03, zc + 1.4, [0.02, 0.03, 0.07], -1));
    } }),
  // Rettungswagen: Kofferaufbau, rot-gelbe Streifen, Blaulicht
  rettung: () => makeCar('rettung', { ...TRANSP, L: 6.5, wb: 3.75, mass: 4600, rub: 0, doors: [0.42, 1.42],
    top: [[0, 0.33], [0.02, 0.37], [0.045, 0.4], [0.1, 0.44], [0.135, 0.47], [0.5, 0.475], [1, 0.475]], gh: { ...TRANSP.gh, ws: 0.12, roofA: 0.232, sideEnd: 0.315 },
    extra: (E) => {
      const z0 = E.B.zAt(0.34), z1 = E.zR + 0.02, w = 2.2, zc = (z0 + z1) / 2, y0 = 0.62, y1 = 2.86, WB = [0.86, 0.86, 0.85], R5 = [0.62, 0.03, 0.02], u = (s, z) => s === 'R' ? -z : z;
      for (const q of [E.p, E.f, E.m]) { q.push(q === E.p ? RB(w, y1 - y0, z1 - z0, 0.1, 0, (y0 + y1) / 2, zc, WB, 5) : B(w, y1 - y0, z1 - z0, 0, (y0 + y1) / 2, zc, WB, 5)); for (const s of ['R', 'L']) { q.push(plane(s, w / 2 + 0.006, u(s, zc), 1.35, z1 - z0, 0.3, R5, 5)); q.push(plane(s, w / 2 + 0.006, u(s, zc), 1.12, z1 - z0, 0.12, NEON, 5)); } q.push(plane('B', z1 + 0.006, 0, 1.35, w, 0.3, R5, 5)); q.push(plane('B', z1 + 0.007, 0, 2.2, 1.5, 0.6, GLS, -1)); }
      for (const s of ['R', 'L']) { E.p.push(text(s, w / 2 + 0.009, 'RETTUNGSDIENST', u(s, zc), 1.95, 0.26, 0.045, R5, 5)); E.p.push(plane(s, w / 2 + 0.006, u(s, zc + 0.4), 1.75, 0.012, 1.9, BLK, 0)); }
      E.p.push(text('F', E.zF - 0.01, '112', 0, 1.02, 0.1, 0.018, R5, 5)); SIREN(E, E.B.zAt(0.27), 1.4);
      for (const s of [1, -1]) { E.li.push(LB(0.2, 0.12, 0.14, s * 0.95, y1 + 0.02, z1 - 0.12, LC.blue, 7)); E.p.push(B(0.16, 0.36, 0.03, s * 0.96, 0.95, z1 + 0.012, RED, 5)); E.li.push(LB(0.13, 0.15, 0.03, s * 0.96, 1.02, z1 + 0.03, LC.tail, 1)); E.li.push(LB(0.13, 0.08, 0.03, s * 0.96, 0.87, z1 + 0.03, LC.ind, s > 0 ? 2 : 3)); }
    } }),
  pickup: () => makeCar('pickup', {
    L: 5.88, W: 2.03, H: 1.93, r: 0.41, wb: 3.68, ohF: 0.95, clear: 0.27, skirt: 0.16, ww: 0.275, wide: 0.56, tailW: 0.97, mass: 2400, us: 1, head: 'block', tail: 'vert', rim: 0, chrome: 1, doors: [0.76, 1.78, 2.6], grilleH: 0.34, grilleW: 1.02, grilleY: -0.17, headDrop: 0.05, tailY: 0.46, hatch: false, exh: [], fin: false, mirS: 1.25, crease: false, wiper: 0,
    top: [[0, 0.5], [0.015, 0.565], [0.04, 0.6], [0.14, 0.622], [0.26, 0.635], [0.6, 0.64], [0.985, 0.64], [1, 0.62]],
    gh: { ws: 0.25, roofA: 0.355, roofB: 0.575, rear: 0.632, sideEnd: 0.6, pillars: [[0.43, 0.448]], bw: [0.88, 0.88], tw: [0.77, 0.76, 0.74], roof: [[0.25, 0.95], [0.355, 0.99], [0.47, 1.0], [0.575, 0.985], [0.632, 0.94]], rwPow: 0.7 },
    extra: (E) => { const z0 = E.B.zAt(0.65), z1 = E.zR - 0.09; E.dec('top', [rrect(0, (z0 + z1) / 2, E.W - 0.34, z1 - z0, 0.04)], [0.02, 0.02, 0.022], 0, { mirror: false, maxLen: 0.3, off: 0.01 }); E.f.push(B(E.W - 0.34, 0.02, z1 - z0, 0, 0.64 * E.H + 0.012, (z0 + z1) / 2, BLK, 0)); E.m.push(plane('T', 0.64 * E.H, 0, -(z0 + z1) / 2, E.W - 0.34, z1 - z0, BLK, 0)); for (const q of [E.p, E.f]) { q.push(B(E.W * 0.86, 0.16, 0.12, 0, E.clear + 0.24, E.zF - 0.02, ALU, 3)); q.push(B(E.W * 0.86, 0.16, 0.12, 0, E.clear + 0.24, E.zR + 0.02, ALU, 3)); } },
  }),
  taxi: () => makeCar('taxi', { ...KOMBI, chrome: 1, extra: (E) => TAXI(E) }),
  taxiUS: () => makeCar('taxiUS', { ...LIMO, us: 1, extra: (E) => { TAXI(E, true); const q = []; for (let i = 0; i < 26; i++) q.push([[-1.3 + i * 0.1, i % 2 ? 0 : 0.05], [-1.2 + i * 0.1, i % 2 ? 0 : 0.05], [-1.2 + i * 0.1, i % 2 ? 0.05 : 0.1], [-1.3 + i * 0.1, i % 2 ? 0.05 : 0.1]].map(([a, b]) => [a + 0.05, b + 0.62])); E.dec('side', q, BLK, 0, { off: 0.009, maxLen: 0.12 }); } }),
  polizei: () => makeCar('polizei', { ...KOMBI, rails: 0, extra: (E) => { sideBand(E, 0.72, 0.2, BLUE); sideBand(E, 0.595, 0.05, NEON); E.sideText('POLIZEI', E.zFa + 1.45, 0.725, 0.13, 0.026, [0.88, 0.88, 0.88], 5); E.dec('top', [rrect(0, E.zF + 0.75, 1.0, 0.5, 0.06)], BLUE, 5, { mirror: false, maxLen: 0.12, off: 0.008 }); for (const s of [1, -1]) for (const q of [E.f, E.m]) q.push(plane(s > 0 ? 'R' : 'L', E.hw + 0.004, (s > 0 ? -1 : 1) * (E.zFa + E.zRa) / 2, 0.72, E.zRa - E.zFa - 0.85, 0.2, BLUE, 5)); SIREN(E, E.B.zAt(0.5)); } }),
  police: () => makeCar('police', { ...LIMO, us: 1, extra: (E) => { sideBand(E, 0.66, 0.5, [0.86, 0.86, 0.86], 5, E.zFa + 0.7, E.zFa + 2.4); SIREN(E, E.B.zAt(0.52)); } }),
};
export const CAR_NAMES = Object.keys(CARS);
const CACHE = {};
export const carType = (name) => CACHE[name] || (CACHE[name] = CARS[name]());

// ---------- Material
// Verkehrsfahrzeuge: Instanzfarbe nur auf Lack (tint 1) bzw. abgeleitete Farbe (tint 2); tint 4 = Zweitfarbe der Lackierung (Uniform je
// Material, z. B. Busdach), tint 5 = Lack in fester Farbe; Glas spiegelt, Metall glänzt, Kunststoff und Reifen matt. Unten etwas dunkler
// (Bodenschatten, Straßenschmutz). lights: Leuchten in derselben Geometrie, Funktion je Eckpunkt (kind, siehe parts.js), Schaltzustand je
// Instanz (aL): x Frontlicht (+2: Blaulicht blitzt gerade), y Rücklicht (1 = Bremse), z Blinker rechts, w Blinker links.
export function trafficMaterial(accent = '#ffffff', lights = false) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 });
  const acc = new THREE.Color(accent);
  mat.userData.accent = acc;
  if (lights) mat.defines = { ...mat.defines, VLIGHTS: '' };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uAccent = { value: acc }; sh.uniforms.uGlowBoost = GLOW;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float tint;
        varying float vTint;
        varying float vLow;
        uniform vec3 uAccent;
        #ifdef VLIGHTS
          attribute float kind;
          attribute vec4 aL;
          varying vec2 vLamp;
        #endif`)
      .replace('#include <color_vertex>', `
        vColor = vec4(1.0);
        #ifdef USE_COLOR
          vColor.rgb *= color;
        #endif
        vTint = tint;
        vLow = smoothstep(0.02, 0.85, position.y);
        #ifdef USE_INSTANCING_COLOR
        {
          vec3 ic = instanceColor.rgb;
          float h = fract(sin(dot(ic, vec3(12.9898, 78.233, 37.719)) * 91.7) * 43758.5453);
          vec3 tc = h < 0.38 ? vec3(0.8, 0.81, 0.82) : h < 0.5 ? vec3(0.42, 0.44, 0.47) : h < 0.6 ? vec3(0.05, 0.12, 0.36) : h < 0.68 ? vec3(0.42, 0.03, 0.025)
                  : h < 0.76 ? vec3(0.04) : h < 0.84 ? vec3(0.6, 0.48, 0.2) : h < 0.92 ? vec3(0.06, 0.22, 0.08) : vec3(0.75, 0.62, 0.05);
          vColor.rgb *= (tint > 0.5 && tint < 1.5) ? ic : (tint > 1.5 && tint < 2.5) ? tc : vec3(1.0);
        }
        #endif
        if (tint > 3.5 && tint < 4.5) vColor.rgb *= uAccent;
        #ifdef VLIGHTS
          vLamp = vec2(kind, 0.0);
          if (kind > -0.5) {
            float fl = mod(aL.x, 2.0);
            vLamp.y = kind < 0.5 ? fl : kind < 1.5 ? aL.y : kind < 2.5 ? aL.z : kind < 3.5 ? aL.w : kind < 4.5 ? 1.0 : kind < 5.5 ? step(0.9, aL.y) : kind < 6.5 ? step(0.9, fl) * 0.8 : step(1.9, aL.x);
          }
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vTint;
        varying float vLow;
        #ifdef VLIGHTS
          varying vec2 vLamp;
          uniform float uGlowBoost;
        #endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        #ifdef VLIGHTS
          vec3 lampCol = diffuseColor.rgb;
          if (vLamp.x > -0.5) diffuseColor.rgb = lampCol * 0.3 + 0.02; else
        #endif
        diffuseColor.rgb *= vTint < -0.5 ? 1.0 : 0.62 + 0.38 * vLow;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = vTint < -0.5 ? 0.06 : vTint > 3.5 ? 0.3 : vTint > 2.5 ? 0.3 : vTint > 1.5 ? 0.7 : vTint > 0.5 ? 0.27 : 0.72;
        if (vTint > 0.5) roughnessFactor = min(1.0, roughnessFactor + 0.25 * (1.0 - vLow));`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = vTint < -0.5 ? 0.0 : vTint > 3.5 ? 0.12 : vTint > 2.5 ? 0.85 : vTint > 1.5 ? 0.0 : vTint > 0.5 ? 0.22 : 0.04;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        #ifdef VLIGHTS
          if (vLamp.x > -0.5) { roughnessFactor = 0.25; totalEmissiveRadiance += lampCol * vLamp.y * mix(1.0, uGlowBoost, min(1.0, vLamp.y)); }
        #endif`);
  };
  return mat;
}
