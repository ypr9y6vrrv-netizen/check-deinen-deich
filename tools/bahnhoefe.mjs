// Kompakte Tabelle aller deutschen Bahnhöfe und Haltepunkte: Lage, Zugarten, Aufgabenträger, Größe.
//   node tools/bahnhoefe.mjs <full.ndjson aus dem npm-Paket db-hafas-stations>   →  src/transit/bahnhoefe.js
// Daten: DB InfraGO AG (StaDa / RIS::Stations), CC BY 4.0, aufbereitet im Paket db-hafas-stations (ISC); Lagen teils
// © OpenStreetMap-Mitwirkende (ODbL). Je Eintrag 5 Byte: 14 Bit Breite, 14 Bit Länge, 4 Bit Zugarten, 5 Bit Aufgabenträger, 3 Bit Größe
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const src = process.argv[2];
if (!src) { console.error('Aufruf: node tools/bahnhoefe.mjs <full.ndjson>'); process.exit(1); }
export const LAT0 = 47.2, LON0 = 5.8, DLAT = 0.0005, DLON = 0.0006;
const AUTH = ['', 'BEG', 'NVBW', 'RMV', 'VBB', 'VRR', 'NASA', 'TLBV', 'NWL', 'LNVG', 'ZÖPNV Süd', 'ZVRP Nord', 'VMV', 'VBB Berlin', 'go.R', 'NAH.SH', 'VVO', 'ZVNL', 'VRStutt', 'ZPS', 'VMS', 'BWVI', 'NVV', 'RH', 'ZVV', 'ZVON', 'RVB', 'VRN', 'SUBV'];
const rows = [];
for await (const line of readline.createInterface({ input: fs.createReadStream(src) })) {
  if (!line.includes('"ril100Ids"')) continue;
  let o; try { o = JSON.parse(line); } catch { continue; }
  if (!o.ril100Ids || !o.location) continue;
  const { latitude: la, longitude: lo } = o.location, p = o.products || {};
  const a = Math.round((la - LAT0) / DLAT), b = Math.round((lo - LON0) / DLON);
  if (!(a >= 0 && a < 16384 && b >= 0 && b < 16384)) continue;
  const mask = (p.nationalExpress ? 1 : 0) | (p.national ? 2 : 0) | (p.regional || p.regionalExpress ? 4 : 0) | (p.suburban ? 8 : 0);
  const auth = Math.max(0, AUTH.indexOf(o.transitAuthority || ''));
  if (mask) rows.push({ a, b, mask, auth, cat: Math.max(1, Math.min(7, o.priceCategory || 7)), id: o.id });
}
rows.sort((p, q) => p.a - q.a || p.b - q.b || (p.id < q.id ? -1 : 1));
const buf = Buffer.alloc(rows.length * 5);
rows.forEach((r, i) => {
  // 40 Bit: a(14) b(14) mask(4) auth(5) cat(3)
  const hi = r.a * 4 + (r.b >> 12), lo = ((r.b & 4095) * 4096 + r.mask * 256 + r.auth * 8 + r.cat) >>> 0;
  buf.writeUInt16BE(hi, i * 5); buf.writeUIntBE(lo, i * 5 + 2, 3);
});
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/transit/bahnhoefe.js');
fs.writeFileSync(out, `// ERZEUGT von tools/bahnhoefe.mjs – nicht von Hand ändern. ${rows.length} deutsche Bahnhöfe und Haltepunkte.
// Daten: DB InfraGO AG (CC BY 4.0) und OpenStreetMap-Mitwirkende (ODbL), siehe README.
export const AUTHORITIES = ${JSON.stringify(AUTH)};
export const LAT0 = ${LAT0}, LON0 = ${LON0}, DLAT = ${DLAT}, DLON = ${DLON};
export const DATA = '${buf.toString('base64')}';
`);
console.log(rows.length, 'Bahnhöfe,', (fs.statSync(out).size / 1024).toFixed(0), 'kB');
