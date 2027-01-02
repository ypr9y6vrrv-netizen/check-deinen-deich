// Weltfahrt – Hypercars auf der echten Erde (Hauptprogramm)
import { TUN } from './world/tunnelmat.js';
import { setView } from './vehicles/instances.js';
import * as THREE from 'three';
import { World } from './world/world.js';
import { Traffic, trafficFactor } from './traffic/traffic.js';
import { Parked } from './traffic/parked.js';
import { Signs } from './world/signs.js';
import { Peds } from './people/peds.js';
import { Anwohner } from './people/anwohner.js';
import { LiveWeather } from './env/live.js';
import { RouteLoader, drivePath } from './world/routeload.js';
import { Transit } from './transit/transit.js';
import { Vehicle } from './vehicles/physics.js';
import { buildCar } from './vehicles/models.js';
import { carById } from './vehicles/specs.js';
import { Environment } from './env/environment.js';
import { PostFX } from './env/post.js';
import { GLOW } from './env/glow.js';
import { Luft } from './air/air.js';
import { Schiffe } from './sea/schiffe.js';
import { RainFX } from './env/rain.js';
import { WET, WET_OFF, WET_NOISE } from './env/wet.js';
import { CarAudio } from './audio/audio.js';
import { Input } from './ui/input.js';
import { CameraRig, CAM_MODES } from './ui/camera.js';
import { HUD } from './ui/hud.js';
import { Menu } from './ui/menu.js';
import { PadNav } from './ui/pad.js';
import { QuickPanel } from './ui/quick.js';
import { Signals } from './world/signals.js';
import { Turbines } from './world/turbines.js';
import { OsmExtra } from './world/osmextra.js';
import { Navi } from './navi/navi.js';
import { SaveGame } from './save/savegame.js';
import { Battle } from './battle/battle.js';
import { Jobs } from './jobs/jobs.js';
import { RealMode } from './real/real.js';
import { PRESETS } from './ui/places.js';
import { applyDisplay } from './ui/display.js';
import { OFFLINE, inRegion } from './offline.js';
import { tzOffsetHours, isLeftHandTraffic, bandOf, RAD } from './shared/geo.js';
import { laneOffset } from './shared/roadclasses.js';

// nearTiles: Kacheln rund ums Auto mit vollem Detail (Straßen, Bäume, Laternen); weiter draußen (bis zur Sichtweite)
// nur grobes Gelände mit Bodentextur und große Gebäude (far*). Bäume bleiben auch in „Sparsam“ an: weniger je Kachel,
// 3D-Modelle nur ganz nah, sonst Billboards.
const QUALITY = {
  // „Minimal“ gehört zum Performance-Modus (sehr schwache Rechner): kleinste Kacheln und Texturen, wenige Bäume
  minimal: { terrainN: 28, texSize: 256, maxTrees: 1500, nearR: 30, grassR: 0, shadowMap: 512, shadowBox: 50, nearTiles: 1, farTerrainN: 16, farTexSize: 128, farMinArea: 600 },
  sparsam: { terrainN: 36, texSize: 512, maxTrees: 2600, nearR: 42, grassR: 0, shadowMap: 1024, shadowBox: 60, nearTiles: 1, farTerrainN: 20, farTexSize: 256, farMinArea: 320 },
  low: { terrainN: 48, texSize: 512, maxTrees: 5000, nearR: 60, grassR: 0, shadowMap: 1024, shadowBox: 70, nearTiles: 1, farTerrainN: 24, farTexSize: 256, farMinArea: 220 },
  medium: { terrainN: 80, texSize: 1024, maxTrees: 14000, nearR: 100, grassR: 38, shadowMap: 2048, shadowBox: 90, nearTiles: 2, farTerrainN: 28, farTexSize: 512, farMinArea: 140 },
  high: { terrainN: 112, texSize: 1024, maxTrees: 24000, nearR: 140, grassR: 52, shadowMap: 2048, shadowBox: 110, nearTiles: 2, farTerrainN: 40, farTexSize: 512, farMinArea: 90 },
  ultra: { terrainN: 128, texSize: 2048, maxTrees: 38000, nearR: 190, grassR: 70, shadowMap: 4096, shadowBox: 140, nearTiles: 3, farTerrainN: 56, farTexSize: 1024, farMinArea: 40 },
};
// Grobe Einschätzung der Hardware für den ersten Start (nur wenn noch keine Einstellungen gespeichert sind)
function guessSettings() {
  try {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl2') || cv.getContext('webgl');
    const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '');
    const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
    const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
    let quality = 'medium';
    // ohne Grafikkarte (Software-Renderer) oder mit nur zwei Kernen: gleich den Performance-Modus
    if (/swiftshader|llvmpipe|software|basic render/i.test(gpu) || cores <= 2) return { ...PERF_PRESET, perf: true };
    if (mobile) quality = 'sparsam';
    else if (/Intel|UHD|HD Graphics|Iris|Mali|Adreno|PowerVR|Radeon\(TM\) Graphics/i.test(gpu) && !/Arc/i.test(gpu) || cores <= 4 || mem <= 4) quality = 'low';
    else if (/RTX|Radeon RX (5|6|7|9)\d{3}|GTX 1[0-9]{3}|Apple M[0-9]|Arc/i.test(gpu) && cores >= 8) quality = 'high';
    const weak = quality === 'sparsam' || quality === 'low';
    return { quality, fx: !weak, shadows: quality !== 'sparsam', radius: quality === 'sparsam' ? 1 : 2 };
  } catch (e) { return {}; }
}
const DEFAULTS = {
  quality: 'medium', radius: 2, renderScale: 1, autoRes: true, fov: 62, shadows: true, fx: true, trees: true, hud: true, units: 'kmh',
  gearbox: 'auto', tc: true, esc: true, abs: true, rails: true, collide: true, volume: 0.7, osm: true, perf: false, transit: true, transitDensity: 1, parked: true, peds: true, flug: true, schiffe: true,
  night: false, eyeFilter: 0,   // Nachtmodus (dunkle Karte) und Augenschoner in Prozent
};
// Performance-Modus (für schwache PCs): ein Schalter stellt alles auf schnell; die vorherigen Werte kommen beim Ausschalten zurück.
// Dazu: Pixeldichte höchstens 1, keine Kantenglättung (ab dem nächsten Start), höchstens 40 Verkehrsfahrzeuge, Himmel in halber Auflösung.
const PERF_PRESET = { quality: 'minimal', radius: 1, renderScale: 0.75, shadows: false, fx: false, autoRes: true };
const PERF_KEYS = Object.keys(PERF_PRESET);
const STORE = 'weltfahrt.einstellungen.v1';
const PHYS_DT = 1 / 120;
const pad2 = (n) => String(n).padStart(2, '0');

