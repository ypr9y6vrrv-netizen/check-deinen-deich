// Oberflächen der Weltgeometrie auf der Grafikkarte: ein Texturfeld mit Werkstoffen (Farbe und Relief, uv in Metern) und eines mit
// Fassaden und Erdgeschossen. Gemalt werden die Ebenen von den Workern (worker/paint), und zwar erst, wenn ein Haus sie braucht.
// Fassaden nehmen auf ihren Wandflächen den Werkstoff der Wand an (Ziegel, Putz, Naturstein …); hinter klarem Glas liegt ein gerechneter Raum.
import { SURF_PERIOD } from '../worker/roadlayout.js';
import * as THREE from 'three';
import { M, M_ALL, M_COUNT, M_SIZE, M_GAIN, M_LAYER, M_WALL, FACADE0, WAND } from '../shared/surf.js';

const REF = 0.42;            // mittlere Helligkeit der Werkstoffe (siehe paint/index.js)
const ALWAYS = [M.ASPHALT, M.PAVERS, M.SLABS, M.GRASS, M.SOIL, M.PLASTER];   // braucht der Boden- und Straßenshader ständig

export const SURF_NIGHT = { value: 0 };       // Fensterlicht: 0 Tag … 1 Nacht
export const SURF_LIT = { value: 0.4 };       // Anteil beleuchteter Fenster (abends viele, nachts wenige)

