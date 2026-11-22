#!/usr/bin/env python3
"""Username registry for the Intertrain wallet.

GET  /names/<name>               -> {"name", "address"}            (404 when free)
GET  /names/by-address/<wsk1..>  -> {"name", "address"}            (404 when none)
GET  /names/check/<name>         -> {"name", "available": bool, "reason"?}
POST /names/claim  {"name", "publicKey", "timestamp", "signature"} -> {"name", "address"}

A claim is free and needs no transaction: the wallet signs a short message with its own key, and this
service checks the signature, derives the address from the public key itself (the client never names an
address), and records name -> address. Sending to a username is then just a normal Intertrain transfer to
the address returned here, so it arrives like any other transfer.

The message signed is, as UTF-8:
    intertrain-username/v1\\n<name>\\n<address>\\n<timestamp-ms>

Rules: one name per address (claiming again renames), names are unique, 3-20 characters of a-z 0-9 _,
starting with a letter. A claim must be fresh (5 minutes) and newer than that address's previous claim,
so an old signature cannot be replayed to undo a rename. Bind to localhost; put nginx in front with
request-rate limiting on /names/claim.
"""
import hashlib
import json
import os
import re
import sqlite3
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

DB_PATH = os.environ.get("NAMES_DB", "/var/lib/intertrain-names/names.sqlite3")
MAX_BODY = 2048
FRESH_MS = 5 * 60 * 1000
NAME_RE = re.compile(r"^[a-z][a-z0-9_]{2,19}$")
ADDRESS_RE = re.compile(r"^wsk1[ac-hj-np-z02-9]{20,80}$")
RESERVED = {
    "admin", "administrator", "support", "help", "root", "system", "official", "security", "staff", "team",
    "worldstreet", "worldstreetgold", "intertrain", "kesp", "wsk", "wallet", "bridge", "relayer", "treasury",
    "launch", "pool", "swap", "send", "receive", "bank", "paypal", "binance", "coinbase", "null", "undefined",
}
_lock = threading.Lock()

# --- bech32m (BIP-350), enough to render the wallet's native address from a public key -----------------

_CHARSET = "qpzry9x8gf2tvdw0s3jn54khce6mua7l"


def _polymod(values):
    gen = [0x3B6A57B2, 0x26508E6D, 0x1EA119FA, 0x3D4233DD, 0x2A1462B3]
    chk = 1
    for v in values:
        top = chk >> 25
        chk = (chk & 0x1FFFFFF) << 5 ^ v
        for i in range(5):
            chk ^= gen[i] if (top >> i) & 1 else 0
    return chk


def _hrp_expand(hrp):
    return [ord(c) >> 5 for c in hrp] + [0] + [ord(c) & 31 for c in hrp]


def _convertbits(data, frombits, tobits):
    acc, bits, out, maxv = 0, 0, [], (1 << tobits) - 1
    for b in data:
        acc = (acc << frombits) | b
        bits += frombits
        while bits >= tobits:
            bits -= tobits
            out.append((acc >> bits) & maxv)
    if bits:
        out.append((acc << (tobits - bits)) & maxv)
    return out


def bech32m_encode(hrp, payload):
    data = _convertbits(payload, 8, 5)
    pm = _polymod(_hrp_expand(hrp) + data + [0] * 6) ^ 0x2BC830A3
    checksum = [(pm >> 5 * (5 - i)) & 31 for i in range(6)]
    return hrp + "1" + "".join(_CHARSET[d] for d in data + checksum)


def address_of(public_key):
    """[version 1] || first 20 bytes of sha256("MNA/address/v1" || publicKey), bech32m with the `wsk` prefix."""
    digest = hashlib.sha256(b"MNA/address/v1" + public_key).digest()
    return bech32m_encode("wsk", bytes([1]) + digest[:20])


def claim_message(name, address, timestamp):
    return f"intertrain-username/v1\n{name}\n{address}\n{timestamp}".encode()


# --- storage ---------------------------------------------------------------------------------------------


def db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.execute(
        "CREATE TABLE IF NOT EXISTS names (name TEXT PRIMARY KEY, address TEXT NOT NULL UNIQUE, "
        "public_key TEXT NOT NULL, signature TEXT NOT NULL, claimed_ms INTEGER NOT NULL)"
    )
    return conn


