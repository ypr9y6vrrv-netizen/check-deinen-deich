// Backen, Schritt 2: Netze vereinfachen (feste Toleranz in Metern, Normalen zählen mit), für den Grafikspeicher ordnen
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier as S, MeshoptEncoder as E } from 'meshoptimizer';
await Promise.all([S.ready, E.ready]);
const D = process.argv[2], Q = +(process.argv[3] || 1), L = JSON.parse(readFileSync(D + '/liste.json'));
// Toleranz (m) und Gewicht der Normalen (m je Einheit) je Gruppe
// Gewicht w: eine Neigungsänderung von 1/w über die Strecke d zählt wie d Lageabweichung
const X_ = [8e-4, 0.03], Y_ = [4e-4, 0.06], C_ = [3e-4, 0.12];
const ST = { dark: X_, liner: X_, iDunkel: X_, iSitz: X_, iTeppich: X_, iHell: X_, inner: X_, muff: X_, matt: Y_, seal: Y_, trim: Y_, black: Y_, lampK: [5e-4, 0.03], lampKi: [5e-4, 0.03], lampKd: [5e-4, 0.03], lampW2: [5e-4, 0.03], lampB: [5e-4, 0.03], lampS: [5e-4, 0.03], trich: Y_, lampD: [5e-4, 0.03], chrome: C_, gloss: C_, white: [2e-4, 0], tire: [7e-4, 0.05], rim: [3.5e-4, 0.08], iSilber: Y_, reflex: C_, mglas: C_, disc: [6e-4, 0.05] };
const T = { lack: [2.2e-4, 0.3], glas: [3e-4, 0.3], rotglas: [1.2e-4, 0.8], klar: [1.5e-4, 0.6], stoff: [3.5e-4, 0.05], led: [3e-4, 0.03], rueck: [3e-4, 0.03], brems: [2e-4, 0.06] };
let a = 0, b = 0, fest = 0; const sum = {}, KLEIN = new Set(['led', 'lampG', 'lampK2', 'comb', 'tail', 'tail2', 'tail3', 'lampD', 'silver', 'rim', 'tire', 'disc']);
for (const q of L.B) {
  const f = (e) => { const x = readFileSync(`${D}/${q.n}.${e}`); return x.buffer.slice(x.byteOffset, x.byteOffset + x.length); };
  const V = new Float32Array(f('vtx')), I = new Uint32Array(f('idx')), M = new Uint8Array(f('mat')), n = V.length / 8, P = new Float32Array(n * 3), N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { P[i * 3 + k] = V[i * 8 + k]; N[i * 3 + k] = V[i * 8 + 3 + k]; }
  let J = I;
  if (I.length > 60 && q.g !== 'disp') {
    // getrennt nach Stoff (Farbe), damit keine Farbgrenze verwischt
    const teile = new Map(); for (let i = 0; i < I.length; i += 3) { const m = M[I[i]]; if (!teile.has(m)) teile.set(m, []); teile.get(m).push(I[i], I[i + 1], I[i + 2]); }
    const aus = [];
    for (const [m, x0] of teile) { let x = x0;
      // kleine Einzelteile (Sensorringe, Schrauben, Zeichen) bleiben, wie sie sind
      { const v = new Map(), f = (i) => { let r = i; while (v.get(r) !== r) r = v.get(r); while (v.get(i) !== r) { const q = v.get(i); v.set(i, r); i = q; } return r; }; for (const i of x) if (!v.has(i)) v.set(i, i);
        for (let i = 0; i < x.length; i += 3) { const p = f(x[i]); v.set(f(x[i + 1]), p); v.set(f(x[i + 2]), p); }
        const K = new Map(); for (let i = 0; i < x.length; i += 3) { const r = f(x[i]); let k = K.get(r); if (!k) K.set(r, k = { i: [], lo: [9, 9, 9], hi: [-9, -9, -9] }); k.i.push(x[i], x[i + 1], x[i + 2]); for (let j = 0; j < 3; j++) for (let c = 0; c < 3; c++) { const w = P[x[i + j] * 3 + c]; if (w < k.lo[c]) k.lo[c] = w; if (w > k.hi[c]) k.hi[c] = w; } }
        const rest = []; for (const k of K.values()) { const g = Math.hypot(k.hi[0] - k.lo[0], k.hi[1] - k.lo[1], k.hi[2] - k.lo[2]); if (g < .034 && k.i.length / 3 >= 16 && k.i.length / 3 <= 400 && !KLEIN.has(L.stoffe[m])) { for (const i of k.i) aus.push(i); fest += k.i.length / 3; } else for (const i of k.i) rest.push(i); } x = rest; if (!x.length) continue; }
      const A = new Uint32Array(x), name = L.stoffe[m], [z, w] = T[q.g] && q.g !== 'stoff' ? T[q.g] : ST[name] || T.stoff; const [r] = S.simplifyWithAttributes(A, P, 3, N, 3, [w, w, w], null, 0, z * Q, ['ErrorAbsolute']); for (const v of r) aus.push(v); sum[name] = (sum[name] || 0) + r.length / 3 * (q.s === 'B' ? 2 : 1); }
    J = new Uint32Array(aus);
  }
  const k = q.s === 'B' ? 2 : 1; a += I.length / 3 * k; b += J.length / 3 * k; J = new Uint32Array(J); const [map, u] = E.reorderMesh(J, true, true);
  const X = new Float32Array(u * 8), Y = new Uint8Array(u); for (let i = 0; i < n; i++) if (map[i] !== 0xffffffff) { X.set(V.subarray(i * 8, i * 8 + 8), map[i] * 8); Y[map[i]] = M[i]; }
  writeFileSync(`${D}/${q.n}.v2`, X); writeFileSync(`${D}/${q.n}.i2`, J); writeFileSync(`${D}/${q.n}.m2`, Y); console.log(q.n.padEnd(20), I.length / 3, '->', J.length / 3, 'Dreiecke,', n, '->', u, 'Punkte');
}
console.log('Summe', a, '->', b, 'davon kleine Einzelteile', fest); console.log(Object.entries(sum).sort((x, y) => y[1] - x[1]).map(([k, v]) => k + ' ' + v).join(', '));
