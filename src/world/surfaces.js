// Oberflächen der Weltgeometrie: ein Texturfeld (32 Ebenen) mit Fassaden, Erdgeschossen, Dächern und Belägen, gezeichnet
// beim Start. RGB = Farbe, A = Höhe: unter 0,2 Fensterglas · 0,2–0,45 Bauteile mit eigener Farbe (Rahmen, Türen, Schilder) ·
// darüber Wand (wird mit der Hausfarbe eingefärbt). Aus der Höhe entsteht das Relief (Fugen, Laibungen, Ziegel).
import * as THREE from 'three';
import { M, M_COUNT, M_SIZE, FACADE0 } from '../shared/surf.js';

const HW = 0.86, HF = 0.34, HG = 0.02;   // Höhe: Wand, Rahmen/Einbauteil, Glas

function noiseField(S, seed) {
  // kachelbares Wertrauschen (mehrere Stufen), 0..1
  let s = seed;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const out = new Float32Array(S * S);
  for (const [f, a] of [[4, 0.4], [8, 0.28], [16, 0.18], [32, 0.14]]) {
    const g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = R();
    for (let y = 0; y < S; y++) {
      const fy = y / S * f, iy = Math.floor(fy), ty = fy - iy, sy = ty * ty * (3 - 2 * ty), a0 = (iy % f) * f, a1 = ((iy + 1) % f) * f;
      for (let x = 0; x < S; x++) {
        const fx = x / S * f, ix = Math.floor(fx), tx = fx - ix, sx = tx * tx * (3 - 2 * tx), b0 = ix % f, b1 = (ix + 1) % f;
        out[y * S + x] += ((g[a0 + b0] * (1 - sx) + g[a0 + b1] * sx) * (1 - sy) + (g[a1 + b0] * (1 - sx) + g[a1 + b1] * sx) * sy) * a;
      }
    }
  }
  return out;
}

