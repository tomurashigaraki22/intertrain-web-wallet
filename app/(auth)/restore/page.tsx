"use client";

import { useRouter } from "next/navigation";
import { useGoBack } from "@/hooks/use-go-back";
import { RestoreFlow } from "@/features/vault";

export default function RestorePage() {
  const router = useRouter();
  const goBack = useGoBack();
  return <RestoreFlow onExit={() => goBack()} onDone={() => router.replace("/")} />;
}
