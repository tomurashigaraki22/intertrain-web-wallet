"use client";

import { CheckIcon, GaugeIcon } from "@worldstreet/icons";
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
import { useApprove } from "@/hooks/use-approve";
import { formatKashDollars } from "@/lib/money";
import { cn } from "@/lib/utils";
import { LIMIT_PRESETS } from "../constants";
import type { Card } from "../api/schema";
import { useSetLimit } from "../hooks/use-card";

export function LimitsSheet({
  card,
  isOpen,
  onOpenChange,
}: {
  card: Card;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}) {
  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        {isOpen && <LimitsForm card={card} onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  );
}

function LimitsForm({ card, onDone }: { card: Card; onDone: () => void }) {
  const [limit, setLimit] = useState(card.monthlyLimit);
  const save = useSetLimit();
  const approve = useApprove();
  const isBelowSpent = limit < card.spentThisMonth;

  const submit = async () => {
    if (limit === card.monthlyLimit) return onDone();
    const approval = await approve({
      title: "Change your monthly card limit",
      amount: formatKashDollars(limit),
    });
    if (!approval) return;
    save.mutate(
      { limit, approval },
      {
        onSuccess: () => {
          toast.success("Monthly limit updated");
          onDone();
        },
      }
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <SheetHeader className="p-0 text-left">
        <SheetTitle className="type-heading-3">Monthly spending limit</SheetTitle>
        <SheetDescription className="type-body-sm text-fg-muted">
          Payments over this in a calendar month are declined. You&apos;ve spent{" "}
          {formatKashDollars(card.spentThisMonth)} so far.
        </SheetDescription>
      </SheetHeader>

      <div role="radiogroup" aria-label="Monthly limit" className="grid grid-cols-3 gap-2">
        {LIMIT_PRESETS.map((preset) => {
          const isChosen = preset === limit;
          return (
            <button
              key={String(preset)}
              type="button"
              role="radio"
              aria-checked={isChosen}
              onClick={() => setLimit(preset)}
              className={cn(
                "press relative flex h-14 cursor-pointer items-center justify-center rounded-card type-body font-medium tabular-nums transition-[background-color,scale]",
                isChosen
                  ? "bg-brand-bg-subtle text-brand-text ring-1 ring-brand-border ring-inset"
                  : "bg-surface-default hover:bg-surface-hover"
              )}
            >
              {formatKashDollars(preset).replace(".00", "")}
              {isChosen && (
                <CheckIcon aria-hidden className="absolute top-1.5 right-1.5 size-glyph-xs" />
              )}
            </button>
          );
        })}
      </div>

      {isBelowSpent && (
        <p className="type-body-sm text-warning-text">
          That&apos;s below what you&apos;ve already spent this month, so card payments will stop
          until the 1st.
        </p>
      )}
      {save.isError && (
        <p role="alert" className="type-body-sm text-error-text">
          {save.error.message}
        </p>
      )}

      <Button
        size="xl"
        className="w-full"
        isLoading={save.isPending}
        iconStart={<GaugeIcon aria-hidden />}
        onClick={() => void submit()}
      >
        Save limit
      </Button>
    </div>
  );
}
