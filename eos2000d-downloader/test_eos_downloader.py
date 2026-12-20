"""Tests ohne Kamera (FakeBackend). Ausführen: python3 -m unittest -v"""
import http.client
import json
import tempfile
import threading
import time
import unittest
from pathlib import Path

import eos_downloader as eos


class CoreTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dest = self.tmp.name
        self.cam = eos.FakeBackend(delay=0)
        self.files = self.cam.list_files()

    def tearDown(self):
        self.tmp.cleanup()

    def test_classify(self):
        self.assertEqual(eos.classify("IMG_1.JPG"), "photo")
        self.assertEqual(eos.classify("IMG_1.cr2"), "raw")
        self.assertEqual(eos.classify("MVI_1.MOV"), "video")
        self.assertEqual(eos.classify("x.txt"), "other")

    def test_download_sets_mtime_and_skips_second_time(self):
        f = self.files[0]
        path, status = eos.download_one(self.cam, f, self.dest, "none")
        self.assertEqual(status, "downloaded")
        self.assertEqual(path.stat().st_size, f.size)
        self.assertEqual(int(path.stat().st_mtime), f.mtime)
        self.assertTrue(eos.is_downloaded(f, self.dest, "none"))
        _, status = eos.download_one(self.cam, f, self.dest, "none")
        self.assertEqual(status, "skipped")

    def test_organize_by_date(self):
        f = self.files[0]
        path, _ = eos.download_one(self.cam, f, self.dest, "date")
        self.assertEqual(path.parent.name, time.strftime("%Y-%m-%d", time.localtime(f.mtime)))

    def test_same_name_other_size_is_not_overwritten(self):
        f = self.files[0]
        (Path(self.dest) / f.name).write_bytes(b"alt")
        path, status = eos.download_one(self.cam, f, self.dest, "none")
        self.assertEqual(status, "downloaded")
        self.assertNotEqual(path.name, f.name)
        self.assertEqual((Path(self.dest) / f.name).read_bytes(), b"alt")

    def test_failed_download_leaves_no_part_file(self):
        class Broken(eos.FakeBackend):
            def fetch(self, f, path, progress):
                Path(path).write_bytes(b"x")
                raise eos.CameraError("USB getrennt")

        with self.assertRaises(eos.CameraError):
            eos.download_one(Broken(), self.files[0], self.dest, "none")
        self.assertEqual(list(Path(self.dest).iterdir()), [])

    def test_incomplete_download_is_rejected(self):
        class Short(eos.FakeBackend):
            def fetch(self, f, path, progress):
                Path(path).write_bytes(b"x")

        with self.assertRaises(eos.CameraError):
            eos.download_one(Short(), self.files[0], self.dest, "none")
        self.assertEqual(list(Path(self.dest).iterdir()), [])

    def test_hostile_camera_name_cannot_escape_dest(self):
        f = eos.CamFile("/", "../../evil.jpg", 10, 0, "photo")
        self.assertEqual(eos.target_path(f, self.dest, "none").parent, Path(self.dest))
        with self.assertRaises(eos.CameraError):
            eos.safe_name("..")

    def test_cli_download_only_videos(self):
        app = eos.App(self.cam, self.dest, "none")
        app.refresh()
        rc = eos.cmd_download(app, ["video"], dry_run=False, everything=False)
        self.assertEqual(rc, 0)
        names = sorted(p.name for p in Path(self.dest).iterdir())
        self.assertEqual(names, ["MVI_0003.MOV", "MVI_0006.MOV", "MVI_0009.MOV"])


class ServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.app = eos.App(eos.FakeBackend(delay=0), cls.tmp.name, "none")
        cls.app.refresh()
        cls.token = "tok123"
        cls.httpd = eos.http.server.ThreadingHTTPServer(
            ("127.0.0.1", 0), eos.make_handler(cls.app, cls.token))
        cls.port = cls.httpd.server_address[1]
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.tmp.cleanup()

    def req(self, method, path, body=None, headers=None, host=None):
        c = http.client.HTTPConnection("127.0.0.1", self.port)
        h = {"Host": host or f"127.0.0.1:{self.port}"}
        h.update(headers or {})
        c.request(method, path, body=body, headers=h)
        r = c.getresponse()
        return r.status, r.read()

    def test_requires_token(self):
        self.assertEqual(self.req("GET", "/api/files")[0], 403)
        self.assertEqual(self.req("GET", "/api/files", headers={"X-Token": "falsch"})[0], 403)
        self.assertEqual(self.req("GET", "/api/files?t=tok123")[0], 200)

    def test_rejects_foreign_host_header(self):
        st, _ = self.req("GET", "/api/files?t=tok123", host="evil.example:80")
        self.assertEqual(st, 403)

    def test_files_and_thumb(self):
        st, body = self.req("GET", "/api/files", headers={"X-Token": "tok123"})
        data = json.loads(body)
        self.assertEqual(len(data["files"]), 12)
        fid = data["files"][0]["id"]
        st, _ = self.req("GET", "/thumb?t=tok123&id=" + eos.urllib.parse.quote(fid))
        self.assertEqual(st, 200)
        self.assertEqual(self.req("GET", "/thumb?t=tok123&id=/etc/passwd")[0], 404)

    def test_download_job(self):
        h = {"X-Token": "tok123"}
        ids = [f.id for f in self.app.files if f.kind == "photo"][:2]
        st, _ = self.req("POST", "/api/download", json.dumps({"ids": ids + ["/nicht/vorhanden"]}), h)
        self.assertEqual(st, 200)
        for _ in range(100):
            job = json.loads(self.req("GET", "/api/progress", headers=h)[1])
            if not job["running"]:
                break
            time.sleep(0.05)
        self.assertEqual((job["saved"], job["errors"]), (2, []))
        self.assertEqual(len(list(Path(self.tmp.name).iterdir())), 2)


if __name__ == "__main__":
    unittest.main()
