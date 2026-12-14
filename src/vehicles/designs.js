// Formen und Details der einzelnen Hypercars (Maße in Metern, t = Anteil der Länge von vorn)
// Koordinaten: x rechts, y oben, z nach hinten (Bug bei zF < 0). Ansichten der Abziehbilder:
// front/rear: (x, y) · side: (z, y), beidseitig · top: (x, z), gespiegelt

// gemeinsame Helfer -----------------------------------------------------------------
const lerp = (a, b, f) => a + (b - a) * f;

// Lamellen (Schlitze) in einem Rechteckfeld der Draufsicht
function slots(x0, x1, z0, z1, n, gapF = 0.45, along = 'z') {
  const out = [];
  for (let i = 0; i < n; i++) {
    const f0 = i / n, f1 = (i + 1 - gapF) / n;
    if (along === 'z') out.push([[x0, lerp(z0, z1, f0)], [x1, lerp(z0, z1, f0)], [x1, lerp(z0, z1, f1)], [x0, lerp(z0, z1, f1)]]);
    else out.push([[lerp(x0, x1, f0), z0], [lerp(x0, x1, f1), z0], [lerp(x0, x1, f1), z1], [lerp(x0, x1, f0), z1]]);
  }
  return out;
}

// Kennzeichen hinten (EU-Schild als Textur) mit dunklem Halter
function plate(K, y, z = 'rear', w = 0.52, h = 0.11) {
  K.decal(z, [K.rrect(0, y, w + 0.024, h + 0.024, 0.012)], 'black', { off: 0.007, mirror: false });
  K.decal(z, [K.rrect(0, y, w, h, 0.008)], 'plate', { off: 0.011, mirror: false, uvRect: [-w / 2, y - h / 2, w, h] });
}

// Diffusor: der Unterboden steigt zum Heck hin an (Karosserie-yb), darunter senkrechte Finnen,
// deren Oberkante dem Unterboden folgt und deren Unterkante etwa auf Bodenplattenhöhe bleibt
function diffuser(K, xs, len = 0.75, mat = 'carbon', rise = 0.35, t = 0.014) {
  const z1 = K.zR - 0.01, z0 = z1 - len, y0 = K.yb(z0);
  const y1 = K.yb(z1);
  for (const x of xs) {
    const pts = [[z0, y0 + 0.004], [z1, y0 + (y1 - y0) * rise]];
    for (let i = 8; i >= 1; i--) { const z = lerp(z0, z1, i / 8); pts.push([z, K.yb(z) + 0.01]); }
    K.fin(pts, t, x, mat, 0.003);
  }
  // dunkle Rückwand im Tunnel: von hinten sieht man zwischen den Finnen den Diffusor, nicht die Straße
  const x0 = Math.min(...xs), x1 = Math.max(...xs), zw = z1 - len * 0.4, yTop = K.yb(zw) + 0.02;
  K.box(x1 - x0 + 0.12, yTop - y0, 0.012, (x0 + x1) / 2, (y0 + yTop) / 2, zw, 'matte');
  // schräge Rampe vom Wandkopf bis zur Hinterkante (dunkel), damit die Unterseite als Tunnel erscheint
  const ramp = [[zw, yTop - 0.004], [z1, y1 - 0.004], [z1, y1 - 0.016], [zw, yTop - 0.016]];
  K.fin(ramp, x1 - x0 + 0.12, (x0 + x1) / 2, 'matte', 0);
}

// Frontsplitter (Draufsicht-Platte): Vorderkante folgt dem Stoßfänger in geringem Abstand
function splitter(K, w, out = 0.04, depth = 0.3, y = null, mat = 'lowCarbon') {
  const yy = y ?? K.yb(K.zF + 0.05) - 0.035;
  const yHit = K.yb(K.zF + 0.05) + 0.02, n = 16, front = [];
  let last = K.zF;
  for (let i = 0; i <= n; i++) {
    const x = -w + 2 * w * i / n, h = K.hit('front', x * 0.985, yHit);
    if (h) last = h.p[2];
    const edge = Math.abs(x) / w;
    front.push([x * (1 - 0.04 * edge ** 4), last - out * 0.75 * (1 - 0.6 * edge ** 3)]);
  }
  const zBack = K.zF + depth;
  const pts = [[-w * 0.96, zBack], [w * 0.96, zBack], ...front.reverse()];
  K.plate(pts, 0.016, yy, mat);
}

// Seitliche Türfuge
function doorLines(K, zFront, zBack, yLow, yTop, rearCurve = 0.08) {
  const w = 0.006;
  K.decal('side', K.stroke([[zFront, yTop], [zFront - 0.02, (yTop + yLow) / 2], [zFront + 0.02, yLow + 0.04], [zFront + 0.08, yLow]], w), 'matte', { off: 0.003, maxLen: 0.05 });
  K.decal('side', K.stroke([[zFront + 0.06, yLow], [zBack - rearCurve, yLow], [zBack, yLow + rearCurve], [zBack + 0.01, yTop]], w), 'matte', { off: 0.003, maxLen: 0.05 });
}


// Polygon nach innen versetzen (Gitter in Öffnungen, Linsen in Gehäusen)
function inset(pts, d) {
  const n = pts.length;
  let A = 0; for (let i = 0, j = n - 1; i < n; j = i++) A += (pts[j][0] - pts[i][0]) * (pts[j][1] + pts[i][1]);
  const s = A > 0 ? 1 : -1;
  return pts.map((p, i) => {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const e1x = p[0] - a[0], e1y = p[1] - a[1], e2x = b[0] - p[0], e2y = b[1] - p[1];
    const l1 = Math.hypot(e1x, e1y) || 1, l2 = Math.hypot(e2x, e2y) || 1;
    const n1x = -e1y / l1 * s, n1y = e1x / l1 * s, n2x = -e2y / l2 * s, n2y = e2x / l2 * s;
    let nx = n1x + n2x, ny = n1y + n2y; const ln = Math.hypot(nx, ny) || 1; nx /= ln; ny /= ln;
    const c = Math.max(0.4, nx * n1x + ny * n1y);
    return [p[0] + nx * d / c, p[1] + ny * d / c];
  });
}

// Öffnung: mattschwarze Fläche, darin etwas kleiner ein Gitter
function vent(K, view, pts, o = {}) {
  const off = o.off ?? 0.003;
  K.decal(view, [pts], o.mat || 'matte', { off, mirror: o.mirror, maxLen: o.maxLen });
  if (o.mesh !== false) K.decal(view, [inset(pts, o.inset ?? 0.018)], o.meshMat || 'mesh', { off: off + 0.003, mirror: o.mirror, maxLen: o.maxLen });
}

// Leuchte: Gehäuse (dunkel) und leuchtende Elemente; Elemente als Liste von Polygonen
function lamp(K, view, house, els, mat = 'head', o = {}) {
  if (house) K.decal(view, [house], o.house || 'black', { off: 0.004, mirror: o.mirror, maxLen: o.maxLen });
  if (o.lens) K.decal(view, [inset(house, o.lens)], 'lens', { off: 0.006, mirror: o.mirror, maxLen: o.maxLen });
  if (els && els.length) K.decal(view, els, mat, { off: 0.009, mirror: o.mirror, maxLen: o.maxLen });
  // klares Abdeckglas darüber (Spiegelungen wie bei echten Leuchten)
  // (nur Scheinwerfer: Rückleuchten haben rote Gläser, ein klares Glas darüber ließe sie weißlich wirken)
  if (house && (o.cover ?? mat === 'head')) K.decal(view, [house], 'cover', { off: 0.013, mirror: o.mirror, maxLen: o.maxLen });
}

// Tiefe der Heckfläche an (x, y)
const rearZ = (K, x, y) => { const h = K.hit('rear', x, y); return h ? h.p[2] : K.zR; };

// Senkrechte Finne auf der Oberfläche (Seitenprofil): Vorderkante flach ansteigend, Hinterkante senkrecht
function deckFin(K, x, t0, t1, h, o = {}) {
  const z0 = K.zAt(t0), z1 = K.zAt(t1), base = (z) => (o.roof ? Math.max(K.roof(z), K.top(x, z)) : K.top(x, z));
  const pts = [];
  for (let i = 0; i <= 12; i++) { const z = lerp(z0, z1, i / 12); pts.push([z, base(z) - 0.03]); }
  const lead = o.lead ?? 0.55, back = o.back ?? 0;
  for (let i = 12; i >= 0; i--) {
    const f = i / 12, z = lerp(z0, z1, f);
    const k = f >= lead ? 1 : Math.sin(Math.PI / 2 * f / lead);
    pts.push([z + back * k * h, base(z) + h * k * (o.shape ? o.shape(f) : 1)]);
  }
  return K.fin(pts, o.thick ?? 0.02, x, o.mat || 'paint', 0.004, !!o.both);
}

// Hutze/Luftkanal auf dem Dach (Röhre mit dunkler Öffnung vorn)
function scoop(K, z0, z1, w, h, o = {}) {
  const secs = [];
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const f = i / n, z = lerp(z0, z1, f);
    const base = Math.max(K.roof(z), K.top(0, z));
    const hh = h * (o.prof ? o.prof(f) : Math.min(1, 1.6 - 1.2 * f));
    const ww = w * (o.taper ? lerp(1, o.taper, f) : 1);
    secs.push({ z, x: 0, y: base + hh * 0.45, w: ww, h: Math.max(0.01, hh * 0.6), p: o.p ?? 3 });
  }
  K.loft(secs, o.mat || 'paint', 20);
  const f0 = secs[0];
  K.add(new (K.THREE.CircleGeometry)(1, 20).scale(f0.w * 0.82, f0.h * 0.75, 1).translate(0, f0.y, f0.z - 0.003), 'inner');
}

// Radabdeckung (Spat) über dem Hinterrad: ebene Blende knapp außerhalb des Reifens
function spat(K, o = {}) {
  const zc = K.b, R = K.r + (K.D.archR ?? 0.065) + 0.03, yc = K.r;
  const pts = [[zc + R, o.yLow ?? 0.2]];
  for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI; pts.push([zc + R * Math.cos(a), yc + R * Math.sin(a)]); }
  pts.push([zc - R, o.yLow ?? 0.2]);
  const x = K.xW + K.wheelW / 2 + 0.016;
  return K.fin(pts, 0.016, x, o.mat || 'paint', 0.004, true);
}

export const DESIGNS = {};

