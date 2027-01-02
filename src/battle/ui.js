// Battle-Oberfläche: Verbinden, Lobby (Spieler, Strecke, Chat), Rennmenü, Ergebnis; dazu die Rennanzeige
// im Spiel (Zeit, Platz, Rangliste) und der große Countdown. Fremde Texte immer als textContent.
import { label, plain } from '../ui/icons.js';
import { COLORS } from './protocol.js';
import { CARS, carById } from '../vehicles/specs.js';
import { fmtDist, fmtDur } from '../navi/icons.js';
import { OFFLINE } from '../offline.js';
import { TIMES, WEATHER, DISTS, startPlaces, fmtTime, airDist } from './common.js';
import { AREAS, mmss } from './hide.js';

const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) label(e, text); if (parent) parent.appendChild(e); return e; };
const opt = (sel, value, text) => { const o = el('option', '', sel, text); o.value = value; return o; };
const HYPER = CARS.filter(c => !c.truck);

// In die Zwischenablage. Ohne sichere Verbindung (http im WLAN) gibt es navigator.clipboard nicht → Ersatzweg
async function copyText(text) {
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; } } catch (e) { void e; }
  try {
    const ta = el('textarea', '', document.body);
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) { return false; }
}
const PH_TEXT = { lobby: 'Lobby', grid: 'Startaufstellung', go: 'Rennen läuft', res: 'Ergebnis', free: 'Open World läuft', hide: 'Verstecken läuft' };

export class BattleUI {
  constructor(B) {
    this.B = B; this.app = B.app;
    this.isOpen = false; this.view = null;
    const root = this.root = el('div', 'battle', document.body);
    root.style.display = 'none';
    const head = el('div', 'bt-head', root);
    el('div', 'logo', head).innerHTML = '<span class="schild">Battle</span><small>Online mit Freunden: Rennen, Open World, Verstecken</small>';
    this.status = el('div', 'bt-status', head);
    const exit = el('button', 'btn', head, '✕ Battle beenden');
    exit.title = 'Zurück zur freien Fahrt (dein Spielstand dort bleibt erhalten)';
    exit.onclick = () => B.exit();
    const body = this.body = el('div', 'bt-body', root);
    this.views = {}; this._chatBoxes = [];
    for (const v of ['connect', 'lobby', 'race', 'results', 'free', 'hide']) this.views[v] = el('div', 'bt-view bt-' + v, body);
    this._buildConnect(); this._buildLobby(); this._buildRace(); this._buildResults(); this._buildFree(); this._buildHide();
    // Anzeige im Spiel
    this.hudEl = el('div', 'bt-hud', document.body);
    this.hudEl.style.display = 'none';
    this.hTime = el('div', 'bt-time', this.hudEl);
    this.hPos = el('div', 'bt-pos', this.hudEl);
    this.hBoard = el('div', 'bt-board', this.hudEl);
    this.countEl = el('div', 'bt-count', document.body);
    this.countEl.style.display = 'none';
    // Versteckspiel: Auslosung, große Meldungen, Warnung am Rand des Spielgebiets
    this.lotEl = el('div', 'bt-lot', document.body); el('small', '', this.lotEl, '🎲 Wer sucht?'); this.lotName = el('b', '', this.lotEl); this.lotSub = el('span', '', this.lotEl);
    this.annEl = el('div', 'bt-ann', document.body); this.annT = el('b', '', this.annEl); this.annS = el('span', '', this.annEl);
    this.warnEl = el('div', 'bt-warn', document.body);
    for (const e of [this.lotEl, this.annEl, this.warnEl]) e.style.display = 'none';
  }

  open(view) {
    this.isOpen = true; this.root.style.display = '';
    if (view !== this.view) this.body.scrollTop = 0;   // neue Ansicht beginnt oben (nicht an der Stelle der vorigen)
    this.view = view;
    for (const k in this.views) this.views[k].style.display = k === view ? '' : 'none';
    this.refresh(true);
  }
  close() { this.isOpen = false; this.root.style.display = 'none'; }
  error(msg) { this.errEl.textContent = msg || ''; }
  prefillJoin(code) { if (code) { this.codeIn.value = code.toUpperCase(); this.error('Raumcode aus dem Einladungslink übernommen – Name eintragen und „Beitreten“ drücken.'); } }

  // ------------------------------------------------------------ Verbinden
  _buildConnect() {
    const B = this.B, v = this.views.connect;
    const me = el('div', 'bt-card', v);
    el('h3', '', me, 'Dein Fahrer');
    this.nameIn = el('input', 'search', me); this.nameIn.placeholder = 'Dein Name'; this.nameIn.maxLength = 16;
    this.nameIn.oninput = () => B.setName(this.nameIn.value);
    el('div', 'lbl', me, 'Farbe');
    this.colRow = el('div', 'bt-colors', me);
    for (const c of COLORS) { const b = el('button', 'bt-col', this.colRow); b.style.background = c; b.dataset.c = c; b.title = c; b.onclick = () => B.setColor(c); }
    el('div', 'lbl', me, 'Auto');
    this.carSel1 = this._carSelect(me);
    const con = el('div', 'bt-card', v);
    el('h3', '', con, 'Verbinden');
    this.artBox = el('div', 'bt-way', con);
    el('b', '', this.artBox, 'Über claude.ai');
    el('div', 'muted', this.artBox, 'Alle, die dieses Artefakt gerade geöffnet haben, können mitfahren – kein eigener Server nötig.');
    this.srvBox = el('div', 'bt-way', con);
    el('b', '', this.srvBox, 'Battle-Server');
    this.srvIn = el('input', 'search', this.srvBox); this.srvIn.placeholder = 'Adresse, z. B. 192.168.1.20:8092';
    this.srvIn.oninput = () => { B.cfg.server = this.srvIn.value.trim(); };
    this.srvHint = el('div', 'muted', this.srvBox);
    this.addrEl = el('div', 'bt-addrs', this.srvBox);
    this.way = 'server';
    this.wayRow = el('div', 'seg', con);
    this.wayBtns = [['artifact', 'claude.ai-Raum'], ['server', 'Battle-Server']].map(([k, n]) => { const b = el('button', 'segb', this.wayRow, n); b.onclick = () => { this.way = k; this.refresh(true); }; b.dataset.k = k; return b; });
    const act = el('div', 'bt-actions', con);
    const create = el('button', 'btn big primary', act, '＋ Neuen Raum erstellen');
    const jrow = el('div', 'search-row', act);
    this.codeIn = el('input', 'search', jrow); this.codeIn.placeholder = 'Raumcode'; this.codeIn.maxLength = 12;
    const join = el('button', 'btn', jrow, 'Beitreten');
    const list = el('button', 'btn small', act, '↻ Offene Räume anzeigen');
    this.roomsEl = el('div', 'bt-rooms', con);
    this.errEl = el('div', 'bt-err', con);
    const busy = async (btn, fn) => {
      if (btn.disabled) return;
      btn.disabled = true; this.error('');
      const t = btn.textContent; btn.textContent = 'Verbinde …';
      try { await fn(); } catch (e) { this.error(e.message || String(e)); }
      btn.disabled = false; btn.textContent = t;
    };
    create.onclick = () => busy(create, () => B.join(this.way, '', true));
    join.onclick = () => busy(join, () => B.join(this.way, this.codeIn.value, false));
    this.codeIn.onkeydown = (e) => { if (e.key === 'Enter') join.onclick(); };
    list.onclick = () => busy(list, async () => {
      const rooms = await B.listRooms(this.way);
      this.roomsEl.replaceChildren();
      if (!rooms.length) el('div', 'muted', this.roomsEl, 'Gerade keine offenen Räume.');
      for (const r of rooms) {
        const b = el('button', 'result', this.roomsEl);
        el('b', '', b, `Raum ${String(r.room).toUpperCase()}`);
        el('span', '', b, `${r.n} Spieler · Gastgeber: ${r.host || '?'} · ${PH_TEXT[r.ph] || 'Lobby'} – beitreten ➜`);
        b.onclick = () => busy(b, () => B.join(this.way, r.room, false));
      }
    });
    const help = el('div', 'bt-card bt-help', v);
    el('h3', '', help, 'So geht’s');
    this.helpOl = el('ol', '', help);
    this.helpNote = el('p', 'note', help);
  }

