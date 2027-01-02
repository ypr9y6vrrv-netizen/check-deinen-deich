# Weltfahrt – Hypercars auf der echten Erde

Ein Fahrspiel im Browser: echte Hypercars, ein Formel-1-Auto der Saison 2026 (und zwei Lkw) mit echten technischen Daten auf einer 1:1-Nachbildung der Erde – mit echten Straßen, 3D-Gebäuden, Gelände, Brücken, Tunneln und KI-Verkehr. Du kannst jederzeit überallhin springen: z. B. in Hamburg vor den Elbtunnel und die A7 bis nach Italien fahren, oder mit dem Road Train durchs australische Outback. Allein gibt es dazu einen **realistischen Modus** mit Tank, Geld, Blitzern und Polizei, online **Rennen, Open World und Verstecken**.

## Route vorladen

Sobald im Navi ein Ziel steht, lädt das Spiel die Karte entlang der Route (5 Kacheln breit, samt Höhen) im Voraus in den Arbeitsspeicher; unten steht der Fortschritt. So muss unterwegs nicht auf den Kartenserver gewartet werden. Die Kacheln entlang des Fahrwegs werden zuerst gebaut; kommt der Rechner trotzdem nicht nach, nimmt das Spiel sanft Tempo heraus, statt einen Ladebildschirm zu zeigen. Sehr lange Routen werden abschnittsweise nachgeladen. Beim Neuladen der Seite wird neu geladen.

## Hilti-Passat

In der Fahrzeugauswahl unter „Firmenwagen“. Während der Fahrt **1-2-3-4** tippen: normale Straßenfahrt bis 2.000 km/h (Allradantrieb, Straßenphysik wie beim F1, bleibt am Boden). **1-2-3-4-5**: Warp bis 50.000 km/h, der Wagen hebt ab. Derselbe Code nochmal schaltet ab. Gas beschleunigt, Bremse verzögert. Im Warp hebt der Wagen ab, und die Karte wird erst beim Langsamerwerden wieder geladen. Nicht im Rennen und nicht im realistischen Modus.

## Wetter-App

Im Menü (**Esc**) unter **Wetter**: Wetter am Standort des Autos mit aktuellen Werten, Regen der nächsten 2 Stunden, 24-Stunden- und 10-Tage-Vorhersage, Regenradar der letzten 2 Stunden, Luftqualität, Pollen und (in Deutschland) amtlichen DWD-Warnungen. Braucht Internet.

## Live-Wetter

