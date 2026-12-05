"use client";

import { useBalances } from "@/features/balances";
import { PayServices } from "@/features/bills";
import { kashToMinor } from "@/lib/money";

export default function PayPage() {
  const { data: balances } = useBalances();
  const spendable = balances ? kashToMinor(balances.spendable, balances.rates.NGN) : null;
  return <PayServices spendableKobo={spendable} />;
}
