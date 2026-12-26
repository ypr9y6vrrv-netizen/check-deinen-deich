// Realistischer Modus: Tank, Verdienst je Kilometer, Tankstellen, Bußgelder und Punkte. Beobachtet wird in watch.js, die Polizei
// fährt in police.js, die Blitzer stehen in radar.js, die Zahlen stehen in rules.js. Der Stand liegt im Speicher des Browsers.
import { CARS } from '../vehicles/specs.js';
import { PER_KM, START_MONEY, START_FUEL, TOW, LICENCE, CLEAN_KM, OFFENCE, tankOf, burn, typical, pumpPrice, speeding, bill, euro } from './rules.js';
import { Radar } from './radar.js';
import { Watch } from './watch.js';
import { Police } from './police.js';

const KEY = 'weltfahrt.realistisch.v1', num = (v, lo, hi, d) => typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d;
const fresh = () => ({ v: 1, on: false, geld: START_MONEY, km: 0, part: 0, punkte: 0, clean: 0, fuel: {}, burn: 1, cams: false, follow: false, stat: { geblitzt: 0, gefasst: 0, entkommen: 0, strafe: 0, getankt: 0 }, log: [] });
function load() {
  let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { void e; } const o = fresh(); if (!s || typeof s !== 'object') return o;
  o.on = s.on === true; o.geld = num(s.geld, -1e6, 1e9, o.geld); o.km = Math.floor(num(s.km, 0, 1e8, 0)); o.part = num(s.part, 0, 999.99, 0); o.punkte = Math.floor(num(s.punkte, 0, 30, 0)); o.clean = num(s.clean, 0, CLEAN_KM, 0); o.burn = [1, 3, 6].includes(s.burn) ? s.burn : 1; o.cams = s.cams === true; o.follow = s.follow === true;
  if (s.fuel && typeof s.fuel === 'object') for (const c of CARS) if (typeof s.fuel[c.id] === 'number') o.fuel[c.id] = num(s.fuel[c.id], 0, tankOf(c).cap, 0);
  if (s.stat && typeof s.stat === 'object') for (const k in o.stat) o.stat[k] = num(s.stat[k], 0, 1e9, 0);
  if (Array.isArray(s.log)) o.log = s.log.slice(0, 12).filter(q => q && typeof q === 'object').map(q => ({ t: num(q.t, 0, 1e14, 0), text: String(q.text || '').slice(0, 160), eur: num(q.eur, 0, 1e6, 0), p: num(q.p, 0, 9, 0) }));
  return o;
}

export class RealMode {
  constructor(app) {
    this.app = app; this.S = load(); this.t = 0; this.heat = 0; this.file = []; this.pump = null; this.at = null; this.atT = 0; this.tow = 0; this.ticket = null; this.pop = null; this.note = null; this.avg = 0; this.saveT = 5; this.was = false; this.warned = 0; this.busy = false; this.fastRoad = false; this._id = '';
    this.radar = new Radar(app); this.watch = new Watch(this); this.police = new Police(this); this.radar.onHit = (q, v) => this._blitz(q, v); this._spec();
    addEventListener('pagehide', () => this.save());
  }

  // Der Modus gilt allein unterwegs und in der Open World, nicht im Rennen und nicht beim Verstecken
  get live() { const B = this.app.battle; return this.S.on && (!B.active || B.race.phase === 'free'); }
  get hold() { return !!this.ticket && this.live; }   // Kontrolle: das Auto steht
  get empty() { return this.fuel <= 0; }
  get fuel() { const f = this.S.fuel[this.app.carId]; return f === undefined ? this.T.cap * START_FUEL : f; }
  set fuel(v) { this.S.fuel[this.app.carId] = Math.max(0, Math.min(this.T.cap, v)); }
  _spec() { if (this._id === this.app.carId) return; this._id = this.app.carId; this.T = tankOf(this.app.car.spec); this.avg = typical(this.app.car.spec, this.T); this.pump = null; this.warned = 0; }
  get range() { return this.fuel / Math.max(0.5, this.avg * this.S.burn) * 100; }   // Reichweite in km

