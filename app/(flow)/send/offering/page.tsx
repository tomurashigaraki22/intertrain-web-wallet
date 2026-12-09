"use client";

import { useGoBack } from "@/hooks/use-go-back";
import { OfferingHub } from "@/features/send";

export default function OfferingPage() {
  const goBack = useGoBack();
  return <OfferingHub onBack={() => goBack()} />;
}
