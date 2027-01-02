// Fahrzeugpark: reale Baureihen (gerundete öffentliche Maße) mit Wagenfolgen. Welche Züge wo fahren, entscheidet service.js.
// Spec-Felder siehe stock.js. Farben als sRGB-Hex.
import { CAR_SPECS, emuSet, railbusSet, loco, coach, pushPull, dostoEmu, WAGONS, LIVERY } from './rolling.js';
export { CAR_SPECS } from './rolling.js';
export { CITIES, DEFAULT_PAL, cityAt, paletteAt, countryAt } from './cities.js';

const RED = '#c8102e', GREY_ROOF = '#8f9399', DARKSK = '#34373b', WHITE = '#f1f1ee', DOOR = '#e3e4e2';
const reg = (s) => { for (const k of Object.keys(s)) CAR_SPECS[s[k].id] = s[k]; };

// ---------------------------------------------------------------- S-Bahn Hamburg (Stromschiene)
function sbahnCars(o) {
  const base = {
    W: o.W, H: o.H, floor: o.floor, skirt: 0.62, rs: 0.78, gap: 0.55, bellows: true, bands: [[o.floor, DARKSK], [o.sill, RED, 1], [o.top, RED, 1, true]], roof: GREY_ROOF, endCol: '#303236', noseCol: RED,
    win: [[o.sill + 0.12, o.top - 0.1]], bay: 1.5, pillar: 0.32, pillarCol: RED, doors: { n: 3, w: 1.3, y1: 3.02, col: DOOR }, ac: [], pv: o.pv, margins: [1.5, 0.5], strips: [[o.floor, o.floor + 0.14, DOOR]],
  };
  const cab = { ...base, id: o.id + 'c', L: o.Lc, nose: o.nose, margins: [1.7, 0.5], ac: [o.Lc * 0.2], roofBox: [[o.Lc * 0.1, 2.0]], lamps: { w: [[-0.72, 1.3, 0.3], [0.72, 1.3, 0.3], [0, o.top + 0.25, 0.26]], r: [[-0.72, 1.3, 0.28], [0.72, 1.3, 0.28]] } };
  return { cab, mid: { ...base, id: o.id + 'm', L: o.Lm, margins: [0.9, 0.9], ac: [-o.Lm * 0.2, o.Lm * 0.2] } };
}
reg(sbahnCars({ id: 'hh474', W: 3.0, H: 3.75, floor: 1.02, sill: 1.86, top: 2.98, Lc: 22.4, Lm: 21.6, pv: 7.8, nose: { len: 1.5, tipW: 0.86, tipH: 0.9, curve: 2.2 } }));
reg(sbahnCars({ id: 'hh490', W: 3.0, H: 3.75, floor: 1.02, sill: 1.86, top: 2.98, Lc: 22.8, Lm: 21.8, pv: 7.9, nose: { len: 2.6, tipW: 0.7, tipH: 0.8, curve: 1.9 } }));

// ---------------------------------------------------------------- U-Bahn
function metroCars(o) {
  const base = {
    W: o.W, H: o.H, floor: o.floor, skirt: o.floor - 0.42, rs: 0.62, gap: 0.45, bellows: true, bands: [[o.floor, DARKSK], [o.sill, o.lower, 1], [o.top, o.upper, 1, true]], roof: '#8a8e93', endCol: '#2c2e32', noseCol: o.lower,
    win: [[o.sill + 0.1, o.top - 0.08]], bay: 1.25, pillar: 0.26, pillarCol: o.upper, doors: { n: o.doors, w: 1.3, y1: o.floor + 1.98, col: o.door }, pv: o.pv, margins: [1.3, 0.4],
  };
  const cab = { ...base, id: o.id + 'c', L: o.Lc, nose: o.nose, margins: [1.4, 0.4], ac: [], roofBox: [[0, 2.2]], lamps: { w: [[-0.78, 1.15, 0.28], [0.78, 1.15, 0.28]], r: [[-0.78, 1.15, 0.26], [0.78, 1.15, 0.26]] } };
  return { cab, mid: { ...base, id: o.id + 'm', L: o.Lm, margins: [0.7, 0.7], roofBox: [[0, 2.2]] } };
}
reg(metroCars({ id: 'hhDT5', W: 2.6, H: 3.45, floor: 1.0, sill: 1.82, top: 2.95, lower: '#d9dcde', upper: '#d9dcde', door: RED, doors: 2, Lc: 13.6, Lm: 12.8, pv: 4.5, nose: { len: 1.6, tipW: 0.74, tipH: 0.9, curve: 1.9 } }));
reg(metroCars({ id: 'hhDT4', W: 2.58, H: 3.37, floor: 1.0, sill: 1.82, top: 2.92, lower: '#f2f2f0', upper: '#f2f2f0', door: RED, doors: 2, Lc: 13.4, Lm: 12.6, pv: 4.4, nose: { len: 0.9, tipW: 0.9, tipH: 0.95, curve: 2 } }));

