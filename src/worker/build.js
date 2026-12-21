// Baut eine komplette Kachel (Gelände, Bodentextur, Straßen, Bauwerke, Gebäude, Bäume, Graph)
import { TILE_M, mercToLonLat, isLeftHandTraffic, biomeAt, mulberry32, hash32 } from '../shared/geo.js';
import { getTileData } from './tiles.js';
import { ensureDem, demHeight } from './dem.js';
import { resolveBrunnels } from './brunnel.js';
import { buildRoads, buildRoadMeshes, packEdges } from './roads.js';
import { markRegion } from './roadlayout.js';
import { buildTerrain, terrainMesh, gridHeight, TUBE_COVER } from './terrain.js';
import { paintGround } from './ground.js';
import { buildVegetation } from './vegetation.js';
import { buildBuildings } from './buildings.js';
import { prepareTransit, buildTransitMeshes, packTransit } from './transit.js';
import { transferables } from './meshbuf.js';

export async function buildTile(req) {
  const { x, y, s, opts } = req;
  const T = await getTileData(x, y);
  const E = T.extent;
  const k = TILE_M / E * s;
  const mx0 = x * TILE_M, my0 = y * TILE_M;
  const center = mercToLonLat(mx0 + TILE_M / 2, my0 + TILE_M / 2);
  const lht = isLeftHandTraffic(center.lon, center.lat);
  const biome = biomeAt(center.lon, center.lat);
  const region = {
    brick: (center.lat > 51.3 && center.lat < 57.8 && center.lon > 3.5 && center.lon < 14.8) || (center.lat > 50 && center.lat < 56 && center.lon > -6 && center.lon < 1.8),
    arid: biome !== 'temperate' && biome !== 'arctic',
  };
  const margin = TILE_M * 0.05;
  await ensureDem(mx0 - margin, my0 - margin, mx0 + TILE_M + margin, my0 + TILE_M + margin);
  if (req.cancelled && req.cancelled()) return null;

  const rnd = mulberry32(x * 92821 + y * 31337);
  // Ferne Kachel (opts.far): nur grobes Gelände mit Bodentextur und größere Gebäude – keine Straßenmodelle,
  // Brücken/Tunnel, Laternen, Bäume, Straßengraph. Spart Rechenzeit, Speicher und Zeichenaufrufe.
  const far = !!opts.far;
  const brun = far ? null : await resolveBrunnels(x, y, T, s);
  if (req.cancelled && req.cancelled()) return null;

  // Bebauungsdichte (für Verkehr & Laternen)
  let bcount = 0;
  if (T.layers.building) bcount = T.layers.building.features.length;
  const tileKm2 = (TILE_M * s / 1000) ** 2;
  const urban = Math.max(0, Math.min(1, Math.log10(1 + bcount / tileKm2) / 3.1));

  const edges = far ? [] : buildRoads(T, x, y, s, brun, lht, urban).edges;
  // Öffentlicher Nahverkehr: Gleisnetz mit Höhen (das Gelände folgt den Gleisen), danach Meshes
  const withTransit = !far && opts.transit !== false;
  const demL = (lx, lz) => demHeight(mx0 + lx / s, my0 + lz / s);
  const tprep = withTransit ? prepareTransit(T, x, y, s, k, edges, demL) : null;
  const terr = buildTerrain(x, y, s, opts.terrainN || 96, edges, tprep ? tprep.segs : null);
  const hAt = (lx, lz) => gridHeight(terr, lx, lz);
  const meshes = far ? { road: null, marks: null, struct: null, lights: null, lamps: [], junctions: [], streetTrees: [] }
    : buildRoadMeshes(edges, lht, urban, (lx, lz) => demHeight(mx0 + lx / s, my0 + lz / s), rnd, markRegion(center.lon, center.lat), { tx: x, ty: y, E, k });

  // Laternen auf die Geländehöhe korrigieren
  for (let i = 0; i < meshes.lamps.length; i += 4) meshes.lamps[i + 1] = Math.max(meshes.lamps[i + 1] - 0.15, hAt(meshes.lamps[i], meshes.lamps[i + 2]));

  let transit = null;
  if (tprep) {
    const built = buildTransitMeshes(tprep, { hAt, roadEdges: edges, T, tx: x, ty: y, E, k, urban, lht, rnd });
    const packed = packTransit(tprep, built, (re) => edges.indexOf(re));
    transit = { track: built.track.out(true, true), struct: built.struct.out(true, false), rails: packed.rails, stops: packed.stops, bus: packed.bus };
  }

  const bld = buildBuildings(T, E, k, hAt, region, rnd, far ? (opts.farMinArea || 140) : 6);

  // Bodentextur
  const texSize = opts.texSize || 1024;
  const groundCanvas = paintGround(T, texSize, E, k, biome, x, y, withTransit);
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
      maxTrees: opts.maxTrees || 16000, streetTrees: meshes.streetTrees, shallowTunnels,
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

  const result = {
    x, y, s, lht, biome, urban, buildingCount: bcount,
    terrain: terrainMesh(terr, edges), heights: terr.heights, N: terr.N, cs: terr.cs, size: terr.size,
    ground,
    road: meshes.road, marks: meshes.marks, struct: meshes.struct, lights: meshes.lights, lamps: meshes.lamps, junctions: meshes.junctions,
    buildings: bld.mesh, coll: far ? null : bld.coll,
    veg, grass, places: far ? [] : places, names: far ? [] : names,
    edges: far ? null : packEdges(edges),
    transit,
    far,
  };
  return { result, transfer: transferables(result) };
}
