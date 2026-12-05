"use client";

import { LockIcon } from "@worldstreet/icons";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { WARN_MS } from "../hooks/idle";

const RING = 2 * Math.PI * 26;

// the last 30 seconds before an idle lock; any tap counts as being here
export function IdleWarning({
  secondsLeft,
  onStay,
  onLock,
}: {
  secondsLeft: number | null;
  onStay: () => void;
  onLock: () => void;
}) {
  const reduced = useReducedMotion() ?? false;
  const share = (secondsLeft ?? 0) / (WARN_MS / 1000);
  return (
    <Sheet open={secondsLeft !== null} onOpenChange={(open) => !open && onStay()}>
      <SheetContent
        side="bottom"
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        <SheetHeader className="items-center gap-4 p-0 text-center">
          <span className="relative grid size-16 place-items-center">
            <svg viewBox="0 0 60 60" className="absolute inset-0 size-full -rotate-90" aria-hidden>
              <circle
                cx="30"
                cy="30"
                r="26"
                fill="none"
                strokeWidth="4"
                className="stroke-surface-hover"
              />
              <motion.circle
                cx="30"
                cy="30"
                r="26"
                fill="none"
                strokeWidth="4"
                strokeLinecap="round"
                className="stroke-brand-solid"
                strokeDasharray={RING}
                animate={{ strokeDashoffset: RING * (1 - share) }}
                transition={{ duration: reduced ? 0 : 0.9, ease: "linear" }}
              />
            </svg>
            <LockIcon aria-hidden className="size-icon-md" />
          </span>
          <SheetTitle className="type-heading-2">Still there?</SheetTitle>
          <SheetDescription className="type-body text-fg-muted" aria-live="polite">
            Kash locks in {secondsLeft ?? 0} seconds to keep your money safe.
          </SheetDescription>
        </SheetHeader>
        <div className="mt-6 flex flex-col gap-2">
          <Button size="xl" className="w-full" onClick={onStay}>
            I&apos;m still here
          </Button>
          <Button
            variant="ghost"
            size="lg"
            className="w-full"
            iconStart={<LockIcon aria-hidden />}
            onClick={onLock}
          >
            Lock now
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
