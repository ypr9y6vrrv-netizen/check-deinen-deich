// Packt alle Deiche der Welt (OpenStreetMap: man_made=dyke, embankment=dyke) in src/world/deichdaten.js.
//   node tools/deiche.mjs deiche.jsonl     je Zeile [Art, Tags, [[Länge, Breite], …]], Art: deich | strasse | embankment
// Wege, die aneinanderstoßen, werden zu einer Kette. Punkte auf einem Gitter von 2^25 je Erdumfang (≈ 0,7 m), vereinfacht auf 2,5 m, als Differenzen
// gepackt. Je Kette eine Zahl: 0 unbekannt, 1 Hauptdeich, 2 Sommerdeich, 3 Kade, ab 10 eingetragene Höhe in Dezimetern.
import fs from 'node:fs'; import zlib from 'node:zlib'; import readline from 'node:readline';
const N = 1 << 25, TOL = 2.5, NAME = /deich|dyke|\bdike|dijk|levee|digue|argine|\bwał\b|hráz|dike\b|dige\b/i;
const klasse = (t) => {
  const h = parseFloat(t['dyke:height'] || t.height || ''); if (h > 0.5 && h < 16 && !/ft|'/.test(t['dyke:height'] || t.height)) return 10 + Math.round(h * 10);
  const n = t.name || ''; if (/sommerdeich|zomerdijk|zomerkade|summer/i.test(n)) return 2; if (/kade\b|kadijk|polderwall/i.test(n)) return 3;
  return /hauptdeich|seedeich|landesschutz|elbdeich|weserdeich|emsdeich|zeedijk|bandijk|winterdijk|afsluitdijk|waddendijk/i.test(n) ? 1 : 0;
};
const px = ([lo, la]) => { const s = Math.sin(la * Math.PI / 180); return [Math.round((lo + 180) / 360 * N), Math.round((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * N)]; };
const meter = (y) => 40075016.7 / N / Math.cosh(Math.PI * (1 - 2 * y / N));   // Meter je Gitterschritt

let W = []; const zahl = {};
for await (const l of readline.createInterface({ input: fs.createReadStream(process.argv[2]) })) {
  const [art, t, P] = JSON.parse(l); if (art !== 'deich' && art !== 'strasse' && !(art === 'embankment' && NAME.test(t.name || ''))) continue;
  if (t.area === 'yes' || t.bridge === 'yes' || t.tunnel === 'yes' || (P.length > 3 && P[0][0] === P[P.length - 1][0] && P[0][1] === P[P.length - 1][1] && t.man_made === 'dyke' && P.length < 9)) continue;
  zahl[art] = (zahl[art] || 0) + 1; W.push({ art, k: klasse(t), p: P.map(px).filter((q, i, a) => !i || q[0] !== a[i - 1][0] || q[1] !== a[i - 1][1]) });
}
W = W.filter(w => w.p.length > 1);

// Straßen auf dem Deich nur dort, wo nicht ohnehin ein Deich eingezeichnet ist
const Z = 64, G = new Map(), key = (x, y) => Math.floor(x / Z) * 1048576 + Math.floor(y / Z);
const teile = (p, cb) => { for (let i = 0; i + 1 < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[i + 1], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 24)); for (let q = 0; q < m; q++) cb(ax + (bx - ax) * q / m, ay + (by - ay) * q / m); } };
for (const w of W) if (w.art !== 'strasse') teile(w.p, (x, y) => { const k = key(x, y), l = G.get(k); if (l) l.push(x, y); else G.set(k, [x, y]); });
const nah = (x, y) => { const r = 22 / meter(y); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const l = G.get(key(x + i * Z, y + j * Z)); if (l) for (let q = 0; q < l.length; q += 2) if (Math.abs(l[q] - x) < r && Math.abs(l[q + 1] - y) < r) return true; } return false; };
let doppelt = 0; W = W.filter(w => { if (w.art !== 'strasse') return true; let a = 0, n = 0; teile(w.p, (x, y) => { n++; if (nah(x, y)) a++; }); if (a > n * 0.45) { doppelt++; return false; } return true; });

