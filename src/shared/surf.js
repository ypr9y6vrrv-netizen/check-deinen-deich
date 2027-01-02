// Flächenarten der Weltgeometrie (Gebäude, Bauwerke, Gehwege …). Die Nummer steckt im Alphawert der Vertexfarbe; das Texturfeld dazu
// malen die Worker (worker/paint), world/surfaces.js verwaltet es auf der Grafikkarte.
export const M = {
  // Werkstoffe und Beläge (uv in Metern)
  PLAIN: 0, CONCRETE: 1, SLABS: 2, PAVERS: 3, ASPHALT: 4, GRAVEL: 5, BRICK: 6, WOOD: 7,
  LEAVES: 8, METAL: 9, TILES: 10, FLATROOF: 11, SEAM: 12, SLATE: 13, GRASS: 14, SOIL: 15,
  PLASTER: 16, ASHLAR: 17, RUBBLE: 18, LAP: 19, LOGS: 20, CLAY: 21, MOSAIC: 22, CORR: 23,
  THATCH: 24, BARREL: 25, SHINGLE: 26, BIBER: 27, SAND: 28, ROCK: 29, COBBLE: 30, HOLLOW: 31,
  // Fassaden: 4 Fensterachsen × 4 Geschosse je Wiederholung
  F_PLASTER: 32, F_ALTBAU: 33, F_BRICK: 34, F_GLASS: 35, F_BALCONY: 36, F_BAND: 37, F_HALL: 38, F_HOUSE: 39,
  F_MED: 40, F_SIDING: 41, F_TIMBER: 42, F_STONE: 43, F_SASH: 44, F_PARIS: 45, F_PANEL: 46, F_CHALET: 47,
  F_LOG: 48, F_JAPAN: 49, F_SHOJI: 50, F_CHINA: 51, F_ASIA: 52, F_INDIA: 53, F_ARAB: 54, F_ADOBE: 55,
  F_COLONIAL: 56, F_ROHBAU: 57, F_AFRIKA: 58, F_TROPEN: 59, F_MODERN: 60, F_KUBUS: 61, F_NYC: 62, F_OSMAN: 63, F_ALTLAND: 64,
  // Erdgeschosse: 4 Achsen × 4 Varianten übereinander
  G_HOME: 65, G_SHOP: 66, G_OFFICE: 67, G_HALL: 68, G_MARKET: 69, G_BRICK: 70, G_DOOR: 71, G_ARCH: 72, G_ROLL: 73, G_LATTICE: 74, G_STONE: 75, G_LEHM: 76,
};
export const M_COUNT = 77;
export const FACADE0 = 32;     // ab hier Fassaden (uv in Achsen/4 und Geschossen/4), darunter Werkstoffe (uv in Metern)
// Kantenlänge einer Texturwiederholung in Metern (Werkstoffe)
export const M_SIZE = [4, 4, 4, 2.4, 1.7, 2, 2, 2, 2.4, 2, 2.4, 6, 3, 2, 2.4, 3, 3, 3, 3, 2, 2, 4, 1.2, 2.28, 2.4, 2.4, 2, 2.16, 3, 5, 2.56, 2.4];
// Helligkeit (linear), auf die der Werkstoff gebracht wird: Die Hausfarben sind darauf abgestimmt
export const M_GAIN = [0.895, 0.785, 0.692, 0.571, 0.545, 0.381, 0.641, 0.471, 0.0875, 0.816, 0.485, 0.585, 0.711, 0.517, 0.34, 0.409, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];

