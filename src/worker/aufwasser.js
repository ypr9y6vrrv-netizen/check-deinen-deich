// Was in der Karte als Haus im Wasser steht: Museums-, Hotel- und Wohnschiffe am Kai, Hausboote, Pfahlbauten, Flöße, Bootshäuser, Schwimmdocks und
// Häuser auf Stegen. Die Karte kennt meist nur den Umriss. Die Art folgt aus Form, Größe, Gewässer und Gegend, bekannte Schiffe stehen in einer Liste.
import { M, RAIL, recolor } from '../shared/surf.js';
import { hash32 } from '../shared/geo.js';
import { inRing } from './plots.js';
import { PAL } from './culture.js';
import { classifyRings } from './mvt.js';
import { stegflaeche } from './shore.js';
import { obb, corners, face, round, lid, frame, panel, rail, window1, box } from './forms.js';

const C = (s) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255), klemm = (v, a, b) => Math.max(a, Math.min(b, v)), nimm = (l, q) => l[Math.min(l.length - 1, Math.floor(q * l.length))];
const WEISS = C('#ecebe6'), CREME = C('#e4d9bd'), GRAU = C('#8d9498'), DUNKEL = C('#1b1d21'), PASS = C('#7c2a22'), HOLZ = [0.66, 0.55, 0.42], PFAHL = [0.45, 0.37, 0.28], STAHL = [0.36, 0.38, 0.4], TEAK = [0.72, 0.6, 0.45], GELB = C('#c99a3c');
const RUMPF = ['#1b1d21', '#1d2b3f', '#23382c', '#5b1f1f', '#2a2f36', '#33475a', '#1b1d21', '#5c4630'].map(C);

// Bekannte Schiffe: Breite, Länge, Bauart, Länge des Rumpfs (m), Rumpffarbe, Streifen, Masten oder Schornsteine, Name am Rumpf
const BEKANNT = [
  [53.5446, 9.9730, 'segler', 87, '#1f4a38', '#e8e6df', 3, 'RICKMER RICKMERS'], [53.9580, 10.8809, 'segler', 101, '#1b1d21', '#e8e6df', 4, 'PASSAT'], [53.5278, 9.9985, 'segler', 112, '#1b1d21', '#e8e6df', 4, 'PEKING'],
  [54.3163, 13.0990, 'segler', 76, '#e8e6df', '', 3, 'GORCH FOCK'], [59.3253, 18.0802, 'segler', 77, '#e8e6df', '', 3, 'AF CHAPMAN'], [57.7095, 11.9655, 'segler', 98, '#e8e6df', '', 4, 'VIKING'], [60.4360, 22.2360, 'segler', 88, '#e8e6df', '', 3, ''],
  [60.0973, 19.9269, 'segler', 95, '#1b1d21', '#e8e6df', 4, 'POMMERN'], [51.0378, 2.3735, 'segler', 80, '#e8e6df', '', 3, ''], [37.8094, -122.4222, 'segler', 82, '#8a8c88', '', 3, 'BALCLUTHA'], [32.7205, -117.1737, 'segler', 66, '#1b1d21', '#e8e6df', 3, 'STAR OF INDIA'],
  [40.7055, -74.0030, 'segler', 86, '#1b1d21', '#e8e6df', 3, 'WAVERTREE'], [39.9418, -75.1418, 'segler', 110, '#1b1d21', '#e8e6df', 4, 'MOSHULU'], [42.3724, -71.0566, 'segler', 62, '#1b1d21', '#e8e6df', 3, ''], [39.2855, -76.6112, 'segler', 58, '#1b1d21', '#e8e6df', 3, ''],
  [50.7982, -1.1093, 'segler', 120, '#1b1d21', '#e8e6df', 3, ''], [35.4538, 139.6326, 'segler', 90, '#e8e6df', '', 4, ''], [52.3719, 4.9157, 'segler', 48, '#6a4a2c', '#c99a3c', 3, ''],
  [53.5437, 9.9134, 'feuer', 46, '#a3281f', '', 1, 'ELBE 3'], [53.8727, 8.7075, 'feuer', 55, '#a3281f', '', 1, 'ELBE 1'], [53.5436, 9.9790, 'feuer', 42, '#a3281f', '', 1, ''],
  [51.5066, -0.0814, 'krieg', 187, '#7f8b92', '', 2, ''], [59.9554, 30.3378, 'krieg', 125, '#7d8a90', '', 3, ''], [53.5433, 9.9757, 'frachter', 155, '#e8e6df', '', 1, 'CAP SAN DIEGO'], [53.5294, 9.9987, 'frachter', 93, '#5f6a70', '', 1, 'BLEICHEN'], [53.5372, 10.0087, 'frachter', 80, '#23262b', '', 1, 'STUBNITZ'],
  [54.1443, 12.0957, 'frachter', 150, '#23262b', '', 1, 'DRESDEN'], [33.7527, -118.1903, 'liner', 305, '#1b1d21', '', 3, 'QUEEN MARY'], [51.8997, 4.4757, 'liner', 225, '#3c4a5e', '', 1, 'ROTTERDAM'], [35.4461, 139.6513, 'liner', 160, '#1b1d21', '', 1, ''],
];
// Welche davon liegen in dieser Kachel? Jedes gehört zu dem Umriss im Wasser, der ihm am nächsten liegt und lang genug ist (s.b)
export function schiffeIn(plots, L) {
  const S = plots.size, R = []; if (plots.tx === undefined) return R;
  for (const [la, lo, art, l, c, streif, n, name] of BEKANNT) {
    const s = Math.sin(la * Math.PI / 180), x = ((lo + 180) / 360 * 16384 - plots.tx) * S, z = ((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 16384 - plots.ty) * S; if (x < -200 || z < -200 || x > S + 200 || z > S + 200) continue;
    let best = null, bd = 190; for (const b of L) if (b.nass) { const d = Math.hypot(b.cx - x, b.cz - z); if (d < bd) { const q = b.box || obb(b.outer); if (q && q.hl * 2 > l * 0.76 && q.hl * 2 < l * 1.25) { bd = d; best = b; } } }
    if (best) R.push({ b: best, d: bd, art, l, c: C(c), streif: streif && C(streif), n, name });
  }
  return R.sort((a, b) => a.d - b.d);
}

// Steht das Haus ganz im Wasser? { y: Wasserspiegel, art: Gewässerart, ab: Abstand zum Ufer, ufer: Richtung dorthin, steg: Höhe des Stegs darunter oder null }, sonst null
export function wasserLage({ T, k, size, water, levels }) {
  const stege = []; if (T.layers.transportation) for (const f of T.layers.transportation.features) if (f.props.class === 'pier' && f.geom) {
    const zu = (p) => p.length > 7 && Math.hypot(p[0] - p[p.length - 2], p[1] - p[p.length - 1]) * k < 0.5;
    for (const p of f.type === 3 ? classifyRings(f.geom) : f.type === 2 ? f.geom.filter(zu).map(p => ({ outer: p.slice(0, -2) })) : []) { const Q = stegflaeche(p.outer, k, size); if (Q) stege.push({ r: Q.R.flat(), hoch: Q.hoch }); }
  }
  const lage = (b) => {
    const o = b.outer, m = o.length / 2, q = b.box, lang = !!q && q.hl > 8 && q.hl > q.hw * 3.3 && b.H === 5, d = water.at(b.cx, b.cz); if (!(d < -0.4) && !(lang && d < q.hw + 1.5)) return null;
    let n = 0, g = 0; for (let i = 0; i < m; i++) { const j = (i + 1) % m, dx = o[j * 2] - o[i * 2], dz = o[j * 2 + 1] - o[i * 2 + 1], l = Math.hypot(dx, dz); if (l < 0.3) continue; const e = d < 0 ? 0 : 2.2; for (const t of l > 12 ? [0.1, 0.36, 0.63, 0.9] : [0.1, 0.6]) { g++; if (water.at(o[i * 2] + dx * t + dz / l * e, o[i * 2 + 1] + dz * t - dx / l * e) < (d < 0 ? 0.15 : -0.3)) n++; } }   // Manche Schiffe sind aus der Wasserfläche ausgespart: Dort zählt das Wasser ringsum
    if (n < g * (lang && d < -1.2 && q.hw < 5 ? 0.55 : 0.93)) return null; const y = levels.level(b.cx, b.cz); if (y !== y || y === undefined) return null;
    const gx = water.at(b.cx + 1.5, b.cz) - water.at(b.cx - 1.5, b.cz), gz = water.at(b.cx, b.cz + 1.5) - water.at(b.cx, b.cz - 1.5), l = Math.hypot(gx, gz); let steg = null;
    for (const s of stege) { let c = inRing(s.r, b.cx, b.cz) ? 2 : 0; for (let i = 0; i < m; i++) if (inRing(s.r, o[i * 2] + (b.cx - o[i * 2]) * 0.06, o[i * 2 + 1] + (b.cz - o[i * 2 + 1]) * 0.06)) c++; if (c > (m + 2) * 0.55) { steg = y + s.hoch; break; } }
    return { y, art: water.kindAt(b.cx, b.cz), ab: -d, ufer: l > 0.3 ? [gx / l, gz / l] : null, steg };
  };
  lage.nass = (x, z) => water.at(x, z) < -0.4; return lage;
}

// Schiffe, die die Karte aus Bauteilen zusammensetzt (Rumpf, Geschütztürme, Schornsteine): Der ganze Umriss wird das Schiff, die Teile entfallen
export function schiffsteile(plots, L, wasser) {
  const S = plots.size, ort = plots.tx === undefined ? [] : BEKANNT.map(([la, lo, , l]) => { const s = Math.sin(la * Math.PI / 180); return [((lo + 180) / 360 * 16384 - plots.tx) * S, ((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 16384 - plots.ty) * S, l]; });
  for (const h of plots.umrisse.concat(L.filter(b => !b.skip && b.minH < 0.5 && b.area > 120)).filter(b => b.area > 90 && b.outer.length < 400 && wasser.nass(b.cx, b.cz)).sort((a, b) => b.area - a.area)) {
    if (h.skip) continue; const box = obb(h.outer); if (!box || box.hl < 11 || box.hl < box.hw * 2.6) continue; const F = form({ outer: h.outer, area: h.area, box }), kennt = ort.some(([x, z, l]) => F.L > l * 0.76 && F.L < l * 1.25 && Math.hypot(h.cx - x, h.cz - z) < 190); if (!kennt && !(F.spitz < 0.74 && F.f < 0.965)) continue;
    const q = wasser({ outer: h.outer, cx: h.cx, cz: h.cz, box, H: 5 }); if (!q || (q.steg !== null && !kennt)) continue;
    const drin = (b) => { if (inRing(h.outer, b.cx, b.cz)) return true; let n = 0; for (let i = 0; i < b.outer.length; i += 2) if (inRing(h.outer, b.outer[i], b.outer[i + 1])) n++; return n > b.outer.length * 0.3; }, T = L.filter(b => b !== h && !b.skip && b.area <= h.area * 1.02 && b.x0 < h.x1 && b.x1 > h.x0 && b.z0 < h.z1 && b.z1 > h.z0 && drin(b)); if (!h.hidden) { for (const b of T) b.skip = true; continue; }
    if (!T.length) continue; T.sort((a, b) => b.area - a.area); for (const b of T) b.skip = true;
    const { outer, area, cx, cz, x0, x1, z0, z1, p, own } = h; Object.assign(T[0], { outer, area, cx, cz, x0, x1, z0, z1, p, own, holes: [], H: 5, minH: 0, skip: false, grund: false }); plots.neu(T[0]);
  }
}

// Form des Umrisses: Achsenrechteck, Länge, Breite, Füllung; bug: Ende, an dem er spitz zuläuft, spitz: wie schmal er dort ist (1: gar nicht)
function form(b) {
  const q = b.box || obb(b.outer); if (!q) return null; const o = b.outer, m = o.length / 2, L = q.hl * 2, W = q.hw * 2, uv = Array.from({ length: m }, (_, i) => { const x = o[i * 2] - q.cx, z = o[i * 2 + 1] - q.cz; return [x * q.ux + z * q.uz, z * q.ux - x * q.uz]; });
  const breite = (s) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < m; i++) { const [a, v] = uv[i], [c, w] = uv[(i + 1) % m]; if ((a - s) * (c - s) > 0 || a === c) continue; const y = v + (w - v) * (s - a) / (c - a); if (y < lo) lo = y; if (y > hi) hi = y; } return hi > lo ? hi - lo : 0; };
  const mitte = (breite(-0.16 * L) + breite(0.01) + breite(0.16 * L)) / 3 || W, ende = (s) => (breite(s * 0.46 * L) + breite(s * 0.41 * L)) / 2 / mitte, a = ende(1), c = ende(-1);
  return { q, L, W, f: b.area / (L * W), bug: a < c ? 1 : -1, spitz: Math.min(a, c) };
}

