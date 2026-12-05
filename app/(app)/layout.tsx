import type { ReactNode } from "react";
import { AppFrame } from "@/components/layout/app-frame";
import { OnboardingGate } from "@/components/layout/onboarding-gate";
import { Providers } from "@/components/layout/providers";
import { Splash } from "@/components/layout/splash";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Providers>
      <OnboardingGate>
        <AppFrame>{children}</AppFrame>
      </OnboardingGate>
      <Splash />
    </Providers>
  );
}
