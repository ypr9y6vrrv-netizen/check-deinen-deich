// Schnellmenü während der Fahrt (Taste Z): Uhrzeit, Wochentag, Zeitraffer, Wetter, Verkehr – ohne Pause
import { WEEKDAYS } from './hud.js';
import { WEATHER_CHOICES } from '../env/weather.js';

const mk = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (parent) parent.appendChild(e); return e; };

export class QuickPanel {
  constructor(app) {
    this.app = app;
    this.btn = mk('button', 'quick-btn', document.body, '⚙ Zeit & Verkehr (Z)');
    this.btn.onclick = () => this.toggle();
    const p = this.el = mk('div', 'quick', document.body);
    p.style.display = 'none';
    const head = mk('div', 'quick-head', p);
    mk('b', '', head, 'Zeit & Verkehr');
    mk('button', 'quick-x', head, '✕').onclick = () => this.toggle(false);
    this.clock = mk('div', 'quick-clock', p);
    this.sl = mk('input', 'slider', p); Object.assign(this.sl, { type: 'range', min: 0, max: 1439, step: 5 });
    this.sl.oninput = () => { app.setTime({ hour: this.sl.value / 60 }); this.refresh(); };
    const row = (label) => { mk('div', 'quick-lbl', p, label); return mk('div', 'seg', p); };
    const days = row('Wochentag');
    this.days = WEEKDAYS.map((d, i) => { const b = mk('button', 'segb', days, d.slice(0, 2)); b.title = d; b.onclick = () => { app.setTime({ weekday: i }); this.refresh(); }; return b; });
    const sp = row('Zeitablauf');
    this.speeds = [[0, 'Stopp'], [1, 'Echt'], [60, '×60'], [600, '×600']].map(([s, n]) => { const b = mk('button', 'segb', sp, n); b.dataset.s = s; b.onclick = () => { app.setTime({ timeScale: s }); this.refresh(); }; return b; });
    const qk = row('Schnellwahl');
    for (const [h, n] of [[6.5, 'Morgen'], [12, 'Mittag'], [18, 'Abend'], [22.5, 'Nacht']]) mk('button', 'segb', qk, n).onclick = () => { app.setTime({ hour: h }); this.refresh(); };
    const wx = row('Wetter');
    wx.classList.add('wrap');
    this.wx = WEATHER_CHOICES.map(([k, , n]) => { const b = mk('button', 'segb', wx, n); b.dataset.k = k; b.onclick = () => { app.setWeather(k); this.refresh(); }; return b; });
    const tr = row('Verkehr');
    this.trBtn = mk('button', 'segb', tr); this.trBtn.onclick = () => { app.setTraffic({ enabled: !app.traffic.enabled }); this.refresh(); };
    const ot = row('ÖPNV');
    this.otBtn = mk('button', 'segb', ot); this.otBtn.onclick = () => { app.setTransit({ enabled: !app.transit.enabled }); this.refresh(); };
    const rl = this.rlRow = row('Realistischer Modus (Tank, Geld, Polizei)');
    this.rlBtn = mk('button', 'segb', rl); this.rlBtn.onclick = () => { app.real.setOn(!app.real.S.on); this.refresh(); };
    mk('div', 'quick-lbl', p, 'Verkehrsdichte');
    this.dens = mk('input', 'slider', p); Object.assign(this.dens, { type: 'range', min: 0.1, max: 2.5, step: 0.05 });
    this.dens.oninput = () => app.setTraffic({ density: +this.dens.value });
    // Tasten im Panel nicht ans Spiel weitergeben (außer Z/Esc)
    for (const inp of [this.sl, this.dens]) inp.addEventListener('keydown', (e) => e.stopPropagation());
    setInterval(() => { if (this.open) this.refresh(true); }, 1000);
  }

  toggle(v = !this.open) {
    if (!this.app.started) return;
    this.open = v;
    this.el.style.display = v ? '' : 'none';
    if (v) this.refresh();
  }

  refresh(soft) {
    const t = this.app.timeInfo();
    const h = Math.floor(t.hour), m = Math.floor((t.hour - h) * 60);
    this.clock.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} · ${WEEKDAYS[t.weekday]}`;
    if (!soft || document.activeElement !== this.sl) this.sl.value = Math.round(t.hour * 60);
    this.days.forEach((b, i) => b.classList.toggle('on', i === t.weekday));
    this.speeds.forEach(b => b.classList.toggle('on', +b.dataset.s === this.app.time.scale));
    this.wx.forEach(b => b.classList.toggle('on', b.dataset.k === this.app.weather));
    this.trBtn.textContent = this.app.traffic.enabled ? 'Verkehr AN' : 'Verkehr AUS';
    this.trBtn.classList.toggle('on', this.app.traffic.enabled);
    if (document.activeElement !== this.dens) this.dens.value = this.app.traffic.density;
    this.rlBtn.textContent = this.app.real.S.on ? 'Modus AN' : 'Modus AUS'; this.rlBtn.classList.toggle('on', this.app.real.S.on);
    this.otBtn.textContent = this.app.transit.enabled ? 'ÖPNV AN' : 'ÖPNV AUS';
    this.otBtn.classList.toggle('on', this.app.transit.enabled);
  }
}
