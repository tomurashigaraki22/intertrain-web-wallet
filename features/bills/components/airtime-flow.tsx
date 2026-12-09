"use client";

import { ArrowRightIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Button } from "@/components/ui/button";
import { PartyMark } from "@/components/ui/party-mark";
import { formatMoney } from "@/lib/money";
import type { BillCode } from "../api/schema";
import { useAirtimeBill } from "../hooks/use-bills";
import { NETWORK_NAME, formatPhone, maskPhone } from "./networks";
import { PhoneStep, type PhoneChoice } from "./phone-step";

const MIN_KOBO = 5_000n;
const MAX_KOBO = 5_000_000n;
const PRESETS = [100, 200, 500, 1_000, 2_000, 5_000].map((naira) => ({
  label: `₦${naira.toLocaleString("en-NG")}`,
  value: String(naira),
}));

export type AirtimeOrder = {
  phone: string;
  network: PhoneChoice["network"];
  name: string | null;
  kobo: bigint;
  bill: BillCode;
};

// who and how much; the page hands the order to the payment flow
export function AirtimeFlow({
  availableKobo,
  onExit,
  onReview,
}: {
  availableKobo: bigint | null;
  onExit: () => void;
  onReview: (order: AirtimeOrder) => void;
}) {
  const [choice, setChoice] = useState<PhoneChoice | null>(null);
  const [isOnAmount, setIsOnAmount] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isWaiting, setIsWaiting] = useState(false);
  const bill = useAirtimeBill(isOnAmount && choice ? choice.network : null);

  if (!isOnAmount || !choice) {
    return (
      <PhoneStep
        title="Buy airtime"
        step={1}
        steps={3}
        initial={choice}
        onBack={onExit}
        onNext={(next) => {
          setChoice(next);
          setIsOnAmount(true);
        }}
      />
    );
  }

  const kobo = value ? BigInt(Math.round(Number(value) * 100)) : 0n;
  const submit = async () => {
    if (kobo < MIN_KOBO) return setError(`The smallest top-up is ${formatMoney("NGN", MIN_KOBO)}.`);
    if (kobo > MAX_KOBO) return setError(`The most at once is ${formatMoney("NGN", MAX_KOBO)}.`);
    if (availableKobo !== null && kobo > availableKobo) {
      return setError(`That's more than your Spend balance.`);
    }
    // the network lookup starts on this screen, so an early tap waits for it rather than refusing
    setIsWaiting(true);
    const ready = bill.data ? bill : await bill.refetch({ cancelRefetch: false });
    setIsWaiting(false);
    if (!ready.data)
      return setError(ready.error?.message ?? "We couldn't reach the network. Try again.");
    onReview({ ...choice, kobo, bill: ready.data });
  };

  return (
    <FlowScreen
      step={2}
      steps={3}
      onBack={() => setIsOnAmount(false)}
      title="How much airtime?"
      footer={
        <Button
          size="xl"
          className="w-full"
          iconEnd={<ArrowRightIcon aria-hidden />}
          isLoading={isWaiting}
          onClick={() => void submit()}
        >
          Review
        </Button>
      }
    >
      <button
        type="button"
        onClick={() => setIsOnAmount(false)}
        className="press mx-auto -mt-4 flex cursor-pointer items-center gap-2 rounded-pill bg-surface-default py-1.5 pr-3.5 pl-1.5 transition-[background-color,scale] hover:bg-surface-hover"
      >
        <PartyMark party={{ type: "brand", id: choice.network }} className="size-7" />
        <span className="type-label-sm tabular-nums">
          {choice.name ?? NETWORK_NAME[choice.network]} · {formatPhone(choice.phone)}
        </span>
        <span className="type-label-sm text-brand-text">Change</span>
      </button>
      <AmountPad
        symbol="₦"
        value={value}
        decimals={0}
        maxDigits={6}
        onChange={(next) => {
          setValue(next);
          setError(null);
        }}
        presets={PRESETS}
        error={error ?? (bill.isError ? bill.error.message : null)}
        hint={
          availableKobo === null ? null : (
            <span className="text-fg-muted">
              Spend balance{" "}
              <span className="font-medium text-fg tabular-nums">
                {formatMoney("NGN", availableKobo)}
              </span>
            </span>
          )
        }
      />
    </FlowScreen>
  );
}

export function airtimeRequest(order: AirtimeOrder) {
  return {
    kind: "airtime" as const,
    pocket: "spendable" as const,
    title: `${NETWORK_NAME[order.network]} airtime`,
    detail: maskPhone(order.phone),
    party: { type: "brand" as const, id: order.network },
    amount: { unit: "kobo" as const, value: order.kobo },
    rows: [
      ["Phone number", formatPhone(order.phone)],
      ["Network", NETWORK_NAME[order.network]],
    ] as [string, string][],
    target: {
      kind: "bill" as const,
      category: "airtime" as const,
      ...order.bill,
      customer: order.phone,
    },
  };
}
