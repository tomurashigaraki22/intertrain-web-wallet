"use client";

import { ArrowDownIcon, ArrowRightIcon, CashOutIcon, ChevronDownIcon } from "@worldstreet/icons";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Button } from "@/components/ui/button";
import { dollarsToKash, formatKashDollars, formatMoney, kashToMinor } from "@/lib/money";
import { useState, type ReactNode } from "react";
import { CurrencySheet } from "@/components/ui/currency-sheet";
import { KashMark } from "@/components/ui/kash-mark";
import { SPENDABLE_CURRENCIES } from "@/hooks/use-spendable-currency";
import { currencyOf, type CurrencyCode } from "@/lib/currency";
import { cn } from "@/lib/utils";

const MIN_KASH = dollarsToKash(1);

export type CashOutOrder = { kash: bigint; minor: bigint; rate: bigint; currency: CurrencyCode };

// how people say the money in a sentence
const SPOKEN: Partial<Record<CurrencyCode, string>> = {
  NGN: "naira",
  KES: "Kenyan shillings",
  GHS: "cedis",
  ZAR: "rand",
};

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

// Kash ESP into Spendable, in the person's local money: the off-ramp; the page runs review and approval
export function CashOutFlow({
  availableKash,
  currency,
  onCurrencyChange,
  rate,
  onExit,
  onReview,
}: {
  availableKash: bigint | null;
  currency: CurrencyCode;
  onCurrencyChange: (currency: CurrencyCode) => void;
  // minor units of the Spendable currency per 1 Kash
  rate: bigint | null;
  onExit: () => void;
  onReview: (order: CashOutOrder) => void;
}) {
  const [value, setValue] = useState("");
  const [isPicking, setIsPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const kash = value ? dollarsToKash(Number(value)) : 0n;
  const minor = rate ? kashToMinor(kash, rate) : 0n;
  const { name, flag } = currencyOf(currency);

  const presets = [10, 25, 50, 100].map((dollars) => ({
    label: `$${dollars}`,
    value: String(dollars),
  }));
  if (availableKash !== null && availableKash > 0n) {
    // the 0.5% fee comes on top, so Max leaves room for it
    const cents = (availableKash * 200n) / 201n / 10_000n;
    presets.push({
      label: "Max",
      value: `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`,
    });
  }

  const submit = () => {
    if (!rate) return;
    if (kash < MIN_KASH) return setError(`Cash out at least ${formatKashDollars(MIN_KASH)}.`);
    if (availableKash !== null && kash > availableKash) {
      return setError("That's more than you have in Kash ESP.");
    }
    onReview({ kash, minor, rate, currency });
  };

  return (
    <FlowScreen
      step={1}
      steps={2}
      onBack={onExit}
      title="Cash out to Spendable"
      description={`Turn Kash into ${SPOKEN[currency] ?? name} for transfers, airtime and bills.`}
      footer={
        <Button
          size="xl"
          className="w-full"
          isLoading={rate === null}
          iconEnd={<ArrowRightIcon aria-hidden />}
          onClick={submit}
        >
          Review
        </Button>
      }
    >
      <div className="-mt-2 flex flex-col gap-2">
        <Pocket
          label="From Kash ESP"
          value={availableKash === null ? "…" : `${formatKashDollars(availableKash)} available`}
          mark={<KashMark className="size-6 text-brand-solid" />}
        />
        <span className="z-1 -my-5 grid size-9 place-items-center self-center rounded-pill bg-canvas text-fg ring-4 ring-canvas">
          <ArrowDownIcon aria-hidden className="size-glyph-sm" />
        </span>
        <button
          type="button"
          onClick={() => setIsPicking(true)}
          aria-label={`To Spendable in ${name}. Change currency`}
          className="press cursor-pointer rounded-dialog text-left transition-[scale]"
        >
          <Pocket
            label="To Spendable"
            value={`${name}, ready to spend`}
            mark={flag}
            trailing={<ChevronDownIcon aria-hidden className="size-glyph-sm text-fg-muted" />}
            isTo
          />
        </button>
        <CurrencySheet
          isOpen={isPicking}
          onOpenChange={setIsPicking}
          value={currency}
          onChange={onCurrencyChange}
          codes={SPENDABLE_CURRENCIES}
          title="Cash out to"
          description="Spendable holds your local money. Pick the currency you spend in."
        />
      </div>

      <AmountPad
        symbol="$"
        value={value}
        maxDigits={7}
        onChange={(next) => {
          setValue(next);
          setError(null);
        }}
        presets={presets}
        error={error}
        hint={
          rate === null ? null : (
            <span className="flex flex-col items-center gap-0.5">
              <span className="flex items-center gap-1.5 text-fg-secondary">
                <CashOutIcon aria-hidden className="size-glyph-sm" />
                Spendable gets{" "}
                <span className="font-semibold text-fg tabular-nums">
                  {formatMoney(currency, minor)}
                </span>
              </span>
              <span className="type-caption text-fg-muted tabular-nums">
                $1 = {formatMoney(currency, rate)}
              </span>
            </span>
          )
        }
      />
    </FlowScreen>
  );
}

export function cashOutRequest(order: CashOutOrder) {
  return {
    kind: "cash_out" as const,
    pocket: "kash" as const,
    title: "Spendable",
    detail: "From Kash ESP",
    party: { type: "self" as const },
    amount: { unit: "kash" as const, value: order.kash },
    rows: [
      ["Spendable gets", formatMoney(order.currency, order.minor)],
      ["Rate", `$1 = ${formatMoney(order.currency, order.rate)}`],
      ["Arrives", "In a few minutes"],
    ] as [string, string][],
  };
}