const clampAbs = (x, m) => Math.max(-m, Math.min(m, x));
class App {
  constructor() {
    const params = this.params = new URLSearchParams(location.search);
    this.settings = this._loadSettings();
    // Renderer
    this.aa = !this.settings.perf;   // Kantenglättung lässt sich nur beim Start festlegen
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: this.aa, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.shadowMap.enabled = this.settings.shadows;
    r.shadowMap.type = THREE.PCFShadowMap;
    document.getElementById('view').appendChild(r.domElement);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(this.settings.fov, innerWidth / innerHeight, 0.5, 12000);
    this.scene.add(this.camera);
    // Welt
    const q = QUALITY[this.settings.quality];
    this.worldSettings = { radius: this.settings.radius, lite: !!this.settings.perf || this.settings.quality === 'minimal' || this.settings.quality === 'sparsam', quality: { terrainN: q.terrainN, texSize: q.texSize, trees: this.settings.trees, maxTrees: q.maxTrees, nearR: q.nearR, grassR: q.grassR, shadows: this.settings.shadows, nearTiles: q.nearTiles, farTerrainN: q.farTerrainN, farTexSize: q.farTexSize, farMinArea: q.farMinArea }, transit: this.settings.transit !== false };
    this.world = new World(r, this.scene, this.worldSettings);
    this.env = new Environment(r, this.scene);
    this.post = new PostFX(r, this.env);
    this.postOn = true;
    this.rain = new RainFX(this.scene);
    this.live = new LiveWeather(this);
    this.routeLoad = new RouteLoader(this);
    WET_NOISE.value = this.env.skyR.noise;
    this._camPrev = new THREE.Vector3(); this._camVel = new THREE.Vector3(); this._jetSun = new THREE.Color();
    this.traffic = new Traffic(this.scene, this.world);
    this.parked = new Parked(this.scene, this.world);
    this.peds = new Peds(this.scene, this.world);
    this.anwohner = new Anwohner(this.world, this.peds, this.parked, () => this.traffic);
    this.transit = new Transit(this.scene, this.world);
    this.luft = new Luft(this.scene, this.world);
    this.schiffe = new Schiffe(this.scene, this.world);
    this.signals = new Signals(this.scene, this.world);
    this.signs = new Signs(this.scene, this.world, r);
    this.turbines = new Turbines(this.world);
    this.osm = new OsmExtra(this.world, this.world.veg, this.turbines, params.get('overpass') || undefined);
    this.traffic.signals = this.signals; this.traffic.camera = this.camera;
    this.input = new Input();
    this.input.attachCanvas(r.domElement);
    this.rig = new CameraRig(this.camera);
    this.rig.baseFov = this.settings.fov;
    this.hud = new HUD(document.getElementById('hud'));
    this.navi = new Navi(this);
    this.audio = new CarAudio();
    this.tunnelLight = new THREE.PointLight(0xffe6c0, 0, 45, 1.4);
    this.scene.add(this.tunnelLight);
    this.weather = 'leicht';
    this.env.setWeather(this.weather, true);
    this.lightsMode = 'auto';
    this.tunnelF = 0;
    this.started = false;
    this.paused = true;
    this.pending = null;
    this.freeze = false;
    this.acc = 0;
    this.fps = 60; this.fpsAcc = 0; this.fpsN = 0;
    this.frame = 0;
    this.cache = { road: null, place: '', lat: 0, lon: 0 };
    // Zeit (Ortszeit am Fahrzeug)
    const now = new Date();
    this.time = { y: now.getFullYear(), mo: now.getMonth(), d: now.getDate(), hour: params.has('hour') ? +params.get('hour') : 10.5, scale: 1 };
    // Automatisch: echte Ortszeit, Wochentag und Datum am Standort des Autos. Gilt ab jedem Start, bis jemand die Zeit von Hand verstellt;
    // timeHeld: eine Mehrspieler-Runde gibt die Uhrzeit vor
    this.timeAuto = !params.has('hour'); this.timeHeld = false; this.timeT = 0;
    // Fahrzeug
    let saved = null;
    try { saved = localStorage.getItem('weltfahrt.auto'); } catch (e) { void e; }   // Speicher kann gesperrt sein (z. B. in eingebetteten Seiten)
    this.carId = carById(params.get('car') || saved || 'chiron-ss').id;   // unbekannte Kennung (z. B. entferntes Fahrzeug) → erstes Auto
    this.jobs = new Jobs(this);   // Frachtaufträge für die Lkw
    this._makeCar(carById(this.carId));
    this.lastPlace = this.defaultPlace();
    this.edgeT = 0;
    this.odo = 0;   // insgesamt gefahrene Meter (im Spielstand)
    this.save = new SaveGame(this);
    // Menü
    this.menu = new Menu(document.getElementById('menu'), this);
    // Controller: solange ein Menü offen ist, steuert das Gamepad die Auswahl (siehe ui/pad.js)
    this.input.menuOpen = () => this.menu.isOpen || this.menu.mapOpen();
    this.pad = new PadNav(this.input, () => this.menu.mapOpen() ? this.menu.mapModal : this.menu.isOpen ? this.menu.root : null);
    this.battle = new Battle(this);
    this.real = new RealMode(this);   // Tank, Geld, Verkehrsregeln, Blitzer, Polizei
    this.quick = new QuickPanel(this);
    this._bindInput();
    this.applySettings({}, true);
    addEventListener('resize', () => this._resize());
    this._resize();
    this.hud.setVisible(false);
    // Weltdaten initialisieren
    this.worldReady = this.world.init({ tiles: params.get('tiles') || undefined, tilejson: params.get('tilejson') || undefined, dem: params.get('dem') || undefined })
      .then(() => { this.worldOk = true; })
      .catch((e) => { this.worldError = e; console.error(e); });
    let resumed = false;
    if (params.has('lat') && params.has('lon')) {
      this.lastPlace = { name: 'Start', lat: +params.get('lat'), lon: +params.get('lon'), heading: params.has('heading') ? +params.get('heading') : undefined, road: params.get('road') || 'any' };
    } else if (params.has('preset')) {
      const list = OFFLINE ? OFFLINE.presets : PRESETS;
      this.lastPlace = list.find(p => p.id === params.get('preset')) || list[0];
    } else if (!params.has('neu')) {
      // Letzten automatisch gespeicherten Stand übernehmen (Fahrzeug, Zeit, Wetter, Startpunkt, Navi-Ziel)
      const st = this.save.loadAuto();
      if (st && !this.save.apply(st, { boot: true })) {
        resumed = true;
        if (params.has('car')) this.selectCar(params.get('car'), true);   // Adressparameter haben Vorrang
        if (params.has('hour')) this.time.hour = +params.get('hour');
      }
    }
    if (params.has('battle')) { this.menu.close(); this.battle.enter({ join: params.get('battle') }); }
    else if (params.has('autostart')) { this.menu.close(); this.paused = false; this.teleport(this.lastPlace); }
    else this.menu.open(resumed ? 'save' : 'car');
    this.last = performance.now();
    this.renderer.setAnimationLoop(() => this._loop());
    document.addEventListener('visibilitychange', () => this._background(document.hidden && !!this.battle.link));
    window.__app = this;
  }

  defaultPlace() { return OFFLINE ? OFFLINE.presets[0] : PRESETS[0]; }

  // ------------------------------------------------------------ Einstellungen
  _loadSettings() {
    let saved = null;
    try { const raw = localStorage.getItem(STORE); saved = raw ? JSON.parse(raw) : null; } catch (e) { void e; }
    // Erster Start: Qualität nach der Hardware wählen (schwache Rechner: Bäume bleiben an, nur sparsamer)
    return { ...DEFAULTS, ...(saved || guessSettings()) };
  }

  applySettings(part, initial = false) {
    const S0 = this.settings;
    if (!initial && 'perf' in part && !!part.perf !== !!S0.perf) {
      // Performance-Modus an: bisherige Werte merken; aus: zurückholen
      if (part.perf) { S0.perfPrev = Object.fromEntries(PERF_KEYS.map(k => [k, S0[k]])); part = { ...part, ...PERF_PRESET }; }
      else { part = { ...part, ...(S0.perfPrev || Object.fromEntries(PERF_KEYS.map(k => [k, DEFAULTS[k]]))) }; S0.perfPrev = null; }
      if (this.aa === !!part.perf) this.toast(part.perf ? 'Kantenglättung ist ab dem nächsten Start aus (Seite neu laden)' : 'Kantenglättung ist ab dem nächsten Start wieder an', 5000);
    } else if (!initial && S0.perf && !('perf' in part) && PERF_KEYS.some(k => k in part && part[k] !== PERF_PRESET[k])) {
      part = { ...part, perf: false }; S0.perfPrev = null;   // eigene Grafik-Einstellung beendet den Performance-Modus
    }
    const S = Object.assign(this.settings, part);
    const q = QUALITY[S.quality] || QUALITY.medium;
    const wq = this.worldSettings.quality;
    const rebuild = !initial && (wq.terrainN !== q.terrainN || wq.texSize !== q.texSize || wq.trees !== S.trees || wq.maxTrees !== q.maxTrees);
    Object.assign(wq, { terrainN: q.terrainN, texSize: q.texSize, trees: S.trees, maxTrees: q.maxTrees, nearR: q.nearR, grassR: q.grassR, shadows: S.shadows, nearTiles: q.nearTiles, farTerrainN: q.farTerrainN, farTexSize: q.farTexSize, farMinArea: q.farMinArea });
    this.worldSettings.radius = S.radius;
    // ÖPNV: Gleise/Haltestellen werden beim Kachelbau erzeugt; wer ihn später einschaltet, braucht neu gebaute Kacheln
    const wantT = S.transit !== false;
    const rebuildT = !initial && wantT && this.worldSettings.transit === false;
    if (this.worldSettings.transit === false) this.worldSettings.transit = wantT;
    this.transit.enabled = wantT; this.transit.density = S.transitDensity ?? 1;
    this.transit.maxTrains = S.perf ? 8 : 26; this.transit.lodDist = S.perf ? 160 : 260; this.transit.parkedMax = S.perf ? 30 : 110;
    this.luft.sparsam = !!S.perf || S.quality === 'minimal' || S.quality === 'sparsam'; if (this.luft.enabled !== (S.flug !== false)) this.luft.setEnabled(S.flug !== false);
    this.schiffe.sparsam = this.luft.sparsam; if (this.schiffe.enabled !== (S.schiffe !== false)) this.schiffe.setEnabled(S.schiffe !== false);
    this.renderer.shadowMap.enabled = S.shadows;
    this.env.sun.shadow.mapSize.set(q.shadowMap, q.shadowMap);
    if (this.env.sun.shadow.map) { this.env.sun.shadow.map.dispose(); this.env.sun.shadow.map = null; }
    this.env.followShadow(null, S.shadows, q.shadowBox);
    this.world.setShadows(S.shadows);
    this.world.setDetail(S.perf ? 0 : { minimal: 0, sparsam: 0, low: 1, medium: 2 }[S.quality] ?? 3);
    this.osm.setEnabled(S.osm !== false);
    this.rig.baseFov = S.fov;
    this.hud.units = S.units;
    this.hud.night = !!S.night; applyDisplay(S);
    this.audio.setVolume(S.volume);
    this._resize();
    if (!initial && this.started) this.hud.setVisible(S.hud);
    this.env.setViewDistance(this.world.tileW ? this.world.tileW * (S.radius + 0.2) : 4000);
    this.env.setQuality(S.quality);
    this.rain.setQuality(S.quality);
    this.traffic.cap = S.perf ? 40 : Infinity; this.traffic.lodNear = S.perf ? 12 : S.quality === 'sparsam' || S.quality === 'minimal' ? 18 : 34; this.traffic.lodFar = S.perf ? 75 : 170;
    const pk = this.parked, low = S.quality === 'sparsam' || S.quality === 'minimal'; pk.enabled = S.parked !== false; pk.capNear = S.perf ? 0 : low ? 5 : 12; pk.capFar = S.perf ? 14 : low ? 30 : 60; pk.far = S.perf ? 26 : low ? 40 : 56; pk.range = S.perf ? 130 : low ? 220 : 320; pk.cap = S.perf ? 120 : low ? 260 : 520; pk.dirty = true; const pd = this.peds; pd.enabled = S.peds !== false; pd.cap = S.perf ? 26 : low ? 60 : 130; pd.range = S.perf ? 85 : low ? 110 : 150; pd.near = S.perf ? 9 : low ? 16 : 28; this.signs.range = S.perf ? 100 : low ? 140 : 210; this.signs.dirty = true;
    // Kino-Effekte: Nachbearbeitung statt einfachem Nebel und Tonwertkurve des Renderers
    this.postOn = S.fx !== false;
    this.scene.fog = this.postOn ? null : this.env.fogObj;
    if ((rebuild || rebuildT) && this.started) this._reloadRegion(rebuildT ? 'ÖPNV wird geladen – lade Kacheln neu …' : 'Qualität geändert – lade Kacheln neu …');
    try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { void e; }
    if (this.menu) this.menu.refreshSettings();
  }

  _resize() {
    const pr = Math.min(devicePixelRatio || 1, this.settings.perf ? 1 : 2) * (this.settings.renderScale || 1) * (this.resScale || 1);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(innerWidth, innerHeight);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
  }

