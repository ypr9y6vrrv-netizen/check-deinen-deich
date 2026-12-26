// Aufteilung der Gleistextur: sieben Streifen nebeneinander, je 4,2 m breit und 6 m lang (Gleisrichtung = v).
// Der Worker legt danach die Texturkoordinaten fest, world/assets.js zeichnet die Textur.
export const RAIL_SLOTS = 7, RAIL_W = 4.2, RAIL_LEN = 6;
export const SLOT = { MAIN: 0, OLD: 1, SLAB: 2, STREET: 3, GRASS: 4, GRAVEL: 5, PAVE: 6 };   // Betonschwellen · Holzschwellen · feste Fahrbahn · Straßenpflaster · Rasengleis · nur Schotter · Platten der Fußgängerzone
// Abstand o (m) von der Gleismitte → u. Außerhalb der Gleisbreite wird der Schotter am Rand gespiegelt
export function railU(slot, o) {
  const h = RAIL_W / 2; let a = Math.abs(o);
  if (a > h) a = Math.max(1.5, 2 * h - a);
  return (slot + 0.5 + Math.sign(o) * Math.min(a, h * 0.985) / RAIL_W) / RAIL_SLOTS;
}
