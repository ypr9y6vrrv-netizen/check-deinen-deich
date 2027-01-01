import { unseal } from '../shared/secret.js';
// Fahrzeugdatenbank mit echten technischen Daten (Herstellerangaben, gerundet)
// Hinweis: Getriebeübersetzungen und die genaue Form der Drehmomentkurven sind
// plausible Näherungen, da Hersteller sie oft nicht veröffentlichen.

const kmh = (v) => v / 3.6;

// Übersetzungen aus Ganganzahl, Geschwindigkeit im 1. Gang und Endgeschwindigkeit (bei Nenndrehzahl)
function gearbox(n, firstKmh, topKmh, redline, rTire, final = 3.5, spread = 0.86) {
  const w = redline * 2 * Math.PI / 60;
  const o1 = w * rTire / kmh(firstKmh), on = w * rTire / kmh(topKmh);
  const ratios = [];
  for (let i = 0; i < n; i++) {
    const f = n === 1 ? 0 : Math.pow(i / (n - 1), spread);
    ratios.push(+((o1 * Math.pow(on / o1, f)) / final).toFixed(3));
  }
  return { ratios, final };
}

// Volllast-Drehmomentkurve [U/min, Nm] aus Eckdaten
function curve(e) {
  const { idle, redline, peakTorque: T, torqueFrom: a, torqueTo: b, powerKW, powerRpm } = e;
  const pts = [];
  const tP = powerKW * 60000 / (2 * Math.PI * powerRpm);
  const lowFrac = e.lowFrac !== undefined ? e.lowFrac : (e.aspiration === 'NA' ? 0.6 : 0.42);
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const rpm = idle * 0.6 + (redline * 1.04 - idle * 0.6) * i / steps;
    let t;
    if (rpm < a) { const x = Math.max(0, (rpm - idle * 0.6) / (a - idle * 0.6)); t = T * (lowFrac + (1 - lowFrac) * (1 - Math.pow(1 - x, 2.2))); }
    else if (rpm <= b) t = T;
    else if (rpm <= powerRpm) { const x = (rpm - b) / Math.max(1, powerRpm - b); t = T + (tP - T) * x; }
    else { const x = (rpm - powerRpm) / Math.max(1, redline - powerRpm); t = tP * (1 - 0.12 * x * x) ; }
    // Leistungsgrenze einhalten
    const pmax = powerKW * 1000 / (rpm * 2 * Math.PI / 60);
    t = Math.min(t, pmax * 1.0005, T);
    pts.push([Math.round(rpm), Math.round(t)]);
  }
  return pts;
}

const H = (o) => o; // lesbarer Marker

// Geheimstufen des RB22 (verschlüsselt, damit sie nicht im Klartext im Quelltext stehen)
const SEALED_600 = 'LEcaGQcZSkhCHWJuEFdfR3xmE21UXkRWTUocGQ9ocwICHRgVWFIyKBkYRFtZXEYBcCFWEBcEGQMIe0cLFkRbM0pYHGdyHgQcARsAA2dVXFhWT1tHQQFhbAceHRoPBGwq';
const SEALED_800 = 'LEcaGQcZSkhMHWJuEFdfR3xmE21XWkRWTUocGQ9ocAACHRgVWFIyKBkYRFtZXEYYfmBRVg8OBx8DZklOFgcNSkhEA2FwHhBKVhULam9JXkRWTVBBRAFjcAICHRgHHwJiUEBHSFREQloVZx9P';
const SEALED_1000 = 'LEcaGQcZSkhFHWJyHhBIRkR6ZnVfX0FWUURQGkBweAECHQQbE1g0ACEBCkNSQ1oefmBRVg8OBx8AYElOFgcNSkhEA2FuEFVPFg1qCXtXWURKUFhBRAFjcAICHRgHHwJiUEBHSFREQloVZx9P';
// Stufe aus den entschlüsselten Daten; das Getriebe entsteht aus den Parametern von gearbox
function stage(blob) {
  const { gb, ...rest } = unseal(blob);
  return { ...rest, trans: gearbox(...gb) };
}


// Sturmjagd-Fahrzeuge. Gewichte und Basisfahrzeuge nach öffentlichen Angaben, soweit vorhanden; Leistung, Übersetzung und Luftwerte sind Schätzungen.
// wind: seite = Seitenfläche (m²), grund = Grundfläche (m²), cl = Auftriebsbeiwert fahrend / verankert, halt = Haltekraft der Verankerung (kN)
const ST = (o) => ({ id: o.id, maker: o.maker, name: o.name, year: o.year, cat: 'Sturmjagd', country: 'US', storm: o.id,
  engine: { kind: 'diesel', layout: o.layout, displacement: o.ccm, cylinders: o.cyl, aspiration: 'Turbo', turbos: 1, maxBoost: 2.4, idle: 650, redline: 3200, limiter: 3300, powerKW: o.kw, powerRpm: 2800, peakTorque: o.nm, torqueFrom: 1600, torqueTo: 2000, spool: 0.7, naFrac: 0.45, inertia: 1.4, lowFrac: 0.55, sound: { kind: 'diesel6us', base: 1.0 } },
  trans: { label: '6-Gang-Automatik', gears: 6, shift: 0.3, first: 24, top: o.vmax * 1.08, spread: 0.9 },
  drive: 'AWD', mass: o.mass, wf: 0.48, wheelbase: o.wb, track: 2.1, cg: o.cg, dims: { L: o.L, W: 2.5, H: o.H },
  tire: { r: 0.5, mu: 0.9, desc: 'Offroad-Lkw-Reifen' }, aero: { cd: 0.7, A: o.H * 2.2, clA: 0, bal: 0.5 },
  vmax: o.vmax, vmaxNote: 'ca.', z100: o.z100, z200: '–', wind: o.wind, note: o.note, look: { style: 'storm', color: o.color, accent: '#111111' } });

