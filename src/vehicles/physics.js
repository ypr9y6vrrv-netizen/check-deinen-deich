// Fahrdynamik: Motor (Drehmomentkurve, Turbo-Ladedruck), Getriebe, Reifen (Pacejka), Aerodynamik
import { torqueAt } from './specs.js';
import { junctionHeight } from '../shared/junction.js';

const G = 9.81, RHO = 1.225;
const B_TIRE = 14, C_TIRE = 1.45, C_TIRE_R = 1.3;
const ALPHA_PEAK = Math.tan(Math.PI / (2 * C_TIRE)) / B_TIRE;
const BRAKE_GRIP = 1.3;   // Längsreibung beim Bremsen relativ zur Reifenhaftung (stärkere Bremsen, nicht beim F1)

const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const NOS = 0.3;   // NO₂-Boost: 30 % mehr Schub und 30 % höheres Höchsttempo

export class Vehicle {
  constructor(spec) {
    this.spec = spec;
    const s = spec;
    this.m = s.mass;
    this.L = s.wheelbase;
    this.a = this.L * (1 - s.wf);   // Schwerpunkt -> Vorderachse
    this.b = this.L * s.wf;         // Schwerpunkt -> Hinterachse
    // Formel 1 behält seine eigene Abstimmung (Lenkung, Bremsen); alle anderen: direktere Lenkung, stärkere Bremsen
    this.f1 = !!s.formula;
    this.Iz = this.m * this.a * this.b * (s.truck ? 1.6 : this.f1 ? 1.05 : 0.9) * (s.iz || 1);
    this.r = s.tire.r;
    this.mu = s.tire.mu;
    this.isTruck = !!s.truck;
    this.ev = s.engine.kind === 'ev';
    this.turbo = s.engine.turbos > 0;
    this.maxSteer = s.truck ? 0.62 : (s.maxSteer || 0.58);
    this.ers = s.ers || null;   // Formel 1: MGU-K mit Energiespeicher
    // Achsbalance aus den Reifenbreiten (z. B. 285 vorne / 355 hinten): breitere Hinterreifen
    // bauen mehr Seitenkraft pro Schräglaufwinkel auf -> serienmäßig leichtes Untersteuern
    const wm = String(s.tire.desc || '').match(/(\d{3})\D[^·]*·\s*(\d{3})/);
    const ratio = wm ? clamp(+wm[2] / +wm[1], 1, 1.5) : 1;
    this.stiffR = s.truck ? 1.3 : clamp(1.12 + 0.8 * (ratio - 1), 1.12, 1.4);
    this.gripR = s.truck ? 1.15 : clamp(1.08 + 0.25 * (ratio - 1), 1.08, 1.16);
    // Lkw: Kippgrenze statt Reifenhaftung begrenzt die Querbeschleunigung (≈ 0,5 g)
    this.latMu = s.truck ? 0.6 : 1;
    this.state();
    this.trailers = [];
    if (s.truck) this._initTrailers();
  }
  state() {
    this.x = 0; this.z = 0; this.y = 0; this.vy = 0;
    this.theta = 0; this.u = 0; this.v = 0; this.yawRate = 0;
    this.steer = 0; this.delta = 0;
    this.rpm = this.spec.engine.idle || 0; this.gear = 1; this.boost = 0; this.shiftT = 0; this.nextGear = 1;
    this.ax = 0; this.ay = 0; this.pitch = 0; this.roll = 0; this.dynPitch = 0; this.dynRoll = 0;
    this.wheelRot = 0; this.slipF = 0; this.slipR = 0; this.spin = 0;
    this.tcActive = false; this.escActive = false; this.absActive = false; this.limiter = false; this.limiterHit = false;
    this.events = []; this.throttle = 0; this.brake = 0; this.revTimer = 0; this.airborne = false; this.wade = 0; this.sink = 0; this.escCut = 0; this.fdPrev = 0;
    this.onRoad = null; this.surface = 'road'; this.lastThrottle = 0; this.engineBrake = 0;
    this.wait = 0; this.risen = false; this._ok = null; this._tube = null;   // wait: s, die der Wagen auf die Karte wartet; risen: aus dem Erdreich gehoben (Kamera springt mit)
    this.odometer = 0; this.crash = 0;
    // Formel 1: Ladezustand (J), MGU-K-Leistung (kW, + Abgabe / − Rückgewinnung), Überholmodus, Flügelstellung (0 Kurve … 1 Gerade)
    this.soc = this.ers ? this.ers.mj * 1e6 : 0; this.ersP = 0; this.overtake = false; this.harvesting = false;
    this.aeroMode = 0; this.aeroOpen = 0;
    this.aeroModeS = 0; this.aeroOpenS = 0; this.axS = 0;   // Flügelstellung und Längsbeschleunigung, wie sie geradeaus wären (Referenz fürs Kurventempo)
  }
  _initTrailers() {
    this.trailers = this.spec.truck.trailers.map(t => ({ ...t, ax: 0, az: 0, hx: 0, hz: 0, phi: 0, dphi: 0 }));
  }
  reset(x, z, y, theta) {
    const keepGearAuto = true;
    const soc = this.soc;
    this.state();
    if (this.ers && isFinite(soc)) this.soc = soc;   // Zurücksetzen lädt die Batterie nicht auf
    void keepGearAuto;
    this.x = x; this.z = z; this.y = y; this.theta = theta;
    this.rpm = this.spec.engine.idle;
    // Anhänger gerade dahinter ausrichten
    const c = Math.cos(theta), sn = Math.sin(theta); let d = this.b;
    for (const t of this.trailers) {
      d += t.dolly ? t.dolly : -(t.hitch || 0); t.hx = x - c * d; t.hz = z + sn * d; d += t.axleBack;
      t.ax = x - c * d; t.az = z + sn * d; t.phi = t.dphi = theta; d += t.len - t.front - t.axleBack + 0.25;
    }
  }
  get speed() { return Math.hypot(this.u, this.v); }
  get kmh() { return this.u * 3.6; }
  get fx() { return Math.cos(this.theta); }
  get fz() { return -Math.sin(this.theta); }
  get vx() { return this.u * Math.cos(this.theta) - this.v * Math.sin(this.theta); }
  get vz() { return -this.u * Math.sin(this.theta) - this.v * Math.cos(this.theta); }

  gearRatio(g = this.gear) {
    const t = this.secretOn && this.SX ? this.SX.trans : this.spec.trans;
    if (g > 0) return t.ratios[g - 1] * t.final;
    if (g < 0) return -t.reverse * t.final;
    return 0;
  }

  _engineTorque(rpm, throttle) {
    const e = this.spec.engine;
    let full = torqueAt(e, rpm) * (this.secretOn && this.SX ? this.SX.iceMul : 1);
    if (this.turbo) full *= e.naFrac + (1 - e.naFrac) * this.boost;
    const fric = this.ev ? 0 : e.peakTorque * (0.05 + 0.1 * rpm / e.redline);
    let T = throttle * full - (1 - throttle) * fric;
    if (this.isTruck && throttle < 0.05 && rpm > 1050) { T -= e.peakTorque * 0.35; this.engineBrake = 1; } else this.engineBrake = 0;
    if (this.ev && throttle < 0.05) T = -e.peakTorque * 0.12 * smooth(1, 8, Math.abs(this.u)); // Rekuperation
    return T;
  }

