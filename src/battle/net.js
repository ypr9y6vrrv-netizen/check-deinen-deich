// Battle-Verbindungen. Zwei Wege mit derselben Schnittstelle:
//  • ServerLink: WebSocket zum eigenen Battle-Server (server/battle-server.mjs)
//  • ArtifactLink: im claude.ai-Artefakt der eingebaute Echtzeit-Raum (Fähigkeit „room“)
// Schnittstelle: connect(), rooms(), join(code, presence), setPresence(patch), peers(), leave(),
// onChange (bei jeder Änderung, höchstens einmal je Frame), onStatus(state, text), rtt (ms), kind
// peers(): [{ id, order, me, p }] – p ist die Presence des Teilnehmers (fremde Daten, nur lesen)
import { PROTO, DEFAULT_PORT, isTailnetIp } from './protocol.js';

const raf = (fn) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(fn, 16));

// Eingabe → WebSocket-Adresse. Erlaubt „192.168.1.20:8090“, „http://…“, „https://…“, „ws(s)://…“
export function wsUrl(input) {
  let s = String(input || '').trim();
  if (!s) return null;
  if (/^https?:\/\//i.test(s)) s = s.replace(/^http/i, 'ws');
  if (!/^wss?:\/\//i.test(s)) {
    const host = s.replace(/\/.*$/, '');
    const bare = host.replace(/:\d+$/, '');
    const hasPort = /:\d+$/.test(host);
    const local = /^(localhost|\d+\.\d+\.\d+\.\d+|\[[0-9a-f:]+\])$/i.test(bare) || !bare.includes('.');
    const secure = typeof location !== 'undefined' && location.protocol === 'https:';
    s = (secure || (!local && !hasPort) ? 'wss://' : 'ws://') + host + (hasPort || !local ? '' : ':' + DEFAULT_PORT);
  }
  try {
    const u = new URL(s);
    if (u.pathname === '/' || u.pathname === '') u.pathname = '/ws';
    u.search = ''; u.hash = '';
    return u.href;
  } catch (e) { return null; }
}

// Läuft die Seite selbst auf einem Battle-Server? Er kennzeichnet die ausgelieferte Seite mit einem <meta>-Tag;
// dann ist seine Adresse (der eigene Host) die Vorgabe.
export function detectServer() {
  if (typeof document === 'undefined' || !/^https?:$/.test(location.protocol)) return null;
  const m = document.querySelector('meta[name="weltfahrt-battle-server"]');
  return m && +m.content === PROTO ? location.host : null;
}

// Wie wurde diese Seite aufgerufen? Adresse des eigenen Rechners / Tailscale-Netz (100.64.0.0/10, *.ts.net)
export const isLocalHost = (h) => /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/i.test(h);
export const isTailnetHost = (h) => isTailnetIp(h) || /\.ts\.net$/i.test(h);

// Angaben des Battle-Servers, von dem die Seite kommt: Adressen im Heimnetz und im Tailscale-Netz, Port und – mit
// Tunnel/Funnel – die Internet-Adresse. Alles fremde Daten: nur geprüfte Werte übernehmen.
export async function serverInfo() {
  const r = await fetch('/battle-server.json', { cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  const ips = (a, ok) => Array.isArray(a) ? a.filter(x => typeof x === 'string' && /^\d{1,3}(\.\d{1,3}){3}$/.test(x) && ok(x)).slice(0, 6) : [];
  return {
    lan: ips(j.lan, x => !isTailnetIp(x)),
    ts: ips(j.ts, isTailnetIp),
    port: Number.isInteger(j.port) && j.port > 0 && j.port < 65536 ? j.port : 0,
    public: typeof j.public === 'string' && /^https:\/\/[a-z0-9.-]+$/i.test(j.public) ? j.public : null,
    tunnel: ['off', 'starting', 'up', 'failed'].includes(j.tunnel) ? j.tunnel : 'off',
    via: j.via === 'cloudflare' || j.via === 'tailscale' ? j.via : null,
  };
}

class Base {
  constructor() { this.onChange = null; this.onStatus = null; this.rtt = 0; this._pend = false; }
  _changed() {
    if (this._pend) return;
    this._pend = true;
    raf(() => { this._pend = false; if (this.onChange) this.onChange(); });
  }
  _status(s, text) { this.state = s; if (this.onStatus) this.onStatus(s, text || ''); }
}

// ------------------------------------------------------------------ eigener Server
export class ServerLink extends Base {
  constructor(address) {
    super();
    this.kind = 'server';
    this.url = wsUrl(address);
    this.map = new Map();   // id → { id, order, p }
    this.selfId = null; this.code = null; this.myP = {};
    this.out = null; this.outT = null; this.waiters = [];
    this.closedByUs = false; this.tries = 0;
  }

  get label() { try { return new URL(this.url).host; } catch (e) { return this.url; } }

  connect() {
    if (!this.url) return Promise.reject(new Error('Bitte eine Serveradresse eingeben, z. B. 192.168.1.20:8090'));
    return new Promise((resolve, reject) => {
      let done = false;
      const fail = (msg) => { if (!done) { done = true; reject(new Error(msg)); } };
      let ws;
      try { ws = new WebSocket(this.url); } catch (e) { fail('Ungültige Serveradresse'); return; }
      this.ws = ws;
      const t = setTimeout(() => { fail('Server antwortet nicht (' + this.label + ')'); try { ws.close(); } catch (e) { void e; } }, 7000);
      ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', v: PROTO }));
      ws.onerror = () => { clearTimeout(t); fail(location.protocol === 'https:' && this.url.startsWith('ws:') ? 'Von einer https-Seite aus geht nur ein Server mit wss:// (z. B. über einen Tunnel)' : 'Server nicht erreichbar (' + this.label + ')'); };
      ws.onclose = () => { clearTimeout(t); fail('Verbindung abgelehnt (' + this.label + ')'); this._closed(); };
      ws.onmessage = (e) => {
        let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (m.t === 'hi' && !done) {
          clearTimeout(t); done = true;
          if (m.v !== PROTO) { reject(new Error('Der Server hat eine andere Version – bitte Spiel und Server aktualisieren')); ws.close(); return; }
          this._status('connected');
          this._pingT = setInterval(() => this._send({ t: 'ping', c: performance.now() }), 5000);
          resolve();
        }
        this._msg(m);
      };
    });
  }

  _send(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); }
  _wait(f, ms = 7000) {
    return new Promise((resolve, reject) => {
      const w = { f, resolve, reject };
      this.waiters.push(w);
      w.t = setTimeout(() => { this.waiters.splice(this.waiters.indexOf(w), 1); reject(new Error('Keine Antwort vom Server')); }, ms);
    });
  }

  _msg(m) {
    for (const w of [...this.waiters]) if (w.f(m)) { clearTimeout(w.t); this.waiters.splice(this.waiters.indexOf(w), 1); w.resolve(m); }
    switch (m.t) {
      case 'joined':
        this.selfId = m.id; this.map.clear();
        for (const x of m.peers || []) this.map.set(x.id, { id: x.id, order: x.o, p: x.id === m.id ? this.myP : (x.p || {}) });
        this._changed(); break;
      case 'pj': if (m.id !== this.selfId) { this.map.set(m.id, { id: m.id, order: m.o, p: m.p || {} }); this._changed(); } break;
      case 'pu': {
        const x = this.map.get(m.id);
        if (x && m.p && typeof m.p === 'object') {
          const n = { ...x.p };
          for (const k of Object.keys(m.p)) { if (m.p[k] === null) delete n[k]; else n[k] = m.p[k]; }
          x.p = n; this._changed();
        }
        break;
      }
      case 'pl': if (this.map.delete(m.id)) this._changed(); break;
      case 'pong': if (typeof m.c === 'number') this.rtt = Math.round(performance.now() - m.c); break;
      case 'err': if (this.onStatus) this.onStatus('warn', m.msg || 'Serverfehler'); break;
      default: break;
    }
  }

  async rooms() {
    this._send({ t: 'rooms' });
    const m = await this._wait(x => x.t === 'rooms', 5000);
    return Array.isArray(m.list) ? m.list : [];
  }

  async join(code, presence) {
    this.code = code; this.myP = { ...presence };
    this._send({ t: 'join', room: code, p: this.myP });
    const m = await this._wait(x => x.t === 'joined' || x.t === 'err');
    if (m.t === 'err') throw new Error(m.msg || 'Beitritt nicht möglich');
  }

  // Teil-Update: sofort lokal, gebündelt alle 50 ms zum Server
  setPresence(patch) {
    const n = { ...this.myP };
    for (const k of Object.keys(patch)) { if (patch[k] === null) delete n[k]; else n[k] = patch[k]; }
    this.myP = n;
    const me = this.map.get(this.selfId);
    if (me) me.p = n;
    this.out = { ...(this.out || {}), ...patch };
    if (!this.outT) this.outT = setTimeout(() => { this.outT = null; const o = this.out; this.out = null; if (o) this._send({ t: 'p', p: o }); }, 50);
  }

  peers() { return [...this.map.values()].map(x => ({ id: x.id, order: x.order, me: x.id === this.selfId, p: x.p })); }

  _closed() {
    clearInterval(this._pingT);
    if (this.closedByUs || this.retrying || (this.state !== 'connected' && this.state !== 'reconnecting')) return;
    // Wiederverbinden und mit dem letzten Zustand neu beitreten
    if (this.tries >= 6) { this._status('closed', 'Verbindung zum Server verloren'); return; }
    this.retrying = true;
    this._status('reconnecting', 'Verbindung unterbrochen – verbinde neu …');
    const wait = Math.min(8000, 1000 * 2 ** this.tries++);
    setTimeout(async () => {
      this.retrying = false;
      if (this.closedByUs) return;
      try { await this.connect(); } catch (e) { return; }   // Fehlschlag: onclose plant den nächsten Versuch
      this.tries = 0;
      try { if (this.code) await this.join(this.code, this.myP); }
      catch (e) { this._status('closed', e.message); }
    }, wait);
  }

  leave() {
    this.closedByUs = true;
    clearInterval(this._pingT); clearTimeout(this.outT);
    this._send({ t: 'leave' });
    try { this.ws && this.ws.close(); } catch (e) { void e; }
    this.map.clear();
  }
}

// ------------------------------------------------------------------ claude.ai-Artefakt (Fähigkeit „room“)
let roomNs = null, roomTried = false;
export async function artifactRoom(timeoutMs = 15000) {
  if (roomTried) return roomNs;
  if (typeof window === 'undefined' || !window.claude || typeof window.claude.use !== 'function') return null;
  roomTried = true;
  try { roomNs = await Promise.race([window.claude.use('room'), new Promise(r => setTimeout(() => r(null), timeoutMs))]); } catch (e) { roomNs = null; }
  return roomNs;
}

export class ArtifactLink extends Base {
  constructor(ns) { super(); this.kind = 'artifact'; this.ns = ns; this.r = null; this.list = []; this.label = 'claude.ai'; }

  async connect() {
    if (!this.ns) throw new Error('Der Echtzeit-Raum von claude.ai ist hier nicht verfügbar');
    this._status('connected');
  }

  // Offene Räume: Gastgeber kündigen ihren Raum in der gemeinsamen Lobby (Presence „wf“) an
  async rooms() {
    const out = [];
    for (const p of this.ns.peers()) {
      const w = p.presence && p.presence.wf;
      if (w && typeof w.code === 'string' && !p.sameTab) out.push({ room: w.code, n: +w.n || 1, host: String(w.host || ''), ph: String(w.ph || '') });
    }
    return out;
  }

  advertise(info) { this.ns.presence({ wf: info || null }).catch(() => {}); }

  async join(code, presence) {
    this.code = code;
    this.r = await this.ns.join('wf-' + code);
    await this.r.presence(presence);
    this.offPeers = this.r.onPeers(() => this._changed(), (e) => this._status('closed', 'Raum beendet (' + e.code + ')'));
    this.offConn = this.r.onConnection((c) => this._status(c ? 'connected' : 'reconnecting', c ? '' : 'Verbindung unterbrochen …'));
    this._changed();
  }

  setPresence(patch) { if (this.r) this.r.presence(patch).catch(() => {}); }

  peers() {
    if (!this.r) return [];
    return this.r.peers().filter(p => p.kind === 'viewer').map(p => ({ id: p.peer, order: +(p.presence && p.presence.j) || p.updatedAt || 0, me: p.isMe && p.sameTab, p: p.presence || {} }));
  }

  leave() {
    if (this.offPeers) this.offPeers();
    if (this.offConn) this.offConn();
    if (this.r) this.r.leave().catch(() => {});
    this.r = null;
    this.advertise(null);
  }
}
