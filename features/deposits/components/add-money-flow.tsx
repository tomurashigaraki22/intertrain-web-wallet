"use client";

import { ArrowRightIcon, BankIcon, CardIcon, ConnectWalletIcon } from "@worldstreet/icons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatKash, formatMoney, nairaForDollars } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
  type CardDeposit,
  type CardDetails,
  type CardStep,
  type DepositPocket,
} from "../api/schema";
import {
  useCardCharge,
  useCardDeposit,
  useCardQuote,
  useDollarRate,
  useOnrampQuote,
} from "../hooks/use-deposits";
import { useSavedCards } from "../hooks/use-saved-cards";
import { openSavedCard, type CardOnFile } from "../lib/saved-cards";
import { CardOtpStep, CardPinStep } from "./card-auth";
import { CardForm, type CardChoice } from "./card-form";
import { CardStatus } from "./card-status";
import { KashAddressCard } from "./kash-address-card";

type Step = "method" | "amount" | "card" | "pin" | "otp" | "status" | "network";

// people pick dollars; the card is charged the naira at the Kash price plus the card fee
const PRESETS = [5, 10, 100, 500, 1_000, 5_000].map((dollars) => ({
  label: dollars >= 1_000 ? `$${dollars / 1_000}k` : `$${dollars}`,
  value: String(dollars),
}));
const MIN_DOLLARS = 5n;
// 1 Kash is 1 US dollar, in its 6 decimal base units
const KASH_PER_DOLLAR = 1_000_000n;

