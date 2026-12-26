// Schienenfahrzeuge (prozedural): Wagenkasten als Querschnitts-Loft mit Nase, dazu Fenster, Türen, Dachaufbauten,
// Stromabnehmer, Drehgestelle, Puffer und Leuchten. Koordinaten je Wagen: Mitte = Wagenmitte, x nach rechts,
// y = 0 auf Schienenoberkante, vorn (Führerstand) bei -z.
import * as THREE from 'three';
import { mergeTinted } from '../vehicles/body.js';
import { mergeGeos } from '../world/assets.js';
import { box, tp } from '../vehicles/models.js';

const GLASS = [0.035, 0.05, 0.065];
const DARK = [0.045, 0.045, 0.05];
const STEEL = [0.3, 0.31, 0.33];
const PI = Math.PI;
const hexRGB = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

// ------------------------------------------------------------------ Hilfsfunktionen
function orient(g, ex, ey, ez) {
  const p = g.attributes.position.array, ix = g.index.array;
  for (let i = 0; i + 2 < ix.length; i += 3) {
    const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-12) continue;
    if (nx * ex + ny * ey + nz * ez < 0) for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; }
    break;
  }
  g.computeVertexNormals();
  return g;
}

function mkGeo(pos, col, tin, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('tint', new THREE.BufferAttribute(tin, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

// Balken zwischen zwei Punkten (Querschnitt w x h)
function beam(p0, p1, w, h, color, tint = 0) {
  const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1), d = b.clone().sub(a), len = Math.max(0.001, d.length());
  const g = new THREE.BoxGeometry(w, h, len);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return tp(g, color, tint);
}

// ------------------------------------------------------------------ Wagenkasten
// stations: Querschnitte entlang z mit Breitenfaktor fx und Höhenfaktor fh (Nase), band: Linie der rechten Hälfte
function hull(spec, near) {
  const { W, H, floor, skirt } = spec, L = spec.L, hw = W / 2;
  const rs = spec.rs ?? 0.75, crown = spec.crown ?? 0.08, shY = H - rs - crown;
  const glassC = hexRGB(spec.glass || '#0a1016'), noseC = spec.noseCol ? hexRGB(spec.noseCol) : null, endC = hexRGB(spec.endCol || '#2a2c30'), roofC = hexRGB(spec.roof || '#9a9ea3');
  // Bänder der rechten Hälfte (von unten nach oben): Schürze, Wand..., Dach
  const bands = [];
  let y0 = skirt;
  spec.bands.forEach((b, i) => {
    const y1 = Math.min(b[0], shY);
    if (y1 <= y0 + 1e-4) return;
    const up = !b[3] && i > 0 && spec.bands[i - 1][3] && !spec.buffers; bands.push({ pts: [[i === 0 ? hw * 0.93 : hw, y0], [hw, y1]], col: hexRGB(b[1]), tint: b[2] ?? 1, win: !!b[3] || up, up, roof: false });
    y0 = y1;
  });
  if (y0 < shY - 1e-4) { const up = bands[bands.length - 1].win && !spec.buffers; bands.push({ pts: [[hw, y0], [hw, shY]], col: bands[bands.length - 1].col, tint: 1, win: up, up, roof: false }); }
  const roofPts = [];
  const angs = near ? [0, 16, 32, 48, 64, 78] : [0, 35, 70];
  for (const a of angs) { const r = a * PI / 180; roofPts.push([hw - rs + rs * Math.cos(r), shY + rs * Math.sin(r)]); }
  roofPts.push([0, H]);
  bands.push({ pts: roofPts, col: roofC, tint: 0, win: false, roof: true });
  // Querschnitte; im Bug: t = Lage zwischen Spitze (0) und voller Breite (1), glass = Bereich der dunklen Frontmaske
  const st = [];
  const addNose = (n, front) => {
    const nn = near ? 9 : 5, list = [], tg = Math.min(0.9, (n.mask ?? 0.55) / n.len), at = (t, glass) => list.push({ z: front ? -L / 2 + t * n.len : L / 2 - t * n.len, fx: n.tipW + (1 - n.tipW) * (1 - Math.pow(1 - t, n.curve ?? 2)), fh: n.tipH + (1 - n.tipH) * (1 - Math.pow(1 - t, n.hcurve ?? n.curve ?? 2)), glass, t, dir: front ? 1 : -1, n, cab: true });
    let done = false;
    for (let i = 0; i <= nn; i++) { const t = i / nn; if (!done && t >= tg) { if (t > tg + 0.02) { at(tg, true); at(tg, false); at(t, false); } else { at(t, true); at(t, false); } done = true; } else at(t, !done); }
    return list;
  };
  if (spec.nose) st.push(...addNose(spec.nose, true), { z: -L / 2 + spec.nose.len, fx: 1, fh: 1 });
  else st.push({ z: -L / 2, fx: 1, fh: 1, end: true }, { z: -L / 2, fx: 1, fh: 1 });
  if (spec.nose2) st.push({ z: L / 2 - spec.nose2.len, fx: 1, fh: 1 }, ...addNose(spec.nose2, false).reverse());
  else st.push({ z: L / 2, fx: 1, fh: 1 }, { z: L / 2, fx: 1, fh: 1, end: true });
  const S = st.length, geos = [];
  const pt = (s, p, side) => { const x = side * s.fx * p[0], y = skirt + s.fh * (p[1] - skirt); return [x, y, s.n ? s.z + s.dir * noseSet(spec, s.n, x, y) * Math.pow(1 - s.t, 1.4) : s.z]; };
  const colOf = (band, s) => s.end ? endC : s.cab ? (band.win ? (s.glass ? glassC : band.col) : noseC && (band.roof ? !spec.buffers : band.pts[1][1] > spec.floor + 0.05) ? noseC : band.col) : band.col;
  const tintOf = (band, s) => s.end ? 0 : (band.win && s.glass ? -1 : band.roof && s.cab && noseC && !spec.buffers ? 1 : band.tint);
  for (const band of bands) {
    const m = band.pts.length;
    for (const side of [1, -1]) {
      const pos = new Float32Array(S * m * 3), col = new Float32Array(S * m * 3), tin = new Float32Array(S * m);
      for (let i = 0; i < S; i++) for (let j = 0; j < m; j++) {
        const o = i * m + j, q = pt(st[i], band.pts[j], side), c = colOf(band, st[i]);
        pos.set(q, o * 3); col.set(c, o * 3); tin[o] = tintOf(band, st[i]);
      }
      const idx = [];
      for (let i = 0; i < S - 1; i++) for (let j = 0; j < m - 1; j++) {
        const a = i * m + j, b = (i + 1) * m + j, c = (i + 1) * m + j + 1, d = i * m + j + 1;
        idx.push(a, b, c, a, c, d);
      }
      const dx = band.pts[1][0] - band.pts[0][0], dy = band.pts[1][1] - band.pts[0][1];
      geos.push(orient(mkGeo(pos, col, tin, new Uint32Array(idx)), side * dy, -dx, 0));
    }
    // Stirnflächen vorn und hinten: über die Breite gewölbt, Frontscheibe geneigt
    for (const [si, nz] of [[0, -1], [S - 1, 1]]) {
      const s = st[si], K = s.n ? (near ? 8 : 4) : 1, pos = [], col = [], tin = [], idx = [], c = colOf(band, s), ti = tintOf(band, s);
      for (let j = 0; j < m; j++) for (let k = 0; k <= K; k++) { pos.push(...pt(s, band.pts[j], -1 + 2 * k / K)); col.push(...c); tin.push(ti); }
      for (let j = 0; j < m - 1; j++) for (let k = 0; k < K; k++) { const a = j * (K + 1) + k; idx.push(a, a + 1, a + K + 2, a, a + K + 2, a + K + 1); }
      geos.push(orient(mkGeo(new Float32Array(pos), new Float32Array(col), new Float32Array(tin), new Uint32Array(idx)), 0, 0, nz));
    }
  }
  return geos;
}
// Rücksprung der Bugspitze: Wölbung über die Breite (bulge) und Neigung der Frontscheibe (rake), beide in Metern
function noseSet(spec, n, x, y) {
  const y0 = spec.skirt + n.tipH * ((n.sill ?? spec.bands[Math.max(1, spec.bands.findIndex(b => b[3])) - 1][0]) - spec.skirt), y1 = spec.skirt + n.tipH * (spec.H - spec.skirt), u = Math.max(0, Math.min(1, (y - y0) / (y1 - y0))), q = x / (spec.W / 2);
  return (n.bulge ?? 0.3) * q * q + (n.rake ?? Math.min(0.95, n.len * 0.42)) * Math.pow(u, 1.2);
}

// ------------------------------------------------------------------ Einzelteile
function bogie(z, near, wr = 0.46) {
  const o = [];
  for (const s of [1, -1]) o.push(tp(new THREE.BoxGeometry(0.34, 0.26, 2.9).translate(s * 0.95, 0.74, z), DARK, 0));
  o.push(tp(new THREE.BoxGeometry(2.0, 0.22, 0.45).translate(0, 0.68, z), DARK, 0));
  o.push(tp(new THREE.BoxGeometry(0.9, 0.42, 0.7).translate(0, 0.62, z - 0.7), [0.06, 0.06, 0.07], 0));
  for (const az of [-1.25, 1.25]) {
    o.push(tp(new THREE.CylinderGeometry(0.085, 0.085, 1.6, near ? 8 : 5).rotateZ(PI / 2).translate(0, wr, z + az), STEEL, 3));
    for (const s of [1, -1]) {
      o.push(tp(new THREE.CylinderGeometry(wr, wr, 0.14, near ? 20 : 9).rotateZ(PI / 2).translate(s * 0.72, wr, z + az), STEEL, 3));
      if (near) o.push(tp(new THREE.CylinderGeometry(wr * 0.62, wr * 0.62, 0.05, 14).rotateZ(PI / 2).translate(s * 0.62, wr, z + az), [0.12, 0.12, 0.13], 0));
    }
  }
  return o;
}

function pantograph(z, roofY, wireY = 5.45) {
  const o = [], m = [0.2, 0.21, 0.23];
  o.push(tp(new THREE.BoxGeometry(1.7, 0.1, 1.25).translate(0, roofY + 0.07, z), [0.07, 0.07, 0.08], 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) o.push(tp(new THREE.CylinderGeometry(0.06, 0.08, 0.28, 8).translate(sx * 0.72, roofY + 0.2, z + sz * 0.5), [0.7, 0.68, 0.62], 0));
  const knee = [0, roofY + 1.12, z - 0.55], head = [0, wireY - 0.04, z + 0.12];
  o.push(beam([0, roofY + 0.2, z + 0.5], knee, 0.07, 0.07, m, 3));
  o.push(beam(knee, head, 0.06, 0.06, m, 3));
  o.push(tp(new THREE.BoxGeometry(1.95, 0.05, 0.32).translate(0, wireY, z + 0.12), [0.05, 0.05, 0.05], 0));
  o.push(tp(new THREE.BoxGeometry(1.95, 0.04, 0.05).translate(0, wireY + 0.03, z + 0.12), STEEL, 3));
  for (const s of [-1, 1]) o.push(beam([s * 0.9, wireY, z + 0.12], [s * 0.7, wireY - 0.14, z + 0.12], 0.04, 0.04, m, 3));
  return o;
}

const H0 = (spec) => spec.H - (spec.rs ?? 0.75) - (spec.crown ?? 0.08);
// Fenster und Türen an der Außenwand (beide Seiten); near = Einzelfenster, sonst Bänder
function sideDetails(spec, near, lampMeshes) {
  const out = [], glow = [];
  const { W, L } = spec, hw = W / 2;
  const nz0 = spec.nose ? spec.nose.len : 0, nz1 = spec.nose2 ? spec.nose2.len : 0;
  const m0 = spec.margins ? spec.margins[0] : 0.8, m1 = spec.margins ? spec.margins[1] : 0.8;
  const za = -L / 2 + nz0 + m0, zb = L / 2 - nz1 - m1;
  const D = spec.doors;
  const doors = [];
  if (D) {
    if (D.at) for (const z of D.at) doors.push(z);
    else for (let i = 0; i < D.n; i++) doors.push(za + (i + 0.5) * (zb - za) / D.n);
  }
  const dw = D ? D.w : 0;
  const glassC = GLASS;
  // freie Abschnitte zwischen den Türen
  const spans = [];
  let cur = za;
  for (const z of doors.slice().sort((a, b) => a - b)) { if (z - dw / 2 - 0.12 > cur) spans.push([cur, z - dw / 2 - 0.12]); cur = z + dw / 2 + 0.12; }
  if (zb > cur) spans.push([cur, zb]);
  const rows = spec.win || [];
  const bay = spec.bay || 1.4, pil = spec.pillar ?? 0.3;
  const wcol = hexRGB(spec.pillarCol || spec.bands[Math.min(1, spec.bands.length - 1)][1]);
  for (const side of [1, -1]) {
    const x = side * (hw + 0.006);
    for (const [y0, y1] of rows) {
      for (const [a, b] of spans) {
        if (spec.strip) {
          // durchgehendes Fensterband mit Pfosten
          out.push(tp(new THREE.BoxGeometry(0.03, y1 - y0, b - a).translate(x, (y0 + y1) / 2, (a + b) / 2), glassC, -1));
          glow.push(box(0.02, (y1 - y0) * 0.8, b - a - 0.2, x + side * 0.014, (y0 + y1) / 2, (a + b) / 2, [1, 0.86, 0.58]));
          if (near) for (let z = a + bay; z < b - 0.2; z += bay) out.push(tp(new THREE.BoxGeometry(0.045, y1 - y0, 0.09).translate(x + side * 0.006, (y0 + y1) / 2, z), wcol, 1));
        } else if (near) {
          const n = Math.max(1, Math.round((b - a) / bay)), wd = (b - a) / n - pil;
          for (let i = 0; i < n; i++) {
            const zc = a + (i + 0.5) * (b - a) / n;
            out.push(tp(new THREE.BoxGeometry(0.03, y1 - y0, wd).translate(x, (y0 + y1) / 2, zc), glassC, -1));
            glow.push(box(0.02, (y1 - y0) * 0.78, wd * 0.9, x + side * 0.014, (y0 + y1) / 2, zc, [1, 0.86, 0.58]));
          }
        } else {
          out.push(tp(new THREE.BoxGeometry(0.03, y1 - y0, b - a).translate(x, (y0 + y1) / 2, (a + b) / 2), glassC, -1));
          glow.push(box(0.02, (y1 - y0) * 0.8, b - a - 0.2, x + side * 0.014, (y0 + y1) / 2, (a + b) / 2, [1, 0.86, 0.58]));
        }
      }
    }
    // Türen: Rahmenblatt + zwei Scheiben, dazwischen Fuge
    if (D) for (const z of doors) {
      const y0 = spec.floor + 0.04, y1 = D.y1 ?? 2.25, dc = hexRGB(D.col || '#d0d2d4');
      out.push(tp(new THREE.BoxGeometry(0.04, y1 - y0, dw).translate(side * (hw + 0.012), (y0 + y1) / 2, z), dc, 1));
      if (near) {
        for (const s2 of [-1, 1]) {
          const wd = dw / 2 - 0.16;
          out.push(tp(new THREE.BoxGeometry(0.03, (y1 - y0) * 0.66, wd).translate(side * (hw + 0.026), y0 + (y1 - y0) * 0.58, z + s2 * (dw / 4)), glassC, -1));
          glow.push(box(0.02, (y1 - y0) * 0.55, wd * 0.9, side * (hw + 0.04), y0 + (y1 - y0) * 0.58, z + s2 * (dw / 4), [1, 0.86, 0.58]));
        }
        out.push(tp(new THREE.BoxGeometry(0.05, y1 - y0, 0.03).translate(side * (hw + 0.03), (y0 + y1) / 2, z), [0.03, 0.03, 0.03], 0));
        // Trittstufe
        out.push(tp(new THREE.BoxGeometry(0.3, 0.05, dw * 0.92).translate(side * (hw - 0.02), spec.floor - 0.1, z), [0.1, 0.1, 0.11], 0));
      } else if (D.glass !== false) {
        out.push(tp(new THREE.BoxGeometry(0.03, (y1 - y0) * 0.6, dw * 0.7).translate(side * (hw + 0.026), y0 + (y1 - y0) * 0.58, z), glassC, -1));
      }
    }
  }
  for (const side of [1, -1]) {
    const len = L - nz0 - nz1, zc = (nz0 - nz1) / 2;
    for (const [y0, y1, col] of spec.strips || []) out.push(tp(new THREE.BoxGeometry(0.012, y1 - y0, len).translate(side * (hw + 0.004), (y0 + y1) / 2, zc), hexRGB(col), 1));
    // Spriegel der Schiebewand
    if (spec.ribs && near) for (let z = -L / 2 + 0.25; z < L / 2 - 0.1; z += spec.ribs) out.push(tp(new THREE.BoxGeometry(0.05, H0(spec) - spec.floor, 0.1).translate(side * (hw + 0.02), (spec.floor + H0(spec)) / 2, z), hexRGB(spec.endCol), 1));
    // schräge Fensterholme (Regio-Shuttle)
    if (spec.slant && near) for (const [y0, y1] of rows) for (const [a, b] of spans) { const n = Math.max(1, Math.round((b - a) / bay)); for (let i = 1; i < n; i++) { const z = a + i * (b - a) / n, t = (i % 2 ? 1 : -1) * spec.slant / 2; out.push(beam([side * (hw + 0.022), y0, z - t], [side * (hw + 0.022), y1, z + t], 0.05, 0.3, wcol, 1)); } }
  }
  if (lampMeshes) lampMeshes.glow = glow;
  return out;
}

// Spitzen-/Schlusslicht: Lage auf der Stirnfläche
function lampGeos(spec) {
  const L = spec.lamps, w = [], r = [];
  if (!L) return { w: null, r: null };
  const at = (x, y) => -spec.L / 2 - 0.03 + (spec.nose ? noseSet(spec, spec.nose, x, y) : 0);
  for (const [x, y, sz] of L.w) w.push(box(sz ?? 0.3, (sz ?? 0.3) * 0.5, 0.12, x, y, at(x, y), [1.0, 0.97, 0.88]));
  for (const [x, y, sz] of L.r) r.push(box((sz ?? 0.3) * 0.8, (sz ?? 0.3) * 0.4, 0.1, x, y, at(x, y) - 0.02, [1.0, 0.1, 0.06]));
  return { w: w.length ? mergeGeos(w) : null, r: r.length ? mergeGeos(r) : null };
}

// Dachgerät mit abgeschrägten Kanten
function roofUnit(w, h, len, y, z, col) {
  const g = new THREE.BoxGeometry(w, h, len), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * (1 - 0.34 * h / w * 1.6)); p.setZ(i, p.getZ(i) - Math.sign(p.getZ(i)) * Math.min(0.35, h * 0.9)); }
  g.computeVertexNormals(); return tp(g.translate(0, y, z), col, 0);
}

// ------------------------------------------------------------------ Güterwagen
const cyl = (r, l, seg, x, y, z, col, tint = 1) => tp(new THREE.CylinderGeometry(r, r, l, seg).rotateX(PI / 2).translate(x, y, z), col, tint);
function boxT(w, h, d, x, y, z, col, tint = 1) { return tp(new THREE.BoxGeometry(w, h, d).translate(x, y, z), col, tint); }
const shade = (c, f) => c.map(v => Math.min(1, v * f));
function wagonParts(spec, near) {
  const { L, W } = spec, o = [], FR = [0.1, 0.1, 0.11], hl = L / 2, seg = near ? 20 : 10;
  for (const z of [-spec.pv, spec.pv]) o.push(...bogie(z, near));
  for (const f of [-1, 1]) for (const s of [-1, 1]) if (near) { o.push(tp(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 8).rotateX(PI / 2).translate(s * 0.9, 1.05, f * (hl + 0.22)), STEEL, 3)); o.push(tp(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 10).rotateX(PI / 2).translate(s * 0.9, 1.05, f * (hl + 0.47)), [0.4, 0.4, 0.4], 3)); }
  if (spec.wagon === 'cont') {
    for (const s of [-1, 1]) o.push(boxT(0.18, 0.5, L, s * 1.15, 0.98, 0, FR, 0)); for (const z of [-hl + 0.2, -3, 3, hl - 0.2]) o.push(boxT(2.5, 0.26, 0.3, 0, 1.05, z, FR, 0));
    for (const [z, len, hex] of spec.boxes) {
      const c = hexRGB(hex), y0 = 1.24, h = 2.6; o.push(boxT(2.44, h, len, 0, y0 + h / 2, z, c));
      if (near) { const n = Math.round(len / 0.28), d = shade(c, 0.72); for (const s of [-1, 1]) { for (let i = 1; i < n; i++) o.push(boxT(0.03, h - 0.34, 0.11, s * 1.225, y0 + h / 2, z - len / 2 + i * len / n, d)); for (const y of [0.09, h - 0.08]) o.push(boxT(0.05, 0.16, len, s * 1.215, y0 + y, z, c)); }
        for (const f of [-1, 1]) { o.push(boxT(0.03, h - 0.2, 0.03, 0, y0 + h / 2, z + f * (len / 2 + 0.01), DARK, 0)); for (const x of [-0.85, -0.35, 0.35, 0.85]) o.push(boxT(0.04, h - 0.25, 0.04, x, y0 + h / 2, z + f * (len / 2 + 0.03), [0.6, 0.6, 0.62], 3)); } }
    }
  } else if (spec.wagon === 'tank') {
    const c = hexRGB(spec.col), r = 1.42, y = 2.62, l = L - 2.4;
    o.push(cyl(r, l, seg, 0, y, 0, c)); for (const f of [-1, 1]) o.push(tp(new THREE.SphereGeometry(r, seg, near ? 10 : 6).scale(1, 1, 0.32).translate(0, y, f * l / 2), c, 1));
    for (const s of [-1, 1]) o.push(boxT(0.2, 0.36, L, s * 0.95, 1.08, 0, FR, 0)); for (const z of [-spec.pv, spec.pv]) o.push(boxT(2.2, 0.5, 0.5, 0, 1.36, z, FR, 0));
    if (near) { for (const z of [-l * 0.3, 0, l * 0.3]) o.push(cyl(r + 0.02, 0.09, seg, 0, y, z, shade(c, 0.6))); o.push(cyl(r + 0.012, 0.32, seg, 0, y, -l * 0.42, hexRGB(spec.mark)));
      o.push(boxT(0.7, 0.05, 3.2, 0, y + r + 0.1, 0, [0.3, 0.31, 0.33], 3)); o.push(tp(new THREE.CylinderGeometry(0.34, 0.34, 0.3, 14).translate(0, y + r + 0.08, 0.6), shade(c, 0.8), 1));
      for (const x of [-0.2, 0.2]) o.push(beam([1.12 + 0.0, 1.0, 0.2 + x], [0.6, y + r + 0.05, 0.2 + x], 0.04, 0.04, [0.35, 0.36, 0.38], 3)); }
  } else if (spec.wagon === 'open') {
    const c = hexRGB(spec.col), h = 1.95, y0 = 1.25; for (const s of [-1, 1]) { o.push(boxT(0.1, h, L - 0.6, s * (W / 2 - 0.05), y0 + h / 2, 0, c)); o.push(boxT(W, h, 0.1, 0, y0 + h / 2, s * (hl - 0.35), c)); if (near) { for (let z = -hl + 0.5; z < hl - 0.3; z += 1.45) o.push(boxT(0.12, h, 0.14, s * (W / 2 + 0.03), y0 + h / 2, z, shade(c, 0.75))); o.push(boxT(0.16, 0.12, L - 0.6, s * (W / 2 - 0.02), y0 + h, 0, shade(c, 0.8))); } }
    o.push(boxT(W - 0.2, 0.2, L - 0.7, 0, y0, 0, FR, 0));
    const g = new THREE.PlaneGeometry(W - 0.2, L - 0.8, 4, near ? 12 : 4).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, y0 + h * 0.72 + (1 - Math.abs(p.getX(i)) / (W / 2)) * 0.3 + Math.sin(p.getZ(i) * 2.1 + p.getX(i)) * 0.09); g.computeVertexNormals(); o.push(tp(g, hexRGB(spec.load), 0));
  } else if (spec.wagon === 'hopper') {
    const c = hexRGB(spec.col), h = 2.55, y0 = 1.35, l = L - 1.6;
    for (const s of [-1, 1]) { o.push(boxT(0.09, h - 0.7, l, s * (W / 2 - 0.05), y0 + 0.7 + (h - 0.7) / 2, 0, c)); const g = new THREE.BoxGeometry(0.09, 1.25, l * 0.94); g.rotateZ(s * -0.85).translate(s * (W / 2 - 0.5), y0 + 0.3, 0); o.push(tp(g, shade(c, 0.85), 1)); const e = new THREE.BoxGeometry(W - 0.1, h, 0.09); e.rotateX(s * 0.22).translate(0, y0 + h / 2 + 0.15, s * (l / 2 - 0.15)); o.push(tp(e, c, 1));
      if (near) for (let z = -l / 2 + 0.4; z < l / 2; z += 1.3) o.push(boxT(0.1, h - 0.7, 0.12, s * (W / 2 + 0.02), y0 + 0.7 + (h - 0.7) / 2, z, shade(c, 0.72))); o.push(boxT(0.2, 0.3, L, s * 0.95, 1.02, 0, FR, 0)); }
    const g = new THREE.PlaneGeometry(W - 0.2, l - 0.5, 4, near ? 10 : 4).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, y0 + h - 0.3 + (1 - Math.abs(p.getX(i)) / (W / 2)) * 0.45 + Math.sin(p.getZ(i) * 1.7) * 0.08); g.computeVertexNormals(); o.push(tp(g, hexRGB(spec.load), 0));
  } else if (spec.wagon === 'autos') {
    const FC = [0.55, 0.57, 0.6], cols = ['#d9dcde', '#22252a', '#7f858a', '#8c1f1f', '#1f3f6f', '#f1f1ee', '#5a6066'];
    for (const y of [1.0, 2.62]) { o.push(boxT(W - 0.1, 0.12, L - 0.2, 0, y, 0, FR, 0)); for (const s of [-1, 1]) o.push(boxT(0.08, 0.3, L - 0.2, s * (W / 2 - 0.05), y + 0.12, 0, FC, 3)); }
    for (const s of [-1, 1]) for (let z = -hl + 0.6; z <= hl - 0.5; z += (L - 1.2) / 5) o.push(boxT(0.1, 1.7, 0.12, s * (W / 2 - 0.06), 1.85, z, FC, 3));
    let k = spec.seed * 5; for (const y of [1.08, 2.7]) for (const z of [-hl + 2.6, 0, hl - 2.6]) { const c = hexRGB(cols[(k = k * 3 + 1) % 7]); o.push(boxT(1.76, 0.62, 4.3, 0, y + 0.58, z, c)); o.push(boxT(1.52, 0.5, 2.3, 0, y + 1.08, z + 0.15, GLASS, -1)); o.push(boxT(1.44, 0.05, 1.8, 0, y + 1.35, z + 0.15, c)); if (near) for (const s of [-1, 1]) for (const q of [-1.35, 1.35]) o.push(tp(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 12).rotateZ(PI / 2).translate(s * 0.8, y + 0.32, z + q), DARK, 0)); }
  }
  return o;
}

