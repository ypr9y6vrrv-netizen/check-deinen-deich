import { codeHash, slowHash } from '../shared/secret.js';
// Tastatur- und Gamepad-Eingabe
// Geheimcodes (nicht in der Steuerungsübersicht). Im Quelltext steht nur der Prüfwert (codeHash), nicht der Code.
// n: Anzahl der Ziffern. Bindestriche, Kommas und Punkte werden ignoriert.
const SECRET_CODES = [
  { n: 3, h: '2gbl61vprlm', ev: 'secret600' },     // Stufe 600
  { n: 3, h: 'pe3bx4gy35', ev: 'secret800' },        // Stufe 800
  { n: 12, slow: true, h: '0954a0bcb4db835feef94ada309e2da594a61f5dc730706bd471f0855af437f9', ev: 'secret1000' },   // Stufe 1000
];

// Offener Code des Hilti-Passat
const WARP_CODE = '12345', WARP2000_CODE = '1234';

const ACTIONS = {
  KeyC: 'camera', KeyT: 'traffic', KeyM: 'map', KeyL: 'lights', KeyR: 'reset', Escape: 'menu', KeyP: 'menu',
  KeyF: 'fullscreen', KeyG: 'gearbox', KeyK: 'mute', KeyJ: 'tc', KeyU: 'units', KeyO: 'hud', KeyN: 'timeFast', KeyB: 'look', KeyZ: 'quick', KeyX: 'esc', KeyI: 'abs', KeyV: 'limit', KeyY: 'quick',
  Digit1: 'cam1', Digit2: 'cam2', Digit3: 'cam3', Digit4: 'cam4', Digit5: 'cam5', Tab: 'navi', Backquote: 'naviRepeat',
  Delete: 'naviClear', Backspace: 'naviClear',
  Enter: 'action', NumpadEnter: 'action',   // realistischer Modus: tanken, bezahlen, Pannenhilfe, Weg zur Tankstelle
  Digit7: 'probe', Digit8: 'radarBig',   // Sturmjagd
  KeyH: 'ersToggle',   // Formel 1: ERS an/aus (sonst Hupe, die läuft über den Tastenzustand)
};

export class Input {
  constructor() {
    this.keys = new Set();
    this.handlers = {};
    this.state = { throttle: 0, brake: 0, steer: 0, analog: false, handbrake: false, shiftUp: false, shiftDown: false, horn: false, lookBack: false };
    this.enabled = true;
    this._shiftUpQ = false; this._shiftDownQ = false;
    this.padPrev = [];
    this.padIndex = -1;
    this.menuOpen = () => false;   // von main.js gesetzt: true, solange ein Menü offen ist (Controller steuert dann die Auswahl)
    this._navKey = ''; this._navT = 0;
    this.mouse = { dx: 0, dy: 0, down: false, wheel: 0 };
    window.addEventListener('keydown', (e) => this._down(e));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    window.addEventListener('gamepadconnected', (e) => { this.padIndex = e.gamepad.index; this._emit('gamepad', e.gamepad.id); });
    window.addEventListener('gamepaddisconnected', () => { this.padIndex = -1; });
  }

