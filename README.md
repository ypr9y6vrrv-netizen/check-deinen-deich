# Weltfahrt – Hypercars auf der echten Erde

Ein Fahrspiel im Browser: echte Hypercars (und zwei Lkw) mit echten technischen Daten auf einer 1:1-Nachbildung der Erde – mit echten Straßen, 3D-Gebäuden, Gelände, Brücken, Tunneln und KI-Verkehr. Du kannst jederzeit überallhin springen: z. B. in Hamburg vor den Elbtunnel und die A7 bis nach Italien fahren, oder mit dem Road Train durchs australische Outback.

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

## Funktionen

- **Fahrzeuge mit echten Daten:** Bugatti Chiron Super Sport, Bugatti Tourbillon, Bugatti Veyron Super Sport, Koenigsegg Jesko Absolut, Rimac Nevera, Hennessey Venom F5, SSC Tuatara, Aston Martin Valkyrie, Mercedes-AMG ONE, McLaren P1, Ferrari LaFerrari, Porsche 918 Spyder, Pagani Huayra BC, Lamborghini Revuelto – dazu ein Mercedes-Benz Actros mit Sattelauflieger und ein Kenworth T909 Road Train mit drei Anhängern (≈ 110 t).
  Die Modelle haben getönte, durchsichtige Scheiben mit Innenraum (Sitze, Armaturenbrett, Lenkrad), gelochte Bremsscheiben mit farbigen Bremssätteln, profilierte Reifen und Felgen mit Radmuttern oder Zentralverschluss, Bewegungsunschärfe der Felgen bei Tempo, Wabengitter, Carbon, Kennzeichen, weiche Kontaktschatten (auch beim Verkehr) und nachts Lichthöfe an Scheinwerfern und Bremsleuchten.
  Im Menü stehen für jedes Fahrzeug Motor (Bauart, Hubraum, Zylinder, Aufladung, Anzahl Turbolader, Ladedruck), Leistung und Drehmoment mit Drehzahlen, Leerlauf/Nenndrehzahl/Begrenzer, Getriebe mit allen Übersetzungen, Antrieb, Gewicht, Abmessungen, Reifen, cw-Wert, Abtrieb, Vmax, 0–100 und 0–200 – plus Drehmoment- und Leistungskurve.
