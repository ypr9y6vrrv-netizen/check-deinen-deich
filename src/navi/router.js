// Navi im Worker: passende Kacheln (nah an Start und Ziel fein, dazwischen grob) laden, Graph bauen, Route suchen
import { decodeTile } from '../worker/mvt.js';
import { unwrapTile, packBlob, hasPack } from '../offline.js';
import { tileSource } from '../worker/tiles.js';
import { isLeftHandTraffic, mercToLonLat } from '../shared/geo.js';
import { NAV_LAYERS, buildFragment, tileSize, latOfMercY } from './graph.js';
import { buildGraph, snap, findRoute } from './astar.js';
import { buildResult } from './guidance.js';

const cache = new Map();   // "z/x/y" → Promise<Fragment>
const MAX_CACHE = 320;
export const MAX_DIST = 1000e3;   // m Luftlinie

async function fetchVT(z, x, y) {
  const { url, bounds } = tileSource();
  if (hasPack() || bounds) {   // Offline-Ausschnitt: nur z14 im Rahmen
    if (z !== 14 || (bounds && (x < bounds.x0 || x > bounds.x1 || y < bounds.y0 || y > bounds.y1))) return null;
    if (hasPack()) { const pk = packBlob(`t/${x}_${y}`); return pk ? unwrapTile(await pk.arrayBuffer()) : null; }
  }
  const u = url.replace('{z}', z).replace('{x}', x).replace('{y}', y);
  let err;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(u, { mode: 'cors' });
      if (res.status === 404 || res.status === 204) return null;
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await unwrapTile(await res.arrayBuffer());
    } catch (e) { err = e; await new Promise(r => setTimeout(r, 400 * (attempt + 1))); }
  }
  throw err;
}