// ---------------------------------------------------------------- Fernverkehr: ICE 4 (412), ICE 3 (403/407/408), ICE T (411), ICE 1 (401)
function iceCars(o) {
  const S = o.stripe || RED, body = o.body || WHITE;
  const base = {
    W: o.W, H: o.H, floor: 1.05, skirt: 0.5, rs: 0.95, crown: 0.1, gap: 0.5, bellows: true, bands: [[1.05, body, 1], [1.45, body, 1], [1.72, S, 1], [o.top, body, 1, true]], roof: '#b9bcc0', endCol: '#2c2e32', noseCol: body,
    win: [[1.88, o.top - 0.12]], strip: true, bay: 2.7, pillar: 0.3, pillarCol: body, doors: { n: 2, w: 1.0, y1: 3.0, col: '#e4e5e4' }, pv: o.pv, margins: [2.4, 2.4], wireY: 5.5,
  };
  const cab = { ...base, id: o.id + 'c', L: o.Lc, nose: o.nose, margins: [1.6, 2.0], pan: [], ac: [o.Lc * 0.2], pv: o.pvc ?? o.pv, bands: [[1.05, body, 1], [1.45, body, 1], [1.72, o.cab || S, 1], [o.top, body, 1, true]],
    lamps: { w: [[-0.8, 1.2, 0.3], [0.8, 1.2, 0.3], [0, 1.6, 0.2]], r: [[-0.8, 1.2, 0.28], [0.8, 1.2, 0.28]] } };
  return { cab, mid: { ...base, id: o.id + 'm', L: o.Lm, ac: [-4, 4] }, pan: { ...base, id: o.id + 'p', L: o.Lm, ac: [-7.5], pan: [3.5] } };
}
const GREEN = '#4f9d2f';
reg(iceCars({ id: 'ice4', W: 2.85, H: 3.9, top: 3.0, pv: 9.9, Lc: 28.6, Lm: 28.0, cab: GREEN, nose: { len: 6.0, tipW: 0.62, tipH: 0.72, curve: 1.8, rake: 2.6, bulge: 0.55, mask: 1.9 } }));
reg(iceCars({ id: 'ice3', W: 2.95, H: 3.89, top: 3.0, pv: 9.0, Lc: 25.8, Lm: 24.8, cab: GREEN, nose: { len: 7.6, tipW: 0.46, tipH: 0.56, curve: 1.75, rake: 3.4, bulge: 0.7, mask: 2.4 } }));
reg(iceCars({ id: 'icet', W: 2.85, H: 3.86, top: 3.0, pv: 9.5, Lc: 27.4, Lm: 25.9, nose: { len: 6.6, tipW: 0.5, tipH: 0.58, curve: 1.75, rake: 3.0, bulge: 0.65, mask: 2.2 } }));
reg(iceCars({ id: 'ice1', W: 3.02, H: 3.84, top: 3.0, pv: 9.5, Lc: 26.4, Lm: 26.4, nose: { len: 5, tipW: 0.5, tipH: 0.6, curve: 1.7 } }));
reg(iceCars({ id: 'hst', W: 2.9, H: 3.9, top: 3.0, pv: 9.0, Lc: 25.0, Lm: 24.0, stripe: '#2f6fb5', body: '#e8ebee', nose: { len: 7.0, tipW: 0.46, tipH: 0.56, curve: 1.75, rake: 3.2, bulge: 0.7, mask: 2.4 } }));
CAR_SPECS.ice1t = {   // Triebkopf 401
  id: 'ice1t', L: 20.6, W: 3.02, H: 3.84, floor: 1.05, skirt: 0.5, rs: 0.95, crown: 0.1, pv: 5.7, gap: 0.5, bellows: true, bands: [[1.05, WHITE, 1], [1.45, WHITE, 1], [1.72, RED, 1], [3.0, WHITE, 1, true]], roof: '#b9bcc0', endCol: '#2c2e32', noseCol: WHITE,
  nose: { len: 5.2, tipW: 0.6, tipH: 0.62, curve: 1.8, rake: 2.2, bulge: 0.5, mask: 1.7 }, win: [], pan: [4.2], wireY: 5.5, vents: [[-1.5, 2.2, 2.0, 2.9], [3.4, 7.8, 2.0, 2.9]], roofBox: [[-1.4, 3.4]], lamps: { w: [[-0.85, 1.2, 0.3], [0.85, 1.2, 0.3], [0, 3.1, 0.2]], r: [[-0.85, 1.2, 0.28], [0.85, 1.2, 0.28]] },
};

