#!/usr/bin/env python3
"""EOS 2000D Downloader – Fotos und Videos per USB von einer Canon EOS 2000D holen.

Windows: Zugriff über die Windows-Shell (PowerShell), keine Zusatzpakete nötig.
Linux/macOS: PTP über libgphoto2 (Python-Paket "gphoto2").
WLAN (alle Systeme): --wifi auto oder --wifi <IP>, reine Python-Implementierung von PTP/IP.

  python3 eos_downloader.py                 # Weboberfläche mit Vorschaubildern
  python3 eos_downloader.py list            # Dateien auf der Kamera auflisten
  python3 eos_downloader.py download        # alles Neue herunterladen
  python3 eos_downloader.py --demo          # Oberfläche ohne Kamera ausprobieren

Nur Python-Standardbibliothek + "gphoto2".
"""
from __future__ import annotations

import argparse
import base64
import hmac
import http.server
import json
import os
import posixpath
import secrets
import shutil
import socket
import struct
import subprocess
import sys
import tempfile
import threading
import time
import urllib.parse
import webbrowser
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from pathlib import Path

PHOTO_EXT = {".jpg", ".jpeg"}
RAW_EXT = {".cr2", ".cr3", ".dng"}
VIDEO_EXT = {".mov", ".mp4", ".mpg", ".avi"}
KIND_LABEL = {"photo": "Foto", "raw": "RAW", "video": "Video", "other": "Sonstige"}


# --------------------------------------------------------------------------- #
# Datenmodell
# --------------------------------------------------------------------------- #
class CameraError(Exception):
    """Fehler mit einer für Menschen lesbaren Meldung."""


class Cancelled(Exception):
    pass


def classify(name: str) -> str:
    ext = os.path.splitext(name)[1].lower()
    if ext in PHOTO_EXT:
        return "photo"
    if ext in RAW_EXT:
        return "raw"
    if ext in VIDEO_EXT:
        return "video"
    return "other"


@dataclass(frozen=True)
class CamFile:
    folder: str
    name: str
    size: int
    mtime: int
    kind: str
    handle: int = 0  # PTP-Objekt-Handle (nur WLAN-Backend)

    @property
    def id(self) -> str:
        return posixpath.join(self.folder, self.name)


def human(n: float) -> str:
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024 or unit == "GB":
            return f"{n:.0f} {unit}" if unit == "B" else f"{n:.1f} {unit}"
        n /= 1024
    return str(n)


def fmt_time(ts: int) -> str:
    return time.strftime("%d.%m.%Y %H:%M", time.localtime(ts)) if ts else "–"


# --------------------------------------------------------------------------- #
# Zielpfade und Download einer einzelnen Datei (unabhängig vom Kamera-Backend)
# --------------------------------------------------------------------------- #
def safe_name(name: str) -> str:
    base = os.path.basename(name.replace("\\", "/"))
    if base in ("", ".", ".."):
        raise CameraError(f"Ungültiger Dateiname von der Kamera: {name!r}")
    return base


def target_path(f: CamFile, dest: str, organize: str) -> Path:
    d = Path(dest)
    if organize == "date" and f.mtime:
        d = d / time.strftime("%Y-%m-%d", time.localtime(f.mtime))
    return d / safe_name(f.name)


def unique_path(p: Path) -> Path:
    i = 1
    while True:
        cand = p.with_name(f"{p.stem}_{i}{p.suffix}")
        if not cand.exists():
            return cand
        i += 1


def is_downloaded(f: CamFile, dest: str, organize: str) -> bool:
    p = target_path(f, dest, organize)
    return p.is_file() and (not f.size or p.stat().st_size == f.size)


def download_one(backend, f: CamFile, dest: str, organize: str, progress=lambda n: None):
    """Lädt eine Datei. Gibt (Pfad, 'downloaded' | 'skipped') zurück."""
    target = target_path(f, dest, organize)
    if target.exists():
        if is_downloaded(f, dest, organize):
            return target, "skipped"
        target = unique_path(target)  # gleicher Name, andere Größe: nichts überschreiben
    target.parent.mkdir(parents=True, exist_ok=True)
    part = target.with_name(target.name + ".part")
    try:
        backend.fetch(f, str(part), progress)
        got = part.stat().st_size
        if f.size and got != f.size:
            raise CameraError(f"{f.name}: unvollständig ({got} von {f.size} Bytes)")
        os.replace(part, target)
    except BaseException:
        try:
            part.unlink()
        except FileNotFoundError:
            pass
        raise
    if f.mtime:
        os.utime(target, (f.mtime, f.mtime))  # Aufnahmezeit als Änderungsdatum
    return target, "downloaded"


# --------------------------------------------------------------------------- #
# Backends
# --------------------------------------------------------------------------- #
HINTS = {
    -105: "Keine Kamera gefunden.",
    -52: "Keine Kamera gefunden.",
    -53: "Die Kamera wird gerade von einem anderen Programm benutzt.",
    -110: "Die Kamera ist beschäftigt. Kurz warten und erneut versuchen.",
}
HELP_TEXT = {
    -105: "Prüfe: Kamera eingeschaltet? Datenfähiges USB-Kabel (Mini-USB) direkt am Rechner? "
          "WLAN an der Kamera aus? Dann erneut starten.",
    -53: "Linux: Kamera im Dateimanager auswerfen oder `pkill -f gvfs-gphoto2-volume-monitor` "
         "ausführen. macOS: `killall PTPCamera` ausführen und Fotos/Digitale Bilder schließen.",
}
HELP_TEXT[-52] = HELP_TEXT[-105]


def camera_error(exc) -> CameraError:
    code = getattr(exc, "code", None)
    msg = HINTS.get(code, f"Kamerafehler: {exc}")
    if code in HELP_TEXT:
        msg += "\n" + HELP_TEXT[code]
    return CameraError(msg)


