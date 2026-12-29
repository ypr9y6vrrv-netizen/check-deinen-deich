// Wetter: feste Wetterarten mit Kennwerten, weiche Übergänge, Nässe und auf Wunsch wechselndes Wetter
//
// Kennwerte je Wetter:
//  cover    Bedeckung mit Haufenwolken (0..1)      cirrus   Federwolken (0..1)
//  dark     Wolkendicke/-dunkelheit (0..1)         overcast geschlossene Wolkendecke (0..1, dämpft Sonne)
//  mie      Dunst in der Luft (Faktor)             vis      Sichtweite am Boden (km)
//  fogH     Höhe der Nebel-/Dunstschicht (m)       rain     Regenstärke (0..1)
//  storm    Blitze (0..1)                          wind     Wind (0..1)
export const WEATHER_LIST = [
  { key: 'klar', name: 'Klar', short: 'Klar', cover: 0.04, cirrus: 0.18, dark: 0.0, overcast: 0.0, mie: 0.75, vis: 70, fogH: 900, rain: 0, storm: 0, wind: 0.25 },
  { key: 'leicht', name: 'Leicht bewölkt', short: 'Wolkig', cover: 0.4, cirrus: 0.5, dark: 0.05, overcast: 0.0, mie: 1.0, vis: 45, fogH: 900, rain: 0, storm: 0, wind: 0.4 },
  { key: 'bewoelkt', name: 'Bewölkt', short: 'Bedeckt', cover: 0.8, cirrus: 0.25, dark: 0.45, overcast: 0.5, mie: 1.4, vis: 25, fogH: 900, rain: 0, storm: 0, wind: 0.5 },
  { key: 'dunst', name: 'Dunst', short: 'Dunst', cover: 0.3, cirrus: 0.3, dark: 0.15, overcast: 0.12, mie: 4.0, vis: 6, fogH: 700, rain: 0, storm: 0, wind: 0.15 },
  { key: 'nebel', name: 'Nebel', short: 'Nebel', cover: 0.55, cirrus: 0.0, dark: 0.3, overcast: 0.7, mie: 3.0, vis: 0.35, fogH: 160, rain: 0, storm: 0, wind: 0.05 },
  { key: 'regen', name: 'Regen', short: 'Regen', cover: 0.96, cirrus: 0.0, dark: 0.8, overcast: 0.88, mie: 2.2, vis: 6, fogH: 900, rain: 0.6, storm: 0, wind: 0.6 },
  { key: 'gewitter', name: 'Gewitter', short: 'Gewitter', cover: 1.0, cirrus: 0.0, dark: 1.0, overcast: 0.96, mie: 2.6, vis: 3, fogH: 900, rain: 1.0, storm: 1, wind: 0.95 },
  // nur für die Sturmjagd (nicht wählbar): Unterseite der Superzelle außerhalb des Niederschlags
  { key: 'sturm', name: 'Superzelle', short: 'Sturm', cover: 1.0, cirrus: 0.0, dark: 0.92, overcast: 0.86, mie: 1.5, vis: 22, fogH: 900, rain: 0, storm: 0.8, wind: 0.85, hidden: true },
];
export const WEATHER_KEYS = WEATHER_LIST.map(w => w.key);
// Auswahl in Menüs: alle festen Wetter plus „Wechselnd“
export const WEATHER_CHOICES = [...WEATHER_LIST.filter(w => !w.hidden).map(w => [w.key, w.name, w.short]), ['wechselnd', 'Wechselnd', 'Wechselnd'], ['live', 'Live (echtes Wetter)', 'Live']];
export const WEATHER_CHOICE_KEYS = WEATHER_CHOICES.map(w => w[0]);
export const weatherName = (k) => (WEATHER_CHOICES.find(w => w[0] === k) || [k, k])[1];

const FIELDS = ['cover', 'cirrus', 'dark', 'overcast', 'mie', 'vis', 'fogH', 'rain', 'storm', 'wind'];
const byKey = (k) => WEATHER_LIST.find(w => w.key === k) || WEATHER_LIST[1];

