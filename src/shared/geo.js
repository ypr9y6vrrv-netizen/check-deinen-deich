// Geografische Hilfsfunktionen (Web-Mercator, Kachel-Mathematik, Biome, Zeitzonen)

export const EARTH_CIRC = 40075016.686; // Erdumfang am Äquator in Metern
export const TILE_Z = 14;               // Zoomstufe der Vektor-Kacheln
export const DEM_Z = 13;                // Zoomstufe der Höhen-Kacheln
export const RAD = Math.PI / 180;
// Maßstab der Welt: je halbem Breitengrad fest. So haben alle Mitspieler einer Gegend dieselben Weltkoordinaten (Verkehr, Ampeln, Züge)
export const bandOf = (lat) => Math.round(lat * 2);
export const bandScale = (band) => Math.cos(band / 2 * RAD);

export const tileSizeMerc = (z) => EARTH_CIRC / Math.pow(2, z);
export const TILE_M = tileSizeMerc(TILE_Z);

export function lonLatToMerc(lon, lat) {
  const la = Math.max(-85.05, Math.min(85.05, lat)) * RAD;
  return {
    x: (lon + 180) / 360 * EARTH_CIRC,
    y: (1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2 * EARTH_CIRC,
  };
}

export function mercToLonLat(x, y) {
  const lon = x / EARTH_CIRC * 360 - 180;
  const n = Math.PI - 2 * Math.PI * y / EARTH_CIRC;
  const lat = Math.atan(Math.sinh(n)) / RAD;
  return { lon, lat };
}

export const mercToTile = (mx, my, z = TILE_Z) => {
  const ts = tileSizeMerc(z);
  return { x: Math.floor(mx / ts), y: Math.floor(my / ts) };
};

// Linksverkehr (grobe Ländergrenzen als Rechtecke)
const LHT_BOXES = [
  [-11, 49.8, 1.8, 61],        // UK + Irland
  [112, -44, 154, -10],        // Australien
  [166, -47.5, 179, -34],      // Neuseeland
  [128.5, 30, 146, 46],        // Japan
  [68, 6, 92, 35.5],           // Indien, Pakistan(teilw.), Sri Lanka
  [88, 20.5, 92.7, 26.6],      // Bangladesch
  [97.3, 5.5, 105.7, 20.5],    // Thailand
  [95, -11, 141, 7.5],         // Indonesien, Malaysia, Singapur
  [11.5, -35, 41, -8.5],       // Südliches Afrika
  [29, -12, 42, 4.5],          // Kenia, Tansania, Uganda
  [113.8, 22.1, 114.5, 22.6],  // Hongkong
  [32.2, 34.5, 34.7, 35.75],   // Zypern
  [14.1, 35.7, 14.7, 36.1],    // Malta
];
export function isLeftHandTraffic(lon, lat) {
  for (const b of LHT_BOXES) {
    if (lon >= b[0] && lat >= b[1] && lon <= b[2] && lat <= b[3]) {
      // Ausnahmen: Mosambik-Nachbarn mit Rechtsverkehr (Angola, DR Kongo) grob ausschließen
      if (b[0] === 11.5 && lon < 20 && lat > -17.5) return false;
      return true;
    }
  }
  return false;
}

// Grobes Biom für die Bodenfarbe
export function biomeAt(lon, lat) {
  if (lat > 66 || lat < -60) return 'arctic';
  if (lon > 114 && lon < 150 && lat < -18 && lat > -33) return 'outback';
  if (lon > -17 && lon < 35 && lat > 15 && lat < 32) return 'desert';       // Sahara
  if (lon > 34 && lon < 60 && lat > 13 && lat < 33) return 'desert';       // Arabische Halbinsel
  if (lon > 47 && lon < 72 && lat > 25 && lat < 38) return 'arid';         // Iran, Afghanistan
  if (lon > -120 && lon < -103 && lat > 31 && lat < 42) return 'arid';     // US-Südwesten
  if (lon > -116.5 && lon < -114 && lat > 35.5 && lat < 36.6) return 'desert'; // Las Vegas
  if (lon > 12 && lon < 26 && lat > -29 && lat < -17) return 'arid';       // Namibia, Botswana
  if (lon > 74 && lon < 120 && lat > 36 && lat < 46) return 'arid';        // Gobi, Taklamakan
  if (lon > -75 && lon < -68 && lat > -30 && lat < -17) return 'desert';   // Atacama
  return 'temperate';
}

// Zeitzone eines Orts (Name aus der Zeitzonendatenbank), grob nach Lage; null auf See und wo keine Regel passt
// [Name, lonMin, latMin, lonMax, latMax] – der erste Treffer gilt
const ZONES = [
  ['Atlantic/Reykjavik', -25, 63, -13, 67], ['Atlantic/Canary', -18.5, 27.4, -13.2, 29.6], ['Atlantic/Madeira', -17.5, 32, -16, 33.2], ['Atlantic/Azores', -31.5, 36.7, -24.8, 40],
  ['Europe/Dublin', -10.8, 51.3, -6, 55.5], ['Europe/Lisbon', -9.6, 36.8, -7.4, 41.9], ['Europe/Lisbon', -7.4, 38.4, -6.9, 41.8], ['Europe/London', -8.7, 49.8, -1.9, 61], ['Europe/London', -1.9, 50.5, 1.8, 61], ['Africa/Casablanca', -13.2, 27.6, -1.2, 35.93],
  ['Europe/Kaliningrad', 19.6, 54.3, 22.9, 55.3], ['Europe/Helsinki', 21, 59.6, 24.1, 63.5], ['Europe/Helsinki', 24.1, 59.6, 29.8, 70.1], ['Europe/Riga', 20.9, 53.9, 28.2, 59.7], ['Europe/Minsk', 23.6, 51.5, 32, 55.9],
  ['Europe/Istanbul', 26.05, 35.9, 44.8, 42.1], ['Asia/Nicosia', 32.2, 34.5, 34.6, 35.7], ['Europe/Athens', 20, 34.7, 29.7, 39.7], ['Europe/Athens', 21, 39.7, 26.6, 41.1], ['Europe/Sofia', 22.5, 41.2, 28.7, 44.2], ['Europe/Bucharest', 22.5, 43.6, 29.8, 48.2], ['Europe/Bucharest', 20.9, 45.8, 22.5, 47.8], ['Europe/Kyiv', 23.9, 44.3, 38.2, 52.3], ['Europe/Moscow', 28, 43, 48, 70],
  ['Europe/Berlin', -9.5, 36, 24.1, 71.5],
  ['Asia/Jerusalem', 34.2, 29.5, 35.5, 33.3], ['Africa/Cairo', 24.7, 22, 35, 31.7], ['Asia/Riyadh', 34.6, 16, 51.5, 32], ['Asia/Dubai', 51.5, 22.6, 56.4, 26.3], ['Asia/Tehran', 44.5, 25.5, 61.5, 39.5], ['Asia/Kathmandu', 80.1, 26.9, 88.2, 30.4], ['Asia/Colombo', 79.5, 5.8, 82, 9.9], ['Asia/Dhaka', 88.1, 20.7, 92.6, 26.6], ['Asia/Karachi', 61, 23.7, 74.3, 36.8], ['Asia/Kolkata', 68, 6, 97.3, 35.5],
  ['Asia/Seoul', 125.9, 33, 129.7, 38.6], ['Asia/Tokyo', 127.5, 24, 146, 45.6], ['Asia/Singapore', 103.6, 1.1, 104.1, 1.48], ['Asia/Kuala_Lumpur', 99.6, 1, 104.5, 6.7], ['Asia/Manila', 117, 5, 127, 19], ['Asia/Bangkok', 97.3, 5.6, 109.5, 22.4], ['Asia/Jakarta', 95, -9, 114.5, 6], ['Asia/Shanghai', 73.5, 18, 134.8, 53.6],
  ['Australia/Perth', 112, -36, 129, -10], ['Australia/Darwin', 129, -26, 138, -10], ['Australia/Adelaide', 129, -39, 141, -26], ['Australia/Brisbane', 138, -28.2, 154, -9], ['Australia/Sydney', 140.9, -40, 154, -28.2], ['Australia/Hobart', 143.5, -44, 149, -40], ['Pacific/Auckland', 166, -47.6, 179, -34],
  ['Pacific/Honolulu', -161, 18, -154, 23], ['America/Anchorage', -170, 54, -130, 72], ['America/St_Johns', -59.5, 46.5, -52.5, 51.7], ['America/Halifax', -67, 43.3, -59.5, 48], ['America/Phoenix', -114.7, 31.3, -109.05, 37], ['America/Mexico_City', -105.5, 14.5, -92, 25.5], ['America/Cancun', -89.5, 17.8, -86.6, 21.7], ['America/Havana', -85, 19.8, -74, 23.3],
  ['America/Los_Angeles', -125, 32.4, -114.1, 42], ['America/Los_Angeles', -129, 42, -117, 49], ['America/Vancouver', -139, 48.3, -118, 60], ['America/Regina', -110, 49, -101.4, 60], ['America/Denver', -120, 25.5, -102.9, 60], ['America/Chicago', -102.9, 25.5, -87.4, 60], ['America/Chicago', -88.5, 30, -85.1, 37], ['America/New_York', -87.4, 24, -66.8, 60],
  ['America/Sao_Paulo', -53.6, -33.8, -34.7, -2], ['America/Argentina/Buenos_Aires', -70.2, -55.2, -53.6, -21.8], ['America/Santiago', -76, -56, -66.4, -17.5], ['America/Lima', -81.4, -18.4, -69, 0], ['America/Bogota', -79.1, -4.3, -67, 12.6],
  ['Africa/Johannesburg', 11.7, -35, 41, -8], ['Africa/Nairobi', 33.9, -11.8, 51.5, 12], ['Africa/Lagos', 2.6, -6, 16.5, 14],
];
export function zoneAt(lon, lat) { for (const [n, x0, y0, x1, y1] of ZONES) if (lon >= x0 && lon < x1 && lat >= y0 && lat < y1) return n; return null; }
// Versatz zu UTC in Stunden (mit Sommerzeit) am Ort zu einem Zeitpunkt; gerechnet mit der Zeitzonendatenbank des Browsers
const fmts = new Map(), offs = new Map();
export function tzOffsetHours(lon, lat, dateUTC) {
  const z = zoneAt(lon, lat), t = Math.floor(dateUTC.getTime() / 9e5) * 9e5, sea = Math.round(lon / 15); if (!z || !Number.isFinite(t)) return sea;
  const k = z + t; let o = offs.get(k); if (o !== undefined) return o;
  try {
    let f = fmts.get(z); if (!f) fmts.set(z, f = new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }));
    const p = {}; for (const q of f.formatToParts(new Date(t))) p[q.type] = +q.value; o = (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - t) / 3.6e6;
  } catch (e) { void e; o = sea; }
  if (offs.size > 400) offs.clear(); offs.set(k, o); return o;
}

