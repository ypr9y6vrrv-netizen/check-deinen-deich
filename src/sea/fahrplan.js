// Fahrpläne der Schiffe: Welches Schiff fährt auf welchem Weg, und wo ist es gerade? Alles folgt allein aus der Uhrzeit (online sehen alle
// dasselbe): Auf Seewegen und Flüssen pendeln Schiffe in festem Abstand, Fähren fahren von Anleger zu Anleger, warten und wenden.
import { TILE_M, hash32 } from '../shared/geo.js';
import { MUSTER } from './werft.js';

const UM = TILE_M * 16384, wahl = (L, h) => { let g = 0; for (const q of L) g += q[1]; h *= g; for (const q of L) if ((h -= q[1]) < 0) return q[0]; return L[L.length - 1][0]; };
export const FAEHRE = ['b18', 'a42', 'h30', 'kat56', 'a45', 'a84', 'd142', 'r224'], DOPPEL = new Set(['a45', 'a84', 'd142']);
// Seeschiffe je Größe des Fahrwassers (bis 90, 190, 300, 366, 400 m) und Kreuzfahrer; Binnenschiffe je Wasserstraßenklasse (I … VII, 8: Schubverbände)
const SEE = [[], [['k88', 1]], [['c134', 3], ['c170', 3], ['m190', 2], ['t183', 2], ['k88', 3]], [['c134', 2], ['c170', 3], ['c294', 3], ['m190', 2], ['t183', 2], ['m229', 2], ['k88', 1]], [['c366', 4], ['c294', 4], ['c170', 2], ['c134', 2], ['m229', 2], ['t183', 2], ['k88', 1]], [['c400', 4], ['c366', 4], ['c294', 3], ['c170', 2], ['c134', 2], ['m229', 2], ['t183', 2], ['m190', 1], ['k88', 1]]];
const KREUZ = [['k337', 3], ['k315', 3], ['k200', 2], ['l345', 0.7]], ANTEIL = [0, 0.07, 0.2, 0.5];
const BINNEN = [[], [['g39', 1]], [['g39', 2], ['g67', 1]], [['g67', 3], ['g39', 1]], [['g85', 3], ['gt85', 1.3], ['g67', 1.4]], [['g110', 3], ['gt110', 1.4], ['gc110', 1], ['g85', 2], ['gt85', 0.8], ['f135', 0.7]], [['g110', 3], ['gt110', 1.5], ['gc110', 1.3], ['g85', 1.6], ['v186', 0.5], ['g135', 0.8], ['f135', 0.9]], [['g110', 3], ['gt110', 1.6], ['gc110', 1.4], ['g135', 1.5], ['g85', 1.2], ['gt85', 0.7], ['v186', 0.8], ['f135', 1.2]], [['v186', 1]]];
export function seeschiff(c, kf, h1, h2) { return h1 < ANTEIL[kf] ? wahl(c > 2 || kf > 1 ? KREUZ : [['k200', 1]], h2) : wahl(SEE[Math.min(5, Math.max(1, c))], h2); }
export const binnenschiff = (c, h) => wahl(BINNEN[Math.min(8, Math.max(1, c))], h);
export const kreuzfahrer = (h, L) => { const K = KREUZ.filter(q => MUSTER[q[0]].L < L); return K.length ? wahl(K, h) : null; };
// Containerschiff für einen Kai der Größe c mit L Metern Platz
export const boxschiff = (c, h, L) => { const K = [['c400', c > 4 ? 4 : 0], ['c366', c > 3 ? 4 : 0], ['c294', c > 2 ? 3 : 0], ['c170', 2], ['c134', 2]].filter(q => q[1] && MUSTER[q[0]].L < L); return K.length ? wahl(K, h) : null; };
export const frachter = (c, h, L) => { const K = [['m229', c > 2 ? 2 : 0], ['m190', c > 1 ? 2 : 0], ['t183', 0], ['c170', c > 1 ? 1.5 : 0], ['c134', c > 1 ? 2 : 0], ['k88', 3]].filter(q => q[1] && MUSTER[q[0]].L < L); return K.length ? wahl(K, h) : null; };
export const lastkahn = (c, h, L) => { const K = BINNEN[Math.min(7, Math.max(1, c))].filter(q => q[0] !== 'v186' && MUSTER[q[0]].L < L); return K.length ? wahl(K, h) : null; };