  save() { try { localStorage.setItem(KEY, JSON.stringify(this.S)); } catch (e) { void e; } }
  set(k, v) { this.S[k] = v; this.save(); }
  resetAll() { const on = this.S.on; this.S = fresh(); this.S.on = on; this.S.fuel = {}; this._forget(); this.save(); }
  setOn(on) {
    this.S.on = !!on; this._forget(); this.save();
    if (on) { if (this.app.secret) { this.app.secret = 0; } this.app.toast('Realistischer Modus an · 5 € je km · Tank im Blick behalten · StVO beachten', 6000); } else this.app.toast('Realistischer Modus aus');
  }
  _forget() { this.heat = 0; this.file = []; this.pump = null; this.at = null; this.tow = 0; this.ticket = null; this.note = null; this.app.audio.pump(0); this.watch.reset(); this.police.clear(); }
  // Das Auto wurde versetzt (Teleport, neue Region, zurück auf die Straße)
  moved(far = true) { this.watch.reset(); this.radar.last = null; this.radar.t = 0; this.pump = null; this.at = null; if (far) { this.police.clear(); this.heat = 0; this.file = []; } }

  // Teleport: wer dabei verfolgt wird, bekommt die Rechnung per Post
  leave() { if (this.live && this.police.active) { const L = this.file.slice(); L.push({ art: 'rennen', ...OFFENCE.rennen }); this.charge(L, '📮 Bußgeldbescheid per Post'); } this.moved(); }
  // Taste V: Tempobegrenzer folgt den Schildern. false: Modus gilt nicht, die Taste behält ihre übliche Bedeutung
  toggleFollow() { if (!this.live) return false; this.set('follow', !this.S.follow); this.app.limitKmh = 0; this.app.toast(this.S.follow ? 'Tempobegrenzer folgt den Schildern (V = aus)' : 'Tempobegrenzer aus'); return true; }

  _earn(v) { this.S.geld += v; this.pop = { v, t: this.t }; }
  // Rechnung sofort abziehen (Blitzer, Kontrolle); ab 8 Punkten ist der Führerschein weg
  charge(list, title) {
    const b = bill(list), S = this.S; S.geld -= b.eur; S.punkte += b.p; S.clean = 0; S.stat.strafe += b.eur; this.pop = { v: -b.eur, t: this.t }; for (const q of b.list) S.log.unshift({ t: Date.now(), text: q.text, eur: q.eur, p: q.p }); S.log.length = Math.min(12, S.log.length);
    b.mpu = S.punkte >= 8; if (b.mpu) { S.punkte = 0; S.geld -= LICENCE; S.stat.strafe += LICENCE; }
    if (title) this.app.toast(`${title}: ${b.list.map(q => q.text).join(' · ')} → ${euro(b.eur, false)}${b.p ? ` · ${b.p} ${b.p > 1 ? 'Punkte' : 'Punkt'}` : ''}${b.ban ? ` · ${b.ban} ${b.ban > 1 ? 'Monate' : 'Monat'} Fahrverbot (im Spiel erlassen)` : ''}`, 8000);
    if (b.mpu && title) this.app.toast(`8 Punkte in Flensburg – Führerschein weg! MPU und neuer Führerschein: ${euro(LICENCE, false)}`, 9000); this.save(); return b;
  }

  // ---------------------------------------------------------------- Verstöße
  _blitz(q, v) {
    if (!this.live) return; const list = [speeding(v, q.lim, q.kind !== 3 && q.lim <= 70)].filter(Boolean); if (!list.length) return; this.S.stat.geblitzt++; this.charge(list, '📸 Geblitzt'); this.heatUp(list[0].over > 40 ? 30 : list[0].over > 20 ? 15 : 6);
  }
  // Verstoß, den bisher niemand bestraft hat: kommt in die Akte und wird bei einer Kontrolle bezahlt
  keep(q) { this.S.clean = 0; if (q.art === 'tempo') { const o = this.file.find(x => x.art === 'tempo'); if (o) { if (q.eur > o.eur || (q.eur === o.eur && q.over > o.over)) Object.assign(o, q); } else this.file.push({ ...q }); } else if (this.file.length < 24) this.file.push({ ...q }); this.fileT = this.t; }
  offence(q) { this.keep(q); this.note = { text: q.text, t: this.t }; this.app.audio.event({ type: 'signal', k: 'mahn' }); this.heatUp(q.h || 0); }
  heatUp(h) { const w = this.police.witness() ? 2.2 : 1; if (this.police.active) { this.police.seenT += h * 0.15; return; } this.heat = Math.min(100, this.heat + h * w); if (this.heat >= 100) this.police.start(); }
  // Nach einem Unfall ordentlich angehalten: nur der Schaden wird bezahlt
  settle() { const i = this.file.findIndex(q => q.art === 'unfall' || q.art === 'parkend'); if (i < 0) return; const q = this.file.splice(i, 1)[0]; this.heat = Math.max(0, this.heat - 40); this.charge([{ ...q, eur: 35, p: 0, text: 'Unfall aufgenommen (angehalten)' }], '🧾 Unfallstelle'); }
  // Schluss der Verfolgung
  caught(flee) {
    const L = this.file.slice(); if (flee > 40) L.push({ art: 'rennen', ...OFFENCE.rennen }); else if (flee > 12) L.push({ art: 'halt', ...OFFENCE.halt }); if (!L.length) L.push({ art: 'x', text: 'Allgemeine Verkehrskontrolle', eur: 0, p: 0, ban: 0 });
    this.file = []; this.heat = 0; this.S.stat.gefasst++; const b = this.charge(L); this.ticket = { ...b, t: this.t }; this.app.audio.event({ type: 'signal', k: 'kelle' });
  }
  escaped() { this.file = []; this.heat = 0; this.S.stat.entkommen++; this.app.toast('Abgehängt – die Polizei hat deine Spur verloren', 5000); this.app.audio.event({ type: 'signal', k: 'found' }); this.save(); }