  step(dt, inp, world, opts) {
    const s = this.spec, e = s.engine, tr = s.trans;
    this.events.length = 0;
    if (opts.warp && s.warp) { this._warp(dt, inp, world, opts.warp / 3.6); return; }
    if (this.warping) { this.warping = false; this.u = Math.min(this.u, 60); this._ok = null; }
    if (world && this._awaitMap(world, dt)) return;
    // Geheimmodus (nur Fahrzeuge mit spec.secret): eigene Übersetzung, mehr Leistung, Energie unbegrenzt.
    // opts.secret: 600 → Stufe 600 (spec.secret), 800 → spec.secret800, 1000 → spec.secret1000
    const SX = opts.secret === 2000 && s.secret2000 ? s.secret2000 : opts.secret === 1000 && s.secret1000 ? s.secret1000 : opts.secret === 800 && s.secret800 ? s.secret800 : opts.secret && s.secret ? s.secret : null;
    this.secretOn = !!SX; this.SX = SX;

    // --- Eingaben
    let throttle = inp.throttle, brake = inp.brake;
    if (this.sink > 0) { throttle *= 0.1; brake *= 0.1; }   // schwimmend finden die Räder keinen Halt
    const hb = inp.handbrake && !this.ers;   // Formel 1: keine Handbremse, die Taste ist der Überholmodus
    // Geschwindigkeitsbegrenzer (LIM)
    if (opts.limitKmh && this.u * 3.6 > opts.limitKmh - 3) throttle = Math.min(throttle, Math.max(0, (opts.limitKmh - this.u * 3.6) / 3));
    // Lenkung: geschwindigkeitsabhängige Begrenzung an der Haftgrenze (inkl. Abtrieb)
    const uAbs = Math.abs(this.u);
    // Formel 1: mehr Seitenhaftung (spec.grip bzw. gripSecret in den Geheimstufen), weich ab Schritttempo eingeblendet.
    // Die Reifen bauen sie über etwas mehr Schräglauf auf (gB), damit das Auto gutmütig bleibt.
    const gLat = (SX && SX.gripSecret ? SX.gripSecret : s.grip) ? 1 + ((SX && SX.gripSecret ? SX.gripSecret : s.grip) - 1) * smooth(3, 9, uAbs) : 1, gB = Math.sqrt(gLat);
    const muEff = (SX && SX.mu ? SX.mu : this.mu) * this.latMu * gLat * (1 + this.fdPrev / (this.m * G));
    const kL = this.f1 ? 0.95 : 1.0;
    const dLim = Math.min(this.maxSteer, Math.atan(this.L * kL * muEff * G / Math.max(1, uAbs * uAbs)) + ALPHA_PEAK * gB * 0.95);
    const target = clamp(inp.steer, -1, 1);
    const back = Math.abs(target) < Math.abs(this.steer) || Math.sign(target) !== Math.sign(this.steer);
    // Tastatur: bei hohem Tempo langsamer einlenken (sonst zu ruckartig)
    const rate = this.f1
      ? (back ? (inp.analog ? 12 : 5.5 * clamp(1.25 - uAbs / 120, 0.7, 1)) : (inp.analog ? 12 : 4.5 * clamp(1.3 - uAbs / 90, 0.5, 1)))
      : (back ? (inp.analog ? 16 : 9 * clamp(1.3 - uAbs / 100, 0.6, 1)) : (inp.analog ? 16 : 7.5 * clamp(1.35 - uAbs / 80, 0.4, 1)));
    const lr = this.isTruck ? rate * 0.6 : rate; this.steer += clamp(target - this.steer, -lr * dt, lr * dt);   // großes Lenkrad: Lkw lenken träger ein
    // Gegenlenk-Hilfe (Teil des ESP): bricht das Heck aus, lenken die Räder leicht in Rutschrichtung
    let assist = 0;
    // ohne ESP (nur Tastatur) eine schwächere Hilfe, damit Driften möglich bleibt
    const aGain = opts.esc ? 0.9 : (inp.analog ? 0 : 0.6), aMax = opts.esc ? 0.14 : 0.09;
    if (aGain > 0 && uAbs > 6 && !this.airborne) {
      const beta = Math.atan2(this.v, uAbs);
      if (beta * this.yawRate < 0 && Math.abs(beta) > 0.03) assist = clamp((Math.abs(beta) - 0.03) * aGain, 0, aMax) * Math.sign(beta);
    }
    this.assist = assist;
    this.delta = -this.steer * dLim + assist; // rechts lenken = negativ (mathematischer Drehsinn)

    // --- Rückwärtsgang-Logik (automatisch)
    if (opts.autoGear) {
      if (this.gear >= 1 && uAbs < 0.6 && brake > 0.5 && throttle < 0.05) { this.revTimer += dt; if (this.revTimer > 0.35) { this.gear = -1; this.revTimer = 0; } }
      else if (this.gear === -1 && uAbs < 0.6 && throttle > 0.5 && brake < 0.05) { this.revTimer += dt; if (this.revTimer > 0.2) { this.gear = 1; this.revTimer = 0; } }
      else this.revTimer = 0;
    }
    if (this.gear === -1) { const t = throttle; throttle = brake; brake = t; }
    this.throttle = throttle; this.brake = brake;

    // --- Manuelles Schalten
    if (inp.shiftUp && this.shiftT <= 0) this._shift(Math.min(tr.gears, this.gear < 1 ? 1 : this.gear + 1), opts);
    if (inp.shiftDown && this.shiftT <= 0) this._shift(this.gear <= 1 ? (uAbs < 2 ? -1 : 1) : this.gear - 1, opts);

    // --- Motordrehzahl
    const wheelRpm = this.u / this.r * 60 / (2 * Math.PI);
    const ratio = this.gearRatio();
    const rpmFromWheels = Math.abs(wheelRpm * ratio);
    if (this.shiftT > 0) {
      this.shiftT -= dt;
      const tgt = Math.abs(wheelRpm * this.gearRatio(this.nextGear));
      this.rpm += (Math.max(e.idle, tgt) - this.rpm) * Math.min(1, dt * 18);
      if (this.shiftT <= 0) this.gear = this.nextGear;
    }
    // Ladedruck
    if (this.turbo) {
      const spoolF = smooth(e.idle * 1.3, Math.max(e.idle * 2, e.torqueFrom * 0.92), this.rpm);
      const tgt = throttle * spoolF;
      const tau = tgt > this.boost ? e.spool : 0.25;
      if (this.lastThrottle > 0.6 && throttle < 0.2 && this.boost > 0.45) { this.events.push({ type: 'bov', amount: this.boost }); this.boost *= 0.5; }
      this.boost += (tgt - this.boost) * Math.min(1, dt / tau);
    }
    // Automatik schalten
    if (this.isTruck && opts.autoGear && this.gear >= 1 && uAbs < 0.5 && throttle > 0.05 && this.shiftT <= 0) this.gear = this._startGear();
    this.shiftHold = Math.max(0, (this.shiftHold || 0) - dt);
    if (opts.autoGear && this.gear >= 1 && this.shiftT <= 0 && !this.ev && this.shiftHold <= 0) {
      const up = e.redline * (0.62 + 0.36 * clamp(throttle * 1.2, 0, 1));
      const rpmLower = this.gear > 1 ? Math.abs(wheelRpm * this.gearRatio(this.gear - 1)) : Infinity;
      if (this.rpm > up && this.gear < tr.gears && !this.airborne && brake < 0.1) { this._shift(this.isTruck ? this._upTo(wheelRpm, throttle) : this.gear + 1, opts); this.shiftHold = this.isTruck ? 0.35 : 0.5; }
      else if (this.gear > 1) {
        const low = this.isTruck && uAbs < 6 && this.gear <= this._startGear(), down = low ? 0 : this.isTruck ? e.torqueFrom * (0.94 + 0.16 * throttle) : e.redline * (0.28 + 0.32 * throttle);
        if (this.rpm < down && rpmLower < e.redline * 0.9) { this._shift(this.isTruck ? this._downTo(wheelRpm, throttle) : this.gear - 1, opts); this.shiftHold = 0.35; }
        else if (brake > 0.3 && rpmLower < e.redline * 0.56 && rpmLower > e.idle * 1.6) { this._shift(this.gear - 1, opts); this.shiftHold = 0.35; }
      }
    }
    // Kupplung / Anfahren
    let clutch = 1; // 1 = geschlossen
    let engRpm;
    if (this.gear === 0 || this.shiftT > 0) {
      clutch = 0;
      engRpm = this.rpm;
    } else if (this.ev) {
      engRpm = rpmFromWheels;
    } else {
      const launch = e.idle * 1.2 + (Math.min(e.redline * 0.55, Math.max(e.torqueFrom, e.idle * 2.5) + e.redline * 0.08) - e.idle * 1.2) * throttle;
      if (rpmFromWheels < launch && throttle > 0.02) { clutch = 0.5; engRpm = Math.max(rpmFromWheels, this.rpm + (launch - this.rpm) * Math.min(1, dt * 8)); }
      else if (rpmFromWheels < e.idle) { clutch = throttle > 0.02 ? 0.5 : 0; engRpm = Math.max(e.idle, rpmFromWheels); }
      else engRpm = rpmFromWheels * (1 + this.spin);
    }
    let Te = this._engineTorque(Math.max(engRpm, e.idle || 1), throttle);
    // Formel 1: MGU-K an der Kurbelwelle (Abgabe aus dem Speicher, beim Rollen Rückgewinnung als Motorbremse)
    let TeK = 0;
    const wCrank = Math.max(engRpm, e.idle || 1) * 2 * Math.PI / 60;
    const ersOn = !!this.ers && opts.ers !== false;   // abschaltbar (Taste H): dann nur der Verbrenner
    if (ersOn) TeK = this._ersTorque(uAbs * 3.6, wCrank, throttle, brake, inp.handbrake);
    Te += TeK;
    // Begrenzer
    this.limiterHit = false;
    if (engRpm >= e.limiter) { Te = Math.min(Te, -e.peakTorque * 0.1); this.limiterHit = true; }
    const vmax = (SX ? SX.vmax : s.vmax) / 3.6;
    if (this.u > vmax && this.gear > 0) Te = Math.min(Te, 0);
    if (opts.nos && this.gear > 0) Te = Math.max(Te, 0);   // NO₂: keine Motorbremse am Begrenzer
    if (this.u < -9 && this.gear < 0) Te = Math.min(Te, 0);
    this.engT = clutch ? Te - Math.max(0, TeK) : 0;   // Moment des Motors ohne MGU-K: nur zum Ablesen (Verbrauch im realistischen Modus)
    if (clutch === 0) {
      // Freies Hochdrehen
      const net = this._engineTorque(this.rpm, this.shiftT > 0 ? 0 : throttle);
      this.rpm += net / e.inertia * dt * 60 / (2 * Math.PI) * 0.35;
      this.rpm = clamp(this.rpm, e.idle, e.limiter * 1.01);
      if (this.rpm >= e.limiter) this.limiterHit = true;
      Te = this.shiftT > 0 ? 0 : 0;
    } else {
      this.rpm = clamp(engRpm, e.idle, e.limiter * 1.02);
    }
    if (this.ev) this.rpm = clamp(rpmFromWheels, 0, e.limiter);
    const eta = this.isTruck ? 0.93 : 0.9;
    let Fdrive = Te * ratio * eta / this.r * clutch;
    if (clutch === 0.5) Fdrive = Te * Math.sign(ratio) * Math.abs(ratio) * eta / this.r; // schleifende Kupplung überträgt Motormoment

    // --- Untergrund
    const gnd = world ? world.groundAt(this.x, this.z, this.y, this._gnd || (this._gnd = {}), this.onRoad) : { h: 0, known: true, edge: null };
    const onRoad = gnd.edge;
    this.onRoad = onRoad;
    let muS = SX && SX.mu ? SX.mu : this.mu;   // Geheimstufe: Reifenhaftung wie beim F1
    if (!onRoad && gnd.paved) { this._offT = 0; this.surface = 'road'; }   // Parkplatz, Tankstelle
    else if (!onRoad && (this._offT = (this._offT || 0) + dt) > 0.4) { muS *= this.isTruck ? 0.7 : 0.75; this.surface = 'grass'; }
    else if (!onRoad) this.surface = 'road';
    else if ((this._offT = 0, onRoad.slot === 5)) { muS *= 0.75; this.surface = 'gravel'; } else this.surface = 'road';
    // Steigung entlang der Fahrtrichtung
    let slope = 0;
    if (world && gnd.known) {
      const fx = this.fx, fz = this.fz, d = Math.max(1.2, this.L * 0.6);
      const g1 = world.groundAt(this.x + fx * d, this.z + fz * d, this.y + 1, this._g1 || (this._g1 = {}), this.onRoad);
      const g2 = world.groundAt(this.x - fx * d, this.z - fz * d, this.y + 1, this._g2 || (this._g2 = {}), this.onRoad);
      if (g1.known && g2.known) slope = clamp((g1.h - g2.h) / (2 * d), -0.5, 0.5);
      const lx = -Math.sin(this.theta), lz = -Math.cos(this.theta), w = s.track * 0.5;
      const g3 = world.groundAt(this.x + lx * w, this.z + lz * w, this.y + 1, this._g3 || (this._g3 = {}), this.onRoad);
      const g4 = world.groundAt(this.x - lx * w, this.z - lz * w, this.y + 1, this._g4 || (this._g4 = {}), this.onRoad);
      const rollT = (g3.known && g4.known) ? clamp((g3.h - g4.h) / (2 * w), -0.4, 0.4) : 0;
      this.pitch += (Math.atan(slope) - this.pitch) * Math.min(1, dt * 5);
      this.roll += (Math.atan(rollT) - this.roll) * Math.min(1, dt * 5);
    }

    // --- Aktive Aerodynamik (Formel 1 ab 2026): auf Geraden bei Vollgas flachen die Klappen von Front- und
    // Heckflügel ab (Gerade-Modus, wenig Luftwiderstand), beim Bremsen, Lupfen oder Einlenken schließen sie (Kurven-Modus)
    const A = s.aero, act = A.active;
    if (act) {
      const kmh = uAbs * 3.6, steerA = Math.abs(this.steer);
      const open = this.aeroMode === 1
        ? throttle > 0.5 && brake < 0.05 && steerA < 0.35 && kmh > 110 && !this.airborne
        : throttle > 0.92 && brake < 0.02 && steerA < 0.12 && kmh > 140 && Math.abs(this.ay) < 6 && !this.airborne;
      this.aeroMode = open ? 1 : 0;
      this.aeroOpen = clamp(this.aeroOpen + clamp(this.aeroMode - this.aeroOpen, -dt / 0.12, dt / 0.4), 0, 1);
      // dieselbe Logik ohne Lenkung und Querbeschleunigung: so stünden die Klappen auf der Geraden
      const openS = this.aeroModeS === 1
        ? throttle > 0.5 && brake < 0.05 && kmh > 110 && !this.airborne
        : throttle > 0.92 && brake < 0.02 && kmh > 140 && !this.airborne;
      this.aeroModeS = openS ? 1 : 0;
      this.aeroOpenS = clamp(this.aeroOpenS + clamp(this.aeroModeS - this.aeroOpenS, -dt / 0.12, dt / 0.4), 0, 1);
    }
    const ko = act ? this.aeroOpen : 0;
    const clA = SX && SX.clA !== undefined ? SX.clA : A.clA + (act ? (act.clA - A.clA) * ko : 0);   // Geheimstufe: Abtrieb wie beim F1
    // Geheimmodus mit eigener Abtriebsverteilung (800 km/h: mehr Abtrieb hinten, damit das Heck bei diesem Tempo ruhig bleibt)
    const bal = SX && SX.bal !== undefined ? SX.bal : A.bal + (act ? (act.bal - A.bal) * ko : 0);
    const cdA = A.cd * A.A + (act ? ((SX ? SX.cd : act.cd) - A.cd) * A.A * ko : 0);

    // --- Radlasten
    const fd = Math.min(0.5 * RHO * clA * this.u * this.u, s.fdMaxG ? s.fdMaxG * this.m * G : Infinity);
    const mg = this.m * G * Math.cos(Math.atan(slope));
    const dFz = this.m * this.ax * s.cg / this.L;
    let Fzf = mg * s.wf - dFz + fd * bal;
    let Fzr = mg * (1 - s.wf) + dFz + fd * (1 - bal);
    Fzf = Math.max(Fzf, mg * 0.08); Fzr = Math.max(Fzr, mg * 0.08);
    if (this.airborne) { Fzf = 0; Fzr = 0; }

    this.fdPrev = fd;
    const sgnU = Math.sign(this.u) || 1;

    // --- Schräglaufwinkel und reine Seitenkraft-Ausnutzung (vor der Kraftverteilung)
    const uE = Math.abs(this.u) < 0.8 ? 0.8 * sgnU : this.u;
    const cd = Math.cos(this.delta), sd = Math.sin(this.delta);
    const vfl = uE * cd + (this.v + this.a * this.yawRate) * sd;
    const vft = -uE * sd + (this.v + this.a * this.yawRate) * cd;
    const alphaF = -Math.atan2(vft, Math.abs(vfl));
    const alphaR = -Math.atan2(this.v - this.b * this.yawRate, Math.abs(uE));
    const pf = Math.sin(C_TIRE * Math.atan(B_TIRE / gB * alphaF));
    const pr = Math.sin(C_TIRE_R * Math.atan(B_TIRE / gB * this.stiffR * alphaR)); // Hinterreifen: gutmütiger Abfall nach dem Grenzbereich
    const qF = Math.abs(pf), qR = Math.abs(pr);

    // --- Antriebskräfte pro Achse
    const drv = (SX && SX.drive) || s.drive;   // Geheimstufe kann den Antrieb ändern (1-2-3-4: Allrad)
    const frontShare = drv === 'AWD' ? (s.front || 0.35) : drv === 'FWD' ? 1 : 0;
    // Lkw: übertragen kann nur, was auf den Antriebsachsen lastet (den Rest des Zuges tragen die Achsen der Auflieger)
    if (this.isTruck && s.truck.achslast) Fdrive = clamp(Fdrive, -1e9, this.mu * G * Math.min(s.truck.achslast, this.m * (1 - s.wf)));
    // Geheimstufen: Beschleunigung gedrosselt (höchstens spec.secretAcc in g, bei hohem Tempo etwas weniger)
    if (SX && s.secretAcc) Fdrive = Math.min(Fdrive, this.m * G * (s.secretAcc - 0.3 * smooth(80, SX.vmax / 3.6, uAbs)) + 0.5 * RHO * cdA * this.u * this.u);
    let FdF = Fdrive * frontShare, FdR = Fdrive * (1 - frontShare);
    if (this.escCut > 0 && Fdrive > 0) { FdF *= 1 - this.escCut; FdR *= 1 - this.escCut; } // ESP nimmt Leistung zurück
    this.tcActive = false;
    const muL = muS * 1.12 * ((SX && SX.tf) || s.tf || 1);           // Längsreibung (Reifen + Launch-Control)
    // Bremsen: eigene, höhere Längsreibung (unabhängig von der Launch-Abstimmung tf) – außer Formel 1
    const muB = this.f1 ? muL : muS * 1.12 * BRAKE_GRIP;
    const limF = muS * this.latMu * gLat * Fzf, limR = muS * this.latMu * this.gripR * gLat * (1 + 0.1 * (gLat - 1)) * Fzr;   // Heck etwas mehr: ruhiges Fahrverhalten
    const limFL = muL * Fzf, limRL = muL * Fzr; // Längsrichtung: Herstellerwerte (0–100) bleiben stimmig
    const limBF = muB * Fzf, limBR = muB * Fzr; // Bremsen
    // Traktionskontrolle mit kombiniertem Schlupf: lässt nur so viel Vortrieb zu, dass die Seitenführung bleibt
    const capF = opts.tc ? limFL * Math.sqrt(Math.max(0.1, 1 - (qF * 0.9) ** 2)) : limFL;
    const capR = opts.tc ? limRL * Math.sqrt(Math.max(0.1, 1 - (qR * 0.95) ** 2)) : limRL;
    let spinF = false, spinR = false;
    if (drv === 'AWD') {
      // Allrad: Überschuss einer Achse an die andere weitergeben (Mittendifferenzial/Torque-Vectoring)
      if (Math.abs(FdF) > capF && Math.abs(FdR) < capR) { const over = Math.abs(FdF) - capF; FdF = Math.sign(FdF) * capF; FdR += Math.sign(FdR || FdF) * Math.min(over, capR - Math.abs(FdR)); }
      else if (Math.abs(FdR) > capR && Math.abs(FdF) < capF) { const over = Math.abs(FdR) - capR; FdR = Math.sign(FdR) * capR; FdF += Math.sign(FdF || FdR) * Math.min(over, capF - Math.abs(FdF)); }
    }
    if (opts.tc) {
      if (Math.abs(FdF) > capF) { FdF = Math.sign(FdF) * capF * 0.98; if (Fdrive > 0 && capF < limFL * 0.98) this.tcActive = true; else if (Fdrive > 0) this.tcActive = true; }
      if (Math.abs(FdR) > capR) { FdR = Math.sign(FdR) * capR * 0.98; if (Fdrive > 0) this.tcActive = true; }
    } else {
      if (Math.abs(FdF) > limFL) { FdF = Math.sign(FdF) * limFL * 0.85; spinF = true; }
      if (Math.abs(FdR) > limRL) { FdR = Math.sign(FdR) * limRL * 0.85; spinR = true; }
    }
    const excess = (spinF || spinR) ? Math.min(0.8, (Math.abs(Fdrive) - (limFL + limRL) * 0.85) / Math.max(1, Math.abs(Fdrive))) : 0;
    this.spin += ((spinF || spinR ? Math.max(0.15, excess) : 0) - this.spin) * Math.min(1, dt * 6);

    // --- Bremsen (ABS hält Lenkfähigkeit, EBD entlastet die Hinterachse in Kurven)
    let FbF = 0, FbR = 0;
    this.absActive = false;
    if (brake > 0 && uAbs > 0.05) {
      const bBase = this.f1 ? 1.35 : this.isTruck ? 0.85 : 2.0;
      const want = Math.min((brake * bBase * this.m * G + brake * fd * 0.9) * (s.brakeGain || 1), s.brakeMaxG ? brake * s.brakeMaxG * this.m * G : Infinity);
      FbF = want * (this.isTruck ? 0.5 : 0.64); FbR = want - FbF;
      if (opts.abs !== false) {
        // EBD: Bremskraftverteilung folgt der dynamischen Achslast (entlastetes Heck bremst weniger)
        const rShare = 0.92 * Fzr / Math.max(1, Fzf + Fzr);
        if (FbR > want * rShare) { FbF += FbR - want * rShare; FbR = want * rShare; }
        const capBF = limBF * Math.sqrt(Math.max(0.25, 1 - (qF * 0.8) ** 2)) * 0.98;
        const capBR = limBR * Math.sqrt(Math.max(0.12, 1 - (qR * 0.95) ** 2)) * 0.95;
        if (FbF > capBF) { FbF = capBF; this.absActive = true; }
        if (FbR > capBR) { FbR = capBR; this.absActive = true; }
        this.locked = false;
      } else if (FbF > limBF || FbR > limBR) { FbF = Math.min(FbF, limBF * 0.8); FbR = Math.min(FbR, limBR * 0.8); this.locked = true; } // blockierende Räder: weniger Bremskraft
      else this.locked = false;
    } else this.locked = false;
    let hbGrip = 1;
    if (hb) { FbR = Math.max(FbR, limR * 0.85); hbGrip = 0.35; }
    if (ersOn) this._ersEnergy(dt, Te, TeK, wCrank, ratio, eta, clutch, FdF, FdR, FbR, uAbs, throttle, brake);
    else if (this.ers) { this.overtake = false; this.harvesting = false; this.ersP *= Math.max(0, 1 - dt * 10); }
    // Längskräfte gesamt (Körper)
    const FxF = FdF - FbF * sgnU, FxR = FdR - FbR * sgnU;

    // --- Querkräfte (Pacejka, Reibungskreis)
    // Reibungskreis: beim Bremsen mit der Brems-Längsreibung (sonst bliebe beim Vollbremsen keine Seitenführung)
    const kxF = Math.min(1, Math.abs(FxF) / Math.max(1, (FxF * sgnU < 0 ? limBF : limFL) * gB)), kxR = Math.min(1, Math.abs(FxR) / Math.max(1, (FxR * sgnU < 0 ? limBR : limRL) * gB));
    const availF = limF * Math.sqrt(Math.max(0, 1 - kxF * kxF));
    const availR = limR * hbGrip * Math.sqrt(Math.max(0, 1 - kxR * kxR)) * (spinR ? 0.55 : 1);
    const FyF = availF * pf * (spinF ? 0.6 : 1) * (this.locked ? 0.25 : 1); // blockierte Vorderräder: kaum Lenkwirkung
    const FyR = availR * pr;
    this.slipF = Math.abs(alphaF) / (ALPHA_PEAK * gB); this.slipR = Math.abs(alphaR) * this.stiffR / (ALPHA_PEAK * gB);

    // --- Widerstände
    const drag = 0.5 * RHO * cdA * this.u * Math.abs(this.u);
    const roll = (this.isTruck ? 0.0065 : 0.012) * this.m * G * (onRoad ? 1 : 3) * Math.tanh(this.u * 2);
    const grade = this.m * G * Math.sin(Math.atan(slope));

    let Fx = FxF * cd - FyF * sd + FxR - drag - roll - grade;
    let Fy = FxF * sd + FyF * cd + FyR;
    let Mz = this.a * (FxF * sd + FyF * cd) - this.b * FyR;
    if (this.airborne) { Fx = -drag; Fy = 0; Mz = 0; }
    // NO₂-Boost (Taste Komma): 30 % mehr Schub; nahe der Höchstgeschwindigkeit zusätzlich der Luft- und Rollwiderstand, bis 130 % erreicht sind
    else if (opts.nos && this.gear > 0 && this.brake < 0.05 && !hb) Fx += (NOS * Math.max(0, FxF + FxR) + smooth(vmax * 0.6, vmax * 0.9, this.u) * (drag + roll) + this.m * (0.2 + 0.8 * smooth(vmax * 0.85, vmax, this.u))) * clamp(((s.nosTop ? s.nosTop / 3.6 : vmax * (1.03 + NOS)) - this.u) / (vmax * 0.04), 0, 1);
    // --- ESP: Giermoment durch gezieltes Abbremsen einzelner Räder + Leistungsreduktion
    this.escActive = false;
    let cut = 0;
    if (opts.esc && uAbs > 4 && !this.airborne && !hb) {
      const vch = 38; // charakteristische Geschwindigkeit (leicht untersteuernde Referenz)
      const rRef0 = this.u * Math.tan(this.delta - this.assist) / (this.L * (1 + (this.u / vch) ** 2));
      const rMax = 0.95 * (limF + limR) / this.m / uAbs;
      // nicht schneller drehen, als die aktuelle Querbeschleunigung die Bahn krümmt (sonst wächst der Schwimmwinkel)
      const rPath = Math.abs(Fy / this.m) / uAbs + 0.04;
      const rRef = clamp(rRef0, -Math.min(rMax, rPath), Math.min(rMax, rPath));
      const beta = Math.atan2(this.v, uAbs);
      const dir = Math.sign(this.yawRate) || 1;
      const over = (this.yawRate - rRef) * dir;            // > 0: Auto dreht stärker ein als gewollt (Übersteuern)
      const bLim = 0.05 + 0.08 * clamp(12 / uAbs, 0, 1);
      let corr = 0;
      if (over > 0.03 && Math.abs(this.yawRate) > 0.02) corr += (over - 0.03) * 10;
      const bEx = Math.abs(beta) - bLim;
      let Mc = 0;
      if (corr > 0) Mc -= dir * corr * this.Iz;
      if (bEx > 0 && beta * this.yawRate <= 0.0001) Mc += Math.sign(beta) * bEx * 30 * this.Iz;
      if (Mc !== 0) {
        const McMax = 1.0 * (limF + limR) * s.track * 0.5;
        Mz += clamp(Mc, -McMax, McMax);
        cut = clamp(corr * 0.4 + Math.max(0, bEx) * 4, 0, 0.85);
        if (Fx > 0) Fx -= Math.abs(Mc) / Math.max(1, s.track) * 0.25; // Bremseingriff kostet etwas Tempo
        this.escActive = true;
      }
    }
    this.escCut += (cut - this.escCut) * Math.min(1, dt * (cut > this.escCut ? 20 : 4));

    // --- Kurven ohne Tempoverlust (spec.cornerHold, Formel 1): Referenz ist dieselbe Pedalstellung geradeaus –
    // Antrieb nur durch die Längshaftung begrenzt, Luftwiderstand mit den Klappen, wie sie auf der Geraden stünden.
    // Lenken kostet so kein Tempo (Reifen-Schräglauf, Kurven-Modus der Flügel, Traktions- und ESP-Eingriffe).
    let holdRef = null;
    const sp0 = Math.hypot(this.u, this.v);
    if (s.cornerHold && !this.airborne && this.u > 5 && brake < 0.05 && this.gear > 0 && !hb) {
      // Achslasten wie geradeaus: Abtrieb der Geraden-Klappenstellung, Gewichtsverlagerung aus der Geraden-Beschleunigung
      const clAS = SX && SX.clA !== undefined ? SX.clA : act ? A.clA + (act.clA - A.clA) * this.aeroOpenS : clA, balS = act ? A.bal + (act.bal - A.bal) * this.aeroOpenS : bal;
      const fdA = Math.min(0.5 * RHO * clAS * this.u * this.u, s.fdMaxG ? s.fdMaxG * this.m * G : Infinity);
      const dFzS = this.m * this.axS * s.cg / this.L;
      const zF = Math.max(mg * s.wf - dFzS + fdA * balS, mg * 0.08), zR = Math.max(mg * (1 - s.wf) + dFzS + fdA * (1 - balS), mg * 0.08);
      const capS = muL * (drv === 'AWD' ? zF + zR : drv === 'FWD' ? zF : zR) * (opts.tc ? 0.98 : 0.85);
      const fdS = Fdrive > 0 ? Math.min(Fdrive, capS) : Fdrive;
      const cdAS = act ? (A.cd + ((SX ? SX.cd : act.cd) - A.cd) * this.aeroOpenS) * A.A : cdA;
      holdRef = (fdS - FbF - FbR - 0.5 * RHO * cdAS * this.u * this.u - roll - grade) / this.m;
      this.axS += (holdRef - this.axS) * Math.min(1, dt * 8);
    } else this.axS = this.ax;

    // --- Integration
    const axB = Fx / this.m, ayB = Fy / this.m;
    this.u += (axB + this.v * this.yawRate) * dt;
    this.v += (ayB - this.u * this.yawRate) * dt;
    this.yawRate += Mz / this.Iz * dt;
    if (holdRef !== null) {
      // Tempo (Betrag) mindestens wie geradeaus, die Fahrtrichtung bleibt; nur beim Abbiegen, nicht beim Schleudern
      const sp1 = Math.hypot(this.u, this.v), tgt = sp0 + holdRef * dt;
      if (sp1 < tgt && sp1 > 1) {
        const beta = Math.atan2(Math.abs(this.v), Math.abs(this.u));
        const w = smooth(0.004, 0.03, Math.abs(this.yawRate)) * (1 - smooth(0.12, 0.25, beta));
        if (w > 0) { const k = 1 + (tgt - sp1) * w / sp1; this.u *= k; this.v *= k; }
      }
    }
    // Niedrige Geschwindigkeit: kinematisches Modell beimischen (stabil)
    const blend = 1 - smooth(1.0, 4.0, uAbs);
    if (blend > 0) {
      const rK = this.u * Math.tan(this.delta) / this.L;
      this.yawRate += (rK - this.yawRate) * blend;
      this.v *= 1 - blend * Math.min(1, dt * 20);
    }
    // Stillstand
    if (uAbs < 0.08 && throttle < 0.02 && (brake > 0 || Math.abs(Fdrive) < 50)) { this.u *= 0.5; if (Math.abs(this.u) < 0.02) this.u = 0; }
    if (brake > 0 && uAbs < 0.3 && Math.sign(this.u) !== Math.sign(Fdrive || this.u)) this.u *= 0.7;
    this.ax += (axB - this.ax) * Math.min(1, dt * 8);
    this.ay += (this.u * this.yawRate - this.ay) * Math.min(1, dt * 8);
    this.theta += this.yawRate * dt;
    const vx = this.vx, vz = this.vz;
    this.x += vx * dt; this.z += vz * dt;
    this.odometer += Math.hypot(vx, vz) * dt;
    this.wheelRot += this.u / this.r * dt * (spinR ? 1 + this.spin * 3 : 1);
    this.lastThrottle = throttle;

    // --- Vertikal (robust: Fahrbahn folgen, nur an echten Kanten abheben)
    const g2 = world ? this._solid(world, dt) : { h: 0, known: true };
    const wat = world && world.waterAt && !g2.edge ? world.waterAt(this.x, this.z, this._wat || (this._wat = {})) : null;
    if (g2.known) {
      let h = g2.h;
      // Im tiefen Wasser schwimmt das Auto erst und geht dann langsam unter
      if (wat && wat.level - h > 0.65 && this.y < wat.level + 0.1) { this.sink += dt; h = Math.max(h, wat.level - 0.5 - this.sink * 0.75); } else this.sink = 0;
      if (this.airborne) {
        this.vy -= G * dt; this.y += this.vy * dt;
        if (this.y <= h) { if (this.vy < -4) this.events.push({ type: 'land', v: -this.vy }); this.y = h; this.vy = 0; this.airborne = false; }
      } else if (h < this.y - (this.onRoad ? 1.5 : 0.8)) {
        // Kante (Brückenende, Mauer, Abhang): frei fallen
        this.airborne = true; this.vy = Math.min(0, this.vy); this.vy -= G * dt; this.y += this.vy * dt;
      } else {
        const vyG = clamp((h - this.y) / dt, -15, 15);
        this.vy += (vyG - this.vy) * Math.min(1, dt * 8);
        // kleine Höhenversätze (Kreuzung am Hang, Bordstein) federt das Fahrwerk in ein paar Hundertstelsekunden ab
        const dh = h - this.y, lim = Math.max(4 * dt, Math.abs(this.u) * 0.35 * dt, dh - 0.35); this.y = Math.abs(dh) > 1.5 ? h : this.y + clamp(dh, -lim, lim);   // höchstens 35 cm im Boden
      }
    }
    // --- Wasser: eine Handbreit tief fährt man durch (Furt, Bach), tiefer bremst es stark
    const was = this.wade;
    this.wade = wat ? clamp(wat.level - this.y, 0, 3) : 0;
    if (this.wade > 0.02) {
      const sp = Math.hypot(this.u, this.v), k = 1 - Math.min(0.5, this.wade * (0.6 + 0.16 * sp) * dt); this.u *= k; this.v *= k; this.yawRate *= k;
      if (was <= 0.02 && sp > 3) this.events.push({ type: 'splash', v: sp });
    }
    // Dynamisches Nicken/Wanken (Optik)
    this.dynPitch += (clamp(-this.ax * 0.006, -0.05, 0.05) - this.dynPitch) * Math.min(1, dt * 6);
    this.dynRoll += (clamp(this.ay * 0.0045, -0.06, 0.06) - this.dynRoll) * Math.min(1, dt * 6);

    // --- Begrenzungen: Tunnelwände, Brückengeländer, Leitplanken. Sie halten das Auto nur auf der Fahrbahn und bremsen
    // nicht: die Bewegung in die Wand wird entlang der Wand umgelenkt (das Tempo bleibt), die Nase dreht parallel zur Wand
    if (onRoad && world && !this.airborne) {
      const hw = onRoad.width / 2 + (onRoad.xl || onRoad.xr ? onRoad.extra(Math.sign(gnd.lateral), gnd.seg, gnd.t) : 0);
      // hoch über dem Gelände (Rampe, Damm ohne Böschung): Begrenzung wie auf einer Brücke, sonst rutscht man hinunter
      const raised = gnd.terrain !== null && gnd.terrain !== undefined && gnd.h - gnd.terrain > 1.2;
      const cut = onRoad.tro && onRoad.walled(gnd.seg);   // Einschnitt mit Stützmauern
      const wall = cut || onRoad.brunnel === 'tunnel' || onRoad.brunnel === 'bridge' || raised || (opts.rails && (onRoad.cls === 'motorway' || (onRoad.cls === 'trunk' && onRoad.oneway)) && !onRoad.ramp);
      // Grenze dort, wo man sie sieht: Tunnelwand (1 m neben der Fahrbahn), Leitplanke (0,45 m), Brückenkappe bzw. Rand
      const edge = cut ? (onRoad.sw ? Math.max(onRoad.sw[0], onRoad.sw[1]) : 0.6) : onRoad.brunnel === 'tunnel' ? 0.9 : onRoad.brunnel === 'bridge' || raised ? 0.05 : 0.4;
      const lim = hw + edge - s.dims.W * 0.5;
      // Trennwand zwischen zwei Röhren: stößt der Wagen auf ihr Ende, schiebt es ihn sanft zur Seite
      const mid = onRoad.brunnel === 'tunnel' && world.tubeWall && this._ok && Math.abs(this._ok.x - this.x) + Math.abs(this._ok.z - this.z) < 8 ? world.tubeWall(this.x, this.z, this.y, this._ok.x, this._ok.z, s.dims.W * 0.5) : null;
      if (mid || wall && Math.abs(gnd.lateral) > lim && !this._insideOther(world, gnd, !onRoad.brunnel)) {
        const p = onRoad.pts, i = Math.max(0, Math.min(onRoad.n - 2, gnd.seg));
        let tx = p[i * 3 + 3] - p[i * 3], tz = p[i * 3 + 5] - p[i * 3 + 2];
        const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl; if (mid) { tx = mid.tx; tz = mid.tz; }
        const nx = -tz, nz = tx; // rechts
        const side = mid ? mid.side : Math.sign(gnd.lateral);
        const pen = mid ? (mid.through ? mid.pen : Math.min(mid.pen, 0.15)) : Math.abs(gnd.lateral) - lim;
        this.x -= nx * side * pen; this.z -= nz * side * pen;
        const wx = nx * side, wz = nz * side;       // zeigt in die Wand
        const vxw = this.vx, vzw = this.vz;
        const vn = vxw * wx + vzw * wz;
        // Fahrtrichtung des Autos (rückwärts führt das Heck) – zeigt sie in die Wand, dreht sie zügig parallel zur Wand
        const sg = this.u < 0 ? -1 : 1, hx = this.fx * sg, hz = this.fz * sg;
        const hn = hx * wx + hz * wz, ht = hx * tx + hz * tz;
        if (hn > 0) {
          const sT = Math.sign(ht) || Math.sign(vxw * tx + vzw * tz) || 1;
          let d = Math.atan2(tz * sT, tx * sT) - Math.atan2(hz, hx);   // Winkel bis zur Wandrichtung
          d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
          this.theta -= d * (1 - Math.exp(-dt * 40)) * smooth(0.5, 3, Math.hypot(vxw, vzw));   // Winkel in der x-z-Ebene = −theta; im Stand nicht
          // Drehen in die Wand dämpfen, Wegdrehen (Gegenlenken) bleibt frei
          if (this.yawRate * (hx * wz - hz * wx) < 0) this.yawRate *= Math.exp(-dt * 60);
        }
        if (vn > 0) {
          // Anteil in die Wand entlang der Wand umlenken, der Betrag (das Tempo) bleibt gleich; kein Abprallen,
          // damit das Auto an der Wand bleibt, bis es parallel steht
          const sp = Math.hypot(vxw, vzw);
          let vt = vxw * tx + vzw * tz;
          if (Math.abs(vt) < 0.05 * sp) vt = ht || 1;                 // frontal: in Richtung der Fahrzeugnase
          const st = Math.sign(vt) || 1;
          this._setWorldVel(tx * st * sp, tz * st * sp);
          if (vn > 3) this.events.push({ type: 'scrape', v: vn });
        } else if (hn > 0) this._setWorldVel(vxw, vzw);               // Weltgeschwindigkeit nach dem Ausrichten behalten
      }
    }
    // Gebäude
    if (world && opts.collide && !(this.onRoad && this.onRoad.brunnel)) {   // auf Brücken und in Tunneln: Gebäude darunter, darüber und daneben stören nicht
      const rad = Math.min(s.dims.W * 0.55, 1.3);
      const fx = this.fx, fz = this.fz;
      const off = Math.max(0, s.dims.L / 2 - rad);
      for (const k of [off, 0, -off]) {
        const cx = this.x + fx * k, cz = this.z + fz * k;
        const hit = world.collideBuildings(cx, cz, rad, this.y + 0.5);
        if (hit) {
          this.x += hit.nx * hit.depth; this.z += hit.nz * hit.depth;
          const vxw = this.vx, vzw = this.vz;
          const vn = vxw * hit.nx + vzw * hit.nz;
          if (vn < 0) {
            this._setWorldVel((vxw - hit.nx * vn * 1.3) * 0.8, (vzw - hit.nz * vn * 1.3) * 0.8);
            if (-vn > 2) { this.events.push({ type: 'crash', v: -vn }); this.crash = Math.max(this.crash, -vn); }
            this.yawRate *= 0.5;
          }
        }
      }
    }
    this.crash *= Math.exp(-dt * 2);
    this._updateTrailers();
  }

