"use client";

import { useRouter } from "next/navigation";
import { useGoBack } from "@/hooks/use-go-back";
import { useState } from "react";
import { useBalances } from "@/features/balances";
import { CashOutFlow, cashOutRequest, type CashOutOrder } from "@/features/cashout";
import { PaymentFlow } from "@/features/payments";
import { useSpendableCurrency } from "@/hooks/use-spendable-currency";

export default function CashOutPage() {
  const router = useRouter();
  const goBack = useGoBack();
  const balances = useBalances();
  const [order, setOrder] = useState<CashOutOrder | null>(null);
  const { currency, setCurrency } = useSpendableCurrency();

  // the amount step stays mounted, so Back from review keeps what was typed
  return (
    <>
      <div hidden={order !== null}>
        <CashOutFlow
          availableKash={balances.data?.kash ?? null}
          currency={currency}
          onCurrencyChange={setCurrency}
          rate={balances.data?.rates[currency] ?? null}
          onExit={() => goBack()}
          onReview={setOrder}
        />
      </div>
      {order && (
        <PaymentFlow
          request={cashOutRequest(order)}
          verb="Cash out"
          onBack={() => setOrder(null)}
          onDone={() => router.push("/")}
        />
      )}
    </>
  );
}
