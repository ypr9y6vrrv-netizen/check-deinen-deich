// Tunnelröhren: Wände, Decke und Notgehweg als eigenes Netz (Muster und Eigenlicht rechnet world/tunnelmat.js je Bildpunkt) und die
// Ausstattung: Leuchten, Strahlventilatoren, Fahrstreifensignale, Notausgänge und Notrufnischen.
// Je Eckpunkt: uv = Meter entlang der Röhre und Höhe über der Fahrbahn (Decke: Abstand von der Achse); Farbe = Höhe der Röhre / 10,
// Abstand zum Portal / 60 m, Gestaltung; Alphawert = Art der Fläche (T).
import { sampleAt } from './roadlayout.js';

export const T = { WALL: 0, CEIL: 1, PATH: 2, CUT: 3, SOLID: 5 };
export const FAR = 60;       // ab hier kein Tageslicht vom Portal mehr (m)
const LAMP = 5;              // Abstand der Leuchten (m)
const WARM = [1, 0.95, 0.84], GREEN = [0.1, 1, 0.35];

// Stufe im Alphawert von Fahrbahn und Markierung: 0 im Freien, sonst 1 + Abstand zum Portal
export const level = (pd) => pd < 0 ? 0 : 1 + Math.round(Math.min(FAR, pd) / FAR * 200);

// Abstand jeder Tunnelstelle zum nächsten Portal, gerechnet auf dem Netz (gleich in beiden Kacheln an einer Grenze): e.pd je Höhenpunkt
export function markTubes(net, at) {
  const D = new Map(), todo = []; const tube = (e) => !e.kind && e.br === 2;
  for (const e of net.E) if (tube(e)) for (const k of [e.na, e.nb]) if (!D.has(k) && (at.get(k) || []).some(o => !o.e.kind && o.e.br !== 2)) { D.set(k, 0); todo.push(k); }
  while (todo.length) { const k = todo.pop(), d = D.get(k); if (d > FAR) continue; for (const o of at.get(k) || []) { if (!tube(o.e)) continue; const q = o.s ? o.e.na : o.e.nb, v = d + o.e.m * o.e.ds; if (!(D.get(q) <= v)) { D.set(q, v); todo.push(q); } } }
  for (const e of net.E) if (tube(e)) { const a = D.get(e.na) ?? 999, b = D.get(e.nb) ?? 999; e.pd = new Float32Array(e.m + 1); for (let j = 0; j <= e.m; j++) e.pd[j] = Math.min(FAR + 9, a + j * e.ds, b + (e.m - j) * e.ds); }
}
// Abstand zum Portal an der Stelle s (m ab Kantenanfang)
export function pdAt(e, s) {
  const p = e.pd; if (!p) return e.brunnel === 'tunnel' ? FAR : -1; const c = e.cum0, n = p.length; let i = 0; while (i < n - 2 && c[i + 1] < s) i++;
  const l = c[i + 1] - c[i]; return p[i] + (p[i + 1] - p[i]) * (l > 0 ? Math.max(0, Math.min(1, (s - c[i]) / l)) : 0);
}
// Gestaltung: 0 schlichter Beton (Tiefgaragen, kurze Durchfahrten) · 1 Stadttunnel · 2 Fernstraße; dazu der Farbton des Streifens (je Straßenart, damit beide Röhren zueinander passen)
export function codeOf(e) { const c = e.info && e.info.chain, L = c ? c.L : 0; if (e.prof.rank <= 4 || L < 40) return 0; return e.prof.rank >= 8 ? 32 : 16 + [1, 3, 2][e.prof.rank - 5]; }
export const rowsOf = (pr) => pr.width < 6.5 ? 0 : pr.width * 0.23;   // Abstand der Lichtbänder von der Achse

