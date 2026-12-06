// Himmel, Sonne (echter Sonnenstand), Mond, Sterne, Nebel, Licht und Umgebungs-Reflexionen
import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { sunPosition, moonPosition } from '../shared/geo.js';

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Environment {
  constructor(renderer, scene) {
    this.renderer = renderer;
    this.scene = scene;
    this.sky = new Sky();
    this.sky.scale.setScalar(13000);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    scene.add(this.sky);
    const u = this.sky.material.uniforms;
    u.turbidity.value = 3; u.rayleigh.value = 1.6; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.82;
    if (u.cloudCoverage) { u.cloudCoverage.value = 0.35; u.cloudDensity.value = 0.45; u.cloudElevation.value = 0.55; }
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -90; sc.right = 90; sc.top = 90; sc.bottom = -90; sc.near = 1; sc.far = 900;
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.6;
    scene.add(this.sun); scene.add(this.sun.target);
    this.moon = new THREE.DirectionalLight(0x9db4ff, 0);
    scene.add(this.moon); scene.add(this.moon.target);
    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x5a5040, 0.8);
    scene.add(this.hemi);
    scene.fog = new THREE.Fog(0xb8c8d8, 800, 3000);
    // Sterne
    const n = 2500, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const z = rnd() * 2 - 1, th = rnd() * Math.PI * 2, r = Math.sqrt(1 - z * z);
      pos[i * 3] = r * Math.cos(th) * 6000; pos[i * 3 + 1] = Math.abs(z) * 6000 - 300; pos[i * 3 + 2] = r * Math.sin(th) * 6000;
      const b = 0.4 + rnd() * 0.6, tint = rnd();
      col[i * 3] = b * (tint > 0.8 ? 0.8 : 1); col[i * 3 + 1] = b * 0.95; col[i * 3 + 2] = b * (tint < 0.2 ? 0.8 : 1);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    this.stars.frustumCulled = false; this.stars.renderOrder = -9;
    scene.add(this.stars);
    // Mondscheibe
    this.moonDisc = new THREE.Mesh(new THREE.CircleGeometry(48, 32), new THREE.MeshBasicMaterial({ color: 0xf2f0e6, fog: false, transparent: true, opacity: 0 }));
    this.moonDisc.renderOrder = -9; this.moonDisc.material.depthWrite = false;
    scene.add(this.moonDisc);
    // Umgebungsreflexionen
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envScene = new THREE.Scene();
    this.envSky = new Sky(); this.envSky.scale.setScalar(1000);
    this.envSky.material.uniforms.showSunDisc.value = 0;
    this.envScene.add(this.envSky);
    this.envRT = null;
    this.lastEnvSun = new THREE.Vector3(0, -2, 0);
    this.nightF = 0;
    this.sunDir = new THREE.Vector3(0, 1, 0);
    this.viewDist = 3000;
    this.weather = 'leicht';
    this.time = 0;
  }

  setWeather(w) {
    this.weather = w;
    const u = this.sky.material.uniforms;
    if (!u.cloudCoverage) return;
    const map = { klar: [0.0, 0.3, 2.5], leicht: [0.35, 0.45, 3], bewoelkt: [0.72, 0.65, 6], dunst: [0.5, 0.5, 9] };
    const v = map[w] || map.leicht;
    u.cloudCoverage.value = v[0]; u.cloudDensity.value = v[1]; u.turbidity.value = v[2];
    this.lastEnvSun.set(0, -2, 0);
  }

  setViewDistance(d) { this.viewDist = d; }

  update(dt, dateMs, lat, lon, camPos, focus, tunnel = 0) {
    this.time += dt;
    this.sky.position.copy(camPos);
    const sp = sunPosition(dateMs, lat, lon);
    const alt = sp.altitude, az = sp.azimuth;
    const d = this.sunDir.set(-Math.sin(az) * Math.cos(alt), Math.sin(alt), Math.cos(az) * Math.cos(alt)).normalize();
    const u = this.sky.material.uniforms;
    u.sunPosition.value.copy(d);
    if (u.time) u.time.value = this.time;
    const altDeg = alt * 180 / Math.PI;
    const day = smooth(-4, 8, altDeg);
    const golden = smooth(18, 2, altDeg) * smooth(-5, 2, altDeg);
    this.nightF = smooth(3, -9, altDeg);
    const cloud = u.cloudCoverage ? u.cloudCoverage.value : 0.3;
    // Sonnenlicht
    const sunCol = new THREE.Color().setRGB(1, 0.96 - golden * 0.32, 0.9 - golden * 0.55);
    this.sun.color.copy(sunCol);
    this.sun.intensity = 3.2 * day * (1 - cloud * 0.55) * (1 - 0.92 * tunnel);
    this.sun.position.set(focus.x + d.x * 400, focus.y + Math.max(d.y, 0.05) * 400, focus.z + d.z * 400);
    this.sun.target.position.set(focus.x, focus.y, focus.z);
    this.sun.visible = day > 0.01;
    // Himmelslicht
    const hemiDay = new THREE.Color(0xbcd4f2), hemiNight = new THREE.Color(0x2a3d66);
    this.hemi.color.copy(hemiNight).lerp(hemiDay, day);
    this.hemi.groundColor.setRGB(0.32 * day + 0.03, 0.3 * day + 0.03, 0.26 * day + 0.04);
    this.hemi.intensity = (0.5 + 0.7 * day + cloud * 0.25 * day) * (1 - 0.7 * tunnel);
    // Mond
    const mp = moonPosition(dateMs, lat, lon);
    const md = new THREE.Vector3(-Math.sin(mp.azimuth) * Math.cos(mp.altitude), Math.sin(mp.altitude), Math.cos(mp.azimuth) * Math.cos(mp.altitude));
    const illum = 1 - Math.abs(mp.phase - 0.5) * 2; // 1 = Vollmond
    const moonUp = smooth(-2, 6, mp.altitude * 180 / Math.PI);
    this.moon.intensity = 0.35 * this.nightF * moonUp * (0.25 + 0.75 * illum);
    this.moon.position.set(focus.x + md.x * 400, focus.y + md.y * 400, focus.z + md.z * 400);
    this.moon.target.position.set(focus.x, focus.y, focus.z);
    this.moonDisc.position.set(camPos.x + md.x * 5500, camPos.y + md.y * 5500, camPos.z + md.z * 5500);
    this.moonDisc.lookAt(camPos);
    this.moonDisc.material.opacity = this.nightF * moonUp * (0.35 + 0.65 * illum);
    this.stars.position.copy(camPos);
    this.stars.material.opacity = this.nightF * (1 - cloud * 0.8);
    // Nebel/Horizontfarbe
    const fogDay = new THREE.Color(0xc2d2e2), fogSet = new THREE.Color(0xe0a878), fogNight = new THREE.Color(0x0b1220);
    const fc = fogNight.clone().lerp(fogDay, day).lerp(fogSet, golden * 0.55 * day + golden * 0.25);
    if (cloud > 0.6) fc.lerp(new THREE.Color(0x9aa3ab).multiplyScalar(0.3 + 0.7 * day), (cloud - 0.6) * 1.5);
    this.scene.fog.color.copy(fc);
    const vd = this.viewDist;
    this.scene.fog.near = vd * (this.weather === 'dunst' ? 0.15 : 0.35);
    this.scene.fog.far = vd * (this.weather === 'dunst' ? 0.75 : 1.0);
    this.renderer.toneMappingExposure = 0.55 + 0.25 * (1 - day) + (cloud > 0.6 ? 0.1 : 0);
    // Umgebungs-Map gelegentlich neu rendern
    if (this.lastEnvSun.distanceTo(d) > 0.02) {
      this.lastEnvSun.copy(d);
      const eu = this.envSky.material.uniforms;
      for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG', 'cloudCoverage', 'cloudDensity', 'cloudElevation', 'time']) if (eu[k] && u[k]) eu[k].value = u[k].value;
      eu.sunPosition.value.copy(d);
      const old = this.envRT;
      this.envRT = this.pmrem.fromScene(this.envScene, 0, 0.1, 5000);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = 0.15 + 0.45 * day;
      if (old) old.dispose();
    }
    return { altDeg, night: this.nightF, day };
  }

  followShadow(focus, enabled, size) {
    this.sun.castShadow = enabled;
    const sc = this.sun.shadow.camera;
    if (sc.right !== size) { sc.left = -size; sc.right = size; sc.top = size; sc.bottom = -size; sc.updateProjectionMatrix(); }
    void focus;
  }
}
