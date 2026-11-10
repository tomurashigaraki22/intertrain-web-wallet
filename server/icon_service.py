#!/usr/bin/env python3
"""Token icon service for Intertrain launches.

POST /upload   raw image bytes (PNG, JPEG or WebP, at most 100 KB)  ->  {"cid", "uri": "ipfs://<cid>"}
GET  /icons/<cid>                                                  ->  the image, only for CIDs uploaded here

The image is pinned on the local IPFS node, and the wallet puts `ipfs://<cid>` in the token's
metadata_uri together with the SHA-256 of the bytes. This service stays deliberately small: it accepts
one kind of thing, checks it is really an image of a sane size, and serves back only what it stored.
Put it behind nginx with request-rate limiting; it binds to localhost.
"""
import json
import os
import re
import sys
import threading
import urllib.request
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

MAX_BYTES = 100 * 1024
IPFS_API = os.environ.get("IPFS_API", "http://127.0.0.1:5001")
INDEX = os.environ.get("ICON_INDEX", "/var/lib/intertrain-icons/index.txt")
CID_RE = re.compile(r"^[A-Za-z0-9]{46,100}$")
_lock = threading.Lock()


def image_kind(data):
    """The real type of the bytes, from their magic numbers (never from what the client claims)."""
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


def ipfs_add(data):
    boundary = uuid.uuid4().hex
    body = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"icon\"\r\n"
            f"Content-Type: application/octet-stream\r\n\r\n").encode() + data + f"\r\n--{boundary}--\r\n".encode()
    req = urllib.request.Request(f"{IPFS_API}/api/v0/add?pin=true&cid-version=1", body,
                                 {"Content-Type": f"multipart/form-data; boundary={boundary}"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode().strip().splitlines()[-1])["Hash"]


def ipfs_cat(cid):
    req = urllib.request.Request(f"{IPFS_API}/api/v0/cat?arg={cid}", b"", {})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def known(cid):
    try:
        with open(INDEX) as f:
            return cid in {line.strip() for line in f}
    except FileNotFoundError:
        return False


def remember(cid):
    os.makedirs(os.path.dirname(INDEX), exist_ok=True)
    with _lock, open(INDEX, "a") as f:
        f.write(cid + "\n")


class Handler(BaseHTTPRequestHandler):
    server_version = "icons/1"

    def _send(self, code, body=b"", ctype="application/json", extra=None):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def _json(self, code, obj):
        self._send(code, json.dumps(obj).encode())

    def do_POST(self):
        if self.path != "/upload":
            return self._json(404, {"error": "not found"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return self._json(400, {"error": "bad length"})
        if length <= 0 or length > MAX_BYTES:
            return self._json(413, {"error": f"images must be 1 byte to {MAX_BYTES // 1024} KB"})
        data = self.rfile.read(length)
        if image_kind(data) is None:
            return self._json(415, {"error": "that is not a PNG, JPEG or WebP image"})
        try:
            cid = ipfs_add(data)
        except Exception:
            return self._json(502, {"error": "storage is unavailable, try again"})
        remember(cid)
        self._json(200, {"cid": cid, "uri": f"ipfs://{cid}"})

    def do_GET(self):
        m = re.fullmatch(r"/icons/([A-Za-z0-9]+)", self.path)
        if not m or not CID_RE.match(m.group(1)) or not known(m.group(1)):
            return self._json(404, {"error": "not found"})
        try:
            data = ipfs_cat(m.group(1))
        except Exception:
            return self._json(502, {"error": "storage is unavailable"})
        kind = image_kind(data)
        if kind is None:
            return self._json(404, {"error": "not found"})
        self._send(200, data, kind, {"Cache-Control": "public, max-age=31536000, immutable"})

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 3410
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
