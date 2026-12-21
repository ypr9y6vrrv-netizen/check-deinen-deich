# Weltfahrt – Hypercars auf der echten Erde

Ein Fahrspiel im Browser: echte Hypercars, ein Formel-1-Auto der Saison 2026 (und zwei Lkw) mit echten technischen Daten auf einer 1:1-Nachbildung der Erde – mit echten Straßen, 3D-Gebäuden, Gelände, Brücken, Tunneln und KI-Verkehr. Du kannst jederzeit überallhin springen: z. B. in Hamburg vor den Elbtunnel und die A7 bis nach Italien fahren, oder mit dem Road Train durchs australische Outback.

## Starten

**Variante 1 – ohne Installation:** `index.html` im Browser öffnen (Doppelklick). Das fertige Spiel liegt bereits in `dist/game.js`.

**Variante 2 – mit lokalem Webserver** (empfohlen, falls der Browser lokale Dateien einschränkt):

```bash
npm run serve        # danach http://localhost:8080 öffnen
```

Eine Internetverbindung ist nötig: Karten- und Höhendaten werden live geladen. Empfohlen wird ein aktueller Chrome, Edge oder Firefox mit Grafikkarte (WebGL 2).

**Selbst bauen** (nur nötig, wenn du den Quellcode in `src/` änderst):

```bash
npm install
npm run build        # erzeugt dist/game.js
npm run watch        # baut bei jeder Änderung neu
```

**Offline-Fassung mit eingebautem Kartenausschnitt** (läuft ohne Internet; z. B. als claude.ai-Artefakt, das keine fremden Server erreichen darf):

```bash
npm run build
node tools/artifact.mjs --map --single   # hinter einem HTTP-Proxy: NODE_USE_ENV_PROXY=1 node tools/artifact.mjs --map --single
```

Das Skript lädt einmalig rund 23 × 23 km Hamburg (Vektor- und Höhenkacheln, OSM-Zusatzdaten, Übersichtskarte, Straßenliste für die Suche) und schreibt:

- `build/artifact/` – `index.html` plus Datendateien nebeneinander (so ist das Artefakt auf claude.ai aufgebaut);
- mit `--single` zusätzlich `build/weltfahrt-hamburg.html` – **eine einzige, rund 20 MB große HTML-Datei**, die Spiel und Kartendaten enthält und per Doppelklick ohne Server und ohne Internet läuft.

Suche, Karte und Startpunkte sind auf den Ausschnitt beschränkt. Mit `--no-osm` entfallen Einzelbäume, Hecken und Windräder (Overpass-Daten). Die große Datei liegt nicht im Repository (`build/` ist ignoriert), lässt sich aber mit dem Befehl oben jederzeit neu erzeugen.

## Battle – Rennen gegen Freunde

**So spielst du mit Freunden – die einfache Variante:** Schick deinen Freunden den Link zum **claude.ai-Artefakt** (Menü oben: Teilen). Dieser Link ändert sich nie, es braucht keinen Server und keine Befehle. Alle öffnen das Artefakt, klicken auf „⚔ Battle“ und treten einem Raum bei.

**Mit eigenem Server (Internet-Link):** Doppelklick auf `start.bat` (Windows) bzw. `./start.sh` (Mac/Linux). Es erscheint **ein** Link. Den schickst du deinen Freunden, mehr müssen sie nicht tun. Beim ersten Start lädt der Server einmalig ein kleines Tunnelprogramm von Cloudflare; danach startet alles von selbst. Wichtig: Der Internet-Link ändert sich bei jedem Start und gilt nur, solange das Fenster offen ist. Für einen festen Link ist das Artefakt die bessere Wahl.

**Fester Link, der nie wechselt (Tailscale Funnel):** Einmalig auf dem Server-PC Tailscale installieren (tailscale.com/download), mit einem kostenlosen Konto anmelden und in der Admin-Konsole Funnel und HTTPS aktivieren (der Link steht im Server-Fenster, wenn es fehlt). Danach nutzt `start.bat` automatisch diesen festen Link (z. B. `https://dein-pc.dein-netz.ts.net/?battle`). Mit `install-autostart.bat` startet der Server bei jeder Anmeldung von selbst. Ohne Tailscale gibt es den Cloudflare-Link, der sich bei jedem Start ändert.

**Nur im selben WLAN (ohne Internet):** `npm run lan` bzw. `start.bat` mit der Option `--lan` – dann steht der Link „Im selben WLAN“ im Fenster.

Technisch: `npm start` startet den Server (vorher einmal `npm run build`), `npm run lan` ohne Internet-Link. Der Server liefert das Spiel aus und verbindet die Spieler; der Gastgeber bestimmt im Spiel Start, Ziel und Ablauf. Ohne Abhängigkeiten, nur Node.js ≥ 18.


**Im claude.ai-Artefakt** braucht es keinen eigenen Server: Dort verbindet „claude.ai-Raum“ alle, die das Artefakt gerade geöffnet haben (dazu muss es mit den Freunden geteilt sein; Verbindungen zu eigenen Servern lässt claude.ai im Artefakt nicht zu).