// Woraus die Wandflächen einer Fassade bestehen
const STOFF = {
  F_PLASTER: 'PLASTER', F_ALTBAU: 'PLASTER', F_BRICK: 'BRICK', F_GLASS: 'PLAIN', F_BALCONY: 'PLASTER', F_BAND: 'PLAIN', F_HALL: 'PLAIN', F_HOUSE: 'PLASTER',
  F_MED: 'PLASTER', F_SIDING: 'LAP', F_TIMBER: 'PLASTER', F_STONE: 'RUBBLE', F_SASH: 'BRICK', F_PARIS: 'ASHLAR', F_PANEL: 'PLASTER', F_CHALET: 'WOOD',
  F_LOG: 'LOGS', F_JAPAN: 'LAP', F_SHOJI: 'PLASTER', F_CHINA: 'BRICK', F_ASIA: 'MOSAIC', F_INDIA: 'PLASTER', F_ARAB: 'ASHLAR', F_ADOBE: 'CLAY',
  F_COLONIAL: 'PLASTER', F_ROHBAU: 'HOLLOW', F_AFRIKA: 'PLASTER', F_TROPEN: 'LAP', F_MODERN: 'PLASTER', F_KUBUS: 'PLASTER', F_NYC: 'BRICK', F_OSMAN: 'LAP', F_ALTLAND: 'BRICK',
  G_HOME: 'PLASTER', G_SHOP: 'PLASTER', G_OFFICE: 'PLAIN', G_HALL: 'PLAIN', G_MARKET: 'PLASTER', G_BRICK: 'BRICK', G_DOOR: 'BRICK', G_ARCH: 'ASHLAR', G_ROLL: 'PLASTER', G_LATTICE: 'WOOD', G_STONE: 'RUBBLE', G_LEHM: 'CLAY',
};
// Dieselbe Fassade in einem anderen Werkstoff: eigene Nummern ab M_COUNT, ohne eigene Textur
const MISCH = {
  SASH_PUTZ: ['F_SASH', 'PLASTER'], SASH_STEIN: ['F_SASH', 'ASHLAR'], SASH_LAP: ['F_SASH', 'LAP'], SASH_BRUCH: ['F_SASH', 'RUBBLE'],
  MED_STEIN: ['F_MED', 'RUBBLE'], MED_QUADER: ['F_MED', 'ASHLAR'], MED_HOLZ: ['F_MED', 'WOOD'], HAUS_STEIN: ['F_HOUSE', 'RUBBLE'], HAUS_SCHIEFER: ['F_HOUSE', 'SLATE'], HAUS_HOLZ: ['F_HOUSE', 'WOOD'],
  BALKON_ZIEGEL: ['F_BALCONY', 'BRICK'], BALKON_MOSAIK: ['F_BALCONY', 'MOSAIC'], BAND_ZIEGEL: ['F_BAND', 'BRICK'], BAND_MOSAIK: ['F_BAND', 'MOSAIC'],
  MODERN_ZIEGEL: ['F_MODERN', 'BRICK'], MODERN_HOLZ: ['F_MODERN', 'WOOD'], KOL_STEIN: ['F_COLONIAL', 'ASHLAR'], ARAB_PUTZ: ['F_ARAB', 'PLASTER'], ARAB_ZIEGEL: ['F_ARAB', 'BRICK'],
  JAPAN_PUTZ: ['F_JAPAN', 'PLASTER'], JAPAN_MOSAIK: ['F_JAPAN', 'MOSAIC'], FACHWERK_ZIEGEL: ['F_TIMBER', 'BRICK'], ALTBAU_STEIN: ['F_ALTBAU', 'ASHLAR'], ALTBAU_ZIEGEL: ['F_ALTBAU', 'BRICK'],
  BRETT: ['F_SIDING', 'WOOD'], WELLBLECH: ['F_SIDING', 'CORR'], QUADER: ['F_STONE', 'ASHLAR'], STEIN_PUTZ: ['F_STONE', 'PLASTER'], LEHM_PUTZ: ['F_ADOBE', 'PLASTER'], LEHM_STEIN: ['F_ADOBE', 'RUBBLE'], PLATTE_MOSAIK: ['F_PANEL', 'MOSAIC'],
  TROPEN_HOLZ: ['F_TROPEN', 'WOOD'], TROPEN_PUTZ: ['F_TROPEN', 'PLASTER'], AFRIKA_ZIEGEL: ['F_AFRIKA', 'BRICK'], CHINA_PUTZ: ['F_CHINA', 'PLASTER'], CHINA_STEIN: ['F_CHINA', 'RUBBLE'], INDIEN_ZIEGEL: ['F_INDIA', 'BRICK'],
  TUER_PUTZ: ['G_DOOR', 'PLASTER'], TUER_STEIN: ['G_DOOR', 'ASHLAR'], TUER_BRUCH: ['G_DOOR', 'RUBBLE'], TUER_LAP: ['G_DOOR', 'LAP'], BOGEN_PUTZ: ['G_ARCH', 'PLASTER'], BOGEN_ZIEGEL: ['G_ARCH', 'BRICK'], BOGEN_BRUCH: ['G_ARCH', 'RUBBLE'],
  HEIM_STEIN: ['G_STONE', 'ASHLAR'], HEIM_LAP: ['G_HOME', 'LAP'], HEIM_HOLZ: ['G_HOME', 'WOOD'], HEIM_SCHIEFER: ['G_HOME', 'SLATE'], HEIM_BLECH: ['G_HOME', 'CORR'], HEIM_MOSAIK: ['G_HOME', 'MOSAIC'], LEHM_G_PUTZ: ['G_LEHM', 'PLASTER'], LEHM_G_STEIN: ['G_LEHM', 'RUBBLE'], LEHM_G_ZIEGEL: ['G_LEHM', 'HOLLOW'], GITTER_PUTZ: ['G_LATTICE', 'PLASTER'],
};
// Je Nummer: Texturebene und Werkstoff der Wand
export const M_LAYER = Array.from({ length: M_COUNT }, (_, i) => i), M_WALL = Array.from({ length: M_COUNT }, (_, i) => i < FACADE0 ? i : 0);
for (const k in STOFF) M_WALL[M[k]] = M[STOFF[k]];
for (const k in MISCH) { M[k] = M_LAYER.length; M_LAYER.push(M[MISCH[k][0]]); M_WALL.push(M[MISCH[k][1]]); }
export const M_ALL = M_LAYER.length;

