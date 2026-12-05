"use client";

import { SendIcon } from "@worldstreet/icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const REASONS = [
  "It hasn't arrived",
  "Wrong amount",
  "I didn't make this payment",
  "Something else",
] as const;

export function ReportSheet({
  isOpen,
  onOpenChange,
  reference,
  title,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  reference: string;
  title: string;
}) {
  const [reason, setReason] = useState<(typeof REASONS)[number] | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const send = () => {
    if (!reason) return setError("Pick what went wrong.");
    setIsSending(true);
    // a stand-in for the support API; the report keeps the reference so support can find it
    setTimeout(() => {
      setIsSending(false);
      onOpenChange(false);
      setReason(null);
      setNote("");
      toast.success("Report sent", {
        description: `We'll reply within 24 hours about ${reference}.`,
      });
    }, 900);
  };

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        <SheetHeader className="p-0 text-left">
          <SheetTitle className="type-heading-3">Report a problem</SheetTitle>
          <SheetDescription className="type-body-sm text-fg-muted">
            About {title}. Reference {reference}.
          </SheetDescription>
        </SheetHeader>
        <fieldset className="mt-5 flex flex-col gap-2">
          <legend className="mb-2 type-label text-fg-secondary">What went wrong?</legend>
          {REASONS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === reason}
              onClick={() => {
                setReason(option);
                setError(null);
              }}
              className={cn(
                "press flex h-control-lg cursor-pointer items-center gap-3 rounded-card px-4 text-left type-body transition-[background-color,scale]",
                option === reason
                  ? "bg-brand-bg-subtle text-brand-text ring-1 ring-brand-border ring-inset"
                  : "bg-surface-default hover:bg-surface-hover"
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "grid size-5 place-items-center rounded-pill ring-2 ring-inset",
                  option === reason ? "ring-brand-solid" : "ring-line"
                )}
              >
                {option === reason && <span className="size-2.5 rounded-pill bg-brand-solid" />}
              </span>
              {option}
            </button>
          ))}
        </fieldset>
        <label className="mt-5 flex flex-col gap-2">
          <span className="type-label text-fg-secondary">
            Tell us more <span className="font-normal text-fg-muted">(optional)</span>
          </span>
          <textarea
            rows={3}
            value={note}
            maxLength={500}
            onChange={(event) => setNote(event.target.value)}
            className="w-full resize-none rounded-control bg-surface-hover px-4 py-3 type-body text-fg placeholder:text-fg-muted"
            placeholder="What happened, and when"
          />
        </label>
        {error && (
          <p role="alert" className="mt-3 type-body-sm text-error-text">
            {error}
          </p>
        )}
        <Button
          size="xl"
          className="mt-6 w-full"
          isLoading={isSending}
          iconStart={<SendIcon aria-hidden />}
          onClick={send}
        >
          Send report
        </Button>
      </SheetContent>
    </Sheet>
  );
}
