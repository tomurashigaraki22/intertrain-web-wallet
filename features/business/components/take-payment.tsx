"use client";

import { CheckIcon, ContactlessIcon } from "@worldstreet/icons";
import { useRef, useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Button } from "@/components/ui/button";
import { PinPad } from "@/components/ui/pin-pad";
import { baseUnits } from "@/lib/card-pin";
import { canReadTaps, readTap, TapRefused, type CardTap } from "@/lib/card-tap";
import { TapRefusedPrompt } from "@/components/ui/tap-refused-prompt";
import { formatKash } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Charge } from "../api/schema";
import { useBusinesses, useCharge } from "../hooks/use-business";
import { Failed, Loading } from "./states";

type Step = "amount" | "tap" | "pin" | "done";

export function TakePayment({ tillId, onBack }: { tillId: string; onBack: () => void }) {
  const list = useBusinesses();
  const till = list.data?.tills.find((t) => t.terminalId === tillId);

  if (list.isPending) {
    return (
      <FlowScreen title="Take a payment" onBack={onBack}>
        <Loading label="Loading this phone" />
      </FlowScreen>
    );
  }
  if (list.isError) {
    return (
      <FlowScreen title="Take a payment" onBack={onBack}>
        <Failed
          title="We couldn't load this phone"
          message={list.error.message}
          onRetry={() => void list.refetch()}
        />
      </FlowScreen>
    );
  }
  if (!till) {
    return (
      <FlowScreen
        title="This phone isn't paired"
        description="Ask the business owner for a new pairing code."
        onBack={onBack}
      />
    );
  }
  return <Register till={till} onBack={onBack} />;
}

function Register({
  till,
  onBack,
}: {
  till: {
    terminalId: string;
    label: string;
    merchantName: string;
    purposes: { slug: string; label: string }[];
  };
  onBack: () => void;
}) {
  const charge = useCharge();
  const [step, setStep] = useState<Step>("amount");
  const [value, setValue] = useState("");
  const [purpose, setPurpose] = useState(till.purposes[0]?.slug ?? "");
  const [tap, setTap] = useState<CardTap | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [refusal, setRefusal] = useState<TapRefused | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [paid, setPaid] = useState<Charge | null>(null);
  const abort = useRef<AbortController | null>(null);
  const amount = value ? BigInt(baseUnits(value)) : 0n;
  const label = till.purposes.find((p) => p.slug === purpose)?.label ?? "";

  const restart = () => {
    abort.current?.abort();
    setStep("amount");
    setValue("");
    setTap(null);
    setPin("");
    setError(null);
    setRefusal(null);
    setPaid(null);
    charge.reset();
  };
  const scan = async () => {
    setError(null);
    setRefusal(null);
    charge.reset();
    setIsReading(true);
    abort.current = new AbortController();
    try {
      setTap(await readTap(abort.current.signal));
      setStep("pin");
    } catch (failure) {
      if (failure instanceof TapRefused) setRefusal(failure);
      else
        setError(failure instanceof Error ? failure.message : "Couldn't read the card. Tap again.");
    } finally {
      setIsReading(false);
    }
  };

  if (step === "done" && paid) {
    return (
      <FlowScreen
        title="Paid"
        description={`${formatKash(BigInt(baseUnits(paid.amount)))} for ${label}${paid.card ? ` from card ${paid.card.slice(-4)}` : ""}.`}
        onBack={onBack}
        footer={
          <Button size="xl" onClick={restart}>
            Next payment
          </Button>
        }
      >
        <span className="grid size-16 place-items-center self-center rounded-pill bg-success-bg-subtle text-success-text">
          <CheckIcon aria-hidden className="size-icon-md" />
        </span>
      </FlowScreen>
    );
  }

  if (step === "pin" && tap) {
    return (
      <FlowScreen
        title={`${formatKash(amount)} for ${label}`}
        description="Hand the phone to the card holder to enter their PIN."
        onBack={restart}
      >
        <PinPad
          label="Card PIN"
          value={pin}
          isBusy={charge.isPending}
          error={charge.isError ? charge.error.message : null}
          onChange={(next) => {
            setPin(next);
            if (next.length < 4) return;
            charge.mutate(
              { tillId: till.terminalId, amount: value, purpose, tap, pin: next },
              {
                onSuccess: (result) => {
                  setPaid(result);
                  setStep("done");
                },
                // a tap works once, so any failure needs the card again
                onError: (failure) => {
                  setPin("");
                  setTap(null);
                  setStep("tap");
                  setError(failure.message);
                },
              }
            );
          }}
        />
      </FlowScreen>
    );
  }

  if (step === "tap") {
    return (
      <FlowScreen
        title={`${formatKash(amount)} for ${label}`}
        description="Ask them to hold their Kash Card against the back of this phone."
        onBack={() => {
          abort.current?.abort();
          setStep("amount");
        }}
        footer={
          canReadTaps() &&
          !refusal && (
            <Button size="xl" isLoading={isReading} onClick={() => void scan()}>
              {isReading ? "Tap the card now" : "Start reading"}
            </Button>
          )
        }
      >
        <ContactlessIcon aria-hidden className="size-icon-xl self-center text-fg-muted" />
        {!canReadTaps() && (
          <p className="rounded-card bg-surface-default px-4 py-4 type-body-sm text-fg-secondary">
            This phone can&apos;t read cards here. Update the Kash app, or open Kash in Chrome on an
            Android phone.
          </p>
        )}
        {error && <p className="text-center type-body-sm text-error-text">{error}</p>}
        {refusal && <TapRefusedPrompt refusal={refusal} onRetry={() => void scan()} />}
      </FlowScreen>
    );
  }

  return (
    <FlowScreen
      title={till.merchantName}
      description={till.label}
      onBack={onBack}
      footer={
        <Button size="xl" disabled={amount === 0n || !purpose} onClick={() => setStep("tap")}>
          Charge {amount > 0n ? formatKash(amount) : ""}
        </Button>
      }
    >
      {till.purposes.length > 1 && (
        <div role="radiogroup" aria-label="Purpose" className="flex flex-wrap gap-2">
          {till.purposes.map((p) => (
            <Button
              key={p.slug}
              role="radio"
              aria-checked={purpose === p.slug}
              variant={purpose === p.slug ? "default" : "secondary"}
              className={cn(purpose === p.slug && "font-semibold")}
              onClick={() => setPurpose(p.slug)}
            >
              {p.label}
            </Button>
          ))}
        </div>
      )}
      <AmountPad unit="Kash" value={value} onChange={setValue} maxDigits={7} />
    </FlowScreen>
  );
}
