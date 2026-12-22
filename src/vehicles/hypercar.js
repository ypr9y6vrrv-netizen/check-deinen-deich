// Hypercars: Karosserie aus dem Generator, Proportionen und Details je Modell aus designs.js
import * as THREE from 'three';
import { mergeGeos } from '../world/assets.js';
import { buildBody, prof, tireGeo, rimGeo, roundBox, discGeo, caliperGeo } from './body.js';
import { Projector, VIEWS, loft, extrudeSide, extrudeTop, extrudeFront, airfoil, rrect, ell, ring, smooth, stroke, arc, bez } from './decal.js';
import { DESIGNS, seams } from './designs.js';
import { Skin } from './cut.js';
import { honeycombTexture, carbonTexture, plateTexture, contactShadowMesh, glowTexture } from './textures.js';

const C_PAINT = { c: [1, 1, 1] }, C_GLASS = { c: [0.02, 0.025, 0.03], glass: true }, C_BLACK = { c: [0.03, 0.03, 0.033] };
const C_UNDER = { c: [0.014, 0.014, 0.014] }, C_WELL = { c: [0.012, 0.012, 0.012] }, C_CARBON = { c: [0.05, 0.05, 0.055] };

// Getöntes Glas: Spiegelungen kommen voll dazu, der Hintergrund (Innenraum) wird nur abgedunkelt
// (vormultipliertes Alpha: Ergebnis = Licht des Glases + (1 - a) · Hintergrund). Zum flachen Blickwinkel
// hin wird das Glas undurchsichtiger (Fresnel), wie echtes Glas.
function glassMaterial(opacity = 0.52, color = 0x0b0e12, key = 'car-glass-1') {
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.035, transparent: true, opacity, premultipliedAlpha: true, envMapIntensity: 1.3 });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <opaque_fragment>', `
        float glassNV = saturate( dot( normalize( normal ), normalize( vViewPosition ) ) );
        gl_FragColor = vec4( outgoingLight, mix( diffuseColor.a, 1.0, pow( 1.0 - glassNV, 4.0 ) ) );`)
      .replace('#include <fog_fragment>', `
        #ifdef USE_FOG
          #ifdef FOG_EXP2
            float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
          #else
            float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
          #endif
          gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor * gl_FragColor.a, fogFactor );
        #endif`)
      .replace('#include <premultiplied_alpha_fragment>', '');
  };
  m.customProgramCacheKey = () => key;
  return m;
}

// Metallic-Lack: feine Flakes unter dem Klarlack (nur die Grundschicht, der Klarlack bleibt glatt), aus der Nähe
// glitzern sie im Licht; mit der Entfernung ausgeblendet (sonst Flimmern)
function flakePaint(m, k) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlakeP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlakeP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlakeP;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        float fk = ${k.toFixed(3)} * (1.0 - smoothstep(1.0, 6.0, length(vViewPosition)));
        if (fk > 0.0) {
          vec3 c = floor(vFlakeP * 700.0);
          vec3 h = fract(sin(vec3(dot(c, vec3(127.1, 311.7, 74.7)), dot(c, vec3(269.5, 183.3, 246.1)), dot(c, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
          // feines Korn überall, nur einzelne Flakes stark geneigt (funkeln im Licht)
          float spark = step(0.93, fract(h.x * 7.31 + h.y * 3.17));
          normal = normalize(normal + (h - 0.5) * fk * (0.12 + 0.88 * spark));
        }
      }`);
  };
  m.customProgramCacheKey = () => 'paint-flake-' + k.toFixed(3);
  return m;
}

// Radhäuser und Unterboden (fast schwarze Eckpunktfarben) sind rauer Kunststoff ohne Klarlack, sonst spiegeln sie den Himmel hellgrau
function matteWells(m) {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      { float wd = smoothstep(0.016, 0.024, max(vColor.r, max(vColor.g, vColor.b)));
        #ifdef USE_CLEARCOAT
          material.clearcoat *= wd;
        #endif
        material.roughness = mix(1.0, material.roughness, wd); material.specularColorBlended *= wd; material.specularF90 *= wd; }`);
  };
  m.customProgramCacheKey = () => key + '-wells';
}

// Verdeckung im Innenraum: Himmels- und Umgebungslicht kommt nur durch die Scheiben herein, das direkte
// Sonnenlicht dagegen über die Schattenkarte richtig. Indirektes Licht daher stark gedämpft.
function cabinAO(m, k) {
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
      reflectedLight.indirectDiffuse *= ${k.toFixed(3)}; reflectedLight.indirectSpecular *= ${k.toFixed(3)};
      #ifdef USE_CLEARCOAT
        clearcoatSpecularIndirect *= ${k.toFixed(3)};
      #endif`);
  };
  m.customProgramCacheKey = () => 'cabin-ao-' + k;
  return m;
}

const SHARED = {};
function shared() {
  if (SHARED.glass) return SHARED;
  SHARED.glass = glassMaterial();
  // klares Abdeckglas über Schein- und Rückleuchten: fast durchsichtig, volle Spiegelungen
  SHARED.cover = glassMaterial(0.04, 0x050607, 'lamp-cover-1');   // dunkle Grundfarbe: das Glas streut nicht, es spiegelt nur
  SHARED.cover.envMapIntensity = 0.4; SHARED.cover.specularIntensity = 0.6;
  SHARED.cover.polygonOffset = true; SHARED.cover.polygonOffsetFactor = -4; SHARED.cover.polygonOffsetUnits = -4;
  SHARED.hidden = new THREE.MeshBasicMaterial({ visible: false });
  // Innenseite der Karosserie (Türverkleidungen, Dachhimmel, Boden), von innen durch die Scheiben sichtbar
  SHARED.shell = cabinAO(new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.9, metalness: 0, side: THREE.BackSide }), 0.3);
  SHARED.cabin = cabinAO(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05 }), 0.32);
  SHARED.screen = new THREE.MeshStandardMaterial({ color: 0x040507, emissive: 0x8fb4ff, emissiveIntensity: 0.6, roughness: 0.15 });
  SHARED.wheel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.85 });
  SHARED.tire = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.8, metalness: 0 });
  SHARED.disc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.55 });
  SHARED.vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 });
  const deco = (m) => { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; return m; };
  SHARED.black = deco(new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.16, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }));
  SHARED.matte = deco(new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 0.85, metalness: 0.1 }));
  // Gitter mit Wabenstruktur (Texturkoordinaten der Abziehbilder in Metern), Carbon mit Köpergewebe unter Klarlack
  const honey = honeycombTexture(), carb = carbonTexture();
  // dunkles Wabengitter wie an echten Hypercars (helles Grau wirkte billig)
  SHARED.mesh = deco(new THREE.MeshStandardMaterial({ color: honey ? 0x3c3f45 : 0x141518, map: honey, bumpMap: honey, bumpScale: 1.2, roughness: 0.42, metalness: 0.6 }));
  SHARED.carbon = deco(new THREE.MeshPhysicalMaterial({ color: carb ? 0xa8acb2 : 0x141518, map: carb, roughness: 0.38, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }));
  // Carbon unter der Karosserie (Splitter): von Stoßfänger und Boden gegen den Himmel abgeschattet
  SHARED.lowCarbon = deco(cabinAO(new THREE.MeshPhysicalMaterial({ color: carb ? 0xa8acb2 : 0x141518, map: carb, roughness: 0.4, metalness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.12 }), 0.32));
  SHARED.plate = deco(new THREE.MeshStandardMaterial({ color: 0xffffff, map: plateTexture(), roughness: 0.45, metalness: 0.05 }));
  SHARED.chrome = deco(new THREE.MeshStandardMaterial({ color: 0xe2e4e8, roughness: 0.1, metalness: 1 }));
  SHARED.metal = deco(new THREE.MeshStandardMaterial({ color: 0x9a9da2, roughness: 0.32, metalness: 0.95 }));
  SHARED.dark = deco(new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.5, metalness: 0.6 }));
  SHARED.lens = deco(new THREE.MeshPhysicalMaterial({ color: 0xc8ced6, roughness: 0.12, metalness: 1, clearcoat: 1 }));
  SHARED.redlens = deco(new THREE.MeshPhysicalMaterial({ color: 0x3a0405, roughness: 0.1, metalness: 0.2, clearcoat: 1 }));
  SHARED.amber = deco(new THREE.MeshStandardMaterial({ color: 0x4a2200, emissive: 0xff7a00, emissiveIntensity: 0.25, roughness: 0.3 }));
  SHARED.white = deco(new THREE.MeshStandardMaterial({ color: 0xe9e9e9, roughness: 0.5 }));
  SHARED.inner = new THREE.MeshStandardMaterial({ color: 0x030303, roughness: 1, side: THREE.DoubleSide });
  return SHARED;
}

