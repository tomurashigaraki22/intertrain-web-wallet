"use client";

import { BadgeCheckIcon, ChevronRightIcon } from "@worldstreet/icons";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { maxEspeesFor, type Offer } from "../api/schema";
import { espeesWhole, METHOD_LABEL, minutesText, percentText } from "./format";
import { MerchantAvatar, MerchantSheet, presence } from "./merchant-sheet";

const count = (cents: bigint) => espeesWhole(cents).replace(/ Espees?$/, "");

export function OfferCard({ offer, isBest }: { offer: Offer; isBest: boolean }) {
  const { merchant } = offer;
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const isBuy = offer.side === "buy";
  return (
    <article
      aria-label={`${merchant.name}, ${formatMoney("NGN", offer.rate)} per Espee`}
      className={cn(
        "flex flex-col gap-4 rounded-dialog bg-surface-default p-4",
        isBest && "ring-1 ring-brand-border ring-inset"
      )}
    >
      <header className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => setIsProfileOpen(true)}
          aria-label={`See ${merchant.name}'s profile`}
          className="press -m-1 flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-card p-1 text-left transition-[background-color,scale] hover:bg-surface-hover"
        >
          <MerchantAvatar merchant={merchant} />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="flex items-center gap-1 type-body font-medium">
              <span className="truncate">{merchant.name}</span>
              {merchant.isVerified && (
                <BadgeCheckIcon
                  aria-label="Verified merchant"
                  className="size-glyph-sm shrink-0 text-brand-text"
                />
              )}
              <ChevronRightIcon aria-hidden className="size-glyph-xs shrink-0 text-fg-muted" />
            </span>
            <span className="truncate type-caption text-fg-muted tabular-nums">
              {merchant.trades.toLocaleString("en-NG")} trades ·{" "}
              {merchant.completionRate === null
                ? "new trader"
                : `${percentText(merchant.completionRate)} completed`}
            </span>
            <span className="type-caption">
              <span className={merchant.isOnline ? "text-success-text" : "text-fg-muted"}>
                {presence(merchant)}
              </span>
              {!merchant.isVerified && <span className="text-warning-text"> · Not verified</span>}
            </span>
          </span>
        </button>
        {isBest && (
          <Badge tone="brand" variant="outline" size="sm" className="shrink-0">
            Best rate
          </Badge>
        )}
      </header>

      <div className="flex items-end justify-between gap-3">
        <p className="flex items-baseline gap-1">
          <span className="font-sans text-24 font-semibold tracking-tight tabular-nums">
            {formatMoney("NGN", offer.rate)}
          </span>
          <span className="type-caption text-fg-muted">per Espee</span>
        </p>
        <span className="flex flex-col items-end gap-0.5">
          <span className="type-caption text-fg-muted">Available</span>
          <span className="type-body-sm font-medium tabular-nums">
            {espeesWhole(offer.availableEspees)}
          </span>
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-3 border-t border-line-subtle pt-3">
        <div className="flex flex-col gap-1">
          <dt className="type-caption text-fg-muted">Order limits</dt>
          <dd className="type-body-sm font-medium tabular-nums">
            {count(offer.minEspees)} to {espeesWhole(maxEspeesFor(offer))}
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="type-caption text-fg-muted">
            {isBuy ? "Releases Espees in" : "Pays you in"}
          </dt>
          <dd className="type-body-sm font-medium tabular-nums">
            {minutesText(isBuy ? merchant.releaseMinutes : merchant.payMinutes)}
          </dd>
        </div>
        <div className="col-span-2 flex flex-col gap-1.5">
          <dt className="type-caption text-fg-muted">{isBuy ? "You pay with" : "They pay by"}</dt>
          <dd className="flex flex-wrap gap-1.5">
            {offer.methods.map((method) => (
              <span
                key={method}
                className="flex items-center gap-1.5 rounded-pill bg-surface-hover px-2.5 py-1 type-caption font-medium text-fg-secondary"
              >
                {METHOD_LABEL[method]}
              </span>
            ))}
          </dd>
        </div>
      </dl>

      <Button size="lg" className="w-full" variant={isBest ? "default" : "secondary"} asChild>
        <Link href={`/p2p/trade/?offer=${offer.id}`}>
          {isBuy ? "Buy from" : "Sell to"} {merchant.name.split(" ")[0]}
        </Link>
      </Button>

      <MerchantSheet merchant={merchant} isOpen={isProfileOpen} onOpenChange={setIsProfileOpen} />
    </article>
  );
}
