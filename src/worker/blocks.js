// Netze einer Kachel in Blöcke teilen: Die Dreiecke werden nach n×n Feldern sortiert, gezeichnet werden später nur Blöcke im Blickfeld
// (world.js legt je Block ein Teilnetz auf denselben Puffern an). d.parts: je Block Beginn im Index, Anzahl, Mitte x, y, z und Halbmesser.
export function intoBlocks(d, per = 12000, max = 4) {
  if (!d || !d.index) return d; if (!d.index.length) { d.parts = new Float32Array(0); return d; }
  const P = d.position, m = d.index.length / 3, n = Math.max(1, Math.min(max, Math.round(Math.sqrt(m / per)))), start = new Uint32Array(n * n + 1); let I = d.index;
  if (n > 1) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 3) { const x = P[i], z = P[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const fx = n / Math.max(1, x1 - x0) / 3, fz = n / Math.max(1, z1 - z0) / 3, cell = new Uint8Array(m), J = new I.constructor(I.length);
    for (let t = 0; t < m; t++) {
      const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, u = Math.min(n - 1, Math.floor((P[a] + P[b] + P[c] - 3 * x0) * fx)), v = Math.min(n - 1, Math.floor((P[a + 2] + P[b + 2] + P[c + 2] - 3 * z0) * fz));
      start[(cell[t] = u * n + v) + 1]++;
    }
    for (let k = 0; k < n * n; k++) start[k + 1] += start[k]; const at = start.slice();
    for (let t = 0; t < m; t++) { const o = at[cell[t]]++ * 3; J[o] = I[t * 3]; J[o + 1] = I[t * 3 + 1]; J[o + 2] = I[t * 3 + 2]; }   // Reihenfolge innerhalb eines Blocks bleibt
    d.index = I = J;
  } else start[1] = m;
  const parts = [];
  for (let k = 0; k < n * n; k++) {
    const a = start[k] * 3, b = start[k + 1] * 3; if (a === b) continue; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity, r = 0;
    for (let i = a; i < b; i++) { const v = I[i] * 3, x = P[v], y = P[v + 1], z = P[v + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2; for (let i = a; i < b; i++) { const v = I[i] * 3, q = (P[v] - cx) ** 2 + (P[v + 1] - cy) ** 2 + (P[v + 2] - cz) ** 2; if (q > r) r = q; }
    parts.push(a, b - a, cx, cy, cz, Math.sqrt(r) + 0.05);
  }
  d.parts = new Float32Array(parts);
  return d;
}
