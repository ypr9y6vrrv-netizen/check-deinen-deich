// Fahrzeuge im Straßenverkehr: Pkw, Lkw und Busse als Instanz-Modelle (nah, fern und ganz einfach für weit entfernte und geparkte)
import * as THREE from 'three';
import { mergeGeos } from '../world/assets.js';
import { buildBody, prof, roundBox, mergeTinted, tireGeo } from './body.js';
import { box, tp } from './models.js';

// ---------- Verkehrsfahrzeuge (Vertex-Farben + Tönungs-Kennung, für InstancedMesh mit Instanzfarbe)
const T_PAINT = { c: [1, 1, 1], tint: 1 }, T_GLASS = { c: [0.05, 0.06, 0.075], tint: -1 }, T_BLACK = { c: [0.035, 0.035, 0.038], tint: 0 };
const T_UNDER = { c: [0.03, 0.03, 0.03], tint: 0 }, T_WELL = { c: [0.014, 0.014, 0.014], tint: 0 }, T_PLAST = { c: [0.06, 0.06, 0.064], tint: 0 };

// Verkehrsrad: Reifen + Felgenschüssel (Metall), Achse X, Außenseite +x
function trafficWheel(r, w, x, y, z, side, near) {
  const parts = [];
  const segs = near ? 16 : 10;
  const tire = near ? tireGeo(r, w, segs, 0.66) : new THREE.CylinderGeometry(r, r, w, segs, 1).rotateZ(Math.PI / 2);
  parts.push(tp(tire, [0.03, 0.03, 0.03], 0));
  const ri = r * 0.66;
  const dish = new THREE.LatheGeometry([new THREE.Vector2(ri * 1.0, w * 0.42), new THREE.Vector2(ri * 0.88, w * 0.46), new THREE.Vector2(ri * 0.35, w * 0.38), new THREE.Vector2(ri * 0.12, w * 0.44), new THREE.Vector2(0.001, w * 0.44)], segs);
  dish.rotateZ(-Math.PI / 2);
  parts.push(tp(dish, [0.55, 0.56, 0.58], 3));
  const out = parts.map(g => { if (side < 0) g.scale(-1, 1, 1); g.translate(x, y, z); return g; });
  // Spiegelung dreht die Wicklung: Indizes umkehren
  if (side < 0) for (const g of out) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
  return out;
}

