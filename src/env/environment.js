// Himmel, Sonne (echter Sonnenstand), Mond, Wetter, Licht, Nebel und Umgebungs-Reflexionen
import * as THREE from 'three';
import { sunPosition, moonPosition } from '../shared/geo.js';
import { Atmosphere } from './atmosphere.js';
import { SkyRenderer } from './sky.js';
import { WeatherState } from './weather.js';
import { hdrGlow } from './glow.js';

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

// Helligkeitsmaßstab: Himmelsstrahldichte bei Sonnen-Bestrahlungsstärke SKY_E; Sonnenlicht SUN_I bei voller Durchlässigkeit
export const SKY_E = 20;
const SUN_I = 11;                // Sonne:Himmel auf dem Boden etwa 5:1 (in echt 6–8:1): klare Schatten statt flachem, blauem Licht
const MOON_E = SKY_E / 9000;     // mondbeschienener Himmel (künstlerisch heller als in echt, sonst nur Schwarz)
const DEG = Math.PI / 180;

// Boden der Umgebungs-Map: Scheibe aus Ringen unter der Kamera; Deckkraft nach Winkel unter dem Horizont
const GROUND_ALBEDO = new THREE.Color(0.135, 0.13, 0.12);
const GROUND_RINGS = [[90, 1], [25, 1], [10, 1], [5, 0.97], [2.5, 0.85], [1.2, 0.6], [0.5, 0.3], [0.12, 0]];
function makeGroundDisc() {
  const h = 10, seg = 48, pos = [], col = [], idx = [];
  for (const [deg, a] of GROUND_RINGS) {
    const r = deg >= 90 ? 0 : h / Math.tan(deg * Math.PI / 180);
    for (let i = 0; i < seg; i++) {
      const t = i / seg * Math.PI * 2;
      pos.push(Math.cos(t) * r, -h, Math.sin(t) * r);
      col.push(0, 0, 0, a);
    }
  }
  for (let k = 0; k + 1 < GROUND_RINGS.length; k++) for (let i = 0; i < seg; i++) {
    const a = k * seg + i, b = k * seg + (i + 1) % seg, c = a + seg, e = b + seg;
    idx.push(a, b, c, b, e, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, depthTest: false, fog: false, side: THREE.DoubleSide }));
  m.frustumCulled = false; m.renderOrder = 1;
  return m;
}
// Umriss der Umgebung (Baumreihen, Häuser) am Horizont der Umgebungs-Map: gibt Lack und Scheiben die dunkle, unruhige Horizontlinie,
// an der man echte Spiegelungen erkennt
const SKYLINE_ALBEDO = new THREE.Color(0.075, 0.085, 0.07);
function makeSkyline() {
  const N = 144, R = 40, pos = [], col = [], idx = [], rnd = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < N; i++) {
    const g = Math.floor(i / 6), house = rnd(g) > 0.62, e = house ? 3.2 + 5.5 * rnd(g + 50) : 1.6 + 2.2 * rnd(g + 90) + 1.3 * rnd(i + 200), t0 = i / N * Math.PI * 2, t1 = (i + 1) / N * Math.PI * 2, h = R * Math.tan(e * Math.PI / 180), o = pos.length / 3;
    for (const t of [t0, t1]) for (const y of [-0.6, h]) { pos.push(Math.cos(t) * R, y, Math.sin(t) * R); col.push(0, 0, 0, y > 0 ? 0.88 : 0.75); }
    idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, depthTest: false, fog: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 2; return m;
}
function setGroundColor(mesh, c) {
  const a = mesh.geometry.attributes.color;
  for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b);
  a.needsUpdate = true;
}

// Belichtungskurve wie ACESFilmicToneMapping in three.js (Eingabe und Ergebnis linear)
function filmic([r, g, b], exposure) {
  const k = exposure / 0.6; r *= k; g *= k; b *= k;
  const f = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
  const x = f(0.59719 * r + 0.35458 * g + 0.04823 * b), y = f(0.076 * r + 0.90834 * g + 0.01566 * b), z = f(0.0284 * r + 0.13383 * g + 0.83777 * b);
  return [1.60475 * x - 0.53108 * y - 0.07367 * z, -0.10208 * x + 1.10813 * y - 0.00605 * z, -0.00327 * x - 0.07276 * y + 1.07602 * z].map(v => clamp(v, 0, 1));
}

