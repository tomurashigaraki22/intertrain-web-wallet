"use client";

import { ArrowDownIcon, ArrowRightIcon, CashOutIcon } from "@worldstreet/icons";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Button } from "@/components/ui/button";
import { dollarsToKash, formatKashDollars, formatMoney, kashToMinor } from "@/lib/money";
import { useState } from "react";

const MIN_KASH = dollarsToKash(1);

export type CashOutOrder = { kash: bigint; kobo: bigint; rate: bigint };

function Pocket({ label, value, isTo }: { label: string; value: string; isTo?: boolean }) {
  return (
    <div
      className={
        isTo
          ? "rounded-card bg-surface-default px-4 py-3"
          : "rounded-card hero-surface px-4 py-3 text-hero-fg"
      }
    >
      <p className={isTo ? "type-caption text-fg-muted" : "type-caption text-hero-muted"}>
        {label}
      </p>
      <p className="type-body font-medium tabular-nums">{value}</p>
    </div>
  );
}

// Kash ESP into Spendable naira: the off-ramp; the page runs review and approval
export function CashOutFlow({
  availableKash,
  rate,
  onExit,
  onReview,
}: {
  availableKash: bigint | null;
  // kobo per 1 Kash
  rate: bigint | null;
  onExit: () => void;
  onReview: (order: CashOutOrder) => void;
}) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const kash = value ? dollarsToKash(Number(value)) : 0n;
  const kobo = rate ? kashToMinor(kash, rate) : 0n;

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
    onReview({ kash, kobo, rate });
  };

  return (
    <FlowScreen
      step={1}
      steps={2}
      onBack={onExit}
      title="Cash out to Spendable"
      description="Turn Kash into naira for transfers, airtime and bills."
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
      <div className="-mt-2 flex flex-col gap-1.5">
        <Pocket
          label="From Kash ESP"
          value={availableKash === null ? "…" : `${formatKashDollars(availableKash)} available`}
        />
        <span className="z-1 -my-4 grid size-8 place-items-center self-center rounded-pill bg-surface-elevated text-fg shadow-raised">
          <ArrowDownIcon aria-hidden className="size-glyph-sm" />
        </span>
        <Pocket label="To Spendable" value="Naira, ready to spend" isTo />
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
                  {formatMoney("NGN", kobo)}
                </span>
              </span>
              <span className="type-caption text-fg-muted tabular-nums">
                $1 = {formatMoney("NGN", rate)}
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
      ["Spendable gets", formatMoney("NGN", order.kobo)],
      ["Rate", `$1 = ${formatMoney("NGN", order.rate)}`],
      ["Arrives", "In a few minutes"],
    ] as [string, string][],
  };
}
