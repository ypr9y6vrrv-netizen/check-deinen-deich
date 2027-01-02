// Lkw als Instanz-Modelle: Sattelzugmaschinen mit getrennten Aufliegern (Knick an der Sattelplatte), Verteiler-, Müll-, Kipper-,
// Beton- und Feuerwehrfahrzeuge. Maße gerundet nach üblichen Bauformen, Aufschriften frei erfunden.
// Bezugspunkt je Teil: Hinterachse (z = 0), Bug bei negativem z. Teile wie in street.js beschrieben.
import * as THREE from 'three';
import { mergeTinted } from './body.js';
import { Projector, rrect, ell, stroke, loft, extrudeSide } from './decal.js';
import { W1, BLK, DRK, GLS, ALU, STEEL, RED, tp, B, RB, CX, CY, CZ, Q4, wheel, fender, plate, shell, lightGeo, LB, LC, text, textWidth, plane, quads } from './parts.js';
import { sattel } from './sattel.js';
import { offenParts } from './ladung.js';

let BARE = false;   // Bauteile für die fahrbaren Lkw: ohne Räder (die drehen sich dort einzeln), feiner gerundet
const GREY = [0.16, 0.165, 0.175], TAPE = [0.8, 0.8, 0.76], u_ = (s, z) => s === 'R' ? -z : z, SD = ['R', 'L'];
const dec = (p, P, view, sh, c, t = 0, o = {}) => { const g = P.decal(view, sh, { off: 0.01, maxLen: 0.3, fit: 0.17, mirror: view === 'side', ...o }); if (g.attributes.position.count) p.push(tp(g, c, t)); };

// ---------- Frontlenker-Fahrerhaus (nah d = 0, mittel d = 1). o: { zF, len, top, fair (Dachspoiler), zA (Vorderachse), low (Niederflur), hood }
function cab(p, li, o, d) {
  const { zF, len, top, zA, W = 2.5 } = o, hw = W / 2, n = d ? 2 : BARE ? 9 : 5, yb = o.floor ?? 1.12, zB = zF + len, R = 0.5, wT = yb + (o.low ? 0.62 : 0.82), wO = Math.min(top - 0.5, wT + (o.low ? 1.12 : 0.98)), F = o.fair;
  const sec = [{ y: yb, f: zF + 0.01, b: zB, w: hw, r: 0.3 }, { y: wT - 0.08, f: zF + 0.03, b: zB, w: hw, r: 0.32 }, { y: wT, f: zF + 0.05, b: zB, w: hw - 0.005, r: 0.34 }, { y: wO, f: zF + 0.2, b: zB, w: hw - 0.03, r: 0.36 }];
  if (F) sec.push({ y: wO + 0.12, f: zF + 0.27, b: zB, w: hw - 0.035, r: 0.38 }, { y: top - 0.32, f: zF + 0.55, b: zB, w: hw - 0.06, r: 0.42 }, { y: top - 0.06, f: zF + 0.95, b: zB, w: hw - 0.12, r: 0.45 }, { y: top, f: zF + 1.25, b: zB - 0.05, w: hw - 0.22, r: 0.4 });
  else sec.push({ y: top - 0.16, f: zF + 0.3, b: zB, w: hw - 0.05, r: 0.36 }, { y: top - 0.03, f: zF + 0.42, b: zB - 0.03, w: hw - 0.12, r: 0.34 }, { y: top, f: zF + 0.6, b: zB - 0.12, w: hw - 0.28, r: 0.3 });
  const up = shell(sec, n), lo = shell([{ y: 0.32, f: zF + 0.1, b: zA - R - 0.12, w: hw - 0.06, r: 0.3 }, { y: 0.46, f: zF, b: zA - R - 0.14, w: hw, r: 0.32 }, { y: yb + 0.002, f: zF + 0.008, b: zA - R - 0.1, w: hw, r: 0.3 }], n, true);
  p.push(tp(up, W1, 1), tp(lo, W1, 1)); const P = new Projector([up, lo]), LINE = [0.02, 0.02, 0.022];
  // Radlauf, Trittstufen hinter dem Rad, Unterboden
  for (const s of [1, -1]) { p.push(fender(R + 0.1, 0.42, s * (hw - 0.21), R, zA, DRK, 0, d ? 5 : BARE ? 18 : 9, 0.02, Math.PI - 0.02)); if (zB - (zA + R + 0.14) > 0.12) p.push(B(0.34, yb - 0.42, zB - (zA + R + 0.14), s * (hw - 0.19), (yb + 0.42) / 2, (zB + zA + R + 0.14) / 2, DRK, 0)); }
  p.push(B(W - 0.9, 0.5, len - 0.2, 0, yb - 0.24, zF + len / 2 + 0.05, BLK, 0));
  // Frontscheibe, Blende, Grill, Stoßfänger
  dec(p, P, 'front', [rrect(0, (wT + wO) / 2 + 0.02, W - 0.3, wO - wT - 0.06, 0.08, 2)], GLS, -1, { maxLen: d ? 0.6 : 0.25, fit: d ? 0.3 : 0.13 });
  dec(p, P, 'front', [rrect(0, (yb + wT) / 2 - 0.04, W * 0.8, wT - yb - 0.26, 0.05, 2)], [0.02, 0.02, 0.022], 0, { maxLen: 0.9 });
  dec(p, P, 'front', [rrect(0, 0.68, W * 0.56, 0.34, 0.04, 2)], [0.02, 0.02, 0.022], 0, { maxLen: 0.9 });
  dec(p, P, 'front', [[[0.72, 0.56], [1.06, 0.58], [1.2, 0.68], [1.2, 0.9], [1.02, 0.88], [0.74, 0.8]]], [0.05, 0.055, 0.06], -1, { mirror: true });
  for (const s of [1, -1]) { p.push(B(0.05, 0.05, 0.3, s * (hw + 0.06), wO - 0.12, zF + 0.34, BLK, 0)); p.push(d ? B(0.12, 0.72, 0.26, s * (hw + 0.16), wO - 0.5, zF + 0.3, BLK, 0) : RB(0.13, 0.74, 0.27, 0.05, s * (hw + 0.16), wO - 0.5, zF + 0.3, BLK, 0, 0.04, 2)); if (!d) p.push(plane('B', zF + 0.44, s * (hw + 0.16), wO - 0.5, 0.1, 0.64, [0.25, 0.27, 0.3], -1)); }
  // Seitenscheibe, Tür
  const zD0 = zF + 0.42, zD1 = zF + Math.min(len - 0.12, 1.42);
  dec(p, P, 'side', [[[zD0, wT + 0.02], [zD0 + 0.16, wO - 0.1], [zD1 - 0.06, wO - 0.1], [zD1 - 0.02, wT - 0.02]]], GLS, -1, { maxLen: 0.9 });
  if (!d) {
    dec(p, P, 'side', stroke([[zD0 - 0.08, yb + 0.05], [zD0 - 0.08, wT], [zD0 + 0.12, wO], [zD1 + 0.02, wO], [zD1 + 0.02, yb + 0.05]], 0.014), LINE, 0, { maxLen: 0.8 });
    dec(p, P, 'side', [rrect(zD1 - 0.16, wT - 0.14, 0.2, 0.07, 0.02, 1)], BLK, 0, { off: 0.014 });
    for (let i = 1; i < 6; i++) dec(p, P, 'front', [rrect(0, yb + 0.06 + i * (wT - yb - 0.3) / 6, W * 0.76, 0.014, 0, 1)], GREY, 0, { off: 0.012, maxLen: 0.9 });
    dec(p, P, 'front', [ell(0, wT - 0.16, 0.13, 0.13, 14)], ALU, 3, { off: 0.016 });
    for (const x of [-0.75, 0, 0.62]) dec(p, P, 'front', stroke([[x - 0.32, wT + 0.05], [x + 0.32, wT + 0.12]], 0.022), BLK, 0, { off: 0.02 });
    dec(p, P, 'front', stroke([[-hw + 0.05, yb + 0.01], [hw - 0.05, yb + 0.01]], 0.014), LINE, 0, { maxLen: 0.8 });
    plate(p, 0, 0.5, zF - 0.012, -1, true); for (const s of [1, -1]) for (const y of [0.5, 0.78]) p.push(B(0.05, 0.03, 0.4, s * (hw - 0.02), y + 0.04, zA + R + 0.36, GREY, 0));
  }
  if (F) { p.push(B(W - 0.3, 0.16, 0.24, 0, wO + 0.06, zF + 0.14, d ? DRK : [0.03, 0.03, 0.034], d ? 0 : -1)); for (const s of [1, -1]) p.push(tp(extrudeSide([[zB - 0.02, yb + 0.25], [zB + (o.fins ?? 0.55), yb + 0.25], [zB + (o.fins ?? 0.55), top - 0.5], [zB - 0.02, top - 0.12]], 0.05).translate(s * (hw - 0.1), 0, 0), W1, 1)); }
  // Leuchten
  const q = (sh, c, k, off = 0.02) => { const g = P.decal('front', sh, { off, maxLen: 0.3, fit: 0.15, mirror: true }); if (g.attributes.position.count) li.push({ g, c, kind: k }); };
  q(stroke([[0.76, 0.6], [1.05, 0.62], [1.17, 0.7], [1.18, 0.86]], 0.026), LC.head, 0); q([rrect(0.9, 0.73, 0.22, 0.1, 0.03, 1)], LC.head, 0); q([rrect(1.1, 0.78, 0.09, 0.1, 0.02, 1)], LC.ind, (x) => x > 0 ? 2 : 3, 0.026);
  if (F) for (const x of [-0.95, -0.35, 0.35, 0.95]) li.push(LB(0.1, 0.03, 0.03, x, top - 0.28, zF + 0.52, LC.mark, 6));
  return { P, wT, wO, zB };
}
const FENDER_REAR = (p, z, d, r = 0.5) => { for (const s of [1, -1]) p.push(fender(r + 0.1, 0.62, s * 0.94, r, z, BLK, 0, d ? 4 : BARE ? 16 : 8, 0.25, Math.PI - 0.25)); };
const axle = (p, z, w, d, o = {}) => { if (!BARE) for (const s of [1, -1]) p.push(...wheel(0.5, w, s * (1.24 - w / 2), 0.5, z, s, d, { truck: true, ...o })); if (!d) p.push(CX(0.09, 1.5, 0, 0.5, z, BLK, 0, 6)); };
const rearLights = (p, li, z, y = 0.95, W = 2.5) => { p.push(B(W - 0.1, 0.16, 0.08, 0, y - 0.2, z - 0.02, GREY, 0)); for (const s of [1, -1]) { p.push(B(0.42, 0.16, 0.05, s * (W / 2 - 0.27), y, z + 0.01, RED, 5)); li.push(LB(0.2, 0.11, 0.02, s * (W / 2 - 0.18), y, z + 0.04, LC.tail, 1), LB(0.1, 0.11, 0.02, s * (W / 2 - 0.36), y, z + 0.04, LC.ind, s > 0 ? 2 : 3)); } plate(p, 0, y - 0.02, z + 0.03, 1); };
let GREIF = null, MARKE = null;   // für fahrbare Lkw: nur die Bauteile eines Aufliegers holen, mit eigener Aufschrift [Name, Zeile, Farbe]
const groß = (str, h, max) => Math.min(h, max / Math.max(0.1, textWidth(str, 1)));   // Schrifthöhe, damit der Name auf die Wand passt
const part = (f, W, H, o) => { if (GREIF) return GREIF(f); const p = [[], []], li = []; f(p[0], li, 0); f(p[1], [], 1); return { geo: mergeTinted(p[0]), geoFar: mergeTinted(p[1]), geoMini: mergeTinted(o.mini), lights: lightGeo(li), W, H, ...o, mini: undefined }; };
const miniWheels = (zs, hw = 1.25, r = 0.5) => zs.flatMap(z => [1, -1].map(s => tp(new THREE.CircleGeometry(r, 8).rotateY(s * Math.PI / 2).translate(s * (hw + 0.012), r, z), [0.03, 0.03, 0.031], 0)));
const miniCab = (zF, len, top, yb = 0.45) => [B(2.5, top - yb, len, 0, (top + yb) / 2, zF + len / 2, W1, 1), plane('F', zF - 0.012, 0, 2.42, 2.2, 0.9, GLS, -1), plane('F', zF - 0.012, 0, 1.3, 1.9, 0.62, BLK, 0), ...SD.map(s => plane(s, 1.262, u_(s, zF + 0.9), 2.42, 0.9, 0.8, GLS, -1)), ...[1, -1].map(s => plane('F', zF - 0.014, s * 0.98, 0.74, 0.34, 0.2, [0.4, 0.42, 0.45], 3))];

