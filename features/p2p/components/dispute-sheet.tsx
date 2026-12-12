"use client";

import { FlagIcon } from "@worldstreet/icons";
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
    "I paid but the Espees weren't released",
    "I paid the wrong amount",
    "The merchant asked me to pay outside the order",
    "Something else",
  ],
  sell: [
    "The buyer says they paid but nothing arrived",
    "The amount I got is wrong",
    "The money came from someone else's account",
    "Something else",
  ],
};

export function DisputeSheet({
  side,
  isOpen,
  isSending,
  error,
  onOpenChange,
  onSubmit,
}: {
  side: Side;
  isOpen: boolean;
  isSending: boolean;
  error: string | null;
  onOpenChange: (isOpen: boolean) => void;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState("");

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        <SheetHeader className="p-0 text-left">
          <SheetTitle className="type-heading-3">Report a problem</SheetTitle>
          <SheetDescription className="type-body-sm text-fg-muted">
            The escrow stays locked while our team looks into it. Nobody can move it until then.
          </SheetDescription>
        </SheetHeader>
        <fieldset className="mt-6 flex flex-col gap-2">
          <legend className="mb-3 type-label text-fg-secondary">What went wrong?</legend>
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
        <label className="mt-5 flex flex-col gap-2">
          <span className="type-label text-fg-secondary">More details (optional)</span>
          <textarea
            rows={3}
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            placeholder="Times, amounts, the name on the transfer…"
            className="w-full resize-none rounded-control bg-surface-hover px-4 py-3 type-body text-fg placeholder:text-fg-muted"
          />
        </label>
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
          iconStart={<FlagIcon aria-hidden />}
          disabled={!reason}
          onClick={() =>
            reason && onSubmit(details.trim() ? `${reason}. ${details.trim()}` : reason)
          }
        >
          Open a dispute
        </Button>
      </SheetContent>
    </Sheet>
  );
}
