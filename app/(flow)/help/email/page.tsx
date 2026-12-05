"use client";

import { TicketForm } from "@/features/support";
import { useGoBack } from "@/hooks/use-go-back";

export default function SupportEmailPage() {
  const goBack = useGoBack("/help/");
  return <TicketForm onBack={goBack} />;
}
