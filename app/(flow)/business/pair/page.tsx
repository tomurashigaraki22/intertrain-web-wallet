"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { PairTill } from "@/features/business";
import { useGoBack } from "@/hooks/use-go-back";

function Pair() {
  const router = useRouter();
  const goBack = useGoBack("/business/");
  return (
    <PairTill
      initialCode={useSearchParams().get("code") ?? ""}
      onBack={() => goBack()}
      onPaired={(till) => router.replace(`/business/pay/?till=${encodeURIComponent(till)}`)}
    />
  );
}

// a scanned pairing QR opens this page with its code
export default function BusinessPairPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <Pair />
    </Suspense>
  );
}
