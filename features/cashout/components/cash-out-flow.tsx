"use client";

import { ArrowDownIcon, ArrowRightIcon, CashOutIcon, ChevronDownIcon } from "@worldstreet/icons";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Button } from "@/components/ui/button";
import { amountToKash, formatKash, formatMoney, kashToMinor } from "@/lib/money";
import { useState, type ReactNode } from "react";
import { CurrencySheet } from "@/components/ui/currency-sheet";
import { KashMark } from "@/components/ui/kash-mark";
import { currencyOf, type CurrencyCode } from "@/lib/currency";
import { cn } from "@/lib/utils";

const MIN_KASH = amountToKash(1);

// Spend is a naira ledger paid out through Nigerian banks; other countries wait for their own rails
const CURRENCY: CurrencyCode = "NGN";
const SOON: CurrencyCode[] = ["GHS", "KES", "ZAR"];

function Pocket({
  label,
  value,
  mark,
  trailing,
  isTo,
}: {
  label: string;
  value: string;
  mark: ReactNode;
  trailing?: ReactNode;
  isTo?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3.5 rounded-dialog px-5 py-4",
        isTo ? "bg-surface-default" : "hero-surface text-hero-fg"
      )}
    >
      <span
        aria-hidden
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-pill text-20",
          isTo ? "bg-surface-elevated" : "bg-hero-tile"
        )}
      >
        {mark}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn("type-caption", isTo ? "text-fg-muted" : "text-hero-muted")}>
          {label}
        </span>
        <span className="truncate type-body font-semibold tabular-nums">{value}</span>
      </span>
      {trailing}
    </div>
  );
}

// Kash ESP into Spend in naira; the page moves it
export function CashOutFlow({
  availableKash,
  rate,
  isMoving,
  moveError,
  onExit,
  onCashOut,
}: {
  availableKash: bigint | null;
  // kobo per 1 Kash
  rate: bigint | null;
  isMoving: boolean;
  moveError: string | null;
  onExit: () => void;
  onCashOut: (kash: bigint) => void;
}) {
  const [value, setValue] = useState("");
  const [isPicking, setIsPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const kash = value ? amountToKash(Number(value)) : 0n;
  const minor = rate ? kashToMinor(kash, rate) : 0n;
  const { name, flag } = currencyOf(CURRENCY);

  const presets = [10, 25, 50, 100].map((amount) => ({
    label: `${amount} Kash`,
    value: String(amount),
  }));
  if (availableKash !== null && availableKash > 0n) {
    const cents = availableKash / 10_000n;
    presets.push({
      label: "Max",
      value: `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`,
    });
  }

  const submit = () => {
    if (!rate) return;
    if (kash < MIN_KASH) return setError(`Cash out at least ${formatKash(MIN_KASH)}.`);
    if (availableKash !== null && kash > availableKash) {
      return setError("That's more than you have in Kash ESP.");
    }
    onCashOut(kash);
  };

  return (
    <FlowScreen
      onBack={onExit}
      title="Cash out to Spend"
      description="Turn Kash into naira for bank transfers, airtime and bills."
      footer={
        <Button
          size="xl"
          className="w-full"
          isLoading={rate === null || isMoving}
          iconEnd={<ArrowRightIcon aria-hidden />}
          onClick={submit}
        >
          Cash out
        </Button>
      }
    >
      <div className="-mt-2 flex flex-col gap-2">
        <Pocket
          label="From Kash ESP"
          value={availableKash === null ? "…" : `${formatKash(availableKash)} available`}
          mark={<KashMark className="size-6 text-brand-solid" />}
        />
        <span className="z-1 -my-5 grid size-9 place-items-center self-center rounded-pill bg-canvas text-fg ring-4 ring-canvas">
          <ArrowDownIcon aria-hidden className="size-glyph-sm" />
        </span>
        <button
          type="button"
          onClick={() => setIsPicking(true)}
          aria-label={`To Spend in ${name}. Other countries`}
          className="press cursor-pointer rounded-dialog text-left transition-[scale]"
        >
          <Pocket
            label="To Spend"
            value={`${name}, ready to spend`}
            mark={flag}
            trailing={<ChevronDownIcon aria-hidden className="size-glyph-sm text-fg-muted" />}
            isTo
          />
        </button>
        <CurrencySheet
          isOpen={isPicking}
          onOpenChange={setIsPicking}
          value={CURRENCY}
          onChange={() => undefined}
          codes={[CURRENCY]}
          soon={SOON}
          title="Cash out to"
          description="Cash out lands in Spend in naira, for any Nigerian bank. More countries are coming."
        />
      </div>

      <AmountPad
        unit="Kash"
        value={value}
        maxDigits={7}
        onChange={(next) => {
          setValue(next);
          setError(null);
        }}
        presets={presets}
        error={error ?? moveError}
        hint={
          rate === null ? null : (
            <span className="flex flex-col items-center gap-0.5">
              <span className="flex items-center gap-1.5 text-fg-secondary">
                <CashOutIcon aria-hidden className="size-glyph-sm" />
                Spend gets{" "}
                <span className="font-semibold text-fg tabular-nums">
                  {formatMoney(CURRENCY, minor)}
                </span>
              </span>
              <span className="type-caption text-fg-muted tabular-nums">
                1 Kash = {formatMoney(CURRENCY, rate)}
              </span>
            </span>
          )
        }
      />
    </FlowScreen>
  );
}
