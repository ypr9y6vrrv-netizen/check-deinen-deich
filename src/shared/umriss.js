// Fahrzeugumriss als Kreise auf der Längsachse: Lage der Mittelpunkte ab Fahrzeugmitte, so dicht, dass nichts dazwischen passt
export function spine(len, w) {
  const n = Math.max(3, Math.ceil((len - w) / (w * 0.9)) + 1), o = []; for (let i = 0; i < n; i++) o.push((i / (n - 1) - 0.5) * (len - w)); return o;
}
// Alle Umrisse des Spielers: Fahrzeug und Anhänger
export const boxes = (P) => P.trail && P.trail.length ? [P, ...P.trail] : [P];