  // ---------- Formel 1: Energierückgewinnung (ERS)
  // Verfügbare MGU-K-Leistung (W) je Tempo: 350 kW bis 290 km/h, darüber abnehmend (0 bei 360 km/h);
  // Überholmodus: volle 350 kW bis 337,5 km/h, dann bis 355 km/h auf 0
  _ersAvail(kmh, ovr) {
    if (this.secretOn) return this.SX.ersKW * 1000;   // Geheimmodus: ohne Abregelung
    let f = kmh <= 290 ? 1 : clamp((1800 - 5 * kmh) / 350, 0, 1);
    if (ovr) f = Math.max(f, kmh <= 337.5 ? 1 : clamp((7100 - 20 * kmh) / 350, 0, 1));
    return this.ers.kw * 1000 * f;
  }

  // Moment der MGU-K an der Kurbelwelle (Nm): + Abgabe bei viel Gas, − Rückgewinnung beim Rollen
  _ersTorque(kmh, w, throttle, brake, ovrKey) {
    const E = this.ers;
    const has = this.soc > 1000 || this.secretOn;
    const nm = this.secretOn ? this.SX.nm : E.nm;
    this.overtake = !!(ovrKey && has && this.gear > 0);
    this._coastT = 0;
    if (this.gear < 1) return 0;
    if (throttle > 0.05) {
      if (!has) return 0;
      const k = this.overtake ? 1 : smooth(0.55, 0.95, throttle);
      // bei fast leerem Speicher sanft abregeln
      const fade = clamp(this.soc / (E.mj * 1e6 * 0.03), 0, 1);
      return Math.min(nm, this._ersAvail(kmh, this.overtake) / w) * k * (this.secretOn ? 1 : fade);
    }
    if (brake < 0.05 && kmh > 30 && this.soc < E.mj * 1e6) { this._coastT = -Math.min(E.nm, E.coastKW * 1000 / w); return this._coastT; }
    return 0;
  }

