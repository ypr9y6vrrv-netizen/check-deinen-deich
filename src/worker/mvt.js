// Minimaler Mapbox-Vector-Tile-Decoder (Protobuf), ohne externe Abhängigkeiten

const utf8 = new TextDecoder('utf-8');

class Reader {
  constructor(buf) { this.b = buf; this.p = 0; this.dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength); }
  varint() {
    const b = this.b; let p = this.p;
    let byte = b[p++]; let val = byte & 0x7f;
    if (byte < 0x80) { this.p = p; return val; }
    byte = b[p++]; val |= (byte & 0x7f) << 7; if (byte < 0x80) { this.p = p; return val; }
    byte = b[p++]; val |= (byte & 0x7f) << 14; if (byte < 0x80) { this.p = p; return val; }
    byte = b[p++]; val |= (byte & 0x7f) << 21; if (byte < 0x80) { this.p = p; return val; }
    let mul = 268435456;
    do { byte = b[p++]; val += (byte & 0x7f) * mul; mul *= 128; } while (byte >= 0x80);
    this.p = p; return val;
  }
  skip(wire) {
    if (wire === 0) { while (this.b[this.p++] >= 0x80); }
    else if (wire === 1) this.p += 8;
    else if (wire === 2) { const l = this.varint(); this.p += l; }
    else if (wire === 5) this.p += 4;
    else throw new Error('Unbekannter Wire-Typ ' + wire);
  }
  string() { const l = this.varint(); const s = utf8.decode(this.b.subarray(this.p, this.p + l)); this.p += l; return s; }
}

function readValue(r, end) {
  let v = null;
  while (r.p < end) {
    const tag = r.varint(), f = tag >> 3, w = tag & 7;
    if (f === 1) v = r.string();
    else if (f === 2) { v = r.dv.getFloat32(r.p, true); r.p += 4; }
    else if (f === 3) { v = r.dv.getFloat64(r.p, true); r.p += 8; }
    else if (f === 4) { v = r.varint(); if (v >= 9223372036854775807) v -= 18446744073709551616; }
    else if (f === 5) v = r.varint();
    else if (f === 6) { const n = r.varint(); v = (n % 2 === 0) ? n / 2 : -(n + 1) / 2; }
    else if (f === 7) v = r.varint() !== 0;
    else r.skip(w);
  }
  return v;
}

function readLayer(r, end) {
  const layer = { name: '', extent: 4096, keys: [], values: [], featRanges: [] };
  while (r.p < end) {
    const tag = r.varint(), f = tag >> 3, w = tag & 7;
    if (f === 1) layer.name = r.string();
    else if (f === 2) { const l = r.varint(); layer.featRanges.push(r.p, r.p + l); r.p += l; }
    else if (f === 3) layer.keys.push(r.string());
    else if (f === 4) { const l = r.varint(); const e = r.p + l; layer.values.push(readValue(r, e)); r.p = e; }
    else if (f === 5) layer.extent = r.varint();
    else r.skip(w);
  }
  return layer;
}

function decodeGeometry(r, end, type) {
  // Liefert Array von Parts (flache Koordinatenarrays)
  const parts = [];
  let x = 0, y = 0, cmd = 0, count = 0, cur = null;
  while (r.p < end) {
    if (count === 0) { const c = r.varint(); cmd = c & 7; count = c >> 3; }
    count--;
    if (cmd === 1 || cmd === 2) {
      const dx = r.varint(), dy = r.varint();
      x += (dx >>> 1) ^ -(dx & 1);
      y += (dy >>> 1) ^ -(dy & 1);
      if (cmd === 1) { cur = [x, y]; parts.push(cur); }
      else cur.push(x, y);
    } else if (cmd === 7) {
      if (cur && type === 3) cur.closed = true;
    } else break;
  }
  return parts;
}

export function ringArea(r) {
  let a = 0;
  for (let i = 0, n = r.length; i < n; i += 2) {
    const j = (i + 2) % n;
    a += r[i] * r[j + 1] - r[j] * r[i + 1];
  }
  return a / 2;
}

// Polygone: Ringe nach Umlaufsinn gruppieren (positiv = Außenring im Kachel-Koordinatensystem)
export function classifyRings(parts) {
  const polys = [];
  let cur = null;
  for (const ring of parts) {
    if (ring.length < 6) continue;
    const a = ringArea(ring);
    if (a === 0) continue;
    if (a > 0 || !cur) { cur = { outer: ring, holes: [], area: Math.abs(a) }; polys.push(cur); }
    else { cur.holes.push(ring); cur.area -= Math.abs(a); }
  }
  return polys;
}

// Dekodiert die gewünschten Layer einer Kachel.
// filters: optional { Layername: (props) => boolean } – Objekte, die der Filter ablehnt, werden samt Geometrie übersprungen
// (die poi-Ebene hat in Städten mehrere Tausend Einträge, gebraucht werden nur Haltestellen)
export function decodeTile(arrayBuffer, wanted, filters) {
  const buf = new Uint8Array(arrayBuffer);
  const r = new Reader(buf);
  const out = {};
  while (r.p < buf.length) {
    const tag = r.varint(), f = tag >> 3, w = tag & 7;
    if (f === 3 && w === 2) {
      const l = r.varint(); const end = r.p + l;
      const layer = readLayer(r, end);
      r.p = end;
      if (wanted && !wanted.has(layer.name)) continue;
      const feats = [];
      const fr = layer.featRanges;
      const flt = filters && filters[layer.name];
      for (let i = 0; i < fr.length; i += 2) {
        const fe = fr[i + 1];
        r.p = fr[i];
        const feat = { id: 0, type: 0, props: {}, geom: null };
        let gStart = -1, gEnd = -1;
        while (r.p < fe) {
          const t2 = r.varint(), f2 = t2 >> 3, w2 = t2 & 7;
          if (f2 === 1) feat.id = r.varint();
          else if (f2 === 2) {
            const l2 = r.varint(); const e2 = r.p + l2;
            while (r.p < e2) {
              const k = r.varint(), v = r.varint();
              feat.props[layer.keys[k]] = layer.values[v];
            }
          } else if (f2 === 3) feat.type = r.varint();
          else if (f2 === 4) { const l2 = r.varint(); gStart = r.p; gEnd = r.p + l2; r.p = gEnd; }
          else r.skip(w2);
        }
        if (flt && !flt(feat.props)) continue;
        if (gStart >= 0) {
          r.p = gStart;
          feat.geom = decodeGeometry(r, gEnd, feat.type);
        }
        feats.push(feat);
      }
      r.p = end;
      out[layer.name] = { extent: layer.extent, features: feats };
    } else r.skip(w);
  }
  return out;
}
