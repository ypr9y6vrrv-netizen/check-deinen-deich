// Prozedurale Texturen für Fahrzeugdetails (einmal erzeugt, von allen Autos geteilt):
// Wabengitter, Carbon-Köper, Kennzeichen, Kontaktschatten, Lichthof
import * as THREE from 'three';

const hasDOM = typeof document !== 'undefined';
const CACHE = {};
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function finish(cv, o = {}) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); }
  t.anisotropy = o.aniso ?? 4;
  return t;
}

// Wabengitter (spitze Sechsecke), kachelbar; Zellradius 9 mm bei Texturkoordinaten in Metern
export function honeycombTexture() {
  if (CACHE.honey || !hasDOM) return CACHE.honey || null;
  const R = 36.95, W = 128, H = Math.round(3 * R);
  const cv = canvas(W, H), ctx = cv.getContext('2d');
  ctx.fillStyle = '#7a7d82'; ctx.fillRect(0, 0, W, H);
  const dx = Math.sqrt(3) * R, hexR = R * 0.8;
  for (let row = -1; row <= 3; row++) for (let col = -1; col <= 2; col++) {
    const cx = col * dx + (row & 1 ? dx / 2 : 0), cy = row * 1.5 * R;
    const g = ctx.createRadialGradient(cx, cy - hexR * 0.3, hexR * 0.1, cx, cy, hexR);
    g.addColorStop(0, '#0b0b0c'); g.addColorStop(1, '#1d1e20');
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; ctx.lineTo(cx + Math.cos(a) * hexR, cy + Math.sin(a) * hexR); }
    ctx.closePath(); ctx.fill();
  }
  const R_m = 0.009;
  return (CACHE.honey = finish(cv, { repeat: [1 / (2 * Math.sqrt(3) * R_m), 1 / (3 * R_m)] }));
}

// Carbon im 2×2-Köper: Faserbündel abwechselnd quer und längs, diagonal versetzt; Bündel 4 mm
export function carbonTexture() {
  if (CACHE.carbon || !hasDOM) return CACHE.carbon || null;
  const N = 128, n = 8, c = N / n;
  const cv = canvas(N, N), ctx = cv.getContext('2d');
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const horiz = ((i + j) >> 1) % 2 === 0;
    const x = i * c, y = j * c;
    const g = horiz ? ctx.createLinearGradient(x, y, x, y + c) : ctx.createLinearGradient(x, y, x + c, y);
    g.addColorStop(0, horiz ? '#1a1b1d' : '#252629'); g.addColorStop(0.5, horiz ? '#2c2d31' : '#3a3c40'); g.addColorStop(1, horiz ? '#18191b' : '#222326');
    ctx.fillStyle = g; ctx.fillRect(x, y, c, c);
    // feine Fasern
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1;
    for (let k = 2; k < c; k += 3) { ctx.beginPath(); if (horiz) { ctx.moveTo(x, y + k); ctx.lineTo(x + c, y + k); } else { ctx.moveTo(x + k, y); ctx.lineTo(x + k, y + c); } ctx.stroke(); }
  }
  const tile = n * 0.004;
  return (CACHE.carbon = finish(cv, { repeat: [1 / tile, 1 / tile], aniso: 8 }));
}

// Kennzeichen (EU-Format mit blauem Band), fiktive Beschriftung
export function plateTexture(text = 'HH·WF 2026') {
  const key = 'plate:' + text;
  if (CACHE[key] || !hasDOM) return CACHE[key] || null;
  const W = 520, H = 112, cv = canvas(W, H), ctx = cv.getContext('2d');
  ctx.fillStyle = '#f4f4f0'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 5; ctx.strokeRect(4, 4, W - 8, H - 8);
  ctx.fillStyle = '#123a9c'; ctx.fillRect(6, 6, 46, H - 12);
  ctx.fillStyle = '#f4d100';
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; ctx.beginPath(); ctx.arc(29 + Math.cos(a) * 14, 34 + Math.sin(a) * 14, 2.2, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 30px Arial, Helvetica, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('D', 29, 82);
  ctx.fillStyle = '#111111'; ctx.font = 'bold 76px "Arial Narrow", Arial, Helvetica, sans-serif';
  ctx.fillText(text, 286, 60, W - 80);
  return (CACHE[key] = finish(cv, { aniso: 8 }));
}

// Kontaktschatten: weiche Abdunklung unter der Karosserie und dunklere Flecken unter den Reifen.
// Ebene der Größe sx × sz (Mitte 0), Räder als [x, z, Breite]
export function contactShadowTexture(sx, sz, halfW, halfL, wheels) {
  if (!hasDOM) return null;
  const NX = 96, NZ = Math.max(96, Math.round(96 * sz / sx));
  const cv = canvas(NX, NZ), ctx = cv.getContext('2d'), img = ctx.createImageData(NX, NZ);
  const rad = Math.min(0.45, halfW * 0.5);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = ((i + 0.5) / NX - 0.5) * sx, z = ((j + 0.5) / NZ - 0.5) * sz;
    // Abstand zum abgerundeten Rechteck (negativ innen)
    const qx = Math.abs(x) - (halfW - rad), qz = Math.abs(z) - (halfL - rad);
    const d = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - rad;
    let a = 0.62 * (1 - sm(-0.45, 0.32, d));
    for (const [wx, wz, ww] of wheels) {
      const e = ((x - wx) / (ww * 0.62)) ** 2 + ((z - wz) / 0.3) ** 2;
      a = 1 - (1 - a) * (1 - 0.85 * Math.exp(-e * 1.6));
    }
    const k = (j * NX + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = 0;
    img.data[k + 3] = Math.round(Math.min(1, a) * 255);
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

// Kontaktschatten-Ebene für ein Fahrzeug der Breite W zwischen zF und zR (Fahrzeugkoordinaten),
// Räder als [x, z, Breite]; liefert Geometrie und Material (auch für InstancedMesh) oder null ohne DOM
export function contactShadowParts(W, zF, zR, wheels = [], y = 0.012) {
  const zc = (zF + zR) / 2, sx = W + 0.55, sz = zR - zF + 0.75;
  const tex = contactShadowTexture(sx, sz, W / 2 - 0.06, (zR - zF) / 2 - 0.12, wheels.map(([x, z, w]) => [x, z - zc, w]));
  if (!tex) return null;
  const geo = new THREE.PlaneGeometry(sx, sz).rotateX(-Math.PI / 2).translate(0, y, zc);
  const mat = new THREE.MeshBasicMaterial({ color: 0x000000, map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  return { geo, mat };
}
export function contactShadowMesh(W, zF, zR, wheels, y) {
  const p = contactShadowParts(W, zF, zR, wheels, y);
  if (!p) return null;
  const m = new THREE.Mesh(p.geo, p.mat);
  m.renderOrder = 1; m.userData.contactShadow = true;
  return m;
}

// Lichthof (radial, für additive Lichtschimmer an Scheinwerfern und Rückleuchten)
export function glowTexture() {
  if (CACHE.glow || !hasDOM) return CACHE.glow || null;
  const N = 128, cv = canvas(N, N), ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,255,255,0.75)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.22)'); g.addColorStop(0.7, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, N, N);
  return (CACHE.glow = finish(cv, { aniso: 1 }));
}