// ---------- Sattelzugmaschine 4×2 (Radstand 3,7 m, Sattelkupplung 0,6 m vor der Antriebsachse)
const euParts = (p, li, d) => {
  const zF = -5.1, C = cab(p, li, { zF, len: 2.28, top: 3.82, fair: 1, zA: -3.7, fins: 0.6 }, d);
  p.push(B(0.9, 0.28, 3.9, 0, 0.92, -0.98, BLK, 0)); p.push(RB(0.96, 0.1, 0.95, 0.3, 0, 1.12, -0.55, [0.04, 0.04, 0.042], 3, 0.02, 2));
  for (const s of [1, -1]) { p.push(d ? B(0.1, 0.72, 2.0, s * 1.19, 0.74, -1.85, W1, 1) : RB(0.12, 0.74, 2.0, 0.05, s * 1.19, 0.74, -1.85, W1, 1, 0.03, 2)); if (!d) { p.push(B(0.6, 0.55, 1.5, s * 0.85, 0.72, -1.9, [0.3, 0.3, 0.31], 3)); p.push(B(0.03, 0.03, 1.9, s * 1.255, 0.95, -1.85, GREY, 0)); } }
  p.push(B(0.7, 1.5, 0.25, 0, 1.95, C.zB + 0.14, DRK, 0)); axle(p, -3.7, 0.32, d); axle(p, 0, 0.58, d, { dual: true }); FENDER_REAR(p, 0, d); rearLights(p, li, 0.92, 0.82, 2.3);
};
const tractorEU = () => part(euParts, 2.5, 3.82, { z0: -5.1, z1: 0.95, zA: -3.7, zB: 0, zH: -0.6, mini: [...miniCab(-5.1, 2.3, 3.78), B(2.3, 0.6, 3.6, 0, 0.75, -1.0, BLK, 0), ...miniWheels([-3.7, 0])], wheels: [[1.08, -3.7, 0.32], [-1.08, -3.7, 0.32], [0.95, 0, 0.58], [-0.95, 0, 0.58]] });

