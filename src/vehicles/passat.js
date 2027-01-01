// Hilti-Passat: VW Passat Variant (B8, Modelljahr 2020) im roten Firmenkleid. Das Netz wurde aus Messfotos rekonstruiert
// (tools/passat) und liegt gepackt in passat-mesh.js; hier wird es ausgepackt und bekommt Stoffe, Räder und Licht.
import * as THREE from 'three';
import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js';
import { STOFFE, TEILE, SCHILD, DATEN } from './passat-mesh.js';
import { contactShadowMesh, glowTexture, plateTexture } from './textures.js';

// Farbe (sRGB), Rauheit, Metall, Glanz (1 = glatter Kunststoff, Narbung schluckt) je Stoff
const FARBE = {
  dark: [0x0a0a0b, 0.9, 0, 0.3], chrome: [0xe3e6ea, 0.1, 1], seal: [0x0e0e0f, 0.72, 0, 0.5], gloss: [0x060607, 0.07, 0], inner: [0x141416, 0.85, 0, 0.4], matt: [0x28282b, 0.68, 0, 0.6], black: [0x1c1c1f, 0.6, 0, 0.5],
  lampD: [0x141416, 0.35, 0, 0.8], lampW: [0xd9dbde, 0.35, 0], mirror: [0xd0c8bc, 0.45, 0.55], lampG: [0x8c867c, 0.55, 0], silver: [0xd8d2c8, 0.32, 0.5], lampK2: [0x4a4744, 0.5, 0], comb: [0xb0a99c, 0.55, 0], amber: [0xd07a1c, 0.3, 0],
  trim: [0x121214, 0.7, 0, 0.4], mglas: [0xbcc4cc, 0.03, 1], reflex: [0xa60d14, 0.18, 0], lampK: [0x4a080e, 0.35, 0], lampKi: [0x6e222b, 0.45, 0], lampKd: [0x1c0205, 0.4, 0, 0.6], lampW2: [0xb9bbbd, 0.4, 0], lampB: [0x37373b, 0.4, 0], lampS: [0x232327, 0.45, 0, 0.7], trich: [0x565458, 0.62, 0, 0.7], liner: [0x0b0b0c, 0.95, 0, 0.3], iSitz: [0x1f1f22, 0.92, 0, 0.4], iDunkel: [0x1c1c1e, 0.78, 0, 0.5], iTeppich: [0x111112, 1, 0, 0.2],
  iSilber: [0xb9bdc2, 0.35, 0.6], iHell: [0xbfbeb8, 0.92, 0, 0.4], muff: [0x7f8082, 0.45, 0.7], white: [0xffffff, 0.42, 0], rim: [0xc6cacf, 0.27, 0.72], bolzen: [0x1d1e20, 0.45, 0.4], tire: [0x303032, 0.9, 0, 0.5], disc: [0xa6a8aa, 0.3, 0.9], sattel: [0x8a8c8f, 0.5, 0.5],
  tail: [0xff2010, 0.3, 0], tail2: [0xff2c14, 0.3, 0], tail3: [0x6c0306, 0.3, 0],
};