  _help() {
    const art = this.way === 'artifact';
    const steps = art ? [
      'Teile dieses Artefakt mit deinen Freunden (Menü oben: Teilen).',
      'Alle öffnen es und klicken auf „Battle online“ – wer es gerade offen hat, ist im selben claude.ai-Raum.',
      'Einer erstellt einen Raum, die anderen treten über „Offene Räume anzeigen“ oder den Code bei.',
      'Der Gastgeber wählt Start und Ziel, dann „Rennen starten“: Countdown, Navi zeigt den Weg – wer zuerst im Ziel ist, gewinnt. Jeder darf seinen eigenen Weg fahren.',
    ] : [
      'Einer doppelklickt „start.bat“ im Projektordner (Mac/Linux: „start.sh“). Es erscheint EIN Link.',
      'Diesen Link an die Freunde schicken. Sie öffnen ihn im Browser – mehr müssen sie nicht tun.',
      'Einer erstellt einen Raum und schickt den Einladungslink („Einladung kopieren“), die anderen treten bei.',
      'Der Gastgeber wählt Start und Ziel, dann „Rennen starten“: Countdown, Navi zeigt den Weg – wer zuerst im Ziel ist, gewinnt. Jeder darf seinen eigenen Weg fahren.',
    ];
    if (this._helpWay === this.way) return;
    this._helpWay = this.way;
    this.helpOl.replaceChildren();
    for (const t of steps) el('li', '', this.helpOl, t);
    this.helpNote.textContent = art ? 'Der Link zum Artefakt ist für alle gleich und ändert sich nie – am einfachsten.'
      : 'Der Internet-Link ändert sich bei jedem Start des Servers. Wer den Server nicht laufen lassen will, nutzt das claude.ai-Artefakt: Dessen Link bleibt immer gleich.';
  }

  _carSelect(parent) {
    const sel = el('select', 'bt-sel', parent);
    for (const c of HYPER) opt(sel, c.id, `${c.maker} ${c.name}`);
    sel.onchange = () => { this.B.setCar(sel.value); this.refresh(true); };
    return sel;
  }

  // ------------------------------------------------------------ Lobby
  _buildLobby() {
    const B = this.B, v = this.views.lobby;
    const top = el('div', 'bt-lobbytop', v);
    this.roomTitle = el('div', 'bt-roomtitle', top);
    this.inviteBtn = el('button', 'btn small', top, '🔗 Einladung kopieren');
    this.inviteBtn.onclick = () => this._copyInvite();
    this.inviteInfo = el('span', 'muted bt-invinfo', top);
    const leave = el('button', 'btn small', top, 'Raum verlassen');
    leave.onclick = () => B.leaveRoom();
    this.lobbyAddr = el('div', 'bt-addrs bt-card', v);
    const cols = el('div', 'bt-cols', v);
    // Spieler
    const pc = el('div', 'bt-card', cols);
    el('h3', '', pc, 'Spieler');
    this.playersEl = el('div', 'bt-players', pc);
    const mine = el('div', 'bt-mine', pc);
    this.carSel2 = this._carSelect(mine);
    this.readyBtn = el('button', 'btn', mine, 'Bereit');
    this.readyBtn.onclick = () => { const me = B.me(); B.setReady(!(me && me.p.rd)); };
    // Strecke
    const rc = el('div', 'bt-card', cols);
    el('h3', '', rc, 'Spiel');
    this.phaseEl = el('div', 'bt-phase', rc);
    this.modeRow = el('div', 'seg', rc);
    this.modeBtns = [['race', '🏁 Rennen'], ['free', '🌍 Open World'], ['hide', '🙈 Verstecken']].map(([k, n]) => { const b = el('button', 'segb', this.modeRow, n); b.dataset.k = k; b.onclick = () => B.setMode(k); return b; });
    // Versteckspiel: drei zufällige Städte, über die alle abstimmen
    this.cityBox = el('div', 'bt-cities', rc);
    el('div', 'lbl', this.cityBox, 'Drei zufällige Städte – stimmt ab, wo ihr spielt:');
    this.cityBtns = [0, 1, 2].map((i) => {
      const b = el('button', 'bt-city', this.cityBox), n = el('b', '', b), l = el('span', '', b), v = el('i', '', b);
      b.onclick = () => { const c = B.room && B.room.set.ci[i]; if (c) B.hide.vote(c[0]); };
      return { b, n, l, v };
    });
    this.rerollBtn = el('button', 'btn small', this.cityBox, '🎲 Drei andere Städte');
    this.rerollBtn.onclick = () => B.setSetup({ ci: B.hide.draw() });
    this.setupView = el('div', 'bt-setupview', rc);
    this.setupEdit = el('div', 'bt-setup', rc);
    const row = (label) => { const r = el('label', 'bt-row', this.setupEdit); el('span', '', r, label); return r; };
    this.areaSel = el('select', 'bt-sel', row('Gebiet'));
    for (const [m, n] of AREAS) opt(this.areaSel, String(m), n);
    this.areaSel.onchange = () => B.setSetup({ r: +this.areaSel.value });
    this.seekSel = el('select', 'bt-sel', row('Sucher'));
    for (const [k, n] of [[0, 'Automatisch (ab 6 Spielern zwei)'], [1, 'Einer'], [2, 'Zwei'], [3, 'Drei']]) opt(this.seekSel, String(k), n);
    this.seekSel.onchange = () => B.setSetup({ ns: +this.seekSel.value });
    this.startSel = el('select', 'bt-sel', row('Start'));
    this.startSel.onchange = () => {
      const k = this.startSel.value;
      if (k === 'host') {
        const a = this.app, c = a.car;
        if (!a.started) { this.app.toast('Erst losfahren, dann kann dein Standort der Start sein'); this.refresh(true); return; }
        const ll = a.world.toLonLat(c.x, c.z);
        B.setSetup({ s: [ll.lat, ll.lon, (Math.atan2(Math.cos(c.theta), Math.sin(c.theta)) * 180 / Math.PI + 360) % 360], sn: a.cache.place || 'Standort des Gastgebers', road: 'any' }, true);
      } else {
        const p = startPlaces()[+k];
        if (p) B.setSetup({ s: [p.lat, p.lon, p.heading || 0], sn: p.name, road: p.road || 'any' }, true);
      }
    };
    this.destSel = el('select', 'bt-sel', row('Ziel'));
    this.destSel.onchange = () => {
      const k = this.destSel.value;
      this.searchBox.style.display = k === 'search' ? '' : 'none';
      if (k.startsWith('rand:')) B.setSetup({ dk: k, d: null, dn: '' }, true);
      else if (k.startsWith('p:')) { const p = startPlaces()[+k.slice(2)]; if (p) B.setSetup({ dk: k, d: [p.lat, p.lon, 0], dn: p.name }, true); }
    };
    this.searchBox = el('div', 'bt-search', this.setupEdit);
    this.searchBox.style.display = 'none';
    const sr = el('div', 'search-row', this.searchBox);
    const sIn = el('input', 'search', sr); sIn.placeholder = OFFLINE ? 'Ziel im Ausschnitt suchen, z. B. Elbphilharmonie' : 'Ziel suchen, z. B. Hauptbahnhof';
    const sBtn = el('button', 'btn', sr, 'Suchen');
    const sRes = el('div', 'results', this.searchBox);
    const go = async () => {
      sRes.textContent = 'Suche …';
      let items;
      try { items = await this.app.menu._query(sIn.value.trim()); } catch (e) { sRes.textContent = e.message; return; }
      sRes.replaceChildren();
      for (const it of items.slice(0, 6)) {
        const b = el('button', 'result', sRes);
        el('b', '', b, it.name); el('span', '', b, `${it.lat.toFixed(4)}, ${it.lon.toFixed(4)} · als Ziel ➜`);
        b.onclick = () => { B.setSetup({ dk: 'search', d: [it.lat, it.lon, 0], dn: String(it.name).split(', ').slice(0, 2).join(', ') }, true); sRes.replaceChildren(); };
      }
    };
    sBtn.onclick = go; sIn.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    this.timeSel = el('select', 'bt-sel', row('Uhrzeit'));
    for (const [h, n] of TIMES) opt(this.timeSel, String(h), n);
    this.timeSel.onchange = () => B.setSetup({ h: +this.timeSel.value });
    this.wxSel = el('select', 'bt-sel', row('Wetter'));
    for (const [k, n] of WEATHER) opt(this.wxSel, k, n);
    this.wxSel.onchange = () => B.setSetup({ w: this.wxSel.value });
    const chk = (label, key) => { const r = el('label', 'chk', this.setupEdit); const i = el('input', '', r); i.type = 'checkbox'; el('span', '', r, label); i.onchange = () => B.setSetup({ [key]: i.checked ? 1 : 0 }); return i; };
    this.trChk = chk('Verkehr (KI-Autos als Hindernisse)', 'tr');
    this.colChk = chk('Zusammenstöße zwischen Spielern', 'col');
    this.joinChk = chk('Wer gefunden wurde, sucht mit', 'jo');
    this.routeInfo = el('div', 'bt-routeinfo', rc);
    this.startBtn = el('button', 'btn big primary', rc, '🏁 Rennen starten');
    this.startBtn.onclick = () => { const m = B.room && B.room.set.mode; if (m === 'hide') B.hide.start(); else if (m === 'free') B.startFree(); else B.startRace(); };
    this.standEl = el('div', 'bt-stand', rc);
    this._buildChat(cols, 'lobby');
  }

