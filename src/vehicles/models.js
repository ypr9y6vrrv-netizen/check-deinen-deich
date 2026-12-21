// Prozedurale 3D-Modelle: Hypercars und Lkw mit Anhängern (Verkehrsfahrzeuge: street.js)
import * as THREE from 'three';
import { mergeGeos } from '../world/assets.js';
import { roundBox, tireGeo, rimGeo } from './body.js';
import { buildHypercar } from './hypercar.js';
import { buildFormula } from './formula.js';
import { contactShadowMesh } from './textures.js';

export function box(w, h, d, x, y, z, color, rx = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  g.translate(x, y, z);
  return paint(g, color);
}
function rb(w, h, d, x, y, z, color, rot = {}) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rot.rx) g.rotateX(rot.rx);
  if (rot.rz) g.rotateZ(rot.rz);
  if (rot.ry) g.rotateY(rot.ry);
  g.translate(x, y, z);
  return paint(g, color);
}
function cyl(r, len, x, y, z, color = '#ccc', seg = 14) {
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1, true); g.rotateX(Math.PI / 2); g.translate(x, y, z);
  return paint(g, color);
}
function paint(g, color) {
  const c = color instanceof THREE.Color ? color : Array.isArray(color) ? new THREE.Color(color[0], color[1], color[2]) : new THREE.Color(color);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (g.index === null) { const ix = []; for (let i = 0; i < n; i++) ix.push(i); g.setIndex(ix); }
  return g;
}
// Teil mit Farbe und Tönungs-Kennung (Verkehr: 1 Lack, 2 Aufliegerplane, 0 fest, -1 Glas, 3 Metall)
export function tp(g, color, tint) { paint(g, color); g.userData.tint = tint; return g; }

// ---------- Räder
function wheelGeos(r, width, rimColor = '#b9bcc2', spokes = 5, opts = {}) {
  const tire = tireGeo(r, width, 36, opts.rimR || 0.7);
  const rim = mergeGeos(rimGeo(r, width, spokes, { color: rimColor, style: opts.style, rimR: opts.rimR, concave: opts.concave }));
  const ri = r * (opts.rimR || 0.7);
  const caliper = new THREE.BoxGeometry(0.05, r * 0.26, r * 0.42); caliper.translate(width * 0.5 * 0.38, ri * 0.74, -r * 0.12);
  return { tire, rim, caliper: paint(caliper, opts.caliper || '#c21d1d') };
}

const MAT_CACHE = {};
function mats() {
  if (MAT_CACHE.glass) return MAT_CACHE;
  MAT_CACHE.glass = new THREE.MeshPhysicalMaterial({ color: 0x0b0f14, metalness: 0.1, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.4 });
  MAT_CACHE.dark = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.6, metalness: 0.2 });
  MAT_CACHE.wheel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.8 });
  MAT_CACHE.tire = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.92, metalness: 0 });
  MAT_CACHE.chrome = new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.12, metalness: 1 });
  MAT_CACHE.vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 });
  return MAT_CACHE;
}

function lightMat(color, intensity = 1) {
  return new THREE.MeshStandardMaterial({ color: 0x111111, emissive: new THREE.Color(color), emissiveIntensity: intensity, roughness: 0.3 });
}

export function buildCar(spec, envMap) {
  if (spec.truck) return buildTruck(spec, envMap);
  if (spec.formula) return buildFormula(spec);
  return buildHypercar(spec);
}

function makeHeadlights(group, zF, y, hw) {
  const spot = new THREE.SpotLight(0xfff4e0, 0, 140, 0.48, 0.45, 1.4);
  spot.position.set(0, y, zF + 0.2);
  spot.target.position.set(0, 0, zF - 30);
  spot.castShadow = false;
  group.add(spot); group.add(spot.target);
  void hw;
  return { spot };
}

