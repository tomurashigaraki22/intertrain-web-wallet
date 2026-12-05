"use client";

import { ChevronRightIcon, KeyIcon } from "@worldstreet/icons";
import Link from "next/link";
import { useVault } from "../hooks/use-vault";

// stays on Home until the phrase is backed up: losing the phone before that loses the wallet
export function BackupReminder() {
  const { data: vault } = useVault();
  if (!vault || vault.status !== "unlocked" || vault.isBackedUp) return null;

  return (
    <div className="px-gutter md:px-0">
      <Link
        href="/backup/"
        className="press flex items-center gap-3 rounded-card bg-warning-bg-subtle px-4 py-3.5 transition-[scale]"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-control bg-surface-elevated text-fg">
          <KeyIcon aria-hidden className="size-icon-sm" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="type-body font-medium">Back up your wallet</span>
          <span className="type-caption text-fg-secondary">
            Save 12 words so you never lose access if you lose this phone.
          </span>
        </span>
        <ChevronRightIcon aria-hidden className="size-glyph-sm shrink-0 text-fg-muted" />
      </Link>
    </div>
  );
}
