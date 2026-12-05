/* P2P market client: Espees (ESP) for naira. Sign-in is a signature from this wallet's key (no password, no fee);
   the session lasts a week. A seller locks Espees in escrow by paying an Espees payment link; the market sends them on
   to the buyer's Espees wallet only when the seller confirms the naira arrived. */

const API = "https://crypto-backend.worldstreetgold.com/v1";
const SESSION = (address) => `intertrain-wallet.p2p.${address}`;
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");

let session = null; // { address, token, expiresAt }

function readSession(address) {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION(address)));
    return s && new Date(s.expiresAt) > new Date(Date.now() + 60_000) ? s : null;
  } catch {
    return null;
  }
}

async function call(path, init = {}, auth = true) {
  const headers = {
    "content-type": "application/json",
    ...(auth && session ? { authorization: `Bearer ${session.token}` } : {}),
  };
  let res;
  try {
    res = await fetch(`${API}${path}`, { ...init, headers });
  } catch {
    throw new Error("Couldn't reach the P2P market. Check your connection.");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    const err = new Error(
      body?.error?.message || body?.message || "The P2P market is not available right now."
    );
    err.status = res.status;
    err.code = body?.error?.code;
    throw err;
  }
  return body.data;
}

/** Signs in with the wallet's key, reusing a stored session while it is valid. */
export async function signIn(wallet, force = false) {
  if (!force) {
    const s = session?.address === wallet.address ? session : readSession(wallet.address);
    if (s) {
      session = s;
      return s;
    }
  }
  const { message } = await call(
    "/p2p/auth/challenge",
    { method: "POST", body: JSON.stringify({ address: wallet.address }) },
    false
  );
  const signature = hex(wallet.keypair.sign(new TextEncoder().encode(message)));
  const r = await call(
    "/p2p/auth/verify",
    {
      method: "POST",
      body: JSON.stringify({
        address: wallet.address,
        publicKey: hex(wallet.publicKey),
        signature,
        message,
      }),
    },
    false
  );
  session = { address: r.address, token: r.token, expiresAt: r.expiresAt };
  try {
    localStorage.setItem(SESSION(wallet.address), JSON.stringify(session));
  } catch {}
  return session;
}

/** Calls that need a session sign in again once if it expired. */
async function authed(wallet, path, init) {
  await signIn(wallet);
  try {
    return await call(path, init);
  } catch (e) {
    if (e.status !== 401) throw e;
    await signIn(wallet, true);
    return call(path, init);
  }
}
const post = (wallet, path, body) =>
  authed(wallet, path, { method: "POST", body: JSON.stringify(body ?? {}) });

export const getConfig = () => call("/p2p/config", {}, false).catch(() => ({ enabled: false }));
export const getAds = (side) =>
  call(`/p2p/ads?side=${side}`, {}, Boolean(session)).then((d) => d.ads);
export const getMe = (wallet) => authed(wallet, "/p2p/me");
export const getBanks = () =>
  call("/p2p/banks", {}, false)
    .then((d) => d.banks)
    .catch(() => []);
export const saveBank = (wallet, bank) =>
  authed(wallet, "/p2p/me/bank", { method: "PUT", body: JSON.stringify(bank) });
export const saveEspeesWallet = (wallet, address) =>
  authed(wallet, "/p2p/me/espees", { method: "PUT", body: JSON.stringify({ wallet: address }) });
export const createAd = (wallet, ad) => post(wallet, "/p2p/ads", ad);
export const adAction = (wallet, adId, action) => post(wallet, `/p2p/ads/${adId}/${action}`);
export const openTrade = (wallet, adId, amountEsp) =>
  post(wallet, "/p2p/trades", { adId, amountEsp });
export const getTrade = (wallet, tradeId) => authed(wallet, `/p2p/trades/${tradeId}`);
export const tradeAction = (wallet, tradeId, action, text) =>
  post(wallet, `/p2p/trades/${tradeId}/${action}`, text ? { text } : {});

/** Asks the market whether the Espees payment for an ad or trade has landed. { status: 'pending', payUrl } until it has. */
export const checkDeposit = (wallet, kind, id) =>
  post(wallet, kind === "ad" ? `/p2p/ads/${id}/deposit` : `/p2p/trades/${id}/deposit`);
/** A fresh Espees payment link, if the last one expired or was declined. */
export const newPayLink = (wallet, kind, id) =>
  post(wallet, kind === "ad" ? `/p2p/ads/${id}/pay-link` : `/p2p/trades/${id}/pay-link`);

/* ---------- formatting ---------- */
export const naira = (v) =>
  `₦${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
export const esp = (v) =>
  Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const STATUS_TEXT = {
  awaiting_escrow: "Waiting for the seller to lock Espees",
  awaiting_payment: "Waiting for payment",
  paid: "Paid, waiting for release",
  disputed: "In dispute",
  released: "Completed",
  cancelled: "Cancelled",
  refunded: "Refunded to seller",
};
