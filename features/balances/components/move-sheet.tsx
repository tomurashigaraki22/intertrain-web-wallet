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
import { amountToKash, formatKash, kashToMinor } from "@/lib/money";
import type { Balances, MoveInput, Pocket } from "../api/schema";
import { useMoveBalance } from "../hooks/use-balances";
import { moveCost, moveMax } from "../lib/move-cost";

type From = MoveInput["from"];
const NAME: Record<From, string> = { kash: "Kash ESP", spendable: "Spend", oldSpend: "Old Spend" };

// with Spend on the server, money only moves in: from Kash, or from the old on-chain Spend pocket
function sourcesOf(balances: Balances): From[] {
  if (balances.spendToKash === undefined || balances.spendToKash) return ["kash", "spendable"];
  return (balances.oldSpend ?? 0n) > 0n ? ["kash", "oldSpend"] : ["kash"];
}

function amountIn(balances: Balances, pocket: From): bigint {
  if (pocket === "kash") return balances.kash;
  return pocket === "oldSpend" ? (balances.oldSpend ?? 0n) : balances.spendable;
}

type MoveSheetProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  balances: Balances;
  initialFrom: Pocket;
};

export function MoveSheet({ isOpen, onOpenChange, balances, initialFrom }: MoveSheetProps) {
  const sources = sourcesOf(balances);
  const [from, setFrom] = useState<From>(
    sources.includes(initialFrom) ? initialFrom : (sources[sources.length - 1] ?? "kash")
  );
  const [value, setValue] = useState<number | null>(null);
  const [isMissingAmount, setIsMissingAmount] = useState(false);
  const move = useMoveBalance();
  const to: Pocket = from === "spendable" ? "kash" : "spendable";
  const other = sources.find((pocket) => pocket !== from);
  const available = amountIn(balances, from);
  const destination = amountIn(balances, to);
  const amount = value ? amountToKash(value) : 0n;
  const max = moveMax(balances, from, available);
  const cost = moveCost(balances, from, amount);
  const isTooMuch = cost.send > available;
  const error = isTooMuch
    ? cost.fee > 0n
      ? `With the fee, that's more than your ${NAME[from]} balance. Enter ${formatKash(max)} or less.`
      : `That's more than your ${NAME[from]} balance. Enter ${formatKash(available)} or less.`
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
          toast.success(`Moved ${formatKash(amount)} to ${NAME[to]}`);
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
            Between your Kash ESP and Spend balances. The full amount lands; any fee comes from the
            balance you move from.
          </SheetDescription>
        </SheetHeader>

        <div className="relative mt-6 flex flex-col gap-1.5">
          <PocketRow label="From" pocket={from} amount={available} />
          {other && (
            <button
              type="button"
              aria-label="Swap direction"
              onClick={() => {
                setFrom(other);
                move.reset();
              }}
              className="press absolute top-1/2 left-1/2 z-1 grid size-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-pill bg-surface-elevated text-fg shadow-raised transition-[scale]"
            >
              <ArrowsDownUpIcon aria-hidden className="size-glyph-sm" />
            </button>
          )}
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
                unit="Kash"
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
                  setValue(Number(kashToMinor(max, 100n)) / 100);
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
              (amount === 0n
                ? `You have ${formatKash(available)} in ${NAME[from]}.`
                : cost.fee > 0n
                  ? `${NAME[to]} will be ${formatKash(destination + amount)}. Fee ${formatKash(cost.fee)} from ${NAME[from]}.`
                  : `${NAME[to]} will be ${formatKash(destination + amount)}`)}
          </p>
          <Button
            type="submit"
            size="lg"
            className="mt-2 w-full"
            aria-disabled={move.isPending || undefined}
          >
            {move.isPending ? "Moving…" : amount > 0n ? `Move ${formatKash(amount)}` : "Move"}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function PocketRow({ label, pocket, amount }: { label: string; pocket: From; amount: bigint }) {
  return (
    <div className="flex items-center justify-between rounded-card bg-surface-default px-4 py-3.5">
      <div className="flex flex-col">
        <span className="type-caption text-fg-muted">{label}</span>
        <span className="type-body font-medium">{NAME[pocket]}</span>
      </div>
      <span className="type-body text-fg-secondary tabular-nums">{formatKash(amount)}</span>
    </div>
  );
}