// ---------------------------------------------------------------- Straßenbahnen und Stadtbahnen in den Farben der Stadt
const palStr = (p) => p.join('').replace(/#/g, '');
const lampsAt = (x, y) => ({ w: [[-x, y, 0.26], [x, y, 0.26]], r: [[-x, y, 0.24], [x, y, 0.24]] });
function tramBase(pal) {
  return { W: 2.4, H: 3.42, floor: 0.36, skirt: 0.2, rs: 0.46, gap: 0.42, bellows: true, bands: [[0.36, DARKSK], [0.98, pal[0], 1], [2.5, pal[1], 1, true]], roof: '#9a9ea3', endCol: '#2c2e32', noseCol: pal[0],
    win: [[1.04, 2.44]], bay: 1.45, pillar: 0.2, pillarCol: pal[1], uf: [], wireY: 5.62 };
}
// Niederflur-Gelenkwagen mit schwebenden Mittelteilen (Bauart Combino, Flexity, Avenio)
export function tramLow(pal, n) {
  const id = 'nf' + palStr(pal), D = pal[2] || pal[1];
  if (!CAR_SPECS[id + 'c']) {
    const b = tramBase(pal); reg({
      c: { ...b, id: id + 'c', L: 5.9, pv: 1.5, bog: [0.5], nose: { len: 1.4, tipW: 0.78, tipH: 0.84, curve: 1.9 }, margins: [1.5, 0.25], roofBox: [[0.9, 2.2]], lamps: lampsAt(0.76, 0.86) },
      m: { ...b, id: id + 'm', L: 8.3, pv: 3.9, bog: [], doors: { n: 2, at: [-2.2, 2.2], w: 1.3, y1: 2.42, col: D }, margins: [0.3, 0.3], roofBox: [[-1.6, 2.6], [1.8, 2.0]] },
      b: { ...b, id: id + 'b', L: 4.0, pv: 1.2, bog: [0], margins: [0.3, 0.3], pan: [0.2] },
    });
  }
  const o = [{ t: id + 'c' }]; for (let i = 0; i < n; i++) { if (i) o.push({ t: id + 'b' }); o.push({ t: id + 'm' }); } o.push({ t: id + 'c', flip: true }); return o;
}
// Gelenkwagen mit gleich langen Teilen (Bauart GT6N, Variobahn, NGT)
export function tramThree(pal) {
  const id = 'gt' + palStr(pal), D = pal[2] || pal[1];
  if (!CAR_SPECS[id + 'c']) {
    const b = { ...tramBase(pal), W: 2.3, H: 3.35 }; reg({
      c: { ...b, id: id + 'c', L: 9.0, pv: 2.4, bog: [0.4], nose: { len: 1.0, tipW: 0.86, tipH: 0.9, curve: 2 }, margins: [1.4, 0.3], doors: { n: 2, at: [-1.6, 2.7], w: 1.25, y1: 2.42, col: D }, roofBox: [[0.6, 3.0]], lamps: lampsAt(0.74, 0.8) },
      m: { ...b, id: id + 'm', L: 8.4, pv: 2.4, bog: [0], doors: { n: 2, at: [-2.6, 2.6], w: 1.25, y1: 2.42, col: D }, margins: [0.3, 0.3], pan: [0.6], roofBox: [[-2.2, 2.0]] },
    });
  }
  return [{ t: id + 'c' }, { t: id + 'm' }, { t: id + 'c', flip: true }];
}
// Hochflur-Stadtbahn (Bauart B-Wagen, K 5000, TW 6000; Stuttgart DT 8 mit langen Wagen)
export function stadtbahn(pal, long, k) {
  const id = 'hf' + (long ? 'l' : '') + palStr(pal), D = pal[2] || pal[1], L = long ? 19.0 : 13.9;
  if (!CAR_SPECS[id + 'c']) {
    const b = { W: 2.65, H: 3.62, floor: 0.98, skirt: 0.5, rs: 0.55, gap: 0.45, bellows: true, bands: [[0.98, DARKSK], [1.78, pal[0], 1], [2.98, pal[1], 1, true]], roof: '#92969b', endCol: '#2c2e32', noseCol: pal[0], win: [[1.84, 2.92]], bay: 1.6, pillar: 0.2, pillarCol: long ? '#22252a' : pal[1],
      doors: { n: long ? 3 : 2, w: 1.3, y1: 2.98, col: D }, wireY: 5.62, nose: { len: 1.3, tipW: 0.82, tipH: 0.86, curve: 2 }, margins: [1.6, 0.4], roofBox: [[L * 0.1, 2.6]], lamps: lampsAt(0.82, 1.3) };
    const front = -L / 2 + (long ? 3.6 : 3.0), jt = long ? L / 2 - 3.4 : L / 2 + 0.22;
    reg({ c: { ...b, id: id + 'c', L, pv: long ? 6.0 : 4.6, bog: [front, jt], pan: [L * 0.3] }, z: { ...b, id: id + 'z', L, pv: long ? 6.0 : 4.6, bog: long ? [front, jt] : [front] } });
  }
  const o = []; for (let i = 0; i < k; i++) o.push({ t: id + 'c' }, { t: id + 'z', flip: true }); return o;
}
// Zweisystem-Stadtbahn (Karlsruher Modell): fährt auf der Straße und auf der Eisenbahn
export function tramTrain(pal, k) {
  const id = 'tt' + palStr(pal), D = pal[2] || pal[1];
  if (!CAR_SPECS[id + 'c']) {
    const b = { W: 2.65, H: 3.7, floor: 0.56, skirt: 0.34, rs: 0.55, gap: 0.45, bellows: true, bands: [[0.56, DARKSK], [1.3, pal[0], 1], [2.78, pal[1], 1, true]], roof: '#92969b', endCol: '#2c2e32', noseCol: pal[0], win: [[1.38, 2.7]], bay: 1.6, pillar: 0.22, pillarCol: pal[1], wireY: 5.5 };
    reg({ c: { ...b, id: id + 'c', L: 13.6, pv: 4.6, bog: [-3.8, 7.0], nose: { len: 1.6, tipW: 0.8, tipH: 0.84, curve: 1.9 }, margins: [1.7, 0.4], doors: { n: 2, at: [-1.6, 3.6], w: 1.3, y1: 2.6, col: D }, roofBox: [[0.6, 3.2]], lamps: lampsAt(0.82, 1.0) },
      z: { ...b, id: id + 'z', L: 13.6, pv: 4.6, bog: [-3.8, 7.0], nose: { len: 1.6, tipW: 0.8, tipH: 0.84, curve: 1.9 }, margins: [1.7, 0.4], doors: { n: 2, at: [-1.6, 3.6], w: 1.3, y1: 2.6, col: D }, roofBox: [[0.6, 3.2]], lamps: lampsAt(0.82, 1.0) },
      m: { ...b, id: id + 'm', L: 8.8, pv: 3.9, bog: [], doors: { n: 1, at: [0], w: 1.3, y1: 2.6, col: D }, margins: [0.4, 0.4], pan: [1.6], roofBox: [[-2.2, 2.4]] } });
  }
  const o = []; for (let i = 0; i < k; i++) o.push({ t: id + 'c' }, { t: id + 'm' }, { t: id + 'z', flip: true }); return o;
}
// U-Bahn: size 0 Kleinprofil (2,3 m), 1 Großprofil (2,65 m), 2 breite Wagen (2,9 m: München, Nürnberg)
export function metroSet(pal, size, pairs) {
  const id = 'mt' + size + palStr(pal), W = [2.36, 2.65, 2.9][size];
  if (!CAR_SPECS[id + 'c']) reg(metroCars({ id, W, H: [3.2, 3.45, 3.55][size], floor: [0.9, 0.95, 1.05][size], sill: 1.84, top: 2.9, lower: pal[0], upper: pal[0], door: pal[1], doors: 3, Lc: [12.8, 16.4, 18.4][size], Lm: [12.6, 16.2, 18.2][size], pv: [4.0, 5.5, 6.3][size], nose: { len: 0.9, tipW: 0.88, tipH: 0.94, curve: 2 } }));
  const o = []; for (let i = 0; i < pairs; i++) o.push({ t: id + 'c' }, { t: id + 'c', flip: true }); return o;
}

// ---------------------------------------------------------------- Zugbildung aus Rezepten: „Form.Farbe.Anzahl“
const rep = (u, n) => { const o = []; for (let i = 0; i < n; i++) o.push(...u); return o; };
const unit3 = (id) => [{ t: id + 'c' }, { t: id + 'm' }, { t: id + 'c', flip: true }];
const OPERATOR = { db: 'DB Regio', dbd: 'DB Regio', lnvg: 'metronom/NWB', erixx: 'erixx', enno: 'enno', nahsh: 'NAH.SH', akn: 'AKN', odeg: 'ODEG', neb: 'NEB', rrx: 'RRX', eurobahn: 'eurobahn', natex: 'National Express', vias: 'VIAS', wfb: 'WestfalenBahn', hlb: 'HLB', cantus: 'cantus', vlexx: 'vlexx',
  bwegt: 'bwegt', brb: 'BRB', agilis: 'agilis', arverio: 'Arverio', alex: 'alex', vogtland: 'Vogtlandbahn', trilex: 'trilex', mrb: 'MRB', abellio: 'Abellio', eb: 'Erfurter Bahn', smd: 'S-Bahn Mitteldeutschland', sbh: 'S-Bahn Hannover', sst: 'S-Bahn Stuttgart', oebb: 'ÖBB', sbb: 'SBB', welt: '' };
const DIESEL = { lint: 1, desiro: 1, rs1: 1, dostod: 1 };
// Wagenfolge zu einem Rezept; r = Zufallszahl (Doppeltraktion, Lok vorn oder hinten)
export function consist(rec, r) {
  const [form, liv, n] = rec.split('.'), k = +n || 0;
  if (form === 'dosto') return pushPull(loco(liv === 'lnvg' ? 'traxx' : r * 7 % 1 < 0.5 ? 'traxx' : 'vectron', liv === 'lnvg' ? 'lnvg' : 'db'), liv, k, r < 0.5);
  if (form === 'dostod') return pushPull(loco('br218', liv === 'lnvg' ? 'lnvg' : 'db'), liv, k, r < 0.5);
  if (form === 'kiss') return dostoEmu(liv, k);
  if (form === 'rs1') return railbusSet(liv, r < 0.4 ? 1 : r < 0.85 ? 2 : 3);
  if (form === 'zug') return [{ t: loco('vectron', 'blue') }, ...rep([{ t: coach(liv) }], k)];
  return emuSet(form, liv, k, r < 0.55 ? 1 : 2);
}
const cache = new Map();
const EXPRESS = { dosto: 1, dostod: 1, kiss: 1, desirohc: 1, zug: 1 };
// Regionalzug-Modell zu einem Rezept
export function regional(rec, sbahn) {
  const key = rec + (sbahn ? 's' : ''); let m = cache.get(key); if (m) return m; const [form, liv] = rec.split('.'), d = !!DIESEL[form];
  m = { label: (sbahn ? 'S-Bahn' : EXPRESS[form] ? 'Regional-Express' : 'Regionalbahn') + (OPERATOR[liv] ? ' ' + OPERATOR[liv].replace('S-Bahn ', '') : ''), kind: 0, on: 1, cls: sbahn ? 'S' : 'R', express: !sbahn && !!EXPRESS[form], every: !!sbahn, diesel: d, v: d ? 33 : sbahn ? 36 : 41, acc: d ? 0.55 : sbahn ? 0.9 : 0.7, brk: 0.85, make: (r) => consist(rec, r) };
  cache.set(key, m); return m;
}

// Güterzug: Ganzzüge (Container, Kessel, Kohle/Schotter, Autos) und gemischte Züge
const FLOK = ['cargo', 'cargo', 'cargo', 'grey', 'blue', 'black', 'green', 'oebb', 'sbb'];
export function freightMake(diesel, max = 22) {
  return (r) => {
    const h = (k) => { const v = Math.sin((r + k * 0.371) * 12.9898) * 43758.5453; return v - Math.floor(v); }, n = Math.round((diesel ? 6 : 12) + h(1) * (diesel ? 6 : max - 12)), o = [{ t: diesel ? loco('br218', 'cargo') : loco(h(2) < 0.6 ? 'traxx' : h(2) < 0.9 ? 'vectron' : 'taurus', FLOK[Math.floor(h(3) * FLOK.length)]) }], kind = h(4);
    for (let i = 0; i < n; i++) { const q = Math.floor(h(10 + i) * 100), t = kind < 0.42 ? (q < 8 ? WAGONS.empty() : WAGONS.cont(q % 6)) : kind < 0.56 ? WAGONS.tank(Math.floor(h(5) * 3)) : kind < 0.68 ? WAGONS.hopper(Math.floor(h(5) * 2)) : kind < 0.78 ? WAGONS.autos(q % 4) : [WAGONS.wall(q % 3), WAGONS.open(q % 3), WAGONS.tank(q % 3), WAGONS.wall(q % 3), WAGONS.cont(q % 6)][q % 5]; o.push({ t }); }
    return o;
  };
}

// ---------------------------------------------------------------- feste Modelle. on: Gleisarten, die der Zug befahren darf (Bitmaske: 1 Fernbahn, 2 S-/Stadtbahn, 4 U-Bahn, 8 Straßenbahn)
const L = (label, v, cls, make, o = {}) => ({ label, kind: 0, on: 1, cls, long: true, v, acc: 0.5, brk: 0.7, make, ...o });
const ice = (id, n, pans) => { const o = [{ t: id + 'c' }]; for (let i = 1; i < n - 1; i++) o.push({ t: pans.includes(i) ? id + 'p' : id + 'm' }); o.push({ t: id + 'c', flip: true }); return o; };
export const MODELS = {
  hh474: { label: 'S-Bahn Hamburg ET 474', kind: 1, on: 3, cls: 'S', v: 33, acc: 0.95, brk: 1.0, every: true, make: (r) => rep(unit3('hh474'), r < 0.55 ? 2 : r < 0.85 ? 1 : 3) },
  hh490: { label: 'S-Bahn Hamburg ET 490', kind: 1, on: 3, cls: 'S', v: 33, acc: 1.0, brk: 1.0, every: true, make: (r) => rep(unit3('hh490'), r < 0.5 ? 2 : r < 0.8 ? 1 : 3) },
  be481: { label: 'S-Bahn Berlin BR 481', kind: 1, on: 2, cls: 'S', v: 28, acc: 1.0, brk: 1.0, every: true, make: (r) => rep(emuSet('et481', 'sbb1', 0), r < 0.6 ? 3 : 4) },
  be483: { label: 'S-Bahn Berlin BR 483/484', kind: 1, on: 2, cls: 'S', v: 28, acc: 1.0, brk: 1.0, every: true, make: (r) => emuSet('et483', 'sbb1', 2, r < 0.5 ? 1 : 2) },
  hhDT5: { label: 'U-Bahn Hamburg DT5', kind: 2, on: 4, cls: 'U', v: 22, acc: 1.1, brk: 1.2, every: true, make: (r) => rep(unit3('hhDT5'), r < 0.6 ? 2 : 3) },
  hhDT4: { label: 'U-Bahn Hamburg DT4', kind: 2, on: 4, cls: 'U', v: 22, acc: 1.0, brk: 1.1, every: true, make: (r) => rep(unit3('hhDT4'), r < 0.6 ? 2 : 1) },
  ice4: L('ICE 4 (BR 412)', 48, 'ICE', (r) => ice('ice4', r < 0.55 ? 12 : 7, r < 0.55 ? [2, 9] : [2, 4])),
  ice3: L('ICE 3 (BR 403/407/408)', 51, 'ICE', (r) => rep(ice('ice3', 8, [2, 5]), r < 0.7 ? 1 : 2), { acc: 0.55, brk: 0.75 }),
  icet: L('ICE T (BR 411)', 46, 'ICE', (r) => ice('icet', r < 0.7 ? 7 : 5, [1])),
  ice1: L('ICE 1 (BR 401)', 48, 'ICE', () => [{ t: 'ice1t' }, ...rep([{ t: 'ice1m' }], 9), { t: 'ice1t', flip: true }]),
  hst: L('Hochgeschwindigkeitszug', 50, 'ICE', (r) => ice('hst', r < 0.5 ? 8 : 10, [2, 6])),
  ic1: L('Intercity (BR 101)', 44, 'IC', (r) => [{ t: loco('br101', 'db') }, ...rep([{ t: coach('ic') }], 6 + Math.floor(r * 4))]),
  ic2: L('Intercity 2', 42, 'IC', (r) => pushPull(loco('traxx', 'ic'), 'ic', 4, r < 0.5)),
  flix: L('FlixTrain', 44, 'IC', (r) => [{ t: loco(r < 0.5 ? 'vectron' : 'taurus', 'flix') }, ...rep([{ t: coach('flix') }], 7 + Math.floor(r * 3))]),
  railjet: L('Railjet', 46, 'IC', () => [{ t: loco('taurus', 'railjet') }, ...rep([{ t: coach('railjet') }], 7)]),
  sbbic: L('IC (SBB)', 44, 'IC', (r) => (r < 0.5 ? [{ t: loco('taurus', 'sbb') }, ...rep([{ t: coach('sbb') }], 7)] : dostoEmu('sbb', 6))),
  cargo: L('Güterzug', 25, 'G', freightMake(false), { long: false, freight: true, acc: 0.16, brk: 0.5 }),
  cargod: L('Güterzug (Diesellok 218)', 21, 'G', freightMake(true), { long: false, freight: true, diesel: true, acc: 0.18, brk: 0.5 }),
  re146: null, regio: null,
};
LIVERY.sbb1 = { lo: '#8f1d22', up: '#dfa53a', door: '#8f1d22', nose: '#8f1d22' };
LIVERY.ic = { lo: WHITE, up: WHITE, door: '#d9dbdc', nose: WHITE, strip: [[0.55, 0.95, RED]] };
MODELS.re146 = regional('dosto.db.4'); MODELS.regio = regional('flirt.db.2');

// Nahverkehr einer Stadt: Straßenbahn (3), U-Bahn (2), Stadtbahn auf eigenem Gleis (1)
const TT = { ka: 1, hn: 1, ks: 1, sb: 1, ch: 1, nh: 1 };
export function genericModel(kind, pal) {
  const name = pal.name ? ' ' + pal.name : '', T = pal.tram, tram = (make, o) => ({ label: 'Straßenbahn' + name, kind, on: kind === 3 ? 8 : 2, cls: 'T', v: kind === 3 ? 15 : 20, acc: 1.1, brk: 1.3, every: true, make, ...o });
  if (pal.form === 'hf') return tram((r) => stadtbahn(T, pal.id === 'st', r < 0.6 ? 2 : 1), { label: 'Stadtbahn' + name, on: 14, v: kind === 3 ? 17 : 20 });
  if (TT[pal.id] && kind !== 2) return tram((r) => (kind === 3 && r < 0.45 ? tramLow(T, 3) : tramTrain(T, r > 0.8 ? 2 : 1)), { on: 11 });
  if (kind === 3) return tram((r) => (r < 0.36 ? tramThree(T) : tramLow(T, r < 0.75 ? 2 : 3)), { on: 8 });
  if (kind === 1 && !pal.id) return tram((r) => stadtbahn(T, false, r < 0.6 ? 2 : 1), { label: 'Stadtbahn', on: 14 });
  const size = pal.id === 'mu' || pal.id === 'nu' ? 2 : 1;
  return { label: 'U-Bahn' + name, kind, on: kind === 1 ? 6 : pal.id === 'fr' ? 6 : 4, cls: 'U', v: 22, acc: 1.1, brk: 1.2, every: true, make: (r) => (pal.id === 'be' && r < 0.45 ? metroSet(pal.metro, 0, 4) : metroSet(pal.metro, size, pal.id === 'be' ? 3 : r < 0.5 ? 2 : 3)) };
}
