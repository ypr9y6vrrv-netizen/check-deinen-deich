// Knicke in Linien runden (Straßen, Gleise, Anstrich): Jeder Innenpunkt wird durch einen kleinen Bogen (quadratisches Bézier von
// P1 über den alten Punkt nach P2) ersetzt. Die Linie weicht dabei höchstens maxDev vom alten Punkt ab; die Enden und gerade
// Stücke bleiben. Rein lokal (nur Nachbarpunkte), damit zwei Kacheln dieselbe Kurve gleich runden.
const MIN_ANGLE = 4 * Math.PI / 180, MAX_ANGLE = 160 * Math.PI / 180;

// Maße je Straßenrang (9 Autobahn … 2 Zufahrt, 1 Feldweg): größte Abweichung, Halbmesser und Länge der Tangenten in Metern
export function roundness(prof) {
  if (!prof) return { dev: 1.2, r: 30, tmax: 12 };
  if (prof.cls === 'rail') return { dev: 1.2, r: 60, tmax: 14 };
  const k = prof.rank;
  return k >= 8 ? { dev: 3.5, r: 140, tmax: 30 } : k >= 6 ? { dev: 2.6, r: 45, tmax: 18 } : k >= 4 ? { dev: 2.0, r: 22, tmax: 14 } : { dev: 1.4, r: 10, tmax: 9 };
}

// P: [[x, z, d], …] (d: beliebiger Wert entlang der Linie, wird mit gemittelt). skip(i): Punkt i nicht runden.
export function fillet(P, o, skip = null) {
  if (P.length < 3) return P;
  const out = [P[0]];
  for (let i = 1; i + 1 < P.length; i++) {
    const A = P[i - 1], V = P[i], B = P[i + 1];
    const ax = V[0] - A[0], az = V[1] - A[1], bx = B[0] - V[0], bz = B[1] - V[1];
    const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz);
    if (la < 0.2 || lb < 0.2 || (skip && skip(i))) { out.push(V); continue; }
    const cos = Math.max(-1, Math.min(1, (ax * bx + az * bz) / (la * lb))), th = Math.acos(cos);
    if (th < MIN_ANGLE || th > MAX_ANGLE) { out.push(V); continue; }
    const T = Math.min(o.tmax, 0.48 * la, 0.48 * lb, 2 * o.dev / Math.sin(th / 2), o.r * Math.tan(th / 2));
    if (T < 0.8) { out.push(V); continue; }
    const ux = ax / la, uz = az / la, vx = bx / lb, vz = bz / lb;
    const p1 = [V[0] - ux * T, V[1] - uz * T, V[2] !== undefined ? V[2] - T : undefined], p2 = [V[0] + vx * T, V[1] + vz * T, V[2] !== undefined ? V[2] + T : undefined];
    const n = Math.max(2, Math.min(16, Math.ceil(Math.max(th / (8 * Math.PI / 180), 2 * T / 4))));
    out.push(p1);
    for (let k = 1; k < n; k++) {
      const t = k / n, s = 1 - t;
      out.push([s * s * p1[0] + 2 * s * t * V[0] + t * t * p2[0], s * s * p1[1] + 2 * s * t * V[1] + t * t * p2[1], V[2] !== undefined ? p1[2] + (p2[2] - p1[2]) * t : undefined]);
    }
    out.push(p2);
  }
  out.push(P[P.length - 1]);
  return out;
}
