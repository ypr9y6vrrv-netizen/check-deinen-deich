// Fahrbahn-Querschnitt: Belag und Markierungslinien je Straßenklasse (als eigene Geometrie, nicht in der Textur),
// dazu das Zeichnen von Linien entlang einer Achse (durchgezogen oder gestrichelt, folgt Kurven).
import { SLOT } from '../shared/roadclasses.js';

// Beläge im Fahrbahn-Atlas (assets.js zeichnet sie in dieser Reihenfolge)
export const SURF = { HIGHWAY: 0, ROAD: 1, URBAN: 2, CONCRETE: 3, DIRT: 4, RACE: 5, GRAVEL: 6 };   // GRAVEL: Schotter ohne Fahrspuren (Wegkreuzungen)
export const SURF_COUNT = 7;
export const SURF_PERIOD = 48;   // Meter Fahrbahnlänge je Texturwiederholung

const WHITE = [0.93, 0.93, 0.9], YELLOW = [0.95, 0.74, 0.16], RED = [0.78, 0.12, 0.1];

export function surfaceOf(pr, urban) {
  if (pr.slot === SLOT.DIRT) return SURF.DIRT;
  if (pr.cls === 'raceway') return SURF.RACE;
  if (pr.cls === 'motorway' || pr.cls === 'trunk') return SURF.HIGHWAY;
  if (pr.rank <= 4 || urban > 0.55) return SURF.URBAN;
  return SURF.ROAD;
}

// Gelbe Mittellinien (Nord- und Südamerika); Linksverkehr spiegelt die Seiten
export function markRegion(lon, lat) { return { yellowCenter: lon < -30 && lat > -60, lht: false }; }

// Markierungslinien: { off (m quer zur Bauweise, + = rechts), w (Breite), dash: null | [an, aus], col, solidNear (m vor Kreuzungen durchgezogen) }
// Sonderform: kerb (rot-weiße Randsteine an Rennstrecken)
export function markLines(pr, lht, urban, region) {
  const L = [];
  const hw = pr.width / 2;
  if (pr.slot === SLOT.DIRT || pr.cls === 'track' || pr.cls === 'service' || pr.cls === 'busway') return L;
  if (pr.cls === 'raceway') {
    L.push({ off: -hw + 0.5, w: 1.0, kerb: true }, { off: hw - 0.5, w: 1.0, kerb: true });
    L.push({ off: -hw + 1.2, w: 0.15, col: WHITE }, { off: hw - 1.2, w: 0.15, col: WHITE });
    return L;
  }
  if (pr.cls === 'minor') return L;   // Wohn- und Nebenstraßen meist ohne Markierung
  const n = pr.lanes, w = pr.laneW;
  if (pr.oneway) {
    // Richtungsfahrbahn: Fahrtrichtung rechts = +sf (bei Linksverkehr gespiegelt)
    const sf = (pr.oneway === -1 ? -1 : 1) * (lht ? -1 : 1);
    const g0 = pr.groupOff - n * w / 2, g1 = pr.groupOff + n * w / 2;   // innere (Mittelstreifen) und äußere Kante der Spuren
    const inner = region.yellowCenter && pr.cls === 'motorway' && !pr.ramp ? YELLOW : WHITE;
    L.push({ off: sf * (g0 + 0.12), w: 0.15, col: inner, edge: -sf });
    for (let j = 1; j < n; j++) L.push({ off: sf * (g0 + j * w), w: 0.15, dash: pr.cls === 'motorway' || pr.cls === 'trunk' ? [6, 12] : [3, 6], col: WHITE, solidNear: pr.rank >= 7 ? 0 : 20 });
    L.push({ off: sf * (g1 - 0.12), w: pr.cls === 'motorway' && !pr.ramp ? 0.3 : 0.15, col: WHITE, edge: sf });
    return L;
  }
  // Gegenverkehr
  const center = region.yellowCenter ? YELLOW : WHITE;
  const rural = urban < 0.45;
  if (n >= 2) {
    // vierstreifig ungeteilt: doppelte Mittellinie, Leitlinien je Richtung
    L.push({ off: -0.15, w: 0.12, col: center }, { off: 0.15, w: 0.12, col: center });
    for (let j = 1; j < n; j++) for (const s of [-1, 1]) L.push({ off: s * (j * w + 0.15), w: 0.12, dash: [6, 12], col: WHITE });
    L.push({ off: -(hw - 0.4), w: 0.15, col: WHITE }, { off: hw - 0.4, w: 0.15, col: WHITE });
    return L;
  }
  if (pr.rank >= 5) {
    if (region.yellowCenter && !rural) {
      // Amerika, Stadt: doppelte durchgezogene gelbe Mittellinie
      L.push({ off: -0.12, w: 0.1, col: center }, { off: 0.12, w: 0.1, col: center });
      if (pr.rank >= 7) { const e = Math.min(hw - 0.25, w + 0.25); L.push({ off: -e, w: 0.12, col: WHITE }, { off: e, w: 0.12, col: WHITE }); }
      return L;
    }
    // Leitlinie in der Mitte, vor Kreuzungen durchgezogen (Fahrstreifenbegrenzung)
    L.push({ off: 0, w: 0.12, dash: region.yellowCenter ? [3, 9] : [3, 6], col: center, solidNear: rural ? 30 : 12 });
    if (rural || pr.rank >= 7) { const e = Math.min(hw - 0.25, w + 0.25); L.push({ off: -e, w: 0.12, col: WHITE }, { off: e, w: 0.12, col: WHITE }); }
  }
  return L;
}

