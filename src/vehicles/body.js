// Karosserie-Generator für alle Fahrzeuge
// Querschnitte entlang der Fahrzeuglänge mit echten Radlauf-Ausschnitten und dunklen Radhäusern, Schwellern,
// Schulter, Kotflügel-Wölbungen und einem Greenhouse aus Scheiben, Säulen und Dach. Farbgrenzen (Glas/Säule/Lack)
// und Kanten (Radlaufenden) werden über doppelte Ringe scharf gehalten.
import * as THREE from 'three';

// Glatte Interpolation durch Stützpunkte [[t, v], ...]
export function prof(points) {
  return (t) => {
    if (t <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++) {
      if (t <= points[i][0]) {
        const a = points[i - 1], b = points[i];
        const x = (t - a[0]) / Math.max(1e-9, b[0] - a[0]);
        const s = x * x * (3 - 2 * x);
        return a[1] + (b[1] - a[1]) * s;
      }
    }
    return points[points.length - 1][1];
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Polylinie nach Bogenlänge neu abtasten; Knicke bekommen zusätzliches Gewicht (mehr Punkte in Rundungen)
export function resample(pts, n, bend = 0.06) {
  const w = [0];
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
    let ang = 0;
    if (i > 1) {
      const ax = pts[i - 1][0] - pts[i - 2][0], ay = pts[i - 1][1] - pts[i - 2][1];
      const la = Math.hypot(ax, ay), lb = Math.hypot(dx, dy);
      if (la > 1e-7 && lb > 1e-7) ang = Math.acos(clamp((ax * dx + ay * dy) / (la * lb), -1, 1));
    }
    w.push(w[i - 1] + Math.hypot(dx, dy) + bend * ang);
  }
  const total = w[w.length - 1], out = [];
  if (!(total > 1e-9)) { for (let k = 0; k < n; k++) out.push([pts[0][0], pts[0][1]]); return out; }
  let j = 1;
  for (let k = 0; k < n; k++) {
    const target = total * k / (n - 1);
    while (j < pts.length - 1 && w[j] < target) j++;
    const w0 = w[j - 1], w1 = w[j], f = w1 > w0 ? clamp((target - w0) / (w1 - w0), 0, 1) : 0;
    out.push([pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * f, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * f]);
  }
  return out;
}

// Teil einer (in y steigenden) Polylinie ab y >= yMin bzw. bis y <= yMax
function clipStart(poly, yMin) {
  if (poly[0][1] >= yMin) return poly;
  for (let i = 1; i < poly.length; i++) {
    if (poly[i][1] >= yMin) {
      const a = poly[i - 1], b = poly[i], f = (yMin - a[1]) / Math.max(1e-9, b[1] - a[1]);
      return [[a[0] + (b[0] - a[0]) * f, yMin], ...poly.slice(i)];
    }
  }
  return [poly[poly.length - 1]];
}
function clipEnd(poly, yMax) {
  if (poly[0][1] >= yMax) return [poly[0]];
  for (let i = 1; i < poly.length; i++) {
    if (poly[i][1] >= yMax) {
      const a = poly[i - 1], b = poly[i], f = (yMax - a[1]) / Math.max(1e-9, b[1] - a[1]);
      return [...poly.slice(0, i), [a[0] + (b[0] - a[0]) * f, yMax]];
    }
  }
  return poly;
}

// Regionen eines Querschnitts
const UNDER = 0, WELL = 1, SKIRT = 2, BODY = 3, GSIDE = 4, GCORNER = 5, GTOP = 6;

/*
  P = {
    zF, zR                         Bug / Heck (z, vorne negativ)
    axles: [{ z, r, R }]           Radmitte, Reifenradius, Radlaufradius
    xIn                            Innenkante der Radhäuser (|x|)
    yb(t)                          Unterboden
    wS(t), yWide(t)                halbe Breite und Höhe der breitesten Stelle
    yC(t), crown(t)                Oberfläche (Mittellinie) und Abfall zur Seite
    pods: [{ axle, z, lz, x, w, h }]  Kotflügel-Wölbungen (Gauß in z und x)
    rc, rcy, tumble, tuck, sill, skirt, lipT, fenderMin
    gh: { ws, roofA, roofB, rear, sideEnd, pillars: [[t0,t1]], bw(t), tw(t), yRoof(t), crown, rc, rcy, bulge, wsPow, rwPow }
    colors: { paint, glass, under, well, skirt, roof, rail, aPillar, cPillar, bPillar, rearWin, front, rear }  je { c:[r,g,b], tint, glass }
    res: { n, body, arch, gs, gc, gr, bend, crisp }
    tint: true -> Attribut 'tint' (für Instanz-Einfärbung im Verkehr)
    splitGlass: true -> Gruppe 0 = Karosserie, Gruppe 1 = Glas
  }
*/
export function buildBody(P) {
  const zF = P.zF, zR = P.zR, Lz = zR - zF;
  const zAt = (t) => zF + Lz * t, tAt = (z) => (z - zF) / Lz;
  const G = P.gh || null;
  const C = P.colors;
  const res = { n: 48, body: 12, arch: 12, bend: 0.06, gs: 4, gc: 4, gr: 5, crisp: true, ...(P.res || {}) };
  const pods = P.pods || [];
  const fenderMin = P.fenderMin ?? 0.05;
  const topY0 = (x, t) => P.yC(t) - P.crown(t) * Math.min(1, x / P.wS(t)) ** 2;
  const podAt = (pd, x, t) => pd.h * Math.exp(-(((zAt(t) - pd.z) / pd.lz) ** 2)) * Math.exp(-(((x - pd.x) / pd.w) ** 2));
  const topY = (x, t) => { let y = topY0(x, t); for (const pd of pods) y += podAt(pd, x, t); return y; };
  // Kotflügel über den Rädern mindestens so hoch wie der Radlauf plus Material
  for (const pd of pods) {
    const A = pd.axle; if (!A) continue;
    const tA = tAt(A.z), xT = P.wS(tA) - P.tumble - P.rc;
    const need = A.r + A.R + fenderMin + 0.01;
    const have = topY(xT, tA);
    const gf = Math.exp(-(((xT - pd.x) / pd.w) ** 2));
    if (have < need && gf > 0.05) pd.h += (need - have) / gf;
  }

  const geomAt = (t) => {
    const yb = P.yb(t), wS = P.wS(t);
    const ySill = yb + (P.sill ?? 0.03);
    const xSh = wS - P.tumble, xT = xSh - P.rc;
    const yTopEdge = topY(xT, t);
    const ySh = Math.max(ySill + 0.06, yTopEdge - P.rcy);
    const yWide = clamp(P.yWide(t), ySill + 0.03, ySh - 0.02);
    return { t, z: zAt(t), yb, wS, ySill, xSh, xT, yTopEdge, ySh, yWide };
  };
  const sideX = (y, s) => {
    if (y <= s.yWide) { const v = (s.yWide - y) / Math.max(0.04, s.yWide - s.ySill); return s.wS * (1 - P.tuck * v * v); }
    const v = Math.min(1, (y - s.yWide) / Math.max(0.02, s.ySh - s.yWide));
    return s.wS - P.tumble * v * v;
  };
  // Seite (Schweller bis Schulter), Rundung, Oberfläche bis zum Greenhouse-Fuß
  const outerPoly = (s, bw) => {
    const pts = [], t = s.t, NS = 14, NC = 8, NT = 10;
    for (let i = 0; i <= NS; i++) { const y = s.ySill + (s.ySh - s.ySill) * i / NS; pts.push([sideX(y, s), y]); }
    for (let i = 1; i <= NC; i++) { const a = i / NC * Math.PI / 2; pts.push([s.xT + P.rc * Math.cos(a), s.ySh + (s.yTopEdge - s.ySh) * Math.sin(a)]); }
    for (let i = 1; i <= NT; i++) { const x = s.xT + (bw - s.xT) * i / NT; pts.push([x, topY(x, t)]); }
    return pts;
  };
  const archY = (z) => {
    let y = -1;
    for (const A of P.axles) { const dz = z - A.z; if (Math.abs(dz) <= A.R + 1e-7) y = Math.max(y, A.r + Math.sqrt(Math.max(0, A.R * A.R - dz * dz))); }
    return y;
  };
  const ramp = (t) => {
    if (!G || t <= G.ws || t >= G.rear) return 0;
    if (t < G.roofA) return Math.pow((t - G.ws) / (G.roofA - G.ws), G.wsPow || 1);
    if (t <= G.roofB) return 1;
    return Math.pow((G.rear - t) / (G.rear - G.roofB), G.rwPow || 1);
  };
  const GS = res.gs, GC = res.gc, GR = res.gr;
  const bwAt = (t, s) => Math.max(0.05, Math.min(G ? G.bw(t) : s.xT * 0.55, s.xT - 0.03));
  // Greenhouse: Seitenscheibe (GS) | Ecke/Säule (GC) | Dach/Scheibe (GR); flach auf der Haube, wenn ramp = 0
  const ghPts = (s, bw) => {
    const t = s.t, yB = topY(bw, t), k = ramp(t);
    const flat = [];
    for (let i = 0; i < GS + GC; i++) flat.push([bw, yB]);
    for (let i = 0; i < GR; i++) { const x = bw * (1 - i / (GR - 1)); flat.push([x, topY(x, t)]); }
    if (k <= 0) return flat;
    const tw = Math.min(G.tw(t), bw), yR = G.yRoof(t), rcg = Math.min(G.rc, tw * 0.45);
    const roofY = (x) => yR - G.crown * (x / tw) ** 2;
    const xCe = tw - rcg, yCe = roofY(xCe), yE = Math.max(yB + 0.02, yCe - rcg * (G.rcy || 0.8));
    const raised = [];
    for (let i = 0; i < GS; i++) { const u = i / (GS - 1); raised.push([bw + (tw - bw) * u + (G.bulge || 0) * u * (1 - u), yB + (yE - yB) * u]); }
    for (let i = 0; i < GC; i++) { const a = i / (GC - 1) * Math.PI / 2; raised.push([xCe + rcg * Math.cos(a), yE + (yCe - yE) * Math.sin(a)]); }
    for (let i = 0; i < GR; i++) { const x = xCe * (1 - i / (GR - 1)); raised.push([x, roofY(x)]); }
    return raised.map((p, i) => [flat[i][0] + (p[0] - flat[i][0]) * k, flat[i][1] + (p[1] - flat[i][1]) * k]);
  };
  // halber Querschnitt (rechte Seite, von unten Mitte bis oben Mitte)
  const half = (t) => {
    const s = geomAt(t);
    const ya = archY(s.z), inArch = ya > 0;
    const yW = inArch ? Math.min(Math.max(ya, s.ySill), s.yTopEdge - fenderMin) : s.yb;
    const bw = bwAt(t, s);
    const yLip = inArch ? Math.max(yW, s.ySill) : s.ySill;
    // feste Verteilung der Punkte (unabhängig vom Radlauf); Punkte unterhalb der Radlaufkante fallen auf die Kante
    const full = outerPoly(s, bw);
    const lip = clipStart(full, yLip)[0];
    const ySk = Math.max(s.ySill, s.yb + (P.skirt || 0));
    const sk = resample(clipEnd(full, ySk), 2, 0);
    const bd = resample(clipStart(full, ySk), res.body, res.bend);
    let below = true;
    for (const p of sk) { if (below && p[1] < yLip) { p[0] = lip[0]; p[1] = lip[1]; } else below = false; }
    for (const p of bd) { if (below && p[1] < yLip) { p[0] = lip[0]; p[1] = lip[1]; } else below = false; }
    const xLipIn = lip[0] - (P.lipT ?? 0.03);
    const xIn = Math.min(P.xIn, xLipIn - 0.06);
    const yCeil = inArch ? yW : s.yb;
    const gh = ghPts(s, bw);
    const pts = [[0, s.yb, UNDER], [xIn, s.yb, UNDER], [xIn, s.yb, WELL], [xIn, yCeil, WELL], [xLipIn, yCeil, WELL]];
    for (const p of sk) pts.push([p[0], p[1], SKIRT]);
    for (const p of bd) pts.push([p[0], p[1], BODY]);
    for (let i = 0; i < gh.length; i++) pts.push([gh[i][0], gh[i][1], i < GS ? GSIDE : i < GS + GC ? GCORNER : GTOP]);
    return { z: s.z, pts };
  };
  const ghColor = (reg, t) => {
    if (!G || t < G.ws || t > G.rear) return C.paint;
    if (reg === GTOP) return t < G.roofA ? C.glass : t <= G.roofB ? (C.roof || C.paint) : (C.rearWin || C.glass);
    if (reg === GCORNER) return t < G.roofA ? (C.aPillar || C.paint) : t <= G.roofB ? (C.rail || C.roof || C.paint) : (C.cPillar || C.paint);
    if (t > G.sideEnd) return C.cPillar || C.paint;
    if (G.pillars) for (const [p0, p1] of G.pillars) if (t >= p0 && t <= p1) return C.bPillar || C.paint;
    return C.glass;
  };
  const colorOf = (reg, t) => reg === UNDER ? C.under : reg === WELL ? C.well : reg === SKIRT ? (C.skirt || C.paint) : reg === BODY ? C.paint : ghColor(reg, t);

  // Abtastung entlang der Länge
  const S = [];
  const add = (t, cs = 0, wall = false) => S.push({ t: clamp(t, 0, 1), cs, wall });
  const bounds = [];
  if (G && res.crisp) {
    bounds.push(G.ws, G.roofA, G.roofB, G.rear);
    if (G.sideEnd < G.rear) bounds.push(G.sideEnd);
    if (G.pillars) for (const p of G.pillars) bounds.push(p[0], p[1]);
  }
  const eps = 0.004 / Lz;
  const archRanges = P.axles.map(A => [tAt(A.z - A.R), tAt(A.z + A.R)]);
  for (let i = 0; i <= res.n; i++) {
    const t = i / res.n;
    if (archRanges.some(([a0, a1]) => t > a0 - 3 * eps && t < a1 + 3 * eps)) continue;
    if (bounds.some(bb => Math.abs(t - bb) < 0.006)) continue;
    add(t);
  }
  for (const A of P.axles) {
    for (let i = res.crisp ? 1 : 0; i <= (res.crisp ? res.arch - 1 : res.arch); i++) add(tAt(A.z + A.R * Math.sin(-Math.PI / 2 + Math.PI * i / res.arch)));
    const t0 = tAt(A.z - A.R), t1 = tAt(A.z + A.R);
    if (res.crisp) {
      // Radlauf-Enden: eigene Ringe für die (dunkle) Stirnwand zwischen außen und innen
      add(t0 - eps, -1); add(t0 - eps, 1, true); add(t0, -1, true); add(t0, 1);
      add(t1, -1); add(t1, 1, true); add(t1 + eps, -1, true); add(t1 + eps, 1);
    } else { add(t0 - eps); add(t1 + eps); }
  }
  for (const bb of bounds) { add(bb, -1); add(bb, 1); }
  S.sort((p, q) => p.t - q.t || p.cs - q.cs);

  const rings = S.map(sm => { const h = half(sm.t); return { z: h.z, pts: h.pts, tc: sm.t + sm.cs * 1e-6, wall: sm.wall, cols: null }; });
  for (const R of rings) R.cols = R.pts.map(p => colorOf(p[2], R.tc));
  // Stirnwände der Radläufe dunkel, wo sich die Ringe unterscheiden
  for (let i = 0; i + 1 < rings.length; i++) {
    const A = rings[i], Bq = rings[i + 1];
    if (!A.wall || !Bq.wall) continue;
    for (let j = 0; j < A.pts.length; j++) {
      if (Math.abs(A.pts[j][0] - Bq.pts[j][0]) + Math.abs(A.pts[j][1] - Bq.pts[j][1]) > 0.004) { A.cols[j] = C.well; Bq.cols[j] = C.well; }
    }
  }
  const K = rings[0].pts.length, Mr = 2 * K - 2;
  const pos = [], colA = [], tintA = [], glassV = [];
  const pushV = (x, y, z, cc) => { pos.push(x, y, z); colA.push(cc.c[0], cc.c[1], cc.c[2]); tintA.push(cc.tint || 0); glassV.push(cc.glass ? 1 : 0); };
  for (const R of rings) {
    const cols = R.cols;
    for (let j = 0; j < K; j++) pushV(R.pts[j][0], R.pts[j][1], R.z, cols[j]);
    for (let j = K - 2; j >= 1; j--) pushV(-R.pts[j][0], R.pts[j][1], R.z, cols[j]);
  }
  const body = [], glass = [];
  const area2 = (a, b, c) => {
    const ax = pos[b * 3] - pos[a * 3], ay = pos[b * 3 + 1] - pos[a * 3 + 1], az = pos[b * 3 + 2] - pos[a * 3 + 2];
    const bx = pos[c * 3] - pos[a * 3], by = pos[c * 3 + 1] - pos[a * 3 + 1], bz = pos[c * 3 + 2] - pos[a * 3 + 2];
    const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
    return cx * cx + cy * cy + cz * cz;
  };
  const tri = (a, b, c) => { if (area2(a, b, c) < 1e-14) return; (glassV[a] && glassV[b] && glassV[c] ? glass : body).push(a, b, c); };
  for (let i = 0; i + 1 < rings.length; i++) {
    if (rings[i].z === rings[i + 1].z) continue;
    for (let j = 0; j < Mr; j++) {
      const a = i * Mr + j, b = i * Mr + (j + 1) % Mr, c = (i + 1) * Mr + j, d = (i + 1) * Mr + (j + 1) % Mr;
      tri(a, b, c); tri(b, d, c);
    }
  }
  // Stirnflächen vorne/hinten
  const cap = (ri, front) => {
    const base = pos.length / 3, z = rings[ri].z;
    const cc = front ? (C.front || C.paint) : (C.rear || C.paint);
    let cy = 0;
    for (let j = 0; j < Mr; j++) { const v = (ri * Mr + j) * 3; pushV(pos[v], pos[v + 1], z, cc); cy += pos[v + 1]; }
    pushV(0, cy / Mr, z, cc);
    const ci = base + Mr;
    for (let j = 0; j < Mr; j++) {
      const a = base + j, b = base + (j + 1) % Mr;
      if (area2(ci, a, b) < 1e-14) continue;
      if (front) body.push(ci, b, a); else body.push(ci, a, b);
    }
  };
  cap(0, true); cap(rings.length - 1, false);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3));
  if (P.tint) g.setAttribute('tint', new THREE.Float32BufferAttribute(tintA, 1));
  g.setIndex(body.concat(glass));
  if (P.splitGlass) { g.addGroup(0, body.length, 0); g.addGroup(body.length, glass.length, 1); }
  g.computeVertexNormals();
  g.computeBoundingSphere();

  // Hilfen zum Platzieren von Anbauteilen auf der Oberfläche
  const sideAt = (t, y) => { const s = geomAt(t); return y <= s.ySh ? sideX(y, s) : s.xT + P.rc * Math.cos(Math.asin(clamp((y - s.ySh) / Math.max(1e-3, s.yTopEdge - s.ySh), 0, 1))); };
  const beltAt = (t) => { const s = geomAt(t), bw = bwAt(t, s); return { x: bw, y: topY(bw, t) }; };
  const roofAt = (t) => { if (!G) return topY(0, t); const k = ramp(t); return topY(0, t) + (G.yRoof(t) - topY(0, t)) * k; };
  return { geo: g, topY, sideAt, beltAt, roofAt, geomAt, ramp, zAt, tAt, rings: rings.length, ringSize: Mr };
}

