// Flugplan: allein aus Uhrzeit und Flughafen berechnet, deshalb sehen alle Mitspieler dieselben Flugzeuge am selben Ort.
// Gemeinsam für den Worker (Rollwege: worker/rollwege.js) und das Spiel (air.js)
import { hash32 } from '../shared/geo.js';

const UM = 40075016.68;
// wb: Bugrad → Hauptfahrwerk, nase: Hauptfahrwerk → Rumpfspitze, L: Länge, sp: Spannweite (m) · va: Anflug, vr: Abheben (m/s) · sr: Startrollstrecke, lr: Landerollstrecke (m)
// st: Steigwinkel, nk: Nickwinkel beim Abheben (Grad) · kl: kleinste Platzgröße (siehe SPANN in worker/flugfeld.js)
export const LEISTUNG = {
  a320: { wb: 12.64, nase: 17.71, L: 37.57, sp: 35.8, va: 70, vr: 75, sr: 1500, lr: 1250, st: 9, nk: 11, kl: 2 },
  b738: { wb: 15.6, nase: 19.6, L: 39.47, sp: 35.8, va: 73, vr: 78, sr: 1650, lr: 1400, st: 8.5, nk: 9, kl: 2 },
  a350: { wb: 28.6, nase: 33.5, L: 66.8, sp: 64.75, va: 72, vr: 81, sr: 2150, lr: 1500, st: 7.5, nk: 10, kl: 4 },
  b77w: { wb: 31.2, nase: 37.1, L: 73.9, sp: 64.8, va: 76, vr: 87, sr: 2450, lr: 1650, st: 6.8, nk: 8, kl: 4 },
  b748: { wb: 26.9, nase: 34.6, L: 76.3, sp: 68.4, va: 78, vr: 89, sr: 2650, lr: 1750, st: 6.3, nk: 10, kl: 5 },
  a388: { wb: 28.3, nase: 33.2, L: 72.72, sp: 79.75, va: 71, vr: 82, sr: 2500, lr: 1650, st: 6.3, nk: 10, kl: 5 },
  e190: { wb: 13.8, nase: 17.5, L: 36.24, sp: 28.72, va: 66, vr: 71, sr: 1350, lr: 1150, st: 9, nk: 10, kl: 2 },
  atr: { wb: 11, nase: 14.1, L: 27.17, sp: 27.05, va: 56, vr: 57, sr: 950, lr: 850, st: 7, nk: 7, kl: 2 },
  gjet: { wb: 13.2, nase: 17.3, L: 30.3, sp: 28.65, va: 62, vr: 68, sr: 1150, lr: 950, st: 13, nk: 13, kl: 2 },
  beluga: { wb: 23.4, nase: 29.6, L: 63.1, sp: 60.3, va: 69, vr: 76, sr: 1950, lr: 1400, st: 6.5, nk: 8, kl: 4 },
  c172: { wb: 1.65, nase: 3.05, L: 8.28, sp: 11, va: 31, vr: 28, sr: 320, lr: 260, st: 5.5, nk: 7, kl: 0 },
};
// Flugplätze der Airbus-Werke: dort fliegt der BelugaXL
const WERKE = [[53.5353, 9.8356], [43.6293, 1.3638], [53.178, -2.978], [53.0475, 8.7867], [40.294, -3.7238], [47.3106, -2.1567], [37.418, -5.8931]];

export const breiteVon = (F) => Math.atan(Math.sinh(Math.PI * (1 - 2 * F.y / UM))) * 180 / Math.PI, laengeVon = (F) => F.x / UM * 360 - 180;
export const bahnLaenge = (F, b) => Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]) * F.s;
const wahl = (L, h) => { let g = 0; for (const q of L) g += q[1]; h *= g; for (const q of L) if ((h -= q[1]) < 0) return q[0]; return L[L.length - 1][0]; };

