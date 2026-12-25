// Übertragungsformat für Verkehr und ÖPNV: Der Gastgeber schickt mehrmals je Sekunde einen Schnappschuss, die Gäste zeigen ihn an.
// Jede Nachricht steht für sich (volle Stände, keine Differenzen) – geht eine verloren, fehlt nichts. Fremde Daten: alles wird geprüft.
//
// Kopf (22 Bytes): Version | an/aus · Nummer · Uhrzeit des Gastgebers (ms) · Ampelphase (ms) · Bezugspunkt x, z, y (m) · Anzahl Fahrzeuge, Züge, Schranken
// Fahrzeug (ab 16): Nummer · Lage zum Bezugspunkt (5 cm) · Richtung · Tempo · Steigung · Lichter · Aussehen (mix.js) · Knickwinkel von Auflieger/Nachläufer
// Zug (ab 27): Nummer · Kenndaten (Gäste bauen daraus denselben Zug) · Tempo · gefahrener Weg · Spitze · Spur aus festen Punkten im Abstand trailStep
import { lookSize } from '../traffic/mix.js';

export const KIND = { SNAP: 1, HITS: 2 };
export const CYCLE_MS = 44000;                 // Ampelumlauf (signals.js)
const VER = 2, HEAD = 22, T2 = 2 * Math.PI;
const FL = { brake: 1, right: 2, left: 4, crash: 8, blue: 16, drl: 32, dwell: 64, parts: 128 };
export const trailStep = (kind) => (kind === 3 ? 4 : kind === 2 ? 7 : 11);   // Straßenbahn, U-/Stadtbahn, Eisenbahn
const trailUnit = (kind) => (kind === 3 ? 20 : 10);                          // Punkte der Spur in 1/20 bzw. 1/10 m
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), i16 = (v) => clamp(Math.round(v), -32767, 32767), i8 = (v) => clamp(Math.round(v), -127, 127);
const wrap = (a) => a - Math.round(a / T2) * T2;

