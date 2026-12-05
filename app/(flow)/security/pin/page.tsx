"use client";

import { useRouter } from "next/navigation";
import { ChangePinFlow } from "@/features/vault";

export default function ChangePinPage() {
  const router = useRouter();
  return <ChangePinFlow onExit={() => router.back()} onDone={() => router.replace("/security/")} />;
}
