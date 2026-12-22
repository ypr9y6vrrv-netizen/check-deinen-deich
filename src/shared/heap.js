// Kleine Vorrangschlange: pop() liefert den Eintrag mit dem kleinsten ersten Wert ([Wert, …]).
// Wege suchen immer mit ihr statt mit einem Stapel: sonst laufen sie in verzweigten Netzen dieselben Kanten beliebig oft ab.
export class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(v) { const a = this.a; let i = a.length; a.push(v); while (i > 0) { const p = (i - 1) >> 1; if (a[p][0] <= v[0]) break; a[i] = a[p]; i = p; } a[i] = v; }
  pop() {
    const a = this.a, top = a[0], v = a.pop(), n = a.length; if (!n) return top; let i = 0;
    for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && a[c + 1][0] < a[c][0]) c++; if (a[c][0] >= v[0]) break; a[i] = a[c]; i = c; }
    a[i] = v; return top;
  }
}
