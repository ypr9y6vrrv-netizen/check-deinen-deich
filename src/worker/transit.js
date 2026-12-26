// Schienenverkehr einer Kachel (Worker): fügt Gleisbau (tracks.js), Bahnsteige (platforms.js), Bushaltestellen und die Daten für
// Züge und Busse im Hauptthread zusammen. Die Gleiskanten mit ihren Höhen (Rampen, Brücken, Tunnel) kommen aus net.js.
//
// Zwei Stufen, weil das Gelände den Gleisen folgt (Einschnitte/Dämme), die Meshes aber auf das fertige Gelände wollen:
//   prepareTransit  → Feinabgleich mit den Straßen, Abstellgleise, Gleis-Segmente fürs Gelände
//   buildTransitMeshes (nach buildTerrain) → Meshes + gepackte Daten
import { MeshBuf } from './meshbuf.js';
import { beam } from './bridges.js';
import { M } from '../shared/surf.js';
import { KERB } from '../shared/roadclasses.js';
import { RoadIndex } from './overlap.js';
import { HW, railTop, roadLift, yardTracks, buildTracks } from './tracks.js';
import { buildPlatforms, shelter } from './platforms.js';

const SPEED = [38, 27, 21, 12];                   // m/s Streckenhöchstgeschwindigkeit
const LATACC = [1.7, 1.4, 1.3, 1.0];             // m/s² Querbeschleunigung in Kurven

const C = { post: [0.45, 0.47, 0.5], signY: [0.98, 0.84, 0.1], signG: [0.08, 0.5, 0.26], bin: [0.3, 0.33, 0.34] };

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Segmente fürs Gelände (Einschnitt/Damm): oberirdisch bodennah; Tunnelrampen bis ~5 m Tiefe als Einschnitt
export function railSegs(edges) {
  const segs = [];
  for (const e of edges) {
    if (e.emb) continue;
    const hw = e.zone ? 9 : HW[e.kind] + (e.tunnel ? 1.6 : 0.3);
    for (let i = 0; i < e.x.length - 1; i++) {
      const lim = e.bridge ? 2.0 : 3.5;
      if (e.tunnel) { if (e.depth[i] > 5.2 || e.depth[i + 1] > 5.2) continue; }
      else if (e.h[i] - e.hT[i] > lim || e.h[i + 1] - e.hT[i + 1] > lim) continue;
      if (e.tro && e.tro[i] && e.tro[i + 1]) continue;
      segs.push({ ax: e.x[i], az: e.z[i], bx: e.x[i + 1], bz: e.z[i + 1], ha: e.h[i], hb: e.h[i + 1], hw, rank: 4, ground: !e.tunnel && e.kind !== 3 && !e.zone, lift: e.zone ? 0.05 : 0.3, hs: e.zone ? 2.4 : hw });
    }
  }
  return segs;
}

// ------------------------------------------------------------------ Vorbereitung
// edges: Gleiskanten mit Höhen aus net.js; roads: Straßenkanten derselben Kachel; c: { T, k, size, dem }
export function prepareTransit(edges, roads, c) {
  const idx = new RoadIndex(roads, 24, 2, false, 14);
  // Straßenbahn in der Fahrbahn: das Netz hat sie schon auf Straßenhöhe gelegt, hier nur noch die Belagdicke
  for (const e of edges) {
    if (!e.emb) continue;
    for (let i = 0; i < e.x.length; i++) { let best = 9, lift = 0.1; idx.each(e.x[i], e.z[i], (r, j, u, d, h) => { if (d < best && Math.abs(h - e.h[i]) < 1) { best = d; lift = roadLift(r); } }); e.h[i] += lift - 0.02; }
  }
  // Bahnübergang: Schienenoberkante auf Höhe der Straße (±10 m auslaufend)
  for (const e of edges) {
    if (e.emb) continue; const drop = railTop(e) - 0.01;
    for (const x of e.cross) for (let i = 0; i < e.x.length; i++) { const w = 1 - smooth(x.w + 1, x.w + 11, Math.hypot(e.x[i] - x.x, e.z[i] - x.z)); if (w > 0) e.h[i] += (x.h + roadLift(x.r) - drop - e.h[i]) * w; }
  }
  const yards = yardTracks(c.T, c.k, c.size, c.dem, edges, idx);
  const segs = railSegs(edges);
  for (const e of yards) if (!e.bridge) for (let i = 0; i < e.x.length - 1; i++) segs.push({ ax: e.x[i], az: e.z[i], bx: e.x[i + 1], bz: e.z[i + 1], ha: e.h[i], hb: e.h[i + 1], hw: HW[e.kind] + 0.3, rank: 3, ground: true, own: true });
  return { edges, segs, yards };
}

