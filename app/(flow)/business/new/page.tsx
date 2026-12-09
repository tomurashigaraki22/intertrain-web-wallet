"use client";

import { useRouter } from "next/navigation";
import { RegisterBusiness } from "@/features/business";
import { useGoBack } from "@/hooks/use-go-back";

export default function NewBusinessPage() {
  const router = useRouter();
  const goBack = useGoBack("/business/");
  return (
    <RegisterBusiness
      onBack={() => goBack()}
      onDone={(id) => router.replace(`/business/view/?id=${encodeURIComponent(id)}`)}
    />
  );
}
