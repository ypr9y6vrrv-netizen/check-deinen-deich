// Überdeckung von Fahrbahnen innerhalb einer Kachel (Kachel-Meter): Raster der Achsen-Abschnitte für die Fragen
// „liegt dieser Punkt auf einer anderen Fahrbahn derselben Ebene?“ (Geländer, Leitplanken und Böschungen dort weglassen)
// und für den Höhenabgleich fast paralleler, sich überdeckender Fahrbahnen (Abzweige, Einfädelstreifen).

export class RoadIndex {
  constructor(edges, cell = 24) {
    this.cell = cell;
    this.map = new Map();
    for (const e of edges) {
      if (e.brunnel === 'tunnel') continue;
      const hw = e.prof.width / 2 + 1;
      for (let i = 0; i < e.x.length - 1; i++) {
        const x0 = Math.floor((Math.min(e.x[i], e.x[i + 1]) - hw) / cell), x1 = Math.floor((Math.max(e.x[i], e.x[i + 1]) + hw) / cell);
        const z0 = Math.floor((Math.min(e.z[i], e.z[i + 1]) - hw) / cell), z1 = Math.floor((Math.max(e.z[i], e.z[i + 1]) + hw) / cell);
        for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
          const k = cx * 65536 + cz;
          let a = this.map.get(k);
          if (!a) this.map.set(k, a = []);
          a.push(e, i);
        }
      }
    }
  }

  // Alle Achsen-Abschnitte nahe (x, z): fn(e, i, u, d, h) mit Projektion u (0..1), Abstand d und Höhe h dort
  each(x, z, fn) {
    const a = this.map.get(Math.floor(x / this.cell) * 65536 + Math.floor(z / this.cell));
    if (!a) return;
    for (let q = 0; q < a.length; q += 2) {
      const e = a[q], i = a[q + 1];
      const ax = e.x[i], az = e.z[i], dx = e.x[i + 1] - ax, dz = e.z[i + 1] - az, l2 = dx * dx + dz * dz;
      let u = l2 > 0 ? ((x - ax) * dx + (z - az) * dz) / l2 : 0; u = u < 0 ? 0 : u > 1 ? 1 : u;
      const d = Math.hypot(ax + dx * u - x, az + dz * u - z);
      fn(e, i, u, d, e.h[i] + (e.h[i + 1] - e.h[i]) * u);
    }
  }

  // Liegt (x, z) auf einer anderen Fahrbahn (nicht self) etwa auf Höhe y? Gegenrichtung (zwei Richtungsfahrbahnen
  // nebeneinander) zählt nicht – dort gehört die Schutzplanke in die Mitte. dir: Fahrtrichtung von self an dieser Stelle.
  occupied(x, z, y, self, dir, tolH = 1.2, grow = 0.15) {
    let hit = false;
    this.each(x, z, (e, i, u, d, h) => {
      if (hit || e === self || Math.abs(h - y) > tolH || d > e.prof.width / 2 + grow) return;
      if (dir && e.prof.oneway && self && self.prof.oneway) {
        const sx = (e.x[i + 1] - e.x[i]) * e.prof.oneway, sz = (e.z[i + 1] - e.z[i]) * e.prof.oneway;
        if (sx * dir[0] + sz * dir[1] < 0) return;
      }
      hit = true;
    });
    return hit;
  }
}

// Übergeordnet? Brücken (feste Profile) vor Straßen, Hauptfahrbahn vor Rampe, höherer Rang, breiter. Gleichwertig: null
function dominates(a, b) {
  if (!!a.brunnel !== !!b.brunnel) return !!a.brunnel;
  if (a.prof.ramp !== b.prof.ramp) return !a.prof.ramp;
  if (a.prof.rank !== b.prof.rank) return a.prof.rank > b.prof.rank;
  if (Math.abs(a.prof.width - b.prof.width) > 0.3) return a.prof.width > b.prof.width;
  return null;
}

