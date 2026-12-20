# EOS 2000D Downloader

Holt Fotos (JPG), RAW (CR2) und Videos (MOV) per USB von einer Canon EOS 2000D.
Die Kamera wird über PTP/libgphoto2 angesprochen – kein Canon-Treiber nötig.

## Installation (Linux / macOS)

```bash
python3 -m venv venv && . venv/bin/activate
pip install -r requirements.txt     # bringt libgphoto2 als fertiges Paket mit
```

Python ≥ 3.8. Für Windows gibt es kein fertiges `gphoto2`-Paket (siehe unten).

## Benutzen

1. Kamera **einschalten**, per Mini-USB-**Datenkabel** direkt an den Rechner. WLAN an der Kamera aus.
2. Starten:

```bash
python3 eos_downloader.py                       # Weboberfläche (öffnet den Browser)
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

## Probleme

| Meldung | Lösung |
|---|---|
| „Keine Kamera gefunden“ | Kamera an? Datenkabel (kein reines Ladekabel)? Anderer USB-Port? |
| „wird von einem anderen Programm benutzt“ | Linux: Kamera im Dateimanager auswerfen oder `pkill -f gvfs-gphoto2-volume-monitor`. macOS: `killall PTPCamera`, Fotos/Digitale Bilder schließen. |
| Abbruch mitten im Download | Kamera-Abschaltautomatik auslösen? In den Kameraeinstellungen verlängern oder aus. Akku voll? |

## Windows

`pip install gphoto2` funktioniert dort nicht. Optionen: die Kamera erscheint im Explorer / in der Fotos-App als Gerät und lässt sich dort kopieren, oder du nutzt WSL2 mit `usbipd` zum Durchreichen des USB-Geräts.

## Tests

```bash
python3 -m unittest -v     # läuft ohne Kamera (Demo-Backend)
```

## Stand der Prüfung

Getestet ist alles außer dem Kontakt zu echter Hardware: Kernlogik, Webserver und Oberfläche laufen gegen die Demo-Kamera. Die Aufrufe an libgphoto2 sind gegen die installierte `gphoto2`-Bibliothek geprüft, aber nicht an einer echten EOS 2000D.
