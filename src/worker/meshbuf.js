// Einfacher Geometrie-Puffer für das Erzeugen von Meshes im Worker

const q8 = (v) => { v = Math.round(v * 127); return v > 127 ? 127 : v < -127 ? -127 : v; };

export class MeshBuf {
  // mat: Flächenart (shared/surf.js) der folgenden Vertices; sie steht im Alphawert der Farbe.
  // Die Werte liegen von Anfang an in mitwachsenden Zahlenfeldern (Listen erzeugten beim Bau großer Städte viel Speichermüll).
  // Normalen und Farben: je vier Bytes (ausgerichtet; manche Grafiktreiber wandeln 3-Byte-Daten langsam um)
  constructor() { this.p = this.n = this.uv = this.c = null; this.i = []; this.cap = this.count = this.mat = 0; }
  _grow() {
    const cap = this.cap = this.cap ? this.cap * 2 : 512, more = (A, old, k) => { const a = new A(cap * k); if (old) a.set(old); return a; };
    this.p = more(Float32Array, this.p, 3); this.n = more(Int8Array, this.n, 4); this.uv = more(Float32Array, this.uv, 2); this.c = more(Uint8ClampedArray, this.c, 4);
  }
  v(x, y, z, nx, ny, nz, u, w, r, g, b) {
    const i = this.count++; if (i >= this.cap) this._grow();
    const p = this.p, n = this.n, t = this.uv, c = this.c, a = i * 3, q = i * 4;
    p[a] = x; p[a + 1] = y; p[a + 2] = z; n[q] = q8(nx); n[q + 1] = q8(ny); n[q + 2] = q8(nz); t[i * 2] = u; t[i * 2 + 1] = w;
    c[q] = Math.round(r * 255); c[q + 1] = Math.round(g * 255); c[q + 2] = Math.round(b * 255); c[q + 3] = this.mat;
    return i;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  // Vertikales Viereck zwischen zwei Punkten (für Wände/Leitplanken)
  wall(x0, z0, x1, z1, yb0, yt0, yb1, yt1, col, u0 = 0, u1 = 0, vScale = 0, flip = false) {
    let nx = z1 - z0, nz = -(x1 - x0);
    const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    if (flip) { nx = -nx; nz = -nz; }
    const a = this.v(x0, yb0, z0, nx, 0, nz, u0, yb0 * vScale, col[0], col[1], col[2]);
    const b = this.v(x1, yb1, z1, nx, 0, nz, u1, yb1 * vScale, col[0], col[1], col[2]);
    const c = this.v(x1, yt1, z1, nx, 0, nz, u1, yt1 * vScale, col[0], col[1], col[2]);
    const d = this.v(x0, yt0, z0, nx, 0, nz, u0, yt0 * vScale, col[0], col[1], col[2]);
    if (flip) this.i.push(a, b, c, a, c, d); else this.i.push(a, c, b, a, d, c);
  }
  get empty() { return this.count === 0; }
  // Umlaufsinn jedes Dreiecks an seine Normalen angleichen: Beidseitige Materialien drehen die Normale sonst um, und die Fläche
  // wird dunkel (schwarze Streifen an Böschungen, Trägern, Masten)
  faced() {
    const p = this.p, N = this.n, I = this.i;
    for (let k = 0; k < I.length; k += 3) {
      const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, d = I[k] * 4, e = I[k + 1] * 4, f = I[k + 2] * 4, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      if ((uy * vz - uz * vy) * (N[d] + N[e] + N[f]) + (uz * vx - ux * vz) * (N[d + 1] + N[e + 1] + N[f + 1]) + (ux * vy - uy * vx) * (N[d + 2] + N[e + 2] + N[f + 2]) < 0) { const t = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = t; }
    }
    return this;
  }
  out(withColor = true, withUV = true) {
    if (this.count === 0) return null;
    const n = this.count, r = { position: this.p.slice(0, n * 3), normal: this.n.slice(0, n * 4), index: n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i) };
    if (withUV) r.uv = this.uv.slice(0, n * 2);
    if (withColor) r.color = new Uint8Array(this.c.buffer.slice(0, n * 4));
    return r;
  }
}

// Welche Flächenarten in fertigen Netzen vorkommen (dafür malt das Spiel die Texturen)
export function surfacesIn(list) {
  const seen = new Uint8Array(256); for (const d of list) if (d && d.color) for (let i = 3, c = d.color; i < c.length; i += 4) seen[c[i]] = 1;
  const out = []; for (let i = 0; i < 256; i++) if (seen[i]) out.push(i); return new Uint8Array(out);
}

export function transferables(obj, list = []) {
  if (!obj) return list;
  if (ArrayBuffer.isView(obj)) { if (!list.includes(obj.buffer)) list.push(obj.buffer); return list; }
  if (obj instanceof ImageBitmap) { list.push(obj); return list; }
  if (Array.isArray(obj)) { for (const o of obj) transferables(o, list); return list; }
  if (typeof obj === 'object') { for (const k in obj) transferables(obj[k], list); }
  return list;
}

export function hexToRgb(hex) {
  if (typeof hex !== 'string') return null;
  let h = hex.trim().replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  if (h.length !== 6) return null;
  const n = parseInt(h, 16);
  if (Number.isNaN(n)) return null;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
