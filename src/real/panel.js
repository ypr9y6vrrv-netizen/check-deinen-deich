// Menü-Reiter „Realistisch“: Modus an/aus, Stand (Geld, Tank, Punkte), Einstellungen, letzte Bußgelder
import { label } from '../ui/icons.js';
import { CARS } from '../vehicles/specs.js';
import { LICENCE, CLEAN_KM, START_MONEY, tankOf, euro } from './rules.js';

const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) label(e, text); if (parent) parent.appendChild(e); return e; };
const num = (v, d = 0) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });

export class RealPane {
  constructor(app, root) {
    this.app = app; this.root = root; const card = (p) => el('section', 'card', p), LC = el('div', 'col', root), RC = el('div', 'col', root), L0 = card(LC), L = card(LC), L2 = card(LC), R = card(RC), R2 = card(RC), M = () => this.app.real;
    this.btn = el('button', 'switch big', L0); { const t = el('span', '', this.btn); el('b', '', t, 'Realistischer Modus'); el('small', '', t, 'Tank, Geld, Blitzer und Polizei beim freien Fahren'); el('i', '', this.btn); } this.btn.onclick = () => { M().setOn(!M().S.on); this.refresh(); };
    this.hint = el('div', 'muted', L0);
    el('h3', '', L, 'So geht es'); const ul = el('ul', 'rl-help', L);
    for (const [a, b] of [
      ['Geld verdienen', `Jeder gefahrene Kilometer bringt 5 €. Los geht es mit ${START_MONEY} €.`],
      ['Tanken', 'Jedes Auto hat einen eigenen Tank (Elektroautos eine Batterie). An eine Zapfsäule fahren, anhalten, Enter drücken. Ist der Tank fast leer, zeigt Enter den Weg zur nächsten Tankstelle; ist er ganz leer, kommt die Pannenhilfe.'],
      ['Verkehrsregeln', 'Tempolimit, rote Ampeln, Einbahnstraßen, Gegenfahrbahn, Gehwege, Bahnschranken, Licht und Unfälle werden beachtet. V lässt den Tempobegrenzer den Schildern folgen.'],
      ['Blitzer', 'Säulen, Starenkästen, Rotlichtblitzer und Anhänger am Straßenrand. Wer geblitzt wird, zahlt sofort.'],
      ['Polizei', 'Zu viele Verstöße und die Streife nimmt die Verfolgung auf. Anhalten heißt bezahlen, entkommen heißt: lange genug außer Sicht bleiben.'],
      ['Punkte', `Bei 8 Punkten ist der Führerschein weg (${euro(LICENCE, false)}). ${CLEAN_KM} km ohne Verstoß löschen einen Punkt.`],
    ]) { const li = el('li', '', ul); el('b', '', li, a + ': '); li.append(b); }
    el('h3', '', L2, 'Verbrauch'); const seg = el('div', 'seg eq', L2); this.burn = [[1, 'Echt'], [3, '3-fach'], [6, '6-fach']].map(([v, n]) => { const b = el('button', 'segb', seg, n); b.onclick = () => { M().set('burn', v); this.refresh(); }; b.dataset.v = v; return b; });
    el('div', 'muted', L2, 'Mit echtem Verbrauch reicht ein voller Tank für einige hundert Kilometer. 3- oder 6-fach heißt: öfter tanken.');
    const row = el('label', 'chk', L2); this.cams = el('input', '', row); this.cams.type = 'checkbox'; el('span', '', row, 'Blitzer auf der Minikarte zeigen'); this.cams.onchange = () => M().set('cams', this.cams.checked);
    el('h3', '', R, 'Dein Stand'); this.info = el('div', 'traffic-info', R); this.rows = {};
    for (const [k, n] of [['geld', 'Guthaben'], ['km', 'Gefahren'], ['tank', 'Tank'], ['range', 'Reichweite'], ['p', 'Punkte in Flensburg'], ['stat', 'Geblitzt · kontrolliert · entkommen'], ['strafe', 'Bußgelder bisher'], ['getankt', 'Tankkosten bisher']]) { const d = el('div', '', this.info); el('span', '', d, n); this.rows[k] = el('b', '', d); }
    const acts = el('div', 'acts', R); this.go = el('button', 'btn', acts, '⛽ Navi zur nächsten Tankstelle'); this.go.onclick = () => { M().toStation(); this.app.closeMenu(); };
    this.zero = el('button', 'btn del', acts, 'Neu anfangen'); this.zero.onclick = () => { if (!this.sure) { this.sure = true; this.zero.textContent = 'Wirklich alles zurücksetzen?'; return; } M().resetAll(); this.refresh(); this.app.toast('Realistischer Modus: neuer Anfang'); };
    el('h3', '', R2, 'Letzte Bußgelder'); this.log = el('div', 'traffic-info', R2);
    el('p', 'note', R2, 'Die Karte enthält keine echten Tempolimits: Sie folgen den allgemeinen Regeln (innerorts 50, außerorts 100, Autobahn frei) aus Straßenart und Bebauung. Auch die Blitzer-Standorte sind erfunden. Die Bußgelder folgen dem deutschen Bußgeldkatalog, gerundet auf wenige Fälle; Fahrverbote werden genannt, aber nicht vollstreckt. Flucht, MPU und Punkteabbau sind Spielwerte.');
  }

  refresh() {
    const M = this.app.real, S = M.S, on = S.on, r = this.rows; this.sure = false; this.zero.textContent = 'Neu anfangen'; M._spec(); const T = M.T;
    this.btn.classList.toggle('on', on); this.btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    this.hint.textContent = on && !M.live ? 'Im Rennen und beim Verstecken pausiert der Modus.' : this.app.battle.active ? 'In der Open World gilt der Modus nur für dich – jeder entscheidet selbst.' : 'Der Stand wird automatisch in diesem Browser gespeichert.';
    this.burn.forEach(b => b.classList.toggle('on', +b.dataset.v === S.burn)); this.cams.checked = S.cams;
    r.geld.textContent = euro(S.geld); r.km.textContent = num(S.km + S.part / 1000, 1) + ' km'; r.tank.textContent = `${num(M.fuel, 1)} von ${num(T.cap)} ${T.unit}`; r.range.textContent = `ca. ${num(Math.round(M.range))} km`; r.p.textContent = `${S.punkte} von 8`;
    r.stat.textContent = `${S.stat.geblitzt} · ${S.stat.gefasst} · ${S.stat.entkommen}`; r.strafe.textContent = euro(S.stat.strafe, false); r.getankt.textContent = euro(S.stat.getankt); this.go.disabled = !on || !this.app.started || this.app.naviLocked();
    this.log.textContent = ''; if (!S.log.length) el('div', '', this.log, 'Noch keine – vorbildlich!'); for (const q of S.log.slice(0, 8)) { const d = el('div', '', this.log); el('span', '', d, q.text); el('b', '', d, euro(q.eur, false) + (q.p ? ` · ${q.p} P.` : '')); }
  }
}
// Zeile für das Datenblatt im Fahrzeugmenü
export function tankText(id) { const c = CARS.find(q => q.id === id), T = tankOf(c); return `${num(T.cap)} ${T.unit} (realistischer Modus)`; }
