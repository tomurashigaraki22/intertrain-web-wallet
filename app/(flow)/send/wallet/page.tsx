"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useBalances } from "@/features/balances";
import { PaymentFlow } from "@/features/payments";
import { WalletFlow, walletRequest, type WalletOrder } from "@/features/send";
import { useGoBack } from "@/hooks/use-go-back";

export default function SendToWalletPage() {
  const router = useRouter();
  const goBack = useGoBack();
  const balances = useBalances();
  const [order, setOrder] = useState<WalletOrder | null>(null);

  // the details steps stay mounted, so Back from review keeps what was typed
  return (
    <>
      <div hidden={order !== null}>
        <WalletFlow
          availableKash={balances.data?.kash ?? null}
          onExit={() => goBack()}
          onReview={setOrder}
        />
      </div>
      {order && (
        <PaymentFlow
          request={walletRequest(order)}
          verb="Send"
          onBack={() => setOrder(null)}
          onDone={() => router.push("/")}
        />
      )}
    </>
  );
}