// a debit card into Spend or Kash, or Kash from another wallet; bank transfer waits for Phoenix
export function AddMoneyFlow({
  returnedDepositId,
  onExit,
  onDone,
}: {
  returnedDepositId?: string;
  onExit: () => void;
  onDone: () => void;
}) {
  const [step, setStep] = useState<Step>(returnedDepositId ? "status" : "method");
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pocket, setPocket] = useState<DepositPocket>("kash");
  const [depositId, setDepositId] = useState<string | null>(returnedDepositId ?? null);
  const [deposit, setDeposit] = useState<CardDeposit | undefined>();
  const [otpMessage, setOtpMessage] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const dollars = value ? BigInt(value) : 0n;
  const onAmount = step === "amount" || step === "card";
  const rate = useDollarRate(onAmount);
  // Kash gets a 1% cushion on the price so the exact Kash chosen still lands if the rate moves before the buy
  const price = rate.data && pocket === "kash" ? (rate.data * 101n + 99n) / 100n : rate.data;
  const kobo = price && dollars >= MIN_DOLLARS ? nairaForDollars(dollars, price) : 0n;
  const kashQuote = useOnrampQuote(onAmount && pocket === "kash" ? kobo : 0n);
  const cardQuote = useCardQuote(onAmount ? kobo : 0n);
  const isQuoteReady =
    cardQuote.data?.kobo === kobo && (pocket === "spend" || kashQuote.data?.kobo === kobo);
  const isQuoteFetching =
    rate.isFetching || cardQuote.isFetching || (pocket === "kash" && kashQuote.isFetching);
  const quoteError = rate.error ?? cardQuote.error ?? (pocket === "kash" ? kashQuote.error : null);
  const charge = useCardCharge();
  const amount = formatMoney("NGN", kobo);
  const savedCards = useSavedCards();
  // a new card to keep once the payment shows it was charged; never the CVV
  const toSave = useRef<CardOnFile | null>(null);
  const tracked = useCardDeposit(step === "status" ? depositId : null, deposit);
  const charged = tracked.data;
  const { save: saveCard } = savedCards;
  useEffect(() => {
    const card = toSave.current;
    if (!card || !charged) return;
    if (charged.state === "failed") toSave.current = null;
    if (!charged.isCharged && charged.state !== "delivered" && charged.state !== "review") return;
    toSave.current = null;
    void saveCard(card).catch(() =>
      setFailure("The payment went through, but this phone couldn't save the card.")
    );
  }, [charged, saveCard]);

  const follow = (next: CardStep) => {
    setFailure(null);
    if (next.next === "done") {
      setDepositId(next.deposit.depositId);
      setDeposit(next.deposit);
      setStep("status");
    } else if (next.next === "pin") {
      setDepositId(next.depositId);
      setStep("pin");
    } else if (next.next === "otp") {
      setDepositId(next.depositId);
      setOtpMessage(next.message);
      setStep("otp");
    } else {
      // the bank's 3D Secure page sends the person back to /add-money/?deposit=
      window.location.assign(next.url);
    }
  };
  const fail = (reason: unknown) =>
    setFailure(reason instanceof Error ? reason.message : "That didn't go through. Try again.");

  const payWith = async (choice: CardChoice) => {
    if (!cardQuote.data || !isQuoteReady) return;
    const quote = cardQuote.data;
    const kash = pocket === "kash" ? dollars * KASH_PER_DOLLAR : undefined;
    let card: CardDetails;
    if (choice.kind === "saved") {
      card = { ...(await openSavedCard(choice.id)), cvv: choice.cvv };
      toSave.current = null;
    } else {
      card = choice.card;
      toSave.current = choice.save
        ? { number: card.number, expiryMonth: card.expiryMonth, expiryYear: card.expiryYear }
        : null;
    }
    await charge.start({ pocket, quote, card, kash }).then(follow, fail);
  };

  // a card the bank stopped goes straight back to card details, keeping the amount
  const restart = (stopped?: CardDeposit) => {
    setDeposit(undefined);
    setDepositId(null);
    setFailure(
      stopped
        ? `${stopped.brand} •••• ${stopped.last4} is paused for today. Use a different card.`
        : null
    );
    setStep(stopped && kobo > 0n ? "card" : "amount");
  };

  if (step === "method") {
    return (
      <FlowScreen
        onBack={onExit}
        title="Add money"
        description="Into Spend, ready to pay bills and send, or into Kash."
      >
        <div className="flex flex-col gap-3">
          <MethodCard
            icon={<CardIcon aria-hidden className="size-icon-sm" />}
            title="Debit card"
            detail="Pay with any Nigerian Visa, Mastercard or Verve debit card."
            badge="Recommended"
            facts={["Lands in seconds", "Fee shown first"]}
            onPick={() => setStep("amount")}
          />
          <MethodCard
            icon={<BankIcon aria-hidden className="size-icon-sm" />}
            title="Bank transfer"
            detail="Phoenix Bank"
            facts={["Coming soon"]}
          />
          <MethodCard
            icon={<ConnectWalletIcon aria-hidden className="size-icon-sm" />}
            title="Kash from another wallet"
            detail="Send Kash (WSK) on Intertrain to your Kash address."
            facts={["Lands straight away", "No fee"]}
            onPick={() => setStep("network")}
          />
        </div>
      </FlowScreen>
    );
  }

  if (step === "amount") {
    const next = () => {
      if (dollars < MIN_DOLLARS) return setError(`Add at least $${MIN_DOLLARS}.`);
      if (!isQuoteReady) return;
      setFailure(null);
      setStep("card");
    };
    return (
      <FlowScreen
        step={1}
        steps={3}
        onBack={() => setStep("method")}
        title="How much?"
        footer={
          <Button
            size="xl"
            className="w-full"
            isLoading={dollars >= MIN_DOLLARS && isQuoteFetching && !isQuoteReady}
            iconEnd={<ArrowRightIcon aria-hidden />}
            onClick={next}
          >
            Continue to card details
          </Button>
        }
      >
        <PocketTabs
          value={pocket}
          onChange={(nextPocket) => {
            setPocket(nextPocket);
            setError(null);
          }}
        />
        <AmountPad
          symbol="$"
          value={value}
          decimals={0}
          maxDigits={6}
          onChange={(nextValue) => {
            setValue(nextValue);
            setError(null);
          }}
          presets={PRESETS}
          error={error}
          hint={
            dollars === 0n ? (
              <span className="text-fg-muted">Charged to your debit card in naira</span>
            ) : dollars < MIN_DOLLARS ? (
              <span className="text-fg-muted">{`Add at least $${MIN_DOLLARS}`}</span>
            ) : quoteError ? (
              <span className="text-error-text">{quoteError.message}</span>
            ) : cardQuote.data && (pocket === "spend" || kashQuote.data) ? (
              <span className="flex flex-col items-center gap-0.5">
                <span className="text-fg-secondary">
                  {pocket === "kash" ? (
                    <>
                      You get{" "}
                      <span className="font-semibold text-fg tabular-nums">
                        {formatKash(dollars * KASH_PER_DOLLAR)}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="font-semibold text-fg tabular-nums">
                        {formatMoney("USD", dollars * 100n)}
                      </span>{" "}
                      lands in Spend as {amount}
                    </>
                  )}
                </span>
                <span className="type-caption text-fg-muted tabular-nums">
                  You pay {formatMoney("NGN", cardQuote.data.total)} · card fee{" "}
                  {formatMoney("NGN", cardQuote.data.fee)}
                </span>
                {price && (
                  <span className="type-caption text-fg-muted tabular-nums">
                    {`$1 = ₦${(Number(price) / 100).toLocaleString("en-NG")}`}
                  </span>
                )}
              </span>
            ) : (
              <Skeleton className="mx-auto h-4 w-40" />
            )
          }
        />
      </FlowScreen>
    );
  }

  if (step === "card") {
    return (
      <CardForm
        amount={amount}
        total={formatMoney("NGN", cardQuote.data?.total ?? kobo)}
        pocketLabel={pocket === "kash" ? "Kash" : "Spend"}
        isPaying={charge.isPending}
        failure={failure}
        onBack={() => setStep("amount")}
        saved={savedCards.cards}
        onRemoveSaved={savedCards.remove}
        onSubmit={(choice) => void payWith(choice).catch(fail)}
      />
    );
  }

  if (step === "pin" && depositId) {
    return (
      <CardPinStep
        isBusy={charge.isPending}
        failure={failure}
        onBack={() => restart()}
        onSubmit={(pin) => charge.submitPin(depositId, pin).then(follow, fail)}
      />
    );
  }

  if (step === "otp" && depositId) {
    return (
      <CardOtpStep
        message={otpMessage}
        isBusy={charge.isPending}
        failure={failure}
        onBack={() => restart()}
        onSubmit={(otp) => charge.submitOtp(depositId, otp).then(follow, fail)}
      />
    );
  }

  if (step === "status" && depositId) {
    return <CardStatus depositId={depositId} initial={deposit} onRetry={restart} onDone={onDone} />;
  }

  if (step === "network") {
    return (
      <FlowScreen
        onBack={() => setStep("method")}
        title="Your Kash address"
        description="Send Kash (WSK) here from any Intertrain wallet. It lands in Kash ESP."
        footer={
          <Button size="xl" className="w-full" onClick={onDone}>
            Done
          </Button>
        }
      >
        <KashAddressCard />
      </FlowScreen>
    );
  }

  return null;
}