// Verkehr eines Flughafens: { takt, phase, M, an: { i, d }, ab: { i, d }, um: [{ typ }], art: 'linie' | 'runde' } oder null.
// Alle takt Sekunden landet ein Flugzeug (Umlauf m = n mod M) und eine halbe Taktzeit später startet eines. d: 0 Bahn von a nach b, 1 umgekehrt
export function flugplan(F) {
  if (F.plan !== undefined) return F.plan; F.plan = null; if (F.mil) return null; const la = breiteVon(F), lo = laengeVon(F), h = (n, m = 0) => hash32(F.id * 7 + 3, n, m);
  const B = F.b.map((b, i) => ({ b, i, L: bahnLaenge(F, b) - Math.max(b.da, b.db), r: Math.atan2(b.b[1] - b.a[1], b.b[0] - b.a[0]) })), hart = B.filter(q => q.b.o < 2 && q.b.w >= (F.k > 1 ? 28 : 12)).sort((p, q) => q.L - p.L);
  const wind = (Math.abs(la) > 28 ? 250 : 80) * Math.PI / 180, wx = Math.sin(wind), wy = -Math.cos(wind), dir = (q) => (Math.cos(q.r) * wx + Math.sin(q.r) * wy) > 0 ? 0 : 1;   // Start und Landung gegen den Wind
  if (F.k < 2 || !hart.length || hart[0].L < 1300) {   // Kleinflugplatz: Platzrunden
    const q = (hart[0] || B.slice().sort((p, r) => r.L - p.L)[0]); if (!q || q.L < 420 || h(1) > (F.k ? 0.75 : 0.16)) return null; return F.plan = { art: 'runde', an: { i: q.i, d: dir(q) }, phase: h(2) * 240, n: F.k && h(3) < 0.4 ? 2 : 1 };
  }
  const ab = hart[0], an = (F.k > 2 && hart.find(q => { if (q === ab || q.L < Math.max(1900, ab.L * 0.55)) return false; let d = Math.abs(q.r - ab.r) % Math.PI; d = Math.min(d, Math.PI - d); if (d > 0.09) return false; const l = Math.hypot(ab.b.b[0] - ab.b.a[0], ab.b.b[1] - ab.b.a[1]), v = Math.abs((q.b.a[0] - ab.b.a[0]) * -(ab.b.b[1] - ab.b.a[1]) + (q.b.a[1] - ab.b.a[1]) * (ab.b.b[0] - ab.b.a[0])) / l * F.s; return v > 280 && v < 5000; })) || ab, D = dir(ab), d2 = an === ab ? D : (Math.cos(an.r) * Math.cos(ab.r) + Math.sin(an.r) * Math.sin(ab.r)) > 0 ? D : 1 - D;
  const ns = F.st.length, takt = F.k > 2 ? (ns > 130 ? 110 : ns > 60 ? 140 : 180) : ns > 14 ? 280 : 400, M = Math.max(3, Math.min(18, Math.round(2100 / takt), Math.max(3, Math.floor(ns * 0.6)))), z = [0, 0, 0, 0, 0, 0]; for (const q of F.st) z[Math.min(5, q.k)]++; const Lk = Math.min(ab.L, an.L), werk = WERKE.some(w => Math.hypot(w[0] - la, (w[1] - lo) * Math.cos(la * Math.PI / 180)) < 0.05);
  const amerika = lo < -30, gross = Lk > 2300 ? (z[4] + z[5]) / Math.max(1, ns) : 0, riese = Lk > 2700 ? z[5] / Math.max(1, ns) : 0, um = [], T = [['a320', Lk > 1650 ? amerika ? 3 : 4.5 : 0], ['b738', Lk > 1850 ? amerika ? 4.5 : 3 : 0], ['e190', Lk > 1400 ? 1.6 : 0], ['atr', 1.1], ['gjet', F.k > 2 ? 0.35 : 0.9], ['a350', Math.min(3.4, gross * 9)], ['b77w', Lk > 2700 ? Math.min(2.2, gross * 6) : 0], ['a388', Math.min(0.9, riese * 9)], ['b748', Lk > 2900 ? Math.min(0.6, riese * 6) : 0]];
  for (let m = 0; m < M; m++) um.push({ typ: werk && m === Math.floor(M / 2) ? 'beluga' : wahl(T, h(m, 5)), m });
  return F.plan = { art: 'linie', takt, phase: h(4) * takt, M, an: { i: an.i, d: d2 }, ab: { i: ab.i, d: D }, um };
}

// Bahn als Strahl in Metern um die Flughafenmitte: Anfang der Landestrecke, Richtung, Länge ab der Schwelle, L0: Strecke vor der Schwelle (nur zum Starten)
export function strahl(F, w, s) { const b = F.b[w.i], q = (p) => [(p[0] - F.x) * s, (p[1] - F.y) * s], a = q(w.d ? b.b : b.a), e = q(w.d ? b.a : b.b), l = Math.hypot(e[0] - a[0], e[1] - a[1]), ux = (e[0] - a[0]) / l, uz = (e[1] - a[1]) / l, v = w.d ? b.db : b.da; return { x: a[0], z: a[1], ux, uz, L: l, v, w: b.w, b }; }
export const AUFSETZEN = 320;   // so weit hinter der Schwelle setzt das Hauptfahrwerk auf
