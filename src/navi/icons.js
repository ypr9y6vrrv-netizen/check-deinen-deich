// Navi: Pfeilsymbole für die Anweisungen (Canvas 2D), Entfernungen und Zeiten als Text
import { ZAHL } from '../ui/icons.js';

// Zeichnet ein Manöver-Symbol in ein Quadrat der Größe S (Ursprung oben links)
export function drawManeuver(c, m, S, color = '#fff') {
  c.save();
  c.clearRect(0, 0, S, S);
  c.translate(S / 2, S / 2);
  const u = S / 100;
  c.scale(u, u);
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = color; c.fillStyle = color;
  const dir = m && m.side === 'left' ? -1 : 1;
  const head = (x, y, ang, size = 15) => {   // Pfeilspitze an (x,y), Richtung ang (rad, 0 = nach oben)
    c.save(); c.translate(x, y); c.rotate(ang);
    c.beginPath(); c.moveTo(0, -size); c.lineTo(size * 0.95, size * 0.35); c.lineTo(-size * 0.95, size * 0.35); c.closePath(); c.fill();
    c.restore();
  };
  const dim = 'rgba(255,255,255,0.32)';
  const type = m ? m.type : 'straight';
  c.lineWidth = 11;
  if (type === 'arrive') {
    // Zielfahne
    c.lineWidth = 7; c.beginPath(); c.moveTo(-22, 40); c.lineTo(-22, -40); c.stroke();
    const sq = 11;
    for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) {
      c.fillStyle = (r + q) % 2 ? color : 'rgba(255,255,255,0.15)';
      c.fillRect(-19 + q * sq, -40 + r * sq, sq, sq);
    }
  } else if (type === 'roundabout') {
    c.lineWidth = 9;
    c.beginPath(); c.arc(0, 0, 22, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 11;
    c.beginPath(); c.moveTo(0, 46); c.lineTo(0, 22); c.stroke();
    const ex = Math.max(1, m.exit || 1);
    const ang = Math.PI / 2 + dir * Math.min(3, ex) * Math.PI / 2.4;   // grobe Lage der Ausfahrt
    const ax = Math.cos(ang) * 22, ay = Math.sin(ang) * 22;
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(Math.cos(ang) * 40, Math.sin(ang) * 40); c.stroke();
    head(Math.cos(ang) * 44, Math.sin(ang) * 44, ang + Math.PI / 2, 14);
    c.font = `700 26px ${ZAHL}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(String(ex), 0, 1);
  } else if (type === 'uturn') {
    c.beginPath(); c.moveTo(16 * -dir, 44); c.lineTo(16 * -dir, -8); c.arc(0, -8, 16, Math.PI * (dir > 0 ? 1 : 0), Math.PI * (dir > 0 ? 2 : 1), dir < 0); c.lineTo(16 * dir, 18); c.stroke();
    head(16 * dir, 30, Math.PI);
  } else if (type === 'keep' || type === 'exit' || type === 'onramp') {
    // Gabelung: gewählter Ast hell, anderer gedämpft
    const other = type === 'onramp' ? null : -dir;
    if (other) { c.strokeStyle = dim; c.beginPath(); c.moveTo(0, 44); c.lineTo(0, 10); c.quadraticCurveTo(0, -10, 20 * other, -28); c.lineTo(20 * other, -36); c.stroke(); c.fillStyle = dim; head(20 * other, -38, 0, 13); }
    c.strokeStyle = color; c.fillStyle = color;
    if (type === 'onramp') { c.strokeStyle = dim; c.beginPath(); c.moveTo(24 * dir, 44); c.lineTo(24 * dir, -44); c.stroke(); c.strokeStyle = color; }
    c.beginPath(); c.moveTo(0, 44); c.lineTo(0, 10); c.quadraticCurveTo(0, -10, 24 * dir, -26); c.lineTo(24 * dir, -30); c.stroke();
    head(24 * dir, -34, 0);
  } else if (type === 'turn' || type === 'depart' || type === 'straight') {
    const deg = type === 'turn' ? (m.mod === 'slight' ? 45 : m.mod === 'sharp' ? 135 : 90) : 0;
    const a = deg * Math.PI / 180 * dir;
    c.beginPath(); c.moveTo(0, 44); c.lineTo(0, 0);
    const L = deg ? 34 : 34;
    const ex = Math.sin(a) * L, ey = -Math.cos(a) * L;
    c.lineTo(ex, ey); c.stroke();
    head(ex + Math.sin(a) * 6, ey - Math.cos(a) * 6, a);
  }
  c.restore();
}

// Entfernung für die Anzeige
export function fmtDist(m) {
  if (m < 1000) { const r = m < 100 ? 10 : m < 300 ? 25 : 50; return Math.max(0, Math.round(m / r) * r) + ' m'; }
  if (m < 10000) return (m / 1000).toFixed(1).replace('.', ',') + ' km';
  return Math.round(m / 1000) + ' km';
}

// Entfernung für die Sprachansage („In 300 Metern“, „In 1,5 Kilometern“)
export function sayDist(m) {
  if (m < 1000) { const r = m < 200 ? 10 : 50; const v = Math.max(10, Math.round(m / r) * r); return v >= 1000 ? 'In einem Kilometer' : `In ${v} Metern`; }
  const km = m < 10000 ? Math.round(m / 500) / 2 : Math.round(m / 1000);
  if (km === 1) return 'In einem Kilometer';
  return `In ${String(km).replace('.', ',')} Kilometern`;
}

// Länge als Wortgruppe („289 Kilometer“, „1,5 Kilometer“, „800 Meter“)
export function sayLen(m) {
  if (m < 1000) return `${Math.max(10, Math.round(m / 50) * 50)} Meter`;
  const km = m < 10000 ? Math.round(m / 500) / 2 : Math.round(m / 1000);
  return km === 1 ? 'einen Kilometer' : `${String(km).replace('.', ',')} Kilometer`;
}

export function fmtDur(s) {
  const min = Math.max(1, Math.round(s / 60));
  if (min < 60) return min + ' min';
  const h = Math.floor(min / 60), mm = min % 60;
  return `${h} h ${String(mm).padStart(2, '0')} min`;
}

export function sayDur(s) {
  const min = Math.max(1, Math.round(s / 60));
  if (min < 60) return min === 1 ? 'eine Minute' : `${min} Minuten`;
  const h = Math.floor(min / 60), mm = min % 60;
  return (h === 1 ? 'eine Stunde' : `${h} Stunden`) + (mm ? ` ${mm} Minuten` : '');
}

// erster Buchstabe klein, wenn der Satz mit einem Richtungswort/Verb beginnt (Substantive bleiben groß)
export function lowerLead(t) {
  return /^(Rechts|Links|Leicht|Scharf|Wenden|Im|Auf|Weiter|Losfahren)\b/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t;
}
