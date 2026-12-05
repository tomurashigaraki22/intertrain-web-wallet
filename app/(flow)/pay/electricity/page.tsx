"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useBalances } from "@/features/balances";
import { ElectricityFlow, electricityRequest, type ElectricityOrder } from "@/features/bills";
import { PaymentFlow } from "@/features/payments";
import { kashToMinor } from "@/lib/money";

export default function ElectricityPage() {
  const router = useRouter();
  const balances = useBalances();
  const [order, setOrder] = useState<ElectricityOrder | null>(null);
  const available = balances.data
    ? kashToMinor(balances.data.spendable, balances.data.rates.NGN)
    : null;

  // the details step stays mounted, so Back from review keeps what was typed
  return (
    <>
      <div hidden={order !== null}>
        <ElectricityFlow
          availableKobo={available}
          onExit={() => router.back()}
          onReview={setOrder}
        />
      </div>
      {order && (
        <PaymentFlow
          request={electricityRequest(order)}
          verb="Pay"
          onBack={() => setOrder(null)}
          onDone={() => router.push("/")}
        />
      )}
    </>
  );
}
