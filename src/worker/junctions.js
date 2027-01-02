// Kreuzungen einer Kachel: Knoten aus den Kantenenden bilden, Straßenbänder vor Kreuzungen kürzen (Rückversatz),
// an einfachen Übergängen (zwei Kanten) eine gemeinsame Tangente setzen (keine Lücken/Überlappungen in Kurven),
// Kreuzungsflächen mit abgerundeten Ecken, Halte- und Wartelinien, Zebrastreifen und Gehwegecken.
import { SURF, SURF_COUNT, SURF_PERIOD, sampleAt, MARK_COLORS } from './roadlayout.js';
import { cornerWalk } from './walks.js';

const left = (dx, dz) => [-dz, dx];
const right = (dx, dz) => [dz, -dx];

// Richtung vom Knoten weg, über die ersten ~5 m gemittelt
function endDir(e, atStart) {
  const n = e.x.length, i0 = atStart ? 0 : n - 1, step = atStart ? 1 : -1;
  let j = i0, acc = 0;
  while (acc < 5 && j + step >= 0 && j + step < n) { acc += Math.hypot(e.x[j + step] - e.x[j], e.z[j + step] - e.z[j]); j += step; }
  let dx = e.x[j] - e.x[i0], dz = e.z[j] - e.z[i0];
  const l = Math.hypot(dx, dz) || 1;
  return [dx / l, dz / l];
}

