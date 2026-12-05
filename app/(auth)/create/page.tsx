"use client";

import { useRouter } from "next/navigation";
import { CreateFlow } from "@/features/vault";

export default function CreatePage() {
  const router = useRouter();
  return <CreateFlow onExit={() => router.push("/welcome/")} onDone={() => router.replace("/")} />;
}
