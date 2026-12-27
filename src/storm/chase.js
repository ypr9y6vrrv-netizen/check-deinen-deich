// Sturmjagd: Einsatz in der Tornado Alley. Superzelle erzeugen und verfolgen, Fahrzeug verankern oder Radar aufstellen,
// messen, Sonden starten. Der Wind wirkt nach Fläche, Auftrieb und Gewicht auf den Wagen: Er schiebt, kippt oder wirft ihn.
import * as THREE from 'three';
import { Storm, EF, efOf } from './model.js';
import { StormView } from './view.js';
import { RadarScreen, RADARS, MODES } from './radar.js';
import { OFFLINE } from '../offline.js';

export const PLACES = [
  { id: 'elreno', name: 'El Reno, Oklahoma', lat: 35.5122, lon: -97.9856 },
  { id: 'moore', name: 'Moore / Newcastle, Oklahoma', lat: 35.2705, lon: -97.5620 },
  { id: 'greensburg', name: 'Greensburg, Kansas', lat: 37.6029, lon: -99.2926 },
  { id: 'spalding', name: 'Spalding, Nebraska', lat: 41.6870, lon: -98.3640 },
];
const RHO = 1.1, G = 9.81, clamp = (v, a, b) => v < a ? a : v > b ? b : v, fmt = (v, d = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: d });
const DIRS = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];

export class Chase {
  constructor(app) {
    this.app = app; this.active = false; this.storm = null; this.view = null; this.radar = null; this.opts = { car: 'tiv2', ef: 'zufall', place: 'elreno' };
    this.deploy = 0; this.want = false; this.damage = 0; this.score = 0; this.best = 0; this.probe = null; this._w = {}; this._reset();
    try { this.best = +localStorage.getItem('weltfahrt.sturm') || 0; } catch (e) { void e; }
  }
  get hold() { return this.active && (this.deploy > 0.02 || this.want || this.state !== 'ok'); }   // Wagen steht (verankert) oder liegt
  _reset() { this.deploy = 0; this.want = false; this.damage = 0; this.state = 'ok'; this.roll = 0; this.lift = 0; this.slide = { x: 0, z: 0 }; this.air = null; this.gap = 4; this.maxWind = 0; this.maxDrop = 0; this.radarMax = 0; this.probe = null; this.wind = { speed: 0 }; this.warned = 0; this.scanT = 0; }

  async start(opts = {}) {
    Object.assign(this.opts, opts); const A = this.app;
    if (A.battle.active) { A.toast('Sturmjagd gibt es nur außerhalb des Mehrspieler-Modus'); return; }
    if (!this.active) this.back = { weather: A.weather, hour: A.time.hour, car: A.carId };
    this.stop(true); this.active = true; this.score = 0; this._reset();
    A.selectCar(this.opts.car, true);
    A.time.hour = 17.6; A.setWeather('sturm', true);
    const P = OFFLINE ? A.defaultPlace() : PLACES.find(p => p.id === this.opts.place) || PLACES[0];   // Einzeldatei: nur der eingebettete Ausschnitt
    this._ui(); this._own = true; await A.teleport({ ...P, id: 'sturm', heading: OFFLINE ? P.heading : 90, desc: 'Sturmjagd' }); this._own = false;
    this.radar = new RadarScreen(); this.radar.set(this._radarType()); this.view = new StormView(A.scene, A.settings.perf);
    A.toast('Sturmjagd: Die Superzelle zieht aus Südwesten heran. Enter verankert bzw. stellt auf, 7 startet eine Sonde.', 8000);
  }
  stop(restart) {
    if (!this.active) return; this.active = false; this.want = false;
    if (this.view) this.view.dispose(); this.view = null; this.storm = null; this._reset(); this._sound(0, 0);
    if (this.box) this.box.style.display = 'none';
    if (this.app.model.storm) this.app.model.storm.pose(0, 0);
    if (!restart && this.back) { this.app.setWeather(this.back.weather, true); this.app.time.hour = this.back.hour; this.app.selectCar(this.back.car, true); }
  }
  _radarType() { const s = this.app.car.spec.storm; return s === 'dow7' || s === 'raxpol' ? s : 'nexrad'; }
  _new() {
    const c = this.app.car, o = this.opts, r = Math.random(), ef = o.ef === 'zufall' ? (r < 0.22 ? 0 : r < 0.5 ? 1 : r < 0.72 ? 2 : r < 0.88 ? 3 : r < 0.97 ? 4 : 5) : +o.ef;
    const heading = Math.PI / 4 + (Math.random() - 0.5) * 0.5, miss = (Math.random() - 0.5) * 900, lead = 3200;
    this.storm = new Storm(c.x - Math.cos(heading) * lead - Math.sin(heading) * miss, c.z + Math.sin(heading) * lead - Math.cos(heading) * miss, ef, heading, 11 + Math.random() * 6);
    if (this.radar) this.radar.clear(); this.app.toast('Tornado-Warnung! Rotation südwestlich – zieht nach Nordosten.', 6000);
  }