export class SurfaceSet {
  // level: 0 schwache Rechner · 1 und 2 normal · 3 Fassaden doppelt so fein; send(job): Malauftrag an einen Worker geben
  constructor(renderer, level, send) {
    this.r = renderer; this.gl = renderer.getContext(); this.send = send; this.level = this.F = this.S = -1; this.gen = 0; this.queue = []; this.ref = new Uint32Array(M_COUNT);
    this.U = { uSurf: { value: null }, uSurfN: { value: null }, uFas: { value: null }, uSurfTab: { value: new Int32Array(Math.ceil(M_ALL / 4) * 4) } };
    this.setLevel(level);
    renderer.domElement.addEventListener('webglcontextrestored', () => { this.F = -1; this.setLevel(this.level); });
  }
  setLevel(level) {
    const S = level ? 512 : 256, F = level > 2 ? 1024 : S; this.level = level; if (S === this.S && F === this.F) return;
    for (const k of ['uSurf', 'uSurfN', 'uFas']) { const t = this.U[k].value; if (t) { this.gl.deleteTexture(this.r.properties.get(t).__webglTexture); this.r.properties.remove(t); this.U[k].value = null; } }
    this.gen++; this.queue.length = 0; this.S = S; this.F = F; this.n = F > 512 ? 26 : M_COUNT - FACADE0;
    this.U.uSurf.value = this._array(this.S, FACADE0, true); this.U.uSurfN.value = level ? this._array(this.S, FACADE0, false) : null; this.U.uFas.value = this._array(this.F, this.n, true);
    this.mat = new Uint8Array(FACADE0); this.fas = new Map(); this.free = Array.from({ length: this.n }, (_, i) => i);   // mat: 0 fehlt, 1 bestellt, 2 da
    // Bis die Bodenbeläge da sind: neutrales Grau statt Schwarz
    const lv = (rgba) => { const L = []; for (let s = this.S; s >= 1; s >>= 1) { const a = new Uint8Array(s * s * 4); for (let i = 0; i < a.length; i++) a[i] = rgba[i & 3]; L.push(a); } return L; }, g = Math.round(Math.pow(REF, 1 / 2.2) * 255), A = lv([g, g, g, 255]), N = level ? lv([128, 128, 230, 255]) : null;
    for (const m of ALWAYS) { this._put(this.U.uSurf.value, m, A, this.S); if (N) this._put(this.U.uSurfN.value, m, N, this.S); }
    this._table(); this._want(ALWAYS); const L = []; for (let i = 0; i < M_COUNT; i++) if (this.ref[i]) L.push(i); this._want(L);
  }
  _array(S, n, srgb) {
    const gl = this.gl, st = this.r.state, t = new THREE.DataArrayTexture(null, S, S, n), tex = gl.createTexture(), levels = Math.log2(S) + 1, ext = this.r.extensions.get('EXT_texture_filter_anisotropic');
    st.activeTexture(gl.TEXTURE0); st.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, S, S, n);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    if (ext) gl.texParameterf(gl.TEXTURE_2D_ARRAY, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(this.level ? 8 : 4, this.r.capabilities.getMaxAnisotropy()));
    const p = this.r.properties.get(t); p.__webglTexture = tex; p.__webglInit = true; return t;
  }
  _put(t, layer, levels, S) {
    const gl = this.gl, st = this.r.state; st.activeTexture(gl.TEXTURE0); st.bindTexture(gl.TEXTURE_2D_ARRAY, this.r.properties.get(t).__webglTexture);
    for (const [k, v] of [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE], [gl.UNPACK_ALIGNMENT, 4], [gl.UNPACK_ROW_LENGTH, 0], [gl.UNPACK_SKIP_ROWS, 0], [gl.UNPACK_SKIP_PIXELS, 0]]) st.pixelStorei(k, v);
    for (let l = 0, s = S; l < levels.length; l++, s >>= 1) gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, l, 0, 0, layer, s, s, 1, gl.RGBA, gl.UNSIGNED_BYTE, levels[l]);
  }
  // Welche Ebenen eine Kachel benutzt (ids: Liste der Flächenarten); d = 1 Kachel eingebaut, −1 entladen
  use(ids, d) {
    if (!ids || !ids.length) return; const L = new Set(); for (const i of ids) { L.add(M_LAYER[i]); L.add(M_WALL[i]); }
    for (const l of L) this.ref[l] = Math.max(0, this.ref[l] + d); if (d > 0) this._want([...L]);
  }
  _want(L) {
    for (const l of L) {
      if (l < FACADE0) { if (this.mat[l]) continue; this.mat[l] = 1; }
      else {
        const f = this.fas.get(l); if (f) continue;
        if (!this.free.length) { let o = null; for (const [k, q] of this.fas) if (!this.ref[k] && q.ready && (!o || q.t < o[1].t)) o = [k, q]; if (!o) continue; this.fas.delete(o[0]); this.free.push(o[1].slot); this._table(); }   // unbenutzte Fassade weicht
        this.fas.set(l, { slot: this.free.pop(), ready: false, t: 0 });
      }
      this.send({ type: 'paint', id: l, S: l < FACADE0 ? this.S : this.F, relief: this.level > 0, gen: this.gen });
    }
  }
  take(m) { if (m.gen === this.gen) this.queue.push(m); }   // fertige Ebene vom Worker
  get open() { let n = 0; for (let i = 0; i < FACADE0; i++) if (this.mat[i] === 1) n++; for (const f of this.fas.values()) if (!f.ready) n++; return n; }
  // Fertige Ebenen hochladen: unterwegs eine je Bild, beim Laden alle
  update(all) {
    for (let k = all ? 99 : 1; k > 0 && this.queue.length; k--) {
      const m = this.queue.shift();
      if (m.id < FACADE0) { this._put(this.U.uSurf.value, m.id, m.a, this.S); if (m.n && this.level) this._put(this.U.uSurfN.value, m.id, m.n, this.S); this.mat[m.id] = 2; }
      else { const f = this.fas.get(m.id); if (!f) continue; this._put(this.U.uFas.value, f.slot, m.a, this.F); f.ready = true; }
      this._table();
    }
    this.tick = (this.tick || 0) + 1; for (const [k, f] of this.fas) if (this.ref[k]) f.t = this.tick;
  }
  // Tabelle für den Shader, je Flächenart: Ebene der Fassade + 1 | Werkstoff der Wand | Art | Bit 24 Werkstoff da
  _table() {
    const T = this.U.uSurfTab.value; for (let i = 0; i < M_ALL; i++) { const l = M_LAYER[i], w = M_WALL[i], f = l >= FACADE0 ? this.fas.get(l) : null; T[i] = (f && f.ready ? f.slot + 1 : 0) | w << 8 | l << 16 | (this.mat[w] === 2 ? 1 << 24 : 0); }
  }
}

const F1 = (L) => L.map(v => v.toFixed(3)).join(', ');
const TABLES = `const float SURF_M[${FACADE0}] = float[${FACADE0}](${F1(M_SIZE)});\nconst float SURF_G[${FACADE0}] = float[${FACADE0}](${F1(M_GAIN)});`;
// Vertexfarben sind sRGB-Werte: fürs Licht umrechnen (ohne das wirkten alle Dächer, Wände und Bordsteine ausgeblichen)
const SRGB_COLOR = '#include <color_vertex>\nvColor.rgb = pow(vColor.rgb, vec3(2.2));';

