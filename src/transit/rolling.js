// Bauformen der Schienenfahrzeuge (Maße gerundet nach öffentlichen Datenblättern) und Farbschemata der Betreiber (vereinfacht,
// ohne Logos). Aus Form + Farbe entstehen die Wagen-Spezifikationen für stock.js; angelegt wird nur, was gebraucht wird.
export const CAR_SPECS = {};
const ROOF = '#8f9399', ENDC = '#303236', DARKSK = '#34373b', WHITE = '#f1f1ee', RED = '#c8102e';
const put = (s) => { if (!s.lamps) s.lamps = { w: [], r: [[-0.95, 1.55, 0.2], [0.95, 1.55, 0.2]] }; CAR_SPECS[s.id] = s; return s.id; };

// ---------------------------------------------------------------- Farbschemata: unten, oben (Fensterband), Türen, Stirn, Zierstreifen
export const LIVERY = {
  db: { lo: RED, up: RED, door: '#e3e4e2', strip: [[0, 0.16, '#d9dad7']] },
  dbd: { lo: RED, up: RED, door: '#b50e29', strip: [[0, 0.16, '#d9dad7']] },
  lnvg: { lo: '#0a4c96', up: WHITE, door: '#f5c400', nose: '#f5c400' },
  erixx: { lo: '#f5c400', up: WHITE, door: '#0a4c96', nose: '#f5c400' },
  enno: { lo: WHITE, up: WHITE, door: '#0a6fb8', nose: '#0a4c96', strip: [[0, 0.3, '#f39200']] },
  nahsh: { lo: '#eef1f2', up: '#eef1f2', door: '#0a63a8', nose: '#0a63a8', strip: [[0, 0.34, '#7ab51d']] },
  akn: { lo: '#e9ecee', up: '#e9ecee', door: '#e8611a', nose: '#e8611a' },
  odeg: { lo: '#eef0ee', up: '#eef0ee', door: '#ffd200', nose: '#ffd200', strip: [[0, 0.3, '#2f9a3f']] },
  neb: { lo: '#1f4e96', up: '#e9edf2', door: '#f5c400', nose: '#1f4e96' },
  rrx: { lo: '#e9eaea', up: '#e9eaea', door: '#ee7203', nose: '#8d9296', strip: [[0, 0.22, '#5d6266']] },
  eurobahn: { lo: '#f0f0ee', up: '#f0f0ee', door: '#f39200', nose: '#f0f0ee', strip: [[0.35, 0.62, '#1b5fa8']] },
  natex: { lo: '#e9edf2', up: '#e9edf2', door: '#1d3f7f', nose: '#1d3f7f' },
  vias: { lo: '#f3f3ef', up: '#f3f3ef', door: '#1e6fb0', nose: '#1e6fb0' },
  wfb: { lo: '#f0f0ee', up: '#f0f0ee', door: '#00853f', nose: '#00853f', strip: [[0.3, 0.5, '#1b5fa8']] },
  hlb: { lo: '#ece9dd', up: '#ece9dd', door: '#c4161c', nose: '#ece9dd', strip: [[0.3, 0.48, '#c4161c'], [0.5, 0.6, '#f2b700']] },
  cantus: { lo: '#f1efe2', up: '#f1efe2', door: '#2b5fa5', nose: '#2b5fa5' },
  vlexx: { lo: '#f4f4f0', up: '#f4f4f0', door: '#95c11f', nose: '#95c11f', strip: [[0, 0.25, '#1b5fa8']] },
  bwegt: { lo: '#f4f4f2', up: '#f4f4f2', door: '#f7d117', nose: '#f7d117', strip: [[0, 0.3, '#22252a']] },
  brb: { lo: '#21468b', up: '#f2f2ee', door: '#ffd200', nose: '#21468b', strip: [[0.72, 0.84, '#ffd200']] },
  agilis: { lo: '#f2f2ee', up: '#f2f2ee', door: '#63a70a', nose: '#63a70a' },
  arverio: { lo: '#f2f4f6', up: '#f2f4f6', door: '#1f7fc4', nose: '#1f7fc4' },
  alex: { lo: '#1c3f94', up: '#f1f1ea', door: '#1c3f94', nose: '#1c3f94', strip: [[0.75, 0.9, '#f5c400']] },
  vogtland: { lo: '#3c9a3a', up: '#f4f1e2', door: '#f5c400', nose: '#3c9a3a' },
  trilex: { lo: '#f18a00', up: '#f2f2ee', door: '#f18a00', nose: '#f18a00' },
  mrb: { lo: '#f1f1ee', up: '#f1f1ee', door: '#f5b700', nose: '#0f86a8' },
  abellio: { lo: '#e6e8e9', up: '#e6e8e9', door: '#d0112b', nose: '#e6e8e9', strip: [[0, 0.22, '#d0112b']] },
  eb: { lo: '#1a4f9c', up: '#eef0f0', door: '#1a4f9c', nose: '#1a4f9c' },
  smd: { lo: '#cdd2d4', up: '#cdd2d4', door: '#4f9a3c', nose: '#cdd2d4', strip: [[0, 0.24, '#4f9a3c']] },
  sbh: { lo: WHITE, up: WHITE, door: '#76b82a', nose: '#9aa0a4', strip: [[0, 0.26, '#76b82a']] },
  sst: { lo: '#cfd3d6', up: '#cfd3d6', door: '#f2f2f0', nose: '#3a3f45' },
  oebb: { lo: '#f0f0ee', up: '#f0f0ee', door: '#c4161c', nose: '#c4161c', strip: [[0, 0.3, '#c4161c']] },
  sbb: { lo: '#f2f2f0', up: '#f2f2f0', door: '#d8232a', nose: '#d8232a' },
  welt: { lo: '#e8ebee', up: '#e8ebee', door: '#2f6fb5', nose: '#2f6fb5' },
};

