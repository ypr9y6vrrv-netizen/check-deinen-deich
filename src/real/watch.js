// Beobachtung der Verkehrsregeln im realistischen Modus: Tempo, rote Ampel, falsche Richtung, Gegenfahrbahn, Gehweg,
// Bahnübergang, Licht und Unfälle. Jeder Verstoß geht an real.js (Akte und Aufmerksamkeit der Polizei).
import { innerEdge } from '../world/signals.js';
import { PARK_W } from '../shared/roadclasses.js';
import { OFFENCE, speeding, tolerance } from './rules.js';

export class Watch {
  constructor(real) { this.real = real; this.app = real.app; this.wait = {}; this.reset(); }

  reset() { this.e = null; this.eT = 0; this.limit = undefined; this.town = true; this.grace = 0; this.fast = 0; this.top = null; this.over = 0; this.ap = null; this.wrong = 0; this.left = 0; this.walk = 0; this.dark = 0; this.cross = new Map(); this.hit = null; this.rate = 0; }

  // Verstoß melden; derselbe höchstens alle gap Sekunden
  _report(art, gap = 20, extra) { const t = this.real.t; if (t < (this.wait[art] || 0)) return false; this.wait[art] = t + gap; this.real.offence({ art, ...OFFENCE[art], ...extra }); return true; }

  // Eigenes Auto hat ein Fahrzeug gerammt: own = eigenes Tempo auf den anderen zu, vn = Aufprall (m/s)
  crash(kind, own, vn, v) {
    if (own < 1.5 || vn < 1.5) return; const now = this.real.t; if (this.hit && now - this.hit.t < 4) { this.hit.t = now; return; }
    if (v && v.chase) { this.real.heatUp(30); return; }
    if (!this._report(kind === 'parked' ? 'parkend' : 'unfall', 3)) return; const c = this.app.car; this.hit = { t: now, x: c.x, z: c.z, left: 14, still: 0 };
  }