// Übergänge beim wechselnden Wetter (Folgewetter mit Gewichten)
const NEXT = {
  klar: [['klar', 3], ['leicht', 4], ['dunst', 1]],
  leicht: [['klar', 2], ['leicht', 3], ['bewoelkt', 3], ['dunst', 1]],
  bewoelkt: [['leicht', 3], ['bewoelkt', 2], ['regen', 3], ['nebel', 1]],
  dunst: [['klar', 2], ['leicht', 3], ['nebel', 1]],
  nebel: [['dunst', 3], ['bewoelkt', 2], ['leicht', 1]],
  regen: [['bewoelkt', 3], ['regen', 2], ['gewitter', 1], ['leicht', 1]],
  gewitter: [['regen', 4], ['bewoelkt', 1]],
};

export class WeatherState {
  constructor() {
    this.choice = 'leicht';          // gewählte Einstellung (auch 'wechselnd')
    this.target = byKey('leicht');   // aktuelles Ziel
    this.cur = {};
    for (const f of FIELDS) this.cur[f] = this.target[f];
    this.wet = 0;                    // Nässe der Straßen (0..1)
    this.nextChange = 0;             // Spielzeit (s) bis zum nächsten Wetterwechsel
    this.seed = 1234567;
  }

  // sofort = ohne Übergang (Start, Teleport)
  set(choice, immediate = false) {
    this.choice = WEATHER_CHOICE_KEYS.includes(choice) || choice === 'sturm' ? choice : 'leicht';
    if (this.choice === 'wechselnd') {
      if (!WEATHER_KEYS.includes(this.target.key)) this.target = byKey('leicht');
      this.nextChange = 600 + this._rnd() * 900;
    } else if (this.choice === 'live') this.target = this.live || this.target;   // bis Daten da sind, bleibt das bisherige
    else this.target = byKey(this.choice);
    if (immediate) {
      for (const f of FIELDS) this.cur[f] = this.target[f];
      this.wet = this.target.rain > 0 ? 0.9 : 0;
    }
  }

  get key() { return this.target.key; }

  setLive(target, immediate = false) { this.live = target; if (this.choice === 'live') this.set('live', immediate); }

  _rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

  // dt in Echtzeit-Sekunden, gdt in Spielzeit-Sekunden (Zeitraffer), sunUp 0..1 (trocknet schneller)
  update(dt, gdt, sunUp = 0) {
    gdt = Math.max(dt, gdt);   // auch bei angehaltener Zeit geht das Wetter weiter
    if (this.choice === 'wechselnd') {
      this.nextChange -= gdt;
      if (this.nextChange <= 0) {
        const opts = NEXT[this.target.key] || NEXT.leicht;
        let sum = 0; for (const o of opts) sum += o[1];
        let r = this._rnd() * sum, k = opts[0][0];
        for (const o of opts) { r -= o[1]; if (r <= 0) { k = o[0]; break; } }
        this.target = byKey(k);
        this.nextChange = (k === 'gewitter' ? 300 : 600) + this._rnd() * 1200;
      }
    }
    // Übergang: ca. 25 s Echtzeit, bei Zeitraffer entsprechend schneller (höchstens 1/s)
    const k = Math.min(1, Math.max(dt / 25, Math.min(1, gdt / 25)));
    const c = this.cur, t = this.target;
    for (const f of FIELDS) {
      if (f === 'vis' || f === 'fogH') c[f] = Math.exp(Math.log(c[f]) + (Math.log(t[f]) - Math.log(c[f])) * k);
      else c[f] += (t[f] - c[f]) * k;
    }
    // Nässe: steigt im Regen in ~1 min, trocknet in ~8 min (Sonne: schneller)
    if (c.rain > 0.05) this.wet = Math.min(1, this.wet + gdt * c.rain / 50);
    else this.wet = Math.max(0, this.wet - gdt / (480 - 240 * sunUp));
    return c;
  }
}