  // Chat-Kasten (Lobby und Open-World-Menü haben je einen)
  _buildChat(parent, view) {
    const B = this.B;
    const cc = el('div', 'bt-card bt-chatcard', parent);
    el('h3', '', cc, 'Chat');
    this._chatBoxes.push({ view, el: el('div', 'bt-chat', cc), n: -1, last: null });
    const cr = el('div', 'search-row', cc);
    const inp = el('input', 'search', cr); inp.placeholder = 'Nachricht …'; inp.maxLength = 200;
    const send = el('button', 'btn', cr, 'Senden');
    const doSend = () => { B.sendChat(inp.value); inp.value = ''; };
    send.onclick = doSend; inp.onkeydown = (e) => { if (e.key === 'Enter') doSend(); };
  }

  // ------------------------------------------------------------ Open World (Esc im Spiel)
  _buildFree() {
    const B = this.B, v = this.views.free;
    const cols = el('div', 'bt-cols bt-freecols', v);
    const fc = el('div', 'bt-card', cols);
    el('h3', '', fc, '🌍 Open World');
    this.freeInfo = el('div', 'bt-routeinfo', fc);
    this.freeList = el('div', 'bt-friends', fc);
    const act = el('div', 'bt-actions two', fc);
    el('button', 'btn big primary', act, '▶ Weiterfahren').onclick = () => B.resume();
    const nb = el('button', 'btn', act, '🧭 Navi (Tab)');
    nb.title = 'Ziel suchen oder auf der Karte setzen – die anderen sehen dein Ziel auf ihrer Karte';
    nb.onclick = () => { B.resume(); this.app.openMenu('navi'); };
    const mb = el('button', 'btn', act, '🗺 Weltkarte (M)');
    mb.title = 'Karte mit allen Mitspielern und ihren Zielen; Ziel anklicken oder neu setzen';
    mb.onclick = () => { B.resume(); this.app.openWorldMap(); };
    const sb = el('button', 'btn', act, '⚙ Einstellungen');
    sb.title = 'Grafik, Leistung, Fahrhilfen, Ton, Anzeige – wie in der freien Fahrt';
    sb.onclick = () => { B.resume(); this.app.openMenu('settings'); };
    const cb = el('button', 'btn', act, '🚗 Fahrzeug wechseln');
    cb.title = 'Anderes Auto wählen – die Mitspieler sehen es sofort';
    cb.onclick = () => { B.resume(); this.app.openMenu('car'); };
    // Gastgeber: alle zu einem bestimmten Ort holen (Liste oder Suche)
    this.tpBox = el('div', 'bt-tp', act);
    el('div', 'muted', this.tpBox, '🌍 Alle an einen Ort holen (Gastgeber):');
    const tpRow = el('div', 'bt-tp-row', this.tpBox);
    const tpSel = el('select', 'bt-sel', tpRow);
    startPlaces().forEach((p, i) => opt(tpSel, String(i), p.name));
    el('button', 'btn small', tpRow, 'Hierhin holen').onclick = () => { const p = startPlaces()[+tpSel.value]; if (p) B.sendAllTo({ name: p.name, lat: p.lat, lon: p.lon, heading: p.heading, road: p.road }); };
    const tpSearch = el('div', 'search-row', this.tpBox);
    const tpIn = el('input', 'search', tpSearch); tpIn.placeholder = OFFLINE ? 'Ort im Ausschnitt suchen' : 'Ort suchen, z. B. Hauptbahnhof';
    const tpRes = el('div', 'results', this.tpBox);
    const tpGo = async () => {
      tpRes.textContent = 'Suche …';
      let items;
      try { items = await this.app.menu._query(tpIn.value.trim()); } catch (e) { tpRes.textContent = e.message; return; }
      tpRes.replaceChildren();
      for (const it of items.slice(0, 5)) {
        const b = el('button', 'result', tpRes);
        el('b', '', b, String(it.name).split(', ').slice(0, 2).join(', ')); el('span', '', b, '➜ alle hierhin');
        b.onclick = () => { tpRes.replaceChildren(); B.sendAllTo({ name: String(it.name).split(', ').slice(0, 2).join(', '), lat: it.lat, lon: it.lon, heading: 0, road: 'any' }); };
      }
    };
    el('button', 'btn small', tpSearch, 'Suchen').onclick = tpGo;
    tpIn.onkeydown = (e) => { if (e.key === 'Enter') tpGo(); };
    this.gatherBtn = el('button', 'btn wide', act, '📍 Alle zu mir holen (Gastgeber)');
    this.gatherBtn.title = 'Setzt einen Treffpunkt an deinem Standort: Alle anderen springen zu dir';
    this.gatherBtn.onclick = () => { B.resume(); B.gather(); };
    this.freeEndBtn = el('button', 'btn wide', act, 'Open World beenden (Gastgeber)');
    this.freeEndBtn.title = 'Zurück in die Lobby – für alle';
    this.freeEndBtn.onclick = () => B.endFree();
    const dc = el('div', 'bt-card', cols);
    el('h3', '', dc, '🧭 Entdeckte Orte');
    this.findInfo = el('div', 'bt-routeinfo', dc);
    this.findList = el('div', 'bt-finds', dc);
    this._buildChat(cols, 'free');
  }

