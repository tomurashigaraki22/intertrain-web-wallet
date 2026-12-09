import type { CurrencyCode } from "@/lib/currency";
import type { Balances } from "../api/schema";

// the chosen currency when there is a live rate for it, otherwise dollars, so a figure never wears the wrong label
export function priced(balances: Balances, currency: CurrencyCode) {
  const rate = balances.rates[currency];
  return rate ? { currency, rate } : { currency: "USD" as const, rate: balances.rates.USD };
}