// ---------------------------------------------------------------- Triebzüge: Endwagen c (führend), m (Mitte), z (Schluss)
// jac: Wagen stützen sich auf gemeinsame Drehgestelle; dd: Mittelwagen doppelstöckig; el: elektrisch
const EMU = {
  flirt: { W: 2.88, H: 4.12, floor: 0.78, sill: 1.55, top: 2.95, Lc: 20.6, Lm: 16.5, dC: 2, dM: 1, jac: 1, el: 1, nose: { len: 2.3, tipW: 0.72, tipH: 0.8, curve: 1.8 }, box: 1 },
  coradia: { W: 2.92, H: 4.2, floor: 0.78, sill: 1.55, top: 2.98, Lc: 19.6, Lm: 16.4, dC: 2, dM: 2, jac: 1, el: 1, nose: { len: 1.9, tipW: 0.82, tipH: 0.82, curve: 2 }, box: 1 },
  talent2: { W: 2.92, H: 4.18, floor: 0.8, sill: 1.55, top: 3.0, Lc: 20.0, Lm: 16.1, dC: 2, dM: 2, jac: 1, el: 1, nose: { len: 2.5, tipW: 0.8, tipH: 0.88, curve: 1.9, hcurve: 2.8 }, box: 1 },
  mireo: { W: 2.82, H: 4.15, floor: 0.8, sill: 1.55, top: 3.0, Lc: 25.5, Lm: 18.6, dC: 2, dM: 2, jac: 1, el: 1, nose: { len: 2.6, tipW: 0.7, tipH: 0.78, curve: 1.8 }, box: 1 },
  desirohc: { W: 2.82, H: 4.2, floor: 0.8, sill: 1.55, top: 3.0, Lc: 26.2, Lm: 25.2, dC: 2, dM: 2, el: 1, dd: 1, pvc: 9.0, pvm: 9.6, nose: { len: 3.0, tipW: 0.72, tipH: 0.76, curve: 1.8 }, box: 1 },
  et425: { W: 2.84, H: 4.1, floor: 0.8, sill: 1.6, top: 2.95, Lc: 18.2, Lm: 15.5, dC: 2, dM: 2, jac: 1, el: 1, nose: { len: 1.3, tipW: 0.88, tipH: 0.84, curve: 2 }, box: 1 },
  et423: { W: 3.02, H: 4.2, floor: 1.02, sill: 1.86, top: 3.05, Lc: 17.3, Lm: 15.5, dC: 3, dM: 3, jac: 1, el: 1, nose: { len: 1.5, tipW: 0.86, tipH: 0.84, curve: 2 }, box: 1 },
  et430: { W: 3.02, H: 4.2, floor: 1.02, sill: 1.86, top: 3.05, Lc: 17.6, Lm: 15.4, dC: 3, dM: 3, jac: 1, el: 1, nose: { len: 2.1, tipW: 0.8, tipH: 0.8, curve: 1.8 }, box: 1 },
  et481: { W: 3.0, H: 3.6, floor: 1.0, sill: 1.86, top: 2.95, Lc: 18.2, Lm: 18.2, dC: 3, dM: 3, el: 0, pvc: 6.1, pvm: 6.1, nose: { len: 1.5, tipW: 0.8, tipH: 0.86, curve: 2.1 } },
  et483: { W: 3.05, H: 3.6, floor: 1.0, sill: 1.86, top: 2.95, Lc: 18.3, Lm: 18.2, dC: 3, dM: 3, el: 0, pvc: 6.1, pvm: 6.1, nose: { len: 2.0, tipW: 0.76, tipH: 0.84, curve: 1.9 } },
  lint: { W: 2.75, H: 3.95, floor: 0.6, sill: 1.5, top: 2.85, Lc: 20.7, Lm: 13.0, dC: 1, dM: 1, jac: 1, el: 0, nose: { len: 1.9, tipW: 0.8, tipH: 0.82, curve: 1.9 }, box: 1, dsl: 1 },
  desiro: { W: 2.83, H: 3.82, floor: 0.6, sill: 1.5, top: 2.8, Lc: 20.6, Lm: 13, dC: 1, dM: 1, jac: 1, el: 0, nose: { len: 2.1, tipW: 0.8, tipH: 0.74, curve: 1.7 }, box: 1, dsl: 1 },
};
function emuTypes(form, liv) {
  const F = EMU[form], C = LIVERY[liv], id = form + '-' + liv; if (CAR_SPECS[id + 'c']) return id;
  const gap = 0.55, strips = (C.strip || []).map(([a, b, col]) => [F.floor + a * (F.sill - F.floor), F.floor + b * (F.sill - F.floor), col]);
  const base = {
    W: F.W, H: F.H, floor: F.floor, skirt: Math.min(0.62, F.floor - 0.22), rs: 0.72, gap, bellows: true, roof: ROOF, endCol: ENDC, noseCol: C.nose || C.lo,
    bands: [[F.floor, DARKSK], [F.sill, C.lo, 1], [F.top, C.up, 1, true]], win: [[F.sill + 0.08, F.top - 0.06]], bay: 1.55, pillar: 0.26, pillarCol: C.up, strips, uf: F.dsl ? [-4.6, 0.6] : [-3.2, 3.2],
  };
  const door = (n) => ({ n, w: 1.3, y1: F.floor + 2.02, col: C.door }), Lc = F.Lc, Lm = F.Lm, joint = Lc / 2 + gap / 2, front = -(Lc / 2 - 3.0);
  const cab = { ...base, L: Lc, nose: F.nose, margins: [1.5, 0.6], doors: door(F.dC), pv: F.pvc || Lc / 2 - 2.0, ac: F.box ? [] : [Lc * 0.15], roofBox: F.box ? [[Lc * 0.14, Lc * 0.34]] : null, wireY: 5.45,
    lamps: { w: [[-F.W * 0.27, F.floor + 0.32, 0.3], [F.W * 0.27, F.floor + 0.32, 0.3], [0, F.top + 0.2, 0.24]], r: [[-F.W * 0.27, F.floor + 0.32, 0.28], [F.W * 0.27, F.floor + 0.32, 0.28]] } };
  put({ ...cab, id: id + 'c', bog: F.jac ? [front, joint] : [front, Lc / 2 - 3.6] });
  put({ ...cab, id: id + 'z', bog: F.jac ? [front] : [front, Lc / 2 - 3.6] });
  const mid = F.dd ? {
    ...base, H: 4.62, floor: 0.62, skirt: 0.42, bands: [[0.62, DARKSK], [1.42, C.lo, 1], [4.0, C.up, 1, true]], win: [[1.5, 2.25], [3.05, 3.85]], strips: strips.map(([a, b, c]) => [a - 0.12, b - 0.12, c]), rs: 0.8, crown: 0.05,
    doors: { n: 2, at: [-Lm * 0.36, Lm * 0.36], w: 1.3, y1: 2.35, col: C.door }, roofBox: null,
  } : { ...base, doors: door(F.dM), roofBox: F.box ? [[0, Lm * 0.42]] : null, ac: F.box ? [] : [-Lm * 0.2, Lm * 0.2] };
  put({ ...mid, id: id + 'm', L: Lm, margins: [0.6, 0.6], pv: F.pvm || Lm / 2 - 0.5, wireY: 5.45, pan: F.el && !F.dd ? [-Lm * 0.36] : [], bog: F.jac ? [Lm / 2 + gap / 2] : [-(F.pvm || Lm * 0.36), F.pvm || Lm * 0.36] });
  if (F.dd) CAR_SPECS[id + 'c'].pan = [Lc * 0.38];
  return id;
}
// n Mittelwagen je Einheit, k Einheiten
export function emuSet(form, liv, n, k = 1) {
  const id = emuTypes(form, liv), u = [{ t: id + 'c' }]; for (let i = 0; i < n; i++) u.push({ t: id + 'm' }); u.push({ t: id + 'z', flip: true });
  const o = []; for (let i = 0; i < k; i++) o.push(...u); return o;
}
// Regio-Shuttle: Einzelwagen mit zwei Führerständen und schrägen Fensterholmen
export function railbusSet(liv, k) {
  const C = LIVERY[liv], id = 'rs1-' + liv;
  if (!CAR_SPECS[id]) put({ id, L: 24.5, W: 2.9, H: 3.72, floor: 0.6, skirt: 0.36, rs: 0.62, gap: 0.8, pv: 8.6, roof: ROOF, endCol: ENDC, noseCol: C.nose || C.lo, bands: [[0.6, DARKSK], [1.42, C.lo, 1], [2.75, C.up, 1, true]],
    nose: { len: 1.7, tipW: 0.8, tipH: 0.86, curve: 2 }, nose2: { len: 1.7, tipW: 0.8, tipH: 0.86, curve: 2 }, win: [[1.5, 2.68]], bay: 2.0, pillar: 0.24, pillarCol: C.up, slant: 0.42, strips: [],
    doors: { n: 2, at: [-4.4, 4.4], w: 1.3, y1: 2.55, col: C.door }, margins: [1.2, 1.2], roofBox: [[-2.6, 3.2], [3.4, 2.4]], uf: [-6, 6],
    lamps: { w: [[-0.8, 0.95, 0.3], [0.8, 0.95, 0.3], [0, 3.0, 0.22]], r: [[-0.8, 0.95, 0.28], [0.8, 0.95, 0.28]] } });
  const o = []; for (let i = 0; i < k; i++) o.push({ t: id, flip: i === k - 1 && k > 1 }); return o;
}