  // Energiebilanz des Speichers: Abgabe nur, soweit die Kraft tatsächlich übertragen wird (Kupplung, TC, ESP);
  // Rückgewinnung beim Bremsen (Brake-by-Wire an der Hinterachse), beim Rollen und aus dem Überschuss des Verbrenners bei Teillast
  _ersEnergy(dt, Te, TeK, w, ratio, eta, clutch, FdF, FdR, FbR, uAbs, throttle, brake) {
    const E = this.ers, cap = E.mj * 1e6;
    let out = 0, inn = 0;
    if (TeK > 0 && clutch > 0 && Te > 0) {
      const nominal = Math.abs(Te * ratio * eta / this.r);
      const frac = nominal > 1 ? clamp((Math.abs(FdF) + Math.abs(FdR)) / nominal, 0, 1) : 0;
      out = TeK * w * frac;
    } else if (TeK < 0 && clutch > 0) inn = -TeK * w * 0.9;
    if (brake > 0.05 && uAbs > 3) inn += Math.min(E.harvestKW * 1000, FbR * uAbs) * 0.9;
    const part = throttle > 0.05 && throttle < 0.6 && uAbs > 5 && this.gear > 0 ? 1 - smooth(0.3, 0.6, throttle) : 0;
    inn += E.partKW * 1000 * part;
    if (this.soc >= cap) inn = 0;
    this.soc = clamp(this.soc + (inn - out) * dt, 0, cap);
    this.harvesting = inn > 2000 && brake < 0.05;   // Rücklicht blinkt (wie in der Formel 1 beim Laden ohne Bremsen)
    const p = (out - inn) / 1000;
    this.ersP += (p - this.ersP) * Math.min(1, dt * 10);
    if (this.secretOn) this.soc = cap;   // Geheimmodus: Energie unbegrenzt – das Tempo bleibt
  }

