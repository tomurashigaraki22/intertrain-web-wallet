"use client";

import { ChevronRightIcon, P2pTradingIcon, RefreshCwIcon } from "@worldstreet/icons";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Stagger, StaggerItem } from "@/components/ui/stagger";
import { UserAvatar } from "@/components/ui/user-avatar";
import { formatEspees, formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Order } from "../api/schema";
import { useOrders } from "../hooks/use-p2p";
import { STATUS_BADGE, clock, isActive, useCountdown } from "./format";

const when = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const ROW_STATUS: Record<Order["status"], string> = {
  "awaiting-escrow": "Locking",
  "awaiting-payment": "Unpaid",
  paid: "Releasing",
  "payment-sent": "Check payment",
  completed: "Completed",
  disputed: "In dispute",
  canceled: "Canceled",
  refunded: "Refunded",
};

// tense follows the order: in progress, done, or called off
function headline(order: Order) {
  const name = order.merchant.name;
  if (isActive(order) || order.status === "disputed")
    return `${order.side === "buy" ? "Buying from" : "Selling to"} ${name}`;
  if (order.status === "completed")
    return `${order.side === "buy" ? "Bought from" : "Sold to"} ${name}`;
  return `${order.side === "buy" ? "Buy from" : "Sell to"} ${name}`;
}

function Row({ order }: { order: Order }) {
  const left = useCountdown(order.status === "awaiting-payment" ? order.expiresAt : null);
  return (
    <Link
      href={`/p2p/order/?id=${order.id}`}
      className="press flex items-center gap-3 rounded-card px-2.5 py-3 transition-[background-color,scale] hover:bg-surface-hover"
    >
      <UserAvatar seed={order.merchant.username} className="size-10" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate type-body font-medium">{headline(order)}</span>
        <span className="flex min-w-0 items-center gap-2 whitespace-nowrap">
          <Badge status={STATUS_BADGE[order.status]} size="xs" variant="subtle">
            {ROW_STATUS[order.status]}
          </Badge>
          {left !== null && left > 0 ? (
            <span className="type-caption font-medium text-warning-text tabular-nums">
              {clock(left)} left
            </span>
          ) : (
            <span className="type-caption text-fg-muted">
              {when.format(new Date(order.createdAt)).replace(",", "")}
            </span>
          )}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-0.5">
        <span
          className={cn(
            "type-body font-medium tabular-nums",
            order.status === "canceled" && "text-fg-muted line-through"
          )}
        >
          {order.status === "canceled" ? "" : order.side === "buy" ? "+" : "−"}
          {formatEspees(order.espees)}
        </span>
        <span className="type-caption text-fg-muted tabular-nums">
          {formatMoney("NGN", order.kobo)}
        </span>
      </span>
      <ChevronRightIcon aria-hidden className="size-glyph-sm shrink-0 text-fg-muted" />
    </Link>
  );
}

function Group({ title, orders }: { title: string; orders: Order[] }) {
  if (orders.length === 0) return null;
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="px-1 type-label text-fg-secondary">{title}</h2>
      <Stagger as="ul" className="flex flex-col rounded-dialog bg-surface-default p-1.5">
        {orders.map((order) => (
          <StaggerItem as="li" key={order.id}>
            <Row order={order} />
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

export function OrdersList({ onBrowse }: { onBrowse: () => void }) {
  const { data, status, error, refetch } = useOrders();

  if (status === "pending") {
    return (
      <div role="status" className="flex flex-col gap-2">
        <span className="sr-only">Loading your orders</span>
        {[0, 1, 2].map((row) => (
          <Skeleton key={row} className="h-16 rounded-card" />
        ))}
      </div>
    );
  }
  if (status === "error") {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 py-10 text-center">
        <p className="type-body font-medium">Your orders didn&apos;t load</p>
        <p className="type-body-sm text-fg-muted">{error.message}</p>
        <Button
          variant="secondary"
          iconStart={<RefreshCwIcon aria-hidden />}
          onClick={() => void refetch()}
        >
          Try again
        </Button>
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <span className="grid size-14 place-items-center rounded-pill bg-surface-default text-fg-muted">
          <P2pTradingIcon aria-hidden className="size-icon-md" />
        </span>
        <p className="type-body font-medium">No trades yet</p>
        <p className="max-w-xs type-body-sm text-fg-muted">
          Orders you open with merchants show here, with their status.
        </p>
        <Button variant="secondary" size="sm" onClick={onBrowse}>
          Browse offers
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      <Group title="In progress" orders={data.filter(isActive)} />
      <Group title="Past" orders={data.filter((order) => !isActive(order))} />
    </div>
  );
}
