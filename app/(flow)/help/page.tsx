"use client";

import { useRouter } from "next/navigation";
import { HelpScreen } from "@/features/help";

export default function HelpPage() {
  const router = useRouter();
  return <HelpScreen onBack={() => router.back()} />;
}
