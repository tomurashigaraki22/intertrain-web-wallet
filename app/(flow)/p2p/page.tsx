"use client";

import { useSearchParams } from "next/navigation";
import { useGoBack } from "@/hooks/use-go-back";
import { Suspense } from "react";
import { P2pMarket } from "@/features/p2p";

function Market() {
  const goBack = useGoBack();
  const tab = useSearchParams().get("tab");
  return (
    <P2pMarket
      initialTab={tab === "orders" || tab === "sell" ? tab : "buy"}
      onBack={() => goBack()}
    />
  );
}

export default function P2pPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <Market />
    </Suspense>
  );
}
