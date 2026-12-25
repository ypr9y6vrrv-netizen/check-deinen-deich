// Baut eine Offline-Fassung von Weltfahrt mit eingebautem Kartenausschnitt (z. B. als claude.ai-Artefakt,
// das keine fremden Server erreichen darf). Ergebnis: build/artifact/ mit index.html und den Datendateien.
//
//   npm run build && node tools/artifact.mjs [--map] [--no-osm] [--single] [--out build/artifact]
//   (hinter einem HTTP-Proxy: NODE_USE_ENV_PROXY=1 node tools/artifact.mjs …)
//
// --map rendert zusätzlich die Übersichtskarte (karte.webp) mit Playwright und dem OpenFreeMap-Stil.
// --single schreibt außerdem eine einzelne, vollständig eigenständige HTML-Datei (build/weltfahrt-hamburg.html,
//          Daten als Base64-Paket eingebettet; läuft per Doppelklick ohne Netz und ohne Server).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { decodeTile } from '../src/worker/mvt.js';
import { PRESETS } from '../src/ui/places.js';
import { WANTED, FILTERS } from '../src/worker/tiles.js';
import { DEM_PACK } from '../src/offline.js';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = arg('--out', 'build/artifact');
const TITLE = 'Weltfahrt – Hypercars in Hamburg';
const UA = { 'User-Agent': 'weltfahrt-offline-builder/1.0' };

// Ausschnitt in z12-Blöcken (je 4×4 Vektorkacheln der Stufe 14, ≈ 5,8 km Kantenlänge in Hamburg)
const REGION = {
  name: 'Hamburg',
  size: 'rund 23 × 23 km mit Hafen, Elbtunnel, Köhlbrandbrücke, Innenstadt, Alster und Flughafen',
  blocks: { x0: 2159, x1: 2162, y0: 1322, y1: 1325 },
  // Startpunkte: feste Koordinaten oder „find“ = Straßenname, dessen Lage aus den Kacheln gesucht wird
  presets: [
    { ...PRESETS.find(p => p.id === 'elbtunnel'), name: 'Elbtunnel (A7 Richtung Süden)', desc: 'Kurz vor dem Neuen Elbtunnel. Durch den Tunnel unter der Elbe, dann über die A7 am Hafen vorbei bis Harburg.', region: 'A7' },
    { id: 'koehlbrand', name: 'Köhlbrandbrücke', desc: 'Die 3,6 km lange Schrägseilbrücke über den Köhlbrand, mitten im Hafen.', find: 'Köhlbrandbrücke', near: [53.5195, 9.946], heading: 90, road: 'any', region: 'Hafen' },
    { id: 'a7nord', name: 'A7 bei Schnelsen (Richtung Süden)', desc: 'Lange Autobahnfahrt: über den Deckel Schnelsen, am Volkspark vorbei zum Elbtunnel.', find: 'A 7', near: [53.625, 9.93], heading: 180, road: 'motorway', region: 'A7' },
    { id: 'elbchaussee', name: 'Elbchaussee', desc: 'Kurvige Prachtstraße am Elbhang mit Villen und Blick auf den Hafen.', find: 'Elbchaussee', heading: 270, road: 'any', region: 'Altona' },
    { id: 'reeperbahn', name: 'Reeperbahn', desc: 'Die bekannteste Straße von St. Pauli – nachts mit Leuchtreklame am schönsten.', find: 'Reeperbahn', heading: 90, road: 'any', region: 'St. Pauli' },
    { id: 'jungfernstieg', name: 'Jungfernstieg / Binnenalster', desc: 'Innenstadt an der Binnenalster, weiter über den Ballindamm und die Lombardsbrücke.', find: 'Jungfernstieg', heading: 90, road: 'any', region: 'Innenstadt' },
    { id: 'hafencity', name: 'HafenCity – Elbphilharmonie', desc: 'Neue Hafenviertel mit Kaimauern, Brücken und der Elbphilharmonie.', find: 'Am Kaiserkai', heading: 270, road: 'any', region: 'HafenCity' },
    { id: 'flughafen', name: 'Flughafen Hamburg', desc: 'Am Flughafen Fuhlsbüttel – Startbahnen und Terminals in Sichtweite.', find: 'Flughafenstraße', heading: 90, road: 'any', region: 'Nord' },
  ],
};