// =============================================================================================
// Bugatti Chiron Super Sport: hohe Front mit Hufeisengrill, C-Linie, Mittelfinne, Langheck,
// durchgehendes Leuchtenband, übereinanderliegende Endrohre an den Seiten
DESIGNS['chiron-ss'] = {
  fo: 0.47,
  yb: [[0, 0.19], [0.06, 0.12], [0.15, 0.1], [0.8, 0.1], [0.9, 0.17], [1, 0.36]],
  top: [[0, 0.55], [0.025, 0.6], [0.08, 0.645], [0.2, 0.71], [0.3, 0.8], [0.4, 0.86], [0.5, 0.92], [0.62, 0.98], [0.72, 1.0], [0.85, 0.985], [0.95, 0.955], [1, 0.93]],
  plan: [[0, 0.78], [0.03, 0.9], [0.1, 0.97], [0.2, 1.0], [0.3, 0.985], [0.45, 0.945], [0.62, 0.975], [0.77, 1.0], [0.9, 0.985], [1, 0.93]],
  crown: 0.05,
  podF: { h: 0.06, lz: 0.7, w: 0.3 }, podR: { h: 0.07, lz: 0.95, w: 0.32 },
  gh: {
    ws: 0.3, roofA: 0.43, roofB: 0.56, rear: 0.76, sideEnd: 0.6,
    roof: [[0.3, 0.8], [0.43, 1.19], [0.49, 1.212], [0.56, 1.195], [0.66, 1.12], [0.76, 1.02]],
    bw: [[0.3, 0.74], [0.43, 0.7], [0.56, 0.67], [0.76, 0.56]],
    tw: [[0.3, 0.64], [0.43, 0.56], [0.56, 0.53], [0.76, 0.42]],
    crown: 0.05, rc: 0.1,
  },
  colors: { rearWin: 'paint' },
  wheel: { spokes: 10, style: 'many', rim: '#b7bbc2', caliper: '#1d3f9a' },
  details(K) {
    const { zF, zR, hw } = K;
    // --- Front: Hufeisen
    const shoe = K.smooth([[-0.095, 0.245], [0.095, 0.245], [0.118, 0.42], [0.112, 0.5], [0.07, 0.552], [0, 0.565], [-0.07, 0.552], [-0.112, 0.5], [-0.118, 0.42]], 2);
    K.decal('front', [shoe], 'mesh', { off: 0.004, mirror: false });
    const rim = shoe.map(([u, v]) => { const h = K.hit('front', u * 1.04, v); return h ? [h.p[0] + h.n[0] * 0.01, h.p[1] + h.n[1] * 0.01, h.p[2] + h.n[2] * 0.01] : null; }).filter(Boolean);
    rim.push(rim[0]);
    K.tube(rim, 0.012, 'chrome', 60, 8);
    K.decal('front', [K.ell(0, 0.505, 0.035, 0.02, 16)], 'redlens', { off: 0.008, mirror: false });
    // große Lufteinlässe unter den Scheinwerfern, Mitteleinlass unten
    const intake = K.smooth([[0.17, 0.215], [0.84, 0.215], [0.9, 0.3], [0.86, 0.44], [0.62, 0.475], [0.32, 0.45], [0.16, 0.37]], 2);
    K.decal('front', [intake], 'matte', { mirror: true });
    K.decal('front', [K.smooth([[0.24, 0.25], [0.78, 0.25], [0.82, 0.31], [0.79, 0.41], [0.6, 0.44], [0.34, 0.42], [0.23, 0.35]], 2)], 'mesh', { off: 0.006, mirror: true });
    K.decal('front', [K.rrect(0, 0.205, 0.3, 0.045, 0.02)], 'matte', { mirror: false });
    // Scheinwerfer: schmales Gehäuse mit vier LED-Modulen
    K.decal('front', [K.smooth([[0.43, 0.5], [0.92, 0.545], [0.935, 0.6], [0.46, 0.555]], 1)], 'black', { off: 0.004, mirror: true });
    for (let i = 0; i < 4; i++) {
      const u = 0.5 + i * 0.11, v = 0.528 + i * 0.012;
      K.decal('front', [K.rrect(u, v, 0.07, 0.036, 0.008)], 'lens', { off: 0.007, mirror: true });
      K.decal('front', [K.rrect(u, v, 0.05, 0.02, 0.006)], 'head', { off: 0.01, mirror: true });
    }
    splitter(K, 0.9);
    // --- Seite: C-Linie mit Lufteinlass dahinter, Türfuge, Spiegel
    const cz = 0.16, cy = 0.56, rz = 0.42, ry = 0.36;
    const cLine = [[-0.62, 0.9], [-0.3, 0.915], [cz - 0.05, cy + ry]].concat(K.arc(cz, cy, rz, ry, Math.PI / 2, -Math.PI / 2, 22).slice(1)).concat([[-0.25, cy - ry + 0.02], [-0.48, cy - ry + 0.04]]);
    const cIn = K.arc(cz + 0.03, cy + 0.02, rz + 0.1, ry - 0.05, Math.PI * 0.42, -Math.PI * 0.38, 16);
    const cOut = K.arc(cz, cy, rz + 0.02, ry + 0.01, -Math.PI * 0.38, Math.PI * 0.42, 16);
    K.decal('side', [cIn.concat(cOut)], 'matte', { off: 0.003, maxLen: 0.04 });
    K.decal('side', K.stroke(cLine, 0.034), 'chrome', { off: 0.006, maxLen: 0.04 });
    doorLines(K, -1.04, cz + rz - 0.06, 0.27, 0.88, 0.12);
    K.mirror({ z: -0.62, y: 0.99, x: hw + 0.02, len: 0.18, w: 0.08, h: 0.05, armMat: 'black' });
    // --- Oben: Kiemen über den Vorderrädern, Lüftungsschlitze auf den hinteren Kotflügeln, Motorabdeckung
    K.decal('top', slots(0.6, 0.9, -1.42, -1.18, 7, 0.5), 'matte', { off: 0.003 });
    K.decal('top', slots(0.6, 0.86, 1.36, 1.66, 5, 0.5), 'matte', { off: 0.003 });
    K.decal('top', [K.rrect(0.24, 1.05, 0.32, 0.8, 0.04)], 'matte', { off: 0.003 });
    K.decal('top', slots(0.1, 0.38, 0.7, 1.4, 9, 0.5), 'carbon', { off: 0.006 });
    // Mittelfinne vom Dach bis zum Heck
    const fin = [];
    const fz0 = K.zAt(0.5), fz1 = K.zAt(0.97), fy = (z) => Math.max(K.roof(z), K.top(0, z));
    for (let i = 0; i <= 20; i++) { const z = lerp(fz0, fz1, i / 20); fin.push([z, fy(z) + 0.022 * Math.sin(Math.PI / 2 * Math.min(1, i / 3))]); }
    for (let i = 20; i >= 0; i--) { const z = lerp(fz0, fz1, i / 20); fin.push([z, fy(z) - 0.03]); }
    K.fin(fin, 0.02, 0, 'paint', 0.005);
    // --- Heck: Leuchtenband, Gitter, Endrohre seitlich übereinander, Diffusor
    K.decal('rear', [K.rrect(0, 0.845, 1.86, 0.11, 0.03)], 'black', { off: 0.004, mirror: false });
    K.decal('rear', [K.rrect(0, 0.845, 1.74, 0.018, 0.009)], 'tail', { off: 0.008, mirror: false });
    K.decal('rear', [K.rrect(0, 0.56, 1.56, 0.36, 0.06)], 'mesh', { off: 0.004, mirror: false });
    for (const y of [0.5, 0.635]) K.exhaust(0.6, y, zR + 0.01, 0.052, { mirror: true, len: 0.2 });
    plate(K, 0.58);
    diffuser(K, [-0.62, -0.38, -0.13, 0.13, 0.38, 0.62], 0.85);
    // aktiver Heckflügel (bündig im Deck, fährt aus)
    K.wing({ z: zR - 0.42, y: K.top(0, zR - 0.42) + 0.025, span: 1.72, chord: 0.36, thick: 0.08, camber: 0.03, aoa: 0.04, mat: 'paint', active: true, mounts: [{ x: 0.42, h: 0.2, d: 0.14 }] });
  },
};

// =============================================================================================
// Koenigsegg Jesko Absolut: niedrige, breite Front mit Mundöffnung, Visier-Frontscheibe, große
// Haubenauslässe, Seitenhutze hinter der Tür, langes glattes Heck mit zwei Finnen statt Flügel,
// kleine Rückleuchten außen, Auspuff mittig, verkleidete Hinterräder
DESIGNS['jesko-absolut'] = {
  fo: 0.44,
  yb: [[0, 0.18], [0.06, 0.11], [0.15, 0.095], [0.8, 0.095], [0.9, 0.16], [1, 0.34]],
  top: [[0, 0.46], [0.03, 0.53], [0.08, 0.6], [0.15, 0.65], [0.22, 0.7], [0.31, 0.78], [0.42, 0.88], [0.56, 0.97], [0.7, 1.0], [0.82, 0.99], [0.92, 0.965], [1, 0.93]],
  plan: [[0, 0.8], [0.03, 0.9], [0.1, 0.975], [0.19, 1.0], [0.3, 0.975], [0.45, 0.945], [0.6, 0.97], [0.75, 1.0], [0.9, 0.98], [1, 0.92]],
  crown: [[0, 0.03], [0.12, -0.01], [0.25, 0.0], [0.4, 0.05], [1, 0.05]],
  podF: { h: 0.07, lz: 0.7, w: 0.3 }, podR: { h: 0.1, lz: 1.0, w: 0.3 },
  gh: {
    ws: 0.31, roofA: 0.45, roofB: 0.57, rear: 0.75, sideEnd: 0.6,
    roof: [[0.31, 0.84], [0.45, 1.19], [0.5, 1.21], [0.57, 1.19], [0.66, 1.12], [0.75, 1.02]],
    bw: [[0.31, 0.74], [0.45, 0.7], [0.57, 0.67], [0.75, 0.55]],
    tw: [[0.31, 0.62], [0.45, 0.56], [0.57, 0.52], [0.75, 0.4]],
    crown: 0.05, rc: 0.1,
  },
  colors: { aPillar: 'glass', rearWin: 'paint' },
  wheel: { spokes: 5, style: 'twin', rim: '#34373c', caliper: '#c8a53a', rearCover: 'carbon' },
  details(K) {
    const { zF, zR, hw } = K;
    // Front
    vent(K, 'front', K.smooth([[-0.46, 0.2], [0.46, 0.2], [0.53, 0.27], [0.46, 0.34], [-0.46, 0.34], [-0.53, 0.27]], 2));
    vent(K, 'front', K.smooth([[0.6, 0.2], [0.84, 0.21], [0.88, 0.37], [0.78, 0.42], [0.63, 0.34]], 2), { mirror: true });
    const hl = K.smooth([[0.44, 0.5], [0.84, 0.52], [0.9, 0.58], [0.82, 0.615], [0.48, 0.56]], 1);
    lamp(K, 'front', hl, [...K.stroke([[0.5, 0.555], [0.8, 0.595], [0.87, 0.58]], 0.016), K.rrect(0.6, 0.535, 0.08, 0.028, 0.01), K.rrect(0.71, 0.55, 0.08, 0.028, 0.01)], 'head', { mirror: true });
    K.decal('front', [K.ell(0, 0.42, 0.032, 0.028, 16)], 'chrome', { off: 0.006, mirror: false });
    splitter(K, 0.86);
    // Haubenauslässe und Motorabdeckung
    K.decal('top', [K.smooth([[0.1, zF + 0.42], [0.46, zF + 0.47], [0.5, zF + 0.86], [0.13, zF + 0.88]], 1)], 'matte', { off: 0.003 });
    K.decal('top', slots(0.14, 0.46, zF + 0.5, zF + 0.84, 6, 0.5, 'z'), 'carbon', { off: 0.006 });
    K.decal('top', slots(0.08, 0.42, 0.5, 1.4, 9, 0.5), 'matte', { off: 0.003 });
    // Seite: Hutze hinter der Tür, Türfuge, Spiegel am Türfuß
    vent(K, 'side', K.smooth([[0.14, 0.8], [0.64, 0.83], [0.68, 0.7], [0.6, 0.48], [0.44, 0.44], [0.26, 0.6]], 1), { inset: 0.028 });
    doorLines(K, -1.0, 0.12, 0.28, 0.86, 0.1);
    K.mirror({ z: -0.8, y: 0.96, x: hw + 0.03, len: 0.17, w: 0.075, h: 0.05, armMat: 'black' });
    // Heck: Gitterfeld, kleine Leuchten außen, Endrohr mittig, Diffusor, zwei Finnen
    vent(K, 'rear', K.rrect(0, 0.62, 1.36, 0.36, 0.06));
    lamp(K, 'rear', K.rrect(0.84, 0.83, 0.24, 0.07, 0.03), [K.rrect(0.84, 0.83, 0.2, 0.022, 0.011), K.ell(0.76, 0.83, 0.022, 0.022, 12)], 'tail', { mirror: true });
    K.exhaust(0, 0.7, rearZ(K, 0, 0.7) + 0.01, 0.075, { len: 0.22 });
    plate(K, 0.5);
    diffuser(K, [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6], 0.85);
    for (const x of [0.6, -0.6]) deckFin(K, x, 0.83, 0.995, 0.17, { lead: 0.7, thick: 0.018 });
  },
};

