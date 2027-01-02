import { ZAHL, icon, fuelle } from './icons.js';
import { AUTOBILD } from './autobilder.js';
import './fonts.js';
import maplibregl from 'maplibre-gl';
import mlCss from 'maplibre-gl/dist/maplibre-gl.css';
{ const st = document.createElement('style'); st.textContent = mlCss; document.head.appendChild(st); }
// Menüs: Fahrzeugwahl mit technischen Daten, Ort (Suche/Karte/Vorschläge), Zeit & Verkehr, Einstellungen, Steuerung
import { CARS, torqueAt, carById } from '../vehicles/specs.js';
import { PRESETS } from './places.js';
import { OFFLINE, absPath, fetchData, inRegion, hasPack, packBlob } from '../offline.js';
import { WEEKDAYS } from './hud.js';
import { WEATHER_CHOICES } from '../env/weather.js';
import { fmtDist, fmtDur } from '../navi/icons.js';
import { mercToLonLat } from '../shared/geo.js';
import { SavePane } from '../save/savepane.js';
import { RealPane, tankText } from '../real/panel.js';
import { PLACES } from '../storm/chase.js';
import { WeatherApp } from './weatherapp.js';

const el = (tag, cls, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Für die Offline-Suche: Kleinbuchstaben, ohne Akzente, ß→ss, „Straße/Str.“ vereinheitlicht
const normName = (s) => String(s).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/strasse\b/g, 'str').replace(/str\./g, 'str').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const KIND_BONUS = { Stadtteil: 40, Sehenswürdigkeit: 30, Flughafen: 40, Autobahn: 30, Hauptstraße: 25, Schnellstraße: 25, Straße: 15, Bahnhof: 10, Weg: -40, Zufahrt: -20 };
const fmt = (n, d = 0) => Number(n).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const DRIVE = { AWD: 'Allrad', RWD: 'Hinterrad', FWD: 'Vorderrad' };
const KIND = { ice: 'Verbrenner', hybrid: 'Hybrid', ev: 'Elektro', diesel: 'Diesel' };

// Gruppen der Seitenleiste: [id, Name, Symbol, Untertitel]
const GRUPPEN = [
  ['Fahren', [['car', 'Fahrzeug', 'car', 'Auto aussuchen, Datenblatt ansehen'], ['place', 'Ort', 'pin', 'Starte an jedem Punkt der Karte'], ['navi', 'Navi', 'nav', 'Ziel eingeben und Route ansehen']]],
  ['Welt', [['time', 'Zeit & Verkehr', 'clock', 'Uhrzeit, Wetter und was unterwegs ist'], ['meteo', 'Wetter', 'cloud', 'Echte Vorhersage und Radar am Standort des Autos']]],
  ['Modi', [['real', 'Realistisch', 'fuel', 'Tanken, Geld verdienen, Verkehrsregeln'], ['storm', 'Sturmjagd', 'tornado', 'Einer Superzelle hinterherfahren']]],
  ['Spiel', [['save', 'Spielstand', 'save', 'Speichern, laden und mitnehmen'], ['settings', 'Einstellungen', 'sliders', 'Grafik, Anzeige, Fahrhilfen und Ton'], ['keys', 'Steuerung', 'keys', 'Tastatur, Maus und Controller']]],
];
const WX_ICON = { klar: 'sun', leicht: 'partly', bewoelkt: 'cloud', dunst: 'fog', nebel: 'fog', regen: 'rain', gewitter: 'storm', wechselnd: 'refresh', live: 'globe' };
const TABS = GRUPPEN.flatMap(g => g[1]);

export class Menu {
  constructor(root, app) {
    this.root = root;
    this.app = app;
    this.isOpen = false;
    this.selCar = app.carId;
    root.innerHTML = '';
    // Seitenleiste: Logo, Reiter in Gruppen
    const side = el('aside', 'side', root);
    el('div', 'logo', side, '<span class="schild">Weltfahrt</span><small>Hypercars auf der echten Erde</small>');
    this.tabBar = el('nav', 'tabs', side);
    this.tabBtns = {}; this.tabGroups = [];
    for (const [title, tabs] of GRUPPEN) {
      const g = el('div', 'tab-group', this.tabBar); el('div', 'tab-title', g, title);
      for (const [id, name, ic] of tabs) {
        const b = el('button', 'tab', g, icon(ic) + `<span>${esc(name)}</span>`);
        b.onclick = () => this.show(id);
        this.tabBtns[id] = b;
      }
      this.tabGroups.push([g, tabs.map(t => t[0])]);
      if (title === 'Modi') {
        const btl = this.battleBtn = el('button', 'tab battle-start', g, icon('flag') + '<span>Battle online</span>');
        btl.title = 'Rennen, Open World und Verstecken mit Freunden – über den Server oder den claude.ai-Raum';
        btl.onclick = () => this.app.battle.enter();
      }
    }
    // Hauptteil: Kopf mit Überschrift und Start, darunter der Inhalt
    const main = el('div', 'menu-main', root);
    const head = el('header', 'menu-head', main);
    const ttl = el('div', 'menu-title', head); this.titleEl = el('h1', '', ttl); this.subEl = el('p', '', ttl);
    // Als claude.ai-Artefakt: Teilen, Kommentare und Anwesende des Betrachters im Menükopf (bleibt sonst unsichtbar)
    if (OFFLINE) el('div', 'claude-tools', head, '<claude-people></claude-people><claude-comment></claude-comment><claude-share></claude-share>');
    const mapBtn = this.mapStartBtn = el('button', 'btn map-start', head, icon('map') + '<span>Startort auf Karte</span>');
    mapBtn.onclick = () => this.openMap();
    this.driveBtn = el('button', 'drive', head);
    this.driveBtn.onclick = () => this.app.closeMenu();
    this.body = el('div', 'menu-body', main);
    this.panes = {};
    for (const [id] of TABS) this.panes[id] = el('div', 'pane pane-' + id, this.body);
    this._buildCar();
    this._buildPlace();
    this._buildStorm();
    this.meteo = new WeatherApp(this.app, this.panes.meteo);
    this._buildNavi();
    this.savePane = new SavePane(this, this.panes.save);
    this._buildTime();
    this._buildSettings();
    this._buildKeys();
    this.footer = el('div', 'menu-foot', main, (OFFLINE ? esc(OFFLINE.note) + ' · ' : '') + 'Live-Wetter: <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo.com</a> · Kartendaten © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap-Mitwirkende</a> · Kacheln: <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> / OpenMapTiles · Höhen: AWS Terrain Tiles (SRTM, GMTED u. a.)' + (OFFLINE ? '' : ' · Suche: Photon / Nominatim'));
    this.show('car');
  }

