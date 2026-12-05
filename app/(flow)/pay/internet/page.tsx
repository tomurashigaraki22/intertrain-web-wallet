"use client";

import { useRouter } from "next/navigation";
import { useGoBack } from "@/hooks/use-go-back";
import { useState } from "react";
import { useBalances } from "@/features/balances";
import { InternetFlow, internetRequest, type InternetOrder } from "@/features/bills";
import { PaymentFlow } from "@/features/payments";
import { kashToMinor } from "@/lib/money";

export default function InternetPage() {
  const router = useRouter();
  const goBack = useGoBack();
  const balances = useBalances();
  const [order, setOrder] = useState<InternetOrder | null>(null);
  const available = balances.data
    ? kashToMinor(balances.data.spendable, balances.data.rates.NGN)
    : null;

  // the details step stays mounted, so Back from review keeps what was typed
  return (
    <>
      <div hidden={order !== null}>
        <InternetFlow availableKobo={available} onExit={() => goBack()} onReview={setOrder} />
      </div>
      {order && (
        <PaymentFlow
          request={internetRequest(order)}
          verb="Pay"
          onBack={() => setOrder(null)}
          onDone={() => router.push("/")}
        />
      )}
    </>
  );
}
