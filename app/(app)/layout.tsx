import type { ReactNode } from "react";
import { AppFrame } from "@/components/layout/app-frame";
import { VaultGate } from "@/features/vault";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <VaultGate>
      <AppFrame>{children}</AppFrame>
    </VaultGate>
  );
}
