// Flächenarten der Weltgeometrie (Gebäude, Bauwerke, Gehwege …). Die Nummer steckt im Alphawert der Vertexfarbe und ist
// zugleich die Ebene im Texturfeld, das world/surfaces.js zeichnet.
export const M = {
  PLAIN: 0, CONCRETE: 1, SLABS: 2, PAVERS: 3, ASPHALT: 4, GRAVEL: 5, BRICK: 6, WOOD: 7,
  LEAVES: 8, METAL: 9, TILES: 10, FLATROOF: 11, SEAM: 12, SLATE: 13, GRASS: 14, SOIL: 15,
  // Fassaden: 4 Fensterachsen × 4 Geschosse je Wiederholung
  F_PLASTER: 16, F_ALTBAU: 17, F_BRICK: 18, F_GLASS: 19, F_BALCONY: 20, F_BAND: 21, F_HALL: 22, F_HOUSE: 23,
  F_MED: 24, F_SIDING: 25, F_TIMBER: 26,
  // Erdgeschosse: 4 Achsen × 4 Varianten übereinander
  G_HOME: 27, G_SHOP: 28, G_OFFICE: 29, G_HALL: 30, G_MARKET: 31, G_BRICK: 32,
};
export const M_COUNT = 33;
export const FACADE0 = 16;     // ab hier Fassaden (uv in Achsen/4 und Geschossen/4), darunter Beläge (uv in Metern)
// Kantenlänge einer Texturwiederholung in Metern (Beläge)
export const M_SIZE = [4, 5, 2.4, 1.6, 3, 2, 2, 2, 2.4, 2, 2.4, 6, 3, 2, 3, 3];
