// Fahrbare Sattelzugmaschinen (Europa) mit ausmodelliertem Fahrerhaus: Mercedes Actros, Volvo FH16 und Scania S als eigene Front
// auf gemeinsamem Grundkörper. Bezugspunkt ist die Antriebsachse (z = 0), der Bug zeigt nach −z. Ergebnis: cab (gefedertes Fahrerhaus)
// und base (Rahmen, Verkleidung, Kotflügel), jeweils { parts, lights } wie in trucks.js.
import * as THREE from 'three';
import { Projector, rrect, ell, ring, stroke, extrudeSide, loft } from './decal.js';
import { W1, BLK, DRK, GLS, ALU, STEEL, RED, tp, B, RB, CX, CY, CZ, fender, plate, shell, LB, LC, text, plane, quads } from './parts.js';

const PLA = [0.032, 0.033, 0.036], PL2 = [0.06, 0.062, 0.067], CHR = [0.78, 0.79, 0.81], LINE = [0.012, 0.012, 0.013], GREY = [0.16, 0.165, 0.175];
export const SATTEL = { zF: -5.16, zA: -3.7, zB: -2.84, back: 0.98 };

// Eigenheiten der drei Marken: Dachkontur [Höhe, Rücksprung vorn, halbe Breite, Eckradius], Scheibe, Türlinie
const STYLE = {
  mb: { wT: 2.02, wO: 3.02, bow: 0.1, roof: [[3.1, 0.3, 1.225, 0.34], [3.3, 0.42, 1.215, 0.36], [3.52, 0.62, 1.19, 0.4], [3.7, 0.88, 1.15, 0.42], [3.82, 1.2, 1.08, 0.4], [3.88, 1.6, 0.96, 0.36]] },
  volvo: { wT: 2.06, wO: 3.0, bow: 0.13, roof: [[3.1, 0.34, 1.22, 0.38], [3.32, 0.5, 1.2, 0.4], [3.55, 0.76, 1.17, 0.42], [3.74, 1.08, 1.12, 0.42], [3.86, 1.42, 1.03, 0.4], [3.91, 1.8, 0.9, 0.36]] },
  scania: { wT: 2.0, wO: 3.06, bow: 0.06, roof: [[3.14, 0.22, 1.235, 0.28], [3.36, 0.27, 1.23, 0.28], [3.62, 0.36, 1.215, 0.28], [3.8, 0.52, 1.18, 0.28], [3.9, 0.78, 1.1, 0.28], [3.94, 1.3, 0.98, 0.28]] },
};

const sink = () => { const p = [], li = []; return { p, li, parts: p, lights: li }; };
const dek = (p, P, view, sh, c, t = 0, o = {}) => { const g = P.decal(view, sh, { off: 0.01, maxLen: 0.22, fit: 0.11, mirror: view === 'side', ...o }); if (g.attributes.position.count) p.push(tp(g, c, t)); };
// Rohr entlang von Punkten
const tube = (pts, r, c, t = 0, n = 24, smooth = true) => { const v = pts.map(q => new THREE.Vector3(...q)), k = smooth ? new THREE.CatmullRomCurve3(v) : new THREE.CatmullRomCurve3(v, false, 'catmullrom', 0.02); return tp(new THREE.TubeGeometry(k, n, r, 8), c, t); };
// Verbindungsleitung zum Auflieger: lose Wendel zwischen zwei Punkten
const coil = (a, b, turns, r, c) => { const pts = []; for (let i = 0; i <= turns * 10; i++) { const u = i / (turns * 10), w = u * turns * 2 * Math.PI, k = Math.min(1, Math.min(u, 1 - u) * 8); pts.push([a[0] + (b[0] - a[0]) * u + Math.cos(w) * r * k, a[1] + (b[1] - a[1]) * u + Math.sin(w) * r * k - Math.sin(u * Math.PI) * 0.16, a[2] + (b[2] - a[2]) * u]); } return tube(pts, 0.011, c, 0, turns * 12); };

