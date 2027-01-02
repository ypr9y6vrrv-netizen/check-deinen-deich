// Vegetation: Bäume und Büsche – in der Nähe als 3D-Modelle, in der Ferne als Billboards (stufenlos überblendet,
// in großer Entfernung ausgedünnt) –, Grasbüschel rund um die Kamera und eine feine Detailstruktur für den Boden
import * as THREE from 'three';
import { VT, VT_COUNT, VT_ASPECT, GRASS_S } from '../shared/veg.js';
import { junctionHeight } from '../shared/junction.js';
import { M } from '../shared/surf.js';
import { groundLayer } from './surfaces.js';
import { waterIn } from './water.js';
import { hash32 } from '../shared/geo.js';
import { WET } from '../env/wet.js';

// Schneegrenze (m über NN) für das Gelände: hängt von der Breite des Startorts ab (World.reset setzt sie)
export const SNOW_LINE = { value: 2600 };

// Rauschen in Bildschirmkoordinaten für die Überblendung (3D-Modell ↔ Billboard)
const DITHER = 'fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))';
const CELL = 64;      // Raster des Nahbereich-Index (m)
const GC = 8;         // Kantenlänge eines Gras-Chunks (m)
const _wat = { level: 0, depth: 0, dist: 0 };   // Zwischenwert für waterIn

const LEAF = [92, 116, 54], DARKC = [57, 78, 44], PINEC = [74, 96, 58], BIRCHC = [122, 144, 70], OAKC = [82, 102, 50], FRUITC = [98, 122, 60], BUSHC = [86, 110, 54], POPC = [86, 114, 56];
const BARK = [126, 109, 92], BARK2 = [140, 114, 88], PBARK = [148, 116, 94], WBARK = [214, 210, 200];

