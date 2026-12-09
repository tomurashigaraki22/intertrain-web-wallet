"use client";

import { CheckIcon, ClockIcon, CloseIcon, WalletIcon } from "@worldstreet/icons";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatKash, formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { CardDeposit, DepositPocket } from "../api/schema";
import { useCardDeposit } from "../hooks/use-deposits";

const STEPS: Record<DepositPocket, string[]> = {
  kash: ["Card charged", "Buying your Kash", "Kash lands in your wallet"],
  spend: ["Card charged", "Money lands in Spend"],
};

function copyFor(deposit: CardDeposit) {
  const lands =
    deposit.pocket === "kash" ? formatKash(deposit.kash) : formatMoney("NGN", deposit.lands);
  switch (deposit.state) {
    case "delivered":
      return deposit.pocket === "kash"
        ? { title: "Your Kash has landed", body: `${lands} is in your wallet.` }
        : { title: "Your money has landed", body: `${lands} is in Spend.` };
    case "charging":
      return deposit.pocket === "kash"
        ? { title: "Buying your Kash", body: `≈ ${lands} lands in your wallet in a few minutes.` }
        : { title: "Confirming your payment", body: "This usually takes a few seconds." };
    case "failed":
      return {
        title: "Payment didn't go through",
        body: deposit.failure ?? "Try again, or use another card.",
      };
    case "review":
      return {
        title: "We're checking this payment",
        body: "Something didn't match, so a person is looking at it. Your money is safe.",
      };
  }
}

// how many steps are done: a Kash purchase still in progress has its card step behind it
function doneSteps(deposit: CardDeposit) {
  if (deposit.state === "delivered") return STEPS[deposit.pocket].length;
  return deposit.pocket === "kash" ? 1 : 0;
}

export function CardStatus({
  depositId,
  initial,
  onRetry,
  onDone,
}: {
  depositId: string;
  initial?: CardDeposit;
  onRetry: (stopped?: CardDeposit) => void;
  onDone: () => void;
}) {
  const reduced = useReducedMotion() ?? false;
  const status = useCardDeposit(depositId, initial);
  const deposit = status.data;

  if (!deposit) {
    return (
      <Shell>
        <div className="flex flex-col items-center gap-4 pt-6 text-center">
          {status.isError ? (
            <>
              <h1 className="type-heading-2">We couldn&apos;t check this payment</h1>
              <p role="alert" className="max-w-xs type-body-sm text-error-text">
                {status.error.message}
              </p>
              <Button variant="secondary" onClick={() => void status.refetch()}>
                Try again
              </Button>
            </>
          ) : (
            <>
              <Skeleton className="size-16 rounded-pill" />
              <h1 className="type-heading-2" role="status">
                Checking your payment
              </h1>
              <Skeleton className="h-4 w-48" />
            </>
          )}
        </div>
        <Actions onDone={onDone} />
      </Shell>
    );
  }

  const { title, body } = copyFor(deposit);
  const isOpen = deposit.state === "charging";
  const isBad = deposit.state === "failed";
  const showSteps = deposit.state === "charging" || deposit.state === "delivered";
  const done = doneSteps(deposit);

  return (
    <Shell>
      <div className="flex flex-col items-center gap-4 pt-6 text-center">
        <div className="relative grid size-24 place-items-center">
          {!reduced && isOpen && (
            <motion.span
              aria-hidden
              className="absolute inset-0 rounded-pill bg-warning-bg-subtle"
              animate={{ scale: [1, 1.18, 1], opacity: [0.9, 0.4, 0.9] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            />
          )}
          <span
            className={cn(
              "relative grid size-16 place-items-center rounded-pill",
              deposit.state === "delivered"
                ? "bg-success-solid text-success-on-solid"
                : isBad
                  ? "bg-error-solid text-error-on-solid"
                  : "bg-warning-solid text-warning-on-solid"
            )}
          >
            {deposit.state === "delivered" ? (
              <CheckIcon aria-hidden className="size-icon-md" />
            ) : isBad ? (
              <CloseIcon aria-hidden className="size-icon-md" />
            ) : (
              <ClockIcon aria-hidden className="size-icon-md" />
            )}
          </span>
        </div>
        <h1 className="type-heading-2" role="status">
          {title}
        </h1>
        <p className="max-w-xs type-body-sm text-fg-muted">{body}</p>
        {status.isError && (
          <p role="alert" className="type-caption text-error-text">
            {status.error.message}
          </p>
        )}
      </div>

      {showSteps && (
        <ol className="mt-8 flex flex-col rounded-dialog bg-surface-default px-4 py-2">
          {STEPS[deposit.pocket].map((label, index) => {
            const isDone = index < done;
            const isNow = index === done;
            return (
              <li key={label} className="flex items-center gap-3 py-3">
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-pill",
                    isDone
                      ? "bg-success-solid text-success-on-solid"
                      : isNow
                        ? "bg-warning-bg-subtle text-warning-text"
                        : "bg-surface-hover text-fg-muted"
                  )}
                >
                  {isDone ? (
                    <CheckIcon aria-hidden className="size-glyph-sm" />
                  ) : isNow ? (
                    <ClockIcon aria-hidden className="size-glyph-sm" />
                  ) : (
                    <WalletIcon aria-hidden className="size-glyph-sm" />
                  )}
                </span>
                <span className={cn("flex-1 type-body", !isDone && !isNow && "text-fg-muted")}>
                  {label}
                </span>
                {isNow && (
                  <Badge status="processing" size="xs" variant="subtle" motion="processing" />
                )}
              </li>
            );
          })}
        </ol>
      )}

      <dl className="mt-3 flex flex-col gap-1 px-1 type-caption text-fg-muted">
        <div className="flex justify-between gap-3">
          <dt>Card</dt>
          <dd>
            {deposit.brand} •••• {deposit.last4}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>{deposit.state === "failed" ? "Not charged" : "Charged"}</dt>
          <dd className="tabular-nums">
            {formatMoney("NGN", deposit.kobo)}
            {deposit.fee > 0n && ` (fee ${formatMoney("NGN", deposit.fee)})`}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>Reference</dt>
          <dd className="font-mono">{deposit.depositId}</dd>
        </div>
      </dl>

      <Actions
        onDone={onDone}
        retryLabel={deposit.stopped ? "Use another card" : "Try again"}
        onRetry={isBad ? () => onRetry(deposit.stopped ? deposit : undefined) : undefined}
      />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-phone flex-col bg-canvas px-6 pt-[max(env(safe-area-inset-top),2.5rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)] text-fg">
      {children}
    </main>
  );
}

function Actions({
  onDone,
  onRetry,
  retryLabel = "Try again",
}: {
  onDone: () => void;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div className="mt-auto flex flex-col gap-2 pt-8">
      {onRetry ? (
        <>
          <Button size="xl" className="w-full" onClick={onRetry}>
            {retryLabel}
          </Button>
          <Button variant="secondary" size="lg" className="w-full" onClick={onDone}>
            Done
          </Button>
        </>
      ) : (
        <>
          <Button size="xl" className="w-full" onClick={onDone}>
            Done
          </Button>
          <Button variant="secondary" size="lg" className="w-full" asChild>
            <Link href="/activity/">View activity</Link>
          </Button>
        </>
      )}
    </div>
  );
}
