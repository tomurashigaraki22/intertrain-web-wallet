import type { DepositAccount, DepositNetwork } from "./schema";

export const account: Omit<DepositAccount, "accountName"> = {
  accountNumber: "9024417735",
  bankName: "Wema Bank",
};

// kobo per 1 Kash when buying; a little above the cash-out rate
export const BUY_RATE = 155_300n;
export const FEE_RATE_BPS = 100n;
export const MIN_FEE = 10_000n;
export const MAX_FEE = 200_000n;

const EVM = "0x7A3f9C2e41B8d06E5a1fC93D7b28E4A6f0c3B915";

export const ADDRESSES: Record<
  DepositNetwork["id"],
  { address: string; minimum: number; confirmations: number }
> = {
  base: { address: EVM, minimum: 1, confirmations: 10 },
  arbitrum: { address: EVM, minimum: 1, confirmations: 10 },
  polygon: { address: EVM, minimum: 1, confirmations: 64 },
  ethereum: { address: EVM, minimum: 10, confirmations: 12 },
  tron: { address: "TQ7v9pXkL3mWbR2sN8yH4cE6dF1gJ5aU9t", minimum: 5, confirmations: 20 },
};
