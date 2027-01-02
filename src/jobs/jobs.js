// Auftragsmodus für die Lkw: Frachtbörse, Abholen, Fahren, Abliefern, Lohn und Fahrerstufe. Firmen und Fracht stehen in firmen.js,
// die Ladezone auf der Straße in zone.js, der Menü-Reiter in pane.js, die Anzeige beim Fahren in ui/jobhud.js.
// Ablauf: hin (nur Zugmaschine, zum Absender) → laden → fahrt (Auflieger am Haken, Frist läuft) → abladen → Lieferschein.
// Der Stand liegt im Speicher des Browsers; das Geld ist dasselbe Konto wie im realistischen Modus.
import { carById } from '../vehicles/specs.js';
import { anhaenger, zug } from '../vehicles/anhaenger.js';
import { OFFLINE, inRegion } from '../offline.js';
import { FIRMEN, ORTE, SORTEN, RICHTUNG, firma, luftlinie, versetzt, stufeVon, xpFuer, titel } from './firmen.js';
import { Zone } from './zone.js';

const KEY = 'weltfahrt.auftraege.v1', num = (v, lo, hi, d) => typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d, str = (v, n) => String(v ?? '').slice(0, n);
const pick = (a) => a[Math.floor(Math.random() * a.length)], zw = (a, b) => a + Math.random() * (b - a);
const ort = (q) => q && isFinite(q.lat) && isFinite(q.lon) ? { n: str(q.n, 60), lat: +q.lat, lon: +q.lon } : null;
const PHASE = ['hin', 'laden', 'fahrt', 'abladen'];
// Weite der Aufträge: [Name, Luftlinie von, bis (km)]
export const WEITEN = { nah: ['Nahverkehr', 3, 22], mittel: ['Regional', 22, 110], fern: ['Fernverkehr', 110, 620] };

function load() {
  let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { void e; } const o = { v: 1, xp: 0, n: 0, km: 0, lohn: 0, gut: 0, firmen: {}, lkw: 'actros', weite: 'nah', job: null, log: [] }; if (!s || typeof s !== 'object') return o;
  o.xp = num(s.xp, 0, 1e9, 0); o.n = Math.floor(num(s.n, 0, 1e7, 0)); o.km = num(s.km, 0, 1e8, 0); o.lohn = num(s.lohn, 0, 1e10, 0); o.gut = Math.floor(num(s.gut, 0, 1e7, 0)); if (carById(s.lkw).truck) o.lkw = carById(s.lkw).id; if (WEITEN[s.weite] && !OFFLINE) o.weite = s.weite;
  if (s.firmen && typeof s.firmen === 'object') for (const f of FIRMEN) if (s.firmen[f.id]) o.firmen[f.id] = Math.floor(num(s.firmen[f.id], 0, 1e6, 0));
  const j = s.job, von = j && ort(j.von), nach = j && ort(j.nach);
  if (von && nach) { const f = FIRMEN.find(q => q.id === j.f), c = f && f.fracht.find(q => q.n === j.fracht); if (c) o.job = { f: f.id, fracht: c.n, t: num(j.t, 1, 60, 15), von, nach, ph: PHASE.includes(j.ph) ? j.ph : 'hin', km: num(j.km, 0.3, 3000, 5), lohn: num(j.lohn, 0, 1e6, 100), eilig: j.eilig === true, frist: num(j.frist, 60, 2e5, 900), rest: num(j.rest, -2e5, 2e5, 900), dmg: num(j.dmg, 0, 100, 0), gefahren: num(j.gefahren, 0, 1e5, 0), sofort: j.sofort === true }; }
  if (o.job && o.job.ph === 'laden') o.job.ph = 'hin'; if (o.job && o.job.ph === 'abladen') o.job.ph = 'fahrt';
  if (Array.isArray(s.log)) o.log = s.log.slice(0, 10).filter(q => q && typeof q === 'object').map(q => ({ t: num(q.t, 0, 1e14, 0), text: str(q.text, 120), eur: num(q.eur, -1e6, 1e6, 0) }));
  return o;
}

