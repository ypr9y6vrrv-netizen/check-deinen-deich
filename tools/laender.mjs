// Ländergrenzen für die Baustile: verkleinert die gemeinfreien Umrisse von Natural Earth (npm: world-atlas, countries-50m.json)
// und schreibt src/worker/landdata.js. Aufruf: node tools/laender.mjs <countries-50m.json>
import fs from 'node:fs';

const T = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), { scale: [sx, sy], translate: [tx, ty] } = T.transform;
const Q = 50, TOL = 0.03;   // Raster 1/50 Grad, Vereinfachung in Grad
const ISO = { 716: 'ZW', 894: 'ZM', 887: 'YE', 704: 'VN', 862: 'VE', 336: 'IT', 860: 'UZ', 858: 'UY', 840: 'US', 826: 'GB', 784: 'AE', 804: 'UA', 800: 'UG', 795: 'TM', 792: 'TR', 788: 'TN', 780: 'TT', 768: 'TG', 626: 'TL', 764: 'TH', 834: 'TZ', 762: 'TJ', 158: 'TW', 760: 'SY', 756: 'CH', 752: 'SE', 748: 'SZ', 740: 'SR', 728: 'SS', 729: 'SD', 144: 'LK', 724: 'ES', 410: 'KR', 710: 'ZA', 706: 'SO', '090': 'SB', 703: 'SK', 705: 'SI', 702: 'SG', 694: 'SL', 690: 'SC', 688: 'RS', 686: 'SN', 682: 'SA', 678: 'ST', 674: 'IT', 882: 'WS', 670: 'VC', 662: 'LC', 659: 'KN', 646: 'RW', 643: 'RU', 642: 'RO', 634: 'QA', 620: 'PT', 616: 'PL', 608: 'PH', 604: 'PE', 600: 'PY', 598: 'PG', 591: 'PA', 585: 'PW', 586: 'PK', 512: 'OM', 578: 'NO', 408: 'KP', 566: 'NG', 562: 'NE', 558: 'NI', 554: 'NZ', 528: 'NL', 533: 'AW', 531: 'CW', 524: 'NP', 516: 'NA', 508: 'MZ', 504: 'MA', 732: 'EH', 499: 'ME', 496: 'MN', 498: 'MD', 492: 'MC', 484: 'MX', 480: 'MU', 478: 'MR', 470: 'MT', 466: 'ML', 462: 'MV', 458: 'MY', 454: 'MW', 450: 'MG', 807: 'MK', 442: 'LU', 440: 'LT', 438: 'CH', 434: 'LY', 430: 'LR', 426: 'LS', 422: 'LB', 428: 'LV', 418: 'LA', 417: 'KG', 414: 'KW', 404: 'KE', 398: 'KZ', 400: 'JO', 392: 'JP', 388: 'JM', 380: 'IT', 376: 'IL', 275: 'PS', 372: 'IE', 368: 'IQ', 364: 'IR', 360: 'ID', 356: 'IN', 352: 'IS', 348: 'HU', 340: 'HN', 332: 'HT', 328: 'GY', 624: 'GW', 324: 'GN', 320: 'GT', 308: 'GD', 300: 'GR', 288: 'GH', 276: 'DE', 268: 'GE', 270: 'GM', 266: 'GA', 250: 'FR', 540: 'NC', 248: 'FI', 246: 'FI', 242: 'FJ', 231: 'ET', 233: 'EE', 232: 'ER', 226: 'GQ', 222: 'SV', 818: 'EG', 218: 'EC', 214: 'DO', 212: 'DM', 262: 'DJ', 304: 'GL', 234: 'FO', 208: 'DK', 203: 'CZ', 196: 'CY', 192: 'CU', 191: 'HR', 384: 'CI', 188: 'CR', 180: 'CD', 178: 'CG', 174: 'KM', 170: 'CO', 156: 'CN', 446: 'MO', 344: 'HK', 152: 'CL', 148: 'TD', 140: 'CF', 132: 'CV', 124: 'CA', 120: 'CM', 116: 'KH', 104: 'MM', 108: 'BI', 854: 'BF', 100: 'BG', '096': 'BN', '076': 'BR', '072': 'BW', '070': 'BA', '068': 'BO', '064': 'BT', 204: 'BJ', '084': 'BZ', '056': 'BE', 112: 'BY', '052': 'BB', '050': 'BD', '048': 'BH', '044': 'BS', '031': 'AZ', '040': 'AT', '036': 'AU', '051': 'AM', '032': 'AR', '028': 'AG', '024': 'AO', '020': 'AD', '012': 'DZ', '008': 'AL', '004': 'AF', 630: 'PR', 850: 'PR', 832: 'GB', 831: 'GB', 833: 'GB', 312: 'GP' };
const NAMES = { Somaliland: 'SO', Kosovo: 'XK', 'N. Cyprus': 'CY' };