// Haubenzugmaschine (USA) mit Schlafkabine, zwei Antriebsachsen
const usParts = (p, li, d, o = {}) => {
  const zA = o.zA ?? -6.0, zF = zA - 1.0, sl = o.sleeper ?? 5.2, n = d ? 10 : BARE ? 36 : 20, m = d ? 2 : BARE ? 7 : 4;
  // Haube
  const hood = loft([{ z: zF + 0.08, y: 1.32, w: 0.72, h: 0.52, p: 5 }, { z: zF + 0.35, y: 1.36, w: 0.82, h: 0.62, p: 5 }, { z: zF + 1.3, y: 1.46, w: 0.98, h: 0.74, p: 5 }, { z: zF + 2.2, y: 1.52, w: 1.1, h: 0.82, p: 5 }], n); p.push(tp(hood, W1, 1));
  for (const s of [1, -1]) { p.push(fender(0.62, 0.46, s * 1.0, 0.52, zA, W1, 1, d ? 6 : BARE ? 22 : 10, 0.0, Math.PI - 0.15, 0.06)); p.push(B(0.44, 0.34, 0.5, s * 1.0, 0.86, zF + 0.42, W1, 1)); }
  const cabG = shell([{ y: 0.95, f: zF + 2.1, b: zF + 3.4, w: 1.2, r: 0.12 }, { y: 2.0, f: zF + 2.1, b: zF + 3.4, w: 1.2, r: 0.14 }, { y: 2.78, f: zF + 2.42, b: zF + 3.4, w: 1.14, r: 0.2 }, { y: 2.95, f: zF + 2.62, b: zF + 3.4, w: 1.08, r: 0.24 }], m); p.push(tp(cabG, W1, 1));
  p.push(tp(shell([{ y: 0.95, f: zF + 3.38, b: zF + sl, w: 1.24, r: 0.06 }, { y: 2.9, f: zF + 3.38, b: zF + sl, w: 1.24, r: 0.1 }, { y: 3.6, f: zF + 3.38 + (sl - 3.38) * 0.18, b: zF + sl, w: 1.2, r: 0.3 }, { y: 3.95, f: zF + 3.38 + (sl - 3.38) * 0.56, b: zF + sl, w: 1.1, r: 0.4 }], m), W1, 1));
  const P = new Projector([cabG]); dec(p, P, 'front', [rrect(0, 2.38, 2.1, 0.66, 0.06, 1)], GLS, -1, { maxLen: 0.8 }); dec(p, P, 'side', [[[zF + 2.36, 2.04], [zF + 2.56, 2.7], [zF + 3.24, 2.7], [zF + 3.24, 2.0]]], GLS, -1, { maxLen: 0.8 });
  for (const s of SD) p.push(plane(s, 1.245, u_(s, zF + (3.38 + sl) / 2), 2.35, 0.55, 0.5, GLS, -1));
  p.push(plane('F', zF + 0.066, 0, 1.36, 1.18, 0.86, [0.05, 0.05, 0.055], 0)); if (!d) for (let i = 0; i < 9; i++) p.push(B(0.02, 0.84, 0.03, -0.52 + i * 0.13, 1.36, zF + 0.055, ALU, 3)); p.push(B(1.26, 0.06, 0.05, 0, 1.82, zF + 0.07, ALU, 3)); p.push(d ? B(2.4, 0.34, 0.2, 0, 0.6, zF, ALU, 3) : RB(2.42, 0.36, 0.24, 0.1, 0, 0.6, zF, ALU, 3, 0.05, 2));
  for (const s of [1, -1]) {
    p.push(CZ(0.32, 1.5, s * 0.98, 0.72, zF + 3.4, ALU, 3, d ? 8 : 14)); p.push(CY(0.09, 2.6, s * 1.1, 2.5, zF + sl + 0.16, ALU, 3, d ? 8 : 14)); p.push(B(0.34, 0.1, 0.9, s * 1.0, 0.62, zF + 2.55, ALU, 3)); p.push(B(0.12, 0.42, 0.2, s * 1.42, 2.35, zF + 2.2, ALU, 3)); p.push(B(0.3, 0.03, 0.03, s * 1.3, 2.5, zF + 2.25, ALU, 3));
    p.push(B(0.36, 0.2, 0.1, s * 0.98, 1.1, zF + 0.18, [0.4, 0.42, 0.45], 3)); li.push(LB(0.28, 0.14, 0.03, s * 0.98, 1.1, zF + 0.12, LC.head, 0), LB(0.1, 0.1, 0.03, s * 1.2, 1.02, zF + 0.22, LC.ind, s > 0 ? 2 : 3)); for (const x of [0.3, 0.8]) li.push(LB(0.1, 0.05, 0.05, s * x, 2.98, zF + 2.66, LC.mark, 6));
  }
  li.push(LB(0.1, 0.05, 0.05, 0, 2.98, zF + 2.64, LC.mark, 6)); p.push(B(0.86, 0.28, 1.3 - zF - 1.9, 0, 0.92, (1.3 + zF + 1.9) / 2, BLK, 0)); p.push(RB(0.96, 0.1, 0.95, 0.3, 0, 1.14, 0, [0.04, 0.04, 0.042], 3, 0.02, 2)); axle(p, zA, 0.3, d, { rim: ALU });
  for (const z of [-0.66, 0.66]) { axle(p, z, 0.58, d, { dual: true }); } for (const s of [1, -1]) p.push(B(0.6, 0.6, 0.03, s * 0.94, 0.55, 1.36, BLK, 0)); rearLights(p, li, 1.3, 0.92, 2.2);
  if (o.bull) {   // Australien: Rammbügel, Zusatzscheinwerfer, Luftfilter, Schild
    const z = zF - 0.34; p.push(RB(2.44, 0.42, 0.1, 0.05, 0, 0.62, z, ALU, 3, 0.04, 3)); for (const y of [1.02, 1.36, 1.72]) p.push(CX(0.042, 2.36, 0, y, z, ALU, 3, 14)); for (const x of [-1.12, -0.42, 0.42, 1.12]) p.push(B(0.05, 1.18, 0.09, x, 1.14, z, ALU, 3)); for (const s of [1, -1]) { p.push(B(0.07, 0.12, 0.34, s * 0.42, 0.74, z + 0.18, ALU, 3)); }
    for (const s of [1, -1]) { p.push(CZ(0.12, 0.1, s * 0.76, 1.88, z, BLK, 0, 20)); li.push(LB(0.15, 0.15, 0.02, s * 0.76, 1.88, z - 0.05, LC.white, 0)); p.push(CY(0.19, 0.85, s * 1.16, 1.98, zF + 2.0, ALU, 3, 22)); p.push(CY(0.2, 0.05, s * 1.16, 2.42, zF + 2.0, STEEL, 3, 22)); }
    p.push(plane('F', z - 0.052, 0, 0.62, 1.16, 0.26, [0.8, 0.56, 0.02], 5)); p.push(text('F', z - 0.056, 'ROAD TRAIN', 0, 0.62, 0.15, 0.026, BLK, 0));
  }
};
const tractorUS = () => part(usParts, 2.5, 3.95, { z0: -7.0, z1: 1.35, zA: -6.0, zB: 0, zH: 0, mini: [B(1.9, 1.3, 2.2, 0, 1.35, -5.9, W1, 1), B(2.45, 2.0, 1.3, 0, 1.95, -4.25, W1, 1), B(2.48, 2.95, 1.85, 0, 2.45, -2.75, W1, 1), plane('F', -4.92, 0, 2.4, 2.1, 0.7, GLS, -1), plane('F', -7.02, 0, 1.35, 1.2, 0.9, BLK, 0), B(2.3, 0.4, 4, 0, 0.8, -0.8, BLK, 0), ...miniWheels([-6, -0.66, 0.66])], wheels: [[1.08, -6, 0.3], [-1.08, -6, 0.3], [0.95, 0, 0.58], [-0.95, 0, 0.58]] });

