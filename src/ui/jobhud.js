// Anzeige des laufenden Auftrags beim Fahren: Firma, Fracht, Ziel, Frist, Schaden und am Ende der Lieferschein
import { euro } from '../real/rules.js';
import { fmtDist } from '../navi/icons.js';

const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (parent) parent.appendChild(e); return e; };
const txt = (e, s) => { if (e._t !== s) { e._t = s; e.textContent = s; } };
const show = (e, on) => { if (e._on !== on) { e._on = on; e.style.display = on ? '' : 'none'; } };
const uhr = (s) => { const a = Math.abs(Math.ceil(s)), h = Math.floor(a / 3600), m = Math.floor(a / 60) % 60; return (s < 0 ? '−' : '') + (h ? `${h}:${String(m).padStart(2, '0')}` : m) + ':' + String(a % 60).padStart(2, '0'); };

export class JobHud {
  constructor(root) {
    this.onAction = null; const act = () => { if (this.onAction) this.onAction(); }, b = this.box = el('div', 'hud-job', root); this.firma = el('div', 'jh-firma', b); this.fracht = el('b', 'jh-fracht', b); this.ziel = el('div', 'jh-ziel', b); const r = this.zeile = el('div', 'jh-zeile', b); this.frist = el('span', 'jh-frist', r); this.dmg = el('span', 'jh-dmg', r); this.note = el('div', 'jh-note', b);
    this.act = el('button', 'hud-act', root); this.act.tabIndex = -1; this.act.addEventListener('mousedown', (e) => e.preventDefault()); this.act.onclick = () => { this.act.blur(); act(); }; this.schein = el('div', 'hud-ticket hud-schein', root); this.schein.onclick = act; for (const e of [this.box, this.act, this.schein, this.note]) { e._on = true; show(e, false); } this.shown = null;
  }
  update(i, pad) {
    const r = i && i.result || null; if (r !== this.shown) { this.shown = r; show(this.schein, !!r); if (r) this._schein(r, pad); } const on = !!i && !r; show(this.box, on); show(this.act, on && !!i.act); if (!on) return;
    if (this.firma._f !== i.farbe) { this.firma._f = i.farbe; this.firma.style.setProperty('--f', i.farbe); } txt(this.firma, i.firma); txt(this.fracht, i.fracht); txt(this.ziel, `${i.was === 'beladen' ? 'Abholen' : 'Ziel'}: ${i.ziel} · ${fmtDist(i.d)}`);
    show(this.zeile, i.rest !== null); if (i.rest !== null) { txt(this.frist, i.rest < 0 ? `Verspätet ${uhr(-i.rest)}` : `Frist ${uhr(i.rest)}`); this.frist.className = 'jh-frist' + (i.rest < 0 ? ' rot' : i.rest < i.frist * 0.15 ? ' gelb' : ''); txt(this.dmg, `Schaden ${Math.floor(i.dmg)} %`); this.dmg.className = 'jh-dmg' + (i.dmg >= 10 ? ' rot' : i.dmg >= 1 ? ' gelb' : ''); }
    show(this.note, !!i.note); txt(this.note, i.note); if (i.act) txt(this.act, pad ? i.act.replace('Enter:', 'Steuerkreuz ◀▶:') : i.act);
  }
  _schein(r, pad) {
    const t = this.schein; t.textContent = ''; el('div', 'tk-head', t, `${r.f} · ${r.art}`); el('h2', '', t, 'Lieferschein'); el('p', '', t, `${r.fracht}, ${r.von} → ${r.nach}`); const L = el('table', '', t); for (const [a, v] of r.posten) { const q = el('tr', '', L); el('td', '', q, a); el('td', 'n', q, euro(v, false)); } const q = el('tr', 'sum', L); el('td', '', q, 'Auszahlung'); el('td', 'n', q, euro(r.sum, false));
    el('p', '', t, `+${r.xp} Erfahrung`); if (r.auf) el('p', 'jh-auf', t, `Stufe ${r.auf} erreicht: ${r.titel}${r.neu.length ? `. Neu: ${r.neu.join(', ')}` : ''}`); el('div', 'tk-go', t, (pad ? 'Steuerkreuz ◀▶' : 'Enter') + ': weiter');
  }
}
