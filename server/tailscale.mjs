// Tailscale-Funnel als Weg ins Internet: Tailscale veröffentlicht den Server unter einer https-Adresse (*.ts.net),
// die auch Freunde ohne Tailscale öffnen können. Nötig: Tailscale ab 1.38.3 auf diesem Rechner, in der Admin-Konsole
// MagicDNS, HTTPS-Zertifikate und Funnel (beim ersten Start zeigt Tailscale einen Link zum Freischalten).
import fs from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';

// Pfad zum Programm „tailscale“ (Umgebungsvariable TAILSCALE, PATH oder die üblichen Installationsorte)
export function findTailscale() {
  if (process.env.TAILSCALE) return process.env.TAILSCALE;
  const win = process.platform === 'win32';
  try {
    const r = spawnSync(win ? 'where' : 'which', ['tailscale'], { encoding: 'utf8', windowsHide: true });
    if (r.status === 0 && r.stdout.trim()) return r.stdout.trim().split(/\r?\n/)[0];
  } catch (e) { void e; }
  const known = win
    ? [`${process.env.ProgramFiles || 'C:\\Program Files'}\\Tailscale\\tailscale.exe`, `${process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)'}\\Tailscale\\tailscale.exe`, `${process.env.LOCALAPPDATA || ''}\\Tailscale\\tailscale.exe`, 'C:\\Program Files\\Tailscale\\tailscale.exe']
    : process.platform === 'darwin'
      ? ['/Applications/Tailscale.app/Contents/MacOS/Tailscale', '/opt/homebrew/bin/tailscale', '/usr/local/bin/tailscale']
      : ['/usr/bin/tailscale', '/usr/sbin/tailscale', '/usr/local/bin/tailscale'];
  return known.find((p) => p && fs.existsSync(p)) || null;
}

// „tailscale funnel <Ziel>“ im Vordergrund starten: Die Freigabe gilt, solange das Programm läuft, und endet mit ihm.
// onLine(text): jede Ausgabezeile (z. B. der Link zum Freischalten); onUrl(url): sobald die Adresse feststeht;
// onExit(grund, ausgabe): wenn das Programm nicht startet oder endet.
export function startFunnel(exe, target, { onUrl, onLine, onExit }) {
  const child = spawn(exe, ['funnel', String(target)], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let found = false, done = false, part = '';
  const tail = [];
  const lines = (d) => {
    part += d.toString();
    const rows = part.split(/\r?\n/);
    part = rows.pop();
    for (const row of rows) {
      const t = row.trim();
      if (!t) continue;
      tail.push(t); if (tail.length > 30) tail.shift();
      if (onLine) onLine(t);
      const m = !found && t.match(/https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.ts\.net/i);
      if (m) { found = true; onUrl(m[0].toLowerCase()); }
    }
  };
  child.stdout.on('data', lines);
  child.stderr.on('data', lines);
  const end = (why) => { if (!done) { done = true; if (onExit) onExit(why, tail.join('\n'), found); } };
  child.on('error', (e) => end(e.code === 'ENOENT' ? 'Programm nicht gefunden (' + exe + ')' : e.message));
  child.on('exit', (code) => end('beendet (Code ' + code + ')'));
  return { stop: () => { done = true; try { child.kill(); } catch (e) { void e; } } };
}
