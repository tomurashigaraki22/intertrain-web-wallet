"use client";

import { ArrowRightIcon, CheckIcon } from "@worldstreet/icons";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/money";
import { ease } from "@/lib/motion-tokens";
import { ONRAMP_MIN_KOBO, type OfferingGift } from "../api/schema";
import { useCreateGift, useMarkGiftPaid } from "../hooks/use-deposits";
import { AccountCard } from "./account-card";

type Step = "amount" | "from" | "account" | "thanks";

const PRESETS = [2_000, 5_000, 10_000, 20_000, 50_000, 100_000].map((naira) => ({
  label: `₦${naira.toLocaleString("en-NG")}`,
  value: String(naira),
}));

export function GiveFlow() {
  const [step, setStep] = useState<Step>("amount");
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [gift, setGift] = useState<OfferingGift | null>(null);
  const create = useCreateGift();
  const paid = useMarkGiftPaid();
  const kobo = value ? BigInt(value) * 100n : 0n;

  const restart = () => {
    setStep("amount");
    setValue("");
    setName("");
    setNote("");
    setGift(null);
    create.reset();
    paid.reset();
  };

  if (step === "amount") {
    const next = () => {
      if (kobo === 0n) return setError("Enter an amount first.");
      if (kobo < ONRAMP_MIN_KOBO)
        return setError(`Give at least ${formatMoney("NGN", ONRAMP_MIN_KOBO)}.`);
      setStep("from");
    };
    return (
      <FlowScreen
        step={1}
        steps={3}
        title="Give an offering"
        footer={
          <Button
            size="xl"
            className="w-full"
            iconEnd={<ArrowRightIcon aria-hidden />}
            onClick={next}
          >
            Continue
          </Button>
        }
      >
        <AmountPad
          symbol="₦"
          value={value}
          decimals={0}
          maxDigits={9}
          onChange={(typed) => {
            setValue(typed);
            setError(null);
          }}
          presets={PRESETS}
          error={error}
          hint={<span className="text-fg-muted">From any Nigerian bank app</span>}
        />
      </FlowScreen>
    );
  }

  if (step === "from") {
    const submit = () =>
      create.mutate(
        { kobo, name, note },
        {
          onSuccess: (created) => {
            setGift(created);
            setStep("account");
          },
        }
      );
    return (
      <FlowScreen
        step={2}
        steps={3}
        onBack={() => setStep("amount")}
        title="Who's it from?"
        description="Both are optional. Leave them empty to give quietly."
        footer={
          <div className="flex flex-col gap-3">
            {create.isError && (
              <p role="alert" className="text-center type-body-sm text-error-text">
                {create.error.message}
              </p>
            )}
            <Button
              size="xl"
              className="w-full"
              isLoading={create.isPending}
              iconEnd={<ArrowRightIcon aria-hidden />}
              onClick={submit}
            >
              Get account details
            </Button>
          </div>
        }
      >
        <label className="flex flex-col gap-2">
          <span className="type-label text-fg-secondary">Your name</span>
          <Input
            autoComplete="name"
            placeholder="Optional"
            maxLength={60}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="h-control-lg"
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="type-label text-fg-secondary">Note</span>
          <Input
            autoComplete="off"
            placeholder="Thanksgiving, tithe, building fund"
            maxLength={140}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className="h-control-lg"
          />
        </label>
      </FlowScreen>
    );
  }

  if (step === "account" && gift) {
    const until = new Intl.DateTimeFormat("en-NG", { hour: "2-digit", minute: "2-digit" }).format(
      new Date(gift.expiresAt)
    );
    return (
      <FlowScreen
        step={3}
        steps={3}
        onBack={() => setStep("from")}
        title="Send it to this account"
        description={`This account is for this offering only. Send by ${until}.`}
        footer={
          <div className="flex flex-col gap-3">
            {paid.isError && (
              <p role="alert" className="text-center type-body-sm text-error-text">
                {paid.error.message}
              </p>
            )}
            <Button
              size="xl"
              className="w-full"
              isLoading={paid.isPending}
              iconStart={<CheckIcon aria-hidden />}
              onClick={() => paid.mutate(gift.giftId, { onSuccess: () => setStep("thanks") })}
            >
              I&apos;ve paid
            </Button>
          </div>
        }
      >
        <div className="-mt-2 flex flex-col items-center gap-1 text-center">
          <span className="type-caption text-fg-muted">Transfer exactly</span>
          <span className="font-sans text-40 font-light tracking-tighter tabular-nums">
            {formatMoney("NGN", gift.kobo)}
          </span>
        </div>
        <AccountCard account={gift.account} kobo={gift.kobo} shareTitle="Offering account" />
      </FlowScreen>
    );
  }

  if (step === "thanks" && gift) return <Thanks gift={gift} onAgain={restart} />;

  return null;
}

function Thanks({ gift, onAgain }: { gift: OfferingGift; onAgain: () => void }) {
  const reduced = useReducedMotion() ?? false;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-phone flex-col bg-canvas px-6 pt-[max(env(safe-area-inset-top),2.5rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)] text-fg">
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <motion.span
          initial={reduced ? false : { scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", visualDuration: 0.45, bounce: 0.45 }}
          className="grid size-24 place-items-center rounded-pill bg-success-solid text-success-on-solid"
        >
          <svg viewBox="0 0 24 24" aria-hidden className="size-12" fill="none">
            <motion.path
              d="M5 12.5l4.5 4.5L19 7.5"
              stroke="currentColor"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={reduced ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.45, ease: ease.inOut, delay: 0.25 }}
            />
          </svg>
        </motion.span>
        <motion.div
          initial={reduced ? false : { y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4, ease: ease.standard, delay: 0.45 }}
          className="flex flex-col items-center gap-2"
        >
          <h1 className="type-heading-2" role="status">
            Thank you
          </h1>
          <p className="max-w-xs type-body text-fg-muted">
            We&apos;ll receive your offering of{" "}
            <span className="font-semibold text-fg tabular-nums">
              {formatMoney("NGN", gift.kobo)}
            </span>{" "}
            once it lands.
          </p>
        </motion.div>
      </div>
      <Button variant="secondary" size="xl" className="w-full" onClick={onAgain}>
        Give again
      </Button>
    </main>
  );
}
