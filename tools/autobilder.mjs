// Rendert die Fahrzeugbilder fürs Menü (src/ui/autos/<id>.webp) aus den 3D-Modellen des Spiels, mit durchsichtigem Hintergrund.
// Aufruf: node tools/autobilder.mjs [id …]   (ohne Angabe: alle Fahrzeuge). Danach „npm run build“.
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const SEITE = `
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildCar } from './src/vehicles/models.js';
import { CARS } from './src/vehicles/specs.js';
const W = 1000, H = 440, F = 2;
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setSize(W * F, H * F, false); r.setClearColor(0, 0); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
const scene = new THREE.Scene(); scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.02).texture; scene.environmentIntensity = 0.75;
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(7, 9, -6); scene.add(sun);
// weicher Schatten am Boden
const sc = document.createElement('canvas'); sc.width = sc.height = 256; const sg = sc.getContext('2d'), gr = sg.createRadialGradient(128, 128, 10, 128, 128, 127);
gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(.62, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, 256, 256);
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })); shadow.renderOrder = -5; scene.add(shadow);
window.IDS = CARS.map(c => c.id);
window.bild = (id, yaw) => {
  const spec = CARS.find(c => c.id === id), M = buildCar(spec), g = M.group; scene.add(g); g.updateMatrixWorld(true);
  const b = new THREE.Box3(); g.traverse(o => { if (o.isMesh && o.visible && o.geometry.attributes.position && !/shadow|glow|beam/i.test(o.name)) b.expandByObject(o); });
  const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  shadow.scale.set(s.x * 1.18, 1, s.z * 1.1); shadow.position.set(c.x, b.min.y + 0.01, c.z);
  const dir = new THREE.Vector3(Math.sin(yaw), 0.2, Math.cos(yaw)).normalize(), cam = new THREE.PerspectiveCamera(18, W / H, 0.5, 400);
  // Abstand und Mitte so wählen, dass alle Ecken ins Bild passen
  let D = 12; const t = c.clone(); const ecken = []; g.traverse(o => { const P = o.isMesh && o.visible && !/shadow|glow|beam/i.test(o.name) && o.geometry.attributes.position; if (!P) return; const n = Math.max(1, Math.floor(P.count / 400)); for (let i = 0; i < P.count; i += n) ecken.push(new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld)); });
  for (let k = 0; k < 14; k++) {
    cam.position.copy(t).addScaledVector(dir, D); cam.lookAt(t); cam.updateMatrixWorld(true);
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const e of ecken) { const p = e.clone().project(cam); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    D *= Math.max((x1 - x0) / 1.92, (y1 - y0) / 1.84);
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, h = Math.tan(9 * Math.PI / 180) * D, e = cam.matrixWorld.elements;
    t.x += e[0] * mx * h * W / H + e[4] * my * h; t.y += e[1] * mx * h * W / H + e[5] * my * h; t.z += e[2] * mx * h * W / H + e[6] * my * h;
  }
  r.render(scene, cam); scene.remove(g);
  const o = document.createElement('canvas'); o.width = W; o.height = H; const q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(r.domElement, 0, 0, W, H);
  return o.toDataURL('image/webp', 0.84);
};
window.fertig = true;`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'autobilder-'));
await esbuild.build({ stdin: { contents: SEITE, resolveDir: '.', loader: 'js' }, bundle: true, format: 'iife', outfile: path.join(tmp, 's.js'), logLevel: 'error' });
fs.writeFileSync(path.join(tmp, 's.html'), '<!doctype html><meta charset="utf-8"><script src="s.js"></script>');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(); page.on('pageerror', e => console.error('Seite:', e.message));
await page.goto('file://' + path.join(tmp, 's.html')); await page.waitForFunction(() => window.fertig);
const ids = process.argv.slice(2).length ? process.argv.slice(2) : await page.evaluate(() => window.IDS);
fs.mkdirSync('src/ui/autos', { recursive: true });
for (const id of ids) {
  const url = await page.evaluate(i => window.bild(i, 2.2), id), buf = Buffer.from(url.split(',')[1], 'base64');
  fs.writeFileSync(`src/ui/autos/${id}.webp`, buf); console.log(id, (buf.length / 1024).toFixed(0) + ' KB');
}
await browser.close(); fs.rmSync(tmp, { recursive: true, force: true });