// Punkt-, Richtungs- und Höhenzugriff entlang einer Achse G = { x, z, h, cum } (cum: Meter ab Anfang)
export function sampleAt(G, d, out) {
  const c = G.cum, n = c.length;
  let i = out && out.hint !== undefined ? Math.max(0, Math.min(n - 2, out.hint)) : 0;
  while (i > 0 && c[i] > d) i--;
  while (i < n - 2 && c[i + 1] < d) i++;
  const l = c[i + 1] - c[i];
  const t = l > 0 ? Math.max(0, Math.min(1, (d - c[i]) / l)) : 0;
  const o = out || {};
  o.hint = i;
  o.x = G.x[i] + (G.x[i + 1] - G.x[i]) * t;
  o.z = G.z[i] + (G.z[i + 1] - G.z[i]) * t;
  o.h = G.h[i] + (G.h[i + 1] - G.h[i]) * t;
  let tx = G.x[i + 1] - G.x[i], tz = G.z[i + 1] - G.z[i];
  const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
  o.tx = tx; o.tz = tz; o.rx = -tz; o.rz = tx;
  return o;
}

// Band parallel zur Achse zwischen d0 und d1 (Meter), quer bei off ± w/2; folgt den Stützpunkten der Achse.
// lat(i) liefert den Rechts-Vektor mit Gehrung am Stützpunkt i (rx, rz, sc), y = Höhe + dy
export function stripAlong(buf, G, V, d0, d1, off, w, dy, col) {
  const c = G.cum, n = c.length;
  if (d1 - d0 < 0.05) return;
  const a = off - w / 2, b = off + w / 2;
  const pts = [];
  const lv = G.lv, push = (x, z, h, rx, rz, sc) => pts.push([x, z, h, rx, rz, sc]); buf.mat = lv ? lv[Math.min(lv.length - 1, sampleAt(G, (d0 + d1) / 2, {}).hint)] : 0;
  // Anfangspunkt
  const s0 = sampleAt(G, d0, {});
  push(s0.x, s0.z, s0.h, ...vecAt(V, s0.hint, c, d0));
  for (let i = 0; i < n; i++) if (c[i] > d0 + 0.02 && c[i] < d1 - 0.02) push(G.x[i], G.z[i], G.h[i], V.rx[i], V.rz[i], V.sc[i]);
  const s1 = sampleAt(G, d1, {});
  push(s1.x, s1.z, s1.h, ...vecAt(V, s1.hint, c, d1));
  let pA = -1, pB = -1;
  for (const [x, z, h, rx, rz, sc] of pts) {
    const A = buf.v(x + rx * a * sc, h + dy, z + rz * a * sc, 0, 1, 0, 0, 0, col[0], col[1], col[2]);
    const B = buf.v(x + rx * b * sc, h + dy, z + rz * b * sc, 0, 1, 0, 0, 0, col[0], col[1], col[2]);
    if (pA >= 0) buf.i.push(pA, pB, A, pB, B, A);   // gleiche Umlaufrichtung wie die Fahrbahn (Oberseite sichtbar)
    pA = A; pB = B;
  }
}

// Rechts-Vektor zwischen zwei Stützpunkten linear gemischt (für Linienenden mitten im Segment)
function vecAt(V, i, c, d) {
  const j = Math.min(i + 1, c.length - 1);
  const l = c[j] - c[i], t = l > 0 ? Math.max(0, Math.min(1, (d - c[i]) / l)) : 0;
  let rx = V.rx[i] + (V.rx[j] - V.rx[i]) * t, rz = V.rz[i] + (V.rz[j] - V.rz[i]) * t;
  const rl = Math.hypot(rx, rz) || 1;
  return [rx / rl, rz / rl, V.sc[i] + (V.sc[j] - V.sc[i]) * t];
}