**Open World (gemeinsam die Welt entdecken):** In der Lobby stellt der Gastgeber oben bei den Einstellungen von „🏁 Rennen“ auf „🌍 Open World“ um, wählt Startort, Uhrzeit, Wetter und Verkehr und startet. Danach fahren alle frei in derselben Welt – ohne Ziel und ohne Countdown – und sehen die Autos der anderen mit Namensschild und auf der Minikarte. Wer später dazukommt, startet direkt neben einem Freund. Mit **Esc** öffnet sich das Open-World-Menü (das Spiel läuft für die anderen weiter):

- **Freunde:** Entfernung, Richtung (Pfeil relativ zu deiner Fahrtrichtung), aktueller Ort und Zahl der Entdeckungen; „Hinfahren ➜“ springt neben den Freund.
- **Alle zu mir holen:** Der Gastgeber setzt einen Treffpunkt an seinem Standort, alle anderen springen dorthin.
- **Alle an einen Ort holen:** Der Gastgeber wählt im Open-World-Menü einen Ort aus der Liste oder sucht einen – er teleportiert sich selbst dorthin, alle anderen springen mit.
- **Entdeckte Orte:** Fährst du in die Nähe eines Orts (Stadt, Stadtteil, Dorf …), den du noch nicht kennst, erscheint „🧭 Neuer Ort entdeckt“. Die Orte jeder Runde sehen alle gemeinsam mit dem Namen des Entdeckers; welche Orte du insgesamt schon entdeckt hast, merkt sich das Spiel im Browser.
- **„⚙ Einstellungen“** öffnet das normale Einstellungsmenü (Grafik, ⚡ Performance-Modus, Sichtweite, Fahrhilfen, Ton, Anzeige) – Änderungen wirken sofort. **„🚗 Fahrzeug wechseln“** wählt ein anderes Auto; die Mitspieler sehen es sofort (Lkw gibt es online nicht).
- **Chat** und **„Open World beenden“** (Gastgeber, zurück in die Lobby).

**Navi und Weltkarte in der Open World:** Mit `Tab` (oder dem Knopf „🧭 Navi“ im Open-World-Menü) setzt jeder sein eigenes Ziel – per Suche, Letzte Ziele oder Klick auf die Weltkarte – und bekommt Route, Ansagen und Anzeige wie in der freien Fahrt. Mit `M` (oder „🗺 Weltkarte“) öffnet sich die Karte: Dort sind alle Mitspieler (farbiger Punkt mit Namen) und **ihre Ziele (⚑)** zu sehen; ein Ziel lässt sich anklicken und als eigenes Navi-Ziel übernehmen, in der Freundesliste geht das mit „🧭 Ziel“. Das eigene Ziel wird automatisch mit den anderen geteilt und verschwindet bei allen, wenn man es löscht (`Entf` oder ✕). Teleportieren gibt es online nicht – zu Freunden geht es über „Hinfahren ➜“. Im Rennen bleibt das Navi gesperrt, weil das Ziel zum Rennen gehört. Das Menü zeigt online „Fahrzeug“ (nur in der Open World), „Navi“, „Einstellungen“ und „Steuerung“ – Ort, Spielstand sowie Zeit und Wetter stellt der Gastgeber für alle ein.

Der Formel-1-Wagen RB22 ist auch im Mehrspieler-Modus wählbar; die anderen sehen dabei seine Flügelstellung, das Laden der ERS (blinkendes Rücklicht) und den Überholmodus. Während der Fahrt zeigt die Anzeige links oben die Freunde mit Entfernung und die Zahl der gemeinsamen Entdeckungen. Für Open World gelten dieselben Wege wie beim Rennen (WLAN, Internet-Link, claude.ai-Raum).

Ablauf eines Rennens: Lobby → Startaufstellung (alle laden die Welt am Start) → Countdown 3-2-1-LOS → Rennen (jeder fährt seinen eigenen Weg, das Navi schlägt einen vor) → Ergebnis nach Zielzeit; wer zwei Minuten nach dem Sieger noch nicht da ist, wird als „nicht im Ziel“ gewertet. Gastgeber ist, wer am längsten im Raum ist – verlässt er ihn, übernimmt der Nächste. Esc öffnet im Rennen das Battle-Menü (Rangliste, Aufgeben); „✕ Battle beenden“ bringt dich zurück an deinen Platz in der freien Fahrt.

## Funktionen

- **Fahrzeuge mit echten Daten:** Bugatti Chiron Super Sport, Bugatti Tourbillon, Bugatti Veyron Super Sport, Koenigsegg Jesko Absolut, Rimac Nevera, Hennessey Venom F5, SSC Tuatara, Aston Martin Valkyrie, Mercedes-AMG ONE, McLaren P1, Ferrari LaFerrari, Porsche 918 Spyder, Pagani Huayra BC, Lamborghini Revuelto – dazu der Formel-1-Rennwagen Red Bull RB22 (Saison 2026), ein Mercedes-Benz Actros mit Sattelauflieger und ein Kenworth T909 Road Train mit drei Anhängern (≈ 110 t).
  Die Modelle haben getönte, durchsichtige Scheiben mit Innenraum (Sitze, Armaturenbrett, Lenkrad), gelochte Bremsscheiben mit farbigen Bremssätteln, profilierte Reifen und Felgen mit Radmuttern oder Zentralverschluss, Bewegungsunschärfe der Felgen bei Tempo, dunkle Wabengitter, Carbon, Kennzeichen, weiche Kontaktschatten (auch beim Verkehr) und nachts Lichthöfe an Scheinwerfern und Bremsleuchten. Metallic-Lack mit feinen Flakes unter dem Klarlack (glitzern aus der Nähe im Licht), Scheinwerfer unter klarem Abdeckglas, Scheibenwischer, ausgeprägte hintere Kotflügel mit tiefer liegender Motorabdeckung wie bei echten Mittelmotor-Hypercars; je Modell nach Vorbild u. a. das gitterlose Heck des Elektro-Nevera, die schmalen LED-Rückleuchten des AMG ONE und die kantige Form des Revuelto.
  Im Menü stehen für jedes Fahrzeug Motor (Bauart, Hubraum, Zylinder, Aufladung, Anzahl Turbolader, Ladedruck), Leistung und Drehmoment mit Drehzahlen, Leerlauf/Nenndrehzahl/Begrenzer, Getriebe mit allen Übersetzungen, Antrieb, Gewicht, Abmessungen, Reifen, cw-Wert, Abtrieb, Vmax, 0–100 und 0–200 – plus Drehmoment- und Leistungskurve.
