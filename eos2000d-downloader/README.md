# EOS 2000D Downloader

Holt Fotos (JPG), RAW (CR2) und Videos (MOV) per USB von einer Canon EOS 2000D.
Kein Canon-Treiber nötig.

- **Windows:** nutzt die in Windows eingebaute Kamera-Anbindung (die Kamera, die im Explorer unter „Dieser PC“ erscheint) über PowerShell.
- **Linux / macOS:** nutzt libgphoto2.

## Installation Windows

1. Python 3.8+ von python.org installieren (Haken bei „Add python.exe to PATH“).
2. Dateien dieses Ordners irgendwohin kopieren. **Es ist nichts weiter zu installieren.**
3. Kamera einschalten, per USB anschließen und prüfen, dass sie im Explorer unter „Dieser PC“ auftaucht.
4. In dem Ordner eine Eingabeaufforderung öffnen und starten: `py eos_downloader.py`

Besonderheiten unter Windows: Es gibt keine Vorschaubilder (stattdessen Symbole), und das Einlesen einer großen Karte kann einige Sekunden dauern. Heißt die Kamera in „Dieser PC“ anders als „Canon …“/„EOS …“, gib den Namen an: `py eos_downloader.py --device "Mein Name"`. EOS Utility, Fotos-App und Import-Fenster vorher schließen, sie belegen die Kamera.

## Installation Linux / macOS

```bash
python3 -m venv venv && . venv/bin/activate
pip install -r requirements.txt     # bringt libgphoto2 als fertiges Paket mit
```

Python ≥ 3.8.

## Benutzen

1. Kamera **einschalten**, per Mini-USB-**Datenkabel** direkt an den Rechner. WLAN an der Kamera aus.
2. Starten:

```bash
python3 eos_downloader.py                       # (Windows: `py eos_downloader.py`) Weboberfläche (öffnet den Browser)
python3 eos_downloader.py list                  # alle Dateien auf der Kamera
python3 eos_downloader.py download              # alles Neue holen
python3 eos_downloader.py download --kind video # nur Videos
python3 eos_downloader.py download --dry-run    # nur anzeigen, was geladen würde
python3 eos_downloader.py --dest ~/Fotos --organize date download   # ~/Fotos/2026-12-18/...
python3 eos_downloader.py --demo                # Oberfläche mit Demo-Kamera ausprobieren
```

Standard-Zielordner: `~/Pictures/EOS2000D`. Optionen wie `--dest`, `--organize`, `--demo` stehen **vor** dem Unterbefehl.

Verhalten:
- Schon geladene Dateien (gleicher Name und Größe im Zielordner) werden übersprungen – du kannst also immer „alles Neue“ holen.
- Eine Datei mit gleichem Namen, aber anderer Größe wird nie überschrieben, sondern als `_1` gespeichert.
- Geladen wird zuerst in `*.part`; erst wenn die Größe stimmt, wird umbenannt. Abgebrochene Downloads hinterlassen keine halben Dateien.
- Als Änderungsdatum wird die Aufnahmezeit gesetzt.
- Die Weboberfläche lauscht nur auf `127.0.0.1`, verlangt ein zufälliges Token in der URL und prüft den Host-Header. Der Zielordner lässt sich über sie nicht ändern.
- Gelöscht wird auf der Kamera nichts.

## WLAN statt USB

Funktioniert auf Windows, Linux und macOS ohne Zusatzpakete. Das Programm spricht dabei selbst PTP/IP (dasselbe Protokoll, das EOS Utility über WLAN nutzt).

**Kamera vorbereiten** (genaue Menünamen siehe Kamerahandbuch):
1. WLAN an der Kamera einschalten und in der Wi-Fi-Funktion **„Fernsteuerung (EOS Utility)“** wählen.
2. Kamera und PC ins **selbe Netzwerk** bringen: entweder beide im gleichen Router-WLAN, oder die Kamera spannt ihr eigenes WLAN auf und der PC verbindet sich damit (Netzwerk „Canon…“ in den WLAN-Einstellungen von Windows).
3. Kamera am besten mit vollem Akku betreiben und die automatische Abschaltung verlängern.

**Starten:**

```bash
py eos_downloader.py scan                          # Kamera im Netz suchen (Windows; sonst python3)
py eos_downloader.py --wifi auto                   # suchen und Weboberfläche öffnen
py eos_downloader.py --wifi 192.168.1.2            # IP der Kamera direkt angeben
py eos_downloader.py --wifi 192.168.1.2 download   # alles Neue per WLAN holen
py eos_downloader.py --wifi 192.168.1.2 --verbose list   # mit Protokoll-Details zur Fehlersuche
```

Beim **ersten Mal** fragt die Kamera meist, ob sie sich mit dem Computer koppeln soll: mit **OK** bestätigen (das Programm wartet bis zu 90 Sekunden). Danach erkennt die Kamera den PC wieder (die Kennung steht in `~/.eos_downloader.json`).

Hinweise:
- `scan` und `--wifi auto` probieren im lokalen Netz kurz Port 15740 an allen Adressen durch. Findet es nichts, gib die IP an. Sie steht in den Netzwerkinformationen der Kamera oder in der Geräteliste deines Routers.
- WLAN ist deutlich langsamer als USB. Für große Videos lieber USB nehmen.
- Es kann immer nur ein Gerät verbunden sein (nicht gleichzeitig Smartphone-App oder EOS Utility).
- Im WLAN gibt es Vorschaubilder.
- Funktioniert nur im Modus „Fernsteuerung (EOS Utility)“. Der Modus „Mit Smartphone verbinden“ (Camera Connect) nutzt ein anderes, undokumentiertes Protokoll und wird nicht unterstützt.

## Probleme

| Meldung | Lösung |
|---|---|
| „Keine Kamera gefunden“ | Kamera an? Datenkabel (kein reines Ladekabel)? Anderer USB-Port? |
| „wird von einem anderen Programm benutzt“ | Linux: Kamera im Dateimanager auswerfen oder `pkill -f gvfs-gphoto2-volume-monitor`. macOS: `killall PTPCamera`, Fotos/Digitale Bilder schließen. |
| Abbruch mitten im Download | Kamera-Abschaltautomatik auslösen? In den Kameraeinstellungen verlängern oder aus. Akku voll? |

## Tests

```bash
python3 -m unittest -v     # läuft ohne Kamera; mit PowerShell 7 (`pwsh`) auch die Windows-Skripte gegen den Nachbau
```

## Stand der Prüfung

**Das WLAN-Backend ist nur gegen eine simulierte Kamera getestet** (`test_ptpip.py`), nicht gegen eine echte EOS 2000D. Canon-Kameras haben bei Kopplung und Fernsteuermodus Eigenheiten, die sich nur an der echten Kamera zeigen. `--verbose` liefert dann das Protokoll zur Fehlersuche.

Nicht getestet ist generell der Kontakt zu echter Hardware. Geprüft sind: Kernlogik, Webserver und Oberfläche gegen die Demo-Kamera; die libgphoto2-Aufrufe gegen die installierte Bibliothek; die Windows-PowerShell-Skripte auf Syntax und, mit einem Nachbau der Shell-Schnittstelle, in Ablauf, Fortschritt und Abbruch (`test_assets/mock_shell.ps1`). Das echte Windows-COM-Objekt und eine echte EOS 2000D wurden dabei nicht verwendet. Fehlermeldungen bitte melden.
