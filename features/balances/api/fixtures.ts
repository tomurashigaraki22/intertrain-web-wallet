import type { Balances } from "./schema";

const now = () => new Date().toISOString();

// minor units of each currency per 1 Kash
const rates: Balances["rates"] = {
  USD: 100n,
  NGN: 154_520n,
  KES: 12_945n,
  GHS: 1_528n,
  ZAR: 1_812n,
  GBP: 79n,
  EUR: 92n,
  CAD: 138n,
};

export const balances = (): Balances => ({
  kash: 831_240_000n,
  spendable: 52_500_000n,
  rates,
  updatedAt: now(),
});

export const emptyBalances = (): Balances => ({
  kash: 0n,
  spendable: 0n,
  rates,
  updatedAt: now(),
});
