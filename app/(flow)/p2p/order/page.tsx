"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useGoBack } from "@/hooks/use-go-back";
import { Suspense } from "react";
import { OrderScreen } from "@/features/p2p";

function Order() {
  const router = useRouter();
  const goBack = useGoBack("/p2p/?tab=orders");
  const id = useSearchParams().get("id");
  return (
    <OrderScreen
      id={id}
      onBack={goBack}
      onDone={() => router.push("/")}
      onMarket={() => router.push("/p2p/")}
    />
  );
}

export default function P2pOrderPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <Order />
    </Suspense>
  );
}
