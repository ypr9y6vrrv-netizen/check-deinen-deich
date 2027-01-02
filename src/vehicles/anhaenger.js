// Auflieger für die fahrbaren Lkw: Bauarten mit Maßen und Leergewicht. Die Modelle stehen in trucks.js und ladung.js.
// front = Bug vor dem Königszapfen, axleBack = Königszapfen bis Achsmitte, hitch = Sattelkupplung vor der Antriebsachse
const ART = {
  curtain: { name: 'Planenauflieger', len: 13.6, front: 1.6, axleBack: 7.7, leer: 6400 },
  kuehl: { name: 'Kühlauflieger', len: 13.6, front: 1.6, axleBack: 7.7, leer: 8200 },
  container: { name: 'Containerauflieger', len: 13.15, front: 1.4, axleBack: 7.7, leer: 8900 },
  tank: { name: 'Tankauflieger', len: 12.95, front: 1.3, axleBack: 7.7, leer: 6900 },
  mulde: { name: 'Kippmulde', len: 11.1, front: 1.5, axleBack: 6.9, leer: 5600 },
  flach: { name: 'Plateauauflieger', len: 13.6, front: 1.6, axleBack: 7.7, leer: 6200 },
  tief: { name: 'Tieflader', len: 13.6, front: 1.6, axleBack: 7.7, leer: 9800 },
  tipper: { name: 'Kippauflieger', len: 13.2, front: 1.3, axleBack: 9.3, leer: 8500 },
};
export const artName = (k) => (ART[k] || ART.curtain).name;
// o: { farbe, text: [Name, Zeile], schrift: [r, g, b], ladung: Motiv auf offenen Aufliegern }
export function anhaenger(kind, o = {}) {
  const A = ART[kind] || ART.curtain; return { kind: ART[kind] ? kind : 'curtain', len: A.len, front: A.front, axleBack: A.axleBack, leer: A.leer, color: o.farbe || '#1c2f5c', text: [...(o.text || ['', '']), o.schrift || [0.86, 0.86, 0.84]], ladung: o.ladung || '' };
}
// Datenblatt mit anderem Zug: liste = Auflieger ([] = nur die Zugmaschine), fracht = Ladung je Auflieger in kg.
// Lkw mit mehreren Anhängern (Road Train) ziehen den Auflieger so oft, wie es im Datenblatt steht; dahinter läuft jeweils ein Dolly
export function zug(spec, liste, fracht = 0) {
  const T = spec.truck; if (!T) return spec; const n = liste.length ? T.trailers.length : 0, all = [];
  for (let i = 0; i < n; i++) all.push({ ...liste[i % liste.length], ...(i ? { dolly: T.trailers[i].dolly || 3.8 } : { hitch: T.trailers[0].hitch }) });
  const mass = T.leer + all.reduce((m, t) => m + (t.leer || 7000) + fracht + (t.dolly ? 2500 : 0), 0);
  return { ...spec, mass, wf: n ? spec.wf : T.solo, truck: { ...T, trailers: all } };
}