// Punkt und Richtung im Abstand s vom Anfang (fromStart) bzw. vom Ende einer Kante
function walker(e) {
  const n = e.x.length, cum = new Float64Array(n);
  for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(e.x[i] - e.x[i - 1], e.z[i] - e.z[i - 1]);
  const L = cum[n - 1];
  const at = (s) => {
    s = Math.max(0, Math.min(L, s));
    let i = 0; while (i < n - 2 && cum[i + 1] < s) i++;
    const l = cum[i + 1] - cum[i], t = l > 0 ? (s - cum[i]) / l : 0;
    return { x: e.x[i] + (e.x[i + 1] - e.x[i]) * t, z: e.z[i] + (e.z[i + 1] - e.z[i]) * t, h: e.h[i] + (e.h[i + 1] - e.h[i]) * t, tx: (e.x[i + 1] - e.x[i]) / (l || 1), tz: (e.z[i + 1] - e.z[i]) / (l || 1) };
  };
  return { n, cum, L, at };
}

// Nächster Punkt einer Kante zu (x, z): Abstand und Höhe
function nearestOn(e, x, z) {
  let best = Infinity, bh = 0;
  for (let i = 0; i < e.x.length - 1; i++) {
    const ax = e.x[i], az = e.z[i], dx = e.x[i + 1] - ax, dz = e.z[i + 1] - az, l2 = dx * dx + dz * dz;
    let u = l2 > 0 ? ((x - ax) * dx + (z - az) * dz) / l2 : 0; u = u < 0 ? 0 : u > 1 ? 1 : u;
    const d = Math.hypot(ax + dx * u - x, az + dz * u - z);
    if (d < best) { best = d; bh = e.h[i] + (e.h[i + 1] - e.h[i]) * u; }
  }
  return { d: best, h: bh };
}

