// Wetter-App im Menü: alles zum Standort des Autos.
// Quellen (ohne Schlüssel): Open-Meteo (aktuell, Vorhersage, Luft, Pollen), RainViewer (Radar der letzten 2 Stunden),
// Bright Sky (amtliche DWD-Warnungen, nur Deutschland). Gesendet werden nur die gerundeten Koordinaten des Autos.
import maplibregl from 'maplibre-gl';
import { OFFLINE } from '../offline.js';

const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (parent) parent.appendChild(e); return e; };
const num = (v, d = 0) => v == null || !isFinite(v) ? '–' : (Math.round(v * 10 ** d) / 10 ** d + 0).toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: d });
const get = async (url) => { const stop = new AbortController(), t = setTimeout(() => stop.abort(), 10000); try { const r = await fetch(url, { signal: stop.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); } };
const DIRS = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
export const wmo = (c, day = 1) => c === 0 ? [day ? '☀️' : '🌙', 'Klar'] : c <= 2 ? [day ? '🌤️' : '☁️', c === 1 ? 'Überwiegend klar' : 'Teils bewölkt'] : c === 3 ? ['☁️', 'Bedeckt'] : c <= 48 ? ['🌫️', 'Nebel'] : c <= 57 ? ['🌦️', 'Nieselregen'] : c <= 67 ? ['🌧️', c >= 66 ? 'Gefrierender Regen' : 'Regen'] : c <= 77 ? ['🌨️', 'Schneefall'] : c <= 82 ? ['🌦️', 'Regenschauer'] : c <= 86 ? ['🌨️', 'Schneeschauer'] : ['⛈️', 'Gewitter'];
const AQI = (v) => v == null ? '–' : v <= 20 ? 'gut' : v <= 40 ? 'ordentlich' : v <= 60 ? 'mäßig' : v <= 80 ? 'schlecht' : v <= 100 ? 'sehr schlecht' : 'extrem schlecht';

const CSS = `.pane-meteo>.wxa{max-width:1000px}
.wxa h3{margin:16px 0 8px}.wxa-head{display:flex;gap:16px;align-items:center;flex-wrap:wrap}.wxa-temp{font-size:52px;font-weight:800;line-height:1}.wxa-ico{font-size:52px}
.wxa-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}.wxa-card{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:8px 10px}.wxa-card span{display:block;font-size:12px;color:var(--muted)}.wxa-card b{font-size:17px}
.wxa-hours{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px}.wxa-hour{flex:0 0 66px;text-align:center;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:6px 2px;font-size:13px}.wxa-hour i{display:block;font-style:normal;font-size:22px}.wxa-hour small{color:#6cc8ff;display:block}
.wxa-day{display:grid;grid-template-columns:90px 34px 1fr 100px 130px;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid var(--line);font-size:14px}
.wxa-bars{display:flex;align-items:flex-end;gap:3px;height:56px}.wxa-bars div{flex:1;background:#36a5ff;min-height:2px;border-radius:2px 2px 0 0}
.wxa-alert{border-left:4px solid #f59e0b;background:var(--panel);padding:8px 10px;margin-bottom:6px;border-radius:0 8px 8px 0}
.wxa-map{height:340px;border-radius:10px;overflow:hidden}.wxa-ctl{display:flex;gap:10px;align-items:center;margin-top:6px}.wxa-ctl input{flex:1}
@media(max-width:700px){.wxa-day{grid-template-columns:70px 30px 1fr 90px}.wxa-day span:last-child{display:none}}`;

export class WeatherApp {
  constructor(app, pane) {
    this.app = app; this.pane = pane; this.at = null; this.map = null; this.frames = []; this.i = 0; this.play = true;
    el('style', '', document.head, CSS);
    const p = this.root = el('div', 'wxa', pane);
    const top = el('div', 'wxa-ctl', p); this.title = el('div', 'muted', top, 'Wetter am Standort des Autos'); this.title.style.flex = '1';
    el('button', 'btn', top, '↻ Aktualisieren').onclick = () => this.refresh(true);
    this.now = el('div', '', p); this.alerts = el('div', '', p); this.soon = el('div', '', p);
    this.radarBox = el('div', '', p); this.hours = el('div', '', p); this.days = el('div', '', p); this.air = el('div', '', p);
    el('div', 'muted', p, 'Quellen: Open-Meteo.com (Modellwerte, CC BY 4.0) · Radar: RainViewer.com · Warnungen: Deutscher Wetterdienst über Bright Sky. Gesendet werden die gerundeten Koordinaten des Autos.').style.marginTop = '14px';
  }

  // beim Öffnen des Reiters: neu laden, wenn die Daten älter als 5 Minuten sind oder das Auto 3 km weiter ist
  refresh(force) {
    const pos = this.app.position();
    if (!pos) { this.title.textContent = 'Sobald das Auto irgendwo steht, erscheint hier das Wetter.'; return; }
    this.title.textContent = `Standort des Autos: ${this.app.cache.place || ''} (${num(pos.lat, 3)}°, ${num(pos.lon, 3)}°)`;
    const a = this.at;
    if (!force && a && Date.now() - a.t < 300000 && Math.hypot(pos.lat - a.lat, pos.lon - a.lon) < 0.03) { if (this.map) this.map.resize(); return; }
    this.at = { t: Date.now(), lat: pos.lat, lon: pos.lon };
    this._load(pos.lat.toFixed(2), pos.lon.toFixed(2), pos);
  }

  async _load(lat, lon, pos) {
    const at = this.at, q = `latitude=${lat}&longitude=${lon}`;
    this.now.textContent = 'Lade Wetterdaten …';
    for (const e of [this.alerts, this.soon, this.hours, this.days, this.air]) e.textContent = '';
    this._radar(pos);
    const part = (url, show, fail) => get(url).then(d => { if (at === this.at) show(d); }).catch(() => { if (at === this.at && fail) fail(); });
    await Promise.all([
      part(`https://api.open-meteo.com/v1/forecast?${q}&timezone=auto&forecast_days=10&forecast_hours=24&forecast_minutely_15=8` +
        '&current=temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m,visibility,uv_index,is_day' +
        '&minutely_15=precipitation&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,is_day' +
        '&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,precipitation_probability_max,wind_gusts_10m_max,uv_index_max',
        d => this._forecast(d), () => { this.now.textContent = 'Die Wetterdaten sind nicht erreichbar (keine Internetverbindung, oder diese Ansicht sperrt fremde Server).'; this.at = null; }),
      part(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&current=european_aqi,pm10,pm2_5,ozone,nitrogen_dioxide,alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,ragweed_pollen`, d => this._air(d)),
      part(`https://api.brightsky.dev/alerts?lat=${lat}&lon=${lon}`, d => this._alerts(d.alerts || [])),
    ]);
  }

  _cards(parent, list) { const g = el('div', 'wxa-grid', parent); for (const [name, value] of list) { const c = el('div', 'wxa-card', g); el('span', '', c, name); el('b', '', c, value); } }

  _forecast(d) {
    const c = d.current, D = d.daily, H = d.hourly, [icon, word] = wmo(c.weather_code, c.is_day);
    this.now.textContent = '';
    const head = el('div', 'wxa-head', this.now); el('div', 'wxa-ico', head, icon); el('div', 'wxa-temp', head, num(c.temperature_2m) + ' °C');
    const t = el('div', '', head); el('b', '', t, word); el('div', 'muted', t, `gefühlt ${num(c.apparent_temperature)} °C · heute ${num(D.temperature_2m_min[0])} bis ${num(D.temperature_2m_max[0])} °C`);
    this._cards(this.now, [
      ['Wind', `${num(c.wind_speed_10m)} km/h ${DIRS[Math.round(c.wind_direction_10m / 45) % 8]}`], ['Böen', `${num(c.wind_gusts_10m)} km/h`], ['Niederschlag', `${num(c.precipitation, 1)} mm`],
      ['Luftfeuchte', `${num(c.relative_humidity_2m)} %`], ['Taupunkt', `${num(c.dew_point_2m)} °C`], ['Luftdruck', `${num(c.pressure_msl)} hPa`], ['Wolken', `${num(c.cloud_cover)} %`],
      ['Sichtweite', c.visibility == null ? '–' : `${num(c.visibility / 1000, 1)} km`], ['UV-Index', num(c.uv_index, 1)], ['Sonnenaufgang', (D.sunrise[0] || '').slice(11) || '–'], ['Sonnenuntergang', (D.sunset[0] || '').slice(11) || '–'],
    ]);
    // Regen in den nächsten 2 Stunden (Viertelstunden)
    const m = d.minutely_15;
    if (m && m.precipitation) {
      el('h3', '', this.soon, 'Regen in den nächsten 2 Stunden');
      const max = Math.max(0.5, ...m.precipitation), bars = el('div', 'wxa-bars', this.soon);
      m.precipitation.forEach((v, i) => { const b = el('div', '', bars); b.style.height = (v / max * 100) + '%'; b.title = `${m.time[i].slice(11)}: ${num(v, 1)} mm`; });
      el('div', 'muted', this.soon, m.precipitation.some(v => v > 0) ? `${m.time[0].slice(11)} bis ${m.time[m.time.length - 1].slice(11)} Uhr, bis ${num(Math.max(...m.precipitation), 1)} mm je Viertelstunde` : 'Kein Regen erwartet');
    }
    el('h3', '', this.hours, 'Nächste 24 Stunden (Ortszeit)');
    const row = el('div', 'wxa-hours', this.hours);
    H.time.forEach((time, i) => { const h = el('div', 'wxa-hour', row); el('div', '', h, time.slice(11)); el('i', '', h, wmo(H.weather_code[i], H.is_day[i])[0]); el('b', '', h, num(H.temperature_2m[i]) + '°'); el('small', '', h, `${num(H.precipitation_probability[i])} %`); el('div', 'muted', h, num(H.wind_speed_10m[i]) + ' km/h'); });
    el('h3', '', this.days, '10-Tage-Vorhersage');
    D.time.forEach((day, i) => {
      const r = el('div', 'wxa-day', this.days), [ico, w] = wmo(D.weather_code[i]);
      el('b', '', r, i === 0 ? 'Heute' : new Date(day + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' })); el('span', '', r, ico).title = w;
      el('span', '', r, `${w} · ${num(D.precipitation_probability_max[i])} %, ${num(D.precipitation_sum[i], 1)} mm`); el('b', '', r, `${num(D.temperature_2m_min[i])}° / ${num(D.temperature_2m_max[i])}°`); el('span', 'muted', r, `Böen ${num(D.wind_gusts_10m_max[i])} · UV ${num(D.uv_index_max[i])}`);
    });
  }

  _air(d) {
    const c = d.current; el('h3', '', this.air, 'Luftqualität und Pollen');
    const list = [['Luftindex (EU)', `${num(c.european_aqi)} – ${AQI(c.european_aqi)}`], ['Feinstaub PM2,5', `${num(c.pm2_5, 1)} µg/m³`], ['Feinstaub PM10', `${num(c.pm10, 1)} µg/m³`], ['Ozon', `${num(c.ozone)} µg/m³`], ['Stickstoffdioxid', `${num(c.nitrogen_dioxide)} µg/m³`]];
    for (const [k, name] of [['alder_pollen', 'Erle'], ['birch_pollen', 'Birke'], ['grass_pollen', 'Gräser'], ['mugwort_pollen', 'Beifuß'], ['ragweed_pollen', 'Ambrosia']]) if (c[k] != null) list.push(['Pollen ' + name, `${num(c[k], 1)} /m³`]);
    this._cards(this.air, list);
  }

  // Texte kommen von außen: nur als Text einsetzen
  _alerts(list) {
    el('h3', '', this.alerts, 'Amtliche Warnungen (Deutschland)');
    if (!list.length) { el('div', 'muted', this.alerts, 'Derzeit keine Warnung für diesen Ort.'); return; }
    for (const a of list.slice(0, 6)) { const b = el('div', 'wxa-alert', this.alerts); el('b', '', b, a.headline_de || a.event_de || 'Warnung'); el('div', 'muted', b, a.description_de || ''); if (a.expires) el('div', 'muted', b, 'gültig bis ' + new Date(a.expires).toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' })); }
  }

  // ---------- Radarkarte mit den Bildern der letzten 2 Stunden
  async _radar(pos) {
    if (!this.mapEl) {
      el('h3', '', this.radarBox, 'Regenradar (letzte 2 Stunden)');
      this.mapEl = el('div', 'wxa-map', this.radarBox); const ctl = el('div', 'wxa-ctl', this.radarBox);
      this.playBtn = el('button', 'btn', ctl, '❚❚'); this.playBtn.onclick = () => { this.play = !this.play; this.playBtn.textContent = this.play ? '❚❚' : '▶'; };
      this.slider = el('input', 'slider', ctl); this.slider.type = 'range'; this.slider.min = 0; this.slider.oninput = () => { this.play = false; this.playBtn.textContent = '▶'; this._frame(+this.slider.value); };
      this.stamp = el('span', 'muted', ctl);
    }
    if (OFFLINE) { this.mapEl.textContent = 'Das Radar braucht Internet und ist in der Einzeldatei nicht enthalten.'; return; }
    try {
      if (!this.map) {
        this.map = new maplibregl.Map({ container: this.mapEl, style: 'https://tiles.openfreemap.org/styles/liberty', center: [pos.lon, pos.lat], zoom: 6.5, minZoom: 2, maxZoom: 10, attributionControl: { compact: true } });
        this.map.addControl(new maplibregl.NavigationControl(), 'top-right');
        this.car = new maplibregl.Marker({ color: '#ff3b30' }).setLngLat([pos.lon, pos.lat]).addTo(this.map);
        this.ready = new Promise(res => this.map.once('load', res));
        this.timer = setInterval(() => { if (this.play && this.frames.length && this.pane.offsetParent) this._frame((this.i + 1) % this.frames.length); }, 700);
      } else { this.map.resize(); this.map.jumpTo({ center: [pos.lon, pos.lat] }); this.car.setLngLat([pos.lon, pos.lat]); }
      const [d] = await Promise.all([get('https://api.rainviewer.com/public/weather-maps.json'), this.ready]);
      for (const f of this.frames) { this.map.removeLayer(f.id); this.map.removeSource(f.id); }
      this.frames = (d.radar.past || []).map(f => ({ id: 'radar' + f.time, time: f.time, url: `${d.host}${f.path}/256/{z}/{x}/{y}/2/1_1.png` }));
      for (const f of this.frames) { this.map.addSource(f.id, { type: 'raster', tiles: [f.url], tileSize: 256, maxzoom: 7, attribution: 'RainViewer' }); this.map.addLayer({ id: f.id, type: 'raster', source: f.id, paint: { 'raster-opacity': 0, 'raster-fade-duration': 0 } }); }
      this.slider.max = Math.max(0, this.frames.length - 1); this._frame(this.frames.length - 1);
    } catch (e) { this.stamp.textContent = 'Radar nicht erreichbar'; }
  }

  _frame(i) {
    const f = this.frames[i]; if (!f) return; this.i = i; this.slider.value = i;
    this.frames.forEach((g, k) => this.map.setPaintProperty(g.id, 'raster-opacity', k === i ? 0.75 : 0));
    this.stamp.textContent = new Date(f.time * 1000).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
  }
}
