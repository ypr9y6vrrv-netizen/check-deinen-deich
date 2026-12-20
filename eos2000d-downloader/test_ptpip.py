"""Tests des WLAN-Backends gegen eine simulierte PTP/IP-Kamera (lokaler TCP-Server).

Die Simulation ist eine eigenständige Server-Implementierung nach CIPA DC-005. Sie prüft, dass
Client und Protokoll zusammenpassen – nicht, wie sich eine echte EOS 2000D im Detail verhält.
"""
import os
import socket
import struct
import tempfile
import threading
import time
import unittest
from pathlib import Path

import eos_downloader as eos


def pstr(s):
    return b"\0" if not s else bytes([len(s) + 1]) + (s + "\0").encode("utf-16-le")


def arr(code, vals):
    return struct.pack("<I", len(vals)) + b"".join(struct.pack("<" + code, v) for v in vals)


class FakeCamera:
    """Minimaler PTP/IP-Server mit Karte: DCIM/100CANON mit drei Dateien."""

    def __init__(self, fail_init=0, need_remote_mode=False):
        self.fail_init, self.need_remote_mode = fail_init, need_remote_mode
        self.remote_mode = False
        self.guids, self.sessions = [], 0
        self.cmd_socks = []
        self.files = {
            3: ("IMG_0001.JPG", os.urandom(300_000), "20261218T103000"),
            4: ("MVI_0002.MOV", os.urandom(2_500_000), "20261218T113000"),
            5: ("IMG_0003.CR2", os.urandom(5_000), "20261218T123000"),
        }
        self.srv = socket.socket()
        self.srv.bind(("127.0.0.1", 0))
        self.srv.listen(5)
        self.port = self.srv.getsockname()[1]
        threading.Thread(target=self._accept, daemon=True).start()

    def close(self):
        self.srv.close()
        self.kill_connections()

    def kill_connections(self):
        for s in self.cmd_socks:
            try:
                s.shutdown(socket.SHUT_RDWR)
                s.close()
            except OSError:
                pass
        self.cmd_socks = []

    # -- Paket-Ebene
    @staticmethod
    def send(s, t, pl=b""):
        s.sendall(struct.pack("<II", 8 + len(pl), t) + pl)

    @staticmethod
    def recv(s):
        def exact(n):
            b = b""
            while len(b) < n:
                c = s.recv(n - len(b))
                if not c:
                    raise EOFError
                b += c
            return b
        length, t = struct.unpack("<II", exact(8))
        return t, exact(length - 8)

    def _accept(self):
        while True:
            try:
                s, _ = self.srv.accept()
            except OSError:
                return
            threading.Thread(target=self._handle, args=(s,), daemon=True).start()

    def _handle(self, s):
        try:
            t, pl = self.recv(s)
            if t == eos.IP_INIT_CMD_REQ:
                if self.fail_init:
                    return self.send(s, eos.IP_INIT_FAIL, struct.pack("<I", self.fail_init))
                self.guids.append(pl[:16])
                self.send(s, eos.IP_INIT_CMD_ACK, struct.pack("<I", 1) + b"\xaa" * 16 + "Fake EOS".encode("utf-16-le") + b"\0\0"
                          + struct.pack("<I", 0x10000))
                self.cmd_socks.append(s)
                self._commands(s)
            elif t == eos.IP_INIT_EVT_REQ:
                self.send(s, eos.IP_INIT_EVT_ACK)
                self.send(s, eos.IP_EVENT, struct.pack("<HI", 0x4002, 0))  # Ereignis, das der Client verwerfen muss
                while self.recv(s):
                    pass
        except (EOFError, OSError):
            pass

    # -- PTP-Ebene
    def objects(self, parent):
        if parent == 0xFFFFFFFF:
            return [1]
        if parent == 1:
            return [2]
        if parent == 2:
            return sorted(self.files)
        return []

    def info(self, h):
        if h in (1, 2):
            fmt, size, parent, name, date = eos.FORMAT_ASSOCIATION, 0, (0 if h == 1 else 1), ("DCIM", "100CANON")[h - 1], ""
        else:
            name, data, date = self.files[h]
            fmt, size, parent = 0x3801, len(data), 2
        head = struct.pack("<IHHIHIIIIIIIHII", 0x10001, fmt, 0, size, 0x3808, 7, 160, 120, 0, 0, 0, parent, 0, 0, 0)
        return head + pstr(name) + pstr(date) + pstr(date) + pstr("")

    def device_info(self):
        ops = [0x1001, 0x1002, 0x1003, 0x1004, 0x1007, 0x1008, 0x1009, 0x100A, 0x9114, 0x9115]
        return (struct.pack("<HIH", 100, 11, 100) + pstr("canon.com: 1.0") + struct.pack("<H", 0) + arr("H", ops)
                + arr("H", []) + arr("H", []) + arr("H", []) + arr("H", [0x3801]) + pstr("Canon Inc.") + pstr("Canon EOS 2000D")
                + pstr("1.0") + pstr("123"))

    def _commands(self, s):
        opened = False
        while True:
            t, pl = self.recv(s)
            if t == eos.IP_PONG:
                continue
            assert t == eos.IP_CMD_REQ, t
            _, op, tid = struct.unpack_from("<IHI", pl, 0)
            params = [struct.unpack_from("<I", pl, 10 + 4 * i)[0] for i in range((len(pl) - 10) // 4)]
            data, code = None, eos.RC_OK
            if op == 0x1001:
                data = self.device_info()
            elif op == 0x1002:
                opened = True
                self.sessions += 1
            elif op == 0x1004:
                data = arr("I", [] if self.need_remote_mode and not self.remote_mode else [0x10001])
            elif op == 0x1007:
                data = arr("I", self.objects(params[2]))
            elif op == 0x1008:
                data = self.info(params[0])
            elif op == 0x1009:
                data = self.files[params[0]][1]
            elif op == 0x100A:
                if params[0] == 3:
                    data = b"\xff\xd8THUMB\xff\xd9"
                else:
                    code = 0x2009
            elif op == 0x9114:
                self.remote_mode = bool(params[0])
            elif op in (0x1003, 0x9115):
                pass
            else:
                code = 0x2005
            assert opened or op in (0x1001, 0x1002), "Operation ohne Sitzung"
            if data is not None and code == eos.RC_OK:
                self.send(s, eos.IP_START_DATA, struct.pack("<IQ", tid, len(data)))
                step = 65536
                for off in range(0, len(data), step):
                    last = off + step >= len(data)
                    self.send(s, eos.IP_END_DATA if last else eos.IP_DATA, struct.pack("<I", tid) + data[off:off + step])
                if not data:
                    self.send(s, eos.IP_END_DATA, struct.pack("<I", tid))
            self.send(s, eos.IP_CMD_RESP, struct.pack("<HI", code, tid))


class PTPIPTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.cam = FakeCamera()
        self.backends = []

    def tearDown(self):
        for b in self.backends:
            b.close()
        self.cam.close()
        self.tmp.cleanup()

    def connect(self, cam=None, **kw):
        cam = cam or self.cam
        b = eos.PTPIPBackend(f"127.0.0.1:{cam.port}", state_dir=self.tmp.name, **kw)
        self.backends.append(b)
        return b

    def test_connect_and_list(self):
        b = self.connect()
        self.assertEqual(b.model, "Canon Inc. Canon EOS 2000D")
        files = b.list_files()
        self.assertEqual([f.name for f in files], ["IMG_0001.JPG", "MVI_0002.MOV", "IMG_0003.CR2"])
        self.assertEqual([f.kind for f in files], ["photo", "video", "raw"])
        self.assertEqual(files[0].folder, "/store_00010001/DCIM/100CANON")
        self.assertEqual(files[1].size, 2_500_000)
        self.assertEqual(files[0].mtime, int(time.mktime(time.strptime("20261218T103000", "%Y%m%dT%H%M%S"))))

    def test_download_with_progress(self):
        b = self.connect()
        mov = [f for f in b.list_files() if f.kind == "video"][0]
        seen = []
        dest = Path(self.tmp.name) / "out"
        path, status = eos.download_one(b, mov, str(dest), "none", seen.append)
        self.assertEqual(status, "downloaded")
        self.assertEqual(path.read_bytes(), self.cam.files[4][1])
        self.assertEqual(seen[-1], mov.size)
        self.assertGreater(len(seen), 5)  # kam stückweise an

    def test_thumbnail(self):
        b = self.connect()
        files = b.list_files()
        self.assertEqual(b.thumbnail(files[0]), (b"\xff\xd8THUMB\xff\xd9", "image/jpeg"))
        self.assertIsNone(b.thumbnail(files[1]))  # Kamera meldet 'ungültiges Objekt'
        self.assertEqual(len(b.list_files()), 3)  # Verbindung danach weiter benutzbar

    def test_guid_is_stable_across_connections(self):
        self.connect().close()
        self.connect().close()
        self.assertEqual(len(self.cam.guids), 2)
        self.assertEqual(self.cam.guids[0], self.cam.guids[1])
        self.assertEqual(len(self.cam.guids[0]), 16)

    def test_rejected_pairing(self):
        cam = FakeCamera(fail_init=1)
        self.addCleanup(cam.close)
        with self.assertRaises(eos.CameraError) as cm:
            eos.PTPIPBackend(f"127.0.0.1:{cam.port}", state_dir=self.tmp.name)
        self.assertIn("abgelehnt", str(cm.exception))

    def test_busy_camera(self):
        cam = FakeCamera(fail_init=2)
        self.addCleanup(cam.close)
        with self.assertRaises(eos.CameraError) as cm:
            eos.PTPIPBackend(f"127.0.0.1:{cam.port}", state_dir=self.tmp.name)
        self.assertIn("belegt", str(cm.exception))

    def test_connection_refused(self):
        s = socket.socket()
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
        s.close()
        with self.assertRaises(eos.CameraError) as cm:
            eos.PTPIPBackend(f"127.0.0.1:{port}", state_dir=self.tmp.name)
        self.assertIn("Keine Verbindung", str(cm.exception))

    def test_cancel_midway_then_reconnect(self):
        b = self.connect()
        mov = [f for f in b.list_files() if f.kind == "video"][0]

        def cancel(n):
            raise eos.Cancelled()

        dest = Path(self.tmp.name) / "out"
        with self.assertRaises(eos.Cancelled):
            eos.download_one(b, mov, str(dest), "none", cancel)
        self.assertEqual(list(dest.iterdir()), [])
        self.assertEqual(len(b.list_files()), 3)  # neue Verbindung wurde aufgebaut
        self.assertEqual(self.cam.sessions, 2)

    def test_stale_connection_is_rebuilt(self):
        b = self.connect()
        self.cam.kill_connections()  # z. B. Kamera hat nach Leerlauf getrennt
        time.sleep(0.1)
        self.assertEqual(len(b.list_files()), 3)
        self.assertEqual(self.cam.sessions, 2)

    def test_download_after_stale_connection(self):
        b = self.connect()
        files = b.list_files()
        self.cam.kill_connections()
        time.sleep(0.1)
        path, _ = eos.download_one(b, files[2], str(Path(self.tmp.name) / "o"), "none")
        self.assertEqual(path.read_bytes(), self.cam.files[5][1])

    def test_eos_remote_mode_fallback(self):
        cam = FakeCamera(need_remote_mode=True)
        self.addCleanup(cam.close)
        b = self.connect(cam)
        self.assertEqual(len(b.list_files()), 3)
        self.assertTrue(cam.remote_mode)
        b.close()
        time.sleep(0.2)
        self.assertFalse(cam.remote_mode)  # beim Beenden wieder ausgeschaltet

    def test_scan_finds_open_port_only(self):
        found = eos.scan_hosts(["127.0.0.1", "127.0.0.2"], port=self.cam.port, timeout=0.3)
        self.assertIn("127.0.0.1", found)

    def test_web_api_over_wifi_backend(self):
        b = self.connect()
        app = eos.App(b, os.path.join(self.tmp.name, "dl"), "none")
        app.refresh()
        self.assertEqual(len(app.files), 3)
        self.assertEqual(app.thumb(app.files[0].id)[1], "image/jpeg")
        app.start_download([f.id for f in app.files])
        for _ in range(100):
            if not app.job["running"]:
                break
            time.sleep(0.1)
        self.assertEqual((app.job["saved"], app.job["errors"]), (3, []))


if __name__ == "__main__":
    unittest.main()
