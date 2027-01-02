// Fahrzeugmischung des Verkehrs nach Region: Pkw-Bauarten, Lkw, Farben, Linien- und Reisebusse
import { cityAt, CITIES, DEFAULT_PAL } from '../transit/fleet.js';
import { landAt } from '../transit/service.js';

// 'us' Nordamerika, 'jp' Japan, 'uk' Britische Inseln, 'eu' alles Übrige
export function regionAt(lat, lon) {
  if (lat > 24 && lat < 50 && lon > -126 && lon < -66) return 'us';
  if (lat >= 45 && lat < 70 && lon > -141 && lon < -52) return 'us';
  if (lat > 24 && lat < 46 && lon > 129 && lon < 147) return 'jp';
  if (lat > 49.8 && lat < 61 && lon > -11 && lon < 1.9) return 'uk';
  return 'eu';
}
const newYork = (lat, lon) => lat > 40.45 && lat < 41 && lon > -74.3 && lon < -73.6;

// [Bauart, Anteil]; Anteile müssen nicht auf 1 summieren
const CARS = {
  eu: [['kompakt', 0.2], ['klein', 0.12], ['limousine', 0.09], ['kombi', 0.17], ['suv', 0.12], ['crossover', 0.13], ['estrom', 0.055], ['coupe', 0.025], ['van', 0.04], ['kasten', 0.035], ['transporter', 0.07], ['wohnmobil', 0.01]],
  us: [['limousine', 0.2], ['suv', 0.25], ['crossover', 0.2], ['pickup', 0.2], ['kompakt', 0.05], ['coupe', 0.04], ['estrom', 0.05], ['van', 0.04], ['transporter', 0.04]],
  jp: [['klein', 0.3], ['kompakt', 0.2], ['limousine', 0.1], ['van', 0.15], ['crossover', 0.12], ['kasten', 0.1], ['suv', 0.04]],
};
CARS.uk = CARS.eu;
const pickW = (L, r = Math.random()) => { let s = 0; for (const q of L) s += q[1]; r *= s; for (const q of L) { r -= q[1]; if (r <= 0) return q[0]; } return L[0][0]; };

const COLORS = [['#9ea3a8', 0.1], ['#7d8288', 0.09], ['#5b5f64', 0.09], ['#141517', 0.13], ['#222428', 0.11], ['#f2f2f2', 0.14], ['#e4e6e8', 0.07], ['#1d2e4f', 0.05], ['#2b3f66', 0.04], ['#3a6ea5', 0.03], ['#8a1c1c', 0.04], ['#b31f24', 0.03], ['#2f4f3a', 0.02], ['#6b4e2e', 0.015], ['#c7b48a', 0.015], ['#e0c341', 0.01], ['#c8601e', 0.01]];
const VAN_COLORS = [['#f4f4f4', 0.6], ['#9ea3a8', 0.12], ['#2b3f66', 0.08], ['#222428', 0.08], ['#d9b200', 0.06], ['#8a1c1c', 0.06]];
const CAB_COLORS = [['#f4f4f4', 0.34], ['#1f3f7a', 0.14], ['#a01818', 0.13], ['#d0d4d8', 0.1], ['#2a2a2a', 0.08], ['#e6c200', 0.05], ['#1f5e3a', 0.06], ['#d8641a', 0.05]];
const CURTAINS = [['#1f3f7a', 0.2], ['#a01818', 0.18], ['#e8e8e4', 0.22], ['#1f5e3a', 0.12], ['#e0b010', 0.1], ['#5b5f64', 0.1], ['#d8641a', 0.08]];
const BOXES = [['#25476b', 0.22], ['#8a2b1c', 0.22], ['#2f6b4a', 0.12], ['#c77a1e', 0.12], ['#d8d8d4', 0.16], ['#6b6f74', 0.1], ['#7a1f3a', 0.06]];
const FIXED = { taxiUS: '#f0b400', polizei: '#cfd2d5', police: '#101112', rettung: '#f4f4f2', wohnmobil: '#f2f1ec', feuerwehr: '#a30d0a', muell: '#e06a10', nordlog: '#1f3f7a', hansa: '#e2b400', alpen: '#1f5e3a', kuehl: '#f0f1f2', tank: '#d8dadc', mulde: '#c0c4c8', vanUS: '#f0f0ee' };

