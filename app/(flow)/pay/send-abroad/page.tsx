"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useBalances } from "@/features/balances";
import { PaymentFlow } from "@/features/payments";
import {
  SendAbroadFlow,
  remittanceRequest,
  useSaveAbroadRecipient,
  type RemittanceOrder,
} from "@/features/remittance";
import { useGoBack } from "@/hooks/use-go-back";
import { kashToMinor } from "@/lib/money";

export default function SendAbroadPage() {
  const router = useRouter();
  const goBack = useGoBack();
  const balances = useBalances();
  const [order, setOrder] = useState<RemittanceOrder | null>(null);
  const save = useSaveAbroadRecipient();
  const available = balances.data
    ? kashToMinor(balances.data.spendable, balances.data.rates.NGN)
    : null;

  // the steps stay mounted, so Back from review keeps the country, recipient and amount
  return (
    <>
      <div hidden={order !== null}>
        <SendAbroadFlow availableKobo={available} onExit={() => goBack()} onReview={setOrder} />
      </div>
      {order && (
        <PaymentFlow
          request={remittanceRequest(order)}
          verb="Send"
          onBack={() => setOrder(null)}
          onDone={() => router.push("/")}
          onPaid={() => {
            const { shouldSave, ...recipient } = order.recipient;
            if (shouldSave) save.mutate(recipient);
          }}
        />
      )}
    </>
  );
}
