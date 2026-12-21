// Fahrzeugpark: reale Baureihen (gerundete öffentliche Maße) mit Wagenfolgen, nach Region und Gleisart gewählt.
// Spec-Felder siehe stock.js. Farben als sRGB-Hex.

// ---------------------------------------------------------------- Farbschemata nach Stadt (für Straßenbahn, U-Bahn, S-Bahn, Bus)
// lat/lon Stadtmitte, r Einzugsradius in km; Farben nach dem jeweiligen Verkehrsunternehmen (vereinfacht)
export const CITIES = [
  { id: 'hh', name: 'Hamburg', lat: 53.55, lon: 10.0, r: 60, bus: ['#c8102e', '#f2f2f0'], tram: ['#f2f2f0', '#c8102e'], metro: ['#d9dcde', '#c8102e'], sbahn: ['#c8102e', '#e9e3d0'] },
  { id: 'be', name: 'Berlin', lat: 52.52, lon: 13.4, r: 50, bus: ['#f2c800', '#f2c800'], tram: ['#f2c800', '#f2c800'], metro: ['#f2c800', '#2b2f33'], sbahn: ['#b81d24', '#e0b64a'] },
  { id: 'mu', name: 'München', lat: 48.14, lon: 11.57, r: 40, bus: ['#f4f4f2', '#0b5aa6'], tram: ['#f4f4f2', '#0b5aa6'], metro: ['#e8ecef', '#0b5aa6'], sbahn: ['#b32a2f', '#d9d6cf'] },
  { id: 'ko', name: 'Köln', lat: 50.94, lon: 6.96, r: 35, bus: ['#d9231e', '#f2f2f0'], tram: ['#d9231e', '#f2f2f0'], metro: ['#d9231e', '#f2f2f0'], sbahn: ['#c8102e', '#e9e3d0'] },
  { id: 'fr', name: 'Frankfurt', lat: 50.11, lon: 8.68, r: 35, bus: ['#f4f4f2', '#0e5da8'], tram: ['#f4f4f2', '#0e5da8'], metro: ['#f4f4f2', '#0e5da8'], sbahn: ['#c8102e', '#e9e3d0'] },
  { id: 'st', name: 'Stuttgart', lat: 48.78, lon: 9.18, r: 30, bus: ['#d9231e', '#f2f2f0'], tram: ['#e8ecef', '#d9231e'], metro: ['#e8ecef', '#d9231e'], sbahn: ['#c8102e', '#e9e3d0'] },
  { id: 'du', name: 'Düsseldorf', lat: 51.23, lon: 6.78, r: 30, bus: ['#d9231e', '#f2f2f0'], tram: ['#e8ecef', '#d9231e'], metro: ['#e8ecef', '#d9231e'], sbahn: ['#c8102e', '#e9e3d0'] },
  { id: 'ha', name: 'Hannover', lat: 52.37, lon: 9.74, r: 30, bus: ['#2a8f3f', '#f2f2f0'], tram: ['#2a8f3f', '#f2f2f0'], metro: ['#2a8f3f', '#f2f2f0'], sbahn: ['#c8102e', '#e9e3d0'] },
  { id: 'le', name: 'Leipzig', lat: 51.34, lon: 12.37, r: 25, bus: ['#d9231e', '#f2f2f0'], tram: ['#d9231e', '#f2f2f0'], metro: ['#d9231e', '#f2f2f0'], sbahn: ['#c8102e', '#e9e3d0'] },
  { id: 'dr', name: 'Dresden', lat: 51.05, lon: 13.74, r: 25, bus: ['#f2c800', '#f2f2f0'], tram: ['#f2c800', '#f2f2f0'], metro: ['#f2c800', '#f2f2f0'], sbahn: ['#c8102e', '#e9e3d0'] },
  { id: 'nu', name: 'Nürnberg', lat: 49.45, lon: 11.08, r: 25, bus: ['#f4f4f2', '#0b5aa6'], tram: ['#f4f4f2', '#0b5aa6'], metro: ['#e8ecef', '#0b5aa6'], sbahn: ['#c8102e', '#e9e3d0'] },
  { id: 'br', name: 'Bremen', lat: 53.08, lon: 8.8, r: 25, bus: ['#d9231e', '#f2f2f0'], tram: ['#d9231e', '#f2f2f0'], metro: ['#d9231e', '#f2f2f0'], sbahn: ['#c8102e', '#e9e3d0'] },
  { id: 'wi', name: 'Wien', lat: 48.21, lon: 16.37, r: 35, bus: ['#d9231e', '#f2f2f0'], tram: ['#d9231e', '#f2f2f0'], metro: ['#e8ecef', '#d9231e'], sbahn: ['#2f6fb5', '#f2f2f0'] },
  { id: 'zu', name: 'Zürich', lat: 47.37, lon: 8.54, r: 30, bus: ['#2f6fb5', '#f2f2f0'], tram: ['#2f6fb5', '#f2f2f0'], metro: ['#e8ecef', '#2f6fb5'], sbahn: ['#2f6fb5', '#f2f2f0'] },
  { id: 'lo', name: 'London', lat: 51.51, lon: -0.12, r: 40, bus: ['#d4101a', '#d4101a'], tram: ['#2a7f3a', '#f2f2f0'], metro: ['#bfc3c7', '#d4101a'], sbahn: ['#2c5aa0', '#f2f2f0'] },
  { id: 'pa', name: 'Paris', lat: 48.86, lon: 2.35, r: 35, bus: ['#2a7f6a', '#f2f2f0'], tram: ['#e8ecef', '#2a7f6a'], metro: ['#e8ecef', '#2a7f6a'], sbahn: ['#e8ecef', '#2c5aa0'] },
  { id: 'am', name: 'Amsterdam', lat: 52.37, lon: 4.9, r: 25, bus: ['#2f6fb5', '#f2f2f0'], tram: ['#2f6fb5', '#f2f2f0'], metro: ['#2f6fb5', '#f2f2f0'], sbahn: ['#f2c800', '#2c5aa0'] },
  { id: 'ko2', name: 'Kopenhagen', lat: 55.68, lon: 12.57, r: 30, bus: ['#f2c800', '#f2c800'], tram: ['#e8ecef', '#c8102e'], metro: ['#e8ecef', '#2b2f33'], sbahn: ['#c8102e', '#e9e3d0'] },
];
export const DEFAULT_PAL = { bus: ['#f4f4f2', '#2f6fb5'], tram: ['#f4f4f2', '#2f6fb5'], metro: ['#e8ecef', '#2f6fb5'], sbahn: ['#c8102e', '#e9e3d0'] };

