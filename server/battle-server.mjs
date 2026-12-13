// Weltfahrt-Battle-Server: liefert das Spiel aus und verbindet Spieler über WebSocket zu Räumen.
// Ohne Abhängigkeiten (nur Node.js ≥ 18): node server/battle-server.mjs [--port 8091] [--host 0.0.0.0] [--tunnel | --funnel]
// Freunde im selben WLAN oder im selben Tailscale-Netz erreichen den Server direkt (die Adressen stehen beim Start und im Spiel).
// --tunnel (npm run server:internet): zusätzlich eine öffentliche https-Adresse über einen kostenlosen Cloudflare-Tunnel
// --funnel (npm run server:funnel):   dasselbe über Tailscale Funnel (Adresse *.ts.net), falls Tailscale vorhanden ist
//
// Der Server ist ein schlanker Verteiler: Jeder Spieler schickt seinen Zustand („Presence“, ein JSON-Objekt
// mit Name, Auto, Position …) als Teil-Update; der Server führt ihn zusammen und verteilt ihn an alle im
// selben Raum. Rennphasen, Startaufstellung und Wertung bestimmt der Gastgeber im Spiel selbst.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { PROTO, DEFAULT_PORT, ROOM_RE, MAX_PRESENCE, MAX_PEERS, cleanText } from '../src/battle/protocol.js';
import { findCloudflared, startTunnel } from './tunnel.mjs';
import { findTailscale, startFunnel } from './tailscale.mjs';
import { lanAddrs, tailnetAddrs, visitorKind } from './addresses.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const PORT = Number(arg('--port', process.env.PORT || DEFAULT_PORT));
const HOST = arg('--host', process.env.HOST || '0.0.0.0');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const QUIET = process.argv.includes('--quiet');
// Weg ins Internet: 'tailscale' (--funnel hat Vorrang), 'cloudflare' (--tunnel) oder keiner
const WAY = process.argv.includes('--funnel') || process.env.FUNNEL === '1' ? 'tailscale'
  : process.argv.includes('--tunnel') || process.env.TUNNEL === '1' ? 'cloudflare' : null;
let publicUrl = null;                           // öffentliche https-Adresse, sobald bekannt
let tunnelState = WAY ? 'starting' : 'off';     // off | starting | up | failed
const MAX_FRAME = 16 * 1024;        // größte Nachricht eines Spielers
const MAX_CLIENTS = 500, MAX_ROOMS = 200;
const RATE = 60, BURST = 120;       // Nachrichten je Sekunde je Spieler
const log = (...a) => { if (!QUIET) console.log(new Date().toLocaleTimeString('de-DE'), ...a); };