- **Formel 1 – Red Bull RB22 (2026):** nach dem neuen Reglement 2026: 768 kg Mindestgewicht (inkl. Fahrer, ohne Kraftstoff), 3,40 m Radstand, 1,90 m Breite, 18-Zoll-Räder mit 280 mm (vorn) und 375 mm (hinten) breiten Slicks. Antrieb: Red Bull Ford DM01, ein 1,6-l-V6-Turbo ohne MGU-H mit ≈ 400 kW plus MGU-K mit 350 kW (zusammen ≈ 1020 PS), Energiespeicher 4 MJ, 8-Gang-Getriebe, Push-Rod-Aufhängung vorn und hinten.
  Im Spiel: Die MGU-K gibt Leistung aus der Batterie ab (volle 350 kW bis 290 km/h, darüber abnehmend) und lädt beim Bremsen, beim Rollen und bei Teillast; ist der Speicher leer, fehlt fast die Hälfte der Leistung. **Aktive Aerodynamik:** Auf Geraden bei Vollgas flachen die Klappen von Front- und Heckflügel ab (Gerade-Modus, weniger Luftwiderstand), beim Bremsen, Lupfen oder Einlenken schließen sie (Kurven-Modus, viel Abtrieb). **Überholmodus** mit der Leertaste (ein F1-Auto hat keine Handbremse): 350 kW bis 337 km/h. **ERS abschalten** mit `H` (ein F1-Auto hat auch keine Hupe) oder per Klick auf „ERS“ in der Anzeige: Dann fährt das Auto nur mit dem Verbrenner (≈ 544 PS) und gewinnt keine Energie zurück; `H` schaltet es wieder ein. Bremsen bis ≈ 5 g bei hohem Tempo, Querbeschleunigung bis ≈ 4,5 g. **Kurven kosten kein Tempo:** Beim Abbiegen fährt der RB22 so schnell weiter wie mit denselben Pedalen geradeaus – mit Vollgas beschleunigt er in der Kurve wie auf der Geraden, beim Rollen wird er nur so langsamer wie auf der Geraden; nur Bremsen und Schleudern kosten Tempo. Anzeige unten rechts: Ladezustand, Leistung der MGU-K, Flügelmodus, Überholmodus. Das rote Regenlicht leuchtet bei Regen, Nebel und nachts und blinkt, während das Auto ohne Bremsen Energie zurückgewinnt. Kameras 3 und 4: T-Cam über der Airbox und Frontkamera vor dem Cockpit.
  Modell: schmale Pfeil-Nase mit Startnummer 3 (Max Verstappen), Halo, Fahrer mit Helm, eng anliegende Seitenkästen, Frontflügel mit zwei beweglichen Klappen, Heckflügel mit beweglicher Klappe, Diffusor, Radabdeckungen, Lackierung in Hochglanz-Blau mit Rot und Gelb – ohne Logos. Maße, Gewicht, Reifen und Leistungsgrenzen stammen aus dem FIA-Reglement und Presseberichten; Leistung im Detail, Übersetzungen, Abtrieb und Fahrleistungen (0–100 ≈ 2,5 s, ≈ 350 km/h) sind Schätzungen, weil das Team sie nicht veröffentlicht. Echte F1-Autos haben keine Scheinwerfer; damit man nachts etwas sieht, leuchtet hier trotzdem ein Lichtkegel. ABS und Traktionskontrolle sind in der Formel 1 verboten, bleiben hier aber als abschaltbare Fahrhilfen.