// ---------- Auflieger: Achsaggregat bei z = 0 (Mitte), Königszapfen bei −7,7 m
const running = (p, li, d, o) => {
  const { zf, zr, floor = 1.2, axles = [-1.31, 0, 1.31], W = 2.55, zK = -7.7, dual = false } = o, hw = W / 2;
  for (const s of [1, -1]) {
    p.push(B(0.14, 0.3, zr - zf - 0.4, s * 0.55, floor - 0.2, (zf + zr) / 2, BLK, 0)); const ys = BARE ? 0.52 : 0.14; p.push(B(0.12, floor - ys - 0.11, 0.12, s * 0.85, (floor + ys) / 2, zK + 2.45, GREY, 0)); p.push(B(0.3, 0.05, 0.3, s * 0.85, ys, zK + 2.45, GREY, 0));
    if (o.guard !== false) { for (const y of [0.56, 0.86]) p.push(B(0.04, 0.12, axles[0] - 0.75 - (zK + 2.9), s * (hw - 0.04), y, (axles[0] - 0.75 + zK + 2.9) / 2, ALU, 3)); }
    if (!d) p.push(B(0.42, 0.42, 1.1, s * 0.95, 0.72, zK + 4.0, GREY, 0));
  }
  for (const z of axles) axle(p, z, dual ? 0.58 : 0.385, d, dual ? { dual: true } : {}); if (!d) for (const s of [1, -1]) p.push(B(0.5, 0.45, 0.02, s * 0.98, 0.5, axles[axles.length - 1] + 0.72, BLK, 0));
  // Heckleuchten, Unterfahrschutz, Umrissleuchten
  p.push(B(W - 0.06, 0.13, 0.1, 0, 0.5, zr - 0.1, GREY, 0)); for (const s of [1, -1]) p.push(B(0.07, floor - 0.6, 0.12, s * 0.62, (floor + 0.4) / 2, zr - 0.17, GREY, 0)); p.push(B(W - 0.02, 0.2, 0.08, 0, floor - 0.12, zr - 0.02, GREY, 0));
  for (const s of [1, -1]) { p.push(B(0.52, 0.16, 0.04, s * (hw - 0.3), floor - 0.12, zr + 0.025, RED, 5)); li.push(LB(0.2, 0.11, 0.02, s * (hw - 0.17), floor - 0.12, zr + 0.052, LC.tail, 1), LB(0.12, 0.11, 0.02, s * (hw - 0.36), floor - 0.12, zr + 0.052, LC.ind, s > 0 ? 2 : 3)); for (let z = zf + 1.5; z < zr - 0.5; z += 2.6) li.push(LB(0.03, 0.05, 0.1, s * (hw + 0.005), floor - 0.09, z, LC.mark, 6)); if (o.top) li.push(LB(0.1, 0.05, 0.03, s * (hw - 0.1), o.top - 0.05, zr + 0.02, LC.tail, 6)); }
  plate(p, 0, floor - 0.12, zr + 0.03, 1);
};
// Türen am Heck: Fuge, Scharniere, vier Drehstangen
const doors = (p, z, y0, y1, W, c, t) => { p.push(plane('B', z + 0.004, 0, (y0 + y1) / 2, W - 0.12, y1 - y0 - 0.12, c, t)); p.push(plane('B', z + 0.008, 0, (y0 + y1) / 2, 0.025, y1 - y0 - 0.12, BLK, 0)); for (const x of [-0.8, -0.32, 0.32, 0.8]) p.push(B(0.035, y1 - y0 - 0.2, 0.035, x, (y0 + y1) / 2, z + 0.025, ALU, 3)); for (const s of [1, -1]) for (let i = 0; i < 4; i++) p.push(B(0.16, 0.06, 0.03, s * (W / 2 - 0.09), y0 + 0.35 + i * (y1 - y0 - 0.7) / 3, z + 0.012, GREY, 3)); };
const tape = (p, zf, zr, y0, y1, hw) => { for (const s of SD) { const q = (z, y, w, h) => p.push(plane(s, hw + 0.006, u_(s, z), y, w, h, TAPE, 0)); q((zf + zr) / 2, y0 + 0.04, zr - zf - 0.1, 0.05); for (const z of [zf + 0.09, zr - 0.09]) q(z, y1 - 0.12, 0.05, 0.3); } for (const s of [1, -1]) { p.push(plane('B', zr + 0.011, s * (hw - 0.05), (y0 + y1) / 2, 0.05, y1 - y0 - 0.1, [0.6, 0.04, 0.03], 0)); } p.push(plane('B', zr + 0.011, 0, y1 - 0.06, hw * 2 - 0.1, 0.05, [0.6, 0.04, 0.03], 0)); };
const TZ = { zf: -9.3, zr: 4.3 }, tMini = (c, t, y0 = 1.12, y1 = 4.0, zf = TZ.zf, zr = TZ.zr, ax = [-1.31, 0, 1.31]) => [B(2.55, y1 - y0, zr - zf, 0, (y0 + y1) / 2, (zf + zr) / 2, c, t), B(2.3, 0.5, zr - zf - 3.5, 0, 0.85, (zf + zr) / 2 + 1, BLK, 0), plane('B', zr + 0.01, 0, 1.0, 2.4, 0.14, RED, 5), ...miniWheels(ax, 1.27)];
const tBase = (o) => ({ z0: TZ.zf, z1: TZ.zr, zA: -7.7, zB: 0, wheels: [], ...o });
const curtainParts = (name) => (p, li, d) => {
  const { zf, zr } = TZ, hw = 1.275, y0 = 1.2, y1 = 4.0, zc = (zf + zr) / 2, L = zr - zf; running(p, li, d, { ...TZ, top: y1 });
  p.push(B(2.53, y1 - y0 - 0.2, L - 0.1, 0, (y0 + y1) / 2, zc, W1, 1)); p.push(B(2.55, 0.12, L, 0, y1 - 0.06, zc, [0.5, 0.51, 0.53], 3)); p.push(B(2.55, 0.16, L, 0, y0 + 0.06, zc, [0.1, 0.1, 0.11], 0)); p.push(plane('T', y1 + 0.003, 0, -zc, 2.5, L - 0.1, [0.62, 0.62, 0.6], 0));
  for (const s of [1, -1]) for (const z of [zf + 0.05, zr - 0.05]) p.push(B(0.12, y1 - y0, 0.12, s * (hw - 0.055), (y0 + y1) / 2, z, [0.5, 0.51, 0.53], 3)); p.push(plane('F', zf - 0.004, 0, (y0 + y1) / 2, 2.4, y1 - y0 - 0.3, [0.5, 0.5, 0.5], 0));
  doors(p, zr, y0, y1, 2.55, [0.55, 0.56, 0.57], 3); tape(p, zf, zr, y0, y1, hw);
  if (!d) for (const s of SD) { const q = []; for (let i = 0; i < 21; i++) { const u = u_(s, zf + 0.45 + i * (L - 0.9) / 20); q.push([[u - 0.02, y0 + 0.02], [u + 0.02, y0 + 0.02], [u + 0.02, y0 + 0.5], [u - 0.02, y0 + 0.5]]); } p.push(quads(s, hw - 0.004, q, [0.3, 0.3, 0.31], 0)); }
  if (name) for (const s of SD) { const h = groß(name[0], 1.0, 11.2); p.push(text(s, hw + 0.001, name[0], u_(s, zc), 2.86, h, h * 0.17, name[2], 5)); if (!d) p.push(text(s, hw + 0.001, name[1], u_(s, zc), 1.98, 0.3, 0.05, name[2], 5)); }
};
const curtain = (name) => () => part(curtainParts(name), 2.55, 4.0, tBase({ mini: tMini(W1, 1) }));
const TRAILERS = {
  plane: curtain(null), nordlog: curtain(['NORDLOG', 'SPEDITION - LAGER - LOGISTIK', [0.82, 0.82, 0.8]]), hansa: curtain(['HANSA TRANS', 'EUROPAWEIT UNTERWEGS', [0.05, 0.07, 0.16]]), alpen: curtain(['ALPENFRACHT', 'MIT ABSTAND DIE BESTEN', [0.82, 0.82, 0.8]]),
  kuehl: () => part((p, li, d) => {
    const { zf, zr } = TZ, hw = 1.3, y0 = 1.18, y1 = 4.0, zc = (zf + zr) / 2, L = zr - zf; running(p, li, d, { ...TZ, W: 2.6, top: y1 });
    p.push(B(2.6, y1 - y0, L, 0, (y0 + y1) / 2, zc, W1, 1)); p.push(B(2.62, 0.07, L + 0.02, 0, y1 - 0.02, zc, ALU, 3)); p.push(B(2.62, 0.12, L + 0.02, 0, y0 + 0.05, zc, ALU, 3)); p.push(d ? B(2.0, 1.9, 0.5, 0, 2.75, zf - 0.25, [0.75, 0.75, 0.75], 5) : RB(2.05, 1.95, 0.52, 0.12, 0, 2.75, zf - 0.26, [0.75, 0.75, 0.75], 5, 0.05, 2)); p.push(plane('F', zf - 0.525, 0, 2.95, 1.6, 0.9, BLK, 0));
    doors(p, zr, y0, y1, 2.6, [0.8, 0.8, 0.8], 5); tape(p, zf, zr, y0, y1, hw); for (const s of SD) { const N = MARKE ? MARKE[0] : 'FRISCHELINE', C = MARKE ? MARKE[2] : [0.02, 0.26, 0.42], h = groß(N, 0.8, 11); p.push(text(s, hw + 0.004, N, u_(s, zc + 0.4), 2.75, h, h * 0.165, C, 5)); p.push(plane(s, hw + 0.003, u_(s, zc), 1.62, L - 0.6, 0.12, MARKE ? C : [0.05, 0.42, 0.55], 5)); }
  }, 2.6, 4.0, tBase({ mini: tMini(W1, 1) })),
  container: () => part((p, li, d) => {
    const zf = -8.3, zr = 3.9, y0 = 1.22, H = 2.7, W = 2.44, hw = W / 2, zc = (zf + zr) / 2, L = zr - zf; running(p, li, d, { zf: -9.1, zr: 4.05, floor: 1.16, W: 2.5, guard: false });
    p.push(B(1.2, 0.18, 13.0, 0, 1.08, -2.5, GREY, 0)); p.push(B(W - 0.06, H - 0.1, L - 0.06, 0, y0 + H / 2, zc, W1, 1));
    for (const s of [1, -1]) { for (const y of [y0 + 0.08, y0 + H - 0.05]) p.push(B(0.1, y > 2 ? 0.1 : 0.16, L, s * (hw - 0.05), y, zc, W1, 1)); for (const z of [zf + 0.07, zr - 0.07]) p.push(B(0.16, H, 0.14, s * (hw - 0.08), y0 + H / 2, z, W1, 1)); }
    if (!d) for (const s of SD) { const q = [], n = 40; for (let i = 0; i < n; i++) { const u = u_(s, zf + 0.3 + (i + 0.5) * (L - 0.6) / n); q.push([[u - 0.045, y0 + 0.17], [u + 0.045, y0 + 0.17], [u + 0.045, y0 + H - 0.11], [u - 0.045, y0 + H - 0.11]]); } p.push(quads(s, hw - 0.026, q, [0.66, 0.66, 0.66], 1)); }
    p.push(plane('B', zr + 0.004, 0, y0 + H / 2, W - 0.3, H - 0.3, [0.9, 0.9, 0.9], 1)); p.push(plane('B', zr + 0.008, 0, y0 + H / 2, 0.025, H - 0.3, BLK, 0)); for (const x of [-0.75, -0.3, 0.3, 0.75]) p.push(B(0.035, H - 0.25, 0.04, x, y0 + H / 2, zr + 0.03, ALU, 3)); const N = MARKE ? MARKE[0] : 'WELTLINIE', h = groß(N, 0.85, 10); for (const s of SD) p.push(text(s, hw + 0.002, N, u_(s, zc), 2.75, h, h * 0.155, MARKE ? MARKE[2] : [0.85, 0.85, 0.83], 5)); if (!d) p.push(text('B', zr + 0.012, 'WLNU 204618', 0.62, y0 + H - 0.42, 0.1, 0.014, [0.85, 0.85, 0.83], 5));
  }, 2.5, 3.95, { z0: -9.1, z1: 4.05, zA: -7.7, zB: 0, wheels: [], mini: [B(2.44, 2.7, 12.2, 0, 2.57, -2.2, W1, 1), B(1.4, 0.35, 13, 0, 1.0, -2.5, BLK, 0), ...miniWheels([-1.31, 0, 1.31], 1.25)] }),
  tank: () => part((p, li, d) => {
    const zf = -9.0, zr = 3.7, n = d ? 12 : 22; running(p, li, d, { zf: -9.0, zr: 3.95, floor: 1.1, W: 2.5 }); const S = (z, w, h) => ({ z, y: 2.28, w, h, p: 2.6 });
    p.push(tp(loft([S(zf, 0.7, 0.5), S(zf + 0.12, 1.02, 0.78), S(zf + 0.35, 1.2, 0.95), S(zr - 0.35, 1.2, 0.95), S(zr - 0.12, 1.02, 0.78), S(zr, 0.7, 0.5)], n), W1, 1)); if (!d) for (let i = 1; i < 6; i++) p.push(tp(loft([S(zf + i * 2.1, 1.215, 0.965), S(zf + i * 2.1 + 0.08, 1.215, 0.965)], n, false), ALU, 3));
    p.push(B(0.7, 0.05, 10.8, 0, 3.27, -2.6, GREY, 3)); for (const s of [1, -1]) p.push(B(0.03, 0.03, 10.8, s * 0.42, 3.62, -2.6, ALU, 3)); for (let i = 0; i < 5; i++) p.push(CY(0.24, 0.16, 0, 3.34, -7.2 + i * 2.3, ALU, 3, 10)); p.push(B(0.42, 1.9, 0.05, -0.7, 2.2, zr + 0.06, ALU, 3)); p.push(B(0.4, 0.3, 0.02, 0.55, 1.35, zr + 0.2, [0.75, 0.28, 0.01], 0)); if (!d) { p.push(text('B', zr + 0.212, '33', 0.55, 1.42, 0.1, 0.014, BLK, 0)); p.push(text('B', zr + 0.212, '1203', 0.55, 1.28, 0.1, 0.014, BLK, 0)); } for (const s of SD) p.push(plane(s, 1.222, u_(s, -2.6), 2.05, 9.6, 0.2, [0.05, 0.16, 0.4], 5));
    if (MARKE) { const h = groß(MARKE[0], 0.62, 9); for (const s of SD) p.push(text(s, 1.226, MARKE[0], u_(s, -2.6), 2.42, h, h * 0.16, MARKE[2], 5)); }
    p.push(B(0.7, 0.5, 2.2, 0.9, 0.95, -4.2, ALU, 3));
  }, 2.5, 3.65, { z0: -9.0, z1: 3.95, zA: -7.7, zB: 0, wheels: [], mini: [tp(loft([{ z: -9, y: 2.28, w: 1.1, h: 0.85, p: 2.6 }, { z: 3.7, y: 2.28, w: 1.1, h: 0.85, p: 2.6 }], 10), W1, 1), B(2.3, 0.35, 11, 0, 1.0, -2.6, BLK, 0), ...miniWheels([-1.31, 0, 1.31], 1.25)] }),
  mulde: () => part((p, li, d) => {
    const zf = -7.9, zr = 2.6, y0 = 1.15, y1 = 2.95; running(p, li, d, { zf: -8.4, zr: 2.5, floor: 1.1, W: 2.5, zK: -6.9, guard: false });
    p.push(tp(shell([{ y: y0, f: zf + 0.6, b: zr - 0.1, w: 0.95, r: 0.12 }, { y: y0 + 0.35, f: zf + 0.3, b: zr, w: 1.2, r: 0.1 }, { y: y1, f: zf, b: zr + 0.12, w: 1.26, r: 0.08 }], 2), W1, 1)); p.push(plane('T', y1 + 0.004, 0, -(zf + zr) / 2, 2.3, zr - zf - 0.15, [0.12, 0.13, 0.12], 0)); for (const s of [1, -1]) { p.push(B(0.12, 0.12, zr - zf + 0.1, s * 1.24, y1, (zf + zr) / 2, ALU, 3)); if (!d) for (let i = 0; i < 9; i++) p.push(B(0.07, 1.42, 0.09, s * 1.235, y0 + 1.06, zf + 0.7 + i * 1.12, W1, 1)); }
    if (MARKE) { const h = groß(MARKE[0], 0.6, 8.5); for (const s of SD) { p.push(plane(s, 1.272, u_(s, (zf + zr) / 2), 2.2, 9.2, 0.95, W1, 1)); p.push(text(s, 1.278, MARKE[0], u_(s, (zf + zr) / 2), 2.2, h, h * 0.16, MARKE[2], 5)); } }
  }, 2.5, 3.0, { z0: -8.4, z1: 2.7, zA: -6.9, zB: 0, wheels: [], mini: [B(2.5, 1.7, 10.5, 0, 2.1, -2.7, W1, 1), B(2, 0.4, 10, 0, 1, -2.7, BLK, 0), ...miniWheels([-1.31, 0, 1.31], 1.25)] }),
  vanUS: () => part((p, li, d) => {
    const zf = -13.0, zr = 3.1, hw = 1.3, y0 = 1.2, y1 = 4.1, zc = (zf + zr) / 2, L = zr - zf; running(p, li, d, { zf, zr, W: 2.6, axles: [-0.62, 0.62], zK: -12.1, dual: true, top: y1, guard: false });
    p.push(B(2.6, y1 - y0, L, 0, (y0 + y1) / 2, zc, W1, 1)); p.push(B(2.62, 0.08, L + 0.02, 0, y1 - 0.02, zc, ALU, 3)); p.push(B(2.62, 0.14, L + 0.02, 0, y0 + 0.05, zc, ALU, 3)); doors(p, zr, y0, y1, 2.6, [0.8, 0.8, 0.8], 5); tape(p, zf, zr, y0, y1, hw); for (const s of [1, -1]) p.push(B(0.04, 0.7, 5.6, s * 1.26, 0.8, -5.2, [0.75, 0.75, 0.75], 5));
    if (!d) for (const s of SD) { const q = []; for (let i = 0; i < 27; i++) { const u = u_(s, zf + 0.3 + i * (L - 0.6) / 26); q.push([[u - 0.01, y0 + 0.13], [u + 0.01, y0 + 0.13], [u + 0.01, y1 - 0.08], [u - 0.01, y1 - 0.08]]); } p.push(quads(s, hw + 0.002, q, [0.6, 0.6, 0.6], 1)); } for (const s of SD) p.push(text(s, hw + 0.004, 'COASTLINE', u_(s, zc - 1), 2.8, 0.9, 0.14, [0.08, 0.12, 0.34], 5));
  }, 2.6, 4.1, { z0: -13.0, z1: 3.1, zA: -12.1, zB: 0, wheels: [], mini: tMini(W1, 1, 1.12, 4.1, -13, 3.1, [-0.62, 0.62]) }),
};