export function buildTrafficTypes() {
  const types = [];
  const car = (name, o) => {
    const { L, W, H, r } = o, hw = W / 2;
    const zF = -L / 2, zR = L / 2, zFa = zF + o.ohF, zRa = zFa + o.wb;
    const clear = o.clear ?? 0.15;
    const xw = hw - (o.inset ?? 0.2), ww = o.ww ?? 0.22;
    const A0 = { z: zFa, r, R: r + 0.05 }, A1 = { z: zRa, r, R: r + 0.05 };
    const yC = prof(o.top.map(([t, f]) => [t, f * H]));
    const g = o.gh;
    const mk = (near) => buildBody({
      zF, zR, tint: true,
      axles: [{ ...A0 }, { ...A1 }], xIn: xw - ww / 2 - 0.06,
      yb: prof([[0, clear + 0.14], [0.05, clear + 0.05], [0.12, clear], [0.88, clear], [0.95, clear + 0.05], [1, clear + 0.14]]),
      wS: prof([[0, hw * 0.86], [0.035, hw * 0.95], [0.1, hw], [0.9, hw], [0.97, hw * 0.96], [1, hw * (o.tailW ?? 0.9)]]),
      yWide: () => clear + (o.wide ?? 0.42),
      yC, crown: () => o.crown ?? 0.04,
      pods: [],
      rc: o.rc ?? 0.07, rcy: o.rcy ?? 0.06, tumble: o.tumble ?? 0.035, tuck: 0.06, skirt: o.skirt || 0, lipT: 0.025, fenderMin: 0.05,
      gh: {
        ws: g.ws, roofA: g.roofA, roofB: g.roofB, rear: g.rear, sideEnd: g.sideEnd, pillars: g.pillars,
        bw: prof([[g.ws, hw * g.bw[0]], [g.rear, hw * g.bw[1]]]), tw: prof([[g.ws, hw * g.tw[0]], [g.roofB, hw * g.tw[1]], [g.rear, hw * g.tw[2]]]),
        yRoof: prof(g.roof.map(([t, f]) => [t, f * H])), crown: g.crown ?? 0.04, rc: g.rc ?? 0.09, rcy: 0.8, bulge: 0.015, wsPow: g.wsPow || 1, rwPow: g.rwPow || 1,
      },
      colors: { paint: T_PAINT, glass: T_GLASS, under: T_UNDER, well: T_WELL, skirt: o.skirt ? T_PLAST : T_PAINT, bPillar: T_BLACK, aPillar: o.aPillar || T_PAINT, cPillar: o.cPillar || T_PAINT, rearWin: o.rearWin || T_GLASS, roof: o.roofC || T_PAINT },
      res: near ? { n: 24, body: 7, arch: 8, gs: 3, gc: 3, gr: 4, bend: 0.05 } : { n: 12, body: 4, arch: 5, gs: 2, gc: 2, gr: 3, crisp: false },
    });
    const Bn = mk(true), Bf = mk(false);
    const extras = (B, near) => {
      const p = [B.geo];
      for (const z of [zFa, zRa]) for (const s of [1, -1]) p.push(...trafficWheel(r, ww, s * xw, r, z, s, near));
      const yF = B.topY(hw * 0.62, 0.02) - 0.07;
      // Kühlergrill, Kennzeichen vorn/hinten, Spiegel
      p.push(tp(new THREE.BoxGeometry(W * 0.42, o.grilleH ?? 0.12, 0.02).translate(0, yF - 0.06, zF - 0.006), [0.03, 0.03, 0.035], 0));
      p.push(tp(new THREE.BoxGeometry(0.5, 0.11, 0.012).translate(0, clear + 0.2, zF - 0.012), [0.85, 0.85, 0.85], 0));
      p.push(tp(new THREE.BoxGeometry(0.5, 0.11, 0.012).translate(0, (B.geomAt(1).yb + B.topY(0, 1)) / 2 - 0.02, zR + 0.008), [0.85, 0.85, 0.85], 0));
      if (near) {
        const tm = g.ws + (g.roofA - g.ws) * 0.15, belt = B.beltAt(tm);
        for (const s of [1, -1]) p.push(tp(new THREE.BoxGeometry(0.18, 0.11, 0.1).translate(s * (belt.x + 0.14), belt.y + 0.08, B.zAt(tm)), [1, 1, 1], 1));
      }
      return mergeTinted(p);
    };
    const geo = extras(Bn, true), geoFar = extras(Bf, false);
    const headY = Bn.topY(hw * 0.62, 0.02) - 0.07, tailY = Bn.topY(hw * 0.66, 0.985) - 0.08;
    const lights = mergeGeos([
      box(0.32, 0.09, 0.08, hw * 0.64, headY, zF + 0.035, '#fff6e0'), box(0.32, 0.09, 0.08, -hw * 0.64, headY, zF + 0.035, '#fff6e0'),
      box(0.34, 0.1, 0.06, hw * 0.68, tailY, zR - 0.015, '#ff1a10'), box(0.34, 0.1, 0.06, -hw * 0.68, tailY, zR - 0.015, '#ff1a10'),
    ]);
    types.push({ name, L, W, H, geo, geoFar, lights, headY, tailY });
  };
  car('limousine', {
    L: 4.8, W: 1.84, H: 1.45, r: 0.33, wb: 2.85, ohF: 0.92, clear: 0.14,
    top: [[0, 0.46], [0.04, 0.56], [0.13, 0.64], [0.3, 0.69], [0.55, 0.705], [0.79, 0.72], [0.95, 0.72], [1, 0.66]],
    gh: { ws: 0.3, roofA: 0.45, roofB: 0.67, rear: 0.8, sideEnd: 0.74, pillars: [[0.545, 0.565]], bw: [0.86, 0.84], tw: [0.74, 0.72, 0.68], roof: [[0.3, 0.97], [0.45, 1], [0.56, 1.005], [0.67, 0.99], [0.8, 0.95]] },
  });
  car('kompakt', {
    L: 4.25, W: 1.79, H: 1.47, r: 0.32, wb: 2.62, ohF: 0.86, clear: 0.14, tailW: 0.94,
    top: [[0, 0.44], [0.05, 0.55], [0.14, 0.62], [0.28, 0.67], [0.6, 0.69], [0.92, 0.7], [1, 0.66]],
    gh: { ws: 0.28, roofA: 0.43, roofB: 0.83, rear: 0.97, sideEnd: 0.88, pillars: [[0.565, 0.585]], bw: [0.86, 0.84], tw: [0.75, 0.73, 0.66], roof: [[0.28, 0.97], [0.43, 1], [0.6, 1.005], [0.83, 0.98], [0.97, 0.78]], rwPow: 0.8 },
  });
  car('kombi', {
    L: 4.9, W: 1.85, H: 1.5, r: 0.33, wb: 2.85, ohF: 0.92, clear: 0.14, tailW: 0.94,
    top: [[0, 0.45], [0.04, 0.55], [0.13, 0.62], [0.29, 0.67], [0.6, 0.69], [0.93, 0.7], [1, 0.66]],
    gh: { ws: 0.29, roofA: 0.43, roofB: 0.92, rear: 0.99, sideEnd: 0.925, pillars: [[0.53, 0.55], [0.75, 0.77]], bw: [0.86, 0.84], tw: [0.75, 0.74, 0.7], roof: [[0.29, 0.97], [0.43, 1], [0.7, 1.0], [0.92, 0.985], [0.99, 0.86]] },
  });
  car('suv', {
    L: 4.75, W: 1.93, H: 1.72, r: 0.38, wb: 2.85, ohF: 0.9, clear: 0.21, skirt: 0.2, inset: 0.22, ww: 0.24, wide: 0.5, tailW: 0.94,
    top: [[0, 0.46], [0.04, 0.56], [0.13, 0.62], [0.3, 0.65], [0.6, 0.665], [0.93, 0.675], [1, 0.62]],
    gh: { ws: 0.3, roofA: 0.43, roofB: 0.9, rear: 0.98, sideEnd: 0.9, pillars: [[0.535, 0.56], [0.74, 0.76]], bw: [0.87, 0.85], tw: [0.77, 0.76, 0.72], roof: [[0.3, 0.97], [0.43, 1], [0.7, 1.0], [0.9, 0.985], [0.98, 0.88]] },
  });
  car('transporter', {
    L: 5.9, W: 2.0, H: 2.5, r: 0.36, wb: 3.66, ohF: 0.95, clear: 0.18, inset: 0.21, ww: 0.23, wide: 0.6, tailW: 0.98, rc: 0.08, crown: 0.03, tumble: 0.02,
    top: [[0, 0.3], [0.04, 0.37], [0.1, 0.42], [0.14, 0.46], [0.5, 0.465], [1, 0.465]],
    gh: { ws: 0.135, roofA: 0.245, roofB: 0.985, rear: 0.999, sideEnd: 0.33, bw: [0.9, 0.92], tw: [0.86, 0.9, 0.9], roof: [[0.135, 0.9], [0.245, 1], [0.6, 1.0], [0.985, 0.995], [0.999, 0.99]], crown: 0.05, rc: 0.12 },
    rearWin: T_PAINT,
  });
  // Lkw (Sattelzug) und Bus
  types.push(buildSemi());
  return types;
}

