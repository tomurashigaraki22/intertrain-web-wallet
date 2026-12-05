"use client";

import { ArrowRightIcon, CheckIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PartyMark } from "@/components/ui/party-mark";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { networks, type Network } from "../api/schema";
import { useRecentNumbers } from "../hooks/use-bills";
import { NETWORK_NAME, detectNetwork, formatPhone } from "./networks";

export type PhoneChoice = { phone: string; network: Network; name: string | null };

export function PhoneStep({
  title,
  step,
  steps,
  initial,
  onBack,
  onNext,
}: {
  title: string;
  step: number;
  steps: number;
  initial: PhoneChoice | null;
  onBack: () => void;
  onNext: (choice: PhoneChoice) => void;
}) {
  const recents = useRecentNumbers();
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [picked, setPicked] = useState<Network | null>(initial?.network ?? null);
  const [hasTried, setHasTried] = useState(false);
  const detected = detectNetwork(phone);
  const network = picked ?? detected;
  const isComplete = /^0\d{10}$/.test(phone);
  const error = !hasTried
    ? null
    : !isComplete
      ? "Enter an 11-digit number that starts with 0."
      : !network
        ? "Pick the network for this number."
        : null;

  const next = (choice?: PhoneChoice) => {
    if (choice) return onNext(choice);
    setHasTried(true);
    if (isComplete && network) {
      const saved = recents.data?.find((recent) => recent.phone === phone);
      onNext({ phone, network, name: saved?.name ?? null });
    }
  };

  return (
    <FlowScreen
      step={step}
      steps={steps}
      onBack={onBack}
      title={title}
      description="Paid from your Spendable balance. Arrives in seconds."
      footer={
        <Button
          size="xl"
          className="w-full"
          iconEnd={<ArrowRightIcon aria-hidden />}
          onClick={() => next()}
        >
          Continue
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-2">
          <span className="type-label text-fg-secondary">Phone number</span>
          <Input
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="0803 123 4567"
            value={formatPhone(phone)}
            onChange={(event) => {
              const digits = event.target.value.replace(/\D/g, "").slice(0, 11);
              setPhone(digits);
              setPicked(null);
              setHasTried(false);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby="phone-hint"
            className="h-control-lg font-sans text-18 tracking-wide tabular-nums"
          />
          <span
            id="phone-hint"
            aria-live="polite"
            className={error ? "type-body-sm text-error-text" : "type-body-sm text-fg-muted"}
          >
            {error ??
              (detected && !picked
                ? `Looks like ${NETWORK_NAME[detected]}. Change it below if the number was ported.`
                : "We'll work out the network from the number.")}
          </span>
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 type-label text-fg-secondary">Network</legend>
          <div className="grid grid-cols-4 gap-2">
            {networks.map((option) => {
              const isChosen = option === network;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={isChosen}
                  onClick={() => setPicked(option)}
                  className={cn(
                    "press relative flex cursor-pointer flex-col items-center gap-1.5 rounded-card py-3 transition-[background-color,scale,box-shadow]",
                    isChosen
                      ? "bg-brand-bg-subtle ring-1 ring-brand-border ring-inset"
                      : "bg-surface-default hover:bg-surface-hover"
                  )}
                >
                  <PartyMark party={{ type: "brand", id: option }} className="size-9" />
                  <span className="type-caption font-medium">{NETWORK_NAME[option]}</span>
                  {isChosen && (
                    <span className="absolute top-1.5 right-1.5 grid size-4 place-items-center rounded-pill bg-brand-solid text-brand-on-solid">
                      <CheckIcon aria-hidden className="size-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>

      <section aria-labelledby="recent-numbers" className="flex flex-col gap-2">
        <h2 id="recent-numbers" className="type-label text-fg-secondary">
          Recent
        </h2>
        {recents.isPending ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
        ) : recents.isError ? (
          <p className="type-body-sm text-fg-muted">
            Recent numbers didn&apos;t load. Type the number instead.
          </p>
        ) : recents.data.length === 0 ? (
          <p className="type-body-sm text-fg-muted">Numbers you top up will show here.</p>
        ) : (
          <ul className="flex flex-col rounded-dialog bg-surface-default px-2 py-1">
            {recents.data.map((recent) => (
              <li key={recent.phone}>
                <button
                  type="button"
                  onClick={() =>
                    next({ phone: recent.phone, network: recent.network, name: recent.name })
                  }
                  className="press flex w-full cursor-pointer items-center gap-3 rounded-card px-2 py-2.5 text-left transition-[background-color,scale] hover:bg-surface-hover"
                >
                  <PartyMark party={{ type: "brand", id: recent.network }} className="size-10" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate type-body font-medium">{recent.name}</span>
                    <span className="type-caption text-fg-muted tabular-nums">
                      {formatPhone(recent.phone)}
                    </span>
                  </span>
                  <ArrowRightIcon aria-hidden className="size-glyph-sm text-fg-muted" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </FlowScreen>
  );
}
