"use client";

import { useRouter } from "next/navigation";
import { useGoBack } from "@/hooks/use-go-back";
import { CreateFlow } from "@/features/vault";

export default function CreatePage() {
  const router = useRouter();
  const goBack = useGoBack("/welcome/?step=3");
  return <CreateFlow onExit={goBack} onDone={() => router.replace("/")} />;
}
