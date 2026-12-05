"use client";

import { CallbackForm } from "@/features/support";
import { useGoBack } from "@/hooks/use-go-back";

export default function SupportCallbackPage() {
  const goBack = useGoBack("/help/");
  return <CallbackForm onBack={goBack} />;
}