export const carColor = (name, region = 'eu', r) => FIXED[name] || (name === 'taxi' ? (region === 'uk' ? '#0c0c0d' : '#e3d9b3') : name === 'transporter' || name === 'kasten' ? pickW(VAN_COLORS, r) : pickW(COLORS, r));

// { name, color, color2 } – Pkw samt Taxi und Einsatzfahrzeugen
export function pickCar(lat, lon, edge) {
  const R = regionAt(lat, lon), urban = edge.urban || 0; let r = Math.random(), name = null;
  const taxi = R === 'us' ? (newYork(lat, lon) ? 0.13 : 0.004) : R === 'jp' ? 0.05 : R === 'uk' ? 0.03 : 0.018;
  if ((r -= taxi * urban) < 0) name = R === 'us' ? 'taxiUS' : 'taxi';
  else if ((r -= 0.006) < 0) name = R === 'us' ? 'police' : 'polizei';
  else if (R !== 'us' && (r -= 0.003) < 0) name = 'rettung';
  else name = pickW(CARS[R]);
  if (name === 'wohnmobil' && urban > 0.7) name = 'transporter';
  return { name, color: carColor(name, R) };
}
// Geparkte Wagen: weniger Bauarten als im fließenden Verkehr (weniger Zeichenaufrufe)
const PARK = {
  eu: [['kompakt', 0.23], ['klein', 0.14], ['limousine', 0.1], ['kombi', 0.19], ['suv', 0.12], ['crossover', 0.14], ['estrom', 0.05], ['kasten', 0.05]],
  us: [['limousine', 0.24], ['suv', 0.26], ['crossover', 0.2], ['pickup', 0.2], ['kompakt', 0.06], ['estrom', 0.04]],
  jp: [['klein', 0.36], ['kompakt', 0.24], ['limousine', 0.1], ['van', 0.17], ['crossover', 0.13]],
};
PARK.uk = PARK.eu;
export function parkCar(region, r1, r2) { const name = pickW(PARK[region], r1); return { name, color: carColor(name, region, r2) }; }

const FAR = [['eu+plane', 0.26], ['eu+nordlog', 0.1], ['eu+hansa', 0.09], ['eu+alpen', 0.09], ['eu+kuehl', 0.13], ['eu+container', 0.13], ['eu+tank', 0.06], ['eu+mulde', 0.05], ['koffer', 0.09]];
const CITY = [['koffer', 0.42], ['eu+plane', 0.13], ['eu+container', 0.07], ['muell', 0.13], ['kipper', 0.12], ['beton', 0.06], ['eu+kuehl', 0.05], ['feuerwehr', 0.02]];
const US = [['us+vanUS', 0.68], ['us+container', 0.14], ['us+tank', 0.08], ['koffer', 0.1]];
export function pickTruck(lat, lon, edge, rnd = Math.random) {
  const R = regionAt(lat, lon), name = pickW(R === 'us' ? US : edge.rank >= 8 || (edge.urban || 0) < 0.35 ? FAR : CITY, rnd()), [a, b] = name.split('+');
  const cab = FIXED[a] || pickW(CAB_COLORS, rnd()), c2 = !b ? null : FIXED[b] || (b === 'container' ? pickW(BOXES, rnd()) : rnd() < 0.4 ? cab : pickW(CURTAINS, rnd()));
  return { name, color: a === 'kipper' && rnd() < 0.5 ? '#e0b010' : b === 'nordlog' || b === 'alpen' ? FIXED[b] : cab, color2: c2 };
}