// ---------- Netz auspacken (einmal für alle Wagen)
let NETZ = null;
function netz() {
  if (NETZ) return NETZ; NETZ = {};
  const bin = typeof atob === 'function' ? Uint8Array.from(atob(DATEN), (c) => c.charCodeAt(0)) : Uint8Array.from(Buffer.from(DATEN, 'base64')), d = unzlibSync(bin), C = new THREE.Color();
  const pal = STOFFE.map((n) => { const f = FARBE[n]; if (!f) return null; C.set(f[0]); return [C.r * 255, C.g * 255, C.b * 255, f[1] * 255, f[2] * 255, (f[3] ?? 1) * 255, C.r * 0.21 + C.g * 0.72 + C.b * 0.07]; });
  // helle Flächen geben in Mulden Licht weiter: Verdeckung je nach Helligkeit des Stoffs aufhellen (Jimenez u. a. 2016)
  const mehr = (a, h) => { const x = a / 255; return Math.max(x, ((x * (2.0404 * h - 0.3324) - 4.7951 * h + 0.6417) * x + 2.7552 * h + 0.6903) * x) * 255; };
  for (const t of TEILE) {
    const n = t.v, k = t.b ? 2 : 1, pos = new Float32Array(n * 3 * k), nor = new Float32Array(n * 3 * k), ix = new Uint32Array(t.f * 3 * k); let o = t.o;
    const reihe = () => { const r = new Int16Array(n); let v = 0; for (let i = 0; i < n; i++) { const z = d[o + i] | d[o + n + i] << 8; v = (v + ((z & 1) ? -(z >> 1) - 1 : z >> 1)) << 16 >> 16; r[i] = v; } o += 2 * n; return r; };
    for (let c = 0; c < 3; c++) { const r = reihe(); for (let i = 0; i < n; i++) pos[i * 3 + c] = r[i] * t.s; }
    const q = (1 << (t.q - 1)) - 1, U = reihe(), V = reihe();
    for (let i = 0; i < n; i++) { let x = U[i] / q, y = V[i] / q; const z = 1 - Math.abs(x) - Math.abs(y), e = Math.max(-z, 0); x -= x >= 0 ? e : -e; y -= y >= 0 ? e : -e; const l = 1 / Math.hypot(x, y, z); nor[i * 3] = x * l; nor[i * 3 + 1] = y * l; nor[i * 3 + 2] = z * l; }
    const g = new THREE.BufferGeometry();
    if (t.a) {
      const a = new Uint8Array(n); let v = 0; for (let i = 0; i < n; i++) a[i] = v = (v + d[o + i]) & 255; o += n;
      const rma = new Uint8Array(n * 4 * k), col = t.m ? new Uint8Array(n * 4 * k) : null;
      for (let i = 0; i < n; i++) { const p = col ? pal[d[o + i]] : null; for (let j = 0; j < k; j++) { const m = (i + j * n) * 4; rma[m] = p ? p[3] : 255; rma[m + 1] = p ? p[4] : 255; rma[m + 2] = p ? mehr(a[i], p[6]) : a[i]; rma[m + 3] = p ? p[5] : 255; if (p) { col[m] = p[0] + 0.5; col[m + 1] = p[1] + 0.5; col[m + 2] = p[2] + 0.5; col[m + 3] = 255; } } }
      if (t.m) o += n; g.setAttribute('rma', new THREE.BufferAttribute(rma, 4, true)); if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
    }
    if (t.u) { const u = reihe(), v = reihe(), w = new Float32Array(n * 2); for (let i = 0; i < n; i++) { w[i * 2] = u[i] / 4096; w[i * 2 + 1] = v[i] / 4096; } g.setAttribute('uv', new THREE.BufferAttribute(w, 2)); }
    let hi = 0; const m = t.f * 3;
    for (let i = 0; i < m; i++) { let c = 0, s = 0, b; do { b = d[o++]; c |= (b & 127) << s; s += 7; } while (b > 127); ix[i] = hi - c; if (!c) hi++; }
    if (k === 2) {   // linke Hälfte spiegeln
      for (let i = 0, e = n * 3; i < e; i++) { const s = i % 3 ? 1 : -1; pos[e + i] = pos[i] * s; nor[e + i] = nor[i] * s; }
      for (let i = 0; i < m; i += 3) { ix[m + i] = ix[i] + n; ix[m + i + 1] = ix[i + 2] + n; ix[m + i + 2] = ix[i + 1] + n; }
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere();
    (NETZ[t.n] || (NETZ[t.n] = [])).push(g);
  }
  return NETZ;
}

// Umgebungslicht nach gebackener Verdeckung dämpfen, Sonne nur dort, wo der Himmel in ihrer Richtung frei ist (die Schattenkarte
// ist für Mulden und Innenraum zu grob); Rauheit, Metall und Glanz je Eckpunkt, Rückseiten dunkel, Leuchtfarbe wahlweise je Eckpunkt
function gebacken(m, key, { leucht = false } = {}) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 rma;\nvarying vec4 vRma;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRma = rma;');
    let f = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vRma;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= vRma.x;')
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor *= vRma.y;
        if (!gl_FrontFacing) { diffuseColor.rgb = vec3(0.004); roughnessFactor = 1.0; metalnessFactor = 0.0; }`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        float glanz = gl_FrontFacing ? vRma.w : 0.2; material.specularColor *= glanz; material.specularColorBlended = mix(material.specularColor, diffuseColor.rgb, metalnessFactor); material.specularF90 = mix(glanz, 1.0, metalnessFactor);
        #ifdef USE_CLEARCOAT
          if (!gl_FrontFacing) material.clearcoat = 0.0;
        #endif`)
      .replace('#include <aomap_fragment>', `{
        float ao = vRma.z, nv = saturate(dot(geometryNormal, geometryViewDir)), auf = ao * ao * 3.1 - 1.0, frei = 0.0, summe = 1e-4;
        #if NUM_DIR_LIGHTS > 0
          #pragma unroll_loop_start
          for (int i = 0; i < NUM_DIR_LIGHTS; i ++) {
            frei += directionalLights[ i ].color.g * saturate(dot(geometryNormal, directionalLights[ i ].direction) + auf); summe += directionalLights[ i ].color.g;
          }
          #pragma unroll_loop_end
        #endif
        frei /= summe; reflectedLight.directDiffuse *= frei; reflectedLight.directSpecular *= frei;
        reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= computeSpecularOcclusion(nv, ao, material.roughness);
        #ifdef USE_CLEARCOAT
          clearcoatSpecularDirect *= frei; clearcoatSpecularIndirect *= computeSpecularOcclusion(nv, ao, material.clearcoatRoughness);
        #endif
      }`);
    if (leucht) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;');
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'passat-' + key; return m;
}
// Glas: Farbe und Durchsicht getrennt von der Spiegelung, flach angeschaut dichter
function scheibe(color, opacity, key, o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.03, transparent: true, opacity, premultipliedAlpha: true, envMapIntensity: 1.15, ...o });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <opaque_fragment>', 'float gNV = saturate(abs(dot(normalize(normal), normalize(vViewPosition))));\ngl_FragColor = vec4(outgoingLight, mix(diffuseColor.a, 1.0, pow(1.0 - gNV, 5.0)));')
      .replace('#include <fog_fragment>', `#ifdef USE_FOG
          #ifdef FOG_EXP2
            float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
          #else
            float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
          #endif
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor * gl_FragColor.a, fogFactor);
        #endif`).replace('#include <premultiplied_alpha_fragment>', '');
  };
  m.customProgramCacheKey = () => 'passat-glas-' + key; return m;
}