// Nur Farbraum der Vertexfarben (Markierungen, Gleise)
export function patchVertexSrgb(mat) {
  const prev = mat.onBeforeCompile, key = prev ? prev.toString() : '';
  mat.onBeforeCompile = (sh, r) => { if (prev) prev.call(mat, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', SRGB_COLOR); };
  mat.customProgramCacheKey = () => 'vsrgb|' + key;
  return mat;
}

// Geländer, Gitter und Feuertreppen: Stäbe je Bildpunkt gerechnet (Muster RAIL aus shared/surf.js im Alphawert der Farbe, uv in Metern,
// Handlauf bei v = 1). Weit weg bleibt die mittlere Dichte übrig, nichts flimmert
export function railMaterial() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide, transparent: true });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nflat varying int vPat;\nvarying vec2 vRuv;')
      .replace('#include <color_vertex>', 'vColor = vec4(pow(color.rgb, vec3(2.2)), 1.0);\nvPat = int(color.a * 255.0 + 0.5);\nvRuv = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
flat varying int vPat;
varying vec2 vRuv;
float rlCov(float d, float w, float f) { return clamp((min(w * 0.5, d + f * 0.5) - max(-w * 0.5, d - f * 0.5)) / f, 0.0, 1.0); }   // Balken der Breite w, Abstand d zur Mitte
float rlBar(float x, float d, float w, float f) { return mix(rlCov((fract(x / d) - 0.5) * d, w, f), w / d, smoothstep(d * 0.5, d, f)); }   // Reihe im Abstand d
float rlMask(int p, vec2 q, vec2 f) {
  float top = rlCov(q.y - 0.975, 0.05, f.y), low = rlCov(q.y - 0.1, 0.028, f.y), a;
  if (p == 1) a = max(max(rlBar(q.x, 0.115, 0.016, f.x), rlBar(q.x + 0.8, 1.6, 0.045, f.x)), max(top, low));
  else if (p == 2) {
    vec2 c = vec2((fract(q.x / 0.13) - 0.5) * 0.13, q.y); float g = max(f.x, f.y), r = abs(length(c - vec2(0.0, 0.8)) - 0.05), s = abs(length(c - vec2(0.0, 0.24)) - 0.05);
    a = max(max(rlBar(q.x + 0.065, 0.13, 0.014, f.x), mix(max(rlCov(r, 0.014, g), rlCov(s, 0.014, g)), 0.25 * step(0.6, abs(q.y - 0.5) * 2.0), smoothstep(0.05, 0.12, g))), max(max(top, low), rlCov(q.y - 0.68, 0.016, f.y)));
  }
  else if (p == 3) a = max(max(rlBar(q.x, 0.13, 0.042, f.x), rlBar(q.x + 1.0, 2.0, 0.09, f.x)), max(rlCov(q.y - 0.96, 0.08, f.y), rlCov(q.y - 0.12, 0.06, f.y)));
  else if (p == 4) { vec2 c = vec2((fract(q.x / 0.17) - 0.5) * 0.17, q.y - 0.56); float g = max(f.x, f.y), h = 0.05 - abs(c.x) * 1.5 - abs(c.y); a = max(rlBar(q.x, 0.17, 0.158, f.x) * (1.0 - mix(clamp(h / g + 0.5, 0.0, 1.0), 0.02, smoothstep(0.05, 0.12, g))), rlCov(q.y - 0.96, 0.08, f.y)); }
  else if (p == 5) a = max(rlBar(q.x, 0.045, 0.012, f.x), rlBar(q.y, 0.12, 0.014, f.y));
  else if (p == 6) a = max(max(rlCov(q.x - 0.03, 0.05, f.x), rlCov(q.x - 0.57, 0.05, f.x)), rlBar(q.y, 0.27, 0.05, f.y));
  else if (p == 7) a = rlBar(q.y, 0.13, 0.1, f.y);
  else if (p == 8) a = max(max(rlBar(q.x + q.y, 0.07, 0.006, f.x + f.y), rlBar(q.x - q.y, 0.07, 0.006, f.x + f.y)), top);
  else if (p == 9) { vec2 c = fract(q); float g = max(f.x, f.y); a = max(max(rlCov(min(c.x, 1.0 - c.x), 0.1, g), rlCov(min(c.y, 1.0 - c.y), 0.09, g)), max(rlCov((c.x - c.y) * 0.707, 0.055, g), rlCov((c.x + c.y - 1.0) * 0.707, 0.055, g))); }
  else if (p == 10) a = max(max(0.34, rlBar(q.x + 0.6, 1.2, 0.04, f.x)), max(top, low));
  else a = rlBar(q.x, 0.075, 0.016, f.x);
  return a;
}`).replace('#include <color_fragment>', `float rlA = rlMask(vPat, vRuv, max(fwidth(vRuv), vec2(1e-5))); if (rlA < 0.04) discard;
diffuseColor = vec4(diffuseColor.rgb * vColor.rgb, rlA);`);
  };
  mat.customProgramCacheKey = () => 'gelaender1';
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

// Bodenbelag aus dem Texturfeld (Farbe auf Mittel 1 gebracht) für Straßen- und Geländeshader
export const groundLayer = (id, p, size) => `texture(uSurf, vec3(${p} / ${size.toFixed(2)}, ${id}.0)).rgb * ${(1 / REF).toFixed(3)}`;

// Fahrbahn: in der Nähe feine Gesteinskörnung aus dem Texturfeld (der Fahrbahn-Atlas allein ist zu grob); erwartet uWet aus env/wet.js
export function patchRoadDetail(mat, set) {
  mat.defines = { ...mat.defines, SF_BUMP: '' };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSurf = set.U.uSurf; sh.uniforms.uSurfN = set.U.uSurfN;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRdP, vLane;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);\nvLane = vec2(normal.x * 127.0 / 24.0, normal.z);').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRdP = position.xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uSurf;
#ifdef SF_BUMP
uniform sampler2DArray uSurfN;
#endif
varying vec2 vRdP, vLane;
float rdH(vec2 p) { vec3 a = fract(vec3(p.xyx) * 0.1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
float rdS = 0.0;   // glatt gefahren
if (vLane.y > 0.004) {
  // Fahrstreifen: dunklere, glatte Rollspuren, Ölspur dazwischen, Längsnaht im Belag, erneuerte Abschnitte
  float f = fract(vLane.x), w = max(fwidth(vLane.x), 1e-4), k = vLane.y * (1.0 - smoothstep(0.2, 0.5, w)), t1 = (f - 0.27) / 0.1, t2 = (f - 0.73) / 0.1, o = (f - 0.5) / 0.075, tr = exp(-t1 * t1) + exp(-t2 * t2), m = vMapUv.y * ${SURF_PERIOD.toFixed(1)}, ln = floor(vLane.x);
  float h = rdH(vec2(ln, floor(m / 46.0 + ln * 0.37))), tone = h > 0.8 ? -0.17 : h < 0.13 ? 0.1 : 0.0, e = fract(m / 46.0 + ln * 0.37) * 46.0, n = abs(vLane.x - floor(vLane.x + 0.5) - 0.035) * 3.6;
  float naht = (1.0 - smoothstep(0.014, 0.014 + w * 3.6, n)) * (1.0 - smoothstep(0.008, 0.04, w)) + (tone != 0.0 ? (1.0 - smoothstep(0.02, 0.02 + fwidth(m), min(e, 46.0 - e))) * (1.0 - smoothstep(0.1, 0.5, fwidth(m))) : 0.0);
  float wo = 0.55 + 0.45 * sin(m * 0.131) * sin(m * 0.047 + 1.3);
  diffuseColor.rgb *= 1.0 + k * (tone - 0.13 * tr - 0.11 * exp(-o * o) * wo) ; diffuseColor.rgb *= 1.0 - 0.3 * min(1.0, naht) * step(0.5, vLane.y); rdS = k * tr;
}
#ifdef SF_BUMP
float rdK = 1.0 - smoothstep(22.0, 75.0, length(vViewPosition));
if (rdK > 0.0) {
  vec3 rd = ${groundLayer(M.ASPHALT, 'vRdP', 1.7)} * 0.62 + ${groundLayer(M.ASPHALT, '(vRdP.yx + 1.3)', 5.3)} * 0.38;
  diffuseColor.rgb *= mix(vec3(1.0), rd, rdK * 0.85);
}
{ float c1 = texture(uSurf, vec3(vRdP / 27.0 + 0.21, ${M.PLASTER}.0)).g, c2 = texture(uSurf, vec3(vRdP.yx / 9.3, ${M.CONCRETE}.0)).g; diffuseColor.rgb *= 1.0 + clamp((c1 + c2) * ${(0.5 / REF).toFixed(3)} - 1.0, -0.3, 0.3) * 0.7; }   // wolkig verwittert
#endif`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor -= rdS * 0.16;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifdef SF_BUMP
if (rdK > 0.0) { vec2 rn = (texture(uSurfN, vec3(vRdP / 1.7, ${M.ASPHALT}.0)).xy * 2.0 - 1.0) * rdK * (1.0 - uWet * 0.7); normal = normalize(normal + (viewMatrix * vec4(rn.x, 0.0, rn.y, 0.0)).xyz); }
#endif`);
  };
  mat.customProgramCacheKey = () => 'roaddet3';
  return mat;
}

