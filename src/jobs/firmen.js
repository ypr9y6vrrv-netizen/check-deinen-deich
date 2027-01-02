// Auftragsmodus: erfundene Firmen mit Farben und Fracht, Frachtarten, Fahrerstufen und Orte für Be- und Entladung.
import { CITIES, DISTRICTS } from '../battle/cities.js';

// Besondere Fracht: ab welcher Fahrerstufe, Aufschlag auf den Lohn, Empfindlichkeit gegen Schäden
export const SORTEN = {
  normal: { name: '', stufe: 1, plus: 1, weich: 1 },
  kuehl: { name: 'Kühlfracht', stufe: 2, plus: 1.15, weich: 1.1 },
  fein: { name: 'Zerbrechlich', stufe: 3, plus: 1.35, weich: 2.2 },
  gefahr: { name: 'Gefahrgut', stufe: 4, plus: 1.5, weich: 1.5 },
  schwer: { name: 'Schwerlast', stufe: 5, plus: 1.7, weich: 1.2 },
};
// Fracht: [Name, Auflieger, von t, bis t, Sorte, Motiv auf offenen Aufliegern]
const F = (n, kind, a, b, sorte = 'normal', ladung = '') => ({ n, kind, a, b, sorte, ladung });
// name steht als Schrift auf dem Auflieger (nur Großbuchstaben ohne Umlaute), farbe = Lack/Plane, schrift = Schriftfarbe (linear)
export const FIRMEN = [
  { id: 'elbkontor', name: 'ELBKONTOR', art: 'Hafenlogistik', farbe: '#12406e', schrift: [0.85, 0.87, 0.9], fracht: [F('Unterhaltungselektronik', 'container', 8, 16), F('Kaffee in Säcken', 'container', 18, 24), F('Möbelteile', 'container', 9, 15), F('Autoreifen', 'container', 10, 14)] },
  { id: 'kranich', name: 'KRANICH CARGO', art: 'Containerdienst', farbe: '#b4471c', schrift: [0.95, 0.93, 0.88], fracht: [F('Bekleidung', 'container', 7, 12), F('Maschinenteile', 'container', 16, 24), F('Spielwaren', 'container', 6, 11)] },
  { id: 'frostmann', name: 'FROSTMANN', art: 'Tiefkühlkost', farbe: '#eef2f4', schrift: [0.02, 0.22, 0.5], fracht: [F('Tiefkühlpizza', 'kuehl', 12, 18, 'kuehl'), F('Speiseeis', 'kuehl', 9, 15, 'kuehl'), F('Fischfilet', 'kuehl', 14, 20, 'kuehl')] },
  { id: 'hofgut', name: 'HOFGUT MARSCH', art: 'Molkerei', farbe: '#f3f1e6', schrift: [0.03, 0.3, 0.1], fracht: [F('Joghurt und Käse', 'kuehl', 12, 20, 'kuehl'), F('Frischmilch', 'tank', 18, 24, 'kuehl'), F('Leere Paletten', 'curtain', 4, 7)] },
  { id: 'nordlicht', name: 'NORDLICHT MARKT', art: 'Supermärkte', farbe: '#c71f2d', schrift: [0.95, 0.95, 0.93], fracht: [F('Lebensmittel', 'curtain', 11, 20), F('Getränkekisten', 'curtain', 18, 24), F('Obst und Gemüse', 'kuehl', 10, 17, 'kuehl')] },
  { id: 'stahlhansa', name: 'STAHL HANSA', art: 'Stahlhandel', farbe: '#3a4046', schrift: [0.9, 0.65, 0.05], fracht: [F('Stahlrollen', 'flach', 20, 25, 'normal', 'stahl'), F('Stahlrohre', 'flach', 14, 22, 'normal', 'rohre')] },
  { id: 'deichbau', name: 'DEICHBAU', art: 'Tiefbau', farbe: '#d78a10', schrift: [0.03, 0.03, 0.035], fracht: [F('Sand', 'mulde', 20, 25), F('Kies', 'mulde', 20, 25), F('Kettenbagger', 'tief', 22, 30, 'schwer', 'bagger')] },
  { id: 'betonwerk', name: 'BETONWERK NORD', art: 'Fertigteile', farbe: '#5e6a70', schrift: [0.92, 0.92, 0.9], fracht: [F('Betonplatten', 'flach', 20, 26, 'normal', 'beton'), F('Splitt', 'mulde', 20, 25)] },
  { id: 'waldkamp', name: 'WALDKAMP HOLZ', art: 'Sägewerk', farbe: '#2f5a2a', schrift: [0.92, 0.88, 0.7], fracht: [F('Rundholz', 'flach', 16, 24, 'normal', 'holz'), F('Schnittholz', 'curtain', 14, 22)] },
  { id: 'glasklar', name: 'GLASKLAR', art: 'Glas und Fenster', farbe: '#1d7f8c', schrift: [0.92, 0.95, 0.95], fracht: [F('Fensterscheiben', 'curtain', 8, 15, 'fein'), F('Laborgläser', 'curtain', 4, 8, 'fein')] },
  { id: 'medivia', name: 'MEDIVIA', art: 'Medizintechnik', farbe: '#f4f6f7', schrift: [0.02, 0.35, 0.33], fracht: [F('Medikamente', 'kuehl', 5, 10, 'fein'), F('Röntgengeräte', 'curtain', 6, 11, 'fein')] },
  { id: 'tankring', name: 'TANKRING', art: 'Mineralöl', farbe: '#dfe3e6', schrift: [0.65, 0.03, 0.03], fracht: [F('Dieselkraftstoff', 'tank', 18, 24, 'gefahr'), F('Superbenzin', 'tank', 17, 23, 'gefahr'), F('Heizöl', 'tank', 16, 24, 'gefahr')] },
  { id: 'chemnova', name: 'CHEMNOVA', art: 'Chemie', farbe: '#6a2f8f', schrift: [0.93, 0.92, 0.95], fracht: [F('Lacke und Farben', 'curtain', 9, 16, 'gefahr'), F('Reinigungsmittel', 'curtain', 12, 20), F('Flüssigharz', 'tank', 16, 22, 'gefahr')] },
  { id: 'paketblitz', name: 'PAKETBLITZ', art: 'Paketdienst', farbe: '#f2b600', schrift: [0.05, 0.05, 0.055], fracht: [F('Pakete', 'curtain', 6, 13), F('Expresssendungen', 'curtain', 4, 9)] },
  { id: 'moebelhaus', name: 'WOHNWERK', art: 'Möbelhaus', farbe: '#274a78', schrift: [0.95, 0.72, 0.05], fracht: [F('Möbel', 'curtain', 7, 13), F('Küchengeräte', 'curtain', 8, 14), F('Spiegel', 'curtain', 5, 9, 'fein')] },
  { id: 'autoteile', name: 'MOTORIA', art: 'Autozulieferer', farbe: '#1e2226', schrift: [0.9, 0.9, 0.92], fracht: [F('Motoren', 'curtain', 14, 22), F('Karosserieteile', 'curtain', 8, 14)] },
  { id: 'braufreund', name: 'BRAUFREUND', art: 'Brauerei', farbe: '#0f5b3a', schrift: [0.93, 0.85, 0.55], fracht: [F('Bierfässer', 'curtain', 18, 24), F('Flaschenbier', 'curtain', 17, 23), F('Malz', 'mulde', 14, 20)] },
  { id: 'baukran', name: 'HEBEWERK', art: 'Baumaschinen', farbe: '#c9a400', schrift: [0.03, 0.03, 0.03], fracht: [F('Raupenbagger', 'tief', 24, 32, 'schwer', 'bagger'), F('Kranfundamente', 'flach', 22, 27, 'schwer', 'beton')] },
  { id: 'agrar', name: 'AGRARHOF', art: 'Landhandel', farbe: '#577a1c', schrift: [0.95, 0.94, 0.85], fracht: [F('Weizen', 'mulde', 20, 25), F('Kartoffeln', 'mulde', 18, 24), F('Saatgut', 'curtain', 12, 20)] },
  { id: 'recycla', name: 'RECYCLA', art: 'Wertstoffe', farbe: '#1f8a4c', schrift: [0.94, 0.95, 0.93], fracht: [F('Altpapier', 'curtain', 12, 20), F('Altglas', 'mulde', 16, 22), F('Schrott', 'mulde', 16, 24)] },
];
export const firma = (id) => FIRMEN.find(f => f.id === id) || FIRMEN[0];