function getFragment(z, x, y) {
  const n = Math.pow(2, z);
  x = ((x % n) + n) % n;
  const k = z + '/' + x + '/' + y;
  let p = cache.get(k);
  if (p) { cache.delete(k); cache.set(k, p); return p; }
  p = fetchVT(z, x, y).then(buf => buildFragment(buf ? decodeTile(buf, NAV_LAYERS) : null, z, x, y));
  p.catch(() => cache.delete(k));
  cache.set(k, p);
  while (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
  return p;
}

const rectDist = (x0, y0, S, p) => Math.hypot(Math.max(x0 - p.x, 0, p.x - (x0 + S)), Math.max(y0 - p.y, 0, p.y - (y0 + S)));

// Kachelauswahl: Ellipse um Start und Ziel (Umweg-Spielraum, Breite begrenzt), Zoomstufe nach Abstand zum
// nächsten Endpunkt. Gröbste Stufe ist z9: darunter fehlen in OpenMapTiles Rampen und teils ganze Autobahnstücke.
export function cover(s, t, o = {}) {
  const k = Math.cos(latOfMercY((s.y + t.y) / 2));
  const D = Math.hypot(t.x - s.x, t.y - s.y);
  const halfW = (o.halfWidth || 60000) / k;   // größte halbe Breite der Ellipse (Mercator-m)
  let L = D * (o.corridor || 1.3) + Math.min(o.slack || 3500, 1500 + D * k * 0.25) / k;   // max. |p−s| + |p−t|
  L = Math.min(L, 2 * Math.hypot(D / 2, halfW));
  const f = o.scale || 1;
  const want = o.offline ? () => 14 : (d) => (d < 1500 * f ? 14 : d < 3500 * f ? 13 : d < 8000 * f ? 12 : d < 22000 * f ? 10 : 9);
  const out = [];
  const z0 = o.offline ? 14 : 9;
  const S0 = tileSize(z0);
  const cx = (s.x + t.x) / 2, cy = (s.y + t.y) / 2;
  const rec = (z, x, y) => {
    const S = tileSize(z), x0 = x * S, y0 = y * S;
    const ds = rectDist(x0, y0, S, s), dt = rectDist(x0, y0, S, t);
    if (ds + dt > L) return;
    if (z < want(Math.min(ds, dt) * k)) { for (let q = 0; q < 4; q++) rec(z + 1, x * 2 + (q & 1), y * 2 + (q >> 1)); }
    else out.push({ z, x, y });
  };
  for (let y = Math.floor((cy - L / 2) / S0); y <= Math.floor((cy + L / 2) / S0); y++)
    for (let x = Math.floor((cx - L / 2) / S0); x <= Math.floor((cx + L / 2) / S0); x++) rec(z0, x, y);
  return out;
}

async function loadAll(tiles, progress, cancelled) {
  const frags = new Array(tiles.length);
  let next = 0, done = 0;
  const worker = async () => {
    while (next < tiles.length) {
      if (cancelled()) return;
      const i = next++, T = tiles[i];
      try { frags[i] = await getFragment(T.z, T.x, T.y); }
      catch (e) { frags[i] = null; }
      done++;
      if (done % 4 === 0 || done === tiles.length) progress({ stage: 'tiles', done, total: tiles.length });
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  return frags.filter(Boolean);
}

// Anfrage: { from:{x,y} (Mercator), heading, speed, to:{x,y}, offline, avoidMotorways, avoidToll }
// Ohne Autobahn keine Route (z. B. Insel, Ausnahmegebiet): dann mit Autobahn, und das Ergebnis trägt noAvoid
export async function computeRoute(m, progress = () => {}, cancelled = () => false) {
  try { return await planRoute(m, progress, cancelled); }
  catch (e) {
    if (!m.avoidMotorways || cancelled()) throw e;
    const r = await planRoute({ ...m, avoidMotorways: false }, progress, cancelled);
    if (r) r.noAvoid = true;
    return r;
  }
}

async function planRoute(m, progress, cancelled) {
  const s = m.from, t = m.to;
  const k = Math.cos(latOfMercY(s.y));
  const D = Math.hypot(t.x - s.x, t.y - s.y) * k;
  if (D > MAX_DIST) throw new Error('Ziel zu weit entfernt (über ' + Math.round(MAX_DIST / 1000) + ' km Luftlinie)');
  const ll = mercToLonLat(s.x, s.y);
  const lht = isLeftHandTraffic(ll.lon, ll.lat);
  const t0 = Date.now();
  // Ohne Autobahn sind die Umwege oft lang: dann gleich der breite Korridor (sonst findet die Suche zweimal andere Wege)
  const narrow = { corridor: 1.3, slack: 3500, halfWidth: 60000 }, wide = { corridor: 1.8, slack: 9000, scale: 1.3, halfWidth: 150000 };
  const tries = m.offline ? [{ corridor: 1.4, slack: 3000 }, { corridor: 2.2, slack: 8000 }]
    : m.avoidMotorways ? [wide, narrow] : [narrow, wide];
  let lastErr = 'Keine Route gefunden';
  for (const tr of tries) {
    let tiles = cover(s, t, { ...tr, offline: m.offline });
    // Begrenzung der Datenmenge: feine Zonen schrumpfen, bis die Kachelzahl passt
    for (let f = tr.scale || 1; tiles.length > (m.offline ? 400 : 220) && f > 0.2; ) { f *= 0.75; tiles = cover(s, t, { ...tr, scale: f, offline: m.offline }); }
    progress({ stage: 'tiles', done: 0, total: tiles.length });
    const frags = await loadAll(tiles, progress, cancelled);
    if (cancelled()) return null;
    progress({ stage: 'graph' });
    const G = buildGraph(frags, { lht, avoidMotorways: m.avoidMotorways, avoidToll: m.avoidToll });
    let starts = snap(G, s.x, s.y, 80, { max: 4, spread: 15 });
    if (!starts.length) starts = snap(G, s.x, s.y, 600, { max: 2, spread: 30 });
    if (!starts.length) { lastErr = 'Keine Straße in der Nähe des Startpunkts'; continue; }
    let goals = snap(G, t.x, t.y, 250, { max: 3, spread: 25 });
    if (!goals.length) goals = snap(G, t.x, t.y, 2500, { max: 2, spread: 40 });
    if (!goals.length) { lastErr = 'Keine Straße in der Nähe des Ziels'; continue; }
    progress({ stage: 'search' });
    const R = findRoute(G, starts, goals, { heading: m.heading, speed: m.speed || 0 });
    if (cancelled()) return null;
    if (!R.ok) continue;
    const res = buildResult(G, R, t);
    let coarseFrom = Infinity;
    for (const sg of res.segs) if (sg.z < 14) { coarseFrom = sg.d0; break; }
    res.coarseFrom = coarseFrom;
    res.dest = { x: t.x, y: t.y };
    res.lht = lht;
    res.stats = { tiles: tiles.length, frags: frags.length, nodes: G.N, edges: G.M, pops: R.pops, ms: Date.now() - t0 };
    return res;
  }
  throw new Error(lastErr);
}

// Nachrichten-Schnittstelle (aus worker.js aufgerufen); nur die jüngste Anfrage zählt
let currentId = 0;
export function handleRouteMessage(m, post) {
  const id = m.id;
  currentId = id;
  const cancelled = () => currentId !== id;
  computeRoute(m, (p) => { if (!cancelled()) post({ type: 'naviProgress', id, ...p }); }, cancelled)
    .then((res) => {
      if (!res || cancelled()) return;
      post({ type: 'naviRoute', id, ok: true, result: res }, [res.pts.buffer, res.cum.buffer]);
    })
    .catch((e) => { if (!cancelled()) post({ type: 'naviRoute', id, ok: false, error: String(e && e.message || e) }); });
}
