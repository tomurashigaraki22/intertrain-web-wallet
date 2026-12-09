import type { WalletNetwork, WalletPrice } from "../api/schema";

const BASE58 = "[1-9A-HJ-NP-Za-km-z]";
const SHAPES: Record<WalletNetwork["family"], RegExp> = {
  evm: /^0x[0-9a-fA-F]{40}$/,
  tron: new RegExp(`^T${BASE58}{33}$`),
  solana: new RegExp(`^${BASE58}{32,44}$`),
};

// the shape only; the server checks the checksum before anything moves
export function addressFits(family: WalletNetwork["family"], address: string): boolean {
  return SHAPES[family].test(address.trim());
}

const DOLLAR_TOKENS = new Set(["USDC", "USDT"]);

// an estimate for display: the confirmed figure comes from the quote on review
export function estimateReceive(kashBase: bigint, symbol: string, price: WalletPrice): string {
  const kash = Number(kashBase) / 1_000_000;
  const units = Math.max(0, kash - price.networkCost) * price.perKash;
  const digits = DOLLAR_TOKENS.has(symbol) ? 2 : units < 1 ? 6 : 4;
  return `${units.toLocaleString("en-NG", { maximumFractionDigits: digits })} ${symbol}`;
}

export const shortAddress = (address: string) =>
  address.length > 14 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;

// the backend's wallet send fee (0.25%, at least 0.30 and at most 100 Kash), so the amount
// step can leave room for it; review shows the backend's own figure
export function walletSendFee(kashBase: bigint): bigint {
  const fee = (kashBase * 25n) / 10_000n;
  return fee < 300_000n ? 300_000n : fee > 100_000_000n ? 100_000_000n : fee;
}

// network, token, address, amount, then the shared review
export const WALLET_STEPS = 5;
