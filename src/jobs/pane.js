// Menü-Reiter „Aufträge“: laufender Auftrag, Frachtbörse, Lkw-Auswahl, Fahrerstufe und letzte Lieferscheine
import { icon, label } from '../ui/icons.js';
import { CARS, carById } from '../vehicles/specs.js';
import { AUTOBILD } from '../ui/autobilder.js';
import { euro } from '../real/rules.js';
import { fmtDist } from '../navi/icons.js';
import { artName } from '../vehicles/anhaenger.js';
import { OFFLINE } from '../offline.js';
import { SORTEN, firma } from './firmen.js';
import { WEITEN } from './jobs.js';

const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) label(e, text); if (parent) parent.appendChild(e); return e; };
const de = (v, d = 0) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const dauer = (s) => { const m = Math.round(Math.abs(s) / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`; };

export class JobsPane {
  constructor(app, root) {
    this.app = app; this.root = root; const J = () => this.app.jobs;
    this.now = el('section', 'card jb-now', root);
    const a = this.boerse = el('section', 'card jb-boerse', root), h = el('div', 'jb-kopf', a); el('h3', '', h, 'Frachtbörse'); const seg = el('div', 'seg eq', h); if (OFFLINE) seg.style.display = 'none'; this.weiten = Object.entries(WEITEN).map(([k, w]) => { const b = el('button', 'segb', seg, w[0]); b.dataset.k = k; b.onclick = () => { J().neu(k); this.refresh(); }; return b; }); const neu = el('button', 'btn small', h); neu.innerHTML = icon('refresh') + 'Neue Angebote'; neu.onclick = () => { J().neu(); this.refresh(); };
    this.msg = el('div', 'muted', a); this.list = el('div', 'jb-list', a);
    const s = el('div', 'col jb-seite', root), L = el('section', 'card', s), F = el('section', 'card', s), P = el('section', 'card', s);
    el('h3', '', L, 'Dein Lkw'); this.lkw = el('div', 'jb-lkw', L); this.btns = CARS.filter(c => c.truck).map(c => { const b = el('button', 'jb-truck', this.lkw); const im = el('img', '', b); im.alt = ''; im.src = AUTOBILD[c.id] || ''; const t = el('span', '', b); el('b', '', t, `${c.maker} ${c.name}`); el('small', '', t, `${de(Math.round(c.engine.powerKW * 1.35962 / 10) * 10)} PS${c.truck.trailers.length > 1 ? ' · drei Auflieger, mehr Lohn' : ''}`); b.dataset.id = c.id; b.onclick = () => { const S = J().S; S.lkw = c.id; J().save(); if (S.job && this.app.carId !== c.id) this.app.selectCar(c.id); J().neu(); this.refresh(); }; return b; });
    el('h3', '', F, 'Fahrer'); this.stufe = el('div', 'jb-stufe', F); this.info = el('div', 'traffic-info', F); el('h3', '', P, 'Letzte Lieferungen'); this.log = el('div', 'traffic-info', P);
    el('p', 'note', P, 'Alle Firmen sind erfunden. Aufträge fährst du allein, im Mehrspieler-Modus ruhen sie. Der Stand liegt in diesem Browser.');
  }

  refresh() {
    const J = this.app.jobs, S = J.S, j = S.job, st = J.stand; if (!j && J.alt) J.neu(); this.sure = false;
    this.now.style.display = j ? '' : 'none'; this.boerse.style.display = j ? 'none' : ''; if (j) this._now(j);
    this.weiten.forEach(b => b.classList.toggle('on', b.dataset.k === S.weite)); this.btns.forEach(b => b.classList.toggle('on', b.dataset.id === S.lkw));
    this.stufe.innerHTML = ''; el('b', '', this.stufe, `Stufe ${st.n}`); el('span', '', this.stufe, st.titel); const bar = el('div', 'rl-bar', this.stufe); el('i', '', bar).style.width = (st.f * 100).toFixed(1) + '%'; const nx = Object.values(SORTEN).find(q => q.stufe > st.n); el('small', '', this.stufe, `Noch ${de(st.rest)} Punkte bis Stufe ${st.n + 1}${nx ? `. ${nx.name} ab Stufe ${nx.stufe}` : ''}`);
    this.info.textContent = ''; for (const [a, b] of [['Guthaben', euro(J.konto)], ['Lieferungen', de(S.n)], ['Pünktlich und heil', S.n ? Math.round(S.gut / S.n * 100) + ' %' : '–'], ['Gefahren mit Fracht', de(S.km, 1) + ' km'], ['Verdient', euro(S.lohn, false)]]) { const d = el('div', '', this.info); el('span', '', d, a); el('b', '', d, b); }
    this.log.textContent = ''; if (!S.log.length) el('div', '', this.log, 'Noch keine.'); for (const q of S.log.slice(0, 6)) { const d = el('div', '', this.log); el('span', '', d, q.text); el('b', '', d, euro(q.eur, false)); }
    this.list.textContent = ''; if (!j) { this.msg.textContent = J.markt.length ? '' : 'Hier gibt es gerade keine passenden Aufträge. Wähle eine andere Entfernung oder fahre in eine andere Gegend.'; for (const q of J.markt) this._offer(q); }
  }

  _offer(q) {
    const J = this.app.jobs, f = firma(q.f), c = J.cargo(q), s = SORTEN[c.sorte], d = el('article', 'jb-offer' + (q.zu ? ' zu' : ''), this.list), h = el('div', 'jb-firma', d); h.style.setProperty('--f', f.farbe); el('b', '', h, f.name); el('span', '', h, f.art);
    const m = el('div', 'jb-mitte', d); el('b', '', m, `${q.t} t ${q.fracht}`); el('span', 'jb-weg', m, `${q.von.n} → ${q.nach.n}`); const t = el('div', 'jb-tags', m); for (const [x, k] of [[artName(c.kind), ''], [s.name, 'bes'], [q.eilig ? 'Eilig' : '', 'eil']]) if (x) el('span', k, t, x);
    const g = el('div', 'jb-geld', d); el('b', '', g, euro(q.lohn, false)); el('span', '', g, `ca. ${de(q.km, q.km < 10 ? 1 : 0)} km`); el('small', '', g, `Abholung in ${fmtDist(q.weg * 1000)}`);
    const A = el('div', 'jb-knopf', d); if (q.zu) { el('span', 'muted', A, `Ab Stufe ${q.zu}`); return; }
    const go = async (b, sofort) => { const all = [...this.root.querySelectorAll('.jb-knopf button')]; all.forEach(x => { x.disabled = true; }); const old = b.textContent; b.textContent = 'Route wird berechnet …'; this.msg.textContent = ''; const err = await J.annehmen(q, sofort); all.forEach(x => { x.disabled = false; }); b.textContent = old; if (this.app.menu.isOpen) this.refresh(); if (err) this.msg.textContent = err; };
    const b1 = el('button', 'btn primary', A, 'Annehmen'); b1.onclick = () => go(b1, false); const b2 = el('button', 'btn small', A, `Sofort beladen: ${euro(Math.round(q.lohn * 0.8 / 5) * 5, false)}`); b2.title = 'Der Lkw steht gleich beladen beim Absender, dafür gibt es ein Fünftel weniger Lohn'; b2.onclick = () => go(b2, true);
  }

  _now(j) {
    const J = this.app.jobs, f = firma(j.f), n = this.now, c = J.cargo(j), hin = j.ph === 'hin' || j.ph === 'laden'; n.textContent = ''; const h = el('div', 'jb-firma', n); h.style.setProperty('--f', f.farbe); el('b', '', h, f.name); el('span', '', h, f.art);
    el('h3', '', n, hin ? 'Hole die Fracht ab' : 'Bring die Fracht zum Ziel'); const T = el('div', 'traffic-info', n); for (const [a, b] of [['Fracht', `${j.t} t ${j.fracht}`], ['Auflieger', artName(c.kind)], ['Von', j.von.n], ['Nach', j.nach.n], ['Strecke', de(j.km, 1) + ' km'], ['Lohn', euro(j.lohn, false)], [hin ? 'Frist ab Beladung' : j.rest < 0 ? 'Verspätung' : 'Frist', dauer(j.rest)], ['Schaden an der Fracht', Math.floor(j.dmg) + ' %']]) { const d = el('div', '', T); el('span', '', d, a); el('b', '', d, b); }
    if (!J.live) el('div', 'muted', n, 'Der Auftrag ruht, bis du wieder in einem Lkw sitzt. Die Frist steht so lange still.');
    const A = el('div', 'acts', n), go = el('button', 'btn primary', A, J.live ? 'Weiterfahren mit Navi' : 'In den Lkw steigen'); go.onclick = () => { if (!this.app.car.spec.truck) this.app.selectCar(J.S.lkw); J.zumZiel(); this.app.closeMenu(); };
    const s = Math.round(Math.min(600, j.lohn * 0.25)), x = el('button', 'btn del', A, 'Auftrag abbrechen'); x.onclick = () => { if (!this.sure) { this.sure = true; x.textContent = hin ? 'Wirklich abbrechen?' : `Wirklich? Kostet ${euro(s, false)}`; return; } J.abbrechen(); this.refresh(); };
  }
}