// Fahrt aus dem Stand über R Meter mit Beschleunigung a bis Tempo v und Bremsen: Dauer, und Strecke nach t Sekunden → o.d, o.v
const dauer = (R, v, a) => R > v * v / a ? R / v + v / a : 2 * Math.sqrt(R / a);
function strecke(R, v, a, t, o) { if (R <= 0) { o.d = 0; o.v = 0; return true; } const T = dauer(R, v, a), m = Math.min(v, Math.sqrt(R * a)), ta = m / a; if (t <= 0) { o.d = 0; o.v = 0; } else if (t < ta) { o.v = a * t; o.d = a * t * t / 2; } else if (t < T - ta) { o.v = m; o.d = m * ta / 2 + m * (t - ta); } else if (t < T) { const r = T - t; o.v = a * r; o.d = R - a * r * r / 2; } else { o.d = R; o.v = 0; return true; } return false; }

//                 Beschleunigung, Halt unterwegs, Halt am Ende (s), Takt (min), höchstens Schiffe
const BETRIEB = { b18: [0.2, 70, 150, 20, 3], a42: [0.12, 150, 420, 45, 4], h30: [0.18, 45, 200, 15, 6], v24: [0.25, 40, 170, 12, 6], kat56: [0.2, 240, 700, 60, 4], a45: [0.12, 60, 170, 12, 2], a84: [0.07, 240, 540, 22, 5], d142: [0.05, 400, 900, 35, 5], r224: [0.03, 1200, 3000, 260, 4] };
// Lagunen und Kanalstädte, in denen schmale Boote statt der breiten Hafenfähren fahren: Venedig, Bangkok, Kopenhagen (Kasten: lon0, lat0, lon1, lat1)
const KANALE = [[12.1, 45.15, 12.75, 45.65], [100.35, 13.5, 100.75, 14.15], [12.52, 55.63, 12.65, 55.73]];
const imKanal = (p) => { const lo = p[0] / UM * 360 - 180, la = Math.atan(Math.sinh(Math.PI * (1 - 2 * p[1] / UM))) * 180 / Math.PI; return KANALE.some(b => lo > b[0] && lo < b[2] && la > b[1] && la < b[3]); };
const WZEIT = (typ, L) => typ === 'r224' ? 300 : 14 + L * 0.9;   // Dauer einer Drehung am Anleger

