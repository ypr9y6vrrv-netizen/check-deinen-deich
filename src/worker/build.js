// Baut eine komplette Kachel (Gelände, Bodentextur, Straßen, Bauwerke, Gebäude, Bäume, Graph)
import { TILE_M, mercToLonLat, isLeftHandTraffic, biomeAt, mulberry32, hash32 } from '../shared/geo.js';
import { getTileData } from './tiles.js';
import { ensureDem, demHeight } from './dem.js';
import { resolveBrunnels } from './brunnel.js';
import { buildRoads, buildRoadMeshes, packEdges } from './roads.js';
import { buildTerrain, terrainMesh, gridHeight } from './terrain.js';
import { paintGround, treeMask } from './ground.js';
import { buildBuildings } from './buildings.js';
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
  const brun = await resolveBrunnels(x, y, T, s);
  if (req.cancelled && req.cancelled()) return null;

  // Bebauungsdichte (für Verkehr & Laternen)
  let bcount = 0;
  if (T.layers.building) bcount = T.layers.building.features.length;
  const tileKm2 = (TILE_M * s / 1000) ** 2;
  const urban = Math.max(0, Math.min(1, Math.log10(1 + bcount / tileKm2) / 3.1));

  const { edges } = buildRoads(T, x, y, s, brun, lht, urban);
  const terr = buildTerrain(x, y, s, opts.terrainN || 96, edges);
  const hAt = (lx, lz) => gridHeight(terr, lx, lz);
  const meshes = buildRoadMeshes(edges, lht, urban, (lx, lz) => demHeight(mx0 + lx / s, my0 + lz / s), rnd);

  // Laternen auf die Geländehöhe korrigieren
  for (let i = 0; i < meshes.lamps.length; i += 4) meshes.lamps[i + 1] = Math.max(meshes.lamps[i + 1] - 0.15, hAt(meshes.lamps[i], meshes.lamps[i + 2]));

  const bld = buildBuildings(T, E, k, hAt, region, rnd);

  // Bodentextur
  const texSize = opts.texSize || 1024;
  const groundCanvas = paintGround(T, texSize, E, k, biome, x, y);
  const ground = groundCanvas.transferToImageBitmap();

  // Bäume
  let trees = null;
  const mask = treeMask(T, E, k);
  if (mask && opts.trees !== false) {
    const S = mask.S;
    let cover = 0; for (let i = 0; i < mask.data.length; i++) cover += mask.data[i];
    const areaM2 = cover / 255 / (S * S) * (TILE_M * s) ** 2;
    const target = Math.min(opts.maxTrees || 3500, Math.floor(areaM2 / 110));
    const arr = [];
    const conifer = Math.abs(center.lat) > 55 ? 0.7 : Math.abs(center.lat) > 45 ? 0.45 : 0.15;
    let tries = 0;
    while (arr.length / 5 < target && tries++ < target * 4) {
      const u = rnd(), v = rnd();
      const m = mask.data[Math.min(S - 1, Math.floor(v * S)) * S + Math.min(S - 1, Math.floor(u * S))];
      if (m === 0 || rnd() * 255 > m) continue;
      const lx = u * TILE_M * s, lz = v * TILE_M * s;
      const type = rnd() < conifer ? 1 : 0;
      arr.push(lx, hAt(lx, lz) - 0.3, lz, 0.75 + rnd() * 0.6, type);
    }
    trees = new Float32Array(arr);
  }
  if (opts.trees !== false && meshes.streetTrees.length) {
    const st = meshes.streetTrees;
    for (let i = 0; i < st.length; i += 5) st[i + 1] = Math.max(st[i + 1] - 0.1, hAt(st[i], st[i + 2]));
    trees = trees ? new Float32Array([...trees, ...st]) : new Float32Array(st);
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
    road: meshes.road, struct: meshes.struct, lights: meshes.lights, lamps: meshes.lamps,
    buildings: bld.mesh, coll: bld.coll,
    trees, places, names,
    edges: packEdges(edges),
  };
  return { result, transfer: transferables(result) };
}