// Bauart eines unbekannten Schiffs nach Größe, Gewässer und Land
function schiffsart(F, r, cc, see) {
  const { L, W } = F; if (L > 180 && W > 28) return 'traeger'; if (see && L > 55 && L < 115 && L / W > 9.8 && W < 9.5) return 'uboot';
  if (W > 12 && L / W < 3.4) return 'gast'; if (L > 125) return L / W > 8.4 ? 'krieg' : 'liner'; if (L > 60) return see && W < 16 ? 'frachter' : 'gast'; if (L > 34) return W < 8 ? (see && r < 0.3 ? 'frachter' : 'wohn') : see ? (r < 0.5 ? 'schlepper' : 'frachter') : 'gast';
  if (!see || /^(nl|be|fr|gb)$/.test(cc)) return W > 8 ? 'gast' : 'wohn'; return r < 0.36 ? 'kutter' : r < 0.62 ? 'schlepper' : r < 0.86 ? 'barkasse' : 'wohn';
}

const FLOSS = /^(kh|la|mm)$/, NORD = /^(no|fo|is|gl)$/, SEEN = /^(de|at|ch|li|pl|cz|si|hu|lt|lv|ee|fi)$/, HAUSBOOT = ['#e8e6df', '#d9d4c5', '#3c454c', '#2f4a5c', '#48604f', '#6f7a80', '#8c3f33', '#e2d3a4', '#23282d'].map(C), LATTE = ['#8a6a4a', '#6c5640', '#a58865', '#5a5148', '#877c6e', '#b59a74'].map(C);

