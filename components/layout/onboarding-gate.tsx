"use client";

import type { ReactNode } from "react";
import { Onboarding } from "@/features/onboarding";
import { useOnboarded } from "@/hooks/use-onboarded";

// first visit shows the intro steps; after that the app opens straight to Home
export function OnboardingGate({ children }: { children: ReactNode }) {
  const { isOnboarded, setOnboarded } = useOnboarded();
  if (!isOnboarded) return <Onboarding onFinish={() => setOnboarded(true)} />;
  return children;
}
