/* Buying and selling K-ESP for naira. Talks to the WorldStreet backend (the naira provider is behind it and can be switched there); no sign-in, the order id is the receipt. */
const API = "https://crypto-backend.worldstreetgold.com/v1";

async function call(path, init) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers || {}) },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    const err = new Error(
      body?.error?.message ||
        body?.message ||
        "Buying with naira is not available right now. Try again shortly."
    );
    err.code = body?.error?.code || body?.code;
    throw err;
  }
  return body.data;
}

export const getQuote = (amountNgn) =>
  call(`/kesp/quote?amountNgn=${encodeURIComponent(amountNgn)}`).then((d) => d.quote);
export const createOrder = (amountNgn, address) =>
  call("/kesp/orders", { method: "POST", body: JSON.stringify({ amountNgn, address }) });
export const getOrder = (orderId) => call(`/kesp/orders/${orderId}`);

/* Selling: the backend opens a payout and returns a deposit address on Arbitrum plus the exact amount to send.
   Bank codes belong to the provider, so the wallet sends back which bank list it picked from (`bankList`). */
export const getSellConfig = () => call("/kesp/sell/config").catch(() => ({ enabled: false }));
export const getBanks = () => call("/kesp/sell/banks");
export const verifyAccount = (bankCode, accountNumber, bankList) =>
  call("/kesp/sell/verify-account", {
    method: "POST",
    body: JSON.stringify({ bankCode, accountNumber, bankList }),
  });
export const BANKS_CHANGED = "KESP_SELL_BANKS_CHANGED";
export const getSellQuote = (amount) =>
  call(`/kesp/sell/quote?amount=${encodeURIComponent(amount)}`).then((d) => d.quote);
export const createSellOrder = (body) =>
  call("/kesp/sell/orders", { method: "POST", body: JSON.stringify(body) });
export const getSellOrder = (orderId) => call(`/kesp/sell/orders/${orderId}`);
export const reportBurn = (orderId, operationId) =>
  call(`/kesp/sell/orders/${orderId}/burn`, {
    method: "POST",
    body: JSON.stringify({ operationId }),
  }).catch(() => null);

/* Bank details come back in whatever shape the provider uses; show the plain text fields as label/value rows. */
export function instructionRows(obj, out = [], depth = 0) {
  if (!obj || typeof obj !== "object" || depth > 2) return out;
  for (const [k, v] of Object.entries(obj)) {
    if (/^(id|reference|status|type|metadata|links?)$/i.test(k)) continue;
    if (typeof v === "string" || typeof v === "number")
      out.push([
        k
          .replace(/[_-]+/g, " ")
          .replace(/([a-z])([A-Z])/g, "$1 $2")
          .toLowerCase()
          .replace(/^./, (c) => c.toUpperCase()),
        String(v),
      ]);
    else if (v && typeof v === "object") instructionRows(v, out, depth + 1);
  }
  return out;
}

export const ngn = (v) =>
  Number(v).toLocaleString("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  });