export class Writer {
  constructor(max = 46000) { this.max = max; this.b = new Uint8Array(max); this.d = new DataView(this.b.buffer); this.n = 0; }
  // o: { seq, t, phase (s), x, y, z, traffic, transit, extra } – extra: nur zusätzliche Fahrzeuge, Uhr und Schranken stehen in einer anderen Nachricht
  begin(o) {
    const d = this.d; this.x = Math.round(o.x); this.y = Math.round(o.y); this.z = Math.round(o.z); this.nc = this.nt = this.ng = 0;
    d.setUint8(0, VER | (o.traffic ? 16 : 0) | (o.transit ? 32 : 0) | (o.extra ? 64 : 0)); d.setUint8(1, o.seq & 255); d.setUint32(2, o.t >>> 0, true); d.setUint16(6, (((o.phase * 1000) % CYCLE_MS) + CYCLE_MS) % CYCLE_MS, true);
    d.setInt32(8, this.x, true); d.setInt32(12, this.z, true); d.setInt16(16, clamp(this.y, -500, 9000), true); this.n = HEAD;
  }
  // v: Fahrzeug aus traffic.js (parts mit Lage, type.parts mit den Knickpunkten, look)
  car(v) {
    const a = v.parts[0], P = v.type.parts, k = P.length - 1, L = v.look, d = this.d; let n = this.n;
    if (n + 13 + L.length + (k ? 1 + 3 * k : 0) > this.max || this.nc >= 65000) return false;
    const th = Math.atan2(a.hz, a.hx), brake = v.a < -0.9 || (v.v < 0.15 && v.dwell <= 0);
    d.setUint16(n, v.id & 65535, true); d.setInt16(n + 2, i16((a.x - this.x) * 20), true); d.setInt16(n + 4, i16((a.z - this.z) * 20), true); d.setInt16(n + 6, i16((a.y - this.y) * 20), true);
    d.setUint16(n + 8, Math.round(th / T2 * 65536) & 65535, true); d.setUint8(n + 10, clamp(Math.round(v.v * 4), 0, 255)); d.setInt8(n + 11, i8(a.sl * 200));
    d.setUint8(n + 12, (brake ? FL.brake : 0) | (v.sig > 0 ? FL.right : v.sig < 0 ? FL.left : 0) | (v.crashed > 0 ? FL.crash : 0) | (v.blue ? FL.blue : 0) | (v.drl ? FL.drl : 0) | (v.dwell > 0 ? FL.dwell : 0) | (k ? FL.parts : 0)); n += 13;
    for (const q of L) d.setUint8(n++, q);
    if (k) { d.setUint8(n++, k); for (let i = 1; i <= k; i++) { const q = v.parts[i]; d.setInt16(n, i16(wrap(Math.atan2(q.hz, q.hx) - th) * 10000), true); d.setInt8(n + 2, i8(q.sl * 200)); n += 3; } }
    this.n = n; this.nc++; return true;
  }
  // t: Zug aus transit.js; from, count: welche Punkte der Spur mitgehen (0 = der neueste). Erst nach allen Fahrzeugen aufrufen.
  train(t, from = 0, count = 99) {
    const d = this.d, D = t.def, U = trailUnit(D.kind), T = t.trail; from = Math.min(from, T.length - 1); count = Math.min(count, T.length - from); let n = this.n; if (n + 27 + 3 * count > this.max || this.nt >= 250) return false;
    d.setUint16(n, t.id & 65535, true); d.setUint8(n + 2, D.kind | D.fl << 2); d.setUint16(n + 3, D.seed, true); d.setInt16(n + 5, D.la, true); d.setInt16(n + 7, D.lo, true); d.setUint8(n + 9, clamp(Math.round(t.v / 0.35), 0, 255)); d.setUint8(n + 10, (t.state === 'dwell' ? 1 : 0) | (t.hitT > 0 ? 2 : 0));
    d.setInt16(n + 11, i16(t.mark / t.step), true); d.setUint8(n + 13, clamp(Math.round((t.dist - t.mark) / t.step * 255), 0, 255)); d.setInt16(n + 14, i16((t.headX - this.x) * 10), true); d.setInt16(n + 16, i16((t.headZ - this.z) * 10), true); d.setInt16(n + 18, i16((t.headY - this.y) * 10), true);
    d.setUint8(n + 20, from); d.setUint8(n + 21, count); n += 22; let x = 0, z = 0, y = 0;
    for (let i = 0; i < count; i++) {
      const p = T[from + i], X = Math.round((p.x - this.x) * U), Z = Math.round((p.z - this.z) * U), Y = Math.round((p.y - this.y) * U);
      if (!i) { x = i16(X); z = i16(Z); y = i16(Y); d.setInt16(n, x, true); d.setInt16(n + 2, z, true); d.setInt16(n + 4, y, true); n += 6; } else { const a = i8(X - x), b = i8(Z - z), c = i8(Y - y); x += a; z += b; y += c; d.setInt8(n, a); d.setInt8(n + 1, b); d.setInt8(n + 2, c); n += 3; }
    }
    this.n = n; this.nt++; return true;
  }
  gate(c) { if (this.n + 4 > this.max || this.ng >= 250) return false; this.d.setInt16(this.n, i16(c.x - this.x), true); this.d.setInt16(this.n + 2, i16(c.z - this.z), true); this.n += 4; this.ng++; return true; }
  end() { this.d.setUint16(18, this.nc, true); this.d.setUint8(20, this.nt); this.d.setUint8(21, this.ng); return this.b.slice(0, this.n); }
}