const dp = (P) => {   // Douglas-Peucker, Enden bleiben
  const keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1; const S = [[0, P.length - 1]];
  while (S.length) {
    const [a, b] = S.pop(); if (b - a < 2) continue; const [x0, y0] = P[a], [x1, y1] = P[b], c = Math.cos((y0 + y1) / 2 * Math.PI / 180), dx = (x1 - x0) * c, dy = y1 - y0, l2 = dx * dx + dy * dy; let m = -1, md = TOL;
    for (let i = a + 1; i < b; i++) { const px = (P[i][0] - x0) * c, py = P[i][1] - y0, t = l2 ? Math.max(0, Math.min(1, (px * dx + py * dy) / l2)) : 0, d = Math.hypot(px - dx * t, py - dy * t); if (d > md) { md = d; m = i; } }
    if (m > 0) { keep[m] = 1; S.push([a, m], [m, b]); }
  }
  return P.filter((_, i) => keep[i]);
};
const arcs = T.arcs.map(A => { let x = 0, y = 0; return A.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + tx, y * sy + ty]; }); });
const land = new Map();
for (const g of T.objects.countries.geometries) {
  const iso = ISO[g.id] || NAMES[g.properties.name]; if (!iso) continue;
  let L = land.get(iso); if (!L) land.set(iso, L = []);
  for (const poly of g.type === 'Polygon' ? [g.arcs] : g.arcs) for (const ring of poly) L.push(ring);
}
// winzige Inseln (nach der Vereinfachung unter etwa 3 km) entfallen; die Spielsuche nimmt dort das nächste Land
const used = new Map(), out = [], bytes = [], push = (v) => { let u = v < 0 ? -v * 2 - 1 : v * 2; while (u > 127) { bytes.push(u & 127 | 128); u >>>= 7; } bytes.push(u); };
const take = (i) => { const k = i < 0 ? ~i : i; if (!used.has(k)) { used.set(k, used.size); out.push(dp(arcs[k])); } return i < 0 ? ~used.get(k) : used.get(k); };
const head = [];
for (const [iso, rings] of [...land].sort()) {
  const R = []; for (const r of rings) { const pts = r.flatMap(i => i < 0 ? arcs[~i].slice().reverse() : arcs[i]); let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } if (Math.abs(a / 2) * Math.cos(pts[0][1] * Math.PI / 180) < 0.0025 && rings.length > 1) continue; R.push(r.map(take)); }
  head.push([iso, R]);
}
push(out.length); let n = 0;
for (const P of out) { push(P.length); let x = 0, y = 0; for (const [lo, la] of P) { const X = Math.round(lo * Q), Y = Math.round(la * Q); push(X - x); push(Y - y); x = X; y = Y; n++; } }
push(head.length);
for (const [iso, R] of head) { bytes.push(iso.charCodeAt(0), iso.charCodeAt(1)); push(R.length); for (const r of R) { push(r.length); for (const i of r) push(i); } }
fs.writeFileSync(new URL('../src/worker/landdata.js', import.meta.url), `// Erzeugt von tools/laender.mjs aus Natural Earth 1:50 Mio. (gemeinfrei): Ländergrenzen, auf etwa 3 km vereinfacht\nexport const LAND_Q = ${Q};\nexport const LAND = '${Buffer.from(bytes).toString('base64')}';\n`);
console.log(`${head.length} Länder, ${out.length} Linien, ${n} Punkte, ${bytes.length} Bytes`);