// ---------------------------------------------------------------- Texturen
function makeAtlas(renderer) {
  const C = 256, S = C * 4;
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d');
  let seed = 12345;
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const P = (i, u, v) => [(i % 4) * C + (u + 0.5) * C, Math.floor(i / 4) * C + (1 - v) * C];
  const col = (c, f, a = 1) => `rgba(${Math.round(Math.min(255, c[0] * f))},${Math.round(Math.min(255, c[1] * f))},${Math.round(Math.min(255, c[2] * f))},${a})`;
  const inCell = (i, fn) => { g.save(); g.beginPath(); g.rect((i % 4) * C, Math.floor(i / 4) * C, C, C); g.clip(); fn(); g.restore(); };
  const trunk = (i, v0, v1, w0, w1, c, bend = 0) => {
    const [ax, ay] = P(i, -w0, v0), [bx, by] = P(i, w0, v0), [cx, cy] = P(i, w1 + bend, v1), [dx, dy] = P(i, -w1 + bend, v1);
    const grd = g.createLinearGradient(ax, 0, bx, 0);
    grd.addColorStop(0, col(c, 0.62)); grd.addColorStop(0.4, col(c, 1.08)); grd.addColorStop(1, col(c, 0.55));
    g.fillStyle = grd; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); g.lineTo(dx, dy); g.closePath(); g.fill();
  };
  const branch = (i, u0, v0, u1, v1, w, c) => { const [ax, ay] = P(i, u0, v0), [bx, by] = P(i, u1, v1); g.strokeStyle = col(c, 0.8); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); };
  // Laubbüschel: kugelige Klumpen, oben heller (Licht), unten und innen dunkler
  const ellipse = (cx, cy, rx, ry, n, r0, r1) => {
    const pts = [];
    for (let j = 0; j < n; j++) {
      const a = R() * 6.283, d = Math.sqrt(R()), rr = r0 + R() * (r1 - r0);
      let u = cx + Math.cos(a) * d * rx, v = cy + Math.sin(a) * d * ry;
      u = Math.max(-0.5 + rr, Math.min(0.5 - rr, u)); v = Math.min(1 - rr, v);
      pts.push([u, v, rr, 0.62 + 0.5 * (v - (cy - ry)) / (2 * ry) + (R() - 0.5) * 0.22 - d * 0.08]);
    }
    return pts;
  };
  const clumps = (i, pts, base, rough = 1) => {
    pts.sort((a, b) => a[1] - b[1]);
    // unsichtbarer Farbsaum (verhindert dunkle Ränder in den Mipmaps)
    for (const [u, v, r] of pts) { const [x, y] = P(i, u, v); g.fillStyle = col(base, 0.8, 0.1); g.beginPath(); g.arc(x, y, r * C * 1.3, 0, 6.283); g.fill(); }
    for (const [u, v, r, l] of pts) {
      const [x, y] = P(i, u, v), rr = r * C;
      const grd = g.createRadialGradient(x - rr * 0.3, y - rr * 0.38, rr * 0.08, x, y, rr);
      grd.addColorStop(0, col(base, l * 1.28)); grd.addColorStop(0.55, col(base, l)); grd.addColorStop(1, col(base, l * 0.6));
      g.fillStyle = grd; g.beginPath();
      for (let j = 0; j <= 11; j++) {
        const a = j / 11 * 6.283, q = rr * (0.8 + R() * 0.32 * rough);
        if (j) g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); else g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      g.closePath(); g.fill();
    }
  };
  const speckle = (i, v0, v1, base, n, s = 2.2) => {
    g.save(); g.globalCompositeOperation = 'source-atop';
    for (let j = 0; j < n; j++) {
      const [x, y] = P(i, R() - 0.5, v0 + R() * (v1 - v0));
      g.fillStyle = col(base, R() < 0.55 ? 0.5 : 1.35, 0.5);
      g.fillRect(x, y, s * (0.6 + R()), s * (0.6 + R()));
    }
    g.restore();
  };
  const holes = (i, v0, v1, n, r = 3) => {
    g.save(); g.globalCompositeOperation = 'destination-out';
    for (let j = 0; j < n; j++) { const [x, y] = P(i, (R() - 0.5) * 0.85, v0 + R() * (v1 - v0)); g.beginPath(); g.arc(x, y, r * (0.5 + R()), 0, 6.283); g.fill(); }
    g.restore();
  };

  // 0 Laubbaum (Buche/Linde/Ahorn)
  inCell(0, () => {
    trunk(0, 0, 0.5, 0.05, 0.028, BARK);
    branch(0, 0, 0.42, -0.2, 0.62, 5, BARK); branch(0, 0, 0.45, 0.22, 0.66, 5, BARK);
    clumps(0, ellipse(0, 0.63, 0.38, 0.33, 95, 0.07, 0.13), LEAF);
    speckle(0, 0.25, 1, LEAF, 900); holes(0, 0.35, 0.95, 14, 3);
  });
  // 1 Fichte/Tanne: hängende Astetagen
  inCell(1, () => {
    trunk(1, 0, 0.25, 0.06, 0.035, BARK);
    const tiers = 24;
    for (let t = 0; t < tiers; t++) {
      const v = 0.06 + t / tiers * 0.9, w = 0.47 * Math.pow(1 - (v - 0.04) / 0.97, 0.92) + 0.03 + (R() - 0.5) * 0.04;
      const l = 0.72 + 0.4 * t / tiers + (R() - 0.5) * 0.14;
      const [tx, ty] = P(1, 0, v + 0.075), [rx, ry] = P(1, w, v - 0.03), [lx, ly] = P(1, -w, v - 0.03);
      const grd = g.createLinearGradient(0, ty, 0, ry); grd.addColorStop(0, col(DARKC, l * 1.25)); grd.addColorStop(1, col(DARKC, l * 0.7));
      g.fillStyle = grd; g.beginPath(); g.moveTo(tx, ty); g.lineTo(rx, ry);
      for (let q = 1; q < 8; q++) { const [bx, by] = P(1, w - q / 8 * 2 * w, v - 0.012 - R() * 0.02); g.lineTo(bx, by); }
      g.lineTo(lx, ly); g.closePath(); g.fill();
    }
    speckle(1, 0.05, 1, DARKC, 500);
  });
  // 2 Kiefer: langer, rötlicher Stamm, flache Krone
  inCell(2, () => {
    trunk(2, 0, 0.84, 0.045, 0.024, PBARK, 0.02);
    branch(2, 0.01, 0.7, -0.22, 0.8, 4, PBARK); branch(2, 0.015, 0.76, 0.2, 0.86, 4, PBARK);
    clumps(2, [...ellipse(-0.14, 0.8, 0.22, 0.09, 26, 0.06, 0.11), ...ellipse(0.16, 0.87, 0.2, 0.08, 22, 0.06, 0.1), ...ellipse(0.02, 0.7, 0.16, 0.06, 12, 0.05, 0.08)], PINEC);
    speckle(2, 0.6, 1, PINEC, 450);
  });
  // 3 Birke: weißer Stamm, lockere, helle Krone
  inCell(3, () => {
    trunk(3, 0, 0.94, 0.04, 0.014, WBARK, 0.03);
    g.fillStyle = 'rgba(40,36,34,0.85)';
    for (let j = 0; j < 22; j++) { const v = R() * 0.9, [x, y] = P(3, (R() - 0.5) * 0.05 + v * 0.03, v); g.fillRect(x - 5, y, 6 + R() * 6, 2); }
    clumps(3, ellipse(0.02, 0.64, 0.36, 0.33, 120, 0.035, 0.08), BIRCHC, 1.4);
    speckle(3, 0.3, 1, BIRCHC, 700); holes(3, 0.35, 0.97, 45, 4);
  });
  // 4 Pappel: säulenförmig
  inCell(4, () => {
    trunk(4, 0, 0.22, 0.09, 0.05, BARK);
    clumps(4, ellipse(0, 0.56, 0.34, 0.42, 90, 0.08, 0.15), POPC);
    speckle(4, 0.1, 1, POPC, 700);
  });
  // 5 Busch
  inCell(5, () => {
    clumps(5, ellipse(0, 0.4, 0.38, 0.36, 80, 0.08, 0.15), BUSHC);
    speckle(5, 0, 0.95, BUSHC, 800); holes(5, 0.2, 0.85, 10, 3);
  });
  // 6 Eiche: kräftiger Stamm, breite, unregelmäßige Krone
  inCell(6, () => {
    trunk(6, 0, 0.42, 0.06, 0.04, [82, 70, 58]);
    branch(6, 0, 0.38, -0.3, 0.55, 7, BARK); branch(6, 0, 0.4, 0.28, 0.6, 7, BARK); branch(6, 0, 0.42, 0.05, 0.7, 6, BARK);
    clumps(6, [...ellipse(-0.2, 0.6, 0.2, 0.17, 35, 0.07, 0.12), ...ellipse(0.2, 0.62, 0.2, 0.18, 35, 0.07, 0.12), ...ellipse(0, 0.76, 0.26, 0.15, 40, 0.07, 0.12)], OAKC, 1.2);
    speckle(6, 0.3, 1, OAKC, 800); holes(6, 0.4, 0.95, 16, 4);
  });
  // 7 Obstbaum
  inCell(7, () => {
    trunk(7, 0, 0.4, 0.07, 0.045, BARK2);
    branch(7, 0, 0.36, -0.25, 0.55, 6, BARK2); branch(7, 0, 0.36, 0.25, 0.55, 6, BARK2);
    clumps(7, ellipse(0, 0.66, 0.38, 0.28, 80, 0.07, 0.12), FRUITC);
    speckle(7, 0.3, 1, FRUITC, 700); holes(7, 0.4, 0.95, 14, 3);
  });
  // 8–11 Grasbüschel (normal, dicht, mit Blüten, trocken)
  const tuft = (i, n, base, h0, h1, flowers) => {
    g.fillStyle = col(base, 0.7, 0.08); g.fillRect((i % 4) * C, Math.floor(i / 4) * C + C * 0.15, C, C * 0.85);
    for (let j = 0; j < n; j++) {
      const x0 = (R() - 0.5) * 0.4, h = h0 + R() * (h1 - h0);
      const lean = Math.max(-0.45 - x0, Math.min(0.45 - x0, (R() - 0.5) * 0.6 + x0 * 0.8));
      const [ax, ay] = P(i, x0, 0), [bx, by] = P(i, x0 + lean, h), [cx, cy] = P(i, x0 + lean * 0.3, h * 0.6);
      const w = 2.2 + R() * 3.2, l = 0.55 + R() * 0.75;
      const grd = g.createLinearGradient(0, ay, 0, by); grd.addColorStop(0, col(base, l * 0.78)); grd.addColorStop(1, col(base, l * 1.18));
      g.fillStyle = grd; g.beginPath(); g.moveTo(ax - w / 2, ay); g.quadraticCurveTo(cx - w / 4, cy, bx, by); g.quadraticCurveTo(cx + w / 4, cy, ax + w / 2, ay); g.closePath(); g.fill();
      if (flowers && R() < 0.35) {
        const fc = R() < 0.5 ? '#f4f1e6' : R() < 0.6 ? '#f2d33c' : '#b07ad8';
        g.fillStyle = fc; g.beginPath(); g.arc(bx, by, 3 + R() * 3, 0, 6.283); g.fill();
      }
    }
  };
  inCell(8, () => tuft(8, 90, [114, 131, 80], 0.45, 0.98, false));
  inCell(9, () => tuft(9, 120, [106, 123, 75], 0.3, 0.75, false));
  inCell(10, () => tuft(10, 80, [110, 128, 78], 0.4, 0.95, true));
  inCell(11, () => tuft(11, 90, [150, 140, 84], 0.5, 1.0, false));
  // 12 Blattbüschel, 14 Birkenlaub (Karten der 3D-Kronen)
  const cluster = (i, n, l0, l1, base, spread) => {
    const [x0, y0] = P(i, -0.5, 1), mx = x0 + C / 2, my = y0 + C / 2;
    g.fillStyle = col(base, 0.75, 0.1); g.beginPath(); g.arc(mx, my, C * 0.47, 0, 6.283); g.fill();
    // Zweige vom Ansatz (unten) nach außen, daran die Blätter in Gruppen
    const tw = [];
    g.strokeStyle = 'rgba(70,58,44,0.95)'; g.lineCap = 'round';
    for (let q = 0; q < 15; q++) { const a = q / 15 * 6.283 + R() * 0.4, l = C * spread * (0.75 + R() * 0.35), bx = mx + Math.cos(a) * l * 0.12, by = my + Math.sin(a) * l * 0.12, ex = mx + Math.cos(a) * l, ey = my + Math.sin(a) * l; g.lineWidth = 1.6; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo((bx + ex) / 2 + (R() - 0.5) * 20, (by + ey) / 2 + (R() - 0.5) * 20, ex, ey); g.stroke(); tw.push([bx, by, ex, ey]); }
    for (let j = 0; j < n; j++) {
      const q = tw[Math.floor(R() * tw.length)], t = 0.12 + Math.pow(R(), 0.75) * 0.92, sp = C * 0.075 * (0.5 + t * 0.7);
      const x = q[0] + (q[2] - q[0]) * t + (R() - 0.5) * 2 * sp, y = q[1] + (q[3] - q[1]) * t + (R() - 0.5) * 2 * sp;
      const L = (l0 + R() * (l1 - l0)) * C, rot = Math.atan2(q[3] - q[1], q[2] - q[0]) + (R() - 0.5) * 2.2;
      const sh = 0.72 + 0.42 * j / n + (R() - 0.5) * 0.34, yel = R() < 0.12 ? 1.12 : 1;
      g.save(); g.translate(x, y); g.rotate(rot);
      const cc = [base[0] * yel, base[1], base[2] * (2 - yel)], grd = g.createLinearGradient(0, -L * 0.22, 0, L * 0.22); grd.addColorStop(0, col(cc, sh * 1.18)); grd.addColorStop(0.48, col(cc, sh)); grd.addColorStop(0.52, col(cc, sh * 0.82)); grd.addColorStop(1, col(cc, sh * 0.92));
      g.fillStyle = grd; g.beginPath(); g.ellipse(0, 0, L / 2, L * 0.27, 0, 0, 6.283); g.fill();
      g.restore();
    }
  };
  inCell(12, () => cluster(12, 560, 0.036, 0.062, LEAF, 0.42));
  inCell(14, () => cluster(14, 520, 0.026, 0.044, BIRCHC, 0.43));
  // 13 Nadelzweig (waagerecht, Stamm links)
  inCell(13, () => {
    const [x0, y0] = P(13, -0.5, 1);
    g.fillStyle = col(DARKC, 0.9, 0.1); g.beginPath(); g.ellipse(x0 + C / 2, y0 + C / 2, C * 0.48, C * 0.3, 0, 0, 6.283); g.fill();
    const stemY = (t) => y0 + C * (0.5 + 0.06 * t * t);
    // Holz zuerst und dünn: Die Nadeln decken es fast ganz zu
    g.strokeStyle = col(BARK, 0.5); g.lineCap = 'round'; for (let t = 0; t < 1; t += 0.1) { g.lineWidth = 2.6 - 1.7 * t; g.beginPath(); g.moveTo(x0 + C * (0.02 + t * 0.95), stemY(t)); g.lineTo(x0 + C * (0.02 + (t + 0.1) * 0.95), stemY(t + 0.1)); g.stroke(); }
    // Seitenzweige mit Nadeln, dazwischen Luft
    for (let side = -1; side <= 1; side += 2) for (let j = 0; j < 12; j++) {
      const t = 0.03 + (j + R() * 0.35) / 12 * 0.93, bx = x0 + C * (0.02 + t * 0.92), by = stemY(t), len = C * (0.4 - 0.29 * t) * (0.86 + R() * 0.22), a = side * (0.92 + R() * 0.22), ca = Math.cos(a), sa = Math.sin(a), l0 = 0.8 + R() * 0.45 + (side < 0 ? 0.14 : -0.06);
      g.strokeStyle = col(BARK, 0.45); g.lineWidth = 1; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + ca * len * 0.85, by + sa * len * 0.85); g.stroke();
      for (let q = 0; q < len; q += 1.9) { const px = bx + ca * q, py = by + sa * q + q * q / len * 0.05, nl = 8.5 * (1 - 0.45 * q / len) * (0.8 + R() * 0.4); for (const w of [-1, 1]) { const b = a + w * (0.75 + R() * 0.3); g.strokeStyle = col(DARKC, l0 * (0.82 + R() * 0.4)); g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * nl, py + Math.sin(b) * nl); g.stroke(); } }
    }
    for (let q = 0; q < 90; q++) { const t = R(), px = x0 + C * (0.03 + t * 0.94), py = stemY(t), b = (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.6), nl = 7 + R() * 5; g.strokeStyle = col(DARKC, 0.75 + R() * 0.5); g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * nl, py + Math.sin(b) * nl); g.stroke(); }
  });
  // 15 links Rinde (hell, wird eingefärbt), rechts Vollfläche
  inCell(15, () => {
    const [x0, y0] = P(15, -0.5, 1);
    g.save(); g.beginPath(); g.rect(x0 + 3, y0 + 1, C / 2 - 6, C - 2); g.clip();
    g.fillStyle = '#a49c90'; g.fillRect(x0, y0, C / 2, C);
    // Borke: lange, senkrechte Furchen und helle Grate, dazwischen kurze Querrisse
    const vein = (n, len, w0, w1, dark, a) => { for (let q = 0; q < n; q++) {
      let x = x0 + R() * C / 2, y = y0 + (R() * 1.2 - 0.2) * C; const L = C * len * (0.5 + R()), l = dark ? 62 + R() * 40 : 196 + R() * 46;
      g.strokeStyle = `rgba(${Math.round(l)},${Math.round(l * 0.95)},${Math.round(l * 0.88)},${a * (0.6 + R() * 0.4)})`; g.lineWidth = w0 + R() * (w1 - w0); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y);
      for (let d = 0; d < L; d += 7) { x += (R() - 0.5) * 3.4; y += 7; g.lineTo(x, y); } g.stroke();
    } };
    vein(70, 0.4, 3, 6, false, 0.5); vein(95, 0.36, 1.4, 3.4, true, 0.75); vein(120, 0.16, 0.8, 1.6, true, 0.6); vein(80, 0.14, 0.8, 1.8, false, 0.5);
    g.strokeStyle = 'rgba(70,62,54,0.5)'; for (let q = 0; q < 70; q++) { const x = x0 + R() * C / 2, y = y0 + R() * C; g.lineWidth = 0.8 + R(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 + R() * 7, y + (R() - 0.5) * 4); g.stroke(); }
    g.restore();
    g.fillStyle = '#d0d0d0'; g.fillRect(x0 + C / 2 + 4, y0 + 4, C / 2 - 8, C - 8);
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  t.mipmaps = leafMips(cv, C); t.generateMipmaps = false;
  return t;
}