// Dasselbe Material für Körper statt Abziehbilder: ohne Tiefenversatz, sonst scheinen steile Kanten (Endrohre, Spiegel, Flügel) durch das Blech davor
const SOLID = new Map();
function solid(m) {
  if (!m.polygonOffset) return m; let c = SOLID.get(m); if (c) return c;
  c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.polygonOffset = false; c.polygonOffsetFactor = c.polygonOffsetUnits = 0; return c;
}
const solidShared = (m) => { const c = solid(m); if (c !== m) SOLID.set(m, c); return c; };

function lightMat(color, intensity) {
  const m = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: new THREE.Color(color), emissiveIntensity: intensity, roughness: 0.3 });
  m.polygonOffset = true; m.polygonOffsetFactor = -3; m.polygonOffsetUnits = -3;
  return m;
}

// Flügelblatt mit Durchhang: Profil (z, y) an mehreren Stellen der Spannweite, je Stelle um sag(x) abgesenkt
function bentBlade(prof, span, sag, n = 18) {
  const pos = [], idx = [], m = prof.length;
  for (let i = 0; i <= n; i++) { const x = -span / 2 + span * i / n, d = sag(x); for (const [z, y] of prof) pos.push(x, y - d, z); }
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = i * m + k, b = i * m + (k + 1) % m, c = a + m, d = b + m; idx.push(a, c, b, b, c, d); }
  for (const [i, f] of [[0, false], [n, true]]) { const c = pos.length / 3, x = -span / 2 + span * i / n; let y = 0, z = 0; for (const [pz, py] of prof) { y += py / m; z += pz / m; } pos.push(x, y - sag(x), z); for (let k = 0; k < m; k++) { const a = i * m + k, b = i * m + (k + 1) % m; if (f) idx.push(c, b, a); else idx.push(c, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // Umlaufsinn nach außen drehen, falls das Profil andersherum läuft
  let vol = 0; const q = (i, k) => pos[idx[i] * 3 + k]; for (let i = 0; i < idx.length; i += 3) vol += q(i, 0) * (q(i + 1, 1) * q(i + 2, 2) - q(i + 1, 2) * q(i + 2, 1)) - q(i, 1) * (q(i + 1, 0) * q(i + 2, 2) - q(i + 1, 2) * q(i + 2, 0)) + q(i, 2) * (q(i + 1, 0) * q(i + 2, 1) - q(i + 1, 1) * q(i + 2, 0));
  if (vol < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((v, i) => i % 3 === 0 ? [v, pos[i + 2]] : []), 2)); return g;
}

const pts2 = (a, s = 1) => a.map(([t, v]) => [t, v * s]);

// Radiale Textur der verwischten Felge: Mitte (Nabe) frei, Speichenbereich mit feinen Ringen, Rand weich
let BLUR_TEX = null;
function wheelBlurTexture() {
  if (BLUR_TEX || typeof document === 'undefined') return BLUR_TEX;
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(N, N);
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + 0.5) / N * 2 - 1, v = (y + 0.5) / N * 2 - 1, rr = Math.hypot(u, v);
    const a = sm(0.25, 0.33, rr) * (1 - sm(0.95, 1.0, rr)) * (0.82 + 0.1 * Math.sin(rr * 46) + 0.08 * sm(0.86, 0.93, rr));
    const l = 0.85 + 0.15 * Math.sin(rr * 31 + 1.3) + 0.25 * sm(0.88, 0.94, rr);
    const i = (y * N + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.min(255, 255 * l * 0.8);
    img.data[i + 3] = Math.max(0, Math.min(255, a * 255));
  }
  ctx.putImageData(img, 0, 0);
  BLUR_TEX = new THREE.CanvasTexture(cv);
  BLUR_TEX.colorSpace = THREE.SRGBColorSpace;
  return BLUR_TEX;
}