  show(id) {
    this.tab = id;
    const T = TABS.find(t => t[0] === id); this.titleEl.textContent = T[1]; this.subEl.textContent = T[3]; this.body.scrollTop = 0;
    for (const k in this.panes) { this.panes[k].style.display = k === id ? '' : 'none'; this.tabBtns[k].classList.toggle('active', k === id); }
    if (this.tabBar.scrollWidth > this.tabBar.clientWidth) this.tabBtns[id].scrollIntoView({ block: 'nearest', inline: 'center' });
    if (id === 'time') this._refreshTime();
    if (id === 'place') this._refreshPlace();
    if (id === 'navi') this._refreshNavi();
    if (id === 'save') this.savePane.refresh();
    if (id === 'real' && this.app.real) { if (!this.realPane) this.realPane = new RealPane(this.app, this.panes.real); this.realPane.refresh(); }   // erst beim Öffnen gebaut
    if (id === 'car') { this._renderCarDetail(this.selCar); const k = this.carCards[this.selCar]; if (k) k.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    if (id === 'meteo') this.meteo.refresh();
    fuelle(this.panes[id]);
  }

  // Online: Navi, Einstellungen und Steuerung; in der Open World zusätzlich das Fahrzeug.
  // Ort, Spielstand sowie Zeit und Wetter gehören dem Raum (der Gastgeber stellt sie ein).
  onlineTabs() {
    const B = this.app.battle;
    return B && B.active && B.race && B.roaming ? (B.race.phase === 'free' ? ['car', 'meteo', 'real', 'navi', 'settings', 'keys'] : ['car', 'meteo', 'navi', 'settings', 'keys']) : ['navi', 'meteo', 'settings', 'keys'];
  }

  setOnline(on) {
    this.online = !!on;
    const ok = this.onlineTabs();
    for (const [id] of TABS) this.tabBtns[id].style.display = !on || ok.includes(id) ? '' : 'none';
    for (const [g, ids] of this.tabGroups) g.style.display = !on || ids.some(i => ok.includes(i)) ? '' : 'none';
    this.mapStartBtn.style.display = this.battleBtn.style.display = on ? 'none' : '';
    // Lkw fahren im Mehrspieler-Modus nicht mit
    for (const k in this.carCards) this.carCards[k].style.display = on && carById(k).truck ? 'none' : '';
    return on && !ok.includes(this.tab) ? (ok.includes('settings') ? 'settings' : 'navi') : null;
  }

  open(tab) {
    this.isOpen = true;
    this.root.style.display = '';
    this.driveBtn.innerHTML = icon('play') + `<span>${this.app.started ? 'Weiterfahren' : 'Losfahren'}</span>`;
    this.mapStartBtn.lastChild.textContent = this.app.started ? 'Weltkarte' : 'Startort auf Karte';
    const forced = this.setOnline(this.app.battle && this.app.battle.active);
    const t = this.online && tab && !this.onlineTabs().includes(tab) ? 'settings' : tab;
    this.show(t || forced || this.tab || 'car');
  }

  // Weltkarte schließen, falls offen (Esc)
  closeMapIfOpen() {
    if (!this.mapModal || this.mapModal.style.display === 'none') return false;
    this.mapModal.style.display = 'none';
    return true;
  }

  // Online: Mitspieler und ihre Ziele auf der Weltkarte (jede Sekunde aktualisiert, solange die Karte offen ist)
  _syncFriendsOnMap() {
    const map = this.map, B = this.app.battle;
    if (!map || !this.mapModal || this.mapModal.style.display === 'none') return;
    this._drawZoneOnMap(); this._pinColors(); const M = this.fMarkers || (this.fMarkers = new Map());
    const want = new Map();
    if (this.online && B.active) {
      for (const f of B.mapFriends()) want.set('p:' + f.u + f.c, { kind: 'p', f });
      for (const d of B.friendDests()) want.set('d:' + d.u, { kind: 'd', d });
    }
    for (const [k, m] of M) if (!want.has(k)) { m.remove(); M.delete(k); }
    for (const [k, w] of want) {
      let m = M.get(k);
      if (!m) {
        const e = document.createElement('div');
        if (w.kind === 'p') {
          e.className = 'map-friend';
          e.innerHTML = `<i style="background:${esc(w.f.c)}"></i><span>${esc(w.f.n)}</span>`;
        } else {
          e.className = 'map-fdest'; e.textContent = '⚑'; e.style.color = w.d.c;
          e.title = `Ziel von ${w.d.n}: ${w.d.name} – anklicken zum Übernehmen`;
          e.onclick = (ev) => {
            ev.stopPropagation();
            this.mapPick = { lat: w.d.lat, lon: w.d.lon, name: w.d.name };
            this.pickMarker.setLngLat([w.d.lon, w.d.lat]).addTo(map);
            this.mapNavi.disabled = false;
          };
        }
        m = new maplibregl.Marker({ element: e, anchor: w.kind === 'p' ? 'left' : 'bottom-left' });
        M.set(k, m);
      }
      const pt = w.kind === 'p' ? w.f : w.d;
      m.setLngLat([pt.lon, pt.lat]).addTo(map);
    }
  }
  // Versteckspiel: eigene Nadel in der Farbe der Rolle (Sucher blau, Verstecker rot), der angeklickte Punkt dann gelb
  _pinColors() {
    const c = this.online && this.app.battle.mapColor(), set = (m, f) => { if (!m || m.farbe === f) return; m.farbe = f; for (const g of m.getElement().querySelectorAll('g[fill]')) if (!/^#(000000|ffffff)$/i.test(g.getAttribute('fill'))) g.setAttribute('fill', f); };
    set(this.carMarker, c || '#ff3b30'); set(this.pickMarker, c ? '#ffd23f' : '#36c5ff');
  }
  // Versteckspiel: Spielgebiet als Kreis auf der Weltkarte (außerhalb abgedunkelt)
  _drawZoneOnMap() {
    const map = this.map, z = this.online && this.app.battle.hudZone(), ready = map && map.isStyleLoaded(); if (!ready && !(map && map.getSource('spielgebiet'))) return;
    const ring = []; if (z) for (let i = 0; i <= 90; i++) { const w = -i / 90 * 2 * Math.PI; ring.push([z.lon + Math.cos(w) * z.r / (111320 * Math.cos(z.lat * Math.PI / 180)), z.lat + Math.sin(w) * z.r / 111320]); }
    const o = 3, data = { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: z ? [[[z.lon - o, z.lat - o], [z.lon + o, z.lat - o], [z.lon + o, z.lat + o], [z.lon - o, z.lat + o], [z.lon - o, z.lat - o]], ring] : [] } };
    if (map.getSource('spielgebiet')) map.getSource('spielgebiet').setData(data);
    else if (z) {
      map.addSource('spielgebiet', { type: 'geojson', data }); map.addLayer({ id: 'spielgebiet', type: 'fill', source: 'spielgebiet', paint: { 'fill-color': '#3a0a22', 'fill-opacity': 0.45 } });
      map.addLayer({ id: 'spielgebiet-rand', type: 'line', source: 'spielgebiet', paint: { 'line-color': '#7a5cff', 'line-width': 4 } });
    }
  }
  close() { this.isOpen = false; this.root.style.display = 'none'; if (this.mapModal) this.mapModal.style.display = 'none'; }
  mapOpen() { return !!this.mapModal && this.mapModal.style.display !== 'none'; }

  // ---------------- Fahrzeug
  _buildCar() {
    const p = this.panes.car;
    const list = el('div', 'car-list', p);
    this.carDetail = el('div', 'car-detail', p);
    this.carCards = {};
    const groups = [['Hypercars', c => !c.truck && !c.formula && !c.storm], ['Formel 1', c => !!c.formula], ['Lkw', c => !!c.truck], ['Sturmjagd', c => !!c.storm]];
    for (const [title, f] of groups) {
      el('div', 'group-title', list, title);
      for (const c of CARS.filter(f)) {
        const card = el('button', 'car-card', list);
        card.innerHTML = `<span class="tx"><span class="mk">${esc(c.maker)}</span><span class="nm">${esc(c.name)}</span><span class="kv">${fmt(c.ps)} PS · ${fmt(c.vmax)} km/h</span></span>${AUTOBILD[c.id] ? `<img src="${AUTOBILD[c.id]}" alt="" loading="lazy" decoding="async">` : ''}`;
        card.onclick = () => { this.selCar = c.id; this._renderCarDetail(c.id); };
        card.ondblclick = () => { this._chooseCar(c.id); };
        this.carCards[c.id] = card;
      }
    }
  }

  _buildStorm() {
    const p = this.panes.storm, C = this.app.chase || { opts: { car: 'tiv2', ef: 'zufall', place: 'elreno' } }, o = { ...C.opts };
    const info = el('section', 'card storm-info', p); el('div', 'muted', info, 'Verfolge eine Superzelle mit echten Sturmjagd-Fahrzeugen. <b>Enter</b> verankert (TIV, Dominator) bzw. stellt das Radar auf (DOW7, RaXPol), <b>7</b> startet eine Sonde (Dominator 3, TIV 2), <b>8</b> vergrößert den Radarschirm. Der Wind schiebt, kippt und wirft Fahrzeuge nach Gewicht, Fläche und Auftrieb.');
    const row = (title, key, list) => { const k = el('section', 'card', p); el('h3', '', k, title); const r = el('div', 'pick pick-' + key, k), btns = []; for (const [v, name, sub] of list) { const b = el('button', 'car-card', r); b.innerHTML = `${key === 'car' && AUTOBILD[v] ? `<img src="${AUTOBILD[v]}" alt="" decoding="async">` : ''}<span class="tx"><span class="nm">${esc(name)}</span><span class="kv">${esc(sub || '')}</span></span>`; b.onclick = () => { o[key] = v; btns.forEach(([x, k]) => x.classList.toggle('sel', k === v)); }; btns.push([b, v]); b.classList.toggle('sel', o[key] === v); } };
    row('Fahrzeug', 'car', CARS.filter(c => c.storm).map(c => [c.id, c.name, `${fmt(c.mass / 1000, 1)} t · ${fmt(c.vmax)} km/h`]));
    row('Stärke', 'ef', [['zufall', 'Zufall', 'wie in der Natur'], ...[0, 1, 2, 3, 4, 5].map(k => [String(k), 'EF' + k, ['105–137 km/h', '138–177 km/h', '178–217 km/h', '218–266 km/h', '267–322 km/h', 'über 322 km/h'][k]])]);
    if (!OFFLINE) row('Gebiet', 'place', PLACES.map(q => [q.id, q.name]));
    else el('div', 'muted offline-note', p, `Diese Fassung enthält nur ${esc(OFFLINE.name)} – der Sturm zieht dort auf.`);
    const go = el('button', 'drive', info, icon('play') + '<span>Sturmjagd starten</span>'); go.onclick = () => this.app.chase.start(o);
  }

  _chooseCar(id) {
    const B = this.app.battle;
    if (this.online && B && B.active) {
      // Open World: Wechsel auch bei den Mitspielern sichtbar
      if (carById(id).truck) { this.app.toast('Lkw gibt es im Mehrspieler-Modus nicht'); return; }
      B.setCar(id);
      this.app.toast(`${carById(id).maker} ${carById(id).name} gewählt – die anderen sehen dein neues Auto`);
    } else this.app.selectCar(id);
    this._renderCarDetail(id);
  }

  _renderCarDetail(id) {
    const c = CARS.find(x => x.id === id) || CARS[0];
    for (const k in this.carCards) { this.carCards[k].classList.toggle('sel', k === id); this.carCards[k].classList.toggle('cur', k === this.app.carId); }
    const e = c.engine, t = c.trans;
    const torqueRpm = e.torqueFrom === e.torqueTo ? `${fmt(e.torqueFrom)}` : `${fmt(e.torqueFrom)}–${fmt(e.torqueTo)}`;
    const kgps = c.mass / c.ps;
    const rows = [
      ['Motor', [
        ['Antriebsart', KIND[e.kind]],
        ['Bauart', e.layout],
        e.displacement ? ['Hubraum', `${fmt(e.displacement)} cm³`] : null,
        e.cylinders ? ['Zylinder', fmt(e.cylinders)] : null,
        ['Aufladung', e.aspiration + (e.turbos > 0 ? ` (${e.turbos} Lader)` : '')],
        e.maxBoost ? ['max. Ladedruck', `${fmt(e.maxBoost, 1)} bar`] : null,
        c.ers ? ['Leistung', `${fmt(e.powerKW)} kW Verbrenner (bei ${fmt(e.powerRpm)} U/min) + ${fmt(c.ers.kw)} kW MGU-K = ${fmt(e.powerKW + c.ers.kw)} kW / ${fmt(c.ps)} PS`]
          : ['Leistung', `${fmt(e.powerKW)} kW / ${fmt(c.ps)} PS bei ${fmt(e.powerRpm)} U/min`],
        ['max. Drehmoment', `${fmt(e.peakTorque)} Nm bei ${torqueRpm} U/min`],
        e.kind !== 'ev' ? ['Leerlauf', `${fmt(e.idle)} U/min`] : null,
        ['Nenndrehzahl / Begrenzer', `${fmt(e.redline)} / ${fmt(e.limiter)} U/min`],
        e.electric ? ['Elektrisch', e.electric] : null,
        e.battery ? ['Batterie', e.battery] : null,
        e.fuel ? ['Kraftstoff', e.fuel] : null,
        [e.kind === 'ev' ? 'Batterie im Spiel' : 'Tankinhalt', tankText(c.id)],
        c.ers ? ['Energiespeicher', `${fmt(c.ers.mj, 1)} MJ nutzbar · MGU-K voll bis 290 km/h, darüber abnehmend`] : null,
        c.ers ? ['Überholmodus', `350 kW bis 337 km/h (Leertaste, kostet Batterie)`] : null,
      ]],
      ['Kraftübertragung', [
        ['Getriebe', t.label],
        ['Gänge', fmt(t.gears)],
        ['Übersetzungen', t.ratios.map(r => fmt(r, 2)).join(' · ') + ` · Achse ${fmt(t.final, 2)}`],
        ['Antrieb', DRIVE[c.drive] || c.drive],
      ]],
      ['Fahrwerk & Karosserie', [
        ['Gewicht', `${fmt(c.mass)} kg` + (c.massNote ? ` (${c.massNote})` : '')],
        ['Leistungsgewicht', `${fmt(kgps, 2)} kg/PS`],
        ['Gewichtsverteilung v/h', `${Math.round(c.wf * 100)} / ${Math.round(100 - c.wf * 100)} %`],
        ['L × B × H', `${fmt(c.dims.L, 3)} × ${fmt(c.dims.W, 3)} × ${fmt(c.dims.H, 3)} m`],
        ['Radstand', `${fmt(c.wheelbase, 3)} m`],
        ['Reifen', c.tire.desc],
        ['cw-Wert', fmt(c.aero.cd, 2) + (c.aero.active ? ` (Kurven-Modus) · ${fmt(c.aero.active.cd, 2)} (Gerade-Modus)` : '')],
        c.aero.active ? ['Aktive Aerodynamik', 'Front- und Heckflügel: Klappen flach im Gerade-Modus, beim Bremsen/Einlenken zurück'] : null,
        c.aero.clA ? ['Abtrieb', `${fmt(0.5 * 1.225 * c.aero.clA * (250 / 3.6) ** 2 * 0.10197)} kg bei 250 km/h`] : null,
      ]],
      ...(c.formula ? [['Team & Saison 2026', [
        ['Team', 'Red Bull Racing (Milton Keynes, England)'],
        ['Motor', `${c.formula.pu} – erster eigener Motor von Red Bull, mit Ford`],
        ['Fahrer', `${c.formula.driver} (Nr. ${c.formula.number}) · ${c.formula.mate}`],
        ['Aufhängung', 'Push-Rod vorn und hinten'],
      ]]] : []),
      ['Fahrleistungen', [
        ['Höchstgeschwindigkeit', `${fmt(c.vmax)} km/h` + (c.vmaxNote ? ` (${esc(c.vmaxNote)})` : '')],
        ['0–100 km/h', c.z100],
        ['0–200 km/h', c.z200],
      ]],
    ];
    const isCur = c.id === this.app.carId;
    // Balken: Vergleich mit dem jeweils stärksten Wert aller Fahrzeuge
    const best = (fn) => Math.max(...CARS.map(fn)), sek = (x) => parseFloat(String(x.z100).replace(/[^\d,.]/g, '').replace(',', '.')) || 99, fast = Math.min(...CARS.map(sek));
    const stat = (v, unit, name, f) => `<div><span>${name}</span><b>${v}<small>${unit}</small></b><i><em style="width:${Math.round(Math.max(3, Math.min(100, f * 100)))}%"></em></i></div>`;
    let html = `<div class="cd-hero"><div class="cd-head"><div class="cd-maker">${esc(c.maker)}</div><h2 class="cd-name">${esc(c.name)}</h2><div class="cd-cat">${esc(c.cat)} · ${c.year}</div>
      <button class="choose ${isCur ? 'cur' : ''}">${isCur ? icon('check') + '<span>Ausgewählt</span>' : '<span>Dieses Auto nehmen</span>'}</button></div>
      ${AUTOBILD[c.id] ? `<img class="cd-img" src="${AUTOBILD[c.id]}" alt="${esc(c.maker)} ${esc(c.name)}">` : ''}
      <div class="cd-big">${stat(fmt(c.ps), 'PS', 'Leistung', c.ps / best(x => x.ps))}${stat(fmt(e.peakTorque), 'Nm', 'Drehmoment', e.peakTorque / best(x => x.engine.peakTorque))}${stat(fmt(c.vmax), 'km/h', 'Spitze', c.vmax / best(x => x.vmax))}${stat(esc(String(c.z100).replace(/\s*s$/, '')), 's', '0 auf 100', fast / sek(c))}</div></div>
      <div class="cd-grid"><div class="cd-sec cd-kurve"><h4>Leistung und Drehmoment</h4><canvas class="cd-curve" width="1040" height="300"></canvas></div>`;
    for (const [title, items] of rows) {
      html += `<div class="cd-sec"><h4>${title}</h4><table>`;
      for (const it of items) if (it) html += `<tr><td>${esc(it[0])}</td><td>${esc(it[1])}</td></tr>`;
      html += '</table></div>';
    }
    html += `</div><p class="note">${esc(c.note || 'Herstellerangaben (gerundet). Getriebeübersetzungen und die genaue Form der Drehmomentkurve sind, wo nicht veröffentlicht, plausible Näherungen.')}</p>`;
    this.carDetail.innerHTML = html;
    this.carDetail.querySelector('.choose').onclick = () => this._chooseCar(c.id);
    this._drawCurve(this.carDetail.querySelector('.cd-curve'), c);
  }

  _drawCurve(cv, c) {
    const g = cv.getContext('2d'), W = Math.max(280, cv.clientWidth || 760), H = W < 520 ? 290 : 275, e = c.engine;
    cv.width = W * 2; cv.height = H * 2; g.scale(2, 2);   // scharf und in jeder Breite gleich große Schrift
    const pad = { l: 14, r: 62, t: W < 520 ? 54 : 32, b: 34 };   // oben Platz für die Beschriftung
    const maxR = e.limiter * 1.02;
    let maxT = 0, maxP = 0;
    const pts = [];
    for (let i = 0; i <= 120; i++) {
      const rpm = (e.kind === 'ev' ? 0 : e.idle) + (maxR - (e.kind === 'ev' ? 0 : e.idle)) * i / 120;
      const T = torqueAt(e, rpm), P = T * rpm * 2 * Math.PI / 60 / 1000;
      pts.push([rpm, T, P]); maxT = Math.max(maxT, T); maxP = Math.max(maxP, P);
    }
    maxT *= 1.1; maxP = Math.max(maxP, e.powerKW) * 1.1;
    const X = r => pad.l + (W - pad.l - pad.r) * r / maxR, YT = t => H - pad.b - (H - pad.t - pad.b) * t / maxT, YP = p => H - pad.b - (H - pad.t - pad.b) * p / maxP;
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.03)'; g.fillRect(pad.l, pad.t, W - pad.l - pad.r, H - pad.t - pad.b);
    g.font = `600 15px ${ZAHL}`; g.fillStyle = '#a4abad'; g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 1;
    const step = (maxR > 12000 ? 2000 : maxR > 3000 ? 1000 : 250) * (W < 520 ? 2 : 1);
    g.textAlign = 'center';
    for (let r = 0; r <= maxR; r += step) { g.beginPath(); g.moveTo(X(r), pad.t); g.lineTo(X(r), H - pad.b); g.stroke(); g.fillText(fmt(r), X(r), H - pad.b + 18); }
    if (e.kind !== 'ev') { g.fillStyle = 'rgba(255,60,50,0.12)'; g.fillRect(X(e.redline), pad.t, X(maxR) - X(e.redline), H - pad.t - pad.b); }
    const line = (fn, col) => { g.beginPath(); pts.forEach((p, i) => { const x = X(p[0]), y = fn(p); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.strokeStyle = col; g.lineWidth = 2.5; g.stroke(); };
    line(p => YT(p[1]), '#6fb1f5');
    line(p => YP(p[2]), '#ffcc00');
    g.textAlign = 'left'; g.fillStyle = '#6fb1f5'; g.fillText(`Drehmoment (max. ${fmt(e.peakTorque)} Nm)`, pad.l, 16);
    g.fillStyle = '#ffcc00'; g.fillText(`Leistung (max. ${fmt(e.powerKW)} kW)`, W < 520 ? pad.l : pad.l + 240, W < 520 ? 40 : 16);
    g.textAlign = 'right'; g.fillStyle = '#a4abad'; g.fillText('U/min', W - 6, H - pad.b + 18);
  }

  // ---------------- Ort
  _buildPlace() {
    const p = this.panes.place;
    const left = el('section', 'place-left card', p);
    el('h3', '', left, 'Ort suchen');
    if (OFFLINE) el('div', 'muted offline-note', left, `In dieser Fassung ist nur der Kartenausschnitt <b>${esc(OFFLINE.name)}</b> enthalten (${esc(OFFLINE.size)}). Die Suche findet Straßen und Orte darin.`);
    const row = el('div', 'search-row', left);
    this.searchIn = el('input', 'search', row); this.searchIn.placeholder = OFFLINE ? 'z. B. Jungfernstieg, Reeperbahn, Köhlbrandbrücke …' : 'z. B. Elbtunnel Hamburg, Stelvio, Alice Springs …';
    const sBtn = el('button', 'btn', row, 'Suchen');
    this.results = el('div', 'results', left);
    const go = () => this._search(this.searchIn.value.trim());
    sBtn.onclick = go;
    this.searchIn.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    el('h3', '', left, 'Koordinaten');
    const crow = el('div', 'search-row', left);
    this.coordIn = el('input', 'search', crow); this.coordIn.placeholder = 'Breite, Länge – z. B. 53.5652, 9.9088';
    const cBtn = el('button', 'btn', crow, 'Hinspringen');
    cBtn.onclick = () => {
      const m = this.coordIn.value.replace(/[°NnEe]/g, '').split(/[ ,;]+/).filter(Boolean).map(Number);
      if (m.length >= 2 && isFinite(m[0]) && isFinite(m[1]) && !inRegion(m[0], m[1])) this.app.toast('Diese Koordinaten liegen außerhalb des Kartenausschnitts ' + OFFLINE.name);
      else if (m.length >= 2 && isFinite(m[0]) && isFinite(m[1]) && Math.abs(m[0]) <= 85 && Math.abs(m[1]) <= 180) this._teleport({ name: `${m[0].toFixed(4)}, ${m[1].toFixed(4)}`, lat: m[0], lon: m[1], road: 'any' });
      else this.app.toast('Bitte Koordinaten als „Breite, Länge“ eingeben');
    };
    const mrow = el('div', 'map-row', left);
    const mBtn = el('button', 'btn big', mrow, OFFLINE ? icon('map') + '<span>Karte öffnen und Ort anklicken</span>' : icon('map') + '<span>Weltkarte öffnen und Ort anklicken</span>');
    mBtn.onclick = () => this.openMap();
    this.posInfo = el('div', 'pos-info', left);
    el('h3', '', left, 'Startrichtung');
    const hrow = el('div', 'seg', left);
    this.headingSel = 'auto';
    for (const [k, n] of [['auto', 'Automatisch'], ['0', 'Nord'], ['90', 'Ost'], ['180', 'Süd'], ['270', 'West']]) {
      const b = el('button', 'segb' + (k === 'auto' ? ' on' : ''), hrow, n);
      b.onclick = () => { this.headingSel = k; for (const x of hrow.children) x.classList.toggle('on', x === b); };
    }
    const right = el('div', 'place-right', p);
    el('h3', '', right, OFFLINE ? 'Startpunkte im Ausschnitt' : 'Bekannte Strecken');
    const grid = el('div', 'preset-grid', right);
    for (const pr of OFFLINE ? OFFLINE.presets : PRESETS) {
      const card = el('button', 'preset', grid);
      card.innerHTML = `<span class="rg${/^(A|E|M)\s?\d/.test(pr.region) ? ' schild' : ''}">${esc(pr.region)}</span><b>${esc(pr.name)}</b><span>${esc(pr.desc)}</span>`;
      card.onclick = () => this._teleport(pr);
    }
  }

  _refreshPlace() {
    const pos = this.app.position();
    this.posInfo.innerHTML = pos ? `Aktuelle Position: <b>${pos.lat.toFixed(5)}, ${pos.lon.toFixed(5)}</b>${pos.place ? ' · ' + esc(pos.place) : ''}` : '';
  }

  _teleport(place) {
    const p = { ...place };
    if (this.headingSel !== 'auto') p.heading = Number(this.headingSel);
    this.app.teleport(p);
  }

  // Offline: Straßen und Orte des Ausschnitts (aus den Vektorkacheln vorab gesammelt)
  async _searchOffline(q) {
    if (!this.places) {
      try { this.places = (await fetchData(OFFLINE.places)).map(([name, kind, lat, lon]) => ({ name, kind, lat, lon, key: normName(name) })); }
      catch (e) { return null; }
    }
    const words = normName(q).split(' ').filter(Boolean);
    if (!words.length) return [];
    const hits = [];
    for (const p of this.places) {
      let score = 0;
      for (const w of words) {
        const i = p.key.indexOf(w);
        if (i < 0) { score = -1; break; }
        score += i === 0 ? 3 : p.key[i - 1] === ' ' ? 2 : 1;
      }
      if (score > 0) hits.push({ p, score: score * 100 - p.key.length + (KIND_BONUS[p.kind.split(' ·')[0]] || 0) });
    }
    hits.sort((a, b) => b.score - a.score);
    return hits.slice(0, 10).map(h => h.p);
  }

  // Ortssuche: liefert Trefferliste oder wirft eine Fehlermeldung (Text)
  async _query(q, out) {
    let items = [];
    if (OFFLINE) {
      items = await this._searchOffline(q, out);
      if (items === null) throw new Error('Ortsliste konnte nicht geladen werden.');
      if (!items.length) throw new Error(`Nichts gefunden – die Suche kennt nur Straßen und Orte im Ausschnitt ${OFFLINE.name}.`);
      return items;
    }
    try {
      const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8&lang=de`);
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      items = j.features.map(f => {
        const pr = f.properties;
        const parts = [pr.name, pr.street, pr.city || pr.county, pr.state, pr.country].filter(Boolean);
        return { name: [...new Set(parts)].join(', '), lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], kind: pr.osm_value || pr.type };
      });
    } catch (e) {
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&accept-language=de&q=${encodeURIComponent(q)}`);
        const j = await r.json();
        items = j.map(x => ({ name: x.display_name, lat: +x.lat, lon: +x.lon, kind: x.type }));
      } catch (e2) { throw new Error('Suche nicht erreichbar. Bitte Karte oder Koordinaten verwenden.'); }
    }
    if (!items.length) throw new Error('Nichts gefunden.');
    return items;
  }

  async _search(q) {
    if (!q) return;
    this.results.innerHTML = '<div class="muted">Suche …</div>';
    let items;
    try { items = await this._query(q, this.results); } catch (e) { this.results.innerHTML = `<div class="muted">${esc(e.message)}</div>`; return; }
    this.results.innerHTML = '';
    for (const it of items) {
      const row = el('div', 'result-row', this.results);
      const b = el('button', 'result', row, `<b>${esc(it.name)}</b><span>${esc(it.kind || '')} · ${it.lat.toFixed(4)}, ${it.lon.toFixed(4)}</span>`);
      b.onclick = () => this._teleport({ name: it.name, lat: it.lat, lon: it.lon, road: 'any' });
      const nb = el('button', 'btn small navi-pick', row, icon('nav') + '<span>Navi</span>');
      nb.title = 'Als Navi-Ziel setzen (Route vom aktuellen Standort)';
      nb.onclick = () => this._naviTo(it);
    }
  }

  // ---------------- Navi
  _buildNavi() {
    const p = this.panes.navi;
    const N = this.app.navi;
    const left = el('section', 'place-left card', p);
    el('h3', '', left, 'Ziel suchen');
    if (OFFLINE) el('div', 'muted offline-note', left, `Ziele sind nur im Kartenausschnitt <b>${esc(OFFLINE.name)}</b> möglich.`);
    const row = el('div', 'search-row', left);
    this.naviIn = el('input', 'search', row);
    this.naviIn.placeholder = OFFLINE ? 'z. B. Elbphilharmonie, Altona, Hafenstraße …' : 'z. B. Brandenburger Tor, Hamburg Hauptbahnhof, Nürburgring …';
    const sBtn = el('button', 'btn', row, 'Suchen');
    this.naviRes = el('div', 'results', left);
    const go = async () => {
      const q = this.naviIn.value.trim();
      if (!q) return;
      this.naviRes.innerHTML = '<div class="muted">Suche …</div>';
      let items;
      try { items = await this._query(q); } catch (e) { this.naviRes.innerHTML = `<div class="muted">${esc(e.message)}</div>`; return; }
      this.naviRes.innerHTML = '';
      for (const it of items) {
        const b = el('button', 'result', this.naviRes, `<b>${esc(it.name)}</b><span>${esc(it.kind || '')} · ${it.lat.toFixed(4)}, ${it.lon.toFixed(4)}</span>`);
        b.onclick = () => this._naviTo(it);
      }
    };
    sBtn.onclick = go;
    this.naviIn.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    const mrow = el('div', 'map-row', left);
    const mb = el('button', 'btn big', mrow, icon('map') + '<span>Ziel auf der Karte wählen</span>');
    mb.onclick = () => this.openMap('navi');
    el('h3', '', left, 'Letzte Ziele');
    this.naviRecent = el('div', 'results', left);
    const right = el('section', 'place-right card', p);
    el('h3', '', right, 'Route');
    this.naviStatus = el('div', 'navi-status', right);
    el('h3', '', right, 'Optionen');
    const chk = (key, title, hint) => {
      const r = el('label', 'chk', right);
      const i = el('input', '', r); i.type = 'checkbox';
      el('span', '', r, title + (hint ? `<small>${hint}</small>` : ''));
      i.onchange = () => N.setOption(key, i.checked);
      (this._naviChk || (this._naviChk = [])).push(() => { i.checked = !!N.cfg[key]; });
    };
    chk('voice', 'Sprachansagen', 'Deutsche Stimme des Browsers · Taste ^ wiederholt die Ansage');
    chk('ribbon', 'Route auf der Straße anzeigen', 'Leuchtendes Band mit Pfeilen vor dem Auto');
    chk('avoidMotorways', 'Autobahnen meiden');
    el('p', 'note', right, 'Die Route wird direkt aus den OpenStreetMap-Kartendaten berechnet (Einbahnstraßen und Abbiegen inklusive). Nah am Auto wird mit allen Straßen gerechnet, weiter weg mit den Hauptstraßen; unterwegs wird laufend verfeinert. Weicht man ab, wird automatisch neu berechnet. Taste Tab öffnet dieses Menü.');
    N.onChange = () => { if (this.isOpen && this.tab === 'navi') this._refreshNavi(); };
  }

  _naviTo(it, fromMap) {
    const ok = this.app.navi.setDestination({ name: it.name, lat: it.lat, lon: it.lon });
    if (!ok) return;
    if (this.app.started) {
      if (this.isOpen) this.app.closeMenu();
      else if (fromMap) this.app.resumeFromMap();
    } else if (this.isOpen) this.show('navi');
    else this.app.openMenu('navi');
  }

  _refreshNavi() {
    const N = this.app.navi;
    for (const f of this._naviChk || []) f();
    const st = this.naviStatus;
    st.innerHTML = '';
    if (!N.dest) el('div', 'muted', st, 'Kein Ziel gesetzt. Suche links ein Ziel, wähle es auf der Karte oder nimm ein letztes Ziel.');
    else {
      el('div', 'nv-dest', st, '<b>' + esc(N.dest.name) + '</b>');
      const info = N.hudInfo(this.app.time.hour, this.app.time.scale);
      const route = !!(N.R && info && info.next);
      if (route) {
        const h = Math.floor(info.eta), m = Math.floor((info.eta - h) * 60);
        el('div', 'nv-sum', st, `${fmtDist(info.remain)} · ${fmtDur(info.time)} · Ankunft ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` + (N.R.via && N.R.via.length ? ` · über ${esc(N.R.via.join(', '))}` : ''));
      } else el('div', 'muted' + (N.status === 'error' ? ' err' : ''), st, esc(info ? info.msg : N.msg));
      const brow = el('div', 'seg', st);
      const del = el('button', 'segb del', brow, icon('x') + '<span>Ziel löschen</span>');
      del.title = 'Navi-Ziel und Route entfernen (während der Fahrt: ✕ in der Navi-Anzeige oder Taste Entf)';
      del.onclick = () => this.app.clearNavi();
      if (N.status === 'error' || N.status === 'active') {
        const again = el('button', 'segb', brow, 'Neu berechnen');
        again.onclick = () => { N.setDestination({ ...N.dest }); };
      }
      if (route) {
        const list = el('ol', 'nv-steps', st);
        const R = N.R;
        let k = 0;
        if (N.turnAround) { el('li', '', list, '<span>jetzt</span>Bitte wenden'); k++; }
        for (let i = N.mi; i < R.man.length && k < 14; i++, k++) {
          const mm = R.man[i];
          el('li', '', list, `<span>${fmtDist(Math.max(0, mm.d - N.pd))}</span>${esc(mm.text)}`);
        }
      }
    }
    this.naviRecent.innerHTML = '';
    if (!N.cfg.recent.length) el('div', 'muted', this.naviRecent, 'Noch keine Ziele.');
    N.cfg.recent.forEach((r, i) => {
      const row = el('div', 'result-row', this.naviRecent);
      const b = el('button', 'result', row, `<b>${esc(r.name)}</b><span>${r.lat.toFixed(4)}, ${r.lon.toFixed(4)}</span>`);
      b.onclick = () => this._naviTo(r);
      const x = el('button', 'btn small only', row, icon('x'));
      x.title = 'Aus der Liste entfernen';
      x.onclick = () => N.removeRecent(i);
    });
  }

  // Aktive Route als Linie auf der Weltkarte
  _drawRouteOnMap() {
    const map = this.map, R = this.app.navi.R;
    if (!map) return;
    const apply = () => {
      const coords = [];
      if (R) {
        const n = R.pts.length / 2, step = Math.max(1, Math.floor(n / 3000));
        for (let i = 0; i < n; i += step) { const ll = mercToLonLat(R.pts[i * 2], R.pts[i * 2 + 1]); coords.push([ll.lon, ll.lat]); }
        const ll = mercToLonLat(R.pts[n * 2 - 2], R.pts[n * 2 - 1]); coords.push([ll.lon, ll.lat]);
      }
      const data = { type: 'Feature', geometry: { type: 'LineString', coordinates: coords.length > 1 ? coords : [[0, 0], [0, 0]] }, properties: {} };
      if (map.getSource('navi-route')) map.getSource('navi-route').setData(data);
      else {
        map.addSource('navi-route', { type: 'geojson', data });
        map.addLayer({ id: 'navi-route-casing', type: 'line', source: 'navi-route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#0b3a66', 'line-width': 9 } });
        map.addLayer({ id: 'navi-route', type: 'line', source: 'navi-route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#3fb5ff', 'line-width': 5 } });
      }
      map.setLayoutProperty('navi-route', 'visibility', R ? 'visible' : 'none');
      map.setLayoutProperty('navi-route-casing', 'visibility', R ? 'visible' : 'none');
      if (!this.destMarker) {   // Zielfahne (eigenes Element, unterscheidet sich von der roten Wagenmarkierung)
        const flag = document.createElement('div');
        flag.className = 'map-flag'; flag.title = 'Navi-Ziel';
        this.destMarker = new maplibregl.Marker({ element: flag, anchor: 'bottom-left' });
      }
      const D = this.app.navi.dest;
      if (D) this.destMarker.setLngLat([D.lon, D.lat]).addTo(map); else this.destMarker.remove();
    };
    try { if (map.isStyleLoaded()) apply(); else map.once('load', apply); } catch (e) { void e; }
  }

  // Weltkarte (MapLibre GL, wird bei Bedarf nachgeladen)
  async openMap(mode) {
    if (!this.mapModal) {
      const m = this.mapModal = el('div', 'map-modal', document.body);
      const bar = el('div', 'map-bar', m);
      this.mapTitle = el('span', 'map-title', bar, 'Klicke auf eine Straße, um dorthin zu springen');
      this.mapGo = el('button', 'btn primary', bar, 'Hierhin teleportieren');
      this.mapGo.disabled = true;
      this.mapNavi = el('button', 'btn', bar, icon('nav') + '<span>Als Navi-Ziel</span>');
      this.mapNavi.disabled = true;
      this.mapNavi.onclick = () => { if (this.mapPick) { m.style.display = 'none'; this._naviTo(this.mapPick, true); } };
      this.mapDel = el('button', 'btn del', bar, icon('x') + '<span>Navi-Ziel löschen</span>');
      this.mapDel.title = 'Navi-Ziel und Route entfernen';
      this.mapDel.onclick = () => { this.app.clearNavi(); this._drawRouteOnMap(); this.mapDel.style.display = 'none'; };
      const close = el('button', 'btn', bar, 'Schließen');
      close.onclick = () => { m.style.display = 'none'; if (!this.isOpen) this.app.resumeFromMap(); };
      this.mapEl = el('div', 'map-canvas', m);
      this.mapGo.onclick = () => { if (this.mapPick) { m.style.display = 'none'; this._teleport({ ...this.mapPick, road: 'any' }); } };
    }
    this.mapModal.style.display = '';
    this.setOnline(this.app.battle && this.app.battle.active);
    this.mapDel.style.display = this.app.navi.dest && !this.app.naviLocked() ? '' : 'none';
    // Online (Open World): kein Teleport, dafür Mitspieler und ihre Ziele auf der Karte
    this.mapGo.style.display = this.online ? 'none' : '';
    this.mapTitle.textContent = this.online && this.app.battle.race.phase === 'hide' ? 'Spielgebiet: der helle Kreis – Mitspieler siehst du nur, wenn alle angezeigt werden'
      : this.online ? 'Klicke auf dein Ziel und wähle „Als Navi-Ziel“ – Mitspieler (●) und ihre Ziele (⚑) sind markiert'
      : mode === 'navi' ? 'Klicke auf dein Ziel und wähle „Als Navi-Ziel“' : 'Klicke auf eine Straße, um dorthin zu springen (oder setze sie als Navi-Ziel)';
    this.mapNavi.classList.toggle('primary', mode === 'navi' || this.online);
    this.mapGo.classList.toggle('primary', mode !== 'navi');
    clearInterval(this._fmT);
    this._fmT = setInterval(() => this._syncFriendsOnMap(), 1000);
    const pos = this.app.position();
    try {
      this.mapGo.textContent = this.app.started ? 'Hierhin teleportieren' : 'Hier losfahren';
      if (!this.map) {
        const ml = maplibregl;
        if (OFFLINE) {
          // Offline: vorab gerenderte Übersichtskarte des Ausschnitts als Bildquelle
          const b = OFFLINE.map.bbox, c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
          const style = {
            version: 8,
            sources: { karte: { type: 'image', url: hasPack() ? URL.createObjectURL(packBlob(OFFLINE.map.url, 'image/webp')) : absPath(OFFLINE.map.url), coordinates: [[b[0], b[3]], [b[2], b[3]], [b[2], b[1]], [b[0], b[1]]] } },
            layers: [{ id: 'grund', type: 'background', paint: { 'background-color': '#c9d3d6' } }, { id: 'karte', type: 'raster', source: 'karte', paint: { 'raster-fade-duration': 0 } }],
          };
          this.map = new ml.Map({
            container: this.mapEl, style, center: pos ? [pos.lon, pos.lat] : c, zoom: 12.5, minZoom: 10.5, maxZoom: 16.5,
            maxBounds: [[b[0] - 0.05, b[1] - 0.03], [b[2] + 0.05, b[3] + 0.03]],
            attributionControl: { compact: true, customAttribution: '© OpenStreetMap-Mitwirkende · OpenFreeMap / OpenMapTiles' },
          });
        } else this.map = new ml.Map({ container: this.mapEl, style: 'https://tiles.openfreemap.org/styles/liberty', center: pos ? [pos.lon, pos.lat] : [9.9, 53.55], zoom: pos ? 12 : 4, attributionControl: { compact: true } });
        this.map.addControl(new ml.NavigationControl(), 'top-right');
        this.carMarker = new ml.Marker({ color: '#ff3b30' });
        this.pickMarker = new ml.Marker({ color: '#36c5ff' });
        this.map.on('click', (ev) => {
          if (!inRegion(ev.lngLat.lat, ev.lngLat.lng)) { this.app.toast('Dieser Punkt liegt außerhalb des Kartenausschnitts'); return; }
          this.mapPick = { lat: ev.lngLat.lat, lon: ev.lngLat.lng, name: `${ev.lngLat.lat.toFixed(4)}, ${ev.lngLat.lng.toFixed(4)}` };
          this.pickMarker.setLngLat(ev.lngLat).addTo(this.map);
          this.mapGo.disabled = false; this.mapNavi.disabled = false;
        });
        this.map.on('dblclick', (ev) => { ev.preventDefault(); if (!this.online) this.mapGo.onclick(); });
      } else {
        this.map.resize();
        if (pos) this.map.jumpTo({ center: [pos.lon, pos.lat], zoom: Math.max(this.map.getZoom(), OFFLINE ? 12.5 : 11) });
      }
      if (pos) this.carMarker.setLngLat([pos.lon, pos.lat]).addTo(this.map);
      this._drawRouteOnMap();
      this._syncFriendsOnMap();
    } catch (e) {
      this.mapEl.innerHTML = '<div class="map-err">Die Karte konnte nicht geladen werden (keine Internetverbindung zu openfreemap.org?).<br>Bitte die Ortssuche oder Koordinaten im Menü verwenden.</div>';
    }
  }

  // ---------------- Zeit & Verkehr
  _buildTime() {
    const p = this.panes.time, L = el('div', 'col', p), R = el('div', 'col', p);
    const card = (parent, title) => { const c = el('section', 'card', parent); el('h3', '', c, title); return c; };
    const range = (parent, title, min, max, step, set) => {
      const lab = el('label', 'lbl', parent, `<span>${title}</span>`); const out = el('b', '', lab);
      const i = el('input', 'slider', lab); Object.assign(i, { type: 'range', min, max, step });
      i.oninput = () => { set(+i.value); this._refreshTime(); }; i._out = out; return i;
    };
    // Schalterzeile (ganze Zeile klickbar); an/aus zeigt die Klasse „on“
    const sw = (parent, title, hint, fn) => { const b = el('button', 'switch', parent, `<span><b>${title}</b><small>${hint}</small></span><i></i>`); b.onclick = () => { fn(); this._refreshTime(); }; return b; };
    const t = card(L, 'Uhrzeit (Ortszeit)');
    this.timeBig = el('div', 'time-big', t);
    this.timeSl = el('input', 'slider', t); Object.assign(this.timeSl, { type: 'range', min: 0, max: 1439, step: 5 }); this.timeSl.setAttribute('aria-label', 'Uhrzeit');
    this.timeSl.oninput = () => { this.app.setTime({ hour: this.timeSl.value / 60 }); this._refreshTime(); };
    const qrow = el('div', 'seg', t);
    for (const [h, n] of [[6, 'Morgen'], [8, 'Berufsverkehr'], [12.5, 'Mittag'], [17, 'Feierabend'], [20.8, 'Dämmerung'], [23.5, 'Nacht']]) {
      const b = el('button', 'segb', qrow, n); b.onclick = () => { this.app.setTime({ hour: h }); this._refreshTime(); };
    }
    const d = card(L, 'Datum und Zeitraffer');
    this.dayRow = el('div', 'seg days', d);
    this.dayBtns = WEEKDAYS.map((w, i) => { const b = el('button', 'segb', this.dayRow, w.slice(0, 2)); b.title = w; b.onclick = () => { this.app.setTime({ weekday: i }); this._refreshTime(); }; return b; });
    const drow = el('div', 'search-row', d);
    this.dateIn = el('input', 'search', drow); this.dateIn.type = 'date'; this.dateIn.setAttribute('aria-label', 'Datum');
    this.dateIn.onchange = () => { if (this.dateIn.value) { this.app.setTime({ date: this.dateIn.value }); this._refreshTime(); } };
    const nowB = el('button', 'btn', drow, 'Jetzt'); nowB.title = 'Echte Uhrzeit und echtes Datum'; nowB.onclick = () => { this.app.setTime({ now: true }); this._refreshTime(); };
    el('div', 'muted', d, 'Das Datum bestimmt Sonnenstand und Jahreszeit.');
    this.speedRow = el('div', 'seg', d);
    this.speedBtns = [[0, 'Angehalten'], [1, 'Echtzeit'], [10, '×10'], [60, '×60'], [600, '×600']].map(([s, n]) => {
      const b = el('button', 'segb', this.speedRow, n); b.onclick = () => { this.app.setTime({ timeScale: s }); this._refreshTime(); }; b.dataset.s = s; return b;
    });
    const w = card(L, 'Wetter im Spiel');
    this.wxRow = el('div', 'seg', w);
    this.wxBtns = WEATHER_CHOICES.map(([k, n]) => {
      const b = el('button', 'segb', this.wxRow, WX_ICON[k] ? icon(WX_ICON[k]) + `<span>${esc(n)}</span>` : n); b.onclick = () => { this.app.setWeather(k); this._refreshTime(); }; b.dataset.k = k; return b;
    });

    const v = card(R, 'Auf der Straße');
    this.trafficBtn = sw(v, 'Verkehr', 'Taste T schaltet ihn jederzeit an und aus', () => this.app.setTraffic({ enabled: !this.app.traffic.enabled }));
    this.densSl = range(v, 'Verkehrsdichte', 0.1, 2.5, 0.05, (x) => this.app.setTraffic({ density: x }));
    this.maxSl = range(v, 'Höchstens gleichzeitig', 20, 220, 10, (x) => this.app.setTraffic({ max: x }));
    const o = card(R, 'Bahn, Luft und Wasser');
    this.transitBtn = sw(o, 'Bahnen und Busse', 'S-, U- und Straßenbahn, Regional- und Fernzüge auf den echten Gleisen', () => this.app.setTransit({ enabled: !this.app.transit.enabled }));
    this.tdensSl = range(o, 'Fahrplandichte', 0.2, 2.5, 0.1, (x) => this.app.setTransit({ density: x }));
    this.flugBtn = sw(o, 'Flugverkehr', 'Flugzeuge in Originalgröße auf den echten Flughäfen', () => this.app.setFlug(!this.app.luft.enabled));
    this.schiffBtn = sw(o, 'Schiffsverkehr', 'Container-, Kreuzfahrt- und Binnenschiffe und Fähren', () => this.app.setSchiffe(!this.app.schiffe.enabled));
    const f = card(R, 'Gerade unterwegs');
    this.trafficInfo = el('div', 'traffic-info', f);
  }

  _refreshTime() {
    const t = this.app.timeInfo();
    const h = Math.floor(t.hour), m = Math.round((t.hour - h) * 60) % 60;
    this.timeBig.innerHTML = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} <small>${WEEKDAYS[t.weekday]}, ${t.dateText}${t.tzText ? ' · ' + t.tzText : ''}</small>`;
    this.timeSl.value = Math.round(t.hour * 60);
    this.dayBtns.forEach((b, i) => b.classList.toggle('on', i === t.weekday));
    this.dateIn.value = t.dateISO;
    this.speedBtns.forEach(b => b.classList.toggle('on', +b.dataset.s === t.timeScale));
    this.wxBtns.forEach(b => b.classList.toggle('on', b.dataset.k === this.app.weather));
    const tr = this.app.traffic;
    const ts = this.app.transit, set = (i, v, text) => { i.value = v; i._out.textContent = text; };
    for (const [b, on] of [[this.trafficBtn, tr.enabled], [this.transitBtn, ts.enabled], [this.flugBtn, this.app.luft.enabled], [this.schiffBtn, this.app.schiffe.enabled]]) { b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    set(this.densSl, tr.density, '×' + fmt(tr.density, 2)); set(this.maxSl, tr.maxVehicles, `${tr.maxVehicles} Fahrzeuge`); set(this.tdensSl, ts.density, '×' + fmt(ts.density, 1));
    const f = this.app.trafficFactors();
    const pct = (x) => Math.round(x * 100) + ' %';
    let txt = `<div><span>Pkw-Aufkommen jetzt</span><b>${pct(f.car)}</b></div><div><span>Lkw-Aufkommen jetzt</span><b>${pct(f.truck)}</b></div>`;
    txt += `<div><span>Züge/Bahnen in der Nähe</span><b>${ts.enabled ? ts.trains.length : 0}</b></div>`;
    const notes = [];
    if (f.sundayBan) notes.push('Sonntagsfahrverbot: kaum Lkw auf den Autobahnen (ab 22 Uhr wieder mehr).');
    if (t.weekday === 5) notes.push('Samstag: weniger Lkw, Freizeitverkehr ab dem Vormittag.');
    if (t.weekday === 4) notes.push('Freitag: starker Nachmittags- und Heimreiseverkehr.');
    if (t.weekday < 5 && ((t.hour > 6.5 && t.hour < 9) || (t.hour > 16 && t.hour < 18.5))) notes.push('Berufsverkehr: hohe Dichte in Städten und auf Autobahnen.');
    if (t.hour < 5 || t.hour > 22.5) notes.push('Nachts: wenig Pkw, Lkw-Anteil auf Autobahnen relativ hoch.');
    notes.push('In Städten fahren deutlich mehr Fahrzeuge als auf dem Land.');
    txt += '<ul>' + notes.map(n => `<li>${esc(n)}</li>`).join('') + '</ul>';
    this.trafficInfo.innerHTML = txt; fuelle(this.panes.time);
  }

  // ---------------- Einstellungen
  _buildSettings() {
    const p = this.panes.settings, L = el('div', 'col', p), R = el('div', 'col', p);
    this._upd = [];
    const card = (parent, title) => { const c = el('section', 'card', parent); if (title) el('h3', '', c, title); return c; };
    const seg = (parent, title, key, opts) => {
      el('div', 'lbl', parent, `<span>${title}</span>`);
      const row = el('div', 'seg eq', parent);
      const btns = opts.map(([v, n]) => { const b = el('button', 'segb', row, n); b.onclick = () => { this.app.applySettings({ [key]: v }); upd(); }; b.dataset.v = JSON.stringify(v); return b; });
      const upd = () => btns.forEach(b => b.classList.toggle('on', b.dataset.v === JSON.stringify(this.app.settings[key])));
      upd(); this._upd.push(upd);
    };
    const chk = (parent, title, key, hint) => {
      const row = el('label', 'chk', parent);
      const i = el('input', '', row); i.type = 'checkbox';
      el('span', '', row, title + (hint ? `<small>${hint}</small>` : ''));
      i.onchange = () => this.app.applySettings({ [key]: i.checked });
      this._upd.push(() => { i.checked = !!this.app.settings[key]; });
    };
    const slider = (parent, title, key, min, max, step, show) => {
      const lab = el('label', 'lbl', parent, `<span>${title}</span>`), out = el('b', '', lab);
      const i = el('input', 'slider', lab); Object.assign(i, { type: 'range', min, max, step });
      const upd = () => { i.value = this.app.settings[key]; out.textContent = show(this.app.settings[key]); };
      i.oninput = () => { this.app.applySettings({ [key]: +i.value }); upd(); };
      upd(); this._upd.push(upd);
    };
    // Performance-Modus: ein Schalter für schwache PCs (holt beim Ausschalten die vorherigen Werte zurück)
    const A = card(L); A.classList.add('perfbox');
    chk(A, 'Performance-Modus', 'perf', 'Ein Schalter für flüssiges Fahren: Grafik „Minimal“, Sichtweite nah, 75 % Auflösung, keine Schatten und Kino-Effekte, weniger Verkehr, Himmel sparsamer, ohne Kantenglättung (ab dem nächsten Start). Bäume bleiben an. Ausschalten holt deine vorherigen Einstellungen zurück.');
    const G = card(L, 'Grafik');
    seg(G, 'Qualität', 'quality', [['minimal', 'Minimal'], ['sparsam', 'Sparsam'], ['low', 'Niedrig'], ['medium', 'Mittel'], ['high', 'Hoch'], ['ultra', 'Ultra']]);
    seg(G, 'Sichtweite', 'radius', [[1, 'Nah<small>2 km</small>'], [2, 'Mittel<small>4 km</small>'], [3, 'Weit<small>6 km</small>'], [4, 'Sehr weit<small>7 km</small>'], [6, 'Extrem<small>10 km</small>']]);
    el('div', 'muted', G, 'Ab einigen Kilometern wird nur noch Gelände und große Bebauung gezeichnet – das spart viel Leistung.');
    slider(G, 'Auflösung (Höchstwert)', 'renderScale', 0.5, 1, 0.05, v => Math.round(v * 100) + ' %');
    chk(G, 'Auflösung automatisch anpassen', 'autoRes', 'Sinkt die Bildrate, wird die Auflösung kurz gesenkt – so bleibt das Spiel flüssig');
    chk(G, 'Schatten', 'shadows');
    chk(G, 'Kino-Effekte', 'fx', 'Leuchten, Lichtstrahlen, Dunst und Filmlook – auf schwachen Rechnern ausschalten');
    const W = card(L, 'Welt');
    chk(W, 'Bäume, Büsche und Gras', 'trees');
    chk(W, 'Geparkte Autos', 'parked', 'Am Straßenrand und auf Parkplätzen – lassen sich wegschieben');
    chk(W, 'Fußgänger', 'peds', 'Auf Gehwegen, Fußwegen und Plätzen – nie auf der Fahrbahn');
    if (!OFFLINE || OFFLINE.osm) chk(W, 'Windräder, Einzelbäume und Hecken laden', 'osm', OFFLINE ? 'Zusatzdaten aus OpenStreetMap (im Ausschnitt enthalten)' : 'Zusatzdaten aus OpenStreetMap (Overpass-API)');
    else el('div', 'muted', W, 'Windräder, Einzelbäume und Hecken (OpenStreetMap/Overpass) sind in dieser Offline-Fassung nicht enthalten.');
    const H = card(R, 'Fahren');
    seg(H, 'Getriebe', 'gearbox', [['auto', 'Automatik'], ['manual', 'Manuell (E/Q)']]);
    chk(H, 'Traktionskontrolle (TC)', 'tc', 'Taste J');
    chk(H, 'Stabilitätskontrolle (ESP)', 'esc', 'Taste X');
    chk(H, 'Antiblockiersystem (ABS)', 'abs', 'Taste I');
    chk(H, 'Leitplanken auf Autobahnen', 'rails', 'Man kann die Autobahn nicht seitlich verlassen – die Planke lenkt um, ohne zu bremsen');
    chk(H, 'Kollision mit Gebäuden', 'collide');
    const D = card(R, 'Anzeige');
    seg(D, 'Einheit', 'units', [['kmh', 'km/h'], ['mph', 'mph']]);
    slider(D, 'Sichtfeld', 'fov', 50, 85, 1, v => v + '°');
    chk(D, 'Anzeigen im Spiel (HUD)', 'hud', 'Taste O');
    chk(D, 'Nachtmodus', 'night', 'Weltkarte und Minikarte dunkel – angenehmer bei Nacht');
    slider(D, 'Augenschoner (Blaufilter)', 'eyeFilter', 0, 70, 5, v => v ? v + ' %' : 'aus');
    el('div', 'muted', D, 'Legt einen warmen Schleier über das Bild und senkt den Blauanteil.');
    const T = card(R, 'Ton');
    slider(T, 'Lautstärke', 'volume', 0, 1, 0.05, v => Math.round(v * 100) + ' %');
  }

  refreshSettings() { if (this._upd) { for (const f of this._upd) f(); fuelle(this.panes.settings); } }

  // ---------------- Steuerung
  _buildKeys() {
    const p = this.panes.keys;
    const gruppen = [
      ['Fahren', [['W ↑', 'Gas'], ['S ↓', 'Bremse, im Stand halten für rückwärts'], ['A D ← →', 'Lenken'], ['Leertaste', 'Handbremse (Formel 1: Überholmodus)'], [',', 'NO₂-Boost, solange gehalten (lädt in 10 s, reicht 30 s)'], ['R', 'Zurück auf die Straße'], ['H', 'Hupe (Formel 1: ERS an/aus)'], ['L', 'Licht']]],
      ['Getriebe und Assistenten', [['G', 'Automatik oder manuell'], ['E Shift', 'Hochschalten (manuell)'], ['Q Strg', 'Herunterschalten (manuell)'], ['J', 'Traktionskontrolle (TC)'], ['X', 'Schleuderschutz (ESP)'], ['I', 'Antiblockiersystem (ABS)'], ['V', 'Begrenzer setzen oder aus (realistischer Modus: folgt den Schildern)']]],
      ['Karte und Navi', [['M', 'Weltkarte – überallhin springen'], ['Tab', 'Navi: Ziel, Route, Wegbeschreibung'], ['^', 'Navi-Ansage wiederholen'], ['Entf', 'Navi-Ziel löschen']]],
      ['Kamera', [['C 1–5', 'Kamera wechseln'], ['B', 'Nach hinten schauen'], ['Maus ziehen', 'Umschauen'], ['Mausrad', 'Zoom']]],
      ['Welt', [['Z', 'Schnellmenü Zeit & Verkehr'], ['N', 'Zeitraffer umschalten'], ['T', 'Verkehr an/aus'], ['Enter', 'Realistischer Modus: tanken, bezahlen, Pannenhilfe, Weg zur Tankstelle']]],
      ['Spiel', [['Esc P', 'Menü (Pause)'], ['Strg+S', 'Schnellspeichern'], ['U', 'km/h oder mph'], ['K', 'Ton an/aus'], ['O', 'Anzeigen ein/aus'], ['F', 'Vollbild']]],
      ['Controller', [['RT LT', 'Gas und Bremse'], ['Linker Stick', 'Lenken'], ['Rechter Stick', 'Umschauen'], ['A', 'Handbremse'], ['RB LB', 'Hoch- und herunterschalten'], ['Y', 'Kamera'], ['B', 'Zurück auf die Straße'], ['Start', 'Menü'], ['Select', 'Karte'], ['Steuerkreuz ◀ ▶', 'Tanken und bezahlen (realistischer Modus)']]],
      ['Controller im Menü', [['Stick, Steuerkreuz', 'Auswählen'], ['A', 'Bestätigen'], ['B', 'Zurück']]],
    ];
    // Wörter, die zusammen eine Taste sind, bleiben zusammen; sonst trennt ein Leerzeichen zwei Tasten
    const GANZ = /^(Maus ziehen|(Linker|Rechter) Stick|Stick, Steuerkreuz|Steuerkreuz ◀ ▶)$/;
    for (const [title, rows] of gruppen) {
      const c = el('section', 'card', p); el('h3', '', c, title); const dl = el('dl', 'keys', c);
      for (const [k, d] of rows) el('div', '', dl, `<dt>${(GANZ.test(k) ? [k] : k.split(' ')).map(x => `<kbd>${esc(x)}</kbd>`).join('')}</dt><dd>${esc(d)}</dd>`);
    }
  }
}