  // ---------------------------------------------------------------- Tanken
  _station() {
    const a = this.app, b = a._playerBox(), W = a.world; let best = null; if (Math.abs(a.car.u) < 14) for (const t of W.tiles.values()) {
      if (!t.fuel || t.state !== 'ready' || b.x < t.ox - 60 || b.x > t.ox + t.size + 60 || b.z < t.oz - 60 || b.z > t.oz + t.size + 60) continue;
      for (const f of t.fuel) {
        const fx = f.x + t.ox - b.x, fz = f.z + t.oz - b.z; if (Math.abs(fx) > 70 || Math.abs(fz) > 70 || Math.abs(f.y - b.y) > 6) continue; let d = 1e9;
        if (f.p.length) for (let i = 0; i < f.p.length; i += 2) { const rx = f.p[i] + t.ox - b.x, rz = f.p[i + 1] + t.oz - b.z, al = Math.max(-b.len / 2, Math.min(b.len / 2, rx * b.hx + rz * b.hz)); d = Math.min(d, Math.hypot(rx - b.hx * al, rz - b.hz * al) - 5.4); } else d = Math.hypot(fx, fz) - 22;
        if (d < 0 && (!best || d < best.d)) best = { d, f, land: t.land, name: f.name || 'Tankstelle' };
      }
    }
    this.at = best ? { ...best, price: pumpPrice(this.T, best.f.s, best.land) } : null;
  }
  _startPump() {
    const S = this.S, T = this.T, left = T.cap - this.fuel; if (left < T.cap * 0.004) { this.app.toast('Der Tank ist schon voll'); return; }
    const max = S.geld >= 5 ? S.geld : this.fuel < T.cap * 0.25 ? 15 : 0; if (!max) { this.app.toast('Kein Geld zum Tanken – verdiene erst ein paar Kilometer (5 € je km)', 4500); return; }
    this.pump = { ...this.at.price, station: this.at.name, n: 0, sum: 0, max, credit: S.geld < 5 };
  }
  _stopPump(why) {
    const P = this.pump, T = this.T; if (!P) return; this.pump = null; this.app.audio.pump(0); this.S.geld = Math.round(this.S.geld * 100) / 100 || 0; if (P.n < 0.02) return; this.S.stat.getankt += P.sum; this.warned = 0; this.save(); this.app.audio.event({ type: 'signal', k: 'kasse' });
    this.app.toast(`⛽ ${P.station}: ${P.n.toLocaleString('de-DE', { maximumFractionDigits: 1 })} ${T.unit} ${P.name} für ${euro(P.sum)}${why ? ' · ' + why : ''}`, 5000);
  }
  _pumping(dt) {
    const P = this.pump, T = this.T; if (!P) return; if (!this.at || Math.abs(this.app.car.u) > 0.9) { this._stopPump(''); return; }
    const n = Math.min(T.rate * dt, T.cap - this.fuel, (P.max - P.sum) / P.eur); this.fuel += n; P.n += n; P.sum += n * P.eur; this.S.geld -= n * P.eur; if (this.fuel > T.cap - 0.01) this._stopPump('voll'); else if (P.max - P.sum < 0.004) this._stopPump(P.credit ? 'mehr gibt es nicht auf Rechnung' : 'das Geld ist alle');
  }