export function buildHypercar(spec) {
  const S = shared();
  const D = DESIGNS[spec.id] || DESIGNS.default;
  const { L, W, H } = spec.dims;
  const wb = spec.wheelbase;
  const a = wb * (1 - spec.wf), b = wb * spec.wf;
  const fo = D.fo ?? 0.46;
  const ohF = (L - wb) * fo, ohR = (L - wb) * (1 - fo);
  const zF = -(a + ohF), zR = b + ohR;
  const zAt = (t) => zF + (zR - zF) * t;
  const tAt = (z) => (z - zF) / (zR - zF);
  const r = spec.tire.r;
  const hw = W / 2;
  const wheelW = D.wheelW ?? 0.32, xWheel = hw - (D.wheelIn ?? 0.19);
  const tF = tAt(-a), tR = tAt(b);
  const group = new THREE.Group();
  group.name = spec.name;
  const paintCol = new THREE.Color(spec.look.color);
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: paintCol, vertexColors: true, metalness: D.metallic ?? 0.55, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.25 });
  const paintMat = new THREE.MeshPhysicalMaterial({ color: paintCol, metalness: D.metallic ?? 0.55, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.25 });
  const accentMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(spec.look.accent), metalness: 0.5, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
  for (const m of [paintMat, accentMat]) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
  const metal = D.metallic ?? 0.55;
  if (metal > 0.25) { flakePaint(bodyMat, 0.22 + 0.1 * metal); flakePaint(paintMat, 0.22 + 0.1 * metal); }
  matteWells(bodyMat);
  const head = lightMat('#ffffff', 2.5), tail = lightMat('#ff1010', 1.2);
  const MATS = { ...S, paint: paintMat, accent: accentMat, head, tail };
  // Körper: gemeinsame Materialien einmal für alle Autos, Lack und Akzent je Auto, Leuchten unverändert (ihre Helligkeit wird geregelt)
  const own = { paint: solid(paintMat), accent: solid(accentMat), head, tail }, body3 = (k) => own[k] || (MATS[k] && solidShared(MATS[k]));

  // ---------- Karosserie
  const clear = D.clear ?? 0.1;
  const yb = prof(D.yb || [[0, clear + 0.09], [0.06, clear + 0.02], [0.15, clear], [0.8, clear], [0.9, clear + 0.07], [1, clear + 0.22]]);
  const A0 = { z: -a, r, R: r + (D.archF ?? 0.055) }, A1 = { z: b, r, R: r + (D.archR ?? 0.065) };
  const C = { paint: C_PAINT, glass: C_GLASS, under: C_UNDER, well: C_WELL, skirt: D.skirt === 'paint' ? C_PAINT : C_CARBON };
  const col = (k) => k === 'black' ? C_BLACK : k === 'glass' ? C_GLASS : k === 'carbon' ? C_CARBON : C_PAINT;
  if (D.colors) for (const k in D.colors) C[k] = col(D.colors[k]);
  const G = D.gh;
  const B = buildBody({
    zF, zR, splitGlass: true,
    axles: [A0, A1], xIn: xWheel - wheelW / 2 - 0.07,
    yb,
    wS: prof(pts2(D.plan || [[0, 0.8], [0.045, 0.93], [tF - 0.03, 0.99], [tF + 0.03, 1], [(tF + tR) / 2, 0.93], [tR, 1], [0.95, 0.965], [1, 0.885]], hw)),
    yWide: () => D.yWide ?? r + 0.14,
    yC: prof(D.top),
    crown: typeof D.crown === 'object' ? prof(D.crown) : () => D.crown ?? 0.04 * H,
    pods: [
      { axle: A0, z: -a + (D.podF?.dz ?? 0), lz: D.podF?.lz ?? 0.72, x: xWheel + (D.podF?.dx ?? 0), w: D.podF?.w ?? 0.3, h: D.podF?.h ?? 0.04 },
      { axle: A1, z: b + (D.podR?.dz ?? 0), lz: D.podR?.lz ?? 0.85, x: xWheel + (D.podR?.dx ?? 0), w: D.podR?.w ?? 0.34, h: D.podR?.h ?? 0.04 },
      ...(typeof D.pods === 'function' ? D.pods({ a, b, zF, zR, zAt, tAt, xW: xWheel, hw, r }) : D.pods || []),
    ],
    rc: D.rc ?? 0.09, rcy: D.rcy ?? 0.07, tumble: D.tumble ?? 0.055, tuck: D.tuck ?? 0.05, skirt: D.skirtH ?? 0.1, lipT: 0.03, fenderMin: D.fenderMin ?? 0.05,
    gh: {
      ws: G.ws, roofA: G.roofA, roofB: G.roofB, rear: G.rear,
      sideEnd: G.sideEnd ?? (G.roofB + (G.rear - G.roofB) * 0.3),
      pillars: G.pillars,
      bw: prof(pts2(G.bw, hw)), tw: prof(pts2(G.tw, hw)), yRoof: prof(G.roof),
      crown: G.crown ?? 0.05, rc: G.rc ?? 0.1, rcy: G.rcy ?? 0.85, bulge: G.bulge ?? 0.02, wsPow: G.wsPow ?? 0.85, rwPow: G.rwPow ?? 1,
    },
    colors: C,
    res: { n: 120, body: 24, arch: 22, gs: 6, gc: 6, gr: 10, bend: 0.08, well: 6, ...(D.res || {}) },
    // Bug und Heck gewölbt statt eben abgeschnitten; die Wölbung endet vor den Radläufen
    nose: { len: Math.min(0.62, ohF - A0.R - 0.03), plan: 0.17, pow: 2.2, w: hw * 0.8, lean: 0.07, y0: clear + 0.09, h: 0.36, dome: 0.045, ry: 0.075, rx: 0.05, rz: 0.24, ref: clear + 0.1, ...(D.nose || {}) },
    tail: { len: Math.min(0.6, ohR - A1.R - 0.03), plan: 0.13, pow: 2.6, w: hw * 0.92, lean: -0.05, y0: 0.86, h: 0.5, dome: 0.028, ...(D.tail || {}) },
  });
  // Unterseiten bekommen kaum Himmel und Sonne: Lack dort abdunkeln, sonst leuchtet die untere Kante der Stoßfänger grau
  { const A = B.geo.attributes, p = A.position.array, n = A.normal.array, c = A.color.array; for (let i = 0; i < p.length; i += 3) { const ny = n[i + 1]; if (ny > -0.1 || p[i + 1] > 0.75) continue; const f = Math.max(0.12, 1 + 1.05 * (ny + 0.1)); c[i] *= f; c[i + 1] *= f; c[i + 2] *= f; } }
  // Lack, Innenschale und Glas teilen sich die Geometrie (Gruppe 0 Karosserie, Gruppe 1 Glas). Die Innenschale
  // wirft ihre Vorderseiten in die Schattenkarte, damit das Dach den Innenraum beschattet; das Glas wirft
  // keinen Schatten, damit Sonne durch die Scheiben fällt.
  const bodyMesh = new THREE.Mesh(B.geo, [bodyMat, S.hidden]);
  bodyMesh.castShadow = true; bodyMesh.receiveShadow = true;
  const shellMesh = new THREE.Mesh(B.geo, [S.shell, S.hidden]);
  shellMesh.castShadow = true; shellMesh.receiveShadow = true;
  const glassMesh = new THREE.Mesh(B.geo, [S.hidden, S.glass]);
  glassMesh.receiveShadow = true;
  group.add(bodyMesh, shellMesh, glassMesh);

  // ---------- Detail-Baukasten
  const P = new Projector([B.geo]), skin = new Skin(B.geo);
  const decals = {}, parts = {};
  const put = (store, mat, g) => { (store[mat] || (store[mat] = [])).push(g); return g; };
  const K = {
    spec, D, L, W, H, hw, wb, a, b, zF, zR, r, xW: xWheel, wheelW, tF, tR, zAt, tAt, B, MATS, THREE,
    rrect, ell, ring, smooth, stroke, arc, bez,
    top: (x, z) => B.topY(Math.abs(x), tAt(z)),
    roof: (z) => B.roofAt(tAt(z)),
    side: (z, y) => B.sideAt(tAt(z), y),
    yb: (z) => yb(tAt(z)),
    hit: (view, u, v) => P.hit(view, u, v),
    decal(view, shapes, mat, opts = {}) { const g = P.decal(view, shapes, opts); if (g.attributes.position.count) put(decals, mat, g); return g; },
    // Echte Öffnung in der Karosserie: Umriss (Bildkoordinaten) ausschneiden, Wände in die Tiefe, Grund (Gitter) zurückgesetzt, Lackkante gerundet.
    // o: depth, mat (Grund), wall, lip (Lackkante, false = keine), taper (Wände laufen zusammen), cover (Glas an der alten Oberfläche), mirror
    open(view, shape, o = {}) {
      const V = VIEWS[view], dep = o.depth ?? 0.06, both = o.mirror ?? (view === 'side' || view === 'top'), side = view === 'side'; let done = false;
      for (const m of both ? [-1, 1] : [1]) {
        const poly = m < 0 && !side ? shape.map(([u, v]) => [-u, v]) : shape, out = -V.s * (side ? m : 1), Q = skin.pos, n = skin.nor;
        const seen = (a, b, c) => {
          if ((n[a * 3 + V.d] + n[b * 3 + V.d] + n[c * 3 + V.d]) * out < 0.12) return false;
          const h = P.hit(view, (Q[a * 3 + V.u] + Q[b * 3 + V.u] + Q[c * 3 + V.u]) / 3, (Q[a * 3 + V.v] + Q[b * 3 + V.v] + Q[c * 3 + V.v]) / 3), d = (Q[a * 3 + V.d] + Q[b * 3 + V.d] + Q[c * 3 + V.d]) / 3;
          return !!h && Math.abs((side ? m : 1) * h.p[V.d] - d) < 0.012;
        };
        const R = skin.cut(poly, V, seen, P); if (!R) continue; done = true;
        // Grund: die herausgeschnittenen Flächen, nach innen versetzt; dazu auf Wunsch ein Glas an der alten Stelle
        const pos = [], nor = [], uv = [], glass = [];
        for (const T of R.gone) {
          const p = [], q = []; for (const i of T) { for (let k = 0; k < 3; k++) { p.push(Q[i * 3 + k] - (k === V.d ? out * dep : 0)); q.push(n[i * 3 + k]); glass.push(Q[i * 3 + k] + n[i * 3 + k] * 0.002); } uv.push(Q[i * 3 + V.u], Q[i * 3 + V.v]); }
          pos.push(...p); nor.push(...q); P.add(p, q);
        }
        const mk = (a, b, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(c || new Array(a.length / 3 * 2).fill(0), 2)); return g; };
        put(decals, o.mat || 'mesh', mk(pos, nor, uv)); if (o.cover) put(decals, o.cover, mk(glass, nor, uv));
        // Rand: je Eckpunkt die Richtung in die Öffnung (Mittel der beiden Randkanten)
        const key = (i) => Math.round(Q[i * 3] * 2e4) + ',' + Math.round(Q[i * 3 + 1] * 2e4) + ',' + Math.round(Q[i * 3 + 2] * 2e4), inn = new Map();
        // im Umlaufsinn der Dreiecke (von außen gesehen gegen den Uhrzeigersinn) liegt die Öffnung links der Kante: innen = außen × Kante
        const e3 = [0, 0, 0]; e3[V.d] = out;
        for (const [a, b] of R.rim) {
          const t = [0, 1, 2].map(k => k === V.d ? 0 : Q[b * 3 + k] - Q[a * 3 + k]), l = Math.hypot(...t); if (l < 1e-7) continue;
          const w = [e3[1] * t[2] - e3[2] * t[1], e3[2] * t[0] - e3[0] * t[2], e3[0] * t[1] - e3[1] * t[0]].map(x => x / l);
          for (const i of [a, b]) { const k = key(i), v = inn.get(k); if (v) for (let c = 0; c < 3; c++) v[c] += w[c]; else inn.set(k, w.slice()); }
        }
        for (const v of inn.values()) { const l = Math.hypot(...v); if (l > 1e-6) { const c = Math.max(0.5, l / 2); for (let k = 0; k < 3; k++) v[k] /= l * c; } }
        const lip = o.lip === false ? 0 : (o.lipW ?? 0.006), tp = o.taper ?? 0.12, wp = [], wn = [], lp = [], ln = [];
        const at = (i, a, d) => { const v = inn.get(key(i)); return [0, 1, 2].map(k => Q[i * 3 + k] + v[k] * a - e3[k] * d); };
        const quad = (P0, N0, a, b, a1, b1, na, nb, na1, nb1) => { P0.push(...a, ...b, ...b1, ...a, ...b1, ...a1); N0.push(...na, ...nb, ...nb1, ...na, ...nb1, ...na1); };
        const nrm = (x) => { const l = Math.hypot(...x) || 1; return x.map(c => c / l); }, mix = (i, f) => { const v = inn.get(key(i)); return nrm([0, 1, 2].map(k => n[i * 3 + k] * (1 - f) + v[k] * f)); };
        for (const [a, b] of R.rim) {
          if (!inn.has(key(a)) || !inn.has(key(b))) continue; const A = at(a, 0, 0), B1 = at(b, 0, 0), va = nrm(inn.get(key(a))), vb = nrm(inn.get(key(b)));
          if (lip) quad(lp, ln, A, B1, at(a, lip * 0.45, lip), at(b, lip * 0.45, lip), mix(a, 0.15), mix(b, 0.15), mix(a, 0.75), mix(b, 0.75));
          quad(wp, wn, lip ? at(a, lip * 0.45, lip) : A, lip ? at(b, lip * 0.45, lip) : B1, at(a, tp * dep, dep + 0.002), at(b, tp * dep, dep + 0.002), va, vb, va, vb);
        }
        if (lp.length) put(parts, o.lipMat || 'paint', mk(lp, ln)); if (wp.length) put(parts, o.wall || 'inner', mk(wp, wn));
      }
      return done;
    },
    // Projektion auf ein eigenes Bauteil (z. B. Licht auf einer Finne)
    decalOn(geo, view, shapes, mat, opts = {}) { const g = new Projector([geo]).decal(view, shapes, opts); if (g.attributes.position.count) put(decals, mat, g); return g; },
    add(geo, mat = 'paint') { if (!geo.attributes.normal) geo.computeVertexNormals(); return put(parts, mat, geo); },
    box(w, h, d, x, y, z, mat = 'black', rot = {}) {
      const g = new THREE.BoxGeometry(w, h, d);
      if (rot.rx) g.rotateX(rot.rx); if (rot.rz) g.rotateZ(rot.rz); if (rot.ry) g.rotateY(rot.ry);
      g.translate(x, y, z); return K.add(g, mat);
    },
    loft(sections, mat = 'paint', n = 18, caps = true) { return K.add(loft(sections, n, caps), mat); },
    fin(pts, thick, x, mat = 'paint', bevel = 0.004, both = false) {
      const g = extrudeSide(pts, thick, x, bevel); K.add(g, mat);
      if (both) K.add(extrudeSide(pts, thick, -x, bevel), mat);
      return g;
    },
    plate(pts, thick, y, mat = 'carbon') { return K.add(extrudeTop(pts, thick, y), mat); },
    slab(pts, thick, z, mat = 'black') { return K.add(extrudeFront(pts, thick, z), mat); },
    tube(points, rad, mat = 'chrome', seg = 40, radial = 8) {
      const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2])));
      return K.add(new THREE.TubeGeometry(curve, seg, rad, radial, false), mat);
    },
    cylZ(r0, len, x, y, z, mat = 'metal', seg = 18, open = true, r1 = r0) {
      const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, open); g.rotateX(Math.PI / 2); g.translate(x, y, z); return K.add(g, mat);
    },
    // Endrohr: Rohr (rund/sechseckig/oval) mit dunklem Inneren; z = Austrittsebene
    exhaust(x, y, z, rad, o = {}) {
      const seg = o.shape === 'hex' ? 6 : o.shape === 'tri' ? 3 : 20, len = o.len ?? 0.16;
      const sx = o.sx ?? 1, sy = o.sy ?? 1, rot = o.rot ?? (o.shape === 'hex' ? Math.PI / 6 : 0);
      for (const xx of (o.mirror ? [x, -x] : [x])) {
        const pipe = new THREE.CylinderGeometry(rad, rad, len, seg, 1, true); pipe.rotateY(rot); pipe.rotateX(Math.PI / 2); pipe.scale(sx, sy, 1); pipe.translate(xx, y, z - len / 2);
        K.add(pipe, o.mat || 'metal');
        const lip = new THREE.TorusGeometry(rad, Math.min(0.012, rad * 0.15), 6, seg); lip.rotateZ(rot); lip.scale(sx, sy, 1); lip.translate(xx, y, z);
        K.add(lip, o.mat || 'metal');
        const inner = new THREE.CircleGeometry(rad * 0.95, seg); inner.rotateY(Math.PI); inner.rotateZ(rot); inner.scale(sx, sy, 1); inner.translate(xx, y, z - 0.05);
        K.add(inner, 'matte');
      }
    },
    // Außenspiegel: Gehäuse (Tropfen) auf Arm; Lage am Türanfang
    mirror(o) {
      const z = o.z, y = o.y, x0 = o.x0 ?? K.side(z, y - 0.05) - 0.02, x1 = o.x;
      for (const s of [1, -1]) {
        const ln = o.len ?? 0.17, hh = o.h ?? 0.055, ww = o.w ?? 0.085;
        K.loft([
          { z: z - ln * 0.5, x: s * x1, y, w: ww * 0.35, h: hh * 0.45, p: 2.2 },
          { z: z - ln * 0.28, x: s * x1, y, w: ww, h: hh, p: 2.4 },
          { z: z + ln * 0.18, x: s * x1, y, w: ww, h: hh, p: 2.8 },
          { z: z + ln * 0.24, x: s * x1, y, w: ww * 0.92, h: hh * 0.9, p: 3 },
        ], o.mat || 'paint', 16);
        // Spiegelglas (hinten)
        const gl = new THREE.PlaneGeometry(ww * 1.7, hh * 1.6); gl.translate(s * x1, y, z + ln * 0.245); K.add(gl, 'lens');
        // Arm
        const armL = Math.abs(x1 - x0);
        const arm = new THREE.BoxGeometry(armL + 0.03, o.armH ?? 0.022, o.armD ?? 0.05);
        arm.translate(s * (x0 + x1) / 2, y - (o.armDrop ?? 0.035), z + (o.armDz ?? 0.02));
        K.add(arm, o.armMat || o.mat || 'paint');
      }
    },
    // Heckflügel (aktiv: fährt aus und stellt sich als Luftbremse auf)
    wing(o) {
      const wg = new THREE.Group();
      const span = o.span, chord = o.chord;
      if (o.active && !o.end) { const d = chord * 0.45; o = { ...o, y: o.y - 0.012, aoa: 0.015 - Math.atan2(K.top(0, o.z - d) - K.top(0, o.z + d), 2 * d) }; }   // eingefahren: flach im Deck, seiner Neigung nach
      const prof2 = airfoil(chord, o.thick ?? 0.1, o.camber ?? 0.05, 14, o.aoa ?? 0.08);
      const mat = body3(o.mat || 'carbon');
      // versenkbarer Flügel: folgt der Wölbung des Decks und liegt eingefahren bündig darin
      const sag = (x) => o.active && !o.end ? K.top(0, o.z) - K.top(Math.abs(x), o.z) : 0;
      const main = new THREE.Mesh(sag(span / 2) > 0.004 ? bentBlade(prof2, span, sag) : extrudeSide(prof2, span, 0, 0.004), mat);
      main.castShadow = true; wg.add(main);
      if (o.flap) {
        const f2 = airfoil(chord * 0.45, 0.1, 0.06, 10, (o.aoa ?? 0.08) + 0.35).map(([zz, yy]) => [zz + chord * 0.68, yy + chord * 0.07]);
        const fl = new THREE.Mesh(extrudeSide(f2, span * 0.98, 0, 0.003), mat); fl.castShadow = true; wg.add(fl);
      }
      if (o.end) {
        const e = o.end;
        const ep = [[-chord * 0.45, e.top ?? 0.05], [chord * (e.back ?? 0.9), e.top ?? 0.05], [chord * (e.back ?? 0.9), -(e.h ?? 0.2)], [-chord * 0.2, -(e.h ?? 0.2) * 0.75]];
        for (const s of [1, -1]) { const m = new THREE.Mesh(extrudeSide(ep, 0.014, s * span / 2, 0.003), mat); m.castShadow = true; wg.add(m); }
      }
      if (o.mounts) for (const mnt of o.mounts) {
        // Stütze von der Fahrzeugoberfläche bis unter den Flügel (lokal: Flügel bei y=0)
        const xs = mnt.x, h = mnt.h, d = mnt.d ?? 0.16, tk = mnt.t ?? 0.025;
        const sp = mnt.swan
          ? [[-d * 0.2, 0.03], [d * 0.6, 0.03], [d * 0.55, -h * 0.4], [d * 0.9, -h], [-d * 0.4, -h], [-d * 0.1, -h * 0.4]]
          : [[-d * 0.5, 0], [d * 0.5, 0], [d * 0.8, -h], [-d * 0.6, -h]];
        for (const s of (xs ? [1, -1] : [0])) { const m = new THREE.Mesh(extrudeSide(sp, tk, s * xs, 0.003), body3(mnt.mat || o.mat || 'carbon')); m.castShadow = true; wg.add(m); }
      }
      wg.position.set(0, o.y, o.z);
      wg.userData.active = !!o.active;
      wg.userData.baseY = o.y;
      K.wingGroup = wg;
      return wg;
    },
  };

  // Standard-Teile: Kennzeichen, Unterboden-Splitter
  if (D.details) D.details(K);
  if (D.seams !== false) seams(K);
  if (D.wiper !== false) addWiper(K);
  skin.finish(THREE);

  // ---------- Innenraum (durch die Scheiben sichtbar)
  const cabin = buildCabin(K, G);
  if (cabin) for (const m of cabin) group.add(m);

  // ---------- Zusammenführen je Material
  for (const [store, shadow] of [[decals, false], [parts, true]]) {
    for (const k in store) {
      const mat = store === parts ? body3(k) : MATS[k];
      if (!mat) continue;
      const m = new THREE.Mesh(mergeGeos(store[k]), mat);
      m.castShadow = shadow; m.receiveShadow = true;
      group.add(m);
    }
  }
  if (K.wingGroup) group.add(K.wingGroup);

  // ---------- Räder: Reifen mit Rillen, Felge mit gefasten Speichen und Radmuttern, gelochte Keramik-Bremsscheibe
  // (dreht mit), Bremssattel als Bogenblock (steht), Bewegungsunschärfe als Scheibe vor der Felge
  const WD = D.wheel || {};
  const rimR = WD.rimR || 0.7, ri = r * rimR, conc = WD.concave ?? 0.05;
  const rimColor = WD.rim || spec.look.rim || '#c0c3c8';
  const tire = tireGeo(r, wheelW, 64, rimR, { grooves: 4 });
  const rim = mergeGeos(rimGeo(r, wheelW, WD.spokes || 5, { color: rimColor, style: WD.style, rimR, concave: conc, inner: WD.inner, capColor: WD.cap, detail: true, disc: false, lock: WD.lock, segs: 48 }));
  const discX = wheelW * 0.05, discT = 0.034, rDisc = ri * 0.84;
  const disc = mergeGeos(discGeo(rDisc, rDisc * 0.56, discT, discX, { hat: 0.018 }));
  const calX0 = discX - discT / 2 - 0.012, calX1 = discX + discT / 2 + 0.036;
  const calOver = Math.max(0.006, ri * 0.955 - rDisc - 0.009);
  const calFront = caliperGeo(rDisc, calX0, calX1, 0.55, 0.66, { over: calOver });
  const calRear = caliperGeo(rDisc, calX0, calX1, 0.45, 0.5, { over: calOver });
  const calMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(WD.caliper || '#c21d1d'), roughness: 0.3, metalness: 0.05, clearcoat: 0.8, clearcoatRoughness: 0.12 });
  // Unschärfe: Mischfarbe aus Speichen und dunklen Zwischenräumen
  const blurCol = new THREE.Color(rimColor).lerp(new THREE.Color(WD.inner || '#2a2b2e'), (WD.spokes || 5) >= 10 ? 0.35 : 0.5);
  const blurMat = new THREE.MeshStandardMaterial({ color: blurCol, map: wheelBlurTexture(), transparent: true, opacity: 0, depthWrite: false, roughness: 0.35, metalness: 0.75 });
  blurMat.visible = false;
  const blurGeo = new THREE.CircleGeometry(ri * 0.985, 48).rotateY(Math.PI / 2).translate(wheelW / 2 * 0.93 + 0.006, 0, 0);
  const wheels = [];
  for (const [z, s, front] of [[-a, 1, true], [-a, -1, true], [b, 1, false], [b, -1, false]]) {
    const pivot = new THREE.Group();
    pivot.position.set(s * xWheel, r, z);
    const spin = new THREE.Group();
    const tm = new THREE.Mesh(tire, S.tire), rm = new THREE.Mesh(rim, S.wheel), dm = new THREE.Mesh(disc, S.disc);
    tm.castShadow = true; rm.castShadow = true; tm.receiveShadow = true; rm.receiveShadow = true; dm.receiveShadow = true;
    spin.add(tm, rm, dm);
    if (!front && WD.rearCover) {
      // Radabdeckung (aerodynamische Scheibe auf der hinteren Felge)
      const cv = new THREE.CylinderGeometry(ri * 0.98, ri * 0.98, 0.012, 48); cv.rotateZ(Math.PI / 2); cv.translate(wheelW * 0.43, 0, 0);
      const cm = new THREE.Mesh(cv, WD.rearCover === 'paint' ? own.paint : solidShared(S.carbon)); cm.castShadow = true; spin.add(cm);
    }
    if (s < 0) spin.scale.x = -1;
    pivot.add(spin);
    const fixed = new THREE.Group();
    const cal = new THREE.Mesh(front ? calFront : calRear, calMat); cal.receiveShadow = true;
    fixed.add(cal);
    if (front || !WD.rearCover) fixed.add(new THREE.Mesh(blurGeo, blurMat));
    if (s < 0) fixed.scale.x = -1;
    pivot.add(fixed);
    group.add(pivot);
    wheels.push({ pivot, spin, front, side: s });
  }
  // ---------- Kontaktschatten: weiche Verdeckung unter dem Auto und an den Reifenaufstandsflächen
  const csm = contactShadowMesh(W, zF, zR, [[xWheel, -a, wheelW], [-xWheel, -a, wheelW], [xWheel, b, wheelW], [-xWheel, b, wheelW]]);
  if (csm) group.add(csm);

  // ---------- Lichthöfe an Scheinwerfern und Rückleuchten: zur Kamera gedrehte, additive Sprites,
  // die nur von vorn (bzw. hinten) aufleuchten und zur Seite hin ausblenden
  const glowTex = glowTexture();
  const _gp = new THREE.Vector3(), _gc = new THREE.Vector3(), _gf = new THREE.Vector3();
  const sm = (a0, a1, x) => { const t = Math.max(0, Math.min(1, (x - a0) / (a1 - a0))); return t * t * (3 - 2 * t); };
  const lampGlow = (list, color, facing, size) => {
    if (!list || !glowTex) return null;
    const box = {};
    for (const g of list) {
      const p = g.attributes.position.array;
      for (let i = 0; i < p.length; i += 3) {
        const k = p[i] >= 0 ? 1 : -1, bb = box[k] || (box[k] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
        for (let c = 0; c < 3; c++) { bb[c] = Math.min(bb[c], p[i + c]); bb[c + 3] = Math.max(bb[c + 3], p[i + c]); }
      }
    }
    const ctl = { level: 0, sprites: [] };
    for (const k of [1, -1]) {
      const bb = box[k]; if (!bb) continue;
      const m = new THREE.SpriteMaterial({ color: new THREE.Color(color), map: glowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: true });
      const sp = new THREE.Sprite(m);
      // breite Leuchtbänder ergeben einen gestreckten Hof, kleine Leuchten einen runden
      sp.scale.set(Math.min(1, (bb[3] - bb[0]) * 0.9 + size), Math.min(0.45, (bb[4] - bb[1]) * 0.9 + size * 0.75), 1);
      sp.position.set((bb[0] + bb[3]) / 2, (bb[1] + bb[4]) / 2, facing < 0 ? bb[2] - 0.06 : bb[5] + 0.06);
      sp.renderOrder = 3; sp.visible = false;
      sp.onBeforeRender = (r, sc, cam) => {
        sp.getWorldPosition(_gp); _gc.setFromMatrixPosition(cam.matrixWorld).sub(_gp).normalize();
        _gf.set(0, 0, facing).transformDirection(sp.matrixWorld);
        m.opacity = ctl.level * sm(0.0, 0.55, _gc.dot(_gf));
      };
      group.add(sp); ctl.sprites.push(sp);
    }
    return ctl;
  };
  const headGlow = lampGlow(decals.head, '#fff1d8', -1, 0.3), tailGlow = lampGlow(decals.tail, '#ff2a14', 1, 0.26);
  const setGlow = (c, v) => { if (!c) return; c.level = v; for (const sp of c.sprites) sp.visible = v > 0.01; };
  // dark: 0 = heller Tag, 1 = Nacht/Tunnel (bei Tag überstrahlen Lichthöfe kaum)
  const syncGlow = (dark = 1) => {
    setGlow(headGlow, 0.85 * sm(1.2, 5, head.emissiveIntensity) * (0.12 + 0.88 * dark));
    setGlow(tailGlow, 0.9 * sm(0.3, 5.5, tail.emissiveIntensity) * (0.3 + 0.7 * dark));
  };

  // Scheinwerferlicht (nachts)
  const spot = new THREE.SpotLight(0xfff4e0, 0, 140, 0.48, 0.45, 1.4);
  spot.position.set(0, K.top(hw * 0.6, zF + 0.25) - 0.03, zF + 0.2);
  spot.target.position.set(0, 0, zF - 30);
  group.add(spot); group.add(spot.target);
  // Bewegungsunschärfe der Räder (0 … 1), aus der Raddrehzahl gesteuert
  const setWheelBlur = (f) => { blurMat.opacity = f * 0.94; blurMat.visible = f > 0.02; };
  return { group, wheels, wing: K.wingGroup || null, headMat: head, tailMat: tail, bodyMat, lights: { spot }, len: L, zF, zR, trailers: [], setWheelBlur, syncGlow };
}

