// Laden + Dekodieren der Vektorkacheln im Worker (mit Cache)
import { patience } from './tolerant.js';
import { joinLines, joinRoads } from '../shared/joinlines.js';
import { decodeTile, classifyRings } from './mvt.js';
import { roadProfile } from '../shared/roadclasses.js';
import { TILE_Z, TILE_M, mercToLonLat } from '../shared/geo.js';
import { railSystem } from '../transit/cities.js';
import { unwrapTile, packBlob, hasPack } from '../offline.js';
import { dikeName } from './dikes.js';
import { getPrefetch } from '../shared/prefetch.js';

let TILE_URL = null, BOUNDS = null;
// bounds: nur diese Kacheln existieren (Offline-Ausschnitt), alles außerhalb gilt als leer
export function setTileUrl(u, bounds) { TILE_URL = u; BOUNDS = bounds || null; }
export const tileSource = () => ({ url: TILE_URL, bounds: BOUNDS });

export const WANTED = new Set(['transportation', 'transportation_name', 'building', 'water', 'waterway', 'landcover', 'landuse', 'park', 'aeroway', 'place', 'poi']);
// poi: Haltestellen und alles, was Häuser oder Plätze erkennbar macht (Läden, Tankstellen, Parkplätze, Supermärkte, Kirchen …);
// der Rest der Ebene ist riesig und wird nie gebraucht. tools/artifact.mjs benutzt denselben Filter.
export const SHOP_POI = new Set(['shop', 'grocery', 'restaurant', 'fast_food', 'cafe', 'bar', 'beer', 'bakery', 'ice_cream', 'pharmacy', 'bank', 'clothing_store', 'alcohol_shop', 'laundry', 'post', 'hairdresser', 'music', 'lodging', 'cinema', 'theatre', 'library', 'art_gallery']);
export const PLACE_POI = new Set(['bus', 'railway', 'parking', 'fuel', 'place_of_worship', 'car', 'campsite', 'entrance', 'fire_station', 'police', 'town_hall', 'school', 'hospital', 'castle']);
export const FILTERS = { poi: (p) => PLACE_POI.has(p.class) || SHOP_POI.has(p.class) };
// Schienenarten, die als Gleisnetz gebaut und befahren werden (class: rail | transit)
const RAIL_KINDS = new Set(['rail', 'light_rail', 'subway', 'tram']);
// 0 Fernbahn/Regionalbahn · 1 S-Bahn/Stadtbahn · 2 U-Bahn · 3 Straßenbahn
export const railKind = (p) => p.subclass === 'subway' ? 2 : p.subclass === 'tram' ? 3 : p.subclass === 'light_rail' ? 1 : 0;
// „Tunnel“ über dem Boden (layer 1 und mehr): Rampen und Fahrgassen im Parkhaus, Busbahnhof im Obergeschoss. Sie liegen auf Decken, nicht unter der Erde
const isCovered = (p) => p.brunnel === 'tunnel' && p.layer > 0 && /^(service|minor|tertiary|busway)/.test(p.class);
// Durchfahrt durch ein Haus (Stadttor, Hofeinfahrt): in der Karte ein kurzer „Tunnel“ ohne Ebene. Sie liegt auf Straßenhöhe (passages.js)
const isPassage = (f) => {
  if (f.props.brunnel !== 'tunnel' || f.props.layer) return false; const k = 2446 / 4096 * 0.62;   // Meter je Einheit (mittlere Breiten)
  return f.geom.every(p => { let l = 0; for (let i = 0; i + 3 < p.length; i += 2) l += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); return l * k < 110; });
};
const railProfile = (p, lrt) => { const k = railKind(p); return { lrt: k === 1 && lrt, cls: 'rail', kind: k, rank: p.service ? 5 : 8 - k, width: [4.2, 4, 3.6, 2.9][k], ramp: false, oneway: 0 }; };
// Breite der Fußwegbrücken je Art; steps: Treppe
export const STEG_W = { footway: 2.4, path: 2.2, cycleway: 2.8, pedestrian: 4.4, bridleway: 2.6, living_street: 3.4, steps: 2.4 };
const cache = new Map();
const MAX = 90;
// Nur Verkehrsnetz, Gewässer und Ortsnamen: reicht für die Höhen von Brücken und Rampen, die aus Nachbarkacheln herüberreichen, für den
// Wasserspiegel und für Ortstafeln
const NET_ONLY = new Set(['transportation', 'transportation_name', 'water', 'waterway', 'place']), NET_FILTERS = { transportation_name: (p) => dikeName(p.name) };   // von den Straßennamen nur die, die einen Deich verraten
const netCache = new Map();
const NET_MAX = 70;