  // Taste Enter: bezahlen, tanken, Pannenhilfe, Weg zur Tankstelle
  action() {
    const a = this.app; if (!this.live || a.paused || !a.started || a.pending) return; const v = Math.abs(a.car.u);
    if (this.ticket) { if (this.t - this.ticket.t > 0.6) { this.ticket = null; this.police.release(); } return; } if (this.pump) { this._stopPump(''); return; } if (this.police.active) return;
    if (this.at && v < 0.9) { this._startPump(); return; } if (this.empty) { if (v < 1.5 && !this.tow) this.tow = 7; return; } if (this.low) this.toStation();
  }
  get low() { return this.fuel < this.T.cap * 0.16 || this.range < 25; }

  // Nächste Tankstelle suchen (geladene Umgebung, sonst über die Kacheln ringsum) und als Navi-Ziel setzen
  async toStation() {
    const a = this.app, W = a.world, c = a.car; if (this.busy || !a.started) return; this.busy = true; let b = null; const take = (x, z, name) => { const d = Math.hypot(x - c.x, z - c.z); if (d > 40 && (!b || d < b.d)) b = { x, z, d, name }; };
    try {
      for (const t of W.tiles.values()) if (t.fuel && t.state === 'ready') for (const f of t.fuel) take(f.x + t.ox, f.z + t.oz, f.name); if (!b || b.d > 2500) { const L = await a.navi.fuelNear(c.x / W.s, c.z / W.s); for (const f of L) take(f.x * W.s, f.y * W.s, f.name); }
      if (!b) { a.toast('Keine Tankstelle in der Nähe gefunden'); return; } const ll = W.toLonLat(b.x, b.z); a.navi.setDestination({ name: '⛽ ' + (b.name || 'Tankstelle'), lat: ll.lat, lon: ll.lon }, { temp: true }); a.toast(`Navi zur nächsten Tankstelle: ${b.name || 'Tankstelle'} (${(b.d / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} km Luftlinie)`, 4000);
    } catch (e) { a.toast('Die Suche nach einer Tankstelle hat nicht geklappt'); console.warn(e); } finally { this.busy = false; }
  }

  // ---------------------------------------------------------------- je Bild
  // Eingaben sperren: leerer Tank, Kontrolle, Geheimmodus
  input(inp, opts) {
    if (!this.live || !this.app.started) return; opts.secret = 0; if (this.S.follow) opts.limitKmh = this.watch.now || 0; if (this.ticket) { inp.throttle = 0; inp.brake = 0; return; } if (this.pump) { if (inp.throttle > 0.15) this._stopPump(''); }
    if (this.empty) { inp.throttle = 0; if (this.app.car.gear === -1) inp.brake = 0; opts.ers = false; }
  }

  update(dt) {
    const a = this.app, on = this.live, car = a.car; if (!on) { if (this.was) { this.was = false; this._forget(); } return; } this.was = true; this.t += dt; this._spec(); const S = this.S, T = this.T, v = Math.abs(car.u), d = v * dt;
    this.fastRoad = !!car.onRoad && car.onRoad.rank >= 8;
    // Kilometer und Verdienst
    S.part += d; if (S.part >= 1000) { S.part -= 1000; S.km++; this._earn(PER_KM); a.audio.event({ type: 'signal', k: 'geld' }); if (S.punkte) { S.clean += 1; if (S.clean >= CLEAN_KM) { S.clean = 0; S.punkte--; a.toast(`${CLEAN_KM} km ohne Verstoß – ein Punkt in Flensburg gelöscht`, 5000); } } }
    // Verbrauch
    if (!this.empty) {
      const use = burn(car.spec, T, { rpm: car.rpm, torque: car.engT || 0, throttle: car.throttle, brake: car.brake, speed: v, mass: car.m }) * dt; this.fuel -= use * S.burn; if (v > 2) { const q = use / d * 1e5; this.avg += (Math.max(1, Math.min(400, q)) - this.avg) * (1 - Math.exp(-d / 2500)); }
      if (this.empty) { a.toast('Tank leer! Rolle an den Rand – Enter ruft die Pannenhilfe', 7000); a.audio.event({ type: 'signal', k: 'mahn' }); } else if (this.low && this.warned < 1) { this.warned = 1; a.toast('⛽ Der Tank ist fast leer – Enter zeigt den Weg zur nächsten Tankstelle', 6000); a.audio.event({ type: 'signal', k: 'mahn' }); } else if (!this.low) this.warned = 0;
    }
    if ((this.atT -= dt) <= 0) { this.atT = 0.2; this._station(); this.police.prepare(); } this._pumping(dt); a.audio.pump(this.pump ? 1 : 0);
    if (this.tow > 0) { if (v > 2 || !this.empty) this.tow = 0; else if ((this.tow -= dt) <= 0) { this.tow = 0; const p = T.kind === 'ev' ? 0.7 : 1.95, c = TOW + T.aid * p; this.fuel += T.aid; S.geld -= c; this.pop = { v: -c, t: this.t }; a.toast(`Pannenhilfe: ${T.aid} ${T.unit} nachgefüllt für ${euro(c)}`, 6000); this.save(); } }
    // Regeln und Polizei
    if (!this.ticket) { const r = this.watch.update(dt); if (r > 0 && !this.police.active) this.heatUp(r * dt); else if (!this.police.active) this.heat = Math.max(0, this.heat - dt * 1.6); if (this.file.length && !this.police.active && this.heat <= 0 && this.t - this.fileT > 45) this.file = []; } this.police.update(dt);
    if ((this.saveT -= dt) <= 0) { this.saveT = 5; this.save(); }
  }

