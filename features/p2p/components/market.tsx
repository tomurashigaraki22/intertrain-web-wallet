"use client";

import { RefreshCwIcon, SearchIcon, ShieldCheckIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Stagger, StaggerItem } from "@/components/ui/stagger";
import { dollarsToKash, formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { maxKashFor, methods, type Offer, type PayMethod, type Side } from "../api/schema";
import { useOffers, useOrders } from "../hooks/use-p2p";
import { METHOD_LABEL, isActive } from "./format";
import { OfferCard } from "./offer-card";
import { OrdersList } from "./orders-list";

type Tab = Side | "orders";
type Sort = "price" | "speed";

const TABS: { id: Tab; label: string }[] = [
  { id: "buy", label: "Buy Kash" },
  { id: "sell", label: "Sell Kash" },
  { id: "orders", label: "My orders" },
];

// for buying the lowest rate wins, for selling the highest
function sortOffers(offers: Offer[], side: Side, sort: Sort) {
  return [...offers].sort((a, b) => {
    if (sort === "speed") return a.merchant.releaseMinutes - b.merchant.releaseMinutes;
    const diff = side === "buy" ? a.rate - b.rate : b.rate - a.rate;
    return diff === 0n ? 0 : diff < 0n ? -1 : 1;
  });
}

function Chip({
  isOn,
  onClick,
  children,
}: {
  isOn: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={onClick}
      className={cn(
        "press h-9 shrink-0 cursor-pointer snap-start rounded-pill px-3.5 type-label-sm transition-[background-color,color,scale]",
        isOn
          ? "bg-inverse-solid text-inverse-on-solid"
          : "bg-surface-hover text-fg hover:bg-surface-strong"
      )}
    >
      {children}
    </button>
  );
}

export function P2pMarket({
  initialTab = "buy",
  onBack,
}: {
  initialTab?: Tab;
  onBack: () => void;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [method, setMethod] = useState<PayMethod | null>(null);
  const [amount, setAmount] = useState("");
  const [sort, setSort] = useState<Sort>("price");
  const side: Side = tab === "sell" ? "sell" : "buy";
  const buy = useOffers("buy");
  const sell = useOffers("sell");
  const current = side === "buy" ? buy : sell;
  const orders = useOrders();
  const activeCount = orders.data?.filter(isActive).length ?? 0;

  const wanted = Number(amount) > 0 ? dollarsToKash(Number(amount)) : null;
  const shown = sortOffers(
    (current.data ?? []).filter(
      (offer) =>
        (!method || offer.methods.includes(method)) &&
        (!wanted || (wanted >= offer.minKash && wanted <= maxKashFor(offer)))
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
      description="Buy and sell Kash with naira from verified merchants. Every trade is held in escrow."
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
              Kash stays in escrow until both sides confirm. Never pay outside the order.
            </p>
          </section>

          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-2">
              <span className="type-label text-fg-secondary">
                {side === "buy" ? "How much do you want to buy?" : "How much do you want to sell?"}
              </span>
              <span className="relative">
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 left-control-x flex items-center type-body font-medium text-fg-secondary"
                >
                  $
                </span>
                <Input
                  inputMode="decimal"
                  placeholder="Any amount"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value.replace(/[^\d.]/g, ""))}
                  className="h-control-lg pl-10 tabular-nums"
                  aria-label="Amount in dollars"
                  aria-describedby="amount-hint"
                />
              </span>
              <span id="amount-hint" className="type-caption text-fg-muted">
                We&apos;ll only show merchants who trade that amount.
              </span>
            </label>
            <div className="relative -mx-6">
              <div
                role="group"
                aria-label="Payment method"
                className="flex snap-x gap-2 overflow-x-auto scroll-px-6 px-6"
              >
                <Chip isOn={method === null} onClick={() => setMethod(null)}>
                  Any method
                </Chip>
                {methods.map((option) => (
                  <Chip key={option} isOn={method === option} onClick={() => setMethod(option)}>
                    {METHOD_LABEL[option]}
                  </Chip>
                ))}
                <span aria-hidden className="w-2 shrink-0" />
              </div>
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-linear-to-l from-canvas to-transparent"
              />
            </div>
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
                Try another amount or payment method.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setMethod(null);
                  setAmount("");
                }}
              >
                Show all offers
              </Button>
            </div>
          ) : (
            <Stagger key={`${side}-${sort}-${method}`} className="flex flex-col gap-3">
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
