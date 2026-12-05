"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useBalances } from "@/features/balances";
import { CashOutFlow, cashOutRequest, type CashOutOrder } from "@/features/cashout";
import { PaymentFlow } from "@/features/payments";

export default function CashOutPage() {
  const router = useRouter();
  const balances = useBalances();
  const [order, setOrder] = useState<CashOutOrder | null>(null);

  // the amount step stays mounted, so Back from review keeps what was typed
  return (
    <>
      <div hidden={order !== null}>
        <CashOutFlow
          availableKash={balances.data?.kash ?? null}
          rate={balances.data?.rates.NGN ?? null}
          onExit={() => router.back()}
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