// ------------------------------------------------------------------ Spieldateien
// Nur diese Dateien werden ausgeliefert (kein Verzeichniszugriff, keine versteckten Dateien)
const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/dist/game.js': ['dist/game.js', 'text/javascript; charset=utf-8'],
  '/weltfahrt.html': ['weltfahrt.html', 'text/html; charset=utf-8'],
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/battle-server.json') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
    // Wer über einen Tunnel kommt, sieht weder Heimnetz- noch Tailscale-Adressen; wer aus dem Tailscale-Netz kommt, nicht das Heimnetz
    const who = visitorKind(req);
    res.end(JSON.stringify({
      name: 'Weltfahrt-Battle-Server', proto: PROTO, ws: '/ws', rooms: rooms.size, players: clients.size, port: PORT,
      lan: who === 'direct' ? lanAddrs() : [], ts: who === 'proxy' ? [] : tailnetAddrs(),
      public: publicUrl, tunnel: tunnelState, via: WAY,
    }));
    return;
  }
  const f = FILES[url.pathname];
  if (!f || (req.method !== 'GET' && req.method !== 'HEAD')) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Nicht gefunden'); return; }
  fs.readFile(path.join(ROOT, f[0]), (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(f[0] + ' fehlt – bitte zuerst „npm run build“ ausführen.'); return; }
    // Kennzeichen für das Spiel: „diese Seite kommt von einem Battle-Server“ (Adresse = eigener Host)
    if (f[1].startsWith('text/html')) data = Buffer.from(data.toString('utf8').replace('<head>', `<head>\n  <meta name="weltfahrt-battle-server" content="${PROTO}">`));
    res.writeHead(200, { 'Content-Type': f[1], 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
});

// ------------------------------------------------------------------ WebSocket (RFC 6455, nur das Nötige)
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const clients = new Set();
const rooms = new Map();   // Code → { code, peers: Map<id, Client> }
let order = 0;

server.on('upgrade', (req, socket) => {
  const url = new URL(req.url, 'http://x');
  const key = req.headers['sec-websocket-key'];
  if (url.pathname !== '/ws' || !key || String(req.headers.upgrade).toLowerCase() !== 'websocket' || req.headers['sec-websocket-version'] !== '13') {
    socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
    return;
  }
  if (clients.size >= MAX_CLIENTS) { socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n'); return; }
  const accept = crypto.createHash('sha1').update(key + GUID).digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  socket.setNoDelay(true);
  const c = new Client(socket, req.socket.remoteAddress);
  clients.add(c);
});

class Client {
  constructor(socket, addr) {
    this.socket = socket; this.addr = addr;
    this.id = crypto.randomBytes(6).toString('base64url');
    this.o = 0; this.room = null; this.presence = {}; this.size = 2;
    this.buf = Buffer.alloc(0); this.frag = null;
    this.tokens = BURST; this.tLast = Date.now(); this.drops = 0;
    this.alive = Date.now(); this.closed = false;
    socket.on('data', (d) => this._data(d));
    socket.on('close', () => this._gone());
    socket.on('error', () => this._gone());
  }

  _data(d) {
    this.alive = Date.now();
    this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d;
    while (!this.closed) {
      const b = this.buf;
      if (b.length < 2) return;
      const fin = b[0] & 0x80, op = b[0] & 0x0f, masked = b[1] & 0x80;
      let len = b[1] & 0x7f, p = 2;
      if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); p = 4; }
      else if (len === 127) { if (b.length < 10) return; const hi = b.readUInt32BE(2); len = b.readUInt32BE(6); p = 10; if (hi) return this.close(1009); }
      if (len > MAX_FRAME) return this.close(1009);
      if (!masked) return this.close(1002);   // Browser maskieren immer
      if (b.length < p + 4 + len) return;
      const mask = b.subarray(p, p + 4);
      const data = Buffer.from(b.subarray(p + 4, p + 4 + len));
      for (let i = 0; i < len; i++) data[i] ^= mask[i & 3];
      this.buf = b.subarray(p + 4 + len);
      if (op === 0x8) return this.close(1000);
      if (op === 0x9) { this._frame(0xA, data); continue; }
      if (op === 0xA) continue;
      if (op === 0x1 || op === 0x2) this.frag = { op, parts: [data] };
      else if (op === 0x0 && this.frag) this.frag.parts.push(data);
      else return this.close(1002);
      if (this.frag.parts.reduce((n, x) => n + x.length, 0) > MAX_FRAME) return this.close(1009);
      if (fin) {
        const msg = Buffer.concat(this.frag.parts); const isText = this.frag.op === 0x1;
        this.frag = null;
        if (isText) this._message(msg.toString('utf8'));
      }
    }
  }

  _frame(op, payload) {
    if (this.closed) return;
    const n = payload.length;
    const head = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([0x80 | op, 127, 0, 0, 0, 0]), (() => { const x = Buffer.alloc(4); x.writeUInt32BE(n); return x; })()]);
    this.socket.write(Buffer.concat([head, payload]));
  }

  send(obj) { this._frame(0x1, Buffer.from(typeof obj === 'string' ? obj : JSON.stringify(obj))); }
  sendRaw(str) { this._frame(0x1, Buffer.from(str)); }

  close(code = 1000) {
    if (this.closed) return;
    try { this._frame(0x8, Buffer.from([code >> 8, code & 255])); } catch (e) { void e; }
    this.closed = true;
    try { this.socket.end(); } catch (e) { void e; }
    setTimeout(() => this.socket.destroy(), 1000);
    this._gone();
  }

  _gone() {
    this.closed = true;
    if (!clients.has(this)) return;
    clients.delete(this);
    this._leave();
  }

  // ---------------------------------------------------------------- Nachrichten
  _message(text) {
    const now = Date.now();
    this.tokens = Math.min(BURST, this.tokens + (now - this.tLast) / 1000 * RATE); this.tLast = now;
    if (this.tokens < 1) { if (++this.drops > 600) this.close(1008); return; }
    this.tokens--;
    let m;
    try { m = JSON.parse(text); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    switch (m.t) {
      case 'hello': this.send({ t: 'hi', v: PROTO, id: this.id, name: 'Weltfahrt-Battle-Server' }); break;
      case 'ping': this.send({ t: 'pong', c: m.c, s: now }); break;
      case 'rooms': this.send({ t: 'rooms', list: roomList() }); break;
      case 'join': this._join(m); break;
      case 'p': this._patch(m.p); break;
      case 'leave': this._leave(); break;
      default: break;
    }
  }

  _join(m) {
    const code = String(m.room || '');
    if (!ROOM_RE.test(code)) return this.send({ t: 'err', code: 'room', msg: 'Ungültiger Raumcode' });
    this._leave();
    let r = rooms.get(code);
    if (!r) {
      if (rooms.size >= MAX_ROOMS) return this.send({ t: 'err', code: 'full', msg: 'Der Server hat zu viele Räume offen' });
      r = { code, peers: new Map(), t: Date.now() };
      rooms.set(code, r);
      log(`Raum ${code} eröffnet`);
    }
    if (r.peers.size >= MAX_PEERS) return this.send({ t: 'err', code: 'full', msg: `Raum ist voll (höchstens ${MAX_PEERS} Spieler)` });
    this.presence = {}; this.size = 2;
    if (!this._apply(m.p)) this.presence = {};
    this.room = r; this.o = ++order;
    r.peers.set(this.id, this);
    const me = { id: this.id, o: this.o, p: this.presence };
    this.send({ t: 'joined', room: code, id: this.id, peers: [...r.peers.values()].map(c => ({ id: c.id, o: c.o, p: c.presence })) });
    const msg = JSON.stringify({ t: 'pj', ...me });
    for (const c of r.peers.values()) if (c !== this) c.sendRaw(msg);
    log(`${cleanText(this.presence.n, 20) || this.id} betritt ${code} (${r.peers.size} im Raum)`);
  }

  // Teil-Update zusammenführen (null löscht ein Feld); false, wenn ungültig oder zu groß
  _apply(patch) {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return false;
    const keys = Object.keys(patch);
    if (keys.length > 40) return false;
    const next = { ...this.presence };
    for (const k of keys) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return false;
      if (patch[k] === null) delete next[k]; else next[k] = patch[k];
    }
    const size = Buffer.byteLength(JSON.stringify(next));
    if (size > MAX_PRESENCE) { this.send({ t: 'err', code: 'size', msg: 'Zustand zu groß' }); return false; }
    this.presence = next; this.size = size;
    return true;
  }

  _patch(patch) {
    if (!this.room || !this._apply(patch)) return;
    const msg = JSON.stringify({ t: 'pu', id: this.id, p: patch });
    for (const c of this.room.peers.values()) if (c !== this) c.sendRaw(msg);
  }

  _leave() {
    const r = this.room;
    if (!r) return;
    this.room = null;
    r.peers.delete(this.id);
    const msg = JSON.stringify({ t: 'pl', id: this.id });
    for (const c of r.peers.values()) c.sendRaw(msg);
    log(`${cleanText(this.presence.n, 20) || this.id} verlässt ${r.code} (${r.peers.size} im Raum)`);
    if (!r.peers.size) { rooms.delete(r.code); log(`Raum ${r.code} geschlossen`); }
  }
}