// =============================================================================================
// Rimac Nevera: glatte Tropfenform, schmale L-Scheinwerfer, breite untere Öffnung, Haubenkanal,
// „Krawatten“-Einlass vor dem Hinterrad, durchgehendes Leuchtenband, aktiver Flügel im Deck, kein Auspuff
DESIGNS.nevera = {
  fo: 0.47,
  top: [[0, 0.5], [0.03, 0.56], [0.08, 0.62], [0.15, 0.67], [0.22, 0.71], [0.32, 0.8], [0.45, 0.9], [0.6, 0.97], [0.75, 1.0], [0.88, 0.98], [1, 0.94]],
  plan: [[0, 0.8], [0.03, 0.9], [0.1, 0.97], [0.2, 1.0], [0.32, 0.975], [0.48, 0.95], [0.62, 0.975], [0.78, 1.0], [0.92, 0.975], [1, 0.9]],
  crown: 0.05,
  podF: { h: 0.05, lz: 0.75, w: 0.32 }, podR: { h: 0.11, lz: 1.0, w: 0.3 },
  gh: {
    ws: 0.32, roofA: 0.46, roofB: 0.58, rear: 0.77, sideEnd: 0.62,
    roof: [[0.32, 0.84], [0.46, 1.19], [0.52, 1.208], [0.58, 1.19], [0.68, 1.12], [0.77, 1.03]],
    bw: [[0.32, 0.74], [0.46, 0.7], [0.58, 0.66], [0.77, 0.54]],
    tw: [[0.32, 0.62], [0.46, 0.56], [0.58, 0.53], [0.77, 0.42]],
    crown: 0.05, rc: 0.1,
  },
  wheel: { spokes: 5, style: 'twin', rim: '#2f3236', caliper: '#cfd1d4' },
  details(K) {
    const { zF, zR, hw } = K;
    // Front: breite Öffnung unten, Ecköffnungen, L-Scheinwerfer, Haubenkanal
    vent(K, 'front', K.smooth([[-0.58, 0.17], [0.58, 0.17], [0.66, 0.24], [0.6, 0.35], [-0.6, 0.35], [-0.66, 0.24]], 2));
    vent(K, 'front', K.smooth([[0.72, 0.2], [0.86, 0.22], [0.88, 0.42], [0.76, 0.44]], 1), { mirror: true });
    const hl = K.smooth([[0.42, 0.555], [0.86, 0.565], [0.9, 0.615], [0.47, 0.61]], 1);
    lamp(K, 'front', hl, [...K.stroke([[0.47, 0.598], [0.87, 0.6]], 0.014), ...K.stroke([[0.84, 0.6], [0.82, 0.565]], 0.014), K.rrect(0.66, 0.578, 0.14, 0.02, 0.008)], 'head', { mirror: true });
    splitter(K, 0.88);
    K.decal('top', [K.smooth([[-0.18, zF + 0.3], [0.18, zF + 0.3], [0.22, zF + 0.78], [-0.22, zF + 0.78]], 1)], 'matte', { off: 0.003, mirror: false });
    K.decal('top', [K.rrect(0, zF + 0.56, 0.34, 0.3, 0.03)], 'carbon', { off: 0.006, mirror: false });
    // Seite: Krawatten-Einlass, Türfuge, Spiegel
    const tie = K.smooth([[-0.02, 0.85], [0.44, 0.87], [0.38, 0.64], [0.29, 0.36], [0.18, 0.35], [0.12, 0.62]], 2);
    K.decal('side', [tie], 'carbon', { off: 0.003 });
    K.decal('side', [inset(tie, 0.035)], 'matte', { off: 0.006 });
    doorLines(K, -0.95, 0.44, 0.27, 0.86, 0.1);
    K.mirror({ z: -0.72, y: 0.98, x: hw + 0.02, len: 0.17, w: 0.075, h: 0.05, armMat: 'black' });
    // Heck: Leuchtenband, großes dunkles Feld, Diffusor, Flügel im Deck
    K.decal('rear', [K.rrect(0, 0.855, 1.82, 0.075, 0.03)], 'black', { off: 0.004 });
    K.decal('rear', [K.rrect(0, 0.855, 1.76, 0.02, 0.01)], 'tail', { off: 0.008 });
    // Elektroauto: kein Gitter und kein Auspuff – Lackfläche, unten breites Carbonfeld mit mittiger Rückfahr-/Nebelleuchte
    K.decal('rear', [K.smooth([[-0.84, 0.35], [0.84, 0.35], [0.88, 0.43], [0.8, 0.5], [-0.8, 0.5], [-0.88, 0.43]], 2)], 'carbon', { off: 0.004, mirror: false });
    K.decal('rear', [K.rrect(0, 0.42, 0.16, 0.035, 0.012)], 'black', { off: 0.007, mirror: false });
    K.decal('rear', [K.rrect(0, 0.42, 0.13, 0.014, 0.006)], 'tail', { off: 0.01, mirror: false });
    K.decal('rear', K.stroke([[-0.7, 0.66], [0.7, 0.66]], 0.004), 'matte', { off: 0.004, mirror: false });
    plate(K, 0.585);
    diffuser(K, [-0.62, -0.38, -0.14, 0.14, 0.38, 0.62], 0.8);
    K.wing({ z: zR - 0.32, y: K.top(0, zR - 0.32) + 0.02, span: 1.5, chord: 0.3, thick: 0.07, camber: 0.03, aoa: 0.03, mat: 'paint', active: true, mounts: [{ x: 0.42, h: 0.14, d: 0.12 }] });
  },
};

// =============================================================================================
// Bugatti Tourbillon: kleineres Hufeisen, vierteilige schmale Scheinwerfer auf „fliegenden“
// Kotflügeln mit Luftkanal darunter, nach vorn gekeilte Bugatti-Linie, Mittelgrat von der Haube bis
// zum Heck mit drittem Bremslicht, durchgehende Leuchte von Kante zu Kante, sehr hoher Diffusor
DESIGNS.tourbillon = {
  fo: 0.48,
  yb: [[0, 0.19], [0.06, 0.12], [0.15, 0.1], [0.8, 0.1], [0.9, 0.18], [1, 0.4]],
  top: [[0, 0.52], [0.025, 0.57], [0.08, 0.62], [0.2, 0.69], [0.3, 0.78], [0.4, 0.85], [0.5, 0.9], [0.62, 0.96], [0.72, 0.98], [0.85, 0.97], [0.95, 0.95], [1, 0.92]],
  plan: [[0, 0.76], [0.03, 0.88], [0.1, 0.96], [0.2, 1.0], [0.3, 0.98], [0.45, 0.94], [0.62, 0.97], [0.78, 1.0], [0.9, 0.985], [1, 0.93]],
  crown: 0.05,
  podF: { h: 0.06, lz: 0.7, w: 0.3 }, podR: { h: 0.08, lz: 0.95, w: 0.32 },
  gh: {
    ws: 0.3, roofA: 0.43, roofB: 0.55, rear: 0.75, sideEnd: 0.6,
    roof: [[0.3, 0.79], [0.43, 1.17], [0.49, 1.19], [0.55, 1.175], [0.65, 1.1], [0.75, 1.0]],
    bw: [[0.3, 0.73], [0.43, 0.69], [0.55, 0.66], [0.75, 0.55]],
    tw: [[0.3, 0.62], [0.43, 0.55], [0.55, 0.52], [0.75, 0.41]],
    crown: 0.05, rc: 0.1,
  },
  colors: { rearWin: 'paint' },
  wheel: { spokes: 12, style: 'many', rim: '#a3a7ad', caliper: '#2b2d31' },
  details(K) {
    const { zF, zR, hw } = K;
    // Front: Hufeisen mit Chromrahmen
    const shoe = K.smooth([[-0.08, 0.27], [0.08, 0.27], [0.1, 0.42], [0.095, 0.48], [0.058, 0.52], [0, 0.53], [-0.058, 0.52], [-0.095, 0.48], [-0.1, 0.42]], 2);
    K.decal('front', [shoe], 'mesh', { off: 0.004, mirror: false });
    const rim = shoe.map(([u, v]) => { const h = K.hit('front', u * 1.05, v); return h ? [h.p[0] + h.n[0] * 0.01, h.p[1] + h.n[1] * 0.01, h.p[2] + h.n[2] * 0.01] : null; }).filter(Boolean);
    rim.push(rim[0]); K.tube(rim, 0.01, 'chrome', 60, 8);
    vent(K, 'front', K.smooth([[0.16, 0.2], [0.76, 0.2], [0.85, 0.27], [0.81, 0.39], [0.5, 0.42], [0.21, 0.38], [0.14, 0.3]], 2), { mirror: true });
    // Scheinwerfer: schmales Band mit vier LED-Elementen, darunter Luftkanal
    lamp(K, 'front', K.smooth([[0.5, 0.52], [0.9, 0.55], [0.93, 0.6], [0.52, 0.575]], 1),
      [0, 1, 2, 3].map(i => K.rrect(0.57 + i * 0.095, 0.546 + i * 0.008, 0.075, 0.016, 0.007, 3, 0.07)), 'head', { mirror: true, lens: 0.006 });
    K.decal('front', [K.smooth([[0.55, 0.45], [0.9, 0.48], [0.92, 0.525], [0.56, 0.5]], 1)], 'matte', { off: 0.004, mirror: true });
    splitter(K, 0.9);
    // Seite: Bugatti-Linie, nach vorn gekeilt
    const cz = 0.05, cy = 0.56, rz = 0.36, ry = 0.33;
    const cLine = [[-0.75, 0.88], [-0.3, 0.9], [cz - 0.04, cy + ry]].concat(K.arc(cz, cy, rz, ry, Math.PI / 2, -Math.PI / 2, 22).slice(1)).concat([[-0.35, cy - ry + 0.03], [-0.85, cy - ry + 0.09]]);
    K.decal('side', [K.arc(cz + 0.03, cy + 0.02, rz + 0.09, ry - 0.05, Math.PI * 0.42, -Math.PI * 0.38, 16).concat(K.arc(cz, cy, rz + 0.02, ry + 0.01, -Math.PI * 0.38, Math.PI * 0.42, 16))], 'matte', { off: 0.003, maxLen: 0.04 });
    K.decal('side', K.stroke(cLine, 0.03), 'chrome', { off: 0.006, maxLen: 0.04 });
    doorLines(K, -1.0, cz + rz - 0.06, 0.27, 0.87, 0.12);
    K.mirror({ z: -0.66, y: 0.97, x: hw + 0.02, len: 0.17, w: 0.075, h: 0.048, armMat: 'black' });
    // Mittelgrat: Haube und Heck, am Ende drittes Bremslicht
    deckFin(K, 0, 0.03, 0.29, 0.016, { lead: 0.2, thick: 0.03 });
    deckFin(K, 0, 0.5, 0.985, 0.022, { lead: 0.1, thick: 0.026, roof: true });
    K.box(0.02, 0.012, 0.03, 0, K.top(0, zR - 0.03) + 0.012, zR - 0.025, 'tail');
    K.decal('top', slots(0.12, 0.36, 0.55, 1.35, 8, 0.5), 'matte', { off: 0.003 });
    // Heck: Leuchte von Kante zu Kante mit Schriftzug, hohes Gitter/Diffusorfeld, zwei schmale Auslässe
    K.decal('rear', [K.rrect(0, 0.82, 1.92, 0.06, 0.025)], 'black', { off: 0.004 });
    K.decal('rear', [K.rrect(0, 0.82, 1.88, 0.018, 0.009)], 'tail', { off: 0.008 });
    K.decal('rear', [K.rrect(0, 0.822, 0.3, 0.026, 0.006)], 'chrome', { off: 0.011 });
    vent(K, 'rear', K.rrect(0, 0.6, 1.56, 0.32, 0.06));
    for (const x of [0.24, -0.24]) K.exhaust(x, 0.46, rearZ(K, x, 0.46) + 0.01, 0.05, { sx: 2.4, sy: 0.42, len: 0.18 });
    plate(K, 0.64);
    diffuser(K, [-0.64, -0.4, -0.15, 0.15, 0.4, 0.64], 0.9, 'carbon', 0.15);
    K.wing({ z: zR - 0.4, y: K.top(0, zR - 0.4) + 0.025, span: 1.7, chord: 0.34, thick: 0.08, camber: 0.03, aoa: 0.04, mat: 'paint', active: true, mounts: [{ x: 0.4, h: 0.18, d: 0.13 }] });
  },
};

