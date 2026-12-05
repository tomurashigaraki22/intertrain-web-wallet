"use client";

import { useRouter } from "next/navigation";
import { Onboarding } from "@/features/onboarding";
import { useVault } from "@/features/vault";

export default function WelcomePage() {
  const router = useRouter();
  const { data: vault } = useVault();
  const hasWallet = vault !== undefined && vault.status !== "none";

  if (hasWallet) {
    return <Onboarding getStartedLabel="Back to Kash" onGetStarted={() => router.push("/")} />;
  }
  return (
    <Onboarding
      onGetStarted={() => router.push("/create/")}
      onHaveAccount={() => router.push("/restore/")}
    />
  );
}
