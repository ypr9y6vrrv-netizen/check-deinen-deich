// Symbole der Oberfläche als SVG (Strich in Textfarbe) statt Emojis – sehen auf jedem Gerät gleich aus.
const P = {
  car: '<path d="M4 16v-3.2l2-5A2.4 2.4 0 0 1 8.300 6.300h7.400a2.400 2.400 0 0 1 2.300 1.500l2 5V16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M4.500 12h15M7 17v2M17 17v2M7.500 14.500h1.500M15 14.500h1.500"/>',
  pin: '<path d="M12 21s-7-6.200-7-11.500a7 7 0 0 1 14 0C19 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
  nav: '<path d="M12 3l7.500 17.500L12 17l-7.500 3.500z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.800 8.200l-2.300 5.300-5.300 2.300 2.300-5.300z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.300 2"/>',
  cloud: '<path d="M7 18.500a4.500 4.500 0 0 1-.4-9 6 6 0 0 1 11.500 1.600A3.800 3.800 0 0 1 17.500 18.500z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>',
  moon: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/>',
  partly: '<path d="M9.500 3v1.500M3.900 5.400L5 6.500M2 11h1.500M15.100 5.400L14 6.500M5.700 12.200A4 4 0 1 1 13 9.300"/><path d="M9 20a3.700 3.700 0 0 1-.3-7.400 5 5 0 0 1 9.600 1.300A3.100 3.100 0 0 1 18 20z"/>',
  fog: '<path d="M7 13.500a4 4 0 0 1-.3-8 5.400 5.400 0 0 1 10.300 1.400 3.400 3.400 0 0 1 .5 6.600zM4 17h13M7 20.500h13"/>',
  rain: '<path d="M7 14.500a4.200 4.200 0 0 1-.4-8.400A5.600 5.600 0 0 1 17.400 7.600a3.500 3.500 0 0 1 .1 6.900zM8.500 17.500l-1 3M12.500 17.500l-1 3M16.500 17.500l-1 3"/>',
  snow: '<path d="M7 14.500a4.200 4.200 0 0 1-.4-8.400A5.600 5.600 0 0 1 17.400 7.600a3.500 3.500 0 0 1 .1 6.900zM8 18h.01M12 18h.01M16 18h.01M10 21h.01M14 21h.01"/>',
  storm: '<path d="M7 14.500a4.200 4.200 0 0 1-.4-8.400A5.600 5.600 0 0 1 17.400 7.600a3.500 3.500 0 0 1 .1 6.900M13 12l-3 4.500h3.500L11 21"/>',
  truck: '<path d="M2.5 6h11v10h-11zM13.500 9.500h4l3.500 3.500v3h-7.500"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
  fuel: '<path d="M5 20V5.500A1.500 1.500 0 0 1 6.500 4h6A1.500 1.500 0 0 1 14 5.500V20M3.500 20h12M7.500 7.500h4v3h-4zM14 12h1.500a1.500 1.500 0 0 1 1.500 1.500V16a1.500 1.500 0 0 0 3 0V9l-3-3"/>',
  battery: '<rect x="3" y="8" width="15.500" height="9" rx="2"/><path d="M21 11.500v2M11.500 9.800L9 12.700h3l-1.500 2.500"/>',
  flag: '<path d="M5 21V4M5 4.500c5-2.500 8 2.500 14 0v9c-6 2.500-9-2.500-14 0"/>',
  save: '<path d="M5 4h11l3 3v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/><path d="M8.500 4v4.500h6V4M8 20v-6h8v6"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  keys: '<rect x="2.500" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M6 14h.01M9 14h6M18 14h.01"/>',
  map: '<path d="M9 4L3.500 6.500v13L9 17l6 2.500 5.500-2.500V4L15 6.500zM9 4v13M15 6.500v13"/>',
  play: '<path d="M7 4.800v14.400a.8.800 0 0 0 1.200.7l11.300-7.200a.8.800 0 0 0 0-1.400L8.200 4.100a.8.800 0 0 0-1.200.7z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M4.500 12.500l5 5 10-11"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.300-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14.300 4l1.700-2M20 20v-5h-5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.700 0l3.100-3.100a4 4 0 0 0-5.700-5.700L12 6.300M14 10a4 4 0 0 0-5.700 0l-3.100 3.100a4 4 0 0 0 5.700 5.700l1.100-1.100"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3.500 6 3.500 9s-.5 6-3.500 9c-3-3-3.500-6-3.500-9S9 6 12 3z"/>',
  hide: '<path d="M4 4l16 16M9.900 5.500A9.500 9.500 0 0 1 12 5.200c5.500 0 9 6.800 9 6.800a15 15 0 0 1-2.600 3.300M6.400 7.300C4.200 9 3 12 3 12s3.500 6.800 9 6.800a9 9 0 0 0 4.400-1.200M10 10a2.900 2.900 0 0 0 4 4"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01" stroke-width="2.600"/>',
  search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>',
  bolt: '<path d="M13 3L5 13.500h6L10 21l8-10.500h-6z"/>',
  down: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>',
  up: '<path d="M12 16V5M7.500 9L12 4.500 16.500 9M5 20h14"/>',
  arrow: '<path d="M4.500 12h15M13 5.500l6.500 6.500-6.500 6.500"/>',
  trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.500c0 3 1.200 4.800 3.700 5M16 6h3.500c0 3-1.200 4.800-3.700 5M12 14v4M8.500 20h7"/>',
  light: '<path d="M10 6.500c-4 0-6.500 2-6.500 5.500s2.500 5.500 6.500 5.500zM14 7l6.500-1.500M14 10.500l6.500-.5M14 14l6.500.5M14 17.500l6.500 1"/>',
  police: '<path d="M12 3.500l7.500 2.500v5.500c0 4.500-3 7.700-7.500 9.500-4.500-1.800-7.500-5-7.500-9.500V6z"/>',
};
// Zeichen, mit denen Beschriftungen beginnen dürfen → Symbol
const ZEICHEN = { '🗺': 'map', '⚔': 'flag', '⚙': 'sliders', '✕': 'x', '✓': 'check', '↻': 'refresh', '▶': 'play', '❚❚': 'pause', '🔗': 'link', '🏁': 'flag', '🌍': 'globe', '🙈': 'hide', '🎲': 'dice', '🧭': 'compass', '🚗': 'car', '📍': 'pin', '⛽': 'fuel', '🔋': 'battery', '💾': 'save', '⚡': 'bolt', '⬇': 'down', '⬆': 'up', '➜': 'arrow', '＋': 'plus', '🏆': 'trophy', '🔎': 'search', '🚨': 'police', '👮': 'police', '💡': 'light', '⏱': 'clock' };
const KOPF = new RegExp('^(' + Object.keys(ZEICHEN).join('|') + ')\\uFE0F?\\s*', 'u');