- **Fahrphysik:** Drehmomentkurve, Turbo-Ladedruck mit Ansprechverzögerung, Kupplung/Anfahren, Automatik oder manuell (sequenziell), Drehzahlbegrenzer, Reifenmodell (Pacejka) mit Reibungskreis, Achslastverlagerung, Abtrieb, Luftwiderstand, Steigungen, Allrad-Momentenverteilung, Traktionskontrolle, ESP, ABS, Handbremse, Motorbremse beim Lkw, Anhänger-Physik. Die Beschleunigungswerte sind auf die Herstellerangaben abgestimmt. **Direkte Lenkung** (schnelles Einlenken, auch bei hohem Tempo) und **starke Bremsen** (100–0 km/h in rund 18–21 m, Lkw rund 45–50 m) – der Formel-1-Wagen behält seine eigene Abstimmung. **Leitplanken, Tunnelwände und Brückengeländer** halten das Auto nur auf der Fahrbahn und bremsen nicht: Wer dagegen fährt, wird mit vollem Tempo an der Wand entlang umgelenkt und parallel ausgerichtet. Die Grenze liegt dort, wo man sie sieht: an der Leitplanke, der Tunnelwand bzw. der Brückenkappe. Auch Kreuzungsflächen fühlen sich so an, wie sie aussehen – die Fahrbahnhöhe folgt der gezeichneten Fläche (keine Stufen am Kreuzungsrand), und daneben ist Gelände, nicht Straße.
- **Sound:** synthetischer Motorklang passend zur Bauart (W16, V16, V8, V12, V6-Hybrid, E-Motor, Diesel), Turbo-Pfeifen, Blow-Off, Schaltknall, Reifenquietschen, Wind, Tunnelhall, Hupe.
- **Die echte Welt:** Straßen, Gebäude (mit echten Höhen), Wasser, Wald, Felder, Orte und Straßennamen aus OpenStreetMap; Gelände aus echten Höhendaten – Wiesen mit wechselnden Farbtönen (trockene und satte Flecken), Felder mit Saatreihen, Fahrgassen und Ackerrändern, erdige Steilhänge, Fels an sehr steilen Hängen und Schnee oberhalb der Schneegrenze (je nach Breite, z. B. in den Alpen ab ≈ 2200 m), Grasbüschel mit hellen Spitzen; Brücken, Tunnel, Leitplanken, Straßenlaternen; Links- oder Rechtsverkehr je nach Land. Die Welt wird beim Fahren nachgeladen – du kannst also ohne Unterbrechung von Hamburg bis Italien fahren.
- **Straßen:** Fahrbahnmarkierungen passend zu jeder Straßenklasse – Autobahnen mit Leitlinien zwischen den Spuren und breiter Randlinie, Landstraßen mit Rand- und Mittellinie (vor Kreuzungen durchgezogen), Stadtstraßen mit Mittellinie, Wohnstraßen ohne; gelbe Mittellinien in Nord- und Südamerika (in Städten doppelt durchgezogen). Echte Kreuzungsflächen mit abgerundeten Ecken und Gehwegecken, Haifischzähne an Einmündungen, Haltelinien und Zebrastreifen an großen Kreuzungen, saubere Übergänge in Kurven und an Auffahrten. Beläge: Autobahn-Asphalt, Landstraßen- und Stadtasphalt mit Flicken, Rissen und Schachtdeckeln, Schotter, Rennstrecken-Asphalt mit rot-weißen Randsteinen.
- **Brücken & Tunnel:** Jede Brücke bekommt eine passende Bauart – kurze Plattenbrücken, Balkenbrücken auf runden Stützen bzw. Doppelstützen mit Querträger, Strompfeiler im Wasser, Stabbogen- und Fachwerkbrücken über Flüsse und Kanäle, Schrägseilbrücken mit A-Pylonen und Seilfächern über breite schiffbare Gewässer (z. B. die Köhlbrandbrücke), Hängebrücken über sehr breite, Bogenbrücken unter der Fahrbahn bei hohen Talbrücken. Dazu Geländer, Betonschutzwände auf Autobahnbrücken, Gehwege auf Stadtbrücken, Widerlager mit Flügelmauern und eine Durchfahrtshöhe, die sich nach Art und Breite des Gewässers richtet (Seehafen bis ~55 m). Parallele Richtungsfahrbahnen teilen sich ein Tragwerk. Tunnel haben Portale, Wände, Decke und Licht – und man kann durch alle hindurchfahren (z. B. den Elbtunnel): Ein- und Ausfahrten haben höchstens 5 % Gefälle und schließen ohne Stufe an die Straße an. Beim Fahren bleibt das Auto auf der Fahrbahn seiner Ebene – auch an Tunnelmündern, Brückenköpfen und verzweigten Brückennetzen mit Auf- und Abfahrten. **Brücken haben keinen künstlichen Buckel mehr:** Sie verlaufen gerade von Ende zu Ende und steigen nur so weit an, wie es der Lichtraum darunter verlangt (Schiffe, Straßen ≥ 4,5 m, Bahnen ≥ 5,5 m). **Alle Auffahrten sind befahrbar:** Wo eine Rampe auf eine Brücke oder Autobahn trifft oder abzweigt, liegen beide Fahrbahnen auf gleicher Höhe, bis sie sich trennen; Geländer, Schutzwände, Leitplanken, Stützwände und Gehwege beginnen erst dort, wo sich die Fahrbahnen wirklich getrennt haben (vorher liefen sie teils quer über die Fahrbahn). Hoch liegende Rampen haben eine seitliche Begrenzung (Kurven darf man innen etwas schneiden), und Durchfahrten unter Gebäuden sind befahrbar. Über flachen Tunnelabschnitten wölbt sich das Gelände über die Röhre, am Portal schließt ein Betondach an – kein Boden, Gras oder Gebüsch ragt mehr in den Tunnel.
- **Verkehr:** viele Fahrzeuge in Städten, wenige auf dem Land; auf Autobahnen je nach Wochentag und Uhrzeit mehr oder weniger Pkw und Lkw (Berufsverkehr, Freitagnachmittag, Samstag, Sonntagsfahrverbot für Lkw in Europa). Der Verkehr lässt sich **jederzeit mit `T` ein- und ausschalten** (oder im Menü), Dichte und maximale Anzahl sind einstellbar.
- **ÖPNV – Züge, Bahnen und Busse nach echten Vorbildern:** Die Gleise, Bahnsteige und Haltestellen kommen aus den Kartendaten (OpenStreetMap): Eisenbahn, S-Bahn, U-Bahn und Straßenbahn bekommen Schienen mit Schotterbett (Straßenbahnen im Straßenraum liegen eingelassen in der Fahrbahn), Fahrleitungsmasten mit Fahrdraht an Fern-/Regionalbahnen und Straßenbahnen (S- und U-Bahnen fahren mit Stromschiene), Bahnsteige mit gelbem Warnstreifen an der Gleiskante (bei S- und Regionalbahnhöfen mit Dach, Bänken und Infosäulen); an Straßen und Straßenbahngleisen stehen Haltestellenmasten mit Schild (gelbe Scheibe, grünes H) und – in der Stadt – Wartehäuschen. Darauf fahren Fahrzeuge, die die Gleise wirklich befahren, vor Kurven bremsen, an Bahnsteigen und Haltestellen halten und sich im Blockabstand folgen (Gegenverkehr nur auf dem passenden Gleis):
  - **Hamburg:** S-Bahn Baureihe 474 und 490, U-Bahn DT5 und DT4 (auch auf dem Hochbahn-Viadukt), ICE 4 und ICE 3, Regional-Express mit Lok 146.2 und Doppelstockwagen, Regional-Triebzüge, Linienbusse in Hochbahn-Rot (Mercedes-Benz Citaro und Citaro G Gelenkbus, Solaris Urbino electric).
  - **Andere Städte:** typische Baureihen der Klasse (Niederflur-Straßenbahn, U-Bahn, S-Bahn) in den Farben des örtlichen Verkehrsunternehmens, z. B. Berlin gelb, München weiß-blau, in London rote Doppeldecker; außerhalb der Städte Regional- und Fernzüge sowie Busse in regionalen Farben (in Österreich und der Schweiz gelb).
  - **Betrieb:** Halte an echten Bahnhöfen und Haltestellen mit ihrem Namen aus den Kartendaten; Fernzüge halten nur an großen Bahnhöfen (Bahnsteige ab 150 m); nachts beleuchtete Fenster und Scheinwerfer; an Bahnübergängen hält der übrige Verkehr, sobald sich ein Zug nähert (Schranken und Warnlichter gibt es noch nicht), und ein Zug auf dem Weg ist ein echtes Hindernis (Zusammenstoß mit dem Auto). Der Fahrplan ist eine Simulation ohne echte Linien und Zeiten; Zahl und Dichte der Fahrzeuge richten sich nach Länge des Netzes und Tageszeit.
  - **Einstellungen:** Schalter „ÖPNV“ und Dichteregler im Menü „Zeit & Verkehr“ sowie Schnellschalter im Schnellmenü; im Performance-Modus fahren höchstens 8 Züge. Ohne ÖPNV werden die Gleise und Haltestellen gar nicht erst gebaut (schnelleres Laden).