// Fahrplan eines Weges aus seewege.js: { L: Länge in echten Metern, cum: Meter je Punkt, T: Umlauf, n: Schiffe, lage(k, t, o, x0, x1, D) }
export function fahrplan(w) {
  const p = w.p, m = p.length / 2, cum = new Float64Array(m); for (let i = 1; i < m; i++) cum[i] = cum[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]) / Math.cosh(Math.PI * (1 - (p[i * 2 + 1] + p[i * 2 - 1]) / UM));
  const L = cum[m - 1], h = (a, b) => hash32(w.id * 7 + a, b, 911), F = { w, L, cum, n: 0, T: 1 }, z = { d: 0, v: 0 }; F.ph = h(1, 0); F.lo = p[0] / UM * 360 - 180;
  if (w.art < 2) {
    const v = w.v, a = w.art ? 0.035 : 0.02, W = w.art ? 260 : 480, tl = dauer(L, v, a); F.v = v; F.a = a; F.T = (w.ein ? 1 : 2) * (tl + W); F.n = Math.max(1, Math.round((w.ein ? 1 : 2) * L / (w.ab * 1000)));
    F.typ = (k) => w.art ? binnenschiff(w.c, h(3, k)) : seeschiff(w.c, w.kf, h(3, k), h(4, k));
    F.lage = (k, t, o) => { let q = ((t / F.T + F.ph + (k + 0.5 * h(5, k)) / F.n) % 1 + 1) % 1 * F.T; const Ls = MUSTER[o.typ].L, s0 = Ls / 2 + 4, R = L - 2 * s0; if (R < 40) return false; o.dir = q < tl + W || w.ein ? 1 : -1; if (o.dir < 0) q -= tl + W; const da = strecke(R, v, a, q, z); o.s = o.dir > 0 ? s0 + z.d : L - s0 - z.d; o.v = z.v; o.um = false; if (da) { const t0 = dauer(R, v, a); o.ph = w.ein ? 4 : 3; o.p = (q - t0) / (tl + W - t0); } else { o.ph = 0; o.p = w.ein && q < 20 ? q / 20 : 1; } return true; };
    return F;
  }
  // Fähre: Teilstrecken zwischen den Halten; am Ende anlegen, warten, zurücksetzen und drehen (Doppelendfähren fahren einfach zurück)
  const typ = FAEHRE[w.c] === 'h30' && imKanal(p) ? 'v24' : FAEHRE[w.c], Ls = MUSTER[typ].L, [a, hz, he, takt, nmax] = BETRIEB[typ], v = w.v, S = [0]; for (const i of w.halt) if (cum[i] - S[S.length - 1] > Ls * 1.5 && L - cum[i] > Ls * 1.5) S.push(cum[i]); S.push(L); const dop = DOPPEL.has(typ), E = [], vb = typ === 'r224' ? 1.8 : 1.1, D0 = dop ? 0 : Ls * 1.1, ende = he + (dop ? 0 : D0 * 2.2 / vb + WZEIT(typ, Ls)); let T = 0;
  const legen = (i, j) => { E.push({ i, j, t0: T, t1: T += dauer(Math.abs(S[j] - S[i]), v, a) }); }; if (w.zu) for (let i = 0; i + 1 < S.length; i++) { legen(i, i + 1); T += i + 2 < S.length ? hz : he; } else { for (let i = 0; i + 1 < S.length; i++) { legen(i, i + 1); T += i + 2 < S.length ? hz : ende; } for (let i = S.length - 1; i > 0; i--) { legen(i, i - 1); T += i > 1 ? hz : ende; } }
  F.v = v; F.a = a; F.T = T; F.S = S; F.n = L > 300 ? Math.max(1, Math.min(nmax, Math.floor(T / ende / 1.15), Math.round(T / (takt * 60)))) : 1; F.typ = () => typ; F.faehre = typ;
  // x0, x1: Abstand der Bugspitze vom Wegende am Anfang und Ende; D0, D1: so weit zurück liegt die Wendestelle
  F.lage = (k, t, o, x0 = 2, x1 = 2, d0 = D0, d1 = D0) => {
    const q = ((t / T + F.ph + k / F.n) % 1 + 1) % 1 * T; let e = E.length - 1; while (e > 0 && E[e].t0 > q) e--; const { i, j, t0 } = E[e], vor = j > i, N = S.length - 1, sp = (n) => w.zu ? S[n] : n === 0 ? Ls / 2 + x0 : n === N ? L - Ls / 2 - x1 : S[n];
    o.dir = vor ? 1 : -1; o.um = dop && !vor; let A = sp(i), B = sp(j); if (!w.zu && !dop) { if (i === 0) A += d0; else if (i === N) A -= d1; } const da = strecke(Math.max(0, (B - A) * o.dir), v, a, q - t0, z); o.s = A + z.d * o.dir; o.v = z.v; o.ph = 0; o.p = 1; if (!da) return true; o.s = B; o.v = 0; o.ph = 1;
    if (w.zu || dop || (j !== 0 && j !== N)) { o.halt = j; return true; }   // Halt am Anleger
    // Ende der Linie: liegen, D Meter zurücksetzen, auf der Stelle drehen
    const D = j ? d1 : d0, tw = WZEIT(typ, Ls), tb = D / vb + 4, bis = e + 1 < E.length ? E[e + 1].t0 : T, r = bis - q; o.halt = j; if (r < tw) { o.ph = 3; o.p = 1 - r / tw; o.s = B - o.dir * D; } else if (r < tw + tb) { strecke(D, vb, 0.25, tw + tb - r, z); o.ph = 2; o.s = B - o.dir * z.d; o.v = -z.v; } return true;
  };
  return F;
}