const vert = (b, x, y, z, nx, ny, nz, u, v, H, pd, code) => b.v(x, y, z, nx, ny, nz, u, v, H / 10, Math.min(1, pd / FAR), code / 255);
// Wandstück von (x0, z0) nach (x1, z1); y: Fahrbahn am Anfang und Ende, lo/hi: Unter- und Oberkante
export function wall(b, x0, z0, x1, z1, lo0, hi0, lo1, hi1, y0, y1, u0, u1, H, pd0, pd1, code, flip) {
  let nx = z1 - z0, nz = x0 - x1; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if (flip) { nx = -nx; nz = -nz; } b.mat = T.WALL;
  const i = vert(b, x0, lo0, z0, nx, 0, nz, u0, lo0 - y0, H, pd0, code); vert(b, x1, lo1, z1, nx, 0, nz, u1, lo1 - y1, H, pd1, code); vert(b, x1, hi1, z1, nx, 0, nz, u1, hi1 - y1, H, pd1, code); vert(b, x0, hi0, z0, nx, 0, nz, u0, hi0 - y0, H, pd0, code); b.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
}
// Deckenfeld P = [[x, y, z] …]; uv(x, z) → [entlang, quer]
export function ceiling(b, P, uv, row, pd0, pd1, code, span) {
  b.mat = T.CEIL; const v = P.map(p => { const [u, w] = uv(p[0], p[2]), t = Math.max(0, Math.min(1, (u - span[0]) / (span[1] - span[0] || 1))); return vert(b, p[0], p[1], p[2], 0, -1, 0, u, w, row, pd0 + (pd1 - pd0) * t, code); });
  for (let q = 1; q + 1 < v.length; q++) b.i.push(v[0], v[q], v[q + 1]);
}
export function path(b, P, U, W, pd0, pd1, code) {   // Notgehweg: vier Ecken [x, y, z] (außen, Wand, Wand, außen)
  b.mat = T.PATH; const q = [pd0, pd0, pd1, pd1], i = P.map((p, k) => vert(b, p[0], p[1], p[2], 0, 1, 0, U[k], W[k], 5, q[k], code)); b.i.push(i[0], i[1], i[2], i[0], i[2], i[3]);
}
// Einfarbiges Viereck; glow: eigenes Leuchten
export function solid(b, A, n, col, pd, glow = 0) { b.mat = T.SOLID; const i = A.map(p => b.v(p[0], p[1], p[2], n[0], n[1], n[2], Math.min(FAR, pd), glow, col[0], col[1], col[2])); b.i.push(i[0], i[1], i[2], i[0], i[2], i[3]); }
// Quader im Rahmen F = { x, y, z, tx, tz (entlang), nx, nz (quer) }: a entlang, h hoch, d quer. skip: 'u' ohne Unterseite, 'w' ohne Rückseite
export function kasten(b, F, a0, a1, h0, h1, d0, d1, col, pd, skip = '', glow = 0) {
  const P = (a, h, d) => [F.x + F.tx * a + F.nx * d, F.y + h, F.z + F.tz * a + F.nz * d], t = [F.tx, 0, F.tz], n = [F.nx, 0, F.nz], m = (v) => v.map(q => -q);
  solid(b, [P(a0, h0, d1), P(a1, h0, d1), P(a1, h1, d1), P(a0, h1, d1)], n, col, pd, glow); if (!skip.includes('w')) solid(b, [P(a0, h0, d0), P(a1, h0, d0), P(a1, h1, d0), P(a0, h1, d0)], m(n), col, pd, glow);
  solid(b, [P(a1, h0, d0), P(a1, h0, d1), P(a1, h1, d1), P(a1, h1, d0)], t, col, pd, glow); solid(b, [P(a0, h0, d0), P(a0, h0, d1), P(a0, h1, d1), P(a0, h1, d0)], m(t), col, pd, glow);
  if (!skip.includes('o')) solid(b, [P(a0, h1, d0), P(a1, h1, d0), P(a1, h1, d1), P(a0, h1, d1)], [0, 1, 0], col, pd, glow); if (!skip.includes('u')) solid(b, [P(a0, h0, d0), P(a1, h0, d0), P(a1, h0, d1), P(a0, h0, d1)], [0, -1, 0], col, pd, glow);
}

const HOUSE = [0.5, 0.52, 0.53], FAN = [0.62, 0.64, 0.66], DARK = [0.07, 0.07, 0.08], DOOR = [0.05, 0.42, 0.22], DOORF = [0.86, 0.9, 0.87], SOS = [0.93, 0.34, 0.05], BOX = [0.09, 0.09, 0.1];