// ---------- Innenraum
// Sitzbezug und Akzent (Ziernähte/Mittelbahnen) je Modell
const INTERIOR = {
  'chiron-ss': ['#4a2f1d', '#141416'], 'jesko-absolut': ['#1c1d20', '#6d7075'], nevera: ['#191a1d', '#2f4f7a'],
  tourbillon: ['#7a5a3c', '#1b1b1e'], 'venom-f5': ['#1a1a1c', '#8c1a1a'], tuatara: ['#1b1b1e', '#9a7428'],
  valkyrie: ['#19191b', '#1d5c44'], 'amg-one': ['#1b1c1f', '#55585d'], p1: ['#1a1a1c', '#c8650c'],
  laferrari: ['#19191b', '#9c1218'], '918': ['#1b1b1d', '#5e8f00'], 'huayra-bc': ['#5e4129', '#18181a'],
  revuelto: ['#1a1a1c', '#b89400'], 'veyron-ss': ['#19191b', '#c25a14'],
};

// Scheibenwischer: Wischblatt in Ruhelage am Fuß der Frontscheibe (Arm zum Drehpunkt links der Mitte)
function addWiper(K) {
  const G = K.D.gh;
  if (!G) return;
  const z0 = K.zAt(G.ws) + (K.D.wiperDz ?? 0.06), span = K.D.wiperSpan ?? 0.4;
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const x = -span + span * 1.3 * i / 12, z = z0 + 0.025 * i / 12;
    const h = K.hit('top', x, z);
    if (h) pts.push([h.p[0] + h.n[0] * 0.011, h.p[1] + h.n[1] * 0.011, h.p[2] + h.n[2] * 0.011]);
  }
  if (pts.length >= 5) {
    K.tube(pts, 0.0055, 'matte', 24, 6);
    const p = pts[Math.floor(pts.length * 0.55)], q = K.hit('top', -span * 0.62, z0 - 0.05);
    if (q) K.tube([[q.p[0] + q.n[0] * 0.012, q.p[1] + q.n[1] * 0.012, q.p[2] + q.n[2] * 0.012], [p[0], p[1] + 0.004, p[2] - 0.004]], 0.0045, 'black', 6, 6);
  }
}