// Sattelzug: Fahrerhaus (Lack = Instanzfarbe), Plane (eigene Farbe aus der Instanzfarbe abgeleitet)
function buildSemi() {
  const W = 2.55, hw = W / 2;
  const zc = -8.25;
  const mk = (near) => {
    const p = [];
    // Fahrerhaus
    p.push(tp(roundBox(2.5, 2.55, 2.25, 0.16, 0, 1.05 + 2.55 / 2, zc + 1.125, 0.07), [1, 1, 1], 1));
    p.push(tp(roundBox(2.4, 0.42, 1.75, 0.2, 0, 3.8, zc + 1.2, 0.1), [1, 1, 1], 1));
    p.push(tp(new THREE.BoxGeometry(2.2, 1.0, 0.04).rotateX(-0.05).translate(0, 2.88, zc - 0.006), [0.05, 0.06, 0.075], -1));
    p.push(tp(new THREE.BoxGeometry(1.85, 0.72, 0.04).translate(0, 1.72, zc - 0.008), [0.03, 0.03, 0.035], 0));
    p.push(tp(new THREE.BoxGeometry(2.48, 0.44, 0.3).translate(0, 0.92, zc + 0.1), [0.08, 0.08, 0.085], 0));
    p.push(tp(new THREE.BoxGeometry(2.3, 0.13, 0.28).translate(0, 3.48, zc - 0.1), [1, 1, 1], 1));
    for (const s of [1, -1]) {
      p.push(tp(new THREE.BoxGeometry(0.03, 0.78, 0.95).translate(s * (hw - 0.025), 2.85, zc + 0.78), [0.05, 0.06, 0.075], -1));
      p.push(tp(new THREE.BoxGeometry(0.09, 0.5, 0.18).translate(s * 1.5, 2.7, zc + 0.22), [0.05, 0.05, 0.055], 0));
      p.push(tp(new THREE.BoxGeometry(0.28, 0.04, 0.04).translate(s * 1.36, 2.95, zc + 0.22), [0.05, 0.05, 0.055], 0));
      p.push(tp(new THREE.BoxGeometry(0.04, 2.2, 0.45).translate(s * 1.23, 2.3, zc + 2.45), [1, 1, 1], 1));
      p.push(tp(new THREE.BoxGeometry(0.04, 0.5, 1.7).translate(s * 1.18, 0.9, -5.2), [1, 1, 1], 1));
      p.push(tp(new THREE.BoxGeometry(0.6, 0.05, 1.2).translate(s * 0.98, 1.12, -3.55), [0.05, 0.05, 0.05], 0));
    }
    // Rahmen, Tank, Sattelplatte
    p.push(tp(new THREE.BoxGeometry(0.9, 0.3, 6.6).translate(0, 0.95, -5.0), [0.06, 0.06, 0.06], 0));
    p.push(tp(new THREE.CylinderGeometry(0.3, 0.3, 1.2, near ? 14 : 8).rotateX(Math.PI / 2).translate(0.82, 0.85, -5.4), [0.6, 0.62, 0.64], 3));
    p.push(tp(new THREE.BoxGeometry(1.0, 0.1, 1.0).translate(0, 1.16, -3.6), [0.05, 0.05, 0.05], 0));
    // Auflieger (Plane)
    p.push(tp(roundBox(2.55, 2.72, 13.6, 0.04, 0, 1.28 + 1.36, 1.45, 0.03), [1, 1, 1], 2));
    p.push(tp(new THREE.BoxGeometry(2.57, 0.1, 13.6).translate(0, 3.98, 1.45), [0.55, 0.56, 0.58], 3));
    p.push(tp(new THREE.BoxGeometry(2.57, 0.2, 13.6).translate(0, 1.22, 1.45), [0.12, 0.12, 0.13], 0));
    p.push(tp(new THREE.BoxGeometry(2.57, 2.8, 0.08).translate(0, 2.62, 8.22), [0.45, 0.46, 0.48], 3));
    p.push(tp(new THREE.BoxGeometry(0.03, 2.6, 0.02).translate(0, 2.62, 8.27), [0.05, 0.05, 0.05], 0));
    p.push(tp(new THREE.BoxGeometry(1.0, 0.25, 12.4).translate(0, 1.0, 2.0), [0.06, 0.06, 0.06], 0));
    p.push(tp(new THREE.BoxGeometry(2.3, 0.12, 0.1).translate(0, 0.55, 8.2), [0.5, 0.06, 0.05], 0));
    for (const s of [1, -1]) {
      p.push(tp(new THREE.BoxGeometry(0.04, 0.07, 5.0).translate(s * 1.22, 0.82, 0.8), [0.5, 0.5, 0.52], 3));
      p.push(tp(new THREE.BoxGeometry(0.12, 0.95, 0.12).translate(s * 0.8, 0.62, -3.0), [0.06, 0.06, 0.06], 0));
      p.push(tp(new THREE.BoxGeometry(0.56, 0.05, 4.2).translate(s * 0.98, 1.12, 5.9), [0.05, 0.05, 0.05], 0));
    }
    for (const [z, wide] of [[-7.35, 0.32], [-3.55, 0.55], [4.6, 0.38], [5.9, 0.38], [7.2, 0.38]]) for (const s of [1, -1]) p.push(...trafficWheel(0.52, wide, s * (hw - 0.05 - wide / 2), 0.52, z, s, near));
    return mergeTinted(p);
  };
  const lights = mergeGeos([
    box(0.34, 0.15, 0.06, 0.92, 1.0, zc - 0.07, '#fff6e0'), box(0.34, 0.15, 0.06, -0.92, 1.0, zc - 0.07, '#fff6e0'),
    box(0.3, 0.14, 0.05, 1.0, 1.15, 8.28, '#ff1a10'), box(0.3, 0.14, 0.05, -1.0, 1.15, 8.28, '#ff1a10'),
    box(0.06, 0.06, 0.04, 1.25, 3.9, 8.27, '#ff1a10'), box(0.06, 0.06, 0.04, -1.25, 3.9, 8.27, '#ff1a10'),
  ]);
  return { name: 'sattelzug', L: 16.5, W, H: 4.0, geo: mk(true), geoFar: mk(false), lights, truck: true, cabTint: true, headY: 1.0, tailY: 1.15 };
}

