"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ActivityDetail } from "@/features/activity";

function Detail() {
  const router = useRouter();
  const id = useSearchParams().get("id");
  return <ActivityDetail id={id} onBack={() => router.back()} />;
}

// the id rides in the query string, since a static export has no dynamic routes
export default function ActivityDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <Detail />
    </Suspense>
  );
}