  // ---------- Warp (Hilti-Passat): weit schneller, als sich eine Karte laden lässt. Keine Reifenphysik, keine Hindernisse;
  // mit wachsendem Tempo hebt der Wagen ab. Gas beschleunigt, Bremse verzögert, Lenken dreht
  _warp(dt, inp, world, vmax) {
    this.warping = true;
    let u = Math.max(-8, this.u);
    u += (inp.throttle * (60 + u * 0.6) - inp.brake * (40 + Math.max(0, u) * 1.5) - (inp.throttle ? 0 : u * 0.03)) * dt;
    if (inp.brake && !inp.throttle && this.u <= 0.5) u = Math.max(-8, this.u - 4 * dt);
    this.u = Math.min(vmax, u); this.v = 0; this.yawRate = -inp.steer * 0.7 * Math.min(1, Math.abs(u) / 8);
    this.theta += this.yawRate * dt;
    this.x += this.vx * dt; this.z += this.vz * dt;
    const g = world ? world.groundAt(this.x, this.z, this.y + 2, this._gnd || (this._gnd = {}), null) : null;
    if (g && g.known) this._floor = g.bad ? g.top : g.h;
    const alt = vmax > 1000 ? Math.min(350, Math.max(0, this.u - 110) * 0.6) : 0, want = (this._floor ?? this.y) + alt;   // 1234 (2.000 km/h) bleibt am Boden, 12345 hebt ab
    this.y += (want - this.y) * Math.min(1, dt * 4); this.vy = 0; this.pitch = 0; this.roll = 0;
    this.airborne = alt > 1; this.onRoad = null; this.wait = 0; this.wade = 0; this.sink = 0; this._ok = null;
    this.throttle = inp.throttle; this.brake = inp.brake; this.rpm = 900 + 3800 * inp.throttle; this.gear = this.u < -0.5 ? -1 : 7;
  }

