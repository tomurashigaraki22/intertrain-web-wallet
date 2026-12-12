"use client";

import { RefreshCwIcon, SearchIcon, ShieldCheckIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Stagger, StaggerItem } from "@/components/ui/stagger";
import { amountToEspees, formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { maxEspeesFor, type Offer, type Side } from "../api/schema";
import { useOffers, useOrders } from "../hooks/use-p2p";
import { isActive } from "./format";
import { OfferCard } from "./offer-card";
import { OrdersList } from "./orders-list";

type Tab = Side | "orders";
type Sort = "price" | "speed";

const TABS: { id: Tab; label: string }[] = [
  { id: "buy", label: "Buy Espees" },
  { id: "sell", label: "Sell Espees" },
  { id: "orders", label: "My orders" },
];

// for buying the lowest rate wins, for selling the highest
function sortOffers(offers: Offer[], side: Side, sort: Sort) {
  return [...offers].sort((a, b) => {
    // traders with no timing yet go last
    if (sort === "speed")
      return (a.merchant.releaseMinutes ?? Infinity) - (b.merchant.releaseMinutes ?? Infinity);
    const diff = side === "buy" ? a.rate - b.rate : b.rate - a.rate;
    return diff === 0n ? 0 : diff < 0n ? -1 : 1;
  });
}

export function P2pMarket({
  initialTab = "buy",
  onBack,
}: {
  initialTab?: Tab;
  onBack: () => void;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [amount, setAmount] = useState("");
  const [sort, setSort] = useState<Sort>("price");
  const side: Side = tab === "sell" ? "sell" : "buy";
  const buy = useOffers("buy");
  const sell = useOffers("sell");
  const current = side === "buy" ? buy : sell;
  const orders = useOrders();
  const activeCount = orders.data?.filter(isActive).length ?? 0;

  const wanted = Number(amount) > 0 ? amountToEspees(Number(amount)) : null;
  const shown = sortOffers(
    (current.data ?? []).filter(
      (offer) => !wanted || (wanted >= offer.minEspees && wanted <= maxEspeesFor(offer))
    ),
    side,
    sort
  );
  const bestBuy = buy.data?.reduce<bigint | null>(
    (best, o) => (best === null || o.rate < best ? o.rate : best),
    null
  );
  const bestSell = sell.data?.reduce<bigint | null>(
    (best, o) => (best === null || o.rate > best ? o.rate : best),
    null
  );
  const bestId = sortOffers(current.data ?? [], side, "price")[0]?.id;

  return (
    <FlowScreen
      onBack={onBack}
      title="P2P market"
      description="Buy and sell Espees for naira with other people. Kash holds the Espees in escrow until the naira arrives."
    >
      <div
        role="tablist"
        aria-label="Market"
        className="grid grid-cols-3 gap-1 rounded-pill bg-surface-default p-1"
      >
        {TABS.map((item) => (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              "flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-pill type-label-sm transition-[background-color,color]",
              tab === item.id
                ? "bg-surface-elevated text-fg shadow-raised"
                : "text-fg-muted hover:text-fg"
            )}
          >
            {item.label}
            {item.id === "orders" && activeCount > 0 && (
              <Badge tone="brand" variant="filled" size="xs" className="min-w-5 px-1.5">
                {activeCount}
              </Badge>
            )}
          </button>
        ))}
      </div>

      {tab === "orders" ? (
        <OrdersList onBrowse={() => setTab("buy")} />
      ) : (
        <>
          <section
            aria-label="Today's best rates"
            className="hero-surface grid grid-cols-2 gap-4 rounded-dialog p-4 text-hero-fg"
          >
            <div className="flex flex-col gap-1">
              <span className="type-caption text-hero-muted">Buy from</span>
              {bestBuy ? (
                <span className="font-sans text-20 font-semibold tabular-nums">
                  {formatMoney("NGN", bestBuy)}
                </span>
              ) : (
                <Skeleton className="h-6 w-24 bg-hero-tile" />
              )}
            </div>
            <div className="flex flex-col gap-1">
              <span className="type-caption text-hero-muted">Sell for up to</span>
              {bestSell ? (
                <span className="font-sans text-20 font-semibold tabular-nums">
                  {formatMoney("NGN", bestSell)}
                </span>
              ) : (
                <Skeleton className="h-6 w-24 bg-hero-tile" />
              )}
            </div>
            <p className="col-span-2 flex items-center gap-2 border-t border-hero-fg/15 pt-3 type-caption text-hero-muted">
              <ShieldCheckIcon aria-hidden className="size-glyph-sm text-brand-solid" />
              Espees stay in escrow until the seller confirms the naira. Never pay outside the
              order.
            </p>
          </section>

          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-2">
              <span className="type-label text-fg-secondary">
                {side === "buy" ? "How much do you want to buy?" : "How much do you want to sell?"}
              </span>
              <span className="relative">
                <Input
                  inputMode="decimal"
                  placeholder="Any amount"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value.replace(/[^\d.]/g, ""))}
                  className="h-control-lg pr-16 tabular-nums"
                  aria-label="Amount in Espees"
                  aria-describedby="amount-hint"
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 right-control-x flex items-center type-body font-medium text-fg-muted"
                >
                  Espees
                </span>
              </span>
              <span id="amount-hint" className="type-caption text-fg-muted">
                We&apos;ll only show merchants who trade that amount.
              </span>
            </label>
            <p className="flex items-center gap-2.5 rounded-card bg-surface-default px-3 py-2.5 type-caption text-fg-secondary">
              You pay or get paid by bank transfer, straight between your bank and theirs. Espees
              move through your Espees app.
            </p>
            <div className="flex items-center justify-between">
              <span className="type-caption text-fg-muted">
                {current.isSuccess
                  ? `${shown.length} ${shown.length === 1 ? "offer" : "offers"}`
                  : " "}
              </span>
              <div className="flex gap-1 rounded-pill bg-surface-default p-1">
                {(["price", "speed"] as Sort[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={sort === option}
                    onClick={() => setSort(option)}
                    className={cn(
                      "h-7 cursor-pointer rounded-pill px-3 type-caption font-medium transition-[background-color,color]",
                      sort === option
                        ? "bg-surface-elevated text-fg shadow-raised"
                        : "text-fg-muted"
                    )}
                  >
                    {option === "price" ? "Best price" : "Fastest"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {current.isPending ? (
            <div role="status" className="flex flex-col gap-3">
              <span className="sr-only">Loading offers</span>
              {[0, 1, 2].map((row) => (
                <Skeleton key={row} className="h-56 rounded-dialog" />
              ))}
            </div>
          ) : current.isError ? (
            <div role="alert" className="flex flex-col items-center gap-3 py-10 text-center">
              <p className="type-body font-medium">The market didn&apos;t load</p>
              <p className="type-body-sm text-fg-muted">{current.error.message}</p>
              <Button
                variant="secondary"
                iconStart={<RefreshCwIcon aria-hidden />}
                onClick={() => void current.refetch()}
              >
                Try again
              </Button>
            </div>
          ) : shown.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <span className="grid size-14 place-items-center rounded-pill bg-surface-default text-fg-muted">
                <SearchIcon aria-hidden className="size-icon-md" />
              </span>
              <p className="type-body font-medium">No offers match</p>
              <p className="max-w-xs type-body-sm text-fg-muted">
                Try another amount, or clear it to see every offer.
              </p>
              <Button variant="secondary" size="sm" onClick={() => setAmount("")}>
                Show all offers
              </Button>
            </div>
          ) : (
            <Stagger key={`${side}-${sort}`} className="flex flex-col gap-3">
              {shown.map((offer) => (
                <StaggerItem key={offer.id}>
                  <OfferCard offer={offer} isBest={offer.id === bestId} />
                </StaggerItem>
              ))}
            </Stagger>
          )}
        </>
      )}
    </FlowScreen>
  );
}
