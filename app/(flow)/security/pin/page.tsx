"use client";

import { useRouter } from "next/navigation";
import { useGoBack } from "@/hooks/use-go-back";
import { ChangePinFlow } from "@/features/vault";

export default function ChangePinPage() {
  const router = useRouter();
  const goBack = useGoBack();
  return <ChangePinFlow onExit={() => goBack()} onDone={() => router.replace("/security/")} />;
}