// =============================================================================================
// Hennessey Venom F5: flacher Keil, schmale gepfeilte Scheinwerfer, zweigeteilte Mundöffnung,
// Haubenauslässe, Einlässe in den hinteren Kotflügeln, breite Schweller, schmale Rückleuchten-Klingen,
// zentraler Auspuff, kleiner fester Heckflügel
DESIGNS['venom-f5'] = {
  fo: 0.45,
  top: [[0, 0.42], [0.03, 0.49], [0.08, 0.56], [0.15, 0.62], [0.22, 0.67], [0.31, 0.75], [0.45, 0.86], [0.6, 0.93], [0.78, 0.96], [0.9, 0.95], [1, 0.92]],
  plan: [[0, 0.74], [0.03, 0.87], [0.1, 0.96], [0.19, 1.0], [0.3, 0.975], [0.47, 0.94], [0.62, 0.97], [0.77, 1.0], [0.9, 0.98], [1, 0.92]],
  crown: [[0, 0.02], [0.15, 0.0], [0.3, 0.03], [0.5, 0.05], [1, 0.05]],
  podF: { h: 0.07, lz: 0.7, w: 0.3 }, podR: { h: 0.1, lz: 1.0, w: 0.3 },
  skirtH: 0.13,
  gh: {
    ws: 0.31, roofA: 0.44, roofB: 0.56, rear: 0.78, sideEnd: 0.6,
    roof: [[0.31, 0.79], [0.44, 1.12], [0.5, 1.13], [0.56, 1.12], [0.67, 1.06], [0.78, 0.99]],
    bw: [[0.31, 0.74], [0.44, 0.69], [0.56, 0.66], [0.78, 0.52]],
    tw: [[0.31, 0.6], [0.44, 0.54], [0.56, 0.51], [0.78, 0.38]],
    crown: 0.05, rc: 0.1,
  },
  colors: { rearWin: 'black' },
  wheel: { spokes: 5, style: 'y', rim: '#2a2c30', caliper: '#c21d1d' },
  details(K) {
    const { zF, zR, hw } = K;
    vent(K, 'front', K.smooth([[0.04, 0.17], [0.5, 0.17], [0.58, 0.24], [0.5, 0.32], [0.04, 0.3]], 2), { mirror: true });
    vent(K, 'front', K.smooth([[0.66, 0.2], [0.84, 0.21], [0.86, 0.38], [0.7, 0.36]], 1), { mirror: true });
    lamp(K, 'front', K.smooth([[0.42, 0.47], [0.84, 0.5], [0.9, 0.56], [0.46, 0.515]], 1),
      [...K.stroke([[0.46, 0.505], [0.86, 0.54]], 0.012), K.rrect(0.62, 0.497, 0.1, 0.018, 0.008, 3, 0.07), K.rrect(0.75, 0.509, 0.08, 0.018, 0.008, 3, 0.07)], 'head', { mirror: true });
    splitter(K, 0.84);
    K.decal('top', [K.smooth([[0.08, zF + 0.5], [0.44, zF + 0.55], [0.46, zF + 0.88], [0.1, zF + 0.9]], 1)], 'matte', { off: 0.003 });
    K.decal('top', slots(0.12, 0.42, zF + 0.56, zF + 0.86, 5, 0.5), 'carbon', { off: 0.006 });
    vent(K, 'side', K.smooth([[0.2, 0.8], [0.66, 0.8], [0.68, 0.56], [0.52, 0.44], [0.3, 0.6]], 2), { inset: 0.03 });
    doorLines(K, -0.98, 0.18, 0.28, 0.84, 0.1);
    K.mirror({ z: -0.75, y: 0.95, x: hw + 0.03, len: 0.17, w: 0.075, h: 0.05, armMat: 'black' });
    K.decal('top', slots(0.08, 0.4, 0.2, 1.1, 8, 0.5), 'matte', { off: 0.003 });
    // Heck
    vent(K, 'rear', K.rrect(0, 0.58, 1.5, 0.34, 0.07));
    lamp(K, 'rear', K.smooth([[0.45, 0.82], [0.9, 0.82], [0.93, 0.76], [0.88, 0.79], [0.47, 0.8]], 1), [...K.stroke([[0.47, 0.812], [0.88, 0.812], [0.915, 0.775]], 0.016)], 'tail', { mirror: true });
    K.exhaust(0, 0.62, rearZ(K, 0, 0.62) + 0.01, 0.07, { len: 0.2 });
    plate(K, 0.45);
    diffuser(K, [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6], 0.8);
    K.wing({ z: zR - 0.18, y: K.top(0, zR - 0.18) + 0.08, span: 1.62, chord: 0.24, thick: 0.08, camber: 0.04, aoa: 0.06, mat: 'carbon', active: false, mounts: [{ x: 0.5, h: 0.09, d: 0.1 }] });
  },
};

// =============================================================================================
// SSC Tuatara: sehr flach, lange spitze Nase, Tropfen-Kanzel mit kleinen Seitenscheiben, große
// Seitenhutzen, zwei hohe Heckfinnen außen über den schmalen Rückleuchten, dreieckiger Auspuff unten
DESIGNS.tuatara = {
  fo: 0.45,
  yb: [[0, 0.17], [0.06, 0.11], [0.15, 0.095], [0.8, 0.095], [0.9, 0.15], [1, 0.32]],
  top: [[0, 0.4], [0.03, 0.46], [0.08, 0.52], [0.15, 0.58], [0.22, 0.63], [0.32, 0.72], [0.45, 0.8], [0.6, 0.86], [0.75, 0.88], [0.88, 0.875], [1, 0.85]],
  plan: [[0, 0.72], [0.03, 0.86], [0.1, 0.96], [0.19, 1.0], [0.32, 0.97], [0.47, 0.93], [0.62, 0.97], [0.77, 1.0], [0.9, 0.985], [1, 0.94]],
  crown: [[0, 0.02], [0.2, 0.0], [0.35, 0.03], [0.6, 0.05], [1, 0.04]],
  podF: { h: 0.08, lz: 0.75, w: 0.3 }, podR: { h: 0.07, lz: 0.95, w: 0.32 },
  gh: {
    ws: 0.32, roofA: 0.43, roofB: 0.5, rear: 0.73, sideEnd: 0.55,
    roof: [[0.32, 0.76], [0.43, 1.05], [0.47, 1.07], [0.5, 1.06], [0.6, 1.0], [0.73, 0.91]],
    bw: [[0.32, 0.66], [0.43, 0.6], [0.5, 0.56], [0.73, 0.3]],
    tw: [[0.32, 0.52], [0.43, 0.46], [0.5, 0.42], [0.73, 0.15]],
    crown: 0.06, rc: 0.12, rcy: 0.9,
  },
  colors: { rearWin: 'glass' },
  wheel: { spokes: 5, style: 'twin', rim: '#202225', caliper: '#b8862b' },
  details(K) {
    const { zF, zR, hw } = K;
    vent(K, 'front', K.smooth([[-0.4, 0.17], [0.4, 0.17], [0.46, 0.22], [0.4, 0.285], [-0.4, 0.285], [-0.46, 0.22]], 2));
    vent(K, 'front', K.smooth([[0.56, 0.18], [0.82, 0.19], [0.84, 0.33], [0.6, 0.31]], 1), { mirror: true });
    lamp(K, 'front', K.smooth([[0.44, 0.445], [0.86, 0.47], [0.9, 0.51], [0.48, 0.49]], 1),
      [...K.stroke([[0.48, 0.478], [0.86, 0.494]], 0.012), K.rrect(0.62, 0.466, 0.09, 0.016, 0.008, 3, 0.06), K.rrect(0.74, 0.474, 0.07, 0.016, 0.008, 3, 0.06)], 'head', { mirror: true });
    splitter(K, 0.84);
    K.decal('top', [K.smooth([[0.12, zF + 0.4], [0.4, zF + 0.44], [0.42, zF + 0.7], [0.14, zF + 0.72]], 1)], 'matte', { off: 0.003 });
    K.decal('top', slots(0.16, 0.38, zF + 0.46, zF + 0.68, 4, 0.5), 'carbon', { off: 0.006 });
    vent(K, 'side', K.smooth([[0.06, 0.72], [0.62, 0.76], [0.66, 0.5], [0.5, 0.36], [0.24, 0.42]], 2), { inset: 0.028 });
    doorLines(K, -0.98, 0.06, 0.27, 0.76, 0.1);
    K.mirror({ z: -0.82, y: 0.86, x: hw + 0.02, len: 0.16, w: 0.07, h: 0.045, armMat: 'black' });
    // Heck: Gitterfeld, schmale Leuchten unter den Finnen, Dreiecks-Auspuff, Finnen
    vent(K, 'rear', K.rrect(0, 0.55, 1.46, 0.3, 0.06));
    lamp(K, 'rear', K.smooth([[0.5, 0.75], [0.97, 0.77], [0.97, 0.8], [0.52, 0.785]], 1), [...K.stroke([[0.53, 0.766], [0.95, 0.785]], 0.014)], 'tail', { mirror: true });
    K.exhaust(0, 0.47, rearZ(K, 0, 0.47) + 0.01, 0.075, { shape: 'tri', rot: Math.PI / 2, len: 0.2 });
    plate(K, 0.63);
    diffuser(K, [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6], 0.8);
    for (const x of [0.8, -0.8]) deckFin(K, x, 0.8, 0.995, 0.2, { lead: 0.75, thick: 0.02, back: 0.15 });
  },
};