// ---------- Road Train (nur fahrbar): Kippauflieger mit Rippen und Rollplane, Dolly mit Deichsel; o: { len, front (Bug vor dem Königszapfen), axleBack, last }
const tipperParts = (o) => (p, li, d) => {
  const zK = -o.axleBack, zf = zK - o.front, zr = zf + o.len, zc = (zf + zr) / 2, L = zr - zf, y0 = 1.24, y1 = 3.05; running(p, li, d, { zf, zr, floor: 1.15, W: 2.5, zK, dual: true, guard: false });
  p.push(tp(shell([{ y: y0, f: zf + 0.55, b: zr - 0.3, w: 0.78, r: 0.1 }, { y: y0 + 0.2, f: zf + 0.36, b: zr - 0.16, w: 1.04, r: 0.12 }, { y: y0 + 0.5, f: zf + 0.2, b: zr - 0.06, w: 1.18, r: 0.12 }, { y: y1, f: zf + 0.02, b: zr, w: 1.2, r: 0.1 }], 4), W1, 1));
  for (const s of [1, -1]) {
    for (let i = 0; i < 12; i++) p.push(B(0.06, y1 - y0 - 0.5, 0.1, s * 1.215, (y1 + y0 + 0.5) / 2, zf + 0.45 + i * (L - 0.9) / 11, W1, 1)); p.push(B(0.1, 0.13, L + 0.04, s * 1.21, y1, zc, ALU, 3)); p.push(CZ(0.05, L - 0.2, s * 1.15, y1 + 0.13, zc, [0.03, 0.05, 0.035], 0, 10));
    p.push(B(0.5, 0.05, 4.1, s * 0.96, 1.13, 0, BLK, 0)); for (const s2 of SD) if ((s2 === 'R') === (s > 0)) p.push(plane(s2, 1.252, u_(s2, zc), 1.68, L - 1, 0.07, TAPE, 0));
  }
  p.push(tp(loft([{ z: zf + 0.05, y: y1, w: 1.16, h: 0.2, p: 2.2 }, { z: zr - 0.05, y: y1, w: 1.16, h: 0.2, p: 2.2 }], 26), [0.035, 0.055, 0.04], 0)); for (let i = 0; i < 9; i++) p.push(tp(loft([{ z: zf + 0.6 + i * (L - 1.2) / 8, y: y1, w: 1.175, h: 0.213, p: 2.2 }, { z: zf + 0.65 + i * (L - 1.2) / 8, y: y1, w: 1.175, h: 0.213, p: 2.2 }], 26), [0.02, 0.03, 0.024], 0));
  p.push(B(0.42, 1.5, 0.04, -0.8, 2.2, zr + 0.04, ALU, 3)); for (const y of [1.7, 2.35, 2.9]) p.push(B(2.3, 0.08, 0.06, 0, y, zr + 0.02, W1, 1));
  if (o.last) { p.push(B(1.3, 0.3, 0.02, 0.35, 1.42, zr + 0.055, [0.8, 0.56, 0.02], 5)); p.push(text('B', zr + 0.068, 'ROAD TRAIN', 0.35, 1.42, 0.17, 0.028, BLK, 0)); }
};
const dollyParts = (o) => (p, li, d) => {   // Achsmitte = Sattelkupplung bei z = 0, Zugöse bei z = −len
  const L = o.len; p.push(B(1.0, 0.2, 2.4, 0, 0.84, 0, BLK, 0)); p.push(CY(0.52, 0.12, 0, 1.0, 0, [0.04, 0.04, 0.042], 3, 24));
  for (const s of [1, -1]) { const x0 = s * 0.42, x1 = s * 0.05, l = Math.hypot(x0 - x1, L - 1.25); p.push(tp(new THREE.BoxGeometry(0.1, 0.16, l).rotateY(Math.atan2(x0 - x1, L - 1.25)).translate((x0 + x1) / 2, 0.8, -(L + 1.05) / 2), [0.5, 0.36, 0.02], 5)); p.push(B(0.6, 0.5, 0.03, s * 0.94, 0.5, 1.34, BLK, 0)); }
  p.push(CY(0.09, 0.1, 0, 0.8, -L + 0.02, STEEL, 3, 14)); for (const z of [-0.66, 0.66]) { axle(p, z, 0.58, d, { dual: true }); FENDER_REAR(p, z, d); }
};
// Einzelteile (Teile und Leuchten) für die fahrbaren Lkw (rig.js). kind 'eu' liefert Fahrerhaus und Rahmen getrennt: { cab, base }
export function truckKit(kind, o = {}) {
  const p = [], li = []; if (kind === 'eu') return sattel(o); BARE = true;
  try {
    let f = { us: usParts, curtain: curtainParts(o.text), tipper: tipperParts(o), dolly: dollyParts(o), flach: offenParts(running, o), tief: offenParts(running, o) }[kind];
    if (!f) { MARKE = o.text && o.text[0] ? o.text : null; GREIF = (q) => q; try { f = TRAILERS[kind](); } finally { GREIF = null; } } f(p, li, 0, o);
  } finally { BARE = false; MARKE = null; }
  return { parts: p, lights: li };
}