// ---------------------------------------------------------------- Lokomotiven
const LOCO = {
  traxx: { L: 18.9, W: 2.97, H: 4.28, pv: 5.2, nose: { len: 1.0, tipW: 0.93, tipH: 0.97, curve: 2, rake: 0.55, bulge: 0.12 }, pan: [-5.6, 5.6] },
  vectron: { L: 18.98, W: 3.0, H: 4.1, pv: 4.75, nose: { len: 1.2, tipW: 0.9, tipH: 0.95, curve: 2, rake: 0.7, bulge: 0.18 }, pan: [-5.4, 5.4] },
  br101: { L: 19.1, W: 2.95, H: 4.0, pv: 5.2, nose: { len: 1.8, tipW: 0.88, tipH: 0.93, curve: 1.8, rake: 1.05, bulge: 0.2 }, pan: [-5.6, 5.6] },
  taurus: { L: 19.28, W: 3.0, H: 4.1, pv: 4.95, nose: { len: 2.0, tipW: 0.82, tipH: 0.88, curve: 1.9, rake: 1.15, bulge: 0.32 }, pan: [-5.2, 5.2] },
  br218: { L: 16.4, W: 3.08, H: 4.15, pv: 4.3, nose: { len: 0.7, tipW: 0.95, tipH: 0.95, curve: 2, rake: 0.3, bulge: 0.1 }, pan: [], stacks: 1 },
};
const LCOL = {
  db: [RED, RED], cargo: [RED, RED], ic: [WHITE, WHITE, [[1.55, 1.85, RED]]], lnvg: ['#0a4c96', '#f5c400', [[1.9, 2.1, WHITE]]], flix: ['#6fc600', '#6fc600'], railjet: ['#7a1320', '#7a1320'], oebb: ['#c4161c', '#c4161c'],
  grey: ['#d9dcde', '#d9dcde', [[1.4, 1.7, '#22252a']]], blue: ['#1f5ca8', '#e9ecee'], black: ['#22252a', '#22252a', [[1.5, 1.75, '#e9ecee']]], green: ['#2f8a3a', '#e9ecee'], sbb: ['#d8232a', '#d8232a'],
};
export function loco(form, col) {
  const F = LOCO[form], C = LCOL[col] || LCOL.db, id = form + '-' + col; if (CAR_SPECS[id]) return id;
  const h = F.L / 2;
  return put({ id, L: F.L, W: F.W, H: F.H, floor: 1.0, skirt: 0.95, rs: 0.9, crown: 0.06, pv: F.pv, gap: 0.55, buffers: true, bufY: 1.05, pan: F.pan.slice(1), wireY: 5.45, nose: F.nose, nose2: F.nose, noseWin: [2.3, 3.2],
    bands: [[1.3, '#303236'], [2.3, C[0], 1], [3.2, C[1], 1, true], [3.6, C[1], 1]], roof: '#6d7075', endCol: C[0], noseCol: C[0], strips: C[2] || [], win: [], doors: { n: 2, at: [-h + 2.6, h - 2.6], w: 0.75, y1: 3.0, col: C[0], glass: false },
    vents: [[-h * 0.32, 0.0, 1.75, 3.0], [h * 0.1, h * 0.42, 1.75, 3.0]], stacks: F.stacks, roofBox: F.stacks ? [[0, 5]] : [[-1.5, 2.6], [2.2, 2.2]],
    lamps: { w: [[-0.95, 1.5, 0.3], [0.95, 1.5, 0.3], [0, F.H - 0.55, 0.22]], r: [[-0.95, 1.5, 0.28], [0.95, 1.5, 0.28]] }, margins: [0.8, 0.8] });
}