// Markierungen: abgefahren und rissig, die Körnung des Asphalts scheint durch. Alphawert 250: Rinnstein, 251: Straßenablauf
export function patchMarks(mat, set) {
  const prev = mat.onBeforeCompile; mat.defines = { ...mat.defines, SF_BUMP: '' };
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(mat, sh, r); sh.uniforms.uSurf = set.U.uSurf;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vMkP;\nflat varying int vMk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMkP = position.xz; vMk = int(color.a * 255.0 + 0.5);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;\nuniform sampler2DArray uSurf;\nvarying vec2 vMkP;\nflat varying int vMk;')
      .replace('#include <color_fragment>', `#include <color_fragment>
#ifdef SF_BUMP
float mkK = 1.0 - smoothstep(25.0, 90.0, length(vViewPosition));
if (vMk == 250) diffuseColor.rgb *= mix(vec3(0.5), texture(uSurf, vec3(vMkP / 1.2, ${M.PAVERS}.0)).rgb * ${(1 / REF).toFixed(3)} * 0.55, mkK);
else if (vMk != 251) {
  float a = texture(uSurf, vec3(vMkP / 1.7, ${M.ASPHALT}.0)).g * ${(1 / REF).toFixed(3)}, b = texture(uSurf, vec3(vMkP / 6.1 + 0.4, ${M.CONCRETE}.0)).g * ${(1 / REF).toFixed(3)}, c = texture(uSurf, vec3(vMkP.yx / 31.0, ${M.PLASTER}.0)).g * ${(1 / REF).toFixed(3)};
  float ab = smoothstep(0.02, 0.3, (1.0 - a) * 0.9 + (1.0 - b) * 1.5 + (1.0 - c) * 2.5 - 0.1);
  diffuseColor.rgb = mix(diffuseColor.rgb * mix(1.0, 0.8 + 0.2 * a, mkK), vec3(0.11), ab * mix(0.14, 0.72, mkK));
}
#else
if (vMk == 250) diffuseColor.rgb *= 0.5;
#endif
if (vMk == 251) diffuseColor.rgb = mix(vec3(0.045), vec3(0.1, 0.1, 0.105), step(0.45, fract((vMkP.x + vMkP.y) * 11.0)));`);
  };
  mat.customProgramCacheKey = () => 'marken1';
  return mat;
}

