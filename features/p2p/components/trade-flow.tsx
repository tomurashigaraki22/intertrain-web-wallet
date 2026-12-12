"use client";

import {
  ArrowRightIcon,
  BadgeCheckIcon,
  BankIcon,
  ChevronRightIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  TimerIcon,
} from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { espeesForNaira, formatEspees, formatMoney, nairaForEspees } from "@/lib/money";
import { cn } from "@/lib/utils";
import { maxEspeesFor, type Offer, type PayMethod } from "../api/schema";
import { useCreateOrder, useOffers, useP2pProfile } from "../hooks/use-p2p";
import { METHOD_LABEL, espeesWhole } from "./format";
import { MerchantAvatar, MerchantSheet, presence } from "./merchant-sheet";
import { SetupSheet } from "./setup-sheet";

type Unit = "espees" | "ngn";

// what was typed, as Espees in hundredths, whichever currency it was typed in
function toEspees(value: string, unit: Unit, rate: bigint) {
  const number = Number(value);
  if (!value || !Number.isFinite(number) || number <= 0) return 0n;
  const minor = BigInt(Math.round(number * 100));
  return unit === "espees" ? minor : espeesForNaira(minor, rate);
}

export function TradeFlow({
  offerId,
  onBack,
  onCreated,
}: {
  offerId: string | null;
  onBack: () => void;
  onCreated: (orderId: string) => void;
}) {
  const buy = useOffers("buy");
  const sell = useOffers("sell");
  const offer = [...(buy.data ?? []), ...(sell.data ?? [])].find((item) => item.id === offerId);

  if (offer) return <Trade offer={offer} onBack={onBack} onCreated={onCreated} />;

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
  onBack,
  onCreated,
}: {
  offer: Offer;
  onBack: () => void;
  onCreated: (orderId: string) => void;
}) {
  const create = useCreateOrder();
  const [unit, setUnit] = useState<Unit>("espees");
  const [value, setValue] = useState("");
  const method: PayMethod = offer.methods[0] ?? "bank";
  const [error, setError] = useState<string | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const profile = useP2pProfile();
  const isBuy = offer.side === "buy";
  const max = maxEspeesFor(offer);
  const espees = toEspees(value, unit, offer.rate);
  const naira = nairaForEspees(espees, offer.rate);
  const payout = profile.data?.bank ?? null;
  const isSetUp =
    profile.data !== undefined && Boolean(profile.data.espeesWallet) && (isBuy || Boolean(payout));

  const check = () => {
    if (espees === 0n) return "Enter an amount.";
    if (espees < offer.minEspees)
      return `The smallest order here is ${formatEspees(offer.minEspees)}.`;
    if (espees > max) return `The largest order here is ${formatEspees(max)}.`;
    return null;
  };

  const open = () =>
    create.mutate(
      { offerId: offer.id, espees },
      { onSuccess: (order) => onCreated(order.id), onError: (failure) => setError(failure.message) }
    );

  const submit = () => {
    const problem = check();
    if (problem) return setError(problem);
    if (profile.isError) return setError(profile.error.message);
    if (!isSetUp) return setIsSetupOpen(true);
    open();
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
              ? "Their Espees are locked in escrow for you."
              : "You lock the Espees from your Espees app next. They stay in escrow until you release."}
          </p>
          <Button
            size="xl"
            className="w-full"
            isLoading={create.isPending || profile.isPending}
            iconEnd={<ArrowRightIcon aria-hidden />}
            onClick={submit}
          >
            Open order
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
              {formatMoney("NGN", offer.rate)} per Espee · {presence(offer.merchant)}
            </span>
          </span>
        </button>
        <div
          role="radiogroup"
          aria-label="Type the amount in"
          className="flex shrink-0 gap-1 rounded-pill bg-surface-hover p-1"
        >
          {(["espees", "ngn"] as Unit[]).map((option) => (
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
              {option === "espees" ? "Espees" : "₦"}
            </button>
          ))}
        </div>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 type-label text-fg-secondary">
          {isBuy ? "You'll pay with" : "You'll be paid by"}
        </legend>
        <p className="flex items-center gap-2.5 rounded-card bg-surface-default px-3 py-2.5 type-body-sm font-medium">
          <BankIcon aria-hidden className="size-glyph-md text-fg-muted" />
          {METHOD_LABEL[method]}
        </p>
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
            {espeesWhole(offer.minEspees).replace(/ Espees?$/, "")} to {espeesWhole(max)}
          </span>
        </li>
        {isBuy ? (
          <li className="flex items-start gap-2 border-t border-line-subtle pt-2">
            <TimerIcon aria-hidden className="mt-0.5 size-glyph-sm shrink-0 text-fg-muted" />
            You&apos;ll have {offer.payWindowMinutes} minutes to pay.{" "}
            {offer.merchant.releaseMinutes === null
              ? "The Espees go to your Espees wallet once the seller releases."
              : `The Espees usually reach your Espees wallet within ${offer.merchant.releaseMinutes} minutes of paying.`}
          </li>
        ) : (
          <li className="flex items-start gap-2 border-t border-line-subtle pt-2">
            <BankIcon aria-hidden className="mt-0.5 size-glyph-sm shrink-0 text-fg-muted" />
            {payout
              ? `${offer.merchant.name.split(" ")[0]} pays your ${payout.bank} account ending ${payout.accountNumber.slice(-4)}, in ${payout.accountName}'s name.`
              : "You'll add the bank account the buyer pays into next."}
          </li>
        )}
        <li className="flex items-center justify-between gap-3 border-t border-line-subtle pt-2">
          <span>Kash fee</span>
          <span className="font-medium text-success-text">Free</span>
        </li>
      </ul>

      <AmountPad
        symbol={unit === "espees" ? undefined : "₦"}
        unit={unit === "espees" ? "Espees" : undefined}
        value={value}
        decimals={unit === "espees" ? 2 : 0}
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
              <span className="font-medium text-fg tabular-nums">{formatEspees(espees)}</span>
            </span>
          </span>
        }
      />

      {profile.data && (
        <SetupSheet
          profile={profile.data}
          needsBank={!isBuy}
          isOpen={isSetupOpen}
          onOpenChange={setIsSetupOpen}
          onReady={() => {
            setIsSetupOpen(false);
            open();
          }}
        />
      )}

      <MerchantSheet
        merchant={offer.merchant}
        isOpen={isProfileOpen}
        onOpenChange={setIsProfileOpen}
      />
    </FlowScreen>
  );
}
