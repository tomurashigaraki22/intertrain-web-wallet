/* Selling K-ESP into another chain or token. The wallet burns K-ESP with a one-off payout address as the
   target (the same native withdrawal as selling for Arbitrum USDC), and the money is delivered on the other chain.
   Everything here talks only to the WorldStreet backend. */
const API = "https://crypto-backend.worldstreetgold.com/v1/crosschain";

async function call(path, init) {
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      ...init,
      headers: { "content-type": "application/json" },
      cache: "no-store",
    });
  } catch {
    throw new Error("Couldn't reach the network. Check your connection and try again.");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success)
    throw new Error(body?.error?.message || "That isn't available right now. Try again shortly.");
  return body.data;
}

/** Chains and tokens we can pay out to, the limits, and how much can be paid out right now. Null when switched off. */
export const getCatalog = () => call("/catalog").catch(() => null);

export const getQuote = ({ chainId, symbol, amount, address }) =>
  call(
    `/quote?chainId=${chainId}&symbol=${encodeURIComponent(symbol)}&amount=${encodeURIComponent(amount)}${address ? `&address=${encodeURIComponent(address)}` : ""}`
  ).then((d) => d.quote);

/** The one-off 0x payout address that delivers to `address` on the chosen chain and token. */
export const getDestination = ({ wskAddress, chainId, symbol, address }) =>
  call("/destinations", {
    method: "POST",
    body: JSON.stringify({ wskAddress, chainId, symbol, address }),
  });

export const getSends = (id) => call(`/destinations/${id}/sends`).then((d) => d.sends);

/** A light check while typing. The server checks again properly before it makes a payout address. */
export function looksLikeAddress(family, v) {
  const t = String(v || "").trim();
  if (family === "evm") return /^0x[0-9a-fA-F]{40}$/.test(t);
  if (family === "solana") return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(t);
  if (family === "tron") return /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(t);
  return false;
}
export const FAMILY_HINT = { evm: "0x…", solana: "Solana address", tron: "T…" };