// ---------- Stadtbusse nach realen Vorbildern (gerundete öffentliche Maße, vereinfachte Formen)
// ax: Achsen von vorn (m), doors: [Mitte von vorn, Breite], joint: Gelenkbalg von/bis (m von vorn)
export const BUS_MODELS = {
  citaro: { label: 'Mercedes-Benz Citaro (Solobus)', name: 'bus', L: 12.0, W: 2.55, H: 3.0, ax: [2.7, 8.55], doors: [[0.95, 1.1], [5.6, 1.3], [9.95, 1.3]], roof: 'ac', rake: 0.02 },
  citaroG: { label: 'Mercedes-Benz Citaro G (Gelenkbus)', name: 'busG', L: 18.1, W: 2.55, H: 3.0, ax: [2.7, 8.6, 14.5], joint: [10.5, 11.8], doors: [[0.95, 1.1], [5.6, 1.3], [13.0, 1.3]], roof: 'ac2', rake: 0.02 },
  urbino: { label: 'Solaris Urbino 12 electric', name: 'bus', L: 12.0, W: 2.55, H: 3.05, ax: [2.65, 8.45], doors: [[0.95, 1.1], [5.5, 1.3], [9.8, 1.3]], roof: 'battery', rake: 0.034 },
  dd: { label: 'Wright New Routemaster (Doppeldecker)', name: 'busDD', L: 11.2, W: 2.52, H: 4.38, ax: [2.4, 8.3], doors: [[0.95, 0.9], [5.4, 1.2]], dd: true },
};
const T_ACC = { c: [1, 1, 1], tint: 4 };
const BUS_CACHE = {};
export function buildBusModel(key) {
  if (BUS_CACHE[key]) return BUS_CACHE[key];
  const S = BUS_MODELS[key];
  return (BUS_CACHE[key] = S.dd ? buildDoubleDecker(S) : buildSingleDeck(S));
}