// ---------- Zeichenflächen
const hatDOM = typeof document !== 'undefined'; let BLUR = null, DISP = null;
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// verwischte Felge: Nabe frei, Doppelspeichen halb deckend, Felgenring voll
function blurTexture() {
  if (BLUR || !hatDOM) return BLUR;
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const q = cv.getContext('2d'), im = q.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const r = Math.hypot((x + 0.5) / N * 2 - 1, (y + 0.5) / N * 2 - 1), i = (y * N + x) * 4, ring = sm(0.86, 0.91, r), l = 0.62 + 0.38 * ring - 0.16 * sm(0.3, 0.6, r) * (1 - ring) + 0.03 * Math.sin(r * 60);
    im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * l; im.data[i + 3] = 255 * sm(0.3, 0.38, r) * (1 - sm(0.97, 1, r));
  }
  q.putImageData(im, 0, 0); BLUR = new THREE.CanvasTexture(cv); BLUR.colorSpace = THREE.SRGBColorSpace; return BLUR;
}
// linke Hälfte: digitale Instrumente, rechte Hälfte: Bildschirm in der Mittelkonsole
function dispTexture() {
  if (DISP || !hatDOM) return DISP;
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const q = cv.getContext('2d'); q.fillStyle = '#05080d'; q.fillRect(0, 0, 1024, 256);
  const uhr = (x, y, r, n, txt) => {
    q.strokeStyle = '#dfe6ee'; q.lineWidth = 3; q.beginPath(); q.arc(x, y, r, Math.PI * 0.8, Math.PI * 2.2); q.stroke(); q.fillStyle = '#dfe6ee'; q.font = '15px Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle';
    for (let i = 0; i <= n * 2; i++) { const a = Math.PI * (0.8 + 1.4 * i / (n * 2)), c = Math.cos(a), s = Math.sin(a), l = i % 2 ? 6 : 12; q.beginPath(); q.moveTo(x + c * r, y + s * r); q.lineTo(x + c * (r - l), y + s * (r - l)); q.stroke(); if (!(i % 2)) q.fillText(txt(i / 2), x + c * (r - 25), y + s * (r - 25)); }
    q.strokeStyle = '#e02020'; q.lineWidth = 4; q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(Math.PI * 0.8) * (r - 16), y + Math.sin(Math.PI * 0.8) * (r - 16)); q.stroke();
  };
  uhr(118, 138, 92, 6, (i) => i); uhr(394, 138, 92, 7, (i) => i * 40); q.fillStyle = '#9fb2c6'; q.font = '20px Arial, sans-serif'; q.textAlign = 'center'; q.fillText('0 km/h', 256, 120); q.fillText('P', 256, 160);
  q.save(); q.translate(512, 0); q.fillStyle = '#0a1018'; q.fillRect(6, 6, 500, 244); q.fillStyle = '#8b98a6'; q.font = '13px Arial, sans-serif'; ['MENU', 'HOME', '⏻', '+', '–'].forEach((t, i) => q.fillText(t, 38, 40 + i * 42));
  q.fillStyle = '#16212d'; q.fillRect(78, 20, 410, 216); q.strokeStyle = '#3d5166'; q.lineWidth = 7; q.beginPath(); q.moveTo(90, 210); q.bezierCurveTo(200, 120, 250, 200, 480, 60); q.stroke(); q.strokeStyle = '#5f7a94'; q.lineWidth = 4; q.beginPath(); q.moveTo(150, 24); q.bezierCurveTo(180, 120, 330, 110, 350, 232); q.stroke(); q.fillStyle = '#4aa3ff'; q.beginPath(); q.moveTo(262, 140); q.lineTo(274, 168); q.lineTo(262, 161); q.lineTo(250, 168); q.fill(); q.restore();
  DISP = new THREE.CanvasTexture(cv); DISP.colorSpace = THREE.SRGBColorSpace; DISP.anisotropy = 8; return DISP;
}
function schild(P, hinten) {
  const g = new THREE.BufferGeometry(), x = P.map((p) => p[0]), y = P.map((p) => p[1]), a = Math.min(...x), b = Math.max(...x), c = Math.min(...y), e = Math.max(...y);
  const Q = [[a, c], [b, c], [b, e], [a, e]].map(([u, v]) => P.reduce((r, p) => Math.hypot(p[0] - u, p[1] - v) < Math.hypot(r[0] - u, r[1] - v) ? p : r));
  g.setAttribute('position', new THREE.Float32BufferAttribute(Q.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(hinten ? [0, 0, 1, 0, 1, 1, 0, 1] : [1, 0, 0, 0, 0, 1, 1, 1], 2)); g.setIndex(hinten ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]); g.computeVertexNormals(); return g;
}

