"use client";

import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";
import { BackupFlow } from "@/features/vault";

export default function BackupPage() {
  const router = useRouter();
  return (
    <BackupFlow
      onExit={() => router.push("/")}
      onDone={() => {
        toast.success("Your wallet is backed up");
        router.replace("/");
      }}
    />
  );
}