class GPhotoBackend:
    """Echte Kamera über libgphoto2."""

    CHUNK = 4 * 1024 * 1024

    def __init__(self):
        try:
            import gphoto2 as gp
        except ImportError:
            raise CameraError(
                "Das Python-Paket 'gphoto2' fehlt. Installieren mit:  pip install gphoto2"
            )
        self.gp = gp
        self.cam = gp.Camera()
        try:
            self.cam.init()
        except gp.GPhoto2Error as e:
            raise camera_error(e)

    def list_files(self) -> list[CamFile]:
        gp, out = self.gp, []

        def names(lst):
            return [lst.get_name(i) for i in range(lst.count())]

        def walk(folder):
            for name in names(self.cam.folder_list_files(folder)):
                info = self.cam.file_get_info(folder, name).file
                size = info.size if info.fields & gp.GP_FILE_INFO_SIZE else 0
                mtime = info.mtime if info.fields & gp.GP_FILE_INFO_MTIME else 0
                out.append(CamFile(folder, name, int(size), int(mtime), classify(name)))
            for sub in names(self.cam.folder_list_folders(folder)):
                walk(posixpath.join(folder, sub))

        try:
            walk("/")
        except gp.GPhoto2Error as e:
            raise camera_error(e)
        return out

    def thumbnail(self, f: CamFile):
        try:
            cf = self.cam.file_get(f.folder, f.name, self.gp.GP_FILE_TYPE_PREVIEW)
            return bytes(cf.get_data_and_size()), "image/jpeg"
        except self.gp.GPhoto2Error:
            return None

    def fetch(self, f: CamFile, path: str, progress) -> None:
        gp = self.gp
        try:
            if f.size > 0 and self._fetch_chunked(f, path, progress):
                return
            self._fetch_whole(f, path)
            progress(f.size)
        except gp.GPhoto2Error as e:
            raise camera_error(e)

    def _fetch_chunked(self, f, path, progress) -> bool:
        """Stückweise lesen (Fortschritt, wenig RAM). False, wenn nicht unterstützt."""
        gp = self.gp
        buf = bytearray(min(self.CHUNK, f.size))
        offset = 0
        with open(path, "wb") as out:
            while offset < f.size:
                want = min(len(buf), f.size - offset)
                view = memoryview(buf)[:want]
                try:
                    n = self.cam.file_read(f.folder, f.name, gp.GP_FILE_TYPE_NORMAL, offset, view)
                except gp.GPhoto2Error as e:
                    if offset == 0 and e.code == gp.GP_ERROR_NOT_SUPPORTED:
                        return False
                    raise
                if n <= 0:
                    break
                out.write(view[:n])
                offset += n
                progress(offset)
        return True

    def _fetch_whole(self, f, path) -> None:
        """Ausweichlösung: libgphoto2 schreibt direkt in die Datei."""
        gp = self.gp
        flags = os.O_WRONLY | os.O_CREAT | os.O_TRUNC | getattr(os, "O_BINARY", 0)
        fd = os.open(path, flags)  # gehört danach der CameraFile
        cf = gp.check_result(gp.gp_file_new_from_fd(fd))
        self.cam.file_get(f.folder, f.name, gp.GP_FILE_TYPE_NORMAL, cf)
        del cf

    def close(self):
        try:
            self.cam.exit()
        except Exception:
            pass


# --- Windows: Kamera über die Windows-Shell ("Dieser PC") per PowerShell ---------
# Windows bindet die EOS 2000D von selbst als tragbares Gerät ein (wie im Explorer).
# Dieses Backend nutzt dieselbe Schnittstelle (Shell.Application), braucht also
# keinen zusätzlichen Treiber und kein Python-Paket.
PS_PRELUDE = r"""
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
[Console]::OutputEncoding=[Text.Encoding]::UTF8
$p=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('__P__'))|ConvertFrom-Json
$sh=New-Object -ComObject Shell.Application
$dev=$null
foreach($i in $sh.NameSpace(17).Items()){ if((-not $i.IsFileSystem) -and ($i.Name -match $p.device)){ $dev=$i; break } }
if(-not $dev){ [Console]::Error.WriteLine('NODEVICE'); exit 2 }
function Leaf($i){
  $s=[string]$i.Path; $l=$s.Substring($s.LastIndexOf('\')+1)
  if(-not $l){ $l=$i.Name }
  if($l.IndexOf('.') -lt 0){ $e=$i.ExtendedProperty('System.FileExtension'); if($e){ $l=$i.Name+$e } }
  $l
}
"""

PS_LIST = r"""
$global:out=New-Object System.Collections.ArrayList
function Walk($folderItem,$rel){
  foreach($c in $folderItem.GetFolder.Items()){
    if($c.IsFolder){ Walk $c ($rel+'/'+$c.Name) }
    else{
      $d=0; try{ $d=([DateTimeOffset]$c.ModifyDate).ToUnixTimeSeconds() }catch{}
      [void]$global:out.Add([pscustomobject]@{folder=$rel; name=(Leaf $c); size=[int64]$c.Size; mtime=[int64]$d})
    }
  }
}
Walk $dev ''
ConvertTo-Json -InputObject @($global:out) -Compress
"""

PS_FETCH = r"""
$folder=$dev
foreach($seg in @($p.folders)){
  $n=$null
  foreach($c in $folder.GetFolder.Items()){ if($c.IsFolder -and $c.Name -eq $seg){ $n=$c; break } }
  if(-not $n){ [Console]::Error.WriteLine('NOFILE '+$seg); exit 3 }
  $folder=$n
}
$item=$null
foreach($c in $folder.GetFolder.Items()){ if((-not $c.IsFolder) -and (((Leaf $c) -eq $p.name) -or ($c.Name -eq $p.name))){ $item=$c; break } }
if(-not $item){ [Console]::Error.WriteLine('NOFILE '+$p.name); exit 3 }
# 4 = kein Fortschrittsdialog, 16 = alle Rückfragen mit Ja, 1024 = keine Fehlerdialoge
$sh.NameSpace($p.stage).CopyHere($item,1044)
# CopyHere kann sofort zurückkehren: warten, bis die Datei vollständig und freigegeben ist
$last=-1; $stall=0.0
while($true){
  Start-Sleep -Milliseconds 300
  $f=Get-ChildItem -LiteralPath $p.stage -File -ErrorAction SilentlyContinue | Select-Object -First 1
  if($f){
    $len=$f.Length
    $complete = if($p.size -gt 0){ $len -ge $p.size } else { $stall -ge 3 }
    if($complete){ try{ $fs=[IO.File]::Open($f.FullName,'Open','ReadWrite','None'); $fs.Close(); break }catch{} }
    if($len -eq $last){ $stall+=0.3 } else { $stall=0.0; $last=$len }
  } else { $stall+=0.3 }
  if($stall -gt 60){ [Console]::Error.WriteLine('TIMEOUT'); exit 4 }
}
"""

WIN_HELP = ("Prüfe: Kamera eingeschaltet und per USB verbunden? Erscheint sie im Explorer unter "
            "'Dieser PC'? Dann EOS Utility, Fotos-App und Import-Fenster schließen und erneut starten.")


