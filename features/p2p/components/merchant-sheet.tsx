"use client";

import { BadgeCheckIcon, ThumbsDownIcon, ThumbsUpIcon } from "@worldstreet/icons";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { UserAvatar } from "@/components/ui/user-avatar";
import { cn } from "@/lib/utils";
import type { Merchant } from "../api/schema";
import { lastSeenText, minutesText, percentText, sinceText } from "./format";

export function presence(merchant: Merchant) {
  return merchant.isOnline ? "Online now" : `Active ${lastSeenText(merchant)}`;
}

// the face with its online dot, the same everywhere a merchant shows up
export function MerchantAvatar({
  merchant,
  className,
}: {
  merchant: Merchant;
  className?: string;
}) {
  return (
    <span className="relative shrink-0">
      <UserAvatar seed={merchant.username} className={cn("size-11", className)} />
      <span
        aria-hidden
        className={cn(
          "absolute right-0 bottom-0 size-3 rounded-pill ring-2 ring-surface-default",
          merchant.isOnline ? "bg-success-solid" : "bg-line-control"
        )}
      />
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-card bg-surface-default p-3">
      <dt className="type-caption text-fg-muted">{label}</dt>
      <dd className="type-body font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

// what a careful trader checks before sending money to a stranger
export function MerchantSheet({
  merchant,
  isOpen,
  onOpenChange,
}: {
  merchant: Merchant;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}) {
  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        <SheetHeader className="flex-row items-center gap-3 p-0 text-left">
          <MerchantAvatar merchant={merchant} className="size-14" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <SheetTitle className="flex items-center gap-1.5 type-heading-3">
              <span className="truncate">{merchant.name}</span>
              {merchant.isVerified && (
                <BadgeCheckIcon
                  aria-label="Verified merchant"
                  className="size-glyph-md shrink-0 text-brand-text"
                />
              )}
            </SheetTitle>
            <SheetDescription className="type-body-sm text-fg-muted">
              @{merchant.username} · {presence(merchant)}
            </SheetDescription>
          </div>
        </SheetHeader>

        <div className="mt-4 flex flex-wrap gap-2">
          {merchant.isVerified ? (
            <Badge tone="brand" variant="outline" size="sm">
              Bank account verified
            </Badge>
          ) : (
            <Badge tone="warning" variant="outline" size="sm">
              Not verified yet
            </Badge>
          )}
          {sinceText(merchant.since) && (
            <Badge tone="neutral" variant="outline" size="sm">
              Trading since {sinceText(merchant.since)}
            </Badge>
          )}
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-2">
          <Stat label="Trades" value={merchant.trades.toLocaleString("en-NG")} />
          <Stat label="Completion" value={percentText(merchant.completionRate)} />
          <Stat label="Releases Espees in" value={minutesText(merchant.releaseMinutes)} />
          <Stat label="Pays naira in" value={minutesText(merchant.payMinutes)} />
        </dl>

        <section aria-labelledby="feedback" className="mt-6 flex flex-col gap-3">
          <h3 id="feedback" className="flex items-baseline justify-between type-label">
            <span>Feedback</span>
            <span className="type-caption text-fg-muted tabular-nums">
              {merchant.positiveRate === null
                ? "No ratings yet"
                : `${merchant.positiveRate}% positive`}
            </span>
          </h3>
          {merchant.reviews.length === 0 && (
            <p className="rounded-dialog bg-surface-default p-4 type-body-sm text-fg-muted">
              No written reviews yet.
            </p>
          )}
          <ul className="flex flex-col divide-y divide-line-subtle rounded-dialog bg-surface-default px-4 empty:hidden">
            {merchant.reviews.map((review) => (
              <li key={`${review.author}-${review.when}`} className="flex gap-3 py-3">
                <span
                  className={cn(
                    "mt-0.5 grid size-7 shrink-0 place-items-center rounded-pill",
                    review.isPositive
                      ? "bg-success-bg-subtle text-success-text"
                      : "bg-error-bg-subtle text-error-text"
                  )}
                >
                  {review.isPositive ? (
                    <ThumbsUpIcon aria-label="Positive" className="size-glyph-sm" />
                  ) : (
                    <ThumbsDownIcon aria-label="Negative" className="size-glyph-sm" />
                  )}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="type-body-sm">{review.text}</span>
                  <span className="type-caption text-fg-muted">
                    {review.author} · {review.when}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <p className="mt-5 rounded-card bg-surface-default p-4 type-body-sm text-fg-secondary">
          Every trade runs through escrow. If anyone asks you to pay outside an order, don&apos;t,
          and report them from the order.
        </p>
      </SheetContent>
    </Sheet>
  );
}
