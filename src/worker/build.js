// Baut eine komplette Kachel (Gelände, Bodentextur, Straßen, Bauwerke, Gebäude, Bäume, Graph)
import { TILE_M, mercToLonLat, isLeftHandTraffic, biomeAt, mulberry32, hash32 } from '../shared/geo.js';
import { getTileData, getNetTile } from './tiles.js';
import { stegKetten } from './brunnel.js';
import { ensureDem, demHeight } from './dem.js';
import { buildNetwork } from './net.js';
import { buildRoadMeshes, packEdges } from './roads.js';
import { buildPaths, planWalks } from './walks.js';
import { Drape } from './drape.js';
import { markRegion } from './roadlayout.js';
import { buildTerrain, terrainMesh, gridHeight, tubeCover, tunnelBoxes, approachCuts, underground } from './terrain.js';
import { sealCuts } from './seal.js';
import { intoBlocks } from './blocks.js';
import { paintGround } from './ground.js';
import { buildVegetation } from './vegetation.js';
import { wasserLage } from './aufwasser.js';
import { buildBuildings } from './buildings.js';
import { cultureAt } from './culture.js';
import { preparePlots, RoadNear, RectGrid } from './plots.js';
import { streetBuildings, overStreets, railLanes } from './passages.js';
import { driveways, buildYards } from './yards.js';
import { findBasins, basinSegs, buildBasins } from './basins.js';
import { planPlaces, buildPlaces } from './places.js';
import { weltMarken, huegelEbnen } from './wahrzeichen.js';
import { SHOP_POI } from './tiles.js';
import { prepareTransit, buildTransitMeshes, packTransit, railSegs } from './transit.js';
import { findStations, buildStations, RailGrid } from './station.js';
import { buildEntrances, platformSegs } from './platforms.js';
import { MeshBuf, transferables, surfacesIn } from './meshbuf.js';
import { railAt } from './verge.js';
import { waterLevels, Water } from './water.js';
import { planDikes } from './dikes.js';
import { buildShore } from './shore.js';
import { RoadIndex } from './overlap.js';
import { setBack } from './setback.js';
import { tolerant } from './tolerant.js';
import { buildTroughs } from './trough.js';
import { buildPortals } from './portals.js';
import { M } from '../shared/surf.js';
import { buildRoadSigns } from './roadsigns.js';
import { cellIndex, quadHeight } from '../shared/grid.js';
import { railSystem } from '../transit/cities.js';
import { planLimits, landOf } from '../shared/limits.js';
import { placeRadar } from './radar.js';
import { einebnen, bauFlugfeld, flugBauten } from './flugfeld.js';
import { flughafenBau } from './flughafenbau.js';

