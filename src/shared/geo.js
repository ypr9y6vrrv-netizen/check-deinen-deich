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

// Zeitzone (Stunden-Versatz zu UTC) grob aus der Position schätzen, inkl. Sommerzeit
export function tzOffsetHours(lon, lat, dateUTC) {
  const month = dateUTC.getUTCMonth(); // 0..11
  const euSummer = month >= 3 && month <= 9 || (month === 2 && dateUTC.getUTCDate() >= 26) || (month === 9 && dateUTC.getUTCDate() < 26);
  const usSummer = month >= 3 && month <= 9 || (month === 2 && dateUTC.getUTCDate() >= 10);
  const auSummer = month >= 9 || month <= 2;
  // Europa
  if (lat > 35 && lat < 72 && lon > -10.5 && lon < 40) {
    if (lon < -5.5 && lat > 36 && lat < 44) return euSummer ? 1 : 0;       // Portugal
    if (lon < 2 && lat > 49.8) return euSummer ? 1 : 0;                    // UK/Irland
    if (lon > 30 && lat > 41) return 3;                                     // Moskau-Zeit / Türkei
    if (lon > 20 && (lat > 55 || lat < 46.5 || lon > 22.5)) return euSummer ? 3 : 2; // Osteuropa
    return euSummer ? 2 : 1;                                                // MEZ/MESZ
  }
  // Nordamerika
  if (lat > 15 && lat < 72 && lon > -170 && lon < -50) {
    let base;
    if (lon > -87.5) base = -5; else if (lon > -101.5) base = -6; else if (lon > -114.5) base = -7; else if (lon > -141) base = -8; else base = -9;
    if (lon > -115 && lon < -109 && lat > 31 && lat < 37) return -7;      // Arizona ohne DST
    return usSummer ? base + 1 : base;
  }
  // Australien
  if (lat < -9 && lat > -45 && lon > 112 && lon < 154) {
    if (lon < 129) return 8;
    if (lon < 138) return (lat < -26 && auSummer) ? 10.5 : 9.5;
    if (lat > -29) return 10;                                               // Queensland
    return auSummer ? 11 : 10;
  }
  if (lon > 129 && lon < 146 && lat > 30 && lat < 46) return 9;            // Japan
  if (lon > 73 && lon < 135 && lat > 18 && lat < 54) return 8;             // China
  if (lon > 68 && lon < 97 && lat > 6 && lat < 36) return 5.5;             // Indien
  if (lon > 51 && lon < 57 && lat > 22 && lat < 27) return 4;              // VAE
  return Math.round(lon / 15);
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