// Knoten analysieren: setzt e.trimA/e.trimB (Meter), e.tanA/e.tanB (Tangente in Kantenrichtung am Ende) und
// e.jA/e.jB (Kreuzung am Ende); liefert die Liste der Kreuzungen
export function analyzeJunctions(edges) {
  const nodes = new Map();
  for (const e of edges) {
    const n = e.x.length;
    const cum = new Float64Array(n);
    for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(e.x[i] - e.x[i - 1], e.z[i] - e.z[i - 1]);
    e.cum0 = cum; e.len = cum[n - 1];
    e.trimA = 0; e.trimB = 0; e.tanA = e.seamA || null; e.tanB = e.seamB || null; e.jA = null; e.jB = null; e.mergeA = null; e.mergeB = null; e.loneA = e.loneB = false;
    for (const atStart of [true, false]) {
      if (atStart ? e.clipA : e.clipB) continue;   // Kachelrand: Fortsetzung in der Nachbarkachel
      const key = atStart ? e.keyA : e.keyB;
      let N = nodes.get(key);
      if (!N) nodes.set(key, N = { ends: [] });
      const [dx, dz] = endDir(e, atStart);
      const i0 = atStart ? 0 : n - 1;
      N.ends.push({ e, atStart, dx, dz, ang: Math.atan2(dz, dx), hw: e.prof.width / 2, rank: e.prof.rank, x: e.x[i0], z: e.z[i0], h: e.h[i0] });
    }
  }
  const junctions = [];
  for (const N of nodes.values()) {
    const E = N.ends; if (E.length === 1) { const q = E[0]; if (q.atStart) q.e.loneA = true; else q.e.loneB = true; }   // hier geht es wirklich nicht weiter
    if (E.length === 2) {
      // Übergang: gemeinsame Tangente (bei Kehren > ~100° nicht)
      const [a, b] = E;
      if (-a.dx * b.dx - a.dz * b.dz < -0.2) continue;
      let tx = b.dx - a.dx, tz = b.dz - a.dz;
      const tl = Math.hypot(tx, tz);
      if (tl < 1e-6) continue;
      tx /= tl; tz /= tl;
      for (const q of E) {
        const fx = q.atStart ? q.dx : -q.dx, fz = q.atStart ? q.dz : -q.dz;
        const s = fx * tx + fz * tz >= 0 ? 1 : -1;
        if (q.atStart) q.e.tanA = [tx * s, tz * s]; else q.e.tanB = [tx * s, tz * s];
      }
      continue;
    }
    if (E.length < 3) continue;
    // Spitze Einmündungen (Auffahrt fädelt ein): untergeordneten Arm merken – seine Markierungen liegen sonst
    // im Überlappungsbereich quer über den Spuren der Hauptfahrbahn
    {
      const S = [...E].sort((p, q) => p.ang - q.ang);
      for (let i = 0; i < S.length; i++) {
        const a = S[i], b = S[(i + 1) % S.length];
        let gap = b.ang - a.ang; if (gap <= 0) gap += Math.PI * 2;
        if (gap >= 0.35) continue;
        const pa = a.e.prof, pb = b.e.prof;
        const aSub = pa.ramp !== pb.ramp ? pa.ramp : pa.rank !== pb.rank ? pa.rank < pb.rank : pa.width < pb.width;
        const sub = aSub ? a : b, dom = aSub ? b : a;
        if (sub.atStart) sub.e.mergeA = dom.e; else sub.e.mergeB = dom.e;
      }
    }
    // Höhen müssen zusammenpassen (sonst keine echte Kreuzung)
    let hMin = Infinity, hMax = -Infinity;
    for (const q of E) { hMin = Math.min(hMin, q.h); hMax = Math.max(hMax, q.h); }
    if (hMax - hMin > 1.2) continue;
    E.sort((p, q) => p.ang - q.ang);
    const k = E.length;
    const trim = new Float64Array(k);
    const corners = new Array(k).fill(null);
    const maxRank = Math.max(...E.map(q => q.rank));
    const urban = Math.max(...E.map(q => q.e.urb || 0));
    // Eckausrundung: Hauptstraßen großzügig, Wohnstraßen eng, Zufahrten knapp
    const radOf = (a, b) => { const lo = Math.min(a.rank, b.rank); return maxRank >= 8 ? 5 : lo <= 3 ? 2 : lo >= 6 ? 5.5 : lo >= 5 ? 4.2 : 3.2; };
    const x0 = E[0].x, z0 = E[0].z;
    for (let i = 0; i < k; i++) {
      const a = E[i], b = E[(i + 1) % k];
      let gap = b.ang - a.ang; if (gap <= 0) gap += Math.PI * 2;
      if (gap > Math.PI - 0.25 || gap < 0.35) continue;   // fast gerade weiter bzw. spitze Einmündung (Überlappung zulassen)
      // linke Kante von a und rechte Kante von b schneiden
      const [lax, laz] = left(a.dx, a.dz), [rbx, rbz] = right(b.dx, b.dz);
      const rhsx = rbx * b.hw - lax * a.hw, rhsz = rbz * b.hw - laz * a.hw;
      const det = -a.dx * b.dz + b.dx * a.dz;
      if (Math.abs(det) < 1e-6) continue;
      const t = (rhsx * -b.dz + b.dx * rhsz) / det;
      const s = (a.dx * rhsz - a.dz * rhsx) / det;
      if (!isFinite(t) || !isFinite(s)) continue;
      const rad = radOf(a, b);
      trim[i] = Math.max(trim[i], t + rad);
      trim[(i + 1) % k] = Math.max(trim[(i + 1) % k], s + rad);
      corners[i] = [x0 + a.dx * t + lax * a.hw, z0 + a.dz * t + laz * a.hw];
    }
    let any = false;
    for (let i = 0; i < k; i++) {
      const q = E[i];
      trim[i] = Math.max(0, Math.min(trim[i], 30));
      if (trim[i] > 0.3) any = true;
    }
    if (!any) continue;
    let hs = 0, ws = 0, lift = 0;
    for (const q of E) { const w = q.rank; hs += q.h * w; ws += w; lift = Math.max(lift, 0.06 + q.rank * 0.012); }
    const J = { x: x0, z: z0, h: hs / ws, lift, ends: E, trim, corners, maxRank, urban };
    for (let i = 0; i < k; i++) {
      const q = E[i];
      q.trim = trim[i];
      if (q.atStart) { q.e.trimA = trim[i]; q.e.jA = J; } else { q.e.trimB = trim[i]; q.e.jB = J; }
    }
    junctions.push(J);
  }
  // Flächen dicht beieinanderliegender Kreuzungen überdecken sich: je 5 mm verschieden hoch (und nie gleich hoch wie eine Straße, siehe e.tie), sonst flimmern sie
  const cells = new Map(), ck = (x, z) => Math.floor(x / 30) * 100003 + Math.floor(z / 30);
  for (const J of junctions) {
    let m = 0; for (let a = -30; a <= 30; a += 30) for (let b = -30; b <= 30; b += 30) for (const o of cells.get(ck(J.x + a, J.z + b)) || []) if (Math.hypot(o.x - J.x, o.z - J.z) < 30 && Math.abs(o.h - J.h) < 0.6) m |= 1 << o.tie;
    J.tie = 0; while (J.tie < 4 && m & 1 << J.tie) J.tie++; J.lift += 0.0025 + J.tie * 0.005; const k = ck(J.x, J.z), c = cells.get(k); if (c) c.push(J); else cells.set(k, [J]);
  }
  // Kurze Kanten: Rückversätze zusammen höchstens 90 % der Länge
  for (const e of edges) {
    const t = e.trimA + e.trimB, lim = e.len * 0.9;
    if (t > lim && t > 0) { const f = lim / t; e.trimA *= f; e.trimB *= f; }
    if (e.jA) e.jA.trim[e.jA.ends.findIndex(q => q.e === e && q.atStart)] = e.trimA;
    if (e.jB) e.jB.trim[e.jB.ends.findIndex(q => q.e === e && !q.atStart)] = e.trimB;
  }
  // Kurze Verbindungsstücke innerhalb einer großen Kreuzung (zwischen getrennten Richtungsfahrbahnen): ohne Markierung
  for (const e of edges) e.inner = !!(e.jA && e.jB && e.len < 30);
  return junctions;
}

