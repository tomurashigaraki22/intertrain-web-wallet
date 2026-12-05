"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useGoBack } from "@/hooks/use-go-back";
import { Suspense } from "react";
import { useBalances } from "@/features/balances";
import { TradeFlow } from "@/features/p2p";

function Trade() {
  const router = useRouter();
  const goBack = useGoBack();
  const offerId = useSearchParams().get("offer");
  const balances = useBalances();
  return (
    <TradeFlow
      offerId={offerId}
      kashAvailable={balances.data?.kash ?? null}
      onBack={() => goBack()}
      onCreated={(id) => router.replace(`/p2p/order/?id=${id}`)}
    />
  );
}

// the offer rides in the query string, since a static export has no dynamic routes
export default function P2pTradePage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <Trade />
    </Suspense>
  );
}