// =============================================================================================
// Aston Martin Valkyrie: Le-Mans-Prototyp für die Straße — erhöhter Kiel in der Mitte, freistehende
// vordere Kotflügel mit winzigen Scheinwerfern, tiefe Luftkanäle dazwischen, schmale Tropfenkanzel,
// Haifischflosse, verkleidete Hinterräder, riesige Venturi-Tunnel, Kameras statt Spiegel
DESIGNS.valkyrie = {
  fo: 0.5,
  yb: [[0, 0.16], [0.06, 0.1], [0.15, 0.09], [0.75, 0.09], [0.88, 0.2], [1, 0.46]],
  top: [[0, 0.3], [0.05, 0.36], [0.15, 0.42], [0.25, 0.48], [0.3, 0.55], [0.4, 0.62], [0.55, 0.66], [0.65, 0.72], [0.75, 0.8], [0.85, 0.84], [1, 0.82]],
  plan: [[0, 0.72], [0.05, 0.86], [0.12, 0.96], [0.2, 1.0], [0.3, 0.96], [0.45, 0.9], [0.6, 0.95], [0.75, 1.0], [0.9, 0.99], [1, 0.95]],
  crown: [[0, 0.0], [0.3, 0.0], [0.45, 0.02], [0.7, 0.04], [1, 0.04]],
  podF: { h: 0.12, lz: 0.85, w: 0.2, dz: -0.25 }, podR: { h: 0.08, lz: 0.9, w: 0.32 },
  pods: (g) => [{ z: g.zAt(0.12), lz: 0.9, x: 0, w: 0.2, h: 0.2 }],
  gh: {
    ws: 0.3, roofA: 0.42, roofB: 0.5, rear: 0.7, sideEnd: 0.52,
    roof: [[0.3, 0.66], [0.42, 1.04], [0.47, 1.07], [0.5, 1.06], [0.6, 0.98], [0.7, 0.88]],
    bw: [[0.3, 0.48], [0.42, 0.44], [0.5, 0.42], [0.7, 0.14]],
    tw: [[0.3, 0.36], [0.42, 0.31], [0.5, 0.28], [0.7, 0.06]],
    crown: 0.07, rc: 0.12, rcy: 0.9,
  },
  colors: { rearWin: 'paint' },
  wheel: { spokes: 10, style: 'many', rim: '#2f3134', caliper: '#c0c3c8', lock: true },
  details(K) {
    const { zF, zR, hw } = K;
    // Front: Kanaleinlässe zwischen Kiel und Kotflügeln, winzige Scheinwerfer, Splitter
    vent(K, 'front', K.smooth([[0.13, 0.12], [0.6, 0.12], [0.64, 0.2], [0.6, 0.34], [0.2, 0.36], [0.13, 0.26]], 2), { mirror: true });
    lamp(K, 'front', K.rrect(0.83, 0.56, 0.11, 0.04, 0.015), [K.rrect(0.81, 0.56, 0.05, 0.014, 0.007), K.rrect(0.865, 0.56, 0.025, 0.014, 0.007)], 'head', { mirror: true, house: 'metal' });
    K.decal('front', [K.smooth([[-0.06, 0.3], [0.06, 0.3], [0.08, 0.36], [0, 0.38], [-0.08, 0.36]], 1)], 'matte', { off: 0.004, mirror: false });
    splitter(K, 0.92, 0.06, 0.4);
    // Seite: Luftaustritt hinter dem Vorderrad, Kameras
    vent(K, 'side', K.smooth([[K.zAt(0.3), 0.3], [K.zAt(0.4), 0.3], [K.zAt(0.42), 0.55], [K.zAt(0.3), 0.6]], 1), { inset: 0.025 });
    for (const s of [1, -1]) K.box(0.08, 0.025, 0.05, s * (K.B.beltAt(0.36).x + 0.05), K.B.beltAt(0.36).y + 0.07, K.zAt(0.36), 'black');
    // Haifischflosse mit kleinem Bremslicht, Auspuffrohre oben aus dem Heck
    deckFin(K, 0, 0.52, 0.97, 0.18, { lead: 0.92, thick: 0.022, roof: true, shape: (f) => 0.55 + 0.45 * f });
    K.box(0.014, 0.05, 0.02, 0, K.top(0, K.zAt(0.97)) + 0.16, K.zAt(0.97) - 0.01, 'tail');
    for (const x of [0.11, -0.11]) K.exhaust(x, K.top(x, zR - 0.3) + 0.06, zR - 0.18, 0.055, { len: 0.3 });
    spat(K, { yLow: 0.22 });
    // Heck: Venturi-Tunnel, winzige Leuchten
    vent(K, 'rear', K.smooth([[-0.86, 0.5], [0.86, 0.5], [0.9, 0.62], [0.8, 0.74], [-0.8, 0.74], [-0.9, 0.62]], 2), { inset: 0.025 });
    for (const x of [0.48, -0.48]) K.decal('rear', [K.rrect(x, 0.36, 0.62, 0.3, 0.1)], 'matte', { off: 0.004 });
    lamp(K, 'rear', null, [...K.stroke([[0.25, 0.79], [0.62, 0.8], [0.85, 0.74]], 0.012)], 'tail', { mirror: true });
    plate(K, 0.62, 'rear', 0.46, 0.1);
    diffuser(K, [-0.84, -0.48, -0.12, 0.12, 0.48, 0.84], 0.9, 'carbon', 0.1);
    K.wing({ z: zR - 0.3, y: K.top(0.5, zR - 0.3) + 0.05, span: 1.36, chord: 0.36, thick: 0.08, camber: 0.05, aoa: 0.08, flap: true, mat: 'carbon', active: true, end: { h: 0.14, top: 0.05 }, mounts: [{ x: 0.3, h: 0.08, d: 0.12 }] });
  },
};

// =============================================================================================
// Mercedes-AMG ONE: Dachhutze, die in eine senkrechte Finne bis zum Flügel übergeht, Lamellen auf
// den vorderen Kotflügeln, schmale zweiteilige Scheinwerfer, ein großer und zwei kleine Endrohre in
// der Mitte, Rückleuchten aus je drei Rauten, zweiteiliger Heckflügel (DRS)
DESIGNS['amg-one'] = {
  fo: 0.47,
  top: [[0, 0.46], [0.03, 0.52], [0.08, 0.58], [0.15, 0.63], [0.22, 0.68], [0.33, 0.78], [0.45, 0.88], [0.6, 0.95], [0.75, 0.98], [0.88, 0.97], [1, 0.94]],
  plan: [[0, 0.78], [0.03, 0.89], [0.1, 0.97], [0.2, 1.0], [0.33, 0.97], [0.48, 0.94], [0.62, 0.97], [0.77, 1.0], [0.9, 0.98], [1, 0.92]],
  crown: 0.05,
  podF: { h: 0.06, lz: 0.7, w: 0.3 }, podR: { h: 0.09, lz: 1.0, w: 0.3 },
  gh: {
    ws: 0.33, roofA: 0.45, roofB: 0.57, rear: 0.75, sideEnd: 0.6,
    roof: [[0.33, 0.82], [0.45, 1.1], [0.5, 1.12], [0.57, 1.1], [0.66, 1.05], [0.75, 0.99]],
    bw: [[0.33, 0.72], [0.45, 0.68], [0.57, 0.64], [0.75, 0.52]],
    tw: [[0.33, 0.58], [0.45, 0.52], [0.57, 0.48], [0.75, 0.36]],
    crown: 0.05, rc: 0.1,
  },
  colors: { roof: 'black', rail: 'black', aPillar: 'black', rearWin: 'paint' },
  wheel: { spokes: 10, style: 'many', rim: '#2c2e32', caliper: '#c8c9cc' },
  details(K) {
    const { zF, zR, hw } = K;
    vent(K, 'front', K.smooth([[-0.42, 0.18], [0.42, 0.18], [0.48, 0.25], [0.42, 0.34], [-0.42, 0.34], [-0.48, 0.25]], 2));
    vent(K, 'front', K.smooth([[0.54, 0.19], [0.86, 0.2], [0.9, 0.42], [0.8, 0.46], [0.58, 0.38]], 2), { mirror: true });
    K.decal('front', [K.ring(0, 0.43, 0.03, 0.042, 24)], 'chrome', { off: 0.006, mirror: false });
    lamp(K, 'front', K.smooth([[0.48, 0.52], [0.86, 0.545], [0.9, 0.6], [0.52, 0.57]], 1),
      [K.rrect(0.6, 0.544, 0.11, 0.022, 0.01, 3, 0.06), K.rrect(0.75, 0.556, 0.11, 0.022, 0.01, 3, 0.06), ...K.stroke([[0.52, 0.565], [0.88, 0.585]], 0.008)], 'head', { mirror: true });
    splitter(K, 0.88, 0.07, 0.35);
    // Lamellen über den Vorderrädern
    K.decal('top', slots(0.58, 0.88, -K.a - 0.32, -K.a + 0.12, 8, 0.5), 'matte', { off: 0.003 });
    // Dachhutze und Finne
    scoop(K, K.zAt(0.445), K.zAt(0.6), 0.11, 0.15);
    deckFin(K, 0, 0.58, 0.97, 0.13, { lead: 0.05, thick: 0.03, roof: true, shape: (f) => 1 - 0.35 * f });
    // Seite
    vent(K, 'side', K.smooth([[0.12, 0.66], [0.66, 0.7], [0.7, 0.48], [0.56, 0.36], [0.24, 0.4]], 2), { inset: 0.028 });
    doorLines(K, -0.98, 0.14, 0.27, 0.86, 0.1);
    K.mirror({ z: -0.76, y: 0.96, x: hw + 0.03, len: 0.17, w: 0.075, h: 0.05, armMat: 'black' });
    // Heck
    vent(K, 'rear', K.rrect(0, 0.56, 1.56, 0.36, 0.07));
    lamp(K, 'rear', K.smooth([[0.52, 0.825], [0.93, 0.84], [0.95, 0.875], [0.54, 0.86]], 1), [...K.stroke([[0.56, 0.842], [0.92, 0.857]], 0.012)], 'tail', { mirror: true });
    const ey = 0.56, ez = rearZ(K, 0, ey) + 0.01;
    K.exhaust(0, ey, ez, 0.075, { len: 0.22 });
    K.exhaust(0.17, ey + 0.01, ez, 0.04, { len: 0.18, mirror: true });
    plate(K, 0.4);
    diffuser(K, [-0.62, -0.38, -0.14, 0.14, 0.38, 0.62], 0.85);
    K.wing({ z: zR - 0.22, y: K.top(0, zR - 0.22) + 0.24, span: 1.78, chord: 0.36, thick: 0.09, camber: 0.05, aoa: 0.08, flap: true, mat: 'carbon', active: true, end: { h: 0.16, top: 0.06 }, mounts: [{ x: 0.36, h: 0.22, d: 0.18, swan: true }] });
  },
};

