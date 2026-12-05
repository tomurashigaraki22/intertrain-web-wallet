import type { ReactNode } from "react";
import { VaultGate } from "@/features/vault";

export default function FlowLayout({ children }: { children: ReactNode }) {
  return <VaultGate>{children}</VaultGate>;
}