// Entwurf anpassen: legt b.nass.kind fest (steg, schiff, dock, boot, floss, pfahl, bootshaus, platte) und wie hoch das Haus über dem Wasser beginnt
export function aufWasser(b, D, S, { K, plots, far, schiffe = [] }) {
  const q = b.nass, h = (n) => hash32(S.a, S.b, 300 + n), F = form(b), known = b.H !== 5, cc = (K.cc || '').toLowerCase(), see = q.y < 15 && Math.abs(q.y) < 15; if (!F) { q.kind = q.steg === null ? 'platte' : 'steg'; return; }
  const { L, W } = F, B = schiffe.find(s => s.b === b), klein = b.area < 330 && (!known || b.H < 12), werft = () => { for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI; for (const r of [W * 0.5 + 60, W * 0.5 + 150]) if (/industrial|commercial/.test(plots.landAt(b.cx + Math.cos(a) * r, b.cz + Math.sin(a) * r) || '')) return true; } return false; };
  const spitz = F.spitz < 0.74 && F.f < 0.965, urzeit = plots.tx === 8611 && plots.ty === 5713 && b.area < 190;   // Pfahlbauten der Vorzeit in Unteruhldingen
  if (B) { q.kind = 'schiff'; q.typ = B.art; q.B = B; }
  else if (q.steg !== null) q.kind = 'steg';
  else if (L > 180 && W > 28 && L / W > 3.6 && (F.spitz < 0.85 || b.outer.length > 60)) { q.kind = 'schiff'; q.typ = 'traeger'; }
  else if (F.f > 0.93 && L > 75 && W > 17 && L / W > 2.4 && !known && !K.heiss && see && werft()) q.kind = 'dock';
  else if ((!known || (spitz && L > 20 && L / W > 3.2 && b.H < 30)) && L > 9 && W > 2.3 && L / W < 15 && (spitz ? L / W > 2.3 : L / W > 4.3 && L > 17 && W < 12) && !(K.heiss && L < 30)) { q.kind = 'schiff'; q.typ = schiffsart(F, h(1), cc, see); }
  else if (urzeit) q.kind = 'pfahl';
  else if (FLOSS.test(cc)) q.kind = 'floss'; else if (K.heiss || NORD.test(cc)) q.kind = 'pfahl';
  else if (q.art === 2 && SEEN.test(cc) && b.area < 190) q.kind = 'bootshaus';
  else q.kind = klein ? 'boot' : 'platte';
  q.F = F; q.h = h; q.see = see; const plain = (lay, c) => { D.up = D.gf = 0; D.plain = lay; D.wall = c; D.raw = true; D.plainC = c; D.gab = lay; }, putz = () => { D.gab = D.plain; D.plainC = recolor(D.wall, -1, D.plain); }, ohne = () => { D.gf = 0; D.gv = null; D.gh = 0; D.shop = 0; D.band = null; D.x = new Set(); D.bal = null; D.alt = D.trim = D.cross = D.lift = D.knee = 0; D.crossMid = false; D.weiss = false; D.K = ''; D.gate = false; };
  // Holzhäuser auf Pfählen und Stegen in der Art der Gegend
  const holzhaus = () => {
    const tropen = /^(mv|paz|kar|us_hi)$/.test(K.id) ? 'insel' : /^(waf|oaf|mg|sahel)$/.test(K.id) ? 'afrika' : /^(my|id|id_b|th|kh|ph|vn|sg|pg|in|in_k|lk|bd|hk|tw|cn_s|br|co|pe|mam)$/.test(K.id) ? 'asien' : ''; if (known || b.area > 420 || D.cult || !(tropen || urzeit || NORD.test(cc))) return;
    ohne(); D.type = 'house'; D.raw = false; D.ch = D.dorm = 0; D.ax = 3; D.sh = 2.7; D.n = h(4) < 0.78 || b.area < 60 ? 1 : 2; D.roof = b.rect && h(12) < 0.6 ? 'gable' : 'hip'; const palm = () => { D.pitch = 0.8 + h(9) * 0.2; D.roofLay = M.THATCH; D.roofCol = nimm(PAL.palm, h(10)); D.eo = 0.75; D.vo = 0.6; };
    if (tropen) {
      const holz = tropen !== 'asien' || h(6) < 0.3; D.up = holz ? M.TROPEN_HOLZ : M.F_TROPEN; D.plain = holz ? M.WOOD : M.LAP; D.wall = nimm(holz ? (h(7) < 0.5 ? PAL.holzgrau : PAL.holzhell) : h(7) < 0.45 ? PAL.thai : h(7) < 0.75 ? PAL.pastell : PAL.kraeftig, h(8));
      if (h(11) < (tropen === 'insel' ? 0.8 : tropen === 'afrika' ? 0.4 : 0.06)) palm(); else { D.pitch = 0.42 + h(9) * 0.2; D.roofLay = M.CORR; D.roofCol = nimm(h(10) < 0.4 ? PAL.wellrost : h(10) < 0.65 ? PAL.wellblech : PAL.wellbunt, h(13)); D.eo = 0.7; D.vo = 0.5; }
    } else if (urzeit) { plain(M.WOOD, nimm(LATTE, h(8) * 0.6)); D.raw = true; D.n = 1; D.sh = 2.3; palm(); D.pitch = 1.05; D.roofCol = [0.56, 0.5, 0.4]; }
    else { D.up = M.BRETT; D.plain = M.WOOD; D.wall = nimm(h(8) < 0.7 ? [C('#9c3a2b'), C('#a5493a'), C('#93382a')] : PAL.norwegen, h(13)); D.pitch = 0.85; D.roofLay = M.SLATE; D.roofCol = [0.36, 0.37, 0.39]; D.ch = 0.3; }
    D.W = D.n * D.sh + 0.3; if (!D.raw) putz();
  };
  if (q.kind === 'steg') return holzhaus();
  if (q.kind === 'schiff' || q.kind === 'dock') { if (far) { ohne(); plain(M.METAL, q.kind === 'dock' ? [0.6, 0.64, 0.67] : (B && B.c) || nimm(RUMPF, h(2))); D.roof = 'flat'; D.roofCol = [0.6, 0.57, 0.52]; D.W = q.kind === 'dock' ? 13 : klemm(L * 0.07, 2, 9); D.type = 'part'; } return; }
  // Deckhöhe über dem Wasser; Nachbarn liegen nie genau in einer Ebene (überlappende Decks flimmerten sonst)
  let deck = 0; const e = h(3) * 0.1;
  if (q.kind === 'boot') {
    deck = 0.5 + e; const na = /^(us|ca|au|nz)$/.test(cc);
    if (!known && D.type !== 'shed') {
      const n = na ? (h(4) < 0.45 ? 1 : 2) : h(4) < 0.74 || b.area < 45 ? 1 : 2;
      if (!na || h(5) < 0.25 || D.type === 'garage') { ohne(); D.type = 'house'; const holz = h(6) < 0.45; D.up = holz ? (h(7) < 0.5 ? M.MODERN_HOLZ : M.BRETT) : h(7) < 0.6 ? M.F_SIDING : M.F_MODERN; D.plain = holz ? M.WOOD : D.up === M.F_SIDING ? M.LAP : M.PLASTER; D.wall = nimm(holz ? (h(10) < 0.5 ? PAL.holzhell : PAL.holzgrau) : HAUSBOOT, h(8)); D.raw = false; putz(); D.sh = 2.7; D.ax = 3; D.ch = D.dorm = 0; D.solar = 0.2; D.roof = h(9) < 0.76 || !b.rect ? 'flat' : 'gable'; D.pitch = 0.4; D.roofLay = D.roof === 'flat' ? M.FLATROOF : M.SEAM; D.roofCol = D.roof === 'flat' ? nimm([[0.62, 0.62, 0.6], [0.42, 0.43, 0.44], [0.72, 0.71, 0.67]], h(10)) : [0.34, 0.36, 0.38]; }
      D.n = n; D.W = n * D.sh + (D.roof === 'flat' ? 0.25 : 0);
    }
  } else if (q.kind === 'bootshaus') { deck = 0.3 + e; if (!known) { ohne(); D.type = 'barn'; plain(M.WOOD, nimm(LATTE, h(8))); D.W = 2.5 + h(4) * 0.5; D.n = 1; D.gate = true; if (q.ufer) D.road = { x: b.cx - q.ufer[0] * 60, z: b.cz - q.ufer[1] * 60, d: 60 }; D.eo = 0.5; D.vo = 0.5; D.ch = D.dorm = D.solar = 0; D.roof = b.rect ? 'gable' : 'hip'; D.pitch = 0.75; const s = h(9); D.roofLay = s < 0.4 ? M.SHINGLE : s < 0.75 ? M.TILES : M.SEAM; D.roofCol = s < 0.4 ? [0.5, 0.44, 0.37] : s < 0.75 ? [0.5, 0.27, 0.2] : [0.36, 0.38, 0.4]; } }
  else if (q.kind === 'floss') { deck = 0.4 + e; if (!known) { D.n = 1; D.W = Math.min(D.W, 3); } }
  else if (q.kind === 'pfahl') {
    deck = 0.62 + Math.min(1.15, q.ab * 0.1) - e; if (!known && !/^(hall|barn|school|block)$/.test(D.type)) { D.n = Math.min(D.n, 2); D.W = Math.min(D.W, D.n * D.sh + 0.3); } holzhaus();
  } else deck = 1.2 + e;
  if (known) { D.W = Math.max(2.4, D.W - deck); b.H = Math.max(b.H, deck + 2.6); } b.minH = deck; b.platte = true;
}

// ---------------------------------------------------------------- Unterbau: Schwimmkörper, Floß, Pfähle, Plattform
const weiten = (r, d) => { const n = r.length / 2, R = []; for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, c = (i + 1) % n, ux = r[i * 2] - r[a * 2], uz = r[i * 2 + 1] - r[a * 2 + 1], vx = r[c * 2] - r[i * 2], vz = r[c * 2 + 1] - r[i * 2 + 1], l = Math.hypot(ux, uz) || 1, m = Math.hypot(vx, vz) || 1; let nx = uz / l + vz / m, nz = -ux / l - vx / m; const k = 2 / Math.max(0.5, nx * nx + nz * nz); R.push(r[i * 2] + nx * k * d, r[i * 2 + 1] + nz * k * d); } return R; };
export function unterbau({ b, mb, dt, rl, ring, hAt, detail, doors, front, frei }) {
  const q = b.nass, y = q.y, y1 = b.base + b.minH, kind = q.kind, h = q.h, us = 0.5 + h(20) * 0.4, d = kind === 'boot' ? 0.3 + (b.area > 90 ? 0.3 : 0) * h(21) : kind === 'floss' ? 0.9 : kind === 'pfahl' ? 0.9 : kind === 'bootshaus' ? 0.25 : 1.3, R = weiten(ring, d), n = R.length / 2;
  const rand = (a, c, lay, col, e = 0) => { mb.mat = lay; for (let i = 0; i < n; i++) { const j = (i + 1) % n, f = frame(R[i * 2], R[i * 2 + 1], R[j * 2], R[j * 2 + 1]); if (f.l > 0.05) panel(mb, f, -e, f.l + e, a, c, e, lay, [0, 0, f.l, c - a], col); } };
  const latten = kind === 'platte' ? [M.CONCRETE, [0.66, 0.65, 0.62]] : [M.WOOD, HOLZ.map(v => v * (0.85 + h(22) * 0.25))]; lid(mb, R, null, y1 - 0.015, latten[0], latten[1]);
  if (kind === 'boot') { const c = h(23) < 0.6 ? [0.55, 0.55, 0.53] : nimm(RUMPF, h(24)); rand(y - 0.6, y1 - 0.1, h(23) < 0.6 ? M.CONCRETE : M.PLAIN, c); rand(y1 - 0.12, y1, M.WOOD, latten[1], 0.05); }
  else if (kind === 'floss') { rand(y1 - 0.14, y1, M.WOOD, latten[1]); lid(mb, R, null, y1 - 0.14, M.WOOD, PFAHL, true); const T = weiten(ring, d - 0.35), blau = h(24) < 0.6 ? [0.13, 0.3, 0.5] : PFAHL; mb.mat = M.PLAIN; for (let i = 0; i < n; i++) { const j = (i + 1) % n, f = frame(T[i * 2], T[i * 2 + 1], T[j * 2], T[j * 2 + 1]), m = Math.max(1, Math.floor(f.l / 1.25)); for (let v = 0; v < m; v++) panel(mb, f, (v + 0.06) * f.l / m, (v + 0.94) * f.l / m, y - 0.3, y1 - 0.14, 0, M.PLAIN, [0, 0, 1, 1], blau); } }
  else {
    const th = kind === 'platte' ? 0.45 : 0.22; rand(y1 - th, y1, latten[0], latten[1].map(v => v * 0.85)); lid(mb, R, null, y1 - th, latten[0], latten[1].map(v => v * 0.5), true);
    const T = weiten(ring, d - 0.25), s = kind === 'platte' ? 5 : 2.9, r = kind === 'platte' ? 0.22 : 0.1, B = detail ? dt : mb; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(T[j * 2] - T[i * 2], T[j * 2 + 1] - T[i * 2 + 1]), m = Math.max(1, Math.round(l / s)); if (l > 0.8) for (let v = 0; v < m; v++) round(B, T[i * 2] + (T[j * 2] - T[i * 2]) * v / m, T[i * 2 + 1] + (T[j * 2 + 1] - T[i * 2 + 1]) * v / m, r, r, y - 1.6, y1 - th + 0.02, kind === 'platte' ? 6 : 4, kind === 'platte' ? M.METAL : M.WOOD, kind === 'platte' ? STAHL : PFAHL); }
  }
  if (!detail) return;
  // Geländer (offen vor der Tür), Dalben, Steg zum Ufer
  if ((kind === 'pfahl' && h(25) < 0.7) || kind === 'platte') { const T = weiten(ring, d - 0.08); for (let i = 0; i < n; i++) { const j = (i + 1) % n, f = frame(T[i * 2], T[i * 2 + 1], T[j * 2], T[j * 2 + 1]); if (f.l < 0.8 || !frei(f)) continue; const a = i === front && doors.length ? doors[0][0] + d : -9; for (const [p, e] of a > 0 && a < f.l ? [[0, a - 0.9], [a + 0.9, f.l]] : [[0, f.l]]) if (e - p > 0.5) { const A = f.at(p, 0, 0), E = f.at(e, 0, 0); rail(rl, A[0], A[2], E[0], E[2], y1, y1, 0.95, kind === 'platte' ? RAIL.STAHL : RAIL.HOLZ, kind === 'platte' ? [0.7, 0.72, 0.73] : HOLZ); } } }
  if (kind === 'boot' && q.F) { const o = q.F.q, s = h(26) < 0.5 ? 1 : -1; for (const u of [-0.72, 0.72]) { const a = o.hl * u, t = s * (o.hw + d + 0.28); round(dt, o.cx + o.ux * a - o.uz * t, o.cz + o.uz * a + o.ux * t, 0.13, 0.13, y - 1.5, y1 + 0.7 + us, 6, M.WOOD, PFAHL, true); } }
  if ((kind === 'boot' || kind === 'bootshaus' || kind === 'pfahl') && q.ufer && q.ab < 26) {
    const [ux, uz] = q.ufer, ex = (v) => { let e = -Infinity; for (let i = 0; i < n; i++) e = Math.max(e, (R[i * 2] - b.cx) * ux + (R[i * 2 + 1] - b.cz) * uz); return e; }, a = ex() - 0.4, z = q.ab + 0.7, l = z - a; if (l > 0.7 && l < 14) { const g = hAt(b.cx + ux * z, b.cz + uz * z) + 0.06; if (Math.abs(g - y1) < l * 0.8 + 0.3) brett(dt, rl, b.cx + ux * a, y1 + 0.02, b.cz + uz * a, b.cx + ux * z, Math.max(g, y + 0.5), b.cz + uz * z, 0.55); }
  }
}
// Laufsteg von A nach E: Bohlen mit Seitenbrettern und Geländer
function brett(dt, rl, ax, ay, az, ex, ey, ez, w) {
  const l = Math.hypot(ex - ax, ez - az) || 1, tx = -(ez - az) / l * w, tz = (ex - ax) / l * w, P = [[ax + tx, ay, az + tz], [ex + tx, ey, ez + tz], [ex - tx, ey, ez - tz], [ax - tx, ay, az - tz]], U = [[0, 0], [0, l], [2 * w, l], [2 * w, 0]]; dt.mat = M.WOOD; face(dt, P, U, HOLZ, 0, 1, 0); const Q = P.map(p => [p[0], p[1] - 0.14, p[2]]); face(dt, Q, U, PFAHL, 0, -1, 0);
  for (const [i, j, s] of [[0, 1, 1], [3, 2, -1]]) { face(dt, [Q[i], Q[j], P[j], P[i]], [[0, 0], [l, 0], [l, 0.14], [0, 0.14]], PFAHL, tx * s, 0, tz * s); rail(rl, P[i][0], P[i][2], P[j][0], P[j][2], P[i][1], P[j][1], 0.95, RAIL.STAHL, [0.7, 0.72, 0.73]); }
}