// Offene Räume für die Liste im Spiel: Gastgeber = am frühesten beigetreten
function roomList() {
  const out = [];
  for (const r of rooms.values()) {
    let host = null;
    for (const c of r.peers.values()) if (!host || c.o < host.o) host = c;
    const hp = host ? host.presence : {};
    out.push({ room: r.code, n: r.peers.size, host: cleanText(hp.n, 20), ph: hp.room && typeof hp.room.ph === 'string' ? hp.room.ph.slice(0, 8) : '' });
  }
  return out.sort((a, b) => b.n - a.n).slice(0, 50);
}

// Verbindungen prüfen: Ping alle 20 s, nach 60 s ohne Lebenszeichen trennen
setInterval(() => {
  const now = Date.now();
  for (const c of clients) {
    if (now - c.alive > 60000) { c.close(1001); continue; }
    try { c._frame(0x9, Buffer.alloc(0)); } catch (e) { void e; }
  }
}, 20000).unref();

server.listen(PORT, HOST, () => {
  console.log(`\nWeltfahrt-Battle-Server läuft (Port ${PORT})`);
  console.log(`  Auf diesem Rechner:   http://localhost:${PORT}/?battle`);
  for (const ip of lanAddrs()) console.log(`  Im Heimnetz (WLAN):   http://${ip}:${PORT}/?battle`);
  const ts = tailnetAddrs();
  for (const ip of ts) console.log(`  Über Tailscale:       http://${ip}:${PORT}/?battle   (für Freunde in deinem Tailscale-Netz)`);
  if (!ts.length && findTailscale()) console.log('  Tailscale ist installiert, aber gerade nicht verbunden – nach dem Verbinden steht die Adresse im Spiel.');
  if (WAY === 'tailscale') console.log('\nTailscale Funnel wird gestartet … (Server beenden mit Strg+C)');
  else if (WAY === 'cloudflare') console.log('\nInternet-Tunnel wird gestartet … (Server beenden mit Strg+C)');
  else console.log('\nFreunde im selben WLAN oder Tailscale-Netz öffnen die Adresse oben im Browser. Für Freunde ohne beides:\n„npm run server:internet“ (Cloudflare-Tunnel) oder „npm run server:funnel“ (Tailscale Funnel). Beenden mit Strg+C.\n');
  if (!fs.existsSync(path.join(ROOT, 'dist/game.js'))) console.log('Hinweis: dist/game.js fehlt – bitte zuerst „npm run build“ ausführen.\n');
  if (WAY === 'cloudflare') openTunnel();
  if (WAY === 'tailscale') openFunnel();
});

