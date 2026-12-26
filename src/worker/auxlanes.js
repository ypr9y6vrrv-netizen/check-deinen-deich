// Beschleunigungs- und Verzögerungsstreifen an Autobahnen und Schnellstraßen: An jeder Ein- und Ausfahrt bekommt die Hauptfahrbahn auf
// der Seite der Rampe einen zusätzlichen Fahrstreifen mit Verziehung. Liegen Ein- und Ausfahrt dicht hintereinander, geht der eine
// Streifen in den anderen über (Verflechtung). Gerechnet wird auf dem Höhennetz, das in die Nachbarkacheln reicht: An der
// Kachelgrenze passt der Streifen dadurch zusammen.
const LEN = { motorway: [240, 200], trunk: [150, 120] };   // Länge hinter einer Einfahrt / vor einer Ausfahrt (m)
const TAPER = 48, LANE = 3.6;

// Kante des äußersten Fahrstreifens auf der Seite „außen“ (rechts in Fahrtrichtung) bzw. innen, gemessen von der Achse
export const laneEdge = (pr, outer) => outer ? pr.groupOff + pr.lanes * pr.laneW / 2 : pr.lanes * pr.laneW / 2 - pr.groupOff;
// Zusätzliche Breite des Belags neben der Fahrbahn bei voll ausgebildetem Streifen
export const auxWidth = (pr, outer) => Math.max(1.5, laneEdge(pr, outer) + LANE + 0.4 - pr.width / 2);

// Zusatzbreite (m) der Kante e auf der Seite s (−1 links, +1 rechts in Kantenrichtung) bei Weglänge d
export function extraAt(e, s, d) {
  const X = s < 0 ? e.xl : e.xr; if (!X) return 0; const c = e.cum0, n = c.length; if (d <= 0) return X[0]; if (d >= c[n - 1]) return X[n - 1];
  let i = 0; while (i < n - 2 && c[i + 1] < d) i++; const l = c[i + 1] - c[i], t = l > 0 ? (d - c[i]) / l : 0; return X[i] + (X[i + 1] - X[i]) * t;
}

export function auxLanes(net, at, lht = false) {
  const dirOf = (q) => { const e = q.e, d = Math.min(10, e.L), a = net.at(e, q.s ? e.L : 0), b = net.at(e, q.s ? e.L - d : d), x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
  const flow = (q) => q.e.prof.oneway * (q.s ? -1 : 1);   // +1: der Verkehr fließt vom Knoten weg
  const big = (e) => e.kind === 0 && !e.prof.ramp && !!e.prof.oneway && (e.prof.cls === 'motorway' || e.prof.cls === 'trunk');
  const ramp = (e) => e.kind === 0 && e.prof.ramp && !!e.prof.oneway;
  const other = (q) => (q.s ? q.e.na : q.e.nb);
  const put = (q, side, d0, fn) => {
    const e = q.e, sE = side * (q.s ? -1 : 1), key = sE < 0 ? 'xl' : 'xr', c = e.c, n = c.length, X = auxWidth(e.prof, sE === e.prof.oneway * (lht ? -1 : 1)); let A = null;
    if (!e.own) { (e.aux || (e.aux = [])).push([key, (at) => fn(d0 + (q.s ? e.L - at : at)) * X]); return; }   // Nachbarkachel: nur fürs Gelände am Rand
    for (let i = 0; i < n; i++) { const f = fn(d0 + (q.s ? e.L - c[i] : c[i])); if (f <= 0.001) continue; if (!A) A = e[key] || (e[key] = new Float32Array(n)); A[i] = Math.max(A[i], f * X); }
  };
  // Weg auf der Hauptfahrbahn vom Knoten aus (mit oder gegen den Verkehr), bis zur Länge, zur nächsten Rampe derselben Seite oder zum Tunnel
  const path = (q0, side, len) => {
    const out = []; let q = q0, d = 0, end = 'len';
    for (let g = 0; g < 24 && d < len; g++) {
      if (q.e.br === 2) { end = 'tube'; break; } out.push({ q, d }); d += q.e.L; const Q = at.get(other(q)) || [], D = dirOf({ e: q.e, s: q.s ? 0 : 1 }), fl = flow(q); let best = null, bd = 0.8, meet = false;
      for (const o of Q) {
        if (o.e === q.e) continue; const R = dirOf(o), st = -(D[0] * R[0] + D[1] * R[1]);   // 1 = geradeaus weiter
        if (big(o.e) && flow(o) === fl && st > bd) { bd = st; best = o; }
        if (ramp(o.e) && Math.abs(st) > 0.8) { const w = [-D[0], -D[1]], s = w[0] * R[1] - w[1] * R[0] > 0 ? 1 : -1; if (s === side && (fl > 0 ? true : flow(o) < 0)) meet = true; }
      }
      if (meet) { end = 'ramp'; break; } if (!best) { end = 'tube'; break; } q = best;
    }
    return { out, L: Math.min(len, d), end };
  };
  for (const [, Q] of at) {
    if (Q.length < 3) continue;
    for (const r of Q) {
      if (!ramp(r.e)) continue; const R = dirOf(r), enter = flow(r) < 0; let m = null, bd = 0.85, back = null, bb = 0.85;
      for (const o of Q) { if (!big(o.e)) continue; const D = dirOf(o), c = D[0] * R[0] + D[1] * R[1]; if ((flow(o) > 0) === enter && -c > bd) { bd = -c; m = o; } if ((flow(o) > 0) !== enter && c > bb) { bb = c; back = o; } }
      if (!m) continue; const D = dirOf(m), side = D[0] * R[1] - D[1] * R[0] > 0 ? 1 : -1, len = (LEN[m.e.prof.cls] || LEN.trunk)[enter ? 0 : 1];
      const w = path(m, side, len), tap = w.end === 'ramp' ? 0 : Math.min(TAPER, w.L * 0.6); for (const p of w.out) put(p.q, side, p.d, (d) => d > w.L ? 0 : tap ? Math.min(1, (w.L - d) / tap) : 1);
      // Bereich, in dem die Rampe noch neben der Hauptfahrbahn liegt
      const e = r.e, whole = e.a0 >= e.a1, ov = Math.min(130, whole ? e.L : r.s ? e.L - e.a1 : e.a0); if (back && ov > 2) { const b = path(back, -side, ov + 4); for (const p of b.out) put(p.q, -side, p.d, (d) => Math.max(0, Math.min(1, (ov + 4 - d) / 12))); }
    }
  }
}