export function cityAt(lat, lon) {
  let best = null, bd = 1e9;
  for (const c of CITIES) {
    const dy = (lat - c.lat) * 111.2, dx = (lon - c.lon) * 111.2 * Math.cos(c.lat * Math.PI / 180), d = Math.hypot(dx, dy);
    if (d < c.r && d < bd) { bd = d; best = c; }
  }
  return best;
}
export function paletteAt(lat, lon) { const c = cityAt(lat, lon); return c ? c : { id: '', name: '', ...DEFAULT_PAL }; }
// Land grob: 'DE' | 'AT' | 'CH' | 'other' (für die Wahl der Fernzüge/Regionalzüge)
export function countryAt(lat, lon) {
  if (lat > 47.2 && lat < 55.1 && lon > 5.8 && lon < 15.1) return lat < 47.9 && lon > 9.5 && lat > 46 ? 'AT' : 'DE';
  if (lat > 46.4 && lat < 49.1 && lon > 9.5 && lon < 17.2) return 'AT';
  if (lat > 45.8 && lat < 47.9 && lon > 5.9 && lon < 10.6) return 'CH';
  return 'other';
}

// ---------------------------------------------------------------- Wagentypen (Spezifikationen)
const RED_DB = '#c8102e', RED_S = '#c8102e', CREAM = '#e9e3d0', GREY_ROOF = '#8f9399', DARKSK = '#34373b';

