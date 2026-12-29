// Head-up-Display: Drehzahlmesser, Tacho, Gang, Ladedruck, Assistenzsysteme, Minikarte, Ort/Straße, Uhr, Navi
import { drawManeuver, fmtDist, fmtDur } from '../navi/icons.js';
import { RealHud, drawMarks } from './realhud.js';
const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const LAMP_TIPS = { tc: 'Traktionskontrolle – Taste J', esc: 'ESP (Schleuderschutz) – Taste X', abs: 'ABS – Taste I', lights: 'Licht: Automatik/an/aus – Taste L', mode: 'Getriebe Automatik/manuell – Taste G', limit: 'Geschwindigkeitsbegrenzer – Taste V' };

const el = (tag, cls, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };

const ROAD_COL = { motorway: '#f0a23a', trunk: '#f4c04e', primary: '#f7e27a', secondary: '#e8e8e8', tertiary: '#cfcfcf', minor: '#9a9a9a', service: '#7a7a7a', track: '#8a7458', raceway: '#e24c4c' };

export class HUD {
  constructor(root) {
    this.root = root;
    this.units = 'kmh';
    this.night = false;   // Nachtmodus: dunklere Minikarte
    this.visible = true;
    // Ort/Straße
    this.loc = el('div', 'hud-loc', root);
    this.locShield = el('span', 'shield', this.loc); this.locShield.style.display = 'none';
    this.locRoad = el('span', 'road', this.loc);
    this.locPlace = el('div', 'place', this.loc);
    this.locCoord = el('div', 'coord', this.loc);
    // Uhr
    this.clock = el('div', 'hud-clock', root);
    this.clockTime = el('div', 'time', this.clock);
    this.clockDay = el('div', 'day', this.clock);
    this.clockTraffic = el('div', 'traffic', this.clock);
    this.clockFps = el('div', 'fps', this.clock);
    // Instrumente
    this.inst = el('div', 'hud-inst', root);
    this.tacho = el('canvas', 'tacho', this.inst);
    this.tacho.width = 560; this.tacho.height = 560;
    this.tctx = this.tacho.getContext('2d');
    this.lamps = el('div', 'lamps', this.inst);
    this.lampEls = {};
    for (const [k, t] of [['tc', 'TC'], ['esc', 'ESP'], ['abs', 'ABS'], ['lights', '💡'], ['mode', 'A'], ['limit', 'LIM']]) { this.lampEls[k] = el('span', 'lamp lamp-' + k, this.lamps, t); this.lampEls[k].title = LAMP_TIPS[k]; }
    this.carName = el('div', 'carname', this.inst);
    // Formel 1: Energiespeicher (ERS) mit Leistung, Flügelstellung, Überholmodus
    this.f1 = el('div', 'hud-f1', this.inst);
    this.f1.style.display = 'none';
    const f1Row = el('div', 'f1-row', this.f1);
    this.onErsToggle = null;
    this.f1Lbl = el('span', 'f1-lbl', f1Row, 'ERS');
    this.f1Lbl.title = 'ERS an/aus (Taste H)';
    this.f1Lbl.onclick = () => { if (this.onErsToggle) this.onErsToggle(); };
    this.f1Bar = el('div', 'f1-bar', f1Row); this.f1Fill = el('div', 'f1-fill', this.f1Bar);
    this.f1Pct = el('span', 'f1-pct', f1Row);
    this.f1Txt = el('div', 'f1-txt', this.f1);
    const chips = el('div', 'f1-chips', this.f1);
    this.f1Aero = el('span', 'f1-chip', chips); this.f1Aero.title = 'Aktive Aerodynamik: auf Geraden bei Vollgas flachen die Flügelklappen ab';
    this.f1Ovr = el('span', 'f1-chip ovr', chips, 'OVERTAKE'); this.f1Ovr.title = 'Überholmodus (Leertaste): volle 350 kW bis 337 km/h';
    // Minikarte
    this.mini = el('canvas', 'hud-mini', root);
    this.mini.width = 440; this.mini.height = 440;
    this.mctx = this.mini.getContext('2d');
    // Laden
    this.load = el('div', 'hud-load', root);
    this.loadText = el('div', 'txt', this.load);
    this.loadBar = el('div', 'bar', this.load);
    this.loadFill = el('div', 'fill', this.loadBar);
    // Navi-Anzeige
    this.navi = el('div', 'hud-navi', root);
    this.navi.style.display = 'none';
    const nm = el('div', 'nv-main', this.navi);
    this.nvIcon = el('canvas', 'nv-icon', nm); this.nvIcon.width = this.nvIcon.height = 128;
    const nt = el('div', 'nv-txt', nm);
    this.nvDist = el('div', 'nv-dist', nt);
    this.nvInstr = el('div', 'nv-instr', nt);
    this.nvThen = el('div', 'nv-then', nm);
    el('span', '', this.nvThen, 'Dann');
    this.nvThenIcon = el('canvas', '', this.nvThen); this.nvThenIcon.width = this.nvThenIcon.height = 64;
    this.nvFoot = el('div', 'nv-foot', this.navi);
    this.nvKey = '';
    // ✕: Navi-Ziel löschen. Bekommt keinen Fokus, damit Leertaste (Handbremse) und Enter ihn nicht erneut auslösen.
    this.onNaviClear = null;
    this.nvX = el('button', 'nv-x', this.navi, '✕');
    this.nvX.title = 'Navi-Ziel löschen (Taste Entf)';
    this.nvX.tabIndex = -1;
    this.nvX.addEventListener('mousedown', (e) => e.preventDefault());
    this.nvX.onclick = () => { this.nvX.blur(); if (this.onNaviClear) this.onNaviClear(); };
    this.real = new RealHud(root);   // realistischer Modus
    // Meldungen
    this.toasts = el('div', 'hud-toasts', root);
    // Kamera-/Hilfe-Hinweis
    this.hint = el('div', 'hud-hint', root, 'Esc: Menü · Tab: Navi · M: Karte/Teleport · T: Verkehr an/aus · C: Kamera · R: Zurück auf die Straße');
    setTimeout(() => this.hint.classList.add('fade'), 12000);
    this.frame = 0;
    this.lastSpec = null;
  }

