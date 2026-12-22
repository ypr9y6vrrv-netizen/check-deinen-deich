// Echte Öffnungen in der Karosserie: Umrisse (Lufteinlässe, Heckgitter, Leuchten) werden aus dem Blech geschnitten,
// bekommen Wände in die Tiefe und einen zurückgesetzten Grund. Vorher lagen sie als schwarze Flächen auf dem Lack.
//
// Der Umriss wird als Kantenzug in das Dreiecksnetz eingefügt (erst seine Eckpunkte, dann seine Kanten). Schnittpunkte
// auf gemeinsamen Kanten werden aus beiden Dreiecken gleich gerechnet, deshalb bleiben keine Haarrisse.

const EPS = 1e-5;   // m

export class Skin {
  constructor(geo) {
    const a = geo.attributes, ix = geo.index.array, g = geo.groups;
    this.geo = geo; this.pos = Array.from(a.position.array); this.nor = Array.from(a.normal.array); this.col = Array.from(a.color.array);
    this.body = Array.from(g.length ? ix.subarray(g[0].start, g[0].start + g[0].count) : ix);
    this.glass = g.length > 1 ? Array.from(ix.subarray(g[1].start, g[1].start + g[1].count)) : [];
    this.id = Array.from({ length: this.body.length / 3 }, (_, i) => i);   // Nummer im Projektor (gleiche Reihenfolge wie im Netz)
  }

  // Punkt zwischen a und b (Anteil t von a aus)
  _mix(a, b, t) {
    const { pos, nor, col } = this, n = pos.length / 3; if (a > b) { const c = a; a = b; b = c; t = 1 - t; }
    for (let k = 0; k < 3; k++) { pos.push(pos[a * 3 + k] + (pos[b * 3 + k] - pos[a * 3 + k]) * t); col.push(col[a * 3 + k] + (col[b * 3 + k] - col[a * 3 + k]) * t); }
    const x = [0, 1, 2].map(k => nor[a * 3 + k] + (nor[b * 3 + k] - nor[a * 3 + k]) * t), l = Math.hypot(...x) || 1; nor.push(x[0] / l, x[1] / l, x[2] / l); return n;
  }
  _bary(a, b, c, w) {
    const { pos, nor, col } = this, n = pos.length / 3;
    for (let k = 0; k < 3; k++) { pos.push(pos[a * 3 + k] * w[0] + pos[b * 3 + k] * w[1] + pos[c * 3 + k] * w[2]); col.push(col[a * 3 + k] * w[0] + col[b * 3 + k] * w[1] + col[c * 3 + k] * w[2]); }
    const x = [0, 1, 2].map(k => nor[a * 3 + k] * w[0] + nor[b * 3 + k] * w[1] + nor[c * 3 + k] * w[2]), l = Math.hypot(...x) || 1; nor.push(x[0] / l, x[1] / l, x[2] / l); return n;
  }

