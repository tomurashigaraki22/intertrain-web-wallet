"use client";

import { useRouter } from "next/navigation";
import { useGoBack } from "@/hooks/use-go-back";
import { useCallback } from "react";
import { ScanToPay } from "@/features/send";

export default function ScanToPayPage() {
  const router = useRouter();
  const goBack = useGoBack();
  const onFound = useCallback(
    (username: string) => router.replace(`/send/username/?to=${encodeURIComponent(username)}`),
    [router]
  );
  return (
    <ScanToPay
      onFound={onFound}
      onExit={() => goBack()}
      onType={() => router.replace("/send/username/")}
    />
  );
}