function sbahnCars(o) {
  // Endwagen (Führerstand vorn) und Mittelwagen; Gleichstrom-Triebzug mit Stromschiene (kein Stromabnehmer)
  const base = {
    W: o.W, H: o.H, floor: o.floor, skirt: o.skirt ?? 0.62, rs: 0.78, gap: 0.55, bellows: true, buffers: false,
    bands: [[o.floor, DARKSK], [o.sill, o.lower, 1], [o.top, o.upper, 1, true]], roof: GREY_ROOF, endCol: '#303236',
    win: [[o.sill + 0.12, o.top - 0.1]], bay: 1.5, pillar: 0.32, pillarCol: o.upper,
    doors: { n: o.doors, w: 1.3, y1: o.doorTop ?? 2.3, col: o.door ?? o.lower }, ac: [], pv: o.pv, margins: [1.5, 0.5],
  };
  const cab = { ...base, id: o.id + 'c', L: o.Lc, nose: o.nose, margins: [o.cabM ?? 1.7, 0.5], ac: [o.Lc * 0.2], roofBox: [[o.Lc * 0.1, 2.0]],
    lamps: { w: [[-0.72, 1.05, 0.3], [0.72, 1.05, 0.3], [0, o.top + 0.25, 0.26]], r: [[-0.72, 1.05, 0.28], [0.72, 1.05, 0.28]] } };
  const mid = { ...base, id: o.id + 'm', L: o.Lm, margins: [0.9, 0.9], ac: [-o.Lm * 0.2, o.Lm * 0.2] };
  return { cab, mid };
}

function metroCars(o) {
  const base = {
    W: o.W, H: o.H, floor: o.floor, skirt: o.floor - 0.42, rs: o.rs ?? 0.62, gap: 0.45, bellows: true,
    bands: [[o.floor, DARKSK], [o.sill, o.lower, 1], [o.top, o.upper, 1, true]], roof: '#8a8e93', endCol: '#2c2e32',
    win: [[o.sill + 0.1, o.top - 0.08]], bay: o.bay ?? 1.25, pillar: 0.3, pillarCol: o.upper,
    doors: { n: o.doors, w: 1.3, y1: o.doorTop ?? 2.15, col: o.door }, pv: o.pv, margins: [1.3, 0.4],
  };
  const cab = { ...base, id: o.id + 'c', L: o.Lc, nose: o.nose, margins: [o.cabM ?? 1.4, 0.4], ac: [], roofBox: [[0, 2.2]],
    lamps: { w: [[-0.78, 0.95, 0.28], [0.78, 0.95, 0.28]], r: [[-0.78, 0.95, 0.26], [0.78, 0.95, 0.26]] } };
  const mid = { ...base, id: o.id + 'm', L: o.Lm, margins: [0.7, 0.7], roofBox: [[0, 2.2]] };
  return { cab, mid };
}

function tramCars(o) {
  const base = {
    W: o.W, H: o.H, floor: 0.36, skirt: 0.2, rs: 0.5, gap: 0.5, bellows: true,
    bands: [[0.36, DARKSK], [o.sill, o.lower, 1], [o.top, o.upper, 1, true]], roof: '#9a9ea3', endCol: '#2c2e32',
    win: [[o.sill + 0.08, o.top - 0.05]], bay: 1.25, pillar: 0.28, pillarCol: o.upper,
    doors: { n: o.doors, w: 1.3, y1: 2.15, col: o.door ?? o.lower }, margins: [1.0, 0.4],
  };
  const cab = { ...base, id: o.id + 'c', L: o.Lc, nose: o.nose, pv: o.pvc, bog: [-o.pvc], margins: [1.3, 0.3], uf: [], roofBox: [[o.Lc * 0.12, 2.2]],
    lamps: { w: [[-0.78, 0.82, 0.26], [0.78, 0.82, 0.26]], r: [[-0.78, 0.82, 0.24], [0.78, 0.82, 0.24]] } };
  const mid = { ...base, id: o.id + 'm', L: o.Lm, pv: o.Lm / 2 - 0.4, bog: [], margins: [0.5, 0.5], uf: [], roofBox: [[0, 3.0]] };
  return { cab, mid };
}

