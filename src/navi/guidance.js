// Navi: aus dem Suchergebnis die Routengeometrie, Abschnitte (Straßennamen, Klassen) und die
// Fahranweisungen auf Deutsch erzeugen (Abbiegen, Halten, Ausfahrten, Kreisverkehre, Ankunft).
import { CLS, RANK, nameFor } from './graph.js';
import { arcFrom, arcTo, arcCost, arcBearIn, arcBearOut, angDiff } from './astar.js';

const INF = Infinity;
const MOTORWAY = 0, TRUNK = 1;

// Teilstück einer Polylinie zwischen den Längenanteilen t0 ≤ t1 (0…1)
function slice(P, t0, t1) {
  const n = P.length / 2;
  let tot = 0;
  const cum = new Float64Array(n);
  for (let i = 1; i < n; i++) { tot += Math.hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1]); cum[i] = tot; }
  const d0 = t0 * tot, d1 = t1 * tot;
  const out = [];
  const at = (d) => {
    let i = 1; while (i < n - 1 && cum[i] < d) i++;
    const l = cum[i] - cum[i - 1], t = l > 0 ? (d - cum[i - 1]) / l : 0;
    return [P[i * 2 - 2] + (P[i * 2] - P[i * 2 - 2]) * t, P[i * 2 - 1] + (P[i * 2 + 1] - P[i * 2 - 1]) * t];
  };
  out.push(...at(d0));
  for (let i = 1; i < n - 1; i++) if (cum[i] > d0 && cum[i] < d1) out.push(P[i * 2], P[i * 2 + 1]);
  out.push(...at(d1));
  return out;
}

function reversePts(a) { const o = new Array(a.length); for (let i = 0; i < a.length; i += 2) { o[a.length - 2 - i] = a[i]; o[a.length - 1 - i] = a[i + 1]; } return o; }

// Summe der Richtungsänderungen entlang einer Polylinie (Grad, + = rechts)
function curl(pts) {
  let s = 0, prev = null;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const dx = pts[i + 2] - pts[i], dy = pts[i + 3] - pts[i + 1];
    if (dx * dx + dy * dy < 1e-6) continue;
    const b = Math.atan2(dx, -dy) * 180 / Math.PI;
    if (prev !== null) s += angDiff(prev, b);
    prev = b;
  }
  return s;
}

const arcPts = (G, a) => { const P = G.edges[a >> 1].e.pts; return a & 1 ? reversePts(Array.from(P)) : Array.from(P); };

// Kreisverkehr: geschlossener Ring kurzer Einbahn-Bögen ab arc0 (Drehsinn je nach Rechts-/Linksverkehr)
export function ringFrom(G, arc0) {
  if (arcCost(G, arc0 ^ 1) !== INF) return null;
  const start = arcFrom(G, arc0);
  const set = new Set([arc0]);
  let cur = arc0, len = G.edges[arc0 >> 1].e.len, turn = curl(arcPts(G, arc0));
  const sgn = G.lht ? 1 : -1;
  for (let step = 0; step < 30; step++) {
    const n = arcTo(G, cur);
    if (n === start) {
      const tot = turn + angDiff(arcBearIn(G, cur), arcBearOut(G, arc0));
      return Math.abs(tot) > 290 && Math.abs(tot) < 430 && Math.sign(tot) === sgn ? set : null;
    }
    let best = -1, bv = -INF;
    for (let p = G.adjStart[n]; p < G.adjStart[n + 1]; p++) {
      const y = G.adj[p];
      if (y === (cur ^ 1) || arcCost(G, y) === INF || arcCost(G, y ^ 1) !== INF) continue;
      const d = angDiff(arcBearIn(G, cur), arcBearOut(G, y)) * sgn;   // > 0 = zur Ringinnenseite (Rechtsverkehr: links)
      if (d < -25 || d > 80) continue;
      if (d > bv) { bv = d; best = y; }
    }
    if (best < 0 || set.has(best)) return null;
    turn += angDiff(arcBearIn(G, cur), arcBearOut(G, best)) + curl(arcPts(G, best));
    len += G.edges[best >> 1].e.len;
    if (len > 600) return null;
    set.add(best); cur = best;
  }
  return null;
}