export function makeSurfaceArray(renderer, S = 512) {
  const k = S / 512;
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(k, 0, 0, k, 0, 0); return g; };
  const c = mk(), h = mk();
  const data = new Uint8Array(S * S * 4 * M_COUNT);
  const N1 = noiseField(S, 911);
  let seed = 1;
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const g8 = (v) => { const q = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${q},${q},${q})`; };
  const grey = (v, a) => { const q = Math.round(Math.max(0, Math.min(255, v))); return a === undefined ? `rgb(${q},${q},${q})` : `rgba(${q},${q},${q},${a})`; };
  // Rechteck in Farbe und Höhe
  const r = (x, y, w, hh, col, ht) => {
    if (col) { c.fillStyle = col; c.fillRect(x, y, w, hh); }
    if (ht !== undefined) { h.fillStyle = g8(ht); h.fillRect(x, y, w, hh); }
  };
  const shade = (x, y, w, hh, a) => { c.fillStyle = a > 0 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${-a})`; c.fillRect(x, y, w, hh); };
  const vgrad = (x, y, w, hh, a, b) => { const g = c.createLinearGradient(0, y, 0, y + hh); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x, y, w, hh); };

  // Glasscheibe: innen dunkel, oben heller (Himmel), Vorhänge und Möbelschatten nur angedeutet
  const pane = (x, y, w, hh, o) => {
    vgrad(x, y, w, hh, o.top || '#3b4853', o.bot || '#161b20');
    if (o.curtain) {
      const cc = o.curtain; c.globalAlpha = 0.75; c.fillStyle = cc;
      const cw = w * (0.18 + R() * 0.16);
      c.fillRect(x, y, cw, hh); if (R() < 0.6) c.fillRect(x + w - cw, y, cw, hh);
      c.globalAlpha = 0.28; c.fillRect(x, y, w, hh * 0.9); c.globalAlpha = 1;
    }
    h.fillStyle = g8(HG); h.fillRect(x, y, w, hh);
    shade(x, y, w, Math.min(5, hh * 0.12), 0.45);   // Schatten des Sturzes
  };
  // Fenster: Laibung, Rahmen, Flügel, Rollladen, Fensterbank
  const win = (x, y, w, hh, o = {}) => {
    const fr = o.frame || '#eeeeea', f = o.fw || 3.4, n = o.panes || 2, sill = o.sill === undefined ? '#b9b6b0' : o.sill;
    if (o.surround) r(x - o.sw, y - o.sw, w + 2 * o.sw, hh + 2 * o.sw, o.surround, o.sh || 0.95);
    r(x - 1.5, y - 1.5, w + 3, hh + 3, null, 0.5);
    shade(x - 2, y - 2, w + 4, hh + 4, 0.25);
    r(x, y, w, hh, fr, HF);
    const iw = (w - f * (n + 1)) / n, y1 = y + f, ih = hh - 2 * f;
    const cur = o.curtain === undefined ? (R() < 0.55 ? ['#d9d6cf', '#cfc4b2', '#c9cdd0'][Math.floor(R() * 3)] : null) : o.curtain;
    for (let q = 0; q < n; q++) {
      const px = x + f + q * (iw + f);
      if (o.transom) {
        const th = ih * o.transom;
        pane(px, y1, iw, th - f / 2, o); pane(px, y1 + th + f / 2, iw, ih - th - f / 2, { ...o, curtain: cur });
      } else pane(px, y1, iw, ih, { ...o, curtain: cur });
      if (o.bars) { c.fillStyle = fr; for (let b = 1; b <= o.bars; b++) { c.fillRect(px, y1 + ih * b / (o.bars + 1) - 1, iw, 2); h.fillStyle = g8(HF); h.fillRect(px, y1 + ih * b / (o.bars + 1) - 1, iw, 2); } }
    }
    const bl = o.blind === undefined ? (R() < 0.3 ? 0.2 + R() * 0.8 : 0) : o.blind;
    if (bl > 0) {
      const bh = ih * bl, bc = o.blindCol || ['#d5d3cd', '#c5c2ba', '#dcd9d2'][Math.floor(R() * 3)];
      r(x + f, y1, w - 2 * f, bh, bc, HF + 0.04);
      for (let q = 0; q < bh; q += 3.2) shade(x + f, y1 + q, w - 2 * f, 1, 0.16);
      shade(x + f, y1 + bh, w - 2 * f, 2.5, 0.35);
    }
    if (sill) { r(x - 3.5, y + hh, w + 7, 4, sill, 0.44); shade(x - 3.5, y + hh + 4, w + 7, 3, 0.22); }
  };
  const door = (x, y, w, hh, col, o = {}) => {
    shade(x - 3, y - 3, w + 6, hh + 3, 0.28); r(x - 1, y - 1, w + 2, hh + 1, null, 0.5);
    r(x, y, w, hh, o.frame || '#d8d6d0', HF); r(x + 3, y + 3, w - 6, hh - 3, col, HF - 0.03);
    if (o.glass) { pane(x + 3 + (w - 6) * 0.22, y + 9, (w - 6) * 0.56, hh * o.glass, { curtain: null }); }
    else { shade(x + 3 + (w - 6) * 0.15, y + 10, (w - 6) * 0.7, hh * 0.34, 0.12); shade(x + 3 + (w - 6) * 0.15, y + 10 + hh * 0.42, (w - 6) * 0.7, hh * 0.38, 0.12); }
    r(x + w - 10, y + hh * 0.52, 3, 9, '#cfcfcf');
    r(x - 6, y + hh - 2, w + 12, 4, '#a5a29b', 0.44);
  };
  const bricks = (y0, y1, bw, bh, amp, joint) => {
    for (let y = y0, q = 0; y < y1 - 0.01; y += bh, q++) {
      const off = q % 2 ? bw / 2 : 0;
      for (let x = -off; x < 512; x += bw) {
        const v = 208 + (R() - 0.5) * amp + (R() < 0.08 ? -34 : 0);
        c.fillStyle = `rgb(${Math.round(v + (R() - 0.5) * 14)},${Math.round(v)},${Math.round(v + (R() - 0.5) * 10)})`;
        c.fillRect(x, y, bw, bh);
      }
    }
    c.fillStyle = `rgba(250,248,240,${joint})`; h.fillStyle = g8(HW - 0.1);
    for (let y = y0, q = 0; y < y1 - 0.01; y += bh, q++) {
      c.fillRect(0, y, 512, Math.max(0.8, bh * 0.14)); h.fillRect(0, y, 512, Math.max(0.8, bh * 0.16));
      for (let x = q % 2 ? 0 : bw / 2; x < 512; x += bw) { c.fillRect(x, y, Math.max(0.8, bh * 0.14), bh); h.fillRect(x, y, Math.max(0.8, bh * 0.16), bh); }
    }
  };
  const plaster = (v = 236) => { r(0, 0, 512, 512, grey(v), HW); };
  // Schmutz: Laufspuren unter Fensterbänken, dunklere Zone unter Vorsprüngen
  const streaks = (n, a) => { for (let q = 0; q < n; q++) { const x = R() * 512, y = R() * 512, w = 1 + R() * 3, l = 20 + R() * 70; const g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, `rgba(60,55,45,${a})`); g.addColorStop(1, 'rgba(60,55,45,0)'); c.fillStyle = g; c.fillRect(x, y, w, l); } };

  const draw = {};
  // ---------------------------------------------------------------- Beläge
  draw[M.PLAIN] = () => { r(0, 0, 512, 512, grey(244), HW); return { n: 0.05, l: 0.1 }; };
  draw[M.CONCRETE] = () => {
    r(0, 0, 512, 512, grey(232), HW);
    for (const y of [0, 256]) { shade(0, y, 512, 2.5, 0.35); r(0, y, 512, 2.5, null, HW - 0.12); }
    for (const x of [0, 171, 342]) { shade(x, 0, 2, 512, 0.22); r(x, 0, 2, 512, null, HW - 0.1); }
    for (const x of [44, 128, 215, 298, 386, 470]) for (const y of [64, 192, 320, 448]) { c.fillStyle = 'rgba(30,30,30,0.4)'; c.beginPath(); c.arc(x, y, 3, 0, 6.283); c.fill(); }
    streaks(60, 0.12);
    return { n: 0.09, l: 0.22 };
  };
  draw[M.SLABS] = () => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 226 + (R() - 0.5) * 26; r(x * 64, y * 64, 64, 64, grey(v), HW + (R() - 0.5) * 0.05); }
    for (let q = 0; q < 8; q++) { c.fillStyle = 'rgba(40,38,34,0.62)'; c.fillRect(q * 64 - 1.4, 0, 2.8, 512); c.fillRect(0, q * 64 - 1.4, 512, 2.8); h.fillStyle = g8(HW - 0.2); h.fillRect(q * 64 - 1.6, 0, 3.2, 512); h.fillRect(0, q * 64 - 1.6, 512, 3.2); }
    for (let q = 0; q < 26; q++) { c.fillStyle = `rgba(50,48,44,${0.12 + R() * 0.2})`; c.beginPath(); c.arc(R() * 512, R() * 512, 1.5 + R() * 4, 0, 6.283); c.fill(); }
    return { n: 0.1, l: 0.16 };
  };
  draw[M.PAVERS] = () => {
    r(0, 0, 512, 512, grey(120), HW - 0.16);
    for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) {
      const v = 214 + (R() - 0.5) * 44, x0 = x * 64 + (y % 2 ? 32 : 0);
      r(x0 + 1.6, y * 32 + 1.6, 60.8, 28.8, `rgb(${Math.round(v)},${Math.round(v - 3)},${Math.round(v - 8)})`, HW + (R() - 0.5) * 0.04);
      if (x === -1 && y % 2) r(x0 + 512 + 1.6, y * 32 + 1.6, 60.8, 28.8, grey(v), HW);
    }
    return { n: 0.12, l: 0.14 };
  };
  draw[M.ASPHALT] = () => {
    r(0, 0, 512, 512, grey(196), HW);
    for (let q = 0; q < 9000; q++) { const v = R(); c.fillStyle = v < 0.45 ? `rgba(255,252,244,${0.1 + R() * 0.3})` : `rgba(20,20,22,${0.1 + R() * 0.28})`; const w = 1 + R() * 2.4; c.fillRect(R() * 512, R() * 512, w, w * (0.6 + R() * 0.6)); }
    return { n: 0.22, l: 0.1 };
  };
  draw[M.GRAVEL] = () => {
    r(0, 0, 512, 512, '#8d8579', HW - 0.25);
    for (let q = 0; q < 5200; q++) {
      const x = R() * 512, y = R() * 512, a = 2 + R() * 5, b = a * (0.55 + R() * 0.4), v = 130 + R() * 105, t = R() * 14;
      for (const [ox, oy] of [[0, 0], [x > 500 ? -512 : 0, y > 500 ? -512 : 0]]) {
        c.fillStyle = `rgb(${Math.round(v)},${Math.round(v - t * 0.5)},${Math.round(v - t)})`; c.beginPath(); c.ellipse(x + ox, y + oy, a, b, R() * 3, 0, 6.283); c.fill();
        h.fillStyle = g8(HW - 0.15 + R() * 0.25); h.beginPath(); h.ellipse(x + ox, y + oy, a, b, 0, 0, 6.283); h.fill();
        if (x <= 500 && y <= 500) break;
      }
    }
    return { n: 0.1, l: 0.1 };
  };
  draw[M.BRICK] = () => { r(0, 0, 512, 512, null, HW); bricks(0, 512, 64, 512 / 24, 46, 0.55); return { n: 0.1, l: 0.14 }; };
  draw[M.WOOD] = () => {
    for (let x = 0; x < 512; x += 32) {
      const v = 205 + (R() - 0.5) * 50; r(x, 0, 32, 512, `rgb(${Math.round(v)},${Math.round(v - 6)},${Math.round(v - 14)})`, HW);
      for (let q = 0; q < 14; q++) shade(x + 2 + R() * 28, 0, 0.8 + R(), 512, 0.05 + R() * 0.12);
      if (R() < 0.6) { c.fillStyle = 'rgba(50,30,15,0.4)'; c.beginPath(); c.ellipse(x + 8 + R() * 16, R() * 512, 2.5, 4.5, 0, 0, 6.283); c.fill(); }
      shade(x, 0, 2.5, 512, 0.6); r(x, 0, 2.5, 512, null, HW - 0.3);
    }
    return { n: 0.08, l: 0.12 };
  };
  draw[M.LEAVES] = () => {
    r(0, 0, 512, 512, '#22301a', HW - 0.45);
    for (let q = 0; q < 6500; q++) {
      const x = R() * 512, y = R() * 512, a = 3.5 + R() * 5, l = 0.55 + (q / 6500) * 0.75 + (R() - 0.5) * 0.3, t = R() * 6.283;
      const col = `rgb(${Math.round(92 * l)},${Math.round(122 * l)},${Math.round(54 * l)})`, ht = g8(HW - 0.4 + 0.4 * q / 6500);
      for (const ox of x < 8 ? [0, 512] : x > 504 ? [0, -512] : [0]) for (const oy of y < 8 ? [0, 512] : y > 504 ? [0, -512] : [0]) {
        c.fillStyle = col; c.beginPath(); c.ellipse(x + ox, y + oy, a, a * 0.55, t, 0, 6.283); c.fill();
        h.fillStyle = ht; h.beginPath(); h.ellipse(x + ox, y + oy, a, a * 0.55, t, 0, 6.283); h.fill();
      }
    }
    return { n: 0.1, l: 0.12 };
  };
  draw[M.METAL] = () => { r(0, 0, 512, 512, grey(234), HW); for (let q = 0; q < 260; q++) shade(R() * 512, R() * 512, 20 + R() * 120, 0.8, R() < 0.5 ? 0.05 : -0.08); streaks(24, 0.08); return { n: 0.03, l: 0.1 }; };
  draw[M.TILES] = () => {
    // Dachpfannen: 8 je Reihe (30 cm), 7 Reihen (34 cm); gewölbt, untere Kante wirft Schatten
    const w = 64, hh = 512 / 7;
    for (let y = 0; y < 7; y++) for (let x = 0; x < 8; x++) {
      const v = 208 + (R() - 0.5) * 40 + (R() < 0.07 ? -36 : 0), x0 = x * w, y0 = y * hh;
      const g = c.createLinearGradient(x0, 0, x0 + w, 0);
      g.addColorStop(0, grey(v * 0.62)); g.addColorStop(0.16, grey(v * 0.9)); g.addColorStop(0.42, grey(v * 1.1)); g.addColorStop(0.75, grey(v * 0.96)); g.addColorStop(1, grey(v * 0.7));
      c.fillStyle = g; c.fillRect(x0, y0, w, hh);
      const g2 = h.createLinearGradient(x0, 0, x0 + w, 0);
      g2.addColorStop(0, g8(0.55)); g2.addColorStop(0.42, g8(0.98)); g2.addColorStop(1, g8(0.58)); h.fillStyle = g2; h.fillRect(x0, y0, w, hh);
    }
    for (let y = 0; y < 7; y++) { const y0 = y * hh; vgrad(0, y0, 512, 12, 'rgba(0,0,0,0.62)', 'rgba(0,0,0,0)'); shade(0, y0 + hh - 4, 512, 3, -0.18); h.fillStyle = 'rgba(0,0,0,0.35)'; h.fillRect(0, y0, 512, 5); }
    return { n: 0.09, l: 0.22 };
  };
  draw[M.FLATROOF] = () => {
    r(0, 0, 512, 512, grey(206), HW);
    for (let q = 0; q < 5000; q++) { c.fillStyle = R() < 0.5 ? `rgba(255,255,250,${0.1 + R() * 0.25})` : `rgba(30,30,30,${0.08 + R() * 0.22})`; const w = 1 + R() * 2; c.fillRect(R() * 512, R() * 512, w, w); }
    for (let x = 0; x < 512; x += 85.33) { shade(x, 0, 3, 512, 0.24); shade(x + 3, 0, 2, 512, -0.1); }
    for (let q = 0; q < 7; q++) { const x = 60 + R() * 390, y = 60 + R() * 390, a = 24 + R() * 40; const g = c.createRadialGradient(x, y, 0, x, y, a); g.addColorStop(0, 'rgba(40,40,42,0.32)'); g.addColorStop(1, 'rgba(40,40,42,0)'); c.fillStyle = g; c.fillRect(x - a, y - a, 2 * a, 2 * a); }
    return { n: 0.1, l: 0.24 };
  };
  draw[M.SEAM] = () => {
    r(0, 0, 512, 512, grey(222), HW - 0.05);
    for (let x = 0; x < 512; x += 102.4) { r(x, 0, 8, 512, grey(238), 0.99); shade(x + 8, 0, 5, 512, 0.32); shade(x - 2, 0, 2, 512, 0.18); }
    streaks(40, 0.12); return { n: 0.03, l: 0.14 };
  };
  draw[M.SLATE] = () => {
    for (let y = 0; y < 16; y++) for (let x = -1; x < 10; x++) { const v = 200 + (R() - 0.5) * 66; r(x * 51.2 + (y % 2 ? 25.6 : 0), y * 32, 51.2, 32, grey(v), HW + (R() - 0.5) * 0.12); }
    for (let y = 0; y < 16; y++) { shade(0, y * 32, 512, 4, 0.5); h.fillStyle = 'rgba(0,0,0,0.25)'; h.fillRect(0, y * 32, 512, 3); for (let x = 0; x < 10; x++) shade(x * 51.2 + (y % 2 ? 25.6 : 0), y * 32, 1.6, 32, 0.42); }
    return { n: 0.1, l: 0.16 };
  };
  draw[M.GRASS] = () => {
    r(0, 0, 512, 512, grey(150), HW - 0.3);
    for (let q = 0; q < 16000; q++) { const x = R() * 512, y = R() * 512, v = 110 + R() * 140, l = 3 + R() * 9, a = R() * 6.283; c.strokeStyle = `rgba(${Math.round(v * 0.98)},${Math.round(v)},${Math.round(v * 0.82)},0.75)`; c.lineWidth = 0.8 + R() * 0.9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    return { n: 0.16, l: 0.2 };
  };
  draw[M.SOIL] = () => {
    r(0, 0, 512, 512, grey(170), HW - 0.2);
    for (let q = 0; q < 5000; q++) { const v = 110 + R() * 120, a = 1.5 + R() * 6; c.fillStyle = grey(v, 0.5); c.beginPath(); c.ellipse(R() * 512, R() * 512, a, a * 0.7, R() * 3, 0, 6.283); c.fill(); }
    return { n: 0.2, l: 0.26 };
  };

  // ---------------------------------------------------------------- Fassaden (Achse = Geschoss = 128 px ≈ 3 m)
  const cell = (fn) => { for (let f = 0; f < 4; f++) for (let q = 0; q < 4; q++) fn(q * 128, f * 128, q, f); };
  draw[M.F_PLASTER] = () => {   // verputztes Mehrfamilienhaus, Kunststofffenster, Rollläden
    plaster(238); streaks(70, 0.07);
    cell((x, y, q, f) => {
      const t = (q + f * 3) % 7;
      if (t === 5) win(x + 46, y + 34, 36, 46, { panes: 1, fw: 3.4 });
      else if (t === 3) win(x + 22, y + 26, 84, 62, { panes: 3 });
      else win(x + 32, y + 28, 64, 60, { panes: 2 });
    });
    return { n: 0.04, l: 0.07 };
  };
  draw[M.F_ALTBAU] = () => {   // Gründerzeit: hohe Fenster, Verdachungen, Gesimse
    plaster(236);
    for (let f = 0; f < 4; f++) {
      const y = f * 128;
      if (f === 3 || f === 1) for (let q = 0; q < 8; q++) { shade(0, y + q * 16, 512, 1.6, 0.1); r(0, y + q * 16, 512, 1.6, null, HW - 0.12); }
      r(0, y, 512, 6, grey(250), 1); shade(0, y + 6, 512, 5, 0.3); r(0, y + 11, 512, 3, grey(244), 0.95);
    }
    cell((x, y, q, f) => {
      const wx = x + 41, wy = y + 30, w = 46, hh = 82;
      r(wx - 8, wy - 7, w + 16, hh + 10, grey(250), 0.97); shade(wx - 9, wy + hh + 3, w + 18, 4, 0.26);
      if (f % 2 === 0) {   // Dreiecksgiebel
        for (const [g, col] of [[c, grey(252)], [h, g8(1)]]) { g.fillStyle = col; g.beginPath(); g.moveTo(wx - 13, wy - 7); g.lineTo(wx + w / 2, wy - 20); g.lineTo(wx + w + 13, wy - 7); g.closePath(); g.fill(); }
        shade(wx - 13, wy - 7, w + 26, 3, 0.32);
      } else { r(wx - 12, wy - 13, w + 24, 6, grey(252), 1); shade(wx - 12, wy - 7, w + 24, 3.4, 0.32); }
      win(wx, wy, w, hh, { panes: 2, transom: 0.28, frame: '#f1efe8', fw: 3.2, blind: 0, sill: '#c9c5bb' });
    });
    streaks(50, 0.07); return { n: 0.04, l: 0.08 };
  };
  draw[M.F_BRICK] = () => {   // Rotklinker mit weißen Fenstern
    r(0, 0, 512, 512, null, HW); bricks(0, 512, 12.8, 4, 58, 0.32);
    cell((x, y, q, f) => {
      const wide = (q + f) % 4 === 2, w = wide ? 78 : 58, wx = x + 64 - w / 2;
      c.fillStyle = 'rgba(90,60,50,0.22)'; c.fillRect(wx - 4, y + 22, w + 8, 9);   // Rollschicht
      for (let b = 0; b < w + 8; b += 4) shade(wx - 4 + b, y + 22, 0.9, 9, -0.22);
      win(wx, y + 31, w, 57, { panes: wide ? 3 : 2, bars: (q + f * 5) % 3 === 0 ? 1 : 0, sill: '#8e5a4b' });
    });
    return { n: 0.05, l: 0.1 };
  };
  draw[M.F_GLASS] = () => {   // Vorhangfassade
    r(0, 0, 512, 512, '#7c858c', HF);
    for (let f = 0; f < 4; f++) for (let q = 0; q < 8; q++) {
      const x = q * 64, y = f * 128, t = R();
      vgrad(x + 2.5, y + 26, 59, 99, t < 0.2 ? '#51667a' : '#425566', t < 0.2 ? '#26333f' : '#1b252d');
      h.fillStyle = g8(HG); h.fillRect(x + 2.5, y + 26, 59, 99);
      if (R() < 0.24) { r(x + 2.5, y + 26, 59, 18 + R() * 60, '#b9bcbc', 0.18); }
      vgrad(x + 2.5, y + 3, 59, 20, '#3d4c59', '#33404b'); h.fillStyle = g8(0.07); h.fillRect(x + 2.5, y + 3, 59, 20);   // Brüstungsglas
    }
    return { n: 0.02, l: 0.05 };
  };
  draw[M.F_BALCONY] = () => {   // Geschosswohnungsbau mit Balkonen
    plaster(234); streaks(60, 0.08);
    cell((x, y, q, f) => {
      if (q === 1 || q === 2) {
        if (q === 2) return;
        // Loggia über zwei Achsen: dunkle Nische, Balkontür, Brüstung
        r(x + 8, y + 12, 240, 104, '#6d6a65', 0.55); vgrad(x + 8, y + 12, 240, 104, 'rgba(0,0,0,0.55)', 'rgba(0,0,0,0.12)');
        win(x + 28, y + 26, 84, 88, { panes: 3, sill: null, blind: 0 }); win(x + 150, y + 26, 74, 88, { panes: 2, sill: null, blind: R() < 0.4 ? 0.4 : 0 });
        r(x + 124, y + 12, 6, 104, grey(214), HW);
        const col = ['#8f9aa0', '#a8a49b', '#7e8d86', '#9d8f84'][f];
        r(x + 4, y + 74, 248, 38, col, 0.4); for (let b = 0; b < 248; b += 8) shade(x + 4 + b, y + 76, 1.6, 34, 0.2);
        r(x + 4, y + 70, 248, 4, '#cfd1d1', 0.44); r(x + 2, y + 112, 252, 8, grey(222), 0.98); shade(x + 2, y + 120, 252, 6, 0.34);
      } else win(x + 30, y + 30, 68, 58, { panes: 2 });
    });
    return { n: 0.04, l: 0.08 };
  };
  draw[M.F_BAND] = () => {   // Bürohaus mit Fensterbändern
    plaster(230);
    for (let x = 0; x < 512; x += 64) { shade(x, 0, 1.6, 512, 0.24); r(x, 0, 1.6, 512, null, HW - 0.12); }
    for (let f = 0; f < 4; f++) {
      const y = f * 128; r(0, y + 32, 512, 58, '#4b5054', HF);
      for (let q = 0; q < 8; q++) { pane(q * 64 + 2.5, y + 35, 59, 52, { top: '#4a5a68', bot: '#1c242a', curtain: null }); if (R() < 0.35) r(q * 64 + 2.5, y + 35, 59, 10 + R() * 36, '#c9cac6', 0.2); }
      shade(0, y + 90, 512, 4, 0.24); shade(0, y + 28, 512, 4, 0.12); shade(0, y + 1, 512, 1.6, 0.24);
    }
    streaks(40, 0.07); return { n: 0.04, l: 0.07 };
  };
  draw[M.F_HALL] = () => {   // Industriehalle: Trapezblech, Lichtband oben, Sockel
    r(0, 0, 512, 512, grey(226), HW);
    for (let x = 0; x < 512; x += 16) { shade(x, 0, 5, 512, 0.17); shade(x + 5, 0, 3, 512, -0.2); r(x, 0, 6, 512, null, HW - 0.14); }
    r(0, 50, 512, 44, '#a9aeb0', HF); for (let q = 0; q < 16; q++) pane(q * 32 + 1.6, 52, 28.8, 40, { top: '#8fa0a9', bot: '#5e6b72', curtain: null });
    r(0, 0, 512, 9, '#8d9296', 0.42); r(0, 460, 512, 52, '#a7a49e', 0.44); shade(0, 460, 512, 2, 0.4);
    streaks(60, 0.08); return { n: 0.03, l: 0.07 };
  };
  draw[M.F_HOUSE] = () => {   // Einfamilienhaus
    plaster(240); streaks(30, 0.05);
    cell((x, y, q, f) => {
      const t = (q + f * 2) % 4;
      if (t === 0) win(x + 28, y + 32, 72, 58, { panes: 2 });
      else if (t === 1) win(x + 46, y + 38, 36, 40, { panes: 1 });
      else if (t === 2) win(x + 20, y + 32, 88, 58, { panes: 3 });
      else win(x + 34, y + 30, 60, 60, { panes: 2, bars: 1 });
    });
    return { n: 0.04, l: 0.06 };
  };
  draw[M.F_MED] = () => {   // südlich: warmer Putz, Klappläden
    plaster(232); streaks(90, 0.1);
    cell((x, y, q, f) => {
      const col = ['#5d7263', '#6f5a43', '#56707e', '#8a7a62'][(q >> 1) + (f >> 1) * 2], cl = R() < 0.25, w = 44, wx = x + 42, wy = y + 30, hh = 70;
      win(wx, wy, w, hh, { panes: 2, bars: 2, blind: 0, frame: '#e4ded0' });
      if (cl) { r(wx, wy, w, hh, col, 0.4); for (let q2 = 0; q2 < hh; q2 += 4) shade(wx, wy + q2, w, 1.2, 0.25); shade(wx + w / 2 - 0.8, wy, 1.6, hh, 0.4); } else for (const sx of [wx - 24, wx + w + 2]) { r(sx, wy - 1, 22, hh + 2, col, 0.44); for (let q2 = 2; q2 < hh; q2 += 4) shade(sx + 2, wy + q2, 18, 1.2, 0.22); shade(sx, wy + hh + 1, 22, 2, 0.25); }
    });
    return { n: 0.07, l: 0.16 };
  };
  draw[M.F_SIDING] = () => {   // Holzverschalung (Nordamerika, Skandinavien)
    r(0, 0, 512, 512, grey(240), HW);
    for (let y = 0; y < 512; y += 8) { shade(0, y, 512, 1.8, 0.3); shade(0, y + 2, 512, 1.4, -0.1); r(0, y, 512, 2, null, HW - 0.1); }
    cell((x, y, q, f) => { const wide = (q + f) % 3 === 1; win(x + (wide ? 26 : 40), y + 28, wide ? 76 : 48, 66, { panes: wide ? 2 : 1, bars: 1, surround: '#f4f3ee', sw: 6, sh: 0.4, blind: 0 }); });
    return { n: 0.03, l: 0.06 };
  };
  draw[M.F_TIMBER] = () => {   // Fachwerk
    r(0, 0, 512, 512, grey(238), HW - 0.06);
    const beam = '#4a3526', bh = 0.41;
    for (let f = 0; f < 4; f++) {
      const y = f * 128; r(0, y, 512, 13, beam, bh); r(0, y + 108, 512, 9, beam, bh); r(0, y + 62, 512, 7, beam, bh);
      for (let x = 0; x < 512; x += 64) r(x - 4, y, 9, 128, beam, bh);
      for (const [x0, x1] of [[4, 60], [508, 452]]) for (const g of [c, h]) { g.strokeStyle = g === c ? beam : g8(bh); g.lineWidth = 8; g.beginPath(); g.moveTo(x0, y + 112); g.lineTo(x1, y + 12); g.stroke(); }
    }
    cell((x, y, q) => { if (q === 0 || q === 3) { win(x + (q ? 12 : 72), y + 24, 40, 50, { panes: 2, bars: 1, blind: 0, sill: '#5a4331' }); return; } win(x + 10, y + 24, 44, 50, { panes: 2, bars: 1, blind: 0, sill: '#5a4331' }); win(x + 74, y + 24, 44, 50, { panes: 2, bars: 1, blind: 0, sill: '#5a4331' }); });
    return { n: 0.05, l: 0.1 };
  };
  // ---------------------------------------------------------------- Erdgeschosse (4 Varianten übereinander; Zeile 0 = unten im Bild)
  const row = (v) => (3 - v) * 128;   // Variante v liegt bei v/4 … (v+1)/4
  const homeFloor = (brick) => {
    if (brick) { r(0, 0, 512, 512, null, HW); bricks(0, 512, 12.8, 4, 58, 0.32); } else plaster(236);
    const dc = ['#5b6b58', '#6b3f2f', '#3f4c5c', '#7b7770'];
    for (let v = 0; v < 4; v++) {
      const y = row(v);
      if (!brick) { r(0, y + 108, 512, 20, '#8f8b84', 0.44); shade(0, y + 107, 512, 1.6, 0.3); }   // Sockel
      for (let q = 0; q < 4; q++) {
        const x = q * 128, sill = brick ? '#8e5a4b' : undefined;
        if (v < 2 && q === (v ? 2 : 1)) {   // Haustür mit Vordach und Stufe
          door(x + 40, y + 30, 48, 94, dc[v * 2 + (R() < 0.5 ? 0 : 1)], { glass: v ? 0.5 : 0 });
          r(x + 28, y + 20, 72, 5, '#d5d3cd', 0.44); shade(x + 28, y + 25, 72, 7, 0.32);
        } else if (v === 2) { if (q % 2) win(x + 14, y + 22, 100, 100, { panes: 3, sill: '#a5a29b', blind: 0 }); else win(x + 30, y + 30, 68, 60, { panes: 2, sill }); }   // Gartenseite: Terrassentüren
        else if (v === 3) { if (q === 1) win(x + 44, y + 40, 38, 36, { panes: 1, sill }); else if (q !== 3) win(x + 34, y + 32, 60, 56, { panes: 2, sill }); }
        else win(x + 30, y + 30, 68, 60, { panes: 2, sill });
      }
    }
    return { n: 0.04, l: 0.07 };
  };
  draw[M.G_HOME] = () => homeFloor(false);
  draw[M.G_BRICK] = () => homeFloor(true);   // dasselbe Erdgeschoss in Klinker
  draw[M.G_SHOP] = () => {
    plaster(226);
    const sign = [['#27506e', '#e9eef2'], ['#7c1f22', '#f3ead9'], ['#e9e6df', '#33383c'], ['#2f5b43', '#eef0e4'], ['#2b2b2d', '#e2c26c'], ['#c8702a', '#fff4e4'], ['#4a3a63', '#efeaf6'], ['#d9d5cb', '#8a2b2b']];
    for (let v = 0; v < 4; v++) {
      const y = row(v);
      r(0, y + 118, 512, 10, '#6d6a66', 0.44);
      for (let q = 0; q < 2; q++) {
        const x = q * 256 + 6, w = 244, [bg, fg] = sign[(v * 2 + q) % 8];
        r(x, y + 26, w, 94, '#33373a', HF);
        const dx = q ? 8 : w - 52;   // Ladentür
        for (let i = 0; i < 3; i++) {
          const pw = (w - 60 - 12) / 3, px = x + (q ? 58 : 6) + i * (pw + 3);
          vgrad(px, y + 30, pw, 82, '#5a6266', '#2a2d2f'); h.fillStyle = g8(HG + 0.03); h.fillRect(px, y + 30, pw, 82);
          for (let s = 0; s < 7; s++) { c.fillStyle = `hsla(${Math.floor(R() * 360)},${20 + Math.floor(R() * 30)}%,${35 + Math.floor(R() * 30)}%,0.7)`; const sw = 5 + R() * 13, sh = 10 + R() * 30; c.fillRect(px + 3 + R() * (pw - sw - 6), y + 112 - sh, sw, sh); }
          shade(px, y + 30, pw, 9, 0.4);
        }
        pane(x + dx + 4, y + 30, 36, 88, { curtain: null, top: '#4d565b', bot: '#22272a' }); r(x + dx + 21, y + 30, 2, 88, '#c9cccd', HF); r(x + dx + 15, y + 72, 2.5, 16, '#d5d5d5', HF);
        r(x, y + 5, w, 20, bg, 0.44); shade(x, y + 25, w, 5, 0.4);
        // Schriftzug nur angedeutet (Buchstabenblöcke)
        c.fillStyle = fg; let tx = x + 40 + R() * 40; const end = x + w - 40; for (let s = 0; s < 14 && tx < end; s++) { const lw = 4 + R() * 6; if (R() < 0.15) { tx += 7; continue; } c.fillRect(tx, y + 10, lw, 10); c.fillStyle = bg; if (R() < 0.7) c.fillRect(tx + 1.5, y + 12 + R() * 3, lw - 3, 3); c.fillStyle = fg; tx += lw + 2.4; }
        if (v === 1 || (v === 3 && q)) {   // Markise
          for (let s = 0; s < w; s += 14) { c.fillStyle = (s / 14) % 2 ? '#efe9dc' : bg; c.fillRect(x + s, y + 27, Math.min(14, w - s), 19); } r(x, y + 27, w, 19, null, 0.45); shade(x, y + 46, w, 16, 0.34);
        }
      }
      r(250, y + 4, 12, 124, grey(222), HW);
    }
    return { n: 0.03, l: 0.05 };
  };
  draw[M.G_OFFICE] = () => {
    plaster(216);
    for (let v = 0; v < 4; v++) {
      const y = row(v);
      for (let q = 0; q < 4; q++) {
        const x = q * 128; r(x, y, 14, 128, grey(204), HW + 0.06); shade(x + 14, y, 4, 128, 0.25);
        r(x + 16, y + 10, 110, 112, '#4d5357', HF);
        for (let i = 0; i < 2; i++) { vgrad(x + 19 + i * 54, y + 13, 50, 106, '#4f626f', '#232c32'); h.fillStyle = g8(HG + 0.01); h.fillRect(x + 19 + i * 54, y + 13, 50, 106); }
        if ((v + q) % 4 === 1) { r(x + 19, y + 34, 104, 3, '#c9cdd0', HF); r(x + 64, y + 34, 4, 85, '#c9cdd0', HF); r(x + 8, y + 26, 122, 6, '#aeb3b6', 0.45); shade(x + 8, y + 32, 122, 8, 0.3); }
      }
      r(0, y, 512, 8, grey(212), HW + 0.08); shade(0, y + 8, 512, 4, 0.3);
    }
    return { n: 0.03, l: 0.05 };
  };
  draw[M.G_HALL] = () => {
    r(0, 0, 512, 512, grey(226), HW);
    for (let x = 0; x < 512; x += 16) { shade(x, 0, 5, 512, 0.17); shade(x + 5, 0, 3, 512, -0.2); r(x, 0, 6, 512, null, HW - 0.14); }
    for (let v = 0; v < 4; v++) {
      const y = row(v); r(0, y + 100, 512, 28, '#a7a49e', 0.44); shade(0, y + 100, 512, 1.6, 0.4);
      const gate = (x, w, col) => { r(x - 4, y + 12, w + 8, 116, '#5b6064', 0.42); r(x, y + 16, w, 112, col, 0.38); for (let q = 0; q < 112; q += 7) shade(x, y + 16 + q, w, 1.4, 0.2); r(x + w * 0.2, y + 62, w * 0.6, 9, '#4a565e', HG + 0.04); };
      if (v === 0) { gate(24, 98, '#c9cbcb'); gate(152, 98, '#c9cbcb'); door(284, y + 48, 38, 80, '#8b9196'); gate(380, 98, '#c9cbcb'); }
      else if (v === 1) { win(30, y + 34, 84, 44, { panes: 3, blind: 0, sill: null }); win(158, y + 34, 84, 44, { panes: 3, blind: 0, sill: null }); door(300, y + 46, 40, 82, '#7f868b', { glass: 0.4 }); win(398, y + 34, 84, 44, { panes: 3, blind: 0, sill: null }); }
      else if (v === 2) { gate(60, 150, '#8fa3b1'); gate(300, 150, '#8fa3b1'); }
    }
    return { n: 0.03, l: 0.07 };
  };
  draw[M.G_MARKET] = () => {   // Supermarkt: lange Glasfront, Klinkersockel, Vordach, Plakate
    plaster(232);
    for (let v = 0; v < 4; v++) {
      const y = row(v);
      if (v < 2) {
        r(0, y + 24, 512, 98, '#565c60', HF);
        for (let q = 0; q < 8; q++) {
          vgrad(q * 64 + 2, y + 27, 60, 92, '#66747c', '#2f373b'); h.fillStyle = g8(HG + 0.02); h.fillRect(q * 64 + 2, y + 27, 60, 92);
          if ((q + v) % 3 === 1) { const cc = ['#c9443a', '#e2b33a', '#3f7d4e', '#3b6fa8'][(q + v * 3) % 4]; r(q * 64 + 9, y + 42, 46, 62, '#efece4', 0.22); r(q * 64 + 12, y + 45, 40, 26, cc, 0.22); shade(q * 64 + 13, y + 78, 38, 5, 0.4); shade(q * 64 + 13, y + 88, 26, 4, 0.3); }
        }
        if (v === 0) { r(192, y + 24, 128, 98, '#d9dcdd', HF); for (const x of [196, 258]) { vgrad(x, y + 30, 58, 90, '#75838b', '#363f44'); h.fillStyle = g8(HG); h.fillRect(x, y + 30, 58, 90); } }   // Schiebetüren
        r(0, y + 12, 512, 12, '#c4c6c6', 0.45); shade(0, y + 24, 512, 10, 0.34); r(0, y + 120, 512, 8, '#7a7671', 0.44);
      } else {   // Rückseite/Seite: Klinker mit hohem Fensterband
        c.save(); c.beginPath(); c.rect(0, y, 512, 128); c.clip(); bricks(y, y + 128, 12.8, 4, 40, 0.25); c.restore(); c.fillStyle = 'rgba(214,196,176,0.55)'; c.fillRect(0, y, 512, 128);
        if (v === 2) for (let q = 0; q < 4; q++) win(q * 128 + 14, y + 18, 100, 26, { panes: 4, blind: 0, curtain: null, sill: null });
        else { door(60, y + 44, 40, 84, '#8b9196'); r(230, y + 30, 120, 98, '#8f979c', 0.4); for (let q = 0; q < 98; q += 7) shade(230, y + 30 + q, 120, 1.4, 0.22); }
      }
    }
    return { n: 0.04, l: 0.06 };
  };

  // Ebenen zeichnen und übernehmen (Zeilen gespiegelt: v = 0 ist unten)
  const S2 = S * S, mean = [];
  for (let id = 0; id < M_COUNT; id++) {
    seed = 4000 + id * 7919;
    c.globalAlpha = 1; h.globalAlpha = 1;
    r(0, 0, 512, 512, '#808080', HW);
    const o = draw[id] ? draw[id]() : { n: 0.05, l: 0.1 };
    const a = c.getImageData(0, 0, S, S).data, b = h.getImageData(0, 0, S, S).data, base = id * S2 * 4;
    let s = 77 + id * 31;
    for (let y = 0; y < S; y++) {
      const src = (S - 1 - y) * S * 4, dst = base + y * S * 4, ny = y * S;
      for (let x = 0; x < S; x++) {
        s = (s * 1103515245 + 12345) & 0x7fffffff;
        const q = x * 4, ht = b[src + q], wall = ht > 118 ? 1 : 0.35;   // Rahmen und Glas bleiben sauberer
        const f = 1 + ((s / 0x7fffffff - 0.5) * o.n * 2 + (N1[ny + x] - 0.5) * o.l * 2) * wall;
        for (let j = 0; j < 3; j++) { const v = a[src + q + j] * f; data[dst + q + j] = v > 255 ? 255 : v; }
        data[dst + q + 3] = ht;
      }
    }
    // mittlere Helligkeit (linear): damit Detailtexturen den Grundton nicht verschieben
    if (id < FACADE0) { let m = 0, n = 0; for (let q = base; q < base + S2 * 4; q += 4 * 37) { m += Math.pow((data[q] + data[q + 1] + data[q + 2]) / 765, 2.2); n++; } mean[id] = m / n; }
  }
  const t = new THREE.DataArrayTexture(data, S, S, M_COUNT);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  t.needsUpdate = true;
  t.userData.mean = mean;
  t.onUpdate = () => { t.image.data = null; t.onUpdate = null; };   // Hauptspeicher nach dem Hochladen freigeben
  return t;
}

