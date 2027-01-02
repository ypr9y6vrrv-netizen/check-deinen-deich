// Anzeige des realistischen Modus: Guthaben, Kilometer, Tank, Punkte, Polizei, Tempolimit, Hinweiszeile und Bußgeldbescheid.
// Bekommt je Bild das Ergebnis von RealMode.hudInfo() (null = Modus aus) und schreibt nur, was sich geändert hat.
import { signText } from '../shared/limits.js';
import { euro } from '../real/rules.js';
import { icon } from './icons.js';
import { fmtDist } from '../navi/icons.js';

const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (parent) parent.appendChild(e); return e; };
const txt = (e, s) => { if (e._t !== s) { e._t = s; e.textContent = s; } };
const show = (e, on) => { if (e._on !== on) { e._on = on; e.style.display = on ? '' : 'none'; } };
const de = (v, d = 0) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });

export class RealHud {
  constructor(root) {
    this.root = root; this.onAction = null; const act = () => { if (this.onAction) this.onAction(); };
    const b = this.box = el('div', 'hud-real', root);
    const top = el('div', 'rl-top', b); this.money = el('b', 'rl-money', top); this.pop = el('span', 'rl-pop', top);
    const km = el('div', 'rl-km', b); this.km = el('span', '', km); this.next = el('span', 'rl-next', km); this.part = el('i', '', el('div', 'rl-thin', b));
    const tank = this.tank = el('div', 'rl-tank', b); this.pumpIcon = el('span', 'rl-ico', tank); this.fill = el('i', '', el('div', 'rl-bar', tank)); this.pct = el('b', '', tank);
    this.range = el('div', 'rl-sub', b);
    const pts = this.pts = el('div', 'rl-pts', b); el('span', '', pts, 'Punkte'); this.dots = [...Array(8)].map(() => el('i', '', pts));
    const cop = this.cop = el('div', 'rl-cop', b); this.copText = el('div', 'rl-coptext', cop); this.copFill = el('i', '', el('div', 'rl-bar', cop)); this.copSub = el('div', 'rl-sub', cop);
    // Tempolimit neben dem Tacho
    this.lim = el('div', 'hud-limit', root); this.limTop = el('small', '', this.lim, 'SPEED LIMIT'); this.limNum = el('b', '', this.lim);
    // Hinweis auf die Aktionstaste (auch anklickbar)
    this.act = el('button', 'hud-act', root); this.act.tabIndex = -1; this.act.addEventListener('mousedown', (e) => e.preventDefault()); this.act.onclick = () => { this.act.blur(); act(); };
    // Bußgeldbescheid
    this.ticket = el('div', 'hud-ticket', root); this.ticket.onclick = act;
    for (const e of [this.box, this.lim, this.act, this.ticket, this.cop]) { e._on = true; show(e, false); }
    this.popAt = -1; this.shown = null;
  }

  update(i, pad) {
    show(this.box, !!i); if (!i) { show(this.lim, false); show(this.act, false); show(this.ticket, false); this.shown = null; return; }
    txt(this.money, euro(i.geld, Math.abs(i.geld) < 1000)); this.money.classList.toggle('minus', i.geld < 0);
    if (i.pop && i.pop.t !== this.popAt) { this.popAt = i.pop.t; txt(this.pop, (i.pop.v > 0 ? '+' : '−') + euro(Math.abs(i.pop.v), Math.abs(i.pop.v % 1) > 0.001)); this.pop.className = 'rl-pop ' + (i.pop.v > 0 ? 'plus' : 'minus'); void this.pop.offsetWidth; this.pop.classList.add('go'); } else if (!i.pop && this.pop._t) { txt(this.pop, ''); this.pop.className = 'rl-pop'; }
    txt(this.km, de(i.km + i.part, 1) + ' km'); txt(this.next, `+5 € in ${fmtDist((1 - i.part) * 1000)}`); this.part.style.width = (i.part * 100).toFixed(1) + '%';
    { const k = i.kind === 'ev' ? 'battery' : 'fuel'; if (this.pumpIcon._t !== k) { this.pumpIcon._t = k; this.pumpIcon.innerHTML = icon(k); } } const p = Math.max(0, Math.min(1, i.tank)); this.fill.style.width = (p * 100).toFixed(1) + '%'; txt(this.pct, Math.round(p * 100) + ' %'); this.tank.className = 'rl-tank' + (i.low > 1 ? ' empty' : i.low ? ' low' : '') + (i.pump ? ' pump' : '');
    txt(this.range, i.pump ? `${i.pump.name} · ${de(i.pump.n, 1)} ${i.unit} · ${euro(i.pump.sum)}` : i.low > 1 ? (i.kind === 'ev' ? 'Batterie leer' : 'Tank leer') : `${de(i.fuel, i.fuel < 100 ? 1 : 0)} ${i.unit} · ca. ${de(Math.round(i.range))} km`);
    this.dots.forEach((d, k) => d.classList.toggle('on', k < i.p));
    // Polizei: Aufmerksamkeit oder laufende Verfolgung
    const c = i.chase; show(this.cop, !!c || i.heat > 0.02); this.box.classList.toggle('chase', !!c);
    if (c) {
      const hid = c.away > 1.5; txt(this.copText, `Verfolgung ${'★'.repeat(c.lvl)}${'☆'.repeat(3 - c.lvl)}`); this.copFill.style.width = ((c.stop > 0.05 ? Math.min(1, c.stop) : Math.min(1, c.away / c.lose)) * 100).toFixed(0) + '%'; this.cop.className = 'rl-cop ' + (c.stop > 0.05 ? 'stop' : hid ? 'away' : 'seen');
      txt(this.copSub, c.stop > 0.05 ? 'Du hältst an …' : hid ? 'Außer Sicht – bleib in Deckung' : c.n ? `${c.n} Streifenwagen · ${fmtDist(c.near)}` : 'Streifenwagen unterwegs');
    } else if (i.heat > 0.02) { txt(this.copText, 'Die Polizei wird aufmerksam'); this.copFill.style.width = (i.heat * 100).toFixed(0) + '%'; this.cop.className = 'rl-cop warm'; txt(this.copSub, i.note || ''); }
    // Tempolimit
    const L = i.lim, us = i.land === 'us'; show(this.lim, L !== undefined && (L > 0 || i.land === 'de')); if (this.lim._on) { this.lim.className = 'hud-limit' + (us ? ' us' : '') + (L ? '' : ' free') + (i.over > 3 ? ' over' : ''); txt(this.limNum, L ? signText(L, i.land) : ''); }
    show(this.act, !!i.act); if (i.act) txt(this.act, pad ? i.act.replace('Enter:', 'Steuerkreuz ◀▶:') : i.act);
    if (i.ticket !== this.shown) { this.shown = i.ticket; show(this.ticket, !!i.ticket); if (i.ticket) this._ticket(i.ticket, pad, i.land); }
  }

