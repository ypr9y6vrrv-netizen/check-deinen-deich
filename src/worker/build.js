// Baut eine komplette Kachel (Gelände, Bodentextur, Straßen, Bauwerke, Gebäude, Bäume, Graph)
import { TILE_M, mercToLonLat, isLeftHandTraffic, biomeAt, mulberry32, hash32 } from '../shared/geo.js';
import { getTileData } from './tiles.js';
import { ensureDem, demHeight } from './dem.js';
import { buildNetwork } from './net.js';
import { buildRoadMeshes, packEdges } from './roads.js';
import { buildPaths } from './walks.js';
import { markRegion } from './roadlayout.js';
import { buildTerrain, terrainMesh, gridHeight, TUBE_COVER } from './terrain.js';
import { paintGround } from './ground.js';
import { buildVegetation } from './vegetation.js';
import { buildBuildings } from './buildings.js';
import { preparePlots, RoadNear } from './plots.js';
import { driveways, buildYards } from './yards.js';
import { planPlaces, buildPlaces } from './places.js';
import { SHOP_POI } from './tiles.js';
import { prepareTransit, buildTransitMeshes, packTransit } from './transit.js';
import { transferables } from './meshbuf.js';
import { cellIndex } from '../shared/grid.js';

export async function buildTile(req) {
  const { x, y, s, opts } = req;
  const T = await getTileData(x, y);
  const E = T.extent;
  const k = TILE_M / E * s;
  const mx0 = x * TILE_M, my0 = y * TILE_M;
  const center = mercToLonLat(mx0 + TILE_M / 2, my0 + TILE_M / 2);
  const lht = isLeftHandTraffic(center.lon, center.lat);
  const biome = biomeAt(center.lon, center.lat);
  const region = regionOf(center.lon, center.lat, biome);
  const margin = TILE_M * 0.05;
  await ensureDem(mx0 - margin, my0 - margin, mx0 + TILE_M + margin, my0 + TILE_M + margin);
  if (req.cancelled && req.cancelled()) return null;

  const rnd = mulberry32(x * 92821 + y * 31337);
  // Ferne Kachel (opts.far): nur grobes Gelände mit Bodentextur und größere Gebäude – keine Straßenmodelle,
  // Brücken/Tunnel, Laternen, Bäume, Straßengraph. Spart Rechenzeit, Speicher und Zeichenaufrufe.
  const far = !!opts.far;
  // Straßen- und Gleisnetz mit Höhen (rechnet ein Stück in die Nachbarkacheln hinein, damit nichts an der Grenze springt)
  const net = far ? { roads: [], rails: [] } : await buildNetwork(T, x, y, s);
  if (req.cancelled && req.cancelled()) return null;

  // Grundstücke: Gebäude, Bebauungsdichte (Gehwege, Laternen, Verkehr), Landnutzung
  const plots = preparePlots(T, E, k, far ? (opts.farMinArea || 140) : 0);
  const urban = plots.urban; plots.tx = x; plots.ty = y;

  const edges = net.roads;
  // Öffentlicher Nahverkehr: Gleisnetz mit Höhen (das Gelände folgt den Gleisen), danach Meshes
  const withTransit = !far && opts.transit !== false;
  const tprep = withTransit ? prepareTransit(net.rails, edges) : null;
  const terr = buildTerrain(x, y, s, opts.terrainN || 96, edges, tprep ? tprep.segs : null);
  const hAt = (lx, lz) => gridHeight(terr, lx, lz);
  const R = far ? null : buildRoadMeshes(edges, {
    lht, terrainFn: (lx, lz) => demHeight(mx0 + lx / s, my0 + lz / s), rnd, hAt, marks: markRegion(center.lon, center.lat), tile: { tx: x, ty: y, E, k }, plots, R: region, wx0: mx0 * s, wz0: my0 * s,
  });
  let nWalk = 0;
  if (R) {
    nWalk = R.walks.l.length;
    buildPaths(R.pave, T, k, { hAt, wide: R.wide, plots, walks: R.walks, front: R.front, size: E * k, R: region });
    // Laternen nicht unter dem Gelände beginnen lassen
    for (let i = 0; i < R.lamps.length; i += 4) R.lamps[i + 1] = Math.max(R.lamps[i + 1] - 0.05, hAt(R.lamps[i], R.lamps[i + 2]));
  }

  let transit = null;
  if (tprep) {
    const built = buildTransitMeshes(tprep, { hAt, roadEdges: edges, T, tx: x, ty: y, E, k, urban, lht, rnd });
    const packed = packTransit(tprep, built, (re) => edges.indexOf(re));
    transit = { track: built.track.out(true, true), struct: built.struct.out(true, false), rails: packed.rails, stops: packed.stops, bus: packed.bus };
  }

  // Tankstellen, Supermärkte, Kirchen … festlegen, dann alle Häuser bauen
  const plan = far ? null : planPlaces(T, plots), roadsNear = far ? null : new RoadNear(edges);
  const bld = buildBuildings(plots, { hAt, region, far, detail: opts.detail !== false, roads: roadsNear, shops: far ? null : shopIndex(T, plots), marks: plan && plan.marks });

  // Tankstellen, Parkplätze, Busbahnhöfe; Vorgärten: Zufahrten, Hecken, Zäune
  let places3d = null;
  if (R) {
    driveways(plots);
    places3d = buildPlaces({ T, k, size: E * k, edges, plots, plan, near: roadsNear, wide: R.wide, hAt, dem: (lx, lz) => demHeight(mx0 + lx / s, my0 + lz / s), R: region, lht, pave: R.pave, marks: R.marks, lights: R.lights, dt: bld.dt, mb: bld.mb, coll: bld.coll, parked: R.parked, lamps: R.lamps, trees: R.streetTrees, walks: R.walks, paved: R.paved });
    buildYards(bld.dt, R.pave, { plots, borders: R.borders, edges, occ: R.occ, paths: R.walks.l.slice(nWalk), hAt, R: region, size: E * k, detail: opts.detail !== false });
  }

  // Bodentextur
  const texSize = opts.texSize || 1024;
  const groundCanvas = paintGround(T, texSize, E, k, biome, x, y, withTransit, plots, edges);
  const ground = groundCanvas.transferToImageBitmap();

  // Vegetation (Wälder, Einzelbäume, Büsche, Obstwiesen, Straßenbäume) und Graskarte
  let veg = null, grass = null;
  if (opts.trees !== false && !far) {
    // Flache Tunnelabschnitte (Hang tiefer als die Tunneldecke, v. a. an den Portalen): dort nichts pflanzen,
    // sonst ragen Gras und Büsche von oben in die Röhre
    const shallowTunnels = [];
    for (const e of edges) {
      if (e.brunnel !== 'tunnel') continue;
      for (let i = 0; i < e.x.length - 1; i++) {
        if (Math.min(e.hT[i] - e.h[i], e.hT[i + 1] - e.h[i + 1]) < TUBE_COVER + 3) shallowTunnels.push({ ax: e.x[i], az: e.z[i], bx: e.x[i + 1], bz: e.z[i + 1], w: e.prof.width + 5 });
      }
    }
    const v = buildVegetation(T, E, k, {
      tileM: TILE_M * s, biome, lat: center.lat, wx0: mx0 * s, wz0: my0 * s, hAt, rnd,
      maxTrees: opts.maxTrees || 16000, streetTrees: R.streetTrees, shallowTunnels, edges, plots, paved: R.paved,
    });
    veg = v.veg; grass = v.grass;
  }

  // Ortsnamen
  const places = [];
  if (T.layers.place) for (const f of T.layers.place.features) {
    if (f.type !== 1 || !f.geom) continue;
    const p = f.props;
    const name = p['name:de'] || p.name_de || p.name;
    if (!name) continue;
    places.push({ name, cls: p.class, rank: p.rank || 99, x: f.geom[0][0] * k, z: f.geom[0][1] * k });
  }
  // Straßennamen
  const names = [];
  if (T.layers.transportation_name) for (const f of T.layers.transportation_name.features) {
    if (f.type !== 2 || !f.geom) continue;
    const p = f.props;
    const label = [p.ref, p['name:de'] || p.name_de || p.name].filter(Boolean).join(' · ');
    if (!label) continue;
    for (const part of f.geom) {
      const pts = new Float32Array(part.length);
      for (let i = 0; i < part.length; i++) pts[i] = part[i] * k;
      names.push({ label, cls: p.class, ref: p.ref || '', name: p['name:de'] || p.name_de || p.name || '', pts });
    }
  }

  // Befahrbare Plätze und geparkte Fahrzeuge mit Suchraster (Fahrphysik, Zeichnen in der Nähe)
  const lots = places3d && places3d.lots.length ? new Float32Array(places3d.lots) : null, parked = R && R.parked.length ? new Float32Array(R.parked) : null, SZ = E * k;
  const lotIdx = lots && cellIndex(SZ, 10, lots.length / 12, (i, b) => { const o = i * 12; b[0] = Math.min(lots[o], lots[o + 3], lots[o + 6], lots[o + 9]); b[2] = Math.max(lots[o], lots[o + 3], lots[o + 6], lots[o + 9]); b[1] = Math.min(lots[o + 2], lots[o + 5], lots[o + 8], lots[o + 11]); b[3] = Math.max(lots[o + 2], lots[o + 5], lots[o + 8], lots[o + 11]); });
  const parkIdx = parked && cellIndex(SZ, 24, parked.length / 5, (i, b) => { b[0] = b[2] = parked[i * 5]; b[1] = b[3] = parked[i * 5 + 2]; });

  const result = {
    x, y, s, lht, biome, urban, buildingCount: plots.count,
    terrain: terrainMesh(terr, edges), heights: terr.heights, N: terr.N, cs: terr.cs, size: terr.size,
    ground,
    road: R && R.road.out(true, true), marks: R && R.marks.out(true, false), struct: R && R.struct.out(true, false), lights: R && R.lights.out(true, false), pave: R && R.pave.out(true, true),
    lamps: R ? new Float32Array(R.lamps) : null, junctions: R && R.junctions, walks: R && R.walks.pack(R.wide), parked,
    buildings: bld.mb.out(true, true), bldDetail: far ? null : bld.dt.out(true, true),
    coll: far || !bld.coll.off.length ? null : { pts: new Float32Array(bld.coll.pts), off: new Uint32Array(bld.coll.off), h: new Float32Array(bld.coll.h) },
    lots, lotIdx, parkIdx, signs: places3d ? [...bld.signs, ...places3d.signs] : null, land: region.de ? 'de' : region.na ? 'us' : region.uk ? 'uk' : region.jp ? 'jp' : region.eu ? 'eu' : '',
    veg, grass, places: far ? [] : places, names: far ? [] : names,
    edges: far ? null : packEdges(edges),
    transit,
    far,
  };
  return { result, transfer: transferables(result) };
}

