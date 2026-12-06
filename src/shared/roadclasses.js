// Straßenklassen nach dem OpenMapTiles-Schema (Layer "transportation")
// Breiten, Spuren, Texturslots und Verkehrsgewichte

export const SLOT = { MW3: 0, MW2: 1, TWO: 2, DUAL: 3, MINOR: 4, DIRT: 5, RAMP: 6, RACE: 7 };
export const SLOT_COUNT = 8;
export const ROAD_TEX_PERIOD = 36; // Meter Fahrbahnlänge pro Texturwiederholung

// Breite des Fahrbahn-Layouts für jeden Slot (wird beim Zeichnen der Textur verwendet)
export const SLOT_LAYOUT = [
  { w: 13.5, lanes: 3, margin: 0.5, shoulder: 1.75 }, // MW3: Autobahn-Richtungsfahrbahn
  { w: 9.5, lanes: 2, margin: 0.5, shoulder: 1.5 },   // MW2: zweistreifige Richtungsfahrbahn
  { w: 7.5 },                                          // TWO: Landstraße
  { w: 15 },                                           // DUAL: vierspurig
  { w: 5.5 },                                          // MINOR: Wohnstraße
  { w: 3.2 },                                          // DIRT: Feldweg
  { w: 6, lanes: 1 },                                  // RAMP: Auf-/Abfahrt
  { w: 12 },                                           // RACE: Rennstrecke
];

export const DRIVABLE = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'track', 'raceway', 'busway']);

const RANK = { motorway: 9, trunk: 8, primary: 7, secondary: 6, tertiary: 5, raceway: 5, minor: 4, busway: 3, service: 2, track: 1 };

export function parseOneway(v) {
  if (v === 1 || v === '1' || v === true || v === 'yes') return 1;
  if (v === -1 || v === '-1') return -1;
  return 0;
}

// Liefert das Fahrbahnprofil für ein Feature (oder null, wenn nicht befahrbar)
export function roadProfile(p) {
  const cls = p.class;
  if (!DRIVABLE.has(cls)) return null;
  const oneway = parseOneway(p.oneway);
  const ramp = p.ramp === 1 || p.ramp === '1' || p.ramp === true;
  const rank = RANK[cls] || 1;
  let r;
  switch (cls) {
    case 'motorway':
      if (ramp) r = { slot: SLOT.RAMP, width: 6, lanes: 1, laneW: 4, speed: 80, traffic: 0.6 };
      else if (oneway) r = { slot: SLOT.MW3, width: 13.5, lanes: 3, laneW: 3.75, groupOff: -0.625, speed: 130, traffic: 3.2 };
      else r = { slot: SLOT.DUAL, width: 15, lanes: 2, laneW: 3.5, speed: 130, traffic: 3.0 };
      break;
    case 'trunk':
      if (ramp) r = { slot: SLOT.RAMP, width: 6, lanes: 1, laneW: 4, speed: 70, traffic: 0.5 };
      else if (oneway) r = { slot: SLOT.MW2, width: 9.5, lanes: 2, laneW: 3.75, groupOff: -0.5, speed: 110, traffic: 2.0 };
      else r = { slot: SLOT.TWO, width: 8.5, lanes: 1, laneW: 3.75, speed: 100, traffic: 1.6 };
      break;
    case 'primary':
      if (oneway) r = { slot: SLOT.MW2, width: 8, lanes: 2, laneW: 3.5, groupOff: -0.25, speed: 60, traffic: 1.3 };
      else r = { slot: SLOT.TWO, width: 8, lanes: 1, laneW: 3.5, speed: 90, traffic: 1.3 };
      break;
    case 'secondary':
      if (oneway) r = { slot: SLOT.RAMP, width: 5.5, lanes: 1, laneW: 3.5, speed: 50, traffic: 0.9 };
      else r = { slot: SLOT.TWO, width: 7, lanes: 1, laneW: 3.25, speed: 80, traffic: 1.0 };
      break;
    case 'tertiary':
      if (oneway) r = { slot: SLOT.RAMP, width: 5, lanes: 1, laneW: 3.25, speed: 50, traffic: 0.6 };
      else r = { slot: SLOT.TWO, width: 6.5, lanes: 1, laneW: 3.0, speed: 70, traffic: 0.7 };
      break;
    case 'minor':
      r = { slot: SLOT.MINOR, width: oneway ? 4 : 5.5, lanes: 1, laneW: oneway ? 3 : 2.6, speed: 30, traffic: 0.25 };
      break;
    case 'busway':
      r = { slot: SLOT.MINOR, width: 4, lanes: 1, laneW: 3, speed: 30, traffic: 0 };
      break;
    case 'service':
      r = { slot: SLOT.MINOR, width: 3.5, lanes: 1, laneW: 3, speed: 20, traffic: 0.03 };
      break;
    case 'track':
      r = { slot: SLOT.DIRT, width: 3.2, lanes: 1, laneW: 3, speed: 30, traffic: 0 };
      break;
    case 'raceway':
      r = { slot: SLOT.RACE, width: 12, lanes: 1, laneW: 6, speed: 250, traffic: 0 };
      break;
    default:
      return null;
  }
  r.cls = cls;
  r.rank = rank;
  r.oneway = oneway;
  r.ramp = ramp;
  if (r.groupOff === undefined) r.groupOff = 0;
  // unbefestigt?
  if (p.surface === 'unpaved' && r.slot !== SLOT.DIRT && cls !== 'motorway') {
    r.slot = SLOT.DIRT; r.speed = Math.min(r.speed, 60);
  }
  return r;
}

// Querposition (von der Fahrbahnmitte zur Fahrseite) einer Spur k (0 = langsame/äußere Spur)
export function laneOffset(prof, k) {
  const n = prof.lanes, w = prof.laneW;
  if (prof.oneway) return prof.groupOff + ((n - 1) / 2 - k) * w;
  return (n - k - 0.5) * w;
}
