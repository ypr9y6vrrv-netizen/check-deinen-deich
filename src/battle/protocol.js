// Gemeinsame Festlegungen für Battle-Server und Spiel (wird vom Server direkt importiert, ohne Abhängigkeiten)
//
// Ablauf: Jeder Teilnehmer veröffentlicht seinen Zustand als „Presence“ (ein JSON-Objekt, immer der absolute
// Stand, nie Differenzen). Der Server – oder im claude.ai-Artefakt der eingebaute Echtzeit-Raum – verteilt
// diese Objekte an alle im selben Raum. Die Spiellogik (Phasen, Start, Wertung) läuft beim Gastgeber, der
// seinen Raumzustand ebenfalls in seiner Presence veröffentlicht; fällt er weg, übernimmt der Nächste.
//
// Dazu ein Datenkanal (nur eigener Server): Binärnachrichten, die der Server nicht aufhebt, sondern sofort weiterreicht.
// Aufbau: 1 Byte Art, 8 Zeichen Kennung (hin: Empfänger oder Nullen = alle; her: Absender), dann die Daten.
// Darüber schickt der Gastgeber Verkehr und ÖPNV (siehe wire.js), Gäste melden Zusammenstöße mit diesen Fahrzeugen.
export const PROTO = 2;
export const DEFAULT_PORT = 8092;
export const ROOM_RE = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
export const MAX_PRESENCE = 4096;   // Bytes JSON je Teilnehmer (wie im Artefakt-Raum)
export const MAX_PEERS = 16;        // Teilnehmer je Raum
export const ID_LEN = 8;            // Länge einer Teilnehmer-Kennung (Zeichen)
export const MAX_DATA = 48 * 1024;  // größte Binärnachricht
const CODE_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';

// Gut lesbarer Raumcode (5 Zeichen, ohne 0/o/1/l/i)
export function makeCode(n = 5) {
  let s = '';
  const r = new Uint32Array(n);
  if (globalThis.crypto && globalThis.crypto.getRandomValues) globalThis.crypto.getRandomValues(r);
  else for (let i = 0; i < n; i++) r[i] = Math.floor(Math.random() * 1e9);
  for (let i = 0; i < n; i++) s += CODE_CHARS[r[i] % CODE_CHARS.length];
  return s;
}

export function cleanCode(s) {
  const c = String(s || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 48);
  return ROOM_RE.test(c) ? c : '';
}

// Anzeigename/Text aus fremder Quelle: Steuerzeichen raus, Länge begrenzen
export function cleanText(s, n) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);
}

export const COLORS = ['#ff3b30', '#ff9f0a', '#ffd60a', '#30d158', '#36c5ff', '#0a84ff', '#bf5af2', '#ff2d92', '#f2f2f2', '#8e8e93'];
export function cleanColor(c) { return typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : COLORS[0]; }