// ------------------------------------------------------------------ Meshes
// quaderförmiger Pfosten (senkrecht)
function post(buf, x, z, y0, y1, w, col) { beam(buf, [x, y0, z], [x, y1, z], w, w, col, [1, 0]); }

export function buildTransitMeshes(prep, ctx) {
  const { hAt, roadEdges, T, E, k, lht, rnd, stations, walks, signs, lights, glass, urbanAt, nameAt } = ctx;
  const track = new MeshBuf();   // Gleisbett (Textur)
  const st = new MeshBuf();      // Bauteile mit Vertexfarben
  const det = new MeshBuf();     // Kleinteile, die nur in der Nähe gezeichnet werden (Fahrdraht, Geländer, Ausleger)
  const { edges, yards } = prep, size = E * k, gates = [];
  const decks = buildTracks({ ...ctx, edges, yards, rails: stations.rails, size, roads: roadEdges, covered: stations.covered, platAt: stations.platAt, track, st, det, gates });
  const net = edges.filter(e => !e.tunnel);
  const stops = buildPlatforms({ T, k, size, edges, st: stations, hs: st, gl: glass, lights, signs, walks, hAt, urbanAt, nameAt, wide: ctx.wide });
  // Haltepunkte/Straßenbahnhaltestellen ohne Bahnsteigfläche: Halteposition am nächsten Gleis passender Art
  for (const p of T.stops || []) {
    if (p.cls !== 'railway') continue;
    const x = p.u * k, z = p.v * k;
    if (x < 0 || z < 0 || x > E * k || z > E * k) continue;
    if (stops.some(q => Math.hypot(q.x - x, q.z - z) < 140)) continue;
    const want = p.sub === 'tram_stop' ? 3 : p.sub === 'subway' ? 2 : -1;
    let best = null, bd = p.sub === 'tram_stop' ? 22 : 45;
    for (const e of net) {
      if (e.service || (want >= 0 && e.kind !== want) || (want < 0 && e.kind > 1)) continue;
      let acc = 0;
      for (let i = 0; i < e.x.length - 1; i++) {
        const px = e.x[i], pz = e.z[i], dx = e.x[i + 1] - px, dz = e.z[i + 1] - pz, l2 = dx * dx + dz * dz, ll = Math.sqrt(l2);
        let t = l2 > 0 ? ((x - px) * dx + (z - pz) * dz) / l2 : 0;
        t = Math.max(0, Math.min(1, t));
        const d = Math.hypot(px + dx * t - x, pz + dz * t - z);
        if (d < bd) { bd = d; best = { e, s: acc + ll * t }; }
        acc += ll;
      }
    }
    if (best) stops.push({ edge: best.e, s: best.s, kind: best.e.kind, name: p.name, len: best.e.kind === 3 ? 36 : 80, x, z, sign: true });
  }

  // ---- Bushaltestellen und Straßenbahn-Haltepfosten
  const busStops = [];
  const seenBus = [];
  for (const p of T.stops || []) {
    const isBus = p.cls === 'bus', isTram = p.cls === 'railway' && p.sub === 'tram_stop';
    if (!isBus && !isTram) continue;
    const x = p.u * k, z = p.v * k;
    if (x < 0 || z < 0 || x >= E * k || z >= E * k) continue;
    // nächste befahrbare Straße (für Busse) bzw. Straßenbahngleis
    let best = null, bd = isBus ? 26 : 14;
    if (isBus) {
      for (const r of roadEdges) {
        const rk = r.prof.rank;
        if (r.brunnel === 'tunnel' || rk < 3 || rk > 9 || r.prof.ramp) continue;
        for (let i = 0; i < r.x.length - 1; i++) {
          const px = r.x[i], pz = r.z[i], dx = r.x[i + 1] - px, dz = r.z[i + 1] - pz, l2 = dx * dx + dz * dz;
          let t = l2 > 0 ? ((x - px) * dx + (z - pz) * dz) / l2 : 0;
          t = Math.max(0, Math.min(1, t));
          const d = Math.hypot(px + dx * t - x, pz + dz * t - z);
          if (d < bd) { bd = d; best = { r, i, t, qx: px + dx * t, qz: pz + dz * t, dx, dz }; }
        }
      }
    } else {
      for (const e of net) {
        if (e.kind !== 3) continue;
        for (let i = 0; i < e.x.length - 1; i++) {
          const px = e.x[i], pz = e.z[i], dx = e.x[i + 1] - px, dz = e.z[i + 1] - pz, l2 = dx * dx + dz * dz;
          let t = l2 > 0 ? ((x - px) * dx + (z - pz) * dz) / l2 : 0;
          t = Math.max(0, Math.min(1, t));
          const d = Math.hypot(px + dx * t - x, pz + dz * t - z);
          if (d < bd) { bd = d; best = { r: e, i, t, qx: px + dx * t, qz: pz + dz * t, dx, dz }; }
        }
      }
    }
    if (!best) continue;
    const l = Math.hypot(best.dx, best.dz) || 1, dx = best.dx / l, dz = best.dz / l;
    const rxv = -dz, rzv = dx;
    let side = (x - best.qx) * rxv + (z - best.qz) * rzv;
    const hwRoad = isBus ? best.r.prof.width / 2 : 1.5;
    // Doppelte Punkte (zwei Einträge für dieselbe Haltestelle auf derselben Seite) überspringen
    if (seenBus.some(q => Math.hypot(q[0] - x, q[1] - z) < 6)) continue;
    seenBus.push([x, z]);
    const sgn = side >= 0 ? 1 : -1;
    let off = Math.max(Math.abs(side), hwRoad + (isBus ? 1.0 : 1.6));
    // nie auf einer Fahrbahn oder im Gleis: sonst weiter hinaus bis auf den Gehweg daneben
    const h0 = isBus ? best.r.h[best.i] : hAt(best.qx, best.qz), busy = (o) => { const x2 = best.qx + rxv * o * sgn, z2 = best.qz + rzv * o * sgn; let hit = false; ctx.wide.each(x2, z2, (e, i, u, d, h) => { if (!hit && e.prof.rank >= 2 && d < e.prof.width / 2 + 0.4 && Math.abs(h - h0) < 2.5) hit = true; }); return hit || !!stations.rails?.near(x2, z2, 1.8) || !!ctx.plots.at(x2, z2); };
    if (busy(off)) { let o = off; while (o < off + 14 && busy(o)) o += 0.5; if (o >= off + 14) continue; off = o; }
    const px = best.qx + rxv * off * sgn, pz = best.qz + rzv * off * sgn;
    // Höhe: Straße an der Stelle + Bordstein
    let py;
    if (isBus) {
      const r = best.r;
      py = r.h[best.i] + (r.h[best.i + 1] - r.h[best.i]) * best.t + roadLift(r) + (r.walk ? KERB : 0);
      if (!r.walk) py = Math.max(py - 0.06, hAt(px, pz));
      if (off > hwRoad + 3) py = hAt(px, pz);
    } else { py = hAt(px, pz); ctx.wide.each(px, pz, (e, i, u, d, h) => { if (e.sw && d < e.prof.width / 2 + Math.max(e.sw[0], e.sw[1]) && Math.abs(h - py) < 1) py = Math.max(py, h + roadLift(e) + KERB); }); }
    // Fahrtrichtung, in der Busse hier halten: rechts der Fahrbahn (Linksverkehr: links)
    let dir = (lht ? -sgn : sgn) > 0 ? 1 : -1;
    if (isBus) {
      const ow = best.r.prof.oneway || 0;
      if (ow) dir = ow;
      let acc = 0;
      for (let i = 0; i < best.i; i++) acc += Math.hypot(best.r.x[i + 1] - best.r.x[i], best.r.z[i + 1] - best.r.z[i]);
      acc += l * best.t;
      busStops.push({ edge: best.r, s: acc, dir, name: p.name, x: px, z: pz });
    }
    // Mast mit Haltestellenschild (gelbe Scheibe, grünes H) und – in der Stadt – Wartehäuschen
    st.mat = M.PLAIN;
    post(st, px, pz, py, py + 3.1, 0.07, C.post);
    const sx = px - rxv * sgn * 0.0, sz = pz - rzv * sgn * 0.0;
    // Scheibe zur Fahrbahn bzw. zum Verkehr hin ausgerichtet: Fläche in Fahrtrichtung
    for (const sf of [-1, 1]) {
      const ox = dx * 0.04 * sf, oz = dz * 0.04 * sf;
      const q = st.count, rr = 0.3, y0 = py + 2.55;
      for (let a = 0; a <= 12; a++) {
        const an = a / 12 * Math.PI * 2;
        st.v(sx + ox + rxv * Math.cos(an) * rr, y0 + Math.sin(an) * rr, sz + oz + rzv * Math.cos(an) * rr, dx * sf, 0, dz * sf, 0, 0, ...C.signY);
      }
      st.v(sx + ox, y0, sz + oz, dx * sf, 0, dz * sf, 0, 0, ...C.signY);
      const ctr = q + 13;
      for (let a = 0; a < 12; a++) { if (sf > 0) st.i.push(ctr, q + a, q + a + 1); else st.i.push(ctr, q + a + 1, q + a); }
      // H
      const hOff = (u, v, w, h) => {
        const x0 = sx + ox + dx * 0.012 * sf + rxv * u, z0 = sz + oz + dz * 0.012 * sf + rzv * u;
        beam(st, [x0, y0 + v - h / 2, z0], [x0, y0 + v + h / 2, z0], w, 0.012, C.signG, [rxv, rzv]);
      };
      hOff(-0.1, 0, 0.05, 0.28); hOff(0.1, 0, 0.05, 0.28); hOff(0, 0, 0.2, 0.05);
    }
    if (isBus && off < hwRoad + 5) {
      // Wartehäuschen aus Glas hinter dem Mast, Papierkorb, Wartende mit Blick zur Straße
      const u = best.r.urb, ox = rxv * sgn, oz = rzv * sgn, sx2 = px + ox * 1.15 + dx * 2.9 * dir, sz2 = pz + oz * 1.15 + dz * 2.9 * dir, open = (x, z) => !ctx.plots.at(x, z) && !stations.rails?.near(x, z, 2.4), sheltered = u > 0.2 && rnd() < 0.3 + u * 0.7 && [-2.2, 0, 2.2].every(a => [0.2, 1].every(q => open(sx2 + dx * a + ox * q, sz2 + dz * a + oz * q)));
      if (sheltered) { shelter(st, glass, sx2, sz2, dx, dz, ox, oz, py, 3.9); st.mat = M.METAL; post(st, px - dx * dir * 0.8 + ox * 0.3, pz - dz * dir * 0.8 + oz * 0.3, py + 0.35, py + 0.95, 0.34, C.bin); post(st, px - dx * dir * 0.8 + ox * 0.3, pz - dz * dir * 0.8 + oz * 0.3, py, py + 0.4, 0.08, C.post); }
      const n = Math.round((0.3 + u) * 3 * rnd()); for (let q = 0; q < n; q++) { const a = (rnd() * 5 - 0.6) * dir, d = 0.35 + rnd() * 0.7, x2 = px + dx * a + ox * d, z2 = pz + dz * a + oz * d; if (open(x2, z2)) walks.stand(x2, py, z2, -ox + dx * (rnd() - 0.5) * 1.6, -oz + dz * (rnd() - 0.5) * 1.6, q ? 0.6 : 1); }
    }
  }

  return { track, struct: st, detail: det, stops, busStops, gates, decks };
}