// Aneinanderstoßende Wege (genau zwei Enden an einem Punkt) zu Ketten verbinden
const E = new Map(), ek = (q) => q[0] + ',' + q[1]; for (const w of W) for (const e of [0, 1]) { const k = ek(e ? w.p[w.p.length - 1] : w.p[0]), l = E.get(k); if (l) l.push([w, e]); else E.set(k, [[w, e]]); }
const K = []; for (const w of W) {
  if (w.weg) continue; w.weg = true; let p = w.p; const L = [[w.k, w.p.length]];
  for (const vorn of [false, true]) for (;;) {
    const q = vorn ? p[0] : p[p.length - 1], l = E.get(ek(q)); if (!l || l.length !== 2) break; const n = l.find(([o]) => !o.weg); if (!n) break; const [o, e] = n; if (o.k > 9 || w.k > 9 ? o.k !== w.k : false) break;
    o.weg = true; L.push([o.k, o.p.length]); const r = (e === 1) === vorn ? o.p : o.p.slice().reverse(); p = vorn ? [...r.slice(0, -1), ...p] : [...p, ...r.slice(1)];
  }
  const z = new Map(); for (const [k, n] of L) z.set(k, (z.get(k) || 0) + (k ? n * 3 : n)); K.push({ k: [...z].sort((a, b) => b[1] - a[1])[0][0], p });
}

// Vereinfachen (Douglas-Peucker). Lange Ketten teilen, damit eine Kachel nicht den halben Rhein mitbekommt
const dp = (p, tol) => { const n = p.length, keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const st = [[0, n - 1]]; while (st.length) { const [a, b] = st.pop(); if (b <= a + 1) continue; const [ax, ay] = p[a], dx = p[b][0] - ax, dy = p[b][1] - ay, L = dx * dx + dy * dy; let m = -1, k = -1; for (let i = a + 1; i < b; i++) { const X = p[i][0] - ax, Y = p[i][1] - ay, t = L ? Math.max(0, Math.min(1, (X * dx + Y * dy) / L)) : 0, d = Math.hypot(X - dx * t, Y - dy * t); if (d > m) { m = d; k = i; } } if (m > tol) { keep[k] = 1; st.push([a, k], [k, b]); } } return p.filter((_, i) => keep[i]); };
let km = 0, weg = 0; const R = []; for (const c of K) { const mt = meter(c.p[0][1]), p = dp(c.p, TOL / mt); let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) * mt; if (l < 25) { weg++; continue; } km += l / 1000; R.push({ k: c.k, p }); }
R.sort((a, b) => (a.p[0][0] >> 15) - (b.p[0][0] >> 15) || (a.p[0][1] >> 15) - (b.p[0][1] >> 15) || a.p[0][0] - b.p[0][0]);
// Zahlenfolgen getrennt packen (Kopf, x, y): so findet die Kompression mehr Wiederholungen
const A = [], B = [], C = [], vi = (o, v) => { v = v >= 0 ? v * 2 : -v * 2 - 1; while (v > 127) { o.push(v % 128 | 128); v = Math.floor(v / 128); } o.push(v); };
let x = 0, y = 0, pt = 0; for (const c of R) { vi(A, c.p.length); vi(A, c.k); for (const q of c.p) { vi(B, q[0] - x); vi(C, q[1] - y); [x, y] = q; pt++; } }
const kopf = new Uint8Array(16); new DataView(kopf.buffer).setUint32(0, R.length, true); new DataView(kopf.buffer).setUint32(4, A.length, true); new DataView(kopf.buffer).setUint32(8, B.length, true); new DataView(kopf.buffer).setUint32(12, pt, true);
const roh = Buffer.concat([kopf, Buffer.from(A), Buffer.from(B), Buffer.from(C)]), z = zlib.deflateRawSync(roh, { level: 9, memLevel: 9 }), out = z.toString('base64');
fs.writeFileSync(new URL('../src/world/deichdaten.js', import.meta.url), `// Alle Deiche der Welt aus OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL), gepackt mit tools/deiche.mjs\nexport default '${out}';\n`);
console.log(zahl, `doppelte Straßen ${doppelt}, kurze ${weg} · ${R.length} Ketten, ${Math.round(km)} km, ${pt} Punkte · ${roh.length} → ${z.length} Bytes, base64 ${(out.length / 1048576).toFixed(2)} MB`);
const kl = {}; for (const c of R) kl[Math.min(10, c.k)] = (kl[Math.min(10, c.k)] || 0) + 1; console.log('Klassen', kl);
