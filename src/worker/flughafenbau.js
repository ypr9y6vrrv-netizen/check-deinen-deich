// Gebäude an Flughäfen nach der Karte: Parkhäuser mit offenen Parkdecks, Terminals mit Vorfahrt auf zwei Ebenen (Abflug oben, Ankunft unten), Hotels,
// Mietwagenzentren und Kontrolltürme. Art und Name kommen aus src/world/flugbaudaten.js (über flugBauten in flugfeld.js: b.flug, b.fname), die
// Häuser selbst baut buildings.js, hier kommt dazu, was sie ausmacht.
import { M } from '../shared/surf.js';
import { hash32 } from '../shared/geo.js';
import { frame, face, block, obb } from './forms.js';
import { inRing } from './plots.js';
import { MARK_COLORS } from './roadlayout.js';

const BETON = [0.74, 0.73, 0.7], HELL = [0.86, 0.87, 0.88], DUNKEL = [0.2, 0.22, 0.24], GLAS = [0.42, 0.55, 0.62], WARM = [1, 0.95, 0.82];
// Worte an den Vorfahrten: Abflug, Ankunft, Parken
const WORTE = { de: ['Abflug', 'Ankunft', 'Parkhaus'], fr: ['Départs', 'Arrivées', 'Parking'], es: ['Salidas', 'Llegadas', 'Parking'], it: ['Partenze', 'Arrivi', 'Parcheggio'], pt: ['Partidas', 'Chegadas', 'Estacionamento'], nl: ['Vertrek', 'Aankomst', 'Parking'], tr: ['Gidiş', 'Geliş', 'Otopark'], pl: ['Odloty', 'Przyloty', 'Parking'], en: ['Departures', 'Arrivals', 'Parking'] };
const SPRACHE = { de: 'de', at: 'de', ch: 'de', li: 'de', fr: 'fr', mc: 'fr', ma: 'fr', tn: 'fr', dz: 'fr', es: 'es', mx: 'es', ar: 'es', cl: 'es', co: 'es', pe: 'es', uy: 'es', ec: 'es', cu: 'es', do: 'es', cr: 'es', pa: 'es', it: 'it', pt: 'pt', br: 'pt', nl: 'nl', tr: 'tr', pl: 'pl' };
// Hausfarben bekannter Ketten (nur der Schriftzug, keine Logos)
const KETTE = [[/hilton|hampton|doubletree|embassy/i, '#15458a'], [/marriott|courtyard|residence|fairfield|renaissance/i, '#9c1b2f'], [/hyatt/i, '#24527a'], [/holiday inn/i, '#1b6b47'], [/ibis|best western/i, '#a3212b'], [/novotel|mercure|radisson/i, '#26365c'], [/sheraton|westin/i, '#4a3450']];

const stockwerke = (b) => Math.max(1, Math.round((b.top - b.base) / 3.1));
function kiste(coll, x, z, r, y0, y1) { coll.off.push(coll.pts.length / 2); coll.pts.push(x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r); coll.h.push(y0, y1); }

// c: { plots, edges, wide, hAt, mb (Häuser), struct, lights, marks, signs, coll, parked, size, far, cc }
export function flughafenBau(c) {
  const { plots, mb } = c, L = plots.list.filter(b => b.own && !b.skip && b.flug && b.ring && b.D); if (!L.length) return; const w = WORTE[SPRACHE[String(c.cc || '').toLowerCase()] || 'en'], stand = { autos: 220 };
  for (const b of L) {
    if (b.D.type === 'parkhaus') parkhaus(c, b, w, stand);
    else if (b.flug === 'kontrollturm') kanzel(mb, b);
    if (c.far) continue;
    if (b.flug === 'terminal' && b.area > 600 && b.minH < 1) vorfahrt(c, b, w);
    if ((b.flug === 'hotel' || b.flug === 'station' || b.miet) && b.fname) schriftzug(c, b);
  }
}

// Wände des gebauten Grundrisses, die im Freien stehen
const waende = (b, r = b.ring) => { const n = r.length / 2, W = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(r[j * 2] - r[i * 2], r[j * 2 + 1] - r[i * 2 + 1]); if (l > 0.6) W.push(frame(r[i * 2], r[i * 2 + 1], r[j * 2], r[j * 2 + 1])); } return W; };
const frei = (c, b, x, z, y) => { for (const o of c.plots.all(x, z)) if (o !== b && !o.skip && (o.top ?? o.H) > y + 0.15 && o.base + o.minH < y + 1) return false; return true; };
// Abschnitte [a, e] einer Wand, in denen gut(a) gilt
const stuecke = (l, schritt, gut) => { const n = Math.max(1, Math.round(l / schritt)), S = []; let s = -1; for (let i = 0; i <= n; i++) { const g = i < n && gut((i + 0.5) * l / n); if (g && s < 0) s = i; else if (!g && s >= 0) { S.push([s * l / n, i * l / n]); s = -1; } } return S; };

