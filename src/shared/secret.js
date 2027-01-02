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

// Langsamer Prüfwert (SHA-256, viele Runden) für lange Codes: Durchprobieren aller Möglichkeiten dauert damit sehr lange.
// Eigene Umsetzung, weil crypto.subtle im WLAN ohne https fehlt.
const PRIM = (() => { const p = []; for (let n = 2; p.length < 64; n++) if (p.every(q => n % q)) p.push(n); return p; })();
const frac = (x) => ((x - Math.floor(x)) * 4294967296) >>> 0, H0 = PRIM.slice(0, 8).map(p => frac(Math.sqrt(p))), K = PRIM.map(p => frac(Math.cbrt(p)));
const rot = (x, n) => (x >>> n) | (x << (32 - n));
function sha256(bytes) {
  const n = ((bytes.length + 72) >> 6) << 4, m = new Uint32Array(n), w = new Uint32Array(64), h = Uint32Array.from(H0);
  for (let i = 0; i < bytes.length; i++) m[i >> 2] |= bytes[i] << (24 - (i % 4) * 8);
  m[bytes.length >> 2] |= 0x80 << (24 - (bytes.length % 4) * 8); m[n - 1] = bytes.length * 8;
  for (let o = 0; o < n; o += 16) {
    for (let i = 0; i < 64; i++) w[i] = i < 16 ? m[o + i] : w[i - 16] + (rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 7] + (rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10));
    let [a, b, c, d, e, f, g, k] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (k + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      k = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, k].forEach((v, i) => { h[i] += v; });
  }
  const out = new Uint8Array(32); h.forEach((v, i) => { out[i * 4] = v >>> 24; out[i * 4 + 1] = v >>> 16; out[i * 4 + 2] = v >>> 8; out[i * 4 + 3] = v; });
  return out;
}
export function slowHash(str, rounds = 4000) {
  const salt = new TextEncoder().encode('wf2:' + str); let d = sha256(salt);
  for (let i = 1; i < rounds; i++) { const x = new Uint8Array(32 + salt.length); x.set(d); x.set(salt, 32); d = sha256(x); }
  return Array.from(d, v => v.toString(16).padStart(2, '0')).join('');
}

const KEY = 'Weltfahrt-RB22-4711';
const xor = (s) => { let o = ''; for (let i = 0; i < s.length; i++) o += String.fromCharCode(s.charCodeAt(i) ^ KEY.charCodeAt(i % KEY.length)); return o; };

// Daten (JSON, nur ASCII) verschlüsseln bzw. wieder öffnen
export function seal(obj) { return btoa(xor(JSON.stringify(obj))); }
export function unseal(blob) { return JSON.parse(xor(atob(blob))); }
