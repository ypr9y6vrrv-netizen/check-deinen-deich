// Beschriftete Schilder: Läden, Tankstellen mit Preistafel, Parkplätze, Straßennamen, Ortstafeln, Wegweiser und Verkehrszeichen.
// Ein gemeinsamer Atlas, in den nur die Schilder rund um die Kamera gezeichnet werden (nach und nach, das Unnötige wird überschrieben);
// dargestellt als eine einzige Instanzliste. Schilder stehen je Kachel in tile.signs: { x, y, z, nx, nz, w, h, t, bg, fg, k, s?, two? }.
import * as THREE from 'three';
import { SURF_NIGHT } from './surfaces.js';
import { TUN } from './tunnelmat.js';

const FONT = '"Arial Narrow", "Helvetica Neue", Arial, "Liberation Sans", sans-serif', SANS = 'Arial, "Helvetica Neue", "Liberation Sans", sans-serif';
// Felder des Atlas (bei 2048 px Kantenlänge): Breite, Höhe, erste Zeile, Spalten, Reihen
const CLS = { L: [256, 256, 0, 8, 2], T: [256, 64, 512, 8, 10], X: [512, 48, 1152, 4, 12], S: [64, 64, 1728, 32, 2], D: [192, 48, 1856, 10, 4] };
const klass = (s) => s.k === 'price' || s.k === 'O' || s.k === 'A' ? 'L' : s.k === 'Z' && s.w / s.h > 1.7 ? 'D' : s.k === 'P' || s.k === 'Z' ? 'S' : s.k === 'N' ? 'D' : s.w / s.h < 2.2 ? 'L' : s.w / s.h > 7 ? 'X' : 'T';
// Leuchten bei Nacht je Art: beleuchtete Werbung stark, Verkehrszeichen nur als Rückstrahler
const GLOW = { T: 1.05, price: 1.25, P: 0.3, Z: 0.26, N: 0.16, O: 0.2, A: 0.42 };
const BLUE = '#14499a', AB = '#0f56a8', RED = '#c1121c', YEL = '#f7ba0b';

