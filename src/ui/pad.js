// Controller-Bedienung der Menüs: die gerade gewählte Schaltfläche wird hervorgehoben.
// Richtung (D-Pad oder linker Stick) springt zur nächsten Schaltfläche in diese Richtung,
// A klickt sie an, Schieberegler lassen sich mit links/rechts verstellen.
const SEL = 'button, input:not([type=hidden]), select, textarea, .card, .tab, [tabindex="0"]';

const center = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
const visible = (e) => !e.disabled && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';

export class PadNav {
  // scopeFn liefert das gerade offene Menü-Element oder null
  constructor(input, scopeFn) {
    this.scopeFn = scopeFn;
    this.cur = null;
    input.on('padNav', (d) => this.move(d));
    input.on('padOk', () => this.ok());
  }

  clear() { if (this.cur) this.cur.classList.remove('padfocus'); this.cur = null; }

  setCur(e) {
    if (this.cur && this.cur !== e) this.cur.classList.remove('padfocus');
    this.cur = e;
    e.classList.add('padfocus');
    if (e.scrollIntoView) e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  move({ dx, dy }) {
    const scope = this.scopeFn();
    if (!scope) { this.clear(); return; }
    const list = [...scope.querySelectorAll(SEL)].filter(visible);
    if (!list.length) return;
    if (!this.cur || !list.includes(this.cur)) {
      this.clear();
      this.setCur(list.find((e) => e === document.activeElement) || list[0]);
      return;
    }
    const cur = this.cur;
    // Schieberegler: links/rechts verstellt den Wert
    if (cur.type === 'range' && dx) {
      const step = Number(cur.step) || 1;
      const v = Math.min(Number(cur.max), Math.max(Number(cur.min), Number(cur.value) + dx * step));
      if (v !== Number(cur.value)) { cur.value = v; cur.dispatchEvent(new Event('input', { bubbles: true })); cur.dispatchEvent(new Event('change', { bubbles: true })); }
      return;
    }
    const c = center(cur);
    let best = null, score = Infinity;
    for (const e of list) {
      if (e === cur) continue;
      const q = center(e);
      const ddx = q.x - c.x, ddy = q.y - c.y;
      const along = dx ? ddx * dx : ddy * dy;
      const across = dx ? Math.abs(ddy) : Math.abs(ddx);
      if (along <= 4) continue;
      const s = along + across * 2;
      if (s < score) { score = s; best = e; }
    }
    if (best) this.setCur(best);
  }

  ok() {
    const scope = this.scopeFn();
    const cur = this.cur;
    if (!scope || !cur || !scope.contains(cur) || !visible(cur)) return;
    cur.click();
  }
}