  // ------------------------------------------------------------ Versteckspiel (Esc im Spiel; für den Sucher zugleich der Sichtschutz)
  _buildHide() {
    const B = this.B, v = this.views.hide;
    this.hideCover = el('div', 'bt-coverbox', v);
    el('h2', '', this.hideCover, '🙈 Augen zu!');
    this.hideClock = el('div', 'bt-coverclock', this.hideCover);
    this.hideText = el('div', 'bt-covertext', this.hideCover);
    const cols = this.hideCols = el('div', 'bt-cols bt-freecols', v), c = el('div', 'bt-card', cols);
    el('h3', '', c, '🙈 Verstecken');
    this.hideInfo = el('div', 'bt-routeinfo', c);
    const act = el('div', 'bt-actions two', c);
    this.hideGo = el('button', 'btn big primary', act, '▶ Weiterfahren'); this.hideGo.onclick = () => B.resume();
    this.hideMap = el('button', 'btn', act, '🗺 Stadtplan (M)'); this.hideMap.onclick = () => { if (!B.hide.covered) B.resume(); this.app.openWorldMap(); };
    this.hideSet = el('button', 'btn', act, '⚙ Einstellungen'); this.hideSet.onclick = () => { B.resume(); this.app.openMenu('settings'); };
    this.hideEnd = el('button', 'btn wide', act, 'Runde beenden (Gastgeber)'); this.hideEnd.onclick = () => B.endHide();
    const p = el('div', 'bt-card', cols); el('h3', '', p, 'Spieler'); this.hideList = el('table', 'bt-table', p);
    this._buildChat(cols, 'hide');
  }

  _refreshHide() {
    const B = this.B, G = B.hide, S = G.S; if (!S) return; const cov = G.covered, L = G.lines();
    this.hideCover.style.display = cov ? '' : 'none'; this.hideGo.style.display = this.hideSet.style.display = cov ? 'none' : ''; this.hideEnd.style.display = B.isHost ? '' : 'none';
    if (cov) { this.hideClock.textContent = mmss((S.t2 - B.clock()) / 1000); this.hideText.textContent = `Die anderen verstecken sich gerade in ${B.room.set.sn}. Danach geht deine Suche los. Bis dahin kannst du dir den Stadtplan ansehen oder im Chat schreiben.`; }
    this.hideInfo.textContent = `${B.room.set.sn} · Spielgebiet ${(S.r / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} km um die Mitte\n${L[0]} – ${L[1]}`;
    this.hideList.replaceChildren();
    for (const r of G.rows()) {
      const tr = el('tr', r.me ? 'me' : '', this.hideList), td = el('td', '', tr), dot = el('span', 'bt-dot', td); dot.style.background = r.dot;
      td.appendChild(document.createTextNode(' ' + r.n + (r.me ? ' (du)' : ''))); el('td', 'bt-val', tr, this._hideState(r));
    }
    this.refreshChat();
  }
  _hideState(r) { return r.gone && !r.x ? 'getrennt …' : r.x ? 'ausgestiegen' : r.t != null ? `gefunden ${mmss(r.t)}` : r.r === 's' ? 'sucht' : r.r === 'h' ? 'versteckt' : r.r === 'z' ? 'schaut zu' : '…'; }

  // Auslosung: Name läuft durch, am Ende steht der Sucher fest
  lot(name, color, done, sub) {
    this.lotEl.style.display = name ? '' : 'none'; if (!name) return;
    this.lotName.textContent = name; this.lotName.style.color = color; this.lotSub.textContent = done ? sub : ''; this.lotEl.classList.toggle('done', !!done);
  }
  announce(title, sub, color, ms = 3800) {
    clearTimeout(this._annT); this.annT.textContent = plain(title); this.annT.style.color = color || '#fff'; this.annS.textContent = sub || ''; this.annEl.style.display = '';
    this.annEl.classList.remove('pop'); void this.annEl.offsetWidth; this.annEl.classList.add('pop'); this._annT = setTimeout(() => { this.annEl.style.display = 'none'; }, ms);
  }
  warn(text) { if (text === this._warn) return; this._warn = text; this.warnEl.style.display = text ? '' : 'none'; if (text) this.warnEl.textContent = plain(text); }
  cover(on) { this.root.classList.toggle('cover', !!on); if (on) this.refresh(true); }
  hideClear() { this.lot(null); this.warn(null); this.cover(false); clearTimeout(this._annT); this.annEl.style.display = 'none'; this.countdown(null); }

  // Pfeil für die Richtung eines Freundes relativ zur eigenen Fahrtrichtung (0° = geradeaus)
  _arrow(rel) { return rel == null ? '' : '↑↗→↘↓↙←↖'[Math.round(rel / 45) % 8]; }

