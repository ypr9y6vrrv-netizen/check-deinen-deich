// Schlusskontrolle der Einschnitte: Wo am Rand eines Geländeausschnitts Erdreich über dem Boden der Grube steht und keine Wand davor ist
// (Gabelungen, Rampen dicht nebeneinander, Enden vor Tunneln), kommt eine Stützmauer hin. Sonst sähe man durch die Kante in den Himmel.
import { RectGrid } from './plots.js';
import { beam } from './bridges.js';
import { tubeHeight } from './terrain.js';
import { M } from '../shared/surf.js';

const WALL = [0.7, 0.69, 0.66], CAP = [0.8, 0.79, 0.76], RAIL = [0.62, 0.66, 0.69], POST = [0.5, 0.53, 0.56];
const STEP = 0.5, CELL = 2, IN = 0.6, OUT = 1.2, REACH = [-IN, 0.3, OUT], NEAR = IN + 0.3;

// c: { cuts (Vierecke mit h: Höhe des Bodens, rim: Mauer steht in der Nachbarkachel), lid (Unterkante von Brücken), hAt, size, wide, tubes,
//      rails, bores (RailGrid der Gleise bzw. Bahntunnel oder null), st (MeshBuf der neuen Mauern), faces [[Punkte, Dreiecke] …], coll }
export function sealCuts(c) {
  const { cuts, lid, hAt, size, wide, tubes, rails, bores, st, coll } = c, grid = new RectGrid(24); if (!cuts.length) return 0;
  for (const C of cuts) { let A = 0; for (let a = 0; a < 4; a++) { const p = C.q[a], q = C.q[(a + 1) & 3]; A += p[0] * q[1] - q[0] * p[1]; } C.sg = A > 0 ? 1 : -1; grid.add(C.x0, C.z0, C.x1, C.z1, C); }
  const holds = (C, x, z) => { if (x < C.x0 || x > C.x1 || z < C.z0 || z > C.z1) return false; for (let a = 0; a < 4; a++) { const p = C.q[a], q = C.q[(a + 1) & 3]; if (((q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0])) * C.sg < -1e-6) return false; } return true; };
  // Höhe des Bodens an dieser Stelle (Rampen fallen auch innerhalb eines Stücks)
  const level = (C, x, z) => { const e = C.e, i = C.i; if (i === undefined) return C.h; const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i], t = Math.max(0, Math.min(1, ((x - e.x[i]) * dx + (z - e.z[i]) * dz) / (dx * dx + dz * dz || 1))); return e.h[i] + (e.h[i + 1] - e.h[i]) * t; };
  // Tiefster Boden der anderen Ausschnitte an dieser Stelle (null: keiner)
  const other = (x, z, own) => { const L = grid.at(x, z); let m = null; if (L) for (const C of L) if (C !== own && holds(C, x, z)) { const h = level(C, x, z); if (m === null || h < m) m = h; } return m; };
  // Randstellen, an denen das Gelände deutlich höher liegt
  const rows = [], W = Math.ceil(size / CELL) + 16, cells = new Uint8Array(W * W), key = (a, b) => (a + 8) * W + b + 8; let mx0 = W, mx1 = -9, mz0 = W, mz1 = -9;
  for (const C of cuts) {
    if (C.rim || (C.e.tro && C.e.tro.includes(2))) continue;   // 2: Erdböschung, braucht keine Mauer
    for (let a = 0; a < 4; a++) {
      const p = C.q[a], q = C.q[(a + 1) & 3], ex = q[0] - p[0], ez = q[1] - p[1], l = Math.hypot(ex, ez); if (l < 0.2) continue; const nx = ez / l * C.sg, nz = -ex / l * C.sg, m = Math.max(1, Math.ceil(l / STEP)), at = (t) => [p[0] + ex * t, p[1] + ez * t], edge = (t) => { const v = at(t); return [v[0] + nx * 0.05, v[1] + nz * 0.05]; };
      
      const row = { C, p, ex, ez, nx, nz, m, s: [], y: [], step: [] }; let any = false;
      for (let i = 0; i < m; i++) {
        const v = edge((i + 0.5) / m), y = level(C, v[0], v[1]); let g = null, step = false;
        if (v[0] > 0.3 && v[1] > 0.3 && v[0] < size - 0.3 && v[1] < size - 0.3) {   // step: nebenan liegt der Boden eines anderen Einschnitts höher (Gabelung zweier Rampen)
          const o = other(v[0], v[1], C); if (o === null) { const h = hAt(v[0] + nx * 0.1, v[1] + nz * 0.1); if (h - y > 0.18) g = h; } else if (o - y > 0.4) { g = o + 0.02; step = true; }
        }
        row.s.push(g); row.y.push(y); row.step.push(step); if (g === null) continue; any = true;
        for (const o of REACH) { const X = Math.floor((v[0] + nx * o) / CELL), Z = Math.floor((v[1] + nz * o) / CELL); mx0 = Math.min(mx0, X - 1); mx1 = Math.max(mx1, X + 1); mz0 = Math.min(mz0, Z - 1); mz1 = Math.max(mz1, Z + 1); for (let x = X - 1; x <= X + 1; x++) for (let z = Z - 1; z <= Z + 1; z++) cells[key(x, z)] = 1; }
      }
      if (any) rows.push(row);
    }
  }
  if (!rows.length) return 0;
  // vorhandene steile Flächen in deren Nähe
  const F = new Map(), X0 = mx0 * CELL, X1 = (mx1 + 1) * CELL, Z0 = mz0 * CELL, Z1 = (mz1 + 1) * CELL; let stamp = 0;
  for (const [P, I] of c.faces) for (let k = 0; k < I.length; k += 3) {
    const a = I[k] * 3, b = I[k + 1] * 3, d = I[k + 2] * 3, ax = P[a], bx = P[b], cx = P[d], az = P[a + 2], bz = P[b + 2], cz = P[d + 2], lx = Math.min(ax, bx, cx), hx = Math.max(ax, bx, cx); if (hx < X0 || lx > X1) continue; const lz = Math.min(az, bz, cz), hz = Math.max(az, bz, cz); if (hz < Z0 || lz > Z1) continue;
    const c0 = Math.floor(lx / CELL), c1 = Math.floor(hx / CELL), d0 = Math.floor(lz / CELL), d1 = Math.floor(hz / CELL); if (c1 - c0 > 40 || d1 - d0 > 40) continue; const x0 = Math.max(c0, mx0), x1 = Math.min(c1, mx1), z0 = Math.max(d0, mz0), z1 = Math.min(d1, mz1); let f = null;
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const K = key(x, z); if (!cells[K]) continue;
      if (!f) { const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2], ny = uz * vx - ux * vz, L = Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx); if (L < 1e-7 || Math.abs(ny) > 0.93 * L) { x = x1; break; } f = [P[a], P[a + 1], P[a + 2], ux, uy, uz, vx, vy, vz, 0]; }
      const l = F.get(K); if (l) l.push(f); else F.set(K, [f]);
    }
  }
  // Wie weit ist es quer zur Kante in der Höhe y bis zur nächsten Fläche? (Infinity: nichts da)
  const hit = (L, ox, oz, dx, dz, y) => { let best = Infinity; for (let k = 0; k < L.length; k++) {
    const f = L[k], ax = f[0], ay = f[1], az = f[2], ux = f[3], uy = f[4], uz = f[5], vx = f[6], vy = f[7], vz = f[8], px = -dz * vy, py = dz * vx - dx * vz, pz = dx * vy, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-9) continue; const tx = ox - ax, ty = y - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) / det; if (u < -0.01 || u > 1.01) continue;
    const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, v = (dx * qx + dz * qz) / det; if (v < -0.01 || u + v > 1.02) continue; const w = (vx * qx + vy * qy + vz * qz) / det; if (w > 0 && w < best && w < IN + OUT) { best = w; if (w < NEAR) return w; }
  } return best; };
  let n = 0; const quad = (A, B, D, E, N, col) => { const v = (p) => st.v(p[0], p[1], p[2], N[0], N[1], N[2], 0, 0, col[0], col[1], col[2]), i = v(A); v(B); v(D); v(E); st.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  for (const { p, ex, ez, nx, nz, m, s, y: Y0, step } of rows) {
    const need = s.map((g, i) => {
      if (g === null) return null; const y = Y0[i]; const t = (i + 0.5) / m, x = p[0] + ex * t, z = p[1] + ez * t, ox = x - nx * IN, oz = z - nz * IN, L = []; stamp++; for (const o of REACH) { const X = Math.floor((x + nx * o) / CELL), Z = Math.floor((z + nz * o) / CELL); for (let a = X - 1; a <= X + 1; a++) for (let b = Z - 1; b <= Z + 1; b++) { const l = F.get(key(a, b)); if (l) for (const f of l) if (f[9] !== stamp) { f[9] = stamp; L.push(f); } } }
      // Steht die nächste Wand erst ein Stück hinter der Kante, bliebe seitlich ein Schlitz: schlichte Verkleidung (plain)
      const d = g - y, far = Math.max(...[0.3, 0.55, 0.8].map(f => hit(L, ox, oz, nx, nz, y + d * f))); if (far < NEAR) return null; const plain = far < Infinity || d < 0.5;
      // Läuft hier eine Fahrbahn, ein Gleis oder eine Röhre weiter? Dann bleibt deren Öffnung frei
      let free = -Infinity, over = Infinity; const X = x + nx * 0.5, Z = z + nz * 0.5, along = (e, i) => { const dx = e.x[i + 1] - e.x[i], dz = e.z[i + 1] - e.z[i]; return Math.abs(dx * nx + dz * nz) > 0.5 * Math.hypot(dx, dz); };
      wide.each(X, Z, (r, i, u, e, h) => { const w = r.prof.width / 2; if (r.brunnel !== 'bridge' && Math.abs(h - y) < 1.4 && e < w + 0.15) free = Infinity; else if (h > y + 1.4 && Math.abs(h - g) < 1.8 && e < w + 0.1) over = Math.min(over, h - 0.05); });
      if (tubes) tubes.each(X, Z, (r, i, u, e, h) => { if (Math.abs(h - y) < 2.6 && e < r.prof.width / 2 + (along(r, i) ? 1 : 0.1)) free = Math.max(free, h + tubeHeight(r)); });
      if (rails) rails.each(X, Z, 2.3, (e, i, t) => { if (!e.h) return; const h = e.h[i] + (e.h[i + 1] - e.h[i]) * t; if (Math.abs(h - y) < 1.4) free = Infinity; else if (h > y + 1.4 && Math.abs(h - g) < 1.8) over = Math.min(over, h - 0.6); });
      if (bores) bores.each(X, Z, 2.7, (e, i, t) => { if (Math.abs(e.h[i] + (e.h[i + 1] - e.h[i]) * t - y) < 2.6) free = Math.max(free, e.h[i] + 5.8); });
      const top = Math.min(over, g + (step[i] || plain ? 0.01 : 0.28), lid ? lid(x + nx * 0.3, z + nz * 0.3, y) : Infinity), h0 = Math.max(y - 1, free + 0.02); if (top - Math.max(y, h0) < (d < 0.5 ? 0.1 : 0.3)) return null; if (plain) return { y0: h0, top, full: false };
      let lo = null, hi = null; const k = Math.max(2, Math.ceil((g - Math.max(y, h0)) / 0.5)); for (let q = 0; q < k; q++) { const Y = Math.max(y, h0) + (g - Math.max(y, h0)) * (q + 0.5) / k; if (hit(L, ox, oz, nx, nz, Y) === Infinity) { if (lo === null) lo = q; hi = q; } }
      if (lo === null) return null; const H = (g - Math.max(y, h0)) / k; return { y0: lo ? Math.max(y, h0) + H * lo - 0.3 : h0, top: hi === k - 1 ? top : Math.min(top, Math.max(y, h0) + H * (hi + 1) + 0.3), full: !step[i] && hi === k - 1 && over === Infinity && top > g };
    });
    for (let i = 0; i < m;) {
      const A = need[i]; if (!A) { i++; continue; } let j = i; while (j + 1 < m && j - i < 5 && need[j + 1] && need[j + 1].full === A.full && Math.abs(need[j + 1].y0 - A.y0) < 0.4 && Math.abs(need[j + 1].top - A.top) < 0.5) j++;
      const B = need[j], P = (t, o, h) => [p[0] + ex * t + nx * o, h, p[1] + ez * t + nz * o], t0 = i / m, t1 = (j + 1) / m, y0 = Math.min(A.y0, B.y0), f = A.full, H = Math.max(A.top, B.top) - Math.min(Y0[i], Y0[j]), l = Math.hypot(ex, ez) * (t1 - t0); st.mat = M.CONCRETE; n += l;
      quad(P(t0, 0, y0), P(t1, 0, y0), P(t1, 0, B.top), P(t0, 0, A.top), [-nx, 0, -nz], WALL);
      if (f) {
        quad(P(t0, 0, A.top), P(t1, 0, B.top), P(t1, 0.42, B.top), P(t0, 0.42, A.top), [0, 1, 0], CAP); quad(P(t0, 0.42, A.top - 0.9), P(t1, 0.42, B.top - 0.9), P(t1, 0.42, B.top), P(t0, 0.42, A.top), [nx, 0, nz], WALL);
        const ux = ex / Math.hypot(ex, ez), uz = ez / Math.hypot(ex, ez); if (!need[i - 1]) quad(P(t0, 0, A.top - 0.9), P(t0, 0.42, A.top - 0.9), P(t0, 0.42, A.top), P(t0, 0, A.top), [-ux, 0, -uz], WALL); if (!need[j + 1]) quad(P(t1, 0, B.top - 0.9), P(t1, 0.42, B.top - 0.9), P(t1, 0.42, B.top), P(t1, 0, B.top), [ux, 0, uz], WALL);
        if (coll && H > 0.9) { const a = P(t0, 0, 0), b = P(t1, 0, 0), d = P(t1, 0.42, 0), e = P(t0, 0.42, 0); coll.off.push(coll.pts.length / 2); coll.pts.push(a[0], a[2], b[0], b[2], d[0], d[2], e[0], e[2]); coll.h.push(Math.min(A.top, B.top) - 0.5, Math.max(A.top, B.top) + 1); }
        if (H > 1.3) { st.mat = M.METAL; beam(st, P(t0, 0.2, A.top + 1), P(t1, 0.2, B.top + 1), 0.06, 0.06, RAIL, null); beam(st, P(t0, 0.2, A.top + 0.55), P(t1, 0.2, B.top + 0.55), 0.04, 0.05, RAIL, null); const q = P(t0, 0.2, A.top); beam(st, q, [q[0], q[1] + 1, q[2]], 0.05, 0.05, POST, [nx, nz]); }
      }
      i = j + 1;
    }
  }
  return n;
}