const LADEN = [M.G_SHOP, M.G_MARKET, M.G_OFFICE, M.G_ROLL, M.G_ARCH].map(v => `vLay.z == ${v}`).join(' || ');
// kind 'struct': Texturlage aus der Kachelposition (kein uv nötig) · 'building': uv aus der Geometrie, Fenster mit Licht
// SF_BUMP: Relief und Verwitterung · SF_FINE: Tiefe der Fenster und Räume dahinter (siehe setSurfaceDetail)
// weit: für sehr große ebene Flächen (Flugfelder)
export function patchSurface(mat, set, kind, weit = false) {
  const bld = kind === 'building';
  mat.defines = { ...mat.defines, SF_BUMP: '' }; if (weit) mat.defines.SF_WEIT = '';
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uSurf: set.U.uSurf, uSurfN: set.U.uSurfN, uFas: set.U.uFas, uSurfTab: set.U.uSurfTab, uSurfNight: SURF_NIGHT, uSurfLit: SURF_LIT });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform highp ivec4 uSurfTab[${Math.ceil(M_ALL / 4)}];
flat varying ivec4 vLay;
varying vec3 vLp, vLn;
${bld ? 'centroid varying vec2 vSuv;' : ''}`)
      .replace('#include <color_vertex>', `vColor = vec4(pow(color.rgb, vec3(2.2)), 1.0);
int sfI = min(int(color.a * 255.0 + 0.5), ${M_ALL - 1}), sfE = uSurfTab[sfI >> 2][sfI & 3];
vLay = ivec4((sfE & 255) - 1, (sfE >> 8) & 255, (sfE >> 16) & 255, (sfE >> 24) & 1);
vLp = position; vLn = normal;
${bld ? 'vSuv = uv;' : ''}`);
    let f = sh.fragmentShader
      .replace('#include <common>', `#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uSurf;
#ifdef SF_BUMP
uniform sampler2DArray uSurfN;
#endif
${bld ? 'uniform sampler2DArray uFas;\ncentroid varying vec2 vSuv;' : ''}
uniform float uSurfNight, uSurfLit;
flat varying ivec4 vLay;   // Fassadenebene (−1: noch nicht gemalt), Werkstoff, Art, Werkstoff fertig
varying vec3 vLp, vLn;
${TABLES}
float sfHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }`)
      .replace('#include <color_fragment>', `int sfM = min(vLay.y, ${FACADE0 - 1});