// ---------------------------------------------------------------- Schiffe
const US = [0, 0.03, 0.08, 0.15, 0.27, 0.42, 0.56, 0.68, 0.76, 0.83, 0.89, 0.94, 0.975, 1];
// Dreieck so herum, wie die Normale seines ersten Punkts zeigt
const drei = (mb, a, b, c) => { const p = mb.p, n = mb.n, A = a * 3, B = b * 3, E = c * 3, ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], vx = p[E] - p[A], vy = p[E + 1] - p[A + 1], vz = p[E + 2] - p[A + 2]; if ((uy * vz - uz * vy) * n[a * 4] + (uz * vx - ux * vz) * n[a * 4 + 1] + (ux * vy - uy * vx) * n[a * 4 + 2] < 0) mb.i.push(a, c, b); else mb.i.push(a, b, c); };
// Werkbank für ein Schiff: s Meter von der Mitte zum Bug, t quer, y über dem Wasser
function helling({ mb, dt, rl, signs }, q, bug, Y, L, B) {
  const ux = q.ux * bug, uz = q.uz * bug, P = (s, t, y) => [q.cx + ux * s - uz * t, Y + y, q.cz + uz * s + ux * t], N = (s, t) => { const l = Math.hypot(s, t) || 1; return [(ux * s - uz * t) / l, (uz * s + ux * t) / l]; }, X = { mb, dt, rl, P, N, L, B, Y, tief: 0.6 };
  const streifen = (A, E, n, ny, lay, col) => { mb.mat = lay; const s = mb.count; let u = 0; for (let i = 0; i < A.length; i++) { if (i) u += Math.hypot(A[i][0] - A[i - 1][0], A[i][2] - A[i - 1][2]); const v = Math.hypot(E[i][0] - A[i][0], E[i][1] - A[i][1], E[i][2] - A[i][2]); mb.v(...A[i], n[i][0], ny, n[i][1], u, 0, ...col); mb.v(...E[i], n[i][0], ny, n[i][1], u, v, ...col); } for (let i = 0; i + 1 < A.length; i++) { const a = s + i * 2; drei(mb, a, a + 2, a + 3); drei(mb, a, a + 3, a + 1); } };
  // Rumpf: F Freibord, sv/sh Sprung vorn/hinten, bw Schanzkleid, bugl Länge des Bugs, heck/rund Form des Hecks, fl Ausfall, rake Überhang vorn
  X.rumpf = (o) => {
    const bl = o.bugl ?? 0.3, hk = o.heck ?? 0.16, bw = o.bw ?? 0, w = X.halb = (u) => B / 2 * (1 - Math.pow(Math.max(0, (u - 1 + bl) / bl), o.fein ?? 2.1)) * (1 - (o.rund ?? 0.35) * Math.max(0, (hk - u) / hk) ** 2), dk = X.deck = (u) => o.F + (o.sv ?? 0) * Math.max(0, u * 2 - 1) ** 2.2 + (o.sh ?? 0) * Math.max(0, 1 - u * 2) ** 2.2, yb = o.yb ?? Math.min(0.5, o.F * 0.3), U = US;
    const nr = U.map(u => { const e = 0.004, d = (w(Math.min(1, u + e)) - w(Math.max(0, u - e))) / ((Math.min(1, u + e) - Math.max(0, u - e)) * L); return d; }), a = (u) => Math.max(0, (u - 1 + bl) / bl), cc = (u) => Math.max(0, (hk - u) / hk);
    const pt = (u, e, f) => { const y = f < 0 ? -X.tief : yb + (dk(u) + bw - yb) * f, k = 1 - Math.max(0, f), A = a(u), H = cc(u); return P((u - 0.5) * L - (o.rake ?? 0.05) * L * A * A * k + (o.gillung ?? 0.01) * L * H * k, e * w(u) * (1 - (o.fl ?? 0.1) * A * k - 0.1 * H * k), y); };
    for (const e of [-1, 1]) {
      const n = nr.map(d => N(-d, e)); streifen(U.map(u => pt(u, e, -1)), U.map(u => pt(u, e, 0)), n, 0, M.PLAIN, o.u || PASS);
      for (const [f0, f1, c] of o.streif ? [[0, 0.62, o.c], [0.62, 0.77, o.streif], [0.77, 1, o.c]] : [[0, 1, o.c]]) streifen(U.map(u => pt(u, e, f0)), U.map(u => pt(u, e, f1)), n, 0, M.PLAIN, c);
      if (bw > 0.2) { const i = (u, y) => P((u - 0.5) * L * 0.995, e * Math.max(0, w(u) - 0.14), dk(u) + y); streifen(U.map(u => i(u, 0)), U.map(u => i(u, bw)), n.map(v => [-v[0], -v[1]]), 0, M.PLAIN, o.innen || o.c); streifen(U.map(u => i(u, bw)), U.map(u => pt(u, e, 1)), n.map(() => [0, 0]), 1, M.PLAIN, o.leiste || o.c); }
    }
    const h0 = w(0); if (h0 > 0.12) { const A = pt(0, -1, -1), E = pt(0, 1, -1), G = pt(0, 1, 1), H = pt(0, -1, 1), n = N(-1, 0); mb.mat = M.PLAIN; face(mb, [A, E, G, H], [[0, 0], [2 * h0, 0], [2 * h0, 1], [0, 1]], o.c, n[0], 0, n[1]); }
    const ib = bw > 0.2 ? 0.14 : 0; streifen(U.map(u => P((u - 0.5) * L, -Math.max(0, w(u) - ib), dk(u))), U.map(u => P((u - 0.5) * L, Math.max(0, w(u) - ib), dk(u))), U.map(() => [0, 0]), 1, o.deck || M.WOOD, o.dc || TEAK);
    return X;
  };
  // Aufbau: s0…s1 lang, w0/w1 halbe Breite hinten/vorn, y0…y1; fen: '' ohne, b Bullaugen, f Fenster, g Glas, k Brückenfenster vorn und seitlich
  X.haus = (s0, s1, w0, w1, y0, y1, col, fen = '', dach = col, lay = M.PLAIN) => {
    let R = [P(s0, -w0, 0), P(s1, -w1, 0), P(s1, w1, 0), P(s0, w0, 0)].map(p => [p[0], p[2]]); let A = 0; for (let i = 0; i < 4; i++) { const p = R[i], q = R[(i + 1) % 4]; A += p[0] * q[1] - q[0] * p[1]; } if (A < 0) R.reverse(); const H = y1 - y0, st = Math.max(1, Math.round(H / 2.6));
    for (let i = 0; i < 4; i++) {
      const f = frame(...R[i], ...R[(i + 1) % 4]); if (f.l < 0.1) continue; panel(mb, f, 0, f.l, Y + y0, Y + y1, 0, lay, [0, 0, f.l, H], col); if (!fen || f.l < 1) continue; const vorn = Math.abs(f.nx * ux + f.nz * uz) > 0.7;
      if (fen === 'g') { panel(mb, f, 0.25, f.l - 0.25, Y + y0 + 0.5, Y + y1 - 0.3, 0.03, M.F_GLASS, [0, 0, f.l / 14, (H - 0.8) / 13], [0.6, 0.66, 0.7]); continue; }
      if (fen === 'k') { const m = Math.max(1, Math.floor((f.l - 0.3) / 1.05)); for (let v = 0; v < m; v++) window1(mb, f, (v + 0.5) * (f.l - 0.3) / m + 0.15, Y + y1 - 1.35, 0.03, M.F_HOUSE, WEISS, 0.92, 0.85); continue; }
      const p = fen === 'b' ? 1.9 : 2.3, m = Math.floor((f.l - 0.6) / p); if (vorn && m < 1) continue;
      for (let g = 0; g < st; g++) for (let v = 0; v < m; v++) { const a = f.l / 2 + (v - (m - 1) / 2) * p, y = Y + y0 + g * H / st + (fen === 'b' ? 1.45 : 0.95); if (fen === 'b') auge(f, a, y, 0.21); else window1(mb, f, a, y, 0.03, M.F_HOUSE, WEISS, 1.15, Math.min(1.05, H / st - 1.2)); }
    }
    lid(mb, R.flat(), null, Y + y1, M.PLAIN, dach);
  };
  const auge = (f, a, y, r) => { const p = []; for (let i = 0; i < 6; i++) { const t = i / 3 * Math.PI; p.push(f.at(a + Math.cos(t) * r, 0.03, y + Math.sin(t) * r)); } mb.mat = M.PLAIN; face(mb, p, p.map(() => [0, 0]), [0.07, 0.08, 0.1], f.nx, 0, f.nz); };
  // Bullaugen im Rumpf: Reihe von s0 bis s1 (nur wo die Seite gerade ist)
  X.augen = (s0, s1, y, p, r = 0.2) => { const w = X.halb(0.5) + 0.03; mb.mat = M.PLAIN; for (let s = s0; s <= s1; s += p) for (const e of [-1, 1]) { const n = N(0, e), Q = []; for (let i = 0; i < 6; i++) { const t = i / 3 * Math.PI; Q.push(P(s + Math.cos(t) * r, e * w, y + Math.sin(t) * r)); } face(mb, Q, Q.map(() => [0, 0]), [0.07, 0.08, 0.1], n[0], 0, n[1]); } };
  X.pfosten = (s, t, y0, y1, r0, r1, col, n = 6, lay = M.PLAIN) => { const p = P(s, t, 0); round(r0 > 0.3 ? mb : dt, p[0], p[2], r0, r1, Y + y0, Y + y1, n, lay, col, r1 > 0.12); };
  X.stab = (A, E, r, col) => { const a = P(...A), e = P(...E), dx = e[0] - a[0], dy = e[1] - a[1], dz = e[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, up = Math.abs(dy) > l * 0.9 ? [1, 0, 0] : [0, 1, 0]; let bx = dy * up[2] - dz * up[1], by = dz * up[0] - dx * up[2], bz = dx * up[1] - dy * up[0]; const m = Math.hypot(bx, by, bz) || 1; bx /= m; by /= m; bz /= m; const cx = (dy * bz - dz * by) / l, cy = (dz * bx - dx * bz) / l, cz = (dx * by - dy * bx) / l; dt.mat = M.PLAIN;
    for (let i = 0; i < 4; i++) { const w = [[1, 1], [-1, 1], [-1, -1], [1, -1]], [p, q] = w[i], [g, h] = w[(i + 1) % 4], O = (o, u, v) => [o[0] + (bx * u + cx * v) * r, o[1] + (by * u + cy * v) * r, o[2] + (bz * u + cz * v) * r]; face(dt, [O(a, p, q), O(a, g, h), O(e, g, h), O(e, p, q)], [[0, 0], [1, 0], [1, l], [0, l]], col, bx * (p + g) + cx * (q + h), by * (p + g) + cy * (q + h), bz * (p + g) + cz * (q + h)); } };
  X.schlot = (s, r, y0, y1, col, ring = null) => { X.pfosten(s, 0, y0, y1, r, r * 0.94, col, 10); if (ring) X.pfosten(s, 0, y0 + (y1 - y0) * 0.5, y0 + (y1 - y0) * 0.72, r * 1.02, r * 1.01, ring, 10); X.pfosten(s, 0, y1 - 0.12 * (y1 - y0), y1 + 0.05, r * 1.02, r * 1.02, DUNKEL, 10); };
  X.reling = (u0, u1, h = 1, pat = RAIL.STAHL, col = WEISS) => { const m = 9; for (const e of [-1, 1]) for (let i = 0; i < m; i++) { const a = u0 + (u1 - u0) * i / m, c = u0 + (u1 - u0) * (i + 1) / m, A = P((a - 0.5) * L, e * Math.max(0, X.halb(a) - 0.08), X.deck(a)), E = P((c - 0.5) * L, e * Math.max(0, X.halb(c) - 0.08), X.deck(c)); rail(rl, A[0], A[2], E[0], E[2], A[1], E[1], h, pat, col); } };
  X.wanten = (s, t, y0, y1, w, r = 0.12) => { for (const e of [-1, 1]) { const A = P(s - w, e * t, y0), E = P(s + w * 0.2, e * t, y0), G = P(s, e * r, y1), l = Math.hypot(t, y1 - y0), n = N(0, e); rl.mat = RAIL.LEITER; face(rl, [A, E, G], [[0, 0], [w * 1.2, 0], [w * 0.6, l]], [0.16, 0.14, 0.12], n[0], 0.2, n[1]); } };
  X.text = (t, s, y, h, bg, fg, w = 0) => { if (!t) return; const l = w || t.length * h * 0.66; for (const e of [-1, 1]) { const p = P(s, e * (X.halb(klemm(s / L + 0.5, 0, 1)) + 0.05), y), n = N(0, e); signs.push({ x: p[0], y: p[1], z: p[2], nx: n[0], nz: n[1], t, bg, fg, w: l, h, k: 'T' }); } };
  return X;
}
const hex = (c) => '#' + c.map(v => Math.round(klemm(v, 0, 1) * 255).toString(16).padStart(2, '0')).join('');

const BAU = {
  // Rahsegler: Back, Poop, Deckshäuser, drei oder vier Masten mit Rahen, Bugspriet, Wanten
  segler(X, o, h) {
    const { L, B } = X, c = o.c || WEISS, F = 1.6 + L * 0.021, m = o.n || 3; X.rumpf({ F, sv: L * 0.014, sh: L * 0.01, bw: 1.1, bugl: 0.27, fein: 1.7, heck: 0.24, rund: 0.62, rake: 0.05, gillung: 0.05, fl: 0.25, c, streif: o.streif || null, u: PASS, innen: WEISS, leiste: TEAK });
    const y = F; X.haus(-0.47 * L, -0.3 * L, B * 0.3, B * 0.42, y, y + 1.3, WEISS, 'b', TEAK); X.haus(-0.4 * L, -0.33 * L, B * 0.2, B * 0.2, y + 1.3, y + 3.3, C('#7a5230'), 'f', WEISS); X.haus(-0.08 * L, 0.05 * L, B * 0.24, B * 0.24, y, y + 2.4, WEISS, 'b', C('#b9b2a2')); X.haus(0.2 * L, 0.27 * L, B * 0.22, B * 0.22, y, y + 2.3, WEISS, 'b', C('#b9b2a2'));
    const col = h(30) < 0.5 ? GELB : C('#b98a45'), S = m === 4 ? [0.31, 0.1, -0.12, -0.33] : [0.28, 0.01, -0.26], H = L * (m === 4 ? 0.43 : 0.42);
    S.forEach((f, i) => {
      const letzt = i === S.length - 1 && m === 4, s = f * L, y0 = X.deck(f + 0.5), T = y0 + H * (letzt ? 0.82 : i === 1 ? 1 : 0.96), r = 0.16 + L * 0.0022; X.pfosten(s, 0, y0, y0 + H * 0.5, r, r * 0.85, col, 8); X.pfosten(s, 0, y0 + H * 0.47, T, r * 0.6, r * 0.25, col, 6);
      if (!letzt) for (let k = 0; k < 5; k++) { const a = y0 + H * (0.24 + k * 0.155), w = B * (1.02 - k * 0.13), v = w * 0.42, d = 0.9 * v; X.stab([s + r - v, -w, a], [s + r + v, w, a], 0.16 - k * 0.018, DUNKEL.map(v => v + 0.12)); X.stab([s + r + 0.05 - d, -w * 0.9, a + 0.2], [s + r + 0.05 + d, w * 0.9, a + 0.2], 0.17 - k * 0.02, CREME); }
      else { X.stab([s, 0, y0 + 3], [s - L * 0.13, 0, y0 + 3.6], 0.14, col); X.stab([s, 0, y0 + H * 0.5], [s - L * 0.09, 0, y0 + H * 0.66], 0.1, col); }
      X.wanten(s - 0.4, B * 0.47, y0 + 0.9, y0 + H * 0.5, 2.6); X.wanten(s - 0.3, B * 0.2, y0 + H * 0.5, y0 + H * 0.8, 1.2);
      const v = i ? S[i - 1] * L : L * 0.56, vy = i ? X.deck(S[i - 1] + 0.5) + 1.5 : X.deck(1) + L * 0.05; X.stab([s, 0, T - H * 0.16], [v, 0, vy], 0.035, DUNKEL); X.stab([s, 0, y0 + H * 0.5], [v, 0, vy], 0.035, DUNKEL);
    });
    X.stab([L * 0.44, 0, X.deck(0.95) + 0.7], [L * 0.62, 0, X.deck(1) + L * 0.055], 0.24, col); X.text(o.name, L * 0.27, X.deck(0.77) + 0.35, 0.62, hex(c), c[0] > 0.5 ? '#2a2a2a' : '#e9e6da');
  },
  // Feuerschiff: roter Rumpf mit Namen, weißer Aufbau, Laternenträger
  feuer(X, o, h) {
    const { L, B } = X, c = o.c || C('#a3281f'), F = 2.4; X.rumpf({ F, sv: 1.3, sh: 0.7, bw: 0.9, bugl: 0.3, heck: 0.2, rund: 0.6, c, u: DUNKEL, innen: WEISS, leiste: WEISS, dc: HOLZ });
    X.haus(-0.3 * L, 0.12 * L, B * 0.33, B * 0.33, F, F + 2.4, WEISS, 'b', C('#7f8a86')); X.haus(-0.02 * L, 0.1 * L, B * 0.26, B * 0.22, F + 2.4, F + 4.7, WEISS, 'k', WEISS); const s = -0.1 * L, T = F + 12.5;
    X.pfosten(s, 0, F + 2.4, T, 0.55, 0.42, c, 10); X.pfosten(s, 0, T, T + 0.25, 1.35, 1.35, c, 12); X.pfosten(s, 0, T + 0.25, T + 1.7, 0.85, 0.85, [0.75, 0.82, 0.84], 10, M.F_GLASS); X.pfosten(s, 0, T + 1.7, T + 2.4, 1, 0.12, c, 10); X.pfosten(s, 0, T + 2.4, T + 4.2, 0.06, 0.04, WEISS, 4);
    X.schlot(-0.22 * L, 0.55, F + 2.4, F + 5.6, GELB); X.pfosten(0.27 * L, 0, F, F + 11, 0.16, 0.08, GELB); X.pfosten(-0.38 * L, 0, F, F + 9, 0.14, 0.07, GELB); X.stab([0.27 * L, 0, F + 10], [L * 0.48, 0, X.deck(0.98) + 1], 0.03, DUNKEL); X.stab([s, 0, T], [0.27 * L, 0, F + 10.6], 0.03, DUNKEL); X.text(o.name, 0, 1.75, 1.35, hex(c), '#f2f0ea');
  },
  // Wohnschiff: dunkler Rumpf mit heller Kante, langes flaches Deckshaus, Steuerhaus hinten, Blumenkästen
  wohn(X, o, h) {
    const { L, B } = X, c = o.c || nimm(RUMPF, h(31)), F = 0.95 + Math.min(0.5, L * 0.012), dh = nimm([WEISS, CREME, WEISS, C('#7a5a3c'), C('#39505c'), C('#d8cfa8')], h(32)), dach = nimm([C('#8a8f8c'), C('#5b6468'), C('#b7b3a6'), C('#6d7f72')], h(33)); X.rumpf({ F, sv: 0.7, sh: 0.35, bw: 0.22, bugl: 0.2, fein: 1.9, heck: 0.14, rund: 0.5, rake: 0.015, fl: 0.05, c, u: h(34) < 0.4 ? PASS : DUNKEL, leiste: WEISS, innen: WEISS, deck: M.PLAIN, dc: C('#5d5a55') });
    const w = B / 2 - 0.55, s1 = 0.3 * L, s0 = -0.2 * L; X.haus(s0, s1, w, w * 0.96, F, F + 1.75, dh, 'f', dach); if (L > 17) X.haus(-0.36 * L, -0.36 * L + Math.min(3, L * 0.1), w * 0.8, w * 0.8, F, F + 2.7, h(35) < 0.5 ? WEISS : C('#7a5230'), 'k', dach);
    for (let i = 0; i < 4; i++) if (h(40 + i) < 0.7) { const s = s0 + (s1 - s0) * (0.12 + i * 0.25), t = (h(44 + i) - 0.5) * w * 1.2, p = X.P(s, t, 0); box(X.dt, p[0], p[2], 1, 0, 0.45, 0.22, X.Y + F + 1.75, X.Y + F + 2.05, M.WOOD, [0.55, 0.36, 0.22], M.LEAVES, [0.42, 0.62, 0.3]); box(X.dt, p[0], p[2], 1, 0, 0.4, 0.2, X.Y + F + 2.05, X.Y + F + 2.4, M.LEAVES, [0.36, 0.56, 0.26]); }
    if (L > 24) X.pfosten(0.38 * L, 0, X.deck(0.88), X.deck(0.88) + 4.5, 0.09, 0.05, h(36) < 0.5 ? WEISS : GELB); X.pfosten(0.43 * L, 0, X.deck(0.93), X.deck(0.93) + 0.8, 0.22, 0.22, STAHL); X.reling(0.03, 0.14, 0.9);
  },
  // Restaurant-, Hotel- oder Ausflugsschiff: verglaste Decks, Sonnendeck
  gast(X, o, h) {
    const { L, B } = X, c = o.c || nimm([WEISS, C('#1d2b3f'), WEISS, C('#5b1f1f'), C('#23382c')], h(31)), F = 1.3 + L * 0.006, n = L > 38 && h(32) < 0.7 ? 2 : 1, w = B / 2 - 0.45, H = 2.7; X.rumpf({ F, sv: 0.9, sh: 0.2, bw: 0, bugl: 0.17, heck: 0.1, rund: 0.3, rake: 0.02, fl: 0.08, c, u: c === WEISS ? C('#1d2b3f') : PASS, deck: M.PLAIN, dc: C('#7d7f7c') });
    X.haus(-0.44 * L, 0.33 * L, w, w * 0.94, F, F + H, WEISS, 'g', C('#8d918d')); if (n > 1) X.haus(-0.36 * L, 0.22 * L, w * 0.94, w * 0.9, F + H, F + 2 * H, WEISS, 'g', C('#a5a89f')); X.haus(0.14 * L, 0.14 * L + 3.4, w * 0.6, w * 0.5, F + n * H, F + n * H + 2.3, WEISS, 'k', WEISS); X.reling(0.03, 0.98); X.pfosten(0.1 * L, 0, F + n * H, F + n * H + 5, 0.08, 0.05, WEISS);
    if (h(33) < 0.6) for (let i = 0; i < 3; i++) { const p = X.P(-0.3 * L + i * 4.2, 0, 0); box(X.dt, p[0], p[2], 1, 0, 1.4, 1.4, X.Y + F + n * H + 2.15, X.Y + F + n * H + 2.3, M.PLAIN, nimm([WEISS, C('#b23a2e'), C('#2f6b8f')], h(34)), M.PLAIN, WEISS, true); round(X.dt, p[0], p[2], 0.04, 0.04, X.Y + F + n * H, X.Y + F + n * H + 2.2, 4, M.PLAIN, WEISS); }
    if (L > 34) X.schlot(-0.3 * L, 0.5, F + n * H, F + n * H + 1.7, c === WEISS ? C('#1d2b3f') : c);
  },
  // Fischkutter: hoher Bug, Steuerhaus hinten, Mast mit Baum
  kutter(X, o, h) {
    const { L, B } = X, c = o.c || nimm([C('#2f5f8f'), C('#23382c'), C('#5b1f1f'), DUNKEL, WEISS], h(31)), F = 0.75 + L * 0.028; X.rumpf({ F, sv: 1.2 + L * 0.02, sh: 0.45, bw: 0.6, bugl: 0.4, fein: 2.4, heck: 0.22, rund: 0.6, fl: 0.2, c, u: PASS, innen: WEISS, leiste: WEISS, streif: h(32) < 0.5 ? WEISS : null });
    const s = -0.26 * L, l = klemm(L * 0.17, 1.8, 5), w = B * 0.27; X.haus(s, s + l, w, w * 0.9, F, F + 2.5, WEISS, 'k', C('#6e7a78')); X.haus(0.02 * L, 0.16 * L, B * 0.18, B * 0.18, F, F + 0.7, C('#7a5230')); const T = F + 3 + L * 0.28; X.pfosten(s + l + 0.4, 0, F, T, 0.12, 0.06, GELB); X.stab([s + l + 0.5, 0, F + 1.6], [0.26 * L, 0, F + 1.9 + L * 0.16], 0.07, GELB); X.stab([s + l + 0.4, 0, T], [0.49 * L, 0, X.deck(1) + 0.6], 0.025, DUNKEL); X.stab([s + l + 0.4, 0, T], [-0.49 * L, 0, X.deck(0) + 0.6], 0.025, DUNKEL);
  },
  // Schlepper: Deckshaus, Brücke, Schornstein, Schleppdeck
  schlepper(X, o, h) {
    const { L, B } = X, c = o.c || nimm([DUNKEL, C('#23382c'), C('#5b1f1f'), C('#1d2b3f')], h(31)), k = klemm(L / 28, 0.6, 1.7), F = 1 * k; X.rumpf({ F, sv: 1.5 * k, sh: 0.3, bw: 0.65 * k, bugl: 0.36, fein: 2.5, heck: 0.3, rund: 0.75, fl: 0.1, c, u: PASS, innen: C('#8a4a2c'), leiste: DUNKEL, deck: M.PLAIN, dc: C('#6d3f2c') });
    X.haus(-0.16 * L, 0.24 * L, B * 0.3, B * 0.27, F, F + 2.4 * k, C('#8a5a34'), 'b', C('#5c665f')); X.haus(0.06 * L, 0.2 * L, B * 0.22, B * 0.2, F + 2.4 * k, F + 2.4 * k + 2.3, WEISS, 'k', WEISS); X.schlot(-0.05 * L, 0.55 * k, F + 2.4 * k, F + 5.6 * k, nimm([C('#a3281f'), GELB, DUNKEL], h(32)), WEISS); X.pfosten(0.03 * L, 0, F + 2.4 * k, F + 8 * k, 0.09, 0.05, GELB); X.pfosten(-0.24 * L, 0, F, F + 0.9 * k, 0.3, 0.3, STAHL, 8);
  },
  // Barkasse: flacher Rumpf, Verdeck auf Stützen
  barkasse(X, o, h) {
    const { L, B } = X, c = o.c || nimm([DUNKEL, WEISS, C('#23382c'), C('#5b1f1f')], h(31)), F = 0.8; X.rumpf({ F, sv: 0.6, sh: 0.15, bw: 0.35, bugl: 0.3, heck: 0.14, rund: 0.4, fl: 0.1, c, u: PASS, innen: C('#8a5a34'), leiste: TEAK });
    X.haus(-0.4 * L, 0.18 * L, B * 0.37, B * 0.35, F, F + 1.95, WEISS, 'g', nimm([C('#2c5a45'), C('#1d2b3f'), WEISS, C('#8e2a22')], h(32))); X.haus(0.18 * L, 0.18 * L + 1.9, B * 0.26, B * 0.22, F, F + 2.3, C('#7a5230'), 'k', WEISS); X.pfosten(0.2 * L, 0, F + 2.3, F + 4, 0.05, 0.03, WEISS);
  },
  // Stückgutfrachter und Küstenmotorschiffe: Luken, Ladegeschirr, weißer Aufbau
  frachter(X, o, h) {
    const { L, B } = X, c = o.c || nimm([DUNKEL, C('#4d565c'), C('#23382c'), C('#1d2b3f'), C('#5b1f1f')], h(31)), k = klemm(L / 90, 0.45, 1.8), F = 0.9 + 2.6 * k, hell = c[0] > 0.7; X.rumpf({ F, sv: 1.8 * k, sh: 0.6 * k, bw: 0.6 + 0.4 * k, bugl: 0.24, heck: 0.15, rund: 0.6, rake: 0.05, gillung: 0.03, fl: 0.2, c, u: PASS, streif: hell ? null : h(32) < 0.4 ? WEISS : null, innen: WEISS, leiste: hell ? WEISS : c, deck: M.PLAIN, dc: C('#6d4a3a') });
    const mitte = L > 70 && h(33) < 0.5, a = mitte ? -0.09 : -0.4, e = mitte ? 0.07 : -0.24, st = klemm(Math.round(2.4 * k), 1, 4); for (let i = 0; i < st; i++) X.haus((a + i * 0.012) * L, (e - i * 0.012) * L, B * (0.43 - i * 0.03), B * (0.43 - i * 0.03), F + i * 2.6, F + (i + 1) * 2.6, WEISS, i === st - 1 ? 'k' : 'f', C('#a9aca6'));
    X.schlot((a + (e - a) * 0.3) * L, 0.9 * k + 0.3, F + st * 2.6, F + st * 2.6 + 3.4 * k + 0.6, nimm([GELB, C('#a3281f'), DUNKEL, WEISS], h(34)), nimm([WEISS, C('#a3281f'), C('#1d2b3f')], h(35))); const G = mitte ? [[-0.42, -0.13], [0.11, 0.24], [0.27, 0.38]] : [[-0.2, 0.05], [0.09, 0.32]];
    for (const [p, q] of G) X.haus(p * L, q * L, B * 0.27, B * 0.27, F, F + 0.9 * k + 0.35, C('#7c8781'), '', C('#8b958e')); for (const s of mitte ? [-0.27, 0.255] : [0.07]) { const T = F + 11 * k + 2; X.pfosten(s * L, 0, F, T, 0.2 + 0.18 * k, 0.12 + 0.08 * k, GELB, 8); for (const r of [-1, 1]) for (const t of [-1, 1]) X.stab([s * L + r * 0.4, t * 0.6, F + 1.6], [(s + r * 0.1) * L, t * B * 0.2, F + 7.5 * k + 1.5], 0.1 + 0.06 * k, GELB); }
    X.pfosten(0.42 * L, 0, X.deck(0.92), X.deck(0.92) + 5 * k + 1, 0.12, 0.07, GELB); X.reling(0.02, 0.2); X.text(o.name, 0.3 * L, X.deck(0.8) - 0.2, 0.5 + 0.35 * k, hex(c), hell ? '#a3281f' : '#ecebe6');
  },
  // Passagierdampfer: weiße Decks mit Fensterreihen, Rettungsboote, Schornsteine
  liner(X, o, h) {
    const { L, B } = X, c = o.c || nimm([DUNKEL, WEISS, C('#1d2b3f')], h(31)), k = L / 200, F = 7 + 3 * k, n = klemm(Math.round(2.6 + 1.7 * k), 3, 6), z = klemm(o.n || 1, 1, 3); X.rumpf({ F, sv: 3 * k, sh: 1.6 * k, bw: 1, bugl: 0.27, fein: 1.8, heck: 0.18, rund: 0.65, rake: 0.05, gillung: 0.03, fl: 0.2, c, u: PASS, innen: WEISS, leiste: WEISS, yb: 0.8 }); for (const y of [F - 2, F - 4.6]) if (y > 1.6) X.augen(-0.3 * L, 0.2 * L, y, 3.2, 0.24);
    for (let i = 0; i < n; i++) X.haus((-0.38 + i * 0.028) * L, (0.29 - i * 0.022) * L, B * (0.46 - i * 0.022), B * (0.4 - i * 0.02), F + i * 2.8, F + (i + 1) * 2.8, WEISS, i === n - 1 ? 'k' : 'f', C('#b59c78')); const y = F + n * 2.8; for (let i = 0; i < z; i++) X.schlot((0.12 - (z > 1 ? i * 0.13 : 0.1)) * L, 2.4 * k + 0.9, y, y + 9 * k + 3, o.name === 'QUEEN MARY' ? C('#c4381f') : nimm([GELB, C('#a3281f'), DUNKEL], h(34)), z > 1 ? null : WEISS);
    for (const e of [-1, 1]) for (let i = 0; i < Math.floor(L / 15); i++) { const p = X.P((-0.27 + i * 0.075) * L, e * B * 0.42, 0); if (-0.27 + i * 0.075 > 0.2) break; const u = X.N(1, 0); box(X.mb, p[0], p[2], u[0], u[1], 4.2, 1.3, X.Y + y - 1.4, X.Y + y + 0.3, M.PLAIN, WEISS, M.PLAIN, C('#d86a24'), true); }
    X.pfosten(0.26 * L, 0, F, y + 12 * k + 4, 0.4, 0.2, GELB, 8); X.pfosten(-0.33 * L, 0, F, y + 10 * k + 3, 0.35, 0.18, GELB, 8); X.text(o.name, 0.33 * L, X.deck(0.83) - 0.6, 1.3, hex(c), c[0] > 0.5 ? '#1d2b3f' : '#f0efe9');
  },
  // Kriegsschiff: Türme mit Rohren, gestufte Aufbauten, Masten
  krieg(X, o, h) {
    const { L, B } = X, c = o.c || GRAU, k = L / 170, F = 3 + 2.6 * k, d = c.map(v => v * 0.8), s = c.map(v => Math.min(1, v * 1.1)), z = o.n || 2; X.rumpf({ F, sv: 2.2 * k, sh: 0.4, bw: 0, bugl: 0.42, fein: 1.7, heck: 0.2, rund: 0.5, rake: 0.04, fl: 0.2, c, u: DUNKEL, deck: M.PLAIN, dc: C('#6b6a62') });
    X.haus(-0.2 * L, 0.17 * L, B * 0.36, B * 0.3, F, F + 3.2, s, 'b', d); X.haus(0.02 * L, 0.15 * L, B * 0.27, B * 0.22, F + 3.2, F + 7.5, s, 'b', d); X.haus(0.06 * L, 0.13 * L, B * 0.22, B * 0.18, F + 7.5, F + 10.5, s, 'k', d); X.haus(-0.18 * L, -0.1 * L, B * 0.24, B * 0.24, F + 3.2, F + 6.4, s, 'b', d);
    for (let i = 0; i < z; i++) X.schlot((-0.02 - i * 0.075) * L, 1.5 * k + 0.4, F + 3.2, F + 11 * k + 3, s); for (const [f, y, r] of [[0.29, 0, 1], [0.215, 2.6, 1], [-0.27, 2.6, -1], [-0.345, 0, -1]]) { const g = X.deck(f + 0.5) + y, l = 0.032 * L; if (y) X.pfosten(f * L, 0, X.deck(f + 0.5), g, 2.4 * k + 0.5, 2.4 * k + 0.5, c, 10); X.haus(f * L - l * 0.75, f * L + l * 0.75, B * 0.2, B * 0.17, g, g + 2.3 * k + 0.5, s, '', d); for (const t of [-0.07, 0, 0.07]) X.stab([f * L + r * l * 0.6, t * B, g + 1.4 * k], [f * L + r * l * 2.5, t * B, g + 2.4 * k], 0.2, d); }
    for (const f of [0.045, -0.14]) { X.pfosten(f * L, 0, F + 6, F + 25 * k + 4, 0.35, 0.16, s, 8); X.stab([f * L, -B * 0.24, F + 19 * k + 3], [f * L, B * 0.24, F + 19 * k + 3], 0.12, s); } X.reling(0.02, 0.99, 1, RAIL.STAHL, s);
  },
  // U-Boot: runder niedriger Rumpf, Turm mit Sehrohren
  uboot(X, o, h) { const { L, B } = X, c = C('#3a3f44'); X.rumpf({ F: 1.5, sv: 0.7, sh: -0.5, bw: 0, bugl: 0.34, fein: 1.9, heck: 0.42, rund: 0.95, rake: 0.02, fl: 0.1, c, u: C('#2a2d31'), yb: 0.2, deck: M.WOOD, dc: C('#6a6257') }); X.haus(-0.05 * L, 0.09 * L, B * 0.17, B * 0.12, 1.5, 4.6, c.map(v => v * 1.15), '', c); X.haus(0.0 * L, 0.05 * L, B * 0.15, B * 0.12, 4.6, 5.6, c, '', c); X.pfosten(0.02 * L, 0, 5.6, 9.4, 0.13, 0.1, STAHL); X.pfosten(-0.005 * L, 0, 5.6, 8.2, 0.16, 0.12, STAHL); X.stab([0.09 * L, 0, 4.4], [0.48 * L, 0, 2.4], 0.03, DUNKEL); X.stab([-0.05 * L, 0, 4.4], [-0.47 * L, 0, 1.3], 0.03, DUNKEL); X.reling(0.1, 0.9, 0.9); },
};
// Flugzeugträger: Flugdeck genau nach dem Umriss der Karte, darunter der schmalere Rumpf, obenauf die Insel
function traeger(c, b, q) {
  const { mb } = c, y = q.y, F = b.H !== 5 ? klemm(b.H, 12, 20) : 16, r = b.outer, n = r.length / 2, col = GRAU.map(v => v * 1.02), o = q.F.q, X = helling(c, o, q.F.bug, y + F, o.hl * 2, o.hw * 2), hw = o.hw * 0.56, u = X.N(1, 0);
  const innen = []; for (let i = 0; i < n; i++) { const x = r[i * 2] - o.cx, z = r[i * 2 + 1] - o.cz, s = x * u[0] + z * u[1], t = z * u[0] - x * u[1], w = hw * Math.min(1, Math.max(0.12, (0.5 - s / X.L) * 4.5)), p = X.P(s * 0.96, klemm(t, -w, w), 0); innen.push(p[0], p[2]); }
  const band = (A, a, E, e, k) => { mb.mat = M.PLAIN; for (let i = 0; i < n; i++) { const j = (i + 1) % n, P = [[A[i * 2], y + a, A[i * 2 + 1]], [A[j * 2], y + a, A[j * 2 + 1]], [E[j * 2], y + e, E[j * 2 + 1]], [E[i * 2], y + e, E[i * 2 + 1]]], f = frame(r[i * 2], r[i * 2 + 1], r[j * 2], r[j * 2 + 1]); if (f.l > 0.05) face(mb, P, [[0, 0], [f.l, 0], [f.l, e - a], [0, e - a]], k, f.nx, a === e ? -1 : 0, f.nz); } };
  band(innen, -0.6, innen, 1.4, DUNKEL); band(innen, 1.4, innen, F * 0.55, col); band(innen, F * 0.55, r, F * 0.84, col.map(v => v * 0.9)); band(r, F * 0.84, r, F, col);
  lid(mb, r, null, y + F, M.ASPHALT, [0.36, 0.37, 0.38]); const t = o.hw * 0.56, h = col.map(v => v * 1.08); for (const [s0, s1, w, y0, y1, f] of [[-0.02, 0.13, 3.8, 0, 6.5, 'b'], [0.01, 0.11, 3, 6.5, 11.5, 'f'], [0.05, 0.1, 2.5, 11.5, 14.5, 'k']]) { const Q = { ...o, cx: X.P(0, t, 0)[0], cz: X.P(0, t, 0)[2] }, Z = helling(c, Q, q.F.bug, y + F, o.hl * 2, 10); Z.haus(s0 * Z.L, s1 * Z.L, w, w, y0, y1, h, f, col); if (y1 > 14) { Z.pfosten(0.06 * Z.L, 0, y1, y1 + 14, 0.5, 0.2, h, 8); Z.stab([0.06 * Z.L, -4, y1 + 8], [0.06 * Z.L, 4, y1 + 8], 0.2, h); Z.schlot(0.02 * Z.L, 2, 11.5, 17, h); } }
  for (const s of [-1, 1]) { mb.mat = M.PLAIN; const w = 0.35, Z = (a, e) => X.P(a, e, 0.06); face(mb, [Z(-0.46 * X.L, s * 9 - w), Z(0.3 * X.L, s * 9 - w), Z(0.3 * X.L, s * 9 + w), Z(-0.46 * X.L, s * 9 + w)], [[0, 0], [1, 0], [1, 1], [0, 1]], WEISS, 0, 1, 0); }
}
// Schwimmdock: Boden knapp über dem Wasser, zwei hohe Seitenkästen mit Kränen; oft liegt ein Schiff darin
function dock(c, b, q) {
  const { mb } = c, o = q.F.q, L = o.hl * 2, W = o.hw * 2, h = q.h, H = klemm(W * 0.3, 7, 17), t = klemm(W * 0.075, 1.6, 4.5), col = nimm([C('#8f9aa3'), C('#5d7488'), C('#a9a493'), C('#7a8c93')], h(50)), y = q.y, X = helling(c, o, 1, y, L, W); X.halb = () => W / 2;
  box(mb, o.cx, o.cz, o.ux, o.uz, o.hl, o.hw, y - 0.6, y + 1.1, M.PLAIN, col.map(v => v * 0.8), M.PLAIN, C('#6f5a4c'));
  for (const s of [-1, 1]) {
    const m = s * (W / 2 - t / 2), p = X.P(0, m, 0), dir = X.N(1, 0); box(mb, p[0], p[2], dir[0], dir[1], L / 2 - 1.5, t / 2, y + 1.1, y + H, M.PLAIN, col, M.PLAIN, C('#75797a'));
    for (const e of [-1, 1]) { const A = X.P(-L / 2 + 1.6, m + e * (t / 2 - 0.08), H), E = X.P(L / 2 - 1.6, m + e * (t / 2 - 0.08), H); rail(c.rl, A[0], A[2], E[0], E[2], A[1], E[1], 1, RAIL.STAHL, WEISS); }
    const k = L > 200 ? [-0.27, 0.2] : [0.1 * s]; for (const f of k) { const a = f * L, g = H + 9 + H * 0.4, gelb = nimm([C('#d8a11d'), C('#c8281e'), C('#2c6fb7')], h(51)); X.pfosten(a, m, H, H + 6, 1.2, 0.9, gelb, 8); const r = X.P(a, m, 0); box(mb, r[0], r[2], dir[0], dir[1], 1.7, 1.3, y + H + 6, y + H + 9, M.PLAIN, WEISS, M.PLAIN, gelb, true); X.stab([a, m, H + 8.5], [a + (f < 0 ? 1 : -1) * W * 0.42, m - s * W * 0.2, g + 11], 0.35, gelb); X.stab([a, m, H + 9], [a, m, g + 6], 0.22, gelb); X.stab([a, m, g + 6], [a + (f < 0 ? 1 : -1) * W * 0.42, m - s * W * 0.2, g + 11], 0.08, DUNKEL); }
  }
  if (h(52) < 0.75) { const l = L * (0.62 + h(53) * 0.2), w = Math.min((W - 2 * t) * 0.72, l / 5.6); const tief = klemm(H * 0.34, 2, 6), S = helling(c, o, h(54) < 0.5 ? 1 : -1, y + 2.7 + tief, l, w), art = l > 190 ? 'liner' : l > 110 ? 'krieg' : 'frachter'; S.tief = tief; BAU[art](S, {}, (n) => h(n + 60)); for (let i = -4; i <= 4; i++) { const p = S.P(i * l * 0.1, 0, 0); box(mb, p[0], p[2], S.N(1, 0)[0], S.N(1, 0)[1], 0.8, w * 0.3, y + 1.1, y + 2.7, M.WOOD, PFAHL); } S.mb.mat = M.PLAIN; lid(mb, [[-l * 0.47, -w * 0.4], [l * 0.36, -w * 0.45], [l * 0.42, 0], [l * 0.36, w * 0.45], [-l * 0.47, w * 0.4]].flatMap(([s, t]) => { const p = S.P(s, t, 0); return [p[0], p[2]]; }), null, y + 2.7, M.PLAIN, PASS, true); }
}
export function baueSchiff(b, c) {   // c: { mb, dt, rl, signs }
  const q = b.nass, F = q.F; if (q.kind === 'dock') return dock(c, b, q); if (q.typ === 'traeger') return traeger(c, b, q);
  BAU[q.typ](helling(c, F.q, F.bug, q.y, F.L, Math.min(F.W, F.L * 0.42)), q.B || {}, q.h);
}
// Höhe des Schiffs über dem Wasser (für die Kollision)
export const schiffHoehe = (q) => q.kind === 'dock' ? 14 : klemm(q.F.L * 0.12, 3, 20);