// ---------- weitere Bausteine

// Quader mit abgerundeten senkrechten Kanten (und leicht gerundeter Ober-/Unterkante), Mitte (x, y, z)
export function roundBox(w, h, d, rad, x, y, z, bevel = 0.04, seg = 3) {
  const r = Math.min(rad, w / 2 - 0.01, d / 2 - 0.01);
  const bv = Math.min(bevel, h / 4);
  const s = new THREE.Shape();
  const hw = w / 2 - bv, hd = d / 2 - bv, rr = Math.max(0.005, r - bv);
  s.moveTo(-hw + rr, -hd);
  s.lineTo(hw - rr, -hd); s.quadraticCurveTo(hw, -hd, hw, -hd + rr);
  s.lineTo(hw, hd - rr); s.quadraticCurveTo(hw, hd, hw - rr, hd);
  s.lineTo(-hw + rr, hd); s.quadraticCurveTo(-hw, hd, -hw, hd - rr);
  s.lineTo(-hw, -hd + rr); s.quadraticCurveTo(-hw, -hd, -hw + rr, -hd);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * bv, bevelEnabled: bv > 0.002, bevelThickness: bv, bevelSize: bv, bevelSegments: 2, curveSegments: seg });
  // Extrusion entlang +z -> nach oben drehen
  g.rotateX(-Math.PI / 2);
  g.translate(x, y - h / 2 + bv, z);
  return g;
}