// Gekürzte Achse einer Kante (für die Darstellung); die Physik nutzt weiter die volle Achse
export function trimmedAxis(e) {
  const c = e.cum0, n = c.length, L = e.len;
  const d0 = e.trimA, d1 = L - e.trimB;
  const x = [], z = [], h = [];
  const add = (d) => {
    let i = 0;
    while (i < n - 2 && c[i + 1] < d) i++;
    const l = c[i + 1] - c[i], t = l > 0 ? Math.max(0, Math.min(1, (d - c[i]) / l)) : 0;
    x.push(e.x[i] + (e.x[i + 1] - e.x[i]) * t); z.push(e.z[i] + (e.z[i + 1] - e.z[i]) * t); h.push(e.h[i] + (e.h[i + 1] - e.h[i]) * t);
  };
  if (d0 <= 0.01 && d1 >= L - 0.01) {
    const cum = Float64Array.from(c);
    return { x: Array.from(e.x), z: Array.from(e.z), h: Array.from(e.h), cum, off: 0 };
  }
  add(d0);
  for (let i = 0; i < n; i++) if (c[i] > d0 + 0.05 && c[i] < d1 - 0.05) { x.push(e.x[i]); z.push(e.z[i]); h.push(e.h[i]); }
  add(d1);
  const cum = new Float64Array(x.length);
  for (let i = 1; i < x.length; i++) cum[i] = cum[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
  return { x, z, h, cum, off: d0 };
}

// Rechts-Vektoren mit Gehrung; an den Enden optional vorgegebene Tangenten (gemeinsam mit der Nachbarkante)
export function axisVectors(G, tanA, tanB) {
  const n = G.x.length;
  const rx = new Float32Array(n), rz = new Float32Array(n), sc = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    let tx = G.x[b] - G.x[a], tz = G.z[b] - G.z[a];
    const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    let s = 1;
    const own = i === 0 ? tanA : i === n - 1 ? tanB : null;
    if (own) {
      // Gehrung gegenüber der eigenen Segmentrichtung (Breite bleibt senkrecht zur Achse gemessen)
      s = 1 / Math.max(0.5, own[0] * tx + own[1] * tz);
      tx = own[0]; tz = own[1];
    } else if (i > 0 && i < n - 1) {
      let sx = G.x[i] - G.x[i - 1], sz = G.z[i] - G.z[i - 1];
      const sl = Math.hypot(sx, sz) || 1; sx /= sl; sz /= sl;
      s = 1 / Math.max(0.5, -tz * -sz + tx * sx);
    }
    rx[i] = -tz; rz[i] = tx; sc[i] = s;
  }
  return { rx, rz, sc };
}