// =============================================================================================
// McLaren P1: Scheinwerfer in Form des McLaren-Schwungs mit L-Tagfahrlicht, zwei „Nüstern“ in der
// Haube, große Seitenhutzen, Schnorchel auf dem Dach, offenes Heck mit bogenförmigem Leuchtband,
// einzelnes zentrales Endrohr, großer aktiver Flügel
DESIGNS.p1 = {
  fo: 0.45,
  top: [[0, 0.45], [0.03, 0.51], [0.08, 0.57], [0.15, 0.62], [0.22, 0.66], [0.33, 0.76], [0.45, 0.87], [0.6, 0.95], [0.75, 0.97], [0.88, 0.95], [1, 0.92]],
  plan: [[0, 0.76], [0.03, 0.88], [0.1, 0.97], [0.19, 1.0], [0.33, 0.97], [0.48, 0.93], [0.62, 0.97], [0.77, 1.0], [0.9, 0.98], [1, 0.93]],
  crown: 0.05,
  podF: { h: 0.06, lz: 0.7, w: 0.3 }, podR: { h: 0.09, lz: 1.0, w: 0.3 },
  gh: {
    ws: 0.33, roofA: 0.45, roofB: 0.56, rear: 0.76, sideEnd: 0.6,
    roof: [[0.33, 0.8], [0.45, 1.1], [0.5, 1.12], [0.56, 1.1], [0.66, 1.04], [0.76, 0.97]],
    bw: [[0.33, 0.72], [0.45, 0.68], [0.56, 0.64], [0.76, 0.5]],
    tw: [[0.33, 0.58], [0.45, 0.52], [0.56, 0.48], [0.76, 0.34]],
    crown: 0.05, rc: 0.1,
  },
  colors: { rearWin: 'black' },
  wheel: { spokes: 5, style: 'twin', rim: '#2b2d31', caliper: '#d0d1d3' },
  details(K) {
    const { zF, zR, hw } = K;
    vent(K, 'front', K.smooth([[-0.36, 0.17], [0.36, 0.17], [0.42, 0.23], [0.36, 0.3], [-0.36, 0.3], [-0.42, 0.23]], 2));
    vent(K, 'front', K.smooth([[0.48, 0.19], [0.84, 0.2], [0.88, 0.44], [0.74, 0.47], [0.52, 0.36]], 2), { mirror: true });
    const sw = K.smooth([[0.44, 0.52], [0.8, 0.54], [0.9, 0.6], [0.86, 0.63], [0.74, 0.585], [0.5, 0.57]], 1);
    lamp(K, 'front', sw, [...K.stroke([[0.5, 0.548], [0.8, 0.566], [0.87, 0.61]], 0.014), ...K.stroke([[0.52, 0.548], [0.52, 0.528]], 0.014), K.ell(0.64, 0.556, 0.03, 0.012, 12)], 'head', { mirror: true });
    splitter(K, 0.84, 0.05, 0.32);
    // Nüstern in der Haube
    K.decal('top', [K.smooth([[0.1, zF + 0.2], [0.28, zF + 0.22], [0.3, zF + 0.44], [0.12, zF + 0.46]], 1)], 'matte', { off: 0.003 });
    K.decal('top', [K.smooth([[0.13, zF + 0.25], [0.26, zF + 0.26], [0.27, zF + 0.41], [0.14, zF + 0.42]], 1)], 'mesh', { off: 0.006 });
    scoop(K, K.zAt(0.465), K.zAt(0.58), 0.08, 0.075);
    // große Seitenhutze
    vent(K, 'side', K.smooth([[-0.14, 0.78], [0.6, 0.82], [0.68, 0.56], [0.56, 0.36], [0.3, 0.38], [0.02, 0.6]], 2), { inset: 0.03 });
    doorLines(K, -0.98, 0.0, 0.27, 0.84, 0.1);
    K.mirror({ z: -0.74, y: 0.96, x: hw + 0.03, len: 0.16, w: 0.07, h: 0.05, armMat: 'black' });
    K.decal('top', slots(0.1, 0.4, 0.3, 1.15, 9, 0.5), 'matte', { off: 0.003 });
    // Heck: offenes Gitter, Leuchtbogen, Endrohr mittig oben
    vent(K, 'rear', K.smooth([[-0.86, 0.32], [0.86, 0.32], [0.9, 0.5], [0.86, 0.76], [0.6, 0.8], [-0.6, 0.8], [-0.86, 0.76], [-0.9, 0.5]], 2));
    K.decal('rear', K.stroke(K.smooth([[-0.93, 0.5], [-0.9, 0.78], [-0.7, 0.84], [0, 0.85], [0.7, 0.84], [0.9, 0.78], [0.93, 0.5]], 2, false), 0.02), 'tail', { off: 0.009 });
    K.exhaust(0, 0.66, rearZ(K, 0, 0.66) + 0.01, 0.085, { len: 0.22, sx: 1.15, sy: 0.85 });
    plate(K, 0.42);
    diffuser(K, [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6], 0.8);
    K.wing({ z: zR - 0.26, y: K.top(0, zR - 0.26) + 0.04, span: 1.6, chord: 0.34, thick: 0.08, camber: 0.04, aoa: 0.05, mat: 'carbon', active: true, mounts: [{ x: 0.3, h: 0.15, d: 0.14 }] });
  },
};

// =============================================================================================
// Ferrari LaFerrari: tiefe spitze Nase mit zwei großen Öffnungen, kleine schräge Scheinwerfer auf den
// hohen Kotflügeln, tropfenförmiger Luftauslass in der Haube, schwarzes Dach, große Seitenhutzen,
// runde Rückleuchten, Doppelauspuff mittig, aktiver Spoiler
DESIGNS.laferrari = {
  fo: 0.45,
  top: [[0, 0.36], [0.03, 0.42], [0.08, 0.48], [0.15, 0.53], [0.22, 0.57], [0.33, 0.68], [0.45, 0.82], [0.6, 0.92], [0.75, 0.98], [0.88, 0.98], [1, 0.95]],
  plan: [[0, 0.7], [0.03, 0.85], [0.1, 0.96], [0.19, 1.0], [0.33, 0.97], [0.48, 0.93], [0.62, 0.97], [0.76, 1.0], [0.9, 0.985], [1, 0.94]],
  crown: [[0, 0.0], [0.1, -0.04], [0.25, -0.03], [0.36, 0.03], [0.6, 0.05], [1, 0.05]],
  podF: { h: 0.1, lz: 0.75, w: 0.26 }, podR: { h: 0.13, lz: 1.0, w: 0.3 },
  gh: {
    ws: 0.33, roofA: 0.45, roofB: 0.55, rear: 0.74, sideEnd: 0.58,
    roof: [[0.33, 0.74], [0.45, 1.1], [0.5, 1.116], [0.55, 1.1], [0.65, 1.04], [0.74, 0.99]],
    bw: [[0.33, 0.7], [0.45, 0.66], [0.55, 0.62], [0.74, 0.5]],
    tw: [[0.33, 0.56], [0.45, 0.5], [0.55, 0.46], [0.74, 0.34]],
    crown: 0.05, rc: 0.1,
  },
  colors: { roof: 'black', rail: 'black', aPillar: 'black', rearWin: 'black' },
  wheel: { spokes: 5, style: 'twin', rim: '#c8cbd0', caliper: '#d4a52a' },
  details(K) {
    const { zF, zR, hw } = K;
    vent(K, 'front', K.smooth([[0.12, 0.13], [0.6, 0.14], [0.66, 0.24], [0.58, 0.36], [0.22, 0.35], [0.12, 0.26]], 2), { mirror: true, inset: 0.022 });
    lamp(K, 'front', K.smooth([[0.6, 0.48], [0.71, 0.48], [0.88, 0.6], [0.82, 0.635]], 1), [...K.stroke([[0.64, 0.49], [0.84, 0.61]], 0.012), K.ell(0.73, 0.535, 0.025, 0.016, 12, 0.6)], 'head', { mirror: true, lens: 0.006 });
    K.decal('top', [K.smooth([[0, zF + 0.3], [0.15, zF + 0.46], [0.19, zF + 0.72], [-0.19, zF + 0.72], [-0.15, zF + 0.46]], 1)], 'matte', { off: 0.003, mirror: false });
    K.decal('top', [K.smooth([[0, zF + 0.4], [0.11, zF + 0.5], [0.14, zF + 0.68], [-0.14, zF + 0.68], [-0.11, zF + 0.5]], 1)], 'mesh', { off: 0.006, mirror: false });
    splitter(K, 0.84, 0.05, 0.3);
    // Seite
    const si = K.smooth([[0.04, 0.64], [0.6, 0.7], [0.66, 0.48], [0.5, 0.34], [0.2, 0.38]], 2);
    vent(K, 'side', si, { inset: 0.03 });
    K.decal('side', K.stroke([[0.1, 0.54], [0.62, 0.58]], 0.03), 'paint', { off: 0.01 });
    doorLines(K, -0.98, 0.04, 0.27, 0.82, 0.1);
    K.mirror({ z: -0.82, y: 0.9, x: hw + 0.02, len: 0.16, w: 0.07, h: 0.045, armMat: 'paint' });
    // Heck: runde Leuchten, Gitter, zwei Endrohre, Spoiler
    vent(K, 'rear', K.rrect(0, 0.54, 1.42, 0.34, 0.08));
    for (const x of [0.73, -0.73]) {
      K.decal('rear', [K.ell(x, 0.82, 0.085, 0.075, 24)], 'black', { off: 0.004 });
      K.decal('rear', [K.ring(x, 0.82, 0.036, 0.062, 24)], 'tail', { off: 0.008 });
      K.decal('rear', [K.ell(x, 0.82, 0.03, 0.03, 16)], 'redlens', { off: 0.008 });
    }
    const ez = rearZ(K, 0, 0.5) + 0.01;
    K.exhaust(0.1, 0.5, ez, 0.055, { len: 0.2, mirror: true });
    plate(K, 0.8, 'rear', 0.42, 0.1);
    diffuser(K, [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6], 0.8);
    K.wing({ z: zR - 0.2, y: K.top(0, zR - 0.2) + 0.02, span: 1.42, chord: 0.24, thick: 0.07, camber: 0.04, aoa: 0.04, mat: 'paint', active: true, mounts: [{ x: 0.4, h: 0.1, d: 0.1 }] });
  },
};