  _nos(n) {
    if (!n) return;
    if (!this.nos) {
      const d = this.nos = document.createElement('div'); d.style.cssText = 'position:absolute;left:50%;bottom:14px;transform:translateX(-50%);width:180px;padding:5px 8px;border-radius:8px;background:rgba(8,12,16,.75);color:#e8eef2;font:600 12px system-ui,sans-serif;text-align:center;pointer-events:none';
      d.innerHTML = '<span></span><div style="height:7px;margin-top:4px;border-radius:4px;background:#26313a;overflow:hidden"><i style="display:block;height:100%;width:0"></i></div>'; this.root.appendChild(d);
    }
    const p = Math.round(n.level * 100), bar = this.nos.querySelector('i');
    this.nos.firstChild.textContent = n.on ? `NO₂ BOOST ${Math.ceil(n.level * 30)} s` : p >= 100 ? 'NO₂ 100 % · Taste ,' : `NO₂ ${p} %`;
    bar.style.width = p + '%'; bar.style.background = n.on ? '#ff7a1a' : p >= 100 ? '#36e27a' : '#36c5ff';
  }

  setVisible(v) { this.visible = v; this.root.style.display = v ? '' : 'none'; }

  toast(msg, ms = 2600) {
    const t = el('div', 'toast', this.toasts, msg);
    setTimeout(() => t.classList.add('out'), ms);
    setTimeout(() => t.remove(), ms + 600);
    while (this.toasts.children.length > 4) this.toasts.firstChild.remove();
  }

  setLoading(show, text, frac) {
    this.load.style.display = show ? '' : 'none';
    if (show) { this.loadText.textContent = text; this.loadFill.style.width = Math.round(Math.max(0, Math.min(1, frac)) * 100) + '%'; }
  }

