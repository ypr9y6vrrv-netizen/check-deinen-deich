// Battle: gemeinsame Hilfen für Steuerung und Oberfläche
import { PRESETS } from '../ui/places.js';
import { OFFLINE } from '../offline.js';
import { WEATHER_CHOICES } from '../env/weather.js';

export const TIMES = [[24, 'Echte Uhrzeit'], [7.5, 'Morgen (7:30)'], [13, 'Mittag (13:00)'], [19.5, 'Abend (19:30)'], [23, 'Nacht (23:00)']];
export const WEATHER = WEATHER_CHOICES.map(([k, n]) => [k, n]);
export const DISTS = [[2000, 'Zufällig, kurz (≈ 2 km)'], [5000, 'Zufällig, mittel (≈ 5 km)'], [10000, 'Zufällig, lang (≈ 10 km)']];

export function startPlaces() { return OFFLINE ? OFFLINE.presets : PRESETS.filter(p => !p.car); }

export function fmtTime(ms) {
  if (!(ms > 0)) return '–';
  const t = ms / 1000, m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0').replace('.', ',')}`;
}

export function escHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

export function airDist(a, b) {
  const k = Math.cos(((a[0] + b[0]) / 2) * Math.PI / 180);
  return Math.hypot((b[0] - a[0]) * 111320, (b[1] - a[1]) * 111320 * k);
}
