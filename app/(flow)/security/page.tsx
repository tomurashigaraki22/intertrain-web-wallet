"use client";

import { useGoBack } from "@/hooks/use-go-back";
import { SecurityScreen } from "@/features/vault";

export default function SecurityPage() {
  const goBack = useGoBack();
  return <SecurityScreen onBack={() => goBack()} />;
}