// Türen: Glasflügel (rechts), Mittelfuge, schwarze Rahmen
function busDoors(p, S, hw, zF) {
  for (const [zc, w] of S.doors) {
    const z = zF + zc;
    p.push(tp(new THREE.BoxGeometry(0.02, 1.95, w - 0.06).translate(hw + 0.004, 0.42 + 0.975, z), [0.05, 0.06, 0.075], -1));
    p.push(tp(new THREE.BoxGeometry(0.025, 2.0, 0.035).translate(hw + 0.006, 1.4, z), [0.04, 0.04, 0.04], 0));
    for (const o of [-w / 2 + 0.015, w / 2 - 0.015]) p.push(tp(new THREE.BoxGeometry(0.024, 2.02, 0.03).translate(hw + 0.005, 1.41, z + o), [0.04, 0.04, 0.04], 0));
    p.push(tp(new THREE.BoxGeometry(0.024, 0.04, w).translate(hw + 0.005, 2.4, z), [0.04, 0.04, 0.04], 0));
  }
}

// Gelenkbalg: dunkler Faltenbalg über die ganze Höhe, Rippen, Dachblech
function busBellows(p, S, hw, zF) {
  const z0 = zF + S.joint[0], z1 = zF + S.joint[1], zc = (z0 + z1) / 2, jl = z1 - z0, H = S.H, y0 = 0.45;
  p.push(tp(roundBox(S.W + 0.03, H - y0 + 0.04, jl, 0.14, 0, y0 + (H - y0 + 0.04) / 2, zc, 0.05), [0.035, 0.035, 0.038], 0));
  for (const s of [1, -1]) for (let i = 0; i < 7; i++) p.push(tp(new THREE.BoxGeometry(0.03, H - y0 - 0.2, 0.055).translate(s * (hw + 0.016), y0 + (H - y0) / 2 + 0.02, z0 + (i + 0.5) * jl / 7), [0.1, 0.1, 0.105], 0));
  p.push(tp(new THREE.BoxGeometry(S.W - 0.45, 0.05, jl + 0.5).translate(0, H + 0.065, zc), [0.55, 0.56, 0.58], 3));
  // Drehscheibe unten
  p.push(tp(new THREE.BoxGeometry(S.W - 0.5, 0.12, jl + 0.35).translate(0, 0.42, zc), [0.05, 0.05, 0.055], 0));
}