export const SURF_NIGHT = { value: 0 };       // Fensterlicht: 0 Tag … 1 Nacht
export const SURF_LIT = { value: 0.4 };       // Anteil beleuchteter Fenster (abends viele, nachts wenige)

const SIZES = `const float SURF_M[${FACADE0}] = float[${FACADE0}](${M_SIZE.map(v => v.toFixed(2)).join(', ')});`;
// Vertexfarben sind sRGB-Werte: fürs Licht umrechnen (ohne das wirkten alle Dächer, Wände und Bordsteine ausgeblichen)
const SRGB_COLOR = '#include <color_vertex>\nvColor.rgb = pow(vColor.rgb, vec3(2.2));';

// Nur Farbraum der Vertexfarben (Markierungen, Gleise)
export function patchVertexSrgb(mat) {
  const prev = mat.onBeforeCompile, key = prev ? prev.toString() : '';
  mat.onBeforeCompile = (sh, r) => { if (prev) prev.call(mat, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', SRGB_COLOR); };
  mat.customProgramCacheKey = () => 'vsrgb|' + key;
  return mat;
}

// Zieht eine Fläche in der Tiefe um einen Anteil k ihrer Entfernung zum Auge hin, ohne ihr Bild zu verschieben. Anders als polygonOffset
// hängt der Vorsprung nicht vom Blickwinkel ab: Linien scheinen bei flachem Blick nicht durch Hügel und Böschungen
export function patchNearer(mat, k) {
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey(), add = (1 / (1 - k) - 1).toFixed(6);
  mat.onBeforeCompile = (sh, r) => { if (prev) prev.call(mat, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\ngl_Position.z += projectionMatrix[3][2] * ${add};`); };
  mat.customProgramCacheKey = () => 'nah' + k + '|' + key;
  return mat;
}

// Fahrbahn: in der Nähe feine Gesteinskörnung aus dem Texturfeld (der Fahrbahn-Atlas allein ist zu grob)
export function patchRoadDetail(mat, tex) {
  mat.defines = { ...mat.defines, SF_BUMP: '' };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSurf = { value: tex };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRdP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRdP = position.xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;\nuniform sampler2DArray uSurf;\nvarying vec2 vRdP;')
      .replace('#include <map_fragment>', `#include <map_fragment>
#ifdef SF_BUMP
float rdK = 1.0 - smoothstep(18.0, 60.0, length(vViewPosition));
if (rdK > 0.0) {
  vec3 rd = texture(uSurf, vec3(vRdP / 1.7, ${M.ASPHALT}.0)).rgb * 0.6 + texture(uSurf, vec3(vRdP.yx / 5.3 + 0.37, ${M.ASPHALT}.0)).rgb * 0.4;
  diffuseColor.rgb *= mix(vec3(1.0), rd * ${(1 / tex.userData.mean[M.ASPHALT]).toFixed(3)}, rdK * 0.8);
}
#endif`);
  };
  mat.customProgramCacheKey = () => 'roaddet';
  return mat;
}

// kind 'struct': Texturlage aus der Kachelposition (kein uv nötig) · 'building': uv aus der Geometrie, Fenster mit Licht
// Das Relief (SF_BUMP) lässt sich für schwache Rechner abschalten: setSurfaceBump
export function patchSurface(mat, tex, kind) {
  const bld = kind === 'building';
  mat.defines = { ...mat.defines, SF_BUMP: '' };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSurf = { value: tex }; sh.uniforms.uSurfNight = SURF_NIGHT; sh.uniforms.uSurfLit = SURF_LIT;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
flat varying int vLay;
varying vec3 vLp;
${bld ? 'centroid varying vec2 vSuv;' : 'varying vec3 vLn;'}`)
      .replace('#include <color_vertex>', `vColor = vec4(pow(color.rgb, vec3(2.2)), 1.0);
vLay = int(color.a * 255.0 + 0.5);
vLp = position;
${bld ? 'vSuv = uv;' : 'vLn = normal;'}`);
    let f = sh.fragmentShader
      .replace('#include <common>', `#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uSurf;
uniform float uSurfNight, uSurfLit;
flat varying int vLay;
varying vec3 vLp;
${bld ? 'centroid varying vec2 vSuv;' : 'varying vec3 vLn;'}
${SIZES}
float sfHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }`)
      .replace('#include <color_fragment>', `float sfFac = float(vLay >= ${FACADE0});
${bld ? `vec2 sfUv = vLay >= ${FACADE0} ? vSuv : vSuv / SURF_M[vLay];` : `vec2 sfHd = length(vLn.xz) > 1e-3 ? normalize(vLn.xz) : vec2(1.0, 0.0);
vec2 sfUv = (abs(vLn.y) > 0.6 ? vLp.xz : vec2(vLp.x * -sfHd.y + vLp.z * sfHd.x, vLp.y)) / SURF_M[min(vLay, ${FACADE0 - 1})];`}
vec2 sfDx = dFdx(sfUv), sfDy = dFdy(sfUv);
${bld ? `// Erdgeschosse liegen in vier Varianten übereinander: nie in die Nachbarvariante hineinfiltern (sonst helle Linien zwischen den Geschossen)
if (vLay >= ${M.G_HOME} || vLay == ${M.F_HALL}) {
  float sfN = vLay == ${M.F_HALL} ? 1.0 : 0.25, sfV = floor(vSuv.y / sfN) * sfN, sfH = min(sfN * 0.4, 0.0008 + 0.6 * (abs(sfDx.y) + abs(sfDy.y)) + 0.25 * (abs(sfDx.x) + abs(sfDy.x)));
  sfUv.y = clamp(sfUv.y, sfV + sfH, sfV + sfN - sfH);
}
` : ''}vec4 sfT = textureGrad(uSurf, vec3(sfUv, float(vLay)), sfDx, sfDy);
float sfGlass = sfFac * (1.0 - smoothstep(0.08, 0.2, sfT.a));
float sfTint = mix(1.0, smoothstep(0.44, 0.54, sfT.a), sfFac);
diffuseColor.rgb *= sfT.rgb * mix(vec3(1.0), vColor.rgb, sfTint);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.07, sfGlass);
metalnessFactor = mix(metalnessFactor, 0.35, sfGlass);
if (vLay == ${M.METAL} || vLay == ${M.SEAM}) roughnessFactor *= 0.62;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifdef SF_BUMP
{
  // Relief aus der Höhe (Alphakanal): Fugen, Laibungen, Dachpfannen; in der Ferne ausgeblendet
  // … und wo ein Bildpunkt schon mehrere Texturpunkte abdeckt (sonst Flimmern an schrägen Wänden)
  vec2 sfW = fwidth(sfUv) * float(textureSize(uSurf, 0).x);
  float sfK = (1.0 - smoothstep(30.0, 90.0, length(vViewPosition))) * (1.0 - sfGlass) * (1.0 - smoothstep(0.8, 2.2, max(sfW.x, sfW.y)));
  if (sfK > 0.0) {
    float sfDepth = vLay >= ${FACADE0} ? 0.12 : (vLay == ${M.TILES} || vLay == ${M.LEAVES} ? 0.07 : 0.03);
    vec2 dH = vec2(dFdx(sfT.a), dFdy(sfT.a)) * sfDepth * sfK;
    vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition);
    vec3 r1 = cross(sY, normal), r2 = cross(normal, sX);
    float det = dot(sX, r1);
    vec3 nn = abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2);
    float ln = length(nn);
    if (ln > 1e-9) normal = normalize(mix(normal, nn / ln, 0.85));
  }
}
#endif`);
    if (bld) f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (uSurfNight > 0.01 && sfGlass > 0.01) {
  vec2 cl = floor(sfUv * 4.0);
  float shop = float(vLay == ${M.G_SHOP} || vLay == ${M.G_MARKET} || vLay == ${M.G_OFFICE});
  float hs = sfHash(cl + float(vLay) * 13.7), on = step(hs, mix(uSurfLit, 0.88, shop));
  float wm = sfHash(cl * 1.7 + 3.1);
  vec3 lc = wm < 0.62 ? vec3(1.0, 0.72, 0.42) : wm < 0.88 ? vec3(1.0, 0.86, 0.66) : vec3(0.72, 0.84, 1.0);
  totalEmissiveRadiance += lc * on * sfGlass * uSurfNight * mix(0.55, 1.15, sfHash(cl + 9.3)) * mix(0.8, 1.5, shop) * (0.55 + sfT.rgb * 1.6);
}`);
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'surf-' + kind;
  return mat;
}
export function setSurfaceBump(mat, on) {
  if (('SF_BUMP' in mat.defines) === on) return;
  if (on) mat.defines.SF_BUMP = ''; else delete mat.defines.SF_BUMP;
  mat.needsUpdate = true;
}
