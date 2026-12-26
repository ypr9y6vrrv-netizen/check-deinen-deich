// Welcher Zug fährt wo? In Deutschland nach den Bahnhöfen der Umgebung (Produkte und Aufgabenträger, DB-Stationsdaten), sonst nach Land.
// Kein Fahrplan: die Anteile je Zuggattung sind geschätzt.
import { AUTHORITIES, LAT0, LON0, DLAT, DLON, DATA } from './bahnhoefe.js';
import { MODELS, genericModel, regional, paletteAt, countryAt } from './fleet.js';

// ---------------------------------------------------------------- Bahnhofstabelle
let ST = null;
function table() {
  if (ST) return ST; const raw = atob(DATA), n = raw.length / 5, lat = new Float32Array(n), lon = new Float32Array(n), mask = new Uint8Array(n), auth = new Uint8Array(n), cat = new Uint8Array(n), grid = new Map(), b = (i) => raw.charCodeAt(i);
  for (let i = 0, o = 0; i < n; i++, o += 5) {
    const hi = b(o) << 8 | b(o + 1), lo = b(o + 2) << 16 | b(o + 3) << 8 | b(o + 4); lat[i] = LAT0 + (hi >> 2) * DLAT; lon[i] = LON0 + ((hi & 3) << 12 | lo >> 12) * DLON; mask[i] = lo >> 8 & 15; auth[i] = lo >> 3 & 31; cat[i] = lo & 7;
    const k = Math.floor(lat[i] * 10) * 1000 + Math.floor(lon[i] * 6.5), l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]);
  }
  return (ST = { n, lat, lon, mask, auth, cat, grid });
}
const PR = Math.PI / 180;
function each(lat, lon, km, f) {
  const T = table(), r = Math.ceil(km / 11), a = Math.floor(lat * 10), b = Math.floor(lon * 6.5), c = Math.cos(lat * PR) * 111.2;
  for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const s of T.grid.get((a + i) * 1000 + b + j) || []) { const d = Math.hypot((T.lat[s] - lat) * 111.2, (T.lon[s] - lon) * c); if (d <= km) f(s, d, T); }
}
// Bahnhof an einer Stelle (bis 0,8 km): { mask: 1 ICE, 2 IC, 4 RE/RB, 8 S-Bahn; cat: 1 groß … 7 klein } oder null
export function stationAt(lat, lon, km = 0.8) {
  let best = null, bd = 1e9; each(lat, lon, km, (s, d, T) => { const q = d + T.cat[s] * 0.02; if (q < bd) { bd = q; best = { mask: T.mask[s], cat: T.cat[s] || 5, auth: AUTHORITIES[T.auth[s]], d }; } }); return best;
}
// Land eines Ortes: Die Umrisse sind auf etwa 1 km vereinfacht, deshalb entscheidet an der Grenze ein deutscher Bahnhof in der Nähe
export function landAt(lat, lon) { const c = countryAt(lat, lon); return c !== 'DE' && stationAt(lat, lon, 1.6) ? 'DE' : c; }

