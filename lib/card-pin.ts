import { gcm } from "@noble/ciphers/aes";
import { x25519 } from "@noble/curves/ed25519";
import { hkdf } from "@noble/hashes/hkdf";
import { sha256 } from "@noble/hashes/sha2";
import { randomBytes } from "@noble/hashes/utils";

// Freedom's PIN seal (their guide, section 4): only this sealed value leaves the phone, never the PIN
const fromB64url = (s: string) =>
  Uint8Array.from(
    atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)),
    (c) => c.charCodeAt(0)
  );
const toB64url = (b: Uint8Array) =>
  btoa(String.fromCharCode(...b))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

export function sealPin(
  pin: string,
  aad: string,
  serverKey: string,
  fixed?: { ephemeral: Uint8Array; nonce: Uint8Array }
): string {
  const ephemeral = fixed?.ephemeral ?? x25519.utils.randomPrivateKey();
  const nonce = fixed?.nonce ?? randomBytes(12);
  const shared = x25519.getSharedSecret(ephemeral, fromB64url(serverKey));
  const text = new TextEncoder();
  const key = hkdf(sha256, shared, new Uint8Array(0), text.encode("kash-pin-v1"), 16);
  const box = gcm(key, nonce, text.encode(aad)).encrypt(text.encode(pin));
  return toB64url(new Uint8Array([...x25519.getPublicKey(ephemeral), ...nonce, ...box]));
}

// "25.50" WSK is 25500000 base units in the seal
export function baseUnits(amount: string): string {
  const [whole = "0", fraction = ""] = amount.split(".");
  return BigInt(whole + fraction.padEnd(6, "0").slice(0, 6)).toString();
}