  // Zusammenstoß aus main.js: own = eigenes Tempo auf das Hindernis zu, vn = Aufprall
  crash(kind, own, vn, v) { if (this.live) this.watch.crash(kind, own, vn, v); }

  // Alles für das HUD (ui/hud.js); null, wenn der Modus nicht gilt
  hudInfo() {
    if (!this.live) return null; const S = this.S, T = this.T, a = this.app, Q = this.police, v = Math.abs(a.car.u); let act = null;
    if (this.ticket) act = null; else if (this.pump) act = 'tankt … · Enter: aufhören'; else if (Q.active) act = null; else if (this.at) act = v < 0.9 ? `Enter: tanken · ${this.at.price.name} ${euro(this.at.price.eur)} je ${T.unit}` : `${this.at.name} – anhalten zum Tanken`;
    else if (this.tow > 0) act = `Pannenhilfe kommt … ${Math.ceil(this.tow)} s`; else if (this.empty) act = v < 1.5 ? `Tank leer · Enter: Pannenhilfe (${T.aid} ${T.unit}, ${euro(TOW, false)} + Kraftstoff)` : 'Tank leer – ausrollen lassen'; else if (this.low && !(a.navi.dest && a.navi.dest.name.startsWith('⛽'))) act = 'Enter: Weg zur nächsten Tankstelle';
    if (this.watch.hit && !this.ticket && !Q.active) act = `Unfall! Anhalten – sonst Fahrerflucht (${Math.ceil(this.watch.hit.left)} s)`;
    return { geld: S.geld, km: S.km, part: S.part / 1000, pop: this.pop && this.t - this.pop.t < 2.4 ? this.pop : null, tank: this.fuel / T.cap, fuel: this.fuel, unit: T.unit, kind: T.kind, range: this.range, low: this.empty ? 2 : this.low ? 1 : 0, p: S.punkte, heat: this.heat / 100, note: this.note && this.t - this.note.t < 5 ? this.note.text : '', pump: this.pump, act, ticket: this.ticket, lim: this.watch.now, over: this.watch.over, land: this._land(), chase: Q.active ? { lvl: Q.lvl, near: Q.near, away: Q.away, lose: Q.lose, stop: Q.stopT / 2, n: Q.chasing.length } : null };
  }
  _land() { const c = this.app.car, t = this.app.world.tileAt(c.x, c.z); return t && t.land || 'de'; }
  // Zeichen für die Minikarte: Tankstellen, Streifenwagen, auf Wunsch Blitzer
  marks() {
    if (!this.live) return null; const out = [], W = this.app.world, c = this.app.car; for (const t of W.tiles.values()) if (t.fuel && t.state === 'ready') for (const f of t.fuel) { const x = f.x + t.ox, z = f.z + t.oz; if (Math.abs(x - c.x) < 1000 && Math.abs(z - c.z) < 1000) out.push({ x, z, k: 'fuel' }); }
    if (this.S.cams) for (const q of this.radar.items) out.push({ x: q.px, z: q.pz, k: 'cam' }); for (const q of this.police.cars) if (q.mode !== 'leave') out.push({ x: q.v.x, z: q.v.z, k: 'cop' }); return out;
  }
}
