"use client";

import { ArrowsDownUpIcon } from "@worldstreet/icons";
import { useState } from "react";
import { AmountInput } from "@/components/ui/amount-input";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { dollarsToKash, formatMoney, kashToMinor } from "@/lib/money";
import type { Balances, Pocket } from "../api/schema";
import { useMoveBalance } from "../hooks/use-balances";

const NAME: Record<Pocket, string> = { kash: "Kash ESP", spendable: "Spendable" };

function dollars(kashBase: bigint) {
  return formatMoney("USD", kashToMinor(kashBase, 100n));
}

type MoveSheetProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  balances: Balances;
  initialFrom: Pocket;
};

export function MoveSheet({ isOpen, onOpenChange, balances, initialFrom }: MoveSheetProps) {
  const [from, setFrom] = useState<Pocket>(initialFrom);
  const [value, setValue] = useState<number | null>(null);
  const [isMissingAmount, setIsMissingAmount] = useState(false);
  const move = useMoveBalance();
  const to: Pocket = from === "kash" ? "spendable" : "kash";
  const available = from === "kash" ? balances.kash : balances.spendable;
  const destination = to === "kash" ? balances.kash : balances.spendable;
  const amount = value ? dollarsToKash(value) : 0n;
  const isTooMuch = amount > available;
  const error = isTooMuch
    ? `That's more than your ${NAME[from]} balance. Enter ${dollars(available)} or less.`
    : isMissingAmount
      ? "Enter how much to move."
      : move.isError
        ? move.error.message
        : null;

  const close = (open: boolean) => {
    onOpenChange(open);
    if (!open) {
      setValue(null);
      setIsMissingAmount(false);
      move.reset();
    }
  };

  const submit = () => {
    if (move.isPending || isTooMuch) return;
    if (amount === 0n) {
      setIsMissingAmount(true);
      return;
    }
    move.mutate(
      { from, amount },
      {
        onSuccess: () => {
          toast.success(`Moved ${dollars(amount)} to ${NAME[to]}`);
          close(false);
        },
      }
    );
  };

  return (
    <Sheet open={isOpen} onOpenChange={close}>
      <SheetContent
        side="bottom"
        className="overscroll-contain rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        <SheetHeader className="p-0 text-left">
          <SheetTitle className="type-heading-3">Move money</SheetTitle>
          <SheetDescription className="type-body-sm text-fg-muted">
            Between your Kash ESP and Spendable balances. Free and instant.
          </SheetDescription>
        </SheetHeader>

        <div className="relative mt-6 flex flex-col gap-1.5">
          <PocketRow label="From" pocket={from} amount={available} />
          <button
            type="button"
            aria-label="Swap direction"
            onClick={() => {
              setFrom(to);
              move.reset();
            }}
            className="press absolute top-1/2 left-1/2 z-1 grid size-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-pill bg-surface-elevated text-fg shadow-raised transition-[scale]"
          >
            <ArrowsDownUpIcon aria-hidden className="size-glyph-sm" />
          </button>
          <PocketRow label="To" pocket={to} amount={destination} />
        </div>

        <form
          className="mt-6 flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <label className="flex flex-col gap-2">
            <span className="type-label text-fg-secondary">Amount</span>
            <span className="relative block">
              <AmountInput
                currency="USD"
                locale="en-US"
                size="xl"
                value={value}
                onValueChange={(next) => {
                  setValue(next);
                  setIsMissingAmount(false);
                  move.reset();
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby="move-hint"
                style={{ paddingInlineEnd: "4.5rem" }}
              />
              <button
                type="button"
                onClick={() => {
                  setValue(Number(kashToMinor(available, 100n)) / 100);
                  setIsMissingAmount(false);
                }}
                className="press absolute top-1/2 right-2 h-8 -translate-y-1/2 cursor-pointer rounded-pill bg-surface-elevated px-3 type-label-sm text-fg transition-[scale,background-color] hover:bg-surface-default"
              >
                Max
              </button>
            </span>
          </label>
          <p
            id="move-hint"
            aria-live="polite"
            className={error ? "type-body-sm text-error-text" : "type-body-sm text-fg-muted"}
          >
            {error ??
              (amount > 0n
                ? `${NAME[to]} will be ${dollars(destination + amount)}`
                : `You have ${dollars(available)} in ${NAME[from]}.`)}
          </p>
          <Button
            type="submit"
            size="lg"
            className="mt-2 w-full"
            aria-disabled={move.isPending || undefined}
          >
            {move.isPending ? "Moving…" : amount > 0n ? `Move ${dollars(amount)}` : "Move"}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function PocketRow({ label, pocket, amount }: { label: string; pocket: Pocket; amount: bigint }) {
  return (
    <div className="flex items-center justify-between rounded-card bg-surface-default px-4 py-3.5">
      <div className="flex flex-col">
        <span className="type-caption text-fg-muted">{label}</span>
        <span className="type-body font-medium">{NAME[pocket]}</span>
      </div>
      <span className="type-body text-fg-secondary tabular-nums">{dollars(amount)}</span>
    </div>
  );
}
