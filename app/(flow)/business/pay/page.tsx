"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { TakePayment } from "@/features/business";
import { useGoBack } from "@/hooks/use-go-back";

function Pay() {
  const goBack = useGoBack("/business/");
  return <TakePayment tillId={useSearchParams().get("till") ?? ""} onBack={() => goBack()} />;
}

export default function BusinessPayPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <Pay />
    </Suspense>
  );
}