// ---- Parkhaus: dunkles Inneres, davor die Brüstungen der Decks und die Stützen; oben ein offenes Parkdeck
function parkhaus(c, b, w, stand) {
  const { mb, wide, signs, lights } = c, n = stockwerke(b), y0 = b.base, H = (b.top - y0) / n, ton = [0.94, 1, 1.07][Math.floor(hash32(b.S.a, b.S.b, 301) * 3)], col = BETON.map(v => v * ton), W = waende(b);
  // Innenhöfe und Rampenspindeln: die Wände zeigen in die Öffnung
  const hoefe = c.far ? [] : b.holes.flatMap(h => { let a = 0; for (let i = 0; i < h.length; i += 2) { const j = (i + 2) % h.length; a += h[i] * h[j + 1] - h[j] * h[i + 1]; } let r = h; if (a > 0) { r = []; for (let i = h.length - 2; i >= 0; i -= 2) r.push(h[i], h[i + 1]); } return waende(b, r); });
  const strasse = (x, z, u, o) => { let r = false; if (wide) wide.each(x, z, (e, i, t, d, h) => { if (d < e.prof.width / 2 + 0.6 && h > u - 5.2 && h < o) r = true; }); return r; };
  for (const F of [...W, ...hoefe]) {
    for (let k = 1; k <= n; k++) {
      const y = y0 + k * H, u = y - 0.42, o = y + (k === n ? 1.05 : 0.72); for (const [a, e] of c.far ? [[0, F.l]] : stuecke(F.l, 3, (a) => { const p = F.at(a, 0.5, 0); return frei(c, b, p[0], p[2], y) && !strasse(p[0], p[2], u, o); })) block(mb, F, a - (a ? 0 : 0.28), e + (e < F.l - 0.01 ? 0 : 0.28), 0, 0.28, u, o, M.CONCRETE, col, { under: true });
      if (k === n) for (const [a, e] of [[0, F.l]]) { mb.mat = M.CONCRETE; face(mb, [F.at(e, 0, y - 0.05), F.at(a, 0, y - 0.05), F.at(a, 0, o), F.at(e, 0, o)], [[0, 0], [e - a, 0], [e - a, 1], [0, 1]], col, -F.nx, 0, -F.nz); }   // Innenseite der Brüstung am Dachdeck
    }
    if (c.far) continue;
    const m = Math.max(1, Math.round(F.l / 8.4)); for (let i = 0; i <= m; i++) { const a = Math.max(0.3, Math.min(F.l - 0.3, i * F.l / m)), p = F.at(a, 0.5, 0); if (F.l < 1.2 || !frei(c, b, p[0], p[2], y0 + 2) || strasse(p[0], p[2], y0 - 1, b.top)) continue; block(mb, F, a - 0.28, a + 0.28, 0, 0.16, b.low0 - 0.5, b.top - 0.4, M.CONCRETE, col.map(v => v * 0.93)); }
    if (lights) for (let k = 0; k < n; k++) for (let a = 4.2; a < F.l - 2; a += 8.4) { const y = y0 + (k + 1) * H - 0.62; face(lights, [F.at(a - 0.7, 0.03, y - 0.09), F.at(a + 0.7, 0.03, y - 0.09), F.at(a + 0.7, 0.03, y + 0.05), F.at(a - 0.7, 0.03, y + 0.05)], [[0, 0], [1, 0], [1, 1], [0, 1]], WARM, F.nx, 0, F.nz); }
  }
  if (c.far) return;
  // Dachdeck: Stellplätze mit Autos, wo nichts darüber steht
  const o = b.box || obb(b.ring), y = b.top, oben = (x, z) => inRing(b.ring, x, z) && !b.holes.some(h => inRing(h, x, z)) && !c.plots.all(x, z).some(q => q !== b && !q.skip && (q.top ?? 0) > y + 0.4);
  if (o && !b.traegt && b.area > 900) {
    const P = (a, q) => [o.cx + o.ux * a - o.uz * q, o.cz + o.uz * a + o.ux * q], strich = (a, q0, q1) => { const s = c.marks, n0 = s.count, [x0, z0] = P(a - 0.06, q0), [x1, z1] = P(a + 0.06, q0), [x2, z2] = P(a + 0.06, q1), [x3, z3] = P(a - 0.06, q1), K = MARK_COLORS.WHITE; for (const [x, z] of [[x0, z0], [x1, z1], [x2, z2], [x3, z3]]) s.v(x, y + 0.03, z, 0, 1, 0, 0, 0, ...K); s.i.push(n0, n0 + 2, n0 + 1, n0, n0 + 3, n0 + 2); };
    let autos = Math.min(stand.autos, 46), linien = 900; const voll = 0.16 + hash32(b.S.a, b.S.b, 302) * 0.3;
    for (let q = -o.hw + 1.2; q + 5 < o.hw; q += 16.6) for (const q0 of [q, q + 11.4]) { if (q0 + 5 > o.hw - 0.8) continue; for (let a = -o.hl + 2, i = 0; a + 2.6 < o.hl - 1; a += 2.6, i++) {
      const g = [P(a, q0), P(a + 2.6, q0), P(a + 2.6, q0 + 5), P(a, q0 + 5)].every(p => oben(...p)); if (!g) continue; if (linien-- > 0) strich(a, q0, q0 + 4.8);
      if (autos > 0 && c.parked && hash32(b.S.a + i, Math.round(q0) + b.S.b, 303) < voll) { const [x, z] = P(a + 1.3, q0 + 2.5); if (x > 0 && z > 0 && x < c.size && z < c.size) { const s = hash32(i, Math.round(q0), 304) < 0.5 ? 1 : -1; c.parked.push(x, y + 0.02, z, Math.atan2(o.uz * s, -o.ux * s), hash32(b.S.a + i, b.S.b, 305)); autos--; stand.autos--; } } } }
  }
  // Schrift auf der Brüstung der beiden längsten freien Wände
  const T = b.fname || w[2], Z = W.filter(F => F.l > 9 && frei(c, b, ...[0, 2].map(i => F.at(F.l / 2, 1, 0)[i]), y)).sort((p, q) => q.l - p.l).slice(0, 2); for (const F of Z) { const h = Math.min(1.5, H * 0.6), br = Math.min(F.l * 0.6, 1.2 + T.length * h * 0.6), p = F.at(F.l / 2, 0.34, 0); signs.push({ x: p[0], y: y + 0.28, z: p[2], nx: F.nx, nz: F.nz, t: T, bg: '#1d4f91', fg: '#ffffff', w: br, h, k: 'T' }); }
}

