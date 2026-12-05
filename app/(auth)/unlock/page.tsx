"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { UnlockScreen, useVault } from "@/features/vault";
import { OceanWaves } from "@/components/patterns/ocean-waves";

// only same-site paths, so a crafted link can't send someone elsewhere after unlocking
function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next?.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export default function UnlockPage() {
  const router = useRouter();
  const { data: vault } = useVault();

  useEffect(() => {
    if (vault?.status === "none") router.replace("/welcome/");
    if (vault?.status === "unlocked") router.replace(nextPath());
  }, [vault?.status, router]);

  if (vault?.status !== "locked")
    return (
      <div className="dark onboarding-surface fixed inset-x-0 top-0 h-dvh">
        <OceanWaves />
      </div>
    );
  return (
    <UnlockScreen
      onUnlocked={() => router.replace(nextPath())}
      onForgot={() => router.push("/restore/")}
    />
  );
}