  // Umriss poly (Bildkoordinaten u, v) ausschneiden. V: { u, v, d } Achsen, ok(a, b, c): gehört das Dreieck zur sichtbaren Fläche?, P: Projektor (wird nachgeführt).
  // Ergebnis: herausgeschnittene Dreiecke und Randkanten (so gerichtet wie im verbliebenen Blech) oder null
  cut(poly, V, ok, P) {
    const { pos } = this, U = (i) => pos[i * 3 + V.u], W = (i) => pos[i * 3 + V.v];
    let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity; for (const [u, v] of poly) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const work = [], rest = [], ids = [], from = [], B = this.body;
    for (let i = 0; i < B.length; i += 3) {
      const a = B[i], b = B[i + 1], c = B[i + 2], ua = U(a), ub = U(b), uc = U(c), va = W(a), vb = W(b), vc = W(c);
      if (Math.max(ua, ub, uc) < u0 - EPS || Math.min(ua, ub, uc) > u1 + EPS || Math.max(va, vb, vc) < v0 - EPS || Math.min(va, vb, vc) > v1 + EPS || Math.abs((ub - ua) * (vc - va) - (uc - ua) * (vb - va)) < 1e-9 || !ok(a, b, c)) { rest.push(a, b, c); ids.push(this.id[i / 3]); } else { const T = [a, b, c]; T.id = this.id[i / 3]; from.push(T); work.push(T); }
    }
    if (!work.length) return null;
    // 1. Eckpunkte des Umrisses
    const at = [];   // Eckpunkt → Punkt im Netz
    const onEdge = (a, b, p) => { const x = U(b) - U(a), y = W(b) - W(a), l = Math.hypot(x, y) || 1, d = ((p[0] - U(a)) * y - (p[1] - W(a)) * x) / l, t = ((p[0] - U(a)) * x + (p[1] - W(a)) * y) / (l * l); return Math.abs(d) < EPS && t * l > EPS && (1 - t) * l > EPS ? t : -1; };
    const same = new Map(), edgePoint = (a, b, t) => { const k = Math.min(a, b) + '_' + Math.max(a, b) + '_' + Math.round((a < b ? t : 1 - t) * 1e6); let p = same.get(k); if (p === undefined) same.set(k, p = this._mix(a, b, t)); return p; };
    poly.forEach((p, q) => {
      for (let i = 0; i < work.length; i++) {
        const T = work[i]; let done = false;
        for (const c of T) if (Math.hypot(U(c) - p[0], W(c) - p[1]) < EPS) { at[q] = c; done = true; }
        if (done) continue;
        for (let k = 0; k < 3 && !done; k++) { const a = T[k], b = T[(k + 1) % 3], c = T[(k + 2) % 3], t = onEdge(a, b, p); if (t < 0) continue; const m = edgePoint(a, b, t); work[i] = [a, m, c]; work.push([m, b, c]); at[q] = m; done = true; }
        if (done) continue;
        const [a, b, c] = T, D = (U(b) - U(a)) * (W(c) - W(a)) - (U(c) - U(a)) * (W(b) - W(a)); if (Math.abs(D) < 1e-12) continue;
        const w1 = ((p[0] - U(a)) * (W(c) - W(a)) - (U(c) - U(a)) * (p[1] - W(a))) / D, w2 = ((U(b) - U(a)) * (p[1] - W(a)) - (p[0] - U(a)) * (W(b) - W(a))) / D, w0 = 1 - w1 - w2; if (w0 <= 0 || w1 <= 0 || w2 <= 0) continue;
        const m = this._bary(a, b, c, [w0, w1, w2]); work[i] = [a, b, m]; work.push([b, c, m], [c, a, m]); at[q] = m; break;
      }
    });
    // 2. Kanten des Umrisses
    for (let q = 0; q < poly.length; q++) {
      const P = poly[q], Q = poly[(q + 1) % poly.length], dx = Q[0] - P[0], dy = Q[1] - P[1], l = Math.hypot(dx, dy); if (l < EPS) continue;
      const side = (i) => { const d = ((U(i) - P[0]) * dy - (W(i) - P[1]) * dx) / l; return Math.abs(d) < EPS ? 0 : d; }, along = (i) => ((U(i) - P[0]) * dx + (W(i) - P[1]) * dy) / l;
      for (let i = 0; i < work.length; i++) {
        const T = work[i], d = T.map(side); if ((d[0] >= 0 && d[1] >= 0 && d[2] >= 0) || (d[0] <= 0 && d[1] <= 0 && d[2] <= 0)) continue;
        // Schnittpunkte der Geraden mit dem Dreieck; die Strecke muss das Dreieck wirklich durchqueren
        const cutAt = (k) => { const m = (k + 1) % 3, t = d[k] / (d[k] - d[m]); return { t, s: along(T[k]) + (along(T[m]) - along(T[k])) * t, k }; }, z = d.indexOf(0);
        if (z >= 0) {   // durch eine Ecke und die Kante gegenüber
          const k = (z + 1) % 3, c = cutAt(k), s0 = along(T[z]), m0 = (s0 + c.s) / 2; if (m0 < EPS || m0 > l - EPS) continue; const m = edgePoint(T[k], T[(k + 1) % 3], c.t), a = T[z];
          const b = T[k], e = T[(k + 1) % 3]; work[i] = [a, b, m]; work.push([a, m, e]);
        } else {
          const ks = [0, 1, 2].filter(k => d[k] * d[(k + 1) % 3] < 0), A = cutAt(ks[0]), C = cutAt(ks[1]), m0 = (A.s + C.s) / 2; if (m0 < EPS || m0 > l - EPS) continue;
          // die Ecke, die allein auf einer Seite liegt
          const o = d[0] * d[1] > 0 ? 2 : d[1] * d[2] > 0 ? 0 : 1, a = T[o], b = T[(o + 1) % 3], c = T[(o + 2) % 3], tab = d[o] / (d[o] - d[(o + 1) % 3]), tac = d[o] / (d[o] - d[(o + 2) % 3]);
          const m = edgePoint(a, b, tab), n = edgePoint(a, c, tac); work[i] = [a, m, n]; work.push([m, b, n], [b, c, n]);
        }
      }
    }
    // 3. innen oder außen
    const inside = (u, v) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > v) !== (b[1] > v) && u < (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    const gone = [], keep = [], E = new Map();
    for (const T of work) (inside((U(T[0]) + U(T[1]) + U(T[2])) / 3, (W(T[0]) + W(T[1]) + W(T[2])) / 3) ? gone : keep).push(T);
    if (!gone.length) return null;
    // gemeinsame Ecken über die Lage finden (doppelte Ringe der Karosserie haben eigene Punkte)
    const key = (i) => Math.round(pos[i * 3] * 2e4) + ',' + Math.round(pos[i * 3 + 1] * 2e4) + ',' + Math.round(pos[i * 3 + 2] * 2e4);
    for (const T of gone) for (let k = 0; k < 3; k++) { const a = key(T[k]), b = key(T[(k + 1) % 3]); if (a === b) continue; if (E.has(b + '|' + a)) E.delete(b + '|' + a); else E.set(a + '|' + b, [T[k], T[(k + 1) % 3]]); }
    const p3 = (T) => [].concat(...T.map(i => pos.slice(i * 3, i * 3 + 3))), n3 = (T) => [].concat(...T.map(i => this.nor.slice(i * 3, i * 3 + 3))), whole = new Set();
    for (const T of keep) { rest.push(...T); if (T.id !== undefined) { whole.add(T.id); ids.push(T.id); } else ids.push(P.add(p3(T), n3(T))); }
    for (const T of from) if (!whole.has(T.id)) P.kill(T.id);
    this.body = rest; this.id = ids;
    return { gone, rim: [...E.values()] };
  }

  // geänderte Geometrie zurückschreiben (dieselbe Instanz, Gruppe 0 Karosserie, Gruppe 1 Glas)
  finish(THREE) {
    const g = this.geo, F = (a) => new THREE.Float32BufferAttribute(a, 3);
    g.setAttribute('position', F(this.pos)); g.setAttribute('normal', F(this.nor)); g.setAttribute('color', F(this.col));
    g.setIndex(this.body.concat(this.glass)); g.clearGroups(); g.addGroup(0, this.body.length, 0); g.addGroup(this.body.length, this.glass.length, 1); return g;
  }
}