// ---- Kontrollturm: ausladende verglaste Kanzel auf dem Schaft
function kanzel(mb, b) {
  const r0 = Math.sqrt(b.area / Math.PI), r1 = Math.max(4.4, r0 * 1.3), n = 12, y = b.top, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, ring = (q, h) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.28319) * q, y + h, z + Math.sin(i / n * 6.28319) * q]);
  const band = (A, B, lay, col, ny = 0) => { mb.mat = lay; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = (i + 0.5) / n * 6.28319, l = 1 / Math.hypot(1, ny); face(mb, [A[i], A[j], B[j], B[i]], [[0, 0], [2, 0], [2, 2], [0, 2]], col, Math.cos(a) * l, ny * l, Math.sin(a) * l); } };
  band(ring(r0 * 0.95, -2.6), ring(r1, -0.2), M.CONCRETE, HELL, -0.5); band(ring(r1, -0.2), ring(r1, 0.9), M.PLAIN, HELL); band(ring(r1 * 0.97, 0.9), ring(r1 * 1.1, 3.9), M.PLAIN, [0.16, 0.25, 0.3], -0.06); band(ring(r1 * 1.16, 3.9), ring(r1 * 1.16, 4.5), M.PLAIN, HELL);
  for (const [h, q, ny, c] of [[4.5, 1.16, 1, [0.7, 0.71, 0.72]], [3.9, 1.16, -1, HELL], [0.9, 1, 1, HELL]]) { mb.mat = M.PLAIN; const R = ring(r1 * q, h); face(mb, R, R.map(p => [p[0] - x, p[2] - z]), c, 0, ny, 0); }
  const m = (dx, dz, h, d) => { const F = frame(x + dx - d, z + dz - d, x + dx + d, z + dz - d); block(mb, F, 0, d * 2, -d * 2, 0, y + 4.5, y + 4.5 + h, M.METAL, [0.8, 0.3, 0.25]); }; m(0, 0, 5.5, 0.09); m(1.2, 0.6, 3, 0.06); m(-1, 0.9, 2.2, 0.06);
}