  _refreshFree() {
    const B = this.B, a = this.app;
    const st = B.discoverStats();
    this.freeInfo.textContent = `Du bist hier: ${a.cache.place || '…'} · Esc oder „Weiterfahren“ geht zurück ins Spiel.`;
    this.gatherBtn.style.display = this.freeEndBtn.style.display = this.tpBox.style.display = B.isHost ? '' : 'none';
    // Freunde: Zeilen nur neu bauen, wenn sich die Teilnehmer ändern (sonst gehen Klicks verloren), sonst nur die Werte
    const fr = B.friends();
    const key = fr.map(f => f.u + f.n + f.c + f.car + f.dn).join('|');
    if (this._freeKey !== key) {
      this._freeKey = key; this._freeRows = new Map();
      this.freeList.replaceChildren();
      if (!fr.length) el('div', 'muted', this.freeList, 'Gerade ist niemand sonst in der Welt – die Freunde kommen nach, sobald sie den Open World geladen haben.');
      for (const f of fr) {
        const row = el('div', 'bt-friend', this.freeList);
        const dot = el('span', 'bt-dot', row); dot.style.background = f.c;
        const main = el('div', 'bt-fmain', row);
        el('b', '', main, (f.host ? '★ ' : '') + f.n);
        const sub = el('span', 'muted', main);
        const dist = el('span', 'bt-fdist', row);
        const go = el('button', 'btn small', row, 'Hinfahren ➜');
        go.title = `Zu ${f.n} springen`;
        go.onclick = () => B.jumpToFriend(f.u);
        if (f.dn) {
          const nv = el('button', 'btn small', row, '🧭 Ziel');
          nv.title = `Navi zum Ziel von ${f.n}: ${f.dn}`;
          nv.onclick = () => { B.useFriendDest(f.u); B.resume(); };
        }
        this._freeRows.set(f.u, { sub, dist });
      }
    }
    for (const f of fr) {
      const r = this._freeRows.get(f.u);
      if (!r) continue;
      const car = carById(f.car);
      r.sub.textContent = `${car.maker} ${car.name}${f.pl ? ' · ' + f.pl : ''}${f.nf ? ` · ${f.nf} Entdeckungen` : ''}${f.dn ? ' · Ziel: ' + f.dn : ''}`;
      r.dist.textContent = f.d == null ? '…' : `${this._arrow(f.rel)} ${fmtDist(f.d)}`;
    }
    // Entdeckungen
    this.findInfo.textContent = `Gemeinsam: ${st.group} · du: ${st.mine} in dieser Runde (${st.total} insgesamt)`;
    const list = B.sharedList();
    const fk = list.length + ':' + (list[0] ? list[0].name : '');
    if (this._findKey !== fk) {
      this._findKey = fk;
      this.findList.replaceChildren();
      if (!list.length) el('div', 'muted', this.findList, 'Noch nichts entdeckt. Fahr in Orte, Stadtteile und Dörfer, die du noch nicht kennst – jeder neue Ort erscheint hier für alle.');
      for (const d of list.slice(0, 60)) {
        const row = el('div', 'bt-find', this.findList);
        const dot = el('span', 'bt-dot', row); dot.style.background = d.c;
        el('b', '', row, d.name);
        el('span', 'muted', row, d.me ? 'du' : d.n);
      }
    }
    this.refreshChat();
  }

  _copyInvite() {
    const B = this.B, code = B.code.toUpperCase();
    let text = `Weltfahrt-Battle: Raum ${code}`;
    if (B.link && B.link.kind === 'server') {
      const L = B.friendLinks(B.code);
      const ways = [['Über das Internet', L.net], ['Im selben WLAN', L.lan]].filter(w => w[1]);
      if (ways.length) text += ways.map(([k, u]) => `\n${k}: ${u}`).join('');
      else {
        const host = B.link.label;
        text += ` auf Server ${host} – ${location.protocol === 'https:' ? 'https://' : 'http://'}${host}/?battle=${B.code}`;
      }
    } else text += ' (im claude.ai-Artefakt „Battle“ öffnen und den Code eingeben)';
    copyText(text).then((ok) => {
      this.inviteInfo.textContent = ok ? 'Kopiert!' : text;
      if (ok) setTimeout(() => { this.inviteInfo.textContent = ''; }, 2500);
    });
  }

  // „Adressen für deine Freunde“: Internet- und WLAN-Link, je mit Kopieren-Knopf
  _renderAddrs(box, code) {
    const B = this.B, N = B.netInfo;
    if (!B.detected || !N) { box.style.display = 'none'; box.dataset.k = ''; return; }
    const L = B.friendLinks(code), mine = B.onServerHost;   // mine: Spiel läuft auf dem Rechner des Servers → Hinweise zum Einrichten
    const rows = [];
    if (L.net) rows.push(['Link für Freunde (Internet)', L.net]);
    else if (N.tunnel === 'starting') rows.push(['Link für Freunde (Internet)', null, 'wird eingerichtet …']);
    else if (N.tunnel === 'failed') rows.push(['Link für Freunde (Internet)', null, 'hat nicht geklappt – Meldung im Server-Fenster ansehen']);
    else if (mine) rows.push(['Link für Freunde (Internet)', null, 'aus – Server mit „start.bat“ starten']);
    if (L.lan) rows.push(['Im selben WLAN', L.lan]);
    else if (mine) rows.push(['Im selben WLAN', null, 'keine Heimnetz-Adresse gefunden']);
    if (!rows.length) { box.style.display = 'none'; box.dataset.k = ''; return; }
    box.style.display = '';
    const key = JSON.stringify([code, rows]);
    if (box.dataset.k === key) return;   // nur bei Änderung neu aufbauen (sonst gehen Klicks verloren)
    box.dataset.k = key;
    box.replaceChildren();
    el('div', 'lbl', box, code ? 'Einladungslinks für deine Freunde' : 'Adressen für deine Freunde');
    for (const [label, url, note] of rows) {
      const r = el('div', 'bt-addr', box);
      el('span', 'bt-addrk', r, label);
      if (!url) { el('span', 'muted', r, note); continue; }
      el('code', 'bt-addru', r, url);
      const b = el('button', 'btn small', r, 'Kopieren');
      b.onclick = () => copyText(url).then((ok) => { label(b, ok ? '✓ Kopiert' : 'Bitte markieren'); setTimeout(() => { b.textContent = 'Kopieren'; }, 2000); });
    }
  }

  // ------------------------------------------------------------ Rennmenü (Esc im Rennen) und Ergebnis
  _buildRace() {
    const B = this.B, v = this.views.race;
    const c = el('div', 'bt-card bt-center', v);
    el('h3', '', c, 'Rennen');
    this.raceInfo = el('div', 'bt-routeinfo', c);
    this.raceTable = el('table', 'bt-table', c);
    const act = el('div', 'bt-actions', c);
    el('button', 'btn big primary', act, '▶ Weiterfahren').onclick = () => B.resume();
    this.giveUpBtn = el('button', 'btn', act, 'Aufgeben');
    this.giveUpBtn.onclick = () => { B.giveUp(); B.resume(); };
    this.endBtn = el('button', 'btn', act, 'Rennen für alle beenden (Gastgeber)');
    this.endBtn.onclick = () => B.endRaceNow();
  }

  _buildResults() {
    const B = this.B, v = this.views.results;
    const c = el('div', 'bt-card bt-center', v);
    this.resTitle = el('h3', '', c, 'Ergebnis');
    this.resInfo = el('div', 'bt-routeinfo', c);
    this.resTable = el('table', 'bt-table', c);
    this.resAct = el('div', 'bt-actions', c);
    this.againBtn = el('button', 'btn big primary', this.resAct, '↻ Gleiche Strecke nochmal');
    this.againBtn.onclick = () => (B.room && B.room.set.mode === 'hide' ? B.newHide() : B.startRace());
    this.newBtn = el('button', 'btn', this.resAct, 'Neue Strecke wählen');
    this.newBtn.onclick = () => B.backToLobby();
    this.resWait = el('div', 'muted', c, 'Der Gastgeber wählt das nächste Rennen …');
  }