  // ---------- Verankern, Sonde
  toggle() {
    if (!this.active) return; const A = this.app, R = RADARS[this._radarType()];
    if (this.state !== 'ok') { this.state = 'ok'; this.roll = 0; this.lift = 0; this.damage = 0; this._reset(); A.resetToRoad(true); A.toast('Wagen geborgen und zurück auf der Straße'); return; }
    if (!this.want && Math.abs(A.car.u) > 2) { A.toast('Erst anhalten, dann verankern'); return; }
    this.want = !this.want;
    A.toast(this.want ? (R.deploy ? 'Stützen fahren aus, Radar wird waagerecht gestellt …' : 'Verankern: Karosserie senkt sich …') : 'Einfahren …');
  }
  launch() {
    if (!this.active || !this.storm || this.probe) return; const A = this.app, s = A.car.spec.storm;
    if (s !== 'dom3' && s !== 'tiv2') { A.toast('Sonden starten nur Dominator 3 und TIV 2'); return; }
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 8), new THREE.MeshBasicMaterial({ color: 0xff5a20 })); A.scene.add(mesh);
    this.probe = { mesh, x: A.car.x, y: A.car.y + 3, z: A.car.z, vy: s === 'dom3' ? 70 : 30, t: 0, max: 0, top: 0 }; A.toast('Sonde gestartet');
  }
  _probe(dt) {
    const p = this.probe; if (!p) return; const S = this.storm, A = this.app, W = A.world; p.t += dt;
    const w = S ? S.wind(p.x, p.z, p.y - A.car.y, this._w) : { x: 0, z: 0, w: 0, speed: 0 };
    p.x += w.x * dt; p.z += w.z * dt; p.vy += (-9.8 - p.vy * Math.abs(p.vy) * 0.004) * dt; p.vy = Math.max(p.vy, -12); p.y += (p.vy + (w.w || 0)) * dt;
    p.max = Math.max(p.max, w.speed); p.top = Math.max(p.top, p.y - A.car.y); p.mesh.position.set(p.x - W.origin.x, p.y, p.z - W.origin.z);
    if (p.t > 25 || (p.t > 3 && p.y < A.car.y)) {
      const pts = Math.round(Math.max(0, p.max - 25) * 6); this.score += pts;
      A.toast(`Sonde: höchstens ${fmt(p.max * 3.6)} km/h Wind, Gipfelhöhe ${fmt(p.top)} m · ${pts} Punkte`, 6000); A.scene.remove(p.mesh); p.mesh.geometry.dispose(); this.probe = null;
    }
  }

  // ---------- Wind am Wagen (im Takt der Fahrphysik)
  physics(dt) {
    if (!this.active || !this.storm) return; const c = this.app.car, sp = c.spec, S = this.storm, K = sp.wind || { seite: sp.dims.L * (sp.dims.H || 1.4) * 0.75, grund: sp.dims.L * sp.dims.W, cl: [0.85, 0.85], halt: 0 };   // normale Autos: viel Auftrieb bei Seitenwind
    const w = S.wind(c.x, c.z, 2, this.wind), m = sp.mass, anchored = this.deploy > 0.95;
    if (this.air) {   // in der Luft
      const a = this.air; a.t += dt; a.vx += (w.x - a.vx) * dt * 0.6; a.vz += (w.z - a.vz) * dt * 0.6; a.vy += (-G + Math.max(0, (w.w || 0) - 8) * 0.25) * dt;
      c.x += a.vx * dt; c.z += a.vz * dt; this.lift = Math.max(0, this.lift + a.vy * dt); this.roll += a.spin * dt;
      if (this.lift <= 0 && a.t > 0.4) { this.air = null; this.state = 'gekippt'; this.roll = Math.PI * (Math.abs(this.roll % (Math.PI * 2)) > Math.PI / 2 ? 1 : 0.5); this.damage = 100; this.app.toast('Aufschlag – Totalschaden. Enter: bergen', 8000); }
      return;
    }
    if (this.state !== 'ok') return;
    const rx = -c.fz, rz = c.fx, vx = w.x - (c.vx || 0), vz = w.z - (c.vz || 0), along = vx * c.fx + vz * c.fz, side = vx * rx + vz * rz;
    const qa = 0.5 * RHO, Fs = qa * 1.1 * K.seite * side * Math.abs(side), Ff = qa * 0.8 * sp.dims.W * (sp.dims.H || 1.4) * along * Math.abs(along), V2 = vx * vx + vz * vz;
    const L = qa * K.cl[anchored ? 1 : 0] * K.grund * V2 + (w.w || 0) * (w.w || 0) * qa * K.grund * (anchored ? 0.03 : 0.25);
    const weight = m * G, N = weight - L, halt = anchored ? K.halt * 1000 : 0;
    // Abheben
    if (N + halt < 0) { this.air = { t: 0, vx: w.x * 0.3, vz: w.z * 0.3, vy: 4 + (w.w || 0) * 0.2, spin: (Math.random() - 0.5) * 3 }; this.state = 'in der Luft'; this.want = false; this.deploy = 0; this.app.toast('Der Wagen hebt ab!', 4000); return; }
    // Kippen: Moment der Seitenkraft gegen Gewicht und Verankerung (Stützen verbreitern die Spur)
    const base = sp.track / 2 + (anchored && K.halt ? 0.45 : 0);
    if (Math.abs(Fs) * (sp.dims.H || 1.4) * 0.5 > (Math.max(0, N) + halt) * base) { this.state = 'gekippt'; this.tipSide = Math.sign(side) || 1; this.want = false; this.deploy = 0; this.damage = Math.min(100, this.damage + (sp.storm ? 45 : 80)); this.app.toast('Umgekippt! Enter: bergen', 8000); return; }
    // Rutschen: nur was Reibung und Verankerung nicht halten
    const F = Math.hypot(Fs, anchored || Math.abs(c.u) < 0.5 ? Ff : 0), grip = 0.7 * Math.max(0, N) + halt;
    if (F > grip) {
      const a = (F - grip) / m; this.slide.x += (vx / Math.hypot(vx, vz)) * a * dt; this.slide.z += (vz / Math.hypot(vx, vz)) * a * dt;
      if (anchored && halt) { this.want = false; this.deploy = 0.5; this.damage = Math.min(100, this.damage + 20); this.app.toast('Die Verankerung bricht!', 4000); }
    } else { const k = Math.exp(-dt * 4); this.slide.x *= k; this.slide.z *= k; }
    c.x += this.slide.x * dt; c.z += this.slide.z * dt;
    if (!anchored && Math.abs(c.u) > 0.5) c.u = Math.max(-5, c.u + Ff / m * dt);   // Rücken- und Gegenwind
    // Trümmer
    if (w.speed > 42) this.damage = Math.min(100, this.damage + (w.speed - 42) * dt * (sp.storm ? 0.06 : 0.9) * S.touch);
  }

  // ---------- jedes Bild: Sturm, Grafik, Radar, Messungen, Anzeige
  update(dt) {
    if (!this.active) return; const A = this.app; if (A.battle.active) { this.stop(); return; }
    if (!A.started || A.pending || A.freeze || A.paused || !this.view) { this._sound(0, 0); if (this.box) this.box.style.display = A.paused || !A.started ? 'none' : ''; return; }
    const c = A.car, W = A.world; if (this.box) this.box.style.display = '';
    if (!this.storm) { if ((this.gap -= dt) <= 0) this._new(); }
    else { this.storm.update(dt); if (this.storm.dead) { this.storm = null; this.gap = 35; A.toast(`Der Tornado hat sich aufgelöst. Höchster Wind am Wagen: ${fmt(this.maxWind * 3.6)} km/h.`, 7000); } }
    const R = RADARS[this._radarType()]; this.radar.set(this._radarType());
    const T = R.deploy || 4; this.deploy = clamp(this.deploy + (this.want ? dt / T : -dt / Math.min(T, 6)), 0, 1);
    if (this.state === 'gekippt' && !this.air && Math.abs(this.roll) < 1.55) this.roll = this.roll + (this.tipSide || 1) * dt * 2;
    const S = this.storm, up = this.deploy > 0.98;
    const spin = R.rate && up ? this.radar.az * Math.PI / 180 - c.theta : 0;
    if (A.model.storm) A.model.storm.pose(this.deploy, spin);
    this._probe(dt);
    if (!S) { this._sound(0, 0); this.view.group.visible = false; this._hud(null, 0, R); return; }
    this.view.group.visible = true;
    const d = Math.hypot(c.x - S.x, c.z - S.z), e = S.echo(c.x, c.z), g = W.groundAt(S.x, S.z, c.y + 2, this._g || (this._g = {}));
    this.view.update(dt, S, W.origin, g.known ? g.h : c.y, A.env.fogInfo.ambient, A.camera.position, clamp((e.dbz - 52) / 8, 0, 1));
    const wet = e.dbz > 42 && d > S.core * 2 ? 'gewitter' : e.dbz < 36 || d < S.core * 2 ? 'sturm' : null; if (wet && A.weather !== wet) A.setWeather(wet);
    const w = S.wind(c.x, c.z, 2, this._w), drop = S.drop(c.x, c.z); this.maxWind = Math.max(this.maxWind, w.speed); this.maxDrop = Math.max(this.maxDrop, drop);
    // Messungen und Punkte
    const scanned = this.radar.update(dt, S, c.x, c.z, R.rate ? up : true);
    if (scanned && R.rate) { this.radarMax = Math.max(this.radarMax, this.radar.peak); if (S.touch > 0.5 && d < 9000) this.score += Math.round(clamp(6000 / Math.max(700, d), 1, 8) * (this._radarType() === 'raxpol' ? 1 : 3.2)); this.radar.peak = 0; }
    if (up && !R.rate && S.touch > 0.5) { if (w.speed > 25) this.score += dt * (w.speed - 25) * 2; if (d < 1800) this.score += dt * 3; }
    if (d < 1500 && S.touch > 0.5 && this.warned < S.t - 25) { this.warned = S.t; A.toast(`Tornado ${fmt(d)} m entfernt!`, 3000); }
    if (this.score > this.best) { this.best = Math.round(this.score); try { localStorage.setItem('weltfahrt.sturm', this.best); } catch (er) { void er; } }
    this._sound(clamp(1 - d / (900 + S.core * 5), 0, 1) * S.touch + clamp(w.speed / 60, 0, 1) * 0.5, clamp(1 - d / 7000, 0, 1));
    if (w.speed > 25) A.rig.shake = Math.max(A.rig.shake, Math.min(0.5, (w.speed - 25) * 0.008));
    this._hud(S, d, R);
  }
  // Kippen und Fliegen sichtbar machen (nach der Fahrzeuglage)
  pose(group) { if (!this.active) return; if (this.roll || this.lift) { group.rotateZ(this.roll); group.position.y += this.lift + Math.abs(Math.sin(this.roll)) * this.app.car.spec.dims.W * 0.5; } }

  // ---------- Ton: Brausen des Tornados und Sirenen
  _sound(roar, siren) {
    const a = this.app.audio; if (!a.ctx) return; const x = a.ctx;
    if (!this.snd) {
      if (!roar && !siren) return;
      const len = x.sampleRate * 3, buf = x.createBuffer(1, len, x.sampleRate), d = buf.getChannelData(0); let v = 0; for (let i = 0; i < len; i++) { v = v * 0.97 + (Math.random() * 2 - 1) * 0.12; d[i] = v; }
      const src = x.createBufferSource(); src.buffer = buf; src.loop = true; const lp = x.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 200; const g = x.createGain(); g.gain.value = 0; src.connect(lp); lp.connect(g); g.connect(a.master); src.start();
      const osc = x.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 520; const lfo = x.createOscillator(), depth = x.createGain(); lfo.frequency.value = 0.09; depth.gain.value = 140; lfo.connect(depth); depth.connect(osc.frequency); const bp = x.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 600; bp.Q.value = 0.8; const sg = x.createGain(); sg.gain.value = 0; osc.connect(bp); bp.connect(sg); sg.connect(a.master); osc.start(); lfo.start();
      this.snd = { g, lp, sg };
    }
    this.snd.g.gain.setTargetAtTime(roar * 1.1, x.currentTime, 0.3); this.snd.lp.frequency.setTargetAtTime(140 + roar * 650, x.currentTime, 0.3); this.snd.sg.gain.setTargetAtTime(siren * 0.05, x.currentTime, 0.5);
  }

  // ---------- Anzeige
  _ui() {
    if (this.box) { this.box.style.display = ''; return; }
    const st = document.createElement('style');
    st.textContent = `#sturm{position:fixed;left:14px;top:142px;z-index:6;width:250px;background:rgba(8,12,16,.82);border:1px solid rgba(255,255,255,.14);border-radius:10px;padding:8px;color:#e8eef2;font:12px/1.45 system-ui,sans-serif}
#sturm.big{width:min(560px,58vh);top:12px}#sturm canvas{width:100%;display:block;border-radius:6px}#sturm .r{display:flex;gap:4px;margin:6px 0 0;flex-wrap:wrap}#sturm button{flex:1;background:#1c252d;color:#e8eef2;border:1px solid #3a4853;border-radius:6px;padding:4px 6px;cursor:pointer;font:inherit}#sturm button.on{background:#c2410c;border-color:#fb923c}#sturm b{font-variant-numeric:tabular-nums}#sturm{max-height:calc(100vh - 156px);overflow:auto}#sturm.big{max-height:calc(100vh - 24px)}#sturm:not(.big) canvas{max-height:30vh;width:auto;margin:0 auto}@media(max-height:620px){#sturm{width:190px;top:80px;font-size:11px}}`;
    document.head.appendChild(st);
    const box = this.box = document.createElement('div'); box.id = 'sturm'; document.body.appendChild(box);
    const head = document.createElement('div'); box.appendChild(head); this.title = head;
    this.screen = document.createElement('canvas'); this.screen.width = this.screen.height = 560; box.appendChild(this.screen);
    const row = () => { const r = document.createElement('div'); r.className = 'r'; box.appendChild(r); return r; }, btn = (r, text, fn) => { const b = document.createElement('button'); b.textContent = text; b.onclick = () => { fn(); b.blur(); }; r.appendChild(b); return b; };
    const m = row(); this.modeBtns = MODES.map(([k, n]) => btn(m, n.split(' ')[0], () => { this.radar && this.radar.setMode(k); }));
    this.info = document.createElement('div'); box.appendChild(this.info);
    const r = row(); this.depBtn = btn(r, 'Verankern (Enter)', () => this.toggle()); btn(r, 'Sonde (7)', () => this.launch());
    const q = row(); btn(q, 'Radar groß (8)', () => this.big()); btn(q, 'Zoom', () => this.radar && this.radar.cycleZoom()); btn(q, 'Neuer Sturm', () => { this.storm = null; this.gap = 1; }); btn(q, 'Beenden', () => this.stop());
  }
  big() { if (this.box) this.box.classList.toggle('big'); }
  _hud(S, d, R) {
    if (!this.box) return; this._t = (this._t || 0) + 1; if (this.radar) this.radar.draw(this.screen, this.app.car.theta, this.app.car.x, this.app.car.z);
    if (this._t % 6) return; const c = this.app.car, up = this.deploy > 0.98, radar = !!R.rate;
    this.title.innerHTML = `<b>${R.name}</b>${radar && !up ? ' · aus (erst aufstellen)' : ''}`;
    this.modeBtns.forEach((b, i) => b.classList.toggle('on', this.radar.mode === MODES[i][0]));
    this.depBtn.textContent = this.state !== 'ok' ? 'Bergen (Enter)' : this.want ? (up ? 'Einfahren (Enter)' : `… ${fmt(this.deploy * 100)} %`) : radar ? 'Aufstellen (Enter)' : 'Verankern (Enter)';
    this.depBtn.classList.toggle('on', this.want);
    let h = '';
    if (S) {
      const az = (Math.atan2(S.x - c.x, -(S.z - c.z)) * 180 / Math.PI + 360) % 360, k = efOf(S.vt > 0 ? this.peakOf(S) : 0);
      h += `Tornado: <b>${fmt(d / 1000, 1)} km</b> ${DIRS[Math.round(az / 45) % 8]} · ${S.phase}<br>Zug: ${fmt(S.speed * 3.6)} km/h · Breite ${fmt(S.core * 2)} m${radar && up && this.radarMax ? ` · Radar max. <b>${fmt(this.radarMax * 3.6)} km/h</b> (${k >= 0 ? EF[k].name : '–'})` : ''}<br>`;
    } else h += 'Kein Tornado – die nächste Zelle baut sich auf …<br>';
    const w = S ? this._w.speed || 0 : 0;
    h += `Wind am Wagen: <b>${fmt(w * 3.6)} km/h</b> (max. ${fmt(this.maxWind * 3.6)})<br>Luftdruck: <b>−${fmt(S ? S.drop(c.x, c.z) : 0, 1)} hPa</b> · Schaden ${fmt(this.damage)} %<br>Daten: <b>${fmt(this.score)}</b> Punkte (Bestwert ${fmt(this.best)})`;
    this.info.innerHTML = h;
  }
  peakOf(S) { return S.vt * (S.ef >= 3 ? 1.28 : 1) * 1.1 + S.speed; }
}
