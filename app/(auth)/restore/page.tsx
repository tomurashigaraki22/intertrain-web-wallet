"use client";

import { useRouter } from "next/navigation";
import { RestoreFlow } from "@/features/vault";

export default function RestorePage() {
  const router = useRouter();
  return <RestoreFlow onExit={() => router.back()} onDone={() => router.replace("/")} />;
}