function iceCars(o) {
  const base = {
    W: o.W, H: o.H, floor: o.floor, skirt: 0.58, rs: 0.95, crown: 0.1, gap: 0.5, bellows: true,
    bands: [[o.floor + 0.0, '#3a3d42'], [1.45, '#f1f1ee', 1], [1.78, '#c8102e', 1], [o.top, '#f1f1ee', 1, true]], roof: '#b9bcc0', endCol: '#2c2e32',
    win: [[1.9, o.top - 0.12]], strip: true, bay: 2.7, pillar: 0.3, pillarCol: '#f1f1ee',
    doors: { n: 2, w: 1.1, y1: 2.3, col: '#ecece9' }, pv: o.pv, margins: [2.4, 2.4], wireY: 5.5,
  };
  const cab = { ...base, id: o.id + 'c', L: o.Lc, nose: o.nose, margins: [1.6, 2.0], pan: [], ac: [o.Lc * 0.2], pv: o.pvc ?? o.pv,
    lamps: { w: [[-0.85, 0.95, 0.3], [0.85, 0.95, 0.3], [0, 1.45, 0.22]], r: [[-0.85, 0.95, 0.28], [0.85, 0.95, 0.28]] } };
  const mid = { ...base, id: o.id + 'm', L: o.Lm, ac: [-4, 4] };
  const pan = { ...base, id: o.id + 'p', L: o.Lm, ac: [-7.5], pan: [3.5] };
  return { cab, mid, pan };
}

export const CAR_SPECS = {};
const reg = (s) => { for (const k of Object.keys(s)) CAR_SPECS[s[k].id] = s[k]; };

// ---- S-Bahn Hamburg: ET 474 (Baujahre 1939/1960er; neu 1990er, Breite 3,0 m) und ET 490 (ab 2018)
reg(sbahnCars({ id: 'hh474', W: 3.0, H: 3.9, floor: 1.02, sill: 1.98, top: 3.1, lower: RED_S, upper: CREAM, door: RED_S, doors: 3, Lc: 22.4, Lm: 21.6, pv: 7.8, nose: { len: 1.5, tipW: 0.86, tipH: 0.93, curve: 2.2 } }));
reg(sbahnCars({ id: 'hh490', W: 3.0, H: 3.95, floor: 1.02, sill: 1.98, top: 3.1, lower: RED_S, upper: '#f1f1ee', door: RED_S, doors: 3, Lc: 22.8, Lm: 21.8, pv: 7.9, nose: { len: 2.9, tipW: 0.66, tipH: 0.8, curve: 1.9 } }));
// ---- U-Bahn Hamburg: DT5 (2,6 m breit, 3 Wagenteile je ~13 m) und DT4
reg(metroCars({ id: 'hhDT5', W: 2.6, H: 3.45, floor: 1.0, sill: 1.9, top: 3.0, lower: '#d9dcde', upper: '#d9dcde', door: '#c8102e', doors: 2, Lc: 13.6, Lm: 12.8, pv: 4.5, nose: { len: 1.6, tipW: 0.74, tipH: 0.9, curve: 1.9 } }));
reg(metroCars({ id: 'hhDT4', W: 2.58, H: 3.37, floor: 1.0, sill: 1.9, top: 3.0, lower: '#f2f2f0', upper: '#f2f2f0', door: '#c8102e', doors: 2, Lc: 13.4, Lm: 12.6, pv: 4.4, nose: { len: 0.9, tipW: 0.9, tipH: 0.95, curve: 2 } }));
// ---- Fernverkehr: ICE 4 (BR 412) und ICE 3 (BR 403/407)
reg(iceCars({ id: 'ice4', W: 2.85, H: 3.9, floor: 1.05, top: 3.05, pv: 9.9, Lc: 28.6, Lm: 28.0, nose: { len: 6.2, tipW: 0.46, tipH: 0.7, curve: 1.6 } }));
reg(iceCars({ id: 'ice3', W: 2.95, H: 3.89, floor: 1.05, top: 3.05, pv: 9.0, Lc: 25.8, Lm: 24.8, nose: { len: 8.4, tipW: 0.3, tipH: 0.56, curve: 1.7 } }));