// Verkleinerungsstufen des Blattatlas selbst gerechnet: In jeder Stufe zeigt jedes Feld gleich viel Laub wie im Original.
// Die Grafikkarte mittelt die Deckung weg, dann sind Nadeln und Blätter schon in 50 m Entfernung kahl.
function leafMips(cv, C) {
  let W = cv.width, src = cv.getContext('2d').getImageData(0, 0, W, W).data; const n = cv.width / C, out = [cv], lin = new Float32Array(256), hist = new Uint32Array(1024), want = new Float32Array(n * n);
  for (let i = 0; i < 256; i++) lin[i] = i <= 10 ? i / 255 / 12.92 : Math.pow((i / 255 + 0.055) / 1.055, 2.4);
  const srgb = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055), cut = (f) => (f < 8 ? 0.42 : f < 12 ? 0.45 : 0.5) * 255;   // Schwellen wie alphaTest der Materialien
  for (let f = 0; f < n * n; f++) { const x0 = f % n * C, y0 = Math.floor(f / n) * C, c = cut(f); let k = 0; for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) if (src[((y0 + y) * W + x0 + x) * 4 + 3] >= c) k++; want[f] = k / (C * C); }
  let P = new Float32Array(W * W * 4); for (let i = 0; i < W * W * 4; i += 4) { const a = src[i + 3], w = a + 0.5; P[i] = lin[src[i]] * w; P[i + 1] = lin[src[i + 1]] * w; P[i + 2] = lin[src[i + 2]] * w; P[i + 3] = a; }
  while (W > 1) {
    const w = W / 2, Q = new Float32Array(w * w * 4), img = new ImageData(w, w), D = img.data, c = w / n;
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) for (let k = 0, i = (y * 2 * W + x * 2) * 4, o = (y * w + x) * 4; k < 4; k++) Q[o + k] = (P[i + k] + P[i + 4 + k] + P[i + W * 4 + k] + P[i + W * 4 + 4 + k]) / 4;
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, a = Q[o + 3] + 0.5; for (let k = 0; k < 3; k++) D[o + k] = srgb(Q[o + k] / a); D[o + 3] = Q[o + 3]; }
    if (c >= 2) for (let f = 0; f < n * n; f++) {   // Schwelle suchen, die gleich viele Punkte stehen lässt, und die Deckung so anheben, dass sie auf dem alphaTest liegt
      const x0 = f % n * c, y0 = Math.floor(f / n) * c, need = Math.max(1, want[f] * c * c); hist.fill(0);
      for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) hist[Math.min(1023, Math.round(Q[((y0 + y) * w + x0 + x) * 4 + 3] * 4))]++;
      let q = 1023, k = 0; while (q > 40 && (k += hist[q]) < need) q--; const up = Math.min(4, Math.max(1, cut(f) * 4 / q * 1.02));
      if (up > 1) for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) { const o = ((y0 + y) * w + x0 + x) * 4 + 3; D[o] = Math.min(255, Q[o] * up); }
    }
    out.push(img); P = Q; W = w;
  }
  return out;
}

// Bodendetail: R = feine Grasstruktur (4 m Periode), B = großflächige Variation (64 m)
function makeDetailTex(renderer) {
  const S = 256, d = new Uint8Array(S * S * 4);
  const vn = (x, y, f, seed) => {
    const fx = x / S * f, fy = y / S * f, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
    const h = (a, b) => hash32(((a % f) + f) % f, ((b % f) + f) % f, seed);
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    return (h(ix, iy) * (1 - sx) + h(ix + 1, iy) * sx) * (1 - sy) + (h(ix, iy + 1) * (1 - sx) + h(ix + 1, iy + 1) * sx) * sy;
  };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    const fine = vn(x, y, 32, 1) * 0.35 + vn(x, y, 64, 2) * 0.25 + hash32(x, y, 3) * 0.4;
    const mac = vn(x, y, 4, 4) * 0.55 + vn(x, y, 8, 5) * 0.3 + vn(x, y, 16, 6) * 0.15;
    d[i] = Math.round(fine * 255); d[i + 1] = Math.round(vn(x, y, 16, 7) * 255); d[i + 2] = Math.round(mac * 255); d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- 3D-Modelle (Höhe 1, Skalierung = Baumhöhe)
// UV-Bereiche im Atlas: Blattbüschel (12), Nadelzweig (13), Birkenlaub (14), Rinde/Vollfläche (15)
const UVC = (c, inset = 0.004) => { const u0 = (c % 4) / 4, v0 = (3 - Math.floor(c / 4)) / 4; return [u0 + inset, v0 + inset, u0 + 0.25 - inset, v0 + 0.25 - inset]; };
const UV_BARK = [0.755, 0.005, 0.868, 0.245], UV_SOLID = [0.885, 0.01, 0.99, 0.24];
function srgbToLin(c) { return c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); }

