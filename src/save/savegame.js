// Spielstand im lokalen Speicher des Browsers (localStorage): Position, Fahrzeug, Zeit, Wetter, Licht, Verkehr,
// Kamera, Navi-Ziel und gefahrene Strecke. Automatisch alle 10 s und beim Verlassen der Seite, dazu frei
// benannte Speicherplätze, Schnellspeichern (Strg+S) sowie Export/Import als JSON-Datei.
import { carById, CARS } from '../vehicles/specs.js';
import { OFFLINE, inRegion } from '../offline.js';
import { RAD } from '../shared/geo.js';
import { WEATHER_CHOICE_KEYS } from '../env/weather.js';

const AUTO = 'weltfahrt.spielstand.auto.v1';
const SLOTS = 'weltfahrt.spielstand.plaetze.v1';
const MAX_SLOTS = 12;
const WEATHERS = WEATHER_CHOICE_KEYS;
const num = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
const str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, n) : '');

function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

// Gelesene Daten (auch aus importierten Dateien) prüfen und auf gültige Werte begrenzen
export function cleanState(s) {
  if (!s || typeof s !== 'object' || !s.pos || typeof s.pos !== 'object') return null;
  const lat = num(s.pos.lat, -85, 85, NaN), lon = num(s.pos.lon, -180, 180, NaN);
  if (!isFinite(lat) || !isFinite(lon)) return null;
  const t = s.time && typeof s.time === 'object' ? s.time : {};
  const car = CARS.some(c => c.id === s.car) ? s.car : CARS[0].id;
  const navi = s.navi && typeof s.navi === 'object' && isFinite(s.navi.lat) && isFinite(s.navi.lon)
    ? { name: str(s.navi.name, 80) || 'Ziel', lat: num(s.navi.lat, -85, 85, 0), lon: num(s.navi.lon, -180, 180, 0) } : null;
  return {
    v: 1, t: num(s.t, 0, 1e14, Date.now()),
    pos: { lat, lon, heading: num(s.pos.heading, 0, 360, 0) },
    place: str(s.place, 80), road: str(s.road, 80), car,
    time: { y: Math.round(num(t.y, 1900, 2200, new Date().getFullYear())), mo: Math.round(num(t.mo, 0, 11, 0)), d: Math.round(num(t.d, 1, 31, 1)), hour: num(t.hour, 0, 23.999, 12), scale: [0, 1, 10, 60, 600].includes(t.scale) ? t.scale : 1 },
    weather: WEATHERS.includes(s.weather) ? s.weather : 'leicht',
    lights: ['auto', 'on', 'off'].includes(s.lights) ? s.lights : 'auto',
    traffic: { enabled: s.traffic ? s.traffic.enabled !== false : true, density: num(s.traffic && s.traffic.density, 0.1, 2.5, 1), max: Math.round(num(s.traffic && s.traffic.max, 20, 220, 140)) },
    cam: Math.round(num(s.cam, 0, 9, 0)),
    navi, odo: num(s.odo, 0, 1e10, 0),
  };
}

export class SaveGame {
  constructor(app) {
    this.app = app;
    this.timer = 0;
    this.lastAuto = 0;
    this.available = lsSet('weltfahrt.test', '1');
    // Im claude.ai-Artefakt laufen Downloads nur über die Fähigkeit „downloads“ (vorab holen, damit der Klick sie direkt nutzt)
    this.dl = null;
    if (typeof window !== 'undefined' && window.claude && typeof window.claude.use === 'function') window.claude.use('downloads').then(d => { this.dl = d; }, () => {});
    const flush = () => { if (document.visibilityState === 'hidden') this.autosave(); };
    document.addEventListener('visibilitychange', flush);
    addEventListener('pagehide', () => this.autosave());
  }

  // Darf gerade gespeichert werden? (nur freie Fahrt, Welt geladen, kein Teleport unterwegs)
  canSave() {
    const a = this.app;
    return a.started && !a.pending && !a.freeze && !(a.battle && a.battle.active) && a.world.s;
  }

