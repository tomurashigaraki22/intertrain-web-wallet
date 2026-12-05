"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useBalances } from "@/features/balances";
import { PaymentFlow } from "@/features/payments";
import { UsernameFlow, usernameRequest, type UsernameOrder } from "@/features/send";
import { useIsClient } from "@/hooks/use-is-client";

// ?to=username comes from Send again, a scanned code or a shared link
function usernameFromUrl() {
  const to = new URLSearchParams(window.location.search).get("to");
  return to && /^[a-z0-9._]{3,20}$/i.test(to) ? to.toLowerCase() : null;
}

export default function SendToUsernamePage() {
  const router = useRouter();
  const balances = useBalances();
  const [order, setOrder] = useState<UsernameOrder | null>(null);
  const isClient = useIsClient();

  if (!isClient) return <div className="min-h-dvh bg-canvas" />;
  const to = usernameFromUrl();

  // the details step stays mounted, so Back from review keeps what was typed
  return (
    <>
      <div hidden={order !== null}>
        <UsernameFlow
          initialUsername={to ? { username: to, firstName: `@${to}` } : null}
          availableKash={balances.data?.kash ?? null}
          onExit={() => router.back()}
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
