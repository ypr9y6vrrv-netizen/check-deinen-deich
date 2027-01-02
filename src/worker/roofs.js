// Dächer über beliebigen Grundrissen: Traufkanten wandern nach innen und oben (vereinfachtes Dachskelett)

const cross = (ax, az, bx, bz) => ax * bz - az * bx;

// Schneiden sich die Kanten eines Vielecks? (P: [[x,z],…])
function selfHit(P) {
  const n = P.length;
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const c = P[j], d = P[(j + 1) % n];
      const o1 = cross(b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]), o2 = cross(b[0] - a[0], b[1] - a[1], d[0] - a[0], d[1] - a[1]);
      if ((o1 > 1e-6) === (o2 > 1e-6)) continue;
      const o3 = cross(d[0] - c[0], d[1] - c[1], a[0] - c[0], a[1] - c[1]), o4 = cross(d[0] - c[0], d[1] - c[1], b[0] - c[0], b[1] - c[1]);
      if ((o3 > 1e-6) !== (o4 > 1e-6)) return true;
    }
  }
  return false;
}

// ring: [x,z,…]; wt[i]: 1 = Kante i steigt als Dachfläche nach innen, 0 = Giebel-/Brandwand bleibt stehen
// prof: [[Einzug, Höhe], …] ab [0,0], letzter Eintrag = größter Einzug. sgn: +1, wenn die Außennormale (dz, −dx) ist
// eo: Überstand an den Traufen (kleiner, wo er in engen Winkeln nicht passt)
// Ergebnis: { faces: [{ e, p: [[x,z,h,t]×4] }], top: [[x,z],…] | null, h, eave: [[x,z],…] | null (Traufkante), drop }
export function hipRoof(ring, wt, prof, eo = 0) {
  const n = ring.length / 2;
  if (n > 30) return null;
  const E = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, x = ring[i * 2], z = ring[i * 2 + 1], dx = ring[j * 2] - x, dz = ring[j * 2 + 1] - z, l = Math.hypot(dx, dz);
    if (l < 1e-6) return null;
    E.push({ i, x, z, dx: dx / l, dz: dz / l, nx: -dz / l, nz: dx / l, w: wt ? wt[i] : 1 });   // n: nach innen
  }
  const hOf = (t) => { for (let q = 1; q < prof.length; q++) if (t <= prof[q][0] + 1e-9) { const a = prof[q - 1], b = prof[q]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); } return prof[prof.length - 1][1]; };
  const tMax = prof[prof.length - 1][0];
  // Eckpunkt zwischen zwei Kanten beim Einzug t
  const vert = (a, b, t) => {
    const c = cross(a.dx, a.dz, b.dx, b.dz);
    const ax = a.x + a.nx * a.w * t, az = a.z + a.nz * a.w * t, bx = b.x + b.nx * b.w * t, bz = b.z + b.nz * b.w * t;
    if (Math.abs(c) < 0.06) {
      if (a.dx * b.dx + a.dz * b.dz < 0 || a.w !== b.w) return null;   // Gegenkanten oder Knick zwischen Wand und Dach
      return [bx, bz];
    }
    const s = cross(bx - ax, bz - az, b.dx, b.dz) / c;
    return [ax + a.dx * s, az + a.dz * s];
  };
  const ringAt = (A, t) => { const P = []; for (let i = 0; i < A.length; i++) { const v = vert(A[(i + A.length - 1) % A.length], A[i], t); if (!v) return null; P.push(v); } return P; };
  const ok = (A, t) => {
    const P = ringAt(A, t); if (!P) return null;
    for (let i = 0; i < A.length; i++) { const q = P[(i + 1) % P.length]; if ((q[0] - P[i][0]) * A[i].dx + (q[1] - P[i][1]) * A[i].dz < -0.02) return null; }
    return selfHit(P) ? null : P;
  };
  let A = E, t = 0, P = ringAt(A, 0);
  if (!P) return null;
  const faces = []; let eave = null, drop = 0;
  for (let o = eo; o > 0.08 && !eave; o *= 0.5) {
    const Q = ringAt(E, -o); if (!Q || selfHit(Q)) continue; let good = true;
    for (let i = 0; i < n && good; i++) { const a = Q[i], b = Q[(i + 1) % n], p = P[i]; if ((b[0] - a[0]) * E[i].dx + (b[1] - a[1]) * E[i].dz < 0.02 || Math.hypot(a[0] - p[0], a[1] - p[1]) > o * 2.2) good = false; }
    if (!good) continue; eave = Q; drop = o * prof[1][1] / prof[1][0];
    for (let i = 0; i < n; i++) if (E[i].w) { const j = (i + 1) % n; faces.push({ e: i, w: 1, p: [[Q[i][0], Q[i][1], -drop], [Q[j][0], Q[j][1], -drop], [P[j][0], P[j][1], 0], [P[i][0], P[i][1], 0]] }); }
  }
  for (let step = 0; step < 24 && A.length >= 3; step++) {
    // nächstes Ereignis: Knick im Dachprofil oder eine Kante schrumpft auf null
    let tn = tMax; for (const q of prof) if (q[0] > t + 1e-6) { tn = q[0]; break; }
    const P2 = ringAt(A, t + 0.01); if (!P2) break;
    for (let i = 0; i < A.length; i++) {
      const j = (i + 1) % A.length, l0 = (P[j][0] - P[i][0]) * A[i].dx + (P[j][1] - P[i][1]) * A[i].dz, l1 = (P2[j][0] - P2[i][0]) * A[i].dx + (P2[j][1] - P2[i][1]) * A[i].dz;
      if (l1 < l0 - 1e-7) tn = Math.min(tn, t + 0.01 * l0 / (l0 - l1));
    }
    let Q = ok(A, tn), stop = false;
    if (!Q) {   // Dachflächen würden sich treffen: so weit wie möglich
      let lo = t, hi = tn;
      for (let q = 0; q < 14; q++) { const m = (lo + hi) / 2; if (ok(A, m)) lo = m; else hi = m; }
      if (lo - t < 0.05) break;
      tn = lo; Q = ok(A, tn); stop = true;
      if (!Q) break;
    }
    const h0 = hOf(t), h1 = hOf(tn);
    for (let i = 0; i < A.length; i++) {
      const j = (i + 1) % A.length;
      faces.push({ e: A[i].i, w: A[i].w, p: [[P[i][0], P[i][1], h0], [P[j][0], P[j][1], h0], [Q[j][0], Q[j][1], h1], [Q[i][0], Q[i][1], h1]] });
    }
    t = tn; P = Q;
    if (stop || t >= tMax - 1e-6) break;
    // geschrumpfte Kanten entfernen
    const keep = [];
    for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length; if (Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]) > 0.04) keep.push(A[i]); }
    if (keep.length === A.length) { if (t < tMax - 1e-6 && prof.some(q => Math.abs(q[0] - t) < 1e-6)) continue; break; }
    A = keep;
    if (A.length < 3) { P = null; break; }
    const N = ringAt(A, t); if (!N || selfHit(N)) break;
    P = N;
  }
  if (!faces.length) return null;
  let top = null;
  if (P && P.length >= 3) { let a = 0; for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length]; a += P[i][0] * q[1] - q[0] * P[i][1]; } if (Math.abs(a) / 2 > 0.05) top = P; }
  return { faces, top, h: hOf(t), t, eave, drop };
}
