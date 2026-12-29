// Live-Wetter: aktuelles Wetter am Fahrzeugort von Open-Meteo (kostenlos, ohne Schlüssel, Daten CC BY 4.0).
// Gesendet werden nur die auf 2 Stellen gerundeten Koordinaten des Autos im Spiel. Neu geholt alle 10 Minuten oder nach 10 km.
const URL_BASE = 'https://api.open-meteo.com/v1/forecast';
const FIELDS = 'temperature_2m,precipitation,weather_code,cloud_cover,cloud_cover_high,visibility,wind_speed_10m';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export function fromMeteo(c) {
  const code = c.weather_code | 0, cover = clamp((c.cloud_cover || 0) / 100, 0, 1), mmh = (c.precipitation || 0) * 4;   // Niederschlag je 15 Minuten
  const fog = code === 45 || code === 48, snow = (code >= 71 && code <= 77) || code === 85 || code === 86, thunder = code >= 95;
  const wet = !snow && ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || thunder);
  const rain = wet ? clamp(Math.sqrt(mmh / 10), code < 60 ? 0.15 : 0.3, 1) : 0;
  let vis = clamp((c.visibility ?? 40000) / 1000, 0.15, 70); if (fog) vis = Math.min(vis, 0.35);
  const overcast = clamp((cover - 0.6) / 0.4, 0, 1) * 0.7 + (rain > 0 || snow ? 0.25 : 0);
  const t = {
    key: thunder ? 'gewitter' : rain > 0 ? 'regen' : fog ? 'nebel' : vis < 8 ? 'dunst' : cover > 0.65 ? 'bewoelkt' : cover > 0.15 ? 'leicht' : 'klar',
    cover, cirrus: clamp((c.cloud_cover_high || 0) / 100, 0, 1) * 0.6 * (1 - overcast), dark: clamp(overcast * 0.5 + rain * 0.5 + (thunder ? 0.3 : 0), 0, 1), overcast: clamp(overcast, 0, 0.96),
    mie: fog ? 3 : vis < 8 ? 3.5 : 0.75 + cover * 0.7, vis, fogH: fog ? 160 : 900, rain, storm: thunder ? 1 : 0, wind: clamp((c.wind_speed_10m || 0) / 60, 0.02, 1),
  };
  const word = thunder ? 'Gewitter' : snow ? 'Schneefall' : rain > 0 ? (code < 60 ? 'Nieselregen' : 'Regen') : fog ? 'Nebel' : cover > 0.85 ? 'bedeckt' : cover > 0.4 ? 'bewölkt' : cover > 0.1 ? 'leicht bewölkt' : 'klar';
  return { target: t, text: `${Math.round(c.temperature_2m)} °C, ${word}, Wind ${Math.round(c.wind_speed_10m)} km/h` };
}

export class LiveWeather {
  constructor(app) { this.app = app; this.text = ''; this.last = null; this.busy = false; this.retry = 0; }
  get active() { return this.app.weather === 'live'; }
  update(dt) {
    if (!this.active) { this.last = null; this.retry = 0; return; }
    const A = this.app, { lat, lon } = A.cache;
    this.retry -= dt; if (this.busy || this.retry > 0 || !A.started || A.pending || !lat) return;
    const L = this.last;
    if (L && Date.now() - L.at < 600000 && Math.hypot(lat - L.lat, (lon - L.lon) * Math.cos(lat * Math.PI / 180)) < 0.09) return;
    this._fetch(lat, lon);
  }
  async _fetch(lat, lon) {
    this.busy = true;
    try {
      const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 8000);
      const res = await fetch(`${URL_BASE}?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=${FIELDS}`, { signal: stop.signal }); clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const w = fromMeteo((await res.json()).current);
      if (!this.active) return;
      const first = !this.last, far = this.last && Math.abs(lat - this.last.lat) + Math.abs(lon - this.last.lon) > 1;
      this.last = { lat, lon, at: Date.now() }; this.text = w.text; this.app.env.wx.setLive(w.target, far);
      if (first || far) this.app.toast('Live-Wetter: ' + w.text + ' (Open-Meteo)', 5000);
    } catch (e) {
      this.retry = 60; if (!this.last) { this.text = 'nicht erreichbar'; this.app.toast('Live-Wetter ist nicht erreichbar – neuer Versuch in 1 Minute. In der Artefakt-Ansicht ist es gesperrt.', 5000); }
    } finally { this.busy = false; }
  }
}
