// Head-up-Display: Drehzahlmesser, Tacho, Gang, Ladedruck, Assistenzsysteme, Minikarte, Ort/Straße, Uhr, Navi
import { ZAHL, icon, label, plain } from './icons.js';
import { drawManeuver, fmtDist, fmtDur } from '../navi/icons.js';
import { JobHud } from './jobhud.js';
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
    // Uhr
    this.clock = el('div', 'hud-clock', root);
    const co = el('div', 'oben', this.clock), cu = el('div', 'oben', this.clock);
    this.clockTime = el('div', 'time', co);
    this.clockDay = el('div', 'day', co);
    this.clockTraffic = el('div', 'traffic', cu);
    this.clockFps = el('div', 'fps', cu);
    this.clockLive = el('div', 'live', this.clock);   // echtes Wetter, nur wenn eingeschaltet
    // Instrumente
    this.inst = el('div', 'hud-inst', root);
    this.tacho = el('canvas', 'tacho', this.inst);
    this.tacho.width = 560; this.tacho.height = 560;
    this.tctx = this.tacho.getContext('2d');
    this.lamps = el('div', 'lamps', this.inst);
    this.lampEls = {};
    for (const [k, t] of [['tc', 'TC'], ['esc', 'ESP'], ['abs', 'ABS'], ['lights', icon('light')], ['mode', 'A'], ['limit', 'LIM']]) { this.lampEls[k] = el('span', 'lamp lamp-' + k, this.lamps, t); this.lampEls[k].title = LAMP_TIPS[k]; }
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
    this.nvX = el('button', 'nv-x', this.navi, icon('x'));
    this.nvX.title = 'Navi-Ziel löschen (Taste Entf)';
    this.nvX.tabIndex = -1;
    this.nvX.addEventListener('mousedown', (e) => e.preventDefault());
    this.nvX.onclick = () => { this.nvX.blur(); if (this.onNaviClear) this.onNaviClear(); };
    this.job = new JobHud(root);   // Frachtauftrag
    this.real = new RealHud(root);   // realistischer Modus
    // Meldungen
    this.toasts = el('div', 'hud-toasts', root);
    // Kamera-/Hilfe-Hinweis
    this.hint = el('div', 'hud-hint', root, [['Esc', 'Menü'], ['Tab', 'Navi'], ['M', 'Karte'], ['C', 'Kamera'], ['R', 'Zurück auf die Straße'], ['Z', 'Zeit & Verkehr']].map(([k, t]) => `<span><kbd>${k}</kbd>${t}</span>`).join(''));
    setTimeout(() => this.hint.classList.add('fade'), 12000);
    this.frame = 0;
    this.lastSpec = null;
  }

  _nos(n) {
    if (!n) return;
    if (!this.nos) {
      this.nos = el('div', 'hud-nos', this.root, '<span></span><div><i></i></div>');
    }
    const p = Math.round(n.level * 100), bar = this.nos.querySelector('i');
    this.nos.classList.toggle('on', n.on); this.nos.classList.toggle('full', !n.on && p >= 100); this.nos.firstChild.textContent = n.on ? `NO₂ BOOST ${Math.ceil(n.level * 30)} s` : p >= 100 ? 'NO₂ 100 % · Taste ,' : `NO₂ ${p} %`;
    bar.style.width = p + '%';
  }

  setVisible(v) { this.visible = v; this.root.style.display = v ? '' : 'none'; }

  toast(msg, ms = 2600) {
    const t = el('div', 'toast', this.toasts, plain(msg));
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
    if (spec !== this.lastSpec) { this.lastSpec = spec; this.carName.textContent = spec.maker + ' ' + spec.name; this.carName.classList.remove('weg'); clearTimeout(this._nameT); this._nameT = setTimeout(() => this.carName.classList.add('weg'), 9000); }   // Name nur kurz nach dem Wechsel
    this._drawTacho(car, info); this.real.update(info.real, info.pad); this.job.update(info.job, info.pad);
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
    if (this.frame % 15 === 1) {
      this.root.classList.add('da');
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
      // Uhr
      const [date, live] = info.dateText.split(' · ');
      this.clockLive.textContent = live || '';
      const h = Math.floor(info.hour), m = Math.floor((info.hour - h) * 60);
      this.clockTime.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` + (info.timeScale !== 1 ? `  ×${info.timeScale}` : '');
      this.clockDay.textContent = WEEKDAYS[info.weekday].slice(0, 2) + ' ' + date.replace(/\d{4}$/, '');
      this.clockTraffic.textContent = info.trafficOn ? `${info.trafficCount} Fahrzeuge` : 'Verkehr aus';
      this.clockTraffic.classList.toggle('off', !info.trafficOn);
      this.clockFps.textContent = `${info.fps} FPS` + (info.res < 100 ? ` · ${info.res} %` : '');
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
    this.f1Aero.textContent = straight ? 'GERADE' : 'KURVE';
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
    const fein = e.limiter < 3000, maxRpm = Math.ceil(e.limiter * 1.04 / (fein ? 500 : 1000)) * (fein ? 500 : 1000);
    const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
    const ang = (r) => a0 + (a1 - a0) * Math.min(1, r / maxRpm);
    // Hintergrund: weicher Schatten statt Scheibe
    if (!this._tachoBg) { const g = this._tachoBg = c.createRadialGradient(cx, cy, 0, cx, cy, 280); g.addColorStop(0, 'rgba(14,17,19,0.74)'); g.addColorStop(0.8, 'rgba(14,17,19,0.6)'); g.addColorStop(1, 'rgba(14,17,19,0)'); }
    c.fillStyle = this._tachoBg; c.fillRect(0, 0, W, W);
    // Skala: schmales Band, roter Bereich, darüber die Drehzahl
    const rB = 244;
    c.lineWidth = 14; c.lineCap = 'round';
    c.beginPath(); c.arc(cx, cy, rB, a0, a1); c.strokeStyle = 'rgba(255,255,255,0.2)'; c.stroke();
    if (!ev) { c.beginPath(); c.arc(cx, cy, rB, ang(e.redline), a1); c.strokeStyle = 'rgba(240,80,85,0.75)'; c.stroke(); }
    const rpm = Math.max(0, car.rpm), rr = rpm / e.redline, an = ang(rpm);
    if (an > a0 + 0.01) { c.beginPath(); c.arc(cx, cy, rB, a0, an); c.strokeStyle = rr > 0.92 ? '#ff4d4f' : rr > 0.8 ? '#ffcc00' : '#ffffff'; c.stroke(); }
    // Zahlen, ohne Striche; bei vielen Stufen nur jede zweite
    let step = maxRpm > 12000 ? 2000 : fein ? 500 : 1000; if (maxRpm / step > 7) step *= 2;
    c.font = `600 37px ${ZAHL}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let r = 0; r <= maxRpm; r += step) {
      const a = ang(r); c.fillStyle = r >= e.redline && !ev ? '#ff8a8c' : '#c6cccd';
      c.fillText(step >= 1000 ? String(r / 1000) : String(r / 1000).replace('.', ','), cx + Math.cos(a) * 205, cy + Math.sin(a) * 205);
    }
    // Geschwindigkeit
    const v = Math.abs(car.u) * 3.6;
    const sp = this.units === 'mph' ? v / 1.609344 : v, sTxt = String(Math.round(sp));
    c.fillStyle = '#ffffff'; c.font = `700 ${sTxt.length > 4 ? 112 : sTxt.length > 3 ? 140 : 168}px ${ZAHL}`;
    c.fillText(sTxt, cx, cy - 22);
    c.font = `600 37px ${ZAHL}`; c.fillStyle = '#c6cccd';
    c.fillText(this.units === 'mph' ? 'mph' : 'km/h', cx, cy + 66);
    // Gang: gelb, rot am Begrenzer
    const g = car.shiftT > 0 ? car.nextGear : car.gear;
    const gtxt = g === -1 ? 'R' : g === 0 ? 'N' : String(g);
    c.font = `700 84px ${ZAHL}`; c.fillStyle = car.limiterHit ? '#ff5a5c' : '#ffcc00';
    c.fillText(ev ? (g === -1 ? 'R' : 'D') : gtxt, cx, cy + 142);
    // Ladedruck (E-Auto: Leistung) als blauer Bogen unten in der Lücke
    const load = ev ? Math.min(1, Math.max(0, car.throttle) * (e.peakTorque * rpm * 2 * Math.PI / 60000) / e.powerKW) : e.turbos > 0 ? Math.min(1, car.boost || 0) : -1;
    if (load >= 0) {
      const b0 = Math.PI * 0.66, b1 = Math.PI * 0.34;
      c.lineWidth = 9;
      c.beginPath(); c.arc(cx, cy, rB, b0, b1, true); c.strokeStyle = 'rgba(255,255,255,0.2)'; c.stroke();
      if (load > 0.02) { c.beginPath(); c.arc(cx, cy, rB, b0, b0 + (b1 - b0) * load, true); c.strokeStyle = '#6fb1f5'; c.stroke(); }
    }
  }

  _drawMini(car, info) {
    const c = this.mctx, S = 440, R = S / 2;
    const world = info.world, traffic = info.traffic;
    c.save();
    c.clearRect(0, 0, S, S);
    c.beginPath(); c.arc(R, R, R - 4, 0, Math.PI * 2); c.closePath();
    c.fillStyle = this.night ? 'rgba(2,3,5,0.92)' : 'rgba(21,24,26,0.84)'; c.fill();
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
          c.font = `700 33px ${ZAHL}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,0.8)'; c.fillStyle = '#fff';
          const t = fmtDist(d / k), tx = R + dx / d * (R - 58), ty = R + dy / d * (R - 46); c.strokeText(t, tx, ty); c.fillText(t, tx, ty);
        }
      }
    }
    // Spieler
    c.translate(R, R); c.scale(1.35, 1.35);
    c.beginPath(); c.moveTo(0, -16); c.lineTo(11, 12); c.lineTo(0, 6); c.lineTo(-11, 12); c.closePath();
    c.fillStyle = '#ffcc00'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#15181a'; c.stroke();
    c.restore();
    // Rand + Norden
    c.beginPath(); c.arc(R, R, R - 4, 0, Math.PI * 2); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,0.16)'; c.stroke();
    const nx = R + Math.sin(rot) * (R - 30), ny = R - Math.cos(rot) * (R - 30);
    c.fillStyle = '#fff'; c.font = `700 34px ${ZAHL}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('N', nx, ny);
  }
}

export { WEEKDAYS };