// ---------------------------------------------------------------- Zeichnen (Einheiten: cm auf dem Schild)
function box(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// Text mittig in ein Feld setzen: so groß wie möglich, höchstens size; schmaler gestaucht statt winzig
function put(c, t, x, y, maxW, size, { font = SANS, weight = 'bold', align = 'center', min = 0.62 } = {}) {
  c.font = `${weight} ${size}px ${font}`; c.textBaseline = 'middle'; const w = c.measureText(t).width || 1; let q = Math.min(1, maxW / w), sx = 1; if (q < 1) { sx = Math.max(min, q); size *= Math.min(1, q / sx); c.font = `${weight} ${size}px ${font}`; }
  c.save(); c.translate(x, y); c.scale(sx, 1); c.textAlign = align; c.fillText(t, 0, 0); c.restore(); return size;
}
const lines2 = (t) => { const p = t.split(' '); if (p.length < 2) return [t]; let best = null; for (let i = 1; i < p.length; i++) { const a = p.slice(0, i).join(' '), b = p.slice(i).join(' '), m = Math.max(a.length, b.length); if (!best || m < best.m) best = { m, l: [a, b] }; } return best.l; };
const rnd = (s, k) => { const v = Math.sin((s || 0) * 12.9898 + k * 78.233 + 4.1) * 43758.5453; return v - Math.floor(v); };

// Kraftstoffpreise (erfunden, je Tankstelle fest): [Sorte, Preis, Hochzahl]
export function prices(s, land) {
  const a = rnd(s, 1), b = rnd(s, 2);
  if (land === 'us') return [['Regular', (2.89 + a * 0.7).toFixed(2), '9'], ['Plus', (3.39 + a * 0.7).toFixed(2), '9'], ['Premium', (3.79 + a * 0.8).toFixed(2), '9'], ['Diesel', (3.59 + b * 0.6).toFixed(2), '9']];
  if (land === 'uk') return [['Unleaded', (131 + Math.round(a * 9)).toString(), '.9'], ['Super', (144 + Math.round(a * 11)).toString(), '.9'], ['Diesel', (138 + Math.round(b * 9)).toString(), '.9']];
  if (land === 'jp') return [['High-Octane', String(176 + Math.round(a * 12)), ''], ['Regular', String(165 + Math.round(a * 12)), ''], ['Diesel', String(145 + Math.round(b * 12)), '']];
  const e = 1.62 + Math.round(a * 14) / 100, f = (v) => v.toFixed(2).replace('.', ',');
  return land === 'de' ? [['Super E10', f(e), '9'], ['Super E5', f(e + 0.06), '9'], ['Diesel', f(e - 0.13 + Math.round(b * 8) / 100), '9'], ['LPG', f(0.98 + Math.round(b * 9) / 100), '9']] : [['E10', f(e + 0.04), '9'], ['E5', f(e + 0.12), '9'], ['B7', f(e - 0.04 + Math.round(b * 8) / 100), '9']];
}

// Zeichnet ein Schild in c (W × H cm). Ecken bleiben durchsichtig, wenn das Schild nicht rechteckig ist.
export function drawSign(c, s, land = 'de') {
  const W = s.w * 100, H = s.h * 100, k = s.k; c.lineJoin = 'round';
  if (k === 'Z') return zeichen(c, s, land);
  if (k === 'P') {
    c.fillStyle = s.bg; box(c, 0, 0, W, H, W * 0.08); c.fill(); c.strokeStyle = s.fg; c.lineWidth = W * 0.035; box(c, W * 0.04, H * 0.04, W * 0.92, H * 0.92, W * 0.06); c.stroke();
    c.fillStyle = s.fg; put(c, s.t, W / 2, H * 0.535, W * 0.8, H * (s.t.length > 2 ? 0.42 : 0.8)); return;
  }
  if (k === 'price') {
    c.fillStyle = s.bg; c.fillRect(0, 0, W, H); c.fillStyle = s.fg; put(c, s.t, W / 2, H * 0.115, W * 0.86, H * 0.105, { font: FONT });
    const P = prices(s.s, land), y0 = H * 0.235, rh = Math.min(H * 0.165, H * 0.62 / P.length);
    P.forEach(([n, p, e], i) => {
      const y = y0 + i * rh; c.fillStyle = '#0c0d0f'; c.fillRect(W * 0.06, y, W * 0.88, rh * 0.93); c.fillStyle = '#e9ecef'; put(c, n, W * 0.1, y + rh * 0.24, W * 0.8, rh * 0.27, { align: 'left', weight: 'bold' });
      c.fillStyle = n === 'Diesel' || n === 'B7' ? '#ffd23a' : '#f5f7ff'; const z = rh * 0.56; put(c, p, W * (e.length > 1 ? 0.72 : 0.8), y + rh * 0.66, W * 0.6, z, { align: 'right', font: 'Consolas, "DejaVu Sans Mono", "Courier New", monospace' }); if (e) put(c, e, W * (e.length > 1 ? 0.73 : 0.81), y + rh * 0.56, W * 0.2, z * 0.6, { align: 'left' });
    });
    c.fillStyle = s.fg; const y = y0 + P.length * rh + (H - y0 - P.length * rh) / 2; put(c, rnd(s.s, 5) < 0.6 ? '24 h' : 'SHOP', W / 2, y, W * 0.7, Math.min(H * 0.07, (H - y0 - P.length * rh) * 0.7)); return;
  }
  if (k === 'N') {   // Straßenname
    const st = land === 'us' ? ['#0b6b45', '#ffffff', '#ffffff'] : land === 'uk' ? ['#fbfbf6', '#111111', '#111111'] : land === 'de' ? (s.bg ? [s.bg, s.fg, s.fg] : ['#fbfbf8', '#141414', '#141414']) : ['#1a4796', '#ffffff', '#ffffff'];
    c.fillStyle = st[0]; box(c, 0, 0, W, H, H * 0.1); c.fill(); c.strokeStyle = st[2]; c.lineWidth = H * 0.035; box(c, H * 0.06, H * 0.06, W - H * 0.12, H * 0.88, H * 0.07); c.stroke(); c.fillStyle = st[1]; put(c, land === 'uk' ? s.t.toUpperCase() : s.t, W / 2, H * 0.54, W - H * 0.45, H * 0.62, { font: FONT, min: 0.55 }); return;
  }
  if (k === 'O') {   // Ortstafel (end: Ortsende): Deutschland gelb, USA grün, sonst weiß mit rotem Rand
    const [grd, rim, ink, rw] = land === 'de' ? [YEL, '#111', '#111', 0.018] : land === 'us' ? ['#0b6b45', '#fff', '#fff', 0.02] : land === 'uk' ? ['#fbfbf8', '#111', '#111', 0.02] : ['#fbfbf8', RED, '#111', 0.05];
    c.fillStyle = grd; box(c, 0, 0, W, H, H * 0.05); c.fill(); c.strokeStyle = rim; c.lineWidth = H * rw; box(c, H * 0.035, H * 0.035, W - H * 0.07, H * 0.93, H * 0.04); c.stroke(); c.fillStyle = ink; const L = s.t.length > 13 ? lines2(s.t) : [s.t], u = s.u || '';
    if (s.end) { put(c, u || s.t, W / 2, H * 0.27, W * 0.86, H * 0.2); c.fillRect(H * 0.05, H * 0.485, W - H * 0.1, H * 0.018); put(c, s.t, W / 2, H * 0.74, W * 0.86, H * 0.22); c.strokeStyle = RED; c.lineWidth = H * 0.035; c.beginPath(); c.moveTo(H * 0.08, H * 0.94); c.lineTo(W - H * 0.08, H * 0.54); c.stroke(); return; }
    L.forEach((t, i) => put(c, t, W / 2, H * (L.length > 1 ? 0.25 + i * 0.25 : u ? 0.36 : 0.5), W * 0.88, H * (L.length > 1 ? 0.21 : 0.27))); if (u) put(c, u, W / 2, H * 0.78, W * 0.84, H * 0.13, { weight: 'normal' }); return;
  }
  if (k === 'A') {   // Wegweiser auf Fernstraßen: s.l Zeilen, s.a Pfeil (1 rechts ab, 0 geradeaus, −1 links ab), s.n Nummer
    const us = land === 'us', bg = s.bg || (us ? '#0b6b45' : AB), ink = bg === YEL ? '#141414' : '#fff'; c.fillStyle = bg; box(c, 0, 0, W, H, H * 0.05); c.fill(); c.strokeStyle = ink; c.lineWidth = H * 0.014; box(c, H * 0.03, H * 0.03, W - H * 0.06, H * 0.94, H * 0.04); c.stroke(); c.fillStyle = ink; const L = s.l || [s.t], n = L.length + (s.n ? 1 : 0), rh = H * 0.86 / Math.max(2, n), aw = s.a === undefined ? 0 : Math.min(W * 0.26, H * 0.4); let y = H * 0.07 + rh / 2 + (Math.max(2, n) - n) * rh / 2;
    if (s.n) { const nw = Math.min(W * 0.4, rh * 0.5 * Math.max(2, s.n.length)); c.fillStyle = ink; box(c, W * 0.06, y - rh * 0.36, nw, rh * 0.72, rh * 0.12); c.fill(); c.fillStyle = bg; put(c, s.n, W * 0.06 + nw / 2, y + rh * 0.03, nw * 0.86, rh * 0.56); c.fillStyle = ink; y += rh; }
    for (const t of L) { put(c, t, W * 0.06, y, W * 0.9 - aw, Math.min(rh * 0.66, H * 0.22), { align: 'left', font: FONT, min: 0.7 }); y += rh; }
    if (aw) { c.save(); c.translate(W - aw * 0.62, H * 0.6); c.rotate(s.a > 0 ? Math.PI / 4 : s.a < 0 ? -Math.PI / 4 : 0); const u = aw * 0.36; c.beginPath(); c.moveTo(0, -u * 1.25); c.lineTo(u * 0.85, -u * 0.2); c.lineTo(u * 0.28, -u * 0.2); c.lineTo(u * 0.28, u * 1.2); c.lineTo(-u * 0.28, u * 1.2); c.lineTo(-u * 0.28, -u * 0.2); c.lineTo(-u * 0.85, -u * 0.2); c.closePath(); c.fill(); c.restore(); } return;
  }
  // Ladenschild
  c.fillStyle = s.bg; c.fillRect(0, 0, W, H); c.fillStyle = s.fg;
  if (W / H < 2.2 && s.t.length > 7 && s.t.includes(' ')) lines2(s.t).forEach((t, i) => put(c, t, W / 2, H * (0.33 + i * 0.36), W * 0.88, H * 0.3)); else put(c, s.t, W / 2, H * 0.53, W - H * 0.35, H * (W / H < 2.2 ? 0.36 : 0.66), { font: s.t.length > 12 ? FONT : SANS });
}

// Verkehrszeichen auf 100 × 100: '205' Vorfahrt gewähren, '206' Halt, '306' Vorfahrtstraße, '274-50' Tempo, '350' Überweg, '215' Kreisverkehr, '267' Einfahrt verboten, '330'/'333' Autobahn
function zeichen(c, s, land) {
  c.save(); c.scale(s.w, s.h); const [z, n] = s.t.split('-'), us = land === 'us', poly = (p) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo : c.moveTo).call(c, q[0], q[1])); c.closePath(); c.fill(); }, disc = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  if (z === '205') { c.fillStyle = '#fff'; poly([[1, 7], [99, 7], [50, 93]]); c.fillStyle = RED; poly([[4, 9], [96, 9], [50, 89]]); c.fillStyle = '#fff'; poly([[21, 19], [79, 19], [50, 69]]); if (us) { c.fillStyle = RED; put(c, 'YIELD', 50, 30, 40, 14); } }
  else if (z === '206') { const o = (r) => Array.from({ length: 8 }, (_, i) => [50 + r * Math.cos((i + 0.5) * Math.PI / 4), 50 + r * Math.sin((i + 0.5) * Math.PI / 4)]); c.fillStyle = '#fff'; poly(o(52)); c.fillStyle = RED; poly(o(48)); c.fillStyle = '#fff'; put(c, land === 'jp' ? '止まれ' : 'STOP', 50, 52, 80, 34, { font: FONT }); }
  else if (z === '306') { c.fillStyle = '#fff'; poly([[50, 1], [99, 50], [50, 99], [1, 50]]); c.fillStyle = '#1a1a1a'; poly([[50, 4], [96, 50], [50, 96], [4, 50]]); c.fillStyle = '#fff'; poly([[50, 6.5], [93.5, 50], [50, 93.5], [6.5, 50]]); c.fillStyle = YEL; poly([[50, 24], [76, 50], [50, 76], [24, 50]]); }
  else if (z === '274') {
    if (us) { c.fillStyle = '#fff'; box(c, 14, 1, 72, 98, 6); c.fill(); c.strokeStyle = '#111'; c.lineWidth = 2; box(c, 17, 4, 66, 92, 4); c.stroke(); c.fillStyle = '#111'; put(c, 'SPEED', 50, 17, 58, 17); put(c, 'LIMIT', 50, 34, 58, 17); put(c, n, 50, 69, 58, 52); }
    else { c.fillStyle = '#fff'; disc(50, 50, 49.5); c.fillStyle = RED; disc(50, 50, 48); c.fillStyle = '#fff'; disc(50, 50, 38); c.fillStyle = '#111'; put(c, n, 50, 52, 60, n.length > 2 ? 40 : 50, { font: FONT }); }
  }
  else if (z === '282') { c.fillStyle = '#fff'; disc(50, 50, 49); c.strokeStyle = '#222'; c.lineWidth = 3; for (const o of [-16, -8, 0, 8, 16]) { c.beginPath(); c.moveTo(20 + o, 82 + o * 0.2); c.lineTo(80 + o * 0.6, 18 + o * 0.6); c.stroke(); } }
  else if (z === '267') { c.fillStyle = '#fff'; disc(50, 50, 49.5); c.fillStyle = RED; disc(50, 50, 47.5); c.fillStyle = '#fff'; c.fillRect(16, 41, 68, 18); }
  else if (z === '215') { c.fillStyle = '#fff'; disc(50, 50, 49.5); c.fillStyle = BLUE; disc(50, 50, 47.5); c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 9; for (let i = 0; i < 3; i++) { const a = i * 2.0944 - 0.3; c.beginPath(); c.arc(50, 50, 25, a, a + 1.25); c.stroke(); const e = a - 0.12, x = 50 + 25 * Math.cos(e), y = 50 + 25 * Math.sin(e), tx = Math.sin(e), ty = -Math.cos(e); poly([[x + tx * 13, y + ty * 13], [x + ty * 11, y - tx * 11], [x - ty * 11, y + tx * 11]]); } }
  else if (z === '350') { c.fillStyle = '#fff'; box(c, 1, 1, 98, 98, 8); c.fill(); c.fillStyle = us ? '#e8c500' : BLUE; box(c, 3, 3, 94, 94, 7); c.fill(); c.fillStyle = '#fff'; poly([[50, 14], [90, 84], [10, 84]]); c.fillStyle = '#111'; for (const x of [22, 36, 50, 64]) poly([[x, 80], [x + 8, 80], [x + 6 + (50 - x) * 0.1, 68], [x + 1 + (50 - x) * 0.1, 68]]); disc(50, 31, 4.6); c.strokeStyle = '#111'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(50, 40); c.lineTo(50, 53); c.lineTo(41, 67); c.moveTo(50, 53); c.lineTo(59, 67); c.moveTo(50, 42); c.lineTo(41, 50); c.moveTo(50, 42); c.lineTo(60, 49); c.stroke(); c.lineCap = 'butt'; }
  else if (z === '330' || z === '333') { c.fillStyle = '#fff'; box(c, 1, 1, 98, 98, 8); c.fill(); c.fillStyle = BLUE; box(c, 3, 3, 94, 94, 7); c.fill(); c.fillStyle = '#fff'; poly([[44, 14], [47, 14], [40, 88], [18, 88]]); poly([[53, 14], [56, 14], [82, 88], [60, 88]]); c.fillRect(14, 38, 72, 7); c.fillStyle = BLUE; c.fillRect(46, 38, 8, 7); if (z === '333') { c.strokeStyle = RED; c.lineWidth = 8; c.beginPath(); c.moveTo(12, 88); c.lineTo(88, 12); c.stroke(); } }
  else if (z === '222') { c.fillStyle = '#fff'; disc(50, 50, 49.5); c.fillStyle = BLUE; disc(50, 50, 47.5); c.save(); c.translate(50, 50); c.rotate(Math.PI / 4); c.fillStyle = '#fff'; poly([[36, 0], [12, -20], [12, -7], [-32, -7], [-32, 7], [12, 7], [12, 20]]); c.restore(); }
  else if (z === 'notausgang') {   // laufender Mensch zur Tür, Pfeil
    c.scale(1 / s.w, 1 / s.h); const W = s.w * 100, H = s.h * 100, u = H / 42; c.fillStyle = '#00783e'; c.fillRect(0, 0, W, H); c.scale(u, u); c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.fillRect(8, 6, 17, 31); c.fillStyle = '#00783e'; c.fillRect(10, 8, 13, 29); c.fillStyle = '#fff'; disc(25, 11, 3.2); c.lineWidth = 4.6; c.beginPath(); c.moveTo(23, 17); c.lineTo(20, 25); c.stroke(); c.lineWidth = 2.9; c.beginPath(); c.moveTo(20, 25); c.lineTo(26, 29); c.lineTo(26, 36); c.moveTo(20, 25); c.lineTo(16, 31); c.lineTo(10, 32); c.moveTo(23, 17); c.lineTo(17, 18); c.lineTo(14, 22); c.moveTo(24, 17); c.lineTo(28, 21); c.lineTo(32, 20); c.stroke();
    poly([[46, 17], [62, 17], [62, 9], [76, 21], [62, 33], [62, 25], [46, 25]]);
  }
  else if (z === 'tunnel') {   // Zeichen 327 mit Länge
    c.fillStyle = '#fff'; box(c, 1, 1, 98, 98, 6); c.fill(); c.fillStyle = BLUE; box(c, 3.5, 3, 93, 94, 5); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(20, 66); c.lineTo(20, 38); c.arc(50, 38, 30, Math.PI, 0); c.lineTo(80, 66); c.closePath(); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.moveTo(28, 66); c.lineTo(28, 40); c.arc(50, 40, 22, Math.PI, 0); c.lineTo(72, 66); c.closePath(); c.fill(); c.fillStyle = '#fff'; poly([[46, 42], [54, 42], [66, 66], [34, 66]]); c.fillStyle = '#fff'; put(c, +n >= 1000 ? (n / 1000).toFixed(1).replace('.', land === 'us' || land === 'uk' ? '.' : ',') + ' km' : n + ' m', 50, 83, 84, 22);
  }
  else if (z === 'zone') {   // Tempo-30-Zone
    c.fillStyle = '#fff'; box(c, 1, 1, 98, 98, 6); c.fill(); c.strokeStyle = '#222'; c.lineWidth = 1.6; box(c, 3.5, 3.5, 93, 93, 5); c.stroke(); c.save(); c.translate(50, 38); c.scale(1, s.w / s.h); c.fillStyle = RED; disc(0, 0, 35); c.fillStyle = '#fff'; disc(0, 0, 27); c.restore(); c.fillStyle = '#111'; put(c, n, 50, 39.5, 44, 30, { font: FONT }); put(c, 'ZONE', 50, 84, 80, 19);
  }
  else if (z === 'bake') { c.fillStyle = BLUE; c.fillRect(0, 0, 100, 100); c.fillStyle = '#fff'; const m = +n; for (let i = 0; i < m; i++) { const y = 50 + (i - (m - 1) / 2) * 30; poly([[0, y + 13], [100, y - 11], [100, y + 1], [0, y + 25]]); } c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(2.5, 1.5, 95, 97); }
  else if (z === 'ausfahrt') { const f = us ? '#0b6b45' : AB; c.fillStyle = f; box(c, 0, 0, 100, 100, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.4; box(c, 3, 5, 94, 90, 5); c.stroke(); c.fillStyle = '#fff'; put(c, us ? 'EXIT' : land === 'de' ? 'Ausfahrt' : land === 'uk' ? 'Exit' : 'Exit', 38, 54, 58, 34); c.save(); c.translate(82, 52); c.rotate(Math.PI / 5); poly([[0, -34], [11, -6], [-11, -6]]); c.fillRect(-3.4, -8, 6.8, 38); c.restore(); }
  else if (z === '220') { c.fillStyle = '#fff'; box(c, 0, 0, 100, 100, 6); c.fill(); c.fillStyle = BLUE; box(c, 1.6, 4, 96.8, 92, 5); c.fill(); c.fillStyle = '#fff'; poly([[7, 24], [74, 24], [74, 8], [96, 50], [74, 92], [74, 76], [7, 76]]); c.fillStyle = '#111'; put(c, land === 'de' ? 'Einbahnstraße' : 'ONE WAY', 44, 53, 68, 34, { font: FONT }); }
  else { c.fillStyle = s.bg || BLUE; box(c, 1, 1, 98, 98, 8); c.fill(); c.strokeStyle = s.fg || '#fff'; c.lineWidth = 3; box(c, 4.5, 5.5, 91, 89, 6); c.stroke(); c.fillStyle = s.fg || '#fff'; put(c, s.t, 50, 53, 82, 62); }
  c.restore();
}