export class Jobs {
  constructor(app) {
    this.app = app; this.S = load(); this.markt = []; this.marktAt = null; this.solo = false; this.busy = false; this.t = 0; this.timer = 0; this.saveT = 5; this.result = null; this.note = null; this.navi = ''; this.cool = 0; this.at = null; this.zone = null; this.tickT = 0;
    addEventListener('pagehide', () => this.save());
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.S)); } catch (e) { void e; } }
  get job() { return this.S.job; }
  get stufe() { return stufeVon(this.S.xp); }
  get stand() { const n = this.stufe, a = xpFuer(n), b = xpFuer(n + 1); return { n, titel: titel(n), f: (this.S.xp - a) / (b - a), rest: Math.ceil(b - this.S.xp) }; }
  get konto() { return this.app.real ? this.app.real.S.geld : 0; }
  // Gilt nur im Lkw und nicht im Mehrspieler-Modus; sonst ruht der Auftrag samt Frist
  get live() { const a = this.app; return !!this.S.job && !!a.car.spec.truck && !(a.battle && a.battle.active); }
  cargo(j = this.S.job) { return firma(j.f).fracht.find(c => c.n === j.fracht); }
  // Zug für das Fahrzeugmodell und die Physik (main.js ruft das bei jedem Fahrzeugwechsel)
  rig(spec) {
    if (!spec.truck || (this.app.battle && this.app.battle.active)) return spec; const j = this.S.job; if (!j) return this.solo ? zug(spec, []) : spec; if (j.ph === 'hin' || j.ph === 'laden') return zug(spec, []);
    const f = firma(j.f), c = this.cargo(j); return zug(spec, [anhaenger(c.kind, { farbe: f.farbe, text: [f.name, f.art.toUpperCase().replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE')], schrift: f.schrift, ladung: c.ladung })], j.t * 1000);
  }
  _kuppeln(solo) { this.solo = solo; const a = this.app, y = a.car.theta; a._makeCar(carById(a.carId)); a.car.u = 0; a.car.theta = y; if (a._prev) a._prev.ok = false; a.audio.event({ type: 'kuppeln' }); }

  // ---------------------------------------------------------------- Frachtbörse
  _hier() { return this.app.position() || { lat: 53.55, lon: 9.99 }; }
  // Ort für Absender oder Empfänger in passender Entfernung von p; kennt die Liste keinen, ein Punkt ringsum
  _ort(p, a, b, not) {
    const L = ORTE.filter(o => { if (not && luftlinie(o, not) < Math.min(2, a)) return false; const d = luftlinie(p, o); return d >= a && d <= b && inRegion(o.lat, o.lon, -0.008); }); if (L.length) { const g = L.filter(o => o.gewerbe); const o = g.length && Math.random() < 0.6 ? pick(g) : pick(L); if (o.stadt && b > 22) { const q = versetzt(o, zw(0.8, 2.6), Math.random() * 360); return { n: o.n, ...q }; } return { n: o.n, lat: o.lat, lon: o.lon }; }
    for (let i = 0; i < 24; i++) { const w = Math.random() * 360, d = zw(a, Math.min(b, a * 2.5 + 3)), q = versetzt(p, d, w); if (inRegion(q.lat, q.lon, -0.008)) return { n: this._name(q, d, w), ...q }; } return null;
  }
  // Name eines freien Punktes: nach der nächsten Stadt („München-Süd“), sonst Entfernung und Richtung
  _name(q, d, w) {
    let s = null, m = 14; for (const o of ORTE) if (o.stadt) { const e = luftlinie(o, q); if (e < m) { m = e; s = o; } } if (!s) return `${Math.round(d)} km Richtung ${RICHTUNG[Math.round(w / 45) % 8]}`;
    if (m < 1.2) return s.n + '-Mitte'; const g = Math.atan2((q.lon - s.lon) * Math.cos(q.lat * Math.PI / 180), q.lat - s.lat) * 180 / Math.PI; return `${s.n}-${RICHTUNG[Math.round((g + 360) / 45) % 8]}`;
  }
  lohn(km, c, t, eilig, f) {
    const S = SORTEN[c.sorte], T = carById(this.S.lkw), mal = T.truck && T.truck.trailers.length > 1 ? 2.2 : 1, treu = 1 + Math.min(10, this.S.firmen[f] || 0) * 0.02, st = 1 + (this.stufe - 1) * 0.03;
    return Math.round((160 + km * (4.2 + t * 0.11)) * S.plus * (eilig ? 1.35 : 1) * mal * treu * st / 5) * 5;
  }
  neu(weite = this.S.weite) {
    this.S.weite = weite; const p = this._hier(), [, a, b] = WEITEN[weite], out = [], n = this.stufe; this.marktAt = { lat: p.lat, lon: p.lon, t: Date.now() };
    for (let i = 0; i < 90 && out.length < 9; i++) {
      const f = pick(FIRMEN), c = pick(f.fracht), s = SORTEN[c.sorte].stufe; if (out.filter(q => q.f === f.id).length > 1 || (s > n && (out.filter(q => q.zu).length > 1 || Math.random() < 0.5))) continue;
      const von = this._ort(p, 0.7, OFFLINE ? 11 : 14), nach = von && this._ort(von, a, b, von); if (!von || !nach) continue; const km = luftlinie(von, nach) * 1.32, t = Math.round(zw(c.a, c.b)), eilig = Math.random() < 0.25;
      out.push({ f: f.id, fracht: c.n, t, von, nach, km, eilig, lohn: this.lohn(km, c, t, eilig, f.id), zu: s > n ? s : 0, weg: luftlinie(p, von) * 1.32 });
    }
    this.markt = out.sort((x, y) => (x.zu ? 1 : 0) - (y.zu ? 1 : 0) || x.weg - y.weg); this.save(); return this.markt;
  }
  get alt() { const m = this.marktAt, p = this._hier(); return !m || !this.markt.length || luftlinie(m, p) > 8 || Date.now() - m.t > 25 * 60e3; }

  // Auftrag annehmen; sofort: Lkw steht schon beladen beim Absender (dafür weniger Lohn)
  async annehmen(q, sofort) {
    const a = this.app; if (this.busy || this.S.job || q.zu) return ''; if (a.battle.active) return 'Aufträge gibt es nur beim Fahren allein'; this.busy = true;
    try {
      const p = this._hier(), hin = await a.navi.probe({ lat: p.lat, lon: p.lon }, q.von).catch(() => null), von = hin ? { n: q.von.n, lat: hin.end.lat, lon: hin.end.lon } : q.von, r = await a.navi.probe(von, q.nach); if (r.length < 400) throw new Error('zu kurz');
      const km = r.length / 1000, c = this.cargo(q), zeit = Math.max(km * 36, Math.min(r.duration, km * 120)), frist = Math.round(q.eilig ? zeit * 1.3 + 180 : zeit * 1.75 + 420), lohn = Math.round(this.lohn(km, c, q.t, q.eilig, q.f) * (sofort ? 0.8 : 1) / 5) * 5;
      this.S.job = { f: q.f, fracht: q.fracht, t: q.t, von, nach: { n: q.nach.n, lat: r.end.lat, lon: r.end.lon }, ph: sofort ? 'fahrt' : 'hin', km, lohn, eilig: q.eilig, frist, rest: frist, dmg: 0, gefahren: 0, sofort: !!sofort }; this.navi = ''; this.result = null; this.markt = this.markt.filter(x => x !== q);
      if (a.carId !== this.S.lkw) a.selectCar(this.S.lkw, true); else a._makeCar(carById(a.carId)); this.save();
      if (sofort) await a.teleport({ name: `${firma(q.f).name} · ${von.n}`, lat: von.lat, lon: von.lon, road: 'any' }); else a.closeMenu(); a.audio.event({ type: 'signal', k: 'auftrag' }); return '';
    } catch (e) { console.warn('Auftrag', e); this.markt = this.markt.filter(x => x !== q); return 'Für diesen Auftrag wurde keine Strecke gefunden – bitte einen anderen wählen'; } finally { this.busy = false; }
  }
  abbrechen() {
    const j = this.S.job; if (!j) return; const geladen = j.ph !== 'hin' && j.ph !== 'laden', s = geladen ? Math.round(Math.min(600, j.lohn * 0.25)) : 0; this.S.job = null; if (s) { this._geld(-s); this._log(`Abgebrochen: ${j.fracht}`, -s); } this._raeumen(); if (this.app.car.spec.truck) this._kuppeln(true); this.save();
    this.app.toast(s ? `Auftrag abgebrochen – Vertragsstrafe ${s.toLocaleString('de-DE')} €` : 'Auftrag abgebrochen', 5000);
  }
  _log(text, eur) { this.S.log.unshift({ t: Date.now(), text, eur }); this.S.log.length = Math.min(10, this.S.log.length); }
  _geld(v) { const R = this.app.real; R.S.geld += v; R.pop = { v, t: R.t }; R.save(); }
  _raeumen() { if (this.zone) { this.zone.dispose(); this.zone = null; } this.at = null; this.timer = 0; if (this.app.navi.dest && this.app.navi.dest.name.startsWith('Auftrag:')) this.app.navi.cancel(true); this.navi = ''; }

  // ---------------------------------------------------------------- unterwegs
  get ziel() { const j = this.S.job; return j ? (j.ph === 'hin' || j.ph === 'laden' ? j.von : j.nach) : null; }
  zumZiel() { const z = this.ziel, j = this.S.job; if (!z) return false; this.navi = j.ph; return this.app.navi.setDestination({ name: `Auftrag: ${z.n}`, lat: z.lat, lon: z.lon }, { temp: true }); }
  // Unfall: v = Aufprall in m/s
  hit(v) { const j = this.S.job; if (!this.live || j.ph !== 'fahrt' || v < 1.8 || this.cool > 0) return; this.cool = 1; this._schaden(Math.min(45, (v - 1.2) * 1.7) * SORTEN[this.cargo().sorte].weich, 'Fracht beschädigt'); }
  _schaden(d, text) { const j = this.S.job, b = Math.floor(j.dmg); j.dmg = Math.min(100, j.dmg + d); if (Math.floor(j.dmg) > b) this.note = { text, t: this.t }; }
  // Taste Enter; true = verbraucht (sonst ist der realistische Modus an der Reihe)
  action() {
    const a = this.app; if (a.paused || !a.started || a.pending) return false; if (this.result) { if (this.t - this.result.t > 0.5) this.result = null; return true; } if (!this.live) return false; const j = this.S.job;
    if (this.bereit) { j.ph = j.ph === 'hin' ? 'laden' : 'abladen'; this.timer = this.dauer = j.ph === 'laden' ? 5 : 6; a.audio.event({ type: 'kuppeln' }); return true; } return j.ph === 'laden' || j.ph === 'abladen';
  }
  get bereit() { const j = this.S.job; return !!j && (j.ph === 'hin' || j.ph === 'fahrt') && !!this.at && this.at.d < this.at.r && Math.abs(this.app.car.u) < 0.8; }
  get hold() { return this.timer > 0 && this.live; }

  update(dt) {
    this.t += dt; const a = this.app, j = this.S.job; this.cool = Math.max(0, this.cool - dt); if (this.result && Math.abs(a.car.u) > 4) this.result = null; if (!this.live) { if (this.zone) { this.zone.dispose(); this.zone = null; } this.at = null; return; }
    const c = a.car, W = a.world; if (this.navi !== j.ph && (j.ph === 'hin' || j.ph === 'fahrt')) { this.zumZiel(); const f = firma(j.f); a.toast(j.ph === 'hin' ? `Hole die Fracht ab: <b>${f.name}</b>, ${j.von.n}` : `${j.t} t ${j.fracht} geladen – Ziel: <b>${j.nach.n}</b>`, 6000); }
    if (j.ph === 'fahrt') {
      const v = Math.abs(c.u); j.rest -= dt; if (v < 60) { j.gefahren += v * dt; this.S.km += v * dt / 1000; } const w = SORTEN[this.cargo().sorte].weich; if (v > 4 && Math.abs(c.ay) > 3.4) this._schaden(dt * 0.35 * w * (Math.abs(c.ay) - 3.2), 'Zu schnell in der Kurve');
      if (j.rest < 0 && j.rest + dt >= 0) { a.toast('Die Frist ist abgelaufen – der Lohn sinkt jetzt', 6000); a.audio.event({ type: 'signal', k: 'mahn' }); }
    }
    // Ladezone suchen, sobald die Karte dort gebaut ist
    if ((this.tickT -= dt) <= 0) {
      this.tickT = 0.3; const z = this.ziel, p = W.fromLonLat(z.lon, z.lat), d = Math.hypot(p.x - c.x, p.z - c.z); if (this.zone && (this.zone.ph !== j.ph || this.zone.s !== W.s) && j.ph !== 'laden' && j.ph !== 'abladen') { this.zone.dispose(); this.zone = null; }
      if (d < 1100 && !this.zone) this.zone = Zone.suchen(a, p.x, p.z, firma(j.f), j.ph); if (d > 1500 && this.zone) { this.zone.dispose(); this.zone = null; }
      const q = this.zone || { x: p.x, z: p.z }, m = a.model.mid || 0, zx = q.x - (c.x + c.fx * m), zz = q.z - (c.z + c.fz * m); this.at = { d: Math.hypot(zx, zz), r: this.zone ? 22 : 45 };
    }
    if (this.timer > 0 && (this.timer -= dt) <= 0) { this.timer = 0; if (j.ph === 'laden') { j.ph = 'fahrt'; this._kuppeln(false); this.save(); } else if (j.ph === 'abladen') this._fertig(); }
    if ((this.saveT -= dt) <= 0) { this.saveT = 5; this.save(); }
  }
  _fertig() {
    const S = this.S, j = S.job, f = firma(j.f), soll = luftlinie(j.von, j.nach) * 950, teil = Math.min(1, j.gefahren / Math.max(300, soll)), spaet = j.rest < 0 ? Math.min(0.7, -j.rest / j.frist) : 0, dmg = Math.floor(j.dmg), vor = stufeVon(S.xp);
    const P = [['Lohn laut Vertrag', j.lohn]]; let sum = j.lohn; const ab = (t, v) => { v = Math.round(v); if (!v) return; P.push([t, v]); sum += v; };
    if (teil < 0.97) ab(`Nur ${Math.round(teil * 100)} % der Strecke selbst gefahren`, -j.lohn * (1 - teil)); if (spaet) ab('Verspätet geliefert', -sum * spaet); if (dmg) ab(`Schaden an der Fracht ${dmg} %`, -sum * Math.min(0.9, dmg / 100 * 1.4)); if (!dmg && !spaet && teil >= 0.97) ab('Prämie: pünktlich und unbeschädigt', j.lohn * 0.1); sum = Math.max(0, Math.round(sum));
    const gut = !dmg && !spaet, xp = Math.round((50 + j.km * 7) * teil * (gut ? 1.25 : 1) * (1 - Math.min(0.8, dmg / 100)) * SORTEN[this.cargo(j).sorte].plus); S.xp += xp; S.n++; S.lohn += sum; if (gut) S.gut++; S.firmen[j.f] = (S.firmen[j.f] || 0) + 1; S.job = null; this._log(`${f.name}: ${j.fracht} nach ${j.nach.n}`, sum); this._geld(sum); this._raeumen(); this._kuppeln(true); this.save(); this.marktAt = null;
    const n = stufeVon(S.xp); this.result = { t: this.t, f: f.name, art: f.art, fracht: `${j.t} t ${j.fracht}`, von: j.von.n, nach: j.nach.n, posten: P, sum, xp, auf: n > vor ? n : 0, neu: n > vor ? Object.values(SORTEN).filter(s => s.stufe > vor && s.stufe <= n).map(s => s.name) : [], titel: titel(n) }; this.app.audio.event({ type: 'signal', k: n > vor ? 'go' : 'kasse' });
  }

  // ---------------------------------------------------------------- Anzeige
  hudInfo() {
    if (this.result) return { result: this.result }; if (!this.live) return null; const j = this.S.job, f = firma(j.f), a = this.app, D = this._rest(); let act = null; const was = j.ph === 'hin' || j.ph === 'laden' ? 'beladen' : 'abladen';
    if (j.ph === 'laden' || j.ph === 'abladen') act = `${j.ph === 'laden' ? 'Auflieger wird angekuppelt' : 'Wird entladen'} … ${Math.ceil(this.timer)} s`; else if (this.bereit) act = `Enter: ${was === 'beladen' ? `${j.t} t ${j.fracht} laden` : 'Fracht abliefern'}`; else if (this.at && this.at.d < this.at.r + 60) act = `In der Ladezone anhalten zum ${was === 'beladen' ? 'Beladen' : 'Abladen'}`;
    return { firma: f.name, farbe: f.farbe, fracht: `${j.t} t ${j.fracht}`, sorte: SORTEN[this.cargo().sorte].name, ziel: this.ziel.n, was, d: D, rest: was === 'abladen' ? j.rest : null, frist: j.frist, dmg: j.dmg, lohn: j.lohn, act, eilig: j.eilig, note: this.note && this.t - this.note.t < 4 ? this.note.text : '' };
  }
  _rest() { const c = this.app.car, W = this.app.world, N = this.app.navi; if (N.R && N.dest && N.dest.name.startsWith('Auftrag:') && N.status === 'active') return Math.max(0, N.R.len - N.pd); const z = this.ziel, p = W.fromLonLat(z.lon, z.lat); return Math.hypot(p.x - c.x, p.z - c.z); }
  marks() { if (!this.live) return null; const z = this.zone, t = this.ziel, p = z || this.app.world.fromLonLat(t.lon, t.lat); return [{ x: p.x, z: p.z, k: 'job' }]; }
  render() { if (this.zone) this.zone.render(this.app.world.origin, this.app.camera, this.t); }
}
