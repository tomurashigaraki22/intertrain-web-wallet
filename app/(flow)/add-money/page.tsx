"use client";

import { useRouter } from "next/navigation";
import { useGoBack } from "@/hooks/use-go-back";
import { AddMoneyFlow } from "@/features/deposits";

export default function AddMoneyPage() {
  const router = useRouter();
  const goBack = useGoBack();
  return <AddMoneyFlow onExit={() => goBack()} onDone={() => router.push("/")} />;
}