float sfDist = length(vViewPosition), sfGlass = 0.0, sfTint = 1.0;
vec2 sfHd = length(vLn.xz) > 1e-3 ? normalize(vLn.xz) : vec2(1.0, 0.0), sfTw = vec2(-sfHd.y, sfHd.x);
${bld ? `bool sfF = vLay.z >= ${FACADE0};
vec2 sfP = sfF ? vec2(dot(vLp.xz, sfTw), vLp.y) : vSuv;   // Lage auf der Fläche in Metern` : 'vec2 sfP = abs(vLn.y) > 0.6 ? vLp.xz : vec2(dot(vLp.xz, sfTw), vLp.y);'}
vec2 sfPx = dFdx(sfP), sfPy = dFdy(sfP), sfUm = sfP / SURF_M[sfM], sfUx = sfPx / SURF_M[sfM], sfUy = sfPy / SURF_M[sfM];
vec4 sfW = vLay.w != 0 ? textureGrad(uSurf, vec3(sfUm, float(sfM)), sfUx, sfUy) : vec4(vec3(${REF}), 1.0);
#ifdef SF_WEIT
{ // Rollfelder und Bahnen: gedrehte zweite Lage in anderem Maßstab, in der Ferne ruhiger – sonst sieht man das Muster kilometerweit
  const mat2 sfR = mat2(0.809, 0.588, -0.588, 0.809); float sfB = sfM == ${M.ASPHALT} ? 1.0 : 0.0;
  vec3 sfZ = textureGrad(uSurf, vec3(sfR * sfUm / 3.1 + 0.29, float(sfM)), sfR * sfUx / 3.1, sfR * sfUy / 3.1).rgb;
  if (vLay.w != 0) sfW.rgb = mix(mix(sfW.rgb, sfZ, 0.5 * sfB), vec3(${REF}), (0.35 + 0.35 * sfB) * smoothstep(20.0, 160.0, sfDist));
}
#endif
#ifdef SF_BUMP
vec4 sfN = vLay.w != 0 ? textureGrad(uSurfN, vec3(sfUm, float(sfM)), sfUx, sfUy) : vec4(0.5, 0.5, 0.9, 1.0);
// Große Flächen: wolkig hellere und dunklere Stellen, damit sich das Muster nicht sichtbar wiederholt
float sfMac = texture(uSurf, vec3(sfP / 29.0 + 0.37, ${M.PLASTER}.0)).g * ${(1 / REF).toFixed(3)} - 1.0;
sfW.rgb *= 1.0 + clamp(sfMac * 1.3, -0.12, 0.1);
#endif
${bld ? `vec3 sfC = sfW.rgb * ${(1 / REF).toFixed(3)} * mix(vec3(SURF_G[sfM]), vColor.rgb * (sfF ? ${WAND} : SURF_G[sfM]), sfW.a), sfLight = vec3(0.0);
vec2 sfDx = dFdx(vSuv), sfDy = dFdy(vSuv);
if (sfF) {
  vec2 uv = vSuv; float sfV0 = 0.0, sfVh = 0.0;
  // Erdgeschosse liegen in vier Varianten übereinander: nie in die Nachbarvariante hineinfiltern (sonst helle Linien zwischen den Geschossen)
  if (vLay.z >= ${M.G_HOME} || vLay.z == ${M.F_HALL}) {
    sfVh = vLay.z == ${M.F_HALL} ? 1.0 : 0.25; sfV0 = floor(uv.y / sfVh) * sfVh; float h = min(sfVh * 0.4, 0.0008 + 0.6 * (abs(sfDx.y) + abs(sfDy.y)) + 0.25 * (abs(sfDx.x) + abs(sfDy.x)));
    uv.y = clamp(uv.y, sfV0 + h, sfV0 + sfVh - h);
  }
  vec4 T = vLay.x >= 0 ? textureGrad(uFas, vec3(uv, float(vLay.x)), sfDx, sfDy) : vec4(1.0, 1.0, 1.0, 0.86);
  bool shop = ${LADEN};
  float hs = sfHash(floor(uv * 4.0) + float(vLay.z) * 13.7), on = step(hs, mix(uSurfLit, 0.88, float(shop))), wm = sfHash(floor(uv * 4.0) * 1.7 + 3.1);
  vec3 lamp = (wm < 0.62 ? vec3(1.0, 0.72, 0.42) : wm < 0.88 ? vec3(1.0, 0.86, 0.66) : vec3(0.72, 0.84, 1.0)) * mix(0.55, 1.15, sfHash(floor(uv * 4.0) + 9.3)) * (shop ? 1.5 : 0.8);
  sfLight = 0.55 + T.rgb * 1.6;
#ifdef SF_FINE
  float nah = 1.0 - smoothstep(38.0, 62.0, sfDist);
  if (nah > 0.0 && T.a > 0.45 && T.a < 0.82) {   // Kante zwischen Rahmen und Wand gehört zur Wand, sonst steht dort ein heller Strich
    vec2 e = 1.3 / vec2(textureSize(uFas, 0).xy);
    float m = min(min(textureGrad(uFas, vec3(uv + vec2(e.x, 0.0), float(vLay.x)), sfDx, sfDy).a, textureGrad(uFas, vec3(uv - vec2(e.x, 0.0), float(vLay.x)), sfDx, sfDy).a), min(textureGrad(uFas, vec3(uv + vec2(0.0, e.y), float(vLay.x)), sfDx, sfDy).a, textureGrad(uFas, vec3(uv - vec2(0.0, e.y), float(vLay.x)), sfDx, sfDy).a));
    if (m < 0.34) T = mix(T, vec4(1.0, 1.0, 1.0, 0.86), nah);
  }
  if (nah > 0.0 && T.a < 0.37) {
    // Blickstrahl im Raum der Wand: x entlang der Wand, y nach oben, z ins Haus hinein (Meter)
    vec3 wd = normalize((vec4(-vViewPosition, 0.0) * viewMatrix).xyz), rd = vec3(dot(wd.xz, sfTw), wd.y, max(0.06, -dot(wd.xz, sfHd)));
    vec2 a = vec2(sfPx.x, sfPy.x), b = vec2(sfPx.y, sfPy.y), k = vec2(dot(vec2(sfDx.x, sfDy.x), a) / max(dot(a, a), 1e-12), dot(vec2(sfDx.y, sfDy.y), b) / max(dot(b, b), 1e-12));   // uv je Meter
    // Fenster liegen 13 cm tief in der Wand: seitlich sieht man die Laibung
    vec2 u1 = uv + clamp(rd.xy / rd.z * 0.13, -0.4, 0.4) * nah * k; if (sfVh > 0.0) u1.y = clamp(u1.y, sfV0 + 0.002, sfV0 + sfVh - 0.002);
    vec4 T1 = textureGrad(uFas, vec3(u1, float(vLay.x)), sfDx, sfDy); float rev = smoothstep(0.44, 0.52, T1.a);
    if (rev < 1.0) T = mix(T1, vec4(1.0, 1.0, 1.0, 0.86), rev);
    else T = vec4(1.0, 1.0, 1.0, 0.86);
    sfC *= mix(1.0, rd.y > 0.35 ? 0.42 : 0.66, rev);
    float auf = (1.0 - smoothstep(0.035, 0.075, T.a)) * nah;
    if (auf > 0.0) {
      // Raum hinter dem Glas: Rückwand mit Tür und Bild, Decke, Boden, Möbel in zwei Tiefen
      vec2 c0 = shop ? vec2(0.5, 0.25) : vec2(0.25), id = floor(u1 / c0) + float(vLay.z) * 0.71; vec3 box = vec3(c0 / max(abs(k), vec2(1e-4)), 0.0); float h1 = sfHash(id + 0.7), h2 = sfHash(id + 4.9), h3 = sfHash(id * 1.3 + 8.1);
      box.z = shop ? 8.0 : 3.2 + 2.4 * h1; vec3 p = vec3(fract(u1 / c0) * box.xy, 0.0), r = vec3(rd.x * sign(k.x), rd.yz); r.x = abs(r.x) < 1e-3 ? 1e-3 : r.x; r.y = abs(r.y) < 1e-3 ? 1e-3 : r.y;
      vec3 t3 = (step(vec3(0.0), r) * box - p) / r; float t = min(min(t3.x, t3.y), t3.z); vec3 q = p + r * t, wall = mix(mix(vec3(0.66, 0.6, 0.5), vec3(0.74, 0.74, 0.72), h2), h3 < 0.3 ? vec3(0.42, 0.5, 0.55) : vec3(0.7, 0.62, 0.55), 0.35), room;
      if (t3.z <= min(t3.x, t3.y)) {
        room = wall; vec2 w = q.xy / box.xy; float dx = 0.08 + 0.5 * h1; if (w.x > dx && w.x < dx + 0.24 && w.y < 0.7) room = mix(vec3(0.32, 0.22, 0.14), vec3(0.6), step(0.5, h3)); else if (abs(w.x - fract(dx + 0.45)) < 0.12 && abs(w.y - 0.56) < 0.1) room = vec3(h1, h2, h3) * 0.5 + 0.1;
      } else if (t3.y < t3.x) room = r.y > 0.0 ? vec3(0.78) : mix(vec3(0.34, 0.23, 0.14), vec3(0.36, 0.35, 0.34), step(0.55, h3)); else room = wall * 0.86;
      for (int i = 0; i < 2; i++) { float z = box.z * (0.3 + 0.36 * float(i)), tf = z / r.z; if (tf < t) { vec3 m = p + r * tf; float s = sfHash(id + 11.3 + float(i) * 3.7), hw = box.x * (0.14 + 0.2 * s), hh = 0.45 + 0.75 * fract(s * 7.3); if (abs(m.x - box.x * fract(s * 3.1)) < hw && m.y < hh) { room = mix(vec3(0.3, 0.2, 0.13), vec3(fract(s * 5.0), fract(s * 11.0), fract(s * 17.0)) * 0.45 + 0.1, step(0.4, s)) * (0.6 + 0.4 * m.y / hh); q = m; t = tf; } } }
      float ld = length(q - vec3(box.x * 0.5, box.y - 0.3, box.z * 0.5));
      T.rgb = mix(T.rgb, room * (0.035 + 0.15 * exp(-q.z * 0.75)), auf); sfLight = mix(sfLight, room * 3.4 / (1.0 + ld * ld * 0.42), auf);
    }
  }
#endif
  sfGlass = 1.0 - smoothstep(0.12, 0.22, T.a); sfTint = smoothstep(0.46, 0.56, T.a);
  sfLight *= lamp * on * sfGlass * uSurfNight;
#ifdef SF_BUMP
  // Spritzwasser und Schmutz am Fuß der Wand
  if (vLay.z >= ${M.G_HOME}) { float y = (vSuv.y - sfV0) * 12.0; sfC *= mix(vec3(1.0), vec3(0.66, 0.62, 0.55), (1.0 - smoothstep(0.0, 0.75, y + sfMac * 2.5)) * 0.7); }
#endif
  sfC = T.rgb * mix(vec3(1.0), sfC, sfTint);
}
diffuseColor.rgb *= sfC;` : `diffuseColor.rgb *= sfW.rgb * ${(1 / REF).toFixed(3)} * SURF_G[sfM] * mix(vec3(1.0), vColor.rgb, sfW.a);`}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
#ifdef SF_BUMP
roughnessFactor = mix(0.6, sfN.b, sfTint);
#else
if (sfM == ${M.METAL} || sfM == ${M.SEAM} || sfM == ${M.CORR}) roughnessFactor *= 0.62;
#endif
roughnessFactor = mix(roughnessFactor, 0.055, sfGlass);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifdef SF_BUMP
{
  float k = (1.0 - smoothstep(60.0, 150.0, sfDist)) * sfTint;
  if (k > 0.0) {
    vec3 n = vec3((sfN.xy * 2.0 - 1.0) * k * 1.15, 0.0); n.z = sqrt(max(0.05, 1.0 - dot(n.xy, n.xy)));
    vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), p1 = cross(q1, normal), p0 = cross(normal, q0), T = p1 * sfPx.x + p0 * sfPy.x, B = p1 * sfPx.y + p0 * sfPy.y;
    float d = max(dot(T, T), dot(B, B)), s = d == 0.0 ? 0.0 : inversesqrt(d) * faceDirection;
    normal = normalize(T * s * n.x + B * s * n.y + normal * n.z);
  }
