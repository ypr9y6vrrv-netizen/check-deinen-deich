// Navi im Hauptprogramm: Ziel, Routensuche (eigener Worker), Fortschritt entlang der Route, Ansagen
// (Text + Sprache), Neuberechnung bei Abweichung, Verfeinerung grober Abschnitte, Daten für HUD und 3D-Band
import { lonLatToMerc, mercToLonLat, RAD } from '../shared/geo.js';
import { OFFLINE, inRegion } from '../offline.js';
import { maneuverText } from './guidance.js';
import { RouteRibbon } from './ribbon.js';
import { refineJob, spliceRoute } from './splice.js';
import { sayDist, sayDur, sayLen, fmtDist, fmtDur, lowerLead } from './icons.js';

const STORE = 'weltfahrt.navi.v1';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SIDE = { right: 'rechts', left: 'links' };
// Meldungen (Toasts) sind HTML: Namen aus Kartendaten oder vom Gastgeber eines Battles maskieren
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export class Navi {
  constructor(app) {
    this.app = app;
    this.dest = null;        // { name, lat, lon, x, y (Mercator) }
    this.R = null;           // aktive Route
    this.status = 'off';     // off | waiting | routing | active | error | arrived
    this.msg = '';
    this.prog = null;
    this.reqId = 0;
    this.pending = null;
    this.routeSeq = 0;
    this.pd = 0; this.pi = 0; this.si = 0; this.mi = 1; this.lateral = 0;
    this.offT = 0; this.wrongT = 0; this.lastReq = -1e9; this.arrivedT = 0;
    this.cfg = this._load();
    this.ribbon = new RouteRibbon(app.scene);
    this.onChange = null;
  }

  _load() {
    const d = { voice: true, avoidMotorways: false, ribbon: true, recent: [] };
    try { return { ...d, ...JSON.parse(localStorage.getItem(STORE) || '{}') }; } catch (e) { return d; }
  }
  save() { try { localStorage.setItem(STORE, JSON.stringify(this.cfg)); } catch (e) { void e; } }
  _changed() { if (this.onChange) this.onChange(); }

  setOption(k, v) {
    this.cfg[k] = v; this.save();
    if (k === 'avoidMotorways' && this.dest && this.status !== 'waiting') this._request('opts');
    if (k === 'voice' && !v && window.speechSynthesis) window.speechSynthesis.cancel();
    this._changed();
  }

  // ------------------------------------------------------------ Ziel
  // opts.temp: nicht in „Letzte Ziele“ aufnehmen (z. B. Ziel eines Battle-Rennens)
  setDestination(place, opts = {}) {
    if (!place || !isFinite(place.lat) || !isFinite(place.lon)) return false;
    if (OFFLINE && !inRegion(place.lat, place.lon)) { this.app.toast('Das Ziel liegt außerhalb des Kartenausschnitts ' + OFFLINE.name); return false; }
    const m = lonLatToMerc(place.lon, place.lat);
    const name = String(place.name || `${place.lat.toFixed(4)}, ${place.lon.toFixed(4)}`).split(', ').slice(0, 2).join(', ');
    this.dest = { name, lat: place.lat, lon: place.lon, x: m.x, y: m.y };
    if (!opts.temp) {
      this.cfg.recent = [{ name, lat: place.lat, lon: place.lon }, ...this.cfg.recent.filter(r => Math.abs(r.lat - place.lat) > 1e-5 || Math.abs(r.lon - place.lon) > 1e-5)].slice(0, 8);
      this.save();
    }
    this.R = null; this.mi = 1; this.arrivedT = 0;
    this.ribbon.hide();
    this.status = 'routing'; this.msg = 'Route wird berechnet …';
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    this._request('new');
    this._changed();
    return true;
  }

  cancel(silent) {
    if (!this.dest && !this.R) return;
    this.dest = null; this.R = null; this.status = 'off'; this.msg = '';
    this.reqId++; this.pending = null; this.prog = null;
    this.ribbon.hide();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    if (!silent) this.app.toast('Navigation beendet');
    this._changed();
  }

  // Vom Spieler gelöscht (✕ in der Navi-Anzeige, Taste Entf, Navi-Menü, Weltkarte). Das Ziel bleibt unter
  // „Letzte Ziele“ und lässt sich dort wieder wählen.
  clear() {
    if (!this.dest) return false;
    this.cancel(true);
    this.app.toast('Navi-Ziel gelöscht · zurückholen: Tab → „Letzte Ziele“', 3500);
    return true;
  }

  removeRecent(i) { this.cfg.recent.splice(i, 1); this.save(); this._changed(); }

  // ------------------------------------------------------------ Routensuche
  _ensureWorker() {
    if (this.worker) return true;
    const W = this.app.world;
    if (!W.workerUrl) return false;
    this.worker = new Worker(W.workerUrl);
    this.worker.onmessage = (ev) => this._onMsg(ev.data);
    this.worker.onerror = (e) => { console.error('Navi-Worker', e); if (this.pending) this._fail('Fehler im Routenrechner', this.pending.reason); this.pending = null; };
    this.worker.postMessage(W.workerInit);
    return true;
  }

  // reason: new | opts | off | jump, im Hintergrund: refine (grobes Stück voraus durch die genauen Straßen ersetzen, job aus refineJob),
  // full (die grobe Route benutzt eine Verbindung, die es nicht gibt: ganze Route neu, aber ohne Ansage)
  async _request(reason, job = null) {
    const app = this.app, quiet = reason === 'refine' || reason === 'full';
    if (!this.dest) return;
    if (!app.started || app.pending) {
      if (!this.R) { this.status = 'waiting'; this.msg = 'Route wird nach dem Start berechnet'; }
      this._changed();
      return;
    }
    const W = app.world, car = app.car;
    const id = ++this.reqId;
    this.pending = { id, reason, job, rid: this.R ? this.R.id : 0, t0: performance.now() };
    if (quiet) this.lastRefine = performance.now(); else this.lastReq = performance.now();
    if (!quiet) { this.status = this.R && reason !== 'new' ? 'rerouting' : 'routing'; this.msg = 'Route wird berechnet …'; this.prog = null; }
    await app.worldReady;
    if (!this.pending || this.pending.id !== id) return;
    if (!app.worldOk || !this._ensureWorker()) { this._fail('Kartendaten nicht verfügbar', reason); this.pending = null; return; }
    const heading = (Math.atan2(Math.cos(car.theta), Math.sin(car.theta)) / RAD + 360) % 360;
    this.worker.postMessage({
      type: 'route', id, from: { x: car.x / W.s, y: car.z / W.s }, to: { x: this.dest.x, y: this.dest.y },
      heading, speed: Math.abs(car.u), offline: !!OFFLINE, avoidMotorways: !!this.cfg.avoidMotorways && !(quiet && this.R && this.R.noAvoid), along: job ? job.along : undefined,
    });
    if (!quiet) this._changed();
  }

  // Route nur berechnen (ohne sie zu fahren), z. B. für die Strecke eines Battle-Rennens.
  // from/to: { lat, lon[, heading] } → { length, duration, end: { lat, lon }, via }
  async probe(from, to) {
    await this.app.worldReady;
    if (!this.app.worldOk || !this._ensureWorker()) throw new Error('Kartendaten nicht verfügbar');
    const id = 'probe' + (this.probeSeq = (this.probeSeq || 0) + 1);
    const a = lonLatToMerc(from.lon, from.lat), b = lonLatToMerc(to.lon, to.lat);
    return new Promise((resolve, reject) => {
      const P = this.probes || (this.probes = new Map());
      const t = setTimeout(() => { P.delete(id); reject(new Error('Routensuche dauert zu lange')); }, 90000);
      P.set(id, { resolve, reject, t });
      this.worker.postMessage({ type: 'route', id, from: { x: a.x, y: a.y }, to: { x: b.x, y: b.y }, heading: from.heading ?? null, speed: 0, offline: !!OFFLINE, avoidMotorways: false });
    });
  }

  // Tankstellen rund um einen Punkt (Mercator-Meter) aus den Kartenkacheln, Ring für Ring → [{ x, y, name }]
  async fuelNear(x, y) {
    await this.app.worldReady; if (!this.app.worldOk || !this._ensureWorker()) return []; const id = 'fuel' + (this.fuelSeq = (this.fuelSeq || 0) + 1), F = this.fuels || (this.fuels = new Map());
    return new Promise((resolve) => { const t = setTimeout(() => { F.delete(id); resolve([]); }, 40000); F.set(id, (L) => { clearTimeout(t); F.delete(id); resolve(L); }); this.worker.postMessage({ type: 'fuel', id, x, y }); });
  }

  _onMsg(m) {
    if (m.type === 'fuel') { const f = this.fuels && this.fuels.get(m.id); if (f) f(m.list || []); return; }
    if (m.type === 'ready') return;
    const pr = this.probes && this.probes.get(m.id);
    if (pr) {
      if (m.type !== 'naviRoute') return;
      this.probes.delete(m.id); clearTimeout(pr.t);
      if (!m.ok) { pr.reject(new Error(m.error || 'Keine Route gefunden')); return; }
      const r = m.result, n = r.pts.length;
      const end = mercToLonLat(r.pts[n - 2], r.pts[n - 1]);
      pr.resolve({ length: r.length, duration: r.duration, end: { lat: end.lat, lon: end.lon }, via: r.via || [] });
      return;
    }
    if (!this.pending || m.id !== this.pending.id) return;
    if (m.type === 'naviProgress') {
      this.prog = m;
      if (this.pending.reason !== 'refine' && this.pending.reason !== 'full') this._changed();
      return;
    }
    if (m.type === 'naviRoute') {
      const { reason, job, rid } = this.pending;
      this.pending = null; this.prog = null;
      if (!m.ok) this._fail(m.error, reason);
      else if (reason !== 'refine') this._setRoute(m.result, reason);
      else if (this.R && this.R.id === rid) this._setRoute(spliceRoute(this.R, job.a, job.b, m.result, job.toEnd), reason);
    }
  }

  _fail(err, reason) {
    if ((reason === 'refine' || reason === 'full') && this.R) { this.R.refineFail = (this.R.refineFail || 0) + 1; this.rfails = (this.rfails || 0) + 1; return; }   // Verfeinerung misslungen: bisherige Route bleibt
    if (this.R && reason === 'off') { this.status = 'active'; this.app.toast('Neuberechnung fehlgeschlagen: ' + err); return; }
    this.R = null; this.ribbon.hide();
    this.status = 'error'; this.msg = err || 'Keine Route gefunden';
    this.app.toast('Navi: ' + this.msg);
    this.speak('Keine Route gefunden', true);
    this._changed();
  }

  _setRoute(res, reason) {
    // refine: dieselbe Route, nur das grobe Stück voraus liegt jetzt genau auf der Straße. Der Wagen behält seine Stelle
    const W = this.app.world, keep = reason === 'refine';
    const R = { ...res, id: ++this.routeSeq, n: res.pts.length / 2, len: res.length, refineFail: 0 };
    this._toWorld(R, W.s);
    // Fahrzeit je Abschnitt (für die Restzeit), Abbiegezeiten anteilig
    R.tcum = new Float64Array(R.segs.length + 1);
    let t = 0;
    for (let i = 0; i < R.segs.length; i++) { R.tcum[i] = t; t += R.segs[i].time; }
    R.tcum[R.segs.length] = t;
    R.tscale = t > 0 ? R.duration / t : 1;
    // Lage der Manöver; schon angesagte Stufen von der alten Route übernehmen
    const old = this.R, was = old ? old.man.map(m => ({ ...m })) : null;
    for (const m of R.man) { const p = this._pointAt(R, m.d); m.wx = p.x; m.wz = p.z; if (!keep || m.said === undefined) m.said = 0; }
    if (old) for (const m of R.man) {
      const o = was.find(q => q.type === m.type && q.side === m.side && Math.hypot(q.wx - m.wx, q.wz - m.wz) < 35);
      if (o) m.said |= o.said || 0;
    }
    this.R = R;
    if (keep) { let i = 0; while (i < R.n - 2 && R.cum[i + 1] < this.pd) i++; this.pi = i; this.si = 0; this.mi = 1; }
    else { this.pd = 0; this.pi = 0; this.si = 0; this.mi = 1; this.offT = 0; this.wrongT = 0; this.edgeT = 0; }
    this.status = 'active'; this.msg = '';
    if (!keep) this.baseLat = Infinity; else this.rfails = 0;
    this._track(0);
    // Beginnt die Route hinter dem Wagen (z. B. im Stand gestartet oder Sackgasse voraus)? → „Bitte wenden“
    if (!keep) this.turnAround = this._routeDot() < -0.5;
    if (reason === 'new' || reason === 'opts') {
      const via = R.via && R.via.length ? ' über ' + R.via.join(', ') : '';
      this.app.toast(`Route: ${fmtDist(R.len)} · ${fmtDur(R.duration)}${esc(via)}`, 4500);
      const first = R.man[1];
      let next = '';
      if (this.turnAround) next = ' Bitte wenden.';
      else if (first && first.type !== 'arrive' && first.d < 400) { next = ' ' + this._phrase(first, first.d); first.said |= 3; }
      this.speak(`Die Route ist ${sayLen(R.len)} lang, Fahrzeit ${sayDur(R.duration)}.` + next, true);
    } else if (reason === 'off' || reason === 'jump') {
      this.app.toast('Neue Route: ' + fmtDist(R.len) + ' · ' + fmtDur(R.duration));
      if (this.turnAround) this.speak('Wenn möglich, bitte wenden.');
    }
    this._changed();
  }

  // Ausrichtung des Wagens zur Route an der aktuellen Stelle (1 = in Fahrtrichtung, −1 = entgegen)
  _routeDot() {
    const R = this.R, car = this.app.car;
    const p = this._pointAt(R, this.pd), q = this._pointAt(R, Math.min(R.len, this.pd + 15));
    const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz);
    return l < 1 ? 1 : (car.fx * dx + car.fz * dz) / l;
  }

  _toWorld(R, s) {
    R.s = s;
    R.wx = new Float64Array(R.n); R.wz = new Float64Array(R.n);
    for (let i = 0; i < R.n; i++) { R.wx[i] = R.pts[i * 2] * s; R.wz[i] = R.pts[i * 2 + 1] * s; }
    if (R.man) for (const m of R.man) { const p = this._pointAt(R, m.d); m.wx = p.x; m.wz = p.z; }
  }

  _pointAt(R, d) {
    const c = R.cum;
    let lo = 0, hi = R.n - 1;
    if (d <= 0) return { x: R.wx[0], z: R.wz[0] };
    if (d >= c[hi]) return { x: R.wx[hi], z: R.wz[hi] };
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= d) lo = m; else hi = m; }
    const l = c[hi] - c[lo], t = l > 0 ? (d - c[lo]) / l : 0;
    return { x: R.wx[lo] + (R.wx[hi] - R.wx[lo]) * t, z: R.wz[lo] + (R.wz[hi] - R.wz[lo]) * t };
  }

  // ------------------------------------------------------------ Fortschritt
  _track(dt) {
    const R = this.R, car = this.app.car;
    const cum = R.cum;
    let i = this.pi;
    while (i > 0 && cum[i] > this.pd - 60) i--;
    const dMax = this.pd + Math.max(250, Math.abs(car.u) * 4 + 150);
    let best = Infinity, bs = Infinity, bi = this.pi, bd = this.pd;
    // Führt die Route über sich selbst hinweg (Kleeblatt, Wendeschleife, Rückweg auf der Gegenfahrbahn), zählt das Stück in Fahrtrichtung
    // nahe der bisherigen Stelle und nicht einfach die nächste Linie – sonst springt die Anzeige ein ganzes Ohr weiter
    const mv = Math.abs(car.u) > 3 ? Math.sign(car.u) : 0, reach = this.pd + Math.abs(car.u) * dt * 3 + 12;
    for (; i < R.n - 1 && cum[i] <= dMax; i++) {
      const ax = R.wx[i], az = R.wz[i], dx = R.wx[i + 1] - ax, dz = R.wz[i + 1] - az;
      const l2 = dx * dx + dz * dz;
      let t = l2 > 0 ? ((car.x - ax) * dx + (car.z - az) * dz) / l2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(ax + dx * t - car.x, az + dz * t - car.z), q = cum[i] + (cum[i + 1] - cum[i]) * t, dot = mv && l2 > 1e-6 ? (car.fx * dx + car.fz * dz) * mv / Math.sqrt(l2) : 1;
      const s = d + (dot < 0.5 ? (0.5 - dot) * 9 : 0) + Math.max(0, q - reach) * 0.05;
      if (s < bs - 0.01) { bs = s; best = d; bi = i; bd = q; }
    }
    this.lateral = best;
    // Startpunkt abseits der Straße (Parkplatz, Gelände): Abweichung erst ab diesem Abstand zählen
    this.baseLat = Math.min(this.baseLat, best);
    this.pi = bi; this.pd = bd;
    while (this.si < R.segs.length - 1 && R.segs[this.si].d1 < this.pd) this.si++;
    // Fährt der Wagen gegen die Route?
    const sx = R.wx[Math.min(R.n - 1, bi + 1)] - R.wx[bi], sz = R.wz[Math.min(R.n - 1, bi + 1)] - R.wz[bi];
    const sl = Math.hypot(sx, sz) || 1;
    const dot = (car.fx * sx + car.fz * sz) / sl;
    const v = Math.abs(car.u);
    const limit = Math.max(R.segs[this.si] && R.segs[this.si].cls === 'motorway' ? 45 : 32, this.baseLat + 25);
    this.offT = best > limit ? this.offT + dt : 0;
    this.wrongT = dot * Math.sign(car.u || 1) < -0.6 && v > 4 && best < 40 ? this.wrongT + dt : 0;
  }

  update(dt) {
    const app = this.app;
    if (!this.dest) { if (this.ribbon.mesh.visible || this.ribbon.beacon.visible) this.ribbon.hide(); return; }
    if (this.status === 'waiting' && app.started && !app.pending) this._request('new');
    const R = this.R;
    if (!R || !app.started || app.pending) return;
    if (R.s !== app.world.s) this._toWorld(R, app.world.s);   // Regionswechsel (neuer Maßstab)
    const now = performance.now();
    if (this.status === 'arrived') {
      if (now - this.arrivedT > 7000) this.cancel(true);
      return;
    }
    this._track(dt);
    if (this.turnAround && (this.pd > 60 || this._routeDot() > 0.3)) { this.turnAround = false; this._changed(); }
    const car = app.car;
    // Ankunft
    const n = R.n;
    const remain = R.len - this.pd;
    const dDest = Math.hypot(car.x - R.wx[n - 1], car.z - R.wz[n - 1]);
    if ((remain < 22 && this.lateral < 40) || dDest < 18) { this._arrive(); return; }
    // Weit weg (Teleport) → neu berechnen
    const free = !this.pending || this.pending.reason === 'refine' || this.pending.reason === 'full';   // stille Nachrechnung hält eine echte nicht auf
    if (this.lateral > 1500 && free && now - this.lastReq > 5000) {
      this.app.toast('Route wird neu berechnet …');
      this._request('jump');
      return;
    }
    // Abweichung / Gegenrichtung → neu berechnen
    this._offRoad(dt);
    if ((this.offT > 2.5 || this.wrongT > 3.5 || this.edgeT > 1.6) && free && now - this.lastReq > 6000) {
      this.speak('Route wird neu berechnet', true);
      this.offT = 0; this.wrongT = 0; this.edgeT = 0;
      this._request('off');
    }
    // Grobe Abschnitte voraus durch die genauen Straßen ersetzen, lange bevor der Wagen dort ist
    if (!this.pending && now - (this.lastRefine || 0) > (this.rfails ? 4000 * 2 ** Math.min(4, this.rfails) : 700)) {
      const J = refineJob(R, this.pd, Math.abs(car.u)); if (J && !R.refineFail) this._request('refine', J); else if (J && J.near < 1500) this._request('full');
    }
    this._announce();
  }

  // Fährt der Wagen auf einer Straße, die nicht zur Route gehört und auch nicht gleich wieder auf sie führt (falsche Ausfahrt, Parallelstraße)?
  // Dann rechnet das Navi nach wenigen Metern neu, statt zu warten, bis der Abstand zur Linie groß genug ist
  _offRoad(dt) {
    const car = this.app.car, e = car.onRoad, B = this.ribbon; this.edgeT = this.edgeT || 0;
    if (!e || e.dead || Math.abs(car.u) < 4 || this.lateral < 5 || !B.covers(this.R, this.pd)) { this.edgeT = Math.max(0, this.edgeT - dt); return; }
    if (B.owns(e)) { this.edgeT = 0; return; }
    if (e !== this._offE || this.R.id !== this._offR) { this._offE = e; this._offR = this.R.id; const s = Math.sign(car.u) || 1, p = e.sample(e.len / 2, this._sm || (this._sm = {})); this._offJoin = B.joins(this.app.world.graph, e, (car.fx * p.tx + car.fz * p.tz) * s > 0 ? 1 : -1, 400); }
    this.edgeT = this._offJoin ? Math.max(0, this.edgeT - dt) : this.edgeT + dt;
  }

  renderUpdate(dt) {
    const app = this.app, R = this.R;
    const show = !!(R && this.cfg.ribbon && app.started && !app.pending && (this.status === 'active' || this.status === 'rerouting' || this.status === 'arrived'));
    this.ribbon.update(dt, show ? R : null, this.pd, app.world, app.world.origin, app.car.y, R && R.lht, show);
  }

  _arrive() {
    this.status = 'arrived';
    this.arrivedT = performance.now();
    const m = this.R.man[this.R.man.length - 1];
    const side = m && m.side ? ` Es liegt ${SIDE[m.side]}.` : '';
    this.speak('Sie haben Ihr Ziel erreicht.' + side, true);
    this.app.toast('Ziel erreicht: ' + esc(this.dest.name), 5000);
    this._changed();
  }

  // ------------------------------------------------------------ Ansagen
  _short(m) { return maneuverText({ ...m, onto: '', toward: '' }); }

  _phrase(m, dist) {
    if (m.type === 'arrive') return `${sayDist(dist)} erreichen Sie Ihr Ziel` + (m.side ? `, es liegt ${SIDE[m.side]}` : '') + '.';
    return `${sayDist(dist)} ${lowerLead(m.text)}.`;
  }

  _then(i) {
    const R = this.R, m = R.man[i], m2 = R.man[i + 1];
    if (!m2 || m2.d - m.d > 160) return '';
    if (m2.type === 'arrive') return ' Danach erreichen Sie Ihr Ziel.';
    return ` Dann ${lowerLead(this._short(m2))}.`;
  }

  _announce() {
    if (this.turnAround) return;   // erst wenden, dann die nächste Anweisung
    const R = this.R, car = this.app.car;
    while (this.mi < R.man.length - 1 && R.man[this.mi].d < this.pd + 2) this.mi++;
    const m = R.man[this.mi];
    if (!m) return;
    const v = Math.max(8, Math.abs(car.u));
    const dist = m.d - this.pd;
    const farD = clamp(v * 28, 250, 2000), nearD = clamp(v * 9, 80, 500), nowD = clamp(v * 2.4, 22, 110);
    const gap = Math.min(150, v * 4);   // Mindestabstand zwischen Vor- und Nahansage
    if (m.type === 'arrive') {
      if (dist <= nearD && !(m.said & 2)) { m.said |= 3; this.speak(this._phrase(m, dist)); }
      else if (dist <= farD && dist > nearD + gap && !(m.said & 1)) { m.said |= 1; this.speak(this._phrase(m, dist)); }
      return;
    }
    if (dist <= nowD) { if (!(m.said & 4)) { m.said |= 7; this.speak('Jetzt ' + lowerLead(this._short(m)) + '.' + this._then(this.mi), true); } }
    else if (dist <= nearD) { if (!(m.said & 2)) { m.said |= 3; this.speak(this._phrase(m, dist) + this._then(this.mi)); } }
    else if (dist <= farD && dist > nearD + gap) { if (!(m.said & 1)) { m.said |= 1; this.speak(this._phrase(m, dist)); } }
  }

  speak(text, urgent) {
    if (!this.cfg.voice || this.app.audio.muted) return;
    const S = typeof window !== 'undefined' && window.speechSynthesis;
    if (!S || typeof SpeechSynthesisUtterance === 'undefined') return;
    try {
      if (urgent) S.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'de-DE'; u.rate = 1.04;
      u.volume = clamp(this.app.settings.volume * 1.1 + 0.15, 0.2, 1);
      const de = S.getVoices().find(x => /^de([-_]|$)/i.test(x.lang));
      if (de) u.voice = de;
      S.speak(u);
    } catch (e) { void e; }
  }

  repeat() {
    if (!this.R || this.status !== 'active') return;
    if (this.turnAround) { this.speak('Bitte wenden.', true); return; }
    const m = this.R.man[this.mi];
    if (m) this.speak(this._phrase(m, m.d - this.pd) + this._then(this.mi), true);
  }

  // ------------------------------------------------------------ Anzeige
  hudInfo(hourNow, timeScale) {
    if (!this.dest) return null;
    const out = { status: this.status, dest: this.dest.name, msg: this.msg };
    if (!this.R || this.status === 'routing' || this.status === 'waiting' || this.status === 'error') {
      const p = this.prog;
      if (p && p.stage === 'tiles' && p.total) out.msg = `Route wird berechnet … Kartendaten ${p.done}/${p.total}`;
      else if (p && (p.stage === 'graph' || p.stage === 'search')) out.msg = 'Route wird berechnet … Wegsuche';
      return out;
    }
    const R = this.R;
    const m = R.man[this.mi] || R.man[R.man.length - 1];
    if (this.turnAround && this.status === 'active') {
      out.next = { type: 'uturn', side: R.lht ? 'right' : 'left', text: 'Bitte wenden', d: -1 };
      out.dist = 0; out.distText = 'Wenden'; out.then = m;
    } else {
      out.next = m; out.dist = Math.max(0, m.d - this.pd);
      const m2 = R.man[this.mi + 1];
      out.then = m2 && m2.d - m.d < 350 ? m2 : null;
    }
    out.remain = Math.max(0, R.len - this.pd);
    const sg = R.segs[this.si];
    const frac = sg ? clamp((this.pd - sg.d0) / Math.max(1, sg.d1 - sg.d0), 0, 1) : 0;
    const used = sg ? R.tcum[this.si] + frac * sg.time : 0;
    out.time = Math.max(0, (R.tcum[R.segs.length] - used) * R.tscale);
    // Ankunft nach Spieluhr: Fahrzeit (Echtzeit) mal Zeitraffer; bei angehaltener Zeit wie Echtzeit
    if (hourNow !== undefined) out.eta = ((hourNow + out.time * (timeScale > 0 ? timeScale : 1) / 3600) % 24 + 24) % 24;
    out.road = sg ? (sg.ref && /^[A-Z]/.test(sg.ref) && (sg.cls === 'motorway' || sg.cls === 'trunk') ? sg.ref : sg.name) : '';
    out.rerouting = !!(this.pending && this.pending.reason !== 'refine' && this.pending.reason !== 'full');
    return out;
  }

  // Für die Minikarte: Routenpunkte ab der aktuellen Position
  mapData() {
    const R = this.R;
    if (!R || this.status === 'arrived') return null;
    return { wx: R.wx, wz: R.wz, i0: this.pi, n: R.n, cum: R.cum, pd: this.pd };
  }
}
