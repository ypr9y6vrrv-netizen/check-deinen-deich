// Entwurf eines Hauses: Nutzung, Geschosse, Bauweise der Gegend (culture.js), Dach, Zutaten, eingetragener Baustoff und Farbe.
// Hängt nur von Grundriss, Lage und den Zufallszahlen des Hauses ab: Jeder Worker entwirft dasselbe Haus gleich.
import { hexToRgb } from './meshbuf.js';
import { hash32 } from '../shared/geo.js';
import { M, M_WALL, M_LAYER, FACADE0, recolor } from '../shared/surf.js';
import { PAL, choose } from './culture.js';
import { planFaith, planFaithPart, planTurm, planTenshu, planDenkmal, planPfeiler, planKuppelhalle } from './faith.js';
import { inRing } from './plots.js';

const C = (l) => l.map(hexToRgb);
const NAMED = { white: '#f4f4f0', black: '#3a3a3a', gray: '#9a9a9a', grey: '#9a9a9a', beige: '#e6dcc3', lightyellow: '#f1e8c4', yellow: '#e2c458', red: '#a84338', brown: '#7d5c46', teal: '#4f8d8a', blue: '#5b7da6', green: '#6f8f6c', orange: '#cf8a52', silver: '#c0c4c6', lightgrey: '#cfcfcc', lightgray: '#cfcfcc', darkgrey: '#6f7072', darkgray: '#6f7072', pink: '#dcb0a8', tan: '#cdb591', cream: '#efe8d0', maroon: '#7c3b36', lightblue: '#b7cbd6', goldenrod: '#c9a45a', gold: '#d2b058', coral: '#cf8b74', salmon: '#d9a08e', firebrick: '#96453c', indianred: '#b2695f', darkred: '#7f3a34', wheat: '#e6d5b1', ivory: '#f1eedf', sandybrown: '#d6a878', chocolate: '#9a6b48', sienna: '#94614a', khaki: '#d8cd9c', navy: '#3f4d66', darkblue: '#3f4d66', darkgreen: '#4c6650', lightgreen: '#b9cbab', olive: '#85835a', purple: '#7d6580', turquoise: '#8fbab6', linen: '#efe8dc', bisque: '#ecdcc4', peachpuff: '#eccfb6', antiquewhite: '#efe6d6', cornsilk: '#f0e9d2', slategray: '#737d87', slategrey: '#737d87', dimgray: '#6b6b69', dimgrey: '#6b6b69' };
// In den Kacheln steht statt einer Hausfarbe oft nur eine feste Kennfarbe für das Baumaterial (building:material)
export const STOFF = { '#5a81a0': 'glas', '#bd8161': 'ziegel', '#dadbdb': 'putz', '#d48741': 'holz', '#d3c2b0': 'beton', '#b4a995': 'stein', '#9d8b75': 'lehm', '#b7b1a6': 'blech', '#6a7880': 'block', '#b3b0a9': 'fachwerk' };
const SHED = C(['#a9855f', '#8c6d4f', '#b79a76', '#7f7a70']), BANDS = C(['#a63a34', '#2f5f8f', '#3f7a4c', '#c98a2c', '#5b6168', '#e0dfda', '#7a3f6a']), SHOPS = C(['#ece9e1', '#e3ddcf', '#d8d9d6']), RED = C(['#8f3a2c', '#7f3327', '#9a4435', '#a5543f']), GREYWOOD = C(['#8d8478', '#7d7469', '#9a9083']);

export const pick = (l, h) => l[Math.min(l.length - 1, Math.floor(h * l.length))];
export const levelsOf = (H) => { const n = Math.max(1, Math.round(H / 3.66)); return Math.abs(Math.ceil(n * 3.66 - 0.01) - H) < 0.6 ? n : 0; };   // Höhe stammt aus der Geschosszahl?
const wallOf = (s) => M_WALL[s.up] || 0;
// Welche Wandwerkstoffe zu einem eingetragenen Baustoff passen
const PASST = { ziegel: [M.BRICK, M.HOLLOW], holz: [M.LAP, M.WOOD, M.LOGS], stein: [M.ASHLAR, M.RUBBLE], lehm: [M.CLAY], putz: [M.PLASTER], blech: [M.CORR] };
const CULTMAT = { ziegel: [M.BRICK, 'klinker'], stein: [M.ASHLAR, 'sandgrau'], putz: [M.PLASTER, 'altbau'], beton: [M.CONCRETE, 'concrete'], holz: [M.LAP, 'holzhell'] };
const TIMBER = new Set([M.F_TIMBER, M.FACHWERK_ZIEGEL, M.F_ALTLAND]);
// Übliche Geschosse der Mehrfamilienhäuser, wo die Karte nichts weiß
const BLOCKS = { hk: [9, 22], cn_n: [5, 7], cn_s: [5, 8], cn_w: [5, 6], kr: [4, 6], jp: [3, 6], tw: [4, 6], vn: [3, 6], sg: [8, 14], th: [3, 5], eg: [4, 8], tr: [4, 6], tr_i: [4, 6], ir: [4, 5], ru: [5, 9], ua: [5, 9], by: [5, 9], zas: [4, 5], balt: [4, 5], bg: [5, 8], ro: [4, 8], hu: [3, 5], pl: [4, 5], gr: [4, 6], es_c: [4, 7], es_ost: [4, 7], es_and: [3, 5], pt: [3, 5], it_n: [3, 6], it_c: [3, 5], it_s: [3, 6], it_lig: [4, 6], fr_paris: [5, 7], us_nyc: [4, 6], br: [3, 5], ar: [3, 6], in: [3, 5], bd: [4, 7], pk: [2, 4], dz: [4, 6], il: [3, 5], jo: [3, 5], lb: [4, 7], golf: [3, 5], ye: [4, 6], mc: [6, 11], no: [3, 5], se: [3, 5], fi: [3, 6], at_w: [4, 6] };