// Randlinie neben einem Zusatzstreifen (Ein- und Ausfahrt): innen unterbrochener Breitstrich, außen eine neue Randlinie mit Verziehung.
// x(d): Zusatzbreite, hw: halbe Fahrbahnbreite, hide: dort liegt der Belag einer Rampe
function auxEdge(buf, G, V, ln, A0, B0, dy, x, hw, hide, phase) {
  buf.mat = G.lv ? G.lv[0] : 0; const s = Math.sign(ln.off), STEP = 4, q = {}, wide = (d) => x(d) > 0.9;
  for (let d = A0; d < B0 - 0.05;) {
    const w = wide(d + 0.01); let e = d; while (e < B0 && wide(e + 0.01) === w) e += STEP; e = Math.min(B0, e);
    if (!w) stripAlong(buf, G, V, d, e, ln.off, ln.w, dy, ln.col); else for (let k = d - (((phase + d) % 12) + 12) % 12; k < e; k += 12) if (Math.min(e, k + 6) - Math.max(d, k) > 0.4) stripAlong(buf, G, V, Math.max(d, k), Math.min(e, k + 6), ln.off, 0.3, dy, ln.col);
    d = e;
  }
  const at = (d) => { const X = x(d), f = Math.min(1, X / 1.2), o = s * (f * (hw + X - 0.35) + (1 - f) * Math.abs(ln.off)); sampleAt(G, d, q); const [rx, rz, sc] = vecAt(V, q.hint, G.cum, d); return { X, x: q.x, z: q.z, h: q.h, rx, rz, sc, o, no: X < 0.04 || (hide && hide(q.x + rx * o * sc, q.z + rz * o * sc, q.h)) }; };
  let p = null; for (let d = A0; ; d = Math.min(B0, d + STEP)) {
    const c = at(d);
    if (p && !(p.no && c.no) && (p.X >= 0.04 || c.X >= 0.04) && !(hide && p.no && p.X >= 0.04) && !(hide && c.no && c.X >= 0.04)) { const v = (r, w) => buf.v(r.x + r.rx * (r.o + w) * r.sc, r.h + dy, r.z + r.rz * (r.o + w) * r.sc, 0, 1, 0, 0, 0, ln.col[0], ln.col[1], ln.col[2]), a = v(p, -ln.w / 2), b = v(p, ln.w / 2), e = v(c, -ln.w / 2), f = v(c, ln.w / 2); buf.i.push(a, b, e, b, f, e); }
    p = c; if (d >= B0) break;
  }
}

// Alle Linien einer Fahrbahnachse zeichnen. ends: { a, b } = Kreuzung am Anfang/Ende (für durchgezogene Abschnitte);
// hide(x, z, h): Punkt liegt auf einer übergeordneten Fahrbahn (dort endet die Linie); extra(s, d): Zusatzstreifen, hideX: Rampe darüber
export function drawMarkings(buf, G, V, lines, dy, ends, phase) {
  const Lfull = G.cum[G.cum.length - 1], q = {};
  const lap = (off, fromA) => { for (let d = 0; d < Lfull; d += 3) { const p = fromA ? d : Lfull - d; sampleAt(G, p, q); if (!ends.hide(q.x + q.rx * off, q.z + q.rz * off, q.h)) return d; } return Lfull; };
  for (const ln of lines) {
    const A0 = ends.hide ? lap(ln.off, true) : 0, B0 = Lfull - (ends.hide ? lap(ln.off, false) : 0);
    if (B0 - A0 < 1) continue;
    if (ln.edge && ends.extra && ends.extra.on(ln.edge)) { auxEdge(buf, G, V, ln, A0, B0, dy, (d) => ends.extra.at(ln.edge, d), ends.extra.hw, ends.hideX, phase); continue; }
    if (ln.kerb) {
      // rot-weiße Randsteine im 2-m-Takt
      for (let d = A0, k = 0; d < B0; d += 2, k++) stripAlong(buf, G, V, d, Math.min(B0, d + 2), ln.off, ln.w, dy, k % 2 ? RED : WHITE);
      continue;
    }
    if (!ln.dash) { stripAlong(buf, G, V, A0, B0, ln.off, ln.w, dy, ln.col); continue; }
    // vor Kreuzungen durchgezogen – nur auf längeren Abschnitten (sonst wäre alles durchgezogen)
    const L = B0 - A0;
    const solid = ln.solidNear && L > ln.solidNear * 2 + 20 ? ln.solidNear : 0;
    const sa = A0 + (ends.a ? solid : 0), sb = B0 - (ends.b ? solid : 0);
    if (sa > A0) stripAlong(buf, G, V, A0, sa, ln.off, ln.w, dy, ln.col);
    if (sb < B0) stripAlong(buf, G, V, sb, B0, ln.off, ln.w, dy, ln.col);
    const [on, off] = ln.dash, per = on + off;
    // Strichtakt an der Wegdistanz ausrichten (gleichmäßig über Kachel- und Kantengrenzen hinweg)
    let d = sa - (((phase + sa) % per) + per) % per;
    for (; d < sb; d += per) {
      const s = Math.max(sa, d), e = Math.min(sb, d + on);
      if (e - s > Math.min(0.9, on * 0.25)) stripAlong(buf, G, V, s, e, ln.off, ln.w, dy, ln.col);   // keine Stummel an Kanten- und Kachelgrenzen
    }
  }
}

export const MARK_COLORS = { WHITE, YELLOW, RED };
