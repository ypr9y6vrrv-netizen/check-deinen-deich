// Fahrbare Lkw: Zugmaschine, Auflieger und Dollys aus den Bauteilen von trucks.js, dazu einzeln drehende Räder und eigene
// Oberflächen für Lack, Plane, Glas, Metall und Leuchten. Die Anhänger haben eigene Gruppen; ihre Lage setzt main.js aus der Physik.
import * as THREE from 'three';
import { mergeTinted } from './body.js';
import { truckKit } from './trucks.js';
import { wheel } from './parts.js';
import { contactShadowMesh } from './textures.js';

const M = {};
function mats() {
  if (M.matt) return M; const S = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  M.matt = S({ roughness: 0.72, metalness: 0.05 }); M.metal = S({ roughness: 0.28, metalness: 0.9 }); M.tire = S({ roughness: 0.93, metalness: 0 });
  M.gloss = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.05, clearcoat: 0.5 });
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0x0b0f14, metalness: 0.1, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.4 });
  M.ind = new THREE.MeshStandardMaterial({ color: 0x8a3a04, emissive: 0xff6a08, emissiveIntensity: 0.12, roughness: 0.25 });
  return M;
}
const lamp = (color, i) => new THREE.MeshStandardMaterial({ color: 0x141414, emissive: new THREE.Color(color), emissiveIntensity: i, roughness: 0.3 });
const merged = (list) => { const g = mergeTinted(list); g.deleteAttribute('tint'); return g; };

// Bauteile nach Oberfläche zusammenfassen (Kennung wie in parts.js), Leuchten nach Funktion
function addKit(group, kit, paint, L) {
  const by = new Map(), put = (k, g) => { const a = by.get(k); if (a) a.push(g); else by.set(k, [g]); }, T = mats();
  for (const g of kit.parts) { const t = g.userData.tint || 0; put(t === 1 ? paint : t < 0 ? T.glass : t === 3 ? T.metal : t > 1 ? T.gloss : T.matt, g); }
  for (const { g, c, kind } of kit.lights) {
    if (kind === 6) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    put(kind === 0 ? L.head : kind === 6 ? L.mark : kind === 1 || kind === 5 ? L.tail : T.ind, g);
  }
  for (const [mat, list] of by) { const m = new THREE.Mesh(merged(list), mat), light = mat === L.head || mat === L.tail || mat === L.mark || mat === T.ind; m.castShadow = !light && mat !== T.glass; m.receiveShadow = !light; group.add(m); }
}

// Räder: Drehgruppe auf einem Lenkzapfen; sides [1], [−1] oder beide (ganze Achse)
function addAxle(group, list, r, z, w, sides, o = {}) {
  const tire = [], rim = [], one = sides.length === 1, x = (s) => s * (1.24 - w / 2);
  for (const s of sides) for (const g of wheel(r, w, one ? 0 : x(s), 0, 0, s, 0, { truck: true, fine: true, dual: o.dual })) (g.userData.tint === 3 ? rim : tire).push(g);
  const pivot = new THREE.Group(), spin = new THREE.Group(), T = mats(); pivot.position.set(one ? x(sides[0]) : 0, r, z);
  for (const [l, m] of [[tire, T.tire], [rim, T.metal]]) { const q = new THREE.Mesh(merged(l), m); q.castShadow = m === T.tire; q.receiveShadow = true; spin.add(q); }
  pivot.add(spin); group.add(pivot); list.push({ pivot, spin, front: !!o.front, side: sides[0] });
}
const shadow = (group, zF, zR, axles, w = 0.55) => { const m = contactShadowMesh(2.5, zF, zR, axles.flatMap(z => [[0.95, z, w], [-0.95, z, w]])); if (m) group.add(m); };

export function buildTruck(spec) {
  const us = spec.truck.cab === 'us', r = spec.tire.r, b = spec.wheelbase * spec.wf, a = spec.wheelbase - b, group = new THREE.Group(), wheels = [];
  const L = { head: lamp('#ffffff', 2.5), tail: lamp('#ff1010', 1.2), mark: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  const paint = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, vertexColors: true, metalness: 0.3, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, ...o });
  // Zugmaschine: Bezugspunkt der Bauteile ist die Antriebsachse, der des Fahrzeugs der Schwerpunkt
  const kit = truckKit(us ? 'us' : 'eu', us ? { zA: -spec.wheelbase, sleeper: 4.6, bull: true } : { ...spec.truck.haus, hoses: spec.truck.trailers.length > 0 }), rear = us ? [-0.66, 0.66] : [0], zF = us ? -spec.wheelbase - 1.42 : -5.18, zR = us ? 1.36 : 0.98, P = paint(spec.look.color), cab = new THREE.Group(); let feder = null;
  addKit(cab, us ? kit : kit.base, P, L); cab.position.z = b; group.add(cab);
  if (!us) { const PZ = -3.9, PY = 1.1; feder = new THREE.Group(); feder.position.set(0, PY, b + PZ); const h = new THREE.Group(); h.position.set(0, -PY, -PZ); addKit(h, kit.cab, P, L); feder.add(h); group.add(feder); }   // gefedertes Fahrerhaus: nickt und wankt um seinen Drehpunkt
  for (const s of [1, -1]) addAxle(group, wheels, r, -a, us ? 0.3 : 0.32, [s], { front: true });
  for (const z of rear) addAxle(group, wheels, r, b + z, 0.58, [1, -1], { dual: true });
  shadow(group, zF + b, zR + b, [-a, ...rear.map(z => z + b)]);
  const spot = new THREE.SpotLight(0xfff4e0, 0, 140, 0.48, 0.45, 1.4); spot.position.set(0, 1.0, zF + b + 0.2); spot.target.position.set(0, 0, zF + b - 30); group.add(spot, spot.target);
  // Anhänger: Achsmitte bei z = 0, Königszapfen bei −axleBack; der Dolly folgt seiner eigenen Deichsel
  const trailers = spec.truck.trailers.map((t, i, all) => {
    const holder = new THREE.Group(), body = new THREE.Group(), tw = [], plane = t.kind !== 'tipper', stoff = t.kind === 'curtain', zf = -t.axleBack - t.front, ax = [-1.31, 0, 1.31]; let dolly = null;
    addKit(body, truckKit(t.kind, { ...t, last: i === all.length - 1 }), stoff ? paint(t.color, { clearcoat: 0.12, roughness: 0.55, metalness: 0 }) : paint(t.color, { clearcoat: 0.4, roughness: 0.45 }), L);
    for (const z of ax) addAxle(body, tw, r, z, plane ? 0.385 : 0.58, [1, -1], { dual: !plane });
    shadow(body, zf, zf + t.len, ax); holder.add(body);
    if (t.dolly) { dolly = new THREE.Group(); addKit(dolly, truckKit('dolly', { len: t.dolly }), mats().matt, L); for (const z of [-0.66, 0.66]) addAxle(dolly, tw, r, z, 0.58, [1, -1], { dual: true }); shadow(dolly, -1.5, 1.5, [-0.66, 0.66]); holder.add(dolly); }
    return { group: holder, body, dolly, wheels: tw };
  });
  return { group, wheels, cab: feder, wing: null, headMat: L.head, tailMat: L.tail, markMat: L.mark, bodyMat: null, lights: { spot }, len: spec.dims.L, zF: zF + b - 0.1, zR: zR + b, mid: -(zF + zR) / 2 - b, trailers,
    cams: { hood: { pos: us ? [0, 2.5, b - spec.wheelbase + 1.95] : [0, 2.42, zF + b + 0.7] } } };
}
