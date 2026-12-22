// Überdeckung von Fahrbahnen innerhalb einer Kachel (Kachel-Meter): Raster der Achsen-Abschnitte für die Fragen
// „liegt dieser Punkt auf einer anderen Fahrbahn derselben Ebene?“ (Geländer, Leitplanken und Böschungen dort weglassen).

export class RoadIndex {
  // pad: so weit neben der Fahrbahn wird ein Abschnitt noch gefunden; tubes: nur Tunnel (sonst alles außer Tunneln)
  // reach: weiter als so viele Meter neben der Fahrbahn meldet each() einen Abschnitt nicht
  constructor(edges, cell = 24, pad = 1, tubes = false, reach = pad) {
    this.cell = cell;
    this.map = new Map();
    for (const e of edges) {
      if ((e.brunnel === 'tunnel') !== tubes) continue;
      const hw = e.prof.width / 2 + pad, far = (e.prof.width / 2 + reach + 0.001) ** 2;
      for (let i = 0; i < e.x.length - 1; i++) {
        const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i];
        const x0 = Math.floor((Math.min(e.x[i], e.x[i + 1]) - hw) / cell), x1 = Math.floor((Math.max(e.x[i], e.x[i + 1]) + hw) / cell);
        const z0 = Math.floor((Math.min(e.z[i], e.z[i + 1]) - hw) / cell), z1 = Math.floor((Math.max(e.z[i], e.z[i + 1]) + hw) / cell);
        for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
          const k = cx * 65536 + cz;
          let a = this.map.get(k);
          if (!a) this.map.set(k, a = { r: [], s: [] });
          a.r.push(e, i); a.s.push(e.x[i], e.z[i], dx, dz, dx * dx + dz * dz, far);
        }
      }
    }
  }

  // Alle Achsen-Abschnitte nahe (x, z): fn(e, i, u, d, h) mit Projektion u (0..1), Abstand d und Höhe h dort
  each(x, z, fn) {
    const a = this.map.get(Math.floor(x / this.cell) * 65536 + Math.floor(z / this.cell));
    if (!a) return; const S = a.s, R = a.r;
    for (let o = 0, q = 0; o < S.length; o += 6, q += 2) {
      const dx = S[o + 2], dz = S[o + 3], l2 = S[o + 4], px = S[o] - x, pz = S[o + 1] - z;
      let u = l2 > 0 ? -(px * dx + pz * dz) / l2 : 0; u = u < 0 ? 0 : u > 1 ? 1 : u;
      const ex = px + dx * u, ez = pz + dz * u, d2 = ex * ex + ez * ez; if (d2 > S[o + 5]) continue;
      const e = R[q], i = R[q + 1]; fn(e, i, u, Math.sqrt(d2), e.h[i] + (e.h[i + 1] - e.h[i]) * u);
    }
  }

  // Höhe der höchsten anderen Fahrbahn unter (x, z), höchstens tol über oder unter y – sonst null
  level(x, z, y, self, tol = 1.2) {
    const a = this.map.get(Math.floor(x / this.cell) * 65536 + Math.floor(z / this.cell)); if (!a) return null; const S = a.s, R = a.r; let top = null;
    for (let o = 0, q = 0; o < S.length; o += 6, q += 2) {
      const e = R[q]; if (e === self) continue; const dx = S[o + 2], dz = S[o + 3], l2 = S[o + 4], px = S[o] - x, pz = S[o + 1] - z; let u = l2 > 0 ? -(px * dx + pz * dz) / l2 : 0; u = u < 0 ? 0 : u > 1 ? 1 : u;
      const ex = px + dx * u, ez = pz + dz * u, d2 = ex * ex + ez * ez; if (d2 > S[o + 5] || Math.sqrt(d2) > e.prof.width / 2 + 0.05) continue; const i = R[q + 1], h = e.h[i] + (e.h[i + 1] - e.h[i]) * u; if (Math.abs(h - y) <= tol && (top === null || h > top)) top = h;
    }
    return top;
  }

  // Liegt (x, z) auf einer anderen Fahrbahn (nicht self) etwa auf Höhe y? Gegenrichtung (zwei Richtungsfahrbahnen
  // nebeneinander) zählt nicht – dort gehört die Schutzplanke in die Mitte. dir: Fahrtrichtung von self an dieser Stelle.
  // blunt: Eine Fahrbahn endet gerade an ihrem letzten Punkt (sonst mit einem Halbkreis dahinter)
  occupied(x, z, y, self, dir, tolH = 1.2, grow = 0.15, blunt = false) {
    const a = this.map.get(Math.floor(x / this.cell) * 65536 + Math.floor(z / this.cell));
    if (!a) return false; const S = a.s, R = a.r;
    for (let o = 0, q = 0; o < S.length; o += 6, q += 2) {
      const e = R[q]; if (e === self) continue;
      const dx = S[o + 2], dz = S[o + 3], l2 = S[o + 4], px = S[o] - x, pz = S[o + 1] - z;
      let u = l2 > 0 ? -(px * dx + pz * dz) / l2 : 0; if (blunt && ((u < 0 && R[q + 1] === 0) || (u > 1 && R[q + 1] === e.x.length - 2)) && Math.abs(u < 0 ? u : u - 1) * Math.sqrt(l2) > 0.05) continue; u = u < 0 ? 0 : u > 1 ? 1 : u;
      const ex = px + dx * u, ez = pz + dz * u, d2 = ex * ex + ez * ez; if (d2 > S[o + 5] || Math.sqrt(d2) > e.prof.width / 2 + grow) continue;
      const i = R[q + 1]; if (Math.abs(e.h[i] + (e.h[i + 1] - e.h[i]) * u - y) > tolH) continue;
      if (dir && e.prof.oneway && self && self.prof.oneway) {
        // nur wirklich entgegengesetzt verlaufende Fahrbahnen; kreuzende Einbahnstraßen und Rampen zählen
        const sx = (e.x[i + 1] - e.x[i]) * e.prof.oneway, sz = (e.z[i + 1] - e.z[i]) * e.prof.oneway;
        if (sx * dir[0] + sz * dir[1] < -0.75 * Math.hypot(sx, sz) * Math.hypot(dir[0], dir[1])) continue;
      }
      return true;
    }
    return false;
  }
}
