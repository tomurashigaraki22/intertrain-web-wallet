"use client";

import { useGoBack } from "@/hooks/use-go-back";
import { ReceiveScreen } from "@/features/deposits";
import { useVault } from "@/features/vault";

export default function ReceivePage() {
  const goBack = useGoBack();
  const { data: vault } = useVault();
  if (!vault?.username) return <div className="min-h-dvh bg-canvas" />;
  return (
    <ReceiveScreen
      receiver={{
        username: vault.username,
        firstName: vault.firstName ?? `@${vault.username}`,
        avatarSeed: vault.avatarSeed ?? vault.username,
      }}
      onBack={() => goBack()}
    />
  );
}
