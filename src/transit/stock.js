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
  const glassC = hexRGB(spec.glass || '#0a1016'), endC = hexRGB(spec.endCol || '#2a2c30'), roofC = hexRGB(spec.roof || '#9a9ea3');
  // Bänder der rechten Hälfte (von unten nach oben): Schürze, Wand..., Dach
  const bands = [];
  let y0 = skirt;
  spec.bands.forEach((b, i) => {
    const y1 = Math.min(b[0], shY);
    if (y1 <= y0 + 1e-4) return;
    bands.push({ pts: [[i === 0 ? hw * 0.93 : hw, y0], [hw, y1]], col: hexRGB(b[1]), tint: b[2] ?? 1, win: !!b[3], roof: false });
    y0 = y1;
  });
  if (y0 < shY - 1e-4) bands.push({ pts: [[hw, y0], [hw, shY]], col: bands[bands.length - 1].col, tint: 1, win: false, roof: false });
  const roofPts = [];
  const angs = near ? [0, 16, 32, 48, 64, 78] : [0, 35, 70];
  for (const a of angs) { const r = a * PI / 180; roofPts.push([hw - rs + rs * Math.cos(r), shY + rs * Math.sin(r)]); }
  roofPts.push([0, H]);
  bands.push({ pts: roofPts, col: roofC, tint: 0, win: false, roof: true });
  // Querschnitte
  const st = [];
  const addNose = (n, front) => {
    const nn = near ? 9 : 5, list = [];
    for (let i = 0; i <= nn; i++) {
      const t = i / nn;
      const fx = n.tipW + (1 - n.tipW) * (1 - Math.pow(1 - t, n.curve ?? 2)), fh = n.tipH + (1 - n.tipH) * (1 - Math.pow(1 - t, n.hcurve ?? n.curve ?? 2));
      list.push({ z: front ? -L / 2 + t * n.len : L / 2 - t * n.len, fx, fh, glass: true });
    }
    return list;
  };
  if (spec.nose) st.push(...addNose(spec.nose, true), { z: -L / 2 + spec.nose.len, fx: 1, fh: 1 });
  else st.push({ z: -L / 2, fx: 1, fh: 1, end: true }, { z: -L / 2, fx: 1, fh: 1 });
  if (spec.nose2) st.push({ z: L / 2 - spec.nose2.len, fx: 1, fh: 1 }, ...addNose(spec.nose2, false).reverse());
  else st.push({ z: L / 2, fx: 1, fh: 1 }, { z: L / 2, fx: 1, fh: 1, end: true });
  const S = st.length, geos = [];
  const pt = (s, p, side) => [side * s.fx * p[0], skirt + s.fh * (p[1] - skirt), s.z];
  const colOf = (band, s) => s.end ? endC : (band.win && s.glass ? glassC : band.col);
  const tintOf = (band, s) => s.end ? 0 : (band.win && s.glass ? -1 : band.tint);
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
    // Stirnflächen vorn und hinten: Streifen zwischen linker und rechter Linie
    for (const [si, nz] of [[0, -1], [S - 1, 1]]) {
      const s = st[si], pos = [], col = [], tin = [], idx = [];
      for (let j = 0; j < m; j++) {
        const R = pt(s, band.pts[j], 1), Lq = pt(s, band.pts[j], -1), c = colOf(band, s);
        pos.push(...Lq, ...R); col.push(...c, ...c); tin.push(tintOf(band, s), tintOf(band, s));
      }
      for (let j = 0; j < m - 1; j++) { const a = j * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
      geos.push(orient(mkGeo(new Float32Array(pos), new Float32Array(col), new Float32Array(tin), new Uint32Array(idx)), 0, 0, nz));
    }
  }
  return geos;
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
  if (lampMeshes) lampMeshes.glow = glow;
  return out;
}

// Spitzen-/Schlusslicht: Lage auf der Stirnfläche
function lampGeos(spec) {
  const z0 = -spec.L / 2 - 0.03;
  const L = spec.lamps;
  const w = [], r = [];
  if (!L) return { w: null, r: null };
  for (const [x, y, sz] of L.w) w.push(box(sz ?? 0.3, (sz ?? 0.3) * 0.62, 0.06, x, y, z0, [1.0, 0.97, 0.88]));
  for (const [x, y, sz] of L.r) r.push(box(sz ?? 0.3, (sz ?? 0.3) * 0.62, 0.06, x, y, z0, [1.0, 0.1, 0.06]));
  return { w: mergeGeos(w), r: mergeGeos(r) };
}

// ------------------------------------------------------------------ Wagen aufbauen
export function buildRailCar(spec) {
  const make = (near) => {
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
    for (const z of spec.ac || []) parts.push(tp(new THREE.BoxGeometry(W * 0.46, 0.3, spec.acLen ?? 2.6).translate(0, roofY + 0.14, z), [0.62, 0.64, 0.67], 0));
    if (spec.roofBox) for (const [z, len] of spec.roofBox) parts.push(tp(new THREE.BoxGeometry(W * 0.62, 0.36, len).translate(0, roofY + 0.16, z), [0.5, 0.52, 0.55], 0));
    if (near) for (const z of spec.pan || []) parts.push(...pantograph(z, roofY, spec.wireY));
    else for (const z of spec.pan || []) parts.push(tp(new THREE.BoxGeometry(1.9, 0.05, 0.35).translate(0, spec.wireY ?? 5.45, z), [0.06, 0.06, 0.06], 0), beam([0, roofY, z + 0.5], [0, (spec.wireY ?? 5.45) - 0.05, z], 0.1, 0.1, [0.25, 0.26, 0.28], 3));
    // Puffer und Kupplung
    if (spec.buffers) for (const f of [-1, 1]) for (const s of [-1, 1]) {
      parts.push(tp(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 8).rotateX(PI / 2).translate(s * 0.9, spec.bufY ?? 1.0, f * (L / 2 + 0.22)), STEEL, 3));
      parts.push(tp(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 10).rotateX(PI / 2).translate(s * 0.9, spec.bufY ?? 1.0, f * (L / 2 + 0.47)), [0.5, 0.5, 0.5], 3));
    }
    if (spec.nose && near) parts.push(tp(new THREE.BoxGeometry(0.5, 0.34, 0.5).translate(0, spec.skirt + 0.1, -L / 2 + 0.1), [0.07, 0.07, 0.08], 0));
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
