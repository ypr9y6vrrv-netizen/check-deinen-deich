// Navi: ein Stück der Route austauschen. Grobe Abschnitte (Kartenstufen z9–z13) werden so durch die genauen Straßen ersetzt, während die
// Strecke davor und dahinter samt ihren Anweisungen unverändert bleibt.
import { EARTH_CIRC } from '../shared/geo.js';

// Punkt der Linie bei d (m): [x, y, Index davor]
export function pointAt(R, d) {
  const c = R.cum; let lo = 0, hi = c.length - 1; if (d <= 0) return [R.pts[0], R.pts[1], 0]; if (d >= c[hi]) return [R.pts[hi * 2], R.pts[hi * 2 + 1], hi - 1];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= d) lo = m; else hi = m; }
  const l = c[hi] - c[lo], t = l > 0 ? (d - c[lo]) / l : 0; return [R.pts[lo * 2] + (R.pts[hi * 2] - R.pts[lo * 2]) * t, R.pts[lo * 2 + 1] + (R.pts[hi * 2 + 1] - R.pts[lo * 2 + 1]) * t, lo];
}
// Kompasskurs der Linie bei d, über etwa 20 m gemittelt
export function headingAt(R, d) {
  const L = R.cum[R.cum.length - 1], a = pointAt(R, Math.max(0, Math.min(d, L - 20) - 10)), b = pointAt(R, Math.min(L, Math.max(d, 20) + 10)); return (Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI + 360) % 360;
}
// Linie zwischen a und b (m) als Punktfolge
export function linePart(R, a, b) {
  const p = pointAt(R, a), q = pointAt(R, b), out = [p[0], p[1]]; for (let i = p[2] + 1; i < R.cum.length && R.cum[i] < b - 0.5; i++) if (R.cum[i] > a + 0.5) out.push(R.pts[i * 2], R.pts[i * 2 + 1]); out.push(q[0], q[1]); return out;
}
// Ruhige Stelle zwischen lo und hi (m): weit weg von Abbiegungen und Wechseln der Straße, möglichst keine Rampe
export function quietSpot(R, lo, hi) {
  let best = (lo + hi) / 2, bs = -Infinity, si = 0;
  for (let d = lo; d <= hi; d += 40) {
    while (si < R.segs.length - 1 && R.segs[si].d1 < d) si++; const sg = R.segs[si]; let m = 400; for (const q of R.man) m = Math.min(m, Math.abs(q.d - d) * 0.8); m = Math.min(m, (d - sg.d0) * 1.5, (sg.d1 - d) * 1.5);
    const turn = Math.abs(((headingAt(R, d + 30) - headingAt(R, d - 30)) % 360 + 540) % 360 - 180), s = m - (sg.ramp ? 250 : 0) - (sg.brunnel ? 60 : 0) - turn * 4; if (s > bs) { bs = s; best = d; }
  }
  return best;
}

// Was als Nächstes fein zu rechnen ist (oder null): ab kurz vor dem ersten groben Abschnitt etwa sechs Kilometer weit, bei hohem Tempo früher.
// pd: Lage des Wagens auf der Route, v: Tempo (m/s). a: Beginn (m), fromCar: schon mitten im groben Abschnitt, b: Ende, toEnd: bis zum Ziel
const TOL = { 14: 6, 13: 10, 12: 16, 11: 26, 10: 34, 9: 48 };
export function refineJob(R, pd, v = 0) {
  if (!isFinite(R.coarseFrom)) return null; const sg = R.segs.find(s => s.z < 14 && s.d1 > pd + 5), L = R.length; if (!sg) return null; const cf = Math.max(sg.d0, pd); if (cf - pd > Math.max(2600, v * 40)) return null;
  const fromCar = cf - 60 < pd + 40, a = fromCar ? pd : quietSpot(R, Math.max(pd + 40, cf - 500), cf - 20), lo = Math.max(cf, pd) + 3500, hi = lo + 3500, toEnd = L - hi < 1200, b = toEnd ? L : quietSpot(R, lo, hi);
  const at = (d) => R.segs.find(s => s.d1 >= d) || R.segs[R.segs.length - 1], info = (d) => { const s = at(d); return { heading: headingAt(R, d), cls: s.cls, ramp: !!s.ramp, exact: s.z === 14 }; }; let tol = 6; for (const s of R.segs) if (s.d1 > a && s.d0 < b) tol = Math.max(tol, TOL[s.z] || 48);
  return { a, b, toEnd, fromCar, near: cf - pd, along: { pts: linePart(R, a, b), tol, start: fromCar ? null : info(a), end: toEnd ? null : info(b) } };
}