  snapshot() {
    if (!this.canSave()) return null;
    const a = this.app, c = a.car;
    const ll = a.world.toLonLat(c.x, c.z);
    const heading = (Math.atan2(Math.cos(c.theta), Math.sin(c.theta)) / RAD + 360) % 360;
    const N = a.navi;
    const road = a.cache.road ? (a.cache.road.name || a.cache.road.ref || '') : '';
    return cleanState({
      v: 1, t: Date.now(),
      pos: { lat: ll.lat, lon: ll.lon, heading },
      place: a.cache.place || '', road, car: a.carId,
      time: { ...a.time }, weather: a.weather, lights: a.lightsMode,
      traffic: { enabled: a.traffic.enabled, density: a.traffic.density, max: a.traffic.maxVehicles },
      cam: a.rig.mode,
      navi: N.dest && N.status !== 'arrived' ? { name: N.dest.name, lat: N.dest.lat, lon: N.dest.lon } : null,
      odo: a.odo || 0,
    });
  }

  // ------------------------------------------------------------ automatisch
  update(dt) {
    this.timer += dt;
    if (this.timer >= 10) { this.timer = 0; this.autosave(); }
  }

  autosave() {
    const s = this.snapshot();
    if (!s) return false;
    if (!lsSet(AUTO, JSON.stringify(s))) return false;
    this.lastAuto = Date.now();
    return true;
  }

  // Navi-Ziel gelöscht: gleich im automatischen Stand vermerken – auch vor dem Losfahren, wenn noch nicht
  // gespeichert werden darf (sonst käme das Ziel beim nächsten Öffnen zurück)
  forgetNavi() {
    if (this.autosave()) return;
    const s = this.loadAuto();
    if (s && s.navi) { s.navi = null; lsSet(AUTO, JSON.stringify(s)); }
  }

  loadAuto() {
    try { return cleanState(JSON.parse(lsGet(AUTO) || 'null')); } catch (e) { return null; }
  }

  // ------------------------------------------------------------ Speicherplätze
  slots() {
    try {
      const l = JSON.parse(lsGet(SLOTS) || '[]');
      return Array.isArray(l) ? l.map(x => x && { id: str(x.id, 40) || String(Math.random()).slice(2, 10), name: str(x.name, 60), st: cleanState(x.st) }).filter(x => x && x.st) : [];
    } catch (e) { return []; }
  }

  _writeSlots(l) { return lsSet(SLOTS, JSON.stringify(l.slice(0, MAX_SLOTS))); }

  defaultName(s) {
    const d = new Date(s.t);
    const p2 = (n) => String(n).padStart(2, '0');
    return `${s.place || s.road || 'Unterwegs'} – ${p2(d.getDate())}.${p2(d.getMonth() + 1)}. ${p2(d.getHours())}:${p2(d.getMinutes())}`;
  }