// ---------------------------------------------------------------- Regionalzüge je Aufgabenträger: „Form.Farbe.Anzahl*Gewicht“; e elektrisch, d Diesel
const NET = {
  BEG: ['dosto.db.4*3 kiss.db.2*2 flirt.brb.2*3 coradia.agilis.2*2 desirohc.arverio.2 flirt.arverio.2 talent2.db.2*2 coradia.db.2*2 zug.alex.6', 'rs1.agilis*2 lint.brb.0*2 desiro.db.0*2 rs1.vogtland lint.agilis.0'],
  NVBW: ['dosto.bwegt.4*2 flirt.bwegt.2*3 talent2.bwegt.2*3 mireo.bwegt.1*2 coradia.bwegt.2 flirt.arverio.2*2 dosto.db.4', 'rs1.bwegt*4 lint.bwegt.0*2 rs1.eb'],
  RMV: ['dosto.db.4*3 kiss.db.2*2 flirt.hlb.2*3 flirt.vias.1 talent2.db.2 coradia.db.2', 'lint.hlb.0*3 lint.vias.0*2 desiro.db.0'],
  VBB: ['kiss.odeg.2*2 desirohc.odeg.2*3 dosto.db.5*2 kiss.db.2 talent2.db.2*3 desirohc.db.2', 'lint.neb.0*3 desiro.neb.0*2 rs1.odeg*2'], 'VBB Berlin': ['kiss.odeg.2 desirohc.odeg.2*2 dosto.db.5*2 kiss.db.2 talent2.db.2', 'lint.neb.0*3 desiro.neb.0'],
  VRR: ['desirohc.rrx.2*3 flirt.eurobahn.2*2 talent2.natex.2*2 flirt.vias.2 dosto.db.5*2 et425.db.2', 'lint.db.0*3 lint.neb.0'],
  NASA: ['talent2.abellio.2*2 dosto.db.3*3 talent2.db.2*2 et425.db.2', 'lint.abellio.0*4'], TLBV: ['talent2.abellio.2*4 dosto.db.3', 'rs1.eb*4 lint.eb.0 desiro.db.0'],
  NWL: ['flirt.wfb.2*3 kiss.wfb.2 flirt.eurobahn.2*3 desirohc.rrx.2*2 dosto.db.4', 'lint.lnvg.0*3 lint.db.0*3 lint.hlb.0'],
  LNVG: ['dosto.lnvg.5*4 kiss.wfb.2 coradia.lnvg.2*2 flirt.lnvg.2 coradia.db.2 dosto.db.4', 'lint.erixx.0*3 lint.lnvg.0*3 lint.enno.0 dostod.lnvg.4'], SUBV: ['coradia.lnvg.2*4 dosto.lnvg.5*2 dosto.db.4', 'lint.lnvg.0'],
  'ZÖPNV Süd': ['flirt.db.2*3 et425.db.2*2 mireo.db.1*2 dosto.db.4', 'lint.vlexx.0*4 desiro.db.0*2'], 'ZVRP Nord': ['flirt.db.2*3 desirohc.vias.1 dosto.db.4 flirt.hlb.2', 'lint.db.0*4 lint.hlb.0'],
  VMV: ['flirt.db.2*3 talent2.db.2*2 dosto.db.4*2 desirohc.odeg.1*2', 'lint.db.0 desiro.db.0 rs1.odeg*2'], 'go.R': ['desirohc.rrx.2*3 dosto.db.5*2 desirohc.vias.1*2 flirt.natex.2 et425.db.2', 'lint.db.0*4'],
  'NAH.SH': ['dosto.nahsh.4*2 kiss.nahsh.2*3 flirt.nahsh.1*3 dosto.db.4', 'lint.nahsh.0*4 lint.akn.0*2 flirt.nahsh.1'], BWVI: ['dosto.lnvg.5*4 kiss.nahsh.2*3 flirt.nahsh.1*2 dosto.db.5*2', 'lint.akn.0*3 lint.erixx.0'],
  VVO: ['dosto.db.4*3 talent2.db.2*2 coradia.mrb.2*2', 'desiro.trilex.0*2 desiro.mrb.0*3 desiro.db.0'], ZVNL: ['talent2.smd.2*2 dosto.db.4*2 coradia.mrb.2*3', 'lint.mrb.0*2 rs1.eb*2 desiro.db.0'], ZVON: ['dosto.db.4 desirohc.odeg.1', 'desiro.trilex.0*4 rs1.odeg*2'],
  VRStutt: ['dosto.bwegt.4 flirt.arverio.2*3 talent2.bwegt.2*2 dosto.db.4*2', 'rs1.bwegt*4'], ZPS: ['flirt.db.2*2 coradia.db.2*2 et425.db.2', 'lint.vlexx.0*3 desiro.db.0'], VMS: ['coradia.mrb.2*4 dosto.db.3', 'rs1.mrb*2 desiro.db.0*4'],
  NVV: ['flirt.cantus.2*3 flirt.hlb.2*2 dosto.db.4', 'lint.hlb.0*3 rs1.hlb'], RH: ['flirt.sbh.2*3 dosto.lnvg.5*3 coradia.enno.2 kiss.wfb.2', 'lint.erixx.0*3 lint.lnvg.0'], ZVV: ['coradia.mrb.2', 'rs1.vogtland*4 desiro.vogtland.0'], RVB: ['coradia.enno.2*4 dosto.db.4 kiss.wfb.2', 'lint.erixx.0*3 lint.db.0*2'],
  VRN: ['et425.db.2*3 mireo.db.1*2 dosto.db.4', 'rs1.bwegt lint.vlexx.0 desiro.db.0*2'], '': ['dosto.db.4*2 flirt.db.2*2 talent2.db.2', 'lint.db.0*2 desiro.db.0*2'],
  AT: ['desirohc.oebb.1*2 talent2.oebb.2*2 dosto.oebb.4*2', 'desiro.oebb.0*3'], CH: ['kiss.sbb.4*2 flirt.sbb.2*3', 'rs1.sbb'], other: ['flirt.welt.2*3 desirohc.welt.2*2 kiss.welt.2*2', 'lint.welt.0*3 desiro.welt.0'],
};
// S-Bahn auf Eisenbahngleisen (Hamburg und Berlin haben eigene Gleise mit eigenen Zügen)
const SBAHN = {
  mu: 'et423.db.2', st: 'et430.sst.2*3 et430.db.2 et423.db.2', fr: 'et430.db.2 et423.db.2', mz: 'et430.db.2 et423.db.2', wi2: 'et430.db.2 et423.db.2', da: 'et430.db.2 et423.db.2', ko: 'et423.db.2', bn: 'et423.db.2', du: 'et423.db.2 et430.db.2', es: 'et423.db.2 flirt.db.2', dg: 'et423.db.2', ob: 'et423.db.2', bo: 'et423.db.2 flirt.db.2',
  do: 'et423.db.2 flirt.db.2', wt: 'et423.db.2', nu: 'talent2.db.2 coradia.db.2', ha: 'flirt.sbh.2*3 et425.sbh.2', le: 'talent2.smd.2', hl: 'talent2.smd.2', dr: 'dosto.db.3', rn: 'mireo.db.1 et425.db.2', br: 'coradia.lnvg.2 flirt.lnvg.2', ro: 'talent2.db.2', mg: 'et425.db.2', fb: 'coradia.bwegt.1 mireo.bwegt.1',
  wi: 'desirohc.oebb.1 talent2.oebb.2', zu: 'kiss.sbb.4 flirt.sbb.2', '': 'et425.db.2',
};
const parsed = new Map();
function draw(txt, r) {
  let P = parsed.get(txt); if (!P) { P = { l: txt.split(' ').map(s => { const [rec, w] = s.split('*'); return [rec, +w || 1]; }), t: 0 }; for (const x of P.l) P.t += x[1]; parsed.set(txt, P); }
  let q = r * P.t; for (const [rec, w] of P.l) { q -= w; if (q < 0) return rec; } return P.l[0][0];
}