// ------------------------------------------------------------------ Pakete für den Hauptthread
// Gegengleis erkennen: liegt links/rechts ein paralleles Gleis (2,4–11 m), darf in Rechtsverkehr nur das rechte Gleis
// in Fahrtrichtung befahren werden. Ergebnis je Kante: 0 beide Richtungen, +1 nur vorwärts, -1 nur rückwärts.
function dirRules(edges) {
  const CELL = 14, key = (cx, cz) => cx * 100003 + cz;
  const grid = new Map(), segE = [], segI = [];
  edges.forEach((e, ei) => {
    if (e.service) return;
    for (let i = 0; i < e.x.length - 1; i++) {
      const id = segE.length; segE.push(ei); segI.push(i);
      const x0 = Math.floor(Math.min(e.x[i], e.x[i + 1]) / CELL), x1 = Math.floor(Math.max(e.x[i], e.x[i + 1]) / CELL);
      const z0 = Math.floor(Math.min(e.z[i], e.z[i + 1]) / CELL), z1 = Math.floor(Math.max(e.z[i], e.z[i + 1]) / CELL);
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const kk = key(cx, cz); let a = grid.get(kk); if (!a) grid.set(kk, a = []); a.push(id); }
    }
  });
  return edges.map((e, ei) => {
    if (e.service || e.x.length < 2) return 0;
    let len = 0; const cum = [0];
    for (let i = 0; i < e.x.length - 1; i++) { len += Math.hypot(e.x[i + 1] - e.x[i], e.z[i + 1] - e.z[i]); cum.push(len); }
    if (len < 8) return 0;
    const m = Math.max(3, Math.ceil(len / 20));
    let L = 0, R = 0;
    for (let j = 0; j < m; j++) {
      const d = len * (j + 0.5) / m;
      let i = 0; while (i < cum.length - 2 && cum[i + 1] < d) i++;
      const f = (d - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i]);
      const px = e.x[i] + (e.x[i + 1] - e.x[i]) * f, pz = e.z[i] + (e.z[i + 1] - e.z[i]) * f;
      let tx = e.x[i + 1] - e.x[i], tz = e.z[i + 1] - e.z[i]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      let bl = 99, br = 99;
      const cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const ids = grid.get(key(cx + a, cz + b)); if (!ids) continue;
        for (const id of ids) {
          const eo = segE[id]; if (eo === ei) continue;
          const o = edges[eo], k2 = segI[id];
          const sx = o.x[k2 + 1] - o.x[k2], sz = o.z[k2 + 1] - o.z[k2], l2 = sx * sx + sz * sz, sl = Math.sqrt(l2);
          if (sl < 1e-6 || Math.abs((sx * tx + sz * tz) / sl) < 0.92) continue;
          let t = ((px - o.x[k2]) * sx + (pz - o.z[k2]) * sz) / l2; t = Math.max(0, Math.min(1, t));
          const qx = o.x[k2] + sx * t - px, qz = o.z[k2] + sz * t - pz, dd = Math.hypot(qx, qz);
          if (dd < 2.4 || dd > 11) continue;
          // rechts in Fahrtrichtung (x Ost, z Süd): (-tz, tx)
          if (tx * qz - tz * qx > 0) br = Math.min(br, dd); else bl = Math.min(bl, dd);
        }
      }
      if (bl < 99) L++; if (br < 99) R++;
    }
    const fl = L / m, fr = R / m;
    if (fl >= 0.35 && fr < 0.2) return 1;
    if (fr >= 0.35 && fl < 0.2) return -1;
    return 0;
  });
}

