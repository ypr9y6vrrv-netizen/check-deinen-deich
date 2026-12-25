// Navi: Routenband auf der Fahrbahn (die nächsten ~650 m, mit wandernden Pfeilen) und Zielsäule
import * as THREE from 'three';
import { hdrGlow } from '../env/glow.js';
import { patchNearer } from '../world/surfaces.js';

const STEP = 3;          // m zwischen zwei Querschnitten
const AHEAD = 650;       // m sichtbar voraus
const MAXN = Math.ceil((AHEAD + 30) / STEP) + 4;
const LANE_W = { motorway: 3.75, trunk: 3.6, primary: 3.4, secondary: 3.2, tertiary: 3.0, minor: 2.6, service: 2.6, track: 0 };
const SNAP = 10, CELL = 32;   // m: so weit darf die Route von der gebauten Fahrbahn abweichen
const grids = new WeakMap();  // Kantenliste einer Kachel → Raster ihrer Abschnitte

function gridOf(edges) {
  let g = grids.get(edges); if (g) return g;
  grids.set(edges, g = new Map());
  for (const e of edges) {
    const p = e.pts;
    for (let i = 0; i < e.n - 1; i++) {
      const x0 = Math.min(p[i * 3], p[i * 3 + 3]) - SNAP, x1 = Math.max(p[i * 3], p[i * 3 + 3]) + SNAP, z0 = Math.min(p[i * 3 + 2], p[i * 3 + 5]) - SNAP, z1 = Math.max(p[i * 3 + 2], p[i * 3 + 5]) + SNAP;
      for (let a = Math.floor(x0 / CELL); a <= Math.floor(x1 / CELL); a++) for (let b = Math.floor(z0 / CELL); b <= Math.floor(z1 / CELL); b++) { const k = a * 65536 + b; let l = g.get(k); if (!l) g.set(k, l = []); l.push(e, i); }
    }
  }
  return g;
}

// Passenden Abschnitt der gebauten Straße zum Routenpunkt (x, z) mit Fahrtrichtung (tx, tz): Lage der rechten Spur (lht: linken) oder null
function laneAt(world, x, z, tx, tz, sg, side, out) {
  let best = Infinity;
  const k = Math.floor(x / CELL) * 65536 + Math.floor(z / CELL);
  for (const t of world.tiles.values()) {
    if (t.state !== 'ready' || !t.edges || x < t.ox - 40 || z < t.oz - 40 || x > t.ox + t.size + 40 || z > t.oz + t.size + 40) continue;
    const l = gridOf(t.edges).get(k); if (!l) continue;
    for (let j = 0; j < l.length; j += 2) {
      const e = l[j], i = l[j + 1], p = e.pts, ax = p[i * 3], az = p[i * 3 + 2], dx = p[i * 3 + 3] - ax, dz = p[i * 3 + 5] - az, len = Math.hypot(dx, dz);
      if (len < 0.01) continue;
      let ux = dx / len, uz = dz / len; const dot = ux * tx + uz * tz; if (Math.abs(dot) < 0.7) continue;
      if (e.oneway && e.oneway * dot < 0) continue;
      let q = ((x - ax) * dx + (z - az) * dz) / (len * len); q = q < 0 ? 0 : q > 1 ? 1 : q;
      const px = ax + dx * q, pz = az + dz * q, d = Math.hypot(px - x, pz - z); if (d > SNAP) continue;
      const score = d + (1 - Math.abs(dot)) * 8 + (e.cls !== sg.cls ? 3 : 0) + ((e.brunnel || '') !== (sg.brunnel || '') ? 5 : 0);
      if (score >= best) continue; best = score;
      if (dot < 0) { ux = -ux; uz = -uz; }
      // rechte Spur: bei Gegenverkehr die Mitte der eigenen Hälfte, auf der Einbahn die Mitte der äußersten Spur
      const lane = e.laneW || (e.width / Math.max(1, e.lanes || (e.oneway ? 1 : 2)));
      const off = (e.oneway ? Math.max(0, (e.width - lane) / 2) : e.width / 4) * side;
      out.x = px - uz * off; out.z = pz + ux * off;
    }
  }
  return best < Infinity;
}

function chevronTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 64, 128);
  // Grundfläche leicht deckend, darin zwei helle Winkelpfeile (zeigen in Fahrtrichtung = +v)
  g.fillStyle = 'rgba(255,255,255,0.38)';
  g.fillRect(0, 0, 64, 128);
  g.strokeStyle = 'rgba(255,255,255,1)';
  g.lineWidth = 11; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const y0 of [24, 88]) { g.beginPath(); g.moveTo(10, y0 + 22); g.lineTo(32, y0); g.lineTo(54, y0 + 22); g.stroke(); }
  // Ränder kräftiger
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.fillRect(0, 0, 5, 128); g.fillRect(59, 0, 5, 128);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.flipY = false;
  return t;
}

export class RouteRibbon {
  constructor(scene) {
    this.scene = scene;
    const g = this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(MAXN * 2 * 3);
    this.uv = new Float32Array(MAXN * 2 * 2);
    this.col = new Float32Array(MAXN * 2 * 4);
    const idx = [];
    for (let i = 0; i < MAXN - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    this.tex = chevronTexture();
    this.mat = patchNearer(new THREE.MeshBasicMaterial({
      map: this.tex, color: new THREE.Color(0.25, 0.72, 1.0), vertexColors: true, transparent: true, depthWrite: false,
      side: THREE.DoubleSide, toneMapped: false, fog: true,
    }), 0.003);
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.visible = false;
    scene.add(this.mesh);
    // Zielsäule
    const bg = new THREE.CylinderGeometry(1.6, 1.6, 240, 20, 1, true);
    bg.translate(0, 120, 0);
    const bc = new Float32Array(bg.attributes.position.count * 4);
    for (let i = 0; i < bg.attributes.position.count; i++) {
      const y = bg.attributes.position.getY(i);
      bc[i * 4] = 1; bc[i * 4 + 1] = 1; bc[i * 4 + 2] = 1; bc[i * 4 + 3] = y < 1 ? 0.85 : 0;
    }
    bg.setAttribute('color', new THREE.BufferAttribute(bc, 4));
    this.beacon = new THREE.Mesh(bg, hdrGlow(new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.8, 1.0), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })));
    this.beacon.visible = false;
    this.beacon.frustumCulled = false;
    scene.add(this.beacon);
    this.t = 0;
    this.lastKey = '';
    this._g = {};
  }

  hide() { this.mesh.visible = false; this.beacon.visible = false; this.lastKey = ''; }

  // R: { wx, wz, cum, segs, len }, pd: Position entlang der Route (m), lht: Linksverkehr
  update(dt, R, pd, world, origin, carY, lht, show) {
    this.t += dt;
    this.tex.offset.y = (this.t * 0.9) % 1;   // Pfeile wandern in Fahrtrichtung
    if (!R || !show) { this.hide(); return; }
    // Zielsäule (sichtbar bis 4 km)
    const n = R.wx.length;
    const dx = R.wx[n - 1], dz = R.wz[n - 1];
    const remain = R.len - pd;
    if (remain < 4000) {
      const g = world.groundAt(dx, dz, carY + 30, this._g);
      this.beacon.position.set(dx - origin.x, g.known ? g.h : carY, dz - origin.z);
      this.beacon.material.opacity = Math.min(0.9, 0.35 + remain / 3000);
      this.beacon.visible = true;
    } else this.beacon.visible = false;
    // Band nur neu bauen, wenn sich etwas Wesentliches geändert hat (höchstens ~10× pro Sekunde)
    const key = origin.x + ':' + origin.z + ':' + R.id;
    this.age = (this.age || 0) + dt;
    if (key === this.lastKey && (Math.abs(pd - this.lastPd) < 2 || this.age < 0.1)) return;
    this.lastKey = key; this.lastPd = pd; this.age = 0;
    const d0 = Math.max(0, pd - 14), d1 = Math.min(R.len, pd + AHEAD);
    if (d1 - d0 < 4) { this.mesh.visible = false; return; }
    const cum = R.cum;
    // Startindex per Binärsuche
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= d0) lo = m; else hi = m; }
    let si = 0;
    while (si < R.segs.length - 1 && R.segs[si].d1 < d0) si++;
    const P = this.pos, UV = this.uv, C = this.col;
    let k = 0, i = lo, yPrev = carY + 0.6;
    const side = lht ? -1 : 1, lane = {}, pts = [];
    for (let d = d0; d <= d1 + 0.01 && k < MAXN; d += STEP, k++) {
      while (i < n - 2 && cum[i + 1] < d) i++;
      const l = cum[i + 1] - cum[i], t = l > 0 ? Math.min(1, Math.max(0, (d - cum[i]) / l)) : 0;
      const x = R.wx[i] + (R.wx[i + 1] - R.wx[i]) * t, z = R.wz[i] + (R.wz[i + 1] - R.wz[i]) * t;
      let tx = R.wx[i + 1] - R.wx[i], tz = R.wz[i + 1] - R.wz[i];
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      while (si < R.segs.length - 1 && R.segs[si].d1 < d) si++;
      const sg = R.segs[si];
      // auf der gebauten Straße einrasten; wo (noch) keine geladen ist, wie bisher neben der Linie der Karte
      if (laneAt(world, x, z, tx, tz, sg, side, lane)) pts.push(lane.x, lane.z);
      else { const off = (sg.oneway || sg.ramp ? 0 : (LANE_W[sg.cls] || 3) * 0.5) * side; pts.push(x - tz * off, z + tx * off); }
    }
    const N = k;
    // Glätten (Übergänge zwischen Kanten, Abbiegen): gleitendes Mittel, an den Enden kürzer
    const W = 1.15, C2 = new Float64Array(N * 2);
    for (let q = 0; q < N; q++) {
      const h = Math.min(2, q, N - 1 - q); let sx = 0, sz = 0;
      for (let r = -h; r <= h; r++) { sx += pts[(q + r) * 2]; sz += pts[(q + r) * 2 + 1]; }
      C2[q * 2] = sx / (2 * h + 1); C2[q * 2 + 1] = sz / (2 * h + 1);
    }
    for (let q = 0; q < N; q++) {
      const a = Math.max(0, q - 1), b = Math.min(N - 1, q + 1);
      let tx = C2[b * 2] - C2[a * 2], tz = C2[b * 2 + 1] - C2[a * 2 + 1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const nx = -tz, nz = tx, cx = C2[q * 2], cz = C2[q * 2 + 1];
      const g = world.groundAt(cx, cz, yPrev + 0.8, this._g);
      const y = (g.known ? g.h : yPrev) + 0.14;
      yPrev = y - 0.14;
      const d = d0 + q * STEP;
      const fade = Math.min(1, (d1 - d) / 140 + 0.05) * Math.min(1, Math.max(0, (d - pd + 6) / 10));
      for (let s = 0; s < 2; s++) {
        const sx = s ? W : -W;
        const v = (q * 2 + s);
        P[v * 3] = cx + nx * sx - origin.x; P[v * 3 + 1] = y; P[v * 3 + 2] = cz + nz * sx - origin.z;
        UV[v * 2] = s; UV[v * 2 + 1] = -d / 7;
        C[v * 4] = 1; C[v * 4 + 1] = 1; C[v * 4 + 2] = 1; C[v * 4 + 3] = fade * 0.85;
      }
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.uv.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
    this.geo.setDrawRange(0, Math.max(0, (N - 1) * 6));
    this.mesh.visible = N > 1;
  }
}
