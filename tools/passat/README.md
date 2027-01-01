# Generator für den Hilti-Passat

Erzeugt `src/vehicles/passat-mesh.js`: das Netz des VW Passat Variant (B8, Facelift 2019, Business, 16 Zoll) im
Hilti-Firmenkleid. Alles ist aus Fotos vermessen. Es gibt **keine Herstellerdaten (CAD)** und keine Fototexturen.

## Aufbau

| Ort | Inhalt |
| --- | --- |
| `*.py` (hier) | Geometrie je Bauteil (`side`, `rear`, `tail`, `front`, `top`, `lampf`, `lampr`, `rad`, `innen` …), Netzwerkzeug `mesh.py` |
| `back1.py`, `duenn.mjs`, `back2.py` | verschweißen, ausdünnen, Verschattung backen und packen |
| `*.json`, `form.npz` | gemessene Linien und die Formkorrektur der Seitenhaut |
| `solve/` | Kameraausgleich (`tri.py`), Messskripte, Bauskripte (`neu.sh`, `alles.sh`, `teile.txt`) |
| `ansicht/` | Betrachter mit den Materialien und dem Licht des Spiels (`node an.mjs jobs.json`) |

## Nachbauen

Die Skripte sind das Arbeitsprotokoll, kein fertiges Paket. Sie erwarten einen Arbeitsordner mit `gen/` (die Dateien
dieses Ordners), dem Inhalt von `solve/` darüber und den Referenzfotos in `ref/`. Pfade sind durch Platzhalter ersetzt.
Nötig sind Python mit numpy, scipy, OpenCV, shapely 2, triangle, embreex und fontTools sowie Node mit meshoptimizer.
`neu.sh` fügt die Teile zusammen und backt das Netz.

## Koordinaten

x nach rechts, y nach oben, z nach hinten, Ursprung auf dem Boden mittig zwischen den Achsen (Radmitten z = ∓1,393 m).
Gemessen wurde links, die Karosserie rechts ist gespiegelt; die Tankklappe sitzt nur rechts, die Schrift läuft auf
beiden Seiten lesbar.

| Maß | Datenblatt | Modell |
| --- | --- | --- |
| Länge | 4773 mm | 4778 mm (ohne Kennzeichenhalter) |
| Breite ohne Spiegel | 1832 mm | 1848 mm (an den Radläufen) |
| Breite mit Spiegeln | 2083 mm | 2124 mm |
| Höhe | 1516 mm | Dach 1488 mm, Antennenspitze 1528 mm |

Radstand 2786 mm, Reifen 215/60 R16. Wo Fotos und Datenblatt sich widersprechen, folgt das Modell den Fotos.

## Genauigkeit

An den vermessenen Umrissen und Kanten liegt das Modell typischerweise 1 bis 3 mm neben den Fotos, einzelne Stellen bis
etwa 7 mm. Die Kameras der Fotos sind selbst nur auf wenige Millimeter bestimmt. Für den Rest gilt das **nicht**:

- Tiefen, die kein Foto zeigt (Nebelleuchtenschacht, Leuchteninnenleben), sind geschätzt.
- Die untere äußere Ecke des Frontstoßfängers ist auf 1 bis 2 cm unsicher.
- Innenraum und Unterboden sind vereinfacht.
- Das Foto des Originalwagens ist nur 348 Pixel breit (1 Pixel ≈ 1,6 cm); feiner lässt sich dort nichts prüfen.
- Ohne CAD-Daten lässt sich „keine Abweichung“ nicht nachweisen.

## Referenzfotos (nur zum Messen, nicht enthalten)

Von Wikimedia Commons, Kategorie „Volkswagen Passat Variant B8“ und Verwandte. Die Nummern sind die der Skripte.

| Nr. | Datei | Urheber | Lizenz |
| --- | --- | --- | --- |
| p00, p01 | 2020 Volkswagen Passat Business 140TSI front.jpg / rear.jpg | LuvsMG481 | CC BY-SA 4.0 |
| p02, p03 | VW Passat Variant (B8, Facelift) – f / h 25042026.jpg | © M 93 | CC BY-SA 3.0 de |
| p08, p09, p11 | Volkswagen Passat Variant TDI Elegance (3DA-3CDFH) front / rear, Elegance Advance rear | Tokumeigakarinoaoshima | CC BY-SA 4.0 |
| p12 | Volkswagen Passat B8 Variant 2.0 TDI (2022) (53047434296).jpg | Charles from Port Chester, New York | CC BY 2.0 |
| p20 | 2017 Volkswagen Passat Estate.jpg | Vauxford | CC BY-SA 4.0 |
| p23 | Passat Variant Foto 2020 Free image (49647493686).jpg | Autobilder Gratis | CC BY 2.0 |
| p24 | Volkswagen Passat Variant diesel registered September 2016 1968cc.jpg | Charles01 | CC BY-SA 4.0 |
| p39 | Passat B8 Cockpit.jpg | Spacekid | CC0 |
| 167, 168 | [VW Passat Variant Comfortline (B8) – Frontansicht](https://commons.wikimedia.org/wiki/File:VW_Passat_Variant_Comfortline_(B8)_%E2%80%93_Frontansicht,_3._April_2015,_D%C3%BCsseldorf.jpg) / [Heckansicht](https://commons.wikimedia.org/wiki/File:VW_Passat_Variant_Comfortline_(B8)_%E2%80%93_Heckansicht,_3._April_2015,_D%C3%BCsseldorf.jpg), 3. April 2015 (Rad) | siehe Dateiseite | siehe Dateiseite |

Dazu das Foto des Originalwagens, das der Auftraggeber geschickt hat. Kennzeichen und Händlernamen aus den Fotos
werden nicht übernommen.
