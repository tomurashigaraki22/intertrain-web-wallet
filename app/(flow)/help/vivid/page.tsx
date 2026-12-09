"use client";

import { useAccount } from "@/features/account";
import { VividScreen } from "@/features/vivid";
import { useGoBack } from "@/hooks/use-go-back";

export default function VividPage() {
  const goBack = useGoBack("/help/");
  const { data: account } = useAccount();
  return <VividScreen firstName={account?.firstName ?? ""} onBack={goBack} />;
}
