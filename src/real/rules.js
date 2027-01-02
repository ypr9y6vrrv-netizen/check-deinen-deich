// Realistischer Modus: Regeln ohne Darstellung – Tankgrößen, Verbrauch, Kraftstoffpreise, Bußgelder.
import { prices } from '../world/signs.js';

export const PER_KM = 5;            // Verdienst je gefahrenem Kilometer (€)
export const START_MONEY = 50;      // Startguthaben (€)
export const START_FUEL = 0.25;      // Füllung eines Autos, das man zum ersten Mal fährt

// Tankinhalt in Litern (Elektroauto: kWh). Gerundete Näherungen, bei neuen Modellen geschätzt
const TANK = {
  'chiron-ss': 100, 'jesko-absolut': 72, nevera: 120, tourbillon: 65, 'venom-f5': 80, tuatara: 72, valkyrie: 60, 'amg-one': 55, p1: 72,
  laferrari: 86, '918': 70, 'huayra-bc': 85, revuelto: 60, 'veyron-ss': 100, rb22: 90, actros: 800, fh16: 900, 'scania-770s': 850, roadtrain: 1500,
};
// Antrieb: Einheit, Sorte an der Säule, Tankgeschwindigkeit (je s), Menge der Pannenhilfe
const KIND = {
  petrol: { unit: 'l', name: 'Super', rate: 4, aid: 10, energy: 8.9 },
  diesel: { unit: 'l', name: 'Diesel', rate: 14, aid: 60, energy: 9.9 },
  ev: { unit: 'kWh', name: 'Strom', rate: 7, aid: 12, energy: 1 },
};
export function tankOf(spec) {
  const k = spec.engine.kind === 'ev' ? 'ev' : spec.engine.kind === 'diesel' || spec.truck ? 'diesel' : 'petrol';
  return { kind: k, cap: TANK[spec.id] || (k === 'diesel' ? 600 : k === 'ev' ? 90 : 70), ...KIND[k] };
}

// Verbrauch in Einheiten je Sekunde aus Drehmoment (Nm), Drehzahl, Gas und Bremse. Elektroautos gewinnen Energie zurück (negativ)
export function burn(spec, T, { rpm, torque, throttle, brake, speed, mass }) {
  const w = Math.max(rpm, spec.engine.idle || 0) * Math.PI / 30, P = torque * w / 1000, e = spec.engine;   // kW an der Kurbelwelle
  if (T.kind === 'ev') {
    const back = brake > 0.05 ? Math.min(250, brake * 5 * mass * speed / 1000) * 0.6 : P < 0 ? -P * 0.7 : 0;
    return ((P > 0 ? P / 0.9 : 0) + 1.2 - back) / 3600;
  }
  if (throttle < 0.03 && rpm > (e.idle || 800) * 1.35 && speed > 4) return 0;   // Schubabschaltung
  const load = Math.max(0, Math.min(1, P / e.powerKW)), eta = spec.formula ? 0.5 : T.kind === 'diesel' ? 0.43 : 0.37 - 0.1 * load;
  const drag = (e.displacement || 4000) / 1000 * (T.kind === 'diesel' ? 0.22 : 0.45) * Math.max(rpm, e.idle || 800) / 1000;   // Reibung und Leerlauf (l/h)
  return (Math.max(0, P) * (e.kind === 'hybrid' ? 0.85 : 1) / eta / T.energy + drag) / 3600;
}
// Üblicher Verbrauch je 100 km (Startwert der Reichweite, danach zählt der eigene Fahrstil)
export function typical(spec, T) { return T.kind === 'ev' ? 32 : T.kind === 'diesel' ? (spec.id === 'roadtrain' ? 60 : 32) : spec.formula ? 34 : 14 + spec.engine.powerKW / 160; }

// Preis je Einheit in Euro an einer Tankstelle (derselbe wie auf ihrer Preistafel) und Name der Sorte
export function pumpPrice(T, seed, land) {
  if (T.kind === 'ev') return { name: 'Strom (Schnelllader)', eur: 0.59 + (Math.abs(seed) % 9) / 100 };
  const L = prices(seed, land), want = T.kind === 'diesel' ? /Diesel|B7/ : /Super E5|^E5$|Premium|^Super$|High-Octane/, q = L.find(p => want.test(p[0])) || L[0];
  let v = parseFloat(String(q[1]).replace(',', '.')) + (q[2] === '9' ? 0.009 : q[2] === '.9' ? 0.9 : 0);
  if (land === 'us') v = v / 3.785 * 0.92; else if (land === 'uk') v = v / 100 * 1.17; else if (land === 'jp') v = v / 160;   // Gallone, Pence und Yen in Euro je Liter
  return { name: q[0], eur: v };
}