// Höhenabgleich an Abzweigen und Einmündungen: Verlassen zwei Fahrbahnen einen Knoten fast in dieselbe Richtung
// (Ausfahrt, Einfädelstreifen, Gabelung), überdecken sie sich ein Stück weit. Dort bekommt die untergeordnete die Höhe der
// übergeordneten und läuft erst nach der Trennung mit höchstens G Steigung in ihr eigenes Profil aus – sonst stünde die Kante
// der höheren als Stufe oder Stützwand quer auf der anderen. Das andere Ende der Kante (Knoten, Kachelrand) bleibt.
// Brücken und Tunnel werden nicht verändert (deren Höhen stehen über alle Kacheln fest). terrainAt(x, z) in Kachel-Metern.
export function reconcileOverlaps(edges, terrainAt, G = 0.05) {
  const atNode = new Map();
  for (const e of edges) {
    if (e.brunnel === 'tunnel' || e.x.length < 2) continue;
    for (const atStart of [true, false]) {
      if (atStart ? e.clipA : e.clipB) continue;
      const key = atStart ? e.keyA : e.keyB;
      let a = atNode.get(key); if (!a) atNode.set(key, a = []);
      a.push({ e, atStart });
    }
  }
  const STEP = 2;
  let changed = 0;
  for (const ends of atNode.values()) {
    if (ends.length < 2) continue;
    for (const b of ends) {
      const B = b.e;
      if (B.brunnel) continue;
      const wb = walker(B);
      if (wb.L < 6) continue;
      // Richtung vom Knoten weg
      const sB = (s) => wb.at(b.atStart ? s : wb.L - s);
      const p0 = sB(0), p1 = sB(Math.min(6, wb.L));
      const ux = p1.x - p0.x, uz = p1.z - p0.z, ul = Math.hypot(ux, uz) || 1;
      for (const a of ends) {
        const A = a.e;
        const dom = A === B ? false : dominates(A, B);
        if (dom === false) continue;
        const wa = walker(A);
        const q1 = wa.at(a.atStart ? Math.min(6, wa.L) : wa.L - Math.min(6, wa.L)), q0 = wa.at(a.atStart ? 0 : wa.L);
        const vx = q1.x - q0.x, vz = q1.z - q0.z, vl = Math.hypot(vx, vz) || 1;
        if ((ux * vx + uz * vz) / (ul * vl) < 0.85) continue;   // kein spitzer Abzweig
        const reach = A.prof.width / 2 + B.prof.width / 2 - 0.4;
        const pins = [];
        for (let s = 0; s <= wb.L; s += STEP) {
          const P = sB(s), o = nearestOn(A, P.x, P.z);
          if (o.d > reach) break;
          pins.push([s, o.h]);
        }
        if (pins.length < 2) continue;
        const [sEnd, hEnd] = pins[pins.length - 1];
        if (pins.every(([s, h]) => Math.abs(h - sB(s).h) < 0.08)) continue;   // passt schon
        // gleichwertig (z. B. zwei Rampen): die tiefere wird an die höhere angeglichen
        if (dom === null && pins.reduce((m, [s, h]) => m + h - sB(s).h, 0) <= 0) continue;
        // neues Profil (vom Knoten aus gemessen): überdeckt → Höhe von A; danach Auslauf zum eigenen Profil, fernes Ende fest
        const hFar = sB(wb.L).h, rest = Math.max(0.5, wb.L - sEnd);
        const Gs = Math.max(G, Math.abs(hEnd - hFar) / rest * 1.02);
        const heightAt = (s, own) => {
          if (s <= sEnd) {
            let k = Math.min(pins.length - 2, Math.floor(s / STEP));
            const t = Math.max(0, Math.min(1, (s - pins[k][0]) / STEP));
            return pins[k][1] + (pins[k + 1][1] - pins[k][1]) * t;
          }
          const d = s - sEnd, dFar = wb.L - s;
          const lo = Math.max(hEnd - Gs * d, hFar - Gs * dFar), hi = Math.min(hEnd + Gs * d, hFar + Gs * dFar);
          return lo <= hi ? Math.max(lo, Math.min(hi, own)) : hEnd + (hFar - hEnd) * (d / rest);
        };
        // Zwischenpunkte im Überdeckungs- und Auslaufbereich (alle 3 m), damit die Form stimmt
        const sMax = Math.min(wb.L, sEnd + Math.abs(hEnd - sB(sEnd).h) / G + 6);
        const S = [];
        for (let i = 0; i < wb.n; i++) S.push(b.atStart ? wb.cum[i] : wb.L - wb.cum[i]);
        for (let s = 0; s <= sMax; s += 3) S.push(s);
        S.sort((x, y) => x - y);
        const S2 = [];
        for (const s of S) if (!S2.length || s - S2[S2.length - 1] > 0.4) S2.push(s); else if (s === wb.L || s === 0) S2[S2.length - 1] = s;
        if (!b.atStart) S2.reverse();
        const nx = [], nz = [], nh = [], nhT = [], nd = B.d ? [] : null;
        const dAt = (sAbs) => {   // Teilstück-Distanz (für Markierungen) an der Kantendistanz sAbs
          let i = 0; while (i < wb.n - 2 && wb.cum[i + 1] < sAbs) i++;
          const l = wb.cum[i + 1] - wb.cum[i], t = l > 0 ? Math.max(0, Math.min(1, (sAbs - wb.cum[i]) / l)) : 0;
          return B.d[i] + (B.d[i + 1] - B.d[i]) * t;
        };
        for (const s of S2) {
          const sAbs = b.atStart ? s : wb.L - s, P = wb.at(sAbs);
          nx.push(P.x); nz.push(P.z); nh.push(heightAt(s, P.h)); nhT.push(terrainAt(P.x, P.z));
          if (nd) nd.push(dAt(sAbs));
        }
        nh[0] = B.h[0]; nh[nh.length - 1] = B.h[B.h.length - 1];
        B.x = nx; B.z = nz; B.h = Float32Array.from(nh); B.hT = Float32Array.from(nhT);
        if (nd) B.d = nd;
        changed++;
        break;   // je Kantenende ein Abgleich
      }
    }
  }
  return changed;
}