// Anteil der Häuser mit Zwerchgiebel zur Straße (m: in der Mitte)
const ZWERCH = { klinker: 0.24, klinkerneu: 0.4, klinkergelb: 0.2, reet: 0.2, reetweiss: 0.2, putz: 0.12, putzweiss: 0.2, bayernflach: 0.12, putzschiefer: 0.12, schwabe: 0.08, schwede: 0.22, norweger: 0.12, daenputz: 0.2, englisch: 0.4, englischputz: 0.35, cotswold: 0.4, schotte: 0.15, pavillon: 0.12, normanne: 0.25, loire: 0.15, polen: 0.2, tscheche: 0.12, balte: 0.2, russziegel: 0.12, isba: 0.25,
  neuengland: 0.22, cape: 0.1, vorstadt: 0.55, farmhaus: 0.4, ranch: 0.35, suedstaaten: 0.45, craftsman: 0.35, viktorianisch: 0.35, floridahaus: 0.45, floridaschindel: 0.5, stucco: 0.4, kaliranch: 0.3, quebec: 0.12, australien: 0.5, auputz: 0.4, neuseeland: 0.4, queenslander: 0.35, brasilsued: 0.2, brasilien: 0.2, thaimodern: 0.45, thai: 0.2, javaner: 0.2, malaye: 0.3, kerala: 0.35, ceylon: 0.25, suedafrika: 0.3, suedziegel: 0.25, kap: 1, chile: 0.15 };
const MITTE = new Set(['kap', 'schwede', 'neuengland', 'farmhaus', 'putzweiss', 'klinkerneu', 'daenputz', 'loire', 'isba']);
// Fassade nach dem eingetragenen Baumaterial, wenn die Gegend keine eigene Bauweise dafür hat
function material(D, stoff, type, pal, h, area) {
  const big = type === 'office' || type === 'tower' || type === 'part' || type === 'block' || type === 'school' || type === 'station', low = type === 'house' || type === 'barn' || type === 'garage' || type === 'shed', home = type === 'house';
  const plain = (m, c) => { D.up = D.up && D.up !== M.F_HALL ? D.up : 0; D.plain = m; D.wall = c; if (!D.up && !D.gf) D.gf = 0; };
  const flat = () => { D.roof = 'flat'; D.roofLay = M.FLATROOF; D.roofCol = pick(PAL.flat, h(19)); };
  switch (stoff) {
    case 'glas': D.wall = pal(PAL.frame);
      if (big || type === 'hall' || D.W > 6.5) { D.up = M.F_GLASS; D.ax = 3.6; if (D.gf && !D.shop) { D.gf = M.G_OFFICE; D.gv = null; D.gh = Math.min(4.2, Math.max(3.4, D.W)); } if (D.roof !== 'flat') flat(); }
      else if (area > 30) { D.up = 0; D.gf = M.G_OFFICE; D.gv = null; D.gh = Math.max(2.8, D.W); flat(); D.door = false; }
      break;
    case 'ziegel': D.wall = pal(PAL.klinker); if (big || home) { D.up = M.F_BRICK; if (home) D.gf = M.G_BRICK; } else plain(M.BRICK, D.wall); break;
    case 'putz': if (wallOf(D) !== M.PLASTER) { D.up = home ? M.F_HOUSE : M.F_PLASTER; if (D.gf && !D.shop && home) D.gf = M.G_HOME; } D.wall = pal(low ? PAL.house : D.up === M.F_ALTBAU ? PAL.altbau : PAL.plaster); if (!D.up) D.plain = M.PLASTER; break;
    case 'beton': case 'block': D.wall = pal(PAL.concrete); if (big) D.up = D.up === M.F_BALCONY || (stoff === 'beton' && h(43) < 0.6) ? (D.up === M.F_BALCONY ? D.up : M.F_BAND) : M.F_PLASTER; else if (home) { D.up = M.F_HOUSE; D.gf = M.G_HOME; } else plain(M.CONCRETE, D.wall); break;
    case 'stein': case 'lehm': D.wall = pal(stoff === 'stein' ? PAL.bruchstein : PAL.lehm); if (big) { D.up = stoff === 'stein' ? M.ALTBAU_STEIN : M.F_ADOBE; D.ax = 2.9; } else if (home) { D.up = stoff === 'stein' ? M.F_STONE : M.F_ADOBE; D.gf = stoff === 'stein' ? M.G_STONE : M.G_LEHM; } else plain(stoff === 'stein' ? M.RUBBLE : M.CLAY, D.wall); break;
    case 'blech': D.wall = pal(PAL.hall); if (big) D.up = D.up === M.F_GLASS ? D.up : M.F_BAND; else if (home) { D.up = M.WELLBLECH; D.gf = 0; } else { D.plain = M.METAL; D.raw = true; if (type !== 'hall') D.up = 0; } break;
    case 'holz': D.wall = pal(PAL.holzhell); if (big || home) { D.up = M.BRETT; if (home) D.gf = 0; } else plain(M.WOOD, D.wall); break;
    case 'fachwerk': if (big || home) { D.up = M.F_TIMBER; D.wall = pal(PAL.schwarzweiss); D.gf = big && D.gf ? D.gf : 0; if (D.roof !== 'flat') D.pitch = Math.max(D.pitch, 0.95); } break;
  }
}