// Gewerbe- und Hafengebiete in Hamburg (ungefähre Mitte); dazu kommen die Stadtteile und 145 deutsche Städte
const HH = [['Hafen Waltershof', 53.5262, 9.9138], ['Altenwerder', 53.5046, 9.9318], ['Billbrook', 53.5342, 10.0905], ['Moorfleet', 53.5122, 10.0802], ['Wilhelmsburg Gewerbe', 53.5075, 9.9905], ['Harburg Hafen', 53.4672, 9.9868], ['Kleiner Grasbrook', 53.5292, 10.0022], ['Rothenburgsort Großmarkt', 53.5432, 10.0172], ['Hausbruch', 53.4702, 9.8905], ['Eidelstedt', 53.6058, 9.9052], ['Tiefstack', 53.5262, 10.0662], ['Groß Borstel', 53.6112, 9.9762]].map(([n, lat, lon]) => ({ n, lat, lon, gewerbe: true }));
export const ORTE = [...HH, ...DISTRICTS.map(c => ({ n: 'Hamburg-' + c.n, lat: c.lat, lon: c.lon, bezirk: true })), ...CITIES.map(c => ({ n: c.n, lat: c.lat, lon: c.lon, stadt: true }))];

const RAD = Math.PI / 180;
export const luftlinie = (a, b) => { const x = (b.lon - a.lon) * Math.cos((a.lat + b.lat) / 2 * RAD), y = b.lat - a.lat; return Math.hypot(x, y) * 111.195; };   // km
export const RICHTUNG = ['Nord', 'Nordost', 'Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest'];
// Punkt in Entfernung km und Richtung w (Grad, 0 = Norden)
export const versetzt = (p, km, w) => ({ lat: p.lat + km / 111.195 * Math.cos(w * RAD), lon: p.lon + km / (111.195 * Math.cos(p.lat * RAD)) * Math.sin(w * RAD) });

// Fahrerstufen: Erfahrung, die man für Stufe n braucht
export const TITEL = ['Anfänger', 'Aushilfsfahrer', 'Nahverkehr', 'Kraftfahrer', 'Fernfahrer', 'Profi', 'Routinier', 'Trucker', 'Asphaltkönig', 'Legende der Landstraße'];
export const xpFuer = (n) => Math.round(260 * (n - 1) * (1 + (n - 1) * 0.35));
export const stufeVon = (xp) => { let n = 1; while (n < 30 && xp >= xpFuer(n + 1)) n++; return n; };
export const titel = (n) => TITEL[Math.min(TITEL.length - 1, n - 1)];