// =============================================================================================
// Porsche 918 Spyder: Porsche-Gesicht mit Vier-Punkt-Tagfahrlicht, drei Öffnungen vorn, Targa-Dach,
// Überrollbügel-Verkleidungen hinter den Sitzen, „Top Pipes“ oben aus dem Motordeck, schmale
// Rückleuchten außen, ausfahrender Flügel, Bremssättel in Acid Green
DESIGNS['918'] = {
  fo: 0.45,
  top: [[0, 0.5], [0.03, 0.55], [0.08, 0.6], [0.15, 0.64], [0.22, 0.67], [0.35, 0.78], [0.47, 0.88], [0.6, 0.94], [0.75, 0.96], [0.88, 0.94], [1, 0.9]],
  plan: [[0, 0.78], [0.03, 0.9], [0.1, 0.975], [0.19, 1.0], [0.35, 0.97], [0.5, 0.945], [0.62, 0.97], [0.77, 1.0], [0.9, 0.98], [1, 0.92]],
  crown: [[0, 0.03], [0.12, 0.0], [0.3, 0.03], [0.5, 0.05], [1, 0.05]],
  podF: { h: 0.07, lz: 0.75, w: 0.3 }, podR: { h: 0.12, lz: 1.0, w: 0.3 },
  rc: 0.11, rcy: 0.09,
  gh: {
    ws: 0.35, roofA: 0.47, roofB: 0.56, rear: 0.7, sideEnd: 0.58,
    roof: [[0.35, 0.84], [0.47, 1.15], [0.52, 1.167], [0.56, 1.15], [0.63, 1.08], [0.7, 1.0]],
    bw: [[0.35, 0.72], [0.47, 0.68], [0.56, 0.64], [0.7, 0.54]],
    tw: [[0.35, 0.56], [0.47, 0.5], [0.56, 0.46], [0.7, 0.36]],
    crown: 0.05, rc: 0.1,
  },
  colors: { roof: 'black', rail: 'black', rearWin: 'paint' },
  wheel: { spokes: 5, style: 'twin', rim: '#c3c6ca', caliper: '#a6ff00', lock: true },
  details(K) {
    const { zF, zR, hw } = K;
    vent(K, 'front', K.smooth([[-0.32, 0.16], [0.32, 0.16], [0.38, 0.24], [0.32, 0.34], [-0.32, 0.34], [-0.38, 0.24]], 2));
    vent(K, 'front', K.smooth([[0.48, 0.18], [0.84, 0.19], [0.88, 0.4], [0.74, 0.44], [0.52, 0.36]], 2), { mirror: true });
    const hl = K.smooth([[0.48, 0.5], [0.82, 0.52], [0.88, 0.58], [0.84, 0.63], [0.52, 0.6]], 1);
    lamp(K, 'front', hl, [0, 1, 2, 3].map(i => K.rrect(0.57 + (i % 2) * 0.05, 0.535 + Math.floor(i / 2) * 0.04, 0.03, 0.024, 0.006)), 'head', { mirror: true, lens: 0.012 });
    K.decal('front', [K.ell(0.76, 0.57, 0.045, 0.035, 16)], 'lens', { off: 0.008, mirror: true });
    splitter(K, 0.84, 0.03, 0.28);
    // Seite
    vent(K, 'side', K.smooth([[0.22, 0.6], [0.64, 0.62], [0.66, 0.46], [0.3, 0.44]], 1), { inset: 0.02 });
    doorLines(K, -0.92, 0.18, 0.27, 0.86, 0.1);
    K.mirror({ z: -0.7, y: 0.97, x: hw + 0.02, len: 0.16, w: 0.075, h: 0.05, armMat: 'paint' });
    // Bügelverkleidungen und Top Pipes
    for (const s of [1, -1]) {
      const x = s * 0.33, secs = [];
      for (let i = 0; i <= 6; i++) {
        const f = i / 6, z = K.zAt(lerp(0.555, 0.8, f)), base = K.top(x, z);
        const hh = 0.13 * (1 - f) ** 1.3 + 0.012;
        secs.push({ z, x, y: base + hh * 0.4, w: 0.12 * (1 - 0.3 * f), h: hh * 0.6 + 0.01, p: 2.6 });
      }
      K.loft(secs, 'paint', 18);
    }
    for (const x of [0.13, -0.13]) K.exhaust(x, K.top(0, K.zAt(0.74)) + 0.05, K.zAt(0.74), 0.05, { len: 0.16 });
    K.decal('top', slots(0.06, 0.3, K.zAt(0.76), K.zAt(0.92), 6, 0.5), 'matte', { off: 0.003 });
    // Heck
    vent(K, 'rear', K.rrect(0, 0.58, 1.4, 0.32, 0.07));
    lamp(K, 'rear', K.smooth([[0.42, 0.79], [0.9, 0.79], [0.93, 0.72], [0.88, 0.75], [0.44, 0.76]], 1), [...K.stroke([[0.45, 0.777], [0.88, 0.777], [0.915, 0.735]], 0.014)], 'tail', { mirror: true });
    K.decal('rear', [K.rrect(0, 0.778, 0.84, 0.012, 0.006)], 'tail', { off: 0.009 });
    plate(K, 0.44);
    diffuser(K, [-0.56, -0.34, -0.12, 0.12, 0.34, 0.56], 0.75);
    K.wing({ z: zR - 0.22, y: K.top(0, zR - 0.22) + 0.02, span: 1.42, chord: 0.26, thick: 0.08, camber: 0.04, aoa: 0.05, mat: 'paint', active: true, mounts: [{ x: 0.38, h: 0.12, d: 0.1 }] });
  },
};

// =============================================================================================
// Pagani Huayra BC: hohe runde Kotflügel, Scheinwerfer mit runden Projektoren, Frontsplitter mit
// Flics, Tropfenkanzel mit Flügeltüren, Insektenspiegel, vier Endrohre im Kreis, runde Rückleuchten,
// großer Carbon-Flügel auf Stützen
DESIGNS['huayra-bc'] = {
  fo: 0.47,
  top: [[0, 0.5], [0.03, 0.55], [0.08, 0.6], [0.15, 0.64], [0.22, 0.67], [0.33, 0.74], [0.45, 0.84], [0.6, 0.92], [0.75, 0.96], [0.88, 0.95], [1, 0.92]],
  plan: [[0, 0.76], [0.03, 0.88], [0.1, 0.97], [0.19, 1.0], [0.33, 0.96], [0.48, 0.92], [0.64, 0.97], [0.79, 1.0], [0.92, 0.98], [1, 0.92]],
  crown: [[0, 0.0], [0.15, -0.03], [0.3, 0.02], [0.5, 0.05], [1, 0.05]],
  podF: { h: 0.09, lz: 0.75, w: 0.28 }, podR: { h: 0.12, lz: 1.0, w: 0.3 },
  rc: 0.11, rcy: 0.09,
  gh: {
    ws: 0.33, roofA: 0.44, roofB: 0.54, rear: 0.72, sideEnd: 0.56,
    roof: [[0.33, 0.78], [0.44, 1.14], [0.49, 1.169], [0.54, 1.15], [0.63, 1.06], [0.72, 0.97]],
    bw: [[0.33, 0.66], [0.44, 0.62], [0.54, 0.58], [0.72, 0.4]],
    tw: [[0.33, 0.5], [0.44, 0.45], [0.54, 0.42], [0.72, 0.24]],
    crown: 0.06, rc: 0.12, rcy: 0.9,
  },
  colors: { rearWin: 'glass' },
  wheel: { spokes: 14, style: 'many', rim: '#b5b8bd', caliper: '#1a3f73', lock: true },
  details(K) {
    const { zF, zR, hw } = K;
    vent(K, 'front', K.smooth([[-0.3, 0.16], [0.3, 0.16], [0.36, 0.24], [0.3, 0.33], [-0.3, 0.33], [-0.36, 0.24]], 2));
    vent(K, 'front', K.smooth([[0.48, 0.18], [0.84, 0.19], [0.88, 0.38], [0.74, 0.42], [0.52, 0.34]], 2), { mirror: true });
    const hl = K.smooth([[0.5, 0.54], [0.84, 0.56], [0.92, 0.62], [0.86, 0.66], [0.54, 0.6]], 1);
    const proj = [0, 1, 2].map(i => K.ell(0.6 + i * 0.1, 0.572 + i * 0.016, 0.03, 0.026, 16));
    lamp(K, 'front', hl, [], 'head', { mirror: true, house: 'chrome' });
    K.decal('front', [inset(hl, 0.008)], 'black', { off: 0.006, mirror: true });
    K.decal('front', proj, 'lens', { off: 0.009, mirror: true });
    K.decal('front', [0, 1, 2].map(i => K.ell(0.6 + i * 0.1, 0.572 + i * 0.016, 0.014, 0.012, 12)), 'head', { off: 0.012, mirror: true });
    splitter(K, 0.94, 0.08, 0.4);
    for (const s of [1, -1]) K.fin([[zF + 0.08, 0.2], [zF + 0.36, 0.24], [zF + 0.36, 0.3], [zF + 0.12, 0.26]], 0.014, s * 0.93, 'carbon');
    // Seite
    vent(K, 'side', K.smooth([[0.16, 0.68], [0.7, 0.72], [0.74, 0.5], [0.6, 0.38], [0.3, 0.42]], 2), { inset: 0.028 });
    doorLines(K, -0.96, 0.12, 0.27, 0.8, 0.1);
    K.mirror({ z: -0.98, y: 0.9, x: hw + 0.06, len: 0.15, w: 0.07, h: 0.045, armMat: 'carbon', armH: 0.012, armD: 0.02, armDrop: 0.02 });
    // Heck: vier Endrohre im Kreis, runde Leuchten, Gitter, großer Flügel
    vent(K, 'rear', K.rrect(0, 0.56, 1.52, 0.34, 0.08));
    const ey = 0.6, ez = rearZ(K, 0, ey) + 0.01;
    K.decal('rear', [K.ell(0, ey, 0.15, 0.15, 28)], 'metal', { off: 0.009 });
    K.decal('rear', [K.ell(0, ey, 0.135, 0.135, 28)], 'matte', { off: 0.012 });
    for (const [dx, dy] of [[0.065, 0.065], [-0.065, 0.065], [0.065, -0.065], [-0.065, -0.065]]) K.exhaust(dx, ey + dy, ez, 0.045, { len: 0.16 });
    for (const [x, rr] of [[0.7, 0.05], [0.84, 0.042]]) {
      K.decal('rear', [K.ell(x, 0.83, rr + 0.018, rr + 0.018, 20)], 'black', { off: 0.004, mirror: true });
      K.decal('rear', [K.ring(x, 0.83, rr * 0.45, rr, 20)], 'tail', { off: 0.008, mirror: true });
    }
    plate(K, 0.36, 'rear', 0.46, 0.1);
    diffuser(K, [-0.66, -0.42, -0.18, 0.18, 0.42, 0.66], 0.85, 'carbon', 0.15);
    K.wing({ z: zR - 0.3, y: K.top(0, zR - 0.3) + 0.27, span: 1.88, chord: 0.36, thick: 0.09, camber: 0.05, aoa: 0.07, mat: 'carbon', active: false, end: { h: 0.12, top: 0.04 }, mounts: [{ x: 0.4, h: 0.26, d: 0.2 }] });
  },
};

