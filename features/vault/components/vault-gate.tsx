"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAutoLock, useLock, useVault } from "../hooks/use-vault";
import { ApproveProvider } from "./approve-provider";
import { IdleWarning } from "./idle-warning";

// the app only renders for an unlocked wallet; everyone else is sent to sign up or unlock,
// and an idle app locks itself
export function VaultGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: vault } = useVault();
  const { secondsLeft, stillHere } = useAutoLock();
  const lock = useLock();

  useEffect(() => {
    if (vault?.status === "none") router.replace("/welcome/");
    if (vault?.status === "locked")
      router.replace(`/unlock/?next=${encodeURIComponent(pathname + window.location.search)}`);
  }, [vault?.status, router, pathname]);

  if (vault?.status !== "unlocked") return <div className="min-h-dvh bg-canvas" />;
  return (
    <ApproveProvider>
      {children}
      <IdleWarning secondsLeft={secondsLeft} onStay={stillHere} onLock={() => lock.mutate()} />
    </ApproveProvider>
  );
}
