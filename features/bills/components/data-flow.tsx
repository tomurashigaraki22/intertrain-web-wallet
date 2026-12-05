"use client";

import { SparklesIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PartyMark } from "@/components/ui/party-mark";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney, formatMoneyWhole } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { DataPlan } from "../api/schema";
import { useDataPlans } from "../hooks/use-bills";
import { NETWORK_NAME, formatPhone, maskPhone } from "./networks";
import { PhoneStep, type PhoneChoice } from "./phone-step";

const VALIDITY = ["Daily", "Weekly", "Monthly"] as const;

export type DataOrder = PhoneChoice & { plan: DataPlan };

export function DataFlow({
  availableKobo,
  onExit,
  onReview,
}: {
  availableKobo: bigint | null;
  onExit: () => void;
  onReview: (order: DataOrder) => void;
}) {
  const [choice, setChoice] = useState<PhoneChoice | null>(null);
  const [isOnPlans, setIsOnPlans] = useState(false);
  const [validity, setValidity] = useState<(typeof VALIDITY)[number]>("Monthly");
  const plans = useDataPlans(isOnPlans && choice ? choice.network : null);

  if (!isOnPlans || !choice) {
    return (
      <PhoneStep
        title="Buy data"
        step={1}
        steps={3}
        initial={choice}
        onBack={onExit}
        onNext={(next) => {
          setChoice(next);
          setIsOnPlans(true);
        }}
      />
    );
  }

  const shown = plans.data?.filter((plan) => plan.validity === validity) ?? [];

  return (
    <FlowScreen step={2} steps={3} onBack={() => setIsOnPlans(false)} title="Pick a plan">
      <button
        type="button"
        onClick={() => setIsOnPlans(false)}
        className="press -mt-4 flex w-fit cursor-pointer items-center gap-2 rounded-pill bg-surface-default py-1.5 pr-3.5 pl-1.5 transition-[background-color,scale] hover:bg-surface-hover"
      >
        <PartyMark party={{ type: "brand", id: choice.network }} className="size-7" />
        <span className="type-label-sm tabular-nums">
          {choice.name ?? NETWORK_NAME[choice.network]} · {formatPhone(choice.phone)}
        </span>
        <span className="type-label-sm text-brand-text">Change</span>
      </button>

      <div
        role="tablist"
        aria-label="How long it lasts"
        className="grid grid-cols-3 gap-1 rounded-pill bg-surface-default p-1"
      >
        {VALIDITY.map((option) => (
          <button
            key={option}
            role="tab"
            type="button"
            aria-selected={option === validity}
            onClick={() => setValidity(option)}
            className={cn(
              "h-9 cursor-pointer rounded-pill type-label-sm transition-[background-color,color]",
              option === validity
                ? "bg-surface-elevated text-fg shadow-raised"
                : "text-fg-muted hover:text-fg"
            )}
          >
            {option}
          </button>
        ))}
      </div>

      {plans.isPending ? (
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-32 rounded-card" />
          ))}
        </div>
      ) : plans.isError ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p className="type-body-sm text-fg-muted">
            We couldn&apos;t load {NETWORK_NAME[choice.network]} plans.
          </p>
          <Button variant="secondary" size="sm" onClick={() => void plans.refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {shown.map((plan) => {
            const isTooMuch = availableKobo !== null && plan.kobo > availableKobo;
            return (
              <li key={plan.id}>
                <button
                  type="button"
                  disabled={isTooMuch}
                  onClick={() => onReview({ ...choice, plan })}
                  className="press relative flex h-full w-full cursor-pointer flex-col items-start gap-3 rounded-card bg-surface-default p-4 text-left transition-[background-color,scale] hover:bg-surface-hover disabled:cursor-default disabled:opacity-disabled"
                >
                  {plan.isPopular && (
                    <Badge
                      tone="brand"
                      variant="filled"
                      size="xs"
                      icon={<SparklesIcon aria-hidden />}
                      className="absolute top-3 right-3"
                    >
                      Popular
                    </Badge>
                  )}
                  <span className="font-sans text-24 font-semibold tracking-tight">
                    {plan.size}
                  </span>
                  <span className="type-caption text-fg-muted">
                    {plan.days === 1 ? "1 day" : `${plan.days} days`}
                  </span>
                  <span className="mt-auto type-body font-medium tabular-nums">
                    {formatMoneyWhole("NGN", plan.kobo)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {availableKobo !== null && (
        <p className="text-center type-caption text-fg-muted">
          Spend balance {formatMoney("NGN", availableKobo)}. Plans you can&apos;t afford are greyed
          out.
        </p>
      )}
    </FlowScreen>
  );
}

export function dataRequest(order: DataOrder) {
  return {
    kind: "data" as const,
    pocket: "spendable" as const,
    title: `${NETWORK_NAME[order.network]} data, ${order.plan.size}`,
    detail: maskPhone(order.phone),
    party: { type: "brand" as const, id: order.network },
    amount: { unit: "kobo" as const, value: order.plan.kobo },
    rows: [
      ["Phone number", formatPhone(order.phone)],
      [
        "Plan",
        `${order.plan.size}, ${order.plan.days === 1 ? "1 day" : `${order.plan.days} days`}`,
      ],
    ] as [string, string][],
  };
}