class WindowsShellBackend:
    """Kamera über Windows-Shell/PowerShell (nur Windows)."""

    def __init__(self, device: str = "Canon|EOS", powershell: str = "powershell.exe"):
        self.device, self.powershell = device, powershell

    def _popen(self, body: str, params: dict):
        payload = base64.b64encode(json.dumps({"device": self.device, **params}).encode()).decode()
        script = (PS_PRELUDE + body).replace("__P__", payload)
        encoded = base64.b64encode(script.encode("utf-16-le")).decode()
        cmd = [self.powershell, "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass",
               "-OutputFormat", "Text", "-EncodedCommand", encoded]
        try:
            return subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                                    stderr=subprocess.PIPE,
                                    creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        except FileNotFoundError:
            raise CameraError("PowerShell wurde nicht gefunden (powershell.exe). Das Windows-Backend braucht es.")

    @staticmethod
    def _explain(rc, err: bytes) -> CameraError:
        text = (err or b"").decode("utf-8", "replace").strip()
        if rc == 2 or "NODEVICE" in text:
            return CameraError("Keine Kamera gefunden.\n" + WIN_HELP)
        if "NOFILE" in text:
            return CameraError("Datei auf der Kamera nicht gefunden (Kamera neu verbunden? Aktualisieren).")
        if "TIMEOUT" in text:
            return CameraError("Zeitüberschreitung beim Kopieren von der Kamera.\n" + WIN_HELP)
        return CameraError(f"Windows-Kamerazugriff fehlgeschlagen (Code {rc}): {text[:500]}")

    def list_files(self) -> list[CamFile]:
        proc = self._popen(PS_LIST, {})
        out, err = proc.communicate()
        if proc.returncode:
            raise self._explain(proc.returncode, err)
        try:
            raw = json.loads(out.decode("utf-8-sig", "replace").strip() or "[]")
        except ValueError:
            raise CameraError("Unerwartete Antwort von PowerShell beim Lesen der Dateiliste.")
        if isinstance(raw, dict):
            raw = [raw]
        return [CamFile(r.get("folder") or "/", r["name"], int(r.get("size") or 0),
                        int(r.get("mtime") or 0), classify(r["name"])) for r in raw]

    def thumbnail(self, f: CamFile):
        return None  # Die Shell-Schnittstelle liefert keine Vorschaubilder; die Oberfläche zeigt Symbole.

    def fetch(self, f: CamFile, path: str, progress) -> None:
        stage = tempfile.mkdtemp(prefix=".eos_", dir=os.path.dirname(path) or ".")
        proc = None
        try:
            params = {"folders": [x for x in f.folder.split("/") if x], "name": f.name,
                      "stage": stage, "size": f.size}
            proc = self._popen(PS_FETCH, params)
            while proc.poll() is None:
                time.sleep(0.3)
                try:
                    got = max((e.stat().st_size for e in os.scandir(stage) if e.is_file()), default=0)
                except OSError:
                    got = 0
                progress(min(got, f.size) if f.size else got)
            _, err = proc.communicate()
            if proc.returncode:
                raise self._explain(proc.returncode, err)
            files = [e for e in os.scandir(stage) if e.is_file()]
            if len(files) != 1:
                raise CameraError(f"{f.name}: Kopie nicht gefunden")
            os.replace(files[0].path, path)
            progress(f.size)
        except BaseException:
            if proc is not None and proc.poll() is None:
                proc.kill()
                proc.wait(timeout=10)
            raise
        finally:
            shutil.rmtree(stage, ignore_errors=True)

    def close(self):
        pass


# --- WLAN: PTP/IP (Kamera-WLAN "Fernsteuerung (EOS Utility)") -----------------------
# PTP/IP (CIPA DC-005) ist dasselbe Protokoll wie PTP über USB, nur über TCP (Port 15740).
# Reine Python-Implementierung ohne Zusatzpakete, läuft auf Windows, Linux und macOS.
PTPIP_PORT = 15740
(IP_INIT_CMD_REQ, IP_INIT_CMD_ACK, IP_INIT_EVT_REQ, IP_INIT_EVT_ACK, IP_INIT_FAIL, IP_CMD_REQ,
 IP_CMD_RESP, IP_EVENT, IP_START_DATA, IP_DATA, IP_CANCEL, IP_END_DATA, IP_PING, IP_PONG) = range(1, 15)
OC_GET_DEVICE_INFO, OC_OPEN_SESSION, OC_CLOSE_SESSION = 0x1001, 0x1002, 0x1003
OC_GET_STORAGE_IDS, OC_GET_OBJECT_HANDLES, OC_GET_OBJECT_INFO = 0x1004, 0x1007, 0x1008
OC_GET_OBJECT, OC_GET_THUMB = 0x1009, 0x100A
OC_EOS_SET_REMOTE_MODE, OC_EOS_SET_EVENT_MODE = 0x9114, 0x9115
RC_OK, RC_SESSION_ALREADY_OPEN, FORMAT_ASSOCIATION = 0x2001, 0x201E, 0x3001
RC_TEXT = {0x2002: "allgemeiner Fehler", 0x2003: "Sitzung nicht geöffnet", 0x2005: "Operation nicht unterstützt",
           0x2009: "ungültiges Objekt", 0x2019: "Kamera beschäftigt", 0x201D: "ungültiger Parameter"}
WIFI_HELP = ("Prüfe: Kamera eingeschaltet, im WLAN-Modus 'Fernsteuerung (EOS Utility)' und mit dem selben "
             "Netzwerk wie der PC verbunden? Kein Smartphone/EOS Utility gleichzeitig verbunden? "
             "Frage an der Kamera ggf. mit OK bestätigen. Mit --verbose siehst du die Details.")


class ConnectionLost(CameraError):
    """Verbindung wurde getrennt (z. B. Kamera nach Leerlauf) – ein Neuaufbau ist sinnvoll."""


def _ptp_str(buf, off):
    n = buf[off]
    off += 1
    return bytes(buf[off:off + 2 * n]).decode("utf-16-le", "replace").rstrip("\0"), off + 2 * n


def _ptp_arr(buf, off, code, size):
    (n,) = struct.unpack_from("<I", buf, off)
    off += 4
    return list(struct.unpack_from("<%d%s" % (n, code), buf, off)), off + n * size


def _ptp_date(s: str) -> int:
    try:
        return int(time.mktime(time.strptime(s[:15], "%Y%m%dT%H%M%S")))
    except ValueError:
        return 0


def _guid(state_dir=None) -> bytes:
    """Feste Kennung dieses Programms: so erkennt die Kamera den PC beim nächsten Mal wieder."""
    path = Path(state_dir or Path.home()) / ".eos_downloader.json"
    try:
        return bytes.fromhex(json.loads(path.read_text())["guid"])[:16].ljust(16, b"\0")
    except (OSError, ValueError, KeyError):
        pass
    import uuid
    raw = uuid.uuid4().bytes
    try:
        path.write_text(json.dumps({"guid": raw.hex()}))
    except OSError:
        pass
    return raw


