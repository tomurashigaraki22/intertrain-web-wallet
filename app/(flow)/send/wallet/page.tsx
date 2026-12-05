"use client";

import { useRouter } from "next/navigation";
import { useGoBack } from "@/hooks/use-go-back";
import { useState } from "react";
import { useBalances } from "@/features/balances";
import { PaymentFlow } from "@/features/payments";
import { WalletFlow, walletRequest, type WalletOrder } from "@/features/send";

export default function SendToWalletPage() {
  const router = useRouter();
  const goBack = useGoBack();
  const balances = useBalances();
  const [order, setOrder] = useState<WalletOrder | null>(null);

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