// Straßenbezeichnung für Ansagen
const isRoadRef = (r) => /^[A-Z]{1,3}\s?\d/.test(r);
function onto(seg) {
  if (!seg) return '';
  const { name, ref, ci } = seg;
  if (ref && (ci <= TRUNK || !name) && isRoadRef(ref)) return 'auf die ' + ref;
  if (name) return 'auf ' + name;
  if (ref) return 'auf ' + ref;
  return '';
}
function toward(seg) {
  if (!seg) return '';
  if (seg.ref && isRoadRef(seg.ref) && (seg.ci <= TRUNK || !seg.name)) return 'Richtung ' + seg.ref;
  if (seg.name) return 'Richtung ' + seg.name;
  if (seg.ref) return 'Richtung ' + seg.ref;
  return '';
}
const SIDE = { right: 'rechts', left: 'links' };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function modOf(d) {
  const a = Math.abs(d), side = d > 0 ? 'right' : 'left';
  if (a < 25) return { mod: 'straight', side };
  if (a < 60) return { mod: 'slight', side };
  if (a < 125) return { mod: 'turn', side };
  if (a < 165) return { mod: 'sharp', side };
  return { mod: 'uturn', side };
}

// Text einer Anweisung (ohne Entfernung) und Kurzform für die „Dann“-Zeile
export function maneuverText(m) {
  const s = SIDE[m.side] || '';
  const tail = (t) => (t ? ' ' + t : '');
  switch (m.type) {
    case 'depart': return 'Losfahren' + tail(m.onto);
    case 'arrive': return m.side ? `Ziel erreicht – es liegt ${s}` : 'Ziel erreicht';
    case 'uturn': return 'Wenden' + tail(m.onto);
    case 'roundabout': return `Im Kreisverkehr die ${m.exit}. Ausfahrt nehmen` + tail(m.onto);
    case 'exit': return `Ausfahrt ${s} nehmen` + tail(m.toward);
    case 'onramp':
      if (!m.onto) return s ? `${cap(s)} die Auffahrt nehmen` : 'Auffahrt nehmen';
      return s ? `${cap(s)} ${m.onto} auffahren` : `${cap(m.onto)} auffahren`;
    case 'keep': return `${cap(s)} halten` + tail(m.onto || m.toward);
    case 'turn': {
      const how = m.mod === 'slight' ? 'Leicht ' + s : m.mod === 'sharp' ? 'Scharf ' + s : cap(s);
      return `${how} abbiegen` + tail(m.onto);
    }
    default: return 'Weiterfahren';
  }
}