// ---------- Lkw (Spieler)
function buildTruck(spec) {
  const M = mats();
  const group = new THREE.Group();
  const { W } = spec.dims;
  const wb = spec.wheelbase;
  const a = wb * (1 - spec.wf), b = wb * spec.wf;
  const r = spec.tire.r;
  const hw = W / 2;
  const cabCol = spec.look.color, acc = spec.look.accent;
  const parts = [], glass = [], chrome = [], dark = [];
  const us = spec.truck.cab === 'us';
  let zFront;
  if (us) {
    // Langhauber (Kenworth-Stil)
    zFront = -a - 1.62;
    parts.push(paint(roundBox(W * 0.84, 1.15, 2.5, 0.28, 0, 1.62, -a - 0.32, 0.12), cabCol));     // Motorhaube
    chrome.push(paint(roundBox(W * 0.6, 1.08, 0.12, 0.04, 0, 1.68, zFront + 0.02, 0.02), '#d8d8d8')); // Kühlergrill
    for (let i = 0; i < 9; i++) dark.push(box(W * 0.52, 0.03, 0.02, 0, 1.24 + i * 0.105, zFront - 0.045, '#222'));
    chrome.push(box(W * 1.0, 0.38, 0.3, 0, 0.92, zFront - 0.08, '#e6e6e6'));                          // Stoßfänger
    for (const s of [1, -1]) {
      // Kotflügel über den Lenkrädern
      const fg = new THREE.CylinderGeometry(r + 0.12, r + 0.12, 0.5, 18, 1, true, 0, Math.PI); fg.rotateZ(Math.PI / 2); fg.translate(s * (hw - 0.25), r, -a);
      parts.push(paint(fg, cabCol));
      chrome.push(paint(new THREE.CylinderGeometry(0.17, 0.17, 0.9, 14).translate(s * (hw - 0.05), 2.0, -a + 0.75), '#d0d0d0')); // Luftfilter
      chrome.push(paint(new THREE.CylinderGeometry(0.28, 0.28, 1.5, 16).rotateX(Math.PI / 2).translate(s * (hw - 0.2), 0.95, -a + 1.9), '#dcdcdc')); // Tanks
    }
    parts.push(paint(roundBox(W, 2.05, 1.95, 0.14, 0, 2.32, -a + 1.95, 0.06), cabCol));             // Kabine
    parts.push(paint(roundBox(W, 2.45, 1.7, 0.14, 0, 2.52, -a + 3.75, 0.06), cabCol));              // Schlafkabine
    dark.push(box(W * 1.02, 0.22, 1.2, 0, 1.05, -a + 1.95, '#2a2a2a'));                              // Trittbretter
    chrome.push(paint(roundBox(W * 1.08, 1.05, 0.14, 0.05, 0, 1.25, zFront - 0.3, 0.03), '#cfcfcf'));    // Bullbar
    glass.push(rb(W * 0.86, 0.78, 0.05, 0, 2.86, -a + 1.0, '#000', { rx: -0.3 }));
    for (const s of [1, -1]) glass.push(box(0.04, 0.72, 0.95, s * (hw + 0.005), 2.86, -a + 1.85, '#000'));
    for (const s of [1, -1]) { dark.push(box(0.08, 0.55, 0.22, s * (hw + 0.32), 2.75, -a + 1.15, '#1a1a1a')); dark.push(box(0.32, 0.04, 0.04, s * (hw + 0.15), 3.0, -a + 1.15, '#1a1a1a')); }
    for (const s of [1, -1]) chrome.push(paint(new THREE.CylinderGeometry(0.09, 0.09, 2.7, 12).translate(s * hw * 0.95, 3.35, -a + 2.85), '#d8d8d8')); // Auspuff
  } else {
    // Frontlenker (EU)
    zFront = -a - 1.25;
    parts.push(paint(roundBox(W, 2.6, 2.3, 0.16, 0, 2.38, -a - 0.1, 0.07), cabCol));
    parts.push(paint(roundBox(W * 0.96, 0.5, 1.7, 0.18, 0, 3.86, -a + 0.15, 0.1), cabCol));          // Dachspoiler
    dark.push(box(W * 0.99, 0.46, 0.3, 0, 0.92, zFront + 0.1, '#2a2a2a'));                             // Stoßfänger
    dark.push(box(W * 0.72, 0.8, 0.04, 0, 1.68, zFront - 0.008, '#151515'));                           // Kühlergrill
    for (let i = 0; i < 4; i++) chrome.push(box(W * 0.68, 0.04, 0.02, 0, 1.4 + i * 0.18, zFront - 0.03, '#bbb'));
    parts.push(box(W * 0.94, 0.14, 0.3, 0, 3.56, zFront - 0.1, acc));                                  // Sonnenblende
    glass.push(rb(W * 0.88, 1.0, 0.04, 0, 2.95, zFront - 0.006, '#000', { rx: -0.05 }));
    for (const s of [1, -1]) {
      glass.push(box(0.04, 0.8, 1.0, s * (hw + 0.004), 2.9, zFront + 0.8, '#000'));
      dark.push(box(0.1, 0.5, 0.2, s * (hw + 0.28), 2.75, zFront + 0.25, '#1a1a1a'));                  // Spiegel
      dark.push(box(0.3, 0.04, 0.04, s * (hw + 0.13), 2.98, zFront + 0.25, '#1a1a1a'));
      dark.push(box(0.55, 0.06, 0.28, s * (hw - 0.3), 0.66, zFront + 1.0, '#222'));                    // Stufen
      dark.push(box(0.55, 0.06, 0.28, s * (hw - 0.3), 0.36, zFront + 1.0, '#222'));
      parts.push(box(0.04, 2.2, 0.5, s * (hw - 0.02), 2.4, -a + 1.3, cabCol));                        // Windleitbleche
      parts.push(box(0.04, 0.55, 2.2, s * (hw - 0.05), 0.9, -a + 2.4, cabCol));                       // Seitenverkleidung
    }
    chrome.push(paint(new THREE.CylinderGeometry(0.3, 0.3, 1.3, 16).rotateX(Math.PI / 2).translate(hw - 0.4, 0.9, -a + 2.4), '#c8c8c8')); // Tank
  }
  dark.push(box(W * 0.55, 0.3, wb + 2.6, 0, 0.95, (b - a) / 2 + 0.5, '#1a1a1a'));                    // Rahmen
  dark.push(box(W * 0.8, 0.12, 1.2, 0, 1.18, b, '#202020'));                                          // Sattelplatte
  for (const s of [1, -1]) dark.push(box(0.6, 0.05, 2.3, s * (hw - 0.3), r * 2 + 0.12, b, '#141414')); // Kotflügel hinten
  const cab = new THREE.Mesh(mergeGeos(parts), new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.4, roughness: 0.35, clearcoat: 0.8 }));
  cab.castShadow = true; cab.receiveShadow = true;
  group.add(cab);
  group.add(new THREE.Mesh(mergeGeos(glass), M.glass));
  const dm = new THREE.Mesh(mergeGeos(dark), M.vc); dm.castShadow = true; group.add(dm);
  group.add(new THREE.Mesh(mergeGeos(chrome), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 1 })));
  const head = lightMat('#ffffff', 2.5), tail = lightMat('#ff1010', 1.2);
  group.add(new THREE.Mesh(mergeGeos([box(0.36, 0.16, 0.06, hw * 0.74, 1.08, zFront - 0.05, '#fff'), box(0.36, 0.16, 0.06, -hw * 0.74, 1.08, zFront - 0.05, '#fff')]), head));
  // Räder Zugmaschine (Vorderachse + Tandem)
  const wg = wheelGeos(r, 0.3, '#d9d9d9', 10, { style: 'many', rimR: 0.62, concave: 0.08, caliper: '#333' });
  const wheels = [];
  const axles = [[-a, true], [b - 0.65, false], [b + 0.65, false]];
  const mkWheel = (parent, x, z, s, front, list) => {
    const pivot = new THREE.Group(); pivot.position.set(x, r, z);
    const spin = new THREE.Group();
    const t1 = new THREE.Mesh(wg.tire, M.tire), r1 = new THREE.Mesh(wg.rim, M.wheel);
    t1.castShadow = true; spin.add(t1); spin.add(r1);
    if (s < 0) spin.scale.x = -1;
    pivot.add(spin); parent.add(pivot); list.push({ pivot, spin, front, side: s });
  };
  for (const [z, front] of axles) for (const s of [1, -1]) mkWheel(group, s * (hw - 0.22), z, s, front, wheels);
  const cs = contactShadowMesh(W, zFront, b + 1.3, axles.flatMap(([z]) => [[hw - 0.22, z, 0.3], [-(hw - 0.22), z, 0.3]]));
  if (cs) group.add(cs);
  // Anhänger (eigene Gruppen, Position wird aus der Physik gesetzt)
  const trailers = [];
  for (const t of spec.truck.trailers) {
    const tg = new THREE.Group();
    const tpp = [], tdark = [], tmet = [];
    const len = t.len;
    // Koordinaten: Achse bei z=0, Kupplung bei z=-axleBack, Heck bei z=len-axleBack
    const z0 = -t.axleBack - 0.4, z1 = len - t.axleBack - 0.4, zm = (z0 + z1) / 2;
    if (t.kind === 'curtain') {
      tpp.push(paint(roundBox(W, 2.75, len, 0.05, 0, 2.6, zm, 0.03), t.color));
      tmet.push(box(W * 1.012, 0.1, len, 0, 3.95, zm, '#a8abb0'));
      tdark.push(box(W * 1.01, 0.22, len, 0, 1.15, zm, '#333'));
      for (let zz = z0 + 1.2; zz < z1 - 0.5; zz += 1.25) tdark.push(box(W * 1.008, 2.6, 0.05, 0, 2.6, zz, '#888c92'));
      tmet.push(box(W * 1.01, 2.8, 0.08, 0, 2.6, z1 - 0.02, '#9a9da2'));
      tdark.push(box(0.03, 2.6, 0.02, 0, 2.6, z1 + 0.025, '#222'));
    } else {
      tpp.push(paint(roundBox(W, 1.6, len - 0.4, 0.05, 0, 2.0, zm, 0.03), t.color));
      tdark.push(box(W * 0.96, 0.1, len - 0.6, 0, 2.82, zm, '#6b5a46'));
      for (let zz = z0 + 0.6; zz < z1 - 0.4; zz += 0.9) tmet.push(box(W * 1.01, 1.55, 0.06, 0, 2.0, zz, '#8a8d92'));
    }
    tdark.push(box(W * 0.5, 0.3, len, 0, 1.05, zm, '#222'));
    for (const s of [1, -1]) {
      tmet.push(box(0.04, 0.07, Math.max(1, len * 0.4), s * (hw - 0.06), 0.82, z0 + len * 0.35, '#9a9a9a')); // Seitenschutz
      tdark.push(box(0.55, 0.05, 4.0, s * (hw - 0.3), r * 2 + 0.1, 0, '#141414'));                     // Kotflügel
    }
    tdark.push(box(W * 0.9, 0.12, 0.1, 0, 0.55, z1 + 0.05, '#b01818'));                                // Unterfahrschutz
    if (t.dolly) tdark.push(box(0.15, 0.15, t.dolly + 1.5, 0, 0.9, z0 - (t.dolly) / 2, '#333'));
    const tm = new THREE.Mesh(mergeGeos(tpp), M.vc); tm.castShadow = true; tm.receiveShadow = true; tg.add(tm);
    const tdm = new THREE.Mesh(mergeGeos(tdark), M.vc); tdm.castShadow = true; tg.add(tdm);
    tg.add(new THREE.Mesh(mergeGeos(tmet), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.7 })));
    const tw = [];
    const axZ = t.dolly ? [z0 - t.dolly + 0.2, z0 - t.dolly + 1.5, -0.65, 0.65] : [-1.3, 0, 1.3];
    for (const z of axZ) for (const s of [1, -1]) mkWheel(tg, s * (hw - 0.22), z, s, false, tw);
    const tcs = contactShadowMesh(W, z0 - (t.dolly ? t.dolly : 0), z1, axZ.flatMap(z => [[hw - 0.22, z, 0.3], [-(hw - 0.22), z, 0.3]]));
    if (tcs) tg.add(tcs);
    const rl = new THREE.Mesh(mergeGeos([box(0.3, 0.12, 0.05, hw * 0.8, 1.2, z1 + 0.04, '#f00'), box(0.3, 0.12, 0.05, -hw * 0.8, 1.2, z1 + 0.04, '#f00')]), tail);
    tg.add(rl);
    trailers.push({ group: tg, wheels: tw });
  }
  const lights = makeHeadlights(group, zFront, 1.2, hw);
  return { group, wheels, wing: null, headMat: head, tailMat: tail, bodyMat: null, lights, len: spec.dims.L, zF: zFront - 0.2, zR: b + 1.5, trailers };
}