// ---------- Solofahrzeuge
const chassis = (p, z0, z1, d) => { p.push(B(0.86, 0.28, z1 - z0, 0, 0.92, (z0 + z1) / 2, BLK, 0)); if (!d) for (const s of [1, -1]) p.push(B(0.55, 0.5, 0.9, s * 0.9, 0.74, z0 + 0.9, GREY, 0)); };
const guard = (p, z0, z1) => { for (const s of [1, -1]) for (const y of [0.56, 0.86]) p.push(B(0.04, 0.11, z1 - z0, s * 1.21, y, (z0 + z1) / 2, ALU, 3)); };
const RIGID = {
  koffer: () => part((p, li, d) => {
    const zF = -5.75, zA = -4.45; cab(p, li, { zF, len: 1.72, top: 2.86, zA, floor: 0.95 }, d); chassis(p, -4, 2.4, d); const zf = -3.85, zr = 2.75, y0 = 1.05, y1 = 3.5, zc = (zf + zr) / 2;
    p.push(B(2.5, y1 - y0, zr - zf, 0, (y0 + y1) / 2, zc, [0.84, 0.84, 0.82], 5)); for (const y of [y0 + 0.04, y1 - 0.03]) p.push(B(2.52, 0.08, zr - zf + 0.02, 0, y, zc, ALU, 3)); doors(p, zr, y0 + 0.02, y1, 2.5, [0.8, 0.8, 0.79], 5); for (const s of SD) { p.push(text(s, 1.256, 'STADTKURIER', u_(s, zc), 2.5, 0.56, 0.1, W1, 1)); p.push(plane(s, 1.254, u_(s, zc), 1.72, zr - zf - 0.3, 0.16, W1, 1)); }
    p.push(B(2.3, 0.1, 0.5, 0, 0.62, zr - 0.1, GREY, 3)); axle(p, zA, 0.3, d); axle(p, 0, 0.54, d, { dual: true }); if (!d) guard(p, -3.1, -0.75); rearLights(p, li, zr + 0.03, 0.88);
  }, 2.5, 3.5, { z0: -5.75, z1: 2.85, zA: -4.45, zB: 0, mini: [...miniCab(-5.75, 1.75, 2.85), B(2.5, 2.45, 6.6, 0, 2.27, -0.55, [0.84, 0.84, 0.82], 5), B(2.2, 0.5, 6, 0, 0.8, -0.6, BLK, 0), ...SD.map(s => plane(s, 1.26, u_(s, -0.55), 1.72, 6, 0.5, W1, 1)), ...miniWheels([-4.45, 0])], wheels: [[1.08, -4.45, 0.3], [-1.08, -4.45, 0.3], [0.95, 0, 0.54], [-0.95, 0, 0.54]] }),
  muell: () => part((p, li, d) => {
    const zF = -6.1, zA = -4.55; cab(p, li, { zF, len: 1.9, top: 2.95, zA, floor: 0.86, low: 1 }, d); chassis(p, -4.1, 1.9, d); const zf = -4.0, zb = 1.35, y0 = 1.12, y1 = 3.35, zc = (zf + zb) / 2;
    p.push(tp(shell([{ y: y0, f: zf, b: zb, w: 1.12, r: 0.06 }, { y: y0 + 0.25, f: zf, b: zb, w: 1.24, r: 0.06 }, { y: y1 - 0.25, f: zf, b: zb, w: 1.24, r: 0.06 }, { y: y1, f: zf + 0.05, b: zb, w: 1.08, r: 0.06 }], 2), W1, 1)); if (!d) for (const s of [1, -1]) for (let i = 0; i < 6; i++) p.push(B(0.05, 1.75, 0.1, s * 1.25, 2.25, zf + 0.5 + i * 0.95, W1, 1));
    p.push(tp(extrudeSide([[zb, 3.55], [zb + 0.75, 3.4], [zb + 1.55, 2.2], [zb + 1.6, 1.25], [zb + 1.1, 0.85], [zb + 0.2, 1.0], [zb, 1.2]], 2.4), W1, 1)); p.push(plane('B', zb + 1.58, 0, 1.72, 2.0, 0.85, BLK, 0)); for (const s of [1, -1]) { p.push(B(0.1, 1.0, 0.12, s * 1.15, 1.75, zb + 1.62, ALU, 3)); p.push(B(0.36, 0.05, 0.4, s * 0.95, 0.5, zb + 1.55, GREY, 3)); p.push(CY(0.09, 0.14, s * 0.95, y1 + 0.28, zb + 0.1, [0.9, 0.42, 0.02], 0, 8)); }
    p.push(B(1.5, 0.18, 0.06, 0, 1.02, zb + 1.62, RED, 5)); for (const s of SD) { p.push(plane(s, 1.256, u_(s, zc), 2.0, zb - zf - 0.2, 0.18, [0.85, 0.85, 0.83], 5)); p.push(text(s, 1.262, 'SAUBERE STADT', u_(s, zc), 2.55, 0.34, 0.06, [0.85, 0.85, 0.83], 5)); } axle(p, zA, 0.32, d); axle(p, -0.1, 0.56, d, { dual: true }); axle(p, 1.25, 0.32, d); FENDER_REAR(p, -0.1, d); for (const s of [1, -1]) li.push(LB(0.14, 0.4, 0.03, s * 1.08, 2.75, zb + 1.32, LC.tail, 1), LB(0.14, 0.12, 0.03, s * 1.08, 2.42, zb + 1.5, LC.ind, s > 0 ? 2 : 3));
  }, 2.5, 3.6, { z0: -6.1, z1: 3.0, zA: -4.55, zB: 0.5, mini: [...miniCab(-6.1, 1.95, 2.95), B(2.5, 2.3, 5.4, 0, 2.25, -1.3, W1, 1), B(2.4, 2.3, 1.4, 0, 2.2, 2.1, W1, 1), B(2.2, 0.5, 6.5, 0, 0.8, -1, BLK, 0), ...miniWheels([-4.55, -0.1, 1.25])], wheels: [[1.08, -4.55, 0.32], [-1.08, -4.55, 0.32], [0.95, 0, 0.56], [-0.95, 0, 0.56]] }),
  kipper: () => part((p, li, d) => {
    const zF = -5.6, zA = -4.15; cab(p, li, { zF, len: 1.75, top: 3.0, zA, floor: 1.12 }, d); chassis(p, -3.8, 2.1, d); const zf = -3.65, zr = 2.35, y0 = 1.25, y1 = 2.35;
    p.push(tp(shell([{ y: y0, f: zf, b: zr, w: 1.2, r: 0.05 }, { y: y1, f: zf, b: zr + 0.1, w: 1.25, r: 0.05 }], 1), [0.42, 0.43, 0.45], 5)); p.push(plane('T', y1 + 0.004, 0, -(zf + zr) / 2, 2.3, zr - zf - 0.2, [0.2, 0.16, 0.11], 0)); p.push(B(2.45, 0.9, 0.08, 0, y1 + 0.35, zf + 0.04, [0.42, 0.43, 0.45], 5)); p.push(B(2.4, 0.08, 1.3, 0, y1 + 0.8, zf - 0.6, [0.42, 0.43, 0.45], 5)); for (const s of [1, -1]) if (!d) for (let i = 0; i < 6; i++) p.push(B(0.07, 1.05, 0.12, s * 1.25, 1.8, zf + 0.4 + i * 1.1, [0.38, 0.39, 0.41], 5));
    axle(p, zA, 0.34, d); for (const z of [-0.68, 0.68]) axle(p, z, 0.58, d, { dual: true }); for (const s of [1, -1]) p.push(B(0.6, 0.6, 0.03, s * 0.94, 0.6, 1.42, BLK, 0)); rearLights(p, li, zr - 0.15, 0.95);
  }, 2.5, 3.2, { z0: -5.6, z1: 2.45, zA: -4.15, zB: 0, mini: [...miniCab(-5.6, 1.8, 3.0), B(2.5, 1.2, 6.0, 0, 1.8, -0.65, [0.42, 0.43, 0.45], 5), B(2.2, 0.5, 6, 0, 0.85, -0.6, BLK, 0), ...miniWheels([-4.15, -0.68, 0.68])], wheels: [[1.08, -4.15, 0.34], [-1.08, -4.15, 0.34], [0.95, 0, 0.58], [-0.95, 0, 0.58]] }),
  beton: () => part((p, li, d) => {
    const zF = -6.4, zA = -5.0, n = d ? 12 : 22; cab(p, li, { zF, len: 1.75, top: 3.0, zA, floor: 1.12 }, d); chassis(p, -4.6, 2.2, d);
    const S = (t, r) => { const g = -4.05 + t * 5.4; return { z: g, y: 2.2 + t * 0.62, w: r, h: r, p: 2 }; }, dr = [S(0, 0.5), S(0.08, 0.85), S(0.3, 1.18), S(0.55, 1.2), S(0.85, 0.82), S(1, 0.55)]; p.push(tp(loft(dr, n), W1, 1)); for (const t of [0.22, 0.42, 0.62]) p.push(tp(loft([S(t, 1.14 + 0.07 * Math.sin(t * 5)), S(t + 0.05, 1.15 + 0.07 * Math.sin(t * 5))].map(q => ({ ...q, w: q.w + 0.03, h: q.h + 0.03 })), n, false), [0.85, 0.85, 0.83], 5));
    p.push(B(1.2, 0.9, 0.5, 0, 1.6, -4.15, GREY, 3)); for (const s of [1, -1]) { p.push(B(0.12, 1.5, 0.12, s * 0.6, 1.85, 1.35, GREY, 3)); p.push(B(0.12, 0.12, 5.6, s * 0.5, 1.12, -1.5, GREY, 3)); } p.push(tp(extrudeSide([[1.35, 2.75], [2.1, 2.05], [2.25, 1.45], [2.1, 1.4], [1.9, 1.95], [1.25, 2.55]], 0.55), GREY, 3)); p.push(tp(new THREE.CylinderGeometry(0.55, 0.3, 0.6, 12, 1, true).translate(0, 3.35, 1.5), GREY, 3)); p.push(B(0.4, 2.2, 0.05, 0.85, 2.0, 1.95, ALU, 3));
    for (const z of [zA, zA + 1.75]) axle(p, z, 0.34, d); for (const z of [-0.68, 0.68]) axle(p, z, 0.58, d, { dual: true }); FENDER_REAR(p, -0.68, d); FENDER_REAR(p, 0.68, d); rearLights(p, li, 2.2, 0.95);
  }, 2.5, 3.75, { z0: -6.4, z1: 2.3, zA: -4.12, zB: 0, mini: [...miniCab(-6.4, 1.8, 3.0), tp(loft([{ z: -4, y: 2.2, w: 0.7, h: 0.7, p: 2 }, { z: -2.2, y: 2.45, w: 1.2, h: 1.2, p: 2 }, { z: 1.3, y: 2.8, w: 0.6, h: 0.6, p: 2 }], 8), W1, 1), B(2.2, 0.6, 6, 0, 0.9, -1.2, BLK, 0), ...miniWheels([-5, -3.25, -0.68, 0.68])], wheels: [[1.08, -5, 0.34], [-1.08, -5, 0.34], [0.95, 0, 0.58], [-0.95, 0, 0.58]] }),
  feuerwehr: () => part((p, li, d) => {
    const zF = -5.6, zA = -4.2, RD = [0.55, 0.012, 0.01], WS = [0.86, 0.86, 0.84]; cab(p, li, { zF, len: 2.7, top: 2.95, zA, floor: 1.0 }, d); chassis(p, -3.4, 2.0, d); const zf = -2.85, zr = 2.35, y0 = 0.72, y1 = 3.1, zc = (zf + zr) / 2;
    p.push(B(2.5, y1 - 1.12, zr - zf, 0, (y1 + 1.12) / 2, zc, W1, 1)); for (const s of [1, -1]) { p.push(B(0.42, 0.42, -0.72 - zf, s * 1.03, 0.92, (zf - 0.72) / 2, W1, 1)); p.push(B(0.42, 0.42, zr - 0.75, s * 1.03, 0.92, (zr + 0.75) / 2, W1, 1)); }
    for (const s of SD) { for (const [z, w] of [[-1.98, 1.35], [0, 1.2], [1.6, 1.15]]) { const yb = z === 0 ? 1.5 : 1.0; p.push(plane(s, 1.256, u_(s, z), (yb + 2.85) / 2, w, 2.85 - yb, [0.55, 0.56, 0.58], 3)); if (!d) { const q = []; for (let y = yb + 0.08; y < 2.82; y += 0.1) q.push([[u_(s, z) - w / 2, y], [u_(s, z) + w / 2, y], [u_(s, z) + w / 2, y + 0.012], [u_(s, z) - w / 2, y + 0.012]]); p.push(quads(s, 1.259, q, [0.3, 0.3, 0.31], 3)); } } p.push(plane(s, 1.258, u_(s, (zF + 2.7 + zF + 0.5) / 2), 1.32, 2.1, 0.16, WS, 5)); p.push(text(s, 1.262, 'FEUERWEHR', u_(s, zF + 1.62), 1.58, 0.2, 0.035, WS, 5)); }
    p.push(B(2.1, 0.12, zr - zf - 0.3, 0, y1 + 0.05, zc, GREY, 3)); p.push(B(0.6, 0.1, 4.6, -0.55, y1 + 0.24, zc - 0.2, ALU, 3)); p.push(plane('B', zr + 0.005, 0, 1.95, 1.9, 1.8, [0.55, 0.56, 0.58], 3)); p.push(B(2.0, 0.16, 0.34, 0, 3.02, zF + 0.95, [0.03, 0.09, 0.4], -1)); for (const s of [1, -1]) { li.push(LB(0.6, 0.12, 0.3, s * 0.65, 3.02, zF + 0.95, LC.blue, 7)); p.push(CY(0.09, 0.16, s * 1.05, y1 + 0.1, zr - 0.2, [0.03, 0.09, 0.4], -1, 8)); } void RD;
    axle(p, zA, 0.32, d); axle(p, 0, 0.56, d, { dual: true }); rearLights(p, li, zr + 0.03, 0.88);
  }, 2.5, 3.3, { z0: -5.6, z1: 2.4, zA: -4.2, zB: 0, mini: [...miniCab(-5.6, 2.7, 2.95), B(2.5, 2.2, 5.2, 0, 2.0, -0.25, W1, 1), B(2.2, 0.5, 5.5, 0, 0.75, -0.3, BLK, 0), ...SD.map(s => plane(s, 1.26, u_(s, -0.25), 1.95, 4.8, 1.7, [0.5, 0.51, 0.53], 3)), ...miniWheels([-4.2, 0])], wheels: [[1.08, -4.2, 0.32], [-1.08, -4.2, 0.32], [0.95, 0, 0.56], [-0.95, 0, 0.56]] }),
};

const CACHE = {}, get = (k, f) => CACHE[k] || (CACHE[k] = f());
export const TRAILER_NAMES = Object.keys(TRAILERS), RIGID_NAMES = Object.keys(RIGID);
// Gesamtlänge eines gestreckten Zuges
function make(name, parts, mass) { let L = parts[0].z1 - parts[0].z0; if (parts[1]) L = (parts[0].zH - parts[0].z0) + (parts[1].z1 - parts[1].zA); return { name, L, W: 2.55, H: Math.max(...parts.map(q => q.H)), parts, truck: true, headY: 0.73, tailY: 1.05, mass }; }
// name: Solofahrzeug oder „zugmaschine+auflieger“ (z. B. 'eu+kuehl')
export function truckType(name) {
  return get('T' + name, () => {
    const [a, b] = name.split('+');
    if (!b) return make(name, [get(a, RIGID[a])], { koffer: 9500, muell: 21000, kipper: 22000, beton: 30000, feuerwehr: 13500 }[a] || 12000);
    return make(name, [a === 'us' ? get('us', tractorUS) : get('eu', tractorEU), get('A' + b, TRAILERS[b])], 32000);
  });
}
void Q4;