function cab(o) {
  const S = STYLE[o.style], K = sink(), { p, li } = K, { zF, zA, zB } = SATTEL, hw = 1.25, yb = 1.16, { wT, wO, bow } = S, R = 0.63;
  // ---- Hülle: oberer Aufbau mit Dachspoiler, unten Stoßfänger bis zum Radlauf
  const sec = [{ y: yb, f: zF + 0.02, w: hw, r: 0.3 }, { y: 1.5, f: zF, w: hw, r: 0.3 }, { y: wT - 0.1, f: zF + 0.015, w: hw, r: 0.31 }, { y: wT, f: zF + 0.045, w: hw - 0.004, r: 0.32 }, { y: (wT + wO) / 2, f: zF + 0.13, w: hw - 0.012, r: 0.33 }, { y: wO, f: zF + 0.235, w: hw - 0.022, r: 0.34 },
    ...S.roof.map(([y, f, w, r]) => ({ y, f: zF + f, w, r }))].map(q => ({ ...q, b: zB, bow, q: 0.06 }));
  const up = shell(sec, 10), lo = shell([{ y: 0.3, f: zF + 0.16, w: hw - 0.1, r: 0.34 }, { y: 0.36, f: zF + 0.06, w: hw - 0.04, r: 0.33 }, { y: 0.5, f: zF - 0.005, w: hw, r: 0.31 }, { y: 0.95, f: zF - 0.01, w: hw, r: 0.3 }, { y: yb + 0.002, f: zF + 0.015, w: hw, r: 0.3 }].map(q => ({ ...q, b: zA - R, bow, q: 0.03 })), 10);
  p.push(tp(up, W1, 1), tp(lo, W1, 1)); const P = new Projector([up, lo]), F = (sh, c, t, q) => dek(p, P, 'front', sh, c, t, q), SI = (sh, c, t, q) => dek(p, P, 'side', sh, c, t, q);
  const lamp = (sh, c, k, off = 0.024) => { const g = P.decal('front', sh, { off, maxLen: 0.2, fit: 0.1, mirror: true }); if (g.attributes.position.count) li.push({ g, c, kind: k }); };
  // ---- Frontscheibe mit schwarzem Rand, Wischer, Sonnenblende
  const wc = (wT + wO) / 2, wh = wO - wT;
  F([rrect(0, wc, 2.34, wh - 0.02, 0.1, 5)], LINE, -1); F([rrect(0, wc + 0.02, 2.2, wh - 0.16, 0.08, 5)], GLS, -1, { off: 0.014 });
  for (const x of [-0.78, -0.05, 0.66]) { F([stroke([[x - 0.34, wT + 0.035], [x + 0.3, wT + 0.13]], 0.026)].flat(), BLK, 0, { off: 0.03 }); F(stroke([[x + 0.32, wT - 0.02], [x, wT + 0.085]], 0.018), BLK, 0, { off: 0.026 }); }
  { const y = wO + 0.03, v = []; for (let i = 0; i <= 12; i++) { const x = (i / 12 * 2 - 1) * 1.16, z = zF + 0.2 + bow * (x / 1.25) ** 2 + 0.24 * Math.max(0, (Math.abs(x) - 0.86) / 0.3) ** 2; v.push([x, z]); }   // Blende folgt der Scheibe
    const g = new THREE.BufferGeometry(), pos = [], ix = []; for (const [x, z] of v) { pos.push(x, y + 0.02, z, x, y - 0.17, z - 0.17, x, y - 0.2, z - 0.15, x, y - 0.02, z + 0.02); } for (let i = 0; i < 12; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; ix.push(a, a + 4, b, b, a + 4, b + 4); } ix.push(0, 1, 2, 0, 2, 3, 48, 50, 49, 48, 51, 50);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); const h = g.toNonIndexed(); h.computeVertexNormals(); p.push(tp(h, [0.02, 0.022, 0.026], o.style === 'scania' ? 1 : -1)); }
  // ---- Seite: Tür mit Fensterausschnitt, Griff, Fuge, kleines Fenster der Schlafkabine
  const d0 = zF + 0.4, d1 = zF + 1.5, W = [[d0 + 0.02, wT + 0.0], [d0 + 0.1, wT + 0.42], [d0 + 0.23, wO - 0.1], [d1 - 0.12, wO - 0.1], [d1 - 0.08, wT - 0.06], [d0 + 0.32, wT - 0.08]];
  SI([W.map(([z, y]) => [z + (z < (d0 + d1) / 2 ? -0.035 : 0.035), y + (y > wc ? 0.035 : -0.035)])], LINE, -1); SI([W], GLS, -1, { off: 0.014 });
  SI(stroke([[d0 - 0.06, yb + 0.05], [d0 - 0.05, wT - 0.05], [d0 + 0.05, wT + 0.45], [d0 + 0.17, wO - 0.02], [d1 - 0.02, wO - 0.02], [d1 + 0.02, wT - 0.1], [d1 + 0.02, yb + 0.05]], 0.012), LINE, 0, { off: 0.012 });
  SI([rrect(d1 - 0.15, wT - 0.24, 0.24, 0.085, 0.03, 3)], LINE, 0, { off: 0.012 }); SI([rrect(d1 - 0.15, wT - 0.225, 0.21, 0.035, 0.015, 3)], CHR, 3, { off: 0.024 });
  SI([rrect(d1 + 0.4, wT + 0.52, 0.34, 0.38, 0.06, 4)], LINE, -1); SI([rrect(d1 + 0.4, wT + 0.52, 0.29, 0.33, 0.05, 4)], GLS, -1, { off: 0.014 }); SI(stroke([[d1 + 0.14, 1.28], [zB - 0.12, 1.28], [zB - 0.12, 1.86], [d1 + 0.14, 1.86], [d1 + 0.14, 1.28]], 0.008), LINE, 0, { off: 0.012 });
  F(stroke([[-1.2, yb], [1.2, yb]], 0.014), LINE, 0, { off: 0.012 });
  // Tritte im Radlauf vor der Tür, Radlaufkante
  for (const s of [1, -1]) { p.push(fender(R - 0.02, 0.46, s * (hw - 0.225), 0.52, zA, PLA, 0, 20, -0.12, Math.PI + 0.12, 0.05)); }
  // ---- Spiegel (Actros: Kameraarme)
  for (const s of [1, -1]) {
    if (o.style === 'mb') { p.push(tp(loft([{ z: -0.02, y: 0, w: 0.035, h: 0.05, p: 2.4 }, { z: 0.36, y: -0.03, w: 0.06, h: 0.055, p: 2.4 }, { z: 0.44, y: -0.035, w: 0.03, h: 0.03, p: 2.2 }], 14).rotateY(s * Math.PI / 2).translate(s * 1.2, wO + 0.02, zF + 0.42), W1, 1)); p.push(CZ(0.022, 0.02, s * 1.58, wO - 0.02, zF + 0.47, BLK, -1, 12)); }
    else { const x = s * 1.5; for (const y of [wO - 0.16, wT + 0.14]) p.push(tube([[s * 1.2, y + 0.02, zF + 0.44], [s * 1.34, y, zF + 0.36], [x, y, zF + 0.34]], 0.022, PLA)); p.push(RB(0.24, 0.52, 0.13, 0.05, x, wc + 0.1, zF + 0.34, o.style === 'volvo' ? PLA : W1, o.style === 'volvo' ? 0 : 1, 0.05, 4), RB(0.23, 0.24, 0.12, 0.05, x, wT + 0.1, zF + 0.34, PLA, 0, 0.04, 4)); p.push(plane('B', zF + 0.408, x, wc + 0.1, 0.19, 0.44, [0.34, 0.38, 0.43], 3), plane('B', zF + 0.404, x, wT + 0.1, 0.18, 0.17, [0.34, 0.38, 0.43], 3)); }
  }
  p.push(tube([[1.0, wO + 0.04, zF + 0.36], [1.02, wO + 0.02, zF + 0.1], [1.0, wO - 0.06, zF + 0.05]], 0.012, PLA)); if (o.style !== 'mb') p.push(RB(0.24, 0.13, 0.09, 0.04, 0.98, wO - 0.1, zF + 0.03, PLA, 0, 0.03, 3));   // Anfahrspiegel
  // ---- Gesicht je Marke
  const y0 = yb + 0.05, y1 = wT - 0.1;
  if (o.style === 'mb') {
    F([[[-1.02, y1], [1.02, y1], [0.92, y0 + 0.03], [0.84, y0 - 0.02], [-0.84, y0 - 0.02], [-0.92, y0 + 0.03]]], LINE, 0); for (let i = 0; i < 6; i++) { const y = y0 + 0.1 + i * (y1 - y0 - 0.14) / 5, w = 0.9 + 0.1 * i / 5; for (const s of [1, -1]) F([rrect(s * (w + 0.14) / 2 * 1.02, y, w - 0.2, 0.042, 0.012, 2)], i % 2 ? PL2 : W1, i % 2 ? 0 : 1, { off: 0.026 }); }
    F([ring(0, (y0 + y1) / 2 + 0.07, 0.145, 0.17, 30)], CHR, 3, { off: 0.04 }); F([ell(0, (y0 + y1) / 2 + 0.07, 0.146, 0.146, 28)], [0.015, 0.016, 0.02], -1, { off: 0.03 }); const c = [0, (y0 + y1) / 2 + 0.07]; for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * 2 * Math.PI / 3, q = (r, b) => [c[0] + Math.cos(b) * r, c[1] + Math.sin(b) * r]; F([[q(0.155, a), q(0.022, a + Math.PI / 3), [c[0], c[1]], q(0.022, a - Math.PI / 3)].reverse()], CHR, 3, { off: 0.042 }); }
    F([rrect(0, 0.74, 1.5, 0.3, 0.05, 3)], LINE, 0); for (const y of [0.66, 0.74, 0.82]) F([rrect(0, y, 1.44, 0.022, 0.01, 2)], PL2, 0, { off: 0.02 });
    F([[[0.8, 0.62], [1.08, 0.64], [1.215, 0.74], [1.22, 1.04], [1.1, 1.05], [0.84, 0.94]]], LINE, -1, { mirror: true, off: 0.014 }); lamp(stroke([[0.84, 0.655], [1.07, 0.67], [1.185, 0.755], [1.195, 1.02]], 0.03), LC.head, 0); lamp([ell(0.94, 0.82, 0.075, 0.075, 16)], LC.head, 0); lamp([ell(1.09, 0.88, 0.055, 0.055, 14)], LC.head, 0); lamp([rrect(1.0, 0.715, 0.2, 0.022, 0.01, 2)], LC.ind, (x) => x > 0 ? 2 : 3, 0.028);
  } else if (o.style === 'volvo') {
    F([[[-0.86, y1 + 0.02], [0.86, y1 + 0.02], [0.8, y0 - 0.02], [0.72, y0 - 0.06], [-0.72, y0 - 0.06], [-0.8, y0 - 0.02]]], LINE, 0); for (let i = 0; i < 8; i++) F([rrect(0, y0 + 0.03 + i * (y1 - y0 - 0.06) / 7, 1.56 + 0.08 * i / 7, 0.018, 0.008, 2)], PL2, 0, { off: 0.02 }); for (let i = -11; i < 12; i++) F([rrect(i * 0.066, (y0 + y1) / 2, 0.007, y1 - y0 - 0.02, 0, 1)], PL2, 0, { off: 0.018 });
    F(stroke([[-0.84, y0 - 0.02], [0.84, y1]], 0.045), CHR, 3, { off: 0.034 }); const c = [0, (y0 + y1) / 2 - 0.01]; F([ring(c[0], c[1], 0.1, 0.135, 30)], CHR, 3, { off: 0.042 }); F([ell(c[0], c[1], 0.1, 0.1, 24)], [0.02, 0.05, 0.16], 5, { off: 0.04 }); F([[[0.085, c[1] + 0.085], [0.17, c[1] + 0.17], [0.17, c[1] + 0.11], [0.11, c[1] + 0.06]].reverse()], CHR, 3, { off: 0.043 });
    F([[[-0.78, 0.9], [0.78, 0.9], [0.7, 0.5], [-0.7, 0.5]]], LINE, 0); for (const y of [0.58, 0.67, 0.76, 0.85]) F([rrect(0, y, 1.38, 0.02, 0.008, 2)], PL2, 0, { off: 0.02 });
    F([[[0.9, 0.66], [1.16, 0.7], [1.225, 0.84], [1.235, 1.3], [1.16, 1.36], [1.08, 1.02], [0.9, 0.94]]], LINE, -1, { mirror: true, off: 0.014 }); lamp(stroke([[1.205, 1.32], [1.16, 1.08], [1.1, 1.0], [1.205, 0.86]], 0.034), LC.head, 0); lamp([ell(1.0, 0.82, 0.075, 0.075, 16)], LC.head, 0); lamp([ell(1.13, 0.82, 0.045, 0.045, 12)], LC.head, 0); lamp(stroke([[0.94, 0.7], [1.14, 0.725]], 0.024), LC.ind, (x) => x > 0 ? 2 : 3, 0.028);
  } else {
    F([[[-0.94, y1 + 0.05], [0.94, y1 + 0.05], [0.9, y0 - 0.02], [-0.9, y0 - 0.02]]], LINE, 0); for (let i = 0; i < 4; i++) { const y = y0 + 0.1 + i * 0.19; F([[[-0.9, y - 0.055], [0.9, y - 0.055], [0.91, y + 0.035], [-0.91, y + 0.035]]], PL2, 0, { off: 0.02 }); F([rrect(0, y + 0.045, 1.82, 0.014, 0.005, 1)], CHR, 3, { off: 0.03 }); }
    { const q = []; for (let i = 0; i < 4; i++) for (let k = -13; k <= 13; k++) q.push([rrect(k * 0.066, y0 + 0.09 + i * 0.19, 0.044, 0.05, 0.016, 1)]); for (const s of q) F(s, LINE, 0, { off: 0.024, maxLen: 1 }); }
    p.push(text('F', zF - 0.055, 'V8', -0.72, y1 - 0.06, 0.1, 0.022, [0.75, 0.05, 0.03], 5)); F([rrect(0, y1 - 0.01, 0.8, 0.13, 0.02, 2)], LINE, 0, { off: 0.034 }); p.push(text('F', zF - 0.055, 'SCANIA', 0, y1 - 0.01, 0.09, 0.02, [0.9, 0.9, 0.92], 5));
    F([[[-0.82, 0.92], [0.82, 0.92], [0.76, 0.5], [-0.76, 0.5]]], LINE, 0); for (const y of [0.6, 0.72, 0.84]) F([rrect(0, y, 1.5, 0.05, 0.015, 2)], PL2, 0, { off: 0.02 });
    F([[[0.88, 0.76], [1.18, 0.78], [1.235, 0.86], [1.24, 1.3], [1.14, 1.34], [0.93, 1.12]]], LINE, -1, { mirror: true, off: 0.014 }); lamp(stroke([[0.97, 1.11], [1.13, 1.26], [1.215, 1.25], [1.21, 0.9]], 0.028), LC.head, 0); lamp([ell(1.02, 0.94, 0.08, 0.08, 16)], LC.head, 0); lamp([ell(1.13, 1.08, 0.055, 0.055, 14)], LC.head, 0); lamp([rrect(1.04, 0.815, 0.24, 0.022, 0.01, 2)], LC.ind, (x) => x > 0 ? 2 : 3, 0.028);
  }
  F([[[0.94, 0.42], [1.14, 0.44], [1.16, 0.54], [0.94, 0.52]]], LINE, -1, { mirror: true, off: 0.012 }); lamp([rrect(1.04, 0.48, 0.13, 0.05, 0.02, 2)], LC.white, 6, 0.02);   // Nebellicht
  F([[[-1.1, 0.37], [1.1, 0.37], [1.16, 0.42], [-1.16, 0.42]]], PLA, 0, { off: 0.016 }); plate(p, 0, 0.56, zF - 0.03, -1, true); p.push(B(0.1, 0.06, 0.03, -0.62, 0.62, zF - 0.01, PLA, 0));
  // ---- Dach: Lampenbügel mit Zusatzscheinwerfern, Druckluftfanfaren, Rundumleuchten, Umrissleuchten
  const top = S.roof[S.roof.length - 1][0], ry = top + 0.1, rz = zF + (o.style === 'scania' ? 1.15 : 1.5);
  p.push(tube([[-0.98, top - 0.22, rz + 0.06], [-0.94, ry, rz], [-0.5, ry + 0.02, rz - 0.03], [0.5, ry + 0.02, rz - 0.03], [0.94, ry, rz], [0.98, top - 0.22, rz + 0.06]], 0.026, CHR, 3, 40, false));
  for (const x of [-0.72, -0.25, 0.25, 0.72]) { p.push(tp(new THREE.SphereGeometry(0.105, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(x, ry + 0.03, rz - 0.07), CHR, 3)); p.push(CZ(0.106, 0.02, x, ry + 0.03, rz - 0.075, CHR, 3, 20)); li.push({ g: new THREE.CylinderGeometry(0.092, 0.092, 0.012, 20).rotateX(Math.PI / 2).translate(x, ry + 0.03, rz - 0.09), c: LC.white, kind: 0 }); }
  for (const s of [1, -1]) { p.push(CY(0.075, 0.03, s * 0.9, top + 0.0, rz + 0.5, PLA, 0, 18)); li.push({ g: new THREE.CylinderGeometry(0.055, 0.062, 0.12, 18).translate(s * 0.9, top + 0.07, rz + 0.5), c: [1, 0.5, 0.05], kind: 6 }); const L = s > 0 ? 0.62 : 0.5; p.push(CZ(0.02, L, s * 0.36, top + 0.07, rz + 0.3, CHR, 3, 12)); p.push(tp(new THREE.CylinderGeometry(0.025, 0.065, 0.14, 18, 1, true).rotateX(Math.PI / 2).scale(1, 1, 1).translate(s * 0.36, top + 0.07, rz + 0.3 - L / 2 - 0.06), CHR, 3)); }
  for (const x of [-0.96, -0.34, 0.34, 0.96]) { const g = P.decal('front', [rrect(x, 3.36, 0.13, 0.035, 0.012, 2)], { off: 0.02, maxLen: 0.3, fit: 0.2 }); if (g.attributes.position.count) li.push({ g, c: LC.mark, kind: 6 }); }
  // ---- Windleitflügel hinter dem Fahrerhaus, Rückwand, Beschriftung
  for (const s of [1, -1]) { const f = extrudeSide([[zB - 0.03, 1.24], [zB + 0.5, 1.24], [zB + 0.52, 3.0], [zB + 0.44, 3.56], [zB - 0.03, 3.7]], 0.035); p.push(tp(f.translate(s * 1.205 - 0.0175, 0, 0), W1, 1)); p.push(B(0.02, 2.2, 0.05, s * 1.2, 2.2, zB + 0.52, PLA, 0)); }
  p.push(plane('B', zB + 0.006, 0, 2.3, 2.1, 2.1, PL2, 0)); p.push(B(0.85, 0.5, 0.16, 0.45, 1.5, zB + 0.1, PLA, 0));
  if (o.name) for (const s of ['R', 'L']) { p.push(text(s, 1.262, o.name[0], s === 'R' ? -(zF + 1.02) : zF + 1.02, 1.56, 0.13, 0.026, o.nameCol || CHR, 5)); p.push(text(s, 1.262, o.name[1], s === 'R' ? -(zF + 1.02) : zF + 1.02, 1.38, 0.07, 0.013, o.nameCol || CHR, 5)); }
  return K;
}

