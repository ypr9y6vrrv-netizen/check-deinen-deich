// Kreuzungsflächen für Fahrphysik und Bewuchs: genau die gezeichnete Fläche – ein Fächer vom Knoten (Mitte, Höhe J[2])
// zu den Randpunkten (ring: x, y, z je Punkt, Welt-Koordinaten), deren Höhen die der anschließenden Fahrbahnen sind.
// J = [x, z, Höhe der Mitte, Umkreis]

// Höhe der Fläche an (x, z) oder null, wenn der Punkt nicht darauf liegt. margin > 0: liegt er außerhalb, aber höchstens
// margin Meter vom Rand entfernt, gilt die Höhe am nächsten Randpunkt.
export function junctionHeight(J, ring, x, z, margin = 0) {
  if (!ring) return Math.hypot(x - J[0], z - J[1]) <= J[3] ? J[2] : null;   // ohne Umriss: Kreisscheibe
  const cx = J[0], cz = J[1], ch = J[2], m = ring.length / 3;
  const v2x = x - cx, v2z = z - cz;
  for (let k = 0; k < m; k++) {
    const k2 = k + 1 === m ? 0 : k + 1;
    const v0x = ring[k * 3] - cx, v0z = ring[k * 3 + 2] - cz, v1x = ring[k2 * 3] - cx, v1z = ring[k2 * 3 + 2] - cz;
    const den = v0x * v1z - v1x * v0z;
    if (den > -1e-9 && den < 1e-9) continue;
    const a = (v2x * v1z - v1x * v2z) / den, b = (v0x * v2z - v2x * v0z) / den;
    if (a >= -1e-6 && b >= -1e-6 && a + b <= 1 + 1e-6) return ch + (ring[k * 3 + 1] - ch) * a + (ring[k2 * 3 + 1] - ch) * b;
  }
  if (margin <= 0) return null;
  let best = margin * margin, bh = null;
  for (let k = 0; k < m; k++) {
    const k2 = k + 1 === m ? 0 : k + 1;
    const ax = ring[k * 3], az = ring[k * 3 + 2], dx = ring[k2 * 3] - ax, dz = ring[k2 * 3 + 2] - az, l2 = dx * dx + dz * dz;
    let t = l2 > 0 ? ((x - ax) * dx + (z - az) * dz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = ax + dx * t - x, qz = az + dz * t - z, d2 = qx * qx + qz * qz;
    if (d2 <= best) { best = d2; bh = ring[k * 3 + 1] + (ring[k2 * 3 + 1] - ring[k * 3 + 1]) * t; }
  }
  return bh;
}