// ---------------------------------------------------------------- Angebot an einem Ort (je Rasterfeld gemerkt)
const local = new Map();
function offer(lat, lon) {
  const k = Math.round(lat * 40) * 10000 + Math.round(lon * 26); let o = local.get(k); if (o) return o; if (local.size > 200) local.clear();
  lat = Math.round(lat * 40) / 40; lon = Math.round(lon * 26) / 26;   // Mitte des Felds: für alle Mitspieler dasselbe Angebot
  o = { land: landAt(lat, lon), auth: '', ice: false, ic: false, s: false, re: false, city: paletteAt(lat, lon) };
  if (o.land === 'DE') { let bd = 1e9; each(lat, lon, 36, (s, d, T) => { const m = T.mask[s]; if (m & 1 && d < 36) o.ice = true; if (m & 2 && d < 30) o.ic = true; if (m & 8 && d < 5) o.s = true; if (m & 4 && d < 14) o.re = true; if (d < bd && T.auth[s]) { bd = d; o.auth = AUTHORITIES[T.auth[s]]; } }); if (!NET[o.auth]) o.auth = ''; }
  else { o.ice = o.ic = o.re = true; o.auth = o.land; o.s = o.land === 'CH' || o.land === 'AT' ? !!o.city.id : false; }
  local.set(k, o); return o;
}

