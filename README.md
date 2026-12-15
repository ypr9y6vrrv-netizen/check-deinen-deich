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

**Einfach starten (ein Klick):** `start-server.bat` (Windows, Doppelklick) bzw. `./start-server.sh` (macOS/Linux). Die Datei installiert beim ersten Start die Pakete, baut das Spiel und fragt, wie die Freunde verbinden sollen: 1 = WLAN/Tailscale, 2 = Internet mit Cloudflare-Tunnel, 3 = Internet mit Tailscale Funnel. Mit Argument ohne Rückfrage, z. B. `start-server.bat 2` oder `./start-server.sh 2`.

Alternativ von Hand – einer startet den Battle-Server (Node.js ≥ 18, keine weiteren Pakete nötig):

```bash
npm run build             # einmalig, falls dist/game.js fehlt
npm run server            # Freunde im selben WLAN oder Tailscale-Netz   (oder: node server/battle-server.mjs --port 8091)
npm run server:internet   # zusätzlich über das Internet: Cloudflare-Tunnel (siehe unten)
npm run server:funnel     # zusätzlich über das Internet: Tailscale Funnel (siehe unten)
```

Der Server liefert das Spiel aus und zeigt die Adressen an, z. B. `http://192.168.1.20:8091/?battle`. Freunde im **selben WLAN** öffnen diese Adresse im Browser, landen direkt im Battle-Modus und können dem Raum per Code oder über „Offene Räume“ beitreten; der Einladungslink (`…/?battle=CODE`) füllt den Code schon aus. Man kann auch eine andere Fassung des Spiels nutzen und dort unter „Battle-Server“ die Adresse eintragen.

**Über das Internet (eingebauter Tunnel):** Mit `npm run server:internet` (oder `node server/battle-server.mjs --tunnel`) startet der Server zusätzlich einen kostenlosen Cloudflare-„Quick Tunnel“ – ohne Konto und ohne Router-Einstellungen – und zeigt eine https-Adresse an, z. B. `https://wild-sun-river-cat.trycloudflare.com/?battle`. Im Spiel steht sie unter „Adressen für deine Freunde“, und „🔗 Einladung kopieren“ nimmt sie in den Einladungslink (dazu den WLAN-Link für Freunde im selben Netz). Gut zu wissen:

- Beim ersten Start lädt der Server einmalig das offizielle Tunnelprogramm `cloudflared` von Cloudflares GitHub-Seite (einige zehn MB) nach `server/.bin/`. Ist `cloudflared` schon installiert (im PATH) oder per `CLOUDFLARED=/pfad/zu/cloudflared` angegeben, wird das genommen.
- Die Adresse gilt, solange der Server läuft, und ist bei jedem Start neu. Wer sie kennt, kann mitspielen – also nur an Freunde weitergeben. Über den Tunnel erreichbar sind nur das Spiel und die Battle-Räume, keine anderen Dateien deines Rechners; Gäste aus dem Internet bekommen weder deine Heimnetz- noch deine Tailscale-Adresse angezeigt. Cloudflare sieht Quick Tunnels zum Ausprobieren vor – für eine Runde mit Freunden reicht das.
- Klappt der Tunnel nicht (z. B. Firmennetz oder Firewall), läuft der Server im Heimnetz weiter und zeigt die letzten Meldungen von cloudflared. Liegt eine eigene `~/.cloudflared/config.yml` vor, kann der Quick Tunnel streiken – dann die Datei vorübergehend umbenennen.
- Ohne Tunnel geht es auch: Port 8091 am Router auf den Rechner mit dem Server weiterleiten und die öffentliche Adresse weitergeben. Von einer https-Seite aus verlangen Browser eine verschlüsselte Verbindung (`wss://`) – der Tunnel liefert sie mit.

**Mit Tailscale:** Hast du Tailscale auf dem Rechner mit dem Server, zeigt `npm run server` die Tailscale-Adresse (`100.x.y.z`) schon beim normalen Start an – im Terminal und im Spiel unter „Adressen für deine Freunde“ („Mit Tailscale“); sie landet auch im Einladungstext. Sie gilt nur für Geräte in deinem Tailscale-Netz: Freunde installieren Tailscale und werden entweder in dein Netz eingeladen (Admin-Konsole → Users) oder du teilst nur diesen Rechner mit ihnen (Admin-Konsole → Machines → Share; dafür brauchen sie ein eigenes Tailscale-Konto). Dafür ist die Verbindung privat und verschlüsselt, ganz ohne öffentliche Adresse.

Für Freunde **ohne** Tailscale gibt es `npm run server:funnel` (oder `--funnel`): Tailscale stellt den Server dann als `https://rechnername.dein-tailnet.ts.net` ins Internet – ein öffentlicher Link wie beim Cloudflare-Tunnel, der sich aber nicht ändert und kein `cloudflared` braucht. Voraussetzungen: Tailscale ab Version 1.38.3 sowie MagicDNS, HTTPS-Zertifikate und Funnel in deinem Tailscale-Konto. Beim ersten Start zeigt Tailscale im Terminal einen Link zum Freischalten; nach dem Bestätigen geht es von selbst weiter. Unter Linux fehlt manchmal die Berechtigung – einmalig `sudo tailscale set --operator=$USER`. Die Freigabe endet mit dem Server (Strg+C); für Funnel gelten Bandbreitengrenzen von Tailscale. Das Programm wird im PATH und an den üblichen Orten gesucht, sonst mit `TAILSCALE=/pfad/zu/tailscale` angeben.