async function fetchTile(x, y) {
  if (BOUNDS && (x < BOUNDS.x0 || x > BOUNDS.x1 || y < BOUNDS.y0 || y > BOUNDS.y1)) return null;
  if (hasPack()) {   // Einzeldatei: Kachel aus dem eingebetteten Paket
    const pk = packBlob(`t/${x}_${y}`);
    return pk ? unwrapTile(await pk.arrayBuffer()) : null;
  }
  const pre = getPrefetch(`t/${x}_${y}`);
  if (pre !== undefined) return pre ? unwrapTile(await pre.arrayBuffer()) : null;
  const url = TILE_URL.replace('{z}', TILE_Z).replace('{x}', x).replace('{y}', y);
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { mode: 'cors', signal: patience() });
      if (res.status === 404 || res.status === 204) return null;
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await unwrapTile(await res.arrayBuffer());
    } catch (e) {
      lastErr = e;
      await new Promise(r => setTimeout(r, 500 * (attempt + 1)));
    }
  }
  throw lastErr;
}

const lightRail = (x, y) => { const g = mercToLonLat((x + 0.5) * TILE_M, (y + 0.5) * TILE_M); return !railSystem(g.lat, g.lon).ownS; };
function prepare(buf, wanted = WANTED, lrt = false) {
  const layers = buf ? decodeTile(buf, wanted, wanted === NET_ONLY ? NET_FILTERS : FILTERS) : {};
  let extent = 4096;
  for (const k in layers) { extent = layers[k].extent; break; }
  // Straßen vorbereiten
  const roads = [];
  const rails = [];       // alle oberirdischen Gleise (Bodentextur, Brücken-Lichtraum)
  const railNet = [];     // Gleisnetz für Fahrzeuge und 3D-Gleise (auch Tunnel)
  const platforms = [];   // Bahnsteige (Flächen und Linien)
  const plazas = [];      // Plätze und Fußgängerflächen
  const stege = [];       // Fußwegbrücken (Höhen: brunnel.js, Bau: shore.js)
  const tr = layers.transportation;
  if (tr) {
    for (const f of tr.features) {
      if (!f.geom) continue;
      const p = f.props;
      if (p.class === 'path' && p.subclass === 'platform') {
        if (p.brunnel !== 'tunnel') platforms.push({ parts: f.geom, type: f.type, props: p });
        if (f.type === 3) continue;
      }
      if (p.class === 'path' && f.type === 3 && (p.subclass === 'pedestrian' || p.subclass === 'footway') && !p.brunnel && !p.indoor) { for (const q of classifyRings(f.geom)) plazas.push(q); continue; }
      if (f.type !== 2) continue;
      if (p.class === 'rail' || p.class === 'transit') {
        const net = RAIL_KINDS.has(p.subclass) && p.service !== 'yard';
        const pass = net && (p.subclass === 'tram' || p.subclass === 'light_rail') && isPassage(f), rl = { parts: f.geom, props: p, net, prof: net ? railProfile(p, lrt) : null, brunnel: !pass && (p.brunnel === 'bridge' || p.brunnel === 'tunnel') ? p.brunnel : '' };
        if (pass) rl.prof.passage = true;
        if (net) railNet.push(rl);
        if (rl.brunnel === 'tunnel') continue;
        rails.push(rl);
        continue;
      }
      const prof = roadProfile(p);
      if (!prof) {
        roads.push({ parts: f.geom, props: p, prof: null, brunnel: p.brunnel || '' });
        if (p.class === 'path' && p.brunnel === 'bridge' && STEG_W[p.subclass] && !p.indoor) stege.push({ parts: f.geom, props: p, prof: { cls: 'steg', kind: 0, rank: 0, ramp: false, width: STEG_W[p.subclass], stufen: p.subclass === 'steps' }, brunnel: 'bridge' });
        continue;
      }
      const pass = isPassage(f); if (pass) prof.passage = true;
      roads.push({ parts: f.geom, props: p, prof, brunnel: isCovered(p) ? 'bridge' : !pass && (p.brunnel === 'bridge' || p.brunnel === 'tunnel') ? p.brunnel : '' });
    }
  }
  // Beim Glätten verlorene Knoten der Straßen und Weichen wiederherstellen
  const code = (r) => r.brunnel + '|' + (r.props.layer || 0);
  joinRoads(roads.filter(r => r.prof));
  joinLines(railNet.map(r => ({ parts: r.parts, code: code(r) + (r.props.subclass === 'tram' ? 'T' : r.props.subclass === 'subway' ? 'U' : 'B') })));
  // Haltestellen (Bus, Bahnhof, Haltepunkt, Straßenbahn, U-Bahn) als Punkte in Kacheleinheiten
  const stops = [], pois = [];
  if (layers.poi) {
    for (const f of layers.poi.features) {
      if (f.type !== 1 || !f.geom || !f.geom[0]) continue;
      const p = f.props;
      const q = { u: f.geom[0][0], v: f.geom[0][1], cls: p.class, sub: p.subclass || '', name: p['name:de'] || p.name_de || p.name || '', rank: p.rank || 99 };
      if (q.cls === 'bus' || q.cls === 'railway') stops.push(q);
      if (q.cls !== 'bus' || q.sub === 'bus_station') pois.push(q);
    }
    layers.poi.features = [];   // nicht doppelt halten
  }
  return { extent, layers, roads, rails, railNet, stege, platforms, plazas, stops, pois };
}