- **Fahrphysik:** Drehmomentkurve, Turbo-Ladedruck mit Ansprechverzögerung, Kupplung/Anfahren, Automatik oder manuell (sequenziell), Drehzahlbegrenzer, Reifenmodell (Pacejka) mit Reibungskreis, Achslastverlagerung, Abtrieb, Luftwiderstand, Steigungen, Allrad-Momentenverteilung, Traktionskontrolle, ESP, ABS, Handbremse, Motorbremse beim Lkw, Anhänger-Physik. Die Beschleunigungswerte sind auf die Herstellerangaben abgestimmt.
- **Sound:** synthetischer Motorklang passend zur Bauart (W16, V16, V8, V12, V6-Hybrid, E-Motor, Diesel), Turbo-Pfeifen, Blow-Off, Schaltknall, Reifenquietschen, Wind, Tunnelhall, Hupe.
- **Die echte Welt:** Straßen, Gebäude (mit echten Höhen), Wasser, Wald, Felder, Orte und Straßennamen aus OpenStreetMap; Gelände aus echten Höhendaten; Brücken, Tunnel, Leitplanken, Straßenlaternen; Links- oder Rechtsverkehr je nach Land. Die Welt wird beim Fahren nachgeladen – du kannst also ohne Unterbrechung von Hamburg bis Italien fahren.
- **Verkehr:** viele Fahrzeuge in Städten, wenige auf dem Land; auf Autobahnen je nach Wochentag und Uhrzeit mehr oder weniger Pkw und Lkw (Berufsverkehr, Freitagnachmittag, Samstag, Sonntagsfahrverbot für Lkw in Europa). Der Verkehr lässt sich **jederzeit mit `T` ein- und ausschalten** (oder im Menü), Dichte und maximale Anzahl sind einstellbar.
- **Zeit & Wetter:** Uhrzeit, Wochentag und Datum im Menü einstellbar (Ortszeit am Fahrzeug), Zeitraffer, echter Sonnen- und Mondstand, Sterne, Nacht mit beleuchteten Fenstern und Scheinwerfern, vier Wetterstufen.
- **Navi:** Ziel suchen (Taste `Tab` oder Menü → „Navi“), auf der Karte anklicken oder bei Suchergebnissen „➜ Navi“ wählen. Die Route wird direkt aus den OpenStreetMap-Daten der Vektorkacheln berechnet – mit Einbahnstraßen, Abbiegekosten, Autobahnauf- und -abfahrten und Kreisverkehren. Anzeige oben mit Pfeil, Entfernung, Straßenname, „Dann“-Hinweis, Restweg, Fahrzeit und Ankunftszeit; die Route leuchtet als Band mit Pfeilen auf der Fahrbahn und erscheint auf der Minikarte und der Weltkarte. Sprachansagen auf Deutsch („In 300 Metern rechts abbiegen auf …“, Taste `^` wiederholt). Wer abweicht oder wendet, bekommt automatisch eine neue Route; beginnt sie hinter dem Auto, heißt es „Bitte wenden“. Nah am Auto wird mit dem vollständigen Straßennetz gerechnet, weiter entfernt mit den Hauptstraßen; unterwegs wird laufend verfeinert. Reichweite bis 1000 km Luftlinie, z. B. Hamburg → Berlin (≈ 290 km über die A 24) oder Hamburg → München.
- **Startort auf der Karte wählen:** Im Startmenü „🗺 Startort auf Karte wählen“ – Punkt anklicken, „Hier losfahren“.
- **Teleport:** Ortssuche (z. B. „Elbtunnel Hamburg“), Koordinaten, anklickbare Weltkarte (Taste `M`, jederzeit) und bekannte Strecken (Elbtunnel/A7, Brenner, Nordschleife, Monaco, Stilfser Joch, Transfăgărășan, Big Sur, Las Vegas, New York, Tokio, Dubai, Outback/Stuart Highway u. a.).

## Steuerung

| Taste | Funktion |
|---|---|
| W / ↑ | Gas |
| S / ↓ | Bremse (im Stand halten = Rückwärtsgang) |
| A D / ← → | Lenken |
| Leertaste | Handbremse |
| E / Shift · Q / Strg | Hoch-/Herunterschalten (manuell) |
| G | Automatik / manuell |
| C oder 1–5 | Kamera (Verfolger, weit, Motorhaube, Stoßstange, Kino) |
| Maus ziehen / Mausrad | Umschauen / Zoom |
| B | Nach hinten schauen |
| T | Verkehr an / aus |
| Tab | Navi: Ziel eingeben, Route, Wegbeschreibung |
| ^ | Navi-Ansage wiederholen |
| M | Weltkarte – überallhin teleportieren (oder Navi-Ziel setzen) |
| R | Zurück auf die Straße |
| L | Licht (Automatik / an / aus) |
| H | Hupe |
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
- **Leistung:** Bei ruckelnder Darstellung im Menü unter „Einstellungen“ Qualität „Niedrig“, Sichtweite „Nah“ und eine geringere Auflösung wählen.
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
  world/               Kachel-Streaming, Straßengraph, Texturen
  worker/              Web Worker: Vektorkacheln dekodieren, Straßen/Brücken/Tunnel, Gelände, Gebäude
  env/environment.js   Himmel, Sonne, Mond, Sterne, Nebel, Licht
  audio/audio.js       Motorsound (WebAudio)
  ui/                  HUD, Menüs, Kamera, Eingabe, Startorte
  offline.js           Offline-Modus: Daten aus mitgelieferten Dateien oder aus einem in die Seite eingebetteten Paket
tools/
  artifact.mjs         baut die Offline-Fassung mit Kartenausschnitt (build/artifact/ und, mit --single, eine Einzeldatei)
```
