"use client";

import { ArrowRightIcon, SparklesIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney, formatMoneyWhole } from "@/lib/money";
import { INTERNET_NAME } from "../api/utilities/fixtures";
import {
  INTERNET_ACCOUNT,
  internetProviders,
  type InternetCustomer,
  type InternetPlan,
  type InternetProvider,
} from "../api/utilities/schema";
import { useInternetCustomer, useInternetPlans } from "../hooks/use-utilities";
import { CustomerCheck, PayeeChip, ProviderGrid } from "./utility-parts";

export type InternetOrder = {
  provider: InternetProvider;
  account: string;
  customer: InternetCustomer;
  plan: InternetPlan;
};

type Account = Omit<InternetOrder, "plan">;

export function InternetFlow({
  availableKobo,
  onExit,
  onReview,
}: {
  availableKobo: bigint | null;
  onExit: () => void;
  onReview: (order: InternetOrder) => void;
}) {
  const [account, setAccount] = useState<Account | null>(null);
  const [isOnPlans, setIsOnPlans] = useState(false);

  if (isOnPlans && account) {
    return (
      <PlanStep
        account={account}
        availableKobo={availableKobo}
        onBack={() => setIsOnPlans(false)}
        onPick={(plan) => onReview({ ...account, plan })}
      />
    );
  }
  return (
    <AccountStep
      initial={account}
      onBack={onExit}
      onNext={(next) => {
        setAccount(next);
        setIsOnPlans(true);
      }}
    />
  );
}

function AccountStep({
  initial,
  onBack,
  onNext,
}: {
  initial: Account | null;
  onBack: () => void;
  onNext: (account: Account) => void;
}) {
  const [provider, setProvider] = useState<InternetProvider | null>(initial?.provider ?? null);
  const [account, setAccount] = useState(initial?.account ?? "");
  const [hasTried, setHasTried] = useState(false);
  const customer = useInternetCustomer(provider, account);
  const isComplete = INTERNET_ACCOUNT.test(account);

  const fieldError = !hasTried
    ? null
    : !provider
      ? "Choose your internet provider."
      : !isComplete
        ? "Account IDs have 6 to 12 letters or numbers."
        : null;

  const next = () => {
    setHasTried(true);
    if (provider && customer.data) onNext({ provider, account, customer: customer.data });
  };

  return (
    <FlowScreen
      step={1}
      steps={3}
      onBack={onBack}
      title="Renew your internet"
      description="The new plan starts as soon as you pay."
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
        label="Internet provider"
        options={internetProviders.map((id) => ({ id, name: INTERNET_NAME[id] }))}
        value={provider}
        onChange={(id) => {
          setProvider(id);
          setHasTried(false);
        }}
        hasError={hasTried && !provider}
      />
      <div className="flex flex-col gap-5">
        <label className="flex flex-col gap-2">
          <span className="type-label text-fg-secondary">Account ID</span>
          <Input
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="On your router or last bill"
            value={account}
            onChange={(event) => {
              setAccount(event.target.value.replace(/[^A-Za-z0-9]/g, "").slice(0, 12));
              setHasTried(false);
            }}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby="internet-check"
            className="h-control-lg font-sans fs-18 tracking-wide uppercase placeholder:normal-case placeholder:tracking-normal"
          />
        </label>
        <CustomerCheck
          id="internet-check"
          isChecking={customer.isFetching}
          error={fieldError ?? (customer.isError ? customer.error.message : null)}
          name={customer.data && isComplete && provider ? customer.data.name : null}
          lines={provider ? [`${INTERNET_NAME[provider]} account`] : []}
          hint="We check the account with your provider before you pay."
        />
      </div>
    </FlowScreen>
  );
}

function PlanStep({
  account,
  availableKobo,
  onBack,
  onPick,
}: {
  account: Account;
  availableKobo: bigint | null;
  onBack: () => void;
  onPick: (plan: InternetPlan) => void;
}) {
  const plans = useInternetPlans(account.provider);

  return (
    <FlowScreen step={2} steps={3} onBack={onBack} title="Pick a plan">
      <PayeeChip
        brand={account.provider}
        label={`${account.customer.name} · ${account.account.toUpperCase()}`}
        onChange={onBack}
      />
      {plans.isPending ? (
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-32 rounded-card" />
          ))}
        </div>
      ) : plans.isError ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p className="type-body-sm text-fg-muted">
            We couldn&apos;t load {INTERNET_NAME[account.provider]} plans.
          </p>
          <Button variant="secondary" size="sm" onClick={() => void plans.refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {plans.data.map((plan) => {
            const isTooMuch = availableKobo !== null && plan.kobo > availableKobo;
            return (
              <li key={plan.id}>
                <button
                  type="button"
                  disabled={isTooMuch}
                  onClick={() => onPick(plan)}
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
                  <span className="type-caption text-fg-muted">{plan.days} days</span>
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

export function internetRequest(order: InternetOrder) {
  return {
    kind: "internet" as const,
    pocket: "spendable" as const,
    title: `${INTERNET_NAME[order.provider]} ${order.plan.size}`,
    detail: `Account ${order.account.toUpperCase()}`,
    party: { type: "brand" as const, id: order.provider },
    amount: { unit: "kobo" as const, value: order.plan.kobo },
    rows: [
      ["Customer", order.customer.name],
      ["Account ID", order.account.toUpperCase()],
      ["Plan", `${order.plan.size}, ${order.plan.days} days`],
    ] as [string, string][],
  };
}