${bld ? `  if (sfGlass > 0.5 && sfDist < 260.0) { vec2 c = floor(vSuv * vec2(8.0, 4.0)); normal = normalize(normal + (viewMatrix * vec4(sfTw.x * (sfHash(c) - 0.5), (sfHash(c + 7.7) - 0.5) * 0.7, sfTw.y * (sfHash(c) - 0.5), 0.0)).xyz * 0.03); }   // keine Scheibe steht genau in der Flucht: Spiegelbilder versetzt` : ''}
}
#endif`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
material.specularColor = mix(material.specularColor, vec3(0.1), sfGlass); material.specularColorBlended = mix(material.specularColorBlended, vec3(0.1), sfGlass);`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
#ifdef SF_BUMP
{ float ao = mix(1.0, sfN.a, sfTint * (1.0 - smoothstep(60.0, 150.0, sfDist))); reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao; reflectedLight.directSpecular *= mix(1.0, ao, 0.7); }
#endif`);
    if (bld) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (uSurfNight > 0.01) totalEmissiveRadiance += sfLight;');
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'surf3-' + kind;
  return mat;
}
// level: 0 ohne Relief · 1 Relief und Schmutz · ab 2 dazu Fenstertiefe und Räume hinter dem Glas
export function setSurfaceDetail(mat, level) {
  const want = { SF_BUMP: level > 0, SF_FINE: level > 1 }; let ch = false;
  for (const k in want) if ((k in mat.defines) !== want[k]) { ch = true; if (want[k]) mat.defines[k] = ''; else delete mat.defines[k]; }
  if (ch) mat.needsUpdate = true;
}