const lonOf = (x, z) => x / 2 ** z * 360 - 180;
const latOf = (y, z) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / 2 ** z))) * 180 / Math.PI;
const B = REGION.blocks;
const T = { x0: B.x0 * 4, x1: B.x1 * 4 + 3, y0: B.y0 * 4, y1: B.y1 * 4 + 3 };            // z14
const D = { x0: B.x0 * 2 - 1, x1: B.x1 * 2 + 2, y0: B.y0 * 2 - 1, y1: B.y1 * 2 + 2 };      // z13 mit Randring
const BBOX = { w: lonOf(B.x0, 12), e: lonOf(B.x1 + 1, 12), n: latOf(B.y0, 12), s: latOf(B.y1 + 1, 12) };

// Artefakte liefern nur bekannte Dateitypen aus: Kacheln als JSON mit base64-kodierten, gzip-gepackten MVT-Daten
const TILE_FILE = (x, y) => `t/${x}_${y}.json`;
const writeTile = (x, y, raw) => fs.writeFileSync(path.join(OUT, TILE_FILE(x, y)), JSON.stringify({ format: 'mvt+gzip+base64', z: 14, x, y, data: zlib.gzipSync(raw, { level: 9 }).toString('base64') }));
const readTile = (x, y) => zlib.gunzipSync(Buffer.from(JSON.parse(fs.readFileSync(path.join(OUT, TILE_FILE(x, y)), 'utf8')).data, 'base64'));
const mk = (p) => fs.mkdirSync(path.join(OUT, p), { recursive: true });
const exists = (p) => fs.existsSync(path.join(OUT, p)) && fs.statSync(path.join(OUT, p)).size > 0;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function get(url, opts = {}, tries = 4) {
  for (let a = 1; ; a++) {
    try {
      const res = await fetch(url, { ...opts, headers: { ...UA, ...(opts.headers || {}) }, signal: AbortSignal.timeout(opts.timeout || 60000) });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (a >= tries) throw e;
      await sleep(1500 * a);
    }
  }
}

async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) await fn(items[i++]); }));
}