export function packTransit(prep, built, roadIndexOf) {
  const rules = dirRules(prep.edges);
  const rails = prep.edges.map((e, idx) => {
    e.idx = idx;
    const n = e.x.length;
    const pts = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pts[i * 3] = e.x[i]; pts[i * 3 + 1] = e.h[i] + railTop(e); pts[i * 3 + 2] = e.z[i]; }
    // Bahnübergänge (Gleis kreuzt Straße auf gleicher Höhe): x, z, halbe Straßenbreite
    const cr = [];
    if (e.kind <= 1 && !e.emb && !e.zone) for (const c of e.cross || []) cr.push(c.x, c.z, c.w);
    return { pts, keyA: e.keyA, keyB: e.keyB, clipA: e.clipA, clipB: e.clipB, kind: e.kind, tunnel: e.tunnel ? 1 : 0, bridge: e.bridge ? 1 : 0, service: e.service ? 1 : 0, diesel: e.dsl ? 1 : 0, emb: e.emb ? 1 : 0, speed: e.zone ? 7 : SPEED[e.kind], latAcc: LATACC[e.kind], dirRule: rules[idx], cross: Float32Array.from(cr) };
  });
  const stops = built.stops.filter(s => s.edge.idx !== undefined).map(s => ({ edge: s.edge.idx, s: s.s, kind: s.kind, name: s.name, len: s.len }));
  const bus = built.busStops.map(b => ({ edge: roadIndexOf(b.edge), s: b.s, dir: b.dir, name: b.name })).filter(b => b.edge >= 0);
  // Abstellgleise mit Platz für einen Zug
  const stab = [];
  for (const e of prep.yards) {
    if (e.kind === 2 || e.len < 48 || e.bridge || stab.length > 70) continue; const n = e.x.length, pts = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pts[i * 3] = e.x[i]; pts[i * 3 + 1] = e.h[i] + railTop(e); pts[i * 3 + 2] = e.z[i]; }
    stab.push({ pts, len: e.len, kind: e.kind, free: Float32Array.from(e.cross.flatMap(c => [c.x, c.z, c.w])) });
  }
  return { rails, stops, bus, stab, gates: new Float32Array(built.gates) };
}
