"use client";

import { useRouter } from "next/navigation";
import { SecurityScreen } from "@/features/vault";

export default function SecurityPage() {
  const router = useRouter();
  return <SecurityScreen onBack={() => router.back()} />;
}