def name_problem(name):
    if not isinstance(name, str) or not NAME_RE.match(name):
        return "Use 3 to 20 letters, numbers or underscores, starting with a letter."
    if name in RESERVED or name.startswith(("wsk1", "mna1")):
        return "That name is reserved."
    return None


class ClaimError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status, self.message = status, message


def claim(body, now_ms=None):
    now_ms = int(time.time() * 1000) if now_ms is None else now_ms
    name = str(body.get("name", "")).strip().lower().lstrip("@")
    problem = name_problem(name)
    if problem:
        raise ClaimError(400, problem)
    try:
        public_key = bytes.fromhex(str(body.get("publicKey", "")))
        signature = bytes.fromhex(str(body.get("signature", "")))
        timestamp = int(body.get("timestamp"))
    except (ValueError, TypeError):
        raise ClaimError(400, "Malformed claim.")
    if len(public_key) != 32 or len(signature) != 64:
        raise ClaimError(400, "Malformed claim.")
    if abs(now_ms - timestamp) > FRESH_MS:
        raise ClaimError(400, "This request is too old. Check your device clock and try again.")
    address = address_of(public_key)
    try:
        Ed25519PublicKey.from_public_bytes(public_key).verify(signature, claim_message(name, address, timestamp))
    except (InvalidSignature, ValueError):
        raise ClaimError(400, "The signature does not match.")
    with _lock, db() as conn:
        mine = conn.execute("SELECT name, claimed_ms FROM names WHERE address = ?", (address,)).fetchone()
        if mine and timestamp <= mine[1]:
            raise ClaimError(409, "A newer request for this wallet was already processed.")
        taken = conn.execute("SELECT address FROM names WHERE name = ?", (name,)).fetchone()
        if taken and taken[0] != address:
            raise ClaimError(409, "That username is taken.")
        conn.execute("DELETE FROM names WHERE address = ?", (address,))
        conn.execute(
            "INSERT INTO names (name, address, public_key, signature, claimed_ms) VALUES (?, ?, ?, ?, ?)",
            (name, address, public_key.hex(), signature.hex(), timestamp),
        )
    return {"name": name, "address": address}


def lookup_name(name):
    with db() as conn:
        row = conn.execute("SELECT name, address FROM names WHERE name = ?", (name,)).fetchone()
    return {"name": row[0], "address": row[1]} if row else None


def lookup_address(address):
    with db() as conn:
        row = conn.execute("SELECT name, address FROM names WHERE address = ?", (address,)).fetchone()
    return {"name": row[0], "address": row[1]} if row else None


def check(name):
    problem = name_problem(name)
    if problem:
        return {"name": name, "available": False, "reason": problem}
    taken = lookup_name(name)
    return {"name": name, "available": not taken, **({"reason": "That username is taken."} if taken else {})}


# --- HTTP ------------------------------------------------------------------------------------------------


class Handler(BaseHTTPRequestHandler):
    server_version = "names/1"

    def log_message(self, *args):  # nginx already logs requests
        pass

    def _send(self, status, payload):
        data = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        m = re.fullmatch(r"/names/by-address/([A-Za-z0-9]+)", path)
        if m:
            if not ADDRESS_RE.match(m.group(1).lower()):
                return self._send(400, {"error": "Not an Intertrain address."})
            found = lookup_address(m.group(1).lower())
            return self._send(200, found) if found else self._send(404, {"error": "No username for that address."})
        m = re.fullmatch(r"/names/check/([A-Za-z0-9_@]{1,40})", path)
        if m:
            return self._send(200, check(m.group(1).lower().lstrip("@")))
        m = re.fullmatch(r"/names/([A-Za-z0-9_@]{1,40})", path)
        if m:
            found = lookup_name(m.group(1).lower().lstrip("@"))
            return self._send(200, found) if found else self._send(404, {"error": "No such username."})
        self._send(404, {"error": "Not found."})

    def do_POST(self):
        if self.path.split("?", 1)[0] != "/names/claim":
            return self._send(404, {"error": "Not found."})
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length <= 0 or length > MAX_BODY:
            return self._send(413, {"error": "Request too large."})
        try:
            body = json.loads(self.rfile.read(length))
            if not isinstance(body, dict):
                raise ValueError
        except ValueError:
            return self._send(400, {"error": "Malformed claim."})
        try:
            self._send(200, claim(body))
        except ClaimError as e:
            self._send(e.status, {"error": e.message})


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 3411
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()


if __name__ == "__main__":
    main()
