import {
  Client,
  Wallet,
  fromBase,
  toBase,
  tryNormalize,
  generate,
  fromMnemonic,
  isValidMnemonic,
  seal,
  unseal,
} from "@intertrain-network/sdk";

export {
  Wallet,
  fromBase,
  toBase,
  tryNormalize,
  generate,
  fromMnemonic,
  isValidMnemonic,
  seal,
  unseal,
};

export const client = new Client("mainnet", {
  timeout: 20000,
  fetch: (...a) => globalThis.fetch(...a),
});
export const EXPLORER = "https://explorer.intertrain.online";
export const FEE_FALLBACK = 1n;

const VAULT_KEY = "intertrain-wallet.vault.v1";
const store = {
  get() {
    try {
      return JSON.parse(localStorage.getItem(VAULT_KEY));
    } catch {
      return null;
    }
  },
  set(v) {
    localStorage.setItem(VAULT_KEY, JSON.stringify(v));
  },
  clear() {
    localStorage.removeItem(VAULT_KEY);
  },
};
export const vaultStore = store;

export const short = (a, h = 10, t = 6) =>
  a && a.length > h + t + 1 ? `${a.slice(0, h)}…${a.slice(-t)}` : a || "";

export function fmt(v) {
  const [w, f = ""] = String(v).split(".");
  return Number(w).toLocaleString() + (f ? "." + f : "");
}