Unter **Zeit & Verkehr** (oder Taste Z) als Wetter **Live** wählen: Wolken, Regen, Gewitter, Nebel, Sicht und Wind folgen dem echten Wetter am Ort des Autos (alle 10 Minuten oder nach 10 km neu, Daten von [Open-Meteo](https://open-meteo.com), CC BY 4.0). Dafür gehen die gerundeten Koordinaten des Autos an diesen Dienst. Schnee wird nur angezeigt, nicht dargestellt; die Uhrzeit bleibt die des Spiels. In der Artefakt-Ansicht sind fremde Server gesperrt.

## NO₂-Boost

**,** (Komma, auch auf dem Ziffernblock) gedrückt halten: in jedem Fahrzeug rund 30 % höheres Höchsttempo und kräftigerer Schub. Die Anzeige unten lädt in 10 s von 0 auf 100 %, eine volle Ladung reicht 30 s. Geladen wird, solange die Taste nicht gedrückt ist.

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
- mit `--single` zusätzlich `build/weltfahrt-hamburg.html` – **eine einzige, rund 29 MB große HTML-Datei**, die Spiel und Kartendaten enthält und per Doppelklick ohne Server und ohne Internet läuft.

Suche, Karte und Startpunkte sind auf den Ausschnitt beschränkt. Wer über den Rand hinausfährt, wird kurz dahinter auf die nächste Straße im Ausschnitt zurückgesetzt. Mit `--no-osm` entfallen Einzelbäume, Hecken und Windräder (Overpass-Daten). Die große Datei liegt nicht im Repository (`build/` ist ignoriert), lässt sich aber mit dem Befehl oben jederzeit neu erzeugen.

## Online mit Freunden – Rennen, Open World und Verstecken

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

**Navi und Weltkarte in der Open World:** Mit `Tab` (oder dem Knopf „Navi“ im Open-World-Menü) setzt jeder sein eigenes Ziel – per Suche, Letzte Ziele oder Klick auf die Weltkarte – und bekommt Route, Ansagen und Anzeige wie in der freien Fahrt. Mit `M` (oder „🗺 Weltkarte“) öffnet sich die Karte: Dort sind alle Mitspieler (farbiger Punkt mit Namen) und **ihre Ziele (⚑)** zu sehen; ein Ziel lässt sich anklicken und als eigenes Navi-Ziel übernehmen, in der Freundesliste geht das mit „🧭 Ziel“. Das eigene Ziel wird automatisch mit den anderen geteilt und verschwindet bei allen, wenn man es löscht (`Entf` oder ✕). Teleportieren gibt es online nicht – zu Freunden geht es über „Hinfahren ➜“. Im Rennen bleibt das Navi gesperrt, weil das Ziel zum Rennen gehört. Das Menü zeigt online „Fahrzeug“, „Realistisch“ (nur in der Open World), „Navi“, „Einstellungen“ und „Steuerung“ – Ort, Spielstand sowie Zeit und Wetter stellt der Gastgeber für alle ein.

Der Formel-1-Wagen RB22 ist auch im Mehrspieler-Modus wählbar; die anderen sehen dabei seine Flügelstellung, das Laden der ERS (blinkendes Rücklicht) und den Überholmodus. Während der Fahrt zeigt die Anzeige links oben die Freunde mit Entfernung und die Zahl der gemeinsamen Entdeckungen. Für Open World gelten dieselben Wege wie beim Rennen (WLAN, Internet-Link, claude.ai-Raum).

**🙈 Verstecken (Hide and Seek):** In der Lobby stellt der Gastgeber auf „🙈 Verstecken“ um; mindestens zwei Spieler sind nötig.

1. **Stadt:** Das Spiel zieht drei zufällige von 145 deutschen Städten, alle stimmen ab, die Mehrheit entscheidet (bei Gleichstand das Los). „🎲 Drei andere Städte“ zieht neu. In der Offline-Fassung stehen Hamburger Stadtteile zur Wahl.
2. **Sucher:** Alle starten in der Stadtmitte, dort wird der Sucher ausgelost (automatisch einer, ab 6 Spielern zwei, ab 11 drei – oder fest eingestellt).
3. **Verstecken:** 5 Minuten Zeit. Der Sucher steht solange und sieht nichts.
4. **Suchen:** Die Verstecker dürfen weiterfahren, aber nur im Spielgebiet (Kreis von 1,5, 3 oder 5 km um die Stadtmitte). Wer es verlässt, ist nach 15 Sekunden für alle sichtbar und gilt nach 60 Sekunden als gefunden. Gefunden ist, wem ein Sucher bis auf 10 m nahe kommt; auf Wunsch suchen Gefundene mit.
5. **Anzeige:** In jedem 5-Minuten-Abschnitt erscheinen einmal, zu einem zufälligen Zeitpunkt, für 20 Sekunden alle Spieler auf der Karte und als Lichtsäule in der Welt – **Verstecker rot, Sucher blau**.
6. **Zone:** Nach 30 Minuten Suche schrumpft das Spielgebiet laufend, bis nach weiteren 20 Minuten nur noch ein Kreis von 40 m übrig ist.
7. **Ende:** Die Runde ist erst vorbei, wenn alle gefunden sind. Die Ergebnisliste zeigt, wer am längsten versteckt blieb.

Solange man sich versteckt, zeigt das Spiel den anderen weder Namensschild noch Punkt auf der Karte. Navi und Weltkarte bleiben benutzbar, Teleportieren nicht.

**Dieselben Autos, Busse und Züge für alle:** In Rennen, Open World und Verstecken berechnet nur der Rechner des Gastgebers den Verkehr, die Züge, die Bahnschranken und den Ampeltakt; alle anderen zeigen genau diese Fahrzeuge an. Fahren die Spieler weit auseinander, rechnet der Gastgeber rund um jeden mit. Verlässt er den Raum, übernimmt der nächste Spieler, und die Fahrzeuge fahren einfach weiter. Wer ein Auto rammt, bremst es bei allen.

Ablauf eines Rennens: Lobby → Startaufstellung (alle laden die Welt am Start) → Countdown 3-2-1-LOS → Rennen (jeder fährt seinen eigenen Weg, das Navi schlägt einen vor) → Ergebnis nach Zielzeit; wer zwei Minuten nach dem Sieger noch nicht da ist, wird als „nicht im Ziel“ gewertet. Gastgeber ist, wer am längsten im Raum ist – verlässt er ihn, übernimmt der Nächste. Esc öffnet im Rennen das Battle-Menü (Rangliste, Aufgeben); „✕ Battle beenden“ bringt dich zurück an deinen Platz in der freien Fahrt.

## Funktionen

- **Fahrzeuge mit echten Daten:** Bugatti Chiron Super Sport, Bugatti Tourbillon, Bugatti Veyron Super Sport, Koenigsegg Jesko Absolut, Rimac Nevera, Hennessey Venom F5, SSC Tuatara, Aston Martin Valkyrie, Mercedes-AMG ONE, McLaren P1, Ferrari LaFerrari, Porsche 918 Spyder, Pagani Huayra BC, Lamborghini Revuelto – dazu der Formel-1-Rennwagen Red Bull RB22 (Saison 2026), ein Mercedes-Benz Actros mit Sattelauflieger und ein Kenworth T909 Road Train mit drei Anhängern (≈ 110 t). Beide Lkw fahren mit echten Längen (16,5 m und rund 51 m); Auflieger und Dollys laufen in Kurven einzeln nach, und Verkehr, Züge und Fußgänger nehmen die Anhänger als Hindernis wahr.
  Die Modelle haben getönte, durchsichtige Scheiben mit Innenraum (Sitze, Armaturenbrett, Lenkrad), gelochte Bremsscheiben mit farbigen Bremssätteln, profilierte Reifen und Felgen mit Radmuttern oder Zentralverschluss, Bewegungsunschärfe der Felgen bei Tempo, dunkle Wabengitter, Carbon, Kennzeichen, weiche Kontaktschatten (auch beim Verkehr) und nachts Lichthöfe an Scheinwerfern und Bremsleuchten. Metallic-Lack mit feinen Flakes unter dem Klarlack (glitzern aus der Nähe im Licht), Scheinwerfer unter klarem Abdeckglas, Scheibenwischer, ausgeprägte hintere Kotflügel mit tiefer liegender Motorabdeckung wie bei echten Mittelmotor-Hypercars; je Modell nach Vorbild u. a. das gitterlose Heck des Elektro-Nevera, die schmalen LED-Rückleuchten des AMG ONE und die kantige Form des Revuelto.
  Im Menü stehen für jedes Fahrzeug Motor (Bauart, Hubraum, Zylinder, Aufladung, Anzahl Turbolader, Ladedruck), Leistung und Drehmoment mit Drehzahlen, Leerlauf/Nenndrehzahl/Begrenzer, Getriebe mit allen Übersetzungen, Antrieb, Gewicht, Abmessungen, Reifen, cw-Wert, Abtrieb, Vmax, 0–100 und 0–200 – plus Drehmoment- und Leistungskurve.
- **Formel 1 – Red Bull RB22 (2026):** nach dem neuen Reglement 2026: 768 kg Mindestgewicht (inkl. Fahrer, ohne Kraftstoff), 3,40 m Radstand, 1,90 m Breite, 18-Zoll-Räder mit 280 mm (vorn) und 375 mm (hinten) breiten Slicks. Antrieb: Red Bull Ford DM01, ein 1,6-l-V6-Turbo ohne MGU-H mit ≈ 400 kW plus MGU-K mit 350 kW (zusammen ≈ 1020 PS), Energiespeicher 4 MJ, 8-Gang-Getriebe, Push-Rod-Aufhängung vorn und hinten.
  Im Spiel: Die MGU-K gibt Leistung aus der Batterie ab (volle 350 kW bis 290 km/h, darüber abnehmend) und lädt beim Bremsen, beim Rollen und bei Teillast; ist der Speicher leer, fehlt fast die Hälfte der Leistung. **Aktive Aerodynamik:** Auf Geraden bei Vollgas flachen die Klappen von Front- und Heckflügel ab (Gerade-Modus, weniger Luftwiderstand), beim Bremsen, Lupfen oder Einlenken schließen sie (Kurven-Modus, viel Abtrieb). **Überholmodus** mit der Leertaste (ein F1-Auto hat keine Handbremse): 350 kW bis 337 km/h. **ERS abschalten** mit `H` (ein F1-Auto hat auch keine Hupe) oder per Klick auf „ERS“ in der Anzeige: Dann fährt das Auto nur mit dem Verbrenner (≈ 544 PS) und gewinnt keine Energie zurück; `H` schaltet es wieder ein. Bremsen bis ≈ 5 g bei hohem Tempo (300–0 km/h in rund 110 m); viel Grip in Kurven: rund 2,6 g bei 60 km/h, 4,4 g bei 200 km/h und 7 g bei 300 km/h. **Kurven kosten kein Tempo:** Beim Abbiegen fährt der RB22 so schnell weiter wie mit denselben Pedalen geradeaus – mit Vollgas beschleunigt er in der Kurve wie auf der Geraden, beim Rollen wird er nur so langsamer wie auf der Geraden; nur Bremsen und Schleudern kosten Tempo. Anzeige unten rechts: Ladezustand, Leistung der MGU-K, Flügelmodus, Überholmodus. Das rote Regenlicht leuchtet bei Regen, Nebel und nachts und blinkt, während das Auto ohne Bremsen Energie zurückgewinnt. Kameras 3 und 4: T-Cam über der Airbox und Frontkamera vor dem Cockpit.
  Modell: schmale Pfeil-Nase mit Startnummer 3 (Max Verstappen), Halo, Fahrer mit Helm, eng anliegende Seitenkästen, Frontflügel mit zwei beweglichen Klappen, Heckflügel mit beweglicher Klappe, Diffusor, Radabdeckungen, Lackierung in Hochglanz-Blau mit Rot und Gelb – ohne Logos. Maße, Gewicht, Reifen und Leistungsgrenzen stammen aus dem FIA-Reglement und Presseberichten; Leistung im Detail, Übersetzungen, Abtrieb und Fahrleistungen (0–100 ≈ 2,5 s, ≈ 350 km/h) sind Schätzungen, weil das Team sie nicht veröffentlicht. Echte F1-Autos haben keine Scheinwerfer; damit man nachts etwas sieht, leuchtet hier trotzdem ein Lichtkegel. ABS und Traktionskontrolle sind in der Formel 1 verboten, bleiben hier aber als abschaltbare Fahrhilfen.
- **Lkw:** vier Sattelzüge zum Fahren: Mercedes-Benz Actros L (850 PS), Volvo FH16 (1.050 PS), Scania 770 S V8 (1.020 PS) und Kenworth T909 Road Train (1.200 PS, drei Auflieger, 110 t). Leistung, Drehmoment und Tempo liegen für das Spiel über der Serie; die Serienwerte stehen im Datenblatt. Gewicht, Achslast, Gänge (die Automatik überspringt welche), gefedertes Fahrerhaus, Retarder, Motorbremse und Druckluft sind nachgebildet. Mit 40 t schafft der Actros 0–80 km/h in rund 25 s, der Volvo in rund 20 s.
- **Aufträge (Menü „Aufträge“):** 20 erfundene Firmen vergeben Fracht für die Lkw. Ablauf: Auftrag in der Frachtbörse annehmen → zum Absender fahren (oder gegen ein Fünftel weniger Lohn sofort beladen starten) → in der gelben Ladezone anhalten, `Enter` → mit dem Auflieger der Firma zum Ziel → in der Ladezone anhalten, `Enter`.
  - **Entfernung:** Nahverkehr, Regional und Fernverkehr (in Deutschland zwischen echten Städten, sonst im Umkreis). Die Offline-Fassung bleibt im Hamburger Kartenausschnitt.
  - **Fracht:** Plane, Kühlkoffer, Container, Tank, Mulde, Plateau und Tieflader mit sichtbarer Ladung (Stahlrollen, Rohre, Holz, Betonplatten, Bagger). Das Gewicht wirkt auf das Fahren.
  - **Lohn:** nach Strecke, Gewicht, Art der Fracht und Eile. Verspätung, Unfälle und zu schnelle Kurven kosten Lohn, pünktlich und heil gibt es eine Prämie. Bezahlt wird nur selbst gefahrene Strecke. Das Geld liegt auf demselben Konto wie im realistischen Modus.
  - **Fahrerstufe:** Jede Lieferung bringt Erfahrung. Kühlfracht gibt es ab Stufe 2, Zerbrechliches ab 3, Gefahrgut ab 4, Schwerlast ab 5.
  - Im Auto und im Mehrspieler-Modus ruht der Auftrag samt Frist. Der Stand wird im Browser gespeichert.
- **⛽ Realistischer Modus:** einschaltbar im Menü unter „Realistisch“ oder im Schnellmenü (Taste `Z`). Er läuft in der freien Fahrt und in der Open World (dort entscheidet jeder für sich); in Rennen und beim Verstecken pausiert er. Der Stand wird im Browser gespeichert.
  - **Geld:** Jeder gefahrene Kilometer bringt 5 €. Los geht es mit 50 €.
  - **Tank:** Jedes Auto hat einen eigenen Tank mit echtem Verbrauch aus Drehmoment und Drehzahl (Elektroautos eine Batterie, die beim Bremsen lädt); auf Wunsch 3- oder 6-facher Verbrauch. An eine Zapfsäule fahren, anhalten, `Enter` – bezahlt wird der Preis von der Preistafel der Tankstelle. Wird es knapp, zeigt `Enter` den Weg zur nächsten Tankstelle. Ist der Tank leer, bleibt das Auto stehen und die Pannenhilfe kommt (60 € plus Kraftstoff).
  - **Verkehrsregeln:** Tempolimit (Schild in der Anzeige), rote Ampeln, Einbahnstraßen, Geisterfahrt, Gegenfahrbahn, Gehwege, geschlossene Bahnschranken, Fahren ohne Licht, Unfälle und Fahrerflucht. `V` lässt den Tempobegrenzer den Schildern folgen.
  - **Blitzer:** Säulen, Starenkästen, Rotlichtblitzer und Blitzer-Anhänger am Straßenrand. Sie blitzen in jedem Modus; Geld und Punkte kosten sie nur im realistischen. Auf Wunsch stehen sie auf der Minikarte.
  - **Polizei:** Bei zu vielen oder zu groben Verstößen nehmen Streifenwagen mit Blaulicht und Sirene die Verfolgung auf, bei Flucht mit Verstärkung. Wer anhält, bekommt die Rechnung; wer lange genug außer Sicht bleibt (20 bis 42 Sekunden), ist entkommen.
  - **Punkte:** Bei 8 Punkten in Flensburg ist der Führerschein weg (300 € für MPU und neuen Führerschein). 40 km ohne Verstoß löschen einen Punkt.
- **Fahrphysik:** Drehmomentkurve, Turbo-Ladedruck mit Ansprechverzögerung, Kupplung/Anfahren, Automatik oder manuell (sequenziell), Drehzahlbegrenzer, Reifenmodell (Pacejka) mit Reibungskreis, Achslastverlagerung, Abtrieb, Luftwiderstand, Steigungen, Allrad-Momentenverteilung, Traktionskontrolle, ESP, ABS, Handbremse, Motorbremse beim Lkw, Anhänger-Physik. Die Beschleunigungswerte sind auf die Herstellerangaben abgestimmt. **Direkte Lenkung** (schnelles Einlenken, auch bei hohem Tempo) und **starke Bremsen** (100–0 km/h in rund 18–21 m, Lkw rund 45–50 m) – der Formel-1-Wagen behält seine eigene Abstimmung. **Leitplanken, Tunnelwände und Brückengeländer** halten das Auto nur auf der Fahrbahn und bremsen nicht: Wer dagegen fährt, wird mit vollem Tempo an der Wand entlang umgelenkt und parallel ausgerichtet. Die Grenze liegt dort, wo man sie sieht: an der Leitplanke, der Tunnelwand bzw. der Brückenkappe. Auch Kreuzungsflächen fühlen sich so an, wie sie aussehen – die Fahrbahnhöhe folgt der gezeichneten Fläche (keine Stufen am Kreuzungsrand), und daneben ist Gelände, nicht Straße.
- **Sound:** synthetischer Motorklang passend zur Bauart (W16, V16, V8, V12, V6-Hybrid, E-Motor, Diesel), Turbo-Pfeifen, Blow-Off, Schaltknall, Reifenquietschen, Wind, Tunnelhall, Hupe.
- **Die echte Welt:** Straßen, Gebäude (mit echten Höhen), Wasser, Wald, Felder, Orte und Straßennamen aus OpenStreetMap; Gelände aus echten Höhendaten – Wiesen mit wechselnden Farbtönen (trockene und satte Flecken), Felder mit Saatreihen, Fahrgassen und Ackerrändern, erdige Steilhänge, Fels an sehr steilen Hängen und Schnee oberhalb der Schneegrenze (je nach Breite, z. B. in den Alpen ab ≈ 2200 m), Grasbüschel mit hellen Spitzen; Brücken, Tunnel, Leitplanken, Straßenlaternen; Links- oder Rechtsverkehr je nach Land. Die Welt wird beim Fahren nachgeladen – du kannst also ohne Unterbrechung von Hamburg bis Italien fahren.
- **Gewässer:** Flüsse, Bäche, Gräben, Kanäle, Seen und Meer sind eigene, ebene Wasserflächen in ihrem echten Verlauf – mit Böschung, Schilf und Büschen auf dem Land, Kaimauern in der Stadt und Strand am Meer. Jedes Gewässer hat seine eigene Höhe; Flüsse strömen, Seen kräuseln sich im Wind, an der Küste läuft Brandung auf. Himmel, Brücken und Häuser am Ufer spiegeln sich, am Rand scheint der Grund durch. Dazu Stege, Fußgängerbrücken und Rohrdurchlässe, wo ein Weg oder eine Straße einen Bach quert. Durch flaches Wasser fährt man langsam und mit Spritzern; in tiefem schwimmt das Auto kurz auf, sinkt und steht dann wieder auf der Straße.
- **Straßen:** Kurven sind rund statt eckig (auch Gleise und Markierungen). Fahrbahnmarkierungen passend zu jeder Straßenklasse – Autobahnen mit Leitlinien zwischen den Spuren und breiter Randlinie, Landstraßen mit Rand- und Mittellinie (vor Kreuzungen durchgezogen), Stadtstraßen mit Mittellinie, Wohnstraßen ohne; gelbe Mittellinien in Nord- und Südamerika (in Städten doppelt durchgezogen). Echte Kreuzungsflächen mit abgerundeten Ecken und Gehwegecken, Haifischzähne an Einmündungen, Haltelinien und Zebrastreifen an großen Kreuzungen, saubere Übergänge in Kurven und an Auffahrten. Beläge: Autobahn-Asphalt, Landstraßen- und Stadtasphalt mit Flicken, Rissen und Schachtdeckeln, Schotter, Rennstrecken-Asphalt mit rot-weißen Randsteinen. Dazu Gehwege mit Bordstein, Radwege, Mittelinseln, Parkbuchten mit geparkten Autos, Ein- und Ausfädelstreifen an Anschlussstellen, Gräben und Böschungen an Landstraßen. Der Asphalt hat je Fahrstreifen Rollspuren, Nähte, geflickte und erneuerte Abschnitte, die Markierungen sind abgefahren, am Bordstein laufen Rinne und Gullys, Leitplanken haben das echte W-Profil. Liegen zwei Richtungsfahrbahnen in der Karte enger beieinander, als sie breit sind, rücken sie weltweit so weit auseinander, dass ein Mittelstreifen mit Leitplanken (im Tunnel eine Trennwand) Platz hat.
- **Uhrzeit, Wochentag und Datum** folgen automatisch der echten Ortszeit am Standort des Autos, mit Zeitzone und Sommerzeit. Wer sie von Hand ändert, schaltet die Automatik bis zum nächsten Start ab; „Automatisch“ (Menü) bzw. „Auto“ (Taste `Z`) schaltet sie wieder ein. Im Mehrspieler ist „Echte Uhrzeit“ voreingestellt.
- **Schilder und Ampeln:** Vorfahrt-, Stopp- und Vorfahrtstraßenschilder passend zur Rangfolge der Straßen, Zone 30, Einbahnstraße, Verbot der Einfahrt, Schilder mit den echten Straßennamen, Nummern der Bundesstraßen, Ausfahrttafeln an Autobahnen mit Name und Nummer der Anschlussstelle (1000 m, 500 m, Baken, Ausfahrt), gelbe Ortstafeln mit dem nächsten Ort und Leitpfosten. Vor Ampeln Abbiegepfeile auf der Fahrbahn; große Kreuzungen haben Ampelmasten mit Ausleger und eigene Signale für Fußgänger. In anderen Ländern gibt es die dort üblichen Farben und Formen (z. B. Stoppschild in den USA, grüne Tafeln, Linksverkehr).
- **Brücken & Tunnel:** Jede Brücke bekommt eine passende Bauart – kurze Plattenbrücken, Balkenbrücken auf runden Stützen bzw. Doppelstützen mit Querträger, Strompfeiler im Wasser, Stabbogen- und Fachwerkbrücken über Flüsse und Kanäle, Schrägseilbrücken mit A-Pylonen und Seilfächern über breite schiffbare Gewässer (z. B. die Köhlbrandbrücke), Hängebrücken über sehr breite, Bogenbrücken unter der Fahrbahn bei hohen Talbrücken. Dazu Geländer, Betonschutzwände auf Autobahnbrücken, Gehwege auf Stadtbrücken, Widerlager mit Flügelmauern und eine Durchfahrtshöhe, die sich nach Art und Breite des Gewässers richtet (Seehafen bis ~55 m). Parallele Richtungsfahrbahnen teilen sich ein Tragwerk. Tunnel sind ausgebaut wie echte: helle Wandtafeln mit Farbstreifen, Betondecke mit zwei Lichtbändern (am Portal dichter), Notgehwege, Notausgänge mit Fluchtwegschild, Notrufnischen, Strahlventilatoren, Fahrstreifensignale, Tunnelschild mit Längenangabe und eine feste Trennwand zwischen dicht nebeneinanderliegenden Röhren. Unterführungen haben Stützwände aus strukturiertem Beton mit Abdeckung und Licht unter der Brücke. Man kann durch alle Tunnel hindurchfahren (z. B. den Elbtunnel): Ein- und Ausfahrten haben höchstens 5 % Gefälle und schließen ohne Stufe an die Straße an. Beim Fahren bleibt das Auto auf der Fahrbahn seiner Ebene – auch an Tunnelmündern, Brückenköpfen und verzweigten Brückennetzen mit Auf- und Abfahrten. **Brücken haben keinen künstlichen Buckel mehr:** Sie verlaufen gerade von Ende zu Ende und steigen nur so weit an, wie es der Lichtraum darunter verlangt (Schiffe, Straßen ≥ 4,5 m, Bahnen ≥ 5,5 m). **Alle Auffahrten sind befahrbar:** Wo eine Rampe auf eine Brücke oder Autobahn trifft oder abzweigt, liegen beide Fahrbahnen auf gleicher Höhe, bis sie sich trennen; Geländer, Schutzwände, Leitplanken, Stützwände und Gehwege beginnen erst dort, wo sich die Fahrbahnen wirklich getrennt haben (vorher liefen sie teils quer über die Fahrbahn). Hoch liegende Rampen haben eine seitliche Begrenzung (Kurven darf man innen etwas schneiden), und Straßen, die durch ein Haus führen, bekommen eine richtige Toröffnung mit Decke und Wänden. Dächer über der Straße stehen auf Stützen neben der Fahrbahn, Läden in Viaduktbögen enden unter den Gleisen, und unterirdische Ebenen (Verteilerebenen, Tiefgaragen), die in der Karte als Haus eingetragen sind, stehen nicht mehr mitten auf der Kreuzung. Über flachen Tunnelabschnitten wölbt sich das Gelände über die Röhre, am Portal schließt ein Betondach an – kein Boden, Gras oder Gebüsch ragt mehr in den Tunnel. Brücken über niedrigen Ufern (Fleete, Grachten) halten Abstand zum Wasser. **Ein gemeinsames Höhennetz** rechnet Straßen, Rampen und Gleise über Kachelgrenzen hinweg zusammen: Was sich kreuzt, bekommt genug Abstand, was sich trifft, liegt auf gleicher Höhe. Tieferliegende Straßen bekommen Tröge mit Stützwänden, Hochbahnen stehen auf eigenen Viadukten. Tunnel kommen nur dort ans Licht, wo wirklich eine Straße anschließt; Tiefgaragen und Tunnelnetze bleiben unter der Erde, und Parkhausrampen liegen auf ihren Decks statt im Boden.
- **Verkehr:** heutige Pkw-Bauformen (Kleinwagen, Kompaktklasse, Limousine, Kombi, SUV, Crossover, Elektroauto, Coupé, Van, Transporter, Pick-up, Wohnmobil), Sattelzüge mit Plane, Koffer, Kühlkoffer, Tank, Mulde oder Container, Verteiler-Lkw, Müllwagen, Taxis, Polizei, Rettungsdienst und Feuerwehr – je nach Weltregion gemischt, mit Brems-, Blink- und Abblendlicht. Viele Fahrzeuge in Städten, wenige auf dem Land; auf Autobahnen je nach Wochentag und Uhrzeit mehr oder weniger Pkw und Lkw (Berufsverkehr, Freitagnachmittag, Samstag, Sonntagsfahrverbot für Lkw in Europa). Der Verkehr lässt sich **jederzeit mit `T` ein- und ausschalten** (oder im Menü), Dichte und maximale Anzahl sind einstellbar.
- **Bahn und ÖPNV – deutschlandweit:** Alle Strecken, Bahnsteige und Haltestellen kommen aus den Kartendaten (OpenStreetMap): Eisenbahn, S-Bahn, Stadtbahn, U-Bahn und Straßenbahn mit Schienen, Schwellen und Schotterbett (Straßenbahnen in der Fahrbahn eingelassen, in Fußgängerzonen im Pflaster), Weichen, Prellböcken, Fahrleitungsmasten mit Fahrdraht bzw. Stromschiene. Das Schienennetz hat eigene Höhen: flache Steigungen, Dämme (mit Böschung, in der Stadt mit Stützmauer, damit Straßen und Wege daneben frei bleiben), Einschnitte, Brücken und Tunnel.
  - **Welcher Zug wo fährt:** Rund 5400 Bahnhöfe und Haltepunkte in Deutschland mit ihrer Bedienung (ICE, IC, Regionalverkehr, S-Bahn) legen fest, was auf einer Strecke fährt und wo es hält. Unterwegs sind u. a. ICE 1, 3, 4 und T, Intercity mit Doppelstockwagen, Regional-Express mit Lok und Doppelstockwagen, elektrische und Diesel-Triebzüge, S-Bahnen (Hamburg 474/490, Berlin, München, Stuttgart, Rhein-Ruhr …) und Güterzüge mit Kessel-, Schüttgut-, Container- und Autowagen. Die Regionalzüge tragen die Farben des Landes oder Betreibers (vereinfacht). Im Ausland fahren typische Züge des jeweiligen Landes.
  - **Stadtverkehr:** rund 75 Verkehrsbetriebe mit eigenen Wagenfarben – z. B. Hamburg (U-Bahn DT4/DT5), Berlin gelb, München weiß-blau, Köln und Stuttgart mit Hochflur-Stadtbahn, Wien, Zürich, Paris, London, Prag, Amsterdam.
  - **Busse:** Mercedes-Benz Citaro (Solo- und Gelenkbus), eCitaro, MAN Lion’s City 12 und 18, Solaris Urbino 12 und 18 electric, Überlandbus Intouro und Reisebus Setra; dazu London-Doppeldecker, US-Stadtbus, Schulbus und ein japanischer Stadtbus. Mit Türen, Zielanzeige, Dachaufbauten und beweglichem Gelenk. Sie halten an echten Haltestellen und an **ZOBs** mit Bussteigen, Überdachung und Steignummern.
  - **Bahnhöfe:** Empfangsgebäude mit Namensschild, Bahnsteigdächer, große Bahnhofshallen mit Glasdach (z. B. Hamburg, Köln, Frankfurt, Leipzig), Bänke, Uhren, Infotafeln, Zugänge zu U- und S-Bahn-Stationen, abgestellte Züge in Abstellanlagen. An **Bahnübergängen** senken sich Schranken, das Warnlicht leuchtet, und der Verkehr wartet.
  - **Betrieb:** Züge fahren auf den Gleisen, bremsen vor Kurven, halten an Bahnsteigen und folgen einander im Blockabstand. Ein Zug auf dem Weg ist ein echtes Hindernis (Zusammenstoß mit dem Auto). Der Fahrplan ist eine Simulation ohne echte Linien und Zeiten; die Dichte richtet sich nach Strecke und Tageszeit.
  - **Einstellungen:** Schalter „ÖPNV“ und Dichteregler im Menü „Zeit & Verkehr“ sowie Schnellschalter im Schnellmenü; im Performance-Modus fahren höchstens 8 Züge. Ohne ÖPNV werden Gleise und Haltestellen gar nicht erst gebaut (schnelleres Laden).
- **Menschen:** Fußgänger laufen auf Gehwegen, Fußwegen, Plätzen und Bahnsteigen – nie auf Fahrbahnen oder Autobahnen. Sie gehen einzeln, zu zweit oder in Gruppen, warten an Haltestellen, tragen je nach Jahreszeit andere Kleidung und bei Regen Schirme; morgens und nachmittags ist mehr los als nachts. Vor dem Auto und vor Straßenbahnen springen sie zur Seite. Sie wohnen in den Häusern: Sie gehen durch Haustüren und in Läden und Supermärkte hinein und kommen wieder heraus, steigen in geparkte Autos und fahren los; frei gewordene Plätze werden wieder angefahren, der Fahrer steigt aus und geht ins Haus (die Autos nur ohne Mitspieler). Abschaltbar im Menü.
- **Orte wie in echt, weltweit:** Tankstellen mit Dach, Zapfsäulen, Preismast und Shop (auch an Raststätten), Supermärkte mit Schaufenstern, Schild, Einkaufswagen und Kundenparkplatz, Parkplätze mit markierten Buchten, Fahrgassen und geparkten Autos, Lkw-Stellplätze an Rastanlagen – überall dort, wo die Karte sie kennt. Alle Plätze sind befahrbar. Kleine Wasserbecken in Städten werden zu Brunnen mit Steinrand und Fontäne, Schwimmbecken in Gärten bekommen klares Wasser.
- **Häuser:** Bauart nach Größe, Lage, Land und eingetragenem Baumaterial – Einfamilien- und Reihenhäuser mit Garten, Hecke und Zufahrt, Altbauten mit Mansarddach, Klinkerbauten, Plattenbauten mit Balkonen, Bürohäuser mit Fenster- oder Glasfassade, Hallen, Schulen, Kirchen, Läden mit Schaufenster und Namen aus der Karte. Dächer mit Ziegeln, Schiefer oder Blech, Gauben, Kaminen, Dachrinnen, Solaranlagen und Technikaufbauten; nachts leuchten die Fenster einzeln.
- **Häuser im Stil ihrer Gegend:** 171 Regionen der Erde haben eigene Bauweisen – 218 Haus- und 102 Blocktypen mit passendem Material, Dach, Fenstern, Läden und Balkonen: Reetdach und Klinker in Norddeutschland, Fachwerk im Harz, Schwarzwaldhof, Alpenchalet, Pariser Haussmann-Haus, Londoner Reihenhaus, weiß-blaue Kykladen, rote Holzhäuser in Schweden, japanische Ziegeldächer, Shophouses in Südostasien, Lehmbauten in der Sahara, Brownstones in New York. Kirchen, Moscheen, Tempel, Pagoden, Burgen und Schlösser folgen Glauben und Land. Eiffelturm, Kölner Dom, Schloss Neuschwanstein, Brandenburger Tor, Triumphbogen, Kolosseum, Basilius-Kathedrale, Taj Mahal, Wat Arun, Big Ben, Tokyo Tower, Skytree und andere berühmte Bauwerke haben ihre eigene Form, in Hamburg auch Michel, Rathaus und Elbphilharmonie; Speicherstadt und Kontorhausviertel sind aus Backstein. Fernsehtürme stehen als Betonschaft mit Kanzeln oder Kugel da. Am Hang bekommen Häuser Sockel, Stützmauern und zusätzliche Geschosse; auf dem Ponte Vecchio und der Rialtobrücke stehen sie auf der Brücke.
- **Häuser im Wasser:** Was die Karte als Gebäude im Wasser kennt, steht dort nicht mehr als Haus im Fluss: Museumsschiffe in ihrer echten Länge (Rickmer Rickmers, Passat, HMS Belfast, Queen Mary, USS Midway …), Hausboote in Amsterdam, Paris und Sausalito, Pfahlbauten von Unteruhldingen bis Kampong Ayer und Bora Bora, schwimmende Dörfer, Bootshäuser und Schwimmdocks – mit Steg, Geländer und Landgang.
- **Deiche:** Rund 42.500 km Deiche aus OpenStreetMap (Seedeiche, Flussdeiche, Sommerdeiche) stehen als Erddämme mit Krone und Böschung in der Landschaft, mit Wegen obenauf und Rampen für querende Straßen. Auch Straßen, deren Name einen Deich verrät, liegen auf einem Damm.
- **✈ Flugverkehr:** Über 50.000 Flugplätze weltweit mit Bahnen in echter Lage, Breite und Kennung, Rollwegen, Vorfeld, Fluggastbrücken und Befeuerung. Darauf landen, rollen, parken und starten Flugzeuge **in Originalgröße**: Airbus A320neo, A350, A380 und BelugaXL, Boeing 737, 777 und 747-8, Embraer E190, ATR 72, Geschäftsjets, Cessna 172 und Hubschrauber H145, dazu Reiseflugzeuge mit Kondensstreifen. Sie sind feste Hindernisse; wer auf dem Rollfeld fährt, sollte aufpassen.
- **🛄 Flughafengebäude:** An den großen Verkehrsflughäfen weltweit stehen Terminals, Parkhäuser, Hotels, Mietwagenzentren und Kontrolltürme dort, wo sie wirklich stehen (rund 8.300 Gebäude, gut 5.600 davon mit Namen). Terminals haben Vordächer, Eingänge und Wegweiser; wo die Karte zwei Ebenen kennt, liegt der Abflug oben und die Ankunft unten, beschriftet in der Landessprache. Parkhäuser sind offen gebaut, mit Brüstungen, Stützen, Licht und einem Parkdeck mit Stellplätzen auf dem Dach.
- **⛴ Schiffsverkehr:** Containerschiffe bis 400 m, Kreuzfahrtschiffe, Frachter, Tanker, Autofähren, Hafenfähren, Flusskreuzfahrer und Binnenschiffe – 33 Modelle **in Originalgröße** – fahren auf echten Seewegen, Flüssen, Kanälen und Fährlinien, legen an, wenden und weichen einander aus. In den Containerhäfen liegen Schiffe unter Containerbrücken, dahinter stehen die Containerlager. Brücken für Fußgänger und Räder spannen sich so hoch über das Wasser, dass die Schiffe darunter durchpassen. Fähren, Schiffe und Flugzeuge folgen der Uhrzeit, online sehen deshalb alle dasselbe. Beides lässt sich im Menü unter „Zeit & Verkehr“ abschalten („Flugverkehr“, „Schiffsverkehr“).
- **Zeit & Wetter:** Uhrzeit, Wochentag und Datum im Menü einstellbar (Ortszeit am Fahrzeug), Zeitraffer, echter Sonnen- und Mondstand, Nacht mit beleuchteten Fenstern und Scheinwerfern.
- **Himmel:** physikalisches Himmelsmodell mit Licht-Streuung wie in der echten Atmosphäre (Rayleigh, Dunst, Ozon) – blauer Mittagshimmel, goldene Stunde, glühende Sonnenuntergänge, violette Dämmerung mit Erdschatten, tiefblaue Stunde, Sternenhimmel mit funkelnden Sternen und Mond in der richtigen Phase, nachts Stadtschein am Horizont. Haufen- und Federwolken werden von der Sonne beleuchtet: Silberränder im Gegenlicht, Abendrot auf den Wolken und Nachglühen der hohen Wolken nach Sonnenuntergang; die Wolken ziehen mit dem Wind. Sonnenlicht und Umgebungslicht kommen aus demselben Modell (goldenes Licht, lange Schatten, Spiegelungen im Lack).
- **Wetter:** Klar, Leicht bewölkt, Bewölkt, Dunst, Nebel, Regen, Gewitter und „Wechselnd“ (das Wetter ändert sich mit der Zeit). Übergänge sind fließend. Bei Regen fallen Tropfen (bei schneller Fahrt als Streifen auf das Auto zu), es spritzt auf der Fahrbahn und hinter dem Auto steigt Gischt auf; Straßen werden dunkel und glänzend, in Pfützen spiegelt sich der Himmel – auch noch eine Weile nach dem Regen. Gewitter mit Blitzen und Donner (Verzögerung nach Entfernung), Regenrauschen und nasse Reifen im Ton, Nebel und Dunst schlucken die Ferne, nachts leuchten Regenwolken über der Stadt orange-grau.
- **Kino-Effekte** (Einstellungen, abschaltbar): Bild in HDR mit Luftperspektive (Ferne wird bläulich-dunstig, zur Sonne hin golden), Lichtstrahlen durch Wolken-, Baum- und Häuserlücken, Leuchten heller Stellen (Sonne, Laternen, Scheinwerfer), filmische Tonwertkurve, Farbstimmung und feines Filmkorn.
- **Nachtmodus und Augenschoner:** In den Einstellungen färbt der Nachtmodus Welt- und Minikarte dunkel; der Augenschoner (Blaufilter, stufenlos) legt einen warmen Schleier über das ganze Bild.
- **Navi:** Ziel suchen (Taste `Tab` oder Menü → „Navi“), auf der Karte anklicken oder bei Suchergebnissen „➜ Navi“ wählen. Die Route wird direkt aus den OpenStreetMap-Daten der Vektorkacheln berechnet – mit Einbahnstraßen, Abbiegekosten, Autobahnauf- und -abfahrten und Kreisverkehren. „Autobahnen meiden“ führt wirklich an Autobahnen vorbei, solange es einen anderen Weg gibt. Anzeige oben mit Pfeil, Entfernung, Straßenname, „Dann“-Hinweis, Restweg, Fahrzeit und Ankunftszeit; die Route leuchtet als Band mit Pfeilen auf der richtigen Fahrspur (vor dem Abbiegen auf der Abbiegespur) und erscheint auf der Minikarte und der Weltkarte. Sprachansagen auf Deutsch („In 300 Metern rechts abbiegen auf …“, Taste `^` wiederholt). Wer abweicht oder wendet, bekommt automatisch eine neue Route; beginnt sie hinter dem Auto, heißt es „Bitte wenden“. Ziel löschen: ✕ oben rechts in der Navi-Anzeige, Taste `Entf` (oder Rücktaste) oder „✕ Ziel löschen“ im Navi-Menü bzw. auf der Weltkarte – unter „Letzte Ziele“ lässt es sich wieder wählen. Nah am Auto wird mit dem vollständigen Straßennetz gerechnet, weiter entfernt mit den Hauptstraßen; unterwegs wird laufend verfeinert. Reichweite bis 1000 km Luftlinie, z. B. Hamburg → Berlin (≈ 290 km über die A 24) oder Hamburg → München.
- **Spielstand (lokal gespeichert):** Der aktuelle Stand – Position und Fahrtrichtung, Fahrzeug, Uhrzeit, Wetter, Licht, Verkehr, Kamera, Navi-Ziel und gefahrene Kilometer – wird während der Fahrt alle 10 Sekunden und beim Schließen der Seite im Browser gespeichert. Beim nächsten Öffnen heißt es „Willkommen zurück! ▶ Weiterfahren“. Dazu eigene Speicherplätze (Menü → „Spielstand“), Schnellspeichern mit `Strg+S` sowie Export/Import als Datei, um Stände zu sichern oder auf ein anderes Gerät mitzunehmen. Mit `?neu` in der Adresse startet das Spiel ohne den letzten Stand.
- **Online mit Freunden – Rennen, Open World, Verstecken:** eigener Mehrspieler-Modus („Battle online“ links im Menü), getrennt von der freien Fahrt. Raum erstellen oder per Code beitreten, Gastgeber wählt Start und Ziel (fester Ort, Suche oder Zufallsziel 2/5/10 km), Uhrzeit, Wetter, Verkehr und Zusammenstöße; alle werden in eine Startaufstellung teleportiert, Countdown, und das Navi zeigt jedem den Weg – wer zuerst im Ziel ist, gewinnt. Live-Rangliste, Gegner mit Namensschild in ihrer Wunschfarbe und auf der Minikarte, Chat, Ergebnisliste. Open World und Verstecken: siehe oben. Läuft über den mitgelieferten Server oder im claude.ai-Artefakt über dessen Echtzeit-Raum.
- **Startort auf der Karte wählen:** Im Startmenü oben rechts „Startort auf Karte“ – Punkt anklicken, „Hier losfahren“.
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
| J · X · I | Traktionskontrolle · ESP · ABS an / aus |
| V | Tempobegrenzer (realistischer Modus: folgt den Schildern) |
| Enter | Aufträge: beladen und abliefern · Realistischer Modus: tanken, bezahlen, Pannenhilfe, Weg zur Tankstelle |
| Z | Schnellmenü (Uhrzeit, Wetter, Verkehr, realistischer Modus) ohne Pause |
| N | Zeitraffer umschalten |
| U | km/h ↔ mph |
| K | Ton aus / an |
| O | HUD ein / aus |
| F | Vollbild |
| Esc / P | Menü (Pause) |

Gamepads (Xbox-/PlayStation-Layout) werden ebenfalls unterstützt: RT Gas, LT Bremse, linker Stick lenken, A Handbremse, RB/LB schalten, Y Kamera, B zurücksetzen, Start Menü, Select Karte, Steuerkreuz links/rechts tanken und bezahlen.

## Gut zu wissen

- **Datenquellen:** Kartendaten © [OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright) (ODbL), Vektorkacheln von [OpenFreeMap](https://openfreemap.org) im OpenMapTiles-Schema, Höhendaten aus den [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (SRTM, GMTED u. a.), Bahnhofsdaten für Deutschland: DB InfraGO AG (Stationsdaten, CC BY 4.0) und OpenStreetMap-Mitwirkende (ODbL), aufbereitet aus dem Paket `db-hafas-stations` (ISC), Landesgrenzen aus [Natural Earth](https://www.naturalearthdata.com) (gemeinfrei) über `world-atlas` (ISC), Ortssuche über [Photon](https://photon.komoot.io) bzw. Nominatim, Weltkarte mit MapLibre GL.
- **Genauigkeit:** Leistung, Drehmoment, Drehzahlen, Gewicht, Maße, Getriebeart und Fahrleistungen sind Herstellerangaben (gerundet). Einzelne Getriebeübersetzungen und die genaue Form der Drehmomentkurven veröffentlichen die Hersteller meist nicht – hier sind es plausible Näherungen. Die Hypercars sind nach Fotos und Herstellerbeschreibungen nachgebaut (Proportionen, Scheinwerfer- und Rückleuchten-Signatur, Lufteinlässe, Finnen, Flügel, Diffusor, Auspuff), bleiben aber vereinfachte Modelle ohne Herstellertexturen.
- **Gebäude** werden aus den OSM-Grundrissen und -Höhen erzeugt (keine fotorealistischen Texturen). Wo OSM keine Höhe kennt, gilt eine typische Höhe der Nachbarschaft; Bauart, Dachform und Farbe sind dann ebenfalls nur wahrscheinlich, nicht nachgemessen.
- **Verkehr** fährt auf dem echten Straßennetz; die Mengen beruhen auf typischen Tagesgängen, nicht auf Live-Verkehrsdaten.
- **Bahn und Busse:** Länge, Breite, Höhe und Aufbau folgen den bekannten Baureihen, die Maße sind gerundet und die Farben vereinfacht (keine Logos, keine Innenräume). Fahrpläne, Linien und Fahrziele sind erfunden, ebenso der Anteil der Zugarten auf einer Strecke. Ob eine Strecke elektrifiziert ist, steht nicht in den Kartendaten – sehr vereinzelt fahren deshalb Elektrozüge auf einer Dieselstrecke. Tunneltiefen und Rampen sind geschätzt.
- **Tankstellen, Läden, Parkplätze:** Lage und Name kommen aus der Karte. Wo sie nur einen Punkt kennt, sind Zufahrt, Buchten und Dach passend ergänzt. Markennamen erscheinen nur als Schriftzug in den Hausfarben (keine Logos), Preise und Speditionsnamen sind erfunden.
- **Schilder** folgen aus Straßenklasse und Vorfahrtregeln; Namen und Nummern stammen aus der Karte, Standorte und Entfernungen sind genähert.
- **Realistischer Modus:** Die Karte enthält keine Tempolimits. Sie folgen den allgemeinen Regeln (innerorts 50, Wohngebiet 30, außerorts 100, Autobahn frei bzw. landesüblich) aus Straßenart und Bebauung und können von den echten Schildern abweichen. **Auch die Blitzer-Standorte sind erfunden.** Die Bußgelder für Tempo und Rotlicht folgen dem deutschen Bußgeldkatalog (Stand 2021), in wenigen Stufen; Fahrverbote werden genannt, aber nicht vollstreckt. Beträge für Flucht, Unfallflucht, MPU und der Punkteabbau sind Spielwerte. Tankgrößen und Verbrauch sind Näherungen.
- **Gewässer:** Lage und Form kommen aus der Karte, die Höhe des Wasserspiegels aus den Höhendaten der Umgebung (geglättet und immer flussabwärts fallend). Tiefe, Kaimauern und Durchlässe sind geschätzt. Tunnel unter Flüssen (z. B. der Elbtunnel) liegen unter dem Flussbett.
- **Flug- und Schiffsverkehr:** Lage der Flughäfen, Seewege, Fährlinien und Kais stammt aus OpenStreetMap, die Maße der Flugzeuge und Schiffe entsprechen echten Mustern (gerundet). Flugpläne, Fahrpläne, Reedereien und Fluggesellschaften sind erfunden. In engen Häfen blendet ein Schiff aus, wenn es sonst mit einem anderen oder mit einer zu niedrigen Brücke zusammenstieße. Die Gebäude an Flughäfen stammen aus den [Overture Maps](https://overturemaps.org) (Themen „buildings“ und „base“, © OpenStreetMap-Mitwirkende und Overture Maps Foundation, ODbL); fehlende Höhen sind geschätzt.
- **Baustile:** Welche Bauweise ein Haus bekommt, entscheidet die Region mit typischen Anteilen, nicht das einzelne echte Haus. Berühmte Bauwerke sind vereinfacht nachgebaut.
- **Deiche:** Lage aus OpenStreetMap, Höhe und Böschung nach Art des Deichs und den Höhendaten geschätzt.
- **Navi:** Fahrzeiten beruhen auf typischen Geschwindigkeiten je Straßenklasse (Stadt/Land), nicht auf Live-Verkehr oder Tempolimits. Die gröberen Kartenstufen enthalten keine Abbiegeverbote; fern vom Auto ist die Route deshalb eine Näherung und wird beim Näherkommen fein nachgerechnet. In der Offline-Fassung sind Ziele nur innerhalb des Kartenausschnitts möglich.
- **Online:** Jeder Rechner berechnet die Fahrphysik seines eigenen Autos und misst seine Zeit selbst ab seinem „LOS!“; die anderen Autos werden etwa zehnmal pro Sekunde übertragen und flüssig nachgeführt (rund 0,15 s Verzögerung). Zusammenstöße schieben jeweils das eigene Auto weg. Verkehr und Züge schickt der Gastgeber mehrmals pro Sekunde; der Rechner des Gastgebers sollte deshalb der stärkste sein. Geparkte Autos und Fußgänger entstehen auf jedem Rechner selbst, ebenso die Polizei im realistischen Modus (die Mitspieler sehen sie nicht). Alle müssen dieselbe Spielversion haben. Der Server ist für Freunde gedacht, nicht für öffentliche Turniere (keine Anmeldung, keine Schummelprüfung).
- **Spielstände** liegen im lokalen Speicher des Browsers (localStorage) – pro Gerät und Browser, im privaten Modus nur bis zum Schließen. Zum Sichern „Exportieren“ nutzen.
- **⚡ Performance-Modus (für schwache PCs):** Ein Schalter oben in den Einstellungen stellt alles auf flüssig – Grafik „Minimal“, Sichtweite nah, 75 % Auflösung (Pixeldichte höchstens 1), keine Schatten und Kino-Effekte, höchstens 40 Verkehrsfahrzeuge, Himmel in halber Auflösung und ohne Kantenglättung (ab dem nächsten Start). Bäume bleiben an. Ausschalten holt die vorherigen Einstellungen zurück; ändert man selbst eine Grafik-Einstellung, endet der Modus. Rechner ohne Grafikkarte (Software-Darstellung) starten gleich damit. Im Test mit Software-Darstellung: ein Drittel der Dreiecke, rund dreimal so viele Bilder pro Sekunde.
- **Leistung und Sichtweite:** Rund ums Auto wird alles mit vollem Detail gebaut (Straßen, Bäume, Laternen); weiter draußen bis zur Sichtweite nur grobes Gelände mit Bodentextur und große Gebäude. So reicht die Sicht bis „Extrem“ (≈ 10 km) bei deutlich weniger Zeichenaufwand (bei „Weit“ etwa halb so viele Dreiecke wie vorher). Die Netze jeder Kachel sind außerdem in Blöcke geteilt, gezeichnet werden nur Blöcke im Blickfeld (in Hamburg und München rund ein Drittel weniger Dreiecke). Solange Kacheln laden, zeichnet das Spiel nur wenige Bilder je Sekunde und überlässt die Rechenzeit dem Kachelbau. Die Stufe „Sparsam“ ist für schwache Rechner: **Bäume bleiben an**, nur mit weniger Bäumen je Kachel und 3D-Modellen nur ganz nah. Beim ersten Start wählt das Spiel die Qualität nach der Hardware (Software-Renderer, Handy, wenige Prozessorkerne oder integrierte Grafik → Sparsam/Niedrig). Die Auflösung passt sich automatisch an: sinkt die Bildrate, wird sie stufenweise gesenkt (bis 55 %) und bei Reserve wieder erhöht; reicht das nicht, schaltet das Spiel zuerst die Schatten, dann die Kino-Effekte ab (Meldung im Spiel, in den Einstellungen wieder einschaltbar). Bei ruckelnder Darstellung außerdem Sichtweite „Nah“ wählen. Online werden ferne Kacheln aus dem Internet nachgeladen – „Extrem“ braucht beim Start entsprechend mehr Daten.
- **Eigene Kartenserver** lassen sich per URL-Parameter setzen: `?tiles=https://…/{z}/{x}/{y}.pbf` (OpenMapTiles-Schema, Zoomstufe 14), `?tilejson=…`, `?dem=…` (Terrarium-PNG). Weitere Parameter: `?lat=…&lon=…&heading=…` (Startpunkt), `?preset=elbtunnel`, `?car=nevera`, `?hour=21.5`, `?autostart=1`.

## Aufbau des Quellcodes

```
src/
  main.js              Hauptprogramm (Spielschleife, Teleport, Zeit, Verkehr, Kollisionen)
  vehicles/specs.js    Fahrzeugdatenbank mit technischen Daten
  vehicles/physics.js  Fahrdynamik (Motor, Turbo, Getriebe, Reifen, Aerodynamik, Assistenzsysteme)
  vehicles/models.js   3D-Modelle: Auswahl nach Datenblatt
  vehicles/rig.js      fahrbare Lkw mit Aufliegern und Dollys · vehicles/sattel.js Fahrerhäuser
  vehicles/anhaenger.js Aufliegerarten und Zugbildung · vehicles/ladung.js offene Auflieger mit Ladung
  jobs/jobs.js         Aufträge: Frachtbörse, Ablauf, Lohn, Stufen · jobs/firmen.js Firmen, Fracht, Orte
  jobs/zone.js         … Ladezone auf der Straße · jobs/pane.js Menü-Reiter · ui/jobhud.js Anzeige beim Fahren
  vehicles/body.js     Karosserie-Generator (Querschnitte, Radläufe, Glas, Säulen), Räder
  vehicles/hypercar.js Hypercar aus Karosserie, Detail-Baukasten und Rädern
  vehicles/formula.js  Formel-1-Auto (Reglement 2026): Monocoque, Halo, Flügel mit beweglichen Klappen, Aufhängung
  vehicles/designs.js  Form und Details jedes Hypercars nach echtem Vorbild
  vehicles/decal.js    Abziehbilder auf gewölbten Flächen, Flügelprofile, Finnen, Hutzen
  vehicles/textures.js Prozedurale Texturen (Wabengitter, Carbon, Kennzeichen, Kontaktschatten, Lichthof)
  traffic/traffic.js   KI-Verkehr (Folgemodell, Spurwechsel, Tages-/Wochengang)
  traffic/mix.js       Fahrzeugmischung je Weltregion (Pkw, Lkw, Busse, Farben)
  traffic/parked.js    geparkte Fahrzeuge zeichnen
  vehicles/street.js   Pkw des Verkehrs (Bauformen, Detailstufen, Leuchten)
  vehicles/trucks.js   Bauteile und Typen der Lkw · vehicles/buses.js Busse
  people/anwohner.js   Anwohner: Haustüren und Läden, Einsteigen, Ausparken, Einparken
  people/peds.js       Fußgänger: Wegenetz, Verhalten, Ausweichen · people/figure.js Figuren und Kleidung
  real/real.js         Realistischer Modus: Geld, Tank, Tankstellen, Bußgelder, Punkte · real/rules.js Zahlen und Bußgeldkatalog
  real/watch.js        … Verkehrsregeln beobachten · real/police.js Verfolgung · real/radar.js Blitzer · real/panel.js Menü-Reiter
  transit/transit.js   ÖPNV: Gleisnetz, Zugbetrieb (Blockabstand, Halte, Bahnübergänge, Kollision), Darstellung
  transit/fleet.js     ÖPNV: Fahrzeugpark (Baureihen, Wagenfolgen, Farben je Stadt)
  transit/rolling.js   ÖPNV: Loks, Wagen und Triebzüge (Maße, Farben)
  transit/service.js   ÖPNV: welche Züge auf welcher Strecke fahren und wo sie halten
  transit/bahnhoefe.js ÖPNV: Bahnhöfe in Deutschland mit Bedienung (erzeugt von tools/bahnhoefe.mjs)
  transit/cities.js    ÖPNV: Verkehrsbetriebe und ihre Farben
  transit/barriers.js  Schranken an Bahnübergängen · transit/yard.js abgestellte Züge
  transit/stock.js     ÖPNV: Generator für Schienenfahrzeuge (Wagenkasten, Fenster, Türen, Drehgestelle, Stromabnehmer)
  worker/transit.js    ÖPNV im Worker: Gleise, Schotterbett, Masten, Bahnsteige, Haltestellen aus den Kartendaten
  air/air.js           Flugverkehr: Bewegung, Kollision, Darstellung · air/plan.js Flugplan · air/typen.js, kleine.js, bau.js Flugzeugmodelle · air/lack.js Anstriche
  sea/schiffe.js       Schiffsverkehr: Fahrt im Fahrwasser, Ausweichen, Anlegen, Kais und Containerlager · sea/fahrplan.js Fahrpläne und Schiffswahl
  sea/werft.js         Schiffsmodelle: sea/rumpf.js Rümpfe, fracht.js Frachter, passagier.js Fahrgastschiffe, hafen.js Kräne und Containerstapel
  navi/graph.js        Navi: Straßengraph aus einer Vektorkachel beliebiger Zoomstufe
  navi/astar.js        Navi: Graph zusammensetzen, Einrasten, kantenbasiertes A* mit Einbahn und Abbiegekosten
  navi/guidance.js     Navi: Routengeometrie, Straßennamen, Fahranweisungen auf Deutsch
  navi/router.js       Navi im Worker: Kachelauswahl je Entfernung (z9–z14), Laden, Suche
  navi/navi.js         Navi im Spiel: Ziel, Fortschritt, Ansagen, Neuberechnung
  navi/ribbon.js       Navi: Routenband auf der Fahrbahn und Zielsäule
  navi/icons.js        Navi: Pfeilsymbole, Entfernungen und Zeiten als Text
  save/savegame.js     Spielstand: Autosave, Speicherplätze, Export/Import (localStorage)
  save/savepane.js     Menü-Reiter „Spielstand“
  ui/icons.js          Symbole der Oberfläche (SVG) · ui/fonts.js Schrift Barlow (OFL, steckt im Spielcode)
  ui/autos/            Fahrzeugbilder fürs Menü, erzeugt mit „node tools/autobilder.mjs“
  battle/battle.js     Battle: Räume, Gastgeber-Logik, Startaufstellung, Countdown, Ziel, Wertung
  battle/net.js        Battle: Verbindung zum Battle-Server (WebSocket) oder zum claude.ai-Raum
  battle/remote.js     Battle: Autos der Mitspieler (Interpolation, Namensschild, Kollision)
  battle/ui.js         Battle: Verbinden, Lobby, Chat, Rennanzeige, Ergebnis
  battle/protocol.js   Battle: gemeinsame Festlegungen für Spiel und Server
  battle/shared.js     gemeinsamer Verkehr: Der Gastgeber rechnet, alle zeigen dieselben Fahrzeuge · battle/wire.js Übertragungsformat
  battle/hide.js       Verstecken: Ablauf und Regeln · battle/hideview.js Zone und Lichtsäulen · battle/cities.js Städte zur Wahl
  worker/roadlayout.js Straßen: Querschnitt, Beläge, Markierungslinien je Klasse und Land
  worker/junctions.js  Straßen: Kreuzungen (Rückversatz, Flächen, Ecken, Halte-/Wartelinien, Zebrastreifen)
  worker/bridges.js    Brücken: Überbau, Geländer, Pfeiler, Widerlager, Pylone/Seile, Bogen, Fachwerk, Tunnelportale
  worker/net.js        gemeinsames Höhennetz von Straßen und Gleisen (Kreuzungen, Rampen, Lichtraum)
  worker/stationlevel.js  ebene, gemeinsame Gleishöhe je Bahnhof · worker/portals.js Tunnelportale (auch gemeinsame)
  worker/trough.js     Tröge und Stützwände tiefliegender Straßen · worker/verge.js Straßenränder, Böschungen, Gehwegkanten
  worker/spread.js     Richtungsfahrbahnen und Tunnelröhren auseinanderrücken, die in der Karte zu eng liegen
  worker/roehre.js     Ausbau der Tunnelröhren (Wände, Decke, Ausstattung) · world/tunnelmat.js deren Oberfläche und Licht
  worker/bores.js      Tunnelröhren, die zusammenlaufen: gemeinsame Halle statt überlappender Decken
  worker/walks.js      Gehwege, Radwege, Inseln, Parkbuchten und das Wegenetz der Fußgänger
  worker/roadsigns.js  Verkehrszeichen, Wegweiser, Ortstafeln, Straßennamen
  worker/station.js    Bahnhofshallen · worker/platforms.js Bahnsteige · worker/tracks.js Gleise
  worker/buildings.js  Häuser (Bauart, Fassade, Dach) · worker/yards.js Gärten, Hecken, Zäune
  worker/culture.js    Baustile je Region · worker/design.js Fassaden · worker/forms.js, houseparts.js, boxroof.js Hausformen und Dächer
  worker/faith.js      Gotteshäuser, Türme, Burgen · worker/wahrzeichen.js berühmte Bauwerke: gitter.js Stahltürme, hamburg.js
                       Hamburg, kathedralen.js Kirchen und Tempel, schloss.js Neuschwanstein, bau.js gemeinsame Bausteine
  worker/dikes.js      Deiche: Krone, Böschungen, Rampen · worker/flugfeld.js, rollwege.js Flughäfen
  worker/passages.js   Straßen durch und unter Häusern: Durchfahrten mit Toröffnung, Dächer auf Stützen, unterirdische Ebenen
  worker/setback.js    Hausecken, die laut Karte in die Fahrbahn ragen, bis an den Straßenrand zurücksetzen
  worker/blocks.js     teilt die Netze einer Kachel in Blöcke, damit nur Sichtbares gezeichnet wird
  worker/tolerant.js   Sicherheitsnetz: Scheitert ein einzelnes Haus oder Beiwerk, fehlt nur dieses und nicht die ganze Kachel
  worker/places.js     Tankstellen, Supermärkte, Parkplätze, Raststätten, ZOBs · worker/basins.js Brunnen und Schwimmbecken
  worker/water.js      Gewässer: Wasserspiegel, Uferlinie, Böschungen und Kaimauern · worker/shore.js Stege und Durchlässe
  worker/aufwasser.js  Gebäude im Wasser: Museumsschiffe, Hausboote, Pfahlbauten, Flöße, Bootshäuser, Schwimmdocks
  worker/radar.js      Standorte der Blitzer
  world/deiche.js      Deiche der Umgebung (Daten: deichdaten.js) · world/flughafen.js Flugplätze (flugdaten.js) und ihre Gebäude (flugbaudaten.js; Bau: worker/flughafenbau.js) · world/seewege.js Seewege, Fähren, Kais (seedaten.js)
  world/               Kachel-Streaming, Straßengraph, Texturen · world/surfaces.js Fassaden und Oberflächen · world/signs.js Schilder
                       world/signals.js Ampeln · world/fountains.js Fontänen · world/vegetation.js Bäume, Gras, Gelände
                       world/water.js Wasserfläche (Strömung, Wellen, Spiegelung)
  worker/              Web Worker: Vektorkacheln dekodieren, Straßen/Brücken/Tunnel, Gelände, Gebäude
  env/environment.js   Himmel, Sonne, Mond, Sterne, Nebel, Licht
  audio/audio.js       Motorsound (WebAudio)
  ui/                  HUD, Menüs, Kamera, Eingabe, Startorte
  shared/              von Spiel und Worker gemeinsam genutzte Bausteine (Oberflächen-Nummern, Hashes, Fahrzeugumriss umriss.js, Vorrangschlange heap.js, runde Kurven fillet.js, Tempolimits limits.js)
  offline.js           Offline-Modus: Daten aus mitgelieferten Dateien oder aus einem in die Seite eingebetteten Paket
tools/
  artifact.mjs         baut die Offline-Fassung mit Kartenausschnitt (build/artifact/ und, mit --single, eine Einzeldatei)
  bahnhoefe.mjs        erzeugt die Bahnhofsliste aus dem Paket db-hafas-stations
  deiche.mjs, flug.mjs, see.mjs  packen Deiche, Flugplätze und Seewege aus OpenStreetMap-Auszügen in src/world/*daten.js · laender.mjs Ländergrenzen für die Baustile · flugbau.mjs Gebäude an Flughäfen (Overture Maps)
server/
  battle-server.mjs    Battle-Server: liefert das Spiel aus, WebSocket-Räume, Adressen für Freunde (WLAN/Internet)
  tunnel.mjs           Internet-Tunnel: cloudflared finden oder laden, Cloudflare-Quick-Tunnel starten und überwachen
  addresses.mjs        Heimnetz-Adresse des Rechners und ob ein Besucher über den Internet-Link kommt
```
