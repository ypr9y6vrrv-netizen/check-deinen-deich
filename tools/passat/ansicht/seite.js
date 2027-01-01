import * as THREE from 'three';
import { buildCar } from '../../../src/vehicles/models.js';
import { CARS } from '../../../src/vehicles/specs.js';
import { Environment } from '../../../src/env/environment.js';
const KAM = window.KAM, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); document.body.appendChild(r.domElement);
r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), env = new Environment(r, scene), cam = new THREE.PerspectiveCamera(40, 1, 0.1, 9000);
const boden = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5b5b5a, roughness: 0.95 })); boden.receiveShadow = true; scene.add(boden);
let M = null, car = null;
window.auto = (id, o = {}) => { globalThis.__LACK = o.lack; if (M) scene.remove(M.group); const s = CARS.find(c => c.id === id); M = buildCar({ ...s, look: { ...s.look, ...o } }); scene.add(M.group); car = s; return true; };
// v: {foto, box, k} oder {eye, look, fov, w, h}; licht: {wetter, stunde, drehung}
window.zeig = (v, L = {}) => {
  const w = v.foto ? Math.round((v.box[2] - v.box[0]) * v.k) : v.w, h = v.foto ? Math.round((v.box[3] - v.box[1]) * v.k) : v.h; r.setSize(w, h, false);
  const g = M.group; g.rotation.y = (L.drehung || 0) * Math.PI / 180; g.updateMatrixWorld(true); const off = car.wheelbase * car.wf - car.wheelbase / 2, lok = g.matrixWorld.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, car.id === 'hilti-passat' ? off : 0));
  if (v.foto) {
    const K = KAM[v.foto], R = K.R, m = new THREE.Matrix4().set(R[0][0], -R[1][0], -R[2][0], K.e[0], R[0][1], -R[1][1], -R[2][1], K.e[1], R[0][2], -R[1][2], -R[2][2], K.e[2], 0, 0, 0, 1);
    cam.matrixAutoUpdate = false; cam.matrix.copy(lok.clone().multiply(m)); cam.matrix.decompose(cam.position, cam.quaternion, cam.scale); cam.matrixAutoUpdate = true; cam.updateMatrixWorld(true);
    const n = cam.near, [x0, y0, x1, y1] = v.box; cam.projectionMatrix.makePerspective((x0 - K.cx) / K.f * n, (x1 - K.cx) / K.f * n, (K.cy - y0) / K.f * n, (K.cy - y1) / K.f * n, n, cam.far); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  } else { cam.position.fromArray(v.eye).applyMatrix4(lok); cam.up.set(0, 1, 0); cam.lookAt(new THREE.Vector3().fromArray(v.look).applyMatrix4(lok)); cam.fov = v.fov || 40; cam.aspect = w / h; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); }
  env.setWeather(L.wetter || 'leicht', true); const t = Date.UTC(2026, 5, 12, 0, 0, 0) + ((L.stunde ?? 15) - 2) * 3600e3, foc = new THREE.Vector3();
  for (let i = 0; i < 3; i++) env.update(0.05, t, 53.55, 10, cam.position, foc, 0, 0.05, { x: 0, z: 0 }, cam);
  env.followShadow && env.followShadow(foc, true, 14);
  const nacht = !!L.licht; if (M.headMat) M.headMat.emissiveIntensity = nacht ? 5 : 0.8; if (M.tailMat) M.tailMat.emissiveIntensity = L.bremse ? 7 : nacht ? 1.8 : 0.4; if (M.lights.spot) M.lights.spot.intensity = nacht ? 320 : 0; if (M.syncGlow) M.syncGlow(nacht ? 1 : 0); if (M.setWheelBlur) M.setWheelBlur(L.blur || 0);
  for (const q of M.wheels) q.spin.rotation.x = L.rad || 0;
  env.renderSky(cam); r.render(scene, cam); return r.domElement.toDataURL('image/png');
};
window.zahlen = () => { const i = r.info; return { tri: i.render.triangles, calls: i.render.calls, prog: (i.programs || []).length }; };
window.bereit = true;