- **Zeit & Wetter:** Uhrzeit, Wochentag und Datum im Menü einstellbar (Ortszeit am Fahrzeug), Zeitraffer, echter Sonnen- und Mondstand, Nacht mit beleuchteten Fenstern und Scheinwerfern.
- **Himmel:** physikalisches Himmelsmodell mit Licht-Streuung wie in der echten Atmosphäre (Rayleigh, Dunst, Ozon) – blauer Mittagshimmel, goldene Stunde, glühende Sonnenuntergänge, violette Dämmerung mit Erdschatten, tiefblaue Stunde, Sternenhimmel mit funkelnden Sternen und Mond in der richtigen Phase, nachts Stadtschein am Horizont. Haufen- und Federwolken werden von der Sonne beleuchtet: Silberränder im Gegenlicht, Abendrot auf den Wolken und Nachglühen der hohen Wolken nach Sonnenuntergang; die Wolken ziehen mit dem Wind. Sonnenlicht und Umgebungslicht kommen aus demselben Modell (goldenes Licht, lange Schatten, Spiegelungen im Lack).
- **Wetter:** Klar, Leicht bewölkt, Bewölkt, Dunst, Nebel, Regen, Gewitter und „Wechselnd“ (das Wetter ändert sich mit der Zeit). Übergänge sind fließend. Bei Regen fallen Tropfen (bei schneller Fahrt als Streifen auf das Auto zu), es spritzt auf der Fahrbahn und hinter dem Auto steigt Gischt auf; Straßen werden dunkel und glänzend, in Pfützen spiegelt sich der Himmel – auch noch eine Weile nach dem Regen. Gewitter mit Blitzen und Donner (Verzögerung nach Entfernung), Regenrauschen und nasse Reifen im Ton, Nebel und Dunst schlucken die Ferne, nachts leuchten Regenwolken über der Stadt orange-grau.
- **Kino-Effekte** (Einstellungen, abschaltbar): Bild in HDR mit Luftperspektive (Ferne wird bläulich-dunstig, zur Sonne hin golden), Lichtstrahlen durch Wolken-, Baum- und Häuserlücken, Leuchten heller Stellen (Sonne, Laternen, Scheinwerfer), filmische Tonwertkurve, Farbstimmung und feines Filmkorn.
- **Navi:** Ziel suchen (Taste `Tab` oder Menü → „Navi“), auf der Karte anklicken oder bei Suchergebnissen „➜ Navi“ wählen. Die Route wird direkt aus den OpenStreetMap-Daten der Vektorkacheln berechnet – mit Einbahnstraßen, Abbiegekosten, Autobahnauf- und -abfahrten und Kreisverkehren. Anzeige oben mit Pfeil, Entfernung, Straßenname, „Dann“-Hinweis, Restweg, Fahrzeit und Ankunftszeit; die Route leuchtet als Band mit Pfeilen auf der Fahrbahn und erscheint auf der Minikarte und der Weltkarte. Sprachansagen auf Deutsch („In 300 Metern rechts abbiegen auf …“, Taste `^` wiederholt). Wer abweicht oder wendet, bekommt automatisch eine neue Route; beginnt sie hinter dem Auto, heißt es „Bitte wenden“. Ziel löschen: ✕ oben rechts in der Navi-Anzeige, Taste `Entf` (oder Rücktaste) oder „✕ Ziel löschen“ im Navi-Menü bzw. auf der Weltkarte – unter „Letzte Ziele“ lässt es sich wieder wählen. Nah am Auto wird mit dem vollständigen Straßennetz gerechnet, weiter entfernt mit den Hauptstraßen; unterwegs wird laufend verfeinert. Reichweite bis 1000 km Luftlinie, z. B. Hamburg → Berlin (≈ 290 km über die A 24) oder Hamburg → München.
- **Spielstand (lokal gespeichert):** Der aktuelle Stand – Position und Fahrtrichtung, Fahrzeug, Uhrzeit, Wetter, Licht, Verkehr, Kamera, Navi-Ziel und gefahrene Kilometer – wird während der Fahrt alle 10 Sekunden und beim Schließen der Seite im Browser gespeichert. Beim nächsten Öffnen heißt es „Willkommen zurück! ▶ Weiterfahren“. Dazu eigene Speicherplätze (Menü → „Spielstand“), Schnellspeichern mit `Strg+S` sowie Export/Import als Datei, um Stände zu sichern oder auf ein anderes Gerät mitzunehmen. Mit `?neu` in der Adresse startet das Spiel ohne den letzten Stand.
- **Battle – Rennen gegen Freunde:** eigener Mehrspieler-Modus (Knopf „⚔ Battle“ im Menü), getrennt von der freien Fahrt. Raum erstellen oder per Code beitreten, Gastgeber wählt Start und Ziel (fester Ort, Suche oder Zufallsziel 2/5/10 km), Uhrzeit, Wetter, Verkehr und Zusammenstöße; alle werden in eine Startaufstellung teleportiert, Countdown, und das Navi zeigt jedem den Weg – wer zuerst im Ziel ist, gewinnt. Live-Rangliste, Gegner mit Namensschild in ihrer Wunschfarbe und auf der Minikarte, Chat, Ergebnisliste. Läuft über den mitgelieferten Battle-Server (siehe unten) oder im claude.ai-Artefakt über dessen Echtzeit-Raum.
- **Startort auf der Karte wählen:** Im Startmenü „🗺 Startort auf Karte wählen“ – Punkt anklicken, „Hier losfahren“.
- **Teleport:** Ortssuche (z. B. „Elbtunnel Hamburg“), Koordinaten, anklickbare Weltkarte (Taste `M`, jederzeit) und bekannte Strecken (Elbtunnel/A7, Brenner, Nordschleife, Monaco, Stilfser Joch, Transfăgărășan, Big Sur, Las Vegas, New York, Tokio, Dubai, Outback/Stuart Highway u. a.).