const SPUR = [1.584, 1.568], ACHSE = 1.393, NABE = 0.322, HORN = 0.0825;
export function buildPassat(spec) {
  const G = netz(), group = new THREE.Group(), body = new THREE.Group(), wheels = []; group.name = spec.name; group.add(body);
  // Modellmitte liegt zwischen den Achsen, der Ursprung des Spiels im Schwerpunkt
  const off = spec.wheelbase * spec.wf - ACHSE; body.position.z = off;
  // Firmenrot: etwas dunkler als die Hausfarbe, damit es nach der Belichtung des Spiels so aussieht wie auf dem Foto
  const lack = spec.look.color === '#d2051e' ? (globalThis.__LACK || '#ad041a') : spec.look.color, D = THREE.DoubleSide, paint = gebacken(new THREE.MeshPhysicalMaterial({ color: lack, roughness: 0.42, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.1, side: D }), 'lack');
  const stoff = gebacken(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: D }), 'stoff');
  const head = gebacken(new THREE.MeshStandardMaterial({ color: 0xdfe5ea, roughness: 0.25, emissive: 0xfff6e6, emissiveIntensity: 0.8, side: D }), 'led');
  const rueck = gebacken(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, emissive: 0xffffff, side: D }), 'rueck', { leucht: true });
  const brems = gebacken(new THREE.MeshPhysicalMaterial({ color: 0x7a060c, roughness: 0.12, metalness: 0, clearcoat: 1, emissive: 0xff1a10, emissiveIntensity: 0, side: D }), 'brems');
  const glas = scheibe(0x050807, 0.24, 'g', { side: D }), klar = scheibe(0x020202, 0.03, 'k', { envMapIntensity: 0.6 }), rot = scheibe(0x300206, 0.26, 'r', { envMapIntensity: 0.55 });
  const disp = gebacken(new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.12, metalness: 0, emissive: 0xffffff, emissiveMap: dispTexture(), emissiveIntensity: hatDOM ? 0.5 : 0 }), 'disp');
  const nk = plateTexture('HI LT 12345'), kz = new THREE.MeshStandardMaterial({ color: nk ? 0xffffff : 0xe8e8e4, map: nk, roughness: 0.4, metalness: 0 });
  const add = (n, m, schatten, ord) => { for (const g of G[n] || []) { const o = new THREE.Mesh(g, m); o.castShadow = schatten; o.receiveShadow = true; if (ord) o.renderOrder = ord; body.add(o); } };
  add('lack', paint, true); add('stoff', stoff, true); add('led', head, false); add('rueck', rueck, false); add('brems', brems, false); add('disp', disp, false); add('klar', klar, false, 2); add('rotglas', rot, false, 2); add('glas', glas, false, 1);
  for (const [k, h] of [['plateF', false], ['plateR', true]]) { const o = new THREE.Mesh(schild(SCHILD[k], h), kz); o.receiveShadow = true; body.add(o); }
  // Rückleuchten: ein Regler für Schlusslicht und Bremslicht; die dritte Bremsleuchte geht nur beim Bremsen an
  let hell = 0.4; Object.defineProperty(rueck, 'emissiveIntensity', { get: () => hell > 0.5 ? hell : 0.42, set: (v) => { hell = v; brems.emissiveIntensity = v > 4 ? v * 0.8 : 0.01; }, configurable: true });
  // ---------- Räder: 16-Zoll-Felge mit fünf Doppelspeichen, 215/60 R16; der Sattel dreht nicht mit
  const unsch = new THREE.MeshStandardMaterial({ color: 0xa9adb2, map: blurTexture(), transparent: true, opacity: 0, depthWrite: false, roughness: 0.35, metalness: 0.7 }); unsch.visible = false; const blur = new THREE.CircleGeometry(0.206, 48).translate(0, 0, -0.006);
  for (const i of [0, 1]) for (const s of [1, -1]) {
    const pivot = new THREE.Group(), spin = new THREE.Group(), fest = new THREE.Group(); pivot.position.set(s * SPUR[i] / 2, NABE, (i ? ACHSE : -ACHSE) + off);
    const put = (ziel, g, m, cast) => { const o = new THREE.Mesh(g, m); o.position.x = s * HORN; o.rotation.y = s * Math.PI / 2; o.castShadow = cast; o.receiveShadow = true; ziel.add(o); return o; };
    for (const n of ['rad_f', 'rad_r', i ? 'rad_b2' : 'rad_b']) put(spin, G[n][0], stoff, n !== 'rad_b' && n !== 'rad_b2');
    const sa = put(fest, G[i ? 'rad_s2' : 'rad_s'][0], stoff, false); sa.rotation.set(0, s * Math.PI / 2, 0); if ((s > 0) !== (i === 1)) sa.rotateZ(Math.PI);
    put(fest, blur, unsch, false); pivot.add(spin, fest); group.add(pivot); wheels.push({ pivot, spin, front: !i, side: s });
  }
  // ---------- Licht
  const zF = -2.285 + off, zR = 2.511 + off, spot = new THREE.SpotLight(0xfff4e0, 0, 120, 0.5, 0.45, 1.4); spot.position.set(0, 0.7, zF); spot.target.position.set(0, 0, zF - 30); group.add(spot, spot.target);
  const tex = glowTexture(), p_ = new THREE.Vector3(), c_ = new THREE.Vector3(), f_ = new THREE.Vector3(), hof = (x, y, z, w, h, farbe, dir) => {
    const ctl = { level: 0, L: [] }; if (!tex) return ctl;
    for (const s of [1, -1]) {
      const m = new THREE.SpriteMaterial({ color: farbe, map: tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: true }), sp = new THREE.Sprite(m); sp.scale.set(w, h, 1); sp.position.set(s * x, y, z + off); sp.renderOrder = 3; sp.visible = false;
      sp.onBeforeRender = (r, sc, cam) => { sp.getWorldPosition(p_); c_.setFromMatrixPosition(cam.matrixWorld).sub(p_).normalize(); f_.set(0, 0, dir).transformDirection(sp.matrixWorld); m.opacity = ctl.level * sm(0, 0.55, c_.dot(f_)); };
      group.add(sp); ctl.L.push(sp);
    }
    return ctl;
  };
  const gV = hof(0.68, 0.655, -2.22, 0.62, 0.34, 0xfff1d8, -1), gH = hof(0.62, 0.91, 2.42, 0.7, 0.34, 0xff2a14, 1), stell = (c, v) => { c.level = v; for (const s of c.L) s.visible = v > 0.01; };
  const syncGlow = (dark = 1) => { stell(gV, 0.85 * sm(1.2, 5, head.emissiveIntensity) * (0.12 + 0.88 * dark)); stell(gH, 0.9 * sm(0.3, 5.5, hell) * (0.3 + 0.7 * dark)); };
  const setWheelBlur = (f) => { unsch.opacity = f * 0.94; unsch.visible = f > 0.02; };
  const sh = contactShadowMesh(1.832, zF, zR, [0, 1].flatMap((i) => [1, -1].map((s) => [s * SPUR[i] / 2, (i ? ACHSE : -ACHSE) + off, 0.215]))); if (sh) group.add(sh);
  return { group, wheels, wing: null, headMat: head, tailMat: rueck, markMat: null, bodyMat: paint, lights: { spot }, len: spec.dims.L, zF, zR, mid: 0, trailers: [], setWheelBlur, syncGlow, cams: { hood: { pos: [0, 1.36, -0.5] } } };
}