// =============================================================================================
// Lamborghini Revuelto: durchgehende Keillinie, Y-Tagfahrlicht, Y-Rückleuchten, Mittelgrat auf der
// Haube, große Lufteinlässe, offener V12 im Heck, doppeltes Sechskant-Endrohr hoch in der Mitte
DESIGNS.revuelto = {
  fo: 0.45,
  top: [[0, 0.42], [0.03, 0.47], [0.08, 0.52], [0.15, 0.58], [0.22, 0.63], [0.3, 0.7], [0.45, 0.82], [0.6, 0.9], [0.75, 0.95], [0.88, 0.96], [1, 0.94]],
  plan: [[0, 0.78], [0.03, 0.89], [0.1, 0.97], [0.19, 1.0], [0.32, 0.975], [0.47, 0.945], [0.62, 0.97], [0.76, 1.0], [0.9, 0.985], [1, 0.95]],
  crown: 0.035,
  podF: { h: 0.06, lz: 0.7, w: 0.3 }, podR: { h: 0.09, lz: 0.95, w: 0.3 },
  // Lamborghini: kantig – kleine Radien an Schulter und Dach, flache Flächen
  rc: 0.04, rcy: 0.035, tumble: 0.08,
  gh: {
    ws: 0.3, roofA: 0.45, roofB: 0.55, rear: 0.8, sideEnd: 0.6,
    roof: [[0.3, 0.74], [0.45, 1.15], [0.5, 1.16], [0.55, 1.14], [0.68, 1.06], [0.8, 0.98]],
    bw: [[0.3, 0.74], [0.45, 0.68], [0.55, 0.64], [0.8, 0.5]],
    tw: [[0.3, 0.62], [0.45, 0.52], [0.55, 0.48], [0.8, 0.32]],
    crown: 0.025, rc: 0.045, wsPow: 1,
  },
  colors: { rearWin: 'black' },
  wheel: { spokes: 5, style: 'y', rim: '#1f2023', caliper: '#f2b705' },
  details(K) {
    const { zF, zR, hw } = K;
    vent(K, 'front', K.smooth([[-0.3, 0.16], [0.3, 0.16], [0.36, 0.22], [0.3, 0.28], [-0.3, 0.28], [-0.36, 0.22]], 1));
    vent(K, 'front', [[0.4, 0.17], [0.86, 0.18], [0.9, 0.4], [0.76, 0.44], [0.62, 0.32], [0.44, 0.3]], { mirror: true });
    K.decal('front', K.stroke([[0.62, 0.31], [0.7, 0.2]], 0.03), 'paint', { off: 0.009, mirror: true });
    lamp(K, 'front', [[0.46, 0.49], [0.86, 0.53], [0.92, 0.585], [0.5, 0.545]],
      [...K.stroke([[0.52, 0.52], [0.68, 0.535]], 0.014), ...K.stroke([[0.68, 0.535], [0.86, 0.565]], 0.014), ...K.stroke([[0.68, 0.535], [0.82, 0.515]], 0.014)], 'head', { mirror: true });
    splitter(K, 0.88, 0.05, 0.3);
    deckFin(K, 0, 0.03, 0.29, 0.012, { lead: 0.25, thick: 0.03 });
    // Seite: großer Einlass vor dem Hinterrad, Y-Ausschnitt in der Tür
    vent(K, 'side', [[0.28, 0.8], [0.74, 0.76], [0.72, 0.44], [0.5, 0.4]], { inset: 0.028 });
    K.decal('side', [K.smooth([[-0.98, 0.3], [0.3, 0.3], [0.36, 0.46], [-0.1, 0.42], [-0.9, 0.37]], 1)], 'carbon', { off: 0.003 });
    doorLines(K, -1.02, 0.26, 0.27, 0.84, 0.1);
    K.mirror({ z: -0.86, y: 0.94, x: hw + 0.02, len: 0.16, w: 0.075, h: 0.05, armMat: 'black' });
    // offener Motor: dunkles Feld mit Rippen
    K.decal('top', [K.rrect(0, K.zAt(0.86), 0.62, K.L * 0.15, 0.04)], 'matte', { off: 0.003, mirror: false });
    K.decal('top', slots(-0.24, 0.24, K.zAt(0.8), K.zAt(0.92), 6, 0.55), 'metal', { off: 0.006, mirror: false });
    // Heck: Y-Leuchten, Gitter, doppeltes Sechskant-Endrohr
    vent(K, 'rear', K.rrect(0, 0.56, 1.3, 0.34, 0.05));
    for (const s of [1, -1]) {
      K.decal('rear', [[[s * 0.46, 0.72], [s * 0.96, 0.74], [s * 0.96, 0.88], [s * 0.5, 0.86]]], 'black', { off: 0.004 });
      const Y = (x0) => [...K.stroke([[s * x0, 0.8], [s * (x0 + 0.1), 0.8]], 0.016), ...K.stroke([[s * (x0 + 0.1), 0.8], [s * (x0 + 0.17), 0.85]], 0.016), ...K.stroke([[s * (x0 + 0.1), 0.8], [s * (x0 + 0.17), 0.75]], 0.016)];
      K.decal('rear', [...Y(0.52), ...Y(0.72)], 'tail', { off: 0.008 });
    }
    const ez = rearZ(K, 0, 0.66) + 0.01;
    K.exhaust(0.085, 0.66, ez, 0.06, { shape: 'hex', len: 0.2, mirror: true });
    plate(K, 0.44);
    diffuser(K, [-0.62, -0.38, -0.14, 0.14, 0.38, 0.62], 0.85, 'carbon', 0.15);
    K.wing({ z: zR - 0.24, y: K.top(0, zR - 0.24) + 0.03, span: 1.62, chord: 0.3, thick: 0.08, camber: 0.04, aoa: 0.05, mat: 'black', active: true, mounts: [{ x: 0.36, h: 0.13, d: 0.12 }] });
  },
};

// =============================================================================================
// Bugatti Veyron 16.4 Super Sport: rundliche Form, großes Hufeisen, Scheinwerfer mit je zwei runden
// Projektoren, seitliche Einlässe hinter den Türen, zwei NACA-Hutzen im Dach, breiter Mittelauspuff,
// Doppeldiffusor, Schwarz mit orangefarbenen Akzenten (World Record Edition)
DESIGNS['veyron-ss'] = {
  fo: 0.52,
  top: [[0, 0.58], [0.03, 0.62], [0.08, 0.66], [0.2, 0.71], [0.3, 0.77], [0.42, 0.85], [0.55, 0.92], [0.7, 0.97], [0.85, 0.96], [0.95, 0.93], [1, 0.9]],
  plan: [[0, 0.74], [0.03, 0.88], [0.1, 0.96], [0.2, 1.0], [0.35, 0.97], [0.5, 0.95], [0.65, 0.98], [0.8, 1.0], [0.92, 0.98], [1, 0.92]],
  crown: 0.07,
  podF: { h: 0.05, lz: 0.75, w: 0.32 }, podR: { h: 0.07, lz: 0.95, w: 0.34 },
  rc: 0.12, rcy: 0.1, tumble: 0.07,
  gh: {
    ws: 0.3, roofA: 0.44, roofB: 0.56, rear: 0.76, sideEnd: 0.6,
    roof: [[0.3, 0.78], [0.44, 1.17], [0.5, 1.19], [0.56, 1.17], [0.66, 1.1], [0.76, 1.0]],
    bw: [[0.3, 0.72], [0.44, 0.68], [0.56, 0.65], [0.76, 0.54]],
    tw: [[0.3, 0.6], [0.44, 0.54], [0.56, 0.5], [0.76, 0.38]],
    crown: 0.06, rc: 0.11,
  },
  colors: { rearWin: 'paint' },
  wheel: { spokes: 10, style: 'many', rim: '#1f2023', caliper: '#d36a1d' },
  details(K) {
    const { zF, zR, hw } = K;
    const shoe = K.smooth([[-0.1, 0.28], [0.1, 0.28], [0.13, 0.45], [0.12, 0.56], [0.08, 0.61], [0, 0.625], [-0.08, 0.61], [-0.12, 0.56], [-0.13, 0.45]], 2);
    K.decal('front', [shoe], 'mesh', { off: 0.004, mirror: false });
    const rim = shoe.map(([u, v]) => { const h = K.hit('front', u * 1.04, v); return h ? [h.p[0] + h.n[0] * 0.01, h.p[1] + h.n[1] * 0.01, h.p[2] + h.n[2] * 0.01] : null; }).filter(Boolean);
    rim.push(rim[0]); K.tube(rim, 0.012, 'chrome', 60, 8);
    K.decal('front', [K.ell(0, 0.55, 0.035, 0.02, 16)], 'redlens', { off: 0.008, mirror: false });
    vent(K, 'front', K.smooth([[0.2, 0.2], [0.8, 0.2], [0.86, 0.3], [0.8, 0.42], [0.5, 0.45], [0.24, 0.4]], 2), { mirror: true });
    const hl = K.smooth([[0.44, 0.52], [0.82, 0.54], [0.88, 0.6], [0.82, 0.65], [0.48, 0.6]], 1);
    lamp(K, 'front', hl, [], 'head', { mirror: true, house: 'chrome' });
    K.decal('front', [inset(hl, 0.008)], 'black', { off: 0.006, mirror: true });
    K.decal('front', [K.ell(0.6, 0.575, 0.038, 0.032, 18), K.ell(0.72, 0.59, 0.038, 0.032, 18)], 'lens', { off: 0.009, mirror: true });
    K.decal('front', [K.ell(0.6, 0.575, 0.016, 0.014, 12), K.ell(0.72, 0.59, 0.016, 0.014, 12), ...K.stroke([[0.5, 0.555], [0.8, 0.57]], 0.008)], 'head', { off: 0.012, mirror: true });
    splitter(K, 0.84, 0.03, 0.28, null, 'accent');
    // Seite: Einlass hinter der Tür, Türfuge, Spiegel, Akzentstreifen
    vent(K, 'side', K.smooth([[0.12, 0.84], [0.56, 0.86], [0.6, 0.62], [0.46, 0.52], [0.24, 0.6]], 2), { inset: 0.03 });
    doorLines(K, -1.0, 0.1, 0.28, 0.86, 0.12);
    K.decal('side', K.stroke([[-1.05, 0.3], [0.7, 0.3]], 0.025), 'accent', { off: 0.004 });
    K.mirror({ z: -0.72, y: 0.98, x: hw + 0.02, len: 0.17, w: 0.08, h: 0.05, mat: 'accent', armMat: 'black' });
    // NACA-Hutzen im Dach
    const z0 = K.zAt(0.5), z1 = K.zAt(0.62);
    K.decal('top', [[[0.18, z0], [0.22, z0], [0.29, z1], [0.11, z1]]], 'matte', { off: 0.003 });
    K.decal('top', slots(0.1, 0.38, K.zAt(0.68), K.zAt(0.92), 7, 0.5), 'matte', { off: 0.003 });
    // Heck
    vent(K, 'rear', K.smooth([[-0.78, 0.36], [0.78, 0.36], [0.82, 0.56], [0.76, 0.74], [-0.76, 0.74], [-0.82, 0.56]], 2));
    lamp(K, 'rear', K.smooth([[0.42, 0.8], [0.88, 0.81], [0.92, 0.77], [0.86, 0.78], [0.44, 0.775]], 1), [...K.stroke([[0.45, 0.79], [0.87, 0.795], [0.9, 0.775]], 0.012)], 'tail', { mirror: true });
    K.exhaust(0, 0.5, rearZ(K, 0, 0.5) + 0.01, 0.06, { sx: 2.6, sy: 0.85, len: 0.22 });
    plate(K, 0.66);
    diffuser(K, [-0.62, -0.38, -0.14, 0.14, 0.38, 0.62], 0.75);
    K.wing({ z: zR - 0.34, y: K.top(0, zR - 0.34) + 0.02, span: 1.56, chord: 0.32, thick: 0.08, camber: 0.03, aoa: 0.04, mat: 'paint', active: true, mounts: [{ x: 0.38, h: 0.16, d: 0.12, mat: 'accent' }] });
  },
};

// =============================================================================================
// Grundform für noch nicht eigens gestaltete Modelle
DESIGNS.default = {
  fo: 0.44,
  top: [[0, 0.43], [0.07, 0.53], [0.2, 0.62], [0.3, 0.72], [0.76, 0.84], [0.93, 0.82], [1, 0.72]],
  gh: {
    ws: 0.3, roofA: 0.42, roofB: 0.58, rear: 0.76,
    roof: [[0.3, 1.16], [0.42, 1.2], [0.5, 1.207], [0.58, 1.19], [0.76, 1.14]],
    bw: [[0.3, 0.72], [0.42, 0.684], [0.58, 0.648], [0.76, 0.547]],
    tw: [[0.3, 0.576], [0.42, 0.56], [0.58, 0.533], [0.76, 0.432]],
  },
  details(K) {
    K.decal('front', [K.rrect(0.62 * K.hw, 0.47, 0.42, 0.06, 0.02)], 'head', { mirror: true });
    K.decal('rear', [K.rrect(0, 0.74, K.W * 0.86, 0.05, 0.02)], 'tail', { mirror: false });
    plate(K, 0.5);
  },
};
