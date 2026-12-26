// Räumlicher Index als Zahlenfelder (Zelle → Nummern): im Worker gebaut, ohne Nacharbeit an die Seite übertragbar
// size, cell: Kantenlänge der Kachel und einer Zelle (m); box(i, b) schreibt das Umriss-Rechteck von Eintrag i nach b
export function cellIndex(size, cell, count, box) {
  const n = Math.max(1, Math.ceil(size / cell)), off = new Uint32Array(n * n + 1), b = [0, 0, 0, 0];
  const c = (v) => Math.max(0, Math.min(n - 1, Math.floor(v / cell)));
  for (let i = 0; i < count; i++) { box(i, b); for (let z = c(b[1]); z <= c(b[3]); z++) for (let x = c(b[0]); x <= c(b[2]); x++) off[z * n + x + 1]++; }
  for (let q = 0; q < n * n; q++) off[q + 1] += off[q];
  const items = new Uint32Array(off[n * n]), fill = off.slice(0, n * n);
  for (let i = 0; i < count; i++) { box(i, b); for (let z = c(b[1]); z <= c(b[3]); z++) for (let x = c(b[0]); x <= c(b[2]); x++) items[fill[z * n + x]++] = i; }
  return { n, cell, off, items };
}

// Zelle zu einem Punkt (−1: außerhalb)
export function cellAt(g, x, z) { const i = Math.floor(x / g.cell), j = Math.floor(z / g.cell); return i < 0 || j < 0 || i >= g.n || j >= g.n ? -1 : j * g.n + i; }

// fn(i) für jeden Eintrag im Quadrat ± r um einen Punkt (Einträge, die mehrere Zellen füllen, kommen mehrfach)
export function cellsNear(g, x, z, r, fn) {
  const i0 = Math.max(0, Math.floor((x - r) / g.cell)), i1 = Math.min(g.n - 1, Math.floor((x + r) / g.cell)), j0 = Math.max(0, Math.floor((z - r) / g.cell)), j1 = Math.min(g.n - 1, Math.floor((z + r) / g.cell));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * g.n + i; for (let q = g.off[c]; q < g.off[c + 1]; q++) fn(g.items[q]); }
}

// Höhe befestigter Flächen (Vierecke aus je 4 × x, y, z) an einem Punkt; null, wenn dort keine liegt. Bei mehreren zählt die nächste an yRef
// only: nur die ersten so vielen Vierecke
export function quadHeight(g, L, x, z, yRef, only = Infinity) {
  // etwas außerhalb der Kachel gelten die Randzellen (Beläge dürfen überstehen)
  const c = Math.max(0, Math.min(g.n - 1, Math.floor(z / g.cell))) * g.n + Math.max(0, Math.min(g.n - 1, Math.floor(x / g.cell))); let best = null;
  for (let q = g.off[c]; q < g.off[c + 1]; q++) {
    if (g.items[q] >= only) continue; const o = g.items[q] * 12;
    for (let k = 1; k < 3; k++) {   // Dreiecke 0-1-2 und 0-2-3
      const ax = L[o], az = L[o + 2], b = o + k * 3, d = b + 3, v0x = L[b] - ax, v0z = L[b + 2] - az, v1x = L[d] - ax, v1z = L[d + 2] - az, den = v0x * v1z - v1x * v0z; if (den > -1e-9 && den < 1e-9) continue;
      const px = x - ax, pz = z - az, u = (px * v1z - v1x * pz) / den, w = (v0x * pz - px * v0z) / den; if (u < -1e-4 || w < -1e-4 || u + w > 1.0001) continue;
      const h = L[o + 1] + (L[b + 1] - L[o + 1]) * u + (L[d + 1] - L[o + 1]) * w; if (best === null || Math.abs(h - yRef) < Math.abs(best - yRef)) best = h;
    }
  }
  return best;
}