  // Neuer Platz (oben in der Liste); liefert Fehlermeldung oder null
  saveNew(name) {
    const s = this.snapshot();
    if (!s) return 'Speichern ist erst während der Fahrt möglich.';
    const l = this.slots();
    if (l.length >= MAX_SLOTS) return `Höchstens ${MAX_SLOTS} Spielstände – bitte zuerst einen löschen oder überschreiben.`;
    l.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: str(name, 60) || this.defaultName(s), st: s });
    return this._writeSlots(l) ? null : 'Der lokale Speicher ist voll oder gesperrt.';
  }

  overwrite(id) {
    const s = this.snapshot();
    if (!s) return 'Speichern ist erst während der Fahrt möglich.';
    const l = this.slots();
    const x = l.find(q => q.id === id);
    if (!x) return 'Spielstand nicht gefunden.';
    x.st = s;
    return this._writeSlots(l) ? null : 'Der lokale Speicher ist voll oder gesperrt.';
  }

  quick() {
    const s = this.snapshot();
    if (!s) return 'Speichern ist erst während der Fahrt möglich.';
    const l = this.slots().filter(q => q.id !== 'quick');
    l.unshift({ id: 'quick', name: 'Schnellspeicherung', st: s });
    this.autosave();
    return this._writeSlots(l) ? null : 'Der lokale Speicher ist voll oder gesperrt.';
  }

  rename(id, name) {
    const l = this.slots();
    const x = l.find(q => q.id === id);
    if (x && str(name, 60)) { x.name = str(name, 60); this._writeSlots(l); }
  }

  remove(id) { this._writeSlots(this.slots().filter(q => q.id !== id)); }

  // ------------------------------------------------------------ Laden
  // Stand übernehmen: vor dem Start wird nur der Startpunkt gesetzt, während der Fahrt wird teleportiert
  apply(raw, opts = {}) {
    const s = cleanState(raw);
    if (!s) return 'Der Spielstand ist beschädigt.';
    const a = this.app;
    if (OFFLINE && !inRegion(s.pos.lat, s.pos.lon)) return 'Dieser Spielstand liegt außerhalb des Kartenausschnitts ' + OFFLINE.name + '.';
    if (s.car !== a.carId) a.selectCar(s.car, true);
    Object.assign(a.time, s.time);
    a.setWeather(s.weather, true);
    a.lightsMode = s.lights;
    a.traffic.enabled = s.traffic.enabled; a.traffic.density = s.traffic.density; a.traffic.maxVehicles = s.traffic.max;
    a.traffic.spawnTimer = 0;
    a.rig.set(s.cam);
    a.odo = s.odo;
    const place = { name: s.place || s.road || 'Letzter Stand', lat: s.pos.lat, lon: s.pos.lon, heading: s.pos.heading, road: 'any', saved: true };
    if (s.navi) a.navi.setDestination(s.navi); else a.navi.cancel(true);
    if (a.started && !opts.boot) a.teleport(place);
    else a.lastPlace = place;
    return null;
  }

  // ------------------------------------------------------------ Datei
  // Liefert den Dateinamen (Promise); im Artefakt über claude.ai (mit Bestätigung durch den Betrachter)
  exportFile() {
    const data = { app: 'weltfahrt', typ: 'spielstaende', v: 1, erstellt: new Date().toISOString(), aktuell: this.snapshot() || this.loadAuto(), plaetze: this.slots() };
    const text = JSON.stringify(data, null, 1);
    const d = new Date(), p2 = (n) => String(n).padStart(2, '0');
    const name = `weltfahrt-spielstand-${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}.json`;
    if (this.dl) {
      return this.dl.save({ filename: name, data: text }).then(() => name, (e) => {
        throw new Error(e && e.code === 'declined' ? 'Export abgebrochen' : e && e.code === 'rate_limited' ? 'Bitte kurz warten und noch einmal versuchen' : 'Export ist hier nicht möglich');
      });
    }
    if (typeof window !== 'undefined' && window.claude && window.claude.use) return Promise.reject(new Error('Export ist in dieser Ansicht nicht möglich'));
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = name;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return Promise.resolve(name);
  }

  // Liefert { added, current } oder wirft eine Fehlermeldung
  async importFile(file) {
    if (!file) throw new Error('Keine Datei gewählt.');
    if (file.size > 2e6) throw new Error('Die Datei ist zu groß für einen Spielstand.');
    let data;
    try { data = JSON.parse(await file.text()); } catch (e) { throw new Error('Keine gültige Spielstand-Datei (JSON).'); }
    if (!data || typeof data !== 'object') throw new Error('Keine gültige Spielstand-Datei.');
    const list = Array.isArray(data.plaetze) ? data.plaetze : cleanState(data) ? [{ name: 'Importiert', st: data }] : [];
    const have = this.slots();
    let added = 0;
    for (const x of list) {
      const st = cleanState(x && x.st);
      if (!st || have.length >= MAX_SLOTS) continue;
      if (have.some(q => q.st.t === st.t && q.st.pos.lat === st.pos.lat)) continue;   // schon vorhanden
      have.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: str(x.name, 60) || this.defaultName(st), st });
      added++;
    }
    this._writeSlots(have);
    const current = cleanState(data.aktuell);
    if (!added && !current) throw new Error('In der Datei wurde kein Spielstand gefunden.');
    return { added, current };
  }
}

export function describeState(s) {
  const car = carById(s.car);
  const d = new Date(s.t), p2 = (n) => String(n).padStart(2, '0');
  const km = s.odo / 1000;
  return {
    where: [s.road, s.place].filter((x, i, a) => x && a.indexOf(x) === i).join(', ') || `${s.pos.lat.toFixed(4)}, ${s.pos.lon.toFixed(4)}`,
    car: `${car.maker} ${car.name}`,
    when: `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`,
    odo: km >= 10 ? `${Math.round(km).toLocaleString('de-DE')} km` : `${km.toLocaleString('de-DE', { maximumFractionDigits: 1 })} km`,
    clock: `${p2(Math.floor(s.time.hour))}:${p2(Math.floor((s.time.hour % 1) * 60))} Uhr`,
  };
}
