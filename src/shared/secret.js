// Geheimes für den Geheimmodus: Codes und Fahrzeugdaten stehen im Quelltext nur als Prüfwert bzw. verschlüsselt.
// Das ist Verschleierung, kein echter Schutz: wer den Code ausführt, kann ihn auslesen.

// Prüfwert (cyrb53 mit Salz): aus dem eingetippten Code wird derselbe Wert gerechnet und verglichen
export function codeHash(str) {
  const s = 'wf:' + str;
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

const KEY = 'Weltfahrt-RB22-4711';
const xor = (s) => { let o = ''; for (let i = 0; i < s.length; i++) o += String.fromCharCode(s.charCodeAt(i) ^ KEY.charCodeAt(i % KEY.length)); return o; };

// Daten (JSON, nur ASCII) verschlüsseln bzw. wieder öffnen
export function seal(obj) { return btoa(xor(JSON.stringify(obj))); }
export function unseal(blob) { return JSON.parse(xor(atob(blob))); }