// ---------------------------------------------------------------- Vektorkacheln + Höhen
async function downloadTiles() {
  mk('t'); mk('d');
  const jobs = [];
  for (let x = T.x0; x <= T.x1; x++) for (let y = T.y0; y <= T.y1; y++) if (!exists(TILE_FILE(x, y))) jobs.push([x, y]);
  // Kartenstand merken, damit ein erneuter Lauf ohne Netz auskommt, wenn alle Kacheln schon da sind
  let url = exists('.stand') && !jobs.length ? fs.readFileSync(path.join(OUT, '.stand'), 'utf8') : null;
  if (!url) { url = JSON.parse(await get('https://tiles.openfreemap.org/planet')).tiles[0]; fs.writeFileSync(path.join(OUT, '.stand'), url); }
  await pool(jobs, 6, async ([x, y]) => {
    const b = await get(url.replace('{z}', 14).replace('{x}', x).replace('{y}', y));
    writeTile(x, y, b || Buffer.alloc(0));
  });
  const djobs = [];
  for (let x = D.x0; x <= D.x1; x++) for (let y = D.y0; y <= D.y1; y++) if (!exists(`d/${x}_${y}.png`)) djobs.push([x, y]);
  await pool(djobs, 6, async ([x, y]) => {
    const b = await get(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/${x}/${y}.png`);
    if (b) fs.writeFileSync(path.join(OUT, `d/${x}_${y}.png`), b);
  });
  const version = (url.match(/planet\/(\d{8})/) || [])[1] || '';
  console.log(`Kacheln: ${(T.x1 - T.x0 + 1) * (T.y1 - T.y0 + 1)} Vektor, ${(D.x1 - D.x0 + 1) * (D.y1 - D.y0 + 1)} Höhe (Stand ${version})`);
  return version;
}

// ---------------------------------------------------------------- OSM-Zusatzdaten (Bäume, Hecken, Windräder)
// Gleiche Zellen wie src/world/osmextra.js; Nahzellen in Gruppen zu GROUP×GROUP gebündelt
const NEAR = { dLat: 0.02, dLon: 0.03 }, WIND = { dLat: 0.1, dLon: 0.15 }, GROUP = 3;
const KEEP_NEAR = ['natural', 'barrier', 'genus', 'genus:de', 'species', 'species:de', 'taxon', 'taxon:de', 'leaf_type', 'height'];
const KEEP_WIND = ['generator:source', 'rotor:diameter', 'height:hub', 'hub:height', 'height', 'generator:output:electricity'];
const pick = (t, keys) => { const o = {}; for (const k of keys) if (t && t[k] !== undefined) o[k] = t[k]; return o; };
const r7 = (v) => Math.round(v * 1e7) / 1e7;

async function overpass(q) {
  const b = await get('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 200000 }, 3);
  return JSON.parse(b);
}

async function downloadOsm() {
  mk('o');
  const gi0 = Math.floor(Math.floor(BBOX.s / NEAR.dLat) / GROUP), gi1 = Math.floor(Math.floor(BBOX.n / NEAR.dLat) / GROUP);
  const gj0 = Math.floor(Math.floor(BBOX.w / NEAR.dLon) / GROUP), gj1 = Math.floor(Math.floor(BBOX.e / NEAR.dLon) / GROUP);
  const groups = [];
  let trees = 0, ways = 0;
  for (let gi = gi0; gi <= gi1; gi++) for (let gj = gj0; gj <= gj1; gj++) {
    const g = gi + '_' + gj, file = `o/n_${g}.json`;
    groups.push(g);
    if (exists(file)) { trees = trees || 1; continue; }
    const s = gi * GROUP * NEAR.dLat, n = (gi + 1) * GROUP * NEAR.dLat, w = gj * GROUP * NEAR.dLon, e = (gj + 1) * GROUP * NEAR.dLon;
    const bb = [s, w, n, e].map(v => v.toFixed(5)).join(',');
    let json;
    try { json = await overpass(`[out:json][timeout:180];(node["natural"="tree"](${bb});way["natural"="tree_row"](${bb});way["barrier"="hedge"](${bb}););out geom qt;`); }
    catch (err) { console.warn(`  OSM-Gruppe ${g} fehlt: ${err.message}${err.cause ? ' (' + err.cause.message + ')' : ''}`); if (!trees) throw err; continue; }
    const cells = {};
    const put = (lat, lon, elx) => {
      const k = Math.floor(lat / NEAR.dLat) + '/' + Math.floor(lon / NEAR.dLon);
      (cells[k] || (cells[k] = { elements: [] })).elements.push(elx);
    };
    for (const el of json.elements || []) {
      if (el.type === 'node') { put(el.lat, el.lon, { type: 'node', id: el.id, lat: r7(el.lat), lon: r7(el.lon), tags: pick(el.tags, KEEP_NEAR) }); trees++; }
      else if (el.type === 'way' && el.geometry && el.geometry.length > 1) {
        const g0 = el.geometry.find(Boolean);
        // Weg gehört genau einer Zelle (der seines ersten Punkts) – keine doppelten Bäume an Zellgrenzen
        if (g0) { put(g0.lat, g0.lon, { type: 'way', id: el.id, tags: pick(el.tags, KEEP_NEAR), geometry: el.geometry.filter(Boolean).map(p => ({ lat: r7(p.lat), lon: r7(p.lon) })) }); ways++; }
      }
    }
    fs.writeFileSync(path.join(OUT, file), JSON.stringify(cells));
    console.log(`  OSM-Gruppe ${g}: ${(json.elements || []).length} Objekte`);
    await sleep(2000);
  }
  if (!exists('o/w.json')) try {
    const bb = [BBOX.s - WIND.dLat, BBOX.w - WIND.dLon, BBOX.n + WIND.dLat, BBOX.e + WIND.dLon].map(v => v.toFixed(5)).join(',');
    const json = await overpass(`[out:json][timeout:60];node["generator:source"="wind"](${bb});out qt;`);
    const cells = {};
    for (const el of json.elements || []) {
      if (el.type !== 'node') continue;
      const k = Math.floor(el.lat / WIND.dLat) + '/' + Math.floor(el.lon / WIND.dLon);
      (cells[k] || (cells[k] = { elements: [] })).elements.push({ type: 'node', id: el.id, lat: r7(el.lat), lon: r7(el.lon), tags: pick(el.tags, KEEP_WIND) });
    }
    fs.writeFileSync(path.join(OUT, 'o/w.json'), JSON.stringify(cells));
    console.log(`  Windräder: ${(json.elements || []).length}`);
  } catch (err) { console.warn('  Windräder fehlen: ' + err.message); }
  const have = groups.filter(g => exists(`o/n_${g}.json`));
  console.log(`OSM-Zusatzdaten: ${have.length}/${groups.length} Gruppen, ${ways} neue Baumreihen/Hecken`);
  if (!have.length) return null;
  return { near: 'o/n_{g}.json', group: GROUP, groups: have, wind: exists('o/w.json') ? 'o/w.json' : null };
}

// ---------------------------------------------------------------- Ortsliste für die Suche
const KIND_ROAD = { motorway: 'Autobahn', trunk: 'Schnellstraße', primary: 'Hauptstraße', secondary: 'Straße', tertiary: 'Straße', minor: 'Straße', service: 'Zufahrt', track: 'Weg', path: 'Weg' };
const ROAD_RANK = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'track', 'path'];
const KIND_PLACE = { city: 'Stadt', town: 'Ort', village: 'Ort', suburb: 'Stadtteil', quarter: 'Stadtteil', neighbourhood: 'Viertel', hamlet: 'Ort', island: 'Insel' };

function buildPlaces() {
  const toLL = (tx, ty, ext, px, py) => ({ lon: lonOf(tx + px / ext, 14), lat: latOf(ty + py / ext, 14) });
  const roads = new Map(), pts = [], districts = [];
  for (let x = T.x0; x <= T.x1; x++) for (let y = T.y0; y <= T.y1; y++) {
    const raw = readTile(x, y);
    if (!raw.length) continue;
    const L = decodeTile(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), new Set(['transportation_name', 'place', 'poi', 'aerodrome_label', 'water_name', 'park']));
    const tn = L.transportation_name;
    if (tn) for (const f of tn.features) {
      const nm = f.props['name:de'] || f.props.name || f.props.ref;
      if (!nm || !f.geom || !KIND_ROAD[f.props.class]) continue;
      const key = nm + '|' + (f.props.ref || '');
      for (const part of f.geom) {
        let len = 0; for (let i = 2; i < part.length; i += 2) len += Math.hypot(part[i] - part[i - 2], part[i + 1] - part[i - 1]);
        const mid = part.length / 2 >> 1 << 1;
        const ll = toLL(x, y, tn.extent, part[mid], part[mid + 1]);
        let r = roads.get(key);
        if (!r) roads.set(key, r = { name: nm, ref: f.props.ref || '', kind: KIND_ROAD[f.props.class], rank: 99, segs: [] });
        const rk = ROAD_RANK.indexOf(f.props.class);
        if (rk >= 0 && rk < r.rank) { r.rank = rk; r.kind = KIND_ROAD[f.props.class]; }
        r.segs.push({ ...ll, len });
      }
    }
    const pointLayer = (lay, kindOf) => {
      if (!lay) return;
      for (const f of lay.features) {
        const nm = f.props['name:de'] || f.props.name;
        if (!nm || !f.geom || !f.geom[0]) continue;
        const kind = kindOf(f.props);
        if (!kind) continue;
        const ll = toLL(x, y, lay.extent, f.geom[0][0], f.geom[0][1]);
        if (ll.lat < BBOX.s || ll.lat > BBOX.n || ll.lon < BBOX.w || ll.lon > BBOX.e) continue;
        pts.push({ name: nm, kind, ...ll, rank: f.props.rank || 99 });
        if (kind === 'Stadtteil' || kind === 'Viertel') districts.push({ name: nm, ...ll });
      }
    };
    pointLayer(L.place, p => KIND_PLACE[p.class]);
    pointLayer(L.aerodrome_label, () => 'Flughafen');
    pointLayer(L.water_name, () => 'Gewässer');
    pointLayer(L.park, () => 'Park');
    pointLayer(L.poi, p => (p.class === 'railway' ? 'Bahnhof' : ['attraction', 'museum', 'theatre', 'stadium', 'castle', 'monument', 'harbor', 'ferry_terminal', 'music', 'zoo', 'town_hall', 'art_gallery'].includes(p.class) ? 'Sehenswürdigkeit' : p.class === 'shop' && p.subclass === 'mall' ? 'Einkaufszentrum' : null));
  }
  const nearestDistrict = (lat, lon) => {
    let best = null, bd = 1e9;
    for (const d of districts) { const dd = (d.lat - lat) ** 2 + ((d.lon - lon) * 0.6) ** 2; if (dd < bd) { bd = dd; best = d; } }
    return best ? best.name : '';
  };
  const out = [], seen = new Set();
  // Straßen: gleichnamige Abschnitte zu Gruppen (≤ 1,5 km Abstand) zusammenfassen, je Gruppe der Mittelpunkt des längsten Abschnitts
  for (const r of roads.values()) {
    const groups = [];
    for (const s of r.segs.sort((a, b) => b.len - a.len)) {
      const g = groups.find(g => Math.hypot((g.lat - s.lat) * 111, (g.lon - s.lon) * 66) < 1.5);
      if (g) g.len += s.len; else groups.push({ ...s });
    }
    for (const g of groups) {
      if (g.lat < BBOX.s || g.lat > BBOX.n || g.lon < BBOX.w || g.lon > BBOX.e) continue;
      const nm = r.ref && r.name !== r.ref ? `${r.name} (${r.ref})` : r.name;
      out.push([nm, r.kind + ' · ' + nearestDistrict(g.lat, g.lon), +g.lat.toFixed(5), +g.lon.toFixed(5)]);
    }
  }
  for (const p of pts.sort((a, b) => a.rank - b.rank)) {
    const k = p.name + '|' + p.kind;
    if (seen.has(k)) continue; seen.add(k);
    out.push([p.name, p.kind, +p.lat.toFixed(5), +p.lon.toFixed(5)]);
  }
  fs.writeFileSync(path.join(OUT, 'orte.json'), JSON.stringify(out));
  console.log(`Ortsliste: ${out.length} Einträge`);
  return { list: out, roads };
}

function resolvePresets(roads) {
  return REGION.presets.map(p => {
    const q = { ...p };
    if (p.find) {
      // längster Abschnitt mit diesem Namen bzw. dieser Nummer (bei „near“: der nächstgelegene)
      let best = null, bd = Infinity;
      for (const r of roads.values()) {
        if (r.name !== p.find && r.ref !== p.find) continue;
        for (const s of r.segs) {
          const d = p.near ? Math.hypot(s.lat - p.near[0], (s.lon - p.near[1]) * 0.6) : -s.len;
          if (d < bd) { bd = d; best = s; }
        }
      }
      if (!best) throw new Error('Startpunkt nicht gefunden: ' + p.find);
      q.lat = +best.lat.toFixed(5); q.lon = +best.lon.toFixed(5);
      delete q.find; delete q.near;
    }
    if (!(q.lat >= BBOX.s && q.lat <= BBOX.n && q.lon >= BBOX.w && q.lon <= BBOX.e)) throw new Error('Startpunkt außerhalb: ' + q.id);
    return q;
  });
}

// ---------------------------------------------------------------- Übersichtskarte (Playwright + MapLibre + OpenFreeMap-Stil)
async function renderMap() {
  const { createRequire } = await import('node:module');
  const { chromium } = await import('playwright').catch(() => createRequire(import.meta.url)('playwright'));
  const SIZE = 4096;   // 4×4 z12-Blöcke = 2^(13-1)·… → bei Zoom 13 genau 4096 px
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE }, deviceScaleFactor: 1 });
  const ml = fs.readFileSync('node_modules/maplibre-gl/dist/maplibre-gl.js', 'utf8');
  const css = fs.readFileSync('node_modules/maplibre-gl/dist/maplibre-gl.css', 'utf8');
  // Eigene (gedachte) Herkunft, damit MapLibres Blob-Worker laufen; Stil und Kacheln kommen von OpenFreeMap
  const doc = `<!DOCTYPE html><html><head><style>${css} html,body,#m{margin:0;width:${SIZE}px;height:${SIZE}px}</style><script>${ml.replace(/<\/script/gi, '<\\/script')}</script></head><body><div id="m"></div></body></html>`;
  await page.route('https://karte.weltfahrt.invalid/**', (r) => r.fulfill({ body: doc, contentType: 'text/html; charset=utf-8' }));
  await page.goto('https://karte.weltfahrt.invalid/');
  const c = [(BBOX.w + BBOX.e) / 2, latOf((B.y0 + B.y1 + 1) / 2, 12)];
  const data = await page.evaluate(async ({ c, SIZE }) => {
    const map = new maplibregl.Map({ container: 'm', style: 'https://tiles.openfreemap.org/styles/liberty', center: c, zoom: 13, interactive: false, attributionControl: false, fadeDuration: 0, pixelRatio: 1, maxCanvasSize: [SIZE, SIZE], canvasContextAttributes: { preserveDrawingBuffer: true }, preserveDrawingBuffer: true });
    map.on('styledata', () => {
      // deutsche Namen bevorzugen
      for (const l of map.getStyle().layers) {
        const tf = l.layout && l.layout['text-field'];
        if (tf && /name/.test(JSON.stringify(tf)) && !/ref/.test(JSON.stringify(tf))) map.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:de'], ['get', 'name']]);
      }
    });
    await new Promise((res, rej) => { map.once('idle', res); setTimeout(() => rej(new Error('Zeitüberschreitung')), 240000); });
    return map.getCanvas().toDataURL('image/webp', 0.82);
  }, { c, SIZE });
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'karte.webp'), Buffer.from(data.split(',')[1], 'base64'));
  console.log(`Übersichtskarte: ${(fs.statSync(path.join(OUT, 'karte.webp')).size / 1048576).toFixed(1)} MB`);
}

// ---------------------------------------------------------------- Datenpaket für die Einzeldatei
const varintAt = (b, p) => { let v = 0, s = 0, c; do { c = b[p.i++]; v += (c & 0x7f) * 2 ** s; s += 7; } while (c & 0x80); return v; };
const skipField = (b, p, w) => { if (w === 0) varintAt(b, p); else if (w === 1) p.i += 8; else if (w === 5) p.i += 4; else throw new Error('Unbekannter Wire-Typ ' + w); };

const putVarint = (n) => { const b = []; while (n > 127) { b.push((n & 127) | 128); n = Math.floor(n / 128); } b.push(n); return Buffer.from(b); };

// poi-Ebene auf die im Spiel benutzten Punkte kürzen (Haltestellen, Läden, Tankstellen, Parkplätze …): einzelne Objekte fallen weg, Schlüssel-/Wertetabellen bleiben.
// Entspricht FILTERS.poi aus src/worker/tiles.js (wird beim Packen per Probe gegen die volle Kachel geprüft).
function filterPoiLayer(raw) {
  const p = { i: 0 }, fields = [], keys = [], values = [];
  while (p.i < raw.length) {
    const start = p.i, tag = varintAt(raw, p), f = tag >> 3, w = tag & 7;
    if (w === 2) {
      const len = varintAt(raw, p), s = p.i; p.i += len;
      fields.push({ f, start, s, e: p.i });
      if (f === 3) keys.push(raw.toString('utf8', s, p.i));
      else if (f === 4) {   // Value: string_value = Feld 1
        const q = { i: s }; let val = null;
        while (q.i < p.i) { const t = varintAt(raw, q), ff = t >> 3, ww = t & 7; if (ww === 2) { const l = varintAt(raw, q); if (ff === 1) val = raw.toString('utf8', q.i, q.i + l); q.i += l; } else skipField(raw, q, ww); }
        values.push(val);
      }
    } else { skipField(raw, p, w); fields.push({ f, start, s: start, e: p.i }); }
  }
  const classKey = keys.indexOf('class'), out = [];
  for (const fl of fields) {
    if (fl.f !== 2) { out.push(raw.subarray(fl.start, fl.e)); continue; }
    const q = { i: fl.s }; let keep = false;
    while (q.i < fl.e) {
      const t = varintAt(raw, q), ff = t >> 3, ww = t & 7;
      if (ff === 2 && ww === 2) {
        const l = varintAt(raw, q), e2 = q.i + l;
        while (q.i < e2) { const k = varintAt(raw, q), v = varintAt(raw, q); if (k === classKey && FILTERS.poi({ class: values[v] })) keep = true; }
      } else if (ww === 2) { const l = varintAt(raw, q); q.i += l; } else skipField(raw, q, ww);
    }
    if (keep) out.push(raw.subarray(fl.start, fl.e));
  }
  return Buffer.concat(out);
}

// Kachel auf die Layer kürzen, die das Spiel liest (Layer = Feld 3 der Kachel, ihr Name = Feld 1 des Layers)
function filterMvt(raw, keep) {
  const p = { i: 0 }, out = [];
  while (p.i < raw.length) {
    const start = p.i, tag = varintAt(raw, p), f = tag >> 3, w = tag & 7;
    if (w !== 2) { skipField(raw, p, w); out.push(raw.subarray(start, p.i)); continue; }
    const len = varintAt(raw, p), s0 = p.i;
    p.i += len;
    if (f !== 3) { out.push(raw.subarray(start, p.i)); continue; }
    const q = { i: s0 }; let name = '';
    while (q.i < p.i) {
      const t = varintAt(raw, q), ff = t >> 3, ww = t & 7;
      if (ww === 2) { const l = varintAt(raw, q); if (ff === 1) { name = raw.toString('utf8', q.i, q.i + l); break; } q.i += l; } else skipField(raw, q, ww);
    }
    if (!keep.has(name)) continue;
    if (name === 'poi') { const c = filterPoiLayer(raw.subarray(s0, p.i)); out.push(Buffer.from([26]), putVarint(c.length), c); }
    else out.push(raw.subarray(start, p.i));
  }
  return Buffer.concat(out);
}

// Minimaler PNG-Leser (8 Bit, RGB/RGBA, nicht verschachtelt – so liefert AWS die Terrarium-Kacheln)
function decodePng(buf) {
  let p = 8, w, h, ct; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8 || d[12] !== 0 || (ct !== 2 && ct !== 6)) throw new Error('PNG-Format nicht unterstützt'); }
    else if (type === 'IDAT') idat.push(d); else if (type === 'IEND') break;
    p += 12 + len;
  }
  const bpp = ct === 2 ? 3 : 4, stride = w * bpp, raw = zlib.inflateSync(Buffer.concat(idat)), out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), dst = out.subarray(y * stride, (y + 1) * stride), prev = y ? out.subarray((y - 1) * stride, y * stride) : null;
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? dst[i - bpp] : 0, b = prev ? prev[i] : 0, c = prev && i >= bpp ? prev[i - bpp] : 0;
      let v = src[i];
      if (ft === 1) v += a; else if (ft === 2) v += b; else if (ft === 3) v += (a + b) >> 1;
      else if (ft === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      dst[i] = v & 255;
    }
  }
  return { w, h, bpp, data: out };
}