// ---------------------------------------------------------------- Reisezugwagen
const COACH = { ic: [WHITE, WHITE, [[1.62, 1.86, RED]], '#ecece9', '#b9bcc0'], flix: ['#6fc600', '#6fc600', [], '#6fc600', '#8a8e93'], railjet: ['#7a1320', '#7a1320', [[0.95, 1.15, '#c4161c']], '#7a1320', '#4a4d52'], alex: ['#1c3f94', '#f1f1ea', [[1.75, 1.9, '#f5c400']], '#1c3f94', '#8a8e93'],
  sbb: ['#f2f2f0', '#3a3f45', [], '#d8232a', '#8a8e93'] };
export function coach(col) {
  const C = COACH[col], id = 'coach-' + col; if (CAR_SPECS[id]) return id;
  return put({ id, L: 26.4, W: 2.83, H: 4.05, floor: 1.22, skirt: 0.7, rs: 0.95, crown: 0.08, pv: 9.5, gap: 0.55, bellows: true, buffers: true, bufY: 1.05, bands: [[0.95, DARKSK], [1.9, C[0], 1], [3.05, C[1], 1, true]], roof: C[4], endCol: ENDC,
    win: [[1.98, 2.92]], bay: 2.1, pillar: 0.7, pillarCol: C[1], strips: C[2], doors: { n: 2, at: [-12.1, 12.1], w: 0.9, y1: 3.15, col: C[3] }, margins: [0.7, 0.7], ac: [-8, 8], uf: [-3.4, 0, 3.4] });
}
// Doppelstockwagen und Steuerwagen
export function dosto(liv, st) {
  const C = LIVERY[liv], id = 'dosto-' + liv + (st ? 's' : ''); if (CAR_SPECS[id]) return id;
  const two = C.up !== C.lo, mid = [1.38, two ? C.lo : '#f1f1ee', 1];
  const base = { L: 26.4, W: 2.78, H: 4.6, floor: 0.62, skirt: 0.42, rs: 0.8, crown: 0.05, pv: 9.7, gap: 0.55, bellows: true, buffers: true, bufY: 1.0, roof: '#9a9ea3', endCol: ENDC,
    bands: two ? [[0.62, '#3a3d42'], [2.5, C.lo, 1], [4.0, C.up, 1, true]] : [[0.62, '#3a3d42'], [1.12, C.lo, 1], mid, [4.0, C.up, 1, true]],
    win: [[1.5, 2.25], [3.05, 3.85]], bay: 1.25, pillar: 0.3, pillarCol: C.up, strips: two ? [[2.5, 2.62, C.door]] : [], doors: { n: 2, at: [-10.9, 10.9], w: 1.25, y1: 2.35, col: two ? C.door : '#e3e4e2' }, margins: [1.4, 1.4], ac: [], roofBox: [[-6, 4.0], [6, 4.0]], uf: [-4, 4] };
  return put(st ? { ...base, id, L: 27.0, nose: { len: 3.2, tipW: 0.84, tipH: 0.64, curve: 1.6 }, noseCol: C.nose || C.lo, margins: [1.8, 1.4], buffers: false, doors: { ...base.doors, at: [-8.6, 10.9] },
    lamps: { w: [[-0.85, 0.95, 0.3], [0.85, 0.95, 0.3], [0, 2.95, 0.22]], r: [[-0.85, 0.95, 0.28], [0.85, 0.95, 0.28]] } } : { ...base, id });
}
// Wendezug: Lok + n Wagen + Steuerwagen (schiebend oder ziehend)
export function pushPull(lok, liv, n, push) {
  const mid = Array.from({ length: n }, () => ({ t: dosto(liv) })), st = dosto(liv, true);
  return push ? [{ t: st }, ...mid, { t: lok, flip: true }] : [{ t: lok }, ...mid, { t: st, flip: true }];
}
// Doppelstock-Triebzug (KISS, Twindexx Vario): Endwagen mit Führerstand
export function dostoEmu(liv, n) {
  const mid = Array.from({ length: n }, () => ({ t: dosto(liv) })), st = dosto(liv, true);
  if (!CAR_SPECS[st].pan) CAR_SPECS[st] = { ...CAR_SPECS[st], pan: [11.2], wireY: 5.45 };
  return [{ t: st }, ...mid, { t: st, flip: true }];
}

