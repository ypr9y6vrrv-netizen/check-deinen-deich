// Bausteine für die Texturmaler: Zufall, Rauschen und Zellmuster, die sich nahtlos kacheln lassen (S Bildpunkte je Kante)
export const cl = (x) => x < 0 ? 0 : x > 1 ? 1 : x, mix = (a, b, t) => a + (b - a) * t, fr = (x) => x - Math.floor(x), mod = (a, n) => ((a % n) + n) % n;
export const sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1440662683) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 1911520717); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function rng(seed) { let s = Math.imul(seed + 1, 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// Wertrauschen, mehrere Stufen; fx/fy Zellen je Kante (unterschiedlich: gestrecktes Rauschen), 0…1, Mittel 0,5
export function fbm(S, fx, fy, oct, seed, gain = 0.5) {
  const out = new Float32Array(S * S), row = new Float32Array(S); let amp = 1, sum = 0;
  for (let o = 0; o < oct && fx <= S; o++, fx *= 2, fy = Math.min(S, fy * 2), amp *= gain) {
    sum += amp; const X0 = new Int32Array(S), X1 = new Int32Array(S), W = new Float32Array(S), a = new Float32Array(fx), b = new Float32Array(fx);
    for (let x = 0; x < S; x++) { const f = (x + 0.5) / S * fx - 0.5, i = Math.floor(f), t = f - i; X0[x] = mod(i, fx); X1[x] = mod(i + 1, fx); W[x] = t * t * (3 - 2 * t); }
    let last = NaN;
    for (let y = 0; y < S; y++) {
      const f = (y + 0.5) / S * fy - 0.5, j = Math.floor(f), t = f - j, w = t * t * (3 - 2 * t);
      if (j !== last) { for (let i = 0; i < fx; i++) { a[i] = hash(i, mod(j, fy), seed + o * 57); b[i] = hash(i, mod(j + 1, fy), seed + o * 57); } last = j; }
      for (let i = 0; i < fx; i++) row[i] = a[i] + (b[i] - a[i]) * w;
      for (let x = 0, q = y * S; x < S; x++, q++) { const p = row[X0[x]]; out[q] += (p + (row[X1[x]] - p) * W[x]) * amp; }
    }
  }
  for (let q = 0; q < out.length; q++) out[q] /= sum;
  return out;
}
// Zellmuster (Steine): je Bildpunkt Abstand zum nächsten Kern, Abstand zur Zellgrenze und Nummer der Zelle; Maße in Zellen
export function cells(S, nx, ny, seed, jit = 0.9, warp = null, amt = 0) {
  const d1 = new Float32Array(S * S), edge = new Float32Array(S * S), id = new Int32Array(S * S), PX = new Float32Array(nx * ny), PY = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { PX[j * nx + i] = 0.5 + (hash(i, j, seed) - 0.5) * jit; PY[j * nx + i] = 0.5 + (hash(i, j, seed + 9) - 0.5) * jit; }
  for (let y = 0, q = 0; y < S; y++) for (let x = 0; x < S; x++, q++) {
    const wq = warp ? (warp[q] - 0.5) * amt : 0, wr = warp ? (warp[(q + (S * S >> 1) + 77) % (S * S)] - 0.5) * amt : 0, u = (x + 0.5) / S * nx + wq, v = (y + 0.5) / S * ny + wr, ci = Math.floor(u), cj = Math.floor(v);
    let b1 = 9, b2 = 9, bi = 0, ax = 0, ay = 0, cx = 0, cy = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const k = mod(cj + j, ny) * nx + mod(ci + i, nx), dx = ci + i + PX[k] - u, dy = cj + j + PY[k] - v, d = dx * dx + dy * dy;
      if (d < b1) { b2 = b1; cx = ax; cy = ay; b1 = d; bi = k; ax = dx; ay = dy; } else if (d < b2) { b2 = d; cx = dx; cy = dy; }
    }
    const ex = cx - ax, ey = cy - ay, el = Math.sqrt(ex * ex + ey * ey) || 1;
    d1[q] = Math.sqrt(b1); edge[q] = ((ax + cx) * ex + (ay + cy) * ey) / (2 * el); id[q] = bi;
  }
  return { d1, edge, id };
}
// Weichzeichner mit Umlauf (Kastenfilter, zwei Durchgänge)
export function blur(src, S, r) {
  let a = src, n = 2 * r + 1; const t = new Float32Array(S * S), o = new Float32Array(S * S);
  for (let p = 0; p < 2; p++) {
    for (let y = 0; y < S; y++) { const b = y * S; let s = 0; for (let i = -r; i <= r; i++) s += a[b + mod(i, S)]; for (let x = 0; x < S; x++) { t[b + x] = s / n; s += a[b + (x + r + 1) % S] - a[b + (x - r + S) % S]; } }
    for (let x = 0; x < S; x++) { let s = 0; for (let i = -r; i <= r; i++) s += t[mod(i, S) * S + x]; for (let y = 0; y < S; y++) { o[y * S + x] = s / n; s += t[((y + r + 1) % S) * S + x] - t[((y - r + S) % S) * S + x]; } }
    a = o;
  }
  return o;
}
