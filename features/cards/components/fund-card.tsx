"use client";

import { ArrowRightIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Button } from "@/components/ui/button";
import { KashCardArt } from "@/components/ui/kash-card-art";
import { dollarsToKash, formatKashDollars } from "@/lib/money";
import type { Card } from "../api/schema";

const MIN = dollarsToKash(1);
const PRESETS = [10, 25, 50, 100, 250, 500].map((dollars) => ({
  label: `$${dollars}`,
  value: String(dollars),
}));

// how much to move from Kash ESP onto the card
export function FundCard({
  card,
  availableKash,
  onExit,
  onReview,
}: {
  card: Card;
  availableKash: bigint | null;
  onExit: () => void;
  onReview: (amount: bigint) => void;
}) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const amount = value ? dollarsToKash(Number(value)) : 0n;

  const submit = () => {
    if (amount < MIN) return setError(`The smallest top-up is ${formatKashDollars(MIN)}.`);
    if (availableKash !== null && amount > availableKash) {
      return setError("That's more than you have in Kash ESP.");
    }
    onReview(amount);
  };

  return (
    <FlowScreen
      onBack={onExit}
      title="Fund your card"
      footer={
        <Button
          size="xl"
          className="w-full"
          iconEnd={<ArrowRightIcon aria-hidden />}
          onClick={submit}
        >
          Review
        </Button>
      }
    >
      <div className="-mt-4 flex items-center gap-3 rounded-pill bg-surface-default py-1.5 pr-4 pl-1.5">
        <KashCardArt
          kind={card.kind === "virtual" ? "Virtual" : "Physical"}
          last4={card.last4}
          className="w-14 shrink-0 rounded-sm"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate type-label-sm">Kash Card •••• {card.last4}</span>
          <span className="type-caption text-fg-muted tabular-nums">
            Balance {formatKashDollars(card.balance)}
          </span>
        </span>
      </div>
      <AmountPad
        symbol="$"
        value={value}
        onChange={(next) => {
          setValue(next);
          setError(null);
        }}
        decimals={2}
        maxDigits={6}
        presets={PRESETS}
        error={error}
        hint={
          availableKash === null ? null : (
            <span className="text-fg-muted">
              Kash ESP{" "}
              <span className="font-medium text-fg tabular-nums">
                {formatKashDollars(availableKash)}
              </span>
            </span>
          )
        }
      />
    </FlowScreen>
  );
}

// the payment requests the pages hand to the shared payment flow
export function fundRequest(card: Card, amount: bigint) {
  return {
    kind: "card" as const,
    pocket: "kash" as const,
    title: "Kash Card",
    detail: `Top-up •••• ${card.last4}`,
    party: { type: "self" as const },
    amount: { unit: "kash" as const, value: amount },
    rows: [
      ["Card", `${card.kind === "virtual" ? "Virtual" : "Physical"} •••• ${card.last4}`],
      ["Arrives", "Instantly"],
    ] as [string, string][],
  };
}