export async function buildTile(req) {
  const { x, y, s, opts } = req;
  let T = await getTileData(x, y);
  const E = T.extent;
  const k = TILE_M / E * s;
  const mx0 = x * TILE_M, my0 = y * TILE_M;
  const center = mercToLonLat(mx0 + TILE_M / 2, my0 + TILE_M / 2);
  const lht = isLeftHandTraffic(center.lon, center.lat);
  const biome = biomeAt(center.lon, center.lat);
  const region = regionOf(center.lon, center.lat, biome), culture = cultureAt(center.lon, center.lat);
  const margin = TILE_M * 0.05;
  const flug = req.flug || null; if (flug) for (const F of flug) await einebnen(F).catch((e) => console.warn('Flughafen', F.id, e));   // zuerst: ändert die Höhen, die alle anderen lesen
  huegelEbnen(x, y); await ensureDem(mx0 - margin, my0 - margin, mx0 + TILE_M + margin, my0 + TILE_M + margin);
  if (req.cancelled && req.cancelled()) return null;

  const rnd = mulberry32(x * 92821 + y * 31337);
  // Ferne Kachel (opts.far): nur grobes Gelände mit Bodentextur und größere Gebäude – keine Straßenmodelle,
  // Brücken/Tunnel, Laternen, Bäume, Straßengraph. Spart Rechenzeit, Speicher und Zeichenaufrufe.
  const far = !!opts.far;
  // Straßen- und Gleisnetz mit Höhen (rechnet ein Stück in die Nachbarkacheln hinein, damit nichts an der Grenze springt)
  const levels = await waterLevels(T, x, y, s, far);   // Wasserspiegel (null: kein Gewässer in der Nähe)
  const dikes = req.dikes && await planDikes(req.dikes, { tx: x, ty: y, s, levels, far });   // Deiche in der Nähe
  const net = far ? { roads: [], rails: [] } : await buildNetwork(T, x, y, s, { lht, water: levels, dikes });
  if (req.cancelled && req.cancelled()) return null;

  if (!far) T = setBack(T, k, net.roads);   // Hausecken von der Fahrbahn rücken
  // Grundstücke: Gebäude, Bebauungsdichte (Gehwege, Laternen, Verkehr), Landnutzung
  const plots = preparePlots(T, E, k, far ? (opts.farMinArea || 140) : 0, far ? streetBuildings(T, k).hit : await overStreets(T, x, y, k, getTileData));
  const urban = plots.urban; plots.tx = x; plots.ty = y;

  const edges = net.roads;
  // Öffentlicher Nahverkehr: Gleisnetz mit Höhen (das Gelände folgt den Gleisen), danach Meshes
  const withTransit = !far && opts.transit !== false;
  const dem = (lx, lz) => demHeight(mx0 + lx / s, my0 + lz / s);
  const tprep = withTransit ? prepareTransit(net.rails, edges, { T, k, size: E * k, dem }) : null;
  // Bahnhofshallen und andere Häuser über Gleisen (auch in der Ferne und ohne Züge: sonst stünden dort Wohnblocks)
  const stations = await findStations({ T, k, tx: x, ty: y, plots, edges: tprep ? net.rails : null, yards: tprep ? tprep.yards : null, dem, getTile: far ? null : getTileData, ensure: (x0, z0, x1, z1) => ensureDem(mx0 + x0 / s, my0 + z0 / s, mx0 + x1 / s, my0 + z1 / s) });
  if (req.cancelled && req.cancelled()) return null;
  const stege = !far && !opts.net && levels ? await stegKetten(x, y, T, s, net.deck, levels).catch((e) => (console.warn('Fußwegbrücken', e), null)) : null;   // Fußwegbrücken, die hoch über dem Wasser liegen
  if (req.cancelled && req.cancelled()) return null;
  const halls = { struct: new MeshBuf(), glass: new MeshBuf() }, signs = [], coll2 = { pts: [], off: [], h: [] }, nameAt = stationNames(T, k);
  const own = (L) => { for (const q of L) q.own = true; return L; };   // kennt nur diese Kachel: darf den Rand zur Nachbarkachel nicht verformen
  if (tprep) tprep.segs.push(...own(platformSegs(stations, dem)));
  const basins = findBasins(T, k, E * k, far ? null : plots), segs = [...(tprep ? tprep.segs : []), ...(tprep ? railSegs(net.rim.rails) : []), ...own(basinSegs(basins, dem, edges))];
  if (!far) planWalks(edges, plots, region, mx0 * s, my0 * s);
  let water = levels && !opts.net ? new Water(levels, { N: opts.terrainN || 96, roads: edges, rim: net.rim ? net.rim.roads : [], rails: net.rails, rimRails: net.rim ? net.rim.rails : [], plots, far }) : null;
  const allRoads = net.rim ? [...edges, ...net.rim.roads] : edges; if (dikes) { dikes.roads(allRoads); dikes.space({ roads: allRoads, rails: [...(tprep ? tprep.edges : []), ...(net.rim ? net.rim.rails : [])], plots }); }
  const terr = buildTerrain(x, y, s, opts.terrainN || 96, edges, segs.length ? segs : null, net.rim && net.rim.roads, water, dikes);
  const grid = (lx, lz) => gridHeight(terr, lx, lz);
  if (dikes) dikes.feet(grid);
  const hAt = dikes ? (lx, lz) => Math.max(grid(lx, lz), dikes.at(lx, lz)) : grid;
  const portals = [], R = far ? null : buildRoadMeshes(edges, {
    portals, ends: coll2, lht, terrainFn: dem, rnd, hAt, cs: terr.cs, marks: markRegion(center.lon, center.lat), tile: { tx: x, ty: y, E, k }, plots, R: region, wx0: mx0 * s, wz0: my0 * s, rail: tprep ? railAt([...tprep.edges, ...tprep.yards]) : null, bare: !!opts.net,
  });
  let nWalk = 0, jets = [], drape = null, cams = [];
  if (R) {
    planLimits(edges, landOf(region));   // zulässiges Tempo: Schilder, Verkehr, Blitzer
    nWalk = R.walks.l.length;
    if (dikes) tolerant('Deiche', () => dikes.build({ soil: R.soil, st: R.struct, banks: R.banks, skin: R.skin, coll: coll2 }));
    drape = new Drape(hAt, terr.cs, R.skin, E * k);
    if (!opts.net) buildPaths(R.pave, T, k, { basins, water, tracks: tprep ? tprep.edges.filter(e => e.zone) : null, hAt, wide: R.wide, tubes: R.tubes, plots, walks: R.walks, front: R.front, skin: R.skin, drape, size: E * k, R: region });
  }

  // Straßen der Nachbarkacheln dicht hinter der Grenze
  const rim = R && net.rim && net.rim.roads.length ? new RoadIndex(net.rim.roads, 24, 14) : null;
  let transit = null, decks = [];
  if (tprep) {
    const built = tolerant('Gleise', () => buildTransitMeshes(tprep, {
      hAt, roadEdges: edges, T, tx: x, ty: y, E, k, lht, rnd, stations, plots, R: region, sys: railSystem(center.lat, center.lon), wx0: mx0 * s, wz0: my0 * s, terrainFn: dem, wide: R.wide, tubes: R.tubes, rim, pave: R.pave, soil: R.soil, banks: R.banks, coll: coll2,
      urbanAt: plots.urbanAt, walks: R.walks, signs, lights: R.lights, glass: halls.glass, nameAt, portals,
    })), packed = built && packTransit(tprep, built, (re) => edges.indexOf(re));
    if (built) { decks = built.decks; transit = { track: built.track.faced().out(true, true), struct: built.struct.faced().out(true, false), detail: opts.detail !== false ? built.detail.faced().out(true, false) : null, rails: packed.rails, stops: packed.stops, bus: packed.bus, stab: packed.stab, gates: packed.gates }; }
  }

  // Nur das Netz (opts.net): Straßen- und Gleiskanten samt Halten, Haltelinien und Schranken – für den Verkehr um einen entfernten Mitspieler
  if (opts.net) {
    const result = { x, y, s, lht, biome, net: true, N: terr.N, cs: terr.cs, size: terr.size, edges: packEdges(edges), transit: transit && { rails: transit.rails, stops: transit.stops, bus: transit.bus, stab: transit.stab, gates: transit.gates } };
    return { result, transfer: transferables(result) };
  }

  if (R) tolerant('Portale', () => buildPortals(portals, halls.struct, R.tun, R.lights, lht, (px, pz, py) => { let hit = false; R.wide.each(px, pz, (e, i, u, d, h) => { if (!hit && e.brunnel !== 'tunnel' && d < e.prof.width / 2 && Math.abs(h - py) < 3) hit = true; }); return hit; },
    (px, pz, y0, y1) => { let r = null; R.wide.each(px, pz, (e, i, u, d, h) => { if (e.brunnel !== 'tunnel' && d < e.prof.width / 2 + 0.5 && h > y0 && h < y1 && (r === null || h < r)) r = h; }); return r; },
    (px, pz, py, own) => { let hit = false; R.tubes.each(px, pz, (e, i, u, d, h) => { if (!hit && e !== own && Math.abs(h - py) < 3.2 && d < e.prof.width / 2 + 0.6) hit = true; });
      if (!hit) R.wide.each(px, pz, (e, i, u, d, h) => { if (!hit && !e.brunnel && Math.abs(h - py) < 2.5 && d < e.prof.width / 2 - 0.1) hit = true; }); return hit; }));

  const places = placeNames(T, k); if (R) for (const s of R.tsigns) signs.push(s);

  // Einschnitte vor Tunneln und unter Brücken
  const tro = R ? tolerant('Einschnitte', () => buildTroughs({ roads: edges, rails: tprep ? tprep.edges : null, hAt, struct: R.struct, tun: R.tun, lights: R.lights, soil: R.soil, plots, wide: R.wide, tubes: R.tubes, coll: coll2, railLid: tprep ? railLid(tprep.edges) : null, size: E * k, rim, near: net.rim && net.rim.roads, region, plates: R.junctions })) : null;
  // Laternen nicht unter dem Gelände beginnen lassen; im Einschnitt stehen sie auf dem Gehweg unten, nicht auf dem (dort ausgeschnittenen) Gelände darüber
  if (R) { const pit = tro && tro.cuts.length ? new RectGrid(24) : null; if (pit) for (const C of tro.cuts) pit.add(C.x0, C.z0, C.x1, C.z1, C); const sunk = (x, z) => { const L = pit && pit.at(x, z); return !!L && L.some(C => inQuad(C.q, x, z)); }; for (let i = 0, L = R.lamps; i < L.length; i += 4) L[i + 1] = sunk(L[i], L[i + 2]) ? L[i + 1] - 0.05 : Math.max(L[i + 1] - 0.05, hAt(L[i], L[i + 2])); }

  // Tankstellen, Supermärkte, Kirchen … festlegen, dann alle Häuser bauen
  const laeden = far ? null : shopIndex(T, plots); if (flug) tolerant('Flughafengebäude', () => flugBauten(T, k, plots, laeden, flug, { mx0, my0, s }));   // vor den Kirchen: Eine Flughafenkapelle macht das Terminal nicht zum Gotteshaus
  const plan = far ? { marks: weltMarken(plots, new Map()) } : planPlaces(T, plots, region, culture), roadsNear = far ? null : new RoadNear(edges);
  // Steht das Haus auf einer Brücke? Höhe ihrer Fahrbahn und des Wassers darunter, sonst null
  let ketten = null; const bruecke = !far && R && water && levels ? (b) => {
    const o = b.outer, m = o.length / 2; if (!(water.at(b.cx, b.cz) < -0.5)) return null; let n = 0; for (let i = 0; i < o.length; i += 2) if (water.at(o[i], o[i + 1]) < 0.3) n++; if (n < m * 0.5) return null;
    let nah = 2.5, h = null; ketten ||= [...new Set(stege ? stege.values() : [])].map(c => ({ c, x: c.prof.map((v, i) => (c.pos[i * 2] - x * E) * k), z: c.prof.map((v, i) => (c.pos[i * 2 + 1] - y * E) * k) }));
    for (let i = 0; i < m; i++) { const j = (i + 1) % m; for (const t of [0, 0.5]) { const px = o[i * 2] + (o[j * 2] - o[i * 2]) * t, pz = o[i * 2 + 1] + (o[j * 2 + 1] - o[i * 2 + 1]) * t; R.wide.each(px, pz, (e, q, u, d, y) => { if (e.brunnel === 'bridge' && d - e.prof.width / 2 < nah) { nah = d - e.prof.width / 2; h = y; } });
      for (const q of ketten) for (let i = 0; i < q.x.length; i++) if (Math.hypot(q.x[i] - px, q.z[i] - pz) - 1.4 < nah) { nah = Math.hypot(q.x[i] - px, q.z[i] - pz) - 1.4; let w = Infinity; for (let a = 0; a < q.x.length; a++) { const d = Math.hypot(q.x[a] - b.cx, q.z[a] - b.cz); if (d < w) { w = d; h = q.c.prof[a]; } } } } }
    const L = levels.level(b.cx, b.cz); return h === null || !(h - L > 1.2 && h - L < 14) ? null : { deck: h, level: L };
  } : null;
  const wasser = water && levels ? wasserLage({ T, k, size: E * k, water, levels }) : null;
  const bld = buildBuildings(plots, { bruecke, wasser, hAt, region, culture, lat: center.lat, far, detail: opts.detail !== false, roads: roadsNear, edges: far ? null : edges.concat(tprep ? railLanes(tprep.edges) : [], net.rim ? net.rim.roads : []), wide: R ? R.wide : null, shops: laeden, marks: plan && plan.marks });
  tolerant('Bahnhöfe', () => buildStations({ st: stations, size: E * k, hAt, roads: far ? null : edges, mb: bld.mb, hs: halls.struct, gl: halls.glass, lights: R ? R.lights : new MeshBuf(), signs, coll: bld.coll, walks: R ? R.walks : { add() {}, stand() {} }, nameAt, far, plots }));

  // Tankstellen, Parkplätze, Busbahnhöfe; Vorgärten: Zufahrten, Hecken, Zäune
  let places3d = null;
  if (R) {
    tolerant('Zufahrten', () => driveways(plots));
    jets = tolerant('Brunnen', () => buildBasins(basins, { mb: halls.struct, glass: halls.glass, coll: bld.coll, hAt, front: R.front }), []);
    places3d = tolerant('Plätze', () => buildPlaces({ T, k, size: E * k, edges, plots, plan, near: roadsNear, wide: R.wide, hAt, drape, dem, R: region, lht, pave: R.pave, marks: R.marks, lights: R.lights, dt: bld.dt, mb: bld.mb, coll: bld.coll, parked: R.parked, lamps: R.lamps, trees: R.streetTrees, walks: R.walks, paved: R.paved, front: R.front }));
    if (withTransit) tolerant('Eingänge', () => buildEntrances({ T, k, size: E * k, hs: halls.struct, gl: halls.glass, signs, coll: bld.coll, plots, near: roadsNear, blocked: blockedBy(R.wide, stations.rails), hAt, land: region.de ? 'de' : region.fr ? 'fr' : region.eu ? 'eu' : '' }));
    const towns = await townsAround(x, y, E, k, places);
    const posts = tolerant('Schilder', () => buildRoadSigns({ T, k, size: E * k, edges, nodes: R.nodes, plots, wide: R.wide, rails: stations.rails, hAt, dt: bld.dt, marks: R.marks, signs, lamps: R.lamps, trees: R.streetTrees, R: region, lht, portals, places: towns, detail: opts.detail !== false }));
    if (posts) cams = tolerant('Blitzer', () => placeRadar(posts, { edges, nodes: R.nodes, signs, wx0: mx0 * s, wz0: my0 * s }), []);
    tolerant('Gärten', () => buildYards(bld.dt, R.pave, { plots, borders: R.borders, edges, occ: R.occ, paths: R.walks.l.slice(nWalk), hAt, drape, R: region, size: E * k, detail: opts.detail !== false }));
  }

  // Flughafen: Bahnen, Rollwege, Vorfelder, Standplätze, Fluggastbrücken
  const air = R && flug && tolerant('Flughafen', () => bauFlugfeld({ T, k, size: E * k, mx0, my0, s, felder: flug, hAt, drape, plots, wide: R.wide, marks: R.marks, struct: halls.struct, glass: halls.glass, signs, coll: bld.coll, paved: R.paved, detail: opts.detail !== false }));

  if (flug) tolerant('Terminals und Parkhäuser', () => flughafenBau({ plots, wide: R && R.wide, hAt, mb: bld.mb, struct: halls.struct, lights: R && R.lights, marks: R && R.marks, signs, coll: bld.coll, parked: R && R.parked, size: E * k, far: !R || far, cc: culture.cc }));

  // Gewässer: Wasserfläche, Böschungen, Kaimauern
  const shore = R ? R.soil : new MeshBuf(); if (dikes && !R) tolerant('Deiche', () => dikes.build({ soil: shore }));
  if (water && !tolerant('Gewässer', () => { water.build(terr, shore, R ? halls.struct : null, region); return true; }, false)) water = null;
  const ufer = R && water && water.mesh && tolerant('Stege', () => buildShore({ hoch: stege, stein: /^(it|cn|jp|es|pt|tw|vn|tr|ba|ma)$/i.test(culture.cc || ''), tx: x, ty: y, T, k, size: E * k, water, hAt, st: halls.struct, wide: R.wide, rails: stations.rails, walks: R.walks, lots: places3d && places3d.lots, lite: opts.detail === false }));

  // Bodentextur
  const texSize = opts.texSize || 1024;
  const groundCanvas = paintGround(T, texSize, E, k, biome, x, y, withTransit, plots, edges, water && !far ? water.bed() : null, dikes, flug && { F: flug, mx0, my0, s });
  const ground = groundCanvas.transferToImageBitmap();

  // Vegetation (Wälder, Einzelbäume, Büsche, Obstwiesen, Straßenbäume) und Graskarte
  if (R) tolerant('Aufräumen', () => clearRoads(R, plots, stations.rails));   // vor dem Bewuchs: Er übernimmt die Straßenbäume

  let veg = null, grass = null;
  if (opts.trees !== false && !far) {
    // Flache Tunnelabschnitte (Hang tiefer als die Tunneldecke, v. a. an den Portalen): dort nichts pflanzen,
    // sonst ragen Gras und Büsche von oben in die Röhre
    const shallowTunnels = [];
    for (const e of edges) {
      if (e.brunnel !== 'tunnel') continue;
      for (let i = 0; i < e.x.length - 1; i++) {
        if (Math.min(Math.min(e.hT[i], hAt(e.x[i], e.z[i])) - e.h[i], Math.min(e.hT[i + 1], hAt(e.x[i + 1], e.z[i + 1])) - e.h[i + 1]) < tubeCover(e) + 3) shallowTunnels.push({ ax: e.x[i], az: e.z[i], bx: e.x[i + 1], bz: e.z[i + 1], w: e.prof.width + 5 });
      }
    }
    const v = tolerant('Bewuchs', () => buildVegetation(T, E, k, {
      tileM: TILE_M * s, biome, lat: center.lat, wx0: mx0 * s, wz0: my0 * s, hAt, rnd,
      maxTrees: opts.maxTrees || 16000, streetTrees: R.streetTrees, shallowTunnels, edges, plots, paved: R.paved, cuts: tro && tro.cuts, water, dikes, flug: flug && { F: flug, mx0, my0, s }, hafen: req.hafen && { K: req.hafen, s },
    }));
    if (v) { veg = v.veg; grass = v.grass; }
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
  // Böschungen und Dammkronen (massiv: dort laufen auch keine Fußgänger), dazu die Decks der Eisenbahnbrücken (darunter ist Platz)
  const quads = (L) => { const a = L.length ? new Float32Array(L) : null; return [a, a && cellIndex(SZ, 10, a.length / 12, (i, b) => { const o = i * 12; b[0] = Math.min(a[o], a[o + 3], a[o + 6], a[o + 9]); b[2] = Math.max(a[o], a[o + 3], a[o + 6], a[o + 9]); b[1] = Math.min(a[o + 2], a[o + 5], a[o + 8], a[o + 11]); b[3] = Math.max(a[o + 2], a[o + 5], a[o + 8], a[o + 11]); })]; };
  const [solid, solidIdx] = quads(R ? R.banks : []), [banks, bankIdx] = decks.length ? quads([...R.banks, ...decks]) : [solid, solidIdx], inDam = (px, py, pz) => { const h = solid ? quadHeight(solidIdx, solid, px, pz, py + 1) : null; return h !== null && h > py + 0.35 && h < py + 14; };
  const cuts = tro && tro.floor.length ? new Float32Array(tro.floor) : null, cutIdx = cuts && cellIndex(SZ, 10, cuts.length / 12, (i, b) => { const o = i * 12; b[0] = Math.min(cuts[o], cuts[o + 3], cuts[o + 6], cuts[o + 9]); b[2] = Math.max(cuts[o], cuts[o + 3], cuts[o + 6], cuts[o + 9]); b[1] = Math.min(cuts[o + 2], cuts[o + 5], cuts[o + 8], cuts[o + 11]); b[3] = Math.max(cuts[o + 2], cuts[o + 5], cuts[o + 8], cuts[o + 11]); });
  const parkIdx = parked && cellIndex(SZ, 24, parked.length / 5, (i, b) => { b[0] = b[2] = parked[i * 5]; b[1] = b[3] = parked[i * 5 + 2]; });

  // Einschnitte ohne Lücken: fehlende Stützmauern ergänzen
  if (R && edges.some(e => e.tro || e.brunnel === 'tunnel')) tolerant('Restmauern', () => {
    const tris = (b) => b && (b.position ? [b.position, b.index] : b.count ? [b.p, b.i] : null), under = tprep ? tprep.edges.filter(e => e.tunnel) : []; terr.boxes = tunnelBoxes(edges, terr.cs, terr);
    sealCuts({ cuts: [...(tro ? tro.cuts : []), ...approachCuts(terr.boxes)], lid: tro && tro.lid, hAt, size: SZ, wide: R.wide, tubes: R.tubes, rails: stations.rails, bores: under.length ? new RailGrid(under) : null, st: R.struct, faces: [R.struct, R.tun, halls.struct, R.soil, bld.mb, transit && transit.struct].map(tris).filter(Boolean), coll: coll2 });
  });

  { const o = bld.coll.pts.length / 2; for (const v of coll2.off) bld.coll.off.push(v + o); bld.coll.pts.push(...coll2.pts); bld.coll.h.push(...coll2.h); }

  const result = {
    x, y, s, lht, biome, urban, buildingCount: plots.count,
    terrain: terrainMesh(terr, edges, shore, tro && tro.cuts, water), heights: terr.heights, N: terr.N, cs: terr.cs, size: terr.size,
    under: far ? null : underground(terr, tprep ? [...edges, ...tprep.edges] : edges, water),
    water: water && water.mesh, chart: water && water.chart && water.mesh ? { data: water.chart, n: water.R + 1, lev: water.lev } : null,
    pegel: far && water && water.mesh ? { lev: water.lev, cell: water.cell } : null,
    ground,
    road: R && R.road.faced().out(true, true), marks: R && R.marks.faced().out(true, false), struct: R && R.struct.faced().out(true, false), lights: R && R.lights.out(true, false), pave: R && R.pave.faced().out(true, true),
    tun: R && R.tun.faced().out(true, true), mids: R && R.mids.length ? R.mids : null,
    lamps: R ? new Float32Array(R.lamps) : null, junctions: R && R.junctions, walks: R && R.walks.pack(R.wide, inDam), parked, tueren: bld.tueren.length ? new Float32Array(bld.tueren) : null,
    buildings: bld.mb.faced().out(true, true), bldDetail: far ? null : bld.dt.faced().out(true, true), bldRails: far ? null : bld.rl.faced().out(true, true),
    coll: far || !bld.coll.off.length ? null : { pts: new Float32Array(bld.coll.pts), off: new Uint32Array(bld.coll.off), h: new Float32Array(bld.coll.h) },
    lots, lotIdx, banks, bankIdx, bankN: solid ? solid.length / 12 : 0, cuts, cutIdx, parkIdx, signs: places3d ? [...bld.signs, ...places3d.signs, ...signs] : null, land: region.de ? 'de' : region.na ? 'us' : region.uk ? 'uk' : region.jp ? 'jp' : region.eu ? 'eu' : '',
    stege: ufer && ufer.decken.length ? new Float32Array(ufer.decken) : null, fuel: places3d ? places3d.fuel : null, cams: cams.length ? new Float32Array(cams) : null,
    veg, grass, places: far ? [] : places, names: far ? [] : names,
    edges: far ? null : packEdges(edges),
    flugfeld: air && air.netz.faced().out(true, true), air: air && air.daten,
    transit, jets: jets.length ? new Float32Array(jets) : null, halls: { struct: halls.struct.faced().out(true, false), glass: halls.glass.faced().out(true, false) },
    far,
  };
  // Große Netze in Blöcke teilen (Kleinteile feiner: Sie werden nur in der Nähe gezeichnet)
  const { terrain, under, water: sea, road, marks, struct, lights, pave, buildings, bldDetail, flugfeld, tun, halls: H } = result;
  for (const d of [terrain, under, sea, road, marks, struct, lights, pave, flugfeld, tun, buildings, H.struct, transit && transit.track, transit && transit.struct]) intoBlocks(d);
  intoBlocks(H.glass, 1e9); intoBlocks(bldDetail, 3000); intoBlocks(result.bldRails, 3000); if (transit) intoBlocks(transit.detail, 3000);
  result.surfs = surfacesIn([struct, pave, flugfeld, buildings, bldDetail, H.struct, transit && transit.struct, transit && transit.detail]); if (tun && !result.surfs.includes(M.CONCRETE)) result.surfs = new Uint8Array([...result.surfs, M.CONCRETE]);   // Tunnelwände brauchen den Beton
  return { result, transfer: transferables(result) };
}

// Liegt (x, z) in einem konvexen Viereck [[x, z] × 4]?
function inQuad(q, x, z) { let s = 0; for (let a = 0; a < 4; a++) { const p = q[a], r = q[(a + 1) & 3], v = (r[0] - p[0]) * (z - p[1]) - (r[1] - p[1]) * (x - p[0]); if (Math.abs(v) < 1e-6) continue; if (s && v * s < 0) return false; s = v; } return true; }

// Nichts Festes auf einer Fahrbahn: geparkte Autos, Laternen und Straßenbäume, die auf einer (anderen) Straße stünden, entfallen – ebenso Autos in Häusern
function clearRoads(R, plots, rails) {
  const on = (x, y, z, m) => { let hit = false; R.wide.each(x, z, (e, i, u, d, h) => { if (!hit && e.prof.rank > 1 && d < e.prof.width / 2 - m && Math.abs(h - y) < 1.5) hit = true; }); return hit; };
  const keep = (a, n, bad) => { let w = 0; for (let i = 0; i < a.length; i += n) { if (bad(i)) continue; for (let q = 0; q < n; q++) a[w++] = a[i + q]; } a.length = w; };
  // Brücke (Straße oder Gleis) darüber, durch die etwas mit der Höhe top stechen würde; r: Halbmesser
  const under = (x, y, z, top, r) => {
    let hit = false; const low = (h) => h > y + 1.6 && h < y + top;
    R.wide.each(x, z, (e, i, u, d, h) => { if (!hit && e.brunnel === 'bridge' && d < e.prof.width / 2 + r && low(h)) hit = true; });
    if (!hit && rails) rails.each(x, z, Math.min(6, 2 + r), (e, i, t) => { if (e.h && low(e.h[i] + (e.h[i + 1] - e.h[i]) * t)) hit = true; });
    return hit;
  };
  const P = R.parked, L = R.lamps, B = R.streetTrees;
  keep(P, 5, (i) => { const l = P[i + 4] >= 2 ? 6 : 1.9, dx = Math.sin(P[i + 3]) * l, dz = Math.cos(P[i + 3]) * l; const b = plots.at(P[i], P[i + 2]); return (b && b.minH < 2.2 && (!b.skip || b.hall)) || [-1, 0, 1].some(q => on(P[i] + dx * q, P[i + 1], P[i + 2] + dz * q, 0.35)); });
  keep(L, 4, (i) => on(L[i], L[i + 1], L[i + 2], 0.05) || under(L[i], L[i + 1], L[i + 2], 9, 0.6));
  if (B) keep(B, 5, (i) => on(B[i], B[i + 1], B[i + 2], -0.1) || under(B[i], B[i + 1], B[i + 2], 8 + B[i + 3] * 7, 2.4));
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

// Ortsnamen einer Kachel (Lage in Metern, um ox, oz verschoben)
function placeNames(T, k, ox = 0, oz = 0) {
  const out = []; if (T.layers.place) for (const f of T.layers.place.features) {
    if (f.type !== 1 || !f.geom) continue; const p = f.props, name = p['name:de'] || p.name_de || p.name; if (!name) continue;
    out.push({ name, cls: p.class, rank: p.rank || 99, x: f.geom[0][0] * k + ox, z: f.geom[0][1] * k + oz });
  } return out;
}
// Orte ringsum für Ortstafeln und Wegweiser (die Nachbarkacheln sind für das Straßennetz ohnehin geladen)
async function townsAround(x, y, E, k, own) {
  const L = [...own], S = E * k; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const T = await getNetTile(x + dx, y + dy).catch(() => null); if (T && T.extent === E) for (const p of placeNames(T, k, dx * S, dy * S)) if (!L.some(q => q.name === p.name)) L.push(p); } return L;
}

// Name des nächsten Bahnhofs (S-, U- und Fernbahn; Straßenbahnhaltestellen nur, wenn nichts anderes in der Nähe ist)
function stationNames(T, k) {
  const l = (T.stops || []).filter(p => p.cls === 'railway' && p.name);
  return (x, z, r = 260) => { let b = '', bd = r; for (const p of l) { const d = Math.hypot(p.u * k - x, p.v * k - z) * (p.sub === 'tram_stop' ? 2.2 : 1); if (d < bd) { bd = d; b = p.name; } } return b.replace(/^(Bahnhof|S-Bahnhof|U-Bahnhof|S\+U|S-Bahn|U-Bahn) /, ''); };
}
// Unterkante von Gleisbrücken über einem Punkt (Mauern von Einschnitten enden darunter)
function railLid(edges) {
  const g = new RectGrid(30); for (const e of edges) if (e.bridge) for (let i = 0; i < e.x.length - 1; i++) g.add(Math.min(e.x[i], e.x[i + 1]) - 3, Math.min(e.z[i], e.z[i + 1]) - 3, Math.max(e.x[i], e.x[i + 1]) + 3, Math.max(e.z[i], e.z[i + 1]) + 3, [e, i]);
  return (x, z, y) => { let t = Infinity; for (const [e, i] of g.at(x, z) || []) { const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], l2 = dx * dx + dz * dz, u = l2 > 0 ? Math.max(0, Math.min(1, ((x - e.x[i]) * dx + (z - e.z[i]) * dz) / l2)) : 0, h = e.h[i] + (e.h[i + 1] - e.h[i]) * u; if (h > y + 3 && Math.hypot(e.x[i] + dx * u - x, e.z[i] + dz * u - z) < 2.6) t = Math.min(t, h - 0.6 - (e.info && e.info.chain && e.info.chain.style ? e.info.chain.style.deckT : 1.2)); } return t; };
}
// Liegt der Punkt auf einer Fahrbahn oder auf Gleisen?
function blockedBy(wide, rails) {
  return (x, z) => { let hit = false; wide.each(x, z, (e, i, u, d) => { if (!e.brunnel && d < e.prof.width / 2 + 0.2) hit = true; }); return hit || !!(rails && rails.near(x, z, 2.2)); };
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
