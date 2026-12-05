"use client";

import {
  ArrowRightIcon,
  BadgeCheckIcon,
  BankIcon,
  ChevronRightIcon,
  LockIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  TimerIcon,
} from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useApprove } from "@/hooks/use-approve";
import { formatKashDollars, formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { maxKashFor, type Offer, type PayMethod } from "../api/schema";
import { useCreateOrder, useOffers, usePayoutAccount } from "../hooks/use-p2p";
import { METHOD_LABEL } from "./format";
import { MerchantAvatar, MerchantSheet, presence } from "./merchant-sheet";

const KASH_UNIT = 1_000_000n;
type Unit = "usd" | "ngn";

// what was typed, as Kash base units, whichever currency it was typed in
function toKash(value: string, unit: Unit, rate: bigint) {
  const number = Number(value);
  if (!value || !Number.isFinite(number) || number <= 0) return 0n;
  const minor = BigInt(Math.round(number * 100));
  return unit === "usd" ? minor * 10_000n : (minor * KASH_UNIT) / rate;
}

export function TradeFlow({
  offerId,
  kashAvailable,
  onBack,
  onCreated,
}: {
  offerId: string | null;
  kashAvailable: bigint | null;
  onBack: () => void;
  onCreated: (orderId: string) => void;
}) {
  const buy = useOffers("buy");
  const sell = useOffers("sell");
  const offer = [...(buy.data ?? []), ...(sell.data ?? [])].find((item) => item.id === offerId);

  if (offer)
    return (
      <Trade offer={offer} kashAvailable={kashAvailable} onBack={onBack} onCreated={onCreated} />
    );

  const isLoading = buy.isPending || sell.isPending;
  return (
    <FlowScreen onBack={onBack} title={isLoading ? "Opening offer" : "Offer not found"}>
      {isLoading ? (
        <div role="status" className="flex flex-col gap-3">
          <span className="sr-only">Loading the offer</span>
          <Skeleton className="h-16 rounded-dialog" />
          <Skeleton className="h-64 rounded-dialog" />
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3">
          <p className="type-body text-fg-muted">
            This offer has closed or the market didn&apos;t load.
          </p>
          <Button variant="secondary" iconStart={<RefreshCwIcon aria-hidden />} onClick={onBack}>
            Back to the market
          </Button>
        </div>
      )}
    </FlowScreen>
  );
}

function Trade({
  offer,
  kashAvailable,
  onBack,
  onCreated,
}: {
  offer: Offer;
  kashAvailable: bigint | null;
  onBack: () => void;
  onCreated: (orderId: string) => void;
}) {
  const approve = useApprove();
  const create = useCreateOrder();
  const [unit, setUnit] = useState<Unit>("usd");
  const [value, setValue] = useState("");
  const [method, setMethod] = useState<PayMethod>(offer.methods[0] ?? "bank");
  const [error, setError] = useState<string | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const payout = usePayoutAccount();
  const isBuy = offer.side === "buy";
  const max = maxKashFor(offer);
  const kash = toKash(value, unit, offer.rate);
  const naira = (kash * offer.rate) / KASH_UNIT;

  const check = () => {
    if (kash === 0n) return "Enter an amount.";
    if (kash < offer.minKash)
      return `The smallest order here is ${formatKashDollars(offer.minKash)}.`;
    if (kash > max) return `The largest order here is ${formatKashDollars(max)}.`;
    if (!isBuy && kashAvailable !== null && kash > kashAvailable)
      return "That's more than your Kash ESP balance.";
    return null;
  };

  const submit = async () => {
    const problem = check();
    if (problem) return setError(problem);
    let approval = null;
    if (!isBuy) {
      approval = await approve({
        title: `Sell Kash to ${offer.merchant.name}`,
        amount: formatKashDollars(kash),
      });
      if (!approval) return;
    }
    create.mutate(
      { input: { offerId: offer.id, kash, method }, approval },
      { onSuccess: (order) => onCreated(order.id), onError: (failure) => setError(failure.message) }
    );
  };

  return (
    <FlowScreen
      onBack={onBack}
      title={isBuy ? "How much Kash?" : "How much are you selling?"}
      footer={
        <>
          <p className="flex items-center justify-center gap-1.5 type-caption text-fg-muted">
            <ShieldCheckIcon aria-hidden className="size-glyph-sm text-brand-text" />
            {isBuy
              ? "Their Kash is locked in escrow for you."
              : "Your Kash goes into escrow until you release it."}
          </p>
          <Button
            size="xl"
            className="w-full"
            isLoading={create.isPending}
            iconStart={isBuy ? undefined : <LockIcon aria-hidden />}
            iconEnd={isBuy ? <ArrowRightIcon aria-hidden /> : undefined}
            onClick={() => void submit()}
          >
            {isBuy ? "Open order" : "Approve and open order"}
          </Button>
        </>
      }
    >
      <div className="-mt-4 flex items-center gap-3 rounded-dialog bg-surface-default p-3">
        <button
          type="button"
          onClick={() => setIsProfileOpen(true)}
          aria-label={`See ${offer.merchant.name}'s profile`}
          className="press -m-1 flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-card p-1 text-left transition-[background-color,scale] hover:bg-surface-hover"
        >
          <MerchantAvatar merchant={offer.merchant} className="size-10" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="flex items-center gap-1 type-body-sm font-medium">
              <span className="truncate">{offer.merchant.name}</span>
              {offer.merchant.isVerified && (
                <BadgeCheckIcon
                  aria-label="Verified merchant"
                  className="size-glyph-sm shrink-0 text-brand-text"
                />
              )}
              <ChevronRightIcon aria-hidden className="size-glyph-xs shrink-0 text-fg-muted" />
            </span>
            <span className="truncate type-caption text-fg-muted tabular-nums">
              {formatMoney("NGN", offer.rate)} per $1 · {presence(offer.merchant)}
            </span>
          </span>
        </button>
        <div
          role="radiogroup"
          aria-label="Type the amount in"
          className="flex shrink-0 gap-1 rounded-pill bg-surface-hover p-1"
        >
          {(["usd", "ngn"] as Unit[]).map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={unit === option}
              onClick={() => {
                setUnit(option);
                setValue("");
                setError(null);
              }}
              className={cn(
                "h-7 cursor-pointer rounded-pill px-2.5 type-caption font-semibold transition-[background-color,color]",
                unit === option ? "bg-surface-elevated text-fg shadow-raised" : "text-fg-muted"
              )}
            >
              {option === "usd" ? "$" : "₦"}
            </button>
          ))}
        </div>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 type-label text-fg-secondary">
          {isBuy ? "You'll pay with" : "You'll be paid by"}
        </legend>
        <div className="flex flex-wrap gap-2">
          {offer.methods.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={method === option}
              onClick={() => setMethod(option)}
              className={cn(
                "press h-10 cursor-pointer rounded-pill px-4 type-label-sm transition-[background-color,color,scale]",
                method === option
                  ? "bg-brand-bg-subtle text-brand-text ring-1 ring-brand-border ring-inset"
                  : "bg-surface-hover text-fg hover:bg-surface-strong"
              )}
            >
              {METHOD_LABEL[option]}
            </button>
          ))}
        </div>
        {offer.terms && (
          <p className="pt-1 type-caption text-fg-muted">
            {offer.merchant.name.split(" ")[0]}&apos;s terms: &ldquo;{offer.terms}&rdquo;
          </p>
        )}
      </fieldset>

      <ul className="flex flex-col gap-2 rounded-dialog bg-surface-default p-4 type-body-sm text-fg-secondary">
        <li className="flex items-center justify-between gap-3">
          <span>Order limits</span>
          <span className="font-medium text-fg tabular-nums">
            {formatKashDollars(offer.minKash)} to {formatKashDollars(max)}
          </span>
        </li>
        {isBuy ? (
          <li className="flex items-start gap-2 border-t border-line-subtle pt-2">
            <TimerIcon aria-hidden className="mt-0.5 size-glyph-sm shrink-0 text-fg-muted" />
            You&apos;ll have 15 minutes to pay. Kash usually arrives within{" "}
            {offer.merchant.releaseMinutes} minutes of paying.
          </li>
        ) : (
          <li className="flex items-start gap-2 border-t border-line-subtle pt-2">
            <BankIcon aria-hidden className="mt-0.5 size-glyph-sm shrink-0 text-fg-muted" />
            {payout.data
              ? `${offer.merchant.name.split(" ")[0]} pays your ${payout.data.bank} account ending ${payout.data.accountNumber.slice(-4)}, in ${payout.data.accountName}'s name.`
              : "We'll share your payout account with the buyer."}
          </li>
        )}
        <li className="flex items-center justify-between gap-3 border-t border-line-subtle pt-2">
          <span>Kash fee</span>
          <span className="font-medium text-success-text">Free</span>
        </li>
      </ul>

      <AmountPad
        symbol={unit === "usd" ? "$" : "₦"}
        value={value}
        decimals={unit === "usd" ? 2 : 0}
        onChange={(next) => {
          setValue(next);
          setError(null);
        }}
        error={error}
        hint={
          <span className="flex flex-col items-center gap-0.5 text-fg-muted">
            <span>
              {isBuy ? "You pay " : "You receive "}
              <span className="font-medium text-fg tabular-nums">{formatMoney("NGN", naira)}</span>
              {" for "}
              <span className="font-medium text-fg tabular-nums">{formatKashDollars(kash)}</span>
            </span>
            {!isBuy && kashAvailable !== null && (
              <span className="type-caption">Kash ESP {formatKashDollars(kashAvailable)}</span>
            )}
          </span>
        }
      />

      <MerchantSheet
        merchant={offer.merchant}
        isOpen={isProfileOpen}
        onOpenChange={setIsProfileOpen}
      />
    </FlowScreen>
  );
}
