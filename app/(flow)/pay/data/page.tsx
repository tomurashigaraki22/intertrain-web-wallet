"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useBalances } from "@/features/balances";
import { DataFlow, dataRequest, type DataOrder } from "@/features/bills";
import { PaymentFlow } from "@/features/payments";
import { kashToMinor } from "@/lib/money";

export default function DataPage() {
  const router = useRouter();
  const balances = useBalances();
  const [order, setOrder] = useState<DataOrder | null>(null);
  const available = balances.data
    ? kashToMinor(balances.data.spendable, balances.data.rates.NGN)
    : null;

  // the details step stays mounted, so Back from review keeps what was typed
  return (
    <>
      <div hidden={order !== null}>
        <DataFlow availableKobo={available} onExit={() => router.back()} onReview={setOrder} />
      </div>
      {order && (
        <PaymentFlow
          request={dataRequest(order)}
          onBack={() => setOrder(null)}
          onDone={() => router.push("/")}
        />
      )}
    </>
  );
}