// Viertel, die ein Baustoff prägt, ohne dass er bei jedem Haus eingetragen ist: Hamburger Kontorhausviertel und Speicherstadt
const VIERTEL = [[53.5480, 10.0032, 270, 'ziegel'], [53.5441, 9.9895, 300, 'ziegel'], [53.5446, 9.9975, 330, 'ziegel']];
export const viertelIn = (plots) => { const S = plots.size, L = []; if (plots.tx === undefined) return L; for (const [la, lo, r, stoff] of VIERTEL) { const s = Math.sin(la * Math.PI / 180), x = ((lo + 180) / 360 * 16384 - plots.tx) * S, z = ((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 16384 - plots.ty) * S; if (x > -r && z > -r && x < S + r && z < S + r) L.push({ x, z, r, stoff }); } return L; };

// Bauart, Geschosse und Dach festlegen. ctx: { plots, R (regionOf), K (cultureAt), roads, shops, marks }
// Gebäude am Flughafen (flugfeld.js) → Bauart
const FLUGBAU = { parkhaus: 'parkhaus', kontrollturm: 'kontrollturm', hotel: 'hotel', station: 'terminal', miet: 'terminal' };
export function design(b, S, ctx) {
  const { R, K } = ctx, h = (n) => hash32(S.a, S.b, n), a = b.area, g = (n) => hash32(S.g, 91, n);
  // Nachbarschaft (Zelle von 170 m): Siedlungen entstehen meist in einem Stil
  const cell = (n) => hash32(Math.floor(b.cx / 170) + 97 * (ctx.plots.tx || 0), Math.floor(b.cz / 170) + 89 * (ctx.plots.ty || 0), n);
  const mark = ctx.marks ? ctx.marks.get(b.i) : null;
  const known = b.H !== 5, part = b.minH > 0.5;
  const dens = ctx.plots.urbanAt(b.cx, b.cz), land = ctx.plots.landAt(b.cx, b.cz), th = known ? 0 : ctx.plots.typicalH(b.cx, b.cz);
  const road = ctx.roads ? ctx.roads.near(b.cx, b.cz, 45) : null;
  const front = !ctx.roads || (road && road.d < 26);
  const last = (b.last || 0) > a * 0.25, lv = known && !last ? levelsOf(b.H) : 0;   // last: Darauf stehen weitere Stockwerke (buildings.js)
  const D = { mark, land, dens, road, wall: null, plain: M.PLASTER, raw: false, gf: 0, gv: null, gh: 0, ax: 3.1, sh: 2.95, up: M.F_PLASTER, n: 1, W: 3, roof: 'flat', pitch: 0.85, roofLay: M.FLATROOF, roofCol: pick(PAL.flat, h(19)), shop: 0, eo: 0.42, vo: 0.28, ch: 0.66, dorm: 0.3, solar: R.solar ? 0.14 : 0, x: NONE, bal: null, lift: 0, s: null, K: '', alt: 0, trim: 0, cross: 0 };
  const pal = (p, n = 5) => pick(p, h(n));
  const setLevels = (n, sh) => { D.n = n; D.sh = sh; D.W = known && !lv ? D.wallH || Math.max(2.4, b.H - b.minH) : n * sh; };
  const n0 = known ? Math.max(1, lv || Math.round((b.H - b.minH) / 3.3)) : 0;
  const key = String((typeof b.p.colour === 'string' && b.p.colour) || (mark && mark.farbe) || '').toLowerCase(); let stoff = STOFF[key] || '';
  if (!key && a > 60 && b.H !== 5) for (const v of ctx.viertel || []) if (Math.hypot(b.cx - v.x, b.cz - v.z) < v.r) stoff = v.stoff;

  // Bauweise wählen, die zu Geschossen, Grundriss und eingetragenem Baustoff passt; Hausreihen und Siedlungen einheitlich
  const square = b.rect && b.box.hl < b.box.hw * 1.6;
  const fits = (s, n) => n >= (s.nmin || 1) && n <= (s.nmax || 99) && (s.roof === 'jurte' || s.roof === 'huette' ? square && a > 9 && a < 75 : s.roof === 'kegel' ? b.rect && a < 180 : true) && (s.lay !== M.THATCH || (n < 3 && !S.row));
  const recipe = (list, n) => {
    const own = S.row ? g(23) : g(28) < 0.42 ? cell(23) : g(23), ok = PASST[stoff];
    if (ok || stoff === 'fachwerk') { const L = list.filter(e => fits(e.s, n) && (ok ? ok.includes(wallOf(e.s)) && !TIMBER.has(e.s.up) : TIMBER.has(e.s.up))); if (L.length) return pickBy(L, own); }
    for (let t = 0; t < 7; t++) { const s = choose(list, t ? hash32(S.g, t, 24) : own).s; if (fits(s, n)) return s; }
    const L = list.filter(e => fits(e.s, n)); return L.length ? pickBy(L, own) : choose(list, own).s;
  };
  const roofOf = (s) => {
    if (last) return;   // bleibt flach
    let kind = s.roof; const q = g(31); if (kind === 'gable' && s.hip && q < s.hip) kind = q > s.hip * 0.72 && K.id.startsWith('de') ? 'halfhip' : 'hip';
    D.roof = kind; D.pitch = s.lo + (s.hi - s.lo) * g(4); D.roofLay = s.lay; D.roofCol = pick(pick(s.rc, g(17)), g(18));
  };
  // Eingetragene Höhen reichen meist bis zum First: Dach abziehen, dann die Geschosse
  const roofH = () => { if (D.roof === 'flat' || !known || lv || part) return 0; const w = b.box ? b.box.hw : Math.sqrt(a) / 2; return D.roof === 'mansard' ? 3.4 : D.roof === 'gambrel' ? w * 0.93 : Math.min(6.6, w * D.pitch); };
  const underRoof = (sh) => { const r = roofH(); if (!r) return n0; const W = Math.max(b.H * 0.52, b.H - r, 2.5); D.wallH = W; return Math.max(1, Math.round((W - 0.2) / sh)); };
  // Alles, was die Bauweise vorgibt
  const take = (s) => {
    D.s = s; D.K = s.id; D.alt = s.alt; D.trim = s.trim; D.up = s.up; D.gf = s.gf; D.cross = S.row ? 0 : ZWERCH[s.id] || 0; D.crossMid = MITTE.has(s.id); D.ax = s.ax || 3.2; D.wall = pal(s.pal); D.x = s.x ? new Set(s.x.split(',')) : NONE; D.bal = s.bal || null; roofOf(s);
    if (s.eo !== undefined) D.eo = s.eo; if (s.vo !== undefined) D.vo = s.vo; if (s.ch !== undefined) D.ch = s.ch; if (s.dorm !== undefined) D.dorm = s.dorm; if (s.solar !== undefined) D.solar = s.solar;
    if (D.x.has('stiege')) D.lift = 0.95; if (D.x.has('stelz')) D.lift = 1.9 + h(44) * 0.4;
  };

  // Schlanke hohe Bauten sind Türme, keine Wohnhäuser: Rathaus-, Schloss- und Glockentürme, Minarette, Schornsteine – aber nicht die Spitzen von Hochhäusern
  function schlank() {
    if (!known || !b.box || a > 240 || b.H < 16 || b.H > (b.outer.length >= 14 ? 420 : 150) || stoff === 'glas' || stoff === 'blech') return false; const w = Math.min(b.box.hl, b.box.hw), l = Math.max(b.box.hl, b.box.hw);
    if (l > w * 1.8 || a < w * l * 1.8 || (part ? b.minH < 9 || b.H < 22 || a > 180 : b.H < Math.sqrt(a) * 2.5) || (a > 45 && /^(jp|kr|hk|cn|tw|vn|sg|th|ph|my|id)/.test(K.id) && b.outer.length < 11)) return false;
    for (const q of ctx.plots.around(b.cx, b.cz, 14)) if (q !== b && q.H !== 5 && q.area > 260 && q.H > Math.max(45, b.H * 0.62) && q.minH < b.H) return false;
    return true;
  }
  // Fernsehturm: sehr schlanker Schaft (rund oder auf Beinen) mit einer breiteren runden Kanzel. Liefert die Breite des Schafts, sonst 0
  function funkturm() {
    if (!known || !b.box || a > 2400) return 0; const breit = (q) => 2 * Math.sqrt(q.area / Math.PI), form = (q, k) => q.box && Math.max(q.box.hl, q.box.hw) < Math.min(q.box.hl, q.box.hw) * k, rund = (q) => q.outer.length >= 14 && form(q, q.area < 60 ? 1.8 : 1.3), schaft = (q) => { const u = breit(q), hh = q.H - q.minH; return hh > 60 && u < 24 && hh > u * (rund(q) ? 7 : 11) && form(q, 9); };
    if (!rund(b) && !schaft(b)) return 0; const e = rund(b) ? 9 : 24, L = ctx.plots.around(b.cx, b.cz, e).filter(q => q.H !== 5 && Math.hypot(q.cx - b.cx, q.cz - b.cz) < e); let w = 0, k = false; for (const q of L) if (q.minH < 16 && schaft(q)) { w = Math.max(w, breit(q)); k = k || rund(q); }
    return w && L.some(q => rund(q) && q.minH > (k ? 25 : 90) && breit(q) > w * 1.2) ? w : 0;
  }
  // Paare gleicher Pfeiler, die für sich stehen (Brückenköpfe, Tore), sind Denkmäler und keine Kirchtürme
  const paar = () => {
    if (part || a > 75 || b.H > 34) return false; let r = false; for (const q of ctx.plots.around(b.cx, b.cz, 75)) {
      if (q === b || q.skip) continue; const dx = Math.max(q.x0 - b.x1, b.x0 - q.x1, 0), dz = Math.max(q.z0 - b.z1, b.z0 - q.z1, 0), d = Math.hypot(dx, dz);
      if (Math.abs(q.H - b.H) < 1.1 && q.minH < 1 && q.area > a * 0.66 && q.area < a * 1.5 && d > 5 && d < 70) r = true; else if (d < 2.5 && q.area > a * 0.5) return false; } return r;
  };
  // Große runde Hallen (Arenen, Kongresshallen, Planetarien): flache Kuppel auf niedriger Wand
  const rundhalle = () => {
    if (part || !known || last || b.H < 11 || b.H > 90 || a < 1300 || b.holes.length || b.outer.length < 28 || (land === 'industrial' && a < 9000) || b.H > Math.sqrt(a / Math.PI) * 1.15) return false;
    const P = b.outer, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; let lo = Infinity, hi = 0; for (let i = 0; i < P.length; i += 2) { const d = Math.hypot(P[i] - x, P[i + 1] - z); lo = Math.min(lo, d); hi = Math.max(hi, d); } return hi < lo * 1.09;
  };
  // Höhe des größeren Bauteils, aus dem dieses herausragt (Kuppel im Tambour)
  const huelle = () => { let y = 0; for (const q of ctx.plots.around(b.cx, b.cz, 1)) if (q !== b && !q.skip && q.minH < b.minH + 1 && q.H > y && q.H < b.H - 1 && q.area > b.area && inRing(q.outer, b.cx, b.cz)) y = q.H; return y; };
  // Turmhelm: Das Bauteil steckt in einer kaum breiteren Stufe desselben Turms und ragt weit daraus hervor. Liefert deren Oberkante, sonst 0
  const stufe = () => { if (!b.box) return 0; const w = Math.min(b.box.hl, b.box.hw) * 2, m = Math.sqrt(b.area) * 0.4; let y = 0; for (const q of ctx.plots.around(b.cx, b.cz, 1)) if (q !== b && !q.skip && q.H !== 5 && q.H > y && q.H > b.minH + 8 && q.H < b.H - w * 1.8 && q.H > b.H * 0.3 && q.area > b.area * 0.9 && q.area < b.area * 3.6 && Math.hypot(q.cx - b.cx, q.cz - b.cz) < m) y = q.H; return y; };
  // Folgt über diesem Bauteil noch eines? 2: Es steckt darin (alle beginnen am Boden) und überragt es nur zum Teil
  const drauf = () => { let r = false; for (const q of ctx.plots.around(b.cx, b.cz, Math.max(b.x1 - b.x0, b.z1 - b.z0) / 2)) {
    if (q === b || q.skip || q.H <= b.H + 0.5 || q.x0 >= b.x1 - 0.5 || q.x1 <= b.x0 + 0.5 || q.z0 >= b.z1 - 0.5 || q.z1 <= b.z0 + 0.5) continue;
    if (q.minH > 1) { if (q.minH < b.H + 5 && (q.minH > b.H - 3 || (q.minH > b.minH + 2 && (inRing(b.outer, q.cx, q.cz) || inRing(q.outer, b.cx, b.cz))))) return true; }
    else if (b.minH < 1 && q.H !== 5 && q.area < b.area * 0.99 && q.area > b.area * 0.08 && Math.hypot(q.cx - b.cx, q.cz - b.cz) < Math.sqrt(b.area) * 0.18 && inRing(b.outer, q.cx, q.cz)) { if (q.area > b.area * 0.3) return true; r = 2; }
  } return r; };

  let type;
  if (mark && mark.kind) type = mark.kind === 'faithpart' ? 'part' : mark.kind === 'schloss' ? 'block' : mark.kind;
  else if (FLUGBAU[b.flug] && !part) type = b.flug === 'hotel' ? (b.H >= 36 ? 'tower' : b.H > 9 ? 'office' : 'block') : FLUGBAU[b.flug];   // vor den Türmen: Flughafengebäude aus der Karte
  else if (part || b.H > 60 ? funkturm() : 0) type = 'funk';
  else if (schlank()) type = paar() ? 'pfeiler' : 'turm';
  else if (!b.flug && rundhalle()) type = 'rundhalle';
  else if (b.flug && (!part || b.flug === 'terminal')) type = b.flug;   // Abfertigungsgebäude und Hangars (flugfeld.js)
  else if (part) type = 'part';
  else if (known && b.H >= 36) type = b.H < Math.sqrt(a) * 0.72 ? (R.old || !K.hoch ? 'block' : 'office') : 'tower';
  else if (a < 16) type = K.id === 'mn' && square ? 'house' : 'shed';
  else if (!known && a < (K.small || 46) && !S.row) type = 'garage';
  else if (land === 'garages') type = 'garage';
  else if (land === 'industrial') type = n0 >= 4 ? 'office' : a > 220 || h(1) < 0.5 ? 'hall' : 'house';
  else if (land === 'commercial' || land === 'retail') type = a > 800 && n0 < 4 && dens < 0.88 ? 'hall' : n0 >= 3 || (th > 13 && a > 150) ? (h(1) < 0.55 ? 'office' : 'block') : a > 350 ? 'hall' : 'block';
  else if (/school|university|college|kindergarten|hospital/.test(land)) type = a > 180 ? 'school' : 'house';
  else if (dens < 0.42 && a > 230 && !known) type = 'barn';
  else if (n0 >= 3 || th > 9.5) type = a < 70 && !known ? 'garage' : 'block';
  else if (a < 330) type = 'house';
  else type = !known && a > 1500 ? 'hall' : 'block';
  D.type = type;

  // Dachfarbe wie bei den Häusern der Gegend
  const typical = () => choose(K.h, cell(23)).s;
  const roofTone = () => { const s = typical(); return s.lay === M.TILES || s.lay === M.BIBER || s.lay === M.SLATE ? recolor(pick(pick(s.rc, g(17)), g(18)), s.lay, M.TILES) : pick(R.na ? PAL.dark : PAL.tile, g(18)); };
  const pitched = (kind, tan, lay, col) => { D.roof = kind; D.pitch = tan; D.roofLay = lay; D.roofCol = col; };

  switch (type) {
    case 'shed': D.up = 0; D.raw = true; D.plain = K.blech ? M.METAL : M.WOOD; D.wall = K.blech ? pick(PAL.wellrost, h(5)) : R.nordic ? pick(RED, h(5)) : pick(SHED, h(5)); D.W = 2.2; pitched(h(7) < 0.5 ? 'gable' : 'flat', 0.35, M.SEAM, pick(PAL.dark, h(6))); D.eo = D.vo = 0.15; break;
    case 'garage': {
      const s = typical(), wm = wallOf(s), hut = K.blech || K.heiss;   // kleines Nebengebäude in der Art der Nachbarhäuser
      D.up = 0; D.plain = wm && !TIMBER.has(s.up) ? wm : M.PLASTER; D.wall = pal(s.pal); D.W = known ? Math.min(4.5, b.H) : 2.7; D.door = (front || h(8) < 0.5) && !hut; D.eo = Math.min(0.3, s.eo ?? 0.3); D.vo = Math.min(0.2, s.vo ?? 0.2);
      const flat = R.na || R.nordic || R.uk ? 0.15 : s.roof === 'flat' ? 1 : hut ? 0.2 : 0.72; if (h(7) >= flat && a > 14 && a < 70) pitched('gable', hut ? 0.25 : Math.min(0.7, s.lo || 0.6), hut ? M.CORR : s.lay === M.THATCH ? M.TILES : s.lay, hut ? pick(PAL.wellrost, h(6)) : pick(pick(s.lay === M.THATCH ? [PAL.tile] : s.rc, g(17)), g(18))); break;
    }
    case 'house': {
      const s = recipe(S.row ? K.r : K.h, known ? Math.min(3, n0) : 1); take(s);
      let n; const D0 = K.n;
      if (known) n = Math.min(4, underRoof(s.sh || 2.85)); else if (typeof s.n === 'number') n = s.n; else if (s.n) n = byShare(s.n, g(3)); else if (D0) n = S.row ? Math.max(D0[0] < 0.6 ? 2 : 1, byShare(D0, g(3))) : byShare(D0, h(3)); else n = S.row ? 2 : h(3) < 0.3 + dens * 0.45 ? 2 : 1;
      if (known && lv && s.n === 1 && n === 2 && s.lo > 0.9) { n = 1; D.knee = 0.7; }   // das zweite Geschoss ist das steile Dach
      setLevels(n, s.sh || 2.85); if (n === 1 && !known && s.lo > 0.6 && s.n !== 1) D.knee = 0.35 + h(45) * 0.5;   // Kniestock
      if (D.knee) D.W = D.sh + D.knee;
      break;
    }
    case 'barn': barn(); break;
    case 'hall': {
      const n = known ? n0 : 2; D.n = n; D.W = known ? Math.max(4, b.H - b.minH) : 5.6 + h(3) * 3 + Math.min(4, a / 2500); D.up = M.F_HALL; D.gf = M.G_HALL; D.gv = [0, 1, 2, 3]; D.gh = 4.3; D.ax = 4; D.wall = pal(PAL.hall); D.plain = M.METAL; D.raw = true;
      if (land === 'retail' || (land === 'commercial' && h(4) < 0.5)) { D.gf = M.G_MARKET; D.gv = [1, 2, 3, 2]; D.band = pick(BANDS, h(6)); }
      D.hallRoof = true; if (h(7) < 0.35) pitched('gable', 0.13, M.SEAM, pick(PAL.zinc, h(5))); D.eo = 0.1; break;
    }
    case 'huette': {   // Kleine Bauten am Vorfeld: Treppentürme der Fluggastbrücken, Technik, Wache
      D.W = known ? Math.max(2.6, b.H - b.minH) : a > 60 ? 6 + h(3) * 1.4 : 2.9; D.n = Math.max(1, Math.round(D.W / 3.4)); D.sh = D.W / D.n; D.wall = pick([[0.84, 0.85, 0.86], [0.74, 0.76, 0.78], [0.62, 0.65, 0.68]], h(5)); D.roofCol = [0.66, 0.67, 0.67]; D.solar = 0; D.ch = 0; D.ax = 3.2;
      if (a > 60) D.up = M.F_GLASS; else { D.up = 0; D.plain = M.METAL; D.raw = true; } break;
    }
    case 'terminal': {   // Abfertigungsgebäude: hohe Glasfassade, flaches helles Dach
      D.W = known ? Math.max(5.5, b.H - b.minH) : a > 9000 ? 17 + h(3) * 4 : a > 3000 ? 13 + h(3) * 3 : 8.5 + h(3) * 2; D.n = Math.max(1, Math.round(D.W / 4.4)); D.sh = D.W / D.n; D.up = M.F_GLASS; D.gf = M.G_OFFICE; D.gh = 4.2; D.ax = 3.6; D.wall = pick([[0.86, 0.87, 0.88], [0.78, 0.8, 0.82], [0.9, 0.89, 0.86], [0.7, 0.73, 0.76]], h(5)); D.roofCol = pick([[0.74, 0.75, 0.75], [0.82, 0.82, 0.8], [0.62, 0.64, 0.66]], h(19)); D.solar = 0; if (part) { D.gf = 0; D.gh = 0; } break;
    }
    case 'parkhaus': {   // offenes Parkhaus: dunkles Inneres, Brüstungen und Stützen baut flughafenbau.js davor
      D.W = Math.max(3.1, b.H - b.minH); D.n = Math.max(1, Math.round(D.W / 3.1)); D.sh = D.W / D.n; D.up = D.gf = 0; D.plain = M.PLAIN; D.raw = true; D.wall = [0.13, 0.13, 0.14]; D.roofLay = M.CONCRETE; D.roofCol = [0.64, 0.63, 0.61]; D.solar = D.ch = 0; D.eo = D.vo = 0; break;
    }
    case 'kontrollturm': { D.W = Math.max(8, b.H - b.minH - 5); D.n = 1; D.sh = D.W; D.up = D.gf = 0; D.plain = M.CONCRETE; D.wall = [0.84, 0.84, 0.82]; D.roofCol = [0.6, 0.6, 0.6]; D.solar = D.ch = 0; break; }
    case 'funk': {   // Fernsehturm: Schaft aus Beton, Kanzeln mit Fensterband, Kugel, Antennenmast
      const w0 = funkturm(), w = 2 * Math.sqrt(a / Math.PI), H = b.H - b.minH, kanzel = w > w0 * 1.2 && b.minH > 20; D.W = Math.max(0.6, H); D.n = 1; D.sh = D.W; D.solar = D.ch = 0; D.eo = 0.1; D.up = D.gf = 0; D.plain = M.CONCRETE; D.wall = [0.82, 0.82, 0.79]; D.roofLay = M.CONCRETE; D.roofCol = [0.62, 0.62, 0.6]; D.type = 'part'; D.funk = true;
      if (kanzel && H > w * 0.7 && H < w * 1.4) { D.cap = { art: 'kugel', h: H - 0.3, lay: M.METAL, col: [0.8, 0.82, 0.85] }; D.W = 0.3; D.plain = M.METAL; }
      else if (kanzel && H > 5.5) { D.up = M.F_BAND; D.n = Math.round(H / 3.6); D.sh = H / D.n; D.ax = 3.4; }
      else if (kanzel || w < w0 * 0.62) { D.plain = M.METAL; D.wall = kanzel || h(4) < 0.4 ? [0.86, 0.86, 0.84] : [0.74, 0.2, 0.15]; }
      if (b.minH < 16 && Math.max(b.box.hl, b.box.hw) > Math.min(b.box.hl, b.box.hw) * 1.5) { let k = null; for (const q of ctx.plots.around(b.cx, b.cz, 24)) if (q !== b && q.H !== 5 && q.minH > 60 && q.area > 300 && (!k || q.area > k.area)) k = q; if (k) { D.bein = [k.cx, k.cz]; D.plain = M.CONCRETE; D.wall = [0.8, 0.8, 0.77]; } }   // Strebe: läuft nach oben zum Schaft hin
      break;
    }
    case 'market': D.W = known && b.H > 5 ? Math.max(4.6, Math.min(8, b.H)) : 5.2; D.n = 1; D.up = 0; D.gf = M.G_MARKET; D.gv = [1, 2, 3, 2]; D.gh = 4.1; D.ax = 4; D.wall = pick(SHOPS, h(5)); D.band = mark.col || [0.35, 0.37, 0.4]; if (h(7) < 0.4 && a < 1900 && !K.heiss) pitched('gable', 0.32, M.TILES, h(8) < 0.6 ? pick(PAL.tile, h(9)) : pick(PAL.dark, h(9))); break;
    case 'station': {
      const n = known ? Math.max(1, n0) : a > 260 ? 2 : 1; setLevels(n, 3.7); const q = h(4) < K.br + 0.15, L = K.a.filter(e => fits(e.s, Math.max(2, n)) && !e.s.bal && !TIMBER.has(e.s.up)); D.up = q ? M.ALTBAU_ZIEGEL : M.F_ALTBAU; D.wall = q ? pal(PAL.klinker) : pal(PAL.altbau); D.gf = M.G_OFFICE; D.gh = 4.2; D.ax = 3.4;
      if (!R.eu && L.length) { const s = pickBy(L, h(24)); D.up = s.up; D.wall = pal(s.pal); roofOf(s); } else if (n < 5 && a < 2600) pitched('hip', 0.8, h(6) < 0.6 ? M.TILES : M.SLATE, h(6) < 0.6 ? roofTone() : pick(PAL.slate, h(8))); break;
    }
    case 'school': { setLevels(known ? n0 : 2 + (h(3) < 0.3 ? 1 : 0), 3.5); const q = h(4); D.up = q < 0.45 ? M.F_BAND : q < 0.45 + K.br * 0.55 ? M.F_BRICK : q < 0.8 ? M.F_PLASTER : M.F_ALTBAU; if (K.blech || K.heiss) D.up = q < 0.5 ? M.F_AFRIKA : M.F_PLASTER; D.gf = M.G_OFFICE; D.ax = 3.4; D.gh = 3.6; D.wall = D.up === M.F_BRICK ? pal(PAL.klinker) : D.up === M.F_ALTBAU ? pal(PAL.altbau) : pal(PAL.plaster); if (D.up !== M.F_BAND && h(7) < 0.5) pitched('hip', K.blech ? 0.35 : 0.6, K.blech ? M.CORR : M.TILES, K.blech ? pick(PAL.wellblech, h(8)) : roofTone()); break; }
    case 'office': case 'tower': case 'part': case 'turm': case 'pfeiler': case 'rundhalle': {
      const H = b.H - b.minH; const n = known ? Math.max(1, Math.round(H / 3.6)) : Math.max(2, Math.round((th || 11) / 3.66)); setLevels(n, 3.55); if (known) { D.W = Math.max(2.4, H); D.n = Math.max(1, Math.round(D.W / 3.55)); }
      const W = S.w, hw = W ? (n) => hash32(W.a, W.b, n) : h, top = W ? W.top : b.H;   // alle Teile eines Hochhauses würfeln gleich
      if (part && H < 5.5 && b.minH > 14 && a < 900) { D.up = 0; D.plain = hw(27) < 0.5 ? M.METAL : M.CONCRETE; D.wall = pick(PAL.concrete, hw(28)); break; }   // Technikaufbau
      const q = hw(4), hoch = type === 'tower' || (type === 'part' && W && top >= 48), res = hoch && !/commercial|retail|industrial/.test(land) && (top < 75 || (K.hoch && (top < 140 || hw(26) < 0.4)));
      if (hoch) {
        const L = K.t.filter(e => !!e.s.wohn === res), s = pickBy(L.length ? L : K.t, (W ? hash32(Math.floor(W.x / 170) + 97 * (ctx.plots.tx || 0), Math.floor(W.z / 170) + 89 * (ctx.plots.ty || 0), 25) : cell(25)) * 0.6 + hw(25) * 0.4); D.s = s; D.up = s.up; D.ax = s.ax || 3.2; D.sh = s.sh || 3.2; D.n = Math.max(1, Math.round(D.W / D.sh)); D.wall = pick(s.pal, hw(5)); D.bal = s.bal || null; D.x = s.x ? new Set(s.x.split(',')) : NONE; D.gf = part ? 0 : s.wohn ? s.gf : M.G_OFFICE; D.gh = s.wohn ? 3 : 4.2; if (top > 200 && D.up !== M.F_GLASS && hw(29) < 0.7) { D.up = M.F_GLASS; D.bal = null; if (!part) D.gf = M.G_OFFICE; } break;
      }
      D.up = q < 0.5 ? M.F_BAND : q < 0.8 ? M.F_GLASS : M.F_PLASTER;
      if (type === 'part' && D.W < 14 && q > 0.3) { if (q < 0.3 + K.br) D.up = M.F_BRICK; else { const s = pickBy(K.a, h(24)); D.up = s.up; D.s = s; } }
      D.wall = D.up === M.F_BRICK ? pal(PAL.klinker) : D.s ? pal(D.s.pal) : pal(PAL.office); D.ax = 3.6;
      if (!part) { D.gf = M.G_OFFICE; D.gh = 4.2; }
      break;
    }
    default: {   // block: Mehrfamilien- und Geschäftshäuser
      let n; const usual = BLOCKS[K.id];
      if (known) n = n0; else if (th > 9.5) { n = Math.max(1, Math.round(th / 3.66)); n = front ? Math.max(2, n - (h(3) < 0.35 ? 1 : 0)) : Math.max(1, Math.min(n - 1, 1 + Math.floor(h(3) * 3.2))); } else n = usual && dens > 0.5 && a > 110 ? usual[0] + Math.floor(cell(3) * (usual[1] - usual[0] + 0.99)) : 2 + (h(3) < 0.45 ? 1 : 0);
      const old = (mark && mark.kind === 'schloss') || (dens > 0.6 && n >= 2 && n <= 7 && h(33) < 0.3 + (dens - 0.6) * 2.4), s = recipe(old ? K.a : K.b, mark && mark.kind === 'schloss' ? Math.min(n, 4) : n); take(s);
      if (s.roof !== 'flat' && !s.alt && (n > 7 || (a > 1500 && !known))) { D.roof = 'flat'; D.roofLay = M.FLATROOF; D.roofCol = pick(PAL.flat, h(19)); }
      if (known && !lv && D.roof !== 'flat') n = underRoof(s.sh || 2.95);
      setLevels(n, s.sh || 2.95); D.gh = s.sh ? Math.max(3, s.sh) : 3;
      const sh = ctx.shops ? ctx.shops(b) : 0, eigen = M_LAYER[D.gf] === M.G_ROLL || M_LAYER[D.gf] === M.G_LATTICE;
      if (sh > 0 || (front && dens > 0.7 && n >= 3 && road && road.e.prof.rank >= 5 && h(6) < (eigen ? 0.75 : 0.4))) { D.shop = 1; if (!eigen) { D.gf = M.G_SHOP; D.lift = 0; D.x = without(D.x, 'stiege'); } D.gh = 4; D.ax = Math.max(D.ax, 3); D.W += known && !lv ? 0 : 1; }
    }
  }
  if (type === 'church' || type === 'faith') {
    planFaith(D, b, K, mark.seed === undefined ? h : (n) => hash32(mark.seed, 77, n), ctx.lat || 0);
    // Türme einzeln erfasst: Dann gilt die eingetragene Höhe dem First des Langhauses, bei großen Kirchen mit steilem Dach
    if (mark && mark.turm && known && !lv && b.box && D.roof === 'gable') { const w = Math.min(b.box.hl, b.box.hw), f = b.H - b.minH; if (f > (D.W + w * D.pitch) * 1.12 && f < w * 6) { D.pitch = Math.min(2, Math.max(D.pitch, f * 0.5 / w)); D.W = f - w * D.pitch; } }
  }
  else if (mark && mark.art) planDenkmal(D, b, hexToRgb(mark.farbe));
  else if (mark && mark.kind === 'faithpart') planFaithPart(D, b, K, (n) => hash32(mark.seed, 77, n), ctx.lat || 0, drauf(), huelle(), stufe());
  else if (type === 'turm') { planTurm(D, b, K, (n) => hash32(S.g, 77, n), ctx.lat || 0, drauf(), land, stufe()); D.type = type = 'part'; }
  else if (type === 'pfeiler') { planPfeiler(D, b, K, cell); D.type = type = 'part'; }
  else if (type === 'rundhalle') { planKuppelhalle(D, b, ctx.plots, h); D.type = type = 'part'; }
  else if (mark && mark.kind === 'schloss' && /^jp/.test(K.id) && known && b.H > 14 && a > 90 && b.rect) planTenshu(D, b, (n) => hash32(mark.seed, 77, n));
  // bekannter Baustoff eines Gotteshauses oder Turms
  if (D.cult && stoff && D.cult !== 'schlot') { const q = CULTMAT[stoff]; if (q) { D.plain = q[0]; D.wall = pick(PAL[q[1]], hash32(mark ? mark.seed : S.g, 77, 5)); } }
  if (type === 'kiosk') { D.W = 4.2; D.n = 1; D.up = 0; D.gf = M.G_MARKET; D.gv = [1, 1, 3, 2]; D.gh = 3.6; D.ax = 4; D.wall = [0.9, 0.9, 0.88]; D.band = mark.col || [0.4, 0.42, 0.45]; D.roof = 'flat'; }

  function barn() {
    D.W = known ? b.H * 0.6 : 4 + h(3) * 1.2; D.up = 0; D.gf = 0; D.ax = 4; D.gate = true; D.eo = 0.45; D.vo = 0.3; D.ch = 0; D.dorm = 0; const q = h(9), s = typical(), wm = wallOf(s);
    if (R.na) { D.plain = M.WOOD; D.raw = true; D.wall = q < 0.62 ? pick(RED, h(5)) : q < 0.8 ? [0.9, 0.88, 0.84] : pick(GREYWOOD, h(5)); D.W = known ? D.W : 4.6; pitched(q < 0.7 ? 'gambrel' : 'gable', 0.8, M.SEAM, pick(PAL.zinc, h(5))); D.weiss = true; return; }
    if (R.nordic) { D.plain = M.WOOD; D.raw = true; D.wall = pick(RED, h(5)); pitched('gable', 0.75, h(6) < 0.5 ? M.TILES : M.SEAM, h(6) < 0.5 ? pick(PAL.tile, h(8)) : pick(PAL.dark, h(8))); D.weiss = true; return; }
    if (K.blech || K.heiss) { D.plain = wm === M.CLAY || wm === M.HOLLOW || wm === M.BRICK ? wm : M.PLASTER; D.wall = pal(s.pal); D.gate = false; if (s.roof === 'flat') return; pitched('gable', 0.25, M.CORR, pick(PAL.wellrost, h(5))); return; }
    if (q < 0.34) { D.plain = M.WOOD; D.raw = true; D.wall = pick(GREYWOOD.concat(SHED), h(5)); }
    else if (q < 0.34 + K.br * 0.6) { D.plain = M.BRICK; D.wall = pal(PAL.klinker); }
    else if (wm === M.RUBBLE || wm === M.ASHLAR) { D.plain = M.RUBBLE; D.wall = pal(s.pal); }
    else { D.plain = M.PLASTER; D.wall = pal(PAL.house); D.gf = M.G_HALL; D.gv = [0, 3, 2, 3]; D.gate = false; }
    if (s.roof === 'gable' && s.hi < 0.6) pitched('gable', s.lo, s.lay, pick(pick(s.rc, g(17)), g(18))); else pitched('gable', 0.5 + h(4) * 0.3, h(6) < 0.6 ? M.TILES : h(6) < 0.8 ? M.CORR : M.SEAM, h(6) < 0.6 ? roofTone() : h(6) < 0.8 ? pick(PAL.asbest, h(8)) : pick(PAL.zinc, h(5)));
  }

  // eingetragenes Baumaterial oder eingetragene Hausfarbe
  if (stoff && !D.cult && !(mark && mark.kind !== 'station') && !(D.s && (PASST[stoff] ? PASST[stoff].includes(wallOf(D.s)) : stoff === 'fachwerk' && TIMBER.has(D.up)))) material(D, stoff, type, pal, h, a);
  else if (key && !stoff && !(mark && !/^(church|faith|faithpart|schloss)$/.test(mark.kind)) && !/^#(d9d0c9|d6d6d6)$/.test(key)) {
    const c = hexToRgb(NAMED[key] || key);
    if (c) {   // gestrichene Farbe: etwas ausgeblichen, nie reines Schwarz oder Weiß
      const l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], red = c[0] > c[1] + 0.16 && c[1] < 0.56 && c[0] - c[2] > 0.18, wm = D.up ? wallOf(D) : D.plain;
      D.wall = c.map(v => Math.min(0.95, Math.max(0.2, l + (v - l) * 0.82))); D.raw = false;
      if (red && D.up && wm === M.PLASTER && (R.eu || R.na) && !R.med && !TIMBER.has(D.up)) { D.up = M.F_BRICK; if (D.gf === M.G_HOME) D.gf = M.G_BRICK; }
      else if (wm === M.BRICK && !red && D.up && !TIMBER.has(D.up)) { D.up = type === 'house' ? M.F_HOUSE : D.n >= 3 && R.old && dens > 0.6 ? M.F_ALTBAU : M.F_PLASTER; if (D.gf === M.G_BRICK || M_LAYER[D.gf] === M.G_DOOR) D.gf = M.G_HOME; }
      if (D.up === M.F_GLASS && l > 0.72) D.up = M.F_BAND;
      // Dunkle und blaue Hochhäuser sind verglast, warme helle Farben gehören zu Stein und Putz
      if ((type === 'tower' || type === 'office' || type === 'part') && !D.cult && b.H >= 30 && D.up && wallOf(D) !== M.BRICK && (l < 0.36 || c[2] > c[0] + 0.05)) { D.up = M.F_GLASS; D.bal = null; if (!part) D.gf = M.G_OFFICE; }
      else if (D.up === M.F_GLASS && c[0] > c[2] + 0.09 && l > 0.45) D.up = M.F_BAND;
      if (D.cult && c[1] > c[0] + 0.07 && b.minH > 9) { D.plain = M.SEAM; if (D.cap) { D.cap.lay = M.SEAM; D.cap.col = D.wall; } }   // grün: mit Kupfer gedeckt
    }
  }
  if (D.up >= FACADE0 && D.up !== M.F_HALL) D.plain = wallOf(D) || M.PLASTER;
  D.gab = TIMBER.has(D.up) ? D.up : D.plain;
  // Reihen aus Ziegel oder Naturstein sind in einem Guss gebaut, geputzte und gestrichene Häuser hat jeder für sich gestrichen
  if (S.row && type === 'house' && D.s && !key && (D.plain === M.BRICK || D.plain === M.ASHLAR || D.plain === M.RUBBLE || D.plain === M.HOLLOW)) { const c = pick(D.s.pal, g(5)); D.wall = D.wall.map((v, i) => v * 0.25 + c[i] * 0.75); }
  const j = 0.95 + h(6) * 0.09; D.wall = D.wall.map(c => Math.min(1, c * j));
  D.plainC = D.raw ? D.wall : recolor(D.wall, -1, D.plain);
  if (!known && D.W > 60) D.W = 60;
  if (K.heiss && Math.abs(b.lat ?? 90) < 23.5) D.ch = 0;   // in den Tropen gibt es keine Schornsteine
  if (D.cap && D.cap.stein) { D.cap.lay = D.plain; D.cap.col = D.wall; }   // steinerner Turmhelm
  return D;
}
const NONE = new Set();
const without = (x, k) => { if (!x.has(k)) return x; const y = new Set(x); y.delete(k); return y; };
const byShare = (p, q) => { let c = 0; for (let i = 0; i < p.length; i++) { c += p[i]; if (q < c) return i + 1; } return p.length; };
function pickBy(L, q) { let sum = 0; for (const e of L) sum += e.n; let c = 0; for (const e of L) { c += e.n / sum; if (q < c) return e.s; } return L[L.length - 1].s; }