export function getTileData(x, y) {
  const n = Math.pow(2, TILE_Z);
  x = ((x % n) + n) % n;
  const k = x + '/' + y;
  let e = cache.get(k);
  if (e) { cache.delete(k); cache.set(k, e); return e; }
  e = fetchTile(x, y).then(b => prepare(b, WANTED, lightRail(x, y)));
  e.catch(() => cache.delete(k));
  cache.set(k, e);
  while (cache.size > MAX) { const first = cache.keys().next().value; cache.delete(first); }
  return e;
}

// Verkehrsnetz einer (Nachbar-)Kachel: die vollständige Kachel, falls schon geladen, sonst nur Straßen, Gleise und Wasser.
// Reihenfolge der Straßen ist in beiden Fällen gleich (die Brückenketten merken sich Teilstücke über ihre Nummer).
// Nur die Rollwege einer Kachel, am Kachelrand abgeschnitten: Linienzüge aus Punkten in Kachelanteilen (0 … 1)
export async function rollLinien(x, y) {
  const buf = await fetchTile(x, y), L = buf && decodeTile(buf, new Set(['aeroway'])).aeroway, out = []; if (!L) return out; const E = L.extent;
  for (const f of L.features) if (f.type === 2 && f.geom && f.props.class === 'taxiway') for (const g of f.geom) {
    let lauf = []; const zu = () => { if (lauf.length > 1) out.push(lauf); lauf = []; };
    for (let i = 0; i + 3 < g.length; i += 2) {
      const ax = g[i] / E, ay = g[i + 1] / E, dx = g[i + 2] / E - ax, dy = g[i + 3] / E - ay; if (Math.abs(dx) + Math.abs(dy) < 1e-7) continue; let t0 = 0, t1 = 1;
      for (const [o, d] of [[ax, dx], [ay, dy]]) { if (Math.abs(d) < 1e-9) { if (o < 0 || o > 1) t1 = -1; continue; } const u = -o / d, v = (1 - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
      if (t1 <= t0) { zu(); continue; } if (t0 > 0) zu(); if (!lauf.length) lauf.push([ax + dx * t0, ay + dy * t0]); lauf.push([ax + dx * t1, ay + dy * t1]); if (t1 < 1) zu();
    }
    zu();
  }
  return out;
}

export function getNetTile(x, y) {
  const n = Math.pow(2, TILE_Z);
  x = ((x % n) + n) % n;
  const k = x + '/' + y;
  if (cache.has(k)) return getTileData(x, y);
  let e = netCache.get(k);
  if (e) { netCache.delete(k); netCache.set(k, e); return e; }
  e = fetchTile(x, y).then(b => prepare(b, NET_ONLY, lightRail(x, y)));
  e.catch(() => netCache.delete(k));
  netCache.set(k, e);
  while (netCache.size > NET_MAX) netCache.delete(netCache.keys().next().value);
  return e;
}
