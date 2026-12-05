"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAutoLock, useVault } from "../hooks/use-vault";
import { ApproveProvider } from "./approve-provider";

// the app only renders for an unlocked wallet; everyone else is sent to sign up or unlock
export function VaultGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: vault } = useVault();
  useAutoLock();

  useEffect(() => {
    if (vault?.status === "none") router.replace("/welcome/");
    if (vault?.status === "locked") router.replace(`/unlock/?next=${encodeURIComponent(pathname)}`);
  }, [vault?.status, router, pathname]);

  if (vault?.status !== "unlocked") return <div className="min-h-dvh bg-canvas" />;
  return <ApproveProvider>{children}</ApproveProvider>;
}