function buildSingleDeck(S) {
  const { L, W, H } = S, hw = W / 2, r = 0.5;
  const zF = -L / 2, zR = L / 2;
  const axZ = S.ax.map(a => zF + a);
  const pillars = [];
  const clear = (z) => S.doors.some(([c, w]) => Math.abs(zF + c - z) < w / 2 + 0.25) || (S.joint && z > zF + S.joint[0] - 0.3 && z < zF + S.joint[1] + 0.3);
  for (let z = zF + 1.95; z < zR - 0.9; z += 1.35) if (!clear(z)) { const t = (z - zF) / L; pillars.push([t, t + 0.09 / L]); }
  const roofA = S.rake;
  const mk = (near) => {
    const B = buildBody({
      zF, zR, tint: true,
      axles: axZ.map(z => ({ z, r, R: r + 0.06 })), xIn: hw - 0.42,
      yb: prof([[0, 0.38], [0.02, 0.32], [0.98, 0.32], [1, 0.4]]),
      wS: prof([[0, hw * 0.97], [0.012, hw], [0.99, hw], [1, hw * 0.98]]),
      yWide: () => 1.0, yC: prof([[0, 0.95], [0.03, 1.12], [1, 1.14]]), crown: () => 0.01, pods: [],
      rc: 0.05, rcy: 0.05, tumble: 0.012, tuck: 0.02, skirt: 0, lipT: 0.02, fenderMin: 0.06, sill: 0.02,
      gh: {
        ws: 0.003, roofA, roofB: 0.996, rear: 0.9995, sideEnd: 0.985, pillars,
        bw: () => hw - 0.012 - 0.05 - 0.02, tw: () => hw - 0.012 - 0.05 - 0.05, yRoof: prof([[0.003, H * 0.97], [roofA, H], [1, H]]), crown: 0.07, rc: 0.2, rcy: 0.9, bulge: 0, wsPow: 0.7,
      },
      colors: { paint: T_PAINT, glass: T_GLASS, under: T_UNDER, well: T_WELL, skirt: T_PAINT, bPillar: T_BLACK, aPillar: T_BLACK, cPillar: T_PAINT, rail: T_PAINT, rearWin: T_GLASS, roof: T_ACC },
      res: near ? { n: Math.round(L * 3.4), body: 5, arch: 8, gs: 3, gc: 3, gr: 3 } : { n: Math.round(L * 1.2), body: 3, arch: 4, gs: 2, gc: 2, gr: 2, crisp: false },
    });
    const p = [B.geo];
    busDoors(p, S, hw, zF);
    if (S.joint) busBellows(p, S, hw, zF);
    // Dachaufbauten
    const roofP = (w, h, d, x, z, col = [0.9, 0.91, 0.92]) => p.push(tp(roundBox(w, h, d, 0.12, x, H + h / 2 - 0.02, z, 0.05), col, 0));
    if (S.roof === 'ac') { roofP(1.7, 0.3, 3.6, 0, zR - 3.4); roofP(0.9, 0.13, 1.0, 0, zF + 2.0); }
    else if (S.roof === 'ac2') {
      roofP(1.7, 0.3, 3.4, 0, zR - 2.9); roofP(1.7, 0.28, 3.0, 0, zF + S.joint[0] - 3.2); roofP(0.9, 0.13, 1.0, 0, zF + 2.0);
    } else if (S.roof === 'battery') {
      for (const [zz, ll] of [[zF + 3.4, 2.1], [zF + 5.65, 2.1], [zF + 7.9, 2.1], [zF + 10.1, 2.0]]) roofP(W - 0.7, 0.34, ll, 0, zz, [0.78, 0.79, 0.81]);
      roofP(1.4, 0.2, 1.0, 0, zF + 1.8, [0.7, 0.71, 0.73]);
    }
    // Stoßfänger, Spiegel, Seitenband in der Zweitfarbe (zwischen den Radausschnitten)
    p.push(tp(new THREE.BoxGeometry(W - 0.05, 0.3, 0.12).translate(0, 0.5, zF + 0.02), [0.06, 0.06, 0.065], 0));
    p.push(tp(new THREE.BoxGeometry(W - 0.05, 0.3, 0.12).translate(0, 0.52, zR - 0.02), [0.06, 0.06, 0.065], 0));
    for (const s of [1, -1]) {
      p.push(tp(new THREE.BoxGeometry(0.1, 0.55, 0.16).translate(s * (hw + 0.17), 2.35, zF + 0.32), [0.04, 0.04, 0.045], 0));
      p.push(tp(new THREE.BoxGeometry(0.2, 0.04, 0.05).translate(s * (hw + 0.08), 2.62, zF + 0.3), [0.04, 0.04, 0.045], 0));
      const cuts = axZ.map(z => [z - r - 0.12, z + r + 0.12]);
      let a = zF + 0.4;
      for (const [c0, c1] of [...cuts, [zR, zR]]) { if (c0 - a > 0.3) p.push(tp(new THREE.BoxGeometry(0.012, 0.17, c0 - a - 0.05).translate(s * (hw + 0.002), 0.64, (a + c0) / 2), [1, 1, 1], 4)); a = c1; }
    }
    for (const z of axZ) for (const s of [1, -1]) p.push(...trafficWheel(r, 0.3, s * (hw - 0.22), r, z, s, near));
    return mergeTinted(p);
  };
  const lights = mergeGeos([
    box(0.3, 0.14, 0.05, 0.92, 0.78, zF - 0.01, '#fff6e0'), box(0.3, 0.14, 0.05, -0.92, 0.78, zF - 0.01, '#fff6e0'),
    box(0.16, 0.5, 0.05, 1.08, 1.0, zR + 0.01, '#ff1a10'), box(0.16, 0.5, 0.05, -1.08, 1.0, zR + 0.01, '#ff1a10'),
    box(1.9, 0.22, 0.03, 0, H - 0.2, zF + 0.02, '#ffa21a'),
    box(0.03, 0.2, 0.9, hw + 0.01, H - 0.55, zF + 1.8, '#ffa21a'),
    box(0.5, 0.16, 0.03, 0, H - 0.3, zR + 0.01, '#ffa21a'),
  ]);
  return { name: S.name, key: Object.keys(BUS_MODELS).find(k => BUS_MODELS[k] === S), label: S.label, L, W, H: H + 0.3, geo: mk(true), geoFar: mk(false), lights, truck: true, bus: true, headY: 0.78, tailY: 1.0 };
}