class GeoBuilder {
  constructor() { this.p = []; this.n = []; this.c = []; this.uv = []; this.i = []; }
  v(x, y, z, nx, ny, nz, r, g, b, u, w) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(r, g, b); this.uv.push(u, w); return this.p.length / 3 - 1; }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
  // Stamm/Ast als Kegelstumpf (Rinde)
  // base: Hauptstamm mit Wurzelanlauf, die Rinde liegt dreimal (gespiegelt) übereinander
  stem(x0, y0, z0, x1, y1, z1, r0, r1, col, seg = 6, base = y0 === 0) {
    const lc = srgbToLin(col), ax = x1 - x0, ay = y1 - y0, az = z1 - z0, L = Math.hypot(ax, ay, az);
    const d = [ax / L, ay / L, az / L];
    let t1 = Math.abs(d[1]) < 0.9 ? [d[2], 0, -d[0]] : [1, 0, 0];
    let l = Math.hypot(...t1); t1 = t1.map(q => q / l);
    const t2 = [d[1] * t1[2] - d[2] * t1[1], d[2] * t1[0] - d[0] * t1[2], d[0] * t1[1] - d[1] * t1[0]];
    const [u0, v0, u1, v1] = UV_BARK, b = this.p.length / 3, T = base ? [0, 0.045, 1 / 3, 2 / 3, 1] : [0, 1], N = T.length;
    for (let s = 0; s <= seg; s++) {
      const a = s / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const nx = t1[0] * ca + t2[0] * sa, ny = t1[1] * ca + t2[1] * sa, nz = t1[2] * ca + t2[2] * sa;
      const u = u0 + (u1 - u0) * s / seg;
      T.forEach((t, q) => {
        const r = (r0 + (r1 - r0) * t) * (base && !q ? 1.45 + 0.35 * Math.cos(a * 3) : base && q === 1 ? 1.06 : 1), w = base ? t * 3 : t, v = v0 + (v1 - v0) * (w % 2 > 1 ? 2 - w % 2 : w % 2), k = 0.72 + 0.28 * t;
        this.v(x0 + ax * t + nx * r, y0 + ay * t + ny * r, z0 + az * t + nz * r, nx, ny, nz, lc[0] * k, lc[1] * k, lc[2] * k, u, v);
      });
    }
    for (let s = 0; s < seg; s++) for (let q = 0; q < N - 1; q++) { const a = b + s * N + q; this.i.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); }
  }
  // dunkles, geschlossenes Innenvolumen der Krone (damit sie nicht durchsichtig wirkt)
  // cell: Blattfeld des Atlas, aus dessen dichter Mitte das Laub auf den Flächen stammt (sonst einfarbig)
  core(cx, cy, cz, rx, ry, rz, col, f = 0.74, cell = -1) {
    const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, lc = srgbToLin(col), b = this.p.length / 3;
    const [u0, v0, u1, v1] = cell < 0 ? UV_SOLID : UVC(cell), um = (u0 + u1) / 2, vm = (v0 + v1) / 2, q = cell < 0 ? 0 : (u1 - u0) * 0.24;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (0.38 + 0.62 * (y + 1) / 2) * f, w = i % 3 * 2.0944 + Math.floor(i / 3) * 1.9;   // unten flach und dunkel: von unten soll kein „Ei“ aus der Krone ragen
      this.v(cx + x * rx, cy + y * ry * (y < 0 ? 0.35 : 1), cz + z * rz, x, y * 0.8 + 0.3, z, lc[0] * k, lc[1] * k, lc[2] * k, um + Math.cos(w) * q, vm + Math.sin(w) * q);
    }
    for (let i = 0; i < p.count; i++) this.i.push(b + i);
    g.dispose();
  }
  // Viereck mit Textur aus dem Atlas, Normale = Beleuchtungsrichtung (kugelig um die Krone)
  card(c, t1, t2, nrm, uv, col) {
    const b = this.p.length / 3, [u0, v0, u1, v1] = uv;
    const P = [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]];
    for (const [a, q, u, w] of P) this.v(c[0] + t1[0] * a + t2[0] * q, c[1] + t1[1] * a + t2[1] * q, c[2] + t1[2] * a + t2[2] * q, nrm[0], nrm[1], nrm[2], col[0], col[1], col[2], u, w);
    this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  // Laubkrone aus Blattbüschel-Karten, gleichmäßig auf einem Ellipsoid verteilt
  foliage(cx, cy, cz, rx, ry, rz, n, size, cell, col, seed, lo = 0.2) {
    const lc = srgbToLin(col), uv = UVC(cell);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, phi = Math.acos(1 - 2 * t * (1 - lo * 0.5)), th = k * 2.39996 + seed * 1.7;
      const dx = Math.sin(phi) * Math.cos(th), dy = Math.cos(phi), dz = Math.sin(phi) * Math.sin(th);
      const h1 = hash32(k, seed, 1), h2 = hash32(k, seed, 2), h3 = hash32(k, seed, 3);
      const rr = 0.68 + h1 * 0.3;
      const c = [cx + dx * rx * rr, cy + dy * ry * rr, cz + dz * rz * rr];
      // Ausrichtung: nach außen gewandt, zufällig verkippt
      let nx = dx + (h2 - 0.5) * 1.1, ny = dy * 0.7 + 0.35 + (h3 - 0.5) * 0.8, nz = dz + (hash32(k, seed, 4) - 0.5) * 1.1;
      let l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      let a1 = [nz, 0, -nx]; l = Math.hypot(a1[0], a1[2]) || 1; a1 = [a1[0] / l, 0, a1[2] / l];
      const a2 = [ny * a1[2] - nz * a1[1], nz * a1[0] - nx * a1[2], nx * a1[1] - ny * a1[0]];
      const rot = hash32(k, seed, 5) * 6.283, cr = Math.cos(rot), sr = Math.sin(rot);
      const s = size * (0.8 + hash32(k, seed, 6) * 0.45) / 2;
      const t1 = [(a1[0] * cr + a2[0] * sr) * s, (a1[1] * cr + a2[1] * sr) * s, (a1[2] * cr + a2[2] * sr) * s];
      const t2 = [(-a1[0] * sr + a2[0] * cr) * s, (-a1[1] * sr + a2[1] * cr) * s, (-a1[2] * sr + a2[2] * cr) * s];
      const ln = Math.hypot(dx, dy * 0.8 + 0.3, dz);
      const ao = (0.55 + 0.45 * (dy + 1) / 2) * (0.75 + 0.25 * rr) * (0.9 + h3 * 0.2);
      this.card(c, t1, t2, [dx / ln, (dy * 0.8 + 0.3) / ln, dz / ln], uv, [lc[0] * ao, lc[1] * ao, lc[2] * ao]);
    }
  }
  // Fichtenetage: Zweige radial vom Stamm, hängend
  tier(y, r, droop, n, col, seed, cell = 13, wide = 0.42, dim = 1) {
    const lc = srgbToLin(col), uv = UVC(cell);
    for (let j = 0; j < n; j++) {
      const a = j / n * 6.283 + seed * 0.77 + hash32(j, seed, 9) * 0.5, ca = Math.cos(a), sa = Math.sin(a);
      const len = r * (0.85 + hash32(j, seed, 3) * 0.3), dr = droop * (0.8 + hash32(j, seed, 4) * 0.4);
      // Längsachse: vom Stamm nach außen und unten, Querachse waagerecht
      let lx = ca, ly = -dr / len, lz = sa; const ll = Math.hypot(lx, ly, lz); lx /= ll; ly /= ll; lz /= ll;
      const w = len * wide;
      const c = [ca * len * 0.5, y - dr * 0.5, sa * len * 0.5];
      const t1 = [lx * len * 0.5, ly * len * 0.5, lz * len * 0.5], t2 = [-sa * w, 0.05 * w, ca * w];
      const nl = Math.hypot(ca * 0.5, 0.85, sa * 0.5), ao = (0.7 + 0.3 * hash32(j, seed, 5)) * dim;
      this.card(c, t1, t2, [ca * 0.5 / nl, 0.85 / nl, sa * 0.5 / nl], uv, [lc[0] * ao, lc[1] * ao, lc[2] * ao]);
    }
  }
}

const W1 = [255, 255, 255];
function makeTreeGeos() {
  const G = [];
  let b = new GeoBuilder();
  // Laubbaum
  b.stem(0, 0, 0, 0.01, 0.55, 0, 0.028, 0.014, BARK);
  b.stem(0, 0.4, 0, -0.14, 0.62, 0.06, 0.012, 0.005, BARK); b.stem(0, 0.42, 0, 0.13, 0.64, -0.05, 0.012, 0.005, BARK);
  for (const [x, y, z, r, s] of [[0, 0.63, 0, 0.27, 1], [0.15, 0.53, 0.07, 0.17, 2], [-0.13, 0.55, -0.1, 0.17, 3], [0.02, 0.79, -0.04, 0.16, 4]]) {
    b.core(x, y, z, r * 0.62, r * 0.55, r * 0.62, W1, 0.62, 12);
    b.foliage(x, y, z, r, r * 0.9, r, Math.round(16 + r * 90), r * 0.92, 12, W1, s);
  }
  G[VT.BROAD] = b.geo();
  // Fichte: Etagen aus benadelten Zweigen; innen Zweigbüschel, um den Stamm eine schmale Ansicht des ganzen Baums
  b = new GeoBuilder();
  b.stem(0, 0, 0, 0, 0.93, 0, 0.017, 0.0015, BARK);
  for (let q = 0; q < 3; q++) { const w = q / 3 * Math.PI + 0.3, c = Math.cos(w), d = Math.sin(w); b.card([0, 0.5, 0], [c * 0.045, 0, d * 0.045], [0, 0.42, 0], [-d * 0.3, 0.9, c * 0.3], UVC(1), srgbToLin([236, 240, 226])); }
  for (let t = 0; t < 16; t++) {
    const y = 0.12 + t * 0.0545, r = 0.215 * Math.pow(1 - (y - 0.1) / 0.92, 0.95) + 0.022;
    b.tier(y, r, r * 0.42, Math.max(5, Math.round(12 - t * 0.42)), W1, t + 1, 13, 0.31);
    if (t < 12) b.tier(y - 0.022, r * 0.62, r * 0.2, 6, W1, t + 41, 13, 0.4, 0.72);   // kürzere Zweige dazwischen
  }
  for (let q = 0; q < 13; q++) { const y = 0.17 + q * 0.061, r = 0.15 * (1 - (y - 0.1) / 0.95) + 0.012; b.foliage(0, y, 0, r, 0.045, r, q < 5 ? 6 : 8, r * 1.45 + 0.012, 13, W1, 51 + q, 0.6); }   // gekippte Büschel: von der Seite sind die Etagen sonst nur Striche
  b.tier(0.955, 0.045, 0.04, 5, W1, 31);
  for (const [c, d] of [[1, 0], [0, 1]]) b.card([0, 0.95, 0], [0, 0.05, 0], [c * 0.024, 0, d * 0.024], [d * 0.4, 0.9, c * 0.4], UVC(13), srgbToLin(W1));   // Spitzentrieb
  G[VT.SPRUCE] = b.geo();
  // Kiefer
  b = new GeoBuilder();
  b.stem(0, 0, 0, 0.03, 0.84, 0, 0.022, 0.009, PBARK);
  b.stem(0.02, 0.66, 0, -0.14, 0.78, 0.04, 0.008, 0.004, PBARK); b.stem(0.025, 0.72, 0, 0.13, 0.85, -0.04, 0.008, 0.004, PBARK);
  for (const [x, y, z, r, s] of [[-0.1, 0.79, 0.03, 0.15, 5], [0.11, 0.86, -0.05, 0.14, 6], [0.02, 0.92, 0.04, 0.12, 7], [-0.01, 0.7, -0.08, 0.11, 8], [0.04, 0.8, 0.09, 0.12, 28]]) {
    b.core(x, y, z, r * 0.4, r * 0.2, r * 0.4, PINEC, 0.72);
    b.foliage(x, y, z, r, r * 0.5, r, 17, r * 0.85, 13, W1, s, 0.6);
  }
  G[VT.PINE] = b.geo();
  // Birke
  b = new GeoBuilder();
  b.stem(0, 0, 0, 0.025, 0.86, 0, 0.016, 0.004, WBARK);
  for (const [x, y, z, r, ry, s] of [[0.01, 0.6, 0, 0.17, 0.22, 9], [0.06, 0.73, 0.04, 0.13, 0.16, 10], [-0.07, 0.48, -0.05, 0.12, 0.13, 11], [0.01, 0.85, 0.01, 0.075, 0.13, 27]]) {
    b.foliage(x, y, z, r * 0.55, ry * 0.6, r * 0.55, 7, r * 0.95, 14, [176, 176, 170], s + 40, 0);   // lichte Krone: innen dunklere Zweige statt eines Kerns
    b.foliage(x, y, z, r, ry, r, Math.round(18 + r * 150), r * 0.84, 14, W1, s, 0);
  }
  G[VT.BIRCH] = b.geo();
  // Pappel
  b = new GeoBuilder();
  b.stem(0, 0, 0, 0, 0.9, 0, 0.022, 0.006, BARK);
  for (const [y, r, ry, n, q] of [[0.27, 0.085, 0.15, 24, 12], [0.43, 0.115, 0.18, 34, 13], [0.61, 0.105, 0.18, 32, 14], [0.77, 0.075, 0.15, 22, 15], [0.89, 0.04, 0.1, 10, 16]]) {   // schmale Säule, innen dunklere Zweige statt eines Kerns
    b.foliage(0, y, 0, r * 0.4, ry * 0.8, r * 0.4, 6, 0.13, 12, [158, 166, 146], q + 40, 0);
    b.foliage((q % 3 - 1) * 0.012, y, (q % 2 - 0.5) * 0.02, r, ry, r, n, 0.05 + r * 0.72, 12, W1, q, 0);
  }
  G[VT.POPLAR] = b.geo();
  // Busch
  b = new GeoBuilder();
  for (const [x, y, z, rx, ry, s] of [[0, 0.46, 0, 0.52, 0.5, 14], [0.36, 0.34, 0.2, 0.36, 0.34, 15], [-0.32, 0.36, -0.16, 0.38, 0.36, 16]]) {
    b.core(x, y * 0.9, z, rx * 0.65, ry * 0.6, rx * 0.65, W1, 0.62, 12);
    b.foliage(x, y, z, rx, ry, rx, Math.round(8 + rx * 22), rx * 0.95, 12, W1, s, 0.6);
  }
  G[VT.BUSH] = b.geo();
  // Eiche
  b = new GeoBuilder();
  b.stem(0, 0, 0, 0, 0.46, 0, 0.042, 0.026, [82, 70, 58]);
  b.stem(0, 0.36, 0, -0.24, 0.55, -0.08, 0.018, 0.008, BARK); b.stem(0, 0.38, 0, 0.24, 0.53, 0.1, 0.018, 0.008, BARK);
  for (const [x, y, z, r, ry, s] of [[0, 0.62, 0, 0.3, 0.21, 17], [0.23, 0.53, 0.12, 0.2, 0.15, 18], [-0.21, 0.56, -0.12, 0.21, 0.16, 19], [0.05, 0.76, -0.08, 0.2, 0.13, 20], [-0.1, 0.5, 0.2, 0.18, 0.13, 21]]) {
    b.core(x, y, z, r * 0.62, ry * 0.6, r * 0.62, [236, 236, 224], 0.62, 12);
    b.foliage(x, y, z, r, ry, r, Math.round(12 + r * 78), r * 0.84, 12, [236, 236, 224], s);
  }
  G[VT.OAK] = b.geo();
  // Obstbaum
  b = new GeoBuilder();
  b.stem(0, 0, 0, 0, 0.42, 0, 0.05, 0.032, BARK2);
  b.stem(0, 0.35, 0, -0.22, 0.56, 0.05, 0.02, 0.01, BARK2); b.stem(0, 0.35, 0, 0.2, 0.58, -0.06, 0.02, 0.01, BARK2);
  for (const [x, y, z, r, ry, s] of [[0, 0.65, 0, 0.42, 0.29, 22], [0.2, 0.56, 0.1, 0.25, 0.19, 23]]) {
    b.core(x, y, z, r * 0.6, ry * 0.6, r * 0.6, [255, 255, 236], 0.62, 12);
    b.foliage(x, y, z, r, ry, r, Math.round(10 + r * 45), r * 0.75, 12, [255, 255, 236], s);
  }
  G[VT.FRUIT] = b.geo();
  return G;
}

