// Superzelle und Tornado als Rechenmodell (ohne Grafik): Zugbahn, Lebenslauf, Windfeld, Luftdruck, Radarecho.
// Koordinaten: x Ost, z Süd (Meter); Drehung zyklonal (Nordhalbkugel, gegen den Uhrzeigersinn von oben).
// Windfeld: Rankine-Wirbel mit abklingendem Außenbereich, Einströmen zum Kern, dazu die Zuggeschwindigkeit.

// Obere Böengeschwindigkeit je EF-Stufe (mph → m/s), verwendet wird ein typischer Wert aus der Spanne
export const EF = [
  { name: 'EF0', lo: 65, hi: 85, core: 40, inten: 20 }, { name: 'EF1', lo: 86, hi: 110, core: 60, inten: 28 }, { name: 'EF2', lo: 111, hi: 135, core: 90, inten: 37 },
  { name: 'EF3', lo: 136, hi: 165, core: 140, inten: 40 }, { name: 'EF4', lo: 166, hi: 200, core: 220, inten: 50 }, { name: 'EF5', lo: 201, hi: 260, core: 320, inten: 61 },
];
export const efOf = (ms) => { const mph = ms * 2.23694; let k = -1; for (let i = 0; i < EF.length; i++) if (mph >= EF[i].lo) k = i; return k; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export class Storm {
  // x, z: Startort des Tornados; heading: Zugrichtung (Bogenmaß, 0 = Ost, π/2 = Nord); ef: Stufe 0…5
  constructor(x, z, ef, heading = Math.PI / 4, speed = 12, rnd = Math.random) {
    this.rnd = rnd; this.x = x; this.z = z; this.ef = ef; this.heading = heading; this.speed = speed; this.t = 0; this.age = 0;
    // Lebenslauf (s): Trichter senkt sich, reif, zieht sich zum Seil
    this.tForm = 75; this.tMature = 240 + ef * 60 + rnd() * 120; this.tRope = 80; this.wobble = rnd() * 7; this.phase = 'bildet sich';
    this._set();
  }
  get life() { return this.tForm + this.tMature + this.tRope; }
  get dead() { return this.age >= this.life; }
  _set() {
    const a = this.age, E = EF[this.ef];
    const f = smooth(0, this.tForm, a), r = 1 - smooth(this.tForm + this.tMature, this.life, a);
    this.touch = smooth(this.tForm * 0.45, this.tForm, a) * smooth(0, 0.12, r);      // am Boden?
    this.strength = f * (0.35 + 0.65 * r) * smooth(0, 0.1, r);
    this.phase = a < this.tForm * 0.45 ? 'Trichter' : a < this.tForm ? 'Bodenkontakt' : r >= 0.999 ? 'reif' : r > 0.05 ? 'Seilstadium' : 'löst sich auf';
    this.core = E.core * (0.45 + 0.55 * f) * (0.2 + 0.8 * r);                          // Radius des stärksten Winds (m)
    this.vt = E.inten * this.strength * this.touch;                                     // Drehwind am Kernrand (m/s)
    this.rope = 1 - r;
  }
  update(dt) {
    this.t += dt; this.age += dt;
    const h = this.heading + 0.35 * Math.sin(this.t * 0.021 + this.wobble) + this.rope * 1.1;   // Schlenker; beim Auflösen nach links
    const v = this.speed * (1 - 0.5 * this.rope); this.vx = Math.cos(h) * v; this.vz = -Math.sin(h) * v;
    this.x += this.vx * dt; this.z += this.vz * dt; this._set();
  }
  // Wind an (x, z) in Höhe h über Grund (m): o = { x, z, w (aufwärts), speed }
  wind(x, z, h = 2, o = {}) {
    const dx = x - this.x, dz = z - this.z, r = Math.hypot(dx, dz) || 0.01, rc = this.core, ux = dx / r, uz = dz / r;
    const prof = r < rc ? r / rc : Math.pow(rc / r, 0.75);
    let vt = this.vt * prof, vr = -this.vt * 0.45 * (r < rc ? (r / rc) ** 2 : Math.pow(rc / r, 0.9)), w = this.vt * 0.55 * Math.exp(-((r - rc * 0.6) ** 2) / (rc * rc));
    // Saugwirbel in starken Tornados: kleine Zusatzwirbel, die um die Achse kreisen
    if (this.ef >= 3 && r < rc * 1.8) { for (let i = 0; i < 3; i++) { const a = this.t * (this.vt / rc) * 0.5 + i * 2.094, sx = this.x + Math.cos(a) * rc * 0.75, sz = this.z - Math.sin(a) * rc * 0.75, d = Math.hypot(x - sx, z - sz), s = rc * 0.22; if (d < s * 2) { const k = this.vt * 0.28 * Math.exp(-((d - s * 0.6) ** 2) / (s * s * 0.5)); vt += k; w += k * 0.5; } } }
    // Mesozyklone und Einströmung im Umkreis mehrerer Kilometer; Böigkeit
    const inflow = 14 * this.strength * Math.exp(-r / 4000), gust = 1 + 0.12 * Math.sin(this.t * 2.3 + x * 0.05) * Math.sin(this.t * 3.7 + z * 0.043);
    const low = h < 10 ? Math.pow(Math.max(h, 0.5) / 10, 0.08) : 1, adv = Math.exp(-r / (rc * 6 + 300)) * this.touch;
    o.x = (uz * vt + ux * (vr - inflow * smooth(rc, rc * 4, r)) + (this.vx || 0) * adv) * gust * low;
    o.z = (-ux * vt + uz * (vr - inflow * smooth(rc, rc * 4, r)) + (this.vz || 0) * adv) * gust * low;
    // Mesozyklone (starr drehender Kern bis 1,8 km) und Grundströmung aus Südsüdost
    const meso = 20 * this.strength * (r < 1800 ? r / 1800 : Math.pow(1800 / r, 1.2));
    o.x += uz * meso - 2.5 * this.strength; o.z += -ux * meso - 7 * this.strength;
    o.w = w * gust; o.speed = Math.hypot(o.x, o.z); return o;
  }
  // Druckabfall (hPa) gegenüber der Umgebung (Gleichgewicht aus Fliehkraft und Druck)
  drop(x, z) { const r = Math.hypot(x - this.x, z - this.z), rc = this.core, q = 1.1 * this.vt * this.vt / 100; return r < rc ? q * (1 - r * r / (2 * rc * rc)) : q * 0.5 * Math.pow(rc / r, 1.5); }

  // ---------- Radar: Echo (dBZ) und Korrelation ρhv am Ort
  echo(x, z, o = {}) {
    // Lage relativ zum Tornado in Zugrichtung: fwd voraus, left links
    const h = this.heading, dx = x - this.x, dn = -(z - this.z), fwd = dx * Math.cos(h) + dn * Math.sin(h), left = -dx * Math.sin(h) + dn * Math.cos(h), r = Math.hypot(fwd, left);
    const k = smooth(0, this.tForm * 0.7, this.age) * (1 - 0.6 * this.rope);
    const blob = (cf, cl, af, al, peak) => { const q = ((fwd - cf) / af) ** 2 + ((left - cl) / al) ** 2; return q > 6 ? 0 : peak * Math.exp(-q * 0.55); };
    let z1 = Math.max(blob(4200, 2200, 5200, 2800, 55), blob(2100, 2600, 2200, 1800, 63), blob(8500, 3600, 8000, 4000, 38), blob(-600, 2100, 1700, 1400, 50));   // Vorwärtsabwind, Hagelkern, Schleppe
    // Haken: Spiralarm vom hinteren Abwind um den Tornado
    const sweep = (Math.atan2(left, fwd) - 0.3 + Math.PI * 2) % (Math.PI * 2);
    if (sweep > 0.9 && sweep < 4.6) z1 = Math.max(z1, 52 * k * Math.exp(-(((r - (2100 - sweep * 420)) / 330) ** 2)));
    z1 *= 0.45 + 0.55 * k; z1 += 4 * Math.sin(x * 0.011) * Math.sin(z * 0.013) + 2.5 * Math.sin((x + z) * 0.037 + this.t * 0.2);
    let cc = 0.985 - (z1 > 55 ? 0.06 : 0) - 0.01 * Math.abs(Math.sin(x * 0.02));
    // Trümmerball: hohes Echo mit niedriger Korrelation
    if (this.touch > 0.6 && this.ef >= 1) { const d = r / (this.core * 1.6 + 120); if (d < 1.4) { const q = Math.exp(-d * d); z1 = Math.max(z1, (40 + this.ef * 5) * q); cc = Math.min(cc, 0.98 - 0.55 * q); } }
    o.dbz = z1; o.cc = cc; return o;
  }
}
