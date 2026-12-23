// Anzeige: Augenschoner und Nachtmodus.
// Augenschoner: ein warmer Schleier über dem ganzen Bild (Mischmodus „multiplizieren“) senkt den Blauanteil. Stärke in Prozent (0–70).
// Nachtmodus: die Klasse „night“ an der Seite; die Weltkarte wird per CSS dunkel (style.css), die Minikarte zeichnet hud.js dunkler.
const ID = 'eye-filter';

export function applyDisplay(S) {
  document.documentElement.classList.toggle('night', !!S.night);
  const a = Math.max(0, Math.min(70, +S.eyeFilter || 0)) / 100;
  let f = document.getElementById(ID);
  if (a <= 0) { if (f) f.remove(); return; }
  if (!f) { f = document.createElement('div'); f.id = ID; f.setAttribute('aria-hidden', 'true'); document.body.appendChild(f); }
  f.style.opacity = String(a);
}