function grassGeo() {
  const pos = [], uv = [], nor = [], idx = [];
  for (let q = 0; q < 3; q++) {
    const a = q * Math.PI / 3, c = Math.cos(a) * 0.5, s = Math.sin(a) * 0.5, b = pos.length / 3;
    pos.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 1, -s);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    for (let k = 0; k < 4; k++) nor.push(0, 1, 0);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------- Materialien
// Blattwerk spiegelt den Himmel kaum: ohne diese Dämpfung wirken Bäume bei tiefem Licht weißlich und nachts bläulich
const MATT = ['#include <lights_physical_fragment>', `#include <lights_physical_fragment>
material.specularColor *= 0.3; material.specularColorBlended *= 0.3; material.specularF90 = 0.2;`];
function billboardMaterial(atlas, U) {
  const m = new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.92, metalness: 0, alphaTest: 0.42, side: THREE.DoubleSide });
  m.alphaToCoverage = true;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uNear: U.uNear, uNearB: U.uNearB, uFadeW: U.uFadeW, uThin: U.uThin, uTime: U.uTime });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 iPos;
attribute vec4 iDat;
uniform float uNear, uNearB, uFadeW, uThin, uTime;
varying float vFade;
varying vec3 vTint;
const float ASP[8] = float[8](${VT_ASPECT.map(f => f.toFixed(3)).join(', ')});`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>
int bbT = int(iDat.x + 0.5);
vec3 bbTo = (cameraPosition - modelMatrix[3].xyz) - iPos.xyz;
float bbD = length(bbTo.xz);
vFade = clamp((bbD - (bbT == 5 ? uNearB : uNear)) / uFadeW, 0.0, 1.0);
float bbKeep = clamp(pow(uThin / max(bbD, 1.0), 1.5), 0.25, 1.0);
float bbGrow = min(inversesqrt(bbKeep), 1.6);
bool bbHide = vFade <= 0.0 || iDat.y > bbKeep;
vec2 bbDir = normalize(bbTo.xz + vec2(1e-4, 0.0));
vec3 bbRight = vec3(bbDir.y, 0.0, -bbDir.x);
float bbH = iPos.w * bbGrow;
float bbW = bbH * ASP[bbT];
vTint = iDat.z * (iDat.w > 0.0 ? mix(vec3(1.0), vec3(1.12, 1.04, 0.72), iDat.w) : mix(vec3(1.0), vec3(0.88, 0.98, 1.06), -iDat.w));
#ifdef USE_MAP
vMapUv = vec2((float(bbT % 4) + uv.x) * 0.25, (3.0 - float(bbT / 4) + uv.y) * 0.25);
#endif`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal = normalize(vec3(bbDir.x, 0.0, bbDir.y) * 0.8 + bbRight * position.x * 1.1 + vec3(0.0, position.y * 0.9 - 0.15, 0.0));`)
      .replace('#include <begin_vertex>', `vec3 transformed = iPos.xyz;
if (!bbHide) {
  transformed += bbRight * (position.x * bbW) + vec3(0.0, position.y * bbH, 0.0);
  transformed.xz += vec2(0.7, 0.4) * sin(uTime * 1.2 + iPos.x * 0.2 + iPos.z * 0.15) * 0.012 * position.y * position.y * bbH;
}`);
    sh.fragmentShader = sh.fragmentShader.replace(...MATT)
      .replace('#include <common>', `#include <common>
varying float vFade;
varying vec3 vTint;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if (${DITHER} >= vFade) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb *= vTint;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
#if NUM_DIR_LIGHTS > 0
normal = normalize(normal + directionalLights[0].direction * 0.42);
#endif`);
  };
  m.customProgramCacheKey = () => 'veg-billboard';
  return m;
}

function treeMaterial(atlas, U, bush) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: atlas, roughness: 0.9, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
  m.alphaToCoverage = true;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uNear: bush ? U.uNearB : U.uNear, uFadeW: U.uFadeW, uTime: U.uTime });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uNear, uFadeW, uTime;
varying float vFade;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
vec4 vgO = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
vFade = clamp((length(vgO.xz - cameraPosition.xz) - uNear) / uFadeW, 0.0, 1.0);
float vgW = sin(uTime * 1.3 + vgO.x * 0.21 + vgO.z * 0.17) + 0.5 * sin(uTime * 2.3 + vgO.z * 0.29);
transformed.xz += vec2(0.8, 0.5) * vgW * ${bush ? '0.006' : '0.012'} * transformed.y * transformed.y;
#else
vFade = 0.0;
#endif`);
    sh.fragmentShader = sh.fragmentShader.replace(...MATT)
      .replace('#include <common>', `#include <common>
varying float vFade;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if (${DITHER} < vFade) discard;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
normal *= faceDirection;
#if NUM_DIR_LIGHTS > 0
normal = normalize(normal + directionalLights[0].direction * 0.42);
#endif`);
  };
  m.customProgramCacheKey = () => bush ? 'veg-3d-bush' : 'veg-3d-tree';
  return m;
}

function grassMaterial(atlas, U) {
  const m = new THREE.MeshStandardMaterial({ map: atlas, roughness: 1, metalness: 0, alphaTest: 0.45, side: THREE.DoubleSide });
  m.alphaToCoverage = true;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: U.uTime, uGrassR: U.uGrassR });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float iVar;
uniform float uTime, uGrassR;
varying float vGy;
varying float vGr;`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>
#ifdef USE_MAP
float gCell = 8.0 + iVar;
vMapUv = vec2((mod(gCell, 4.0) + uv.x) * 0.25, (3.0 - floor(gCell / 4.0) + uv.y) * 0.25);
#endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
vec4 gO = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
float gS = 1.0 - smoothstep(uGrassR * 0.6, uGrassR, length(gO.xz - cameraPosition.xz));
transformed *= gS;
transformed.x += (sin(uTime * 2.2 + gO.x * 0.35 + gO.z * 0.27) * 0.5 + sin(uTime * 3.7 + gO.x * 0.8) * 0.2) * 0.14 * uv.y * gS;
vGr = fract(sin(dot(gO.xz, vec2(12.9898, 78.233))) * 43758.5453);
#else
vGr = 0.5;
#endif
vGy = uv.y;`);
    sh.fragmentShader = sh.fragmentShader.replace(...MATT)
      .replace('#include <common>', `#include <common>
varying float vGy;
varying float vGr;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
// Halme: unten dunkler, Spitzen heller und je Büschel etwas anders getönt (sattgrün bis strohgelb)
diffuseColor.rgb *= mix(0.9, 1.16, smoothstep(0.0, 1.0, vGy));
diffuseColor.rgb *= mix(vec3(0.95, 1.03, 0.95), vec3(1.1, 1.03, 0.86), vGr);`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
normal *= faceDirection;   // Halme bekommen von beiden Seiten Licht (sonst sind die Rückseiten fast schwarz)`);
  };
  m.customProgramCacheKey = () => 'veg-grass';
  return m;
}

