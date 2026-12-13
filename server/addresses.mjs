// Adressen, unter denen Freunde den Server erreichen (Heimnetz, Tailscale), und woher ein Besucher kommt.
import os from 'node:os';
import { isTailnetIp } from '../src/battle/protocol.js';

const isV4 = (a) => (a.family === 'IPv4' || a.family === 4) && !a.internal;
// Adapter, die meist kein „normales“ Heimnetz sind (virtuelle Maschinen, Container, VPN)
const VIRTUAL = /docker|^br-|veth|virbr|vbox|virtualbox|vmnet|vmware|vethernet|hyper-v|wsl|zerotier|^zt|utun|^wg|tun|tap/i;
// Standard-Netze virtueller Adapter (VirtualBox Host-Only, docker-machine, altes Docker für Windows) – der Adaptername verrät sie unter Windows oft nicht
const VIRTUAL_NETS = /^(192\.168\.56\.|192\.168\.99\.|10\.0\.75\.)/;

// IPv4-Adressen im Heimnetz, die wahrscheinlichste zuerst (WLAN/LAN vor VPN-, Docker- und VM-Adaptern)
export function lanAddrs(ifaces = os.networkInterfaces()) {
  const out = [];
  for (const [name, list] of Object.entries(ifaces)) {
    for (const a of list || []) {
      if (!isV4(a) || a.address.startsWith('169.254.') || isTailnetIp(a.address)) continue;
      const ip = a.address;
      const r = (VIRTUAL.test(name) || VIRTUAL_NETS.test(ip) ? 10 : 0) + (ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ? 2 : 3);
      out.push([r, ip]);
    }
  }
  return out.sort((x, y) => x[0] - y[0]).map(x => x[1]);
}

// Adressen im Tailscale-Netz (100.x.y.z) dieses Rechners
export function tailnetAddrs(ifaces = os.networkInterfaces()) {
  const out = [];
  for (const list of Object.values(ifaces)) for (const a of list || []) if (isV4(a) && isTailnetIp(a.address)) out.push(a.address);
  return out;
}

// Woher kommt die Anfrage?
//   'proxy'   über einen Tunnel (Cloudflare, Tailscale Funnel): der Tunnel setzt eigene Kopfzeilen
//   'tailnet' direkt aus dem Tailscale-Netz
//   'direct'  vom Rechner selbst oder aus dem Heimnetz
export function visitorKind(req) {
  const h = req.headers || {};
  if (h['cf-connecting-ip'] || h['cf-ray'] || h['x-forwarded-for'] || h['x-forwarded-host'] || h['x-forwarded-proto']) return 'proxy';
  const ip = String((req.socket && req.socket.remoteAddress) || '').replace(/^::ffff:/i, '');
  return isTailnetIp(ip) ? 'tailnet' : 'direct';
}