  // ------------------------------------------------------------ Aktualisieren
  refresh(force) {
    if (!this.isOpen) return;
    const now = performance.now();
    if (!force && now - (this._rT || 0) < 200) { if (!this._rPend) { this._rPend = true; setTimeout(() => { this._rPend = false; this.refresh(true); }, 220); } return; }
    this._rT = now;
    const B = this.B, a = this.app;
    const L = B.link;
    this.status.textContent = L ? `${L.kind === 'artifact' ? 'claude.ai-Raum' : 'Server ' + L.label} · ${L.state === 'reconnecting' ? 'verbinde neu …' : 'verbunden'}${L.rtt ? ' · Ping ' + L.rtt + ' ms' : ''}` : 'nicht verbunden';
    for (const s of [this.carSel1, this.carSel2]) s.value = a.carId;
    if (this.view === 'connect') this._refreshConnect();
    if (this.view === 'lobby') this._refreshLobby();
    if (this.view === 'free') this._refreshFree();
    if (this.view === 'hide') this._refreshHide();
    if (this.view === 'race') this._fillTable(this.raceTable, B.standings(), true);
    if (this.view === 'race') {
      const S = B.room && B.room.set;
      this.raceInfo.textContent = S ? `${S.sn} → ${S.dn || 'Ziel'} · ${fmtDist(S.len)} · deine Zeit: ${fmtTime(B.raceTime())}` : '';
      this.endBtn.style.display = B.isHost ? '' : 'none';
      this.giveUpBtn.style.display = B.race.phase === 'done' ? 'none' : '';
    }
    if (this.view === 'results') this._refreshResults();
  }

  _refreshConnect() {
    const B = this.B;
    if (document.activeElement !== this.nameIn) this.nameIn.value = B.cfg.name;
    for (const b of this.colRow.children) b.classList.toggle('on', b.dataset.c === B.cfg.color);
    const art = !!B.artifactNs;
    if (art && !this._wayAuto) { this._wayAuto = true; this.way = 'artifact'; }   // im Artefakt zuerst den claude.ai-Raum anbieten
    this.wayRow.style.display = art ? '' : 'none';
    for (const b of this.wayBtns) b.classList.toggle('on', b.dataset.k === this.way);
    this.artBox.style.display = this.way === 'artifact' ? '' : 'none';
    this._help();
    this.srvBox.style.display = this.way === 'server' ? '' : 'none';
    if (document.activeElement !== this.srvIn) this.srvIn.value = B.cfg.server || '';
    this.srvHint.textContent = B.detected ? `Dieses Spiel läuft auf dem Battle-Server ${B.detected} – Adresse ist schon eingetragen.`
      : OFFLINE && window.claude ? 'Hinweis: Im claude.ai-Artefakt sind Verbindungen zu eigenen Servern gesperrt – dort den claude.ai-Raum nutzen.'
        : 'Adresse des Rechners, auf dem „npm run server“ läuft (Port 8092).';
    this._renderAddrs(this.addrEl, '');
  }

  _refreshLobby() {
    const B = this.B, R = B.room, S = R && R.set;
    this.roomTitle.textContent = `Raum ${B.code.toUpperCase()}`;
    if (B.link && B.link.kind === 'server') this._renderAddrs(this.lobbyAddr, B.code);
    else this.lobbyAddr.style.display = 'none';
    // Spieler
    this.playersEl.replaceChildren();
    const sorted = [...B.peers].sort((x, y) => x.order - y.order);
    sorted.forEach((p, i) => {
      const q = p.p, row = el('div', 'bt-player' + (p.me ? ' me' : ''), this.playersEl);
      const dot = el('span', 'bt-dot', row); dot.style.background = q.c;
      const nm = el('span', 'bt-name', row, (q.n || 'Spieler') + (p.me ? ' (du)' : ''));
      if (i === 0) nm.textContent = '★ ' + nm.textContent;
      const car = carById(q.car);
      el('span', 'bt-pcar', row, `${car.maker} ${car.name}`);
      el('span', 'bt-ready' + (q.rd ? ' on' : ''), row, q.rd ? 'bereit' : '…');
      if (Array.isArray(q.off) && !OFFLINE) el('span', 'bt-off', row, 'Offline-Fassung');
    });
    const me = B.me();
    label(this.readyBtn, me && me.p.rd ? '✓ Bereit' : 'Bereit?');
    this.readyBtn.classList.toggle('primary', !!(me && me.p.rd));
    // Strecke
    const ph = R ? R.ph : 'lobby';
    const free = !!(S && S.mode === 'free'), hide = !!(S && S.mode === 'hide');
    this.phaseEl.textContent = !R ? 'Warte auf den Gastgeber …'
      : ph === 'lobby' ? (hide ? (B.isHost ? 'Du bist Gastgeber: Spielregeln wählen, gemeinsam abstimmen und starten.' : 'Stimme ab, in welcher Stadt ihr spielt. Der Gastgeber startet.') : B.isHost ? (free ? 'Du bist Gastgeber: Startort wählen und die Open World starten.' : 'Du bist Gastgeber: Strecke wählen und starten.') : (free ? 'Der Gastgeber richtet die Open World ein …' : 'Der Gastgeber wählt die Strecke …'))
        : ph === 'res' ? 'Ergebnis' : ph === 'free' ? 'Die Open World läuft – du bist dabei (Esc im Spiel öffnet das Menü).' : ph === 'hide' ? 'Die Runde Verstecken läuft.' : R.grid.includes(B.u) ? PH_TEXT[ph] : `${PH_TEXT[ph]} – du fährst beim nächsten Rennen mit.`;
    const host = B.isHost && ph === 'lobby';
    this.setupEdit.style.display = this.modeRow.style.display = host ? '' : 'none';
    this.setupView.style.display = host ? 'none' : '';
    this._fillCities(S, hide && ph === 'lobby', host);
    if (S) {
      if (host) this._fillSetup(S);
      else if (hide) this.setupView.textContent = `${(AREAS.find(x => x[0] === S.r) || AREAS[1])[1]}\nUhrzeit: ${(TIMES.find(t => t[0] === S.h) || [0, S.h + ' Uhr'])[1]} · ${(WEATHER.find(w => w[0] === S.w) || ['', ''])[1]}`;
      else this.setupView.textContent = `${free ? 'Open World ab' : 'Start'}: ${S.sn || '?'}\n${free ? '' : `Ziel: ${S.dk && S.dk.startsWith('rand:') ? (S.d ? 'Zufallsziel' : 'Zufällig') : S.dn || '?'}\n`}Uhrzeit: ${(TIMES.find(t => t[0] === S.h) || [0, S.h + ' Uhr'])[1]} · ${(WEATHER.find(w => w[0] === S.w) || [0, ''])[1]} · Verkehr ${S.tr ? 'an' : 'aus'} · Zusammenstöße ${S.col ? 'an' : 'aus'}`;
      this.routeInfo.textContent = hide ? `Der Sucher wird ausgelost. Alle anderen haben 5 Minuten, sich zu verstecken, danach wird gesucht, bis alle gefunden sind – die Verstecker dürfen dabei weiterfahren. Alle 5 Minuten werden einmal zufällig alle kurz angezeigt (Verstecker rot, Sucher blau). Nach 30 Minuten wird das Spielgebiet immer kleiner.${S.jo ? ' Wer gefunden wurde, sucht mit.' : ''}` : free ? 'Alle fahren frei durch die Welt, sehen sich gegenseitig, springen zu Freunden und entdecken gemeinsam neue Orte.' : S.calc ? 'Strecke wird berechnet …' : S.err ? '⚠ ' + S.err : S.len ? `Strecke: ${fmtDist(S.len)} auf der Straße (Luftlinie ${fmtDist(S.d && S.s ? airDist(S.s, S.d) : 0)}) · Navi-Fahrzeit ca. ${fmtDur(S.dur)}` : '';
      const offs = B.peers.filter(p => Array.isArray(p.p.off)).map(p => p.p);
      if (host && offs.length && !OFFLINE && !hide) this.routeInfo.textContent += ` · Achtung: ${offs.map(q => q.n).join(', ')} spielt mit der Offline-Fassung – ${free ? 'der Startort muss' : 'Start und Ziel müssen'} im Kartenausschnitt Hamburg liegen.`;
    }
    const n = B.peers.length, ready = B.peers.filter(p => p.p.rd).length;
    this.startBtn.style.display = host ? '' : 'none';
    this.startBtn.disabled = hide ? n < 2 || !S.ci.length : free ? !S.s : !S || !S.len || !!S.calc;
    label(this.startBtn, hide ? (n < 2 ? '🙈 Verstecken: mindestens 2 Spieler' : `🙈 Verstecken starten (${n} Spieler)`) : free ? `🌍 Open World starten (${n} Fahrer)` : `🏁 Rennen starten (${n} Fahrer${n > 1 ? `, ${ready} bereit` : ''})`);
    // Laufendes Rennen (für Zuschauer)
    if (R && (ph === 'go' || ph === 'grid')) this._fillTable(this.standEl, B.standings(), true, true);
    else this.standEl.replaceChildren();
    this.refreshChat();
  }