// ---- Regionalverkehr: Lok BR 146.2 + Doppelstockwagen (+ Steuerwagen)
CAR_SPECS.br146 = {
  id: 'br146', L: 18.9, W: 2.97, H: 4.28, floor: 1.0, skirt: 0.95, rs: 0.9, crown: 0.06, pv: 5.2, gap: 0.5, buffers: true, bufY: 1.05, pan: [-3.2, 3.2], wireY: 5.45,
  nose: { len: 0.75, tipW: 0.94, tipH: 0.97, curve: 2 }, nose2: { len: 0.75, tipW: 0.94, tipH: 0.97, curve: 2 },
  bands: [[1.3, '#303236'], [2.85, RED_DB, 1], [3.55, RED_DB, 1, true]], roof: '#6d7075', endCol: RED_DB,
  win: [], doors: { n: 2, at: [-5.2, 5.2], w: 0.8, y1: 3.0, col: '#b50e29', glass: false },
  vents: [[-3.0, 0.0, 1.55, 3.0], [1.0, 4.0, 1.55, 3.0], [-7.6, -4.5, 1.55, 3.0], [4.8, 7.6, 1.55, 3.0]],
  lamps: { w: [[-0.9, 1.45, 0.3], [0.9, 1.45, 0.3], [0, 3.85, 0.22]], r: [[-0.9, 1.45, 0.28], [0.9, 1.45, 0.28]] },
  margins: [0.8, 0.8],
};
CAR_SPECS.dosto = {
  id: 'dosto', L: 26.4, W: 2.78, H: 4.6, floor: 0.62, skirt: 0.42, rs: 0.8, crown: 0.05, pv: 9.7, gap: 0.55, bellows: true, buffers: true, bufY: 1.0,
  bands: [[0.62, '#3a3d42'], [1.12, RED_DB, 1], [1.38, '#f1f1ee', 1], [4.0, RED_DB, 1, true]], roof: '#9a9ea3', endCol: '#303236',
  win: [[1.5, 2.25], [3.05, 3.85]], bay: 1.25, pillar: 0.3, pillarCol: RED_DB,
  doors: { n: 2, at: [-10.9, 10.9], w: 1.25, y1: 2.35, col: '#b50e29' }, margins: [1.4, 1.4], ac: [], roofBox: [[-6, 4.0], [6, 4.0]], uf: [-4, 4],
};
CAR_SPECS.dostoSt = {
  ...CAR_SPECS.dosto, id: 'dostoSt', L: 27.0, nose: { len: 3.6, tipW: 0.82, tipH: 0.6, curve: 1.5 }, margins: [1.8, 1.4], bellows: true,
  buffers: false, doors: { n: 2, at: [-8.6, 10.9], w: 1.25, y1: 2.35, col: '#b50e29' },
  lamps: { w: [[-0.85, 0.9, 0.3], [0.85, 0.9, 0.3], [0, 3.2, 0.22]], r: [[-0.85, 0.9, 0.28], [0.85, 0.9, 0.28]] },
};

// ---- Regional-Triebzug (Stadler FLIRT-/Coradia-ähnlich, 2,8 m breit) in DB-Regio-Rot
reg(sbahnCars({ id: 'regio', W: 2.88, H: 3.9, floor: 0.78, sill: 1.5, top: 2.95, lower: '#c8102e', upper: '#f1f1ee', door: '#b50e29', doors: 2, Lc: 24.5, Lm: 23.0, pv: 8.4, nose: { len: 2.6, tipW: 0.7, tipH: 0.84, curve: 1.8 }, doorTop: 2.2 }));
CAR_SPECS.regiom.pan = [2.5]; CAR_SPECS.regiom.wireY = 5.45;
CAR_SPECS.regioc.pan = [];

