// Radarschirm der Sturmjagd: Der Strahl läuft mit der echten Drehzahl um und füllt das Bild Keule für Keule
// (Azimutbreite = Keulenbreite). X-Band wird in starkem Regen gedämpft. Ansichten: Echo (dBZ), Geschwindigkeit, ρhv.
export const RADARS = {
  dow7: { name: 'DOW7 · X-Band', beam: 0.9, rate: 50, range: 12000, gate: 60, deploy: 22, atten: 1, delay: 0 },
  raxpol: { name: 'RaXPol · X-Band', beam: 1.0, rate: 180, range: 12000, gate: 75, deploy: 12, atten: 1, delay: 0 },
  nexrad: { name: 'WSR-88D (Datenfunk)', beam: 1.0, rate: 0, range: 24000, gate: 250, deploy: 0, atten: 0, delay: 90 },
};
const DBZ = [[5, '#2b6f9e'], [15, '#1e9e4a'], [25, '#127a2c'], [35, '#e8e230'], [45, '#e8901a'], [50, '#e0281c'], [58, '#a3120c'], [65, '#d232c8'], [999, '#f4f0f4']];
const vel = (v) => { const a = Math.min(1, Math.abs(v) / 60), l = 25 + a * 40; return v < -1 ? `hsl(${130 - a * 20},90%,${l}%)` : v > 1 ? `hsl(${a * 8},90%,${l}%)` : '#777'; };
const cc = (c) => c > 0.97 ? '#7a1020' : c > 0.93 ? '#c4302a' : c > 0.88 ? '#e8a21a' : c > 0.8 ? '#d8e23a' : c > 0.7 ? '#35b36a' : '#2a48c8';
export const MODES = [['ref', 'Echo dBZ'], ['vel', 'Geschwindigkeit'], ['cc', 'Korrelation ρhv']];

export class RadarScreen {
  constructor(size = 300) {
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = size; this.q = this.canvas.getContext('2d'); this.size = size;
    this.mode = 'ref'; this.az = 0; this.acc = 0; this.peak = 0; this.wait = 0; this.pos = null; this.type = 'nexrad'; this.sweeps = 0; this.zoom = 1; this._e = {}; this._w = {};
  }
  set(type) { if (type !== this.type) { this.type = type; this.clear(); } }
  clear() { this.q.clearRect(0, 0, this.size, this.size); this.az = 0; this.acc = 0; this.peak = 0; this.wait = 0; this.pos = null; }
  setMode(m) { this.mode = m; this.clear(); }
  get range() { return RADARS[this.type].range / this.zoom; }
  cycleZoom() { this.zoom = this.zoom === 1 ? 2 : this.zoom === 2 ? 4 : 1; this.clear(); }
  // Eine Keule rechnen und zeichnen (az in Grad ab Nord im Uhrzeigersinn)
  _ray(S, x, z, az) {
    const R = RADARS[this.type], q = this.q, c = this.size / 2, a = az * Math.PI / 180, ux = Math.sin(a), uz = -Math.cos(a), N = 100, step = this.range / N, da = R.beam * Math.PI / 180;
    let path = 0;
    for (let i = 1; i <= N; i++) {
      const d = i * step, px = x + ux * d, pz = z + uz * d, e = S.echo(px, pz, this._e);
      let dbz = e.dbz - (R.atten ? path : 0);
      if (e.dbz > 40) path += R.atten * (e.dbz - 40) * step * 0.000028;   // Dämpfung im X-Band
      let color = null;
      if (dbz >= 10) {
        if (this.mode === 'ref') color = DBZ.find(k => dbz < k[0])[1];
        else if (this.mode === 'cc') color = cc(e.cc);
        else { const w = S.wind(px, pz, 30, this._w), vr = w.x * ux + w.z * uz; color = vel(vr); if (w.speed > this.peak && d < this.range) this.peak = w.speed; }
        if (this.mode !== 'vel' && i % 2 === 0) { const w = S.wind(px, pz, 30, this._w); if (w.speed > this.peak) this.peak = w.speed; }
      }
      const r0 = (i - 1) / N * c, r1 = i / N * c + 0.7, a0 = a - Math.PI / 2 - da / 2, a1 = a - Math.PI / 2 + da * 0.62;
      q.beginPath(); q.arc(c, c, r1, a0, a1); q.arc(c, c, r0, a1, a0, true); q.closePath(); q.fillStyle = color || '#05090c'; q.fill();
    }
  }
  // active: Radar steht und misst. Liefert true, wenn ein Umlauf fertig wurde
  update(dt, S, x, z, active) {
    const R = RADARS[this.type];
    if (!active || !S) return false;
    if (!R.rate) {   // NEXRAD: ein fertiges Bild alle 90 s
      if ((this.wait -= dt) > 0 && this.pos) return false; this.wait = R.delay; this.pos = { x, z }; this.peak = 0; for (let a = 0; a < 360; a += 1.5) this._ray(S, x, z, a); this.sweeps++; return true;
    }
    this.acc += dt * R.rate; let n = 0, done = false;
    while (this.acc >= R.beam && n++ < 14) { this.acc -= R.beam; this._ray(S, x, z, this.az); this.az += R.beam; if (this.az >= 360) { this.az -= 360; done = true; this.sweeps++; } }
    if (this.acc > R.beam * 14) this.acc = 0;
    this.pos = { x, z }; return done;
  }
  // Ringe, Sweep-Linie und eigener Standort über das Bild (auf ein zweites Canvas)
  draw(out, heading, x, z) {
    const R = RADARS[this.type], q = out.getContext('2d'), w = out.width, c = w / 2; q.fillStyle = '#05090c'; q.fillRect(0, 0, w, w); q.save(); q.beginPath(); q.arc(c, c, c - 1, 0, 6.29); q.clip(); q.drawImage(this.canvas, 0, 0, w, w);
    q.strokeStyle = 'rgba(200,220,230,0.35)'; q.lineWidth = 1; q.fillStyle = 'rgba(220,235,245,0.8)'; q.font = `${Math.round(w / 26)}px sans-serif`;
    for (let k = 1; k <= 4; k++) { q.beginPath(); q.arc(c, c, c * k / 4, 0, 6.29); q.stroke(); q.fillText(`${(this.range * k / 4000).toLocaleString('de-DE', { maximumFractionDigits: 2 })} km`, c + 3, c - c * k / 4 + w / 24); }
    if (R.rate) { const a = this.az * Math.PI / 180 - Math.PI / 2; q.strokeStyle = 'rgba(120,255,160,0.8)'; q.beginPath(); q.moveTo(c, c); q.lineTo(c + Math.cos(a) * c, c + Math.sin(a) * c); q.stroke(); }
    const P = this.pos || { x, z }, mx = c + (x - P.x) / this.range * c, mz = c + (z - P.z) / this.range * c; q.translate(mx, mz); q.rotate(-heading + Math.PI / 2); q.fillStyle = '#fff'; q.beginPath(); q.moveTo(0, -7); q.lineTo(5, 6); q.lineTo(-5, 6); q.closePath(); q.fill(); q.restore();
  }
}