  // ------------------------------------------------------------ Eingabe
  _bindInput() {
    const I = this.input;
    // Im Battle-Modus öffnet Esc das Battle-Menü; einige Funktionen der freien Fahrt sind dort gesperrt
    const free = (fn) => (...a) => { if (this.battle.active) this.toast('Im Battle-Modus nicht verfügbar'); else fn(...a); };
    // Navi und Weltkarte: in der freien Fahrt und in der Open World (online) erlaubt, im Rennen und in der Lobby nicht
    const navOk = (fn) => (...a) => {
      if (this.battle.active && this.battle.ui.isOpen) return;
      if (this.naviLocked()) { this.toast('Im Rennen nicht verfügbar'); return; }
      fn(...a);
    };
    const toggleMenu = () => {
      if (this.menu.closeMapIfOpen()) { if (!this.menu.isOpen) this.resumeFromMap(); return; }
      if (this.menu.isOpen) this.closeMenu();
      else if (this.battle.active) this.battle.toggleOverlay();
      else this.openMenu();
    };
    I.on('menu', toggleMenu);
    // B: schließt Karte oder Menü (den Startbildschirm lässt B offen, dort wählt man mit A „Losfahren“)
    I.on('padBack', () => { if (this.menu.mapOpen() || (this.started && this.menu.isOpen)) toggleMenu(); });
    I.on('gamepad', (id) => this.toast('Controller erkannt: ' + id.replace(/\s*\(.*$/, '') + ' – Stick/Pfeiltasten wählen, A bestätigt'));
    I.on('camera', () => { this.rig.next(); this.toast('Kamera: ' + this.rig.label(this.model)); });
    for (let i = 1; i <= 5; i++) I.on('cam' + i, () => { this.rig.set(i - 1); this.toast('Kamera: ' + this.rig.label(this.model)); });
    I.on('traffic', () => { this.setTraffic({ enabled: !this.traffic.enabled }); if (this.quick.open) this.quick.refresh(); });
    I.on('quick', () => this.quick.toggle());
    I.on('navi', navOk(() => { if (this.menu.isOpen) { if (this.menu.tab === 'navi') this.closeMenu(); else this.menu.show('navi'); } else this.openMenu('navi'); }));
    I.on('naviRepeat', () => this.navi.repeat());
    I.on('naviClear', () => this.clearNavi());
    this.hud.onNaviClear = () => this.clearNavi();
    I.on('ersToggle', () => this.toggleErs());
    I.on('warp', () => this.toggleWarp()); I.on('warp2000', () => this.toggleWarp(2000));
    I.on('secret600', () => this.toggleSecret(600));
    I.on('secret800', () => this.toggleSecret(800));
    I.on('secret1000', () => this.toggleSecret(1000));
    this.hud.onErsToggle = () => this.toggleErs();
    I.on('quicksave', () => {
      if (this.battle.active) { this.toast('Im Battle-Modus wird nicht gespeichert'); return; } const err = this.save.quick(); this.toast(err || 'Spielstand gespeichert (Schnellspeicherung)'); if (this.menu.isOpen && this.menu.tab === 'save') this.menu.show('save'); });
    I.on('map', navOk(() => { this.openWorldMap(); }));
    I.on('lights', () => { this.lightsMode = this.lightsMode === 'auto' ? 'on' : this.lightsMode === 'on' ? 'off' : 'auto'; this.toast('Licht: ' + { auto: 'Automatik', on: 'an', off: 'aus' }[this.lightsMode]); });
    I.on('reset', () => { if (!this.battle.hold && !this.real.hold && !this.jobs.hold) this.resetToRoad(); });
    const act = () => { if (!this.jobs.action()) this.real.action(); }; I.on('action', act); this.hud.job.onAction = () => this.jobs.action(); this.hud.real.onAction = () => this.real.action();
    I.on('fullscreen', () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); });
    I.on('gearbox', () => { this.applySettings({ gearbox: this.settings.gearbox === 'auto' ? 'manual' : 'auto' }); this.toast('Getriebe: ' + (this.settings.gearbox === 'auto' ? 'Automatik' : 'manuell (E/Q)')); });
    I.on('mute', () => { this.audio.setMuted(!this.audio.muted); this.toast(this.audio.muted ? 'Ton aus' : 'Ton an'); });
    I.on('esc', () => { this.applySettings({ esc: !this.settings.esc }); this.toast('ESP ' + (this.settings.esc ? 'an' : 'aus')); });
    I.on('abs', () => { this.applySettings({ abs: !this.settings.abs }); this.toast('ABS ' + (this.settings.abs ? 'an' : 'aus – Räder können blockieren')); });
    I.on('limit', () => {
      if (this.real.toggleFollow()) return;
      if (this.limitKmh) { this.limitKmh = 0; this.toast('Geschwindigkeitsbegrenzer aus'); return; }
      const v = Math.max(30, Math.round(this.car.u * 3.6 / 10) * 10);
      this.limitKmh = v; this.toast('Geschwindigkeitsbegrenzer: ' + v + ' km/h (V = aus)');
    });
    I.on('tc', () => { this.applySettings({ tc: !this.settings.tc }); this.toast('Traktionskontrolle ' + (this.settings.tc ? 'an' : 'aus')); });
    I.on('units', () => this.applySettings({ units: this.settings.units === 'kmh' ? 'mph' : 'kmh' }));
    I.on('hud', () => this.applySettings({ hud: !this.settings.hud }));
    I.on('timeFast', () => { const seq = [1, 60, 600, 0]; const i = seq.indexOf(this.time.scale); if (this.time.scale === 0) this.setTime({ now: true }); else this.setTime({ timeScale: seq[(i + 1) % seq.length] }); this.toast(this.time.scale === 0 ? 'Zeit angehalten' : this.time.scale === 1 ? 'Zeit: automatisch (echte Ortszeit)' : 'Zeitraffer ×' + this.time.scale); });
  }

  toast(msg, ms) { this.hud.toast(msg, ms); }

  // Automatische Leistungsanpassung: sinkt die Bildrate, wird die Auflösung stufenweise gesenkt (und bei Reserve wieder
  // erhöht). Reicht das nicht, schaltet das Spiel nacheinander Schatten und Kino-Effekte ab – Bäume bleiben an.
  _autoPerf(rawDt, now) {
    const A = this._ap || (this._ap = { acc: 0, n: 0, noRaise: 0, slowT: 0, step: 0, t0: now });
    if (!this.started || this.paused || this.pending || this.freeze || rawDt > 0.5 || document.hidden) { A.acc = 0; A.n = 0; A.t0 = now; return; }
    A.acc += rawDt; A.n++;
    if (A.acc < 1.2 || now - A.t0 < 4000) return;
    const ft = A.acc / A.n; A.acc = 0; A.n = 0;
    if (this.settings.autoRes === false) { if (this.resScale !== 1) { this.resScale = 1; this._resize(); } return; }
    const cur = this.resScale || 1;
    let next = cur;
    const floor = this.settings.perf ? 0.5 : 0.55;
    if (ft > 1 / 40) { next = Math.max(floor, cur - (ft > 1 / 26 ? 0.15 : 0.08)); A.noRaise = now + 10000; }
    else if (ft < 1 / 56 && cur < 1 && now > A.noRaise) next = Math.min(1, cur + 0.05);
    if (Math.abs(next - cur) > 0.001) { this.resScale = next; this._resize(); }
    // Dauerhaft zu langsam, obwohl die Auflösung schon am Minimum ist → Schatten, dann Kino-Effekte aus
    if (next <= floor + 0.01 && ft > 1 / 28) A.slowT += 1.2; else A.slowT = Math.max(0, A.slowT - 1.2);
    if (A.slowT >= 6) {
      A.slowT = 0;
      if (this.settings.shadows) { this.applySettings({ shadows: false }); this.toast('Leistungsmodus: Schatten aus (in den Einstellungen wieder einschaltbar)', 5000); }
      else if (this.settings.fx) { this.applySettings({ fx: false }); this.toast('Leistungsmodus: Kino-Effekte aus (in den Einstellungen wieder einschaltbar)', 5000); }
      else if (!this.settings.perf && !A.hinted) { A.hinted = true; this.toast('Tipp: Menü → Einstellungen → Performance-Modus macht das Spiel auf schwachen PCs deutlich flüssiger', 8000); }
    }
  }

  // Geheimmodus (Codes in input.js): RB22 bis 600 bzw. 800 km/h, Energie unbegrenzt – nicht gespeichert.
  // Derselbe Code nochmal schaltet aus, der andere wechselt die Stufe.
  // Hilti-Passat: 1-2-3-4 schaltet bis 2.000 km/h ein und aus, 1-2-3-4-5 den Warp bis 50.000 km/h.
  // Wer 12345 tippt, löst unterwegs auch 1234 aus – deshalb merkt sich 1234 den Stand davor
  toggleWarp(level = this.car.spec.warp) {
    if (!this.car.spec.warp) return;
    if (this.real.live || (this.battle.active && this.battle.race.phase !== 'free')) { this.toast('Hier nicht verfügbar'); return; }
    const full = this.car.spec.warp;
    if (level !== full && this.warp === full) return;   // 1-2-3-4 ist der Anfang von 12345: Im Vollwarp bleibt es dabei
    this.warp = this.warp === level ? 0 : level; this.rig.set(0); if (!this.warp) this.car.u = Math.min(this.car.u, 60);   // die Zifferntasten haben nebenbei die Kamera umgestellt
    this.toast(this.warp ? `🔴 Hilti-${level === full ? 'Warp' : 'Turbo'} an: bis ${level.toLocaleString('de-DE')} km/h · Gas beschleunigt, Bremse verzögert · ${level === full ? '1-2-3-4-5' : '1-2-3-4'} schaltet ab` : 'Hilti-Warp aus', 5000);
  }

  toggleSecret(level = 600) {
    if (this.real.live) { this.toast('Im realistischen Modus nicht verfügbar'); return; }
    // Im Rennen gesperrt (fair bleibt), in der Open World (online) erlaubt
    if (this.battle.active && this.battle.race.phase !== 'free') { this.toast('Im Rennen nicht verfügbar'); return; }
    if (!this.car.spec.secret) { this.toast('🤫 Diesen Modus gibt es nur im Red Bull RB22'); return; }
    this.secret = this.secret === level ? 0 : level;
    // Der 800er-Code wird nicht angezeigt (wer zuschaut, soll ihn nicht ablesen können)
    const again = level === 600 ? 'nochmal 6-0-0' : 'denselben Code nochmal';
    this.toast(this.secret ? `🤫 Geheimmodus ${level}: bis ${level} km/h, Energie unbegrenzt · ${again} tippen zum Ausschalten` : 'Geheimmodus aus', 5000);
  }

  // Formel 1: ERS (MGU-K mit Energiespeicher) an/aus – Taste H oder Klick auf „ERS“ in der Anzeige
  toggleErs() {
    if (!this.car || !this.car.ers) return;
    const off = this.settings.ers !== false;
    this.applySettings({ ers: !off });
    this.toast(off ? 'ERS aus – nur der Verbrenner (≈ 544 PS), keine Rückgewinnung · H schaltet es wieder ein' : 'ERS an – MGU-K mit 350 kW');
  }

  // Im Battle-Rennen gehört das Navi-Ziel zum Rennen; in der Open World darf jeder sein eigenes Ziel setzen
  naviLocked() { return this.battle.active && !this.battle.roaming; }

  // Weltkarte öffnen (Taste M)
  openWorldMap() {
    if (!this.started) { this.menu.openMap(); return; }
    this.paused = true; this.input.enabled = false; this.audio.suspend(); this.menu.openMap();
  }

  // Navi-Ziel löschen (✕ in der Navi-Anzeige, Taste Entf, Navi-Menü, Weltkarte)
  clearNavi() {
    if (this.naviLocked()) { this.toast('Im Rennen nicht verfügbar'); return false; }
    if (!this.navi.clear()) { this.toast('Kein Navi-Ziel gesetzt'); return false; }
    if (!this.battle.active) this.save.forgetNavi();
    return true;
  }

  openMenu(tab) {
    this.save.autosave();
    this.paused = true; this.input.enabled = false; this.audio.suspend();
    this.hud.setVisible(false);
    this.menu.open(tab);
  }

  closeMenu() {
    this.audio.start();
    this.audio.resume();
    this.audio.setVolume(this.settings.volume);
    if (!this.started && !this.pending) this.teleport(this.lastPlace);
    this.menu.close();
    this.paused = false; this.input.enabled = true;
    this.hud.setVisible(this.settings.hud);
    this.last = performance.now();
  }

  resumeFromMap() { if (this.battle.hide.covered) return; this.paused = false; this.input.enabled = true; this.audio.resume(); this.last = performance.now(); }

  // ------------------------------------------------------------ Fahrzeug
  _makeCar(spec) {
    const old = this.car; if (this.jobs) spec = this.jobs.rig(spec);   // Auftrag: Auflieger und Gewicht der Fracht
    if (this.model) {
      this.scene.remove(this.model.group);
      for (const t of this.model.trailers) this.scene.remove(t.group);
      const dispose = (o) => o.traverse(x => { if (x.geometry) x.geometry.dispose(); });
      dispose(this.model.group); for (const t of this.model.trailers) dispose(t.group);
    }
    const car = new Vehicle(spec);
    if (old) {
      car.reset(old.x, old.z, old.y, old.theta);
      car.u = Math.min(old.u, spec.vmax / 3.6 * 0.9);
    }
    this.car = car;
    this.model = buildCar(spec);
    this.scene.add(this.model.group);
    for (const t of this.model.trailers) this.scene.add(t.group);
    this.model.group.visible = this.started;
    for (const t of this.model.trailers) t.group.visible = this.started;
    this.audio.setCar(spec);
    this.rig.snap();
  }

  selectCar(id, silent) {
    const spec = carById(id);
    this.carId = spec.id;
    try { localStorage.setItem('weltfahrt.auto', spec.id); } catch (e) { void e; }
    this._makeCar(spec);
    if (this.started && spec.truck) this.resetToRoad(true);
    if (!silent) this.toast(spec.formula ? `${spec.maker} ${spec.name} gewählt · Leertaste: Überholmodus · H: ERS an/aus · auf Geraden öffnen die Flügel von selbst` : `${spec.maker} ${spec.name} gewählt`, spec.formula ? 6000 : undefined);
  }

  // ------------------------------------------------------------ Ort / Teleport
  // Nie in eine ungebaute Kachel rasen: Fahrweg voraus melden (wird zuerst gebaut) und notfalls sanft Tempo herausnehmen.
  // Statt eines Ladebildschirms gibt es während der Fahrt nur einen kleinen Hinweis.
  _keepAhead(car, W, dt) {
    W.path = drivePath(car, this.navi, W.tileW / 3);
    let slow = false;
    if (car.u > 12 && !car.airborne) {
      const free = W.clearAhead(car.x, car.z), safe = Math.max(12, free / 6);   // 6 s Vorlauf
      if (car.u > safe) { car.u = Math.max(safe, car.u - 30 * dt); slow = true; }
    }
    this._slowT = slow || car.wait > 0.35 ? 1 : Math.max(0, (this._slowT || 0) - dt);
    let e = this._mapNote;
    if (!e && this._slowT) { e = this._mapNote = document.createElement('div'); e.className = 'hud-pill oben'; document.body.appendChild(e); }
    if (e) { e.style.display = this._slowT && !this.menu.isOpen ? '' : 'none'; const text = car.wait > 12 ? 'Karte voraus nicht erreichbar – umdrehen oder warten' : 'Karte lädt nach – Tempo wird angepasst'; if (e.textContent !== text) e.textContent = text; }
  }

  _marks() { const a = this.real.marks(), b = this.jobs.marks(); return a && b ? a.concat(b) : a || b; }

  position() {
    if (this.started && this.world.s) {
      return { lat: this.cache.lat, lon: this.cache.lon, place: this.cache.place };
    }
    const p = this.pending || this.lastPlace;
    return p ? { lat: p.lat, lon: p.lon, place: p.name } : null;
  }

  async teleport(place) {
    this.real.leave();
    this.lastPlace = place;
    this.pending = { ...place, t0: performance.now() };
    if (place.car && place.car !== this.carId) this.toast('Tipp: Für diese Strecke passt der ' + carById(place.car).name + ' (Menü → Fahrzeug).');
    if (this.menu && this.menu.isOpen) this.closeMenu();
    else if (this.started) { this.audio.start(); this.resumeFromMap(); }
    this.traffic.clear(); this.transit.clear(); this.anwohner.clear(); this.parked.clear(); this.peds.clear(); this.luft.clear(); this.schiffe.clear();
    this.hud.setLoading(true, 'Verbinde mit Kartenserver …', 0);
    await this.worldReady;
    if (this.worldError) { this.hud.setLoading(true, 'Fehler: ' + this.worldError.message + ' – Internetverbindung prüfen und Seite neu laden.', 0); return; }
    if (this.pending !== null && this.pending.lat === place.lat && this.pending.lon === place.lon) {
      let near = false; const band = this.battle.bandNear(place.lat, place.lon);   // online: Maßstab eines Freundes am Ziel
      if (this.world.s && this.started && Math.abs(Math.cos(place.lat * RAD) / this.world.s - 1) < 0.02 && (band === undefined || band === this.world.band)) {
        const t = this.world.fromLonLat(place.lon, place.lat);
        near = Math.hypot(t.x - this.car.x, t.z - this.car.z) < 3000;
      }
      if (!near) this.world.reset(place.lon, place.lat, band);
      this.env.setViewDistance(this.world.tileW * (this.settings.radius + 0.2));
      this.pending.t0 = performance.now();
      this.pending.ready = true;
    }
  }

  _reloadRegion(msg, band) {
    this.real.moved();
    const ll = this.world.toLonLat(this.car.x, this.car.z);
    const ox = this.car.x, oz = this.car.z;
    this.world.reset(ll.lon, ll.lat, band ?? this.battle.bandNear(ll.lat, ll.lon) ?? bandOf(ll.lat));
    const p = this.world.fromLonLat(ll.lon, ll.lat);
    const dx = p.x - ox, dz = p.z - oz;
    this.car.x += dx; this.car.z += dz;
    for (const t of this.car.trailers) { t.ax += dx; t.az += dz; t.hx += dx; t.hz += dz; }
    this.traffic.clear(); this.transit.clear(); this.anwohner.clear(); this.parked.clear(); this.peds.clear(); this.luft.clear(); this.schiffe.clear();
    this.env.setViewDistance(this.world.tileW * (this.settings.radius + 0.2));
    this.freeze = { t0: performance.now(), msg };
  }

  _roadFilters(pref) {
    const big = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary']);
    const f = [];
    if (pref === 'motorway') f.push((e) => e.cls === 'motorway' && !e.ramp && e.brunnel !== 'tunnel');
    if (pref === 'trunk') f.push((e) => (e.cls === 'trunk' || e.cls === 'primary' || e.cls === 'motorway') && !e.ramp && e.brunnel !== 'tunnel');
    if (pref === 'primary') f.push((e) => big.has(e.cls) && !e.ramp && e.brunnel !== 'tunnel');
    if (pref === 'raceway') f.push((e) => e.cls === 'raceway');
    f.push((e) => e.cls !== 'service' && e.cls !== 'track' && e.brunnel !== 'tunnel' && e.len > 15);
    f.push((e) => e.brunnel !== 'tunnel');
    return f;
  }

  // Fahrzeug auf die nächste passende Straße setzen
  // hin: [x, z] Einbahnstraßen nur, wenn sie in diese Richtung führen
  _placeOnRoad(x, z, pref, heading, maxDist = 700, hin = null) {
    let r = null;
    const fuehrt = (e) => !hin || !e.oneway || e.oneway * ((e.pts[e.n * 3 - 3] - e.pts[0]) * hin[0] + (e.pts[e.n * 3 - 1] - e.pts[2]) * hin[1]) > 0;
    for (const f of this._roadFilters(pref)) { r = this.world.nearestRoad(x, z, maxDist, (e) => f(e) && fuehrt(e)); if (r) break; }
    if (!r) return false;
    const e = r.e;
    const smp = {}; e.sample(r.along, smp);
    // Richtung wählen (Einbahn beachten, sonst gewünschte Himmelsrichtung)
    const compass = (tx, tz) => Math.atan2(tx, -tz);
    let dir;
    if (e.oneway === 1) dir = 1; else if (e.oneway === -1) dir = -1;
    else if (heading !== undefined && heading !== null) {
      const want = heading * RAD;
      const dA = Math.abs(Math.atan2(Math.sin(compass(smp.tx, smp.tz) - want), Math.cos(compass(smp.tx, smp.tz) - want)));
      dir = dA <= Math.PI / 2 ? 1 : -1;
    } else dir = 1;
    const tx = smp.tx * dir, tz = smp.tz * dir;
    const lht = e.tile && e.tile.lht;
    const lane = e.oneway && e.lanes >= 3 ? 1 : 0;
    const lat = laneOffset(e, Math.min(lane, e.lanes - 1)) * (lht ? -1 : 1);
    const px = smp.x + -tz * lat, pz = smp.z + tx * lat;
    const theta = Math.atan2(-tz, tx);
    this.car.reset(px, pz, smp.y, theta);
    this._syncModel(0);
    this.rig.snap(); this.real.moved(false);
    return true;
  }

  resetToRoad(silent) {
    if (!this.started) return;
    const c = this.car;
    const heading = (Math.atan2(Math.cos(c.theta), Math.sin(c.theta)) / RAD + 360) % 360; // Kompass aus Fahrtrichtung
    if (this._placeOnRoad(c.x, c.z, 'any', heading, 1500)) { if (!silent) this.toast('Zurück auf der Straße'); }
    else if (!silent) this.toast('Keine Straße in der Nähe gefunden');
  }

  _trySpawn() {
    const p = this.pending;
    if (!p.ready) return;
    const pos = this.world.fromLonLat(p.lon, p.lat);
    const prog = this.world.progress || { loaded: 0, total: 1 };
    const el = (performance.now() - p.t0) / 1000;
    this.hud.setLoading(true, `Lade echte Welt bei ${p.name || 'Zielort'} … ${prog.loaded}/${prog.total} Kacheln`, prog.total ? prog.loaded / prog.total : 0);
    const surf = this.world.surf; surf.update(true);
    let ready = this.world.isReadyAround(pos.x, pos.z, 1);
    const center = this.world.tileAt(pos.x, pos.z);
    // Kacheln da: noch kurz warten, bis die Fassaden gemalt sind (danach ginge es auch mit glatten Wänden los)
    if (ready && surf.open) { p.paint ??= performance.now(); if (performance.now() - p.paint < 12000) { ready = false; this.hud.setLoading(true, `Male Fassaden und Dächer … noch ${surf.open}`, 1); return; } }
    if (!ready && !(el > 25 && center)) {
      if (el > 45) this.hud.setLoading(true, 'Kartendaten laden sehr langsam oder sind nicht erreichbar … (' + prog.loaded + '/' + prog.total + ')', prog.loaded / Math.max(1, prog.total));
      return;
    }
    const ok = this._placeOnRoad(pos.x, pos.z, p.road || 'any', p.heading, 900);
    if (!ok) {
      const h = this.world.terrainAt(pos.x, pos.z) || 0;
      this.car.reset(pos.x, pos.z, h, 0);
      this.toast('Keine Straße in der Nähe – Start im Gelände');
    }
    this.started = true;
    this.model.group.visible = true;
    for (const t of this.model.trailers) t.group.visible = true;
    this.pending = null;
    this.hud.setLoading(false);
    this.hud.setVisible(this.settings.hud && !this.menu.isOpen);
    this.world.rebase(this.car.x, this.car.z);
    this.rig.snap();
    this.traffic.spawnTimer = 0;
    this._updateCache(true);
    if (p.name) this.toast(p.name);
  }

  // ------------------------------------------------------------ Zeit & Verkehr
  _date() { return new Date(Date.UTC(this.time.y, this.time.mo, this.time.d)); }
  _tz() { const p = this.position() || { lat: 50, lon: 10 }; return tzOffsetHours(p.lon, p.lat, new Date(Date.UTC(this.time.y, this.time.mo, this.time.d, 12))); }
  _weekday() { return (this._date().getUTCDay() + 6) % 7; }
  _addDays(n) { const d = this._date(); d.setUTCDate(d.getUTCDate() + n); this.time.y = d.getUTCFullYear(); this.time.mo = d.getUTCMonth(); this.time.d = d.getUTCDate(); }
  utcMs() { return Date.UTC(this.time.y, this.time.mo, this.time.d) + (this.time.hour - this._tz()) * 3600e3; }

  // echte Ortszeit (mit Zeitzone und Sommerzeit des Standorts) übernehmen
  _realTime() {
    const t = new Date(), p = this.position() || { lat: 50, lon: 10 }, d = new Date(t.getTime() + tzOffsetHours(p.lon, p.lat, t) * 3600e3); this.time.y = d.getUTCFullYear(); this.time.mo = d.getUTCMonth(); this.time.d = d.getUTCDate();
    this.time.hour = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600; this.time.scale = 1;
  }

  timeInfo() {
    const tz = this._tz();
    const sign = tz >= 0 ? '+' : '−';
    const tzh = Math.floor(Math.abs(tz)), tzm = Math.round((Math.abs(tz) - tzh) * 60);
    return {
      hour: this.time.hour, weekday: this._weekday(), timeScale: this.time.scale,
      dateText: `${pad2(this.time.d)}.${pad2(this.time.mo + 1)}.${this.time.y}`,
      dateISO: `${this.time.y}-${pad2(this.time.mo + 1)}-${pad2(this.time.d)}`,
      tzText: `UTC${sign}${tzh}${tzm ? ':' + pad2(tzm) : ''}`,
    };
  }

  setTime(o) {
    if (o.held) this.timeHeld = true; else if (o.now) { this.timeAuto = true; this.timeHeld = false; this.time.scale = 1; } else this.timeAuto = false;
    if (o.now) {
      this._realTime();
    }
    if (o.hour !== undefined) this.time.hour = ((o.hour % 24) + 24) % 24;
    if (o.date) { const [y, m, d] = o.date.split('-').map(Number); if (y && m && d) { this.time.y = y; this.time.mo = m - 1; this.time.d = d; } }
    if (o.weekday !== undefined) this._addDays(o.weekday - this._weekday());
    if (o.timeScale !== undefined) this.time.scale = o.timeScale;
    this.traffic.spawnTimer = 0;
  }

  setWeather(w, immediate = false) { this.env.setWeather(w, immediate); this.weather = this.env.weather; }

  setTraffic(o) {
    if (o.enabled !== undefined) { this.traffic.enabled = o.enabled; this.toast(o.enabled ? 'Verkehr AN' : 'Verkehr AUS'); }
    if (o.density !== undefined) this.traffic.density = o.density;
    if (o.max !== undefined) this.traffic.maxVehicles = o.max;
  }

  // ÖPNV (Züge, U-/S-Bahn, Straßenbahn): an/aus und Dichte; wird gespeichert
  setTransit(o) {
    const S = this.settings;
    if (o.enabled !== undefined) {
      S.transit = o.enabled; this.transit.enabled = o.enabled;
      this.toast(o.enabled ? 'ÖPNV AN' : 'ÖPNV AUS');
      if (o.enabled && this.worldSettings.transit === false) { this.worldSettings.transit = true; if (this.started) this._reloadRegion('ÖPNV wird geladen – lade Kacheln neu …'); }
    }
    if (o.density !== undefined) { S.transitDensity = o.density; this.transit.density = o.density; }
    try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { void e; }
  }

  // Flugzeuge: an/aus; wird gespeichert
  setFlug(v) {
    this.settings.flug = v; this.luft.setEnabled(v); this.toast(v ? 'Flugverkehr AN' : 'Flugverkehr AUS'); try { localStorage.setItem(STORE, JSON.stringify(this.settings)); } catch (e) { void e; }
  }
  setSchiffe(v) {
    this.settings.schiffe = v; this.schiffe.setEnabled(v); this.toast(v ? 'Schiffsverkehr AN' : 'Schiffsverkehr AUS'); try { localStorage.setItem(STORE, JSON.stringify(this.settings)); } catch (e) { void e; }
  }

  trafficFactors() {
    const p = this.position() || { lat: 53, lon: 10 };
    const wd = this._weekday(), h = this.time.hour;
    const europe = p.lon > -10 && p.lon < 30 && p.lat > 35 && p.lat < 60;
    return { car: trafficFactor(h, wd, false, p.lon, p.lat), truck: trafficFactor(h, wd, true, p.lon, p.lat), sundayBan: europe && wd === 6 && h < 22 };
  }

  // ------------------------------------------------------------ Hauptschleife
  _updateCache(force) {
    if (!force && this.frame % 12 !== 0) return;
    const c = this.car;
    const ll = this.world.toLonLat(c.x, c.z);
    this.cache.lat = ll.lat; this.cache.lon = ll.lon;
    if (force || this.frame % 24 === 0) {
      const rn = this.world.roadName(c.x, c.z);
      this.cache.road = rn ? { ref: rn.ref, name: rn.name, cls: rn.cls } : (c.onRoad ? { ref: '', name: '', cls: c.onRoad.cls } : null);
    }
    if (force || this.frame % 60 === 0) this.cache.place = this.world.placeName(c.x, c.z);
  }

  // Umriss des eigenen Fahrzeugs für Verkehr, Bahn und geparkte Wagen; Lkw: Mitte der Zugmaschine, trail = Anhänger
  _playerBox() {
    const c = this.car, o = this.model.mid || 0, trail = c.trailers.map(t => {
      const hx = Math.cos(t.phi), hz = -Math.sin(t.phi), m = t.len / 2 - t.front - t.axleBack; return { x: t.ax - hx * m, z: t.az - hz * m, y: c.y, hx, hz, speed: c.u, len: t.len, w: 2.55, h: 4 };
    });
    return { x: c.x + c.fx * o, z: c.z + c.fz * o, y: c.y, hx: c.fx, hz: c.fz, speed: c.u, len: c.spec.dims.L, w: c.spec.dims.W, h: c.spec.dims.H || 1.4, trail };
  }

  // Fußgänger: Auto, Wetter, Jahreszeit und Kamera in Weltkoordinaten
  _updatePeds(dt, live) {
    const c = this.car, b = this._playerBox(), o = this.world.origin, d = this.camera.getWorldDirection(this._pd || (this._pd = new THREE.Vector3())), l = Math.hypot(d.x, d.z) || 1;
    this.peds.update(dt, { x: b.x, y: c.y, z: b.z, fx: c.fx, fz: c.fz, v: c.u, speed: Math.abs(c.u), w: b.w, l: b.len, trail: b.trail }, { hour: this.time.hour, month: this.time.mo, lat: this.cache.lat, lon: this.cache.lon, rain: this.env.fogInfo.rain || 0 }, o, { x: this.camera.position.x + o.x, y: this.camera.position.y, z: this.camera.position.z + o.z, dx: d.x / l, dz: d.z / l }, live, this.transit.trains);
  }

  // Verkehr, Bahn, geparkte Wagen, Fußgänger und Ampeln einen Schritt weiter
  _simulate(dt, pl) {
    const O = this.world.origin, N = this.env.nightF, c = this.car, tctx = { hour: this.time.hour, weekday: this._weekday(), lon: this.cache.lon, lat: this.cache.lat };
    this.transit.update(dt, pl, tctx, O, N);
    this.traffic.blockers = this.transit.closed; this.traffic.busService = this.transit.enabled; this.traffic.busShare = this.transit.density;
    setView(this.camera); this.traffic.update(dt, pl, tctx, O, N);
    if (!document.hidden) { this.anwohner.update(dt, pl, { ...tctx, month: this.time.mo, rain: this.env.fogInfo.rain || 0 }); this.traffic.obstacles = this.anwohner.cars; this.parked.update(dt, pl, tctx, O, this.camera); this._updatePeds(dt, true); }
    this.signals.update(dt, c.x, c.z, O, this.traffic.lht);
    this.battle.traffic.after(dt);
  }

  // Online mit verdecktem oder minimiertem Fenster: Der Browser hält dann die Bildschleife an. Ein kleiner Taktgeber (Worker) lässt die Welt
  // weiterlaufen, damit die Mitspieler Verkehr und Auto dieses Rechners weiter sehen.
  _background(on) {
    if (on === !!this.beat) return;
    if (!on) { this.beat.terminate(); this.beat = null; this.last = performance.now(); return; }
    try { const u = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 100)'], { type: 'text/javascript' })); this.beat = new Worker(u); URL.revokeObjectURL(u); } catch (e) { this.beat = null; return; }
    this.beat.onmessage = () => {
      if (!document.hidden || !this.battle.link) { this._background(false); return; }
      const now = performance.now(), dt = Math.min(0.25, (now - this.last) / 1000), W = this.world, car = this.car, running = this.started && !this.pending && !this.freeze; if (dt < 0.05) return; this.last = now; this.frame++;
      this.battle.link.flush(); if (!this.battle.link) return;
      if (this.timeAuto && !this.timeHeld) this._realTime(); else if (this.time.scale && !this.paused) this.time.hour = (this.time.hour + dt * this.time.scale / 3600) % 24;
      if (running) { W.update({ x: car.x, z: car.z }, { x: 0, z: 0 }); this.battle.traffic.before(dt); if (this.battle.traffic.on) { this._updateCache(false); this._simulate(dt, { ...this._playerBox(), speed: 0 }); } }
      this.battle.update(dt); if (this.battle.link) this.battle.link.flush();
    };
  }

  _loop() {
    const now = performance.now();
    const rawDt = (now - this.last) / 1000;
    const dt = Math.min(0.1, rawDt);
    const P = this.perf || (this.perf = { world: 0, phys: 0, traffic: 0, render: 0, frame: 0 });
    const tA = performance.now();
    this.last = now;
    this.frame++;
    this.fpsAcc += rawDt; this.fpsN++;
    if (this.fpsAcc > 0.5) { this.fps = Math.round(this.fpsN / this.fpsAcc); this.fpsAcc = 0; this.fpsN = 0; }
    this._autoPerf(rawDt, now);
    const W = this.world, car = this.car;
    // Zeit
    if (this.timeHeld && !this.battle.active) this.timeHeld = false;
    if (this.timeAuto && !this.timeHeld) { if (now - this.timeT > 1000) { this.timeT = now; this._realTime(); } }
    else if (!this.paused && this.time.scale) {
      this.time.hour += dt * this.time.scale / 3600;
      while (this.time.hour >= 24) { this.time.hour -= 24; this._addDays(1); }
    }
    // Welt laden
    if (this.worldOk && W.s) {
      if (this.pending && this.pending.ready) {
        const p = W.fromLonLat(this.pending.lon, this.pending.lat);
        W.update(p, null);
        this._trySpawn();
      } else if (this.started) {
        if (!(car.warping && car.speed > 600)) W.update({ x: car.x, z: car.z }, { x: car.vx, z: car.vz });   // im Warp ist nichts nachzuladen
      }
    }
    const tB = performance.now(); P.world = P.world * 0.9 + (tB - tA) * 0.1;
    // Regionswechsel (Breitengrad-Maßstab)
    if (this.started && !this.pending && !this.freeze && this.frame % 60 === 0) {
      const lat = this.cache.lat;
      if (!(this.car.warping && this.car.speed > 600) && Math.abs(Math.cos(lat * RAD) / W.s - 1) > 0.03) this._reloadRegion('Neue Region – lade Kartendaten …');
    }
    // Offline-Ausschnitt: Hinweis am Kartenrand. Dahinter gibt es keine Straßen und Häuser mehr, ein Stück weiter auch kein Gelände: zurück auf die Straße
    if (OFFLINE && this.started && !this.pending && this.cache.lat) {
      const B = OFFLINE.tiles, k = W.tileW, out = Math.max(B.x0 * k - car.x, car.x - (B.x1 + 1) * k, B.y0 * k - car.z, car.z - (B.y1 + 1) * k);
      this.edgeT -= dt;
      if (out > 60 && !this.freeze && !this.battle.hold && !this.real.hold) {
        const e = (B.x0 + B.x1 + 1) / 2 * k - car.x, s = (B.y0 + B.y1 + 1) / 2 * k - car.z, x = Math.max(B.x0 * k + 45, Math.min((B.x1 + 1) * k - 45, car.x)), z = Math.max(B.y0 * k + 45, Math.min((B.y1 + 1) * k - 45, car.z));
        if (this._placeOnRoad(x, z, 'any', (Math.atan2(e, -s) / RAD + 360) % 360, 2500, [e, s])) { this.edgeT = 6; this.toast('Hier endet der Kartenausschnitt ' + OFFLINE.name + ' – zurück auf der Straße'); }
      } else if (this.edgeT <= 0 && !inRegion(this.cache.lat, this.cache.lon, -0.004)) {
        this.edgeT = 6;
        this.toast(inRegion(this.cache.lat, this.cache.lon) ? 'Rand des Kartenausschnitts ' + OFFLINE.name + ' – dahinter endet die Karte' : 'Außerhalb des Kartenausschnitts – R setzt dich auf die nächste Straße, M öffnet die Karte');
      }
    }
    if (this.freeze) {
      W.surf.update(true); const prog = W.progress || { loaded: 0, total: 1 };
      this.hud.setLoading(true, `${this.freeze.msg} ${prog.loaded}/${prog.total}`, prog.loaded / Math.max(1, prog.total));
      if (W.isReadyAround(car.x, car.z, 1) || performance.now() - this.freeze.t0 > 30000) {
        this.freeze = false; this.hud.setLoading(false);
        const g = W.groundAt(car.x, car.z, car.y + 0.5, {});   // gleiche Ebene (auch in der Röhre); liegt dort nichts, hinauf aufs Gelände
        if (g.known) car.y = g.bad ? g.top : g.h; car._ok = null;
        W.rebase(car.x, car.z); this.rig.snap();
      }
    }
    const wl = car.spec.warp && !this.real.live && !(this.battle.active && this.battle.race.phase !== 'free') ? this.warp || 0 : 0;
    const opts = { autoGear: this.settings.gearbox === 'auto' || car.ev, tc: this.settings.tc, esc: this.settings.esc, abs: this.settings.abs, limitKmh: this.limitKmh || 0, rails: this.settings.rails, collide: this.settings.collide, ers: this.settings.ers !== false, secret: wl === 2000 && car.spec.secret2000 ? 2000 : this.secret && (!this.battle.active || this.battle.race.phase === 'free') ? this.secret : 0 };
    const inp = this.input.poll(dt); this.real.input(inp, opts);
    // NO₂: lädt in 10 s von 0 auf 100 %, eine volle Flasche reicht für 30 s Boost
    const N = this.nos || (this.nos = { level: 0, on: false });
    if (this.started && !this.pending && !this.freeze && !this.paused) {
      N.on = !!inp.nos && N.level > 0 && !(this.battle.hold || this.real.hold);
      if (N.on) N.level = Math.max(0, N.level - dt / 30); else if (!inp.nos) N.level = Math.min(1, N.level + dt / 10);
    } else N.on = false;
    opts.nos = N.on;
    opts.warp = wl === car.spec.warp ? wl : 0;   // nur der volle Warp (12345) hebt ab; 1-2-3-4 fährt normal auf der Straße
    const running = this.started && !this.pending && !this.freeze, active = running && !this.paused, shared = this.battle.traffic;
    shared.before(dt);
    if (active) {
      // Physik mit festem Zeitschritt
      this.acc += dt;
      let n = 0;
      const shiftUp = inp.shiftUp, shiftDown = inp.shiftDown;
      if (this.battle.hold || this.real.hold || this.jobs.hold) { car.u = 0; car.v = 0; car.yawRate = 0; this.acc = 0; }   // Startaufstellung/Countdown, Polizeikontrolle: Auto steht
      while (this.acc >= PHYS_DT && n < 12) {
        const pv = this._prev || (this._prev = {});
        pv.x = car.x; pv.y = car.y; pv.z = car.z; pv.theta = car.theta; pv.pitch = car.pitch; pv.roll = car.roll; pv.ok = true;
        car.step(PHYS_DT, inp, W, opts);
        inp.shiftUp = false; inp.shiftDown = false;
        for (const ev of car.events) { this.audio.event(ev); if (ev.type === 'crash') this.jobs.hit(ev.v); if (ev.type === 'crash') this.rig.shake = Math.max(this.rig.shake, ev.v * 0.02); }
        this.acc -= PHYS_DT; n++;
      }
      void shiftUp; void shiftDown;
      if (this.acc > PHYS_DT * 12) this.acc = 0;
      if (car.risen) { car.risen = false; this.rig.snap(); }
      // Schneller gefahren, als die Karte lädt: Der Wagen wartet am Rand der nächsten Kachel
      if (car.warping) { W.path = null; this._slowT = 0; if (this._mapNote) this._mapNote.style.display = 'none'; this.rig.snap(); } else this._keepAhead(car, W, dt);
      // Absturz ins Bodenlose verhindern
      if (car.y < -500 || !isFinite(car.x)) this.resetToRoad();
      // Ins tiefe Wasser gefahren: nach einem Moment zurück auf die Straße
      if (car.wade > 1 && !this.battle.hold && !this.real.hold) { if ((this._sunk = (this._sunk || 0) + dt) > 1) { this._sunk = 0; this.resetToRoad(true); this.toast('Im Wasser gelandet – zurück auf der Straße'); } } else this._sunk = 0;
      this._updateCache(false);
      // Verkehr
      const tC = performance.now(); P.phys = P.phys * 0.9 + (tC - tB) * 0.1;
      this.real.update(dt); this.jobs.update(dt); this._simulate(dt, this._playerBox());
      P.traffic = P.traffic * 0.9 + (performance.now() - tC) * 0.1;
      this._trafficCollisions();
      this.odo += Math.abs(car.u) * dt;
      if (!(car.warping && car.u > 150)) this.navi.update(dt);
      this.save.update(dt);
      this.audio.horn(inp.horn && !car.ers);   // Formel 1: keine Hupe – H schaltet dort das ERS
      this.audio.update(dt, car, { dead: this.real.live && this.real.empty, tunnel: this.tunnelF > 0.5, rain: this.env.fogInfo.rain, wetRoad: this.env.fogInfo.wet });
      // Ursprung nachführen (Gleitkommagenauigkeit)
      if (Math.abs(car.x - W.origin.x) > 1500 || Math.abs(car.z - W.origin.z) > 1500) {
        const ox = W.origin.x, oz = W.origin.z;
        W.rebase(car.x, car.z);
        this.rain.shift(W.origin.x - ox, W.origin.z - oz);
        this.env.shift(W.origin.x - ox, W.origin.z - oz);
        this._camPrev.x -= W.origin.x - ox; this._camPrev.z -= W.origin.z - oz;
        this.rig.pos.x -= W.origin.x - ox; this.rig.pos.z -= W.origin.z - oz;
        if (this.rig.cine) { this.rig.cine.x -= W.origin.x - ox; this.rig.cine.z -= W.origin.z - oz; }
      }
    } else if (running && shared.on) {   // online läuft die Welt auch bei offenem Menü weiter
      this._updateCache(false); this._simulate(dt, { ...this._playerBox(), speed: 0 });
    } else if (running) {
      this.traffic._render(W.origin, this.env.nightF); this.transit._render(W.origin, this.env.nightF);
      this.parked.place({ x: car.x, z: car.z, speed: 0 }, { lon: this.cache.lon, lat: this.cache.lat }, W.origin, this.camera); this._updatePeds(0, false);
    }
    // Darstellung
    if (this.started) {
      this.signs.update(car.x, car.z, W.origin, this.camera); this.real.radar.update(dt, active, this.real.live);
      // Zwischen zwei Physikschritten interpolieren (gleichmäßige Bewegung bei jeder Bildrate)
      const pv = this._prev, live = active && pv && pv.ok && Math.hypot(car.x - pv.x, car.z - pv.z) < 5;
      let sx, sy, sz, st, sp, sr;
      if (live) {
        const al = Math.min(1, this.acc / PHYS_DT);
        sx = car.x; sy = car.y; sz = car.z; st = car.theta; sp = car.pitch; sr = car.roll;
        let dth = st - pv.theta; dth -= Math.round(dth / (2 * Math.PI)) * 2 * Math.PI;
        car.x = pv.x + (sx - pv.x) * al; car.y = pv.y + (sy - pv.y) * al; car.z = pv.z + (sz - pv.z) * al;
        car.theta = st - dth * (1 - al); car.pitch = pv.pitch + (sp - pv.pitch) * al; car.roll = pv.roll + (sr - pv.roll) * al;
      }
      this._syncModel(dt);
      const mouse = this.input.takeMouse();
      if (this.camOverride) this.camOverride(this.camera, W.origin); else this.rig.update(dt, car, this.model, W, W.origin, mouse, inp.lookBack);
      if (live) { car.x = sx; car.y = sy; car.z = sz; car.theta = st; car.pitch = sp; car.roll = sr; }
    } else {
      // Startbildschirm: langsam drehender Himmel
      this.camera.position.set(0, 2, 0);
      this.camera.rotation.set(0.12, now * 0.00003, 0, 'YXZ');
    }
    this.live.update(dt); if (this.started) this.routeLoad.update(dt);
    const inTunnel = this.started && car.onRoad && car.onRoad.brunnel === 'tunnel';
    this.tunnelF += ((inTunnel ? 1 : 0) - this.tunnelF) * Math.min(1, dt * 3);
    const focus = this.started ? { x: car.x - W.origin.x, y: car.y, z: car.z - W.origin.z } : { x: 0, y: 0, z: 0 };
    const pos = this.position() || { lat: 53.5, lon: 10 };
    const gdt = this.paused ? 0 : dt * (this.time.scale || 0);
    this.camera.updateMatrixWorld();
    const envInfo = this.env.update(dt, this.utcMs(), pos.lat, pos.lon, this.camera.position, focus, this.tunnelF, gdt, W.origin || null, this.camera);
    for (const ev of this.env.events) this.audio.event(ev);
    this.env.events.length = 0;
    // Nässe und Regen
    const fi = this.env.fogInfo;
    WET.value = fi.wet * (1 - 0.85 * this.tunnelF);
    if (W.origin) WET_OFF.value.set(((W.origin.x % 64) + 64) % 64, ((W.origin.z % 64) + 64) % 64);
    if (dt > 0) {
      this._camVel.subVectors(this.camera.position, this._camPrev).divideScalar(Math.max(dt, 1e-3));
      if (this._camVel.length() > 160) this._camVel.set(car.vx || 0, 0, car.vz || 0);
    }
    this._camPrev.copy(this.camera.position);
    this.rain.update(dt, {
      rain: this.started ? fi.rain : 0, wet: fi.wet, wind: this.env.wx.cur.wind, camera: this.camera, camVel: this._camVel,
      ambient: fi.ambient, sunCol: fi.sunCol, inTunnel: this.tunnelF > 0.5,
      car: this.started ? { x: focus.x, y: focus.y, z: focus.z, fx: car.fx, fz: car.fz, vx: car.vx, vz: car.vz, u: car.u, pitch: car.pitch || 0, rearOff: car.spec.dims.L * 0.33, width: car.spec.dims.W, wade: car.wade } : null,
    });
    W.sea.update(dt, this.started ? fi.rain : 0);
    { const u = W.mats.jets.uniforms; u.uTime.value = this.rain.time % 3600; u.uScale.value = this.rain.sprayU.uScale.value; u.uColor.value.copy(fi.ambient).multiplyScalar(1.15).add(this._jetSun.copy(fi.sunCol).multiplyScalar(0.12 * fi.sunVis)); }
    W.setNight(envInfo.night, this.time.hour);
    if (this.started) { this.luft.update(dt, this._playerBox(), W.origin, envInfo.night, this.camera, this.env, this.renderer.domElement.height); this.audio.jet(this.luft.laut * (1 - this.tunnelF));
      const H = this.schiffe; H.update(dt, this._playerBox(), W.origin, envInfo.night, this.camera, this.env, this.renderer.domElement.height); this.audio.schiff(H.laut * (1 - this.tunnelF)); for (const h of H.toene) this.audio.typhon(h.g * (1 - this.tunnelF), h.L); }
    if (this.started) {
      // Wind (Rotorausrichtung): je Tag eine Richtung, meist aus West
      const day = Math.floor(this.utcMs() / 86400000);
      this.turbines.setWind(215 + ((Math.sin(day * 12.9898) * 43758.5453) % 1 + 1) % 1 * 95);
      this.osm.update(dt, this.cache.lon, this.cache.lat);
      this.turbines.update(dt, W.origin, envInfo.night, this.camera.position);
    }
    // Licht
    const lightsOn = this.lightsMode === 'on' || (this.lightsMode === 'auto' && (envInfo.night > 0.25 || this.tunnelF > 0.3));
    this.lightsOn = lightsOn;
    this._darkF = Math.max(envInfo.night, this.tunnelF);
    // Tunnellicht: gleich hell für das Auge, ob Tag oder Nacht; von draußen bei Tag wirkt die Röhre dunkler
    TUN.value = (0.42 + 0.58 * Math.max(this.tunnelF, envInfo.night * 0.75)) * 1.15 / Math.max(0.1, this.env.exposure);
    this.tunnelLight.position.set(focus.x, focus.y + 4, focus.z);
    this.tunnelLight.intensity = this.tunnelF * 14;
    { const vis = this.started && this.settings.hud && !this.menu.isOpen; this.quick.btn.style.display = vis ? '' : 'none'; if (!vis && this.quick.open) this.quick.toggle(false); }
    if (this.started && this.settings.hud && !this.menu.isOpen) {
      this.hud.update(car, {
        nos: this.nos, opts, lights: lightsOn, road: this.cache.road, place: this.cache.place, lat: this.cache.lat, lon: this.cache.lon,
        hour: this.time.hour, weekday: this._weekday(), dateText: this.timeInfo().dateText + (this.live.active && this.live.text ? ' · Live: ' + this.live.text : ''), timeScale: this.time.scale,
        trafficOn: this.traffic.enabled, trafficCount: this.traffic.vehicles.length, fps: this.fps, res: Math.round((this.resScale || 1) * 100), world: W, traffic: this.traffic,
        surfaceText: car.surface === 'grass' ? 'Gelände' : car.surface === 'gravel' ? 'Schotter' : '',
        navi: this.navi.hudInfo(this.time.hour, this.time.scale), naviMap: this.navi.mapData(), naviLock: this.naviLocked(), battle: this.battle.hudMarkers(), zone: this.battle.hudZone(), real: this.real.hudInfo(), job: this.jobs.hudInfo(), marks: this._marks(), pad: this.input.padIndex >= 0,
        f1: car.ers ? { soc: car.soc / (car.ers.mj * 1e6), p: car.ersP, ovr: car.overtake, aero: car.aeroOpen, off: this.settings.ers === false, secret: car.secretOn && this.settings.ers !== false ? (car.SX ? car.SX.vmax : 600) : 0 } : null,
      });
    }
    if (this.started) W.veg.update(dt, this.camera.position, W.origin);
    this.navi.renderUpdate(dt);
    this.battle.update(dt);
    const tR = performance.now();
    // Während Kacheln geladen werden, steht das Bild: nur wenige Bilder je Sekunde zeichnen, die Rechenzeit gehört dem Kachelbau
    if (this.pending || this.freeze) { if (tR - (this._drawn || 0) < 150) return; this._drawn = tR; }
    this.jobs.render(); this.env.renderSky(this.camera);
    if (this.postOn) this.post.render(this.scene, this.camera, dt, { groundY: focus.y });
    else { GLOW.value = 1; this.renderer.render(this.scene, this.camera); }
    P.render = P.render * 0.9 + (performance.now() - tR) * 0.1;
    P.frame = P.frame * 0.9 + (performance.now() - tA) * 0.1;
  }

  _syncModel(dt) {
    const car = this.car, M = this.model, W = this.world;
    const g = M.group;
    g.position.set(car.x - W.origin.x, car.y, car.z - W.origin.z);
    g.rotation.set(car.pitch - car.dynPitch, car.theta - Math.PI / 2, -car.roll - car.dynRoll, 'YXZ');
    if (M.cab && dt > 0) {   // gefedertes Fahrerhaus der Lkw: nickt beim Bremsen und Anfahren nach, im Stand zittert es mit dem Motor
      const F = M.feder || (M.feder = { p: 0, vp: 0, r: 0, vr: 0 }), h = Math.min(dt, 0.05), sp = Math.abs(car.u), rau = car.surface === 'road' ? 0.25 : 1, j = (this._phase = (this._phase || 0) + h * (2 + sp)) ;
      F.vp += ((-clampAbs(-car.ax, 4) * 0.011 + Math.sin(j * 1.9) * Math.sin(j * 0.73) * 0.004 * rau * Math.min(1, sp / 8) - F.p) * 75 - F.vp * 6) * h; F.p += F.vp * h;
      F.vr += ((-clampAbs(car.ay, 4) * 0.009 + Math.sin(j * 1.3) * 0.003 * rau * Math.min(1, sp / 8) - F.r) * 60 - F.vr * 6) * h; F.r += F.vr * h;
      const dead = this.real.live && this.real.empty, z = dead ? 0 : 0.0012 * Math.max(0, 1 - (car.rpm - 550) / 900); M.cab.rotation.set(F.p + Math.sin(this.frame * 2.1) * z * 0.4, 0, F.r + Math.sin(this.frame * 1.7) * z);
    }
    for (const w of M.wheels) {
      if (w.front) w.pivot.rotation.y = car.delta;
      w.spin.rotation.x = -car.wheelRot;
    }
    if (M.wing && M.wing.userData.active) {
      const kmh = Math.abs(car.u) * 3.6;
      const up = kmh > 110 ? 1 : 0;
      const air = car.brake > 0.6 && kmh > 120 ? 1 : 0;
      M.wing.userData.up = (M.wing.userData.up || 0) + (up - (M.wing.userData.up || 0)) * Math.min(1, dt * 3);
      M.wing.userData.air = (M.wing.userData.air || 0) + (air - (M.wing.userData.air || 0)) * Math.min(1, dt * 6);
      M.wing.position.y = M.wing.userData.baseY + M.wing.userData.up * 0.14;
      M.wing.rotation.x = -0.75 * M.wing.userData.air;
    }
    const braking = (car.brake > 0.05 && Math.abs(car.u) > 0.3) || (this.input.state.handbrake && !car.ers);
    if (M.formula) {
      // Formel 1: keine Bremsleuchten – Regenlicht bei Regen und Nebel (hier auch nachts), blinkt beim Laden ohne Bremsen
      const fi = this.env.fogInfo || {};
      const steady = this.lightsOn || (fi.rain || 0) > 0.05 || this.weather === 'nebel';
      const flash = car.harvesting && Math.abs(car.u) > 5 && performance.now() % 250 < 125;
      M.tailMat.emissiveIntensity = flash ? 7 : steady ? 3.5 : 0.12;
    } else if (M.tailMat) M.tailMat.emissiveIntensity = braking ? 7 : this.lightsOn ? 1.8 : 0.4;
    if (M.setAero) M.setAero(car.aeroOpen || 0);
    if (M.headMat) M.headMat.emissiveIntensity = this.lightsOn ? 5 : 0.8;
    if (M.markMat) M.markMat.color.setScalar(this.lightsOn ? 2.2 : 0.3);   // Umrissleuchten der Lkw
    if (M.syncGlow) M.syncGlow(this._darkF ?? 0);
    // Bewegungsunschärfe der Felgen nach Raddrehzahl (ab ~25 km/h, voll ab ~70 km/h)
    if (M.setWheelBlur) {
      const d = car.wheelRot - (this._lastWheelRot ?? car.wheelRot);
      this._lastWheelRot = car.wheelRot;
      const w = dt > 0 && Math.abs(d) < 60 ? Math.abs(d) / dt : 0;
      this._wheelOmega = (this._wheelOmega || 0) + (w - (this._wheelOmega || 0)) * Math.min(1, dt * 8);
      M.setWheelBlur(Math.max(0, Math.min(1, (this._wheelOmega - 18) / 34)));
    }
    if (M.lights && M.lights.spot) M.lights.spot.intensity = this.lightsOn ? 320 : 0;
    // Anhänger
    for (let i = 0; i < M.trailers.length; i++) {
      const t = car.trailers[i], tm = M.trailers[i];
      if (!t) continue;
      const at = (x, z) => { const g = W.groundAt(x, z, car.y + 1, this._ga || (this._ga = {}), car.onRoad); return g.known && g.bad !== 1 ? g.h : car.y; };
      const ya = at(t.ax, t.az), yh = at(t.hx, t.hz);
      tm.body.position.set(t.ax - W.origin.x, ya, t.az - W.origin.z);
      if (dt > 0) { const dp = tm.phi === undefined ? 0 : Math.atan2(Math.sin(t.phi - tm.phi), Math.cos(t.phi - tm.phi)); tm.phi = t.phi; tm.roll = (tm.roll || 0) + (clampAbs(car.u * dp / dt, 5) * 0.008 - (tm.roll || 0)) * Math.min(1, dt * 2.5); }   // Aufbau neigt sich in der Kurve nach außen
      tm.body.rotation.set(Math.atan2(yh - ya, t.axleBack), t.phi - Math.PI / 2, -(tm.roll || 0), 'YXZ');
      if (tm.dolly) {
        const c = Math.cos(t.dphi), s = Math.sin(t.dphi); tm.dolly.position.set(t.hx - W.origin.x, yh, t.hz - W.origin.z);
        tm.dolly.rotation.set(Math.atan2(at(t.hx + c, t.hz - s) - at(t.hx - c, t.hz + s), 2), t.dphi - Math.PI / 2, 0, 'YXZ');
      }
      for (const w of tm.wheels) w.spin.rotation.x = -car.wheelRot;
    }
  }

  _trafficCollisions() {
    const car = this.car;
    const tl = this.traffic.collisions || [], rl = this.transit.collisions;
    const list = rl.length || this.parked.hits.length || this.luft.collisions.length || this.schiffe.collisions.length ? tl.concat(rl, this.parked.hits, this.luft.collisions, this.schiffe.collisions) : tl;
    for (const hit of list) {
      const v = hit.v;
      const m1 = car.m, m2 = v.type.mass || (v.type.name === 'zug' ? 250000 : 1600);
      // Spieler aus dem Fahrzeug schieben
      const share = m2 / (m1 + m2);
      car.x += hit.nx * hit.pen * share; car.z += hit.nz * hit.pen * share;
      const pvx = car.vx, pvz = car.vz;
      const tvx = v.hx * v.v, tvz = v.hz * v.v;
      const vn = (pvx - tvx) * hit.nx + (pvz - tvz) * hit.nz;
      if (vn < 0) {
        this.real.crash(this.parked.hits.includes(hit) ? 'parked' : 'traffic', -(pvx * hit.nx + pvz * hit.nz), -vn, v);
        const j = -(1 + 0.25) * vn / (1 / m1 + 1 / m2);
        car._setWorldVel(pvx + hit.nx * j / m1, pvz + hit.nz * j / m1);
        car.yawRate += (Math.random() - 0.5) * Math.min(2, -vn * 0.08);
        const dvT = j / m2;
        v.v = Math.max(0, v.v - dvT * Math.max(0, -(v.hx * hit.nx + v.hz * hit.nz)) - dvT * 0.3);
        if (!v.chase) v.crashed = 5; if (v.push) v.push(-hit.nx * dvT, -hit.nz * dvT);
        this.jobs.hit(-vn); if (-vn > 1.5) { this.audio.event({ type: 'crash', v: -vn }); this.rig.shake = Math.max(this.rig.shake, -vn * 0.02); car.crash = Math.max(car.crash, -vn); }
      }
    }
  }
}

function boot() {
  try { new App(); } catch (e) {
    console.error(e);
    const d = document.getElementById('fatal');
    if (d) { d.style.display = ''; d.textContent = 'Start fehlgeschlagen: ' + e.message + ' – WebGL wird benötigt (aktueller Chrome, Edge, Firefox oder Safari).'; }
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
void isLeftHandTraffic; void CAM_MODES;
