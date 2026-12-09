"use client";

import { priced, useBalances } from "@/features/balances";
import { PayServices } from "@/features/bills";
import { useSpendableCurrency } from "@/hooks/use-spendable-currency";
import { kashToMinor } from "@/lib/money";

export default function PayPage() {
  const { data: balances } = useBalances();
  const { currency } = useSpendableCurrency();
  const price = balances ? priced(balances, currency) : null;
  const spendable =
    balances && price
      ? {
          minor: kashToMinor(balances.spendable, price.rate),
          oldMinor: kashToMinor(balances.oldSpend ?? 0n, price.rate),
          currency: price.currency,
        }
      : null;
  return <PayServices spendable={spendable} />;
}