  // Städte zur Wahl mit den Farben derer, die dafür gestimmt haben
  _fillCities(S, on, host) {
    this.cityBox.style.display = on ? '' : 'none'; this.rerollBtn.style.display = host ? '' : 'none'; if (!on) return;
    const V = this.B.hide.votes(), me = this.B.me(), top = Math.max(1, ...V.map(v => v.length));
    this.cityBtns.forEach((q, i) => {
      const c = S.ci[i]; q.b.style.display = c ? '' : 'none'; if (!c) return;
      q.n.textContent = c[0]; q.l.textContent = c[1]; q.b.classList.toggle('on', !!(me && me.p.vt === c[0])); q.b.classList.toggle('top', V[i].length === top);
      q.v.replaceChildren(); for (const p of V[i]) { const d = el('span', 'bt-dot', q.v); d.style.background = p.p.c; d.title = String(p.p.n || ''); }
    });
  }

  _fillSetup(S) {
    const free = S.mode === 'free', hide = S.mode === 'hide', vis = (e, on) => { e.parentNode.style.display = on ? '' : 'none'; };
    for (const b of this.modeBtns) b.classList.toggle('on', b.dataset.k === S.mode);
    vis(this.startSel, !hide); vis(this.destSel, !free && !hide); vis(this.areaSel, hide); vis(this.seekSel, hide); vis(this.joinChk, hide);
    if (document.activeElement !== this.areaSel) this.areaSel.value = String((AREAS.find(x => x[0] === S.r) || AREAS[1])[0]);
    if (document.activeElement !== this.seekSel) this.seekSel.value = String(S.ns || 0);
    this.joinChk.checked = S.jo !== 0;
    if (free || hide) this.searchBox.style.display = 'none';
    const sp = startPlaces();
    if (!this.startSel.options.length) {
      sp.forEach((p, i) => opt(this.startSel, String(i), p.name));
      opt(this.startSel, 'host', 'Mein Standort (Gastgeber)');
    }
    const si = sp.findIndex(p => Math.abs(p.lat - (S.s ? S.s[0] : 0)) < 1e-5 && Math.abs(p.lon - (S.s ? S.s[1] : 0)) < 1e-5);
    if (document.activeElement !== this.startSel) this.startSel.value = si >= 0 ? String(si) : 'host';
    // Ziele: Zufall, Orte in der Nähe des Starts (≤ 80 km), Suche
    const key = S.s ? S.s.slice(0, 2).join(',') : '';
    if (this._destKey !== key) {
      this._destKey = key;
      this.destSel.replaceChildren();
      for (const [d, n] of DISTS) opt(this.destSel, 'rand:' + d, n);
      sp.forEach((p, i) => { if (S.s && airDist(S.s, [p.lat, p.lon]) < 80000 && airDist(S.s, [p.lat, p.lon]) > 500) opt(this.destSel, 'p:' + i, '→ ' + p.name); });
      opt(this.destSel, 'search', 'Ort suchen …');
      if (S.dk === 'search') opt(this.destSel, 'search:cur', '→ ' + (S.dn || 'Suchergebnis'));
    }
    if (document.activeElement !== this.destSel) {
      const want = S.dk === 'search' ? (this.destSel.querySelector('option[value="search:cur"]') ? 'search:cur' : 'search') : S.dk;
      if (S.dk === 'search' && !this.destSel.querySelector('option[value="search:cur"]')) opt(this.destSel, 'search:cur', '→ ' + (S.dn || 'Suchergebnis'));
      this.destSel.value = want;
      if (S.dk === 'search' && this.destSel.value === 'search:cur') this.destSel.querySelector('option[value="search:cur"]').textContent = '→ ' + (S.dn || 'Suchergebnis');
    }
    if (document.activeElement !== this.timeSel) this.timeSel.value = String(S.h);
    if (document.activeElement !== this.wxSel) this.wxSel.value = S.w;
    this.trChk.checked = !!S.tr; this.colChk.checked = !!S.col;
  }

  _fillTable(table, rows, live, compact) {
    table.replaceChildren();
    if (!rows.length) return;
    const t = compact ? el('table', 'bt-table', table) : table;
    const best = rows.find(r => r.fin > 0);
    rows.forEach((r, i) => {
      const tr = el('tr', r.me ? 'me' : '', t);
      el('td', 'bt-rank', tr, String(i + 1) + '.');
      const td = el('td', '', tr); const dot = el('span', 'bt-dot', td); dot.style.background = r.c; td.appendChild(document.createTextNode(' ' + r.n + (r.me ? ' (du)' : '') + (r.gone ? ' (weg)' : '')));
      const val = r.fin > 0 ? fmtTime(r.fin) + (best && best !== r ? ` (+${((r.fin - best.fin) / 1000).toFixed(1).replace('.', ',')} s)` : '') : r.fin < 0 ? 'aufgegeben' : live ? (r.rem < 1e8 ? 'noch ' + fmtDist(r.rem) : 'startet …') : 'nicht im Ziel';
      el('td', 'bt-val', tr, val);
    });
  }

