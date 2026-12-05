/* P2P market client. Sign-in is a signature from this wallet's key (no password, no fee); the session lasts a week.
   K-ESP for a sell goes into the market's escrow wallet with a memo naming the ad or trade, and is only released to the
   buyer when the seller confirms the naira arrived. */
import { fromBase } from "@/lib/chain";

const API = "https://crypto-backend.worldstreetgold.com/v1";
const SESSION = (address) => `intertrain-wallet.p2p.${address}`;
const PENDING = "intertrain-wallet.p2p.deposits";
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
export const createAd = (wallet, ad) => post(wallet, "/p2p/ads", ad);
export const adAction = (wallet, adId, action) => post(wallet, `/p2p/ads/${adId}/${action}`);
export const openTrade = (wallet, adId, amountKesp) =>
  post(wallet, "/p2p/trades", { adId, amountKesp });
export const getTrade = (wallet, tradeId) => authed(wallet, `/p2p/trades/${tradeId}`);
export const tradeAction = (wallet, tradeId, action, text) =>
  post(wallet, `/p2p/trades/${tradeId}/${action}`, text ? { text } : {});

/* ---------- escrow deposits ---------- */

const readPending = () => {
  try {
    return JSON.parse(localStorage.getItem(PENDING)) || [];
  } catch {
    return [];
  }
};
const writePending = (l) => {
  try {
    localStorage.setItem(PENDING, JSON.stringify(l));
  } catch {}
};

/** Reports a deposit until the market credits it. Kept in storage so a closed tab never loses one. */
async function report(wallet, p) {
  const path = p.kind === "ad" ? `/p2p/ads/${p.id}/deposit` : `/p2p/trades/${p.id}/deposit`;
  for (let i = 0; i < 40; i++) {
    try {
      const r = await post(wallet, path, { txHash: p.hash });
      if (r.status !== "pending") {
        writePending(readPending().filter((x) => x.hash !== p.hash));
        return r;
      }
    } catch (e) {
      if (e.status === 400 && /not found/i.test(e.message)) {
        /* not in a block yet */
      } else {
        if (e.status && e.status < 500)
          writePending(readPending().filter((x) => x.hash !== p.hash));
        throw e;
      }
    }
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error(
    "Your deposit is taking a while to confirm. It is saved and will be credited when you come back."
  );
}

/** Sends exactly `micro` K-ESP to escrow with the memo the market asked for, then waits for it to be credited. */
export async function depositToEscrow(wallet, { kind, id, deposit, fee }) {
  const r = await wallet.transfer(deposit.to, fromBase(BigInt(deposit.micro), 6), {
    memo: deposit.memo,
    fee,
  });
  const p = { kind, id, hash: r.hash, at: Date.now() };
  writePending([...readPending().filter((x) => x.id !== id), p]);
  return report(wallet, p);
}

/** Finishes any deposit a closed tab left behind. */
export async function resumeDeposits(wallet) {
  for (const p of readPending()) {
    if (Date.now() - p.at > 24 * 3600_000) {
      writePending(readPending().filter((x) => x.hash !== p.hash));
      continue;
    }
    await report(wallet, p).catch(() => {});
  }
}

/* ---------- formatting ---------- */
export const naira = (v) =>
  `₦${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
export const kesp = (micro) =>
  Number(fromBase(BigInt(micro || 0), 6)).toLocaleString(undefined, { maximumFractionDigits: 6 });
export const STATUS_TEXT = {
  awaiting_escrow: "Waiting for the seller's escrow",
  awaiting_payment: "Waiting for payment",
  paid: "Paid, waiting for release",
  disputed: "In dispute",
  released: "Completed",
  cancelled: "Cancelled",
  refunded: "Refunded to seller",
};