  update(dt) {
    const R = this.real, a = this.app, W = a.world, car = a.car, v = Math.abs(car.u), kmh = v * 3.6, g = car._gnd || {}, sg = Math.sign(car.u) || 1, fx = car.fx * sg, fz = car.fz * sg, lht = a.traffic.lht ? -1 : 1; this.rate = 0;
    const e = g.edge, onJ = !!e && g.lateral === 0 && g.t === 0 && g.seg <= 0;   // Kreuzungsfläche: keine Aussage über Spur und Richtung
    let s = 0, dir = 1; if (e && !onJ && g.seg >= 0) { const p = e.pts, i = g.seg * 3; dir = (p[i + 3] - p[i]) * fx + (p[i + 5] - p[i + 2]) * fz >= 0 ? 1 : -1; s = e.cum[g.seg] + (e.cum[g.seg + 1] - e.cum[g.seg]) * g.t; }
    // ---- Tempolimit der Straße, auf der man wirklich fährt (kurz querende Straßen zählen nicht)
    if (e && !onJ && e !== this.e) { this.eT += dt; if (this.eT > 0.3 || !this.e) { this.eT = 0; const l0 = this.limit; this.e = e; if (e.limit !== undefined) { this.limit = e.limit; this.town = !(e.rank >= 8 || (e.urban || 0) < 0.34); if (e.limit && (l0 === 0 || l0 > e.limit)) this.grace = Math.max(0, v - e.limit / 3.6) / 5 + 1.5; else if (l0 === undefined) this.grace = 4; } } } else this.eT = 0;
    if (!e && g.paved) this.e = null;
    this.grace = Math.max(0, this.grace - dt); const lim = e || this.eT ? this.limit : g.paved ? 30 : undefined; this.now = lim;
    const over = lim ? Math.floor(kmh - tolerance(kmh)) - lim : 0; this.over = lim && kmh > lim + 1 ? kmh - lim : 0;
    if (over > 4 && !this.grace) {
      this.fast += dt; const q = speeding(kmh, lim, this.town); if (q && (!this.top || q.eur > this.top.eur || (q.eur === this.top.eur && q.over > this.top.over))) this.top = q;
      this.rate += over > 100 ? 30 : over > 50 ? 18 : over > 30 ? 9 : over > 20 ? 4.5 : over > 10 ? 2.4 : 0;
      if (this.fast > 2 && this.top) { R.keep(this.top); this.top = null; }
    } else if (over < 1) { this.fast = 0; this.top = null; }
    // ---- Rote Ampel: die Front überquert die Haltelinie
    const half = car.L * 0.5 + 0.9, A = this.ap; let ap = null;
    if (e && !onJ && v > 1.2 && (dir > 0 ? e.ctlB : e.ctlA) === 1) { const n = dir > 0 ? e.nodeB : e.nodeA; if (n && !innerEdge(e)) ap = { e, dir, n, rest: (dir > 0 ? e.len - s - e.stopB : s - e.stopA) - half }; }
    if (A && v > 1.2 && (ap && ap.e === A.e && ap.dir === A.dir ? ap.rest <= 0 : A.rest < v * dt + 1.5)) this._line(A);
    this.ap = ap && ap.rest > 0 ? ap : null;
    // ---- Falsche Richtung und Gegenfahrbahn
    const ow = e && !onJ && e.oneway ? e.oneway * dir < 0 && car.u > 0 : false, fast = !!e && (e.rank >= 8);
    if (ow && v > 3) { this.wrong += dt; if (this.wrong > (fast ? 1.6 : 2.5)) { this.rate += fast ? 22 : 7; this._report(fast ? 'geister' : 'falsch', 40); } } else this.wrong = Math.max(0, this.wrong - dt * 2);
    const side = e && !onJ && !e.oneway && e.width >= 5.4 && !e.service ? g.lateral * dir * lht : 1;   // rechts (bei Linksverkehr links) positiv
    if (side < -0.8 && side > -e.width / 2 - 0.3 && v > 5 && car.u > 0) { this.left += dt; if (this.left > 9) { this.rate += 5; this._report('seite', 40); } } else this.left = Math.max(0, this.left - dt * 3);
    // ---- Gehweg
    const q = e && !onJ && e.sw ? Math.abs(g.lateral) - e.width / 2 : 0, bay = q > 0 && e.bays ? PARK_W : 0;
    if (q > bay + 0.6 && q < 8 && v > 2.2) { this.walk += dt; if (this.walk > 1.1) { this.rate += 6; this._report('gehweg', 25); } } else this.walk = Math.max(0, this.walk - dt);
    // ---- Geschlossener Bahnübergang (die Schranken brauchen einige Sekunden)
    const C = a.transit.closed || [], X = this.cross; for (const c of C) { const o = X.get(c) || { t: 0, d: 1e9 }, d = Math.hypot(c.x - car.x, c.z - car.z), r = (c.w || 4) + 2.5; o.t += dt; if (o.t > 5 && d < r && o.d >= r && v > 1.5) this._report('schranke', 30); o.d = d; X.set(c, o); } if (X.size > C.length) for (const c of X.keys()) if (!C.includes(c)) X.delete(c);
    // ---- Licht
    if (a._darkF > 0.6 && !a.lightsOn && v > 5) { this.dark += dt; if (this.dark > 6) this._report('licht', 90); } else this.dark = 0;
    // ---- Nach einem Unfall anhalten, sonst ist es Fahrerflucht
    const H = this.hit; if (H) {
      if (v < 0.7) { H.still += dt; if (H.still > 2.5) { this.hit = null; R.settle(); } } else { H.still = 0; H.left -= dt; if (H.left <= 0 || Math.hypot(car.x - H.x, car.z - H.z) > 160) { this.hit = null; this._report('flucht', 5); } }
    }
    return this.rate;
  }

  // Haltelinie überfahren: Farbe der Ampel in diesem Augenblick
  _line(A) {
    const p = A.e.sample(A.dir > 0 ? A.e.len - A.e.stopB : A.e.stopA, {}), dx = p.tx * A.dir, dz = p.tz * A.dir, red = this.app.signals.redFor(A.n, dx, dz); if (red < 0.15) return; const art = red > 1 ? 'rot1' : 'rot', cam = this.real.radar.redCam(p.x, p.z, dx, dz);
    if (cam && this.real.t >= (this.wait.rotcam || 0)) { this.wait.rotcam = this.real.t + 6; this.real.radar.flash(cam, true); this.real.charge([{ art, ...OFFENCE[art] }], '📸 Rotlicht-Blitzer'); this.real.heatUp(15); } else this._report(art, 4);
  }
}