// ---------------------------------------------------------------- Darstellung
export class Signs {
  constructor(scene, world, renderer) {
    this.world = world; this.renderer = renderer; this.enabled = true; this.range = 210; this.cap = 340; this.dirty = true; this.at = { x: 1e9, z: 1e9 }; this.ref = { x: 0, z: 0 }; this.stamp = 0; this.sel = []; this.todo = []; this.slots = new Map(); this.count = 0;
    this.scale = Math.min(1, (renderer.capabilities.maxTextureSize || 4096) / 2048); this._atlas();
    // Vorderseite mit Bild, Rückseite grau mit demselben Umriss, Kanten in der Grundfarbe
    const g = new THREE.BufferGeometry(), P = [], N = [], U = [], B = [], I = []; const quad = (p, n, uv, b) => { const o = P.length / 3; for (let i = 0; i < 4; i++) { P.push(...p[i]); N.push(...n); U.push(...uv[i]); B.push(b); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }, h = 0.5, e = [[0.5, 0.03], [0.5, 0.03], [0.5, 0.03], [0.5, 0.03]];
    quad([[-h, -h, 0], [h, -h, 0], [h, h, 0], [-h, h, 0]], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], 0); quad([[h, -h, -1], [-h, -h, -1], [-h, h, -1], [h, h, -1]], [0, 0, -1], [[1, 0], [0, 0], [0, 1], [1, 1]], 1);
    quad([[h, -h, 0], [h, -h, -1], [h, h, -1], [h, h, 0]], [1, 0, 0], e, 0); quad([[-h, -h, -1], [-h, -h, 0], [-h, h, 0], [-h, h, -1]], [-1, 0, 0], e, 0); quad([[-h, h, 0], [h, h, 0], [h, h, -1], [-h, h, -1]], [0, 1, 0], e, 0); quad([[-h, -h, -1], [h, -h, -1], [h, -h, 0], [-h, -h, 0]], [0, -1, 0], e, 0);
    const A = (k, v, s) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), s)); A('position', P, 3); A('normal', N, 3); A('uv', U, 2); A('aBack', B, 1); g.setIndex(I);
    this.aRect = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4); this.aGlow = new THREE.InstancedBufferAttribute(new Float32Array(this.cap), 1); this.aRect.setUsage(THREE.DynamicDrawUsage); this.aGlow.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aRect', this.aRect); g.setAttribute('aGlow', this.aGlow);
    const m = this.mat = new THREE.MeshLambertMaterial({ map: this.atlas, alphaTest: 0.5 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uSignNight = SURF_NIGHT; sh.uniforms.uSignTun = TUN;
      sh.vertexShader = 'attribute vec4 aRect; attribute float aGlow, aBack; varying float vSGlow, vSBack;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = aRect.xy + uv * aRect.zw; vSGlow = aGlow; vSBack = aBack;');
      sh.fragmentShader = 'uniform float uSignNight, uSignTun; varying float vSGlow, vSBack;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.21, 0.22), vSBack);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * (1.0 - vSBack) * (vSGlow > 1.99 ? (vSGlow - 2.0) * uSignTun : vSGlow * uSignNight);   // ab 2: dauernd beleuchtet (Tunnel)');
    };
    this.mesh = new THREE.InstancedMesh(g, m, this.cap); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.receiveShadow = true; scene.add(this.mesh);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(); this._up = new THREE.Vector3(0, 1, 0);
    world.on('tileAdded', () => { this.dirty = true; }); world.on('tileRemoved', () => { this.dirty = true; });
  }

  _atlas() {
    const N = this.N = 2048 * this.scale, t = this.atlas = new THREE.DataTexture(null, N, N, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.source.dataReady = false; t.needsUpdate = true;   // nur Speicher anlegen, die Schilder kommen einzeln hinein
    this.free = {}; this.stage = {};
    for (const k in CLS) { const [w, h, y0, nx, ny] = CLS[k].map((v, i) => i < 3 ? v * this.scale : v), L = this.free[k] = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) L.push({ k, x: i * w, y: y0 + j * h, w, h, key: null, used: 0, ready: false }); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const T = new THREE.CanvasTexture(cv); this.stage[k] = { cv, c: cv.getContext('2d', { willReadFrequently: true }), T, reg: new THREE.Box2(new THREE.Vector2(0, 0), new THREE.Vector2(w, h)) }; }
  }

  // Schilder rund um die Kamera aussuchen und ihnen Felder im Atlas geben
  _select(cx, cz) {
    this.at.x = cx; this.at.z = cz; this.ref.x = Math.round(cx); this.ref.z = Math.round(cz); this.dirty = false; const R = this.range, L = []; this.stamp++;
    for (const t of this.world.tiles.values()) { if (t.state !== 'ready' || !t.signs || cx < t.ox - R || cz < t.oz - R || cx > t.ox + t.size + R || cz > t.oz + t.size + R) continue; const x = cx - t.ox, z = cz - t.oz; for (const s of t.signs) { const dx = s.x - x, dz = s.z - z, d = dx * dx + dz * dz, r = s.w * s.h > 3 ? R * 1.5 : s.k === 'P' || s.k === 'Z' || s.k === 'N' ? R * 0.6 : R; if (d < r * r) L.push({ d, s, t, slot: null }); } }
    L.sort((a, b) => a.d - b.d); if (L.length > this.cap) L.length = this.cap;
    for (const q of L) {
      const s = q.s, k = klass(s), key = s._key || (s._key = `${s.k}|${s.t}|${s.l ? s.l.join('/') : ''}|${s.n || ''}|${s.a ?? ''}|${s.bg}|${s.fg}|${s.u || ''}|${s.end ? 1 : 0}|${s.k === 'price' ? s.s : ''}|${q.t.land}|${k === 'T' || k === 'X' ? Math.round(s.w / s.h * 2) : ''}`); let f = this.slots.get(key);
      if (!f) { let b = null; for (const o of this.free[k]) if (o.used < this.stamp && (!b || o.used < b.used)) b = o; if (!b) continue; if (b.key) this.slots.delete(b.key); b.key = key; b.ready = false; b.s = s; b.land = q.t.land; this.slots.set(key, b); this.todo.push(b); f = b; }
      f.used = this.stamp; q.slot = f;
    }
    this.sel = L;
  }
  _paint(n) {
    let done = 0; const L = this.todo; while (L.length && done < n) {
      const f = L.shift(); if (f.ready) continue; const S = this.stage[f.k], c = S.c; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, f.w, f.h); c.setTransform(f.w / (f.s.w * 100), 0, 0, f.h / (f.s.h * 100), 0, 0); drawSign(c, f.s, f.land || 'eu'); f.ready = true; done++;
      this.atlas.generateMipmaps = done >= n || !L.some(o => !o.ready); this._p2 = this._p2 || new THREE.Vector2(); this.renderer.copyTextureToTexture(S.T, this.atlas, S.reg, this._p2.set(f.x, f.y));
    } return done;
  }
  _fill() {
    let n = 0; const M = this.mesh.instanceMatrix.array, R = this.aRect.array, G = this.aGlow.array, N = this.N, e = 0.6 / N;
    const add = (q, s, f, nx, nz, off) => { if (n >= this.cap) return; const th = s.k === 'T' ? 0.07 : 0.025; this._q.setFromAxisAngle(this._up, Math.atan2(nx, nz)); this._p.set(s.x + q.t.ox - this.ref.x + nx * off, s.y, s.z + q.t.oz - this.ref.z + nz * off); this._m.compose(this._p, this._q, this._s.set(s.w, s.h, th)).toArray(M, n * 16); R[n * 4] = f.x / N + e; R[n * 4 + 1] = (f.y + f.h) / N - e; R[n * 4 + 2] = f.w / N - 2 * e; R[n * 4 + 3] = -f.h / N + 2 * e; G[n] = s.hell ? 2 + s.hell : GLOW[s.k] || 0; n++; };
    for (const q of this.sel) { const f = q.slot, s = q.s; if (!f || !f.ready) continue; add(q, s, f, s.nx, s.nz, 0.012); if (s.two) add(q, s, f, -s.nx, -s.nz, 0.15); }
    this.count = n; this.mesh.count = n; this.mesh.visible = n > 0; if (n) { this.mesh.instanceMatrix.needsUpdate = true; this.aRect.needsUpdate = true; this.aGlow.needsUpdate = true; }
  }

  update(x, z, origin, cam) {
    if (!this.enabled) { this.mesh.visible = false; return; } let cx = x, cz = z; if (cam) { const a = cam.position.x + origin.x, b = cam.position.z + origin.z; if (Math.hypot(a - x, b - z) < 600) { cx = a; cz = b; } }
    if (this.dirty || Math.hypot(cx - this.at.x, cz - this.at.z) > 9) { this._select(cx, cz); this._new = true; } if (this.todo.length && this._paint(5)) this._new = true;
    if (this._new) { this._fill(); this._new = false; } this.mesh.position.set(this.ref.x - origin.x, 0, this.ref.z - origin.z);
  }
}
