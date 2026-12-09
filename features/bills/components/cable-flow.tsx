"use client";

import { ArrowRightIcon, SparklesIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney, formatMoneyWhole } from "@/lib/money";
import { CABLE_NAME } from "../api/utilities/fixtures";
import {
  SMARTCARD_NUMBER,
  cableProviders,
  type CableCustomer,
  type CablePackage,
  type CableProvider,
} from "../api/utilities/schema";
import { useCableCustomer, useCablePackages } from "../hooks/use-utilities";
import { CustomerCheck, PayeeChip, ProviderGrid } from "./utility-parts";

const renews = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short" });

export type CableOrder = {
  provider: CableProvider;
  smartcard: string;
  customer: CableCustomer;
  plan: CablePackage;
};

type Card = Omit<CableOrder, "plan">;

export function CableFlow({
  availableKobo,
  onExit,
  onReview,
}: {
  availableKobo: bigint | null;
  onExit: () => void;
  onReview: (order: CableOrder) => void;
}) {
  const [card, setCard] = useState<Card | null>(null);
  const [isOnPackages, setIsOnPackages] = useState(false);

  if (isOnPackages && card) {
    return (
      <PackageStep
        card={card}
        availableKobo={availableKobo}
        onBack={() => setIsOnPackages(false)}
        onPick={(plan) => onReview({ ...card, plan })}
      />
    );
  }
  return (
    <SmartcardStep
      initial={card}
      onBack={onExit}
      onNext={(next) => {
        setCard(next);
        setIsOnPackages(true);
      }}
    />
  );
}

function SmartcardStep({
  initial,
  onBack,
  onNext,
}: {
  initial: Card | null;
  onBack: () => void;
  onNext: (card: Card) => void;
}) {
  const [provider, setProvider] = useState<CableProvider | null>(initial?.provider ?? null);
  const [smartcard, setSmartcard] = useState(initial?.smartcard ?? "");
  const [hasTried, setHasTried] = useState(false);
  const customer = useCableCustomer(provider, smartcard);
  const packages = useCablePackages(provider);
  const isComplete = SMARTCARD_NUMBER.test(smartcard);
  const current = packages.data?.find((item) => item.id === customer.data?.packageId);

  const fieldError = !hasTried
    ? null
    : !provider
      ? "Choose your TV provider."
      : !isComplete
        ? "The smartcard or IUC number has 10 to 12 digits."
        : null;

  const next = () => {
    setHasTried(true);
    if (provider && customer.data) onNext({ provider, smartcard, customer: customer.data });
  };

  return (
    <FlowScreen
      step={1}
      steps={3}
      onBack={onBack}
      title="Renew your TV"
      description="Your decoder comes back on within minutes of paying."
      footer={
        <Button
          size="xl"
          className="w-full"
          iconEnd={<ArrowRightIcon aria-hidden />}
          isLoading={customer.isFetching}
          onClick={next}
        >
          Continue
        </Button>
      }
    >
      <ProviderGrid
        label="TV provider"
        options={cableProviders.map((id) => ({ id, name: CABLE_NAME[id] }))}
        value={provider}
        onChange={(id) => {
          setProvider(id);
          setHasTried(false);
        }}
        hasError={hasTried && !provider}
      />
      <div className="flex flex-col gap-5">
        <label className="flex flex-col gap-2">
          <span className="type-label text-fg-secondary">Smartcard or IUC number</span>
          <Input
            inputMode="numeric"
            autoComplete="off"
            placeholder="On the sticker under your decoder"
            value={smartcard}
            onChange={(event) => {
              setSmartcard(event.target.value.replace(/\D/g, "").slice(0, 12));
              setHasTried(false);
            }}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby="smartcard-check"
            className="h-control-lg font-sans fs-18 tracking-widest tabular-nums"
          />
        </label>
        <CustomerCheck
          id="smartcard-check"
          isChecking={customer.isFetching}
          error={fieldError ?? (customer.isError ? customer.error.message : null)}
          name={customer.data && isComplete && provider ? customer.data.name : null}
          lines={[
            current ? `On ${current.name}` : null,
            customer.data?.renewsOn
              ? `Renews ${renews.format(new Date(customer.data.renewsOn))}`
              : null,
          ].filter(Boolean)}
          hint="We check the card with your provider before you pay."
        />
      </div>
    </FlowScreen>
  );
}

function PackageStep({
  card,
  availableKobo,
  onBack,
  onPick,
}: {
  card: Card;
  availableKobo: bigint | null;
  onBack: () => void;
  onPick: (plan: CablePackage) => void;
}) {
  const packages = useCablePackages(card.provider);

  return (
    <FlowScreen step={2} steps={3} onBack={onBack} title="Pick a package">
      <PayeeChip
        brand={card.provider}
        label={`${card.customer.name} · ${card.smartcard}`}
        onChange={onBack}
      />
      {packages.isPending ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-20 rounded-card" />
          ))}
        </div>
      ) : packages.isError ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p className="type-body-sm text-fg-muted">
            We couldn&apos;t load {CABLE_NAME[card.provider]} packages.
          </p>
          <Button variant="secondary" size="sm" onClick={() => void packages.refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {packages.data.map((plan) => {
            const isCurrent = plan.id === card.customer.packageId;
            const isTooMuch = availableKobo !== null && plan.kobo > availableKobo;
            return (
              <li key={plan.id}>
                <button
                  type="button"
                  disabled={isTooMuch}
                  onClick={() => onPick(plan)}
                  className="press flex w-full cursor-pointer items-center gap-4 rounded-card bg-surface-default p-4 text-left transition-[background-color,scale] hover:bg-surface-hover disabled:cursor-default disabled:opacity-disabled"
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="type-body font-semibold">{plan.name}</span>
                      {isCurrent && (
                        <Badge tone="success" size="xs" variant="subtle">
                          Current
                        </Badge>
                      )}
                      {plan.isPopular && !isCurrent && (
                        <Badge
                          tone="brand"
                          size="xs"
                          variant="filled"
                          icon={<SparklesIcon aria-hidden />}
                        >
                          Popular
                        </Badge>
                      )}
                    </span>
                    {(plan.channels !== null || plan.days !== null) && (
                      <span className="type-caption text-fg-muted">
                        {[plan.channels && `${plan.channels}+ channels`, lengthOf(plan.days)]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 type-body font-medium tabular-nums">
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
          Spend balance {formatMoney("NGN", availableKobo)}. Packages you can&apos;t afford are
          greyed out.
        </p>
      )}
    </FlowScreen>
  );
}

function lengthOf(days: number | null) {
  if (days === null) return null;
  if (days >= 28 && days <= 31) return "1 month";
  return days === 1 ? "1 day" : `${days} days`;
}

export function cableRequest(order: CableOrder) {
  return {
    kind: "cable" as const,
    pocket: "spendable" as const,
    title: `${CABLE_NAME[order.provider]} ${order.plan.name}`,
    detail: `Smartcard ${order.smartcard.slice(0, 3)} *** ${order.smartcard.slice(-4)}`,
    party: { type: "brand" as const, id: order.provider },
    amount: { unit: "kobo" as const, value: order.plan.kobo },
    rows: [
      ["Customer", order.customer.name],
      ["Smartcard", order.smartcard],
      ["Package", [order.plan.name, lengthOf(order.plan.days)].filter(Boolean).join(", ")],
    ] as [string, string][],
    target: {
      kind: "bill" as const,
      category: "cable" as const,
      ...order.plan.bill,
      customer: order.smartcard,
    },
  };
}