**Im claude.ai-Artefakt** braucht es keinen eigenen Server: Dort verbindet „claude.ai-Raum“ alle, die das Artefakt gerade geöffnet haben (dazu muss es mit den Freunden geteilt sein; Verbindungen zu eigenen Servern lässt claude.ai im Artefakt nicht zu).

**Open World (gemeinsam die Welt entdecken):** In der Lobby stellt der Gastgeber oben bei den Einstellungen von „🏁 Rennen“ auf „🌍 Open World“ um, wählt Startort, Uhrzeit, Wetter und Verkehr und startet. Danach fahren alle frei in derselben Welt – ohne Ziel und ohne Countdown – und sehen die Autos der anderen mit Namensschild und auf der Minikarte. Wer später dazukommt, startet direkt neben einem Freund. Mit **Esc** öffnet sich das Open-World-Menü (das Spiel läuft für die anderen weiter):

- **Freunde:** Entfernung, Richtung (Pfeil relativ zu deiner Fahrtrichtung), aktueller Ort und Zahl der Entdeckungen; „Hinfahren ➜“ springt neben den Freund.
- **Alle zu mir holen:** Der Gastgeber setzt einen Treffpunkt an seinem Standort, alle anderen springen dorthin.
- **Alle an einen Ort holen:** Der Gastgeber wählt im Open-World-Menü einen Ort aus der Liste oder sucht einen – er teleportiert sich selbst dorthin, alle anderen springen mit.
- **Entdeckte Orte:** Fährst du in die Nähe eines Orts (Stadt, Stadtteil, Dorf …), den du noch nicht kennst, erscheint „🧭 Neuer Ort entdeckt“. Die Orte jeder Runde sehen alle gemeinsam mit dem Namen des Entdeckers; welche Orte du insgesamt schon entdeckt hast, merkt sich das Spiel im Browser.
- **„⚙ Einstellungen“** öffnet das normale Einstellungsmenü (Grafik, ⚡ Performance-Modus, Sichtweite, Fahrhilfen, Ton, Anzeige) – Änderungen wirken sofort. **„🚗 Fahrzeug wechseln“** wählt ein anderes Auto; die Mitspieler sehen es sofort (Lkw gibt es online nicht).
- **Chat** und **„Open World beenden“** (Gastgeber, zurück in die Lobby).

**Navi und Weltkarte in der Open World:** Mit `Tab` (oder dem Knopf „🧭 Navi“ im Open-World-Menü) setzt jeder sein eigenes Ziel – per Suche, Letzte Ziele oder Klick auf die Weltkarte – und bekommt Route, Ansagen und Anzeige wie in der freien Fahrt. Mit `M` (oder „🗺 Weltkarte“) öffnet sich die Karte: Dort sind alle Mitspieler (farbiger Punkt mit Namen) und **ihre Ziele (⚑)** zu sehen; ein Ziel lässt sich anklicken und als eigenes Navi-Ziel übernehmen, in der Freundesliste geht das mit „🧭 Ziel“. Das eigene Ziel wird automatisch mit den anderen geteilt und verschwindet bei allen, wenn man es löscht (`Entf` oder ✕). Teleportieren gibt es online nicht – zu Freunden geht es über „Hinfahren ➜“. Im Rennen bleibt das Navi gesperrt, weil das Ziel zum Rennen gehört. Das Menü zeigt online „Fahrzeug“ (nur in der Open World), „Navi“, „Einstellungen“ und „Steuerung“ – Ort, Spielstand sowie Zeit und Wetter stellt der Gastgeber für alle ein.

Der Formel-1-Wagen RB22 ist auch im Mehrspieler-Modus wählbar; die anderen sehen dabei seine Flügelstellung, das Laden der ERS (blinkendes Rücklicht) und den Überholmodus. Während der Fahrt zeigt die Anzeige links oben die Freunde mit Entfernung und die Zahl der gemeinsamen Entdeckungen. Für Open World gelten dieselben Wege wie beim Rennen (WLAN, Tailscale, Tunnel, claude.ai-Raum).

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
  vehicles/models.js   3D-Modelle (Auswahl, Lkw, Verkehrsfahrzeuge)
  vehicles/body.js     Karosserie-Generator (Querschnitte, Radläufe, Glas, Säulen), Räder
  vehicles/hypercar.js Hypercar aus Karosserie, Detail-Baukasten und Rädern
  vehicles/formula.js  Formel-1-Auto (Reglement 2026): Monocoque, Halo, Flügel mit beweglichen Klappen, Aufhängung
  vehicles/designs.js  Form und Details jedes Hypercars nach echtem Vorbild
  vehicles/decal.js    Abziehbilder auf gewölbten Flächen, Flügelprofile, Finnen, Hutzen
  vehicles/textures.js Prozedurale Texturen (Wabengitter, Carbon, Kennzeichen, Kontaktschatten, Lichthof)
  traffic/traffic.js   KI-Verkehr (Folgemodell, Spurwechsel, Tages-/Wochengang)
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
  tailscale.mjs        Tailscale Funnel: tailscale finden, „tailscale funnel“ starten und überwachen
  addresses.mjs        Adressen für Freunde (Heimnetz, Tailscale) und woher ein Besucher kommt (direkt, Tailscale, Tunnel)
```
