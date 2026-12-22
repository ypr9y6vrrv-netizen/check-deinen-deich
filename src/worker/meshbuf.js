// Einfacher Geometrie-Puffer für das Erzeugen von Meshes im Worker

export class MeshBuf {
  // mat: Flächenart (shared/surf.js) der folgenden Vertices; sie steht im Alphawert der Farbe
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; this.count = 0; this.mat = 0; }
  v(x, y, z, nx, ny, nz, u, w, r, g, b) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(u, w); this.c.push(r, g, b, this.mat / 255);
    return this.count++;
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
      const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      if ((uy * vz - uz * vy) * (N[a] + N[b] + N[c]) + (uz * vx - ux * vz) * (N[a + 1] + N[b + 1] + N[c + 1]) + (ux * vy - uy * vx) * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) { const t = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = t; }
    }
    return this;
  }
  out(withColor = true, withUV = true) {
    if (this.count === 0) return null;
    // Normalen und Farben je vier Bytes (ausgerichtet; manche Grafiktreiber wandeln 3-Byte-Daten langsam um)
    const N = this.n, q = (v) => Math.max(-127, Math.min(127, Math.round(v * 127)));
    const n = new Int8Array(this.count * 4);
    for (let i = 0; i < this.count; i++) { n[i * 4] = q(N[i * 3]); n[i * 4 + 1] = q(N[i * 3 + 1]); n[i * 4 + 2] = q(N[i * 3 + 2]); }
    const r = { position: new Float32Array(this.p), normal: n, index: this.count > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i) };
    if (withUV) r.uv = new Float32Array(this.uv);
    if (withColor) { const c = new Uint8Array(this.c.length); for (let i = 0; i < c.length; i++) c[i] = Math.max(0, Math.min(255, Math.round(this.c[i] * 255))); r.color = c; }
    return r;
  }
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
