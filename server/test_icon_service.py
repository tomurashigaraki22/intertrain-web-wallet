import importlib.util, json, os, tempfile, threading, unittest, urllib.error, urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path

spec = importlib.util.spec_from_file_location("icon_service", Path(__file__).with_name("icon_service.py"))
svc = importlib.util.module_from_spec(spec); spec.loader.exec_module(svc)

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
STORE = {}

class Service(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp()
        svc.INDEX = os.path.join(cls.tmp, "index.txt")
        svc.ipfs_add = lambda data: STORE.setdefault(data, "bafy" + "a" * 50 + str(len(STORE))) and None or _add(data)
        def _add(data):
            cid = "bafy" + "a" * 50 + str(len(STORE)); STORE[cid] = data; return cid
        svc.ipfs_add = _add
        svc.ipfs_cat = lambda cid: STORE[cid]
        cls.httpd = ThreadingHTTPServer(("127.0.0.1", 0), svc.Handler)
        cls.port = cls.httpd.server_address[1]
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls): cls.httpd.shutdown()

    def req(self, method, path, body=None):
        r = urllib.request.Request(f"http://127.0.0.1:{self.port}{path}", body, method=method)
        try:
            with urllib.request.urlopen(r, timeout=5) as x: return x.status, x.read(), x.headers
        except urllib.error.HTTPError as e: return e.code, e.read(), e.headers

    def test_image_kind_uses_the_bytes_not_the_claim(self):
        self.assertEqual(svc.image_kind(PNG), "image/png")
        self.assertEqual(svc.image_kind(b"\xff\xd8\xff\xe0abc"), "image/jpeg")
        self.assertEqual(svc.image_kind(b"RIFF\x00\x00\x00\x00WEBPVP8 "), "image/webp")
        for bad in (b"<svg onload=alert(1)>", b"GIF89a....", b"", b"MZ\x90\x00"): self.assertIsNone(svc.image_kind(bad))

    def test_upload_then_fetch_round_trip(self):
        code, body, _ = self.req("POST", "/upload", PNG)
        self.assertEqual(code, 200); info = json.loads(body); self.assertTrue(info["uri"].startswith("ipfs://"))
        code, got, h = self.req("GET", "/icons/" + info["cid"])
        self.assertEqual((code, got, h["Content-Type"]), (200, PNG, "image/png"))
        self.assertIn("immutable", h["Cache-Control"]); self.assertEqual(h["X-Content-Type-Options"], "nosniff")

    def test_refuses_non_images_empty_and_oversize(self):
        self.assertEqual(self.req("POST", "/upload", b"<html>hi</html>")[0], 415)
        self.assertEqual(self.req("POST", "/upload", b"")[0], 413)
        self.assertEqual(self.req("POST", "/upload", PNG + b"x" * svc.MAX_BYTES)[0], 413)
        self.assertEqual(self.req("POST", "/other", PNG)[0], 404)

    def test_only_serves_what_it_stored(self):
        STORE["bafy" + "b" * 50] = PNG   # in IPFS but never uploaded through this service
        self.assertEqual(self.req("GET", "/icons/" + "bafy" + "b" * 50)[0], 404)
        self.assertEqual(self.req("GET", "/icons/../etc/passwd")[0], 404)

if __name__ == "__main__": unittest.main()