// ---------------------------------------------------------------- Paletten-abhängige Typen (Straßenbahn, U-Bahn, S-Bahn anderer Städte)
const PALETTE_CACHE = {};
function palStr(p) { return (p[0] + p[1]).replace(/#/g, ''); }

// Straßenbahn: Niederflur-Gelenkwagen (Siemens Combino/Avenio, Bombardier Flexity ähnlich), 2,40 m breit
export function tramTypes(pal) {
  const key = 'tram' + palStr(pal);
  if (PALETTE_CACHE[key]) return PALETTE_CACHE[key];
  const sp = tramCars({ id: key, W: 2.4, H: 3.45, sill: 1.0, top: 2.35, lower: pal[0], upper: pal[1], door: pal[1], doors: 2, Lc: 9.6, Lm: 10.4, pvc: 3.0, nose: { len: 1.4, tipW: 0.8, tipH: 0.86, curve: 2 } });
  sp.cab.bellows = true; sp.mid.bellows = true;
  CAR_SPECS[sp.cab.id] = sp.cab; CAR_SPECS[sp.mid.id] = sp.mid;
  return (PALETTE_CACHE[key] = { cab: sp.cab.id, mid: sp.mid.id });
}
// U-Bahn nach Baureihen-Muster (Großprofil 2,65 m): Wagen 17 m, Doppel-/Vierwagenzug
export function metroTypes(pal, small) {
  const key = 'metro' + (small ? 's' : 'l') + palStr(pal);
  if (PALETTE_CACHE[key]) return PALETTE_CACHE[key];
  const sp = metroCars({ id: key, W: small ? 2.3 : 2.65, H: small ? 3.2 : 3.5, floor: small ? 0.95 : 1.0, sill: 1.85, top: 2.95, lower: pal[0], upper: pal[0], door: pal[1], doors: small ? 3 : 3, Lc: small ? 16.2 : 17.4, Lm: small ? 16.0 : 17.2, pv: small ? 5.6 : 6.0, nose: { len: 1.1, tipW: 0.9, tipH: 0.95, curve: 2 } });
  CAR_SPECS[sp.cab.id] = sp.cab; CAR_SPECS[sp.mid.id] = sp.mid;
  return (PALETTE_CACHE[key] = { cab: sp.cab.id, mid: sp.mid.id });
}
// S-Bahn anderer Städte: Gleichstrom/Wechselstrom-Triebzug ähnlich BR 420/423/481 (3,0 m breit)
export function sbahnTypes(pal, wire) {
  const key = 'sb' + (wire ? 'w' : 'r') + palStr(pal);
  if (PALETTE_CACHE[key]) return PALETTE_CACHE[key];
  const sp = sbahnCars({ id: key, W: 2.98, H: 3.92, floor: 1.0, sill: 1.95, top: 3.08, lower: pal[0], upper: pal[1], door: pal[0], doors: 3, Lc: 21.0, Lm: 20.2, pv: 7.2, nose: { len: 2.0, tipW: 0.8, tipH: 0.9, curve: 2 } });
  if (wire) { sp.mid.pan = [0]; sp.mid.wireY = 5.45; }
  CAR_SPECS[sp.cab.id] = sp.cab; CAR_SPECS[sp.mid.id] = sp.mid;
  return (PALETTE_CACHE[key] = { cab: sp.cab.id, mid: sp.mid.id });
}

// ---------------------------------------------------------------- Zugbildung
// Eine Einheit: Liste von { t: Typ-ID, flip }; flip = Wagen steht mit dem Führerstand am Ende der Einheit
const unit3 = (c, m) => [{ t: c }, { t: m }, { t: c, flip: true }];
const rep = (u, n) => { const o = []; for (let i = 0; i < n; i++) o.push(...u); return o; };

// kind: 0 Fernbahn/Regionalbahn, 1 S-Bahn, 2 U-Bahn, 3 Straßenbahn.
export const MODELS = {
  hh474: { label: 'S-Bahn Hamburg ET 474', kind: 1, v: 33, acc: 0.95, brk: 1.0, every: true, make: (r) => rep(unit3('hh474c', 'hh474m'), r < 0.55 ? 2 : r < 0.85 ? 1 : 3) },
  hh490: { label: 'S-Bahn Hamburg ET 490', kind: 1, v: 33, acc: 1.0, brk: 1.0, every: true, make: (r) => rep(unit3('hh490c', 'hh490m'), r < 0.5 ? 2 : r < 0.8 ? 1 : 3) },
  hhDT5: { label: 'U-Bahn Hamburg DT5', kind: 2, v: 22, acc: 1.1, brk: 1.2, every: true, make: (r) => rep(unit3('hhDT5c', 'hhDT5m'), r < 0.6 ? 2 : 1) },
  hhDT4: { label: 'U-Bahn Hamburg DT4', kind: 2, v: 22, acc: 1.0, brk: 1.1, every: true, make: (r) => rep(unit3('hhDT4c', 'hhDT4m'), r < 0.6 ? 2 : 1) },
  ice4: { label: 'ICE 4 (BR 412)', kind: 0, v: 48, acc: 0.5, brk: 0.7, long: true, make: (r) => { const n = r < 0.55 ? 12 : 7; const o = [{ t: 'ice4c' }]; for (let i = 1; i < n - 1; i++) o.push({ t: (i === 2 || i === n - 3) ? 'ice4p' : 'ice4m' }); o.push({ t: 'ice4c', flip: true }); return o; } },
  ice3: { label: 'ICE 3 (BR 403/407)', kind: 0, v: 51, acc: 0.55, brk: 0.75, long: true, make: (r) => { const o = [{ t: 'ice3c' }, { t: 'ice3m' }, { t: 'ice3p' }, { t: 'ice3m' }, { t: 'ice3m' }, { t: 'ice3p' }, { t: 'ice3m' }, { t: 'ice3c', flip: true }]; if (r < 0.25) return [...o, ...o]; return o; } },
  re146: { label: 'Regional-Express (Lok 146 + Doppelstockwagen)', kind: 0, v: 40, acc: 0.6, brk: 0.8, make: (r) => {
    const n = 3 + Math.floor(r * 3); const mid = []; for (let i = 0; i < n; i++) mid.push({ t: 'dosto' });
    return r < 0.5 ? [{ t: 'br146' }, ...mid, { t: 'dostoSt', flip: true }] : [{ t: 'dostoSt' }, ...mid, { t: 'br146', flip: true }];
  } },
  regio: { label: 'Regional-Triebzug', kind: 0, v: 38, acc: 0.8, brk: 0.9, make: (r) => rep([{ t: 'regioc' }, { t: 'regiom' }, { t: 'regioc', flip: true }], r < 0.5 ? 1 : 2) },
};
// Modelle je Region/Stadt (Wagenfolge aus der Palette)
export function genericModel(kind, pal, key) {
  if (kind === 3) {
    const t = tramTypes(pal.tram);
    return { label: 'Straßenbahn' + (pal.name ? ' ' + pal.name : ''), kind: 3, v: 15, acc: 1.1, brk: 1.3, every: true, make: (r) => [{ t: t.cab }, { t: t.mid }, { t: t.cab, flip: true }].concat(r < 0.25 ? [] : []) };
  }
  if (kind === 2) {
    const t = metroTypes(pal.metro, pal.id === 'be' && Math.random() < 0.5);
    return { label: 'U-Bahn' + (pal.name ? ' ' + pal.name : ''), kind: 2, v: 22, acc: 1.1, brk: 1.2, every: true, make: (r) => rep([{ t: t.cab }, { t: t.cab, flip: true }], r < 0.5 ? 2 : 3) };
  }
  // S-Bahn
  const t = sbahnTypes(pal.sbahn, true);
  return { label: 'S-Bahn' + (pal.name ? ' ' + pal.name : ''), kind: 1, v: 33, acc: 0.95, brk: 1.0, every: true, make: (r) => rep(unit3(t.cab, t.mid), r < 0.5 ? 2 : 1) };
}
