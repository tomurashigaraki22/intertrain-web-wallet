/* Paying bills (airtime, data, electricity, cable TV) with K-ESP. The backend locks a naira rate and names the exact
   K-ESP to send to its bills treasury, with a memo that ties the transfer to the order; it then pays the biller in
   naira through Flutterwave. No sign-in: the order id is the receipt and the transfer proves who paid. */
const API = "https://crypto-backend.worldstreetgold.com/v1";

async function call(path, init) {
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      ...init,
      headers: { "content-type": "application/json", ...(init?.headers || {}) },
    });
  } catch {
    throw new Error("Couldn't reach the bills service. Check your connection.");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    const err = new Error(
      body?.error?.message ||
        body?.message ||
        "Bill payments are not available right now. Try again shortly."
    );
    err.code = body?.error?.code || body?.code;
    err.status = res.status;
    throw err;
  }
  return body.data;
}

export const getBillsConfig = () => call("/bills/config").catch(() => ({ enabled: false }));
export const getCatalog = () => call("/bills/catalog").then((d) => d.catalog);
export const validateCustomer = (body) =>
  call("/bills/validate", { method: "POST", body: JSON.stringify(body) });
export const createBill = (body) =>
  call("/bills/orders", { method: "POST", body: JSON.stringify(body) });
export const markPaid = (orderId, txHash) =>
  call(`/bills/orders/${orderId}/paid`, { method: "POST", body: JSON.stringify({ txHash }) });
export const getBill = (orderId) => call(`/bills/orders/${orderId}`);

export const CATEGORIES = [
  { id: "airtime", label: "Airtime", hint: "Top up any line", customer: "Phone number" },
  { id: "data", label: "Data", hint: "Bundles for every network", customer: "Phone number" },
  {
    id: "electricity",
    label: "Electricity",
    hint: "Prepaid tokens and postpaid",
    customer: "Meter number",
  },
  {
    id: "cable",
    label: "Cable TV",
    hint: "DStv, GOtv, StarTimes",
    customer: "Smartcard / IUC number",
  },
];
export const categoryOf = (id) => CATEGORIES.find((c) => c.id === id);

/* ---------- money ---------- */
export const ngn = (v, dp = 0) =>
  `₦${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: dp, maximumFractionDigits: 2 })}`;
/** "0.666667" -> 666667n */
export const toMicro = (t) => {
  const s = String(t ?? "").trim();
  if (!/^\d+(\.\d{0,6})?$/.test(s)) return null;
  const [w, f = ""] = s.split(".");
  return BigInt(w) * 1_000_000n + BigInt((f + "000000").slice(0, 6));
};

/** The order must ask for exactly what it says, to a wsk1 address, with its own memo, at a rate that matches the naira. */
export function orderLooksRight(o) {
  if (!o || !/^wsk1[02-9ac-hj-np-z]{20,}$/.test(o.payTo || "")) return false;
  if (o.memo !== `bill:${o.orderId}`) return false;
  const micro = toMicro(o.amountKesp);
  if (micro === null || micro <= 0n || micro.toString() !== String(o.amountMicro)) return false;
  const naira = Number(o.amountNgn) + Number(o.feeNgn || 0);
  const priced = (Number(micro) / 1e6) * Number(o.rateNgnPerKesp);
  return priced >= naira - 0.01 && priced <= naira + (Number(o.rateNgnPerKesp) / 1e6) * 2 + 0.01;
}

/* ---------- phone networks ---------- */
const PREFIXES = {
  MTN: [
    "0803",
    "0806",
    "0703",
    "0706",
    "0810",
    "0813",
    "0814",
    "0816",
    "0903",
    "0906",
    "0913",
    "0916",
    "0704",
    "07025",
    "07026",
  ],
  Airtel: ["0802", "0808", "0708", "0812", "0701", "0902", "0901", "0904", "0907", "0912", "0911"],
  Glo: ["0805", "0807", "0705", "0815", "0811", "0905", "0915"],
  "9mobile": ["0809", "0818", "0817", "0909", "0908"],
};
/** A suggestion only: numbers move between networks, so the person always confirms the network. */
export function guessNetwork(phone) {
  const p = String(phone || "")
    .replace(/\D/g, "")
    .replace(/^234/, "0");
  if (p.length < 4) return null;
  let best = null;
  for (const [net, list] of Object.entries(PREFIXES))
    for (const pre of list)
      if (p.startsWith(pre) && (!best || pre.length > best.len)) best = { net, len: pre.length };
  return best?.net ?? null;
}
export const cleanPhone = (v) =>
  String(v || "")
    .replace(/[^\d+]/g, "")
    .replace(/^\+?234/, "0")
    .slice(0, 11);
export const maskCustomer = (c) =>
  c && c.length > 7 ? `${c.slice(0, 4)}•••${c.slice(-4)}` : c || "";

/* ---------- saved recipients (on this device) ---------- */
const SAVED = "intertrain-wallet.bills.saved.v1";
export function getSaved() {
  try {
    return JSON.parse(localStorage.getItem(SAVED)) || [];
  } catch {
    return [];
  }
}
export function saveRecipient(r) {
  const id = `${r.category}:${r.billerShort}:${r.customer}`;
  const list = [{ ...r, id, at: Date.now() }, ...getSaved().filter((x) => x.id !== id)].slice(
    0,
    30
  );
  try {
    localStorage.setItem(SAVED, JSON.stringify(list));
  } catch {}
  return list;
}
export function forgetRecipient(id) {
  const list = getSaved().filter((x) => x.id !== id);
  try {
    localStorage.setItem(SAVED, JSON.stringify(list));
  } catch {}
  return list;
}

/* ---------- a payment in flight survives closing the app ---------- */
const PENDING = "intertrain-wallet.bills.pending.v1";
export function getPending() {
  try {
    return JSON.parse(localStorage.getItem(PENDING)) || [];
  } catch {
    return [];
  }
}
export function setPending(entry) {
  try {
    localStorage.setItem(
      PENDING,
      JSON.stringify(
        [entry, ...getPending().filter((p) => p.orderId !== entry.orderId)].slice(0, 10)
      )
    );
  } catch {}
}
export function clearPending(orderId) {
  try {
    localStorage.setItem(
      PENDING,
      JSON.stringify(getPending().filter((p) => p.orderId !== orderId))
    );
  } catch {}
}

export const FINAL = ["delivered", "refunded", "expired", "review"];
