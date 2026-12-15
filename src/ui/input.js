import { codeHash } from '../shared/secret.js';
// Tastatur- und Gamepad-Eingabe
// Geheimcodes (nicht in der Steuerungsübersicht). Im Quelltext steht nur der Prüfwert (codeHash), nicht der Code.
// n: Länge des Codes wie getippt (Ziffern und Kommas)
const SECRET_CODES = [
  { n: 3, h: '2gbl61vprlm', ev: 'secret600' },     // Stufe 600
  { n: 3, h: 'pe3bx4gy35', ev: 'secret800' },        // Stufe 800 (8.00 bzw. 8,00 bzw. 800)
  { n: 6, h: '1rfemj5eazy', ev: 'secret1000' },    // Stufe 1000 (Kommas und Punkte zählen nicht)
];

const ACTIONS = {
  KeyC: 'camera', KeyT: 'traffic', KeyM: 'map', KeyL: 'lights', KeyR: 'reset', Escape: 'menu', KeyP: 'menu',
  KeyF: 'fullscreen', KeyG: 'gearbox', KeyK: 'mute', KeyJ: 'tc', KeyU: 'units', KeyO: 'hud', KeyN: 'timeFast', KeyB: 'look', KeyZ: 'quick', KeyX: 'esc', KeyI: 'abs', KeyV: 'limit', KeyY: 'quick',
  Digit1: 'cam1', Digit2: 'cam2', Digit3: 'cam3', Digit4: 'cam4', Digit5: 'cam5', Tab: 'navi', Backquote: 'naviRepeat',
  Delete: 'naviClear', Backspace: 'naviClear',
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
    // Trennzeichen (Komma, Punkt) werden ignoriert, damit man 6,18,03,5 oder 6.18.03.5 eingeben kann
    const tok = /^(Digit|Numpad)[0-9]$/.test(e.code) ? e.code.slice(-1) : '';
    if (tok && this.enabled) {
      const now = e.timeStamp || performance.now();   // Zeitpunkt des Tastendrucks (auch wenn ein Bild länger dauert)
      if (now - (this._codeT || 0) > 2000) this._code = '';
      this._codeT = now; this._code = ((this._code || '') + tok).slice(-12);
      for (const { n, h, ev } of SECRET_CODES) {
        if (this._code.length >= n && codeHash(this._code.slice(-n)) === h) { this._code = ''; this._emit(ev); break; }
      }
    }
    if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'PageUp') this._shiftUpQ = true;
    if (e.code === 'KeyQ' || e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'PageDown') this._shiftDownQ = true;
    const a = ACTIONS[e.code];
    if (a) { if (a === 'menu' || a === 'navi' || this.enabled) this._emit(a); }
  }

  poll(dt) {
    const k = this.keys, s = this.state;
    if (!this.enabled) {
      s.throttle = 0; s.brake = 0; s.steer = 0; s.handbrake = false; s.shiftUp = false; s.shiftDown = false; s.horn = false;
      this._shiftUpQ = this._shiftDownQ = false;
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
    s.lookBack = k.has('KeyB');
    s.shiftUp = this._shiftUpQ; s.shiftDown = this._shiftDownQ;
    this._shiftUpQ = false; this._shiftDownQ = false;
    // Gamepad
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = this.padIndex >= 0 ? pads[this.padIndex] : [...pads].find(Boolean);
    if (p && p.connected) {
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
      if (pressed(2)) s.lookBack = true;
      // rechter Stick: Kamera umsehen
      const rx = p.axes[2] || 0, ry = p.axes[3] || 0;
      if (Math.abs(rx) > 0.15 || Math.abs(ry) > 0.15) { this.mouse.dx += rx * dt * 400; this.mouse.dy += ry * dt * 200; this.mouse.lastMove = performance.now(); }
      this.padPrev = p.buttons.map(x => x.pressed);
    }
    return s;
  }

  takeMouse() { const m = { dx: this.mouse.dx, dy: this.mouse.dy, wheel: this.mouse.wheel, down: this.mouse.down, idle: performance.now() - (this.mouse.lastMove || 0) }; this.mouse.dx = 0; this.mouse.dy = 0; this.mouse.wheel = 0; return m; }
}