// ------------------------------------------------------------------ Weg ins Internet (Cloudflare-Tunnel oder Tailscale Funnel)
let tunnel = null, tunnelTries = 0;
function announce(url, note, how = '') {
  const line = '='.repeat(68);
  console.log(`\n${line}\n  Für Freunde im Internet${how}:   ${url}/?battle\n\n  ${note}\n  Bis sie erreichbar ist, können ein paar Sekunden vergehen.\n${line}\n`);
}
// Adresse, unter der der Tunnel diesen Server auf dem eigenen Rechner erreicht (127.0.0.1 statt „localhost“, das manchmal IPv6 ist)
const localHost = () => HOST === '0.0.0.0' || HOST === '::' || HOST === '' ? '127.0.0.1' : HOST.includes(':') ? `[${HOST}]` : HOST;
async function openTunnel() {
  tunnelState = 'starting';
  let exe;
  try { exe = await findCloudflared(path.join(ROOT, 'server', '.bin'), (m) => console.log(m)); }
  catch (e) { tunnelState = 'failed'; console.log(`\nTunnel nicht möglich: ${e.message}\nDer Server läuft im Heimnetz weiter.\n`); return; }
  tunnel = startTunnel(exe, `http://${localHost()}:${PORT}`, {
    onUrl(url) {
      publicUrl = url; tunnelState = 'up'; tunnelTries = 0;
      announce(url, 'Die Adresse gilt, solange der Server läuft (bei jedem Start eine neue).');
    },
    onExit(why, out) {
      const had = !!publicUrl;
      publicUrl = null; tunnel = null;
      if (++tunnelTries > 3) {
        tunnelState = 'failed';
        console.log(`\nTunnel ${why} – gebe auf, der Server läuft im Heimnetz weiter. Letzte Meldungen von cloudflared:\n${out.slice(-1500)}\n`);
        return;
      }
      tunnelState = 'starting';
      console.log(`\nTunnel ${why}${had ? ' – die Internet-Adresse gilt nicht mehr' : ''}. Neuer Versuch in 5 s …`);
      setTimeout(openTunnel, 5000);
    },
  });
}
async function openFunnel() {
  tunnelState = 'starting';
  const exe = findTailscale();
  if (!exe) {
    tunnelState = 'failed';
    console.log('\nTailscale nicht gefunden – ist es installiert und im PATH? (tailscale.com/download; sonst den Ort mit TAILSCALE=/pfad/zu/tailscale angeben)\nDer Server läuft im Heimnetz und im Tailscale-Netz weiter.\n');
    return;
  }
  const local = localHost();
  const hint = setTimeout(() => {
    if (tunnelState === 'starting') console.log('\nNoch keine Adresse. Hat Tailscale oben einen Link zum Freischalten von Funnel angezeigt? Dann Link öffnen und bestätigen – hier geht es danach von selbst weiter.\n');
  }, 30000);
  hint.unref();
  tunnel = startFunnel(exe, local === '127.0.0.1' ? String(PORT) : `http://${local}:${PORT}`, {
    onLine: (t) => console.log('  [tailscale] ' + t),
    onUrl(url) {
      publicUrl = url; tunnelState = 'up'; tunnelTries = 0;
      announce(url, 'Die Adresse bleibt gleich (Rechnername + Tailnet-Name), die Freigabe endet mit dem Server.', ' (Tailscale Funnel)');
    },
    onExit(why, out, hadUrl) {
      clearTimeout(hint);
      publicUrl = null; tunnel = null;
      // Lief Funnel schon und fällt aus, einige Male neu versuchen; ohne Adresse liegt es an Einstellungen → melden statt wiederholen
      if (!hadUrl || ++tunnelTries > 3) {
        tunnelState = 'failed';
        console.log(`\nTailscale Funnel ${why}${hadUrl ? '' : ' – ohne Adresse'}. Der Server läuft im Heimnetz und im Tailscale-Netz weiter.\nMögliche Gründe: Tailscale älter als 1.38.3, Funnel/HTTPS in der Tailscale-Admin-Konsole nicht freigeschaltet (Link siehe oben) oder\nunter Linux fehlende Berechtigung (einmalig: sudo tailscale set --operator=$USER).\n`);
        return;
      }
      tunnelState = 'starting';
      console.log(`\nTailscale Funnel ${why} – die Internet-Adresse gilt nicht mehr. Neuer Versuch in 5 s …`);
      setTimeout(openFunnel, 5000);
    },
  });
}
const stopTunnel = () => { if (tunnel) tunnel.stop(); tunnel = null; };
process.on('exit', stopTunnel);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { stopTunnel(); process.exit(0); });
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} ist schon belegt – läuft der Server schon? Sonst einen anderen Port wählen, z. B. „npm run server -- --port ${PORT + 1}“.` : e.message); process.exit(1); });