// Bauweise der Gegend: brickShare (Klinker), old (Gründerzeit), timber (Fachwerk), solar (Dachanlagen verbreitet) …
export function regionOf(lon, lat, biome) {
  const inb = (a, b, c, d) => lon > a && lon < b && lat > c && lat < d;
  const north = inb(3.5, 14.8, 51.3, 57.8), uk = inb(-11, 1.9, 49.8, 61), us = inb(-170, -52, 24, 72);
  const med = inb(-10, 3.4, 35, 43.6) || inb(3.4, 7.6, 41, 44.2) || inb(7.6, 19, 35, 45.6) || inb(13, 42, 34, 43), eu = inb(-11, 32, 42, 72);
  return {
    brickShare: uk ? 0.7 : north ? 0.52 : us ? 0.3 : eu ? 0.1 : 0.12, arid: biome !== 'temperate' && biome !== 'arctic',
    na: us, med, uk, nordic: inb(4, 32, 57.8, 72) || inb(-25, -13, 63, 67), fr: inb(-4.8, 8, 43.6, 51) && !uk, jp: inb(122, 146, 24, 46),
    old: eu && !med, timber: inb(6, 14.5, 47.5, 53.6), solar: inb(5.5, 17.5, 45.8, 55.2), north, eu,
    de: inb(5.8, 15.1, 47.2, 55.1) && !inb(5.8, 10.5, 47.2, 47.55), bike: inb(3.3, 15.1, 47.3, 57.8),   // rote Radwege: Deutschland, Niederlande, Dänemark
  };
}

// Läden, Lokale, Hotels: Zahl der Einträge in einem Haus (Schaufenster im Erdgeschoss)
function shopIndex(T, plots) {
  const n = new Map();
  for (const p of T.pois) {
    if (!SHOP_POI.has(p.cls)) continue;
    const b = plots.near(p.u * plots.k, p.v * plots.k, 4);
    if (b) n.set(b.i, (n.get(b.i) || 0) + 1);
  }
  return (b) => n.get(b.i) || 0;
}