// Doppeldecker (London-Typ): gerundeter Aufbau mit zwei Fensterbändern, Radausschnitten und Doppeltreppen-Fronten
function buildDoubleDecker(S) {
  const { L, W, H } = S, hw = W / 2, r = 0.5, zF = -L / 2, zR = L / 2;
  const axZ = S.ax.map(a => zF + a);
  const mk = (near) => {
    const p = [];
    const y0 = 0.4, yA = 1.15;
    // Unterbau zwischen den Radausschnitten, darüber durchgehender Aufbau
    let a = zF;
    const cuts = axZ.map(z => [z - r - 0.1, z + r + 0.1]);
    for (const [c0, c1] of [...cuts, [zR, zR]]) {
      if (c0 - a > 0.05) p.push(tp(roundBox(W, yA - y0 + 0.02, c0 - a, 0.12, 0, (y0 + yA) / 2, (a + c0) / 2, 0.04), [1, 1, 1], 1));
      a = c1;
    }
    p.push(tp(roundBox(W, H - yA, L, 0.4, 0, yA + (H - yA) / 2, 0, 0.2, near ? 4 : 2), [1, 1, 1], 1));
    // Radhaus-Innenwände
    for (const z of axZ) for (const s of [1, -1]) p.push(tp(new THREE.BoxGeometry(0.04, yA - y0, 2 * r + 0.3).translate(s * (hw - 0.42), (y0 + yA) / 2, z), [0.014, 0.014, 0.014], 0));
    // Fensterbänder (zwei Decks) mit Säulen: Lackstreifen zwischen den Scheiben
    const bays = (y1, y2, zA, zB, sp) => {
      const n = Math.max(1, Math.round((zB - zA) / sp)), w = (zB - zA) / n;
      for (let i = 0; i < n; i++) for (const s of [1, -1]) p.push(tp(new THREE.BoxGeometry(0.02, y2 - y1, w - 0.1).translate(s * (hw + 0.004), (y1 + y2) / 2, zA + (i + 0.5) * w), [0.05, 0.06, 0.075], -1));
    };
    bays(3.05, 3.95, zF + 0.9, zR - 0.9, 1.15);
    // Unterdeck: Fenster zwischen Türen
    const dz = S.doors.map(([c, w]) => [zF + c - w / 2 - 0.05, zF + c + w / 2 + 0.05]);
    let q = zF + 2.0;
    for (const [d0, d1] of dz) { if (d0 - q > 0.8) bays(1.3, 2.35, q, d0 - 0.05, 1.15); q = Math.max(q, d1 + 0.05); }
    if (zR - 0.9 - q > 0.8) bays(1.3, 2.35, q, zR - 0.9, 1.15);
    busDoors(p, S, hw, zF);
    // Front: Scheiben unten/oben, Anzeigeband, Stoßfänger
    p.push(tp(new THREE.BoxGeometry(W - 0.55, 1.0, 0.02).translate(0, 1.75, zF - 0.002), [0.05, 0.06, 0.075], -1));
    p.push(tp(new THREE.BoxGeometry(W - 0.5, 0.95, 0.02).translate(0, 3.5, zF - 0.002), [0.05, 0.06, 0.075], -1));
    p.push(tp(new THREE.BoxGeometry(W - 0.05, 0.34, 0.12).translate(0, 0.5, zF + 0.02), [0.06, 0.06, 0.065], 0));
    p.push(tp(new THREE.BoxGeometry(W - 0.05, 0.34, 0.12).translate(0, 0.52, zR - 0.02), [0.06, 0.06, 0.065], 0));
    // Heck: Scheiben oben und unten
    p.push(tp(new THREE.BoxGeometry(W - 0.8, 0.8, 0.02).translate(0, 3.5, zR + 0.002), [0.05, 0.06, 0.075], -1));
    p.push(tp(new THREE.BoxGeometry(W - 0.9, 0.8, 0.02).translate(0, 1.8, zR + 0.002), [0.05, 0.06, 0.075], -1));
    // Dach: Klimaanlage
    p.push(tp(roundBox(1.4, 0.18, 2.4, 0.1, 0, H + 0.04, zR - 3.0, 0.04), [0.9, 0.91, 0.92], 0));
    for (const s of [1, -1]) p.push(tp(new THREE.BoxGeometry(0.1, 0.55, 0.16).translate(s * (hw + 0.17), 2.6, zF + 0.32), [0.04, 0.04, 0.045], 0));
    for (const z of axZ) for (const s of [1, -1]) p.push(...trafficWheel(r, 0.3, s * (hw - 0.22), r, z, s, near));
    return mergeTinted(p);
  };
  const lights = mergeGeos([
    box(0.3, 0.14, 0.05, 0.9, 0.78, zF - 0.01, '#fff6e0'), box(0.3, 0.14, 0.05, -0.9, 0.78, zF - 0.01, '#fff6e0'),
    box(0.16, 0.6, 0.05, 1.05, 1.15, zR + 0.01, '#ff1a10'), box(0.16, 0.6, 0.05, -1.05, 1.15, zR + 0.01, '#ff1a10'),
    box(1.6, 0.22, 0.03, 0, 2.62, zF - 0.012, '#ffa21a'), box(0.03, 0.22, 0.9, hw + 0.012, 2.5, zF + 1.8, '#ffa21a'),
  ]);
  return { name: S.name, key: 'dd', label: S.label, L, W, H, geo: mk(true), geoFar: mk(false), lights, truck: true, bus: true, headY: 0.78, tailY: 1.15 };
}