export const CARS = [
  H({
    id: 'chiron-ss', tf: 0.9, maker: 'Bugatti', name: 'Chiron Super Sport', year: 2021, cat: 'Hypercar', country: 'FR',
    engine: { kind: 'ice', layout: 'W16', displacement: 7993, cylinders: 16, aspiration: 'Quad-Turbo', turbos: 4, maxBoost: 1.9,
      idle: 900, redline: 7100, limiter: 7200, powerKW: 1177, powerRpm: 7050, peakTorque: 1600, torqueFrom: 2250, torqueTo: 7000, spool: 0.55, naFrac: 0.38, inertia: 0.32,
      sound: { kind: 'w16', base: 1.0 } },
    trans: { label: '7-Gang-Doppelkupplung (DSG)', gears: 7, shift: 0.09, first: 105, top: 452 },
    drive: 'AWD', front: 0.35, mass: 1995, wf: 0.43, wheelbase: 2.711, track: 1.72, cg: 0.42,
    dims: { L: 4.794, W: 2.038, H: 1.212 },
    tire: { r: 0.355, mu: 1.28, desc: '285/30 R20 · 355/25 R21' },
    aero: { cd: 0.33, A: 2.07, clA: 0.55, bal: 0.42 },
    vmax: 440, vmaxNote: 'abgeregelt', z100: '2,4 s', z200: '5,8 s',
    look: { style: 'bugatti', color: '#0e2a5c', accent: '#0a0a0c', wing: 'active' },
  }),
  H({
    id: 'jesko-absolut', tf: 1.17, maker: 'Koenigsegg', name: 'Jesko Absolut', year: 2021, cat: 'Hypercar', country: 'SE',
    engine: { kind: 'ice', layout: 'V8 (flatplane)', displacement: 5065, cylinders: 8, aspiration: 'Biturbo + Luftinjektion', turbos: 2, maxBoost: 2.0,
      idle: 950, redline: 8500, limiter: 8500, powerKW: 1176, powerRpm: 7800, peakTorque: 1500, torqueFrom: 5100, torqueTo: 6000, spool: 0.22, naFrac: 0.4, inertia: 0.18, lowFrac: 0.5,
      sound: { kind: 'v8flat', base: 1.0 }, fuel: 'E85 (1280 PS mit Super)' },
    trans: { label: '9-Gang Light Speed Transmission (7 Kupplungen)', gears: 9, shift: 0.03, first: 90, top: 540 },
    drive: 'RWD', mass: 1420, wf: 0.44, wheelbase: 2.70, track: 1.68, cg: 0.40,
    dims: { L: 4.85, W: 2.03, H: 1.21 },
    tire: { r: 0.364, mu: 1.32, desc: '275/35 R20 · 325/30 R21' },
    aero: { cd: 0.278, A: 1.88, clA: 0.25, bal: 0.4 },
    vmax: 531, vmaxNote: 'theoretisch berechnet', z100: '≈ 2,5 s', z200: '–',
    look: { style: 'koenigsegg', color: '#e8e8e6', accent: '#16181c', wing: 'longtail' },
  }),
  H({
    id: 'nevera', tf: 1.32, maker: 'Rimac', name: 'Nevera', year: 2021, cat: 'Elektro-Hypercar', country: 'HR',
    engine: { kind: 'ev', layout: '4 E-Motoren (PMSM)', displacement: 0, cylinders: 0, aspiration: 'elektrisch', turbos: 0, maxBoost: 0,
      idle: 0, redline: 18000, limiter: 18200, powerKW: 1408, powerRpm: 5000, peakTorque: 2360, torqueFrom: 0, torqueTo: 4000, inertia: 0.08,
      battery: '120 kWh', sound: { kind: 'ev', base: 1.0 } },
    trans: { label: 'Eingang-Untersetzung je Achse', gears: 1, shift: 0, first: 420, top: 420 },
    drive: 'AWD', front: 0.42, mass: 2300, wf: 0.48, wheelbase: 2.745, track: 1.70, cg: 0.40,
    dims: { L: 4.75, W: 1.986, H: 1.208 },
    tire: { r: 0.372, mu: 1.36, desc: '275/35 R20 · 315/35 R21' },
    aero: { cd: 0.30, A: 2.0, clA: 0.6, bal: 0.45 },
    vmax: 412, vmaxNote: 'abgeregelt', z100: '1,85 s', z200: '4,3 s',
    look: { style: 'rimac', color: '#5a6066', accent: '#111214', wing: 'active' },
  }),
  H({
    id: 'tourbillon', tf: 1.0, maker: 'Bugatti', name: 'Tourbillon', year: 2026, cat: 'Hybrid-Hypercar', country: 'FR',
    engine: { kind: 'hybrid', layout: 'V16 (Saugmotor) + 3 E-Motoren', displacement: 8300, cylinders: 16, aspiration: 'Saugmotor', turbos: 0, maxBoost: 0,
      idle: 1000, redline: 9000, limiter: 9100, powerKW: 1324, powerRpm: 8800, peakTorque: 1800, torqueFrom: 1500, torqueTo: 5500, lowFrac: 0.85, inertia: 0.22,
      electric: '3 E-Motoren, 800 PS', battery: '25 kWh', sound: { kind: 'v16', base: 1.0 } },
    trans: { label: '8-Gang-Doppelkupplung', gears: 8, shift: 0.07, first: 110, top: 455 },
    drive: 'AWD', front: 0.38, mass: 1995, wf: 0.44, wheelbase: 2.75, track: 1.72, cg: 0.41,
    dims: { L: 4.67, W: 2.05, H: 1.19 },
    tire: { r: 0.371, mu: 1.32, desc: '285/35 R20 · 345/30 R21' },
    aero: { cd: 0.34, A: 2.05, clA: 0.7, bal: 0.43 },
    vmax: 445, vmaxNote: 'mit Speed-Key', z100: '2,0 s', z200: '< 5,0 s',
    look: { style: 'bugatti', color: '#2b3e2e', accent: '#c9c6bf', wing: 'active' },
  }),
  H({
    id: 'venom-f5', tf: 1.13, maker: 'Hennessey', name: 'Venom F5', year: 2021, cat: 'Hypercar', country: 'US',
    engine: { kind: 'ice', layout: 'V8 „Fury“', displacement: 6555, cylinders: 8, aspiration: 'Biturbo', turbos: 2, maxBoost: 1.75,
      idle: 900, redline: 8500, limiter: 8500, powerKW: 1373, powerRpm: 8000, peakTorque: 1617, torqueFrom: 5500, torqueTo: 6500, spool: 0.45, naFrac: 0.35, inertia: 0.2, lowFrac: 0.45,
      sound: { kind: 'v8cross', base: 1.0 } },
    trans: { label: '7-Gang automatisiertes Einkupplungsgetriebe', gears: 7, shift: 0.12, first: 115, top: 515 },
    drive: 'RWD', mass: 1360, wf: 0.42, wheelbase: 2.72, track: 1.66, cg: 0.42,
    dims: { L: 4.72, W: 1.96, H: 1.13 },
    tire: { r: 0.357, mu: 1.25, desc: '265/35 R19 · 345/30 R20' },
    aero: { cd: 0.39, A: 1.9, clA: 0.45, bal: 0.4 },
    vmax: 500, vmaxNote: 'Ziel (gemessen 437)', z100: '≈ 2,6 s', z200: '≈ 4,7 s',
    look: { style: 'wedge', color: '#c8461f', accent: '#151515', wing: 'small' },
  }),
  H({
    id: 'tuatara', tf: 1.2, maker: 'SSC', name: 'Tuatara', year: 2020, cat: 'Hypercar', country: 'US',
    engine: { kind: 'ice', layout: 'V8 (flatplane)', displacement: 5900, cylinders: 8, aspiration: 'Biturbo', turbos: 2, maxBoost: 1.8,
      idle: 950, redline: 8800, limiter: 8800, powerKW: 1305, powerRpm: 8800, peakTorque: 1735, torqueFrom: 6700, torqueTo: 6800, spool: 0.4, naFrac: 0.36, inertia: 0.19, lowFrac: 0.42,
      sound: { kind: 'v8flat', base: 1.0 }, fuel: 'E85 (1350 PS mit Super)' },
    trans: { label: '7-Gang automatisiertes Getriebe (Automac)', gears: 7, shift: 0.1, first: 112, top: 480 },
    drive: 'RWD', mass: 1350, wf: 0.43, wheelbase: 2.72, track: 1.66, cg: 0.40,
    dims: { L: 4.68, W: 2.05, H: 1.07 },
    tire: { r: 0.357, mu: 1.25, desc: '245/35 R20 · 345/30 R20' },
    aero: { cd: 0.279, A: 1.85, clA: 0.35, bal: 0.4 },
    vmax: 455, vmaxNote: 'gemessen (Mittel beider Richtungen)', z100: '≈ 2,5 s', z200: '–',
    look: { style: 'longtail', color: '#2c2f36', accent: '#b8862b', wing: 'fins' },
  }),
  H({
    id: 'valkyrie', tf: 1.1, maker: 'Aston Martin', name: 'Valkyrie', year: 2021, cat: 'Hybrid-Hypercar', country: 'GB',
    engine: { kind: 'hybrid', layout: 'V12 Cosworth (Saugmotor) + KERS', displacement: 6499, cylinders: 12, aspiration: 'Saugmotor', turbos: 0, maxBoost: 0,
      idle: 1300, redline: 11100, limiter: 11200, powerKW: 853, powerRpm: 10500, peakTorque: 900, torqueFrom: 6000, torqueTo: 7000, lowFrac: 0.62, inertia: 0.12,
      electric: 'Rimac-KERS, 160 PS', sound: { kind: 'v12', base: 1.18 } },
    trans: { label: '7-Gang Einkupplungsgetriebe (Ricardo)', gears: 7, shift: 0.08, first: 95, top: 360 },
    drive: 'RWD', mass: 1355, wf: 0.43, wheelbase: 2.75, track: 1.64, cg: 0.36,
    dims: { L: 4.506, W: 2.07, H: 1.07 },
    tire: { r: 0.364, mu: 1.42, desc: '265/35 R20 · 325/30 R21' },
    aero: { cd: 0.36, A: 1.75, clA: 2.6, bal: 0.42 },
    vmax: 350, vmaxNote: 'abgeregelt', z100: '≈ 2,6 s', z200: '–',
    look: { style: 'lmp', color: '#1d5c44', accent: '#d7dbd9', wing: 'lmp' },
  }),
  H({
    id: 'amg-one', tf: 0.68, maker: 'Mercedes-AMG', name: 'ONE', year: 2022, cat: 'Hybrid-Hypercar', country: 'DE',
    engine: { kind: 'hybrid', layout: 'V6 1,6 l (F1-Technik) + 4 E-Motoren', displacement: 1600, cylinders: 6, aspiration: 'Turbo + MGU-H', turbos: 1, maxBoost: 3.5,
      idle: 1200, redline: 11000, limiter: 11000, powerKW: 782, powerRpm: 9000, peakTorque: 800, torqueFrom: 4500, torqueTo: 8000, spool: 0.12, naFrac: 0.65, inertia: 0.09, lowFrac: 0.5,
      electric: 'MGU-K, MGU-H, 2 Frontmotoren', sound: { kind: 'v6f1', base: 1.0 } },
    trans: { label: '7-Gang automatisiertes Getriebe (AMG SPEEDSHIFT)', gears: 7, shift: 0.06, first: 105, top: 362 },
    drive: 'AWD', front: 0.25, mass: 1695, wf: 0.42, wheelbase: 2.72, track: 1.68, cg: 0.39,
    dims: { L: 4.756, W: 2.01, H: 1.261 },
    tire: { r: 0.355, mu: 1.36, desc: '285/35 R19 · 335/30 R20' },
    aero: { cd: 0.38, A: 1.95, clA: 1.8, bal: 0.42 },
    vmax: 352, vmaxNote: 'abgeregelt', z100: '2,9 s', z200: '7,0 s',
    look: { style: 'amg', color: '#b9bcc0', accent: '#111', wing: 'f1' },
  }),
  H({
    id: 'p1', tf: 1.08, maker: 'McLaren', name: 'P1', year: 2013, cat: 'Hybrid-Hypercar', country: 'GB',
    engine: { kind: 'hybrid', layout: 'V8 3,8 l + E-Motor', displacement: 3799, cylinders: 8, aspiration: 'Biturbo', turbos: 2, maxBoost: 1.4,
      idle: 900, redline: 8500, limiter: 8500, powerKW: 674, powerRpm: 7300, peakTorque: 900, torqueFrom: 4000, torqueTo: 6000, spool: 0.35, naFrac: 0.55, inertia: 0.16, lowFrac: 0.6,
      electric: 'E-Motor 179 PS', sound: { kind: 'v8flat', base: 0.95 } },
    trans: { label: '7-Gang-Doppelkupplung (SSG)', gears: 7, shift: 0.07, first: 95, top: 360 },
    drive: 'RWD', mass: 1547, wf: 0.42, wheelbase: 2.67, track: 1.65, cg: 0.39,
    dims: { L: 4.588, W: 1.946, H: 1.188 },
    tire: { r: 0.348, mu: 1.3, desc: '245/35 R19 · 315/30 R20' },
    aero: { cd: 0.34, A: 1.9, clA: 1.85, bal: 0.4 },
    vmax: 350, vmaxNote: 'abgeregelt', z100: '2,8 s', z200: '6,8 s',
    look: { style: 'mclaren', color: '#f07d0c', accent: '#151515', wing: 'active' },
  }),
  H({
    id: 'laferrari', tf: 1.04, maker: 'Ferrari', name: 'LaFerrari', year: 2013, cat: 'Hybrid-Hypercar', country: 'IT',
    engine: { kind: 'hybrid', layout: 'V12 6,3 l (Saugmotor) + HY-KERS', displacement: 6262, cylinders: 12, aspiration: 'Saugmotor', turbos: 0, maxBoost: 0,
      idle: 1000, redline: 9250, limiter: 9250, powerKW: 708, powerRpm: 9000, peakTorque: 900, torqueFrom: 4000, torqueTo: 6750, lowFrac: 0.62, inertia: 0.16,
      electric: 'HY-KERS 163 PS', sound: { kind: 'v12', base: 1.0 } },
    trans: { label: '7-Gang-Doppelkupplung (Getrag)', gears: 7, shift: 0.06, first: 100, top: 365 },
    drive: 'RWD', mass: 1585, wf: 0.41, wheelbase: 2.65, track: 1.68, cg: 0.38,
    dims: { L: 4.702, W: 1.992, H: 1.116 },
    tire: { r: 0.357, mu: 1.3, desc: '265/30 R19 · 345/30 R20' },
    aero: { cd: 0.35, A: 1.9, clA: 1.2, bal: 0.41 },
    vmax: 350, vmaxNote: 'über 350', z100: '< 3,0 s', z200: '< 7,0 s',
    look: { style: 'ferrari', color: '#c1121f', accent: '#111', wing: 'active' },
  }),
  H({
    id: '918', tf: 0.86, maker: 'Porsche', name: '918 Spyder', year: 2013, cat: 'Hybrid-Hypercar', country: 'DE',
    engine: { kind: 'hybrid', layout: 'V8 4,6 l (Saugmotor) + 2 E-Motoren', displacement: 4593, cylinders: 8, aspiration: 'Saugmotor', turbos: 0, maxBoost: 0,
      idle: 900, redline: 9150, limiter: 9150, powerKW: 652, powerRpm: 8700, peakTorque: 1280, torqueFrom: 1000, torqueTo: 4000, lowFrac: 0.9, inertia: 0.15,
      electric: '2 E-Motoren, 286 PS', sound: { kind: 'v8flat', base: 1.08 } },
    trans: { label: '7-Gang-PDK (Doppelkupplung)', gears: 7, shift: 0.06, first: 85, top: 355 },
    drive: 'AWD', front: 0.3, mass: 1674, wf: 0.43, wheelbase: 2.73, track: 1.65, cg: 0.39,
    dims: { L: 4.643, W: 1.94, H: 1.167 },
    tire: { r: 0.364, mu: 1.28, desc: '265/35 R20 · 325/30 R21' },
    aero: { cd: 0.33, A: 1.85, clA: 0.9, bal: 0.43 },
    vmax: 345, vmaxNote: '', z100: '2,6 s', z200: '7,2 s',
    look: { style: 'porsche', color: '#b8bcb8', accent: '#202020', wing: 'small' },
  }),
  H({
    id: 'huayra-bc', tf: 1.15, maker: 'Pagani', name: 'Huayra BC', year: 2016, cat: 'Hypercar', country: 'IT',
    engine: { kind: 'ice', layout: 'V12 6,0 l (AMG M158)', displacement: 5980, cylinders: 12, aspiration: 'Biturbo', turbos: 2, maxBoost: 1.5,
      idle: 850, redline: 6800, limiter: 6800, powerKW: 588, powerRpm: 6000, peakTorque: 1100, torqueFrom: 2000, torqueTo: 5600, spool: 0.4, naFrac: 0.45, inertia: 0.25,
      sound: { kind: 'v12turbo', base: 1.0 } },
    trans: { label: '7-Gang automatisiertes Einkupplungsgetriebe (Xtrac)', gears: 7, shift: 0.1, first: 100, top: 360 },
    drive: 'RWD', mass: 1300, wf: 0.44, wheelbase: 2.795, track: 1.70, cg: 0.40,
    dims: { L: 4.605, W: 2.036, H: 1.169 },
    tire: { r: 0.356, mu: 1.3, desc: '265/30 R20 · 355/25 R21' },
    aero: { cd: 0.33, A: 1.9, clA: 1.2, bal: 0.42 },
    vmax: 350, vmaxNote: 'ca.', z100: '2,8 s', z200: '≈ 7,0 s',
    look: { style: 'pagani', color: '#d9dadb', accent: '#1a3f73', wing: 'flaps' },
  }),
  H({
    id: 'revuelto', tf: 0.86, maker: 'Lamborghini', name: 'Revuelto', year: 2023, cat: 'Hybrid-Hypercar', country: 'IT',
    engine: { kind: 'hybrid', layout: 'V12 6,5 l (Saugmotor) + 3 E-Motoren', displacement: 6498, cylinders: 12, aspiration: 'Saugmotor', turbos: 0, maxBoost: 0,
      idle: 1000, redline: 9500, limiter: 9500, powerKW: 747, powerRpm: 9250, peakTorque: 1100, torqueFrom: 2000, torqueTo: 6750, lowFrac: 0.75, inertia: 0.17,
      electric: '3 E-Motoren, 3 × 150 PS', sound: { kind: 'v12', base: 0.95 } },
    trans: { label: '8-Gang-Doppelkupplung (quer eingebaut)', gears: 8, shift: 0.06, first: 95, top: 360 },
    drive: 'AWD', front: 0.3, mass: 1772, wf: 0.44, wheelbase: 2.779, track: 1.72, cg: 0.41,
    dims: { L: 4.947, W: 2.033, H: 1.16 },
    tire: { r: 0.371, mu: 1.3, desc: '265/35 R20 · 345/30 R21' },
    aero: { cd: 0.36, A: 2.0, clA: 1.0, bal: 0.43 },
    vmax: 350, vmaxNote: 'über 350', z100: '2,5 s', z200: '7,0 s',
    look: { style: 'lambo', color: '#9ccc1d', accent: '#111', wing: 'active' },
  }),
  H({
    id: 'veyron-ss', tf: 1.08, maker: 'Bugatti', name: 'Veyron 16.4 Super Sport', year: 2010, cat: 'Hypercar', country: 'FR',
    engine: { kind: 'ice', layout: 'W16', displacement: 7993, cylinders: 16, aspiration: 'Quad-Turbo', turbos: 4, maxBoost: 1.6,
      idle: 900, redline: 6400, limiter: 6600, powerKW: 882, powerRpm: 6400, peakTorque: 1500, torqueFrom: 3000, torqueTo: 5000, spool: 0.6, naFrac: 0.38, inertia: 0.32,
      sound: { kind: 'w16', base: 0.95 } },
    trans: { label: '7-Gang-Doppelkupplung (DSG)', gears: 7, shift: 0.15, first: 100, top: 440 },
    drive: 'AWD', front: 0.3, mass: 1838, wf: 0.43, wheelbase: 2.71, track: 1.72, cg: 0.42,
    dims: { L: 4.462, W: 1.998, H: 1.19 },
    tire: { r: 0.351, mu: 1.25, desc: '265/680 R500 · 365/710 R540 (PAX)' },
    aero: { cd: 0.36, A: 2.07, clA: 0.5, bal: 0.42 },
    vmax: 431, vmaxNote: 'Rekordfahrt 2010', z100: '2,5 s', z200: '6,7 s',
    look: { style: 'veyron', color: '#141414', accent: '#d36a1d', wing: 'active' },
  }),
// Formel 1, Saison 2026 (neues Reglement): Werte aus dem FIA-Reglement und Presseberichten zum RB22.
  // Teams veröffentlichen Leistung, Übersetzungen, Abtrieb und Fahrleistungen nicht – diese sind Schätzungen.
  H({
    id: 'rb22', tf: 0.94, maker: 'Red Bull Racing', name: 'RB22', year: 2026, cat: 'Formel 1 · Saison 2026', country: 'AT',
    formula: { number: 3, driver: 'Max Verstappen', mate: 'Isack Hadjar (Nr. 6)', pu: 'Red Bull Ford DM01' },
    engine: { kind: 'hybrid', layout: 'V6 1,6 l Turbo „Red Bull Ford DM01“ + MGU-K', displacement: 1600, cylinders: 6, aspiration: 'Turbo (ohne MGU-H)', turbos: 1, maxBoost: 3.0,
      idle: 4500, redline: 12000, limiter: 15000, powerKW: 400, powerRpm: 10500, peakTorque: 400, torqueFrom: 9000, torqueTo: 9550, spool: 0.32, naFrac: 0.42, inertia: 0.05,
      // Verbrenner: ≈ 400 kW, durch den Energiefluss des Kraftstoffs begrenzt (Leistungsplateau), Grenze 15 000 U/min
      curve: [[2700, 150], [4500, 215], [6000, 275], [7000, 322], [8000, 366], [9000, 398], [9550, 400], [10000, 382], [10500, 364], [11000, 347],
        [11500, 332], [12000, 318], [12500, 300], [13000, 281], [13500, 262], [14000, 243], [14500, 224], [15000, 205], [15600, 150]],
      electric: 'MGU-K 350 kW (476 PS) an der Kurbelwelle · Energiespeicher 4 MJ · bis ≈ 8,5 MJ Rückgewinnung je Runde',
      fuel: '100 % nachhaltiger Kraftstoff, Energiefluss begrenzt (≈ 75 kg/h)',
      sound: { kind: 'v6f1', base: 1.0 } },
    // MGU-K: volle 350 kW bis 290 km/h, darüber abnehmend; Überholmodus hält 350 kW bis 337 km/h
    ers: { kw: 350, nm: 390, mj: 4.0, harvestKW: 350, coastKW: 150, partKW: 120 },
    trans: { label: '8-Gang sequenziell, nahtlos schaltend · Carbon-Mehrscheibenkupplung', gears: 8, shift: 0.02, first: 100, top: 345, spread: 0.9 },
    drive: 'RWD', mass: 800, massNote: '768 kg Mindestgewicht inkl. Fahrer + Kraftstoff', wf: 0.45, wheelbase: 3.4, track: 1.57, trackF: 1.6, trackR: 1.52, cg: 0.27,
    maxSteer: 0.42, brakeGain: 2.0, iz: 0.62,
    dims: { L: 5.3, W: 1.9, H: 0.95 },
    tire: { r: 0.355, mu: 1.7, desc: '280 mm · 375 mm breit, 18 Zoll (Slicks)' },
    // Kurven-Modus (viel Abtrieb); aktive Flügel im Gerade-Modus: Klappen vorn und hinten flach
    aero: { cd: 0.7, A: 1.55, clA: 3.0, bal: 0.42, active: { cd: 0.42, clA: 1.6, bal: 0.4 } },
    vmax: 350, vmaxNote: 'ca., Gerade-Modus', z100: '≈ 2,5 s', z200: '≈ 4,8 s',
    // Grenzen wie beim echten Auto: Bremsen höchstens ≈ 6 g, Abtrieb höchstens 3-faches Gewicht
    brakeMaxG: 6, fdMaxG: 3,
    // Seitenhaftung: Faktor auf die Kurvenhaftung (normal / Geheimstufen); Beschleunigung der Geheimstufen höchstens secretAcc g
    grip: 1.6, gripSecret: 2.4, secretAcc: 1.35,
    // Kurven kosten kein Tempo: beim Abbiegen fährt der Wagen so schnell weiter wie mit denselben Pedalen geradeaus
    cornerHold: true,
    // Geheimmodus (im Spiel 6-0-0 tippen): bis 600 km/h, Energie unbegrenzt, lange Übersetzung, flacherer Heckflügel
    secret: stage(SEALED_600),
    // zweite Stufe (eigener Code, siehe input.js): bis 800 und 1000 km/h. Daten verschlüsselt, siehe src/shared/secret.js
    secret800: stage(SEALED_800),
    secret1000: stage(SEALED_1000),
    note: 'Maße, Gewicht, Reifen und Leistungsgrenzen aus dem FIA-Reglement 2026; Motor Red Bull Ford DM01, 8-Gang-Getriebe und Push-Rod-Aufhängung laut Presseberichten. Leistung im Detail, Übersetzungen, Abtrieb und Fahrleistungen veröffentlicht das Team nicht – das sind Schätzungen. ABS und Traktionskontrolle sind in der Formel 1 verboten; hier bleiben sie als abschaltbare Fahrhilfen.',
    look: { style: 'f1', color: '#1f3fa0', accent: '#e8112d', rim: '#14161a' },
  }),
  H({
    id: 'hilti-passat', maker: 'Volkswagen', name: 'Hilti Passat Variant', year: 2020, cat: 'Firmenwagen', country: 'DE',
    engine: { kind: 'diesel', layout: 'R4 2.0 TDI', displacement: 1968, cylinders: 4, aspiration: 'Turbo (VTG)', turbos: 1, maxBoost: 2.4,
      idle: 800, redline: 4800, limiter: 5000, powerKW: 147, powerRpm: 4000, peakTorque: 400, torqueFrom: 1900, torqueTo: 3300, spool: 0.5, naFrac: 0.45, inertia: 0.25, lowFrac: 0.55,
      sound: { kind: 'diesel6', base: 1.6 } },
    trans: { label: '7-Gang-DSG', gears: 7, shift: 0.12, first: 48, top: 245 },
    drive: 'FWD', mass: 1650, wf: 0.58, wheelbase: 2.786, track: 1.58, cg: 0.58,
    dims: { L: 4.773, W: 1.832, H: 1.516 },
    tire: { r: 0.325, mu: 1.0, desc: '215/60 R16' },
    aero: { cd: 0.29, A: 2.25, clA: 0, bal: 0.5 },
    vmax: 232, vmaxNote: 'Serie', z100: '≈ 8 s', z200: '≈ 40 s',
    // Geheimcode 1-2-3-4-5: Warp bis zu diesem Tempo (km/h), 1-2-3-4: dasselbe bis 2000 km/h; siehe physics.js
    warp: 50000,
    // 1-2-3-4: normale Straßenfahrt bis 2.000 km/h wie beim F1 (Stufe mit eigener Übersetzung und Motorleistung, siehe physics.js)
    secretAcc: 1.35, fdMaxG: 3,
    secret2000: { vmax: 2000, iceMul: 3000, tf: 10, mu: 1.7, clA: 3.0, gripSecret: 2.4, drive: 'AWD', trans: (() => { const t = gearbox(7, 48, 2000, 4800, 0.325, 1.0, 0.86); return { ...t, gears: 7, shift: 0.12, reverse: t.ratios[0] * 1.05 }; })() },
    note: 'Der Firmenwagen. Wer 1-2-3-4 tippt, hat es eilig – mit 5 hinterher sehr eilig.',
    look: { style: 'passat', color: '#d2051e', accent: '#ffffff' },
  }),
  H({
    id: 'actros', maker: 'Mercedes-Benz', name: 'Actros 1863 LS Sattelzug', year: 2023, cat: 'Lkw (40 t)', country: 'DE',
    engine: { kind: 'diesel', layout: 'R6 OM 473 (15,6 l)', displacement: 15600, cylinders: 6, aspiration: 'Turbo + Turbo-Compound', turbos: 1, maxBoost: 2.8,
      idle: 550, redline: 1800, limiter: 1900, powerKW: 460, powerRpm: 1600, peakTorque: 3000, torqueFrom: 1100, torqueTo: 1300, spool: 1.0, naFrac: 0.45, inertia: 3.2, lowFrac: 0.55,
      sound: { kind: 'diesel6', base: 1.0 } },
    trans: { label: '12-Gang Mercedes PowerShift 3', gears: 12, shift: 0.45, first: 6, top: 96, final: 2.533, spread: 0.97 },
    drive: 'RWD', mass: 40000, wf: 0.25, wheelbase: 3.7, track: 2.05, cg: 1.4,
    dims: { L: 6.1, W: 2.5, H: 3.9 },
    tire: { r: 0.52, mu: 0.85, desc: '315/70 R22.5 · 315/70 R22.5' },
    aero: { cd: 0.55, A: 10.2, clA: 0, bal: 0.5 },
    vmax: 89, vmaxNote: 'Lkw-Begrenzer (EU)', z100: '–', z200: '–',
    // Anhänger: front = Bug vor dem Königszapfen, axleBack = Königszapfen bis Achsmitte, hitch = Sattelkupplung vor der Antriebsachse
    truck: { trailers: [{ len: 13.6, front: 1.6, axleBack: 7.7, hitch: 0.6, kind: 'curtain', color: '#1c2f5c', text: ['WELTFAHRT', 'HYPERCARS AUF DER ECHTEN ERDE', [0.86, 0.86, 0.84]] }], cab: 'eu' },
    look: { style: 'truck-eu', color: '#d8d8d8', accent: '#1f2d4d' },
  }),
  H({
    id: 'roadtrain', maker: 'Kenworth', name: 'T909 Road Train (3 Anhänger)', year: 2022, cat: 'Road Train (≈ 110 t)', country: 'AU',
    engine: { kind: 'diesel', layout: 'R6 Cummins X15 (15 l)', displacement: 14900, cylinders: 6, aspiration: 'Turbo (VGT)', turbos: 1, maxBoost: 2.6,
      idle: 600, redline: 2000, limiter: 2100, powerKW: 447, powerRpm: 1800, peakTorque: 2779, torqueFrom: 1000, torqueTo: 1200, spool: 1.1, naFrac: 0.45, inertia: 3.4, lowFrac: 0.55,
      sound: { kind: 'diesel6us', base: 1.0 } },
    trans: { label: '18-Gang Eaton Fuller (RTLO-22918B)', gears: 18, shift: 0.55, first: 4.5, top: 108, final: 3.9, spread: 0.98 },
    drive: 'RWD', mass: 110000, wf: 0.1, wheelbase: 5.6, track: 2.05, cg: 1.6,
    dims: { L: 8.6, W: 2.5, H: 4.1 },
    tire: { r: 0.52, mu: 0.8, desc: '11R22.5' },
    aero: { cd: 0.75, A: 10.5, clA: 0, bal: 0.5 },
    vmax: 100, vmaxNote: 'Road-Train-Limit (NT)', z100: '–', z200: '–',
    truck: { trailers: [
      { len: 13.2, front: 1.3, axleBack: 9.3, hitch: 0, kind: 'tipper', color: '#b4b7bb' },
      { len: 13.2, front: 1.3, axleBack: 9.3, kind: 'tipper', color: '#b4b7bb', dolly: 3.8 },   // dolly: Zugöse bis Dolly-Achse (= Sattelkupplung)
      { len: 13.2, front: 1.3, axleBack: 9.3, kind: 'tipper', color: '#b4b7bb', dolly: 3.8 },
    ], cab: 'us' },
    look: { style: 'truck-us', color: '#a1161b', accent: '#e3e3e3' },
  }),
  ST({ id: 'tiv1', maker: 'Sean Casey', name: 'TIV 1', year: 2003, layout: 'V8 Ford Power Stroke 7,3 l', ccm: 7300, cyl: 8, kw: 205, nm: 800, vmax: 130, mass: 7300, wb: 4.0, cg: 1.15, L: 6.4, H: 3.2, z100: '≈ 30 s', color: '#5a5f63',
    wind: { seite: 13, grund: 14, cl: [0.55, 0.12], halt: 0 }, note: 'Ford-Basis mit Stahlpanzer und IMAX-Turm (rund 8 amerikanische Tonnen). Schürzen senken sich zum Boden; keine Erdspieße. Fahrwerte geschätzt.' }),
  ST({ id: 'tiv2', maker: 'Sean Casey', name: 'TIV 2', year: 2008, layout: 'R6 Cummins 6,7 l (modifiziert)', ccm: 6700, cyl: 6, kw: 440, nm: 1700, vmax: 160, mass: 6400, wb: 4.4, cg: 1.1, L: 7.3, H: 3.3, z100: '≈ 18 s', color: '#62686c',
    wind: { seite: 15, grund: 17, cl: [0.45, 0.05], halt: 90 }, note: 'Dodge-Ram-3500-Basis, drei Achsen, Drehturm, Schürzen und zwei hydraulische Erdspieße. Leistung und Höchsttempo geschätzt.' }),
  ST({ id: 'dom3', maker: 'Reed Timmer', name: 'Dominator 3', year: 2013, layout: 'V8 Ford Power Stroke 6,7 l', ccm: 6700, cyl: 8, kw: 330, nm: 1200, vmax: 175, mass: 5000, wb: 4.2, cg: 0.95, L: 6.6, H: 2.45, z100: '≈ 14 s', color: '#2a2d30',
    wind: { seite: 11, grund: 15, cl: [0.4, 0.02], halt: 80 }, note: 'Ford F-350 Super Duty (2013), rund 5 t, Allrad. Karosserie senkt sich hydraulisch ab, Erdspieße, Sondenraketen. Leistung und Höchsttempo geschätzt.' }),
  ST({ id: 'dow7', maker: 'CSWR / FARM', name: 'DOW7 (Doppler on Wheels)', year: 2008, layout: 'R6 Diesel 7,6 l', ccm: 7600, cyl: 6, kw: 220, nm: 950, vmax: 115, mass: 13000, wb: 5.9, cg: 1.5, L: 9.5, H: 3.9, z100: '≈ 45 s', color: '#dfe2e4',
    wind: { seite: 24, grund: 22, cl: [0.25, 0.1], halt: 30 }, note: 'Mobiles X-Band-Doppler-Radar mit zwei Sendern (je 250 kW), ca. 0,9° Keule, 50°/s, dual-polarisiert. Muss zum Messen auf Stützen stehen. Gewicht und Fahrwerte geschätzt.' }),
  ST({ id: 'raxpol', maker: 'University of Oklahoma', name: 'RaXPol', year: 2011, layout: 'R6 Diesel 7,2 l', ccm: 7200, cyl: 6, kw: 225, nm: 900, vmax: 120, mass: 11000, wb: 5.6, cg: 1.4, L: 8.6, H: 3.7, z100: '≈ 40 s', color: '#eef0f1',
    wind: { seite: 19, grund: 20, cl: [0.25, 0.1], halt: 30 }, note: 'Schnell drehendes X-Band-Radar: 2,4-m-Schüssel, 1° Keule, 20 kW, bis 180°/s, dual-polarisiert. Muss zum Messen auf Stützen stehen. Gewicht und Fahrwerte geschätzt.' }),
];