// ---- Schriftzug oben am Haus (Hotels, Bahnhöfe, Mietwagen)
function schriftzug(c, b) {
  const y1 = b.top, h = Math.min(2.4, Math.max(0.9, (y1 - b.base) * 0.13)), T = b.fname, br = 0.8 + T.length * h * 0.56, W = waende(b).filter(F => { const p = F.at(F.l / 2, 0.8, 0); return F.l > 5 && frei(c, b, p[0], p[2], y1 - 2); }).sort((p, q) => q.l - p.l), Z = []; for (const F of W) if (Z.length < 3 && !Z.some(o => o.nx * F.nx + o.nz * F.nz > 0.8)) Z.push(F);
  const bg = (KETTE.find(k => k[0].test(T)) || [0, b.flug === 'hotel' ? '#27324a' : '#1b1c1f'])[1]; for (const F of Z) { const q = Math.min(1, F.l * 0.9 / br), p = F.at(F.l / 2, 0.14, 0); c.signs.push({ x: p[0], y: y1 - 0.5 - h * q / 2, z: p[2], nx: F.nx, nz: F.nz, t: T, bg, fg: '#ffffff', w: br * q, h: Math.max(0.6, h * q), k: 'T' }); }
}

// ---- Terminal: Vordächer über der Vorfahrt, Gehsteig vor dem Eingang, Türen, Wegweiser. Die Fahrbahnen (oft zwei Ebenen) stehen in der Karte
const NAH = 19, SCHRITT = 4;
function vorfahrt(c, b, w) {
  const { wide, hAt, signs, size } = c, mb = c.struct, tor = new Set(), name = b.fname, steig = /concourse|satellite|boarding area|\bpier\b|flugsteig/i.test(name || ''); if (!wide) return; let schilder = 14;
  // Betriebsstraßen gibt es auch auf dem Vorfeld: nur die auf der Straßenseite zählen (eine öffentliche Straße liegt näher als 45 m)
  const landseite = (x, z) => { for (const [a, q] of [[0, 0], [16, 0], [-16, 0], [0, 16], [0, -16], [30, 0], [-30, 0], [0, 30], [0, -30]]) { let r = false; wide.each(x + a, z + q, (e) => { if (e.prof.rank > 3 && !/^(service|minor|track|path|rail)/.test(e.prof.cls) && e.brunnel !== 'tunnel') r = true; }); if (r) return true; } return false; };
  for (const F of waende(b)) {
    if (F.l < 9) continue; const n = Math.max(2, Math.round(F.l / SCHRITT)), R = [];   // je Stelle der Wand die Fahrbahnen davor: { h, s: Abstand des Bordsteins, e, i, w }
    for (let k = 0; k <= n; k++) {
      const a = k * F.l / n, L = []; for (let d = 1.5; d < NAH; d += 1.5) {
        const p = F.at(a, d, 0); if (c.plots.all(p[0], p[2]).some(o => o !== b && !o.skip && o.minH < 3 && o.area > 60 && !inRing(b.outer, p[0], p[2]))) break;
        wide.each(p[0], p[2], (e, i, u, q, h) => { if (q > e.prof.width / 2 || e.brunnel === 'tunnel' || /^(track|path|rail)/.test(e.prof.cls) || (e.prof.cls === 'service' && (steig || (e.brunnel !== 'bridge' && !landseite(p[0], p[2])))) || (steig && e.prof.cls === 'minor') || h < b.base - 4 || h > b.top - 1.5) return; const tx = e.x[i + 1] - e.x[i], tz = e.z[i + 1] - e.z[i], l = Math.hypot(tx, tz) || 1; if (Math.abs(tx * F.tx + tz * F.tz) < 0.82 * l || L.some(o => Math.abs(o.h - h) < 3)) return; L.push({ h, s: Math.max(0, d + (e.prof.width / 2 - q > 1.5 ? -1.5 : q - e.prof.width / 2)), e, i }); });
      } R.push(L);
    }
    // zusammenhängende Strecken gleicher Höhe
    for (let k = 0; k <= n; k++) for (const s0 of R[k]) {
      if (s0.da) continue; const S = [[k, s0]]; s0.da = true; for (let j = k + 1; j <= n; j++) { const v = S[S.length - 1][1], f = R[j].find(o => !o.da && Math.abs(o.h - v.h) < 0.6 && Math.abs(o.s - v.s) < 3.5); if (!f) break; f.da = true; S.push([j, f]); }
      if (S.length < 4) continue; strecke(F, S, n, R);
    }
  }
  function strecke(F, S, n, R) {
    const at = (k) => k * F.l / n, hoch = S.filter(([k, v]) => R[k].some(o => o.h < v.h - 3.4) || hAt(...[0, 2].map(i => F.at(at(k), v.s + 2, 0)[i])) < v.h - 3.4).length > S.length / 2, unter = S.filter(([k, v]) => R[k].some(o => o.h > v.h + 3.4)).length > S.length / 2;
    const wort = hoch ? w[0] : unter ? w[1] : null, drueber = (k, v) => { let r = false; const p = F.at(at(k), v.s + 2, 0); wide.each(p[0], p[2], (e, i, u, q, h) => { if (h > v.h + 2.5 && q < e.prof.width / 2 + 2) r = true; }); return r; };
    for (let q = 0; q + 1 < S.length; q++) {
      const [k0, A] = S[q], [k1, B] = S[q + 1], a0 = at(k0), a1 = at(k1), m = F.at((a0 + a1) / 2, 2, 0); if (m[0] < 0 || m[2] < 0 || m[0] > size || m[2] > size) continue;
      // Gehsteig zwischen Terminal und oberer Fahrbahn
      if (hoch && Math.min(A.s, B.s) > 0.2) { const Y = 0.14, P = (a, d, y) => F.at(a, d, y); mb.mat = M.SLABS; face(mb, [P(a0, 0, A.h + Y), P(a1, 0, B.h + Y), P(a1, B.s, B.h + Y), P(a0, A.s, A.h + Y)], [[a0, 0], [a1, 0], [a1, B.s], [a0, A.s]], HELL, 0, 1, 0); mb.mat = M.CONCRETE; face(mb, [P(a0, 0, A.h - 0.7), P(a1, 0, B.h - 0.7), P(a1, B.s, B.h - 0.7), P(a0, A.s, A.h - 0.7)], [[a0, 0], [a1, 0], [a1, B.s], [a0, A.s]], BETON, 0, -1, 0); }
      // Vordach bis über die erste Fahrspur
      const y = Math.max(A.h, B.h) + 5.5; if (!drueber(k0, A) && !drueber(k1, B)) { const d = Math.max(A.s, B.s) + 3.6; block(mb, F, a0, a1, 0, d, y, y + 0.34, M.PLAIN, HELL, { under: true }); block(mb, F, a0, a1, d, d + 0.12, y - 0.35, y + 0.75, M.METAL, [0.62, 0.66, 0.7]);
        if (c.lights && q % 2 === 0) { const l = c.lights, p = [F.at(a0 + 0.8, d - 2.2, y - 0.02), F.at(a0 + 2.4, d - 2.2, y - 0.02), F.at(a0 + 2.4, d - 1.9, y - 0.02), F.at(a0 + 0.8, d - 1.9, y - 0.02)]; face(l, p, [[0, 0], [1, 0], [1, 1], [0, 1]], WARM, 0, -1, 0); }
        if (q % 3 === 1 && Math.min(A.s, B.s) > 1.3) { const s = Math.min(A.s, B.s) - 0.75, p = F.at(a0, s, 0); block(mb, F, a0 - 0.2, a0 + 0.2, s - 0.2, s + 0.2, hoch ? A.h : hAt(p[0], p[2]) - 0.3, y, M.METAL, [0.8, 0.81, 0.82]); kiste(c.coll, p[0], p[2], 0.25, A.h - 1, y); }
        if (q % 9 === 4 && schilder > 0) { schilder--; const t = [name || 'Terminal', wort].filter(Boolean).join('  ·  '), p = F.at((a0 + a1) / 2, d + 0.16, 0); signs.push({ x: p[0], y: y + 0.2, z: p[2], nx: F.nx, nz: F.nz, t, bg: '#1b1c1f', fg: '#ffcb2e', w: Math.min(10, 1 + t.length * 0.5), h: 0.95, k: 'T' }); } }
      if (q % 9 === 7 && schilder > 0 && (wort || name)) { schilder--; const p = F.at(a0, Math.max(A.s + 1.4, 1.4), 0), t = wort || name; signs.push({ x: p[0], y: A.h + 4.95, z: p[2], nx: F.tx, nz: F.tz, two: true, t, bg: '#1b1c1f', fg: '#ffcb2e', w: Math.min(3.6, 0.8 + t.length * 0.36), h: 0.72, k: 'T' }); }
      // Eingänge: verglaste Windfänge
      if (q % 4 === 1 && A.h + 3.4 < b.top && A.s > 0.6) { const a = (a0 + a1) / 2, u = (hoch ? A.h : Math.max(b.base, hAt(...[0, 2].map(i => F.at(a, 0.6, 0)[i])))) + 0.1; if (Math.abs(u - A.h) < 2) { const t = Math.min(1.6, A.s - 0.4); block(mb, F, a - 1.9, a + 1.9, 0, t, u - 0.3, u + 2.75, M.PLAIN, GLAS); block(mb, F, a - 2, a + 2, 0, t + 0.08, u + 2.75, u + 3.05, M.METAL, DUNKEL, { under: true }); for (const o of [-1.9, -0.95, 0, 0.95, 1.83]) block(mb, F, a + o - 0.03, a + o + 0.04, t, t + 0.05, u - 0.3, u + 2.75, M.METAL, DUNKEL); if (c.lights) face(c.lights, [F.at(a - 1.7, t + 0.03, u + 2.5), F.at(a + 1.7, t + 0.03, u + 2.5), F.at(a + 1.7, t + 0.03, u + 2.66), F.at(a - 1.7, t + 0.03, u + 2.66)], [[0, 0], [1, 0], [1, 1], [0, 1]], WARM, F.nx, 0, F.nz); } }
    }
    // Wegweiser über der Fahrbahn, kurz vor der Vorfahrt (in Fahrtrichtung)
    const e = S[S.length >> 1][1].e; if (!e.prof.oneway || S.length < 6 || !(wort || name)) return; const key = (hoch ? 'o' : 'u') + e.keyA; if (tor.has(key) || tor.size > 5) return; tor.add(key);
    const v = e.prof.oneway === -1 ? -1 : 1, I = S.map(s => s[1]).filter(s => s.e === e).map(s => s.i); let i = v > 0 ? Math.min(...I) : Math.max(...I) + 1, weg = 0; while (i - v >= 0 && i - v < e.x.length && weg < 28) { weg += Math.hypot(e.x[i - v] - e.x[i], e.z[i - v] - e.z[i]); i -= v; }
    const j = i + v; if (!(j >= 0 && j < e.x.length)) return; const l = Math.hypot(e.x[j] - e.x[i], e.z[j] - e.z[i]) || 1, dx = (e.x[j] - e.x[i]) / l, dz = (e.z[j] - e.z[i]) / l, x = e.x[i], z = e.z[i], y = e.h[i], hw = e.prof.width / 2 + 0.7; if (x < 0 || z < 0 || x > size || z > size) return;
    let eng = false; wide.each(x, z, (o, q, u, d, h) => { if (o !== e && h > y + 2 && d < o.prof.width / 2 + 3) eng = true; }); for (const s of [-1, 1]) wide.each(x - dz * s * hw, z + dx * s * hw, (o, q, u, d, h) => { if (o !== e && Math.abs(h - y) < 3 && d < o.prof.width / 2 + 0.3) eng = true; }); if (eng || c.plots.all(x, z).some(o => !o.skip)) return;
    const G = frame(x + dz * hw, z - dx * hw, x - dz * hw, z + dx * hw), t = [wort, name].filter(Boolean).join('  ·  '); for (const a of [0, hw * 2]) { const p = G.at(a, 0, 0); block(mb, G, a - 0.13, a + 0.13, -0.13, 0.13, Math.min(y, e.brunnel ? y : hAt(p[0], p[2])) - 0.4, y + 7.3, M.METAL, [0.62, 0.64, 0.66]); kiste(c.coll, p[0], p[2], 0.16, y - 1, y + 7.3); } block(mb, G, 0, hw * 2, -0.12, 0.12, y + 7, y + 7.3, M.METAL, [0.62, 0.64, 0.66], { under: true }); block(mb, G, 0, hw * 2, -0.08, 0.08, y + 5.9, y + 6.05, M.METAL, [0.62, 0.64, 0.66], { under: true });
    signs.push({ x: x - dx * 0.2, y: y + 6.5, z: z - dz * 0.2, nx: -dx, nz: -dz, t, bg: '#1b1c1f', fg: '#ffcb2e', w: Math.min(hw * 2 - 0.3, 1.2 + t.length * 0.55), h: 1.25, k: 'T' });
  }
}