  attachCanvas(canvas) {
    canvas.addEventListener('pointerdown', (e) => { this.mouse.down = true; this.mouse.lastMove = performance.now(); canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointerup', () => { this.mouse.down = false; this.mouse.lastMove = performance.now(); });
    canvas.addEventListener('pointermove', (e) => { if (this.mouse.down) { this.mouse.dx += e.movementX; this.mouse.dy += e.movementY; this.mouse.lastMove = performance.now(); } });
    canvas.addEventListener('wheel', (e) => { this.mouse.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  }

  on(action, fn) { (this.handlers[action] || (this.handlers[action] = [])).push(fn); }
  _emit(action, arg) { for (const fn of this.handlers[action] || []) fn(arg); }

  _down(e) {
    // Strg+S / Cmd+S: Schnellspeichern statt „Seite speichern“ des Browsers
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') { e.preventDefault(); if (!e.repeat) this._emit('quicksave'); return; }
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      // Textfelder: Esc verlässt nur das Feld. Schalter und Regler (z. B. in den Einstellungen): Esc schließt wie gewohnt das Menü
      const toggle = tag === 'INPUT' && /^(checkbox|radio|range|button|color)$/.test(e.target.type);
      if (e.code !== 'Escape') return;
      e.target.blur();
      if (!toggle) return;
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    this.keys.add(e.code);
    // Geheimcodes während der Fahrt, schnell hintereinander (Ziffernreihe oder Ziffernblock): Ziffern und das Komma
    // (auch das Komma des Ziffernblocks) zählen, andere Tasten (Lenken, Gas …) stören nicht
    // Trennzeichen (Komma, Punkt) werden ignoriert, damit man Ziffern in Gruppen eingeben kann
    const tok = /^(Digit|Numpad)[0-9]$/.test(e.code) ? e.code.slice(-1) : '';
    if (tok && this.enabled) {
      const now = e.timeStamp || performance.now();   // Zeitpunkt des Tastendrucks (auch wenn ein Bild länger dauert)
      if (now - (this._codeT || 0) > 2000) this._code = '';
      this._codeT = now; this._code = ((this._code || '') + tok).slice(-12);
      if (this._code.endsWith(WARP_CODE)) { this._code = ''; this._emit('warp'); return; }
      if (this._code.endsWith(WARP2000_CODE)) this._emit('warp2000');   // Ziffern bleiben stehen: Eine 5 danach ergibt den vollen Warp
      for (const { n, h, ev, slow } of SECRET_CODES) {
        if (this._code.length >= n && (slow ? slowHash : codeHash)(this._code.slice(-n)) === h) { this._code = ''; this._emit(ev); break; }
      }
    }
    if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'PageUp') this._shiftUpQ = true;
    if (e.code === 'KeyQ' || e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'PageDown') this._shiftDownQ = true;
    const a = ACTIONS[e.code];
    if (a) { if (a === 'menu' || a === 'navi' || this.enabled) this._emit(a); }
  }

  poll(dt) {
    const k = this.keys, s = this.state;
    // Menü offen oder pausiert: der Controller bedient das Menü, das Auto steht still
    if (!this.enabled || this.menuOpen()) {
      s.throttle = 0; s.brake = 0; s.steer = 0; s.handbrake = false; s.shiftUp = false; s.shiftDown = false; s.horn = false; s.lookBack = false; s.nos = false;
      this._shiftUpQ = this._shiftDownQ = false;
      this._padMenuPoll(this._pad());
      return s;
    }
    const up = k.has('KeyW') || k.has('ArrowUp');
    const down = k.has('KeyS') || k.has('ArrowDown');
    const left = k.has('KeyA') || k.has('ArrowLeft');
    const right = k.has('KeyD') || k.has('ArrowRight');
    // Tastatur: weiche Rampen
    const tT = up ? 1 : 0, bT = down ? 1 : 0;
    s.throttle += Math.max(-dt * 8, Math.min(dt * 5, tT - s.throttle));
    s.brake += Math.max(-dt * 10, Math.min(dt * 7, bT - s.brake));
    s.steer = (right ? 1 : 0) - (left ? 1 : 0);
    s.analog = false;
    s.handbrake = k.has('Space');
    s.horn = k.has('KeyH');
    s.nos = k.has('Comma') || k.has('NumpadDecimal');   // NO₂-Boost, solange gehalten
    s.lookBack = k.has('KeyB');
    s.shiftUp = this._shiftUpQ; s.shiftDown = this._shiftDownQ;
    this._shiftUpQ = false; this._shiftDownQ = false;
    // Gamepad (Xbox-Controller: Standard-Belegung des Browsers)
    const p = this._pad();
    if (p) {
      const b = (i) => p.buttons[i] ? p.buttons[i].value : 0;
      const pressed = (i) => p.buttons[i] && p.buttons[i].pressed;
      const edge = (i) => pressed(i) && !this.padPrev[i];
      let ax = p.axes[0] || 0;
      const dz = 0.08;
      ax = Math.abs(ax) < dz ? 0 : (ax - Math.sign(ax) * dz) / (1 - dz);
      const rt = b(7), lt = b(6);
      if (Math.abs(ax) > 0.001 || rt > 0.02 || lt > 0.02) {
        s.steer = Math.sign(ax) * Math.pow(Math.abs(ax), 1.5);
        s.analog = true;
        s.throttle = Math.max(s.throttle * (up ? 1 : 0), rt);
        s.brake = Math.max(s.brake * (down ? 1 : 0), lt);
      }
      if (pressed(0)) s.handbrake = true;
      if (edge(5)) s.shiftUp = true;
      if (edge(4)) s.shiftDown = true;
      if (pressed(10) || pressed(11)) s.horn = s.horn || pressed(10);
      if (edge(3)) this._emit('camera');
      if (edge(1)) this._emit('reset');
      if (edge(9)) this._emit('menu');
      if (edge(8)) this._emit('map');
      if (edge(12)) this._emit('lights');
      if (edge(13)) this._emit('traffic');
      if (edge(14) || edge(15)) this._emit('action');
      if (pressed(2)) s.lookBack = true;
      // rechter Stick: Kamera umsehen
      const rx = p.axes[2] || 0, ry = p.axes[3] || 0;
      if (Math.abs(rx) > 0.15 || Math.abs(ry) > 0.15) { this.mouse.dx += rx * dt * 400; this.mouse.dy += ry * dt * 200; this.mouse.lastMove = performance.now(); }
    }
    this.padPrev = p ? p.buttons.map(x => x.pressed) : [];
    return s;
  }

  // Angeschlossener Controller oder null
  _pad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = this.padIndex >= 0 ? pads[this.padIndex] : [...pads].find(Boolean);
    return p && p.connected ? p : null;
  }

  // Menü-Bedienung mit dem Controller: linker Stick / D-Pad wählt, A bestätigt, B zurück, Start öffnet/schließt
  _padMenuPoll(p) {
    if (!p) { this.padPrev = []; return; }
    const pr = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
    const edge = (i) => pr(i) && !this.padPrev[i];
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    let dx = 0, dy = 0;
    if (pr(15) || ax > 0.6) dx = 1; else if (pr(14) || ax < -0.6) dx = -1;
    if (pr(13) || ay > 0.6) dy = 1; else if (pr(12) || ay < -0.6) dy = -1;
    if (dx && dy) dy = 0;
    const key = dy ? (dy > 0 ? 'd' : 'u') : dx ? (dx > 0 ? 'r' : 'l') : '';
    const now = performance.now();
    if (key) {
      // erster Schritt sofort, danach Wiederholung solange die Richtung gehalten wird
      if (key !== this._navKey) { this._emit('padNav', { dx, dy }); this._navT = now + 420; }
      else if (now >= this._navT) { this._emit('padNav', { dx, dy }); this._navT = now + 170; }
    }
    this._navKey = key;
    if (edge(0)) this._emit('padOk');
    if (edge(1)) this._emit('padBack');
    if (edge(9)) this._emit('menu');
    this.padPrev = p.buttons.map(x => x.pressed);
  }

  takeMouse() { const m = { dx: this.mouse.dx, dy: this.mouse.dy, wheel: this.mouse.wheel, down: this.mouse.down, idle: performance.now() - (this.mouse.lastMove || 0) }; this.mouse.dx = 0; this.mouse.dy = 0; this.mouse.wheel = 0; return m; }
}