// Route R mit neuem Stück N statt a…b (m). toEnd: N reicht bis zum Ziel. Ergebnis: neue Route (Felder wie aus dem Routenrechner)
export function spliceRoute(R, a, b, N, toEnd) {
  const X = [], cum = [], segs = [], man = [], kOf = (y) => Math.cos(Math.atan(Math.sinh(Math.PI - y * 2 * Math.PI / EARTH_CIRC)));
  const add = (x, y) => { const n = X.length; if (n) { const l = Math.hypot(x - X[n - 2], y - X[n - 1]); if (l < 0.05) return; cum.push(cum[cum.length - 1] + l * kOf(y)); } else cum.push(0); X.push(x, y); }, scale = R.duration > 0 && R.segs.length ? R.duration / R.segs.reduce((t, s) => t + s.time, 0) : 1;
  const take = (S, i0, i1, d0, d1) => { if (i1 > i0) segs.push({ ...S, i0, i1, d0, d1, time: S.time * (S.d1 > S.d0 ? Math.min(1, (d1 - d0) / (S.d1 - S.d0)) : 0) }); };
  // vorderer Teil
  for (const S of R.segs) {
    if (S.d0 >= a - 0.5) break; const i0 = Math.max(0, X.length / 2 - 1), d0 = cum.length ? cum[cum.length - 1] : 0;
    for (let i = S.i0; i <= S.i1; i++) if (R.cum[i] < a - 0.5) add(R.pts[i * 2], R.pts[i * 2 + 1]); if (S.d1 > a - 0.5) { const p = pointAt(R, a); add(p[0], p[1]); } take({ ...S, time: S.time * scale }, i0, X.length / 2 - 1, d0, cum[cum.length - 1]);
  }
  for (const m of R.man) if (m.type === 'depart' || m.d < a - 1) man.push(m);
  // neues Stück
  const o0 = cum.length ? cum[cum.length - 1] : 0, first = segs.length;
  for (const S of N.segs) { const i0 = Math.max(0, X.length / 2 - 1), d0 = cum.length ? cum[cum.length - 1] : 0; for (let i = S.i0; i <= S.i1; i++) add(N.pts[i * 2], N.pts[i * 2 + 1]); take(S, i0, X.length / 2 - 1, d0, cum[cum.length - 1]); }
  const nLen = cum[cum.length - 1] - o0, f = N.length > 0 ? nLen / N.length : 1, tN = segs.slice(first).reduce((t, s) => t + s.time, 0), fN = tN > 0 ? N.duration / tN : 1; for (let i = first; i < segs.length; i++) segs[i].time *= fN;
  for (const m of N.man) if (m.type !== 'depart' && (toEnd || m.type !== 'arrive')) man.push({ ...m, d: o0 + m.d * f });
  // Rest der alten Route
  if (!toEnd) {
    const from = cum[cum.length - 1];
    for (const S of R.segs) {
      if (S.d1 <= b + 0.5) continue; const i0 = Math.max(0, X.length / 2 - 1), d0 = cum[cum.length - 1]; if (S.d0 < b) { const p = pointAt(R, b); add(p[0], p[1]); }
      for (let i = S.i0; i <= S.i1; i++) if (R.cum[i] > b + 0.5) add(R.pts[i * 2], R.pts[i * 2 + 1]); take({ ...S, time: S.time * scale }, i0, X.length / 2 - 1, d0, cum[cum.length - 1]);
    }
    const left = R.length - b, g = left > 1 ? (cum[cum.length - 1] - from) / left : 1; for (const m of R.man) if (m.type !== 'depart' && m.d > b + 1) man.push(Object.assign(m, { d: from + (m.d - b) * g }));
  } else if (!man.some(m => m.type === 'arrive')) { const m = R.man[R.man.length - 1]; man.push(Object.assign(m, { d: cum[cum.length - 1] })); }
  let coarseFrom = Infinity; for (const S of segs) if (S.z < 14) { coarseFrom = S.d0; break; }
  const length = cum[cum.length - 1]; return { ...R, pts: Float64Array.from(X), cum: Float64Array.from(cum), length, duration: segs.reduce((t, s) => t + s.time, 0), segs, man, coarseFrom };
}
