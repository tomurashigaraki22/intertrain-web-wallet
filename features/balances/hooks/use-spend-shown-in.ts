import { useSpendableCurrency } from "@/hooks/use-spendable-currency";
import { priced } from "../lib/priced";
import { useBalances } from "./use-balances";

// the currency Spend is shown in and its rate, for screens that show naira amounts the way Spend does
export function useSpendShownIn() {
  const { data: balances } = useBalances();
  const { currency } = useSpendableCurrency();
  if (!balances) return null;
  const price = priced(balances, currency);
  return { currency: price.currency, minorPerKash: price.rate, koboPerKash: balances.rates.NGN };
}
