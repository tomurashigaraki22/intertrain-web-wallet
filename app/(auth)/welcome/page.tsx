"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Onboarding } from "@/features/onboarding";
import { useVault } from "@/features/vault";

// the intro's last step, where Get started and I have a wallet live
const LAST_STEP = 3;

function Welcome() {
  const router = useRouter();
  const { data: vault } = useVault();
  const hasWallet = vault !== undefined && vault.status !== "none";
  const startAt = Number(useSearchParams().get("step")) || 1;

  // remember the step in this page's own address, so Back from Create or Restore returns to it
  const leaveFor = (path: string) => {
    window.history.replaceState(null, "", `/welcome/?step=${LAST_STEP}`);
    router.push(path);
  };

  if (hasWallet) {
    return (
      <Onboarding
        startAt={startAt}
        getStartedLabel="Back to Kash"
        onGetStarted={() => router.push("/")}
      />
    );
  }
  return (
    <Onboarding
      startAt={startAt}
      onGetStarted={() => leaveFor("/create/")}
      onHaveAccount={() => leaveFor("/restore/")}
    />
  );
}

export default function WelcomePage() {
  return (
    <Suspense fallback={<div className="dark onboarding-surface fixed inset-x-0 top-0 h-dvh" />}>
      <Welcome />
    </Suspense>
  );
}
