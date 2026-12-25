// Navi: Routenband auf der Fahrbahn (die nächsten ~650 m, mit wandernden Pfeilen) und Zielsäule
import * as THREE from 'three';
import { hdrGlow } from '../env/glow.js';
import { patchNearer } from '../world/surfaces.js';
import { RouteMatch, joins } from './match.js';
import { laneLine } from './lane.js';

const AHEAD = 650;       // m sichtbar voraus
const SPARE = 160;       // m Vorrat: so weit fährt der Wagen, bis die Linie neu gebildet wird
const MAXN = 420;        // Querschnitte höchstens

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

  hide() { this.mesh.visible = false; this.beacon.visible = false; this.line = null; this.lastKey = ''; this.id = 0; }

  // Linie für die Strecke ab pd neu bilden: Route auf die gebauten Fahrbahnen legen (match.js), Spur und Höhe daraus ableiten (lane.js)
  _build(R, pd, world, lht) {
    const M = this.match && this.match.world === world ? this.match : (this.match = new RouteMatch(world)), w0 = Math.max(0, pd - 48), w1 = Math.min(R.len, pd + AHEAD + SPARE), C = w1 - w0 > 3 ? M.chain(R, w0, w1) : [], L = C.length ? laneLine(world, R, C, lht ? -1 : 1) : null;
    this.line = L; this.id = R.id; this.s = R.s; this.lht = lht; this.rev = world.graph.rev; this.w0 = w0; this.w1 = w1; this.chain = C; this.own = new Set(); this.ownE = new Set(); this.age = 0;
    for (const P of C) if (P.e) { this.own.add(P.e.id * 2 + (P.dir > 0 ? 1 : 0)); this.ownE.add(P.e); }
    if (!L) return;
    // Wo die Straße (noch) nicht gebaut ist, endet die Linie weich, statt über die Wiese zu laufen
    const n = L.n = Math.min(L.n, MAXN), A = L.a = new Float32Array(n), ds = L.len / Math.max(1, n - 1); let k = 1e9; for (let i = n - 1; i >= 0; i--) { k = L.ok[i] ? k + ds : 0; A[i] = Math.min(1, k / 45); } k = 1e9; for (let i = 0; i < n; i++) { k = L.ok[i] ? k + ds : 0; A[i] = Math.min(A[i], k / 12, 1); }
    this.lastKey = '';
  }
  // Gehört die Fahrbahn e zur Route? Ist die Route an der Stelle pd auf gebauten Straßen? Führt e (Richtung dir) bald auf sie?
  owns(e) { return !!this.ownE && this.ownE.has(e); }
  covers(R, pd) { return !!this.line && this.id === R.id && this.chain.some(P => P.e && P.d0 <= pd + 15 && P.d1 >= pd - 15); }
  joins(graph, e, dir, max) { return !!this.own && joins(graph, e, dir, this.own, max); }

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
    // Linie neu bilden: neue Route, Vorrat aufgebraucht, zurückversetzt oder Kacheln dazugekommen (höchstens dreimal je Sekunde)
    this.age = (this.age || 0) + dt; lht = !!lht;
    if (this.id !== R.id || this.s !== R.s || this.lht !== lht || pd < this.w0 + 14 && this.w0 > 0 || pd + AHEAD > this.w1 && this.w1 < R.len || (this.rev !== world.graph.rev && this.age > 0.33) || (!this.line && this.age > 0.5)) this._build(R, pd, world, lht);
    const L = this.line; if (!L || L.n < 2) { this.mesh.visible = false; return; }
    const key = origin.x + ':' + origin.z, moved = key !== this.lastKey; if (!moved && Math.abs(pd - this.lastPd) < 1.5) return;
    const N = L.n, C = this.col;
    if (moved) {
      this.lastKey = key; const P = this.pos, UV = this.uv, W = 1.15;
      for (let q = 0; q < N; q++) {
        const a = q ? q - 1 : 0, b = q < N - 1 ? q + 1 : q; let tx = L.x[b] - L.x[a], tz = L.z[b] - L.z[a]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
        for (let s = 0; s < 2; s++) { const sx = s ? W : -W, v = q * 2 + s; P[v * 3] = L.x[q] - tz * sx - origin.x; P[v * 3 + 1] = (s ? L.yr[q] : L.yl[q]) + 0.14; P[v * 3 + 2] = L.z[q] + tx * sx - origin.z; UV[v * 2] = s; UV[v * 2 + 1] = -L.d[q] / 7; }
      }
      this.geo.attributes.position.needsUpdate = true; this.geo.attributes.uv.needsUpdate = true; this.geo.setDrawRange(0, (N - 1) * 6);
    }
    this.lastPd = pd; const end = pd + AHEAD, stop = end >= R.len;   // am Ziel läuft die Linie bis zum Ende durch
    for (let q = 0; q < N; q++) {
      const d = L.d[q], fade = (stop ? 1 : Math.min(1, Math.max(0, (end - d) / 140 + 0.05))) * Math.min(1, Math.max(0, (d - pd + 6) / 10)) * L.a[q] * 0.85;
      for (let v = q * 2; v < q * 2 + 2; v++) { C[v * 4] = C[v * 4 + 1] = C[v * 4 + 2] = 1; C[v * 4 + 3] = d > end ? 0 : fade; }
    }
    this.geo.attributes.color.needsUpdate = true;
    this.mesh.visible = true;
  }
}