  _ticket(T, pad, land) {
    const t = this.ticket; t.textContent = ''; const free = !T.eur && !T.p; el('div', 'tk-head', t, land === 'de' ? 'POLIZEI' : 'POLICE'); el('h2', '', t, free ? 'Verkehrskontrolle' : 'Bußgeldbescheid');
    const L = el('table', '', t), row = (a, b, c, cls) => { const r = el('tr', cls || '', L); el('td', '', r, a); el('td', 'n', r, b); el('td', 'n', r, c); };
    if (free) row('Alles in Ordnung – gute Weiterfahrt!', '', ''); else { row('Verstoß', 'Betrag', 'Punkte', 'th'); for (const q of T.list) row(q.n > 1 ? `${q.n} × ${q.text}` : q.text, euro(q.eur, false), q.p ? String(q.p) : '–'); row('Summe', euro(T.eur, false), T.p ? String(T.p) : '–', 'sum'); }
    if (T.ban) el('p', '', t, `Dazu käme ${T.ban > 1 ? T.ban + ' Monate' : '1 Monat'} Fahrverbot – im Spiel darfst du weiterfahren.`); if (T.mpu) el('p', '', t, '8 Punkte erreicht: Führerschein weg. MPU und neuer Führerschein sind schon abgezogen.');
    el('div', 'tk-go', t, (pad ? 'Steuerkreuz ◀▶' : 'Enter') + (free ? ': weiterfahren' : ': bezahlen und weiterfahren'));
  }
}

// Zeichen auf der Minikarte: Tankstellen, Blitzer, Streifenwagen. X rechnet Weltkoordinaten in Bildpunkte um
export function drawMarks(c, list, X, S, R) {
  const blink = performance.now() % 500 < 250; for (const m of list) {
    let [x, y] = X(m.x, m.z); const dx = x - R, dy = y - R, d = Math.hypot(dx, dy);
    if (m.k === 'cop') { const out = d > R - 16; if (out) { x = R + dx / d * (R - 16); y = R + dy / d * (R - 16); } c.beginPath(); c.arc(x, y, out ? 8 : 10, 0, Math.PI * 2); c.fillStyle = blink ? '#2f7dff' : '#ff3040'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); continue; }
    if (m.k === 'job') { if (d > R - 16) { x = R + dx / d * (R - 16); y = R + dy / d * (R - 16); } c.fillStyle = '#ffcc00'; c.strokeStyle = '#14171b'; c.lineWidth = 2; c.beginPath(); c.roundRect(x - 11, y - 11, 22, 22, 5); c.fill(); c.stroke(); c.strokeRect(x - 5.5, y - 5.5, 11, 11); c.beginPath(); c.moveTo(x - 5.5, y - 1.5); c.lineTo(x + 5.5, y - 1.5); c.stroke(); continue; }
    if (d > R - 10) continue;
    if (m.k === 'fuel') {   // Zapfsäule
      c.fillStyle = '#1769d2'; c.beginPath(); c.roundRect(x - 11, y - 11, 22, 22, 5); c.fill(); c.fillStyle = '#fff'; c.fillRect(x - 6, y - 7, 8, 14); c.fillStyle = '#1769d2'; c.fillRect(x - 4.5, y - 5, 5, 4); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 2, y + 1); c.lineTo(x + 5, y + 1); c.lineTo(x + 5, y + 5); c.lineTo(x + 7.5, y + 5); c.lineTo(x + 7.5, y - 3); c.lineTo(x + 4.5, y - 6.5); c.stroke();
    } else { c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.fillStyle = '#ffd23f'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#14171b'; c.stroke(); c.fillStyle = '#14171b'; c.fillRect(x - 5, y - 3, 10, 7); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x, y + 0.5, 2, 0, Math.PI * 2); c.fill(); }
  }
}