// Geometrien mit Position, Normale, Farbe und Tönungs-Kennung zusammenführen
export function mergeTinted(geos) {
  let nv = 0, ni = 0;
  for (const g of geos) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), tin = new Float32Array(nv), idx = new Uint32Array(ni);
  let vo = 0, io = 0;
  for (const g of geos) {
    const n = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(g.attributes.position.array, vo * 3);
    nor.set(g.attributes.normal.array, vo * 3);
    if (g.attributes.color) col.set(g.attributes.color.array, vo * 3); else col.fill(1, vo * 3, (vo + n) * 3);
    if (g.attributes.tint) tin.set(g.attributes.tint.array, vo); else tin.fill(g.userData.tint || 0, vo, vo + n);
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.array[i] + vo;
    else for (let i = 0; i < n; i++) idx[io++] = vo + i;
    vo += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setAttribute('tint', new THREE.BufferAttribute(tin, 1));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  return out;
}

// Reifen als Drehkörper (Achse X, Mitte 0): Flanken, runde Schultern, Lauffläche
export function tireGeo(r, w, segs = 32, rimR = 0.7) {
  const ri = r * rimR, hw = w / 2, sh = Math.min(0.045, w * 0.16, (r - ri) * 0.4);
  const pts = [];
  pts.push([ri * 1.02, -hw * 0.82]);
  pts.push([ri + (r - ri) * 0.4, -hw * 0.99]);
  pts.push([r - sh, -hw]);
  for (let i = 1; i < 4; i++) { const a = i / 4 * Math.PI / 2; pts.push([r - sh + sh * Math.sin(a), -hw + sh - sh * Math.cos(a)]); }
  pts.push([r, -hw + sh]);
  pts.push([r, hw - sh]);
  for (let i = 1; i < 4; i++) { const a = i / 4 * Math.PI / 2; pts.push([r - sh + sh * Math.cos(a), hw - sh + sh * Math.sin(a)]); }
  pts.push([r - sh, hw]);
  pts.push([ri + (r - ri) * 0.4, hw * 0.99]);
  pts.push([ri * 1.02, hw * 0.82]);
  const g = new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), segs);
  g.rotateZ(-Math.PI / 2);
  return g;
}

