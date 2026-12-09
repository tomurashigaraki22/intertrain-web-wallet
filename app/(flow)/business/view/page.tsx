"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { BusinessDetail } from "@/features/business";
import { useGoBack } from "@/hooks/use-go-back";

function View() {
  const goBack = useGoBack("/business/");
  return <BusinessDetail id={useSearchParams().get("id") ?? ""} onBack={() => goBack()} />;
}

export default function BusinessViewPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <View />
    </Suspense>
  );
}