// Sonnenstand (nach dem bekannten SunCalc-Algorithmus)
export function sunPosition(dateMs, lat, lon) {
  const dayMs = 864e5, J1970 = 2440588, J2000 = 2451545, e = RAD * 23.4397;
  const d = dateMs / dayMs - 0.5 + J1970 - J2000;
  const M = RAD * (357.5291 + 0.98560028 * d);
  const C = RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const L = M + C + RAD * 102.9372 + Math.PI;
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const ra = Math.atan2(Math.sin(L) * Math.cos(e), Math.cos(L));
  const lw = RAD * -lon, phi = RAD * lat;
  const th = RAD * (280.16 + 360.9856235 * d) - lw;
  const H = th - ra;
  const altitude = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const azimuth = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
  return { altitude, azimuth }; // Azimut von Süden aus, positiv nach Westen
}

// Mondposition (vereinfachtes Modell, reicht für das Mondlicht)
export function moonPosition(dateMs, lat, lon) {
  const dayMs = 864e5, J1970 = 2440588, J2000 = 2451545, e = RAD * 23.4397;
  const d = dateMs / dayMs - 0.5 + J1970 - J2000;
  const L = RAD * (218.316 + 13.176396 * d), M = RAD * (134.963 + 13.064993 * d), F = RAD * (93.272 + 13.22935 * d);
  const l = L + RAD * 6.289 * Math.sin(M), b = RAD * 5.128 * Math.sin(F);
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  const lw = RAD * -lon, phi = RAD * lat;
  const H = RAD * (280.16 + 360.9856235 * d) - lw - ra;
  const altitude = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const azimuth = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
  // Mondphase (0 = Neumond, 0.5 = Vollmond)
  const sunL = RAD * (280.46 + 0.9856474 * d);
  const phase = (((l - sunL) / (2 * Math.PI)) % 1 + 1) % 1;
  return { altitude, azimuth, phase };
}

// Deterministischer Hash (für zufällige, aber stabile Variationen)
export function hash32(a, b = 0, c = 0) {
  let h = (a * 374761393 + b * 668265263 + c * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function mulberry32(seed) {
  let t = seed >>> 0;
  return function () {
    t = (t + 0x6D2B79F5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
