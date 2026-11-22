import os
import tempfile
import unittest

os.environ["NAMES_DB"] = os.path.join(tempfile.mkdtemp(), "names.sqlite3")
import name_service as ns  # noqa: E402

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey  # noqa: E402

# Produced by the wallet's own JS (vendor/wallet-core) for secret = bytes 1..32.
VEC = {
    "publicKey": "79b5562e8fe654f94078b112e8a98ba7901f853ae695bed7e0e3910bad049664",
    "address": "wsk1qyqmdr2y0xn9n2vyxe6xev2felpy7wd5xurx4lca",
    "signature": "9c566a906d36cb64fe66863b454bb9a4c415a289dd5c5978900e90f06904886997a4f299f26fad0a6b9f2a058b6023f38e77f85fd475e1e77122251348f38c02",
}
T0 = 1700000000000


def fresh_wallet():
    key = Ed25519PrivateKey.generate()
    from cryptography.hazmat.primitives import serialization
    pub = key.public_key().public_bytes(serialization.Encoding.Raw, serialization.PublicFormat.Raw)
    return key, pub, ns.address_of(pub)


def signed(key, pub, name, ts):
    addr = ns.address_of(pub)
    return {"name": name, "publicKey": pub.hex(), "timestamp": ts, "signature": key.sign(ns.claim_message(name, addr, ts)).hex()}


class NameServiceTests(unittest.TestCase):
    def test_address_matches_the_wallet_js(self):
        self.assertEqual(ns.address_of(bytes.fromhex(VEC["publicKey"])), VEC["address"])

    def test_a_signature_made_by_the_wallet_js_is_accepted(self):
        out = ns.claim({"name": "alice", "publicKey": VEC["publicKey"], "timestamp": T0, "signature": VEC["signature"]}, now_ms=T0)
        self.assertEqual(out, {"name": "alice", "address": VEC["address"]})
        self.assertEqual(ns.lookup_name("alice")["address"], VEC["address"])
        self.assertEqual(ns.lookup_address(VEC["address"])["name"], "alice")

    def test_claim_rename_and_taken(self):
        k1, p1, a1 = fresh_wallet()
        k2, p2, a2 = fresh_wallet()
        self.assertEqual(ns.claim(signed(k1, p1, "bob_one", T0), now_ms=T0)["address"], a1)
        with self.assertRaises(ns.ClaimError) as taken:
            ns.claim(signed(k2, p2, "bob_one", T0), now_ms=T0)
        self.assertEqual(taken.exception.status, 409)
        ns.claim(signed(k1, p1, "bob_two", T0 + 1000), now_ms=T0 + 1000)  # rename frees the old name
        self.assertIsNone(ns.lookup_name("bob_one"))
        self.assertEqual(ns.claim(signed(k2, p2, "bob_one", T0 + 2000), now_ms=T0 + 2000)["address"], a2)

    def test_old_signature_cannot_undo_a_rename(self):
        k, p, _ = fresh_wallet()
        first = signed(k, p, "carol", T0)
        ns.claim(first, now_ms=T0)
        ns.claim(signed(k, p, "carol2", T0 + 1000), now_ms=T0 + 1000)
        with self.assertRaises(ns.ClaimError) as e:
            ns.claim(first, now_ms=T0 + 2000)
        self.assertEqual(e.exception.status, 409)

    def test_bad_signature_wrong_key_and_stale_are_refused(self):
        k, p, _ = fresh_wallet()
        other, _, _ = fresh_wallet()
        good = signed(k, p, "dave", T0)
        for bad, ts in (
            ({**good, "signature": signed(other, p, "dave", T0)["signature"]}, T0),
            ({**good, "name": "dave2"}, T0),
            (good, T0 + ns.FRESH_MS + 1),
        ):
            with self.assertRaises(ns.ClaimError):
                ns.claim(bad, now_ms=ts)

    def test_name_rules(self):
        for ok in ("abc", "devtomiwa9", "a_b_c", "x" * 20):
            self.assertIsNone(ns.name_problem(ok))
        for bad in ("ab", "9lives", "Has Space", "UPPER", "x" * 21, "admin", "wsk1abc", "a-b", ""):
            self.assertIsNotNone(ns.name_problem(bad), bad)

    def test_check_reports_availability(self):
        self.assertTrue(ns.check("freshname")["available"])
        self.assertFalse(ns.check("alice")["available"])
        self.assertFalse(ns.check("admin")["available"])


if __name__ == "__main__":
    unittest.main()