function base(o) {
  const K = sink(), { p, li } = K, { zA, zB, back } = SATTEL;
  // Leiterrahmen, Antriebsachse mit Gelenkwelle, Vorderachse, Luftfederbälge
  for (const s of [1, -1]) { p.push(B(0.07, 0.27, 4.9, s * 0.4, 0.9, -1.5, BLK, 0)); for (const z of [-0.42, 0.42]) p.push(CY(0.14, 0.24, s * 0.52, 0.62, z, PLA, 0, 18)); }
  for (const z of [-3.4, -2.5, -1.5, -0.9, 0.2, 0.9]) p.push(B(0.8, 0.2, 0.08, 0, 0.9, z, BLK, 0)); p.push(CX(0.085, 1.8, 0, 0.52, 0, BLK, 0, 14)); p.push(tp(new THREE.SphereGeometry(0.24, 18, 12).translate(0, 0.52, 0), BLK, 0)); p.push(CZ(0.055, 2.2, 0, 0.66, -1.3, DRK, 0, 12)); p.push(CX(0.07, 1.8, 0, 0.5, zA, BLK, 0, 12)); p.push(RB(0.86, 0.66, 1.5, 0.1, 0, 0.78, -3.5, DRK, 0, 0.05, 3));
  // Sattelplatte: Hufeisenform mit Einfahröffnung nach hinten
  { const sh = new THREE.Shape(); sh.moveTo(-0.46, 0.34); sh.quadraticCurveTo(-0.48, -0.42, 0, -0.44); sh.quadraticCurveTo(0.48, -0.42, 0.46, 0.34); sh.lineTo(0.34, 0.5); sh.lineTo(0.05, 0.08); sh.absarc(0, 0.02, 0.07, 0.8, Math.PI - 0.8, true); sh.lineTo(-0.34, 0.5); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 14 }).rotateX(Math.PI / 2).translate(0, 1.16, -0.6); p.push(tp(g, [0.05, 0.05, 0.052], 3)); for (const s of [1, -1]) p.push(B(0.1, 0.14, 0.3, s * 0.36, 1.05, -0.6, BLK, 0)); }
  p.push(B(0.78, 0.03, 1.0, 0, 1.05, -1.9, [0.42, 0.43, 0.45], 3)); { const q = []; for (let i = 0; i < 9; i++) q.push([[-0.37, 1.48 + i * 0.1], [0.37, 1.48 + i * 0.1], [0.37, 1.5 + i * 0.1], [-0.37, 1.5 + i * 0.1]]); p.push(quads('T', 1.067, q, [0.14, 0.14, 0.15], 3)); }
  // Seitenverkleidung mit Tankdeckel, Trittkante und Seitenleuchten; dahinter Tanks
  for (const s of [1, -1]) {
    p.push(RB(0.1, 0.62, 2.02, 0.045, s * 1.195, 0.76, -1.72, W1, 1, 0.04, 4), RB(0.08, 0.12, 1.98, 0.03, s * 1.2, 0.38, -1.72, PLA, 0, 0.03, 3)); for (const z of [-2.2, -1.25]) p.push(B(0.004, 0.56, 0.012, s * 1.247, 0.76, z, LINE, 0));
    p.push(CX(0.1, 0.02, s * 1.246, 0.9, -1.72, PLA, 0, 22)); p.push(CX(0.052, 0.03, s * 1.25, 0.9, -1.72, s > 0 ? [0.5, 0.5, 0.5] : [0.03, 0.12, 0.5], s > 0 ? 3 : 5, 18)); p.push(RB(0.5, 0.56, 1.7, 0.14, s * 0.88, 0.76, -1.72, [0.5, 0.51, 0.53], 3, 0.06, 4));
    p.push(B(0.34, 0.05, 0.3, s * 1.04, 0.44, zA + 0.8, ALU, 3), B(0.34, 0.05, 0.28, s * 1.04, 0.82, zA + 0.8, ALU, 3), B(0.06, 0.7, 0.3, s * 1.2, 0.7, zA + 0.82, PLA, 0)); for (const z of [-2.5, -1.0]) li.push(LB(0.012, 0.035, 0.09, s * 1.25, 0.56, z, LC.mark, 6));
    // Kotflügel der Antriebsachse (dreiteilig), Spritzlappen, Heck
    p.push(fender(0.6, 0.64, s * 0.94, 0.52, 0, PLA, 0, 20, 0.2, Math.PI - 0.2, 0.03)); p.push(B(0.6, 0.5, 0.018, s * 0.94, 0.42, 0.68, BLK, 0)); p.push(plane('B', 0.691, s * 0.94, 0.5, 0.34, 0.05, [0.7, 0.7, 0.7], 0));
    p.push(RB(0.44, 0.17, 0.09, 0.03, s * 0.92, 0.78, back - 0.03, PLA, 0, 0.02, 2)); li.push(LB(0.15, 0.12, 0.014, s * 1.04, 0.78, back + 0.022, LC.tail, 1), LB(0.09, 0.12, 0.014, s * 0.9, 0.78, back + 0.022, LC.ind, s > 0 ? 2 : 3), LB(0.07, 0.12, 0.014, s * 0.8, 0.78, back + 0.022, LC.tail, 5)); p.push(plane('B', back + 0.018, s * 0.92, 0.67, 0.34, 0.04, RED, 5));
  }
  p.push(B(1.5, 0.14, 0.07, 0, 0.78, back - 0.05, BLK, 0)); plate(p, 0, 0.78, back, 1); p.push(CZ(0.045, 0.16, 0, 0.9, back, STEEL, 3, 14));
  // Wendelleitungen für Luft (rot, gelb) und Strom
  p.push(B(0.5, 0.08, 0.08, 0, 1.46, zB + 0.2, PLA, 0)); if (o.hoses !== false) for (const [x, c] of [[-0.18, [0.55, 0.02, 0.015]], [0, [0.62, 0.42, 0.01]], [0.18, [0.03, 0.03, 0.035]]]) p.push(coil([x, 1.48, zB + 0.24], [x * 1.8, 1.5, -2.24], 7, 0.05, c));
  return K;
}
export const sattel = (o) => ({ cab: cab(o), base: base(o) });