  _refreshResults() {
    const B = this.B, R = B.room; this.resAct.style.display = B.isHost ? '' : 'none'; this.resWait.style.display = B.isHost ? 'none' : '';
    const hide = !!(R && R.set.mode === 'hide'); label(this.againBtn, hide ? '🎲 Neue Runde (neue Städte)' : '↻ Gleiche Strecke nochmal'); this.newBtn.textContent = hide ? 'Zur Lobby' : 'Neue Strecke wählen'; this.resWait.textContent = hide ? 'Der Gastgeber startet die nächste Runde …' : 'Der Gastgeber wählt das nächste Rennen …';
    if (hide) { this._hideResults(); return; }
    const rows = (R && R.res.length ? R.res : []).map(r => ({ u: r[0], n: r[1], c: r[2], car: r[3], fin: r[4], me: r[0] === B.u }));
    this._fillTable(this.resTable, rows, false);
    const win = rows[0] && rows[0].fin > 0 ? rows[0] : null;
    this.resTitle.textContent = !win ? 'Ergebnis' : `${win.n} gewinnt!`;
    const S = R && R.set;
    this.resInfo.textContent = S ? `${S.sn} → ${S.dn || 'Ziel'} · ${fmtDist(S.len)}` : '';
  }

  _hideResults() {
    const B = this.B, rows = B.hide.results(), win = rows.find(r => r.hid && r.by !== 'ausgestiegen');
    this.resTitle.textContent = !win ? 'Ergebnis' : `${win.n} ${win.t == null ? 'wurde nicht gefunden!' : 'hat sich am längsten versteckt!'}`;
    this.resInfo.textContent = `Verstecken in ${B.room.set.sn}`;
    this.resTable.replaceChildren(); let i = 0;
    for (const r of rows) {
      const tr = el('tr', r.me ? 'me' : '', this.resTable); el('td', 'bt-rank', tr, r.hid ? ++i + '.' : '–');
      const td = el('td', '', tr), dot = el('span', 'bt-dot', td); dot.style.background = r.c; td.appendChild(document.createTextNode(' ' + r.n + (r.me ? ' (du)' : '')));
      const nf = r.k ? `${r.k} gefunden` : '';
      el('td', 'bt-val', tr, !r.hid ? 'Sucher' + (nf ? ' · ' + nf : '') : r.t == null ? 'nicht gefunden' : `${mmss(r.t)} · ${r.by}${nf ? ' · ' + nf : ''}`);
    }
  }

  refreshChat() {
    if (!this.isOpen) return;
    const B = this.B, last = B.chat[B.chat.length - 1];
    for (const box of this._chatBoxes) {
      if (box.view !== this.view || (box.n === B.chat.length && box.last === last)) continue;
      box.n = B.chat.length; box.last = last;
      box.el.replaceChildren();
      if (!B.chat.length) el('div', 'muted', box.el, 'Noch keine Nachrichten.');
      for (const m of B.chat.slice(-40)) {
        const row = el('div', 'bt-msg', box.el);
        const n = el('b', '', row, m.n + ': '); n.style.color = m.c;
        row.appendChild(document.createTextNode(m.m));
      }
      box.el.scrollTop = box.el.scrollHeight;
    }
  }

  // ------------------------------------------------------------ Anzeige im Spiel
  countdown(text, go) {
    if (!text) { this.countEl.style.display = 'none'; return; }
    this.countEl.style.display = '';
    if (this.countEl.textContent !== text) {
      this.countEl.textContent = text;
      this.countEl.classList.toggle('go', !!go);
      this.countEl.classList.remove('pop'); void this.countEl.offsetWidth; this.countEl.classList.add('pop');
    }
  }

  hud() {
    const B = this.B, a = this.app, R = B.race;
    const show = B.active && R.phase !== 'idle' && a.started && !this.isOpen && a.settings.hud;
    this.hudEl.style.display = show ? '' : 'none';
    if (!show) return;
    if (R.phase === 'hide') {
      if (!B.hide.S) return; const [t, p] = B.hide.lines(); this.hTime.textContent = plain(t); this.hPos.textContent = plain(p); this.hBoard.replaceChildren();
      for (const r of B.hide.rows().slice(0, 12)) { const d = el('div', 'bt-brow' + (r.me ? ' me' : ''), this.hBoard); const dot = el('span', 'bt-dot', d); dot.style.background = r.dot; el('span', 'bt-bname', d, r.me ? 'Du' : r.n); el('span', 'bt-val', d, this._hideState(r)); }
      return;
    }
    if (R.phase === 'free') {
      const st = B.discoverStats();
      this.hTime.textContent = 'Open World';
      this.hPos.textContent = `${st.group} gemeinsam · du ${st.mine}`;
      this.hBoard.replaceChildren();
      B.friends().slice(0, 8).forEach((f) => {
        const d = el('div', 'bt-brow', this.hBoard);
        const dot = el('span', 'bt-dot', d); dot.style.background = f.c;
        el('span', 'bt-bname', d, f.n);
        el('span', 'bt-val', d, f.d == null ? '…' : `${this._arrow(f.rel)} ${fmtDist(f.d)}`);
      });
      return;
    }
    const rows = B.standings();
    const myIdx = rows.findIndex(r => r.me);
    if (R.phase === 'grid') this.hTime.textContent = R.placed ? 'Warte auf alle Fahrer …' : 'Lade Startaufstellung …';
    else if (R.phase === 'count') this.hTime.textContent = '0:00,0';
    else this.hTime.textContent = fmtTime(B.raceTime()).replace('–', '0:00,0');
    const S = R.set;
    const rem = rows[myIdx] ? rows[myIdx].rem : 0;
    this.hPos.textContent = R.phase === 'done' ? (R.fin ? `Im Ziel – Platz ${rows.filter(r => r.fin > 0 && r.fin <= R.fin).length} von ${rows.length}` : 'Aufgegeben')
      : `Platz ${myIdx + 1} von ${rows.length}${S && rem < 1e8 && R.phase === 'race' ? ' · noch ' + fmtDist(rem) : ''}`;
    this.hBoard.replaceChildren();
    rows.slice(0, 8).forEach((r, i) => {
      const d = el('div', 'bt-brow' + (r.me ? ' me' : ''), this.hBoard);
      el('span', 'bt-rank', d, String(i + 1));
      const dot = el('span', 'bt-dot', d); dot.style.background = r.c;
      el('span', 'bt-bname', d, r.me ? 'Du' : r.n);
      el('span', 'bt-val', d, r.fin > 0 ? fmtTime(r.fin) : r.fin < 0 ? 'aufg.' : r.rem < 1e8 ? fmtDist(r.rem) : '…');
    });
  }
}
