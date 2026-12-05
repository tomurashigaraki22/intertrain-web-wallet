"use client";

import { useRouter } from "next/navigation";
import { AddMoneyFlow } from "@/features/deposits";

export default function AddMoneyPage() {
  const router = useRouter();
  return <AddMoneyFlow onExit={() => router.back()} onDone={() => router.push("/")} />;
}
