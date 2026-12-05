"use client";

import { useBalances } from "@/features/balances";
import { PayServices } from "@/features/bills";
import { useSpendableCurrency } from "@/hooks/use-spendable-currency";
import { kashToMinor } from "@/lib/money";

export default function PayPage() {
  const { data: balances } = useBalances();
  const { currency } = useSpendableCurrency();
  const spendable = balances
    ? { minor: kashToMinor(balances.spendable, balances.rates[currency]), currency }
    : null;
  return <PayServices spendable={spendable} />;
}