// ------------------------------------------------------------ Ergebnis aufbauen
export function buildResult(G, R, dest) {
  // 1) Teilstücke (Bogen + Längenanteile in Fahrtrichtung)
  const pieces = [];
  const tOf = (arc, tEdge) => (arc & 1 ? 1 - tEdge : tEdge);   // Kanten-Anteil → Anteil in Fahrtrichtung
  if (R.direct) pieces.push({ arc: R.start.arc, f0: tOf(R.start.arc, R.start.t), f1: tOf(R.start.arc, R.goal.t) });
  else {
    pieces.push({ arc: R.start.arc, f0: tOf(R.start.arc, R.start.t), f1: 1 });
    for (const a of R.arcs) pieces.push({ arc: a, f0: 0, f1: 1 });
    pieces.push({ arc: R.goal.arc, f0: 0, f1: tOf(R.goal.arc, R.goal.t) });
  }
  // 2) Geometrie, Distanzen, Abschnitte
  const X = [], cum = [];
  const segs = [];
  let dist = 0, time = 0;
  for (let pi = 0; pi < pieces.length; pi++) {
    const pc = pieces[pi], ei = pc.arc >> 1, o = G.edges[ei], e = o.e;
    const fwd = !(pc.arc & 1);
    const P = e.pts;
    let pts = fwd ? slice(P, pc.f0, pc.f1) : reversePts(slice(P, 1 - pc.f1, 1 - pc.f0));
    let merc = 0;
    for (let i = 2; i < P.length; i += 2) merc += Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]);
    const k = merc > 0 ? e.len / merc : 1;
    const i0 = X.length / 2;
    for (let i = 0; i < pts.length; i += 2) {
      if (X.length) {
        const dx = pts[i] - X[X.length - 2], dy = pts[i + 1] - X[X.length - 1];
        const l = Math.hypot(dx, dy);
        if (l < 0.05) continue;
        dist += l * k;
      }
      X.push(pts[i], pts[i + 1]); cum.push(dist);
    }
    const frac = Math.max(0, pc.f1 - pc.f0);
    const t = arcCost(G, pc.arc) * frac / (G.fac ? G.fac[ei] : 1);
    time += t;
    pc.i0 = Math.max(0, i0 - (i0 > 0 ? 1 : 0));
    pc.i1 = X.length / 2 - 1;
    pc.d0 = cum[pc.i0] ?? 0; pc.d1 = dist;
    segs.push({ i0: pc.i0, i1: pc.i1, d0: pc.d0, d1: pc.d1, edge: ei, cls: CLS[e.ci], ci: e.ci, ramp: e.ramp, oneway: e.oneway !== 0, z: G.frags[o.f].z, brunnel: e.brunnel, time: t });
    void pts; pts = null;
  }
  // Namen (nur für die Kanten der Route)
  for (const s of segs) {
    const o = G.edges[s.edge];
    const nm = nameFor(G.frags[o.f], o.e.pts);
    s.name = nm ? nm.name : ''; s.ref = nm ? nm.ref : '';
  }
  // Ankunftszeit: Summe aus Fahrzeiten plus Abbiegekosten (wie in der Suche)
  const duration = G.fac ? time : Math.max(time, R.cost || time);

  // 3) Anweisungen
  const man = [];
  const segAt = (i) => segs[Math.max(0, Math.min(segs.length - 1, i))];
  // nächster „richtiger“ Straßenabschnitt nach einer Rampenkette
  const afterRamps = (i) => { let j = i; while (j < segs.length - 1 && segs[j].ramp) j++; return segs[j]; };
  // erster Abschnitt mit Namen ab i (kurze namenlose Verbindungsstücke überspringen)
  const named = (i) => { for (let j = i; j < segs.length && j < i + 4; j++) { if (segs[j].name || segs[j].ref) return segs[j]; if (segs[j].d1 - segs[j].d0 > 80) break; } return segs[i]; };
  man.push({ type: 'depart', d: 0, onto: onto(named(0)) });
  for (let i = 0; i + 1 < pieces.length; i++) {
    const A = pieces[i], B = pieces[i + 1];
    const n = arcTo(G, A.arc);
    const sA = segs[i], sB = segs[i + 1];
    if (B.arc === (A.arc ^ 1)) { man.push({ type: 'uturn', d: sA.d1, onto: '' }); continue; }
    const din = arcBearIn(G, A.arc);
    const d = angDiff(din, arcBearOut(G, B.arc));
    // Alternativen am Knoten (befahrbar, nicht zurück)
    const alts = [];
    for (let p = G.adjStart[n]; p < G.adjStart[n + 1]; p++) {
      const y = G.adj[p];
      if (y === B.arc || y === (A.arc ^ 1) || arcCost(G, y) === INF) continue;
      const ey = G.edges[y >> 1].e;
      alts.push({ d: angDiff(din, arcBearOut(G, y)), ci: ey.ci, ramp: ey.ramp, arc: y });
    }
    if (!alts.length) continue;
    // Kreisverkehr?
    if (!sA.oneway || !(sA.d1 - sA.d0 < 400 && ringFrom(G, A.arc))) {
      const ring = sB.oneway && sB.d1 - sB.d0 < 400 ? ringFrom(G, B.arc) : null;
      if (ring) {
        let j = i + 1, exits = 0;
        while (j + 1 < pieces.length && ring.has(pieces[j].arc) && ring.has(pieces[j + 1].arc)) {
          const m = arcTo(G, pieces[j].arc);
          for (let p = G.adjStart[m]; p < G.adjStart[m + 1]; p++) {
            const y = G.adj[p];
            if (ring.has(y) || y === (pieces[j].arc ^ 1) || arcCost(G, y) === INF) continue;
            if (G.edges[y >> 1].e.ci >= 6) continue;   // Zufahrten/Wirtschaftswege zählen nicht als Ausfahrt
            exits++;
          }
          j++;
        }
        if (j + 1 < pieces.length && ring.has(pieces[j].arc)) {
          man.push({ type: 'roundabout', d: sA.d1, exit: exits + 1, onto: onto(named(j + 1)), side: G.lht ? 'left' : 'right' });
          i = j;   // Ringabschnitte und das Verlassen des Kreisels überspringen (Schleife zählt i++)
          continue;
        }
      }
    }
    const { mod, side } = modOf(d);
    const rA = RANK[sA.ci], rB = RANK[sB.ci];
    const sameRoad = (sA.ref && sA.ref === sB.ref) || (sA.name && sA.name === sB.name);
    const straighter = alts.filter(a => Math.abs(a.d) < Math.abs(d) + 15);
    const mainAlt = alts.reduce((m, a) => Math.max(m, RANK[a.ci] - (a.ramp ? 2 : 0)), 0);
    // Autobahn: Ausfahrt bzw. Wechsel auf Rampe
    if (sA.ci <= TRUNK && !sA.ramp && sB.ramp) {
      const main = alts.find(a => !a.ramp && a.ci <= TRUNK);
      man.push({ type: 'exit', d: sA.d1, side: (main ? d > main.d : d >= 0) ? 'right' : 'left', toward: toward(afterRamps(i + 1)) });
      continue;
    }
    // Auffahrt: von normaler Straße auf eine Rampe Richtung Autobahn/Schnellstraße
    if (!sA.ramp && sB.ramp && sA.ci > TRUNK) {
      const tgt = afterRamps(i + 1);
      if (tgt && tgt.ci <= TRUNK && !tgt.ramp) {
        man.push({ type: 'onramp', d: sA.d1, side: Math.abs(d) < 20 ? '' : side, onto: onto(tgt) });
        continue;
      }
    }
    // Rampe → Autobahn (Einfädeln) oder Rampenteilung
    if (sA.ramp) {
      if (!sB.ramp && sB.ci <= TRUNK) continue;
      if (sB.ramp && alts.some(a => a.ramp || a.ci <= TRUNK)) {
        const other = alts.find(a => a.ramp || a.ci <= TRUNK);
        man.push({ type: 'keep', d: sA.d1, side: d > other.d ? 'right' : 'left', toward: toward(afterRamps(i + 1)) });
        continue;
      }
    }
    // geradeaus ohne gleichwertige Konkurrenz: keine Ansage
    if (mod === 'straight' && !straighter.some(a => Math.abs(a.d) < 30 && RANK[a.ci] >= rB - 1)) continue;
    // Sanfte Kurve ohne Abzweig in eine wichtigere Straße ist keine Abbiegung (sonst wird auf jeder Landstraßenkurve angesagt)
    if ((mod === 'straight' || mod === 'slight') && !alts.some(a => Math.abs(a.d) >= 25 && RANK[a.ci] >= 3) && RANK[sB.ci] <= RANK[sA.ci]) continue;
    // gleiche Straße, die nur abknickt, und Abzweige sind kleiner
    if (sameRoad && Math.abs(d) < 60 && rB >= mainAlt) continue;
    if (Math.abs(d) < 35 && rB >= mainAlt + 2) continue;
    // Gabelung: zwei ähnlich gerade Möglichkeiten
    const fork = alts.find(a => Math.abs(a.d) < 40 && Math.abs(d) < 40 && RANK[a.ci] >= rB - 1);
    if (fork) {
      man.push({ type: 'keep', d: sA.d1, side: d > fork.d ? 'right' : 'left', onto: onto(named(i + 1)), toward: sB.ci <= TRUNK ? toward(named(i + 1)) : '' });
      continue;
    }
    if (mod === 'straight') continue;
    if (mod === 'uturn') { man.push({ type: 'uturn', d: sA.d1, onto: onto(named(i + 1)) }); continue; }
    man.push({ type: 'turn', mod, side, d: sA.d1, onto: onto(named(i + 1)), angle: Math.round(d) });
  }
  // Ankunft: Seite des Ziels relativ zur letzten Fahrtrichtung
  let side = '';
  if (dest && X.length >= 4) {
    const n = X.length;
    const ax = X[n - 4], ay = X[n - 3], bx = X[n - 2], by = X[n - 1];
    const cr = (bx - ax) * (dest.y - by) - (by - ay) * (dest.x - bx);
    const off = Math.hypot(dest.x - bx, dest.y - by);
    if (off > 8 / Math.max(0.2, G.kLat[0] || 1)) side = cr > 0 ? 'right' : 'left';
  }
  man.push({ type: 'arrive', d: dist, side });
  // Sehr dicht aufeinanderfolgende Abbiegungen zusammenfassen (z. B. Wenden über den Mittelstreifen)
  for (let i = 1; i + 1 < man.length; i++) {
    const a = man[i], b = man[i + 1];
    if (a.type === 'turn' && b.type === 'turn' && b.d - a.d < 25 && a.side === b.side) {
      const tot = Math.abs(a.angle) + Math.abs(b.angle);
      if (tot > 150) { man.splice(i, 2, { type: 'uturn', d: a.d, onto: b.onto }); }
      else { a.onto = b.onto; man.splice(i + 1, 1); }
    }
  }
  // Kurvenfolgen auf einer Strecke: zwei gleichsinnige Ansagen binnen 150 m werden eine (die zweite entfällt); zwei sanfte Gegenkurven
  // (links, dann rechts oder umgekehrt) heben sich auf, sofern nichts dazwischen liegt
  for (let i = 1; i + 1 < man.length; i++) {
    const a = man[i], b = man[i + 1];
    if (a.type === 'arrive' || b.type === 'arrive' || a.type === 'depart' || b.type === 'depart' || b.d - a.d >= 150) continue;
    const soft = (m) => m.type === 'keep' || (m.type === 'turn' && m.mod !== 'sharp' && Math.abs(m.angle) < 60);
    if (!soft(a) || !soft(b)) continue;
    if (a.side === b.side) { if (b.onto && !a.onto) a.onto = b.onto; man.splice(i + 1, 1); i--; }
    else if (a.type === 'turn' && b.type === 'turn' && a.mod !== 'straight' && b.mod !== 'straight') { man.splice(i, 2); i--; }
  }
  for (const m of man) {
    if (m.type === 'uturn') m.side = G.lht ? 'right' : 'left';   // Symbol: Wenden zur Fahrbahnmitte hin
    m.text = maneuverText(m);
  }
  // Kurzbeschreibung: wichtigste Straßennummern nach Länge
  const byRef = new Map();
  for (const s of segs) if (s.ref && s.ci <= 2) byRef.set(s.ref, (byRef.get(s.ref) || 0) + (s.d1 - s.d0));
  const via = [...byRef.entries()].filter(([, l]) => l > Math.max(2000, dist * 0.08)).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([r]) => r);
  return {
    pts: Float64Array.from(X), cum: Float64Array.from(cum), length: dist, duration,
    segs: segs.map(s => ({ i0: s.i0, i1: s.i1, d0: s.d0, d1: s.d1, cls: s.cls, ramp: s.ramp, oneway: s.oneway, z: s.z, brunnel: s.brunnel, name: s.name, ref: s.ref, time: s.time })),
    man, via,
  };
}
