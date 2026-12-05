"use client";

import { useSearchParams } from "next/navigation";
import { useGoBack } from "@/hooks/use-go-back";
import { Suspense } from "react";
import { ActivityDetail } from "@/features/activity";

function Detail() {
  const goBack = useGoBack();
  const id = useSearchParams().get("id");
  return <ActivityDetail id={id} onBack={() => goBack()} />;
}

// the id rides in the query string, since a static export has no dynamic routes
export default function ActivityDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <Detail />
    </Suspense>
  );
}
