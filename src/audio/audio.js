// Synthetischer Motorsound (WebAudio): Zündfrequenz aus Drehzahl und Zylinderzahl,
// Klangcharakter je Motorbauart, Turbo-Pfeifen, Blow-Off-Ventil, Schaltknall, Reifen, Wind, Tunnelhall
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
// Signaltöne: [Frequenz, Versatz (s), Dauer (s), Lautstärke, Wellenform]
const SIGNALS = {
  tick: [[880, 0, 0.06, 0.1, 'square']],
  go: [[523, 0, 0.16, 0.22], [784, 0.15, 0.16, 0.22], [1047, 0.3, 0.5, 0.26]],
  found: [[1047, 0, 0.13, 0.24], [1319, 0.1, 0.13, 0.24], [1568, 0.2, 0.4, 0.24]],
  radar: [[1400, 0, 0.5, 0.22], [1400, 0.6, 0.5, 0.14], [1400, 1.2, 0.5, 0.08]],
  zone: [[196, 0, 0.8, 0.2, 'sawtooth'], [175, 0.7, 1.1, 0.2, 'sawtooth']],
  // realistischer Modus: Verdienst, Kasse, Hinweis, Blitz, Verfolgung, angehalten
  geld: [[1319, 0, 0.07, 0.13], [1976, 0.07, 0.22, 0.13]],
  kasse: [[988, 0, 0.08, 0.14], [1319, 0.08, 0.08, 0.14], [1760, 0.17, 0.3, 0.15]],
  mahn: [[660, 0, 0.12, 0.14, 'triangle'], [495, 0.14, 0.24, 0.14, 'triangle']],
  blitz: [[3200, 0, 0.05, 0.1, 'square'], [180, 0.02, 0.12, 0.2, 'triangle']],
  alarm: [[740, 0, 0.16, 0.18, 'sawtooth'], [988, 0.18, 0.16, 0.18, 'sawtooth'], [740, 0.36, 0.16, 0.18, 'sawtooth'], [988, 0.54, 0.3, 0.18, 'sawtooth']],
  auftrag: [[587, 0, 0.14, 0.16, 'triangle'], [784, 0.14, 0.14, 0.16, 'triangle'], [1175, 0.28, 0.4, 0.17, 'triangle']],
  kelle: [[523, 0, 0.2, 0.2, 'triangle'], [392, 0.22, 0.5, 0.2, 'triangle']],
};

// Obertonspektren je Motorbauart (relative Amplituden der Harmonischen der Zündfrequenz)
const TIMBRE = {
  w16:      { h: [1, 0.55, 0.42, 0.3, 0.22, 0.18, 0.12, 0.1, 0.07, 0.05], sub: 0.18, half: 0.1, rasp: 0.35, cut: 1.0, q: 1.2 },
  v16:      { h: [1, 0.7, 0.55, 0.42, 0.3, 0.24, 0.18, 0.14, 0.1, 0.08, 0.06], sub: 0.06, half: 0.04, rasp: 0.25, cut: 1.5, q: 2.2 },
  v8flat:   { h: [1, 0.8, 0.3, 0.45, 0.2, 0.25, 0.1, 0.12, 0.05], sub: 0.12, half: 0.08, rasp: 0.55, cut: 1.25, q: 1.6 },
  v8cross:  { h: [1, 0.5, 0.35, 0.25, 0.18, 0.12, 0.08], sub: 0.45, half: 0.55, rasp: 0.45, cut: 0.9, q: 1.0 },
  v12:      { h: [1, 0.75, 0.6, 0.48, 0.36, 0.28, 0.2, 0.15, 0.1, 0.08, 0.05], sub: 0.05, half: 0.04, rasp: 0.3, cut: 1.6, q: 2.5 },
  v12turbo: { h: [1, 0.6, 0.38, 0.26, 0.16, 0.1, 0.06], sub: 0.1, half: 0.06, rasp: 0.3, cut: 0.95, q: 1.3 },
  v6f1:     { h: [1, 0.85, 0.65, 0.5, 0.38, 0.3, 0.22, 0.16, 0.12, 0.08], sub: 0.04, half: 0.05, rasp: 0.4, cut: 1.8, q: 3.0 },
  diesel6:  { h: [1, 0.7, 0.55, 0.5, 0.42, 0.35, 0.3, 0.25, 0.2, 0.18, 0.15, 0.12], sub: 0.3, half: 0.15, rasp: 0.9, cut: 0.6, q: 0.8 },
  diesel8:  { h: [1, 0.55, 0.62, 0.4, 0.44, 0.3, 0.3, 0.2, 0.18, 0.14, 0.12], sub: 0.5, half: 0.6, rasp: 0.95, cut: 0.62, q: 0.9 },
  diesel6us:{ h: [1, 0.8, 0.6, 0.52, 0.45, 0.38, 0.3, 0.25, 0.2, 0.16, 0.12], sub: 0.4, half: 0.2, rasp: 1.0, cut: 0.65, q: 0.9 },
};