export const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[name] || ''}</svg>`;

// Beschriftung setzen; ein Zeichen am Anfang wird zum Symbol. Der Rest bleibt reiner Text (auch fremde Namen sind sicher).
export function label(e, text) {
  const s = String(text), m = KOPF.exec(s);
  if (!m) { e.textContent = s; return e; }
  e.innerHTML = icon(ZEICHEN[m[1]]);
  const rest = s.slice(m[0].length); if (rest) e.appendChild(document.createElement('span')).textContent = rest; else if (e.tagName === 'BUTTON') e.classList.add('only');
  return e;
}
// Regler: gefüllter Teil der Spur (CSS-Variable --f); nach jeder Änderung von außen aufrufen
export function fuelle(root) {
  for (const i of root.matches && root.matches('input.slider') ? [root] : root.querySelectorAll('input.slider')) { const a = +i.min || 0, b = i.max === '' ? 100 : +i.max; i.style.setProperty('--f', (b > a ? (i.value - a) / (b - a) * 100 : 0).toFixed(1) + '%'); }
}
if (typeof document !== 'undefined') document.addEventListener('input', (e) => { if (e.target.classList && e.target.classList.contains('slider')) fuelle(e.target); }, true);
// Emojis aus Meldungen entfernen
export const plain = (s) => String(s).replace(/[\u{1F000}-\u{1FAFF}\u2694\u2699\u26A0\u26A1\u23F1]\uFE0F?\s?/gu, '');
// Für Zeichnungen auf Canvas (Tacho, Minikarte, Kurven)
export const ZAHL = '"Barlow Semi Condensed", "Arial Narrow", "Segoe UI", sans-serif';