// ---------------------------------------------------------------- Güterwagen (Aufbau in stock.js: wagon)
const BOX = ['#8c2f1b', '#1f4f8f', '#2f6b46', '#b9bec2', '#c25a1c', '#7a1f2b', '#3d4a52', '#d9c9a3', '#0f7f86', '#e8e8e4'];
export const WAGONS = {
  cont: (i) => put({ id: 'w-cont' + i, L: 19.74, W: 2.6, H: 3.8, pv: 7.1, gap: 1.0, wagon: 'cont', boxes: i % 3 === 0 ? [[-3.05 - 0.3, 6.06, BOX[i % 10]], [3.05 + 0.3, 6.06, BOX[(i * 3 + 4) % 10]]] : i % 3 === 1 ? [[0, 12.19, BOX[(i * 7 + 1) % 10]]] : [[-6.2, 6.06, BOX[(i * 2) % 10]], [3.2, 12.19, BOX[(i * 5 + 3) % 10]]] }),
  empty: () => put({ id: 'w-empty', L: 19.74, W: 2.6, H: 1.3, pv: 7.1, gap: 1.0, wagon: 'cont', boxes: [] }),
  tank: (i) => put({ id: 'w-tank' + i, L: 16.6, W: 2.9, H: 4.2, pv: 5.6, gap: 1.0, wagon: 'tank', col: ['#c9cdd1', '#30353a', '#d8d9d6'][i % 3], mark: ['#e07a1f', '#c9cdd1', '#1f5ca8'][i % 3] }),
  wall: (i) => put({ id: 'w-wall' + i, L: 23.2, W: 2.95, H: 4.2, floor: 1.15, skirt: 1.0, rs: 0.5, crown: 0.12, pv: 8.8, gap: 1.0, buffers: true, bufY: 1.05, bands: [[1.2, '#3a3d42'], [3.7, ['#b9bec2', '#8f2a20', '#dfe2e3'][i % 3], 1]], roof: '#a5a9ad', endCol: ['#a9aeb2', '#7f241b', '#cfd3d5'][i % 3], win: [], margins: [0.3, 0.3], ribs: 2.9, uf: [] }),
  open: (i) => put({ id: 'w-open' + i, L: 14.04, W: 3.0, H: 3.2, pv: 4.5, gap: 1.0, wagon: 'open', col: ['#6b3a26', '#5b5f63', '#7a2c22'][i % 3], load: ['#4a3b32', '#8a8478', '#5a4a40'][i % 3] }),
  hopper: (i) => put({ id: 'w-hopper' + i, L: 12.8, W: 3.0, H: 4.0, pv: 4.1, gap: 1.0, wagon: 'hopper', col: ['#8a2a20', '#777c80'][i % 2], load: ['#17181a', '#9a917f'][i % 2] }),
  autos: (i) => put({ id: 'w-autos' + i, L: 15.4, W: 2.9, H: 4.1, pv: 5.4, gap: 0.7, wagon: 'autos', seed: i }),
};