function makeNoise(ctx, seconds = 2) {
  const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = last * 0.6 + w * 0.4; d[i] = last * 1.6; }
  return b;
}

function makeImpulse(ctx, seconds, decay) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) * (i < 200 ? i / 200 : 1);
  }
  return b;
}

function shaperCurve(k) {
  const n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); }
  return c;
}

export class CarAudio {
  constructor() {
    this.ctx = null;
    this.volume = 0.7;
    this.muted = false;
    this.spec = null;
    this.t = 0;
    this.limPhase = 0;
  }

  // Muss nach einer Benutzeraktion aufgerufen werden
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.noiseBuf = makeNoise(ctx);
    this.master = ctx.createGain(); this.master.gain.value = this.volume;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    this.master.connect(comp); comp.connect(ctx.destination);
    // Hall (Tunnel)
    this.dry = ctx.createGain(); this.dry.connect(this.master);
    this.reverb = ctx.createConvolver(); this.reverb.buffer = makeImpulse(ctx, 2.2, 2.6);
    this.wet = ctx.createGain(); this.wet.gain.value = 0.03;
    this.reverb.connect(this.wet); this.wet.connect(this.master);
    this.bus = ctx.createGain(); this.bus.connect(this.dry); this.bus.connect(this.reverb);
    this._buildFixed();
    if (this.spec) this.setCar(this.spec);
  }

  _noiseSrc() {
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    s.loopStart = Math.random(); s.start(0, Math.random() * 1.5); return s;
  }

  _buildFixed() {
    const ctx = this.ctx;
    // Wind
    this.windSrc = this._noiseSrc();
    this.windF = ctx.createBiquadFilter(); this.windF.type = 'lowpass'; this.windF.frequency.value = 400;
    this.windG = ctx.createGain(); this.windG.gain.value = 0;
    this.windSrc.connect(this.windF); this.windF.connect(this.windG); this.windG.connect(this.bus);
    // Reifenquietschen
    this.sqOsc = ctx.createOscillator(); this.sqOsc.type = 'sawtooth'; this.sqOsc.frequency.value = 820;
    this.sqLfo = ctx.createOscillator(); this.sqLfo.frequency.value = 13;
    const lfoG = ctx.createGain(); lfoG.gain.value = 40; this.sqLfo.connect(lfoG); lfoG.connect(this.sqOsc.frequency);
    this.sqF = ctx.createBiquadFilter(); this.sqF.type = 'bandpass'; this.sqF.frequency.value = 1100; this.sqF.Q.value = 4;
    this.sqG = ctx.createGain(); this.sqG.gain.value = 0;
    this.sqOsc.connect(this.sqF); this.sqF.connect(this.sqG); this.sqG.connect(this.bus);
    this.sqOsc.start(); this.sqLfo.start();
    // Abrollgeräusch / Schotter
    this.rollSrc = this._noiseSrc();
    this.rollF = ctx.createBiquadFilter(); this.rollF.type = 'bandpass'; this.rollF.frequency.value = 250; this.rollF.Q.value = 0.7;
    this.rollG = ctx.createGain(); this.rollG.gain.value = 0;
    this.rollSrc.connect(this.rollF); this.rollF.connect(this.rollG); this.rollG.connect(this.bus);
    // Turbo-Pfeifen
    this.tbOsc = ctx.createOscillator(); this.tbOsc.type = 'sine'; this.tbOsc.frequency.value = 3000;
    this.tbOsc2 = ctx.createOscillator(); this.tbOsc2.type = 'sine'; this.tbOsc2.frequency.value = 4500;
    this.tbG = ctx.createGain(); this.tbG.gain.value = 0;
    this.tbOsc.connect(this.tbG); const g2 = ctx.createGain(); g2.gain.value = 0.4; this.tbOsc2.connect(g2); g2.connect(this.tbG);
    this.tbNoise = this._noiseSrc();
    this.tbNF = ctx.createBiquadFilter(); this.tbNF.type = 'bandpass'; this.tbNF.frequency.value = 5000; this.tbNF.Q.value = 6;
    this.tbNG = ctx.createGain(); this.tbNG.gain.value = 0;
    this.tbNoise.connect(this.tbNF); this.tbNF.connect(this.tbNG); this.tbNG.connect(this.bus);
    this.tbG.connect(this.bus);
    this.tbOsc.start(); this.tbOsc2.start();
    // Regen (Rauschen, gedämpft im Tunnel) und nasse Fahrbahn (Zischen der Reifen)
    this.rainSrc = this._noiseSrc();
    this.rainHP = ctx.createBiquadFilter(); this.rainHP.type = 'highpass'; this.rainHP.frequency.value = 450;
    this.rainLP = ctx.createBiquadFilter(); this.rainLP.type = 'lowpass'; this.rainLP.frequency.value = 7000;
    this.rainG = ctx.createGain(); this.rainG.gain.value = 0;
    this.rainSrc.connect(this.rainHP); this.rainHP.connect(this.rainLP); this.rainLP.connect(this.rainG); this.rainG.connect(this.dry);
    this.wetSrc = this._noiseSrc();
    this.wetF = ctx.createBiquadFilter(); this.wetF.type = 'bandpass'; this.wetF.frequency.value = 1700; this.wetF.Q.value = 0.6;
    this.wetG = ctx.createGain(); this.wetG.gain.value = 0;
    this.wetSrc.connect(this.wetF); this.wetF.connect(this.wetG); this.wetG.connect(this.bus);
    // Hupe
    this.hornG = ctx.createGain(); this.hornG.gain.value = 0;
    this.hornF = ctx.createBiquadFilter(); this.hornF.type = 'lowpass'; this.hornF.frequency.value = 2500;
    this.hornO = [ctx.createOscillator(), ctx.createOscillator()];
    for (const o of this.hornO) { o.type = 'square'; o.connect(this.hornF); o.start(); }
    this.hornF.connect(this.hornG); this.hornG.connect(this.bus);
    // Martinshorn (zwei Töne im Wechsel) und Zapfsäule
    this.sirG = ctx.createGain(); this.sirG.gain.value = 0; this.sirF = ctx.createBiquadFilter(); this.sirF.type = 'lowpass'; this.sirF.frequency.value = 2300; this.sirF.connect(this.sirG); this.sirG.connect(this.bus);
    this.sirO = [1, 1.006].map(k => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 435 * k; o.connect(this.sirF); o.start(); return o; });
    this.pumpG = ctx.createGain(); this.pumpG.gain.value = 0; const pf = ctx.createBiquadFilter(); pf.type = 'bandpass'; pf.frequency.value = 310; pf.Q.value = 2.5; this._noiseSrc().connect(pf); pf.connect(this.pumpG);
    const po = ctx.createOscillator(); po.type = 'triangle'; po.frequency.value = 98; const pg = ctx.createGain(); pg.gain.value = 0.22; po.connect(pg); pg.connect(this.pumpG); po.start(); this.pumpG.connect(this.bus);
  }

  setCar(spec) {
    this.spec = spec;
    if (!this.ctx) return;
    const ctx = this.ctx;
    if (this.eng) { for (const n of this.eng.nodes) { try { n.stop && n.stop(); } catch (e) { void e; } try { n.disconnect(); } catch (e) { void e; } } }
    const e = spec.engine;
    const kind = e.sound.kind;
    const nodes = [];
    const out = ctx.createGain(); out.gain.value = 0; out.connect(this.bus); nodes.push(out);
    const eng = { kind, nodes, out };
    if (kind === 'ev') {
      // Inverter-/Motorpfeifen
      eng.o1 = ctx.createOscillator(); eng.o1.type = 'sine';
      eng.o2 = ctx.createOscillator(); eng.o2.type = 'triangle';
      eng.o3 = ctx.createOscillator(); eng.o3.type = 'sine';
      eng.g1 = ctx.createGain(); eng.g2 = ctx.createGain(); eng.g3 = ctx.createGain();
      eng.g1.gain.value = 0.3; eng.g2.gain.value = 0.12; eng.g3.gain.value = 0.06;
      eng.o1.connect(eng.g1); eng.o2.connect(eng.g2); eng.o3.connect(eng.g3);
      for (const g of [eng.g1, eng.g2, eng.g3]) g.connect(out);
      for (const o of [eng.o1, eng.o2, eng.o3]) { o.start(); nodes.push(o); }
      nodes.push(eng.g1, eng.g2, eng.g3);
    } else {
      const T = TIMBRE[kind] || TIMBRE.v8flat;
      const real = new Float32Array(T.h.length + 1), imag = new Float32Array(T.h.length + 1);
      T.h.forEach((a, i) => { imag[i + 1] = a; });
      const wave = ctx.createPeriodicWave(real, imag);
      eng.T = T;
      eng.main = ctx.createOscillator(); eng.main.setPeriodicWave(wave);
      eng.sub = ctx.createOscillator(); eng.sub.type = 'sawtooth';       // Kurbelwellenordnung (Unrundheit)
      eng.half = ctx.createOscillator(); eng.half.type = 'triangle';     // halbe Zündordnung (Blubbern)
      eng.subG = ctx.createGain(); eng.subG.gain.value = T.sub;
      eng.halfG = ctx.createGain(); eng.halfG.gain.value = T.half;
      eng.mainG = ctx.createGain(); eng.mainG.gain.value = 0.6;
      eng.shaper = ctx.createWaveShaper(); eng.shaper.curve = shaperCurve(4); eng.shaper.oversample = '2x';
      eng.pre = ctx.createGain(); eng.pre.gain.value = 0.5;
      eng.lp = ctx.createBiquadFilter(); eng.lp.type = 'lowpass'; eng.lp.Q.value = T.q;
      eng.peak = ctx.createBiquadFilter(); eng.peak.type = 'peaking'; eng.peak.gain.value = 5; eng.peak.Q.value = 1.2;
      eng.main.connect(eng.mainG); eng.sub.connect(eng.subG); eng.half.connect(eng.halfG);
      for (const g of [eng.mainG, eng.subG, eng.halfG]) g.connect(eng.pre);
      eng.pre.connect(eng.shaper); eng.shaper.connect(eng.lp); eng.lp.connect(eng.peak); eng.peak.connect(out);
      // Auspuff-/Ansaugrauschen
      eng.noise = this._noiseSrc();
      eng.nf = ctx.createBiquadFilter(); eng.nf.type = 'bandpass'; eng.nf.Q.value = 1.4;
      eng.ng = ctx.createGain(); eng.ng.gain.value = 0;
      eng.noise.connect(eng.nf); eng.nf.connect(eng.ng); eng.ng.connect(out);
      // Amplitudenmodulation der Zündimpulse auf das Rauschen
      eng.am = ctx.createGain(); eng.am.gain.value = 0;
      eng.main.connect(eng.am); eng.am.connect(eng.ng.gain);
      for (const o of [eng.main, eng.sub, eng.half]) { o.start(); nodes.push(o); }
      nodes.push(eng.noise, eng.mainG, eng.subG, eng.halfG, eng.pre, eng.shaper, eng.lp, eng.peak, eng.nf, eng.ng, eng.am);
      // Motorbremse (Jake Brake) bei Lkw
      if (kind.startsWith('diesel')) {
        eng.jake = ctx.createOscillator(); eng.jake.type = 'square';
        eng.jakeF = ctx.createBiquadFilter(); eng.jakeF.type = 'lowpass'; eng.jakeF.frequency.value = 900;
        eng.jakeG = ctx.createGain(); eng.jakeG.gain.value = 0;
        eng.jake.connect(eng.jakeF); eng.jakeF.connect(eng.jakeG); eng.jakeG.connect(out);
        eng.jake.start(); nodes.push(eng.jake, eng.jakeF, eng.jakeG);
      }
    }
    // Hybrid: zusätzliches E-Pfeifen
    if (e.kind === 'hybrid') {
      eng.hy = ctx.createOscillator(); eng.hy.type = 'sine';
      eng.hyG = ctx.createGain(); eng.hyG.gain.value = 0;
      eng.hy.connect(eng.hyG); eng.hyG.connect(out); eng.hy.start(); nodes.push(eng.hy, eng.hyG);
    }
    this.eng = eng;
    const truck = !!spec.truck;
    this.hornO[0].frequency.value = truck ? 233 : 415; this.hornO[1].frequency.value = truck ? 294 : 523;
  }

  setVolume(v) { this.volume = v; if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : v, this.ctx.currentTime, 0.05); }
  setMuted(m) { this.muted = m; this.setVolume(this.volume); }

  // Kurze Geräusche
  _burst({ freq = 1500, q = 2, dur = 0.25, gain = 0.5, type = 'bandpass', attack = 0.004, sweep = 0 }) {
    const ctx = this.ctx, t = ctx.currentTime;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(60, freq * sweep), t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.bus);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  _tone(freq, delay, dur, gain, type = 'sine') {
    const ctx = this.ctx, t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.012); g.gain.setValueAtTime(gain, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.dry); o.start(t); o.stop(t + dur + 0.05);
  }
  _thump(freq, dur, gain) {
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.4, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + dur + 0.05);
  }

  // Donner: tiefes Grollen (bei nahen Blitzen mit Knall), verzögert nach Entfernung
  _thunder(delay, strength) {
    const ctx = this.ctx, t = ctx.currentTime + delay;
    const dur = 3.5 + strength * 3;
    const s = ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(260 + strength * 500, t); f.frequency.exponentialRampToValueAtTime(70, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * strength + 0.12, t + 0.08 + (1 - strength) * 0.5);
    // Grollen mit Nachrollen
    g.gain.setTargetAtTime(0.18 * strength + 0.05, t + 0.6, 0.4);
    g.gain.setTargetAtTime(0.0001, t + dur * 0.45, dur * 0.25);
    s.connect(f); f.connect(g); g.connect(this.dry);
    s.start(t, Math.random()); s.stop(t + dur + 1);
    if (strength > 0.7) {
      const c = ctx.createBufferSource(); c.buffer = this.noiseBuf;
      const cf = ctx.createBiquadFilter(); cf.type = 'bandpass'; cf.frequency.value = 1400; cf.Q.value = 0.5;
      const cg = ctx.createGain(); cg.gain.setValueAtTime(0.0001, t); cg.gain.exponentialRampToValueAtTime(0.6 * strength, t + 0.01); cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      c.connect(cf); cf.connect(cg); cg.connect(this.dry); c.start(t, Math.random()); c.stop(t + 0.5);
    }
  }

  event(ev) {
    if (!this.ctx) return;
    if (ev.type === 'thunder') { this._thunder(ev.delay || 0, ev.strength || 0.5); return; }
    if (!this.spec) return;
    const e = this.spec.engine;
    switch (ev.type) {
      case 'bov':
        if (e.turbos > 0 && !e.kind.startsWith('diesel')) this._burst({ freq: 2600, q: 1.5, dur: 0.35 + ev.amount * 0.25, gain: 0.25 + ev.amount * 0.35, sweep: 0.5 });
        else if (e.turbos > 0) this._burst({ freq: 1800, q: 1, dur: 0.5, gain: 0.3, sweep: 0.6 });
        break;
      case 'shift':
        if (e.kind === 'ev') break;
        if (ev.up) { this._thump(90, 0.12, 0.4); if (!e.kind.startsWith('diesel') && Math.random() < 0.7) this._burst({ freq: 700, q: 0.8, dur: 0.09, gain: 0.55, type: 'lowpass' }); }
        else this._thump(70, 0.1, 0.25);
        if (e.kind.startsWith('diesel')) this._burst({ freq: 1200, q: 3, dur: 0.25, gain: 0.25, sweep: 0.8 }); // Druckluft
        break;
      case 'blip':
        if (Math.random() < 0.8) { this._burst({ freq: 500, q: 0.7, dur: 0.07, gain: 0.5, type: 'lowpass' }); setTimeout(() => this.ctx && this._burst({ freq: 420, q: 0.7, dur: 0.06, gain: 0.4, type: 'lowpass' }), 70); }
        break;
      case 'splash': {
        const k = clamp(ev.v / 16, 0.25, 1.2); this._burst({ freq: 1500, q: 0.35, dur: 0.5 + 0.5 * k, gain: 0.55 * k, type: 'lowpass', sweep: 0.25 }); this._thump(60, 0.25, 0.4 * k);
        break;
      }
      case 'crash': {
        const k = clamp(ev.v / 15, 0.2, 1.2);
        this._burst({ freq: 900, q: 0.5, dur: 0.6 * k + 0.2, gain: 0.8 * k, type: 'lowpass', sweep: 0.3 });
        this._thump(70, 0.35, 0.9 * k);
        this._burst({ freq: 4200, q: 2, dur: 0.5, gain: 0.25 * k, sweep: 0.7 }); // Glas/Metall
        break;
      }
      // Auflieger: Königszapfen rastet ein bzw. löst sich, danach Druckluft
      case 'kuppeln': this._thump(75, 0.22, 0.8); this._burst({ freq: 2600, q: 2.5, dur: 0.14, gain: 0.35, sweep: 0.6 }); setTimeout(() => this.ctx && this._burst({ freq: 3200, q: 0.6, dur: 0.9, gain: 0.28, type: 'highpass', sweep: 0.7 }), 350); break;
      // Signaltöne (Versteckspiel, Blitzer …): Folge aus Frequenz und Versatz (s)
      case 'signal': { const L = SIGNALS[ev.k]; if (L) for (const [f, t, d, g, w] of L) this._tone(f, t, d, g * (ev.g || 1), w); break; }
      case 'scrape': this._burst({ freq: 2200, q: 1.2, dur: 0.3, gain: clamp(ev.v / 20, 0.1, 0.5), sweep: 0.8 }); break;
      case 'land': this._thump(60, 0.25, clamp(ev.v / 8, 0.2, 0.9)); break;
      default: break;
    }
  }

  horn(on) { if (this.ctx) this.hornG.gain.setTargetAtTime(on ? 0.16 : 0, this.ctx.currentTime, 0.015); }
  // Martinshorn: g Lautstärke nach Entfernung (0 aus), k Tonhöhe durch die Annäherung
  siren(g, k = 1) {
    if (!this.ctx || !this.sirG) return; const t = this.ctx.currentTime; this.sirG.gain.setTargetAtTime(g * 0.13, t, 0.08); if (g <= 0) return; const f = (t % 1.5 < 0.75 ? 435 : 580) * k; this.sirO.forEach((o, i) => o.frequency.setTargetAtTime(f * (i ? 1.006 : 1), t, 0.008)); this.sirF.frequency.setTargetAtTime(700 + 2600 * g, t, 0.1);
  }
  // Triebwerke in der Nähe: g Lautstärke 0 … 1; Rauschen, das in der Ferne dumpfer wird
  jet(g) {
    if (!this.ctx || !this.bus) return; if (!this.jetG) { if (g < 0.004) return; const c = this.ctx, s = this.jetS = this._noiseSrc(), f = this.jetF = c.createBiquadFilter(), h = c.createBiquadFilter(); f.type = 'lowpass'; h.type = 'highpass'; h.frequency.value = 45; this.jetG = c.createGain(); this.jetG.gain.value = 0; s.connect(f); f.connect(h); h.connect(this.jetG); this.jetG.connect(this.bus); }
    const t = this.ctx.currentTime; this.jetG.gain.setTargetAtTime(g < 0.004 ? 0 : g * 0.55, t, 0.15); this.jetF.frequency.setTargetAtTime(180 + 2600 * g * g, t, 0.2);
  }
  // Schiffsmaschine in der Nähe: tiefes, langsam pulsierendes Brummen, g Lautstärke 0 … 1
  schiff(g) {
    if (!this.ctx || !this.bus) return; if (!this.schiffG) { if (g < 0.01) return; const c = this.ctx, s = this._noiseSrc(), f = c.createBiquadFilter(), m = c.createGain(), o = c.createOscillator(), a = c.createGain(); f.type = 'lowpass'; f.frequency.value = 92; f.Q.value = 2.2; m.gain.value = 0.72; o.frequency.value = 6.3; a.gain.value = 0.28; o.connect(a); a.connect(m.gain); this.schiffG = c.createGain(); this.schiffG.gain.value = 0; s.connect(f); f.connect(m); m.connect(this.schiffG); this.schiffG.connect(this.bus); o.start(); }
    this.schiffG.gain.setTargetAtTime(g < 0.01 ? 0 : g * 0.9, this.ctx.currentTime, 0.4);
  }
  // Schiffshorn: je länger das Schiff (L Meter), desto tiefer
  typhon(g, L) {
    if (!this.ctx || !this.bus || g < 0.02) return; const c = this.ctx, t = c.currentTime + 0.05, d = L > 150 ? 4.2 : 2.2, f0 = L > 200 ? 74 : L > 75 ? 138 : 262, G = c.createGain(), F = c.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = 500 + 1500 * g; G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(0.16 * g, t + 0.35); G.gain.setValueAtTime(0.16 * g, t + d); G.gain.exponentialRampToValueAtTime(0.0004, t + d + 1.6); F.connect(G); G.connect(this.bus);
    for (const [k, v] of [[1, 1], [1.007, 0.8], [1.5, 0.45]]) { const o = c.createOscillator(), a = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * k * 0.97, t); o.frequency.linearRampToValueAtTime(f0 * k, t + 0.4); a.gain.value = v; o.connect(a); a.connect(F); o.start(t); o.stop(t + d + 1.7); }
  }
  pump(on) { if (this.ctx && this.pumpG && on !== this._pumpOn) { this._pumpOn = on; this.pumpG.gain.setTargetAtTime(on ? 0.3 : 0, this.ctx.currentTime, 0.12); } }

  // Jeden Frame: Zustand der Physik übernehmen
  update(dt, v, env) {
    if (!this.ctx || !this.eng || !this.spec) return;
    const ctx = this.ctx, now = ctx.currentTime, k = 0.03;
    const e = this.spec.engine, eng = this.eng;
    const thr = v.throttle || 0;
    const sp = Math.abs(v.u);
    this.t += dt;
    if (eng.kind === 'ev') {
      const r = Math.max(0, v.rpm);
      const f = 60 + r * 0.11;
      eng.o1.frequency.setTargetAtTime(f, now, k);
      eng.o2.frequency.setTargetAtTime(f * 1.5, now, k);
      eng.o3.frequency.setTargetAtTime(f * 3.02, now, k);
      const g = env.dead ? 0 : 0.04 + Math.min(0.5, sp / 60) * (0.35 + 0.65 * Math.max(thr, v.brake * 0.5));
      eng.out.gain.setTargetAtTime(g, now, 0.05);
    } else {
      const cyl = e.cylinders || 8;
      const fire = v.rpm / 60 * cyl / 2;
      const crank = v.rpm / 60;
      const T = eng.T;
      eng.main.frequency.setTargetAtTime(fire, now, k);
      eng.sub.frequency.setTargetAtTime(crank, now, k);
      eng.half.frequency.setTargetAtTime(fire * 0.5, now, k);
      const nr = v.rpm / e.redline;
      const load = clamp(thr * 0.85 + (v.boost || 0) * 0.15, 0, 1);
      const cut = (500 + fire * (2.2 + 3.5 * load)) * T.cut;
      eng.lp.frequency.setTargetAtTime(Math.min(16000, cut), now, k);
      eng.peak.frequency.setTargetAtTime(Math.min(12000, fire * 2), now, k);
      eng.pre.gain.setTargetAtTime(0.35 + load * 0.9, now, k);
      eng.nf.frequency.setTargetAtTime(Math.min(9000, 300 + fire * 2.5), now, k);
      eng.ng.gain.setTargetAtTime(T.rasp * (0.04 + load * 0.25) * (0.4 + nr), now, k);
      eng.am.gain.setTargetAtTime(T.rasp * 0.15 * load, now, k);
      // Lastabhängige Lautstärke, Schubbetrieb leiser, Begrenzer zerhackt
      let g = (0.16 + 0.22 * nr) * (0.45 + 0.55 * load);
      if (thr < 0.05) g *= 0.7;
      if (v.limiterHit) { this.limPhase += dt * 22; g *= (Math.sin(this.limPhase * Math.PI * 2) > 0 ? 1 : 0.25); }
      if (v.shiftT > 0) g *= 0.55; if (env.dead) g = 0;   // leerer Tank: Motor aus
      eng.out.gain.setTargetAtTime(g, now, 0.015);
      if (eng.jake) {
        eng.jake.frequency.setTargetAtTime(fire, now, k);
        eng.jakeG.gain.setTargetAtTime(v.engineBrake ? 0.12 * nr + 0.05 : 0, now, 0.04);
      }
    }
    // Lkw: Druckluft zischt beim Lösen der Bremse und beim Anhalten, der Retarder heult
    if (this.spec.truck) {
      const b = v.brake > 0.15 && v.gear !== -1; if (this._luft && !b) this._burst({ freq: 3400, q: 0.5, dur: 0.35 + 0.4 * this._luft, gain: 0.1 + 0.16 * this._luft, type: 'highpass', sweep: 0.75 }); this._luft = b ? Math.min(1, (this._luft || 0.1) + dt * 1.2) : 0;
      if (sp < 0.15 && this._rollt) { this._rollt = false; this._burst({ freq: 2600, q: 0.5, dur: 1.1, gain: 0.24, type: 'highpass', sweep: 0.8 }); } else if (sp > 2) this._rollt = true;
    }
    if (eng.hy && v.ers) {
      // Formel 1: die MGU-K singt beim Abgeben und beim Laden (Tonhöhe mit der Kurbelwelle)
      const kp = Math.min(1, Math.abs(v.ersP || 0) / 350);
      eng.hy.frequency.setTargetAtTime(380 + v.rpm * 0.2, now, k);
      eng.hyG.gain.setTargetAtTime(0.055 * kp, now, 0.05);
    } else if (eng.hy) {
      eng.hy.frequency.setTargetAtTime(200 + sp * 32, now, k);
      eng.hyG.gain.setTargetAtTime(Math.min(0.08, sp / 400) * (0.3 + thr), now, 0.05);
    }
    // Turbo
    if (e.turbos > 0) {
      const b = v.boost || 0;
      const base = e.kind.startsWith('diesel') ? 1400 : 2600;
      this.tbOsc.frequency.setTargetAtTime(base + b * 5200 + v.rpm * 0.12, now, 0.05);
      this.tbOsc2.frequency.setTargetAtTime((base + b * 5200) * 1.53, now, 0.05);
      this.tbG.gain.setTargetAtTime(b * b * 0.035 * (0.4 + thr), now, 0.05);
      this.tbNF.frequency.setTargetAtTime(3000 + b * 6000, now, 0.05);
      this.tbNG.gain.setTargetAtTime(b * 0.12 * thr, now, 0.05);
    } else { this.tbG.gain.setTargetAtTime(0, now, 0.05); this.tbNG.gain.setTargetAtTime(0, now, 0.05); }
    // Reifen
    const slip = Math.max(v.slipF - 0.85, v.slipR - 0.85, 0) * Math.min(1, sp / 6) + (v.spin || 0) * 1.2 + (v.absActive ? 0.25 : 0);
    const onRoad = v.surface === 'road';
    this.sqG.gain.setTargetAtTime(onRoad && !v.airborne ? clamp(slip * 0.16, 0, 0.2) : 0, now, 0.04);
    this.sqOsc.frequency.setTargetAtTime(700 + clamp(slip, 0, 2) * 200, now, 0.05);
    // Abrollen / Untergrund
    const rough = v.surface === 'gravel' ? 3 : v.surface === 'grass' ? 2.2 : 1;
    this.rollG.gain.setTargetAtTime(v.airborne ? 0 : Math.min(0.25, sp / 120) * 0.35 * rough, now, 0.05);
    this.rollF.frequency.setTargetAtTime(150 + sp * 6 * (rough > 1 ? 1.6 : 1), now, 0.05);
    // Wind
    this.windG.gain.setTargetAtTime(Math.min(0.45, (sp / 90) ** 2 * 0.3), now, 0.1);
    this.windF.frequency.setTargetAtTime(250 + sp * 18, now, 0.1);
    // Tunnelhall
    const tunnel = env && env.tunnel;
    this.wet.gain.setTargetAtTime(tunnel ? 0.55 : 0.03, now, 0.25);
    // Regen und nasse Fahrbahn
    const rain = (env && env.rain) || 0, wetRoad = (env && env.wetRoad) || 0;
    this.rainG.gain.setTargetAtTime(rain * (tunnel ? 0.04 : 0.3), now, 0.4);
    this.rainLP.frequency.setTargetAtTime(tunnel ? 1200 : 7000, now, 0.3);
    this.wetG.gain.setTargetAtTime(wetRoad * Math.min(1, Math.abs(v.u) / 25) * 0.2, now, 0.1);
  }

  suspend() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); }
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }
}