// ---------------------------------------------------------------- Bußgeld (Bußgeldkatalog, Pkw): [bis km/h zu schnell, €, Punkte, Monate Fahrverbot]
const TOWN = [[10, 30, 0, 0], [15, 50, 0, 0], [20, 70, 0, 0], [25, 115, 1, 0], [30, 180, 1, 0], [40, 260, 2, 1], [50, 400, 2, 1], [60, 560, 2, 2], [70, 700, 2, 3], [1e9, 800, 2, 3]];
const LAND = [[10, 20, 0, 0], [15, 40, 0, 0], [20, 60, 0, 0], [25, 100, 1, 0], [30, 150, 1, 0], [40, 200, 1, 0], [50, 320, 2, 1], [60, 480, 2, 1], [70, 600, 2, 2], [1e9, 700, 2, 3]];
export const tolerance = (kmh) => kmh > 100 ? Math.ceil(kmh * 0.03) : 3;   // Messtoleranz: 3 km/h, über 100 km/h 3 %
export function speeding(kmh, limit, town) {
  const over = Math.floor(kmh - tolerance(kmh)) - limit; if (!limit || over < 1) return null;
  const [, eur, p, ban] = (town ? TOWN : LAND).find(q => over <= q[0]); return { art: 'tempo', over, kmh: Math.round(kmh), limit, town, eur, p, ban, text: `${over} km/h zu schnell (${Math.round(kmh)} statt ${limit}, ${town ? 'innerorts' : 'außerorts'})` };
}
// Übrige Verstöße (Unfall- und Polizeiflucht sind im echten Leben Straftaten; hier feste Spielbeträge): Bezeichnung, €, Punkte, Monate Fahrverbot; h: Aufmerksamkeit der Polizei (100 = Verfolgung)
export const OFFENCE = {
  rot: { text: 'Rote Ampel überfahren', eur: 90, p: 1, ban: 0, h: 45 },
  rot1: { text: 'Rote Ampel überfahren (länger als 1 s rot)', eur: 200, p: 2, ban: 1, h: 60 },
  falsch: { text: 'Einbahnstraße in falscher Richtung', eur: 50, p: 0, ban: 0, h: 30 },
  geister: { text: 'Geisterfahrt auf der Autobahn', eur: 200, p: 2, ban: 1, h: 100 },
  seite: { text: 'Auf der Gegenfahrbahn gefahren', eur: 80, p: 1, ban: 0, h: 25 },
  gehweg: { text: 'Auf dem Gehweg gefahren', eur: 55, p: 0, ban: 0, h: 25 },
  unfall: { text: 'Unfall verursacht', eur: 145, p: 1, ban: 0, h: 45 },
  parkend: { text: 'Geparktes Auto beschädigt', eur: 145, p: 1, ban: 0, h: 25 },
  flucht: { text: 'Unerlaubtes Entfernen vom Unfallort', eur: 300, p: 2, ban: 0, h: 60 },
  schranke: { text: 'Geschlossene Schranke umfahren', eur: 700, p: 2, ban: 3, h: 100 },
  licht: { text: 'Nachts ohne Licht gefahren', eur: 20, p: 0, ban: 0, h: 12 },
  halt: { text: 'Haltgebot der Polizei missachtet', eur: 70, p: 1, ban: 0, h: 0 },
  rennen: { text: 'Flucht vor der Polizei', eur: 300, p: 2, ban: 0, h: 0 },
};
export const LICENCE = 300;         // Kosten für MPU und neuen Führerschein bei 8 Punkten (€)
export const TOW = 60;              // Pannenhilfe (€, dazu der Kraftstoff)
export const CLEAN_KM = 40;         // so viele Kilometer ohne Verstoß bauen einen Punkt ab

// Rechnung für eine Reihe von Verstößen: Tempo nur einmal (der schwerste), andere Arten je Mal. Ein Fahrverbot wird nur genannt, nicht vollstreckt
export function bill(list) {
  const out = []; let fast = null; for (const q of list) if (q.art === 'tempo') { if (!fast || q.eur > fast.eur || (q.eur === fast.eur && q.over > fast.over)) fast = q; } else { const o = out.find(x => x.art === q.art); if (o) { o.n++; o.eur += q.eur; o.p += q.p; } else out.push({ ...q, n: 1 }); }
  if (fast) out.unshift({ ...fast, n: 1 });
  return { list: out, eur: out.reduce((a, q) => a + q.eur, 0), p: out.reduce((a, q) => a + q.p, 0), ban: out.reduce((a, q) => Math.max(a, q.ban), 0) };
}
export const euro = (v, cents = true) => v.toLocaleString('de-DE', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 }) + ' €';