// Ausstattung eines Tunnelabschnitts. G: Achse (ohne lift), D0: Wegstrecke am Anfang, from…to: Bereich mit Röhre
// shut(x, z, y): steht dort die eigene Wand?  low(x, z, y): liegt dort die eigene Decke (nicht die höhere eines Nachbarn)?
export function furnish({ buf, lights, signs, e, G, D0, H, lift, from, to, shut, low, lht }) {
  const pr = e.prof, hw = pr.width / 2, code = codeOf(e), row = rowsOf(pr), rows = row ? [-row, row] : [0], q = {}, big = code >= 16, c = e.info && e.info.chain, LC = c ? c.L : 0;
  const at = (d) => { q.hint = undefined; sampleAt(G, d, q); return { x: q.x, y: q.h + lift, z: q.z, tx: q.tx, tz: q.tz, nx: q.rx, nz: q.rz, pd: pdAt(e, G.off + d) }; };
  const every = (step, off, pad, fn) => { for (let k = Math.ceil((D0 + from + pad - off) / step); k * step + off <= D0 + to - pad; k++) fn(at(k * step + off - D0), k); };
  const move = (F, d) => ({ ...F, x: F.x + F.nx * d, z: F.z + F.nz * d });
  const glowQuad = (A, n, col) => { const i = A.map(p => lights.v(p[0], p[1], p[2], n[0], n[1], n[2], 0, 0, ...col)); lights.i.push(i[0], i[1], i[2], i[0], i[2], i[3]); };
  // Leuchten: am Portal doppelt so dicht, damit sich das Auge umstellt
  const lamp = (F, len) => { for (const r of rows) { const S = move(F, r); if (!low(S.x, S.z, S.y)) continue; kasten(buf, S, -len / 2 - 0.05, len / 2 + 0.05, H - 0.15, H, -0.17, 0.17, HOUSE, F.pd, 'uo'); const P = (a, d) => [S.x + S.tx * a + S.nx * d, S.y + H - 0.12, S.z + S.tz * a + S.nz * d]; glowQuad([P(-len / 2, -0.14), P(len / 2, -0.14), P(len / 2, 0.14), P(-len / 2, 0.14)], [0, -1, 0], WARM); } };
  every(LAMP, 0, 0.3, F => lamp(F, big ? 2.4 : 1.3)); if (big) every(LAMP, LAMP / 2, 0.3, F => { if (F.pd < 42) lamp(F, 1.9); });
  if (!big) return;
  // Strahlventilatoren in langen, hohen Röhren
  if (H >= 5.2 && LC > 250) every(100, 42, 2.2, F => {
    if (F.pd < 30) return; for (const o of [-0.62, 0.62]) {
      const S = move(F, o), y = H - 0.66, R = 0.43, N = 10, L = 1.7; if (!low(S.x, S.z, S.y)) continue; const P = (a, k, r) => { const w = k / N * Math.PI * 2; return [S.x + S.tx * a + S.nx * Math.cos(w) * r, S.y + y + Math.sin(w) * r, S.z + S.tz * a + S.nz * Math.cos(w) * r]; };
      for (let k = 0; k < N; k++) { const w = (k + 0.5) / N * Math.PI * 2; solid(buf, [P(-L, k, R), P(L, k, R), P(L, k + 1, R), P(-L, k + 1, R)], [S.nx * Math.cos(w), Math.sin(w), S.nz * Math.cos(w)], FAN, 60); for (const a of [-1, 1]) solid(buf, [P(a * L, k, R), P(a * L, k + 1, R), P(a * (L - 0.16), k + 1, 0.16), P(a * (L - 0.16), k, 0.16)], [S.tx * a, 0, S.tz * a], DARK, 60); }
      for (const a of [-1.1, 1.1]) kasten(buf, { ...S, x: S.x + S.tx * a, z: S.z + S.tz * a }, -0.05, 0.05, H - 0.3, H, -0.3, 0.3, HOUSE, 60, 'o');
    }
  });
  // Fahrstreifensignale: grüner Pfeil über jedem Fahrstreifen
  const sgn = lht ? -1 : 1, lanes = []; if (pr.oneway) { const d = pr.oneway === -1 ? -1 : 1, f = d * sgn; for (let j = 0; j < pr.lanes; j++) lanes.push([f * (pr.groupOff + (j + 0.5 - pr.lanes / 2) * pr.laneW), d]); } else for (const d of [-1, 1]) for (let j = 0; j < pr.lanes; j++) lanes.push([d * sgn * (j + 0.5) * pr.laneW, d]);
  const signal = (F) => { for (const [o, d] of lanes) { const S = move(F, o); if (!low(S.x, S.z, S.y)) continue; kasten(buf, S, -0.06, 0.06, H - 0.66, H - 0.04, -0.31, 0.31, BOX, F.pd); pfeil(glowQuad, { ...S, y: S.y + H - 0.35 }, d, 0.24); } };
  if (pr.rank >= 7) every(200, 95, 0.5, F => { if (F.pd > 15) signal(F); });
  // Notausgang und Notrufnische auf der Seite des rechten Fahrstreifens
  const sides = pr.oneway ? [(pr.oneway === -1 ? -1 : 1) * sgn] : [-1, 1], W = hw + 1;
  const spot = (F, s, w) => { const S = { ...move(F, s * W), nx: -F.nx * s, nz: -F.nz * s }; for (const a of [-w, 0, w]) if (!shut(S.x + S.tx * a, S.z + S.tz * a, S.y)) return null; return S; };
  if (LC > 150) every(150, 60, 2, (F, k) => { if (F.pd < 22) return; const s = sides[((k % sides.length) + sides.length) % sides.length], S = spot(F, s, 1.5); if (!S) return;
    kasten(buf, S, -1.5, 1.5, 0.08, 2.75, 0.005, 0.03, DOOR, F.pd, 'wu'); kasten(buf, S, -0.62, 0.62, 0.08, 2.2, 0.03, 0.07, DOORF, F.pd, 'wu', 0.25); kasten(buf, S, -0.52, 0.52, 0.14, 2.1, 0.07, 0.085, [0.16, 0.55, 0.32], F.pd, 'wu', 0.1); kasten(buf, S, -0.4, 0.4, 1.0, 1.07, 0.085, 0.16, [0.8, 0.82, 0.82], F.pd, 'w');
    kasten(buf, S, -0.5, 0.5, 2.3, 2.4, 0.03, 0.12, [0.7, 0.72, 0.7], F.pd, 'w'); const P = (a, h) => [S.x + S.tx * a + S.nx * 0.13, S.y + h, S.z + S.tz * a + S.nz * 0.13]; glowQuad([P(-0.46, 2.32), P(0.46, 2.32), P(0.46, 2.38), P(-0.46, 2.38)], [S.nx, 0, S.nz], GREEN);
    for (const f of [-1, 1]) signs.push({ x: S.x + S.nx * 0.47 + S.tx * f * 0.05, y: S.y + 3.1, z: S.z + S.nz * 0.47 + S.tz * f * 0.05, nx: S.tx * f, nz: S.tz * f, w: 0.84, h: 0.42, k: 'Z', t: 'notausgang', hell: 1.5 });
    kasten(buf, { ...S, x: S.x + S.nx * 0.47, z: S.z + S.nz * 0.47 }, -0.02, 0.02, 2.87, 3.33, -0.45, 0.45, [0.05, 0.4, 0.2], F.pd); });
  if (LC > 150) every(150, 135, 2, (F, k) => { if (F.pd < 15) return; const s = sides[((k % sides.length) + sides.length) % sides.length], S = spot(F, s, 0.9); if (!S) return;
    kasten(buf, S, -0.55, 0.55, 0.08, 2.3, 0.0, 0.26, SOS, F.pd, 'wu', 0.12); kasten(buf, S, -0.4, 0.4, 0.3, 1.75, 0.26, 0.275, [0.2, 0.22, 0.24], F.pd, 'w', 0.15); signs.push({ x: S.x + S.nx * 0.3, y: S.y + 2.02, z: S.z + S.nz * 0.3, nx: S.nx, nz: S.nz, w: 0.72, h: 0.36, k: 'Z', t: 'SOS', bg: '#e4560c', fg: '#ffffff', hell: 1.1 });
    for (const f of [-1, 1]) signs.push({ x: S.x + S.nx * 0.47 + S.tx * f * 0.04, y: S.y + 2.75, z: S.z + S.nz * 0.47 + S.tz * f * 0.04, nx: S.tx * f, nz: S.tz * f, w: 0.56, h: 0.5, k: 'Z', t: 'SOS', bg: '#e4560c', fg: '#ffffff', hell: 1.1 }); });
}
// Leuchtender Pfeil nach unten, quer zur Fahrtrichtung d; Mitte bei F
export function pfeil(quad, F, d, r) { const t = -d * 0.085, P = (w, h) => [F.x + F.tx * t + F.nx * w, F.y + h, F.z + F.tz * t + F.nz * w], n = [-F.tx * d, 0, -F.tz * d]; quad([P(-r * 0.2, r), P(r * 0.2, r), P(r * 0.2, -r * 0.1), P(-r * 0.2, -r * 0.1)], n, GREEN); quad([P(-r * 0.75, 0), P(r * 0.75, 0), P(0, -r), P(0, -r)], n, GREEN); }
