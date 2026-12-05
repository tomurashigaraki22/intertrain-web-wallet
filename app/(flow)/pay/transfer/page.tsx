"use client";

import { useRouter } from "next/navigation";
import { useGoBack } from "@/hooks/use-go-back";
import { useState } from "react";
import { useBalances } from "@/features/balances";
import {
  TransferFlow,
  transferRequest,
  useSaveRecipient,
  type TransferOrder,
} from "@/features/transfers";
import { PaymentFlow } from "@/features/payments";
import { kashToMinor } from "@/lib/money";

export default function TransferPage() {
  const router = useRouter();
  const goBack = useGoBack();
  const balances = useBalances();
  const [order, setOrder] = useState<TransferOrder | null>(null);
  const save = useSaveRecipient();
  const available = balances.data
    ? kashToMinor(balances.data.spendable, balances.data.rates.NGN)
    : null;

  // the details step stays mounted, so Back from review keeps what was typed
  return (
    <>
      <div hidden={order !== null}>
        <TransferFlow availableKobo={available} onExit={() => goBack()} onReview={setOrder} />
      </div>
      {order && (
        <PaymentFlow
          request={transferRequest(order)}
          verb="Send"
          onBack={() => setOrder(null)}
          onDone={() => router.push("/")}
          onPaid={() => {
            if (order.shouldSave) {
              save.mutate({
                name: order.name,
                accountNumber: order.accountNumber,
                bankId: order.bank.id,
              });
            }
          }}
        />
      )}
    </>
  );
}