// Schnappschuss lesen; null, wenn etwas nicht stimmt. Fahrzeug: { id, x, y, z, th, v, sl, fl…, look, parts: [Knickwinkel, Steigung, …] }
export function readSnap(b) {
  if (!b || b.length < HEAD || (b[0] & 15) !== VER) return null; const d = new DataView(b.buffer, b.byteOffset, b.byteLength), end = b.length, X = d.getInt32(8, true), Z = d.getInt32(12, true), Y = d.getInt16(16, true);
  if (Math.abs(X) > 5e7 || Math.abs(Z) > 5e7) return null;
  const o = { traffic: !!(b[0] & 16), transit: !!(b[0] & 32), extra: !!(b[0] & 64), seq: b[1], t: d.getUint32(2, true), phase: d.getUint16(6, true) / 1000, x: X, y: Y, z: Z, cars: [], trains: [], gates: [] }; let n = HEAD, nc = d.getUint16(18, true), nt = b[20], ng = b[21];
  while (nc-- > 0) {
    if (n + 16 > end) return null; const f = b[n + 12], L = lookSize(b[n + 13]); if (n + 13 + L > end) return null;
    const c = { id: d.getUint16(n, true), x: X + d.getInt16(n + 2, true) / 20, z: Z + d.getInt16(n + 4, true) / 20, y: Y + d.getInt16(n + 6, true) / 20, th: d.getUint16(n + 8, true) / 65536 * T2, v: b[n + 10] / 4, sl: d.getInt8(n + 11) / 200, brake: !!(f & FL.brake), sig: f & FL.right ? 1 : f & FL.left ? -1 : 0, crash: !!(f & FL.crash), blue: !!(f & FL.blue), drl: !!(f & FL.drl), dwell: !!(f & FL.dwell), look: [...b.subarray(n + 13, n + 13 + L)], parts: [] };
    n += 13 + L; if (f & FL.parts) { const k = b[n++]; if (!(k > 0 && k < 6) || n + 3 * k > end) return null; for (let i = 0; i < k; i++, n += 3) c.parts.push(d.getInt16(n, true) / 10000, d.getInt8(n + 2) / 200); }
    o.cars.push(c);
  }
  while (nt-- > 0) {
    if (n + 22 > end) return null; const kind = b[n + 2] & 3, step = trailStep(kind), U = trailUnit(kind), m = d.getInt16(n + 11, true), from = b[n + 20], count = b[n + 21];
    const t = { id: d.getUint16(n, true), def: { kind, fl: b[n + 2] >> 2 & 15, seed: d.getUint16(n + 3, true), la: d.getInt16(n + 5, true), lo: d.getInt16(n + 7, true) }, v: b[n + 9] * 0.35, dwell: !!(b[n + 10] & 1), hit: !!(b[n + 10] & 2), step, D: (m + b[n + 13] / 255) * step, x: X + d.getInt16(n + 14, true) / 10, z: Z + d.getInt16(n + 16, true) / 10, y: Y + d.getInt16(n + 18, true) / 10, mark: m, first: m - from, trail: [] };
    n += 22; if (count) { if (n + 6 + 3 * (count - 1) > end) return null; let x = d.getInt16(n, true), z = d.getInt16(n + 2, true), y = d.getInt16(n + 4, true); n += 6; t.trail.push({ x: X + x / U, y: Y + y / U, z: Z + z / U }); for (let i = 1; i < count; i++, n += 3) { x += d.getInt8(n); z += d.getInt8(n + 1); y += d.getInt8(n + 2); t.trail.push({ x: X + x / U, y: Y + y / U, z: Z + z / U }); } }
    o.trains.push(t);
  }
  while (ng-- > 0) { if (n + 4 > end) return null; o.gates.push({ x: X + d.getInt16(n, true), z: Z + d.getInt16(n + 2, true) }); n += 4; }
  return n === end ? o : null;
}

// Zusammenstöße eines Gasts mit Fahrzeugen des Gastgebers: [{ train, id, dx, dz }] (Stoß in m/s)
export function packHits(L) {
  L = L.slice(0, 20); const b = new Uint8Array(1 + 5 * L.length), d = new DataView(b.buffer); b[0] = L.length;
  L.forEach((h, i) => { const n = 1 + 5 * i; b[n] = h.train ? 1 : 0; d.setUint16(n + 1, h.id & 65535, true); d.setInt8(n + 3, i8(h.dx * 4)); d.setInt8(n + 4, i8(h.dz * 4)); }); return b;
}
export function readHits(b) {
  const out = []; if (!b || !b.length || b[0] > 20 || b.length !== 1 + 5 * b[0]) return out; const d = new DataView(b.buffer, b.byteOffset, b.byteLength);
  for (let n = 1; n < b.length; n += 5) out.push({ train: b[n] === 1, id: d.getUint16(n + 1, true), dx: d.getInt8(n + 3) / 4, dz: d.getInt8(n + 4) / 4 }); return out;
}

// Bytes ↔ Text für die Presence im claude.ai-Raum
export function toText(b) { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); }
export function fromText(s) { try { const q = atob(s), b = new Uint8Array(q.length); for (let i = 0; i < q.length; i++) b[i] = q.charCodeAt(i); return b; } catch (e) { return null; } }