export class Environment {
  constructor(renderer, scene) {
    this.renderer = renderer;
    this.scene = scene;
    this.atmo = new Atmosphere(renderer);
    this.skyR = new SkyRenderer(renderer, this.atmo);
    this.wx = new WeatherState();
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
    this.fogObj = scene.fog = new THREE.Fog(0xb8c8d8, 800, 3000);
    // Umgebungsreflexionen: Himmelskuppel (vereinfachte Wolken) + Boden
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envScene = new THREE.Scene();
    this.envScene.add(this.skyR.domeMesh(100));
    // Boden in den Reflexionen: ohne ihn spiegelt die untere Hälfte den Himmel (Autos wirken blass und
    // schwebend, Radhäuser und Unterseiten zu hell). Zum Horizont hin wird er durchsichtig (Dunst).
    this.envGround = makeGroundDisc();
    this.envScene.add(this.envGround);
    this.envLine = makeSkyline(); this.envScene.add(this.envLine);
    this.envRT = null;
    this.lastEnvSun = new THREE.Vector3(0, -2, 0);
    this.envT = 0;
    this.envDirty = true;
    this.nightF = 0;
    this.sunDir = new THREE.Vector3(0, 1, 0);
    this.moonDir = new THREE.Vector3(0, -1, 0);
    this.viewDist = 3000;
    this.weather = 'leicht';
    this.time = 0;
    this.wind = new THREE.Vector2();
    this.flash = 0; this.flashQ = []; this.flashT = 8;
    // Blitzstrahl (gezackte Linie mit Ästen, leuchtet im HDR-Bild)
    this.bolt = new THREE.LineSegments(new THREE.BufferGeometry(), hdrGlow(new THREE.LineBasicMaterial({ color: new THREE.Color(6, 6.5, 8), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })));
    this.bolt.frustumCulled = false; this.bolt.visible = false; this.bolt.renderOrder = 3;
    scene.add(this.bolt);
    this._camPos = new THREE.Vector3();
    this.events = [];
    this.exposure = 0.6;
    this.frame = 0;
    // Farben, die die Nachbearbeitung braucht (Nebel, Sonne)
    this.fogInfo = { sunCol: new THREE.Color(1, 1, 1), ambient: new THREE.Color(0.5, 0.6, 0.7), haze: 1, vis: 40, fogH: 900, rain: 0, wet: 0, overcast: 0, sunVis: 1 };
    this._c = { z: [0, 0, 0], fog: [0, 0, 0], to: [0, 0, 0], side: [0, 0, 0], away: [0, 0, 0], mz: [0, 0, 0], mh: [0, 0, 0], T: [0, 0, 0], Tc: [0, 0, 0], Ti: [0, 0, 0] };
    this._camDir = new THREE.Vector3();
  }

  setWeather(w, immediate = false) {
    this.wx.set(w, immediate);
    this.weather = this.wx.choice;
    this.envDirty = true;
  }

  setQuality(q) { this.skyR.setQuality(q); }
  setViewDistance(d) { this.viewDist = d; }

  // Himmel für die Kamera rechnen und als Hintergrund setzen (vor dem Szenenbild aufrufen)
  renderSky(camera) {
    this.scene.background = this.skyR.render(camera);
  }

