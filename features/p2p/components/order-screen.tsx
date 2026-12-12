"use client";

import {
  AlertTriangleIcon,
  BadgeCheckIcon,
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
  ExternalLinkIcon,
  FlagIcon,
  LockIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  TimerIcon,
  XIcon,
} from "@worldstreet/icons";
import { motion, useReducedMotion } from "motion/react";
import { useState, type ReactNode } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { useApprove } from "@/hooks/use-approve";
import { formatEspees, formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Order } from "../api/schema";
import {
  useCancelOrder,
  useCheckDeposit,
  useMarkPaid,
  useNewPayLink,
  useOpenDispute,
  useOrder,
  useRateOrder,
  useRelease,
} from "../hooks/use-p2p";
import { CancelSheet } from "./cancel-sheet";
import { ConfirmSheet } from "./confirm-sheet";
import { DisputeSheet } from "./dispute-sheet";
import {
  METHOD_LABEL,
  STATUS_BADGE,
  STATUS_TEXT,
  appealOpensAt,
  clock,
  isActive,
  useCountdown,
} from "./format";
import { MerchantAvatar, MerchantSheet } from "./merchant-sheet";
import { OrderChat } from "./order-chat";

function copy(label: string, value: string) {
  navigator.clipboard
    .writeText(value)
    .then(() => toast.success(`${label} copied`, { icon: CopyIcon }))
    .catch(() => toast.error("Couldn't copy. Press and hold to select it instead."));
}

function first(name: string) {
  return name.split(" ")[0] ?? name;
}

function titleFor(order: Order) {
  const name = first(order.merchant.name);
  switch (order.status) {
    case "awaiting-escrow":
      return order.side === "sell" ? "Lock your Espees" : `Waiting for ${name} to lock Espees`;
    case "awaiting-payment":
      return order.side === "buy" ? `Pay ${name}` : "Waiting for the buyer to pay";
    case "paid":
      return `Waiting for ${name} to release`;
    case "payment-sent":
      return "Did the money arrive?";
    case "completed":
      return "Trade complete";
    case "disputed":
      return "Dispute open";
    case "refunded":
      return "Refunded to the seller";
    default:
      return "Order canceled";
  }
}

function descriptionFor(order: Order) {
  const naira = formatMoney("NGN", order.kobo);
  const espees = formatEspees(order.espees);
  switch (order.status) {
    case "awaiting-escrow":
      return order.side === "sell"
        ? `Pay ${espees} on the Espees page. Kash holds them until you release, and the buyer pays you ${naira}.`
        : "You pay once their Espees are locked in escrow. Nothing to do yet.";
    case "awaiting-payment":
      return order.side === "buy"
        ? `Send exactly ${naira} from an account in your name, then tap I've paid.`
        : `${order.merchant.name} is sending ${naira} to your ${order.bank?.bank ?? "bank"} account.`;
    case "paid":
      return order.merchant.releaseMinutes === null
        ? "Your Espees are protected by escrow until the seller releases them."
        : `Most sellers release within ${order.merchant.releaseMinutes} minutes. Your Espees are protected by escrow.`;
    case "payment-sent":
      return `Open your bank app and check for ${naira} from ${order.merchant.name} before you release anything.`;
    case "completed":
      return order.side === "buy"
        ? `${espees} went to your Espees wallet.`
        : `You sold ${espees} for ${naira}.`;
    case "disputed":
      return "Our team is reviewing it, usually within 24 hours. The escrow stays locked until then.";
    case "refunded":
      return "Our team settled the dispute for the seller, and the Espees went back to them.";
    default:
      return order.side === "sell"
        ? "Any Espees you locked go back to your Espees wallet."
        : "No money moved.";
  }
}