// Material für Verkehrsfahrzeuge: Instanzfarbe nur auf Lack (tint 1) bzw. abgeleitete Planenfarbe (tint 2);
// tint 4 = Zweitfarbe der Lackierung (Uniform je Material, z. B. Busdach/Seitenband), Glas spiegelt (glatt),
// Metall glänzt, Kunststoff/Reifen matt
export function trafficMaterial(accent = '#ffffff') {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 });
  const acc = new THREE.Color(accent);
  mat.userData.accent = acc;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uAccent = { value: acc };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float tint;\nvarying float vTint;\nuniform vec3 uAccent;')
      .replace('#include <color_vertex>', `
        vColor = vec4(1.0);
        #ifdef USE_COLOR
          vColor.rgb *= color;
        #endif
        vTint = tint;
        #ifdef USE_INSTANCING_COLOR
        {
          vec3 ic = instanceColor.rgb;
          float h = fract(sin(dot(ic, vec3(12.9898, 78.233, 37.719)) * 91.7) * 43758.5453);
          vec3 tc = h < 0.38 ? vec3(0.8, 0.81, 0.82) : h < 0.5 ? vec3(0.42, 0.44, 0.47) : h < 0.6 ? vec3(0.05, 0.12, 0.36) : h < 0.68 ? vec3(0.42, 0.03, 0.025)
                  : h < 0.76 ? vec3(0.04) : h < 0.84 ? vec3(0.6, 0.48, 0.2) : h < 0.92 ? vec3(0.06, 0.22, 0.08) : vec3(0.75, 0.62, 0.05);
          vColor.rgb *= (tint > 0.5 && tint < 1.5) ? ic : (tint > 1.5 && tint < 2.5) ? tc : vec3(1.0);
        }
        #endif
        if (tint > 3.5) vColor.rgb *= uAccent;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTint;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = vTint < -0.5 ? 0.05 : vTint > 3.5 ? 0.33 : vTint > 2.5 ? 0.3 : vTint > 1.5 ? 0.7 : vTint > 0.5 ? 0.33 : 0.75;`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = vTint < -0.5 ? 0.0 : vTint > 3.5 ? 0.35 : vTint > 2.5 ? 0.85 : vTint > 1.5 ? 0.0 : vTint > 0.5 ? 0.35 : 0.05;`);
  };
  return mat;
}