// ---- Anstriche --------------------------------------------------------------------------------------------------------------------------
// Reedereien (erfunden): Name in air/lack.js, Rumpf, Zweitfarbe (Schornstein, eigene Container), Aufbauten
const BOX = [[16, '#4f9fc4', '#c3c9cc', '#eef0ee'], [17, '#16294c', '#d9561f', '#f1f1ec'], [18, '#1d1e21', '#c79a35', '#e9e7df'], [19, '#8b1a20', '#8b1a20', '#f0efe9'], [20, '#153a72', '#1f5ba8', '#f1f2f0'], [21, '#a81b5c', '#c2246e', '#f2f0f0'], [22, '#1d6a45', '#1d7a4c', '#eef0ec'], [23, '#2a2d32', '#1b7f86', '#eceeed']];
const KRZ = [[28, 1, '#e3a51c', '#d23a2c', '#f7f7f5'], [29, 4, '#1b3c86', '#1b3c86', '#f4f6fa'], [30, 3, '#24428f', '#24428f', '#fafafa'], [31, 3, '#0f2b55', '#eeb111', '#f8f8f4']];
const RUMPF = ['#1a1d22', '#17325a', '#1d4a35', '#6d1b1d', '#22384a', '#3a3f45', '#0f4657', '#25365f'], HAUS = ['#f1f1ec', '#ece7d8', '#f4f5f6', '#e6ecef'];
export function anstrich(typ, h1, h2, farbe) {
  const M = MUSTER[typ], g = M.gruppe, H = (L, h) => L[Math.floor(h * L.length * 0.9999)], r = (a, b) => a + (b - a) * h2, F = (a, b, c, p) => ({ a: farbe(a), b: farbe(b), c: farbe(c), p });
  if (g === 'container') { const [n, a, b, c] = H(BOX, h1); return F(a, b, c, [0, M.L > 250 ? r(0.6, 3.4) : r(0.4, 1.6), h2, n]); }
  if (g === 'massengut' || g === 'tanker') { const [n, , b] = H(BOX, h1), a = H(['#1b1d20', '#7c241f', '#1b355c', '#274b3a', '#3b4046', '#234a63'], h2); return F(a, b, H(HAUS, (h1 * 7) % 1), [0, typ === 'k88' ? r(0.3, 1) : r(0.8, 4.2), h2, n]); }
  if (typ === 'l345') return F('#141b26', '#c4381f', '#f8f8f6', [0, 1.1, 0, 30]); if (g === 'kreuzfahrt') { const [n, s, a, b, c] = H(KRZ, h1); return F(a, b, c, [s, 0.9, 0, n]); }
  if (typ === 'r224') { const [n, s, a, b] = H([[24, 3, '#17408f', '#f2b51c'], [25, 2, '#122c55', '#c8261f'], [26, 4, '#0f3f6d', '#1a8bb5'], [24, 0, '#a3171f', '#f4f4f2']], h1); return F(a, b, '#f7f8f8', [s, 0.9, 0, n]); }
  if (g === 'binnen') return F(H(RUMPF, h1), H(['#c9a227', '#b3261e', '#2a5ca8', '#dfe3e6'], h2), H(HAUS, (h1 * 5 + h2) % 1), [h2 > 0.6 ? 2 : 0, typ === 'v186' ? 0.2 : r(0.1, 0.5), h2, 16 + Math.floor(h2 * 7.99)]);
  if (typ === 'f135') { const [n, a, b] = H([[28, '#1c3557', '#c99b3b'], [31, '#5a1620', '#c9a86a'], [30, '#24428f', '#dfe3e8'], [29, '#174a4d', '#d9b45a']], h1); return F(a, b, '#f8f8f5', [h2 > 0.5 ? 3 : 0, 0.15, 0, n]); }
  if (typ === 'h30') { const [a, b] = H([['#0e5a46', '#e98a15'], ['#0e5a46', '#e98a15'], ['#17408f', '#f2b51c'], ['#a3171f', '#f4f4f2']], h1); return F(a, b, '#f5f6f4', [2, 0.1, 0, 27]); }
  if (typ === 'v24') { const lo = h1 * 3 % 1; return F(...(lo < 0.7 ? ['#1b1e22', '#1f6e78', '#f1ede0'] : ['#23303f', '#d9861c', '#f6f4ea']), [0, 0.1, 0, 27]); }
  if (typ === 's30') return F(H(['#12315e', '#1c1f23', '#7a1d1d'], h1), H(['#e98a15', '#f2b51c', '#c8261f'], h2), '#f4f1e6', [0, 0.35, 0, 23]);
  const [n, a, b] = H([[25, '#14365f', '#f08a12'], [26, '#0f4d6b', '#f2f4f5'], [27, '#1d5a3a', '#f2b51c'], [24, '#8f1f22', '#f4f4f2']], h1); return F(a, b, '#f6f7f6', [typ === 'kat56' ? 3 : h2 > 0.5 ? 2 : 0, 0.12, 0, n]);
}
