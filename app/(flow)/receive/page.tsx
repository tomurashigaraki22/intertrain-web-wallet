"use client";

import { useRouter } from "next/navigation";
import { ReceiveScreen } from "@/features/deposits";
import { useVault } from "@/features/vault";

export default function ReceivePage() {
  const router = useRouter();
  const { data: vault } = useVault();
  if (!vault?.username) return <div className="min-h-dvh bg-canvas" />;
  return (
    <ReceiveScreen
      receiver={{
        username: vault.username,
        firstName: vault.firstName ?? `@${vault.username}`,
        avatarSeed: vault.avatarSeed ?? vault.username,
      }}
      onBack={() => router.back()}
    />
  );
}
