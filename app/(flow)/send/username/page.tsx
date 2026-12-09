"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useGoBack } from "@/hooks/use-go-back";
import { Suspense, useState } from "react";
import { useBalances } from "@/features/balances";
import { kashToMinor } from "@/lib/money";
import { PaymentFlow } from "@/features/payments";
import { UsernameFlow, usernameRequest, type UsernameOrder } from "@/features/send";

// ?to=username comes from Send again, a scanned code or a shared link
function cleanUsername(to: string | null) {
  return to && /^[a-z0-9._-]{3,20}$/i.test(to) ? to.toLowerCase() : null;
}

export default function SendToUsernamePage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <SendToUsername />
    </Suspense>
  );
}

function SendToUsername() {
  const router = useRouter();
  const goBack = useGoBack();
  const balances = useBalances();
  const [order, setOrder] = useState<UsernameOrder | null>(null);
  const to = cleanUsername(useSearchParams().get("to"));

  // the details step stays mounted, so Back from review keeps what was typed
  return (
    <>
      <div hidden={order !== null}>
        <UsernameFlow
          key={to ?? "search"}
          initialUsername={to ? { username: to, firstName: `@${to}` } : null}
          availableKash={balances.data?.kash ?? null}
          availableSpendKobo={
            balances.data ? kashToMinor(balances.data.spendable, balances.data.rates.NGN) : null
          }
          onExit={() => goBack()}
          onReview={setOrder}
        />
      </div>
      {order && (
        <PaymentFlow
          request={usernameRequest(order)}
          verb="Send"
          onBack={() => setOrder(null)}
          onDone={() => router.push("/")}
        />
      )}
    </>
  );
}
