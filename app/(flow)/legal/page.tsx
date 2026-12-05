"use client";

import { LegalScreen } from "@/features/settings";
import { useGoBack } from "@/hooks/use-go-back";

export default function LegalPage() {
  const goBack = useGoBack("/me/");
  return <LegalScreen onBack={goBack} />;
}
