// Offline-Modus: Die Seite bringt einen Kartenausschnitt selbst mit (Vektorkacheln, Höhen, OSM-Zusatzdaten,
// Übersichtskarte, Ortsliste) und lädt nichts von fremden Servern. Aktiv, wenn die Seite vor dem Spielcode
// window.WELTFAHRT_OFFLINE setzt (siehe tools/artifact.mjs). Zwei Formen:
//  • viele Dateien neben der Seite (claude.ai-Artefakt): Zugriff per fetch auf relative Pfade
//  • Einzeldatei: alle Daten stecken als Base64 in der HTML-Seite („Paket“); sie werden einmal zu einem Blob
//    entpackt, an die Worker weitergereicht und dort stückweise gelesen (Blob.slice), ohne Netz und ohne Server
export const OFFLINE = (typeof window !== 'undefined' && window.WELTFAHRT_OFFLINE) || null;

// Höhen im Paket: ganzzahlige Vielfache von 1/scale m (plus offset), je Pixel die Differenz zum Pixel darüber, gzip-gepackt
export const DEM_PACK = { scale: 32, offset: 8 };

// Pfad relativ zur Seite → absolute Adresse (nötig im Blob-Worker, der keine eigene Basisadresse hat).
// Platzhalter wie {x} bleiben erhalten, weil nur das Verzeichnis aufgelöst wird.
export function absPath(p) {
  const base = typeof document !== 'undefined' ? document.baseURI : self.location.href;
  return new URL('./', base).href + p.replace(/^\.?\//, '');
}

export function inRegion(lat, lon, margin = 0) {
  if (!OFFLINE) return true;
  const b = OFFLINE.bbox;
  return lat >= b.s - margin && lat <= b.n + margin && lon >= b.w - margin && lon <= b.e + margin;
}

// ---------------------------------------------------------------- Datenpaket (Einzeldatei)
let PACK = null;   // { blob, index: { pfad: [Start, Länge] } }
export function setPack(blob, index) { PACK = blob ? { blob, index } : null; }
export const hasPack = () => !!PACK;
export const getPack = () => PACK;
// Teil des Pakets als Blob; null, wenn der Pfad nicht enthalten ist
export function packBlob(path, type) {
  const e = PACK && PACK.index[path];
  return e ? PACK.blob.slice(e[0], e[0] + e[1], type || '') : null;
}

// Eingebettetes Base64-Paket (<script type="application/octet-stream" id="weltfahrt-pack">) → Blob. Nur im Hauptprogramm.
export async function loadEmbeddedPack() {
  if (!OFFLINE || !OFFLINE.pack || PACK) return;
  const el = document.getElementById('weltfahrt-pack');
  if (!el) throw new Error('Das Datenpaket fehlt in dieser HTML-Datei');
  const txt = el.textContent, CH = 1 << 22;   // 4 Mi Zeichen je Block (durch 4 teilbar)
  const parts = [];
  for (let i = 0, n = 0; i < txt.length; i += CH, n++) {
    const bin = atob(txt.slice(i, i + CH));
    const u = new Uint8Array(bin.length);
    for (let j = 0; j < bin.length; j++) u[j] = bin.charCodeAt(j);
    parts.push(u);
    if (n % 2 === 1) await new Promise(r => setTimeout(r, 0));   // Oberfläche zwischendurch bedienbar halten
  }
  el.remove();   // der große Text wird nicht mehr gebraucht
  setPack(new Blob(parts), OFFLINE.pack.index);
}

// gzip-komprimierte Daten erkennen und entpacken (Dateien liegen gepackt vor)
export async function maybeGunzip(buf) {
  const u = new Uint8Array(buf, 0, Math.min(2, buf.byteLength));
  if (u.length < 2 || u[0] !== 0x1f || u[1] !== 0x8b) return buf;
  const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(s).arrayBuffer();
}

// Kachel im Artefakt-Format: JSON {format, data: base64} (Artefakte liefern keine Binärdateien unbekannten Typs aus)
export async function unwrapTile(buf) {
  const u = new Uint8Array(buf, 0, Math.min(1, buf.byteLength));
  if (u.length && u[0] === 0x7b) {
    const j = JSON.parse(new TextDecoder().decode(buf));
    const bin = atob(j.data), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    buf = out.buffer;
  }
  return maybeGunzip(buf);
}

// Datei des Ausschnitts lesen (aus dem Paket oder per fetch), gunzip, optional als JSON
export async function fetchData(path, json = true) {
  let buf;
  const pk = packBlob(path);
  if (pk) buf = await pk.arrayBuffer();
  else {
    const res = await fetch(absPath(path));
    if (!res.ok) throw new Error('HTTP ' + res.status + ' für ' + path);
    buf = await res.arrayBuffer();
  }
  buf = await maybeGunzip(buf);
  return json ? JSON.parse(new TextDecoder().decode(buf)) : buf;
}
