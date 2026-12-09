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
  const onPair = useCallback(
    (code: string) => router.replace(`/business/pair/?code=${encodeURIComponent(code)}`),
    [router]
  );
  return (
    <ScanToPay
      onFound={onFound}
      onPair={onPair}
      onExit={() => goBack()}
      onType={() => router.replace("/send/username/")}
    />
  );
}
