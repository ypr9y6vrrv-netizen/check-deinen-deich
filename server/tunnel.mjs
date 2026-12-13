// Internet-Zugang für den Battle-Server über einen kostenlosen Cloudflare-„Quick Tunnel“ (trycloudflare.com):
// kein Konto, keine Portfreigabe am Router, https/wss inklusive. Nötig ist das offizielle Programm „cloudflared“.
// Es wird im PATH gesucht oder beim ersten Start von den Cloudflare-Releases auf GitHub geladen (server/.bin/).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn, spawnSync } from 'node:child_process';

const BASE = process.env.CLOUDFLARED_URL || 'https://github.com/cloudflare/cloudflared/releases/latest/download/';

// Dateiname des passenden Releases (mehrere = in dieser Reihenfolge versuchen)
export function assetNames(platform = process.platform, arch = process.arch) {
  if (platform === 'win32') return [arch === 'ia32' ? 'cloudflared-windows-386.exe' : 'cloudflared-windows-amd64.exe'];
  if (platform === 'darwin') return arch === 'arm64' ? ['cloudflared-darwin-arm64.tgz', 'cloudflared-darwin-amd64.tgz'] : ['cloudflared-darwin-amd64.tgz'];
  if (platform === 'linux') return [{ x64: 'cloudflared-linux-amd64', arm64: 'cloudflared-linux-arm64', arm: 'cloudflared-linux-arm', ia32: 'cloudflared-linux-386' }[arch] || 'cloudflared-linux-amd64'];
  return [];
}

// Eine Datei aus einem .tgz holen (einfacher tar-Leser, reicht für das cloudflared-Archiv)
export function extractFromTgz(buf, wanted) {
  const tar = zlib.gunzipSync(buf);
  const str = (a, b) => tar.toString('utf8', a, b).replace(/\0[\s\S]*$/, '');
  for (let p = 0; p + 512 <= tar.length;) {
    const name = str(p, p + 100);
    if (!name) break;
    const size = parseInt(str(p + 124, p + 136).trim() || '0', 8) || 0;
    const type = tar[p + 156];
    const prefix = str(p + 345, p + 500);
    const full = prefix ? prefix + '/' + name : name;
    if ((type === 48 || type === 0) && path.basename(full) === wanted) return tar.subarray(p + 512, p + 512 + size);
    p += 512 + Math.ceil(size / 512) * 512;
  }
  return null;
}

function onPath() {
  try {
    const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['cloudflared'], { encoding: 'utf8', windowsHide: true });
    return r.status === 0 && r.stdout.trim() ? r.stdout.trim().split(/\r?\n/)[0] : null;
  } catch (e) { return null; }
}

async function download(url, log) {
  const res = await fetch(url);
  if (res.status === 404) return null;
  if (!res.ok || !res.body) throw new Error('HTTP ' + res.status);
  const total = +res.headers.get('content-length') || 0;
  if (total) log(`  ${(total / 1048576).toFixed(total < 10485760 ? 1 : 0)} MB …`);
  const parts = [];
  let got = 0, shown = 0;
  for await (const chunk of res.body) {
    parts.push(chunk); got += chunk.length;
    if (total && got / total >= shown + 0.2) { shown = Math.floor(got / total * 5) / 5; log(`  … ${Math.round(shown * 100)} %`); }
  }
  return Buffer.concat(parts);
}

// Pfad zu cloudflared (vorhanden, zwischengespeichert oder frisch geladen)
export async function findCloudflared(binDir, log) {
  if (process.env.CLOUDFLARED) return process.env.CLOUDFLARED;
  const sys = onPath();
  if (sys) return sys;
  const exe = path.join(binDir, process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared');
  if (fs.existsSync(exe)) return exe;
  const names = assetNames();
  if (!names.length) throw new Error('Für dieses Betriebssystem gibt es kein fertiges cloudflared – bitte selbst installieren (developers.cloudflare.com)');
  fs.mkdirSync(binDir, { recursive: true });
  for (const name of names) {
    log(`Lade einmalig das Tunnelprogramm cloudflared von Cloudflare (${name}) …`);
    let data;
    try { data = await download(BASE + name, log); } catch (e) { throw new Error('Download von cloudflared fehlgeschlagen: ' + e.message); }
    if (!data) continue;   // 404: nächste Variante
    if (name.endsWith('.tgz')) { data = extractFromTgz(data, 'cloudflared'); if (!data) throw new Error('cloudflared nicht im Archiv gefunden'); }
    fs.writeFileSync(exe + '.part', data);
    fs.chmodSync(exe + '.part', 0o755);
    fs.renameSync(exe + '.part', exe);
    log(`cloudflared gespeichert: ${exe}`);
    return exe;
  }
  throw new Error('cloudflared für dieses System nicht gefunden');
}

// Quick Tunnel zu origin (z. B. http://127.0.0.1:8091) starten. onUrl(url), sobald die öffentliche Adresse
// feststeht; onExit(grund, letzteAusgabe), wenn cloudflared nicht startet oder endet.
export function startTunnel(exe, origin, { onUrl, onExit }) {
  const child = spawn(exe, ['tunnel', '--no-autoupdate', '--url', origin], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let found = false;
  const tail = [];
  const scan = (d) => {
    const s = d.toString();
    tail.push(s); if (tail.length > 30) tail.shift();
    // Zufallsname aus mehreren Wörtern mit Bindestrichen (nicht api.trycloudflare.com aus Fehlermeldungen)
    const m = s.match(/https:\/\/[a-z0-9]+(?:-[a-z0-9]+)+\.trycloudflare\.com/);
    if (m && !found) { found = true; onUrl(m[0]); }
  };
  child.stdout.on('data', scan);
  child.stderr.on('data', scan);
  let done = false;
  const end = (why) => { if (!done) { done = true; if (onExit) onExit(why, tail.join('')); } };
  child.on('error', (e) => end(e.message));
  child.on('exit', (code) => end('beendet (Code ' + code + ')'));
  return { stop: () => { done = true; try { child.kill(); } catch (e) { void e; } } };
}