// Kreuzungsflächen (Belag), Linien und Gehwegecken. ends[i].cut = { L: [x,y,z], R: [x,y,z] } (Bandenden in Kantenrichtung)
export function buildJunctionMeshes(J, road, marks, pave, opts) {
  const { lht, surfOf, walks, wear, occ, rim = null } = opts;
  const E = J.ends, k = E.length;
  const cy = J.h + J.lift;
  // Randpunkte im Gegenuhrzeigersinn (Winkel atan2(dz, dx) aufsteigend): je Arm rechte, dann linke Ecke (vom Knoten aus gesehen)
  const ring = [];
  const curbs = [];
  // Seiten vom Knoten aus gesehen: „first“ zeigt zum vorigen Arm, „second“ zum nächsten (aufsteigender Winkel).
  // Bandkante L/R gilt in Kantenrichtung; am Kantenende ist die Richtung vom Knoten weg umgekehrt.
  for (let i = 0; i < k; i++) {
    const a = E[i], b = E[(i + 1) % k];
    if (!a.cut || !b.cut) return null;
    const aFirst = a.atStart ? a.cut.L : a.cut.R, aL = a.atStart ? a.cut.R : a.cut.L;
    const bR = b.atStart ? b.cut.L : b.cut.R;
    ring.push(aFirst, aL);
    // Ecke zum nächsten Arm: Bogen (quadratische Bézierkurve über den Schnittpunkt der Fahrbahnkanten)
    const C = J.corners[i];
    if (C) {
      const pts = [aL];
      for (let s = 1; s <= 4; s++) {
        const t = s / 5, u = 1 - t;
        pts.push([u * u * aL[0] + 2 * u * t * C[0] + t * t * bR[0], aL[1] + (bR[1] - aL[1]) * t, u * u * aL[2] + 2 * u * t * C[1] + t * t * bR[2]]);
      }
      pts.push(bR);
      for (let s = 1; s < pts.length - 1; s++) ring.push(pts[s]);
      curbs.push({ pts, a, b });
    } else {
      let gap = b.ang - a.ang; if (gap <= 0) gap += Math.PI * 2;
      if (gap > Math.PI - 0.3) curbs.push({ pts: [aL, bR], a, b });   // durchgehende Seite einer Einmündung
    }
  }
  // Belag: Fächer vom Knoten aus (Oberseite nach oben)
  let bx0 = Infinity, bz0 = Infinity, bx1 = -Infinity, bz1 = -Infinity;
  for (const p of ring) { bx0 = Math.min(bx0, p[0]); bz0 = Math.min(bz0, p[2]); bx1 = Math.max(bx1, p[0]); bz1 = Math.max(bz1, p[2]); }
  const top = E.reduce((m, q) => (q.rank > m.rank ? q : m), E[0]);
  // ruhiger Asphalt (Flicken würden auf der Fläche verzerrt); treffen sich nur Feldwege, bleibt es Schotter
  const own = surfOf(top.e.prof), sf = own === SURF.DIRT ? SURF.GRAVEL : Math.min(SURF.ROAD, own);
  const half = 0.5 / 256 / SURF_COUNT;
  const u0 = sf / SURF_COUNT + half, u1 = (sf + 1) / SURF_COUNT - half;
  const U = (x) => u0 + (u1 - u0) * ((x - bx0) / Math.max(1, bx1 - bx0));
  const V = (z) => z / SURF_PERIOD;
  const vert = (x, y, z) => { const a = wear(x, z); return road.v(x, y, z, 0, 1, 0, U(x), V(z), a, a, a); };
  const c = vert(J.x, cy, J.z);
  const idx = ring.map(p => vert(p[0], p[1], p[2]));
  for (let i = 0; i < idx.length; i++) road.i.push(c, idx[(i + 1) % idx.length], idx[i]);
  let rMax = 0;
  for (const p of ring) rMax = Math.max(rMax, Math.hypot(p[0] - J.x, p[2] - J.z));
  // Gehwegecken mit Bordstein entlang der Ausrundung
  for (const cb of curbs) {
    const { a, b, pts } = cb, sp = a.e.walk || b.e.walk;
    if (!sp || a.e.brunnel || b.e.brunnel) continue;
    // Seite der Kante, die zur Ecke zeigt: bei a die nächste, bei b die vorige (aufsteigender Winkel)
    const wA = a.e.wEnd ? a.e.wEnd[a.atStart ? 0 : 1][a.atStart ? 1 : 0] : 0, wB = b.e.wEnd ? b.e.wEnd[b.atStart ? 0 : 1][b.atStart ? 0 : 1] : 0;
    if (wA < 0.9 && wB < 0.9) continue;
    const across = (q, side) => { const c = q.cut, d = side > 0 ? [c.R[0] - c.L[0], c.R[2] - c.L[2]] : [c.L[0] - c.R[0], c.L[2] - c.R[2]], l = Math.hypot(d[0], d[1]) || 1; return [d[0] / l, d[1] / l]; };
    cornerWalk(pave, pts, wA, wB, across(a, a.atStart ? 1 : -1), across(b, b.atStart ? -1 : 1), wA >= wB && a.e.walk ? a.e.walk : b.e.walk || sp, walks, J.urban, occ, rim && !J.ends.some(q => q.e.brunnel) ? rim : null);
  }
  // Linien an den Zufahrten: Haltelinie (Ampelkreuzung), Wartelinie (Einmündung in eine größere Straße), Zebrastreifen
  const major = E.filter(q => q.rank >= 5).length;
  // Ampel: mindestens drei größere Arme, davon zwei Zufahrten; nicht an Fernstraßen, Rampen und Tunneln (dieselbe Regel wie nodeSignal in world/signals.js)
  const comes = E.filter(q => q.rank >= 5 && !(q.e.prof.oneway && (q.e.prof.oneway === 1) === q.atStart)).length;
  const signal = major >= 3 && comes >= 2 && J.urban > 0.35 && !E.some(q => q.rank >= 8 || q.e.prof.ramp || q.e.brunnel === 'tunnel');
  for (const q of E) {
    const G = q.G;
    if (!G || !marks) continue;
    const L = G.cum[G.cum.length - 1];
    if (L < 4) continue;
    const pr = q.e.prof;
    const hw = pr.width / 2;
    // Abstand vom Kreuzungsrand entlang der Kante → Kantendistanz
    const dAt = (delta) => (q.atStart ? delta : L - delta);
    // Seite der ankommenden Fahrtrichtung (in Kantenkoordinaten: + = rechts)
    let lo, hi;
    if (pr.oneway) {
      const inbound = (pr.oneway === 1) !== q.atStart;
      if (!inbound) lo = hi = 0; else { lo = -(hw - 0.3); hi = hw - 0.3; }
    } else {
      const sgn = (lht ? 1 : -1) * (q.atStart ? 1 : -1);   // ankommend rechts (Rechtsverkehr)
      lo = sgn > 0 ? 0.1 : -(hw - 0.3); hi = sgn > 0 ? hw - 0.3 : -0.1;
    }
    let zebra = false;
    if (!q.e.inner && J.urban > 0.4 && signal && pr.rank >= 5 && pr.rank <= 7 && L > 16 && !pr.oneway) {
      zebra = true;
      // Zebrastreifen: Balken längs der Fahrbahn, 0,5 m breit, 4 m lang
      for (let w = -hw + 0.4; w < hw - 0.5; w += 1.0) bar(marks, G, dAt(1.2), dAt(5.2), w, w + 0.5, q.e.lift + 0.02, MARK_COLORS.WHITE);
    }
    if (hi - lo < 0.5 || pr.rank < 3) continue;
    const at = zebra ? 6.0 : 0.6;
    // Für den Verkehr: Regelung der Zufahrt (1 Ampel, 2 Vorfahrt gewähren) und Abstand der Linie vom Knoten
    // (Fernstraßen-Richtungsfahrbahnen laufen durch, auch wenn sie dort zur Autobahn werden; Rampen fädeln ohne Wartelinie ein)
    const thru = pr.rank >= 8 && pr.oneway && !pr.ramp, ctl = signal && pr.rank >= 5 ? 1 : q.rank < J.maxRank && pr.rank >= 4 && !thru ? 2 : 0; q.e[q.atStart ? 'ctlA' : 'ctlB'] = ctl; if (ctl) q.e[q.atStart ? 'stopA' : 'stopB'] = (q.trim || 0) + at + 0.5;
    if (q.e.inner) continue;
    if (signal && pr.rank >= 5) bar(marks, G, dAt(at), dAt(at + 0.4), lo, hi, q.e.lift + 0.02, MARK_COLORS.WHITE);
    else if (ctl === 2 && !(pr.ramp && J.maxRank >= 8)) {
      // Wartelinie: Haifischzähne (Dreiecke mit der Spitze zum Fahrer)
      for (let w = lo + 0.1; w + 0.45 <= hi; w += 0.75) tooth(marks, G, dAt(at), dAt(at + 0.6), w, w + 0.45, q.e.lift + 0.02, MARK_COLORS.WHITE);
    }
  }
  // Für die Fahrphysik: genau die gezeichnete Fläche (Fächer vom Knoten zum Rand, Rand auf Höhe der Fahrbahnen)
  return { x: J.x, z: J.z, h: cy, r: rMax + 0.05, e: top.e, ring, curbs };
}

