"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { ScanToPay } from "@/features/send";

export default function ScanToPayPage() {
  const router = useRouter();
  const onFound = useCallback(
    (username: string) => router.replace(`/send/username/?to=${encodeURIComponent(username)}`),
    [router]
  );
  return (
    <ScanToPay
      onFound={onFound}
      onExit={() => router.back()}
      onType={() => router.replace("/send/username/")}
    />
  );
}
