// Standorte der Blitzer: Säulen und Starenkästen an Hauptstraßen, Anhänger auf dem Land, Rotlicht-Blitzer an Ampeln.
// Die Kacheln kennen keine Blitzer; die Auswahl hängt nur von der Lage ab und ist deshalb auf jedem Rechner dieselbe.
import { hash32 } from '../shared/geo.js';

export const CAM_N = 11;   // Werte je Blitzer: Fuß x, y, z · gemessene Fahrtrichtung tx, tz · Messpunkt px, pz · Limit · Art · halbe Fahrbahnbreite · Seite
const GAP = 420;           // so weit stehen zwei Blitzer mindestens auseinander

// h: Hilfen aus buildRoadSigns (spot, along, side), c: { edges, nodes, signs, plots, wx0, wz0 }
export function placeRadar(h, { edges, nodes, signs, wx0, wz0 }) {
  const out = [], sites = [], far = (x, z, r) => sites.every(q => Math.hypot(q[0] - x, q[1] - z) > r), o = {};
  const clear = (x, z) => !signs.some(s => Math.abs(s.x - x) < 0.9 && Math.abs(s.z - z) < 0.9 && s.h < 4);
  const add = (e, s, dir, kind, tries) => {
    const p = h.spot(e, s, dir, h.side, tries); if (!p || !clear(p.x, p.z)) return false; const a = h.along(e, s, o), pr = e.prof, w = pr.width / 2;
    // Mitte des gemessenen Fahrbahnteils: eine Richtung bei Gegenverkehr, sonst die ganze Fahrbahn
    const off = pr.oneway ? 0 : w / 2; out.push(p.x, Math.min(p.y, p.road + 0.4), p.z, p.tx, p.tz, a.x + p.rx * off, a.z + p.rz * off, e.lim, kind, pr.oneway ? w : w / 2, h.side); sites.push([p.x, p.z]); return true;
  };
  // Ampeln: gemessen werden Rotlicht und Tempo
  for (const J of nodes) for (const q of J.ends) {
    const e = q.e, pr = e.prof; if ((q.atStart ? e.ctlA : e.ctlB) !== 1 || pr.rank < 5 || pr.rank > 7 || e.inner || e.brunnel || e.len < 60 || !e.lim || (pr.oneway && (pr.oneway === 1) === q.atStart)) continue;
    if (hash32(Math.round(wx0 + J.x), Math.round(wz0 + J.z), 611 + Math.round(Math.atan2(q.dz, q.dx) * 2)) > 0.045 || !far(J.x, J.z, GAP * 0.6)) continue;
    const d = ((q.atStart ? e.stopA : e.stopB) || q.trim || 3) + 8; for (const a of [d, d + 4, d + 8]) if (add(e, q.atStart ? a : e.len - a, q.atStart ? -1 : 1, 2, [0.5, 0.75, 1.2, 1.8])) break;
  }
  // Tempo: je 100 m Hauptstraße eine kleine Chance, nie kurz hinter einem Wechsel des Limits
  for (const e of edges) {
    const pr = e.prof; if (!e.lim || pr.ramp || e.brunnel || e.inner || pr.rank < 5 || pr.cls === 'raceway' || pr.slot === 5 || e.len < 95) continue;
    const w = pr.rank >= 8 ? 0.028 : pr.rank === 7 ? 0.026 : pr.rank === 6 ? 0.017 : 0.01, n = Math.floor(e.len / 100);
    for (let i = 0; i < n; i++) for (const dir of pr.oneway ? [pr.oneway] : [1, -1]) {
      const s = (i + 0.5) * e.len / n, a = h.along(e, s, o), X = Math.round(wx0 + a.x), Z = Math.round(wz0 + a.z); if (hash32(X, Z, 607 + dir) > w * (pr.oneway ? 1 : 0.5) || !far(a.x, a.z, GAP)) continue;
      const before = dir > 0 ? s : e.len - s, prev = dir > 0 ? e.limA : e.limB; if (before < 110 && (!prev || !prev.lim || prev.lim > e.lim)) continue;
      const kind = e.urb < 0.3 && pr.rank >= 6 ? 3 : hash32(X, Z, 613) < 0.6 ? 0 : 1; for (const d of [0, 6, -6, 12, -12]) if (add(e, s + d, dir, kind, kind === 3 ? [1.7, 2.2, 2.8] : [0.5, 0.75, 1.2, 1.8, 2.4])) break;
    }
  }
  return out;
}
