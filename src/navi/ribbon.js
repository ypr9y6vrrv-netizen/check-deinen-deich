// Navi: Routenband auf der Fahrbahn (die nächsten ~650 m, mit wandernden Pfeilen) und Zielsäule
import * as THREE from 'three';
import { hdrGlow } from '../env/glow.js';
import { patchNearer } from '../world/surfaces.js';

const STEP = 3;          // m zwischen zwei Querschnitten
const AHEAD = 650;       // m sichtbar voraus
const MAXN = Math.ceil((AHEAD + 30) / STEP) + 4;
const LANE_W = { motorway: 3.75, trunk: 3.6, primary: 3.4, secondary: 3.2, tertiary: 3.0, minor: 2.6, service: 2.6, track: 0 };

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
    const offs = [];
    const pts = [];
    for (let d = d0; d <= d1 + 0.01 && k < MAXN; d += STEP, k++) {
      while (i < n - 2 && cum[i + 1] < d) i++;
      const l = cum[i + 1] - cum[i], t = l > 0 ? Math.min(1, Math.max(0, (d - cum[i]) / l)) : 0;
      const x = R.wx[i] + (R.wx[i + 1] - R.wx[i]) * t, z = R.wz[i] + (R.wz[i + 1] - R.wz[i]) * t;
      let tx = R.wx[i + 1] - R.wx[i], tz = R.wz[i + 1] - R.wz[i];
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      while (si < R.segs.length - 1 && R.segs[si].d1 < d) si++;
      const sg = R.segs[si];
      const off = sg.oneway || sg.ramp ? 0 : (LANE_W[sg.cls] || 3) * 0.5;
      offs.push(off); pts.push(x, z, tx, tz);
    }
    const N = k;
    // Querversatz glätten (Übergänge Einbahn ↔ Gegenverkehr), Tangenten glätten (Kurven ohne Knicke)
    const side = lht ? -1 : 1;
    const W = 1.15;
    for (let q = 0; q < N; q++) {
      let so = 0, sn = 0, stx = 0, stz = 0;
      for (let r = -3; r <= 3; r++) { const j = Math.min(N - 1, Math.max(0, q + r)); so += offs[j]; sn++; stx += pts[j * 4 + 2]; stz += pts[j * 4 + 3]; }
      const off = so / sn * side;
      const tl = Math.hypot(stx, stz) || 1;
      const tx = stx / tl, tz = stz / tl;
      const nx = -tz, nz = tx;   // rechts der Fahrtrichtung
      const cx = pts[q * 4] + nx * off, cz = pts[q * 4 + 1] + nz * off;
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
