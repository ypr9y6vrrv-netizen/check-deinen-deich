// Zulässige Höchstgeschwindigkeit je Fahrbahn. Die Kartenkacheln enthalten keine Tempolimits; sie folgen deshalb den
// allgemeinen Regeln (innerorts 50, außerorts 100, Autobahn frei, Wohngebiet Zone 30) aus Straßenart und Bebauung.
// 0 = keine Begrenzung.

//              Autobahn, in der Stadt, Kraftfahrstraße, Landstraße, Ortsrand, innerorts, Wohngebiet
const TABLE = {
  de: [0, 120, 120, 100, 70, 50, 30],
  eu: [130, 100, 110, 90, 70, 50, 30],
  uk: [113, 97, 113, 97, 64, 48, 32],        // 70, 60, 70, 60, 40, 30, 20 mph
  us: [113, 89, 105, 89, 72, 56, 40],        // 70, 55, 65, 55, 45, 35, 25 mph
  xx: [120, 100, 100, 90, 60, 50, 40],
};
export const TOWN = 0.34, RIM = 0.16;        // Bebauungsdichte: ab hier innerorts bzw. Ortsrand
export const landOf = (R) => R.de ? 'de' : R.na ? 'us' : R.uk ? 'uk' : R.eu ? 'eu' : 'xx';
// Aufschrift des Tempo-Schilds (Großbritannien und Nordamerika: Meilen)
export const signText = (kmh, land) => String(land === 'uk' || land === 'us' ? Math.round(kmh / 1.609344 / 5) * 5 : kmh);

// p: Fahrbahnprofil (roadclasses.js) oder Kante mit denselben Feldern
export function limitFor(p, urb, land) {
  const [mw, mwCity, trunk, rural, rim, town, zone] = TABLE[land] || TABLE.xx, c = p.cls;
  if (c === 'raceway') return 0;
  if (p.ramp) return p.rank >= 9 ? 80 : p.rank === 8 ? Math.min(rim, 60) : urb >= TOWN ? town : rim;
  if (c === 'motorway') return urb >= 0.3 ? Math.min(mwCity, 100) : urb >= 0.12 ? mwCity : mw;
  if (c === 'trunk') { const v = p.oneway ? trunk : rural; return urb >= 0.55 ? Math.max(town, 50) : urb >= 0.3 ? (p.oneway ? Math.max(rim, 80) : rim) : v; }
  if (p.rank <= 3) return urb >= TOWN ? zone : town;          // Zufahrten, Feldwege, Bustrassen
  if (c === 'minor') return urb >= 0.28 ? zone : urb >= 0.1 ? town : rural;
  return urb >= TOWN ? town : urb >= RIM ? rim : rural;
}

// Limit aller Kanten einer Kachel (e.lim). Kurze Stücke, die aus der Reihe fallen, übernehmen das Tempo der Straße davor und dahinter
export function planLimits(edges, land) {
  const at = new Map(), put = (k, e, s) => { let a = at.get(k); if (!a) at.set(k, a = []); a.push([e, s]); };
  for (const e of edges) { e.lim = limitFor(e.prof, e.urb || 0, land); put(e.keyA, e, true); put(e.keyB, e, false); }
  const dir = (e, s) => { const n = e.x.length, i = s ? 0 : n - 1, j = s ? Math.min(n - 1, 1) : Math.max(0, n - 2), dx = e.x[j] - e.x[i], dz = e.z[j] - e.z[i], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  // geradeaus weiterführende Straße am Anfang (s) oder Ende einer Kante
  const next = (e, s) => { const d = dir(e, s); let b = null, bc = -0.8; for (const [o, t] of at.get(s ? e.keyA : e.keyB) || []) { if (o === e || o.prof.rank < 5 || o.prof.ramp !== e.prof.ramp || Math.abs(o.prof.rank - e.prof.rank) > 1) continue; const f = dir(o, t), c = d[0] * f[0] + d[1] * f[1]; if (c < bc) { bc = c; b = o; } } return b; };
  const L = edges.filter(e => e.prof.rank >= 5 && e.prof.cls !== 'raceway').map(e => ({ e, a: next(e, true), b: next(e, false) }));
  for (let pass = 0; pass < 3; pass++) for (const { e, a, b } of L) if (e.len < 220 && a && b && a !== e && b !== e && a.lim === b.lim && e.lim !== a.lim && (a.len + b.len > e.len)) e.lim = a.lim;
  for (const q of L) { q.e.limA = q.a; q.e.limB = q.b; }
}