const nah = new Map();
function city(kind, pal) { const k = kind + (pal.id || '-'); let m = nah.get(k); if (!m) nah.set(k, m = genericModel(kind, pal)); return m; }

// Zug für ein Gleis auslosen. e: Kante (kind, tunnel, diesel, rule ≠ 0 bei zweigleisigen Strecken), c: { lat, lon, hour }
export function pickTrain(kind, c, e, rnd = Math.random) {
  const lat = c ? c.lat : 0, lon = c ? c.lon : 0, r = rnd(), pal = paletteAt(lat, lon);
  if (kind === 2) return pal.id === 'hh' ? (r < 0.55 ? MODELS.hhDT5 : MODELS.hhDT4) : city(2, pal);
  if (kind === 3) return city(3, pal);
  if (kind === 1) return pal.id === 'ko2' ? regional('et430.db.2', true) : pal.id === 'hh' ? (r < 0.55 ? MODELS.hh474 : MODELS.hh490) : pal.id === 'be' || pal.id === 'po' ? (r < 0.62 ? MODELS.be481 : MODELS.be483) : city(1, pal);
  const o = offer(lat, lon), h = c ? c.hour : 12, night = h < 4.8 || h > 23, main = !!e && e.rule !== 0 && !e.diesel, tun = !!e && !!e.tunnel, N = NET[o.auth] || NET[''];
  if (e && e.diesel) return !tun && r < (night ? 0.3 : 0.08) ? MODELS.cargod : regional(draw(N[1], rnd()));
  const own = o.city.id === 'hh' || o.city.id === 'be', w = [o.s && !own ? (o.re ? 0.42 : 0.75) : 0, o.re || o.s ? 0.4 : 0.15, main && o.ic ? 0.07 : 0, main && o.ice ? 0.17 : 0, tun ? 0 : (main ? 0.17 : 0.07) * (night ? 3 : 1)];
  let q = r * (w[0] + w[1] + w[2] + w[3] + w[4]), k = 0; while (k < 4 && (q -= w[k]) >= 0) k++;
  if (k === 0) return regional(draw(SBAHN[o.city.id] || SBAHN[''], rnd()), true);
  if (k === 1) return regional(draw(N[0], rnd()));
  const u = rnd();
  if (k === 2) return o.land === 'CH' ? MODELS.sbbic : o.land === 'AT' ? MODELS.railjet : o.land === 'other' ? MODELS.hst : lat < 48.6 && lon > 11 && u < 0.35 ? MODELS.railjet : u < 0.42 ? MODELS.ic1 : u < 0.78 ? MODELS.ic2 : MODELS.flix;
  if (k === 3) return o.land === 'other' ? MODELS.hst : o.land === 'CH' && u < 0.7 ? MODELS.sbbic : o.land === 'AT' && u < 0.8 ? MODELS.railjet : u < 0.42 ? MODELS.ice4 : u < 0.72 ? MODELS.ice3 : u < 0.86 ? MODELS.ice1 : MODELS.icet;
  return MODELS.cargo;
}

// Hält ein Zug an diesem Bahnsteig? st: { len, info (Bahnhof oder null), land }
export function stopsAt(M, st, rnd = Math.random) {
  if (M.freight) return false; if (M.every) return true; const i = st.info, r = rnd();
  if (M.cls === 'ICE' || M.cls === 'IC') return st.land === 'DE' ? !!i && !!(i.mask & (M.cls === 'ICE' ? 1 : 3)) && r < 0.92 : st.len >= 150 && r < 0.6;
  if (i && !(i.mask & 4) && i.mask & 8) return false;                                   // reine S-Bahn-Station
  if (!M.express) return true; const c = i ? i.cat : 6; return c <= 4 ? true : r < (c === 5 ? 0.7 : 0.35);
}
