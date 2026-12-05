"use client";

import { ArrowDownLeftIcon, ShoppingBagIcon } from "@worldstreet/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatKashDollars } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useCardTransactions } from "../hooks/use-card";

const when = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short" });

export function CardTransactions() {
  const transactions = useCardTransactions(true);

  return (
    <section aria-labelledby="card-activity" className="flex flex-col gap-3">
      <h2 id="card-activity" className="px-1 type-heading-4">
        Card activity
      </h2>
      {transactions.isPending ? (
        <div className="flex flex-col gap-2" role="status">
          <Skeleton className="h-16 rounded-card" />
          <Skeleton className="h-16 rounded-card" />
          <span className="sr-only">Loading card activity</span>
        </div>
      ) : transactions.isError ? (
        <div className="flex flex-col items-center gap-3 rounded-dialog bg-surface-default px-4 py-6 text-center">
          <p className="type-body-sm text-fg-muted">Card activity didn&apos;t load.</p>
          <Button variant="secondary" size="sm" onClick={() => void transactions.refetch()}>
            Try again
          </Button>
        </div>
      ) : transactions.data.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-dialog bg-surface-default px-4 py-8 text-center">
          <span className="grid size-11 place-items-center rounded-pill bg-surface-elevated text-fg-muted">
            <ShoppingBagIcon aria-hidden className="size-icon-sm" />
          </span>
          <p className="type-body font-medium">No card payments yet</p>
          <p className="max-w-xs type-body-sm text-fg-muted">
            Top-ups and everything you buy with the card will show here.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col rounded-dialog bg-surface-default px-2 py-1">
          {transactions.data.map((transaction) => {
            const isIn = transaction.kind !== "purchase";
            return (
              <li key={transaction.id} className="flex items-center gap-3 px-2 py-3">
                <span
                  className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-pill",
                    isIn ? "bg-success-bg-subtle text-success-text" : "bg-surface-elevated text-fg"
                  )}
                >
                  {isIn ? (
                    <ArrowDownLeftIcon aria-hidden className="size-glyph-sm" />
                  ) : (
                    <ShoppingBagIcon aria-hidden className="size-glyph-sm" />
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate type-body font-medium">{transaction.merchant}</span>
                  <span className="truncate type-caption text-fg-muted">
                    {when.format(new Date(transaction.at))} · {transaction.detail}
                  </span>
                </span>
                <span className="flex flex-col items-end gap-1">
                  <span
                    className={cn(
                      "type-body font-medium tabular-nums",
                      isIn && "text-gain-text",
                      transaction.status === "failed" && "text-fg-muted line-through"
                    )}
                  >
                    {isIn ? "+" : "−"}
                    {formatKashDollars(transaction.amount)}
                  </span>
                  {transaction.status !== "completed" && (
                    <Badge
                      status={transaction.status === "failed" ? "failed" : "pending"}
                      size="xs"
                      variant="subtle"
                    />
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