  update(dt, dateMs, lat, lon, camPos, focus, tunnel = 0, gdt = dt, origin = null, camera = null) {
    this.time += dt;
    this._camPos.copy(camPos);
    this.frame++;
    const W = this.wx.update(dt, gdt, this.sunDir.y > 0 ? 1 : 0);
    this.weather = this.wx.choice;
    const U = this.skyR.uniforms;
    // Sonne und Mond
    const sp = sunPosition(dateMs, lat, lon);
    const alt = sp.altitude, az = sp.azimuth;
    const d = this.sunDir.set(-Math.sin(az) * Math.cos(alt), Math.sin(alt), Math.cos(az) * Math.cos(alt)).normalize();
    const mp = moonPosition(dateMs, lat, lon);
    const md = this.moonDir.set(-Math.sin(mp.azimuth) * Math.cos(mp.altitude), Math.sin(mp.altitude), Math.cos(mp.azimuth) * Math.cos(mp.altitude)).normalize();
    const illum = 1 - Math.abs(mp.phase - 0.5) * 2; // 1 = Vollmond
    const moonUp = smooth(-1, 4, mp.altitude / DEG);
    const altDeg = alt / DEG;
    const day = smooth(-4, 8, altDeg);
    this.nightF = smooth(2, -8, altDeg);
    const camAlt = Math.max(0, camPos.y);
    // Atmosphäre (Dunst je Wetter) und Himmelsansicht
    this.atmo.mieScale.value = W.mie;
    const moonSky = moonUp * (0.25 + 0.75 * illum) * smooth(-2, -12, altDeg);
    this.atmo.update(camAlt, alt, mp.altitude, moonSky > 0.001);
    // Sonnenlicht am Boden (Farbe und Stärke aus der Durchlässigkeit)
    const c = this._c;
    const T = this.atmo.transmittance(camAlt / 1000, alt, c.T);
    const tmax = Math.max(T[0], T[1], T[2], 1e-6);
    const shade = (1 - 0.92 * W.overcast) * (1 - 0.35 * W.cover * (1 - W.overcast));
    this.sun.color.setRGB(T[0] / tmax, T[1] / tmax, T[2] / tmax);
    this.sun.intensity = SUN_I * lum(T) * shade * (1 - 0.92 * tunnel);
    this.sun.position.set(focus.x + d.x * 400, focus.y + Math.max(d.y, 0.05) * 400, focus.z + d.z * 400);
    this.sun.target.position.set(focus.x, focus.y, focus.z);
    this.sun.visible = this.sun.intensity > 0.002;
    // Himmelsfarben (CPU, alle paar Bilder): Zenit und Horizont zur Sonne, seitlich, abgewandt
    if (this.frame % 4 === 1 || this.envDirty) {
      const A = this.atmo, h = camAlt / 1000;
      A.radiance(h, alt, 85 * DEG, 0, c.z);
      A.radiance(h, alt, 2 * DEG, 0, c.to);
      A.radiance(h, alt, 2 * DEG, Math.PI / 2, c.side);
      A.radiance(h, alt, 2 * DEG, Math.PI, c.away);
      if (moonSky > 0.001) { A.radiance(h, mp.altitude, 85 * DEG, 0, c.mz); A.radiance(h, mp.altitude, 2 * DEG, Math.PI / 2, c.mh); }
      else { c.mz[0] = c.mz[1] = c.mz[2] = 0; c.mh[0] = c.mh[1] = c.mh[2] = 0; }
    }
    const mE = MOON_E * moonSky;
    // Dämmerung: das Auge passt sich an – der Himmel bleibt nach Sonnenuntergang länger tiefblau sichtbar
    const dip = Math.max(0, -altDeg);
    const boost = Math.exp(0.72 * Math.min(dip, 7) + 0.4 * Math.max(0, dip - 7));
    // unter einer geschlossenen Wolkendecke ist alles Himmelslicht deutlich schwächer (Gewitter: sehr düster)
    const ovDark = 1 - 0.55 * W.overcast - 0.3 * W.dark * W.overcast;
    const sE = SKY_E * boost * ovDark;
    // Nachthimmel: Luftleuchten und Stadtlicht (ohne das wäre er völlig schwarz)
    const nightSky = smooth(-3, -14, altDeg) * (1 - 0.5 * W.overcast);
    // bedeckt: Wolken über der Stadt leuchten orange-grau vom Stadtlicht
    const nOv = W.overcast;
    const nk = smooth(-3, -14, altDeg);
    const ns = [0.0026 * nightSky + 0.03 * nOv * nk, 0.0038 * nightSky + 0.021 * nOv * nk, 0.0088 * nightSky + 0.012 * nOv * nk];
    const zen = [0, 1, 2].map(i => c.z[i] * sE + c.mz[i] * mE + ns[i]);
    const hor = [0, 1, 2].map(i => (c.to[i] + 2 * c.side[i] + c.away[i]) / 4 * sE + c.mh[i] * mE + ns[i] * 1.6);
    // bedeckt: Himmel grau, gleichmäßig
    const ov = W.overcast;
    const grey = (v) => { const l = lum(v); return [l * 0.92, l * 0.96, l]; };
    const zG = grey(zen), hG = grey(hor);
    for (let i = 0; i < 3; i++) { zen[i] += (zG[i] * 1.6 - zen[i]) * ov * 0.85; hor[i] += (hG[i] * 0.9 - hor[i]) * ov * 0.85; }
    // Blitze (Gewitter)
    this._lightning(dt, W);
    // Himmels-Uniforms
    U.uSunDir.value.copy(d); U.uMoonDir.value.copy(md);
    U.uSunE.value = sE; U.uMoonE.value = mE;
    U.uNightSky.value.set(ns[0], ns[1], ns[2]);
    U.uSunDisc.value = 1800;
    U.uCamAltKm.value = camAlt / 1000;
    const ox = origin ? origin.x : 0, oz = origin ? origin.z : 0;
    U.uCamXZ.value.set((camPos.x + ox) / 1000, (camPos.z + oz) / 1000);
    const ws = (0.004 + 0.012 * W.wind) * gdt;   // Wolkendrift in km
    this.wind.x += ws * 0.8; this.wind.y += ws * 0.6;
    if (Math.abs(this.wind.x) > 3800) this.wind.x = 0;
    if (Math.abs(this.wind.y) > 3800) this.wind.y = 0;
    U.uWind.value.copy(this.wind);
    U.uTime.value = this.time;
    U.uCover.value = W.cover; U.uCloudDark.value = W.dark; U.uCirrus.value = W.cirrus; U.uOvercast.value = W.overcast;
    U.uHazeSky.value = clamp((W.mie - 1) / 3, 0, 1);
    const Tc = this.atmo.transmittance(2.5, alt, c.Tc), Ti = this.atmo.transmittance(9, alt, c.Ti);
    const cloudSun = SKY_E * 0.3 * (1 - 0.55 * W.dark) * Math.min(boost, 30);
    U.uSunCloud.value.set(Tc[0] * cloudSun, Tc[1] * cloudSun, Tc[2] * cloudSun);
    const ciSun = SKY_E * 0.22 * Math.min(boost, 30);
    U.uSunCirrus.value.set(Ti[0] * ciSun, Ti[1] * ciSun, Ti[2] * ciSun);
    // Umgebungslicht der Wolken: oben Himmel, unten Boden (+ Stadtlicht in der Nacht)
    const dk = 1 - 0.6 * W.dark;
    const city = this.nightF * (0.0035 + 0.012 * W.overcast);
    const gsun = SUN_I * lum(T) * Math.max(0, d.y) * shade * 0.06;
    U.uAmbTop.value.set(zen[0] * 2.4 * dk + this.flash * 0.6, zen[1] * 2.4 * dk + this.flash * 0.62, zen[2] * 2.4 * dk + this.flash * 0.8);
    U.uAmbBot.value.set((hor[0] * 0.9 + gsun * T[0] / tmax) * dk + city * 1.0 + this.flash * 0.3, (hor[1] * 0.9 + gsun * T[1] / tmax) * dk + city * 0.6 + this.flash * 0.32, (hor[2] * 0.9 + gsun * T[2] / tmax) * dk + city * 0.35 + this.flash * 0.4);
    U.uMoonCol.value.set(1.0, 0.97, 0.9).multiplyScalar(0.35 * smooth(-0.5, 3, mp.altitude / DEG));
    U.uStars.value = smooth(-5, -12, altDeg) * (1 - W.overcast) * 0.012;
    U.uFlash.value = this.flash;
    // Mondlicht
    this.moon.intensity = 0.35 * this.nightF * moonUp * (0.25 + 0.75 * illum) * (1 - 0.85 * W.overcast);
    this.moon.position.set(focus.x + md.x * 400, focus.y + md.y * 400, focus.z + md.z * 400);
    this.moon.target.position.set(focus.x, focus.y, focus.z);
    this.moon.visible = this.moon.intensity > 0.002;
    // Himmelslicht (ergänzt die Umgebungs-Map): oben Zenitfarbe, unten Boden
    const hemiK = 0.13 + 0.26 * W.overcast + 0.1 * this.nightF + 0.42 * day * (1 - 0.6 * W.overcast);   // das Himmelslicht steckt schon in der Umgebungs-Map; am Tag hellt zusätzlich Streulicht von Boden und Wänden die Schatten auf
    this.hemi.color.setRGB(zen[0] * 0.5 + hor[0] * 0.5, zen[1] * 0.5 + hor[1] * 0.5, zen[2] * 0.5 + hor[2] * 0.5).multiplyScalar(Math.PI * hemiK);
    this.hemi.color.r += this.flash * 0.8; this.hemi.color.g += this.flash * 0.85; this.hemi.color.b += this.flash;
    this.hemi.groundColor.setRGB(hor[0] * 0.35 + gsun * 0.5 + city * 6, hor[1] * 0.33 + gsun * 0.45 + city * 4, hor[2] * 0.3 + gsun * 0.35 + city * 2.5).multiplyScalar(Math.PI * hemiK * 0.6);
    this.hemi.intensity = 1 - 0.7 * tunnel;
    // Nebel (ohne Nachbearbeitung): Himmelsfarbe knapp über dem Horizont, genau in Blickrichtung der Kamera
    let phi = Math.PI / 2;
    if (camera) {
      camera.getWorldDirection(this._camDir);
      const la = Math.hypot(this._camDir.x, this._camDir.z), lb = Math.hypot(d.x, d.z);
      if (la > 1e-4 && lb > 1e-4) phi = Math.acos(clamp((this._camDir.x * d.x + this._camDir.z * d.z) / (la * lb), -1, 1));
    }
    this.atmo.radiance(camAlt / 1000, alt, 0.7 * DEG, phi, c.fog);
    const fc = [0, 1, 2].map(i => c.fog[i] * sE + c.mh[i] * mE);
    const fG = grey(fc), hz = clamp((W.mie - 1) / 3, 0, 1) * 0.6;   // ab hier wie skyAir() in sky.js, damit die Ferne genau in den Himmel ausläuft
    for (let i = 0; i < 3; i++) fc[i] += (fG[i] - fc[i]) * ov * 0.85;
    const fL = lum(fc) * 1.1; for (let i = 0; i < 3; i++) fc[i] += (fL * [1, 0.98, 0.95][i] - fc[i]) * hz + ns[i] * [5.2, 3.3, 2][i];
    const vd = this.viewDist, vis = W.vis * 1000;
    this.fogObj.far = Math.min(vd, vis * 1.3);
    this.fogObj.near = this.fogObj.far * (vis < vd ? 0.05 : 0.35);
    // Belichtung: an die Helligkeit von Himmel und Sonne angepasst (Auge gewöhnt sich), Tunnel heller
    const key = lum(zen) * 0.4 + lum(hor) * 0.6 + SUN_I * lum(T) * Math.max(0, d.y) * shade * 0.12;
    let expo = 0.415 / Math.pow(key + 0.004, 0.6);
    expo = clamp(expo, 0.24, 2.6) * (1 + 1.1 * tunnel);
    this.exposure += (expo - this.exposure) * Math.min(1, dt * 1.5);
    this.renderer.toneMappingExposure = this.exposure;
    // three.js mischt den Nebel erst nach der Belichtungskurve dazu: Farbe hier schon umrechnen, sonst wird die Ferne reinweiß
    this.fogObj.color.setRGB(...filmic(fc, this.exposure));
    // Der Himmel läuft am Horizont in dieselbe Farbe aus, sonst stünden ferne Häuser und Bäume hell oder dunkel davor
    this.skyR.composeMat.uniforms.uDunst.value.set(fc[0], fc[1], fc[2], this.scene.fog ? 1 : 0);
    // Werte für die Nachbearbeitung
    const fi = this.fogInfo;
    fi.sunCol.setRGB(T[0], T[1], T[2]).multiplyScalar(SKY_E * shade);
    // Nebellicht: gemittelter Himmel, bei Bedeckung/Nebel fast neutral grau
    {
      const a = [0, 1, 2].map(i => zen[i] * 0.35 + hor[i] * 0.65), al = lum(a), ds = 0.45 + 0.5 * W.overcast;
      fi.ambient.setRGB(a[0] + (al - a[0]) * ds, a[1] + (al - a[1]) * ds, a[2] + (al - a[2]) * ds).multiplyScalar(1.1);
    }
    fi.haze = W.mie; fi.vis = W.vis; fi.fogH = W.fogH; fi.rain = W.rain; fi.wet = this.wx.wet; fi.overcast = W.overcast; fi.sunVis = shade;
    fi.flash = this.flash;
    // Umgebungs-Map neu rendern, wenn sich die Sonne bewegt, das Wetter wechselt oder alle paar Sekunden (Wolken)
    this.envT -= dt;
    if (this.lastEnvSun.distanceTo(d) > 0.012 || this.envDirty || this.envT <= 0) {
      this.envDirty = false; this.envT = 8;
      this.lastEnvSun.copy(d);
      // Bodenhelligkeit wie bei einer Fläche mit ~13 % Albedo unter Sonne, Himmels- und Mondlicht
      const envI = 1;
      const irr = new THREE.Color().copy(this.sun.color).multiplyScalar(this.sun.intensity / Math.max(1e-3, 1 - 0.92 * tunnel) * Math.max(0, d.y))
        .add(new THREE.Color(zen[0] * 0.5 + hor[0] * 0.5, zen[1] * 0.5 + hor[1] * 0.5, zen[2] * 0.5 + hor[2] * 0.5).multiplyScalar(Math.PI))
        .add(new THREE.Color(0x9db4ff).multiplyScalar(this.moon.intensity * Math.max(0, md.y)));
      setGroundColor(this.envLine, irr.clone().multiply(SKYLINE_ALBEDO).multiplyScalar(1 / Math.PI));
      setGroundColor(this.envGround, irr.multiply(GROUND_ALBEDO).multiplyScalar(1 / Math.PI));
      const old = this.envRT;
      this.envRT = this.pmrem.fromScene(this.envScene, 0, 0.1, 5000);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = envI;
      if (old) old.dispose();
    }
    this.scene.environmentIntensity = 1 - 0.75 * tunnel;
    const darkWx = 0.4 * W.rain * day + 0.2 * W.overcast * day;
    return { altDeg, night: Math.max(this.nightF, darkWx), day, flash: this.flash };
  }