function CopyRow({ label, value, shown }: { label: string; value: string; shown?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line-subtle py-3 last:border-b-0">
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="type-caption text-fg-muted">{label}</span>
        <span className="truncate type-body font-medium tabular-nums">{shown ?? value}</span>
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Copy ${label.toLowerCase()}`}
        onClick={() => copy(label, value)}
      >
        <CopyIcon aria-hidden />
      </Button>
    </div>
  );
}

function Waiting({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion() ?? false;
  return (
    <div className="flex items-center gap-3 rounded-dialog bg-processing-bg-subtle p-4 text-processing-text">
      <span className="relative grid size-8 shrink-0 place-items-center">
        {!reduced && (
          <motion.span
            aria-hidden
            className="absolute inset-0 rounded-pill bg-processing-solid"
            animate={{ scale: [1, 1.6], opacity: [0.35, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        <span className="relative size-3 rounded-pill bg-processing-solid" />
      </span>
      <p className="type-body-sm font-medium">{children}</p>
    </div>
  );
}

const STEPS: Record<Order["side"], string[]> = {
  buy: ["Seller's Espees locked in escrow", "You pay the seller", "Espees sent to your wallet"],
  sell: ["You lock Espees in escrow", "Buyer pays your bank", "You release the Espees"],
};

function stepIndex(order: Order) {
  if (order.status === "awaiting-escrow") return 0;
  if (order.status === "completed") return 3;
  if (order.status === "paid" || order.status === "payment-sent") return 2;
  return 1;
}

function Rate({ order }: { order: Order }) {
  const rate = useRateOrder();
  const name = first(order.merchant.name);
  if (order.rating) {
    return (
      <p className="flex items-center gap-2 rounded-dialog bg-surface-default p-4 type-body-sm text-fg-secondary">
        {order.rating === "good" ? (
          <ThumbsUpIcon aria-hidden className="size-glyph-md text-success-text" />
        ) : (
          <ThumbsDownIcon aria-hidden className="size-glyph-md text-error-text" />
        )}
        Thanks. Your rating helps other traders pick {name} or skip them.
      </p>
    );
  }
  return (
    <section
      aria-labelledby="rate"
      className="flex flex-col gap-3 rounded-dialog bg-surface-default p-4"
    >
      <h2 id="rate" className="type-body font-medium">
        How was trading with {name}?
      </h2>
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          iconStart={<ThumbsUpIcon aria-hidden />}
          disabled={rate.isPending}
          onClick={() => rate.mutate({ id: order.id, rating: "good" })}
        >
          Good
        </Button>
        <Button
          variant="secondary"
          iconStart={<ThumbsDownIcon aria-hidden />}
          disabled={rate.isPending}
          onClick={() => rate.mutate({ id: order.id, rating: "bad" })}
        >
          Not good
        </Button>
      </div>
      {rate.error && (
        <p role="alert" className="type-caption text-error-text">
          {rate.error.message}
        </p>
      )}
    </section>
  );
}

type Sheet = "paid" | "release" | "cancel" | "dispute" | "profile" | null;

export function OrderScreen({
  id,
  onBack,
  onDone,
  onMarket,
}: {
  id: string | null;
  onBack: () => void;
  onDone: () => void;
  onMarket: () => void;
}) {
  const { data: order, status, error, refetch } = useOrder(id);
  const markPaid = useMarkPaid();
  const checkDeposit = useCheckDeposit();
  const newPayLink = useNewPayLink();
  const release = useRelease();
  const cancel = useCancelOrder();
  const dispute = useOpenDispute();
  const approve = useApprove();
  const [sheet, setSheet] = useState<Sheet>(null);
  const payLeft = useCountdown(
    order?.status === "awaiting-payment" || order?.status === "awaiting-escrow"
      ? order.expiresAt
      : null
  );
  const appealLeft = useCountdown(order ? appealOpensAt(order) : null);

  if (status !== "success") {
    return (
      <FlowScreen onBack={onBack} title={status === "error" ? "Order not found" : "Opening order"}>
        {status === "error" ? (
          <div role="alert" className="flex flex-col items-start gap-3">
            <p className="type-body text-fg-muted">{error.message}</p>
            <Button
              variant="secondary"
              iconStart={<RefreshCwIcon aria-hidden />}
              onClick={() => void refetch()}
            >
              Try again
            </Button>
          </div>
        ) : (
          <div role="status" className="flex flex-col gap-3">
            <span className="sr-only">Loading the order</span>
            <Skeleton className="h-36 rounded-dialog" />
            <Skeleton className="h-56 rounded-dialog" />
          </div>
        )}
      </FlowScreen>
    );
  }

  const isBuy = order.side === "buy";
  const naira = formatMoney("NGN", order.kobo);
  const name = first(order.merchant.name);
  const espees = formatEspees(order.espees);
  const actionError = markPaid.error ?? release.error ?? checkDeposit.error ?? newPayLink.error;
  const canCancel =
    order.status === "awaiting-escrow" || (isBuy && order.status === "awaiting-payment");
  const isDone = order.status === "completed";
  const isUrgent = payLeft !== null && payLeft < 300;
  const close = (open: boolean) => !open && setSheet(null);

  const onRelease = async () => {
    setSheet(null);
    const approval = await approve({
      title: `Release Espees to ${order.merchant.name}`,
      amount: espees,
    });
    if (approval) release.mutate(order.id);
  };

  // the Espees page opens beside the app; coming back here picks the payment up
  const openPayPage = () => {
    if (order.payUrl) window.open(order.payUrl, "_blank", "noopener");
  };

  const footer = (() => {
    if (order.status === "awaiting-escrow" && !isBuy) {
      return (
        <>
          {order.payUrl ? (
            <Button
              size="xl"
              className="w-full"
              iconStart={<ExternalLinkIcon aria-hidden />}
              onClick={openPayPage}
            >
              Lock {espees} with Espees
            </Button>
          ) : (
            <Button
              size="xl"
              className="w-full"
              isLoading={newPayLink.isPending}
              onClick={() => newPayLink.mutate(order.id)}
            >
              Get a new payment link
            </Button>
          )}
          <Button
            variant="secondary"
            size="lg"
            className="w-full"
            iconStart={<RefreshCwIcon aria-hidden />}
            isLoading={checkDeposit.isPending}
            onClick={() => checkDeposit.mutate(order.id)}
          >
            I&apos;ve paid on Espees
          </Button>
          <Button
            variant="ghost"
            size="lg"
            className="w-full text-fg-secondary"
            onClick={() => setSheet("cancel")}
          >
            Cancel order
          </Button>
        </>
      );
    }
    if (order.status === "awaiting-escrow") {
      return (
        <Button
          variant="ghost"
          size="lg"
          className="w-full text-fg-secondary"
          onClick={() => setSheet("cancel")}
        >
          Cancel order
        </Button>
      );
    }
    if (order.status === "awaiting-payment" && isBuy) {
      return (
        <>
          <Button
            size="xl"
            className="w-full"
            iconStart={<CheckIcon aria-hidden />}
            onClick={() => setSheet("paid")}
          >
            I&apos;ve paid {naira}
          </Button>
          <Button
            variant="ghost"
            size="lg"
            className="w-full text-fg-secondary"
            onClick={() => setSheet("cancel")}
          >
            Cancel order
          </Button>
        </>
      );
    }
    if (order.status === "awaiting-payment") return null;
    if (order.status === "payment-sent") {
      return (
        <>
          <Button
            size="xl"
            className="w-full"
            isLoading={release.isPending}
            iconStart={<LockIcon aria-hidden />}
            onClick={() => setSheet("release")}
          >
            Release {espees}
          </Button>
          <Button
            variant="ghost"
            size="lg"
            className="w-full text-error-text"
            iconStart={<FlagIcon aria-hidden />}
            onClick={() => setSheet("dispute")}
          >
            I haven&apos;t received it
          </Button>
        </>
      );
    }
    if (order.status === "paid") {
      const isLocked = appealLeft !== null && appealLeft > 0;
      return (
        <Button
          variant="ghost"
          size="lg"
          className="w-full text-fg-secondary"
          iconStart={<FlagIcon aria-hidden />}
          disabled={isLocked}
          onClick={() => setSheet("dispute")}
        >
          {isLocked ? `Appeal opens in ${clock(appealLeft)}` : "Appeal: they haven't released"}
        </Button>
      );
    }
    if (order.status === "completed") {
      return (
        <>
          <Button size="xl" className="w-full" onClick={onDone}>
            Done
          </Button>
          <Button variant="ghost" size="lg" className="w-full text-fg-secondary" onClick={onMarket}>
            Back to the market
          </Button>
        </>
      );
    }
    return (
      <>
        <Button size="xl" className="w-full" onClick={onDone}>
          Done
        </Button>
        <Button variant="ghost" size="lg" className="w-full text-fg-secondary" onClick={onMarket}>
          Back to the market
        </Button>
      </>
    );
  })();

  return (
    <FlowScreen
      onBack={onBack}
      title={titleFor(order)}
      description={descriptionFor(order)}
      footer={footer}
    >
      <section
        aria-label="Order"
        className="hero-surface flex flex-col gap-4 rounded-dialog p-4 text-hero-fg"
      >
        <div className="flex items-center justify-between gap-3">
          <Badge status={STATUS_BADGE[order.status]} size="sm" variant="filled">
            {STATUS_TEXT[order.status]}
          </Badge>
          {payLeft !== null && (
            <span
              role="timer"
              aria-label={`${clock(payLeft)} left to ${isBuy ? "pay" : "be paid"}`}
              className={cn(
                "flex items-center gap-1.5 rounded-pill px-2.5 py-1 type-caption font-semibold tabular-nums",
                isUrgent ? "bg-warning-solid text-warning-on-solid" : "bg-hero-tile"
              )}
            >
              <TimerIcon aria-hidden className="size-glyph-sm" />
              {clock(payLeft)} left
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setSheet("profile")}
          aria-label={`See ${order.merchant.name}'s profile`}
          className="press -m-1 flex cursor-pointer items-center gap-3 rounded-card p-1 text-left transition-[background-color,scale] hover:bg-hero-tile"
        >
          <MerchantAvatar merchant={order.merchant} className="ring-2 ring-hero-fg/20" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="flex items-center gap-1 type-body font-medium">
              <span className="truncate">{order.merchant.name}</span>
              {order.merchant.isVerified && (
                <BadgeCheckIcon aria-label="Verified merchant" className="size-glyph-sm shrink-0" />
              )}
            </span>
            <span className="type-caption text-hero-muted tabular-nums">
              {formatMoney("NGN", order.rate)} per Espee · {METHOD_LABEL[order.method]}
            </span>
          </span>
          <ChevronRightIcon aria-hidden className="size-glyph-sm shrink-0 text-hero-muted" />
        </button>
        <dl className="grid grid-cols-2 gap-3 border-t border-hero-fg/15 pt-3">
          <div className="flex flex-col gap-0.5">
            <dt className="type-caption text-hero-muted">
              {isBuy ? (isDone ? "You paid" : "You pay") : isDone ? "You received" : "You receive"}
            </dt>
            <dd className="font-sans text-20 font-semibold tabular-nums">{naira}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="type-caption text-hero-muted">
              {isBuy ? (isDone ? "You got" : "You get") : isDone ? "You sold" : "You sell"}
            </dt>
            <dd className="font-sans text-20 font-semibold tabular-nums">{espees}</dd>
          </div>
        </dl>
      </section>

      {order.status === "awaiting-escrow" && !isBuy && (
        <div className="flex items-start gap-3 rounded-dialog bg-surface-default p-4">
          <ShieldCheckIcon aria-hidden className="size-icon-sm shrink-0 text-brand-text" />
          <p className="type-body-sm text-fg-secondary">
            The Espees page opens in a new tab. Sign in with KingsChat, pay {espees}, then come back
            here. This screen moves on by itself once Espees confirms it.
          </p>
        </div>
      )}
      {order.status === "awaiting-escrow" && isBuy && (
        <Waiting>
          Waiting for {name} to lock {espees} in escrow…
        </Waiting>
      )}

      {order.status === "awaiting-payment" && isBuy && order.bank && (
        <section aria-labelledby="pay-to" className="flex flex-col gap-2">
          <h2 id="pay-to" className="px-1 type-label text-fg-secondary">
            Pay to
          </h2>
          <div className="rounded-dialog bg-surface-default px-4 py-1">
            <CopyRow label="Bank" value={order.bank.bank} />
            <CopyRow label="Account number" value={order.bank.accountNumber} />
            <CopyRow label="Account name" value={order.bank.accountName} />
            <CopyRow label="Amount" value={(Number(order.kobo) / 100).toFixed(2)} shown={naira} />
            <CopyRow label="Narration" value={order.reference} />
          </div>
          <p className="flex items-start gap-2 px-1 type-caption text-warning-text">
            <AlertTriangleIcon aria-hidden className="mt-px size-glyph-sm shrink-0" />
            Pay from an account in your own name, to {order.bank.accountName} only. If the name your
            bank shows is different, stop and message {name}.
          </p>
        </section>
      )}

      {order.status === "paid" && <Waiting>Waiting for {name} to confirm your payment…</Waiting>}
      {order.status === "awaiting-payment" && !isBuy && (
        <>
          <Waiting>
            Waiting for {first(order.merchant.name)} to send {naira}…
          </Waiting>
          <div className="flex items-center gap-3 rounded-dialog bg-surface-default p-4">
            <ShieldCheckIcon aria-hidden className="size-icon-sm shrink-0 text-brand-text" />
            <p className="type-body-sm text-fg-secondary">
              {espees} is held in escrow. It only moves when you release it.
            </p>
          </div>
        </>
      )}
      {order.status === "payment-sent" && order.bank && (
        <div className="flex flex-col gap-1 rounded-dialog bg-warning-bg-subtle p-4">
          <p className="flex items-center gap-2 type-body-sm font-semibold text-warning-text">
            <AlertTriangleIcon aria-hidden className="size-glyph-sm" />
            Check your bank app first
          </p>
          <p className="type-body-sm text-fg-secondary">
            {order.bank.bank} ••{order.bank.accountNumber.slice(-4)} should show {naira} from{" "}
            {order.merchant.name}. Screenshots can be faked.
          </p>
        </div>
      )}

      {actionError && (
        <p role="alert" className="type-body-sm text-error-text">
          {actionError.message}
        </p>
      )}

      <section aria-labelledby="progress" className="flex flex-col gap-2">
        <h2 id="progress" className="px-1 type-label text-fg-secondary">
          Progress
        </h2>
        <ol className="flex flex-col gap-0 rounded-dialog bg-surface-default p-4">
          {STEPS[order.side].map((step, index) => {
            const done = index < stepIndex(order);
            const isStopped =
              (order.status === "canceled" ||
                order.status === "disputed" ||
                order.status === "refunded") &&
              index === stepIndex(order);
            return (
              <li key={step} className="relative flex gap-3 pb-4 last:pb-0">
                {index < 2 && (
                  <span
                    aria-hidden
                    className={cn(
                      "absolute top-7 -bottom-1 left-2.75 w-0.5",
                      done ? "bg-brand-solid" : "bg-line"
                    )}
                  />
                )}
                <span
                  className={cn(
                    "relative grid size-6 shrink-0 place-items-center rounded-pill",
                    done
                      ? "bg-brand-solid text-brand-on-solid"
                      : isStopped
                        ? "bg-error-bg-subtle text-error-text"
                        : "bg-surface-hover text-fg-muted"
                  )}
                >
                  {done ? (
                    <CheckIcon aria-hidden className="size-3.5" />
                  ) : isStopped ? (
                    <XIcon aria-hidden className="size-3.5" />
                  ) : (
                    <span className="size-1.5 rounded-pill bg-current" />
                  )}
                </span>
                <span
                  className={cn(
                    "pt-0.5 type-body-sm",
                    done ? "font-medium text-fg" : "text-fg-muted"
                  )}
                >
                  {step}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      {order.status === "completed" && <Rate order={order} />}

      <OrderChat order={order} />

      {isActive(order) && (
        <DisputeSheet
          side={order.side}
          isOpen={sheet === "dispute"}
          isSending={dispute.isPending}
          error={dispute.error?.message ?? null}
          onOpenChange={close}
          onSubmit={(reason) =>
            dispute.mutate({ id: order.id, reason }, { onSuccess: () => setSheet(null) })
          }
        />
      )}
      {canCancel && (
        <CancelSheet
          side={order.side}
          naira={naira}
          isOpen={sheet === "cancel"}
          isSending={cancel.isPending}
          error={cancel.error?.message ?? null}
          onOpenChange={close}
          onSubmit={(reason) =>
            cancel.mutate({ id: order.id, reason }, { onSuccess: () => setSheet(null) })
          }
        />
      )}
      <ConfirmSheet
        isOpen={sheet === "paid"}
        onOpenChange={close}
        title={`Did you send ${naira}?`}
        description={`${name} checks their bank before releasing. Marking an unpaid order as paid can get your account limited.`}
        checks={[
          `I sent exactly ${naira} to ${order.bank?.accountName ?? "the seller"}, ${order.bank?.bank ?? ""} ${order.bank?.accountNumber ?? ""}`.trim(),
          "The money left an account in my own name",
          `I added ${order.reference} as the narration`,
        ]}
        statement="Yes, the transfer has gone through"
        action="Confirm payment"
        icon={<CheckIcon aria-hidden />}
        isLoading={markPaid.isPending}
        onConfirm={() => markPaid.mutate(order.id, { onSuccess: () => setSheet(null) })}
      />
      <ConfirmSheet
        isOpen={sheet === "release"}
        onOpenChange={close}
        title={`Release ${espees}?`}
        description="Once released, the Espees go to the buyer and can't be taken back. Only release after the money is in your account."
        checks={[
          `My ${order.bank?.bank ?? "bank"} app shows ${naira} received`,
          `It came from an account named ${order.merchant.name}`,
          "I checked the bank app itself, not a screenshot or SMS",
        ]}
        statement="I've received the full amount"
        action="Approve and release"
        icon={<LockIcon aria-hidden />}
        isLoading={release.isPending}
        onConfirm={() => void onRelease()}
      />
      <MerchantSheet merchant={order.merchant} isOpen={sheet === "profile"} onOpenChange={close} />
    </FlowScreen>
  );
}