// Terrarium-PNG → kompaktes Höhenformat (siehe DEM_PACK in src/offline.js); Meeresboden wie im Spiel bei −3 m gekappt
function packDem(png) {
  const { w, h, bpp, data } = decodePng(png);
  if (w !== 256 || h !== 256) throw new Error('Höhenkachel hat nicht 256×256 Pixel');
  const q = new Int32Array(w * h), d = new Int16Array(w * h);
  for (let i = 0; i < q.length; i++) {
    const m = Math.max(-3, data[i * bpp] * 256 + data[i * bpp + 1] + data[i * bpp + 2] / 256 - 32768);
    q[i] = Math.round((m + DEM_PACK.offset) * DEM_PACK.scale);
  }
  for (let i = 0; i < q.length; i++) d[i] = i >= w ? q[i] - q[i - w] : (i ? q[i] - q[i - 1] : q[i]);
  return zlib.gzipSync(Buffer.from(d.buffer), { level: 9 });
}

function buildPack(osm) {
  const items = [], gz = (b) => zlib.gzipSync(b, { level: 9 }), rd = (p) => fs.readFileSync(path.join(OUT, p));
  items.push(['orte.json', gz(rd('orte.json'))]);
  if (exists('karte.webp')) items.push(['karte.webp', rd('karte.webp')]);
  if (osm) {
    for (const g of osm.groups) items.push([`o/n_${g}.json`, gz(rd(`o/n_${g}.json`))]);
    if (osm.wind) items.push(['o/w.json', gz(rd('o/w.json'))]);
  }
  let rawBytes = 0, keptBytes = 0;
  for (let x = T.x0; x <= T.x1; x++) for (let y = T.y0; y <= T.y1; y++) {
    const raw = readTile(x, y), kept = filterMvt(raw, WANTED);
    // Probe: mit gekürzter Kachel entsteht beim Dekodieren (nur benötigte Layer) exakt dasselbe wie mit der vollen
    if (JSON.stringify(decodeTile(raw, WANTED, FILTERS)) !== JSON.stringify(decodeTile(kept, WANTED, FILTERS))) throw new Error(`Kachel ${x}/${y}: Kürzen verändert den Inhalt`);
    rawBytes += raw.length; keptBytes += kept.length;
    items.push([`t/${x}_${y}`, gz(kept)]);
  }
  for (let x = D.x0; x <= D.x1; x++) for (let y = D.y0; y <= D.y1; y++) if (exists(`d/${x}_${y}.png`)) items.push([`d/${x}_${y}`, packDem(rd(`d/${x}_${y}.png`))]);
  const index = {};
  let off = 0;
  for (const [p, b] of items) { index[p] = [off, b.length]; off += b.length; }
  console.log(`Paket: ${items.length} Teile, ${(off / 1048576).toFixed(1)} MB (Kacheln auf ${(keptBytes / rawBytes * 100).toFixed(0)} % gekürzt, geprüft)`);
  return { index, data: Buffer.concat(items.map(i => i[1])) };
}