  // ---------- Nie unter die Karte
  // Die Kachel gleich voraus ist noch nicht geladen: Der Wagen wartet an ihrem Rand und fährt danach mit demselben Tempo weiter.
  // Kommt sie lange nicht (Verbindung weg), steht er dort und kann nur noch zurück
  _awaitMap(world, dt) {
    if (!world.loadedAt) return false;
    if (!world.loadedAt(this.x, this.z)) { this.wait += dt; return true; }
    if (world.loadedAt(this.x + this.vx * dt * 2, this.z + this.vz * dt * 2)) { if (this.wait > 0) this.wait = this.speed > 5 ? 0 : Math.max(0, this.wait - dt); return false; }
    this.wait += dt; if (this.wait < 12) return true;
    this.u = this.v = this.yawRate = 0; return false;
  }

  // Boden unter dem Wagen nach einer Bewegung. Erdreich, Straßendämme und Bahndämme sind fest: Der Wagen bleibt davor und gleitet daran
  // entlang. Steckt er schon darin (geschoben, gesetzt, Karte erst jetzt geladen), kommt er sofort heraus.
  _solid(world, dt) {
    const at = (x, z, y, o, p) => world.groundAt(x, z, y, o, p), q = this._q || (this._q = {}), L2 = Math.min(2.1, this.spec.dims.L / 2 - 0.2);
    let g = at(this.x, this.z, this.y, this._gnd, this.onRoad); if (!g.known) return g; const O = this._ok;
    // Sperrt an der Stelle (x, z) etwas? Neben der Straße zählen auch Bug und Heck
    const shut = (x, z, th, nose = true) => {
      const m = at(x, z, this.y, q, this.onRoad); if (m.bad || m.edge || !m.known || !nose) return m.bad; const y = Math.max(this.y, Math.min(m.h, this.y + 1.5)), c = Math.cos(th) * L2, s = -Math.sin(th) * L2;
      return at(x + c, z + s, y, q, null).bad || at(x - c, z - s, y, q, null).bad;
    };
    const moved = O ? Math.hypot(this.x - O.x, this.z - O.z) : Infinity; let bad = g.bad;
    if (!bad && !g.edge && !this.airborne && moved > 1e-4) bad = shut(this.x, this.z, this.theta);
    if (bad) {
      const vx = this.vx, vz = this.vz, sp = Math.hypot(vx, vz);
      // Lücke zwischen zwei Tunnelstücken: Höhe halten, bis das nächste beginnt
      if (g.bad === 1 && this._tube && sp > 0.5 && this._gap(world, vx / sp, vz / sp, q)) { g.bad = 0; return g; }
      // Steiler, aber befahrbarer Hang (bei hohem Tempo steigt das Gelände je Schritt weiter als der Wagen)
      if (g.bad === 1 && O && !this._tube && moved > 0.2 && moved < 4 && g.top - Math.max(this.y, O.y) < 0.4 + moved * 1.2) { g.h = g.top; g.bad = 0; this._ok = { x: this.x, z: this.z, y: g.h, th: this.theta }; return g; }
      if (!O || moved > 8 || !this._hold(shut, O, vx, vz, sp, g.bad === 1 && !!this._tube)) this._rise(world, g, q);
      g = at(this.x, this.z, this.y, this._gnd, this.onRoad); if (g.bad) { this._rise(world, g, q); g = at(this.x, this.z, this.y, this._gnd, null); g.bad = 0; }
    }
    const k = this._ok || (this._ok = {}); k.x = this.x; k.z = this.z; k.y = this.y; k.th = this.theta; if (g.edge) this._tube = g.edge.brunnel === 'tunnel' ? g.edge : null; else if (!g.terrain || g.terrain < this.y + 1) this._tube = null;
    return g;
  }