class PTPIPBackend:
    def __init__(self, host: str, port: int = PTPIP_PORT, name: str = "EOS-Downloader",
                 verbose: bool = False, state_dir=None):
        if host.count(":") == 1:
            host, p = host.split(":")
            port = int(p)
        self.host, self.port, self.name, self.verbose = host, port, name, verbose
        self.guid = _guid(state_dir)
        self.cmd = self.evt = None
        self.tid = 0
        self.model = ""
        self.ops: list[int] = []
        self.remote_mode = False
        self._connect()

    # -- Hilfen ---------------------------------------------------------------
    def _log(self, msg):
        if self.verbose:
            print(f"[ptpip] {msg}", file=sys.stderr)

    @staticmethod
    def _read_exact(sock, n):
        buf = bytearray(n)
        view, got = memoryview(buf), 0
        while got < n:
            r = sock.recv_into(view[got:], n - got)
            if r == 0:
                raise ConnectionError("Die Kamera hat die Verbindung geschlossen.")
            got += r
        return bytes(buf)

    def _recv(self, sock):
        length, ptype = struct.unpack("<II", self._read_exact(sock, 8))
        if length < 8 or length > 256 * 1024 * 1024:
            raise CameraError("Ungültige Antwort der Kamera (kein PTP/IP?).")
        return ptype, self._read_exact(sock, length - 8)

    @staticmethod
    def _send(sock, ptype, payload=b""):
        sock.sendall(struct.pack("<II", 8 + len(payload), ptype) + payload)

    def _net_error(self, e: OSError) -> CameraError:
        if isinstance(e, ConnectionRefusedError):
            return CameraError(f"Keine Verbindung zu {self.host}:{self.port} (abgelehnt).\n" + WIFI_HELP)
        if isinstance(e, (ConnectionError, BrokenPipeError)):
            return ConnectionLost(f"Verbindung zur Kamera verloren ({e}).")
        if isinstance(e, socket.timeout):
            return CameraError(f"Zeitüberschreitung bei der Verbindung zur Kamera ({self.host}).\n" + WIFI_HELP)
        return CameraError(f"Netzwerkfehler bei der Verbindung zur Kamera ({self.host}): {e}\n" + WIFI_HELP)

    @staticmethod
    def _init_fail(pl) -> CameraError:
        reason = struct.unpack_from("<I", pl, 0)[0] if len(pl) >= 4 else 0
        if reason == 2:
            return CameraError("Die Kamera ist belegt (schon mit einem anderen Gerät verbunden?).\n" + WIFI_HELP)
        return CameraError("Die Kamera hat die Verbindung abgelehnt. Bei der ersten Verbindung muss sie an der "
                           "Kamera bestätigt werden (Kopplung mit dem Computer).\n" + WIFI_HELP)

    # -- Verbindung -----------------------------------------------------------
    def _drop(self):
        for s in (self.cmd, self.evt):
            if s is not None:
                try:
                    s.shutdown(socket.SHUT_RDWR)
                except OSError:
                    pass
                try:
                    s.close()
                except OSError:
                    pass
        self.cmd = self.evt = None

    def _connect(self):
        self._drop()
        try:
            self._log(f"verbinde {self.host}:{self.port}")
            cmd = self.cmd = socket.create_connection((self.host, self.port), timeout=8)
            cmd.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
            hello = self.guid + self.name.encode("utf-16-le") + b"\0\0" + struct.pack("<I", 0x00010000)
            self._send(cmd, IP_INIT_CMD_REQ, hello)
            cmd.settimeout(90)  # beim ersten Mal wartet die Kamera auf die Bestätigung des Benutzers
            ptype, pl = self._recv(cmd)
            if ptype == IP_INIT_FAIL:
                raise self._init_fail(pl)
            if ptype != IP_INIT_CMD_ACK:
                raise CameraError("Unerwartete Antwort der Kamera beim Verbinden.")
            (conn,) = struct.unpack_from("<I", pl, 0)
            evt = self.evt = socket.create_connection((self.host, self.port), timeout=8)
            self._send(evt, IP_INIT_EVT_REQ, struct.pack("<I", conn))
            evt.settimeout(20)
            ptype, pl = self._recv(evt)
            if ptype != IP_INIT_EVT_ACK:
                raise self._init_fail(pl) if ptype == IP_INIT_FAIL else CameraError("Ereigniskanal abgelehnt.")
            evt.settimeout(None)
            threading.Thread(target=self._drain_events, args=(evt,), daemon=True).start()
            cmd.settimeout(30)

            self.tid = 0
            code, _, data = self._txn(OC_GET_DEVICE_INFO)
            if code == RC_OK and data:
                self._parse_device_info(data)
            self.tid = 0  # OpenSession beginnt wieder bei Transaktion 0
            code, _, _ = self._txn(OC_OPEN_SESSION, (1,))
            if code not in (RC_OK, RC_SESSION_ALREADY_OPEN):
                raise self._response_error(code, "Sitzung öffnen")
            self.remote_mode = False
            self._log(f"verbunden: {self.model or 'unbekanntes Modell'}")
        except OSError as e:
            self._drop()
            raise self._net_error(e)
        except BaseException:
            self._drop()
            raise

    def _drain_events(self, sock):
        """Ereigniskanal leerlesen (die Kamera erwartet das) und Pings beantworten."""
        try:
            while True:
                ptype, _ = self._recv(sock)
                if ptype == IP_PING:
                    self._send(sock, IP_PONG)
        except Exception:
            pass

    def _parse_device_info(self, d):
        try:
            off = 2 + 4 + 2
            _, off = _ptp_str(d, off)
            off += 2
            self.ops, off = _ptp_arr(d, off, "H", 2)
            for _ in range(4):  # Ereignisse, Eigenschaften, Aufnahme- und Bildformate
                _, off = _ptp_arr(d, off, "H", 2)
            maker, off = _ptp_str(d, off)
            model, off = _ptp_str(d, off)
            self.model = f"{maker} {model}".strip()
        except (struct.error, IndexError):
            self._log("DeviceInfo nicht lesbar")

    # -- Transaktionen --------------------------------------------------------
    def _txn(self, op, params=(), sink=None):
        tid, self.tid = self.tid, (self.tid + 1) & 0xFFFFFFFF
        self._log(f"-> 0x{op:04x} {tuple(hex(p) for p in params)}")
        self._send(self.cmd, IP_CMD_REQ,
                   struct.pack("<IHI", 1, op, tid) + b"".join(struct.pack("<I", p) for p in params))
        data = bytearray() if sink is None else None
        while True:
            ptype, pl = self._recv(self.cmd)
            if ptype in (IP_DATA, IP_END_DATA):
                if sink is None:
                    data += pl[4:]
                else:
                    sink(pl[4:])
            elif ptype == IP_CMD_RESP:
                code = struct.unpack_from("<H", pl, 0)[0]
                rparams = list(struct.unpack_from("<%dI" % ((len(pl) - 6) // 4), pl, 6))
                self._log(f"<- 0x{code:04x}" + (f" ({len(data)} Bytes)" if data else ""))
                return code, rparams, (bytes(data) if data is not None else None)
            elif ptype == IP_PING:
                self._send(self.cmd, IP_PONG)
            elif ptype in (IP_INIT_FAIL, IP_CANCEL):
                raise CameraError("Die Kamera hat die Übertragung abgebrochen.")
            # IP_START_DATA, IP_EVENT: nichts zu tun

    def _call(self, op, params=(), sink=None):
        """Eine Transaktion; nach jedem Abbruch ist die Verbindung unbrauchbar und wird verworfen."""
        if self.cmd is None:
            self._connect()
        try:
            return self._txn(op, params, sink)
        except OSError as e:
            self._drop()
            raise self._net_error(e)
        except BaseException:
            self._drop()
            raise

    def _retry(self, fn):
        try:
            return fn()
        except ConnectionLost:
            self._log("Verbindung war weg, baue neu auf")
            self._connect()
            return fn()

    @staticmethod
    def _response_error(code, what) -> CameraError:
        return CameraError(f"Kamera meldet Fehler bei '{what}': 0x{code:04x} {RC_TEXT.get(code, '')}".rstrip())

    # -- Backend-Schnittstelle -------------------------------------------------
    def _storage_ids(self):
        for attempt in (1, 2):
            code, _, data = self._call(OC_GET_STORAGE_IDS)
            ids = _ptp_arr(data, 0, "I", 4)[0] if code == RC_OK and data else []
            if ids:
                return ids
            if attempt == 1 and OC_EOS_SET_REMOTE_MODE in self.ops and not self.remote_mode:
                # Canon EOS: Zugriff teils erst nach Einschalten des Fernsteuermodus
                self._log("kein Speicher gemeldet, aktiviere EOS-Fernsteuermodus")
                self._call(OC_EOS_SET_REMOTE_MODE, (1,))
                self._call(OC_EOS_SET_EVENT_MODE, (1,))
                self.remote_mode = True
            else:
                break
        raise CameraError("Die Kamera meldet keinen Speicher. Ist eine Karte eingelegt?")

    def list_files(self) -> list[CamFile]:
        return self._retry(self._list)

    def _list(self):
        out, seen = [], set()

        def walk(storage, parent, path):
            code, _, data = self._call(OC_GET_OBJECT_HANDLES, (storage, 0, parent))
            if code != RC_OK:
                raise self._response_error(code, "Dateiliste lesen")
            for h in _ptp_arr(data, 0, "I", 4)[0] if data else []:
                if h in seen:
                    continue
                seen.add(h)
                code, _, info = self._call(OC_GET_OBJECT_INFO, (h,))
                if code != RC_OK or not info:
                    continue
                fmt, size = struct.unpack_from("<HxxI", info, 4)
                name, off = _ptp_str(info, 52)
                captured, off = _ptp_str(info, off)
                modified, _ = _ptp_str(info, off)
                if fmt == FORMAT_ASSOCIATION:
                    walk(storage, h, f"{path}/{name}")
                elif name:
                    mtime = _ptp_date(captured) or _ptp_date(modified)
                    out.append(CamFile(path, name, size, mtime, classify(name), h))

        for st in self._storage_ids():
            walk(st, 0xFFFFFFFF, f"/store_{st:08x}")
        return out

    def thumbnail(self, f: CamFile):
        if not f.handle:
            return None
        try:
            code, _, data = self._retry(lambda: self._call(OC_GET_THUMB, (f.handle,)))
        except CameraError:
            return None
        return (data, "image/jpeg") if code == RC_OK and data else None

    def fetch(self, f: CamFile, path: str, progress) -> None:
        got = 0

        def attempt():
            nonlocal got
            got = 0
            with open(path, "wb") as out:
                def sink(chunk):
                    nonlocal got
                    out.write(chunk)
                    got += len(chunk)
                    progress(got)

                code, _, _ = self._call(OC_GET_OBJECT, (f.handle,), sink)
            if code != RC_OK:
                raise self._response_error(code, f"{f.name} laden")

        try:
            attempt()
        except ConnectionLost:
            if got:
                raise
            self._connect()
            attempt()

    def close(self):
        if self.cmd is not None:
            try:
                self.cmd.settimeout(3)
                if self.remote_mode:
                    self._txn(OC_EOS_SET_REMOTE_MODE, (0,))
                self._txn(OC_CLOSE_SESSION)
            except Exception:
                pass
        self._drop()


def local_prefixes() -> list[str]:
    """Die /24-Netze, in denen der PC hängt (plus der typische Bereich des Kamera-WLANs)."""
    ips = set()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("10.255.255.255", 1))  # sendet nichts, ermittelt nur die lokale Adresse
        ips.add(s.getsockname()[0])
        s.close()
    except OSError:
        pass
    try:
        ips.update(i[4][0] for i in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET))
    except OSError:
        pass
    prefixes = sorted({ip.rsplit(".", 1)[0] for ip in ips if not ip.startswith(("127.", "169.254."))})
    if "192.168.1" not in prefixes:
        prefixes.append("192.168.1")
    return prefixes


def scan_hosts(hosts, port=PTPIP_PORT, timeout=0.6) -> list[str]:
    """Welche der Adressen nehmen auf dem PTP/IP-Port Verbindungen an?"""
    def probe(h):
        try:
            socket.create_connection((h, port), timeout=timeout).close()
            return h
        except OSError:
            return None

    with ThreadPoolExecutor(64) as ex:
        return [h for h in ex.map(probe, list(hosts)) if h]


def find_cameras() -> list[str]:
    return scan_hosts(f"{p}.{i}" for p in local_prefixes() for i in range(1, 255))


class FakeBackend:
    """Demo-Kamera ohne Hardware (--demo, Tests)."""

    def __init__(self, delay: float = 0.02):
        self.delay = delay
        base = int(time.time()) - 3 * 86400
        spec = [
            ("IMG_0001.JPG", 4_200_000), ("IMG_0001.CR2", 25_500_000), ("IMG_0002.JPG", 3_900_000),
            ("MVI_0003.MOV", 180_000_000), ("IMG_0004.JPG", 4_400_000), ("IMG_0005.JPG", 4_100_000),
            ("IMG_0005.CR2", 25_100_000), ("MVI_0006.MOV", 64_000_000), ("IMG_0007.JPG", 4_300_000),
            ("IMG_0008.JPG", 4_000_000), ("MVI_0009.MOV", 320_000_000), ("IMG_0010.JPG", 3_800_000),
        ]
        self.files = [
            CamFile("/store_00020001/DCIM/100CANON", n, s, base + i * 5400, classify(n))
            for i, (n, s) in enumerate(spec)
        ]

    def list_files(self):
        return list(self.files)

    def thumbnail(self, f):
        hue = sum(map(ord, f.name)) * 37 % 360
        svg = (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="160" height="107">'
            f'<rect width="160" height="107" fill="hsl({hue},45%,38%)"/>'
            f'<circle cx="110" cy="35" r="14" fill="hsl({hue},60%,75%)"/>'
            f'<path d="M0 107 L50 55 L90 90 L120 65 L160 107Z" fill="hsl({hue},40%,25%)"/></svg>'
        )
        return svg.encode(), "image/svg+xml"

    def fetch(self, f, path, progress):
        chunk, done = 1024 * 1024, 0
        with open(path, "wb") as out:
            while done < f.size:
                n = min(chunk, f.size - done) if f.size < 8_000_000 else min(8 * chunk, f.size - done)
                out.write(b"\0" * n)
                done += n
                progress(done)
                time.sleep(self.delay)

    def close(self):
        pass


# --------------------------------------------------------------------------- #
# Zustand der Anwendung (Dateiliste, Thumbnails, Download-Auftrag)
# --------------------------------------------------------------------------- #
class App:
    def __init__(self, backend, dest: str, organize: str = "none"):
        self.backend, self.dest, self.organize = backend, dest, organize
        self.cam_lock = threading.Lock()  # die Kamera verträgt nur einen Zugriff gleichzeitig
        self.files: list[CamFile] = []
        self.by_id: dict[str, CamFile] = {}
        self.thumbs: dict[str, tuple | None] = {}
        self.job_lock = threading.Lock()
        self.job = self._new_job()
        self.cancel = threading.Event()

    @staticmethod
    def _new_job(running=False):
        return {"running": running, "total": 0, "done": 0, "bytes_total": 0, "bytes_done": 0,
                "current": "", "errors": [], "saved": 0, "skipped": 0, "cancelled": False}

    def refresh(self):
        with self.cam_lock:
            files = self.backend.list_files()
        files.sort(key=lambda f: (f.mtime, f.folder, f.name))
        self.files, self.by_id = files, {f.id: f for f in files}
        self.thumbs.clear()

    def thumb(self, fid: str):
        f = self.by_id.get(fid)
        if f is None:
            return None
        if fid not in self.thumbs:
            with self.cam_lock:
                self.thumbs[fid] = self.backend.thumbnail(f)
        return self.thumbs[fid]

    def file_json(self):
        return [
            {"id": f.id, "name": f.name, "size": f.size, "mtime": f.mtime, "kind": f.kind,
             "date": fmt_time(f.mtime), "done": is_downloaded(f, self.dest, self.organize)}
            for f in self.files
        ]

    def start_download(self, ids) -> bool:
        files = [self.by_id[i] for i in ids if i in self.by_id]
        with self.job_lock:
            if self.job["running"] or not files:
                return False
            self.cancel.clear()
            self.job = self._new_job(True)
            self.job.update(total=len(files), bytes_total=sum(f.size for f in files))
        threading.Thread(target=self._run, args=(files,), daemon=True).start()
        return True

    def _run(self, files):
        job = self.job
        for f in files:
            if self.cancel.is_set():
                break
            base = job["bytes_done"]
            job["current"] = f.name

            def progress(n, base=base):
                if self.cancel.is_set():
                    raise Cancelled()
                job["bytes_done"] = base + n

            try:
                with self.cam_lock:
                    _, status = download_one(self.backend, f, self.dest, self.organize, progress)
                job["saved" if status == "downloaded" else "skipped"] += 1
            except Cancelled:
                break
            except Exception as e:  # eine kaputte Datei soll den Rest nicht stoppen
                job["errors"].append(f"{f.name}: {e}")
            job["bytes_done"] = base + f.size
            job["done"] += 1
        job["cancelled"] = self.cancel.is_set()
        job["current"] = ""
        job["running"] = False


# --------------------------------------------------------------------------- #
# Lokaler Webserver
# --------------------------------------------------------------------------- #
def make_handler(app: App, token: str):
    class Handler(http.server.BaseHTTPRequestHandler):
        server_version = "EOSDownloader"

        def log_message(self, *a):
            pass

        def _send(self, code, body: bytes, ctype="application/json", extra=None):
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            for k, v in (extra or {}).items():
                self.send_header(k, v)
            self.end_headers()
            self.wfile.write(body)

        def _json(self, obj, code=200):
            self._send(code, json.dumps(obj).encode())

        def _authorized(self, query) -> bool:
            # Host-Prüfung gegen DNS-Rebinding, Token gegen fremde Webseiten
            port = self.server.server_address[1]
            if self.headers.get("Host", "") not in (f"127.0.0.1:{port}", f"localhost:{port}"):
                return False
            given = self.headers.get("X-Token") or query.get("t", [""])[0]
            return hmac.compare_digest(given, token)

        def _dispatch(self, method):
            url = urllib.parse.urlparse(self.path)
            query = urllib.parse.parse_qs(url.query)
            if not self._authorized(query):
                return self._send(403, b"Forbidden", "text/plain")
            try:
                if method == "GET" and url.path == "/":
                    return self._send(200, PAGE.encode(), "text/html; charset=utf-8",
                                      {"Content-Security-Policy": "default-src 'self' 'unsafe-inline'; img-src 'self' data:"})
                if method == "GET" and url.path == "/api/files":
                    return self._json({"files": app.file_json(), "dest": str(Path(app.dest).resolve()),
                                       "organize": app.organize})
                if method == "GET" and url.path == "/api/progress":
                    return self._json(dict(app.job))
                if method == "GET" and url.path == "/thumb":
                    t = app.thumb(query.get("id", [""])[0])
                    if t is None:
                        return self._send(404, b"", "text/plain")
                    return self._send(200, t[0], t[1], {"Cache-Control": "private, max-age=3600"})
                if method == "POST" and url.path == "/api/refresh":
                    app.refresh()
                    return self._json({"ok": True})
                if method == "POST" and url.path == "/api/download":
                    n = int(self.headers.get("Content-Length") or 0)
                    ids = json.loads(self.rfile.read(min(n, 10_000_000)) or b"{}").get("ids", [])
                    ok = app.start_download(ids)
                    return self._json({"ok": ok}, 200 if ok else 409)
                if method == "POST" and url.path == "/api/cancel":
                    app.cancel.set()
                    return self._json({"ok": True})
                self._send(404, b"Not found", "text/plain")
            except CameraError as e:
                self._json({"error": str(e)}, 500)
            except Exception as e:
                self._json({"error": f"Interner Fehler: {e}"}, 500)

        def do_GET(self):
            self._dispatch("GET")

        def do_POST(self):
            self._dispatch("POST")

    return Handler


def serve(app: App, port: int = 0, open_browser: bool = True):
    token = secrets.token_urlsafe(16)
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", port), make_handler(app, token))
    url = f"http://127.0.0.1:{httpd.server_address[1]}/?t={token}"
    print(f"Oberfläche läuft: {url}\nZielordner: {Path(app.dest).resolve()}\nBeenden mit Strg+C")
    if open_browser:
        threading.Timer(0.3, lambda: webbrowser.open(url)).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nBeendet.")
    finally:
        httpd.server_close()


PAGE = r"""<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>EOS 2000D Downloader</title>
<style>
:root{--bg:#f6f6f4;--card:#fff;--ink:#1c1c1a;--mute:#6b6b66;--line:#dcdcd6;--acc:#b3261e;--ok:#2e7d32}
@media(prefers-color-scheme:dark){:root{--bg:#161615;--card:#212120;--ink:#ecebe6;--mute:#9a9992;--line:#3a3a37;--acc:#ef6a60;--ok:#6fbf73}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.4 system-ui,sans-serif}
header{position:sticky;top:0;z-index:5;background:var(--bg);border-bottom:1px solid var(--line);padding:12px 20px}
h1{font-size:18px;margin:0 0 2px}.sub{color:var(--mute);font-size:13px;word-break:break-all}
.bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}
button{font:inherit;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:6px 12px;border-radius:8px;cursor:pointer}
button:hover{border-color:var(--mute)}button.primary{background:var(--acc);border-color:var(--acc);color:#fff}
button:disabled{opacity:.45;cursor:default}button.on{border-color:var(--acc);color:var(--acc);font-weight:600}
.sp{flex:1}
main{padding:16px 20px 120px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px}
.card{position:relative;background:var(--card);border:2px solid var(--line);border-radius:10px;overflow:hidden;cursor:pointer;user-select:none}
.card.sel{border-color:var(--acc)}.card.sel::after{content:"✓";position:absolute;top:6px;right:6px;background:var(--acc);color:#fff;width:22px;height:22px;border-radius:50%;text-align:center;line-height:22px;font-size:14px}
.th{position:relative;aspect-ratio:3/2;background:#0001;display:flex;align-items:center;justify-content:center;font-size:34px}
.th img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .2s}
.meta{padding:6px 8px;font-size:12px;color:var(--mute)}.meta b{display:block;color:var(--ink);font-size:13px;word-break:break-all}
.tag{display:inline-block;font-size:11px;padding:0 6px;border-radius:6px;border:1px solid var(--line);margin-right:4px}
.tag.ok{color:var(--ok);border-color:var(--ok)}
#msg{padding:30px;text-align:center;color:var(--mute);white-space:pre-line}#msg.err{color:var(--acc)}
#prog{position:fixed;left:0;right:0;bottom:0;background:var(--card);border-top:1px solid var(--line);padding:10px 20px;display:none}
#prog .track{height:8px;background:var(--line);border-radius:4px;overflow:hidden;margin:6px 0}
#prog .fill{height:100%;background:var(--acc);width:0;transition:width .3s}
#errs{color:var(--acc);font-size:13px;white-space:pre-line;max-height:90px;overflow:auto}
</style></head><body>
<header>
 <h1>EOS 2000D Downloader</h1>
 <div class="sub" id="info">Verbinde mit Kamera …</div>
 <div class="bar">
  <span id="filters"></span><span class="sp"></span>
  <button id="all">Alle sichtbaren wählen</button>
  <button id="none">Auswahl aufheben</button>
  <button id="refresh">↻ Aktualisieren</button>
  <button id="dl" class="primary" disabled>Herunterladen</button>
 </div>
</header>
<main><div id="msg">Lade Dateiliste …</div><div class="grid" id="grid"></div></main>
<div id="prog"><div id="ptext"></div><div class="track"><div class="fill" id="fill"></div></div>
 <div id="errs"></div><button id="cancel">Abbrechen</button></div>
<script>
const T=new URLSearchParams(location.search).get('t');
const H={'X-Token':T};
const $=id=>document.getElementById(id);
const ICON={photo:'🖼️',raw:'📷',video:'🎬',other:'📄'},LABEL={photo:'Foto',raw:'RAW',video:'Video',other:'Sonstige'};
const FILTERS=[['all','Alle'],['photo','Fotos'],['raw','RAW'],['video','Videos'],['new','Nur neue']];
let files=[],sel=new Set(),filter='all',polling=null;
const hs=n=>{for(const u of['B','KB','MB','GB']){if(n<1024||u==='GB')return(u==='B'?n.toFixed(0):n.toFixed(1))+' '+u;n/=1024}};
const visible=()=>files.filter(f=>filter==='all'||(filter==='new'?!f.done:f.kind===filter));
async function api(path,opt={}){const r=await fetch(path,{headers:H,...opt});const j=await r.json();
 if(!r.ok&&j.error)throw new Error(j.error);return j}
function showMsg(t,err){const m=$('msg');m.textContent=t;m.className=err?'err':'';m.style.display=t?'block':'none'}
function renderFilters(){const box=$('filters');box.textContent='';
 for(const[k,l]of FILTERS){const b=document.createElement('button');b.textContent=l;if(k===filter)b.className='on';
  b.onclick=()=>{filter=k;render()};box.append(b,' ')}}
function render(){renderFilters();const g=$('grid');g.textContent='';const v=visible();
 showMsg(files.length?(v.length?'':'Keine Dateien in diesem Filter.'):'Keine Dateien auf der Kamera gefunden.');
 for(const f of v){const c=document.createElement('div');c.className='card'+(sel.has(f.id)?' sel':'');
  const th=document.createElement('div');th.className='th';const ic=document.createElement('span');ic.textContent=ICON[f.kind];th.append(ic);
  const img=document.createElement('img');img.loading='lazy';img.alt='';th.append(img);  /* muss im DOM sein, sonst lädt lazy nie */
  img.onload=()=>{img.style.opacity=1;ic.remove()};img.onerror=()=>img.remove();
  img.src='/thumb?t='+encodeURIComponent(T)+'&id='+encodeURIComponent(f.id);
  const m=document.createElement('div');m.className='meta';const b=document.createElement('b');b.textContent=f.name;
  const t1=document.createElement('span');t1.className='tag';t1.textContent=LABEL[f.kind];m.append(b,t1);
  if(f.done){const t2=document.createElement('span');t2.className='tag ok';t2.textContent='✓ geladen';m.append(t2)}
  m.append(document.createElement('br'),f.date+' · '+hs(f.size));
  c.append(th,m);c.onclick=()=>{sel.has(f.id)?sel.delete(f.id):sel.add(f.id);c.classList.toggle('sel');upd()};g.append(c)}
 upd()}
function upd(){const s=files.filter(f=>sel.has(f.id));$('dl').disabled=!s.length;
 $('dl').textContent=s.length?`${s.length} Datei${s.length>1?'en':''} herunterladen (${hs(s.reduce((a,f)=>a+f.size,0))})`:'Herunterladen'}
async function load(){showMsg('Lade Dateiliste …');try{const j=await api('/api/files');files=j.files;
 const tot=files.reduce((a,f)=>a+f.size,0);
 $('info').textContent=`${files.length} Dateien, ${hs(tot)} · Zielordner: ${j.dest}`+(j.organize==='date'?' (nach Datum sortiert)':'');
 sel=new Set([...sel].filter(i=>files.some(f=>f.id===i)));render()}catch(e){showMsg(e.message,true);$('info').textContent='Keine Verbindung'}}
async function poll(){const j=await api('/api/progress');const p=$('prog');p.style.display='block';
 const pct=j.bytes_total?100*j.bytes_done/j.bytes_total:0;$('fill').style.width=pct+'%';
 $('ptext').textContent=j.running?`Lade ${j.current} … (${j.done}/${j.total}, ${hs(j.bytes_done)} von ${hs(j.bytes_total)})`
  :`${j.cancelled?'Abgebrochen':'Fertig'}: ${j.saved} geladen, ${j.skipped} übersprungen, ${j.errors.length} Fehler`;
 $('errs').textContent=j.errors.join('\n');$('cancel').style.display=j.running?'':'none';
 if(!j.running){clearInterval(polling);polling=null;sel.clear();load()}}
function track(){if(!polling){polling=setInterval(()=>poll().catch(()=>{}),500);poll()}}
$('dl').onclick=async()=>{try{await api('/api/download',{method:'POST',body:JSON.stringify({ids:[...sel]})});track()}
 catch(e){alert(e.message||'Ein Download läuft bereits.')}};
$('cancel').onclick=()=>api('/api/cancel',{method:'POST'});
$('all').onclick=()=>{visible().forEach(f=>sel.add(f.id));render()};
$('none').onclick=()=>{sel.clear();render()};
$('refresh').onclick=async()=>{showMsg('Lese Kamera …');try{await api('/api/refresh',{method:'POST'});await load()}catch(e){showMsg(e.message,true)}};
load();
</script></body></html>
"""


# --------------------------------------------------------------------------- #
# Kommandozeile
# --------------------------------------------------------------------------- #
def select_files(files, kinds):
    return [f for f in files if not kinds or f.kind in kinds]


def cmd_list(app: App, kinds):
    files = select_files(app.files, kinds)
    for f in files:
        mark = "✓" if is_downloaded(f, app.dest, app.organize) else " "
        print(f"{mark} {KIND_LABEL[f.kind]:8} {fmt_time(f.mtime)}  {human(f.size):>10}  {f.id}")
    print(f"\n{len(files)} Dateien, {human(sum(f.size for f in files))}  (✓ = schon im Zielordner)")


def cmd_download(app: App, kinds, dry_run: bool, everything: bool):
    files = select_files(app.files, kinds)
    todo = files if everything else [f for f in files if not is_downloaded(f, app.dest, app.organize)]
    print(f"{len(todo)} von {len(files)} Dateien zu laden ({human(sum(f.size for f in todo))}) → {Path(app.dest).resolve()}")
    if dry_run:
        for f in todo:
            print("  ", f.id)
        return 0
    errors = 0
    for i, f in enumerate(todo, 1):
        def progress(n, f=f, i=i):
            pct = 100 * n / f.size if f.size else 100
            print(f"\r[{i}/{len(todo)}] {f.name}  {pct:5.1f}%  {human(n)}/{human(f.size)}   ", end="", flush=True)
        try:
            _, status = download_one(app.backend, f, app.dest, app.organize, progress)
            print(f"\r[{i}/{len(todo)}] {f.name}  {'ok' if status == 'downloaded' else 'übersprungen'}{' ' * 40}")
        except KeyboardInterrupt:
            print("\nAbgebrochen.")
            return 130
        except Exception as e:
            errors += 1
            print(f"\r[{i}/{len(todo)}] {f.name}  FEHLER: {e}")
    print("Fertig." if not errors else f"Fertig, aber {errors} Fehler.")
    return 1 if errors else 0


def make_backend(args):
    if args.demo:
        return FakeBackend()
    if args.wifi:
        host = args.wifi
        if host.lower() == "auto":
            print("Suche Kamera im WLAN …")
            found = find_cameras()
            if not found:
                raise CameraError("Keine Kamera im Netzwerk gefunden.\n" + WIFI_HELP +
                                  "\nOder die IP-Adresse direkt angeben: --wifi 192.168.x.x")
            if len(found) > 1:
                raise CameraError("Mehrere Geräte gefunden: " + ", ".join(found) + ". Bitte eines mit --wifi <IP> wählen.")
            host = found[0]
            print(f"Kamera gefunden: {host}")
        print("Verbinde per WLAN … (falls die Kamera fragt: mit OK bestätigen)")
        return PTPIPBackend(host, verbose=args.verbose)
    kind = args.backend
    if kind == "auto":
        kind = "windows" if sys.platform == "win32" else "gphoto"
    return WindowsShellBackend(args.device) if kind == "windows" else GPhotoBackend()


def main(argv=None) -> int:
    for stream in (sys.stdout, sys.stderr):  # Windows-Konsolen (cp1252) vertragen sonst kein "✓"
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass
    p = argparse.ArgumentParser(description="Fotos und Videos per USB von der Canon EOS 2000D holen.")
    p.add_argument("--dest", default=str(Path.home() / "Pictures" / "EOS2000D"), help="Zielordner")
    p.add_argument("--organize", choices=["none", "date"], default="none",
                   help="'date': Unterordner pro Aufnahmetag (YYYY-MM-DD)")
    p.add_argument("--demo", action="store_true", help="Demo-Kamera ohne Hardware")
    p.add_argument("--backend", choices=["auto", "windows", "gphoto"], default="auto",
                   help="Kamerazugriff: 'windows' (Shell/PowerShell, Standard unter Windows) oder 'gphoto' (libgphoto2)")
    p.add_argument("--wifi", metavar="IP|auto", help="Kamera per WLAN statt USB verbinden: IP-Adresse (optional :Port) "
                   "oder 'auto' zum Suchen. Kamera muss im WLAN-Modus 'Fernsteuerung (EOS Utility)' sein.")
    p.add_argument("--verbose", action="store_true", help="WLAN: Protokoll-Details auf stderr (zur Fehlersuche)")
    p.add_argument("--device", default="Canon|EOS",
                   help="Windows: Namensmuster (Regex) des Geräts unter 'Dieser PC'")
    sub = p.add_subparsers(dest="cmd")
    sub.add_parser("scan", help="Kameras im WLAN-Netz suchen (Port 15740)")
    ui = sub.add_parser("ui", help="Weboberfläche starten (Standard)")
    ui.add_argument("--port", type=int, default=0)
    ui.add_argument("--no-browser", action="store_true")
    kinds_kw = dict(nargs="+", choices=["photo", "raw", "video"], help="Nur diese Arten")
    sub.add_parser("list", help="Dateien auflisten").add_argument("--kind", **kinds_kw)
    dl = sub.add_parser("download", help="Dateien herunterladen (Standard: nur neue)")
    dl.add_argument("--kind", **kinds_kw)
    dl.add_argument("--dry-run", action="store_true")
    dl.add_argument("--all", action="store_true", help="auch bereits geladene prüfen/überspringen")
    args = p.parse_args(argv)
    cmd = args.cmd or "ui"
    if cmd == "scan":
        print("Suche …")
        found = find_cameras()
        print("\n".join(found) if found else "Nichts gefunden.\n" + WIFI_HELP)
        return 0 if found else 1

    try:
        backend = make_backend(args)
        app = App(backend, args.dest, args.organize)
        print("Lese Dateiliste von der Kamera …")
        app.refresh()
    except CameraError as e:
        print(f"Fehler: {e}", file=sys.stderr)
        return 1

    try:
        if cmd == "list":
            cmd_list(app, args.kind)
            return 0
        if cmd == "download":
            return cmd_download(app, args.kind, args.dry_run, args.all)
        serve(app, getattr(args, "port", 0), not getattr(args, "no_browser", False))
        return 0
    except CameraError as e:
        print(f"Fehler: {e}", file=sys.stderr)
        return 1
    finally:
        backend.close()


if __name__ == "__main__":
    sys.exit(main())
