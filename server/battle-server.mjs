// Weltfahrt-Battle-Server: liefert das Spiel aus und verbindet Spieler über WebSocket zu Räumen.
// Start: npm start   (oder start.bat / start.sh doppelklicken)
// Der Server öffnet automatisch einen kostenlosen Internet-Link (Cloudflare) und zeigt EINEN Link für Freunde.
// Nur im Heimnetz: npm run lan   (kein Internet-Link, nichts wird heruntergeladen).
// Ohne Abhängigkeiten, nur Node.js ≥ 18.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { PROTO, DEFAULT_PORT, ROOM_RE, MAX_PRESENCE, MAX_PEERS, ID_LEN, MAX_DATA, cleanText } from '../src/battle/protocol.js';
import { findCloudflared, startTunnel } from './tunnel.mjs';
import { findTailscale, startFunnel } from './tailscale.mjs';
import { lanAddrs, visitorKind } from './addresses.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const PORT = Number(arg('--port', process.env.PORT || DEFAULT_PORT));
const HOST = arg('--host', process.env.HOST || '0.0.0.0');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const QUIET = process.argv.includes('--quiet');
// Internet-Link: Standard ist ein fester Link über Tailscale Funnel (wenn Tailscale installiert ist), sonst Cloudflare.
// --lan oder NO_TUNNEL=1: nur im Heimnetz. --cloudflare: Cloudflare erzwingen.
const WANT_TUNNEL = !process.argv.includes('--lan') && process.env.NO_TUNNEL !== '1';
// --funnel: nur Tailscale Funnel (kein Ausweichen auf Cloudflare)
const FORCE_FUNNEL = process.argv.includes('--funnel');
const USE_FUNNEL = WANT_TUNNEL && !process.argv.includes('--cloudflare') && (FORCE_FUNNEL || !!findTailscale());
let publicUrl = null;                           // öffentliche https-Adresse, sobald bekannt
let tunnelState = WANT_TUNNEL ? 'starting' : 'off';   // off | starting | up | failed
const MAX_FRAME = 16 * 1024;        // größte Nachricht eines Spielers
const MAX_CLIENTS = 500, MAX_ROOMS = 200;
const RATE = 60, BURST = 120;       // Nachrichten je Sekunde je Spieler
const DATA_RATE = 1200 * 1024, DATA_BURST = 2400 * 1024;   // Datenkanal: Bytes je Sekunde je Spieler (Verkehr vom Gastgeber)
const SLOW = 768 * 1024;            // so viel darf bei einem Empfänger warten, dann entfallen Daten für ihn (statt den Speicher zu füllen)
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
    // Wer über den Internet-Link kommt, sieht keine Heimnetz-Adressen
    const who = visitorKind(req);
    res.end(JSON.stringify({
      name: 'Weltfahrt-Battle-Server', proto: PROTO, ws: '/ws', rooms: rooms.size, players: clients.size, port: PORT,
      lan: who === 'direct' ? lanAddrs() : [], public: publicUrl, tunnel: tunnelState,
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
    this.tokens = BURST; this.tLast = Date.now(); this.drops = 0; this.bytes = DATA_BURST; this.bLast = Date.now();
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
      if (len > Math.max(MAX_FRAME, MAX_DATA)) return this.close(1009);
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
      if (this.frag.parts.reduce((n, x) => n + x.length, 0) > (this.frag.op === 0x2 ? MAX_DATA : MAX_FRAME)) return this.close(1009);
      if (fin) {
        const msg = Buffer.concat(this.frag.parts); const isText = this.frag.op === 0x1;
        this.frag = null;
        if (isText) this._message(msg.toString('utf8')); else this._relay(msg);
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

  // ---------------------------------------------------------------- Datenkanal: [Art][Empfänger oder Nullen][Daten] weiterreichen
  _relay(buf) {
    const now = Date.now();
    this.bytes = Math.min(DATA_BURST, this.bytes + (now - this.bLast) / 1000 * DATA_RATE); this.bLast = now;
    if (!this.room || buf.length <= 1 + ID_LEN || this.bytes < buf.length) return;
    this.bytes -= buf.length;
    const to = buf[1] === 0 ? null : buf.toString('latin1', 1, 1 + ID_LEN), out = Buffer.from(buf);
    out.write(this.id, 1, ID_LEN, 'latin1');
    const give = (c) => { if (c && c !== this && c.socket.writableLength < SLOW) c._frame(0x2, out); };
    if (to) give(this.room.peers.get(to)); else for (const c of this.room.peers.values()) give(c);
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
  const lan = lanAddrs()[0];
  console.log(`\nWeltfahrt-Battle-Server läuft.`);
  console.log(`  Auf diesem Rechner:  http://localhost:${PORT}/?battle`);
  if (lan) console.log(`  Im selben WLAN:      http://${lan}:${PORT}/?battle`);
  if (!fs.existsSync(path.join(ROOT, 'dist/game.js'))) console.log('\nHinweis: dist/game.js fehlt – bitte zuerst „npm run build“ ausführen.');
  if (WANT_TUNNEL && !process.argv.includes('--cloudflare')) {
    const ts = findTailscale();
    console.log(ts ? `Tailscale gefunden: ${ts}` : 'Tailscale NICHT gefunden – gesucht im PATH und unter C:\\Program Files\\Tailscale\\tailscale.exe.' + (FORCE_FUNNEL ? '' : ' Dann wird der wechselnde Cloudflare-Link genutzt.'));
  }
  if (USE_FUNNEL) { console.log('\nFester Internet-Link (Tailscale Funnel) wird eingerichtet …'); openFunnel(); }
  else if (WANT_TUNNEL) { console.log('\nInternet-Link wird eingerichtet (beim ersten Mal wird das kleine Tunnelprogramm geladen) …'); openTunnel(); }
  console.log('\nBeenden: Strg+C.\n');
});

// ------------------------------------------------------------------ Internet-Link (Cloudflare-Tunnel)
let tunnel = null, tunnelTries = 0;
function announce(url, note = 'Der Link gilt, solange dieses Fenster offen ist.') {
  const line = '='.repeat(68);
  console.log(`\n${line}\n  LINK FÜR DEINE FREUNDE:\n\n  ${url}/?battle\n\n  Diesen Link an alle schicken. ${note}\n${line}\n`);
}
// Adresse, unter der der Tunnel diesen Server auf dem eigenen Rechner erreicht (127.0.0.1 statt „localhost“, das manchmal IPv6 ist)
const localHost = () => HOST === '0.0.0.0' || HOST === '::' || HOST === '' ? '127.0.0.1' : HOST.includes(':') ? `[${HOST}]` : HOST;
async function openTunnel() {
  tunnelState = 'starting';
  let exe;
  try { exe = await findCloudflared(path.join(ROOT, 'server', '.bin'), (m) => console.log(m)); }
  catch (e) { tunnelState = 'failed'; console.log(`\nInternet-Link nicht möglich: ${e.message}\nDer Server läuft im Heimnetz weiter.\n`); return; }
  tunnel = startTunnel(exe, `http://${localHost()}:${PORT}`, {
    onUrl(url) {
      publicUrl = url; tunnelState = 'up'; tunnelTries = 0;
      announce(url);
    },
    onExit(why, out) {
      const had = !!publicUrl;
      publicUrl = null; tunnel = null;
      if (++tunnelTries > 3) {
        tunnelState = 'failed';
        console.log(`\nDer Internet-Link klappt nicht (${why}). Der Server läuft im Heimnetz weiter – Freunde im selben WLAN nutzen den Link „im selben WLAN“ oben.\nLetzte Meldungen:\n${out.slice(-800)}\n`);
        return;
      }
      tunnelState = 'starting';
      console.log(`\nInternet-Link ${why}${had ? ' – der alte Link gilt nicht mehr' : ''}. Neuer Versuch in 5 s …`);
      setTimeout(openTunnel, 5000);
    },
  });
}
async function openFunnel() {
  tunnelState = 'starting';
  const exe = findTailscale();
  if (!exe && FORCE_FUNNEL) {
    console.log('\nTailscale wurde NICHT gefunden. Bitte Tailscale installieren (https://tailscale.com/download) und anmelden. Der Server läuft im Heimnetz weiter und sucht alle 10 Sekunden erneut.\n');
    setTimeout(openFunnel, 10000);
    return;
  }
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
      announce(url, 'Dieser Link bleibt immer gleich – auch nach Neustarts.');
    },
    onExit(why, out, hadUrl) {
      clearTimeout(hint);
      publicUrl = null; tunnel = null;
      // Lief Funnel schon und fällt aus, einige Male neu versuchen; ohne Adresse liegt es an Einstellungen → melden statt wiederholen
      if (!hadUrl && !FORCE_FUNNEL) { console.log(`\nTailscale Funnel geht nicht (${why}) – es wird der Cloudflare-Link versucht.\n`); tunnelState = 'starting'; openTunnel(); return; }
      if (!hadUrl) { console.log(`\nTailscale Funnel geht nicht (${why}). Bitte prüfen: Tailscale ist angemeldet, und der Funnel-Link wurde bestätigt (siehe Ausgabe oben).\nDer Server läuft im Heimnetz weiter und versucht es alle 5 Sekunden erneut.\n`); setTimeout(openFunnel, 5000); return; }
      if (++tunnelTries > 3) {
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
