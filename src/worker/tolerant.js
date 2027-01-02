// Beiwerk darf eine Kachel nicht verhindern: Scheitert ein Baustein (ein Haus, ein Schild …), fehlt nur er, nicht Boden und Straßen.
// Prüfprogramme setzen globalThis.STRENG und sehen so jeden Fehler.
export function tolerant(name, fn, fallback = null) {
  try { return fn(); } catch (err) { if (globalThis.STRENG) throw err; console.warn('Baustein ausgelassen:', name, err); return fallback; }
}

// Abfragen, die gar nicht mehr antworten (Funkloch), nach 30 s aufgeben: sonst stünde der ganze Kachelbau
export const patience = () => typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(30000) : undefined;