// ---------------------------------------------------------------- Verwaltung
function tintOf(type, h1, h2, arid) {
  const b = (type === VT.SPRUCE || type === VT.PINE ? 0.84 : 0.8) + h1 * 0.36;
  let hue = (h2 - 0.5) * (type === VT.SPRUCE ? 0.3 : 0.75);
  if (arid) hue = Math.min(1, hue * 0.6 + 0.55);
  return [b, hue];
}

export class Vegetation {
  constructor(world) {
    this.world = world;
    const r = world.renderer;
    this.U = {
      uNear: { value: 100 }, uNearB: { value: 55 }, uFadeW: { value: 14 }, uThin: { value: 1200 },
      uTime: { value: 0 }, uGrassR: { value: 40 },
    };
    this.atlas = makeAtlas(r);
    this.detailTex = makeDetailTex(r);
    this.detailOff = { value: new THREE.Vector2() };
    this.geos = makeTreeGeos();
    this.bbMat = billboardMaterial(this.atlas, this.U);
    this.treeMat = treeMaterial(this.atlas, this.U, false);
    this.bushMat = treeMaterial(this.atlas, this.U, true);
    this.near = new Array(VT_COUNT).fill(null);
    this.nearGroup = new THREE.Group(); this.nearGroup.name = 'veg-near';
    world.root.add(this.nearGroup);
    this.builtO = { x: 0, z: 0 };
    this.last = null; this.dirty = true;
    this.shadows = true;
    // Gras
    this.grassMat = grassMaterial(this.atlas, this.U);
    this.grassGeo = grassGeo();
    this.grass = null; this.grassCap = 0; this.grassR = 0;
    this.grassCache = new Map(); this.grassKey = ''; this.grassO = { x: 0, z: 0 }; this.grassRetry = 0;
    this._list = [];
    this.extras = new Map();
  }

  configure(q) {
    const nearR = q.trees === false ? 0 : (q.nearR || 100);
    this.U.uNear.value = nearR; this.U.uNearB.value = nearR * 0.55;
    const gr = q.trees === false ? 0 : (q.grassR || 0);
    if (gr !== this.grassR) { this.grassR = gr; this.U.uGrassR.value = gr; this.grassKey = ''; }
  }

  setShadows(on) { this.shadows = on; for (const m of this.near) if (m) m.castShadow = on; }

  setOrigin(o) {
    this.detailOff.value.set(((o.x % 64) + 64) % 64, ((o.z % 64) + 64) % 64);
  }

  reset() { this.grassCache.clear(); this.grassKey = ''; this.dirty = true; this.extras.clear(); }

