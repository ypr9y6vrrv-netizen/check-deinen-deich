// Menü-Reiter „Spielstand“: Weiterfahren, aktueller Stand, Speicherplätze, Export/Import
import { label } from '../ui/icons.js';
import { describeState } from './savegame.js';

const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) label(e, text); if (parent) parent.appendChild(e); return e; };
const ago = (t) => {
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 60) return `vor ${s} s`;
  if (s < 3600) return `vor ${Math.round(s / 60)} min`;
  if (s < 86400 * 2) return `vor ${Math.round(s / 3600)} h`;
  return `vor ${Math.round(s / 86400)} Tagen`;
};

export class SavePane {
  constructor(menu, pane) {
    this.menu = menu; this.app = menu.app; this.pane = pane;
    const S = this.app.save;
    const left = el('section', 'save-left card', pane);
    this.resume = el('div', 'save-resume', left);
    el('h3', '', left, 'Aktueller Stand');
    this.cur = el('div', 'save-cur', left);
    const nrow = el('div', 'search-row', left);
    this.nameIn = el('input', 'search', nrow);
    this.nameIn.placeholder = 'Name (optional), z. B. „Vor dem Elbtunnel“';
    this.nameIn.maxLength = 60;
    const sBtn = el('button', 'btn primary', nrow, '💾 Speichern');
    sBtn.onclick = () => {
      const err = S.saveNew(this.nameIn.value.trim());
      this.app.toast(err || 'Spielstand gespeichert');
      if (!err) this.nameIn.value = '';
      this.refresh();
    };
    this.nameIn.onkeydown = (e) => { if (e.key === 'Enter') sBtn.onclick(); };
    const qrow = el('div', 'seg', left);
    const qBtn = el('button', 'segb', qrow, '⚡ Schnellspeichern (Strg+S)');
    qBtn.onclick = () => { const err = S.quick(); this.app.toast(err || 'Schnell gespeichert'); this.refresh(); };
    this.autoInfo = el('div', 'muted save-auto', left);
    el('h3', '', left, 'Als Datei');
    const frow = el('div', 'seg', left);
    const exBtn = el('button', 'segb', frow, '⬇ Exportieren');
    exBtn.title = 'Alle Spielstände und den aktuellen Stand als JSON-Datei herunterladen';
    exBtn.onclick = () => { S.exportFile().then(n => this.app.toast('Datei gespeichert: ' + n), e => this.app.toast(e.message || 'Export nicht möglich')); };
    const imBtn = el('button', 'segb', frow, '⬆ Importieren');
    const file = el('input', '', left); file.type = 'file'; file.accept = '.json,application/json'; file.style.display = 'none';
    imBtn.onclick = () => file.click();
    file.onchange = async () => {
      const f = file.files && file.files[0];
      file.value = '';
      try {
        const r = await S.importFile(f);
        this.app.toast(r.added ? `${r.added} Spielstand${r.added === 1 ? '' : 'stände'} importiert` : 'Keine neuen Spielstände in der Datei');
        this.importedCurrent = r.current;
      } catch (e) { this.app.toast(e.message); }
      this.refresh();
    };
    this.note = el('p', 'note', left);
    const right = el('section', 'save-right card', pane);
    el('h3', '', right, 'Gespeicherte Stände');
    this.list = el('div', 'save-list', right);
  }

  _load(st, label) {
    const err = this.app.save.apply(st);
    if (err) { this.app.toast(err); return; }
    this.app.toast('Geladen: ' + label);
    this.app.closeMenu();
  }

  refresh() {
    const a = this.app, S = a.save;
    // Weiterfahren (vor dem ersten Start, wenn ein automatischer Stand existiert)
    this.resume.replaceChildren();
    const auto = S.loadAuto();
    if (!a.started && auto) {
      const d = describeState(auto);
      const box = el('div', 'save-box', this.resume);
      el('div', 'save-title', box, 'Willkommen zurück!');
      el('div', '', box, `Letzter Stand: ${d.where} · ${d.car} · ${d.clock}`);
      el('div', 'muted', box, `gespeichert ${ago(auto.t)} · insgesamt ${d.odo} gefahren`);
      const b = el('button', 'btn big primary', box, '▶ Weiterfahren');
      b.onclick = () => this._load(auto, d.where);
      const n = el('button', 'btn small', box, 'Stattdessen neu beginnen');
      n.onclick = () => { a.lastPlace = a.defaultPlace(); a.navi.cancel(true); this.app.toast('Neuer Start: ' + a.lastPlace.name); this.menu.show('car'); };
    }
    if (this.importedCurrent) {
      const st = this.importedCurrent, d = describeState(st);
      const box = el('div', 'save-box', this.resume);
      el('div', '', box, `Stand aus der Datei: ${d.where} · ${d.car} · ${d.when}`);
      const b = el('button', 'btn', box, 'Diesen Stand laden');
      b.onclick = () => { this.importedCurrent = null; this._load(st, d.where); };
    }
    // Aktueller Stand
    const snap = S.snapshot();
    this.cur.replaceChildren();
    if (snap) {
      const d = describeState(snap);
      el('div', '', this.cur, `${d.where}${snap.road && snap.road !== d.where ? ' · ' + snap.road : ''}`);
      el('div', 'muted', this.cur, `${d.car} · ${d.clock} · ${d.odo} gefahren${snap.navi ? ' · Navi-Ziel: ' + snap.navi.name : ''}`);
    } else el('div', 'muted', this.cur, a.battle && a.battle.active ? 'Im Battle-Modus wird nicht gespeichert – dein Stand der freien Fahrt bleibt erhalten.' : 'Speichern ist möglich, sobald du fährst.');
    this.autoInfo.textContent = !S.available ? 'Der lokale Speicher ist in diesem Browser gesperrt – bitte „Exportieren“ nutzen.'
      : S.lastAuto ? `Automatisch gespeichert ${ago(S.lastAuto)} (alle 10 s und beim Schließen)` : 'Wird während der Fahrt alle 10 s automatisch gespeichert.';
    this.note.textContent = 'Spielstände liegen nur in diesem Browser auf diesem Gerät (lokaler Speicher). Zum Sichern oder Mitnehmen auf ein anderes Gerät „Exportieren“ und dort „Importieren“.';
    // Liste
    this.list.replaceChildren();
    const slots = S.slots();
    if (!slots.length) el('div', 'muted', this.list, 'Noch keine gespeicherten Stände.');
    for (const x of slots) {
      const d = describeState(x.st);
      const row = el('div', 'save-row', this.list);
      const info = el('div', 'save-info', row);
      el('b', '', info, x.name);
      el('span', '', info, `${d.where} · ${d.car} · ${d.when} · ${d.odo}`);
      const bl = el('button', 'btn small primary', row, 'Laden');
      bl.onclick = () => this._load(x.st, x.name);
      const bo = el('button', 'btn small', row, 'Überschreiben');
      bo.title = 'Mit dem aktuellen Stand überschreiben';
      bo.disabled = !snap;
      bo.onclick = () => { const err = S.overwrite(x.id); this.app.toast(err || 'Überschrieben: ' + x.name); this.refresh(); };
      const bd = el('button', 'btn small', row, '✕');
      bd.title = 'Löschen';
      bd.onclick = () => {
        if (bd.dataset.sure) { S.remove(x.id); this.app.toast('Gelöscht: ' + x.name); this.refresh(); return; }
        bd.dataset.sure = '1'; bd.textContent = 'Löschen?'; setTimeout(() => { if (bd.isConnected) { label(bd, '✕'); delete bd.dataset.sure; } }, 3000);
      };
    }
  }
}