// ---------- Busse: Lackierung nach Verkehrsunternehmen, Modell nach Straße und Größe der Stadt
// Regionale Lackierungen außerhalb der großen Städte [Hauptfarbe, Zweitfarbe]
const REGIONAL = [['#c8102e', '#f2f2f0'], ['#f4f4f2', '#2f6fb5'], ['#f4f4f2', '#2a8f3f'], ['#f2c800', '#2b2f33'], ['#f4f4f2', '#c8102e']];
const ZIELE = ['HAUPTBAHNHOF', 'ZOB', 'RATHAUS', 'MARKTPLATZ', 'KLINIKUM', 'MESSE', 'STADTPARK', 'FLUGHAFEN', 'UNIVERSITAET', 'SCHULZENTRUM'], TERM = { us: ['DOWNTOWN', 'UNION STATION', 'AIRPORT'], uk: ['VICTORIA', 'OXFORD CIRCUS', 'KINGS CROSS'], jp: ['STATION', 'CITY HALL'], fr: ['GARE', 'MAIRIE', 'CENTRE'] };
export function busPalette(lat, lon) {
  const city = cityAt(lat, lon); if (city) return { city, pal: city.bus };
  const c = landAt(lat, lon), R = regionAt(lat, lon);
  if (R === 'us') return { city: null, pal: ['#f4f4f2', '#1f4f9a'] };
  if (c === 'AT' || c === 'CH') return { city: null, pal: ['#f2c800', '#c8102e'] };   // Postbus/Postauto
  return { city: null, pal: REGIONAL[Math.abs(Math.floor(lat * 2) * 7919 + Math.floor(lon * 2) * 104729) % REGIONAL.length] };
}
// Je Ort höchstens wenige Liniennummern, damit nicht für jeden Bus ein eigenes Modell entsteht
function lineAt(lat, lon, R, k) {
  const h = Math.abs(Math.floor(lat * 4) * 7919 + Math.floor(lon * 4) * 104729 + k * 613), fr = lon > -5 && lon < 7.6 && lat > 42 && lat < 49.6, Z = R === 'us' || R === 'uk' || R === 'jp' ? TERM[R] : fr ? TERM.fr : ZIELE;
  const nr = String(R === 'us' ? 1 + h % 98 : R === 'uk' ? 3 + h % 180 : 1 + h % 99 + (h % 3 === 0 ? 100 : 0)); return [nr + ' ' + Z[h % Z.length], nr];
}
const REISE = [['#d9dadb', '#a01818'], ['#f4f4f2', '#1f4f9a'], ['#1f3f7a', '#e0b010'], ['#2f9e44', '#f2f2f0'], ['#8a1c1c', '#e3d9b3']];
// { model, accent, line, nr, color }; mode 'linie' | 'reise' | 'schule' | 'land'
export function pickBus(lat, lon, edge, mode = 'linie', rnd = Math.random) {
  const R = regionAt(lat, lon), { city, pal } = busPalette(lat, lon), r = rnd();
  if (mode === 'schule') return { model: 'schul', accent: '#1a1a1a', line: '', nr: '', color: '#e8a400' };
  if (mode === 'reise') { const c = REISE[Math.floor(r * 5)]; return { model: 'reise', accent: c[1], line: 'REISEBUS', nr: '', color: c[0] }; }
  const big = edge && (edge.cls === 'primary' || edge.cls === 'secondary' || edge.cls === 'trunk'), [line, nr] = lineAt(lat, lon, R, Math.floor(rnd() * 2)); let model;
  if (R === 'us') model = 'xcel'; else if (R === 'jp') model = 'erga'; else if (R === 'uk') model = r < 0.8 ? 'dd' : 'ecitaro';
  else if (city && city.id === 'lo') model = 'dd';
  else if (mode === 'land' || (!city && edge && (edge.urban || 0) < 0.45)) model = r < 0.7 ? 'intouro' : 'citaro';
  else {
    // je Stadt ein fester Stamm aus zwei Solo- und zwei Gelenkbus-Modellen
    const h = Math.abs(Math.floor(lat * 3) * 31 + Math.floor(lon * 3) * 17), S = [['citaro', 'ecitaro'], ['lion', 'citaro'], ['urbino', 'lion'], ['ecitaro', 'urbino']][h % 4], G = [['citaroG', 'lionG'], ['lionG', 'urbinoG'], ['urbinoG', 'citaroG'], ['citaroG', 'urbinoG']][h % 4];
    model = r < (big ? (city ? 0.5 : 0.2) : city ? 0.15 : 0.04) ? G[r * 7 % 1 < 0.6 ? 0 : 1] : S[r * 13 % 1 < 0.6 ? 0 : 1];
  }
  return { model, accent: pal[1], line, nr, color: pal[0] };
}

