"use client";

import { CheckIcon } from "@worldstreet/icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { KashCardArt } from "@/components/ui/kash-card-art";
import { toast } from "@/components/ui/toast";
import { notReadyMessage } from "@/lib/not-ready";
import { cn } from "@/lib/utils";

type Kind = "Virtual" | "Physical";

const KINDS: { kind: Kind; detail: string; price: string; action: string }[] = [
  {
    kind: "Virtual",
    detail: "Ready in seconds. For online payments.",
    price: "Free",
    action: "Get a virtual card",
  },
  {
    kind: "Physical",
    detail: "Delivered in 5 to 7 days. Works in stores and ATMs.",
    price: "$5",
    action: "Order a physical card",
  },
];

export function CardsOverview() {
  const [kind, setKind] = useState<Kind>("Virtual");
  const chosen = KINDS.find((option) => option.kind === kind) ?? KINDS[0];

  return (
    <div className="flex flex-col gap-7 px-gutter pt-2 pb-stack-lg md:px-0">
      <div className="flex flex-col items-center gap-5 pt-2">
        <KashCardArt kind={kind} className="w-full max-w-80" />
        <div className="flex flex-col items-center gap-1 text-center">
          <h2 className="type-heading-3">You don&apos;t have a Kash Card yet</h2>
          <p className="max-w-xs type-body-sm text-fg-muted">
            Spend your Kash anywhere cards are accepted, on the Freedom network.
          </p>
        </div>
      </div>

      <div role="group" aria-label="Card type" className="flex flex-col gap-2">
        {KINDS.map((option) => {
          const isChosen = option.kind === kind;
          return (
            <button
              key={option.kind}
              type="button"
              aria-pressed={isChosen}
              onClick={() => setKind(option.kind)}
              className={cn(
                "press flex cursor-pointer items-center gap-3 rounded-card px-4 py-3.5 text-left transition-[scale,background-color,box-shadow]",
                isChosen
                  ? "bg-surface-default ring-2 ring-fg ring-inset"
                  : "bg-surface-default hover:bg-surface-hover"
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-pill",
                  isChosen ? "bg-fg text-canvas" : "ring-1 ring-line-control ring-inset"
                )}
              >
                {isChosen && <CheckIcon className="size-3.5" />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="type-body font-medium">{option.kind} card</span>
                <span className="type-caption text-fg-muted">{option.detail}</span>
              </span>
              <span className="type-label text-fg-secondary">{option.price}</span>
            </button>
          );
        })}
      </div>

      <Button
        size="lg"
        className="h-14 w-full"
        onClick={() => {
          const { title, description } = notReadyMessage(chosen.action);
          toast.info(title, { description });
        }}
      >
        {chosen.action}
      </Button>
    </div>
  );
}
