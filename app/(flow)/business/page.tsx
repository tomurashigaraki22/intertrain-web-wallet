"use client";

import { BusinessHome } from "@/features/business";
import { useGoBack } from "@/hooks/use-go-back";

export default function BusinessPage() {
  const goBack = useGoBack("/me/");
  return <BusinessHome onBack={() => goBack()} />;
}