## Steuerung

| Taste | Funktion |
|---|---|
| W / ↑ | Gas |
| S / ↓ | Bremse (im Stand halten = Rückwärtsgang) |
| A D / ← → | Lenken |
| Leertaste | Handbremse (Formel 1: Überholmodus) |
| E / Shift · Q / Strg | Hoch-/Herunterschalten (manuell) |
| G | Automatik / manuell |
| C oder 1–5 | Kamera (Verfolger, weit, Motorhaube, Stoßstange, Kino) |
| Maus ziehen / Mausrad | Umschauen / Zoom |
| B | Nach hinten schauen |
| T | Verkehr an / aus |
| Tab | Navi: Ziel eingeben, Route, Wegbeschreibung |
| Strg + S | Schnellspeichern (Spielstand) |
| ^ | Navi-Ansage wiederholen |
| Entf | Navi-Ziel löschen |
| M | Weltkarte – überallhin teleportieren (oder Navi-Ziel setzen) |
| R | Zurück auf die Straße |
| L | Licht (Automatik / an / aus) |
| H | Hupe (Formel 1: ERS an/aus) |
| J | Traktionskontrolle an / aus |
| N | Zeitraffer umschalten |
| U | km/h ↔ mph |
| K | Ton aus / an |
| O | HUD ein / aus |
| F | Vollbild |
| Esc / P | Menü (Pause) |

Gamepads (Xbox-/PlayStation-Layout) werden ebenfalls unterstützt: RT Gas, LT Bremse, linker Stick lenken, A Handbremse, RB/LB schalten, Y Kamera, B zurücksetzen, Start Menü, Select Karte.

## Gut zu wissen