function MethodCard({
  icon,
  title,
  detail,
  badge,
  facts,
  onPick,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  badge?: string;
  facts: string[];
  // no onPick shows the method as not available yet
  onPick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPick}
      disabled={!onPick}
      className={cn(
        "flex w-full flex-col gap-4 rounded-dialog bg-surface-default p-5 text-left",
        onPick
          ? "press cursor-pointer transition-[background-color,scale] hover:bg-surface-hover"
          : "cursor-not-allowed text-fg-muted",
        badge && "ring-1 ring-brand-border ring-inset"
      )}
    >
      <span className="flex items-start justify-between gap-3">
        <span className="grid size-12 place-items-center rounded-pill bg-surface-elevated text-fg shadow-raised">
          {icon}
        </span>
        {badge && (
          <Badge tone="brand" variant="filled" size="sm">
            {badge}
          </Badge>
        )}
      </span>
      <span className="flex flex-col gap-1">
        <span className="type-heading-4">{title}</span>
        <span className="type-body-sm text-fg-muted">{detail}</span>
      </span>
      <span className="flex flex-wrap gap-1.5">
        {facts.map((fact) => (
          <Badge key={fact} variant="subtle" size="sm">
            {fact}
          </Badge>
        ))}
      </span>
    </button>
  );
}

const POCKET_LABELS: Record<DepositPocket, string> = { kash: "Into Kash ESP", spend: "Into Spend" };

function PocketTabs({
  value,
  onChange,
}: {
  value: DepositPocket;
  onChange: (pocket: DepositPocket) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Where it lands"
      className="grid grid-cols-2 gap-1 rounded-pill bg-surface-default p-1"
    >
      {(["kash", "spend"] as const).map((pocket) => (
        <button
          key={pocket}
          role="radio"
          type="button"
          aria-checked={pocket === value}
          onClick={() => onChange(pocket)}
          className={cn(
            "flex h-11 cursor-pointer items-center justify-center rounded-pill type-label transition-[background-color,color]",
            pocket === value
              ? "bg-surface-elevated text-fg shadow-raised"
              : "text-fg-muted hover:text-fg"
          )}
        >
          {POCKET_LABELS[pocket]}
        </button>
      ))}
    </div>
  );
}