// ------------------------------------------------------------------ Wagen aufbauen
export function buildRailCar(spec) {
  const make = (near) => {
    if (spec.wagon) return { geo: mergeTinted(wagonParts(spec, near)), glow: [] };
    const parts = hull(spec, near);
    const lm = {};
    parts.push(...sideDetails(spec, near, lm));
    const { L, W, H, floor } = spec, hw = W / 2;
    // Fahrwerk
    for (const z of spec.bog ?? [-spec.pv, spec.pv]) parts.push(...bogie(z, near));
    if (near) {
      // Unterflurgeräte
      for (const z of spec.uf ?? [-3.5, 3.5]) parts.push(tp(new THREE.BoxGeometry(W * 0.5, 0.4, 2.6).translate(0, spec.skirt - 0.12, z), [0.06, 0.06, 0.065], 0));
    }
    // Dachaufbauten
    const roofY = H - 0.02;
    for (const z of spec.ac || []) parts.push(roofUnit(W * 0.5, 0.3, spec.acLen ?? 2.8, roofY + 0.1, z, [0.4, 0.42, 0.45]));
    if (spec.roofBox) for (const [z, len] of spec.roofBox) parts.push(roofUnit(W * 0.68, 0.38, len, roofY + 0.1, z, [0.36, 0.38, 0.41]));
    if (near) for (const z of spec.pan || []) parts.push(...pantograph(z, roofY, spec.wireY));
    else for (const z of spec.pan || []) parts.push(tp(new THREE.BoxGeometry(1.9, 0.05, 0.35).translate(0, spec.wireY ?? 5.45, z), [0.06, 0.06, 0.06], 0), beam([0, roofY, z + 0.5], [0, (spec.wireY ?? 5.45) - 0.05, z], 0.1, 0.1, [0.25, 0.26, 0.28], 3));
    if (spec.stacks) for (const x of [-0.5, 0.5]) parts.push(tp(new THREE.BoxGeometry(0.4, 0.3, 0.9).translate(x, roofY + 0.2, 0.4), DARK, 0));
    // Puffer und Kupplung
    if (spec.buffers) for (const f of [-1, 1]) for (const s of [-1, 1]) {
      parts.push(tp(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 8).rotateX(PI / 2).translate(s * 0.9, spec.bufY ?? 1.0, f * (L / 2 + 0.22)), STEEL, 3));
      parts.push(tp(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 10).rotateX(PI / 2).translate(s * 0.9, spec.bufY ?? 1.0, f * (L / 2 + 0.47)), [0.5, 0.5, 0.5], 3));
    }
    if (spec.nose && near && !spec.buffers) parts.push(tp(new THREE.BoxGeometry(0.42, 0.26, 0.3).translate(0, spec.skirt + 0.16, -L / 2 - 0.02), [0.05, 0.05, 0.055], 0));
    // Führerstand: Seitenfenster und Tür, Zielanzeige hinter der Scheibe, Scheibenwischer
    if (near) for (const [n, f] of [[spec.nose, 1], [spec.nose2, -1]]) if (n) {
      const wb = spec.bands.findIndex(b => b[3]), ys = spec.bands[Math.max(1, wb) - 1][0], yt = wb < 0 ? ys + 1 : spec.bands[wb][0], fr = (x, y) => f * (-L / 2 + noseSet(spec, n, x, y)), tipY = (y) => spec.skirt + n.tipH * (y - spec.skirt);
      if (!spec.buffers || spec.nose2) for (const s of [-1, 1]) parts.push(tp(new THREE.BoxGeometry(0.03, (yt - ys) * 0.72, 0.62).translate(s * (hw + 0.006), ys + (yt - ys) * 0.5, f * (-L / 2 + n.len + 0.38)), GLASS, -1));
      const yd = tipY(spec.buffers ? yt : Math.max(yt, H - (spec.rs ?? 0.75) - (spec.crown ?? 0.08))) - 0.17; parts.push(tp(new THREE.BoxGeometry(0.95, 0.15, 0.05).translate(0, yd, fr(0, yd) - f * 0.015), [0.85, 0.42, 0.05], 0));
      for (const x of [-0.34, 0.34]) { const a = tipY(ys) + 0.06, b = tipY(ys) + (yt - ys) * n.tipH * 0.5; parts.push(beam([x, a, fr(x, a) - f * 0.03], [x + 0.18, b, fr(x + 0.18, b) - f * 0.03], 0.025, 0.02, DARK, 0)); }
    }
    // Faltenbalg an flachen Enden (Übergang zum nächsten Wagen), hinten und, ohne Führerstand, auch vorn
    if (spec.bellows) {
      const bw = W * 0.84, bh = Math.min(H - 0.7, 2.6), by = floor + bh / 2 + 0.05, gz = spec.gap / 2 + 0.15;
      if (!spec.nose2) parts.push(tp(new THREE.BoxGeometry(bw, bh, gz).translate(0, by, L / 2 + gz / 2 - 0.02), [0.04, 0.04, 0.045], 0));
      if (!spec.nose) parts.push(tp(new THREE.BoxGeometry(bw, bh, gz).translate(0, by, -L / 2 - gz / 2 + 0.02), [0.04, 0.04, 0.045], 0));
    }
    if (spec.extra) parts.push(...spec.extra(near));
    // Lüftungsgitter (Lok)
    if (spec.vents) for (const [za, zb, y0, y1] of spec.vents) for (const s of [-1, 1]) {
      parts.push(tp(new THREE.BoxGeometry(0.03, y1 - y0, zb - za).translate(s * (hw + 0.008), (y0 + y1) / 2, (za + zb) / 2), [0.05, 0.05, 0.055], 0));
      if (near) for (let y = y0 + 0.1; y < y1 - 0.05; y += 0.14) parts.push(tp(new THREE.BoxGeometry(0.04, 0.02, zb - za - 0.1).translate(s * (hw + 0.016), y, (za + zb) / 2), [0.16, 0.16, 0.17], 0));
    }
    return { geo: mergeTinted(parts), glow: lm.glow };
  };
  const nearM = make(true), farM = make(false);
  const lamps = lampGeos(spec);
  const glowGeo = nearM.glow.length ? mergeGeos(nearM.glow) : null;
  return {
    id: spec.id, L: spec.L, W: spec.W, H: spec.H, pv: spec.pv, hasCab: !!spec.nose,
    geo: nearM.geo, geoFar: farM.geo, lightsW: lamps.w, lightsR: lamps.r, lightsI: glowGeo,
    headLamps: spec.lamps ? spec.lamps.w : [], tailLamps: spec.lamps ? spec.lamps.r : [], gap: spec.gap ?? 0.5,
  };
}