// ---------- Aussehen als kurze Zahlenfolge (Online-Modus: Der Gastgeber schickt nur diese Nummern, siehe battle/wire.js)
const uniq = (a) => [...new Set(a.flat(Infinity).filter(Boolean))], names = (o) => Object.values(o).map(L => L.map(q => q[0]));
const CAR_L = uniq([names(CARS), names(PARK), 'taxi', 'taxiUS', 'police', 'polizei', 'rettung']), TRUCK_L = uniq([FAR, CITY, US].map(L => L.map(q => q[0])));
const BUS_L = ['schul', 'reise', 'xcel', 'erga', 'dd', 'ecitaro', 'intouro', 'citaro', 'lion', 'urbino', 'citaroG', 'lionG', 'urbinoG'], ALL = [...CAR_L, ...TRUCK_L, ...BUS_L], T0 = CAR_L.length, B0 = T0 + TRUCK_L.length;
const PAINT = uniq([[COLORS, VAN_COLORS, CAB_COLORS, CURTAINS, BOXES].map(L => L.map(q => q[0])), Object.values(FIXED), '#0c0c0d', '#e3d9b3', '#e0b010', REGIONAL, '#f4f4f2', '#1f4f9a', '#f2c800', '#c8102e', '#1a1a1a', '#e8a400', REISE, DEFAULT_PAL.bus, CITIES.map(c => c.bus)]);
const GOALS = uniq([ZIELE, Object.values(TERM)]);
const nrOf = (i) => (i < 0 ? 255 : i);
if (ALL.length > 255 || PAINT.length > 254) throw new Error('Zu viele Bauarten oder Farben für ein Byte');
// Pkw und Lkw: Bauart, Farbe, Zweitfarbe; Busse dazu Linie und Ziel
export function lookCode(kind, q) {
  const c = (x) => nrOf(PAINT.indexOf(x)); if (kind !== 'bus') return [ALL.indexOf(q.name), c(q.color), c(q.color2)];
  const goal = q.line === 'REISEBUS' ? 254 : nrOf(GOALS.indexOf(q.line.slice(q.nr.length + 1))); return [B0 + BUS_L.indexOf(q.model), c(q.color), c(q.accent), +q.nr || 0, goal];
}
export const lookSize = (first) => (first >= B0 ? 5 : 3);
export function lookOf(a) {
  const i = a[0], col = PAINT[a[1]] || '#9ea3a8'; if (i < B0) return ALL[i] ? { kind: i < T0 ? 'car' : 'truck', q: { name: ALL[i], color: col, color2: PAINT[a[2]] || null } } : null;
  if (!ALL[i]) return null; const nr = a[3] ? String(a[3]) : '', g = GOALS[a[4]]; return { kind: 'bus', q: { model: ALL[i], color: col, accent: PAINT[a[2]] || '#f2f2f0', nr, line: a[4] === 254 ? 'REISEBUS' : g ? nr + ' ' + g : '' } };
}