  // Blitze: zufällige Abstände, 1–3 kurze Lichtstöße, Donner (verzögert nach Entfernung) als Ereignis für den Ton
  _lightning(dt, W) {
    if (W.storm > 0.3) {
      this.flashT -= dt;
      if (this.flashT <= 0) {
        this.flashT = 4 + Math.random() * 14 / W.storm;
        const dist = 0.6 + Math.random() * 7;          // km
        const strength = clamp(1.4 - dist * 0.15, 0.25, 1.2);
        let t = 0;
        const n = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) { this.flashQ.push({ t, s: strength * (0.6 + 0.4 * Math.random()) }); t += 0.06 + Math.random() * 0.12; }
        this.events.push({ type: 'thunder', delay: dist / 0.343, strength: clamp(1.2 - dist * 0.12, 0.2, 1) });
        this._makeBolt(dist * 1000);
      }
    }
    let f = 0;
    for (const q of this.flashQ) { q.t -= dt; if (q.t <= 0 && q.t > -0.09) f = Math.max(f, q.s * (1 + q.t / 0.09)); }
    this.flashQ = this.flashQ.filter(q => q.t > -0.1);
    this.flash = f;
    this.bolt.visible = f > 0.03;
    this.bolt.material.opacity = Math.min(1, f * 1.5);
  }

  _makeBolt(dist) {
    const c = this._camPos, a = Math.random() * Math.PI * 2;
    const bx = c.x + Math.cos(a) * dist, bz = c.z + Math.sin(a) * dist;
    const top = c.y + 1400 + Math.random() * 600, bottom = c.y - 30;
    const pts = [];
    const branch = (x, y, z, yEnd, n, spread) => {
      let px = x, py = y, pz = z;
      for (let i = 0; i < n; i++) {
        const nx = px + (Math.random() - 0.5) * spread, ny = py - (y - yEnd) / n * (0.6 + Math.random() * 0.8), nz = pz + (Math.random() - 0.5) * spread;
        pts.push(px, py, pz, nx, ny, nz);
        if (n > 6 && Math.random() < 0.16) branch(nx, ny, nz, ny - (ny - yEnd) * 0.4, 5, spread * 0.8);
        px = nx; py = ny; pz = nz;
        if (py <= yEnd) break;
      }
    };
    branch(bx, top, bz, bottom, 22, 140);
    this.bolt.position.set(0, 0, 0);
    this.bolt.geometry.dispose();
    this.bolt.geometry = new THREE.BufferGeometry();
    this.bolt.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  }

  // Ursprung verschoben: Blitz mitnehmen
  shift(dx, dz) { this.bolt.position.x -= dx; this.bolt.position.z -= dz; }

  followShadow(focus, enabled, size) {
    this.sun.castShadow = enabled;
    const sc = this.sun.shadow.camera;
    if (sc.right !== size) { sc.left = -size; sc.right = size; sc.top = size; sc.bottom = -size; sc.updateProjectionMatrix(); }
    void focus;
  }
}
