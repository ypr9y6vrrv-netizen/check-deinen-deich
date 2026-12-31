// Prozedurale 3D-Modelle: Auswahl nach Datenblatt (Hypercars: hypercar.js, Formel 1: formula.js, fahrbare Lkw: rig.js; Verkehr: street.js)
import * as THREE from 'three';
import { buildHypercar } from './hypercar.js';
import { buildFormula } from './formula.js';
import { buildTruck } from './rig.js';
import { buildStorm } from './storm.js';
import { buildPassat } from './passat.js';

export function box(w, h, d, x, y, z, color, rx = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  g.translate(x, y, z);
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

export function buildCar(spec) {
  if (spec.truck) return buildTruck(spec);
  if (spec.warp) return buildPassat(spec);
  if (spec.storm) return buildStorm(spec);
  if (spec.formula) return buildFormula(spec);
  return buildHypercar(spec);
}