// NO₂-Boost: Lkw und schwere Jagdwagen erreichen ihr Datenblatt-Tempo nicht ganz; Zielwert = 130 % des im Spiel gefahrenen Höchsttempos (km/h)
const NOS_TOP = { roadtrain: 84, tiv1: 152, dom3: 216, dow7: 130, raxpol: 138 };
for (const c of CARS) if (NOS_TOP[c.id]) c.nosTop = NOS_TOP[c.id];

// Abgeleitete Werte vorbereiten
for (const c of CARS) {
  const e = c.engine;
  if (e.kind === 'ev') {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const rpm = e.redline * 1.04 * i / 40;
      const w = Math.max(1, rpm * 2 * Math.PI / 60);
      pts.push([Math.round(rpm), Math.round(Math.min(e.peakTorque, e.powerKW * 1000 / w))]);
    }
    e.curve = pts;
  } else if (!e.curve) {
    e.curve = curve(e);
  }
  const g = gearbox(c.trans.gears, c.trans.first, c.trans.top, e.redline, c.tire.r, c.trans.final || 3.5, c.trans.spread || 0.86);
  c.trans.ratios = g.ratios; c.trans.final = g.final;
  c.trans.reverse = c.trans.ratios[0] * 1.05;
  for (const X of [c.secret, c.secret800, c.secret1000]) if (X && X.trans) { X.trans.gears = c.trans.gears; X.trans.reverse = X.trans.ratios[0] * 1.05; }
  c.ps = Math.round((e.powerKW + (c.ers ? c.ers.kw : 0)) * 1.35962);   // F1: Verbrenner + MGU-K
}

export function torqueAt(e, rpm) {
  const c = e.curve;
  if (rpm <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) {
    if (rpm <= c[i][0]) { const t = (rpm - c[i - 1][0]) / (c[i][0] - c[i - 1][0]); return c[i - 1][1] + (c[i][1] - c[i - 1][1]) * t; }
  }
  return c[c.length - 1][1];
}

export function carById(id) { return CARS.find(c => c.id === id) || CARS[0]; }
