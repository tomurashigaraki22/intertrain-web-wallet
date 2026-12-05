"use client";

import { useGoBack } from "@/hooks/use-go-back";
import { HelpScreen } from "@/features/help";

export default function HelpPage() {
  const goBack = useGoBack();
  return <HelpScreen onBack={() => goBack()} />;
}
