/* Usernames: claim @name for this wallet, and send to someone by @name. The registry is a small WorldStreet
   service (server/name_service.py). A claim is a free signed message, not a transaction, and a payment to a
   username is an ordinary Intertrain transfer to the address the registry returns. */
const API = "/api/names";

export const NAME_RE = /^[a-z][a-z0-9_]{2,19}$/;
export const cleanName = (s) =>
  String(s || "")
    .trim()
    .toLowerCase()
    .replace(/^@/, "");
/* Anything that is not an address is treated as a username. */
export const looksLikeName = (s) => {
  const t = String(s || "").trim();
  return t.length > 0 && !/^(wsk1|mna1|0x)/i.test(t);
};

const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");

async function call(path, init) {
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      ...init,
      headers: { "content-type": "application/json" },
      cache: "no-store",
    });
  } catch {
    throw new Error("Couldn't reach the username service. Check your connection and try again.");
  }
  const body = await res.json().catch(() => null);
  return { status: res.status, body };
}

/** { available, reason? } for a name the person is typing. */
export async function checkName(name) {
  const { status, body } = await call(`/check/${encodeURIComponent(name)}`);
  if (status !== 200 || !body) throw new Error("Couldn't check that name right now.");
  return body;
}

/** The wsk1 address behind @name, or null when nobody has it. */
export async function resolveName(name) {
  const { status, body } = await call(`/${encodeURIComponent(name)}`);
  if (status === 404) return null;
  if (status !== 200 || !body?.address)
    throw new Error("Couldn't look that username up right now.");
  return body.address;
}

/** The username this address has claimed, or null. */
export async function nameOf(address) {
  const { status, body } = await call(`/by-address/${encodeURIComponent(address)}`);
  if (status === 404) return null;
  if (status !== 200) throw new Error("Couldn't read your username.");
  return body?.name ?? null;
}

/** Claims @name for the wallet by signing a short message with its key. Free: no transaction, no fee. */
export async function claimName(wallet, name) {
  const timestamp = Date.now();
  const message = new TextEncoder().encode(
    `intertrain-username/v1\n${name}\n${wallet.address}\n${timestamp}`
  );
  const signature = hex(wallet.keypair.sign(message));
  const { status, body } = await call("/claim", {
    method: "POST",
    body: JSON.stringify({ name, publicKey: hex(wallet.publicKey), timestamp, signature }),
  });
  if (status !== 200 || !body?.name)
    throw new Error(body?.error || "Couldn't claim that username. Try again.");
  return body.name;
}

const KEY = (address) => `intertrain-wallet.username.${address}`;
export const cachedName = (address) => {
  try {
    return localStorage.getItem(KEY(address)) || null;
  } catch {
    return null;
  }
};
export const cacheName = (address, name) => {
  try {
    if (name) localStorage.setItem(KEY(address), name);
    else localStorage.removeItem(KEY(address));
  } catch {}
};
