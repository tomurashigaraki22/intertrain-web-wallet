"use client";

import { useSearchParams } from "next/navigation";
import { useGoBack } from "@/hooks/use-go-back";
import { Suspense } from "react";
import { ActivityDetail } from "@/features/activity";
import { useSpendShownIn } from "@/features/balances";

function Detail() {
  const goBack = useGoBack();
  const id = useSearchParams().get("id");
  const shownIn = useSpendShownIn();
  return <ActivityDetail id={id} onBack={() => goBack()} shownIn={shownIn} />;
}

// the id rides in the query string, since a static export has no dynamic routes
export default function ActivityDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <Detail />
    </Suspense>
  );
}