// ---------------------------------------------------------------- Seite
function buildHtml(manifest, { pack = null, out = path.join(OUT, 'index.html') } = {}) {
  const html = fs.readFileSync('index.html', 'utf8');
  const css = fs.readFileSync('style.css', 'utf8');
  const js = fs.readFileSync('dist/game.js', 'utf8').replace(/<\/script/gi, '<\\/script');
  const search = 'Fahrsimulator mit echten Hypercars (Bugatti, Koenigsegg, Rimac und mehr) im nachgebauten Hamburg aus OpenStreetMap-Daten. '
    + 'Man fährt mit Tastatur oder Gamepad durch Hafen, Elbtunnel, Innenstadt und über die Köhlbrandbrücke, mit Verkehr, Bussen, S- und U-Bahn, Fußgängern, Flüssen, Tageszeit und Wetter. '
    + 'Es gibt freies Fahren, einen realistischen Modus mit Tank, Geld, Blitzern und Polizei sowie online Rennen und Verstecken (Hide and Seek). Eine 3D-Stadt, ähnlich einem Open-World-Rennspiel.';
  let page = html;
  // Einzeldatei: keine Verbindung nach außen, auch nicht für die Schrift (wie weltfahrt.html)
  if (pack) page = page.replace(/<link rel="preconnect"[^>]*>\s*/g, '').replace(/<link href="https:\/\/fonts[^>]*>\s*/g, '');
  const packTag = pack ? `<script type="application/octet-stream" id="weltfahrt-pack">${pack.toString('base64')}</script>\n  ` : '';
  page = page
    .replace(/<title>[^<]*<\/title>/, () => `<title>${TITLE}</title>\n  <meta name="claude:search" content="${search}">`)
    .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}\n</style>`)
    .replace('<script src="dist/game.js"></script>', () => `${packTag}<script>window.WELTFAHRT_OFFLINE = ${JSON.stringify(manifest).replace(/</g, '\\u003c')};</script>\n  <script>\n${js}\n</script>`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, page);
  console.log(`${path.relative('.', out)}: ${(page.length / 1048576).toFixed(2)} MB`);
}

// ---------------------------------------------------------------- Ablauf
mk('.');
const version = await downloadTiles();
let osm = null;
if (process.argv.includes('--no-osm')) console.log('OSM-Zusatzdaten übersprungen (--no-osm)');
else try { osm = await downloadOsm(); } catch (e) { console.warn('OSM-Zusatzdaten nicht verfügbar (' + e.message + ') – Fassung ohne Einzelbäume und Windräder'); }
const { roads } = buildPlaces();
const presets = resolvePresets(roads);
if (process.argv.includes('--map')) await renderMap();
const date = version ? `${version.slice(6, 8)}.${version.slice(4, 6)}.${version.slice(0, 4)}` : '';
const manifest = {
  name: REGION.name, size: REGION.size,
  note: `Offline-Fassung: Kartenausschnitt ${REGION.name}${date ? ` (OSM-Stand ${date})` : ''}`,
  bbox: BBOX,
  tiles: { url: 't/{x}_{y}.json', ...T },
  dem: { url: 'd/{x}_{y}.png', ...D },
  osm,
  places: 'orte.json',
  map: exists('karte.webp') ? { url: 'karte.webp', bbox: [BBOX.w, BBOX.s, BBOX.e, BBOX.n] } : null,
  presets,
};
buildHtml(manifest);
if (process.argv.includes('--single')) {
  const pack = buildPack(osm);
  buildHtml({ ...manifest, tiles: { ...T }, dem: { ...D }, pack: { index: pack.index } }, { pack: pack.data, out: arg('--single-out', 'build/weltfahrt-hamburg.html') });
}
let files = 0, bytes = 0;
const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else { files++; bytes += fs.statSync(p).size; } } };
walk(OUT);
console.log(`Fertig: ${OUT} – ${files} Dateien, ${(bytes / 1048576).toFixed(1)} MB`);
