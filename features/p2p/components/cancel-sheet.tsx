"use client";

import { AlertTriangleIcon, XIcon } from "@worldstreet/icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { Side } from "../api/schema";

const REASONS: Record<Side, string[]> = {
  buy: [
    "I changed my mind",
    "The merchant isn't replying",
    "The merchant asked for extra fees or a different account",
    "I can't pay with this method",
  ],
  sell: ["I changed my mind", "The buyer isn't replying", "I picked the wrong amount"],
};

export function CancelSheet({
  side,
  naira,
  isOpen,
  isSending,
  error,
  onOpenChange,
  onSubmit,
}: {
  side: Side;
  naira: string;
  isOpen: boolean;
  isSending: boolean;
  error: string | null;
  onOpenChange: (isOpen: boolean) => void;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState<string | null>(null);

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        <SheetHeader className="p-0 text-left">
          <SheetTitle className="type-heading-3">Cancel this order?</SheetTitle>
          <SheetDescription className="type-body-sm text-fg-muted">
            {side === "buy"
              ? "The seller's Espees go back to them. Canceling often can limit your access to P2P."
              : "Nothing has been locked yet, so nothing needs to come back."}
          </SheetDescription>
        </SheetHeader>

        {side === "buy" && (
          <p className="mt-5 flex items-start gap-2 rounded-card bg-warning-bg-subtle p-4 type-body-sm text-warning-text">
            <AlertTriangleIcon aria-hidden className="mt-0.5 size-glyph-sm shrink-0" />
            Already sent {naira}? Don&apos;t cancel. Tap I&apos;ve paid instead, or your money
            can&apos;t be traced to this order.
          </p>
        )}

        <fieldset className="mt-5 flex flex-col gap-2">
          <legend className="mb-3 type-label text-fg-secondary">Why are you canceling?</legend>
          {REASONS[side].map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={reason === option}
              onClick={() => setReason(option)}
              className={cn(
                "press cursor-pointer rounded-card px-4 py-3 text-left type-body-sm transition-[background-color,scale]",
                reason === option
                  ? "bg-brand-bg-subtle font-medium text-brand-text ring-1 ring-brand-border ring-inset"
                  : "bg-surface-default hover:bg-surface-hover"
              )}
            >
              {option}
            </button>
          ))}
        </fieldset>

        {error && (
          <p role="alert" className="mt-3 type-body-sm text-error-text">
            {error}
          </p>
        )}
        <Button
          variant="destructive"
          size="xl"
          className="mt-6 w-full"
          isLoading={isSending}
          iconStart={<XIcon aria-hidden />}
          disabled={!reason}
          onClick={() => reason && onSubmit(reason)}
        >
          Cancel order
        </Button>
        <Button
          variant="ghost"
          size="lg"
          className="mt-2 w-full text-fg-secondary"
          onClick={() => onOpenChange(false)}
        >
          Keep the order
        </Button>
      </SheetContent>
    </Sheet>
  );
}
