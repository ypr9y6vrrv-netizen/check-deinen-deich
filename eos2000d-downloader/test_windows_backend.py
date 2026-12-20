"""Tests des Windows-Backends.

Ohne PowerShell: Fehlerbehandlung mit Attrappen.
Mit PowerShell 7 (`pwsh` im PATH oder EOS_TEST_PWSH): die echten Skripte laufen gegen einen
Nachbau von Shell.Application (test_assets/mock_shell.ps1) – alles außer dem echten Windows-COM.
"""
import os
import shutil
import tempfile
import unittest
from pathlib import Path

import eos_downloader as eos

HERE = Path(__file__).parent
PWSH = os.environ.get("EOS_TEST_PWSH") or shutil.which("pwsh")


class FakeProc:
    def __init__(self, rc=0, out=b"", err=b""):
        self.returncode, self._out, self._err = rc, out, err

    def communicate(self):
        return self._out, self._err

    def poll(self):
        return self.returncode


class FakePS(eos.WindowsShellBackend):
    def __init__(self, proc):
        super().__init__()
        self.proc = proc

    def _popen(self, body, params):
        return self.proc


class ErrorTests(unittest.TestCase):
    def test_no_device(self):
        with self.assertRaises(eos.CameraError) as cm:
            FakePS(FakeProc(2, err=b"NODEVICE")).list_files()
        self.assertIn("Keine Kamera gefunden", str(cm.exception))

    def test_single_file_json_object_is_accepted(self):
        out = b'{"folder":"/Card/DCIM","name":"IMG_1.JPG","size":5,"mtime":1}'
        files = FakePS(FakeProc(0, out)).list_files()
        self.assertEqual([(f.name, f.kind, f.folder) for f in files], [("IMG_1.JPG", "photo", "/Card/DCIM")])

    def test_empty_camera(self):
        self.assertEqual(FakePS(FakeProc(0, b"[]")).list_files(), [])

    def test_garbage_output(self):
        with self.assertRaises(eos.CameraError):
            FakePS(FakeProc(0, b"kein json")).list_files()

    def test_missing_powershell(self):
        with self.assertRaises(eos.CameraError):
            eos.WindowsShellBackend(powershell="/gibt/es/nicht").list_files()


@unittest.skipUnless(PWSH, "pwsh nicht installiert")
class EndToEndWithMockShell(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        src = Path(self.tmp.name) / "src"
        src.mkdir()
        (src / "IMG_0001.JPG").write_bytes(os.urandom(1_500_000))
        (src / "MVI_0002.MOV").write_bytes(os.urandom(3_000_000))
        (src / "IMG_0003.CR2").write_bytes(os.urandom(2_000))
        self.src, self.dest = src, str(Path(self.tmp.name) / "dest")
        os.environ["MOCK_SRC"] = str(src)
        os.environ.setdefault("DOTNET_SYSTEM_GLOBALIZATION_INVARIANT", "1")
        self._prelude = eos.PS_PRELUDE
        eos.PS_PRELUDE = (HERE / "test_assets" / "mock_shell.ps1").read_text() + "\n" + self._prelude
        self.backend = eos.WindowsShellBackend(powershell=PWSH)

    def tearDown(self):
        eos.PS_PRELUDE = self._prelude
        self.tmp.cleanup()

    def test_list_download_and_progress(self):
        files = self.backend.list_files()
        self.assertEqual(sorted(f.name for f in files), ["IMG_0001.JPG", "IMG_0003.CR2", "MVI_0002.MOV"])
        self.assertEqual({f.name: f.kind for f in files}["IMG_0003.CR2"], "raw")
        mov = next(f for f in files if f.name == "MVI_0002.MOV")
        seen = []
        path, status = eos.download_one(self.backend, mov, self.dest, "none", seen.append)
        self.assertEqual(status, "downloaded")
        self.assertEqual(path.read_bytes(), (self.src / "MVI_0002.MOV").read_bytes())
        self.assertEqual(seen[-1], mov.size)
        self.assertEqual([p.name for p in Path(self.dest).iterdir()], ["MVI_0002.MOV"])  # kein Staging-Rest

    def test_cancel_leaves_nothing_behind(self):
        mov = next(f for f in self.backend.list_files() if f.name == "MVI_0002.MOV")

        def cancel(n):
            raise eos.Cancelled()

        with self.assertRaises(eos.Cancelled):
            eos.download_one(self.backend, mov, self.dest, "none", cancel)
        self.assertEqual(list(Path(self.dest).iterdir()), [])


if __name__ == "__main__":
    unittest.main()