export const WAND = 0.86;      // Wandfarben sind Farbtöne „wie gesehen“; frischer Putz wirft 86 % des Lichts zurück
// Farbe c so umrechnen, dass sie auf der Flächenart b aussieht wie auf a (a = −1: wie auf einer Fassade)
const HELL = (m) => m < 0 || m >= FACADE0 ? WAND : M_GAIN[m];
export const recolor = (c, a, b) => { const k = Math.pow(HELL(a) / HELL(b), 1 / 2.2); return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)]; };
// Ein einzelnes Fenster samt Rahmen aus jeder Fassade (Bildpunkte im Feld 512 × 512, von links unten): Giebel, Gauben, Erker
const FENSTER = {
  F_PLASTER: [33, 40, 94, 99], F_ALTBAU: [41, 16, 86, 93], F_BRICK: [36, 40, 91, 96], F_BALCONY: [30, 40, 97, 97], F_HOUSE: [284, 38, 355, 95], F_MED: [427, 32, 468, 95], F_SIDING: [45, 36, 82, 95], F_TIMBER: [74, 58, 113, 105],
  F_STONE: [43, 36, 84, 91], F_SASH: [42, 28, 85, 95], F_PARIS: [170, 395, 213, 487], F_PANEL: [422, 40, 473, 95], F_CHALET: [300, 432, 339, 479], F_LOG: [42, 38, 85, 91], F_JAPAN: [48, 60, 79, 89], F_SHOJI: [16, 49, 113, 92], F_CHINA: [34, 40, 93, 87],
  F_ASIA: [24, 40, 103, 93], F_INDIA: [40, 36, 87, 87], F_ARAB: [48, 22, 79, 91], F_ADOBE: [303, 40, 336, 81], F_COLONIAL: [170, 12, 213, 99], F_ROHBAU: [37, 38, 94, 85], F_AFRIKA: [169, 42, 214, 91], F_TROPEN: [294, 38, 345, 93], F_MODERN: [46, 296, 79, 365],
  F_KUBUS: [48, 42, 79, 83], F_NYC: [41, 26, 86, 93], F_OSMAN: [15, 32, 52, 101], F_ALTLAND: [164, 70, 219, 109],
};
export const M_WIN = Array.from({ length: M_ALL }, () => null);   // [u0, v0, u1, v1, Breite, Höhe in Metern]
for (const k in FENSTER) { const [a, b, c, d] = FENSTER[k], w = [(a - 5) / 512, (b - 7) / 512, (c + 6) / 512, (d + 6) / 512, (c - a + 11) * 0.0235, (d - b + 13) * 0.0235]; M_LAYER.forEach((l, i) => { if (l === M[k]) M_WIN[i] = w; }); }
// Haustür aus dem Erdgeschoss G_HOME (Bildpunkte wie oben)
export const DOOR = [166 / 512, 3 / 512, 218 / 512, 97 / 512];

// Geländer und Gitter (eigenes Netz, world/surfaces.js): Muster im Alphawert der Farbe, uv in Metern (v = 0 unten)
export const RAIL = { EISEN: 1, ZIER: 2, HOLZ: 3, ALPIN: 4, ROST: 5, LEITER: 6, LATTEN: 7, MASCHEN: 8, KREUZ: 9, GLAS: 10, STAHL: 11 };
