"use client";

import { CopyIcon, EyeOffIcon } from "@worldstreet/icons";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import type { CardSecrets } from "../api/schema";

const SHOW_FOR_S = 30;

function copy(label: string, value: string) {
  navigator.clipboard
    .writeText(value)
    .then(() => toast.success(`${label} copied`, { icon: CopyIcon }))
    .catch(() => toast.error("Couldn't copy. Press and hold to select it instead."));
}

// shown only after an approval, and hidden again on its own
export function CardDetailsSheet({
  secrets,
  nameOnCard,
  onClose,
}: {
  secrets: CardSecrets | null;
  nameOnCard: string;
  onClose: () => void;
}) {
  return (
    <Sheet open={secrets !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="bottom"
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        {secrets && <Details secrets={secrets} nameOnCard={nameOnCard} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  );
}

function Details({
  secrets,
  nameOnCard,
  onClose,
}: {
  secrets: CardSecrets;
  nameOnCard: string;
  onClose: () => void;
}) {
  const [left, setLeft] = useState(SHOW_FOR_S);

  useEffect(() => {
    const timer = setInterval(() => setLeft((seconds) => seconds - 1), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (left <= 0) onClose();
  }, [left, onClose]);

  const grouped = secrets.number.replace(/(\d{4})(?=\d)/g, "$1 ");
  const rows: [string, string, string][] = [
    ["Card number", grouped, secrets.number],
    ["Name on card", nameOnCard, nameOnCard],
    ["Expiry", secrets.expiry, secrets.expiry],
    ["CVV", secrets.cvv, secrets.cvv],
  ];

  return (
    <div className="flex flex-col gap-5">
      <SheetHeader className="p-0 text-left">
        <SheetTitle className="type-heading-3">Card details</SheetTitle>
        <SheetDescription className="type-body-sm text-fg-muted">
          Use these to pay online. Never share them in a call or a chat.
        </SheetDescription>
      </SheetHeader>

      <dl className="flex flex-col rounded-dialog bg-surface-default px-4 py-1">
        {rows.map(([label, shown, value]) => (
          <div
            key={label}
            className="flex items-center justify-between gap-3 border-b border-line-subtle py-3 last:border-b-0"
          >
            <div className="flex min-w-0 flex-col gap-0.5">
              <dt className="type-caption text-fg-muted">{label}</dt>
              <dd className="truncate font-mono type-body font-semibold tracking-wide tabular-nums">
                {shown}
              </dd>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Copy ${label.toLowerCase()}`}
              onClick={() => copy(label, value)}
            >
              <CopyIcon aria-hidden />
            </Button>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-3">
        <div
          role="timer"
          aria-label={`Hides in ${left} seconds`}
          className="h-1 overflow-hidden rounded-pill bg-surface-hover"
        >
          <span
            className="block h-full rounded-pill bg-brand-solid transition-[width] duration-1000 ease-linear"
            style={{ width: `${(left / SHOW_FOR_S) * 100}%` }}
          />
        </div>
        <Button
          variant="secondary"
          size="xl"
          className="w-full"
          iconStart={<EyeOffIcon aria-hidden />}
          onClick={onClose}
        >
          Hide details · {left}s
        </Button>
      </div>
    </div>
  );
}
