// Verkehrsbetriebe: Lage, Einzugsradius (km) und Wagenfarben (vereinfacht nach dem Auftritt des jeweiligen Betriebs).
// Eintrag: Kürzel, Ort, Breite, Länge, Radius, Straßenbahn/Bus [unten, oben, Türen], Zusätze
//   form: 'nf' Niederflur-Gelenkwagen, 'hf' Hochflur-Stadtbahn · metro/sbahn/bus: eigene Farben
import { countryAt } from '../shared/grenzen.js';
const W = '#f1f1ee', DARK = '#2b2f33', S_ROT = ['#c8102e', '#c8102e', '#e3e4e2'], S_ALT = ['#c8102e', '#e9e3d0'];
const T = [
  ['hh', 'Hamburg', 53.55, 10.0, 60, [W, '#c8102e'], { bus: ['#c8102e', '#f2f2f0'], metro: ['#d9dcde', '#c8102e'], sbahn: S_ALT }],
  ['be', 'Berlin', 52.52, 13.4, 50, ['#f2c800', '#f2c800', '#f2c800'], { metro: ['#f2c800', DARK], sbahn: ['#8f1d22', '#dfa53a'] }],
  ['mu', 'München', 48.14, 11.57, 40, [W, '#0b5aa6'], { bus: [W, '#0b5aa6'], metro: ['#eef1f3', '#0b5aa6'], sbahn: S_ROT }],
  ['ko', 'Köln', 50.94, 6.96, 24, ['#d9231e', W, '#d9231e'], { form: 'hf', metro: ['#d9231e', W], sbahn: S_ROT }],
  ['fr', 'Frankfurt', 50.11, 8.68, 26, ['#0b97a3', '#0b97a3', '#0b97a3'], { bus: ['#f4f4f2', '#0e8a96'], metro: ['#0b97a3', '#e9ecec'], sbahn: S_ROT }],
  ['st', 'Stuttgart', 48.78, 9.18, 28, ['#f5c400', '#f5c400', '#f5c400'], { form: 'hf', metro: ['#f5c400', DARK], sbahn: ['#cfd3d6', '#cfd3d6', '#f2f2f0'] }],
  ['du', 'Düsseldorf', 51.23, 6.78, 16, ['#d5dadd', '#d5dadd', '#d9231e'], { bus: ['#d9231e', '#f2f2f0'], metro: ['#e8ecef', '#d9231e'], sbahn: S_ROT }],
  ['ha', 'Hannover', 52.37, 9.74, 28, ['#8bb92b', '#eef0ec', '#8bb92b'], { form: 'hf', bus: ['#d5dadd', '#7fb02a'], metro: ['#8bb92b', W], sbahn: [W, W, '#76b82a'] }],
  ['le', 'Leipzig', 51.34, 12.37, 22, ['#f7c600', '#0b4a9c', '#f7c600'], { metro: ['#f7c600', '#0b4a9c'], sbahn: ['#cdd2d4', '#cdd2d4', '#4f9a3c'] }],
  ['dr', 'Dresden', 51.05, 13.74, 24, ['#f7c400', '#f7c400', '#f7c400'], { bus: ['#f7c400', '#f7c400'], metro: ['#f7c400', DARK], sbahn: S_ROT }],
  ['nu', 'Nürnberg', 49.45, 11.08, 22, ['#c4161c', W, '#c4161c'], { metro: ['#c4161c', W], sbahn: S_ROT }],
  ['br', 'Bremen', 53.08, 8.8, 24, ['#d9231e', W, '#d9231e'], { metro: ['#d9231e', W], sbahn: ['#0a4c96', W, '#f5c400'] }],
  ['ka', 'Karlsruhe', 49.009, 8.404, 32, ['#c8161d', '#f6c500', '#f6c500'], { sbahn: ['#c8161d', '#f6c500', '#f6c500'] }],
  ['hn', 'Heilbronn', 49.142, 9.22, 18, ['#c8161d', '#f6c500', '#f6c500'], { bus: ['#d9231e', W] }],
  ['es', 'Essen', 51.456, 7.012, 11, ['#f7c600', '#f7c600', '#f7c600'], { form: 'nf', metro: ['#f7c600', DARK] }],
  ['ob', 'Oberhausen', 51.47, 6.86, 8, [W, W, '#1f5ca8'], {}],
  ['dg', 'Duisburg', 51.434, 6.762, 11, ['#c4161c', '#efefec', '#c4161c'], {}],
  ['bo', 'Bochum', 51.482, 7.217, 12, ['#1d4f91', '#e9ecee', '#e9ecee'], {}],
  ['do', 'Dortmund', 51.514, 7.466, 15, ['#1d5fa8', '#eef0f1', '#1d5fa8'], { form: 'hf', metro: ['#1d5fa8', '#eef0f1'] }],
  ['bi', 'Bielefeld', 52.021, 8.532, 16, [W, W, '#f0b400'], { form: 'hf', metro: [W, '#f0b400'] }],
  ['bn', 'Bonn', 50.735, 7.1, 12, ['#2f7d3b', '#eceee8', '#2f7d3b'], { form: 'hf', metro: ['#2f7d3b', '#eceee8'] }],
  ['kr', 'Krefeld', 51.334, 6.564, 11, ['#1f5ca8', '#f0f1ef', '#1f5ca8'], {}],
  ['rn', 'Mannheim/Heidelberg', 49.46, 8.55, 22, [W, W, '#1558a6'], { bus: [W, '#ef7d00'], sbahn: S_ROT }],
  ['da', 'Darmstadt', 49.873, 8.651, 14, ['#f1efe6', '#f1efe6', '#1b5aa0'], {}],
  ['mz', 'Mainz', 49.998, 8.27, 12, ['#cc2229', '#f2f2ef', '#cc2229'], { bus: ['#cc2229', '#f2f2ef'], sbahn: S_ROT }],
  ['sb', 'Saarbrücken', 49.234, 6.996, 20, ['#1c4f9c', '#e9ebec', '#e2001a'], { form: 'nf' }],
  ['fb', 'Freiburg', 47.996, 7.849, 18, ['#c4161c', '#f1f1ed', '#c4161c'], {}],
  ['ul', 'Ulm', 48.398, 9.991, 14, ['#f2f2ef', '#f2f2ef', '#e2001a'], {}],
  ['au', 'Augsburg', 48.371, 10.898, 16, [W, W, '#c4161c'], { bus: [W, '#4b9a3a'] }],
  ['wu', 'Würzburg', 49.792, 9.93, 14, ['#cc2229', '#f2f2ef', '#cc2229'], {}],
  ['ks', 'Kassel', 51.313, 9.481, 20, ['#1a58a5', '#f0f1ef', '#1a58a5'], {}],
  ['bs', 'Braunschweig', 52.265, 10.524, 18, ['#c4161c', '#f0f0ec', '#c4161c'], {}],
  ['mg', 'Magdeburg', 52.131, 11.64, 18, ['#7cb342', '#f2f3ee', '#7cb342'], {}],
  ['hl', 'Halle (Saale)', 51.483, 11.97, 16, ['#cf1f26', '#f2f2ef', '#cf1f26'], { sbahn: ['#cdd2d4', '#cdd2d4', '#4f9a3c'] }],
  ['ef', 'Erfurt', 50.978, 11.029, 18, ['#c4161c', '#f0efe9', '#c4161c'], {}],
  ['je', 'Jena', 50.928, 11.586, 12, ['#efefe9', '#efefe9', '#2a6db5'], {}],
  ['ge', 'Gera', 50.881, 12.083, 12, ['#e6781e', '#efe9d6', '#e6781e'], {}],
  ['go', 'Gotha', 50.948, 10.702, 14, ['#b5231c', '#efe6cf', '#b5231c'], {}],
  ['nh', 'Nordhausen', 51.505, 10.791, 12, ['#cc2229', '#f2f2ef', '#cc2229'], {}],
  ['ch', 'Chemnitz', 50.833, 12.924, 18, [W, W, '#1b63a8'], {}],
  ['zw', 'Zwickau', 50.715, 12.49, 12, ['#cc2229', '#f2f2ef', '#cc2229'], {}],
  ['pl', 'Plauen', 50.495, 12.138, 12, ['#d9471f', '#f2efe4', '#d9471f'], {}],
  ['gr', 'Görlitz', 51.152, 14.987, 12, ['#f0c33c', '#efe9d8', '#f0c33c'], {}],
  ['cb', 'Cottbus', 51.757, 14.335, 16, [W, W, '#e2761b'], {}],
  ['po', 'Potsdam', 52.39, 13.065, 9, ['#f1f2f0', '#f1f2f0', '#1c74bb'], {}],
  ['bb', 'Brandenburg an der Havel', 52.412, 12.556, 14, [W, W, '#c4161c'], {}],
  ['fo', 'Frankfurt (Oder)', 52.342, 14.553, 12, [W, W, '#c4161c'], {}],
  ['de', 'Dessau', 51.835, 12.246, 14, [W, W, '#c4161c'], {}],
  ['ro', 'Rostock', 54.09, 12.13, 20, ['#f1f2f0', '#f1f2f0', '#0097c4'], { sbahn: S_ROT }],
  ['sn', 'Schwerin', 53.63, 11.41, 14, [W, W, '#1f6ab0'], {}],
  // Orte ohne Straßenbahn (nur Busse)
  ['hl2', 'Lübeck', 53.87, 10.69, 18, ['#1f5ca8', W], { bus: [W, '#1f5ca8'] }],
  ['ki', 'Kiel', 54.32, 10.13, 18, [W, '#00529f'], { bus: [W, '#00529f'] }],
  ['wo', 'Wolfsburg', 52.42, 10.79, 14, [W, '#5b8f22'], { bus: [W, '#5b8f22'] }],
  ['ms', 'Münster', 51.96, 7.63, 16, [W, '#d9471f'], { bus: [W, '#4b9a3a'] }],
  ['os', 'Osnabrück', 52.28, 8.05, 14, [W, '#d9231e'], { bus: [W, '#7b1f3a'] }],
  ['ac', 'Aachen', 50.776, 6.084, 18, ['#c4161c', W], { bus: ['#c4161c', W] }],
  ['wt', 'Wuppertal', 51.256, 7.15, 12, ['#1f5ca8', '#e9ecee'], { bus: ['#e9ecee', '#1f8fc4'], metro: ['#3aa0c9', '#e9ecee'] }],
  ['wi2', 'Wiesbaden', 50.08, 8.24, 10, ['#1f5ca8', W], { bus: ['#1c4f9c', '#e07a1f'], sbahn: S_ROT }],
  ['rg', 'Regensburg', 49.02, 12.1, 14, [W, '#d9231e'], { bus: [W, '#d9231e'] }],
  ['in', 'Ingolstadt', 48.76, 11.42, 14, [W, '#1f5ca8'], { bus: [W, '#1f5ca8'] }],
  // Nachbarn und Welt
  ['wi', 'Wien', 48.21, 16.37, 35, ['#d9231e', W, '#d9231e'], { metro: ['#e8ecef', '#d9231e'], sbahn: ['#2f6fb5', W] }],
  ['gz', 'Graz', 47.07, 15.44, 16, ['#2f8a3a', '#e9ecec', '#2f8a3a'], {}],
  ['li', 'Linz', 48.3, 14.29, 16, [W, W, '#e2001a'], {}],
  ['ib', 'Innsbruck', 47.265, 11.39, 16, ['#c4161c', '#dfe2e3', '#c4161c'], {}],
  ['zu', 'Zürich', 47.37, 8.54, 25, ['#1f63b0', W, '#1f63b0'], { metro: ['#e8ecef', '#2f6fb5'], sbahn: ['#1f4f9c', W, '#c8102e'] }],
  ['ba', 'Basel', 47.555, 7.59, 14, ['#1e8a45', '#1e8a45', '#1e8a45'], {}],
  ['bern', 'Bern', 46.948, 7.44, 14, ['#cc2229', '#cc2229', '#cc2229'], {}],
  ['ge2', 'Genf', 46.204, 6.143, 14, [W, W, '#ef7d00'], {}],
  ['lo', 'London', 51.51, -0.12, 40, ['#7ab51d', W, '#7ab51d'], { bus: ['#d4101a', '#d4101a'], metro: ['#bfc3c7', '#d4101a'], sbahn: ['#2c5aa0', W] }],
  ['pa', 'Paris', 48.86, 2.35, 35, ['#e8ecef', '#e8ecef', '#2a9a86'], { bus: ['#2a7f6a', W], metro: ['#e8ecef', '#2a9a86'], sbahn: ['#e8ecef', '#2c5aa0'] }],
  ['am', 'Amsterdam', 52.37, 4.9, 25, ['#1f4f9c', W, '#1f4f9c'], { metro: ['#d5dadd', '#1f4f9c'], sbahn: ['#f2c800', '#1c3f94'] }],
  ['pr', 'Prag', 50.08, 14.43, 20, ['#c4161c', '#efe6cf', '#c4161c'], { metro: ['#d5dadd', '#c4161c'] }],
  ['wa', 'Warschau', 52.23, 21.01, 20, ['#c4161c', '#f5c400', '#c4161c'], { metro: ['#d5dadd', '#c4161c'] }],
  ['ko2', 'Kopenhagen', 55.68, 12.57, 30, ['#e8ecef', '#c8102e'], { bus: ['#f2c800', '#f2c800'], metro: ['#e8ecef', DARK], sbahn: ['#c8102e', '#c8102e'] }],
  ['ny', 'New York', 40.73, -73.95, 40, ['#d5dadd', '#1f5ca8'], { bus: ['#1f5ca8', W], metro: ['#c3c8cc', '#c3c8cc'], sbahn: ['#c3c8cc', '#1f3f8a'] }],
];
export const CITIES = T.map(([id, name, lat, lon, r, tram, o]) => ({
  id, name, lat, lon, r, tram, form: o.form || 'nf', bus: o.bus || [tram[0], tram[1]], metro: o.metro || [tram[0], tram[1]], sbahn: o.sbahn || S_ROT,
}));
export const DEFAULT_PAL = { bus: ['#f4f4f2', '#2f6fb5'], tram: ['#f4f4f2', '#f4f4f2', '#2f6fb5'], form: 'nf', metro: ['#e8ecef', '#2f6fb5'], sbahn: S_ROT };

// zuständiger Betrieb: der relativ zu seinem Einzugsgebiet nächste
export function cityAt(lat, lon) {
  let best = null, bd = 1;
  for (const c of CITIES) {
    const dy = (lat - c.lat) * 111.2; if (Math.abs(dy) > c.r) continue;
    const dx = (lon - c.lon) * 111.2 * Math.cos(c.lat * Math.PI / 180), d = Math.hypot(dx, dy) / c.r;
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}
// Bauart der Bahnen vor Ort: ownS = eigenes S-Bahn-Netz (light_rail in OSM), sonst ist light_rail eine Stadtbahn mit Straßenbahn-Steigungen;
// third1/third2 = Stromschiene bei S-Bahn/U-Bahn
export function railSystem(lat, lon) {
  const c = cityAt(lat, lon), id = c ? c.id : '', sh = id === 'hh' || id === 'be' || id === 'po';
  return { ownS: sh || id === 'ko2', third1: sh, third2: sh || id === 'mu' || id === 'nu' || countryAt(lat, lon) !== 'DE' };
}
export function paletteAt(lat, lon) { const c = cityAt(lat, lon); return c || { id: '', name: '', ...DEFAULT_PAL }; }

export { countryAt };
