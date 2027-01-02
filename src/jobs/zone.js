// Ladezone am Straßenrand: gelb gestreifte Fläche auf dem rechten Fahrstreifen, Schild mit dem Namen der Firma und schwebender Pfeil
import * as THREE from 'three';
import { laneOffset } from '../shared/roadclasses.js';

const LANG = 26;
function streifen() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = 'rgba(255,204,0,.16)'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,204,0,.8)'; g.beginPath(); for (const o of [-64, 0, 64]) { g.moveTo(o, 64); g.lineTo(o + 20, 64); g.lineTo(o + 84, 0); g.lineTo(o + 64, 0); } g.fill(); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function tafel(f, ph) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 384; const g = c.getContext('2d'), lum = parseInt(f.farbe.slice(1, 3), 16) * 0.3 + parseInt(f.farbe.slice(3, 5), 16) * 0.59 + parseInt(f.farbe.slice(5, 7), 16) * 0.11; g.fillStyle = f.farbe; g.fillRect(0, 0, 768, 384); g.fillStyle = lum > 150 ? '#14171a' : '#ffffff'; g.textAlign = 'center';
  let s = 120; do { g.font = `700 ${s}px "Barlow Semi Condensed", "Arial Narrow", sans-serif`; s -= 4; } while (g.measureText(f.name).width > 700); g.fillText(f.name, 384, 150); g.font = '500 54px "Barlow", "Segoe UI", sans-serif'; g.fillText(f.art, 384, 222); g.fillStyle = '#ffcc00'; g.fillRect(0, 268, 768, 116); g.fillStyle = '#15181a'; g.font = '700 74px "Barlow Semi Condensed", "Arial Narrow", sans-serif'; g.fillText(ph === 'hin' ? 'WARENAUSGANG' : 'WARENANNAHME', 384, 352);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export class Zone {
  // Passende Straße beim Punkt: keine Autobahn, Brücke, kein Tunnel; null, solange die Kachel dort noch fehlt
  static suchen(app, x, z, f, ph) {
    const W = app.world, t = W.tileAt(x, z); if (!t || t.state !== 'ready') return null; const gut = (e, min) => e.cls !== 'motorway' && e.cls !== 'trunk' && !e.ramp && e.brunnel !== 'tunnel' && e.brunnel !== 'bridge' && e.cls !== 'track' && e.cls !== 'raceway' && e.len > min;
    const r = W.nearestRoad(x, z, 140, e => gut(e, 45) && e.cls !== 'service') || W.nearestRoad(x, z, 250, e => gut(e, 30)); return r ? new Zone(app, r, f, ph) : null;
  }
  constructor(app, r, f, ph) {
    const e = r.e, W = app.world; this.app = app; this.ph = ph; this.s = W.s; const L = Math.min(LANG, e.len - 8), m = Math.max(L / 2 + 4, Math.min(e.len - L / 2 - 4, r.along)), dir = e.oneway === -1 ? -1 : 1, seite = e.tile && e.tile.lht ? -1 : 1, lat = laneOffset(e, Math.max(0, e.lanes - 1)) * seite * dir, hw = 1.55, pos = [], uv = [], ix = [], q = {};
    e.sample(m, q); const nx = -q.tz, nz = q.tx; this.x = q.x + nx * lat; this.z = q.z + nz * lat; this.y = q.y; const O = { x: this.x, z: this.z }, n = 14;
    for (let i = 0; i <= n; i++) { e.sample(m - L / 2 + L * i / n, q); for (const k of [-1, 1]) { const o = lat + k * hw, px = q.x - q.tz * o, pz = q.z + q.tx * o, g = W.groundAt(px, pz, q.y + 0.6, {}, e); pos.push(px - O.x, (g.known ? g.h : q.y) + 0.045, pz - O.z); uv.push((k + 1) / 2 * hw, L * i / n / 2); } if (i) { const a = i * 2 - 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); this.group = new THREE.Group();
    const M = (o) => new THREE.MeshBasicMaterial(o); const fl = new THREE.Mesh(geo, M({ map: streifen(), transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); fl.renderOrder = 3; this.group.add(fl);
    // Schild am Rand hinter dem Bordstein, quer zur Straße, beidseitig lesbar
    e.sample(Math.min(e.len - 1, m + L / 2), q); const o = (e.width / 2 + 2.2) * seite * dir, sx = q.x - q.tz * o, sz = q.z + q.tx * o, g = W.groundAt(sx, sz, q.y + 1, {}), sy = g.known ? g.h : q.y, S = new THREE.Group(); S.position.set(sx - O.x, sy, sz - O.z); S.rotation.y = Math.atan2(-q.tx * dir, -q.tz * dir);
    const grau = new THREE.MeshStandardMaterial({ color: 0x6b7176, roughness: 0.5, metalness: 0.6 }), karte = tafel(f, ph); for (const x of [-1.35, 1.35]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.1, 10).translate(x, 2.05, 0), grau); p.castShadow = true; S.add(p); }
    const k = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.6, 0.1).translate(0, 3.3, 0), grau); k.castShadow = true; S.add(k); for (const r2 of [0, Math.PI]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(3.04, 1.52).translate(0, 3.3, 0.056).rotateY(r2), M({ map: karte })); p.material.color.setScalar(0.9); S.add(p); } this.group.add(S);
    this.pfeil = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.9, 4).rotateX(Math.PI), M({ color: 0xffcc00, transparent: true, opacity: 0.85 })); this.pfeil.position.y = 7; this.group.add(this.pfeil); app.scene.add(this.group); this.group.visible = false;
  }
  render(o, cam, t) {
    this.group.visible = this.app.started; this.group.position.set(this.x - o.x, 0, this.z - o.z); this.pfeil.position.y = this.y + 7.2 + Math.sin(t * 2.4) * 0.5; this.pfeil.rotation.y = t * 1.4; const d = Math.hypot(cam.position.x - this.group.position.x, cam.position.z - this.group.position.z); this.pfeil.scale.setScalar(Math.max(1, Math.min(5, d / 90)));
  }
  dispose() { this.app.scene.remove(this.group); this.group.traverse(q => { if (q.geometry) q.geometry.dispose(); if (q.material) { if (q.material.map) q.material.map.dispose(); q.material.dispose(); } }); }
}