  // Bodenmaterial einer Kachel um feine Struktur ergänzen (nah: Grashalme, fern: großflächige Variation)
  patchTerrain(mat) {
    const tex = this.detailTex, off = this.detailOff, surf = this.world.surf.U, near = this.world.relief !== false;
    // Bodendetail im Nahbereich: Gras, Erde oder Belag je nach Farbe des Bodenbilds
    const lay = (id, m) => groundLayer(id, 'vDet', m);
    mat.onBeforeCompile = (sh) => {
      if (near) { sh.uniforms.uSurf = surf.uSurf; sh.uniforms.uSurfN = surf.uSurfN; }
      sh.uniforms.uDetail = { value: tex }; sh.uniforms.uDetOff = off; sh.uniforms.uWet = WET; sh.uniforms.uSnow = SNOW_LINE;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vDet;\nvarying vec3 vWPos;\nuniform vec2 uDetOff;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvDet = vWPos.xz + uDetOff;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vDet;\nvarying vec3 vWPos;\nuniform sampler2D uDetail;\nuniform float uWet;\nuniform float uSnow;' + (near ? '\nprecision highp sampler2DArray;\nuniform sampler2DArray uSurf, uSurfN;' : ''))
        .replace('#include <map_fragment>', `#include <map_fragment>
vec3 detN = vec3(0.0);   // Bodenrelief: Neigung nach x und z, Verschattung
{
  float hLum = dot(diffuseColor.rgb, vec3(0.3333));   // Helligkeit des Bodenbilds: unterscheidet Asphalt, Pflaster und Platten
  float dNear = 1.0 - smoothstep(25.0, 170.0, length(vViewPosition));
  float dFine = texture2D(uDetail, vDet * 0.25).r;
  float dMid = texture2D(uDetail, vDet * 0.0625 + 0.31).g;
  float dMac = texture2D(uDetail, vDet * 0.015625 + 0.37).b;
  float dVeg = clamp((diffuseColor.g - diffuseColor.b) * 6.0, 0.0, 1.0);
  float det = ((dFine - 0.5) * 0.55 * dNear + (dMid - 0.5) * 0.22 + (dMac - 0.5) * 0.32) * mix(0.3, 1.0, dVeg);
  diffuseColor.rgb *= 1.0 + det;
  // Wiesen und Felder: großflächig wechselnde Farbtöne (sattgrün, gelblich, oliv) statt einer einheitlichen Fläche
  float hv = (texture2D(uDetail, vDet * 0.0025 + 0.53).g - 0.5) * 1.3 + (texture2D(uDetail, vDet * 0.011 + 0.17).r - 0.5) * 0.8;
  vec3 tintV = hv > 0.0 ? vec3(1.13, 1.03, 0.80) : vec3(0.84, 0.96, 0.88);
  diffuseColor.rgb *= mix(vec3(1.0), tintV, min(1.0, abs(hv) * 2.2) * 0.75 * dVeg);
  // kleinere Flecken (≈ 25 m): mal dichter und dunkler, mal lichter
  diffuseColor.rgb *= 1.0 + (texture2D(uDetail, vDet * 0.04 + 0.29).g - 0.5) * 0.34 * dVeg;
${near ? `  float dK = 1.0 - smoothstep(18.0, 95.0, length(vViewPosition));
  if (dK > 0.0) {
    float mxC = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), mnC = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
    float hard = 1.0 - smoothstep(0.16, 0.42, (mxC - mnC) / max(mxC, 1e-3));   // graue Flächen: Pflaster, Asphalt, Beton
    vec2 dQ = vec2(vDet.x * 0.8 - vDet.y * 0.6, vDet.x * 0.6 + vDet.y * 0.8);   // zweite, gedrehte Lage: sonst sieht man das Muster sich wiederholen
    vec3 gras = ${lay(M.GRASS, 2.4)} * 0.6 + ${groundLayer(M.GRASS, 'dQ', 7.3)} * 0.4, erde = ${lay(M.SOIL, 2.4)} * 0.55 + ${groundLayer(M.SOIL, 'dQ', 8.1)} * 0.45;
    float kP = smoothstep(0.125, 0.15, hLum), kS = smoothstep(0.2, 0.225, hLum);
    vec3 dt = mix(mix(erde, gras, dVeg), mix(mix(${lay(M.ASPHALT, 2.56)}, ${lay(M.PAVERS, 2.4)}, kP), ${lay(M.SLABS, 4)}, kS), hard);
    diffuseColor.rgb *= mix(vec3(1.0), dt, dK * mix(0.9, 0.8, hard));
    if (dK > 0.4) {
      vec4 nw = mix(texture(uSurfN, vec3(vDet / 2.4, ${M.SOIL}.0)), texture(uSurfN, vec3(vDet / 2.4, ${M.GRASS}.0)), dVeg);
      vec4 nh = kS > 0.5 ? texture(uSurfN, vec3(vDet / 4.0, ${M.SLABS}.0)) : kP > 0.5 ? texture(uSurfN, vec3(vDet / 2.4, ${M.PAVERS}.0)) : texture(uSurfN, vec3(vDet / 2.56, ${M.ASPHALT}.0));
      vec4 nn = mix(nw, nh, hard); float kn = smoothstep(0.4, 0.75, dK); detN = vec3((nn.xy * 2.0 - 1.0) * (1.0 - uWet * 0.5), 1.0 - nn.a) * kn;
    }
  }
` : ''}  // Hangneigung: steile Hänge erdig, sehr steile felsig. Weich aus den Normalen der Eckpunkte, sonst zeichnen sich die Dreiecke des Netzes ab
  vec3 gN = normalize(cross(dFdx(vWPos), dFdy(vWPos)));
  float up = dot(normalize(vNormal), (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  if (abs(gN.y) < 0.15) up = max(abs(gN.y), up - 0.2);   // Schürzen am Kachelrand: Erde statt Fels
  float rockN = texture2D(uDetail, vDet * 0.05 + 0.71).r;
  float soil = (1.0 - smoothstep(0.78, 0.9, up + (rockN - 0.5) * 0.08)) * dVeg;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.25, 0.18) * (0.85 + 0.3 * dMid), soil * 0.55);
  float rock = 1.0 - smoothstep(0.55, 0.72, up + (rockN - 0.5) * 0.12);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.33, 0.32, 0.30) * (0.75 + 0.5 * rockN), rock * 0.85);
  // Schnee oberhalb der Schneegrenze (auf flacheren Stellen; steile Felsen bleiben dunkel)
  float snowH = smoothstep(uSnow, uSnow + 260.0, vWPos.y + (dMac - 0.5) * 220.0 + (dMid - 0.5) * 60.0);
  float snow = snowH * smoothstep(0.5, 0.75, up);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.89, 0.93) * (0.94 + 0.08 * dFine), snow);
  diffuseColor.rgb *= 1.0 - uWet * 0.22;
  if (!gl_FrontFacing && abs(gN.y) > 0.15) { diffuseColor.rgb = vec3(0.075, 0.058, 0.043) * (0.8 + 0.5 * dMid); }   // von unten gesehen: Erdreich
}`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
if (!gl_FrontFacing && abs(normalize(cross(dFdx(vWPos), dFdy(vWPos))).y) <= 0.15) normal = -normal;   // Schürzen: beide Seiten gleich hell
normal = normalize(normal + (viewMatrix * vec4(detN.x, 0.0, detN.y, 0.0)).xyz);`)
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= 1.0 - detN.z;')
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.55, uWet);`);
    };
    mat.customProgramCacheKey = () => 'terrain-detail-wet-slope-snow-5' + near;
  }

  // Kachel eingebaut: Billboards für alle Bäume/Büsche, Index für den Nahbereich
  addTile(tile, d, group) {
    tile.grass = d.grass || null;
    tile.vegBase = d.veg && d.veg.length ? d.veg : null;
    tile.vegGroup = group;
    tile.vegArid = d.biome !== 'temperate' && d.biome !== 'arctic';
    this._buildTile(tile);
  }

  // Zusätzliche Bäume/Hecken aus OSM (Overpass): je Kachel gesammelt, Einbau sobald die Kachel da ist
  addExtras(items) {
    const W = this.world, TW = W.tileW, touched = new Set();
    for (const it of items) {
      const tx = Math.floor(it.x / TW), ty = Math.floor(it.z / TW), key = W.tileKey(tx, ty);
      let e = this.extras.get(key);
      if (!e) this.extras.set(key, e = []);
      if (e.length > 90000) continue;
      e.push(it.x - tx * TW, it.z - ty * TW, it.h, it.type + (it.mapped ? 16 : 0));
      touched.add(key);
    }
    for (const key of touched) { const t = W.tiles.get(key); if (t && t.state === 'ready' && t.vegGroup) this._buildTile(t); }
  }

  _buildTile(tile) {
    this.dirty = true; this.grassRetry = 0;
    if (tile.vegMesh) { tile.vegGroup.remove(tile.vegMesh); tile.vegMesh.geometry.dispose(); tile.vegMesh = null; }
    const base = tile.vegBase, ex = this.extras.get(tile.key), W = this.world;
    let mapped = 0;
    if (ex) for (let i = 3; i < ex.length; i += 4) if (ex[i] >= 16) mapped++;
    const nb = base ? base.length / 5 : 0, ne = ex ? ex.length / 4 : 0;
    const v = new Float32Array((nb + ne) * 5);
    let o = 0;
    for (let i = 0; i < nb; i++) {
      let type = base[i * 5 + 4];
      if (type >= 8) { if (mapped >= 20) continue; type -= 8; }
      v[o] = base[i * 5]; v[o + 1] = base[i * 5 + 1]; v[o + 2] = base[i * 5 + 2]; v[o + 3] = base[i * 5 + 3]; v[o + 4] = type; o += 5;
    }
    for (let i = 0; i < ne; i++) {
      const lx = ex[i * 4], lz = ex[i * 4 + 1], w = waterIn(tile, lx, lz, _wat); if (w && w.depth > -0.15) continue;   // nicht im Wasser
      v[o] = lx; v[o + 1] = (w ? Math.min(W.heightInTile(tile, lx, lz), w.level - w.depth) : W.heightInTile(tile, lx, lz)) - 0.2; v[o + 2] = lz; v[o + 3] = ex[i * 4 + 2]; v[o + 4] = ex[i * 4 + 3] % 16; o += 5;
    }
    tile.veg = o ? v.subarray(0, o) : null; tile.vegIdx = null; tile.vegDat = null;
    if (!o) return;
    const n = o / 5;
    const iPos = new Float32Array(n * 4), iDat = new Float32Array(n * 4);
    let ySum = 0;
    for (let i = 0; i < n; i++) {
      const o = i * 5, type = v[o + 4];
      iPos[i * 4] = v[o]; iPos[i * 4 + 1] = v[o + 1]; iPos[i * 4 + 2] = v[o + 2]; iPos[i * 4 + 3] = v[o + 3];
      const [b, hue] = tintOf(type, hash32(i, tile.x, 11), hash32(i, tile.y, 13), tile.vegArid);
      iDat[i * 4] = type; iDat[i * 4 + 1] = hash32(i, tile.x, tile.y); iDat[i * 4 + 2] = b; iDat[i * 4 + 3] = hue;
      ySum += v[o + 1];
    }
    tile.vegDat = iDat;
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.setAttribute('iPos', new THREE.InstancedBufferAttribute(iPos, 4));
    geo.setAttribute('iDat', new THREE.InstancedBufferAttribute(iDat, 4));
    geo.instanceCount = n;
    const TW = this.world.tileW;
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(TW / 2, ySum / n, TW / 2), TW * 0.72 + 60);
    const m = new THREE.Mesh(geo, this.bbMat);
    m.name = 'veg-bb'; m.castShadow = false; m.receiveShadow = false;
    tile.vegGroup.add(m);
    tile.vegMesh = m;
    // Index nach Rasterzellen (für die schnelle Auswahl der nahen Bäume)
    const Gn = Math.ceil(TW / CELL), cnt = new Uint32Array(Gn * Gn + 1);
    const cellOf = (i) => Math.min(Gn - 1, Math.max(0, Math.floor(v[i * 5 + 2] / CELL))) * Gn + Math.min(Gn - 1, Math.max(0, Math.floor(v[i * 5] / CELL)));
    for (let i = 0; i < n; i++) cnt[cellOf(i) + 1]++;
    for (let c = 0; c < Gn * Gn; c++) cnt[c + 1] += cnt[c];
    const fill = cnt.slice(0, Gn * Gn), order = new Uint32Array(n);
    for (let i = 0; i < n; i++) order[fill[cellOf(i)]++] = i;
    tile.vegIdx = { G: Gn, start: cnt, order };
  }

  removeTile(tile) {
    tile.veg = null; tile.vegBase = null; tile.vegIdx = null; tile.vegMesh = null; tile.vegDat = null; tile.grass = null; tile.vegGroup = null;
    this.dirty = true;
  }

  update(dt, cam, origin) {
    this.U.uTime.value += dt;
    this.configure(this.world.settings.quality);
    const ax = cam.x + origin.x, az = cam.z + origin.z;
    if (this.dirty || !this.last || Math.hypot(ax - this.last.x, az - this.last.z) > 12) this._rebuildNear(ax, az, origin);
    this.nearGroup.position.set(this.builtO.x - origin.x, 0, this.builtO.z - origin.z);
    this._updateGrass(dt, ax, az, origin);
  }

  _rebuildNear(ax, az, origin) {
    this.dirty = false; this.last = { x: ax, z: az };
    const W = this.world, TW = W.tileW, fw = this.U.uFadeW.value;
    const near = this.U.uNear.value;
    const Rt = near > 0 ? near + fw + 16 : 0, Rb = near > 0 ? this.U.uNearB.value + fw + 16 : 0;
    const counts = new Array(VT_COUNT).fill(0), list = this._list;
    list.length = 0;
    if (Rt > 0) for (const t of W.tiles.values()) {
      if (t.state !== 'ready' || !t.veg || !t.vegIdx) continue;
      const lx = ax - t.ox, lz = az - t.oz;
      if (lx < -Rt || lz < -Rt || lx > TW + Rt || lz > TW + Rt) continue;
      const { G, start, order } = t.vegIdx, v = t.veg;
      const c0 = Math.max(0, Math.floor((lx - Rt) / CELL)), c1 = Math.min(G - 1, Math.floor((lx + Rt) / CELL));
      const r0 = Math.max(0, Math.floor((lz - Rt) / CELL)), r1 = Math.min(G - 1, Math.floor((lz + Rt) / CELL));
      for (let cz = r0; cz <= r1; cz++) for (let cx = c0; cx <= c1; cx++) {
        const c = cz * G + cx;
        for (let k = start[c]; k < start[c + 1]; k++) {
          const i = order[k], o = i * 5, type = v[o + 4], dx = v[o] - lx, dz = v[o + 2] - lz, r = type === VT.BUSH ? Rb : Rt;
          if (dx * dx + dz * dz > r * r) continue;
          list.push(t, i); counts[type]++;
        }
      }
    }
    for (let ty = 0; ty < VT_COUNT; ty++) {
      let m = this.near[ty];
      if (!m || m.instanceMatrix.count < counts[ty]) {
        if (m) { this.nearGroup.remove(m); m.dispose(); }
        const cap = Math.max(64, Math.ceil(counts[ty] * 1.4));
        m = new THREE.InstancedMesh(this.geos[ty], ty === VT.BUSH ? this.bushMat : this.treeMat, cap);
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
        m.instanceColor.setUsage(THREE.DynamicDrawUsage);
        m.castShadow = this.shadows; m.receiveShadow = true; m.frustumCulled = false;
        m.name = 'veg-near-' + ty;
        this.nearGroup.add(m); this.near[ty] = m;
      }
      m.count = 0;
    }
    const bo = this.builtO = { x: origin.x, z: origin.z };
    for (let j = 0; j < list.length; j += 2) {
      const t = list[j], i = list[j + 1], v = t.veg, o = i * 5, type = v[o + 4];
      const m = this.near[type], k = m.count++;
      const h = v[o + 3], hs = hash32(i, t.x, t.y), a = hs * 43.98, w = h * (0.88 + 0.24 * hash32(i, 5, t.x));
      const c = Math.cos(a), s = Math.sin(a), e = m.instanceMatrix.array, q = k * 16;
      e[q] = c * w; e[q + 1] = 0; e[q + 2] = -s * w; e[q + 3] = 0;
      e[q + 4] = 0; e[q + 5] = h; e[q + 6] = 0; e[q + 7] = 0;
      e[q + 8] = s * w; e[q + 9] = 0; e[q + 10] = c * w; e[q + 11] = 0;
      e[q + 12] = v[o] + t.ox - bo.x; e[q + 13] = v[o + 1]; e[q + 14] = v[o + 2] + t.oz - bo.z; e[q + 15] = 1;
      const dd = t.vegDat, b = dd[i * 4 + 2], hue = dd[i * 4 + 3], ca = m.instanceColor.array;
      if (hue > 0) { ca[k * 3] = b * (1 + 0.12 * hue); ca[k * 3 + 1] = b * (1 + 0.04 * hue); ca[k * 3 + 2] = b * (1 - 0.28 * hue); }
      else { ca[k * 3] = b * (1 + 0.12 * hue); ca[k * 3 + 1] = b * (1 + 0.02 * hue); ca[k * 3 + 2] = b * (1 - 0.06 * hue); }
    }
    for (const m of this.near) if (m) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }

  // ------------------------------------------------------------ Gras
  _grassMesh(cap) {
    if (this.grass && this.grassCap >= cap) return this.grass;
    if (this.grass) { this.world.root.remove(this.grass); this.grass.dispose(); }
    const geo = this.grassGeo.clone();
    geo.setAttribute('iVar', new THREE.InstancedBufferAttribute(new Float32Array(cap), 1));
    geo.attributes.iVar.setUsage(THREE.DynamicDrawUsage);
    const m = new THREE.InstancedMesh(geo, this.grassMat, cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.name = 'veg-grass';
    this.world.root.add(m);
    this.grass = m; this.grassCap = cap;
    return m;
  }

  _onRoad(t, x, z) {
    const list = t.segGrid && t.segGrid.get(x - t.ox, z - t.oz);
    if (!list) return false;
    for (const { e, i, J, ring } of list) {
      if (J) { if (!e.brunnel && junctionHeight(J, ring, x, z, 0.7) !== null) return true; continue; }   // Kreuzungsfläche
      if (e.brunnel === 'bridge' || e.brunnel === 'tunnel') continue;
      const p = e.pts, ax = p[i * 3], az = p[i * 3 + 2], bx = p[i * 3 + 3], bz = p[i * 3 + 5];
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const ex = ax + dx * u - x, ez = az + dz * u - z, hw = e.width / 2 + 0.7;
      if (ex * ex + ez * ez < hw * hw) return true;
    }
    return false;
  }

  // Liegt die Uferlinie in diesem Feld?
  _shoreNear(t, lx, lz) { const c = t.chart, M = c.n - 1, i = Math.max(0, Math.min(M, Math.round(lx / t.size * M))), j = Math.max(0, Math.min(M, Math.round(lz / t.size * M))); return Math.abs(c.data[(j * c.n + i) * 2] - 128) < 85; }
  // Schilf und hohe Stauden am Wasserrand, in Beständen statt überall
  _reeds(t, cx, cz, x0, z0, arr) {
    const n = 15, sp = GC / n, S = GRASS_S; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const h1 = hash32(cx * 41 + i, cz * 19 + j, 71), h2 = hash32(cx * 23 + i, cz * 11 + j, 72), h3 = hash32(i + cx * 97, j + cz * 89, 73), x = x0 + (i + h1) * sp, z = z0 + (j + h2) * sp, lx = x - t.ox, lz = z - t.oz; if (lx < 0 || lz < 0 || lx >= t.size || lz >= t.size) continue;
      const w = waterIn(t, lx, lz, _wat); if (!w || w.depth > 0.32 || w.depth < -0.4) continue; const bed = hash32(Math.floor(x / 9), Math.floor(z / 9), 74) * 0.6 + hash32(Math.floor(x / 23), Math.floor(z / 23), 75) * 0.4; if (bed < 0.5 || h3 > (bed - 0.42) * 2.4) continue;
      // Schmale Bäche wachsen nicht zu: dort nur vereinzelt und nur auf der Böschung
      const c = t.chart, M = c.n - 1, gi = lx / t.size * M, gj = lz / t.size * M, r = 2.6 / t.size * M, deep = (a, b) => c.data[(Math.max(0, Math.min(M, Math.round(gj + b))) * c.n + Math.max(0, Math.min(M, Math.round(gi + a)))) * 2]; if (Math.max(deep(0, 0), deep(r, 0), deep(-r, 0), deep(0, r), deep(0, -r)) < 156 && (w.depth > -0.02 || h3 > 0.3)) continue;
      if (t.grass && !t.grass[Math.min(S - 1, Math.floor(lz / t.size * S)) * S + Math.min(S - 1, Math.floor(lx / t.size * S))]) continue; if (this._onRoad(t, x, z)) continue;
      arr.push(x - x0, w.level - w.depth - 0.06, z - z0, 1.7 + h2 * 1.3, h1 * 6.283, h3 < 0.12 ? 3 : h2 < 0.5 ? 0 : 1, h3, 1);
    }
  }

  _chunk(cx, cz) {
    const key = cx * 1e8 + cz;
    let c = this.grassCache.get(key);
    if (c) return c;
    const W = this.world, x0 = cx * GC, z0 = cz * GC;
    const t0 = W.tileAt(x0 + GC / 2, z0 + GC / 2);
    if (!t0) return null;
    const S = GRASS_S, TW = W.tileW, ppm = S / TW, n = 9, sp = GC / n;
    const arr = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const h1 = hash32(cx * 31 + i, cz * 17 + j, 99), h2 = hash32(cx * 13 + i, cz * 7 + j, 5), h3 = hash32(i + cx * 101, j + cz * 103, 3);
      const x = x0 + (i + h1) * sp, z = z0 + (j + h2) * sp;
      const t = (x >= t0.ox && x < t0.ox + TW && z >= t0.oz && z < t0.oz + TW) ? t0 : W.tileAt(x, z);
      if (!t || !t.grass) continue;
      const d = t.grass[Math.min(S - 1, Math.floor((z - t.oz) * ppm)) * S + Math.min(S - 1, Math.floor((x - t.ox) * ppm))];
      if (d === 0 || h3 * 255 >= d) continue;
      if (this._onRoad(t, x, z)) continue;
      let y = W.terrainAt(x, z);
      if (y == null) continue;
      const wa = t.chart ? waterIn(t, x - t.ox, z - t.oz, _wat) : null; if (wa) { if (wa.depth > -0.04) continue; y = Math.min(y, wa.level - wa.depth); }   // auf der Böschung bis ans Wasser
      const h4 = hash32(i * 7 + cx, j * 11 + cz, 42);
      const dry = t.biome !== 'temperate' && t.biome !== 'arctic';
      const variant = dry ? (h4 < 0.6 ? 3 : 0) : (d > 200 && h4 < 0.08 ? 2 : h4 < 0.55 ? 0 : h4 < 0.985 ? 1 : 3);
      arr.push(x - x0, y - 0.05, z - z0, (0.75 + h2 * 0.6) * (d < 130 ? 0.62 : 1), h1 * 6.283, variant, h4, 0);   // gemähter Rasen: kleiner
    }
    if (t0.chart && this._shoreNear(t0, x0 + GC / 2 - t0.ox, z0 + GC / 2 - t0.oz)) this._reeds(t0, cx, cz, x0, z0, arr);
    c = new Float32Array(arr);
    this.grassCache.set(key, c);
    return c;
  }

  _updateGrass(dt, ax, az, origin) {
    const R = this.grassR;
    if (R <= 0) { if (this.grass) this.grass.visible = false; return; }
    const cx = Math.floor(ax / GC), cz = Math.floor(az / GC), key = cx + ',' + cz;
    this.grassRetry -= dt;
    if (key !== this.grassKey || (this.grassMissing && this.grassRetry <= 0)) {
      this.grassKey = key; this.grassMissing = false; this.grassRetry = 0.5;
      const cap = Math.ceil(Math.PI * (R + GC) * (R + GC) * 1.4);
      const m = this._grassMesh(cap);
      m.visible = true;
      const bo = this.grassO = { x: origin.x, z: origin.z };
      const e = m.instanceMatrix.array, ca = m.instanceColor.array, iv = m.geometry.attributes.iVar.array;
      const r = Math.ceil(R / GC) + 1;
      let k = 0;
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        const mx = (cx + dx + 0.5) * GC - ax, mz = (cz + dz + 0.5) * GC - az;
        if (mx * mx + mz * mz > (R + GC) * (R + GC)) continue;
        const c = this._chunk(cx + dx, cz + dz);
        if (!c) { this.grassMissing = true; continue; }
        const bx = (cx + dx) * GC - bo.x, bz = (cz + dz) * GC - bo.z;
        for (let q = 0; q < c.length && k < cap; q += 8) {
          const reed = c[q + 7], s = c[q + 3], a = c[q + 4], co = Math.cos(a), si = Math.sin(a), w = reed ? s * 0.5 : s * 1.15, h = s * (reed ? 0.72 : c[q + 5] === 3 ? 0.85 : 0.6), o = k * 16;
          e[o] = co * w; e[o + 1] = 0; e[o + 2] = -si * w; e[o + 3] = 0;
          e[o + 4] = 0; e[o + 5] = h; e[o + 6] = 0; e[o + 7] = 0;
          e[o + 8] = si * w; e[o + 9] = 0; e[o + 10] = co * w; e[o + 11] = 0;
          e[o + 12] = bx + c[q]; e[o + 13] = c[q + 1]; e[o + 14] = bz + c[q + 2]; e[o + 15] = 1;
          iv[k] = c[q + 5];
          const tv = c[q + 6], b = 0.85 + tv * 0.3;
          ca[k * 3] = b * (1 + 0.1 * tv); ca[k * 3 + 1] = b; ca[k * 3 + 2] = b * (0.95 - 0.1 * tv);
          k++;
        }
      }
      m.count = k;
      m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.geometry.attributes.iVar.needsUpdate = true;
      // Speicher begrenzen
      if (this.grassCache.size > 3000) {
        for (const kk of this.grassCache.keys()) {
          const kx = Math.round(kk / 1e8), kz = kk - kx * 1e8;
          if (Math.abs(kx - cx) * GC > R * 3 || Math.abs(kz - cz) * GC > R * 3) this.grassCache.delete(kk);
        }
      }
    }
    if (this.grass) this.grass.position.set(this.grassO.x - origin.x, 0, this.grassO.z - origin.z);
  }
}