function tint(g, hex) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

// Sitze, Lenkrad, Armaturenbrett mit Anzeigen, Mittelkonsole und Rückwand; Lage aus Dach, Gürtellinie und
// Boden der Karosserie, Maße an die Kabine angepasst (nichts ragt durch Scheiben oder Dach)
function buildCabin(K, G) {
  const { B, zAt, tAt } = K;
  if (!G) return null;
  const [seatC, accC] = INTERIOR[K.spec.id] || ['#1c1c1f', '#3a3a3e'];
  const trimC = '#151517', darkC = '#0d0d0e', carbonC = '#232427', metalC = '#7d8086';
  const parts = [], screens = [];
  const topAt = (x, z) => { const h = K.hit('top', x, z); return h ? h.p[1] : -1; };
  const sideAt = (z, y) => { const h = K.hit('side', z, y); return h ? h.p[0] : 0; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Kopf etwas hinter der Dachmitte, Hüfte davor und tiefer (Sitzlehne ~21° geneigt)
  const tH = G.roofA + (G.roofB - G.roofA) * 0.55, zH = zAt(tH);
  const yFloor = K.yb(zH) + 0.05;
  const rec = 0.36, torso = 0.6;
  const yH = Math.min(B.roofAt(tH), topAt(0, zH)) - 0.21;
  const zHip = zH - torso * Math.sin(rec);
  let yHip = Math.max(yFloor + 0.08, yH - torso * Math.cos(rec));
  const belt = B.beltAt(tH);
  let xS = clamp(belt.x * 0.47, 0.17, 0.35);
  const sw = clamp(2 * xS - 0.12, 0.28, 0.52);
  const xOut = sideAt(zH + 0.2, yH) - 0.06;
  if (xS + sw / 2 > xOut) xS = Math.max(sw / 2 + 0.04, xOut - sw / 2);
  // Lehnenoberkante unter dem Dach halten
  const backH = 0.8;
  const topZ = zHip + 0.06 + backH * Math.sin(rec), topY = yHip + backH * Math.cos(rec);
  const room = topAt(xS, topZ) - 0.035;
  if (topY > room) yHip = Math.max(yFloor + 0.03, yHip - (topY - room));

  // --- Sitze (lokal: Hüftpunkt im Ursprung, vorne = -z)
  const seat = (xc) => {
    const g = [];
    const R = (geo, ang) => { geo.rotateX(ang); return geo; };
    g.push(tint(R(roundBox(sw, 0.1, 0.46, 0.06, 0, -0.03, -0.21, 0.03), 0.1), seatC));
    g.push(tint(R(new THREE.BoxGeometry(sw * 0.36, 0.012, 0.36).translate(0, 0.026, -0.21), 0.1), accC));
    for (const s of [1, -1]) {
      g.push(tint(R(roundBox(0.085, 0.11, 0.42, 0.035, s * (sw / 2 - 0.04), 0.03, -0.2, 0.025), 0.1), seatC));
      g.push(tint(R(roundBox(0.09, 0.46, 0.17, 0.035, s * (sw / 2 - 0.04), 0.27, 0.035, 0.025), rec), seatC));
    }
    g.push(tint(R(roundBox(sw * 0.92, 0.56, 0.1, 0.05, 0, 0.3, 0.06, 0.03), rec), seatC));
    g.push(tint(R(roundBox(sw * 0.62, 0.3, 0.1, 0.05, 0, 0.66, 0.06, 0.03), rec), seatC));
    g.push(tint(R(new THREE.BoxGeometry(sw * 0.34, 0.46, 0.012).translate(0, 0.3, 0.006), rec), accC));
    // Gurtschlitze in der Kopfstütze
    for (const s of [1, -1]) g.push(tint(R(new THREE.BoxGeometry(0.035, 0.07, 0.012).translate(s * sw * 0.15, 0.62, 0.004), rec), darkC));
    for (const p of g) { p.translate(xc, yHip, zHip); parts.push(p); }
  };
  seat(xS); seat(-xS);

  // --- Armaturenbrett: Oberkante an der Scheibenwurzel, Vorderkante dort, wo die Haube hoch genug ist
  const tWs = G.ws, zWs = zAt(tWs);
  const yDash = B.beltAt(Math.min(G.roofA, tWs + 0.02)).y + 0.01;
  const zSW = zHip - 0.5;
  const zDashR = zSW - 0.13;
  const xd = Math.max(0.3, Math.min(B.beltAt(tWs + 0.03).x, sideAt(zDashR, yDash - 0.02)) - 0.05);
  // von hinten nach vorn, solange Scheibe/Haube überall mindestens 3 cm über der Oberkante liegt
  const clearAt = (z, hgt) => [0, 0.5, 0.9].every(f => topAt(xd * f, z) > hgt);
  let zDashF = zDashR;
  for (let z = zDashR - 0.02; z > zWs - 0.4; z -= 0.02) { if (!clearAt(z, yDash + 0.03)) break; zDashF = z; }
  if (zDashR - zDashF < 0.12) zDashF = zDashR - 0.12;
  parts.push(tint(roundBox(2 * xd, 0.16, zDashR - zDashF, 0.07, 0, yDash - 0.08, (zDashF + zDashR) / 2, 0.04), trimC));
  parts.push(tint(roundBox(2 * xd * 0.92, 0.2, 0.12, 0.05, 0, yDash - 0.26, zDashR - 0.07, 0.04), darkC));
  parts.push(tint(new THREE.BoxGeometry(2 * xd * 0.94, 0.012, 0.04).translate(0, yDash + 0.004, zDashR - 0.035), carbonC));
  // Kombiinstrument mit Blende vor dem Fahrer (links), Mittelbildschirm
  const xD = -xS;
  if (topAt(xD, zDashR - 0.12) > yDash + 0.1) parts.push(tint(roundBox(0.34, 0.07, 0.17, 0.035, xD, yDash + 0.03, zDashR - 0.06, 0.03), trimC));
  screens.push(new THREE.PlaneGeometry(0.27, 0.07).rotateX(-0.2).translate(xD, yDash + 0.018, zDashR + 0.004));
  screens.push(new THREE.PlaneGeometry(0.17, 0.1).rotateX(-0.12).translate(0, yDash - 0.1, zDashR + 0.004));
  // Lüftungsdüsen
  for (const x of [xD - 0.24, -xD + 0.24, -0.11, 0.11]) parts.push(tint(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 14).rotateX(Math.PI / 2).translate(clamp(x, -xd + 0.06, xd - 0.06), yDash - 0.045, zDashR + 0.004), metalC));

  // --- Lenkrad: Kranz, drei Speichen, Prallplatte, Säule; Oberkante unter der Frontscheibe
  const R = 0.16, tilt = -0.44;
  let ySW = yHip + 0.34;
  const swTop = topAt(xD, zSW - R * Math.sin(-tilt)) - 0.04;
  if (ySW + R * Math.cos(tilt) > swTop) ySW = swTop - R * Math.cos(tilt);
  const wheel = [];
  wheel.push(tint(new THREE.TorusGeometry(R, 0.017, 8, 36), '#141415'));
  for (const a of [0, Math.PI, -Math.PI / 2]) {
    const sp = new THREE.BoxGeometry(R * 0.9, 0.03, 0.018).translate(R * 0.45, 0, 0);
    sp.rotateZ(a); wheel.push(tint(sp, a === -Math.PI / 2 ? '#2a2b2e' : carbonC));
  }
  wheel.push(tint(new THREE.CylinderGeometry(0.055, 0.06, 0.05, 18).rotateX(Math.PI / 2), '#1d1e20'));
  wheel.push(tint(new THREE.CylinderGeometry(0.026, 0.032, 0.34, 10).rotateX(Math.PI / 2).translate(0, 0, -0.18), darkC));
  wheel.push(tint(new THREE.BoxGeometry(0.02, 0.035, 0.012).translate(0, R + 0.002, 0.004), accC));
  for (const g of wheel) { g.rotateX(tilt); g.translate(xD, ySW, zSW); parts.push(g); }

  // --- Mittelkonsole (Tunnel) mit Wählhebel
  const hc = Math.max(0.12, yHip + 0.06 - yFloor), zc0 = zDashR - 0.04, zc1 = zHip + 0.08;
  if (zc1 - zc0 > 0.15) {
    parts.push(tint(roundBox(0.24, hc, zc1 - zc0, 0.06, 0, yFloor + hc / 2, (zc0 + zc1) / 2, 0.03), trimC));
    parts.push(tint(new THREE.BoxGeometry(0.18, 0.012, (zc1 - zc0) * 0.85).translate(0, yFloor + hc + 0.004, (zc0 + zc1) / 2), carbonC));
    parts.push(tint(new THREE.BoxGeometry(0.05, 0.05, 0.08).translate(0, yFloor + hc + 0.03, zc0 + (zc1 - zc0) * 0.3), metalC));
  }

  // --- Rückwand hinter den Sitzen (Motorraum)
  const zBk = topZ + 0.08, tBk = tAt(zBk);
  if (tBk < G.rear) {
    const bb = B.beltAt(tBk), hB = bb.y + 0.05 - yFloor;
    parts.push(tint(new THREE.BoxGeometry(2 * Math.max(0.3, bb.x - 0.04), hB, 0.03).translate(0, yFloor + hB / 2, zBk), darkC));
  }

  const out = [];
  const cm = new THREE.Mesh(mergeGeos(parts), SHARED.cabin);
  cm.castShadow = true; cm.receiveShadow = true;
  out.push(cm);
  const sm = new THREE.Mesh(mergeGeos(screens.map(g => tint(g, '#ffffff'))), SHARED.screen);
  out.push(sm);
  return out;
}
