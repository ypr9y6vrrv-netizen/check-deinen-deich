// Abgestellte Züge und Güterwagen auf Neben- und Abstellgleisen. Fest je Gleis (aus der Lage ausgelost), keine Bewegung.
import { CAR_SPECS, freightMake } from './fleet.js';
import { pickTrain, stationAt } from './service.js';

const hash = (a, b, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// Wagen auf einem Abstellgleis aufreihen. tr: { pts (x, y, z lokal), len, kind, free: [x, z, w …] freizuhaltende Übergänge }
// geo(x, z) → { lat, lon }
export function fillTrack(tr, ox, oz, geo) {
  const p = tr.pts, n = p.length / 3, cum = new Float64Array(n); for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(p[i * 3] - p[i * 3 - 3], p[i * 3 + 2] - p[i * 3 - 1]); const L = cum[n - 1];
  const s0 = Math.round(p[0] + ox), s1 = Math.round(p[2] + oz); let k = 0; const rnd = () => hash(s0, s1, ++k); if (rnd() > (tr.kind === 0 ? 0.56 : 0.5)) return [];
  const at = (d) => { let i = 0; while (i < n - 2 && cum[i + 1] < d) i++; const t = Math.max(0, Math.min(1, (d - cum[i]) / (cum[i + 1] - cum[i] || 1))); return [p[i * 3] + (p[i * 3 + 3] - p[i * 3]) * t, p[i * 3 + 1] + (p[i * 3 + 4] - p[i * 3 + 1]) * t, p[i * 3 + 2] + (p[i * 3 + 5] - p[i * 3 + 2]) * t]; };
  // Zugbildung: Triebzüge der Region oder eine Wagengruppe ohne Lok
  const g = geo(p[0] + ox, p[2] + oz), S = tr.kind === 0 ? stationAt(g.lat, g.lon, 1.1) : null, goods = tr.kind === 0 && rnd() < (S && S.cat <= 4 ? 0.04 : 0.6); let list; if (goods) list = freightMake(false, 22)(rnd()).slice(1); else { const M = pickTrain(tr.kind, { lat: Math.round(g.lat * 40) / 40, lon: Math.round(g.lon * 26) / 26, hour: 12 }, { rule: 0, diesel: 0, tunnel: 1 }, rnd); if (M.long) return []; list = M.make(rnd()); }
  const max = Math.min(L - 16, 330), fit = []; let len = 0; for (const w of list) { const s = CAR_SPECS[w.t]; if (!s) return []; const add = s.L + (s.gap ?? 0.5); if (len + add > max) { if (!goods) return whole(); break; } fit.push(w); len += add; }
  return place(fit, len);
  // Triebzüge nur vollständig: sonst eine kürzere Einheit (bis zum ersten Endwagen)
  function whole() { const e = list.findIndex((w, i) => i && w.flip); if (e < 0) return []; const u = list.slice(0, e + 1); let l = 0; for (const w of u) l += CAR_SPECS[w.t].L + (CAR_SPECS[w.t].gap ?? 0.5); return l > max ? [] : place(u, l); }
  function place(cars, tot) {
    if (!cars.length) return []; let d = 8 + rnd() * Math.max(0, L - 16 - tot); const o = [];
    for (const w of cars) {
      const s = CAR_SPECS[w.t], a = at(d + s.L / 2 - s.pv), b = at(d + s.L / 2 + s.pv); let hx = a[0] - b[0], hz = a[2] - b[2]; const l = Math.hypot(hx, hz) || 1; hx /= l; hz /= l; d += s.L + (s.gap ?? 0.5);
      const x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2; let clear = true; for (let i = 0; i < tr.free.length; i += 3) if (Math.abs((tr.free[i] - x) * hx + (tr.free[i + 1] - z) * hz) < s.L / 2 + tr.free[i + 2] + 4 && Math.abs((tr.free[i] - x) * hz - (tr.free[i + 1] - z) * hx) < 6) clear = false;
      if (!clear) { if (goods) continue; return []; }
      o.push({ t: w.t, flip: !!w.flip, L: s.L, pv: s.pv, x: x + ox, y: (a[1] + b[1]) / 2, z: z + oz, hx, hz, pitch: Math.atan2(a[1] - b[1], l) });
    }
    return o;
  }
}