// Rechteck auf der Fahrbahn zwischen zwei Kantendistanzen, quer von w0 bis w1 (Kantenkoordinaten)
function bar(buf, G, dA, dB, w0, w1, dy, col) {
  const a = sampleAt(G, Math.min(dA, dB), {}), b = sampleAt(G, Math.max(dA, dB), {});
  const P = (s, w) => buf.v(s.x + s.rx * w, s.h + dy, s.z + s.rz * w, 0, 1, 0, 0, 0, col[0], col[1], col[2]);
  const A = P(a, w0), B = P(a, w1), C = P(b, w1), D = P(b, w0);
  buf.i.push(A, B, D, B, C, D);
}

// Dreieck (Haifischzahn): Grundlinie bei dBase, Spitze bei dTip
function tooth(buf, G, dBase, dTip, w0, w1, dy, col) {
  const a = sampleAt(G, dBase, {}), b = sampleAt(G, dTip, {});
  const A = buf.v(a.x + a.rx * w0, a.h + dy, a.z + a.rz * w0, 0, 1, 0, 0, 0, col[0], col[1], col[2]);
  const B = buf.v(a.x + a.rx * w1, a.h + dy, a.z + a.rz * w1, 0, 1, 0, 0, 0, col[0], col[1], col[2]);
  const wm = (w0 + w1) / 2;
  const C = buf.v(b.x + b.rx * wm, b.h + dy, b.z + b.rz * wm, 0, 1, 0, 0, 0, col[0], col[1], col[2]);
  buf.i.push(A, C, B, A, B, C);   // beidseitig (Richtung der Spitze wechselt)
}

// Länge, auf der eine einfädelnde Kante noch auf der Hauptfahrbahn liegt (vom Knoten aus gemessen)
export function mergeOverlap(G, fromStart, other, hwSum) {
  const n = G.x.length, L = G.cum[n - 1];
  const ox = other.x, oz = other.z, m = ox.length;
  for (let q = 0; q < n; q++) {
    const i = fromStart ? q : n - 1 - q;
    let best = Infinity;
    for (let j = 0; j < m - 1; j++) {
      const ax = ox[j], az = oz[j], dx = ox[j + 1] - ax, dz = oz[j + 1] - az, l2 = dx * dx + dz * dz;
      let t = l2 > 0 ? ((G.x[i] - ax) * dx + (G.z[i] - az) * dz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      best = Math.min(best, Math.hypot(ax + dx * t - G.x[i], az + dz * t - G.z[i]));
    }
    if (best > hwSum) return fromStart ? G.cum[i] : L - G.cum[i];
  }
  return L;
}