- **Datenquellen:** Kartendaten © [OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright) (ODbL), Vektorkacheln von [OpenFreeMap](https://openfreemap.org) im OpenMapTiles-Schema, Höhendaten aus den [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (SRTM, GMTED u. a.), Ortssuche über [Photon](https://photon.komoot.io) bzw. Nominatim, Weltkarte mit MapLibre GL.
- **Genauigkeit:** Leistung, Drehmoment, Drehzahlen, Gewicht, Maße, Getriebeart und Fahrleistungen sind Herstellerangaben (gerundet). Einzelne Getriebeübersetzungen und die genaue Form der Drehmomentkurven veröffentlichen die Hersteller meist nicht – hier sind es plausible Näherungen. Die Hypercars sind nach Fotos und Herstellerbeschreibungen nachgebaut (Proportionen, Scheinwerfer- und Rückleuchten-Signatur, Lufteinlässe, Finnen, Flügel, Diffusor, Auspuff), bleiben aber vereinfachte Modelle ohne Herstellertexturen.
- **Gebäude** werden aus den OSM-Grundrissen und -Höhen erzeugt (keine fotorealistischen Texturen). Wo OSM keine Höhe kennt, wird eine typische Höhe angenommen.
- **Verkehr** fährt auf dem echten Straßennetz; die Mengen beruhen auf typischen Tagesgängen, nicht auf Live-Verkehrsdaten.
- **ÖPNV-Fahrzeuge:** Länge, Breite, Höhe und Aufbau der Bahnen und Busse folgen den bekannten Baureihen, die Maße sind aber gerundet und die Modelle vereinfacht (keine Herstellertexturen, keine Innenräume). Außerhalb Hamburgs fahren typische Fahrzeuge der jeweiligen Klasse in den Farben des örtlichen Unternehmens – nicht die dort tatsächlich eingesetzte Baureihe. Streckenverlauf, Bahnsteige und Haltestellen stammen aus OpenStreetMap; Fahrpläne, Linien und Fahrziele gibt es nicht.
- **Navi:** Fahrzeiten beruhen auf typischen Geschwindigkeiten je Straßenklasse (Stadt/Land), nicht auf Live-Verkehr oder Tempolimits. Die gröberen Kartenstufen enthalten keine Abbiegeverbote; fern vom Auto ist die Route deshalb eine Näherung und wird beim Näherkommen fein nachgerechnet. In der Offline-Fassung sind Ziele nur innerhalb des Kartenausschnitts möglich.
- **Battle:** Jeder Rechner berechnet die Fahrphysik seines eigenen Autos und misst seine Zeit selbst ab seinem „LOS!“; die anderen Autos werden etwa zehnmal pro Sekunde übertragen und flüssig nachgeführt (rund 0,15 s Verzögerung). Zusammenstöße schieben jeweils das eigene Auto weg. Der Server ist für Freunde gedacht, nicht für öffentliche Turniere (keine Anmeldung, keine Schummelprüfung).
- **Spielstände** liegen im lokalen Speicher des Browsers (localStorage) – pro Gerät und Browser, im privaten Modus nur bis zum Schließen. Zum Sichern „Exportieren“ nutzen.
- **⚡ Performance-Modus (für schwache PCs):** Ein Schalter oben in den Einstellungen stellt alles auf flüssig – Grafik „Minimal“, Sichtweite nah, 75 % Auflösung (Pixeldichte höchstens 1), keine Schatten und Kino-Effekte, höchstens 40 Verkehrsfahrzeuge, Himmel in halber Auflösung und ohne Kantenglättung (ab dem nächsten Start). Bäume bleiben an. Ausschalten holt die vorherigen Einstellungen zurück; ändert man selbst eine Grafik-Einstellung, endet der Modus. Rechner ohne Grafikkarte (Software-Darstellung) starten gleich damit. Im Test mit Software-Darstellung: ein Drittel der Dreiecke, rund dreimal so viele Bilder pro Sekunde.
- **Leistung und Sichtweite:** Rund ums Auto wird alles mit vollem Detail gebaut (Straßen, Bäume, Laternen); weiter draußen bis zur Sichtweite nur grobes Gelände mit Bodentextur und große Gebäude. So reicht die Sicht bis „Extrem“ (≈ 10 km) bei deutlich weniger Zeichenaufwand (bei „Weit“ etwa halb so viele Dreiecke wie vorher). Die Stufe „Sparsam“ ist für schwache Rechner: **Bäume bleiben an**, nur mit weniger Bäumen je Kachel und 3D-Modellen nur ganz nah. Beim ersten Start wählt das Spiel die Qualität nach der Hardware (Software-Renderer, Handy, wenige Prozessorkerne oder integrierte Grafik → Sparsam/Niedrig). Die Auflösung passt sich automatisch an: sinkt die Bildrate, wird sie stufenweise gesenkt (bis 55 %) und bei Reserve wieder erhöht; reicht das nicht, schaltet das Spiel zuerst die Schatten, dann die Kino-Effekte ab (Meldung im Spiel, in den Einstellungen wieder einschaltbar). Bei ruckelnder Darstellung außerdem Sichtweite „Nah“ wählen. Online werden ferne Kacheln aus dem Internet nachgeladen – „Extrem“ braucht beim Start entsprechend mehr Daten.
- **Eigene Kartenserver** lassen sich per URL-Parameter setzen: `?tiles=https://…/{z}/{x}/{y}.pbf` (OpenMapTiles-Schema, Zoomstufe 14), `?tilejson=…`, `?dem=…` (Terrarium-PNG). Weitere Parameter: `?lat=…&lon=…&heading=…` (Startpunkt), `?preset=elbtunnel`, `?car=nevera`, `?hour=21.5`, `?autostart=1`.

## Aufbau des Quellcodes

```
src/
  main.js              Hauptprogramm (Spielschleife, Teleport, Zeit, Verkehr, Kollisionen)
  vehicles/specs.js    Fahrzeugdatenbank mit technischen Daten
  vehicles/physics.js  Fahrdynamik (Motor, Turbo, Getriebe, Reifen, Aerodynamik, Assistenzsysteme)
  vehicles/models.js   3D-Modelle (Auswahl, Lkw, Verkehrsfahrzeuge, Linienbusse)
  vehicles/body.js     Karosserie-Generator (Querschnitte, Radläufe, Glas, Säulen), Räder
  vehicles/hypercar.js Hypercar aus Karosserie, Detail-Baukasten und Rädern
  vehicles/formula.js  Formel-1-Auto (Reglement 2026): Monocoque, Halo, Flügel mit beweglichen Klappen, Aufhängung
  vehicles/designs.js  Form und Details jedes Hypercars nach echtem Vorbild
  vehicles/decal.js    Abziehbilder auf gewölbten Flächen, Flügelprofile, Finnen, Hutzen
  vehicles/textures.js Prozedurale Texturen (Wabengitter, Carbon, Kennzeichen, Kontaktschatten, Lichthof)
  traffic/traffic.js   KI-Verkehr (Folgemodell, Spurwechsel, Tages-/Wochengang)
  transit/transit.js   ÖPNV: Gleisnetz, Zugbetrieb (Blockabstand, Halte, Bahnübergänge, Kollision), Darstellung
  transit/fleet.js     ÖPNV: Fahrzeugpark (Baureihen, Wagenfolgen, Farben je Stadt)
  transit/stock.js     ÖPNV: Generator für Schienenfahrzeuge (Wagenkasten, Fenster, Türen, Drehgestelle, Stromabnehmer)
  worker/transit.js    ÖPNV im Worker: Gleise, Schotterbett, Masten, Bahnsteige, Haltestellen aus den Kartendaten
  navi/graph.js        Navi: Straßengraph aus einer Vektorkachel beliebiger Zoomstufe
  navi/astar.js        Navi: Graph zusammensetzen, Einrasten, kantenbasiertes A* mit Einbahn und Abbiegekosten
  navi/guidance.js     Navi: Routengeometrie, Straßennamen, Fahranweisungen auf Deutsch
  navi/router.js       Navi im Worker: Kachelauswahl je Entfernung (z9–z14), Laden, Suche
  navi/navi.js         Navi im Spiel: Ziel, Fortschritt, Ansagen, Neuberechnung
  navi/ribbon.js       Navi: Routenband auf der Fahrbahn und Zielsäule
  navi/icons.js        Navi: Pfeilsymbole, Entfernungen und Zeiten als Text
  save/savegame.js     Spielstand: Autosave, Speicherplätze, Export/Import (localStorage)
  save/savepane.js     Menü-Reiter „Spielstand“
  battle/battle.js     Battle: Räume, Gastgeber-Logik, Startaufstellung, Countdown, Ziel, Wertung
  battle/net.js        Battle: Verbindung zum Battle-Server (WebSocket) oder zum claude.ai-Raum
  battle/remote.js     Battle: Autos der Mitspieler (Interpolation, Namensschild, Kollision)
  battle/ui.js         Battle: Verbinden, Lobby, Chat, Rennanzeige, Ergebnis
  battle/protocol.js   Battle: gemeinsame Festlegungen für Spiel und Server
  worker/roadlayout.js Straßen: Querschnitt, Beläge, Markierungslinien je Klasse und Land
  worker/junctions.js  Straßen: Kreuzungen (Rückversatz, Flächen, Ecken, Halte-/Wartelinien, Zebrastreifen)
  worker/bridges.js    Brücken: Überbau, Geländer, Pfeiler, Widerlager, Pylone/Seile, Bogen, Fachwerk, Tunnelportale
  world/               Kachel-Streaming, Straßengraph, Texturen
  worker/              Web Worker: Vektorkacheln dekodieren, Straßen/Brücken/Tunnel, Gelände, Gebäude
  env/environment.js   Himmel, Sonne, Mond, Sterne, Nebel, Licht
  audio/audio.js       Motorsound (WebAudio)
  ui/                  HUD, Menüs, Kamera, Eingabe, Startorte
  offline.js           Offline-Modus: Daten aus mitgelieferten Dateien oder aus einem in die Seite eingebetteten Paket
tools/
  artifact.mjs         baut die Offline-Fassung mit Kartenausschnitt (build/artifact/ und, mit --single, eine Einzeldatei)
server/
  battle-server.mjs    Battle-Server: liefert das Spiel aus, WebSocket-Räume, Adressen für Freunde (WLAN/Internet)
  tunnel.mjs           Internet-Tunnel: cloudflared finden oder laden, Cloudflare-Quick-Tunnel starten und überwachen
  addresses.mjs        Heimnetz-Adresse des Rechners und ob ein Besucher über den Internet-Link kommt
```