  // Beginnt in Fahrtrichtung (ux, uz) hinter dem Ende der bisherigen Röhre gleich die nächste?
  _gap(world, ux, uz, q) {
    const e = this._tube, p = e.pts, n = e.n, fwd = (p[n * 3 - 3] - p[0]) * ux + (p[n * 3 - 1] - p[2]) * uz > 0, i = fwd ? n - 1 : 0, j = fwd ? n - 2 : 1;
    let dx = p[i * 3] - p[j * 3], dz = p[i * 3 + 2] - p[j * 3 + 2]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const rx = this.x - p[i * 3], rz = this.z - p[i * 3 + 2], along = rx * dx + rz * dz;
    if (along < -1 || along > 16 || Math.abs(rx * -dz + rz * dx) > e.width / 2 + 1) return false;
    for (let k = 1.5; k <= 16; k += 1.5) { world.groundAt(this.x + ux * k, this.z + uz * k, this.y, q, e); if (q.edge && q.edge !== e && Math.abs(q.h - this.y) < 2.2) return true; }
    return false;
  }

  // Zurück an die letzte freie Stelle vor dem Hindernis; der Anteil der Bewegung hinein entfällt (in der Röhre bleibt das Tempo, wie an der Leitplanke)
  _hold(shut, O, vx, vz, sp, tube) {
    let nose = true; if (shut(O.x, O.z, this.theta)) {
      if (!shut(O.x, O.z, O.th)) { this.theta = O.th; this.yawRate = 0; }
      else if (shut(O.x, O.z, this.theta, false)) return false; else if (!shut(this.x, this.z, this.theta, false)) return true; else nose = false;   // Bug oder Heck stecken schon im Hang: Nur die Wagenmitte zählt
    }
    let a = 0, b = 1; const X = this.x - O.x, Z = this.z - O.z; for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (shut(O.x + X * m, O.z + Z * m, this.theta, nose)) b = m; else a = m; }
    this.x = O.x + X * a; this.z = O.z + Z * a; let nx = 0, nz = 0; for (let i = 0; i < 12; i++) { const w = i * Math.PI / 6, c = Math.cos(w), s = Math.sin(w), f = shut(this.x + c * 0.6, this.z + s * 0.6, this.theta, nose) ? -1 : 1; nx += c * f; nz += s * f; }
    let l = Math.hypot(nx, nz); if (l < 0.5) { if (sp < 0.01) return true; nx = -vx; nz = -vz; l = sp; } nx /= l; nz /= l; const vn = vx * nx + vz * nz; if (vn >= 0) return true;   // Normale zeigt ins Freie
    let tx = vx - nx * vn, tz = vz - nz * vn; const tl = Math.hypot(tx, tz);
    if (tube && tl > 0.05 * sp) { tx *= sp / tl; tz *= sp / tl; const d = Math.atan2(tz, tx) - Math.atan2(this.fz, this.fx), f = d - Math.round(d / Math.PI) * Math.PI; this.theta -= f * 0.3; }
    else if (-vn > 2) { this.events.push({ type: 'crash', v: -vn }); this.crash = Math.max(this.crash, -vn); tx *= 0.92; tz *= 0.92; }
    this._setWorldVel(tx, tz); this.yawRate *= 0.6; return true;
  }

  // Aus dem Erdreich heraus: in die Röhre daneben, wenn dort eine auf gleicher Höhe liegt, sonst hinauf auf Gelände oder Straße
  _rise(world, g, q) {
    const r = world.nearestRoad(this.x, this.z, 12, (e) => e.brunnel === 'tunnel' || !!e.tro);
    if (r) {
      const p = r.e.pts, i = r.seg * 3, h = p[i + 1] + (p[i + 4] - p[i + 1]) * r.t, x = p[i] + (p[i + 3] - p[i]) * r.t, z = p[i + 2] + (p[i + 5] - p[i + 2]) * r.t, w = Math.max(0, r.e.width / 2 - this.spec.dims.W / 2 - 0.2);
      if (Math.abs(h - this.y) < 2.5) { const f = r.dist > w ? w / r.dist : 1; this.x = x + (this.x - x) * f; this.z = z + (this.z - z) * f; this.y = h; this.onRoad = r.e; this.airborne = false; this.vy = 0; this._ok = null; return; }
    }
    const top = world.groundAt(this.x, this.z, (g.top ?? this.y) + 0.8, q, null), y = Math.max(top.bad ? top.top : top.h, g.top ?? -Infinity); if (Math.abs(y - this.y) > 1.5) this.risen = true; this.y = y; this.vy = 0; this.airborne = false; this.onRoad = null; this._tube = null; this._ok = null;
  }

  _insideOther(world, gnd, corner) {
    // Liegt der Punkt zusätzlich auf einer anderen Fahrbahn (Abzweig/Einmündung)?
    // corner: auch die Innenseite eines Knicks derselben Straße zählt (Kurve darf geschnitten werden, wie an Einmündungen)
    if (corner && this._innerCorner(gnd)) return true;
    const segs = world._segsNear(this.x, this.z, this._tmp || (this._tmp = []));
    for (const { e, i, J, ring } of segs) {
      // Kreuzungsfläche (wie gezeichnet): dort treffen sich mehrere Fahrbahnen – keine seitliche Begrenzung
      if (J) { const jh = junctionHeight(J, ring, this.x, this.z, 0.5); if (jh !== null && Math.abs(jh - this.y) < 1.5) return true; continue; }
      if (e === gnd.edge) continue;
      const p = e.pts;
      const ax = p[i * 3], az = p[i * 3 + 2], bx = p[i * 3 + 3], bz = p[i * 3 + 5];
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      let t = l2 > 0 ? ((this.x - ax) * dx + (this.z - az) * dz) / l2 : 0; t = clamp(t, 0, 1);
      const d = Math.hypot(ax + dx * t - this.x, az + dz * t - this.z);
      const h = p[i * 3 + 1] + (p[i * 3 + 4] - p[i * 3 + 1]) * t;
      if (d < e.width / 2 + 0.3 && Math.abs(h - this.y) < 1.5) return true;
    }
    return false;
  }

  _innerCorner(gnd) {
    const e = gnd.edge;
    if (!e || e.n < 3) return false;
    const p = e.pts, i = Math.max(0, Math.min(e.n - 2, gnd.seg));
    const ax = p[i * 3], az = p[i * 3 + 2];
    let tx = p[i * 3 + 3] - ax, tz = p[i * 3 + 5] - az;
    const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const side = tx * (this.z - az) - tz * (this.x - ax);
    for (const j of [i - 1, i + 1]) {
      if (j < 0 || j > e.n - 2) continue;
      const cx = p[j * 3], cz = p[j * 3 + 2], dx = p[j * 3 + 3] - cx, dz = p[j * 3 + 5] - cz, l2 = dx * dx + dz * dz;
      if (l2 < 0.01) continue;
      const l = Math.sqrt(l2);
      if ((tx * dx + tz * dz) / l > 0.9) continue;   // kaum Knick
      // Innenseite: dort, wohin das Nachbarsegment abbiegt
      const fx = j < i ? cx : cx + dx, fz = j < i ? cz : cz + dz;
      if ((tx * (fz - az) - tz * (fx - ax)) * side <= 0) continue;
      let t = ((this.x - cx) * dx + (this.z - cz) * dz) / l2; t = clamp(t, 0, 1);
      if (Math.hypot(cx + dx * t - this.x, cz + dz * t - this.z) < e.width / 2 + 0.3) return true;
      // nahe am Knickpunkt: echte Kurven sind innen runder als der Polygonzug
      const vx = j < i ? ax : cx, vz = j < i ? az : cz;
      if (Math.abs(gnd.lateral) < e.width / 2 + 0.3 && Math.hypot(this.x - vx, this.z - vz) < e.width / 2 + 3) return true;
    }
    return false;
  }

  _setWorldVel(vx, vz) {
    const c = Math.cos(this.theta), sn = Math.sin(this.theta);
    // vx = u c - v s ; vz = -u s - v c
    this.u = vx * c - vz * sn;
    this.v = -vx * sn - vz * c;
  }

  // Lkw-Automatik überspringt Gänge: Anfahrgang nach Gewicht, hoch bis zum Drehmomentbereich, herunter bis der Motor wieder zieht
  _startGear() {
    const e = this.spec.engine, s = this.spec, need = this.m * 1.9 * this.r / (e.peakTorque * e.naFrac * 0.93); let g = 1; for (let i = 2; i <= s.trans.gears * 0.5; i++) if (this.gearRatio(i) >= need) g = i; return g;
  }
  _upTo(w, throttle) { const e = this.spec.engine, min = e.torqueFrom * (1.04 + 0.34 * throttle); let g = this.gear + 1; while (g < this.spec.trans.gears && Math.abs(w * this.gearRatio(g + 1)) > min) g++; return g; }
  _downTo(w, throttle) { const e = this.spec.engine, want = e.torqueFrom * (1.1 + 0.4 * throttle); let g = this.gear - 1; while (g > 1 && Math.abs(w * this.gearRatio(g)) < want && Math.abs(w * this.gearRatio(g - 1)) < e.redline * 0.9) g--; return g; }
  _shift(g, opts) {
    if (g === this.gear) return;
    const tr = this.spec.trans;
    if (g > tr.gears) return;
    const up = g > this.gear;
    this.nextGear = g;
    this.shiftT = (g === -1 || this.gear === -1) ? 0.3 : tr.shift;
    if (this.shiftT <= 0.0001) { this.gear = g; this.shiftT = 0; }
    this.events.push({ type: 'shift', up, gear: g, rpm: this.rpm });
    if (up && this.turbo && this.throttle > 0.7) this.events.push({ type: 'bov', amount: this.boost * 0.6 });
    if (!up && opts && this.throttle < 0.2 && !this.isTruck && !this.ev) this.events.push({ type: 'blip' });
  }

  // Anhänger laufen ihrer Kupplung nach (Schleppkurve). Ein Dolly lenkt vor dem Auflieger mit; Knickwinkel begrenzt, damit sich nichts durchdringt
  _updateTrailers() {
    if (!this.trailers.length) return;
    const d0 = this.b - (this.trailers[0].hitch || 0), LIM = 1.3, v = this._tv || (this._tv = [0, 0, 0]);
    const follow = (hx, hz, px, pz, len, ref) => {   // Kupplung, bisherige Achslage, Deichsellänge, Richtung des Vordermanns
      let phi = Math.atan2(-(hz - pz), hx - px); const q = Math.atan2(Math.sin(phi - ref), Math.cos(phi - ref)); if (Math.abs(q) > LIM) phi = ref + Math.sign(q) * LIM;
      v[0] = hx - Math.cos(phi) * len; v[1] = hz + Math.sin(phi) * len; v[2] = phi;
    };
    let ref = this.theta, hx = this.x - Math.cos(ref) * d0, hz = this.z + Math.sin(ref) * d0;
    for (const t of this.trailers) {
      if (t.dolly) { follow(hx, hz, t.hx, t.hz, t.dolly, ref); hx = v[0]; hz = v[1]; ref = t.dphi = v[2]; }
      t.hx = hx; t.hz = hz; follow(hx, hz, t.ax, t.az, t.axleBack, ref); t.ax = v[0]; t.az = v[1]; ref = t.phi = v[2];
      const back = t.len - t.front - t.axleBack + 0.25; hx = t.ax - Math.cos(ref) * back; hz = t.az + Math.sin(ref) * back;   // Zugöse am Heck
    }
  }
}