  update(car, info) {
    this._nos(info.nos);
    this.frame++;
    if (!this.visible) return;
    const spec = car.spec;
    if (spec !== this.lastSpec) { this.lastSpec = spec; this.carName.textContent = spec.maker + ' ' + spec.name; }
    this._drawTacho(car, info); this.real.update(info.real, info.pad);
    if (this.frame % 2 === 0) this._drawMini(car, info);
    if (this.frame % 3 === 0) { this._updateNavi(info.navi, info); this._updateF1(info.f1); }
    if (this.frame % 10 === 0) {
      const L = this.lampEls;
      L.tc.classList.toggle('on', car.tcActive); L.tc.classList.toggle('off', !info.opts.tc);
      L.esc.classList.toggle('on', car.escActive); L.esc.classList.toggle('off', !info.opts.esc);
      L.abs.classList.toggle('on', car.absActive); L.abs.classList.toggle('off', info.opts.abs === false);
      L.lights.classList.toggle('on', info.lights);
      L.mode.textContent = info.opts.autoGear ? 'AUTO' : 'MAN';
      L.limit.classList.toggle('on', !!info.opts.limitKmh || car.limiterHit); L.limit.textContent = info.opts.limitKmh ? 'LIM ' + info.opts.limitKmh : 'LIM';
    }
    if (this.frame % 15 === 0) {
      // Ort
      const r = info.road;
      if (r && (r.ref || r.name)) {
        const ref = r.ref ? r.ref.split(';')[0] : '';
        this.locShield.textContent = ref;
        this.locShield.style.display = ref ? '' : 'none';
        this.locShield.className = 'shield ' + (r.cls === 'motorway' ? 'mw' : r.cls === 'trunk' || r.cls === 'primary' ? 'pr' : 'sc');
        if (/^E ?\d/.test(ref)) this.locShield.className = 'shield eu';
        this.locRoad.textContent = r.name || '';
      } else { this.locShield.style.display = 'none'; this.locRoad.textContent = info.surfaceText || ''; }
      this.locPlace.textContent = info.place || '';
      this.locCoord.textContent = `${info.lat.toFixed(5)}°, ${info.lon.toFixed(5)}° · ${Math.round(car.y)} m ü. NN`;
      // Uhr
      const h = Math.floor(info.hour), m = Math.floor((info.hour - h) * 60);
      this.clockTime.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` + (info.timeScale !== 1 ? `  ×${info.timeScale}` : '');
      this.clockDay.textContent = WEEKDAYS[info.weekday] + ', ' + info.dateText;
      this.clockTraffic.textContent = info.trafficOn ? `Verkehr: ${info.trafficCount} Fahrzeuge` : 'Verkehr: aus';
      this.clockTraffic.classList.toggle('off', !info.trafficOn);
      this.clockFps.textContent = `${info.fps} FPS` + (info.res < 100 ? ` · ${info.res} % Auflösung` : '');
    }
  }

  _updateF1(f) {
    const on = !!f;
    if (on !== this._f1On) { this._f1On = on; this.f1.style.display = on ? '' : 'none'; }
    if (!on) return;
    this.f1.classList.toggle('off', !!f.off);
    this.f1.classList.toggle('secret', !!f.secret);
    this.f1Lbl.textContent = f.off ? 'ERS AUS' : f.secret ? 'ERS ∞' : 'ERS';
    const pct = Math.round(f.soc * 100);
    this.f1Fill.style.width = (f.soc * 100).toFixed(1) + '%';
    this.f1Fill.classList.toggle('low', f.soc < 0.15);
    this.f1Fill.classList.toggle('charge', f.p < -5);
    this.f1Pct.textContent = f.secret ? String(f.secret) : pct + ' %';
    this.f1Txt.textContent = f.off ? 'nur Verbrenner · H schaltet das ERS ein' : f.secret ? `Geheimmodus · MGU-K +${Math.max(0, Math.round(f.p))} kW` : f.p > 5 ? `MGU-K +${Math.round(f.p)} kW` : f.p < -5 ? `Laden ${Math.round(-f.p)} kW` : 'MGU-K bereit';
    const straight = f.aero > 0.5;
    this.f1Aero.textContent = straight ? 'GERADE-MODUS' : 'KURVEN-MODUS';
    this.f1Aero.classList.toggle('on', straight);
    this.f1Ovr.classList.toggle('on', !!f.ovr);
  }

  _updateNavi(n, info) {
    const on = !!n;
    if (on !== this._naviOn) { this._naviOn = on; this.navi.style.display = on ? '' : 'none'; this.root.classList.toggle('navi-on', on); }
    if (!on) return;
    this.navi.classList.toggle('lock', !!info.naviLock);   // im Battle-Rennen gehört das Ziel zum Rennen
    const busy = n.status === 'routing' || n.status === 'waiting' || n.status === 'error' || !n.next;
    this.navi.classList.toggle('busy', busy);
    this.navi.classList.toggle('err', n.status === 'error');
    if (busy) {
      const key = 'b' + n.status;
      if (this.nvKey !== key) { this.nvKey = key; drawManeuver(this.nvIcon.getContext('2d'), { type: n.status === 'error' ? 'uturn' : 'straight' }, 128, n.status === 'error' ? '#ff8b82' : '#9fd8ff'); }
      this.nvDist.textContent = n.status === 'error' ? 'Keine Route' : 'Navi';
      this.nvInstr.textContent = n.msg || '';
      this.nvThen.style.display = 'none';
      this.nvFoot.textContent = 'Ziel: ' + n.dest + (n.status === 'error' ? ' · Tab: Navi-Menü' : '');
      return;
    }
    const m = n.next;
    const key = [m.type, m.mod, m.side, m.exit, m.d].join('|');
    if (this.nvKey !== key) { this.nvKey = key; drawManeuver(this.nvIcon.getContext('2d'), m, 128, '#ffffff'); }
    this.nvDist.textContent = n.status === 'arrived' ? 'Ziel erreicht' : (n.distText || fmtDist(n.dist));
    this.nvInstr.textContent = n.status === 'arrived' ? n.dest : m.text;
    if (n.then && n.status !== 'arrived') {
      this.nvThen.style.display = '';
      const tk = [n.then.type, n.then.mod, n.then.side, n.then.exit].join('|');
      if (this._thenKey !== tk) { this._thenKey = tk; drawManeuver(this.nvThenIcon.getContext('2d'), n.then, 64, '#ffffff'); }
    } else this.nvThen.style.display = 'none';
    if (n.status === 'arrived') { this.nvFoot.textContent = 'Navigation endet gleich'; return; }
    const h = Math.floor(n.eta), mi = Math.floor((n.eta - h) * 60);
    this.nvFoot.textContent = `${fmtDist(n.remain)} · ${fmtDur(n.time)} · Ankunft ${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}` + (n.rerouting ? ' · Neuberechnung …' : '');
    void info;
  }

  _drawTacho(car, info) {
    const c = this.tctx, W = 560, cx = W / 2, cy = W / 2;
    const e = car.spec.engine;
    c.clearRect(0, 0, W, W);
    const ev = e.kind === 'ev';
    const maxRpm = Math.ceil(e.limiter * 1.04 / 1000) * 1000;
    const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
    const ang = (r) => a0 + (a1 - a0) * Math.min(1, r / maxRpm);
    // Hintergrund
    c.beginPath(); c.arc(cx, cy, 262, 0, Math.PI * 2); c.fillStyle = 'rgba(8,10,14,0.72)'; c.fill();
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,0.12)'; c.stroke();
    // Skala
    c.lineWidth = 16; c.lineCap = 'butt';
    c.beginPath(); c.arc(cx, cy, 228, a0, a1); c.strokeStyle = 'rgba(255,255,255,0.1)'; c.stroke();
    if (!ev) { c.beginPath(); c.arc(cx, cy, 228, ang(e.redline), a1); c.strokeStyle = 'rgba(230,40,40,0.75)'; c.stroke(); }
    // Drehzahlbalken
    const rpm = Math.max(0, car.rpm);
    const rr = rpm / e.redline;
    const grad = rr > 0.92 ? '#ff3b30' : rr > 0.8 ? '#ffb020' : '#36c5ff';
    c.beginPath(); c.arc(cx, cy, 228, a0, ang(rpm)); c.strokeStyle = grad; c.stroke();
    // Striche + Zahlen
    const step = maxRpm > 12000 ? 2000 : maxRpm > 3000 ? 1000 : 250;
    c.fillStyle = '#e8edf2'; c.font = '600 26px "Rajdhani", "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let r = 0; r <= maxRpm; r += step) {
      const a = ang(r);
      c.beginPath(); c.moveTo(cx + Math.cos(a) * 205, cy + Math.sin(a) * 205); c.lineTo(cx + Math.cos(a) * 240, cy + Math.sin(a) * 240);
      c.lineWidth = 3; c.strokeStyle = r >= e.redline && !ev ? '#ff4a3d' : '#cfd6dd'; c.stroke();
      const lbl = step >= 1000 ? String(r / 1000) : (r / 1000).toFixed(r % 1000 === 0 ? 0 : 2);
      c.fillText(lbl, cx + Math.cos(a) * 180, cy + Math.sin(a) * 180);
    }
    // Nadel
    const an = ang(rpm);
    c.beginPath(); c.moveTo(cx + Math.cos(an) * 30, cy + Math.sin(an) * 30); c.lineTo(cx + Math.cos(an) * 236, cy + Math.sin(an) * 236);
    c.lineWidth = 5; c.strokeStyle = '#ff4a3d'; c.stroke();
    // Geschwindigkeit
    const v = Math.abs(car.u) * 3.6;
    const sp = this.units === 'mph' ? v / 1.609344 : v;
    c.fillStyle = '#ffffff'; c.font = '700 112px "Rajdhani", "Segoe UI", sans-serif';
    c.fillText(String(Math.round(sp)), cx, cy - 6);
    c.font = '600 26px "Rajdhani", "Segoe UI", sans-serif'; c.fillStyle = '#9aa7b4';
    c.fillText(this.units === 'mph' ? 'mph' : 'km/h', cx, cy + 56);
    c.fillText('× 1000 U/min', cx, cy + 222);
    // Gang
    const g = car.shiftT > 0 ? car.nextGear : car.gear;
    const gtxt = g === -1 ? 'R' : g === 0 ? 'N' : String(g);
    c.font = '700 64px "Rajdhani", "Segoe UI", sans-serif'; c.fillStyle = car.limiterHit ? '#ff3b30' : '#ffd23f';
    c.fillText(ev ? (g === -1 ? 'R' : 'D') : gtxt, cx, cy + 118);
    // Ladedruck
    if (e.turbos > 0) {
      const bar = (car.boost || 0) * e.maxBoost;
      const bw = 150, bx = cx - bw / 2, by = cy + 160;
      c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(bx, by, bw, 10);
      c.fillStyle = '#36c5ff'; c.fillRect(bx, by, bw * Math.min(1, car.boost || 0), 10);
      c.font = '600 22px "Rajdhani", "Segoe UI", sans-serif'; c.fillStyle = '#b8c4cf';
      c.fillText(`Ladedruck ${bar.toFixed(2)} bar`, cx, by + 30);
    } else if (ev) {
      const kw = Math.max(0, car.throttle) * Math.min(e.powerKW, (e.peakTorque * rpm * 2 * Math.PI / 60) / 1000);
      c.font = '600 22px "Rajdhani", "Segoe UI", sans-serif'; c.fillStyle = '#b8c4cf';
      c.fillText(`${Math.round(kw)} kW`, cx, cy + 172);
    }
  }

  _drawMini(car, info) {
    const c = this.mctx, S = 440, R = S / 2;
    const world = info.world, traffic = info.traffic;
    c.save();
    c.clearRect(0, 0, S, S);
    c.beginPath(); c.arc(R, R, R - 4, 0, Math.PI * 2); c.closePath();
    c.fillStyle = this.night ? 'rgba(2,3,5,0.92)' : 'rgba(14,18,24,0.78)'; c.fill();
    c.clip();
    const range = 420 + Math.min(500, car.speed * 6); // Meter bis zum Rand
    const k = (R - 6) / range;
    const rot = car.theta - Math.PI / 2; // Fahrtrichtung oben
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const X = (x, z) => { const dx = (x - car.x) * k, dz = (z - car.z) * k; return [R + dx * cs - dz * sn, R + dx * sn + dz * cs]; };
    c.lineCap = 'round'; c.lineJoin = 'round';
    const order = ['minor', 'service', 'track', 'tertiary', 'secondary', 'primary', 'trunk', 'motorway', 'raceway'];
    const buckets = new Map(order.map(o => [o, []]));
    for (const t of world.tiles.values()) {
      if (t.state !== 'ready' || !t.edges) continue;
      if (t.ox > car.x + range || t.ox + t.size < car.x - range || t.oz > car.z + range || t.oz + t.size < car.z - range) continue;
      for (const e of t.edges) { const b = buckets.get(e.cls); if (b) b.push(e); }
    }
    c.globalAlpha = this.night ? 0.7 : 1;
    for (const cls of order) {
      const list = buckets.get(cls);
      if (!list.length) continue;
      c.strokeStyle = ROAD_COL[cls] || '#888';
      c.lineWidth = Math.max(2, (cls === 'motorway' ? 9 : cls === 'trunk' || cls === 'primary' ? 7 : cls === 'secondary' || cls === 'tertiary' ? 5 : 3) * Math.min(1.4, k * 2.2));
      c.beginPath();
      for (const e of list) {
        const p = e.pts;
        let mx = p[Math.floor(e.n / 2) * 3], mz = p[Math.floor(e.n / 2) * 3 + 2];
        if (Math.abs(mx - car.x) > range + e.len && Math.abs(mz - car.z) > range + e.len) continue;
        const step = e.n > 40 ? 2 : 1;
        let [x0, y0] = X(p[0], p[2]); c.moveTo(x0, y0);
        for (let i = step; i < e.n; i += step) { const [x, y] = X(p[i * 3], p[i * 3 + 2]); c.lineTo(x, y); }
        const [xl, yl] = X(p[(e.n - 1) * 3], p[(e.n - 1) * 3 + 2]); c.lineTo(xl, yl);
        void mx; void mz;
      }
      c.stroke();
    }
    c.globalAlpha = 1;
    // Navi-Route
    const nr = info.naviMap;
    if (nr) {
      const lim = nr.pd + range * 1.6;
      c.beginPath();
      let started = false;
      for (let i = Math.max(0, nr.i0 + 1); i < nr.n && nr.cum[i] <= lim + 200; i++) {
        const [x, y] = X(nr.wx[i], nr.wz[i]);
        if (!started) { const [x0, y0] = X(car.x, car.z); c.moveTo(x0, y0); started = true; }
        c.lineTo(x, y);
      }
      c.lineWidth = 15; c.strokeStyle = 'rgba(10,40,70,0.85)'; c.stroke();
      c.lineWidth = 9; c.strokeStyle = '#3fb5ff'; c.stroke();
      // Ziel
      const [fx, fy] = X(nr.wx[nr.n - 1], nr.wz[nr.n - 1]);
      if (fx > -20 && fy > -20 && fx < S + 20 && fy < S + 20) {
        c.beginPath(); c.arc(fx, fy, 13, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill();
        c.beginPath(); c.arc(fx, fy, 8, 0, Math.PI * 2); c.fillStyle = '#e8344a'; c.fill();
      }
    }
    // Verkehr
    if (traffic && traffic.enabled) {
      c.fillStyle = 'rgba(255,255,255,0.85)';
      for (const v of traffic.vehicles) {
        const [x, y] = X(v.x, v.z);
        if (x < 0 || y < 0 || x > S || y > S) continue;
        c.fillRect(x - 2.5, y - 2.5, 5, 5);
      }
    }
    if (info.marks) drawMarks(c, info.marks, X, S, R);   // realistischer Modus: Tankstellen, Blitzer, Streifenwagen
    // Versteckspiel: Rand des Spielgebiets, außerhalb abgedunkelt
    if (info.zone) {
      const Z = info.zone, [zx, zy] = X(Z.x, Z.z), zr = Z.r * k, col = Z.f > 0 ? '#ff4fb0' : '#8d8bff';
      c.beginPath(); c.rect(0, 0, S, S); c.arc(zx, zy, zr, 0, Math.PI * 2, true); c.fillStyle = 'rgba(120,20,60,0.42)'; c.fill();
      c.beginPath(); c.arc(zx, zy, zr, 0, Math.PI * 2); c.lineWidth = 6; c.strokeStyle = col; c.stroke();
    }
    // Mitspieler im Battle (außerhalb des Kartenkreises am Rand)
    if (info.battle) {
      for (const m of info.battle) {
        let [x, y] = X(m.x, m.z);
        const dx = x - R, dy = y - R, d = Math.hypot(dx, dy), edge = d > R - 16;
        if (edge) { x = R + dx / d * (R - 16); y = R + dy / d * (R - 16); }
        c.beginPath(); c.arc(x, y, edge ? 8 : 11, 0, Math.PI * 2);
        c.fillStyle = m.c; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke();
        if (m.far && edge) {   // angezeigter Spieler außerhalb der Karte: Entfernung danebenschreiben
          c.font = '700 26px "Rajdhani", "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,0.8)'; c.fillStyle = '#fff';
          const t = fmtDist(d / k), tx = R + dx / d * (R - 58), ty = R + dy / d * (R - 46); c.strokeText(t, tx, ty); c.fillText(t, tx, ty);
        }
      }
    }
    // Spieler
    c.translate(R, R);
    c.beginPath(); c.moveTo(0, -16); c.lineTo(11, 12); c.lineTo(0, 6); c.lineTo(-11, 12); c.closePath();
    c.fillStyle = '#ff3b30'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke();
    c.restore();
    // Rand + Norden
    c.beginPath(); c.arc(R, R, R - 4, 0, Math.PI * 2); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,0.25)'; c.stroke();
    const nx = R + Math.sin(rot) * (R - 24), ny = R - Math.cos(rot) * (R - 24);
    c.fillStyle = '#ff5a4f'; c.font = '700 26px "Rajdhani", "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('N', nx, ny);
  }
}

export { WEEKDAYS };