// Felge: Felgenbett, Horn, Speichen (konkav), Nabe; Bremsscheibe dahinter. Außenseite = +x
export function rimGeo(r, w, spokes, opts = {}) {
  const ri = r * (opts.rimR || 0.7), hw = w / 2, segs = opts.segs || 28;
  const rimC = new THREE.Color(opts.color || '#c0c3c8'), darkC = new THREE.Color(opts.inner || '#2a2b2e'), discC = new THREE.Color('#6b6d70');
  const parts = [];
  const col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!g.index) { const ix = []; for (let i = 0; i < n; i++) ix.push(i); g.setIndex(ix); } return g; };
  // Felgenbett (innen dunkel)
  const bed = new THREE.CylinderGeometry(ri * 0.97, ri * 0.97, w * 0.86, segs, 1, true); bed.rotateZ(Math.PI / 2);
  bed.scale(-1, 1, 1); // Innenseite sichtbar (Wicklung gedreht)
  { const nn = bed.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i)); }
  parts.push(col(bed, darkC));
  // Horn (äußerer Ring)
  const lip = new THREE.LatheGeometry([new THREE.Vector2(ri * 0.86, hw * 0.86), new THREE.Vector2(ri * 0.97, hw * 0.93), new THREE.Vector2(ri * 1.03, hw * 0.9), new THREE.Vector2(ri * 1.04, hw * 0.8)].reverse(), segs);
  lip.rotateZ(-Math.PI / 2);
  parts.push(col(lip, rimC));
  // Speichen
  const conc = opts.concave ?? 0.05;
  const xAt = (rad) => hw * 0.86 - conc * (1 - rad / ri) - 0.01;
  const spoke = (ang, w0, w1, depth) => {
    const g = new THREE.BoxGeometry(depth, 1, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getY(i) + 0.5; // 0 Nabe, 1 Horn
      const rad = r * 0.17 + (ri * 0.9 - r * 0.17) * u;
      const wid = w0 + (w1 - w0) * u;
      p.setXYZ(i, xAt(rad) + p.getX(i), rad, p.getZ(i) * wid);
    }
    g.computeVertexNormals();
    g.rotateX(ang);
    return col(g, rimC);
  };
  const n = spokes || 5;
  const style = opts.style || (n >= 10 ? 'many' : 'twin');
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    if (style === 'twin') { parts.push(spoke(a - 0.09, r * 0.13, r * 0.07, 0.035)); parts.push(spoke(a + 0.09, r * 0.13, r * 0.07, 0.035)); }
    else if (style === 'y') { parts.push(spoke(a, r * 0.16, r * 0.08, 0.04)); parts.push(spoke(a + Math.PI / n, r * 0.06, r * 0.04, 0.03)); }
    else parts.push(spoke(a, r * 0.09, r * 0.085, 0.035));
  }
  // Nabe
  const hub = new THREE.CylinderGeometry(r * 0.2, r * 0.22, 0.05, 16); hub.rotateZ(Math.PI / 2); hub.translate(xAt(r * 0.2) + 0.005, 0, 0);
  parts.push(col(hub, rimC));
  const cap = new THREE.CylinderGeometry(r * 0.07, r * 0.07, 0.02, 12); cap.rotateZ(Math.PI / 2); cap.translate(xAt(r * 0.2) + 0.035, 0, 0);
  parts.push(col(cap, new THREE.Color(opts.capColor || '#1a1a1c')));
  // Bremsscheibe
  const disc = new THREE.CylinderGeometry(ri * 0.86, ri * 0.86, 0.028, segs); disc.rotateZ(Math.PI / 2); disc.translate(hw * 0.1, 0, 0);
  parts.push(col(disc, discC));
  return parts;
}
