"use client";

import {
  AddMoneyIcon,
  AirtimeIcon,
  ArrowsDownUpIcon,
  BankTransferIcon,
  BillsIcon,
  CashOutIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  EyeIcon,
  EyeOffIcon,
  MobileDataIcon,
  ReceiveMoneyIcon,
  SendIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Amount } from "@/components/ui/amount";
import { MoneyFigure } from "@/components/ui/money-figure";
import { Skeleton } from "@/components/ui/skeleton";
import { useHiddenBalances } from "@/hooks/use-hidden-balances";
import { CurrencySheet } from "@/components/ui/currency-sheet";
import { GlassAction } from "@/components/ui/glass-action";
import { useDisplayCurrency } from "@/hooks/use-display-currency";
import { SPENDABLE_CURRENCIES, useSpendableCurrency } from "@/hooks/use-spendable-currency";
import { KASH_VALUE_CURRENCIES } from "@/lib/currency";
import { priced } from "../lib/priced";
import { formatKash, formatMoneyWhole, kashParts, kashToMinor, moneyParts } from "@/lib/money";
import { duration, ease } from "@/lib/motion-tokens";
import type { Balances, Pocket } from "../api/schema";
import { MoveSheet } from "./move-sheet";
import { useBalances } from "../hooks/use-balances";

type HeroAction = { label: string; icon: WorldStreetIcon; href: string; isPrimary?: boolean };

const ACTIONS: Record<Pocket, HeroAction[]> = {
  kash: [
    { label: "Add money", icon: AddMoneyIcon, href: "/add-money/", isPrimary: true },
    { label: "Send", icon: SendIcon, href: "/send/" },
    { label: "Receive", icon: ReceiveMoneyIcon, href: "/receive/" },
    { label: "Cash out", icon: CashOutIcon, href: "/cash-out/" },
  ],
  spendable: [
    { label: "Transfer", icon: BankTransferIcon, href: "/pay/transfer/" },
    { label: "Airtime", icon: AirtimeIcon, href: "/pay/airtime/" },
    { label: "Data", icon: MobileDataIcon, href: "/pay/data/" },
    { label: "Pay bills", icon: BillsIcon, href: "/pay/" },
  ],
};

const LABEL: Record<Pocket, string> = { kash: "Kash ESP", spendable: "Spend" };

function HeroActionButton({ action }: { action: HeroAction }) {
  return (
    <GlassAction
      label={action.label}
      icon={action.icon}
      tone={action.isPrimary ? "brand" : "neutral"}
      href={action.href}
    />
  );
}

// Kash shows as a quantity with its value in the chosen currency; Spend is local money in its own
function usePocketCurrency(pocket: Pocket) {
  const display = useDisplayCurrency();
  const spendable = useSpendableCurrency();
  return pocket === "kash" ? display : spendable;
}

function Hero({ pocket, balances }: { pocket: Pocket; balances: Balances }) {
  const { isHidden, toggle } = useHiddenBalances();
  const { currency: chosen, setCurrency } = usePocketCurrency(pocket);
  const { currency, rate } = priced(balances, chosen);
  const [isPickingCurrency, setIsPickingCurrency] = useState(false);
  const reduced = useReducedMotion() ?? false;
  const amount = pocket === "kash" ? balances.kash : balances.spendable;
  const figure =
    pocket === "kash" ? kashParts(amount) : moneyParts(currency, kashToMinor(amount, rate));
  const old = balances.oldSpend ?? 0n;
  const reference =
    pocket === "kash"
      ? currency === "USD"
        ? `≈ ${formatMoneyWhole("USD", kashToMinor(amount, balances.rates.USD))}`
        : `≈ ${formatMoneyWhole(currency, kashToMinor(amount, rate))} · ${formatMoneyWhole("USD", kashToMinor(amount, balances.rates.USD))}`
      : old > 0n
        ? `+ ${formatMoneyWhole(currency, kashToMinor(old, rate))} in old Spend. Tap Move to bring it in`
        : `≈ ${formatKash(amount)}`;

  return (
    <section
      aria-label={`${LABEL[pocket]} balance`}
      className="hero-surface relative z-1 flex flex-col gap-7 overflow-hidden rounded-dialog px-6 pt-6 pb-7 text-hero-fg shadow-overlay"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={pocket}
          className="flex flex-col gap-3"
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6, filter: "blur(4px)" }}
          transition={{ duration: duration.standard, ease: ease.standard }}
        >
          <div className="flex items-center gap-3.5">
            <p className="flex items-baseline gap-1 type-label text-hero-muted">
              <PocketName pocket={pocket} />
            </p>
            <button
              type="button"
              aria-label={isHidden ? "Show balances" : "Hide balances"}
              aria-pressed={isHidden}
              onClick={toggle}
              className="press grid size-9 cursor-pointer place-items-center rounded-pill bg-hero-tile text-hero-fg transition-[scale,background-color] hover:bg-hero-fg/20"
            >
              {isHidden ? (
                <EyeOffIcon aria-hidden className="size-icon-sm" />
              ) : (
                <EyeIcon aria-hidden className="size-icon-sm" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setIsPickingCurrency(true)}
              aria-label={
                pocket === "kash"
                  ? `Value shown in ${currency}. Change currency`
                  : `Shown in ${currency}. Change currency`
              }
              className="press ml-auto flex h-8 cursor-pointer items-center gap-1 rounded-pill bg-hero-tile pr-2 pl-3 type-label-sm text-hero-fg transition-[scale,background-color] hover:bg-hero-fg/20"
            >
              {currency}
              <ChevronDownIcon aria-hidden className="size-glyph-xs" />
            </button>
          </div>
          <div className="relative overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={`${currency}-${isHidden}`}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: "60%", filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: "-60%", filter: "blur(6px)" }}
                transition={{ type: "spring", visualDuration: 0.4, bounce: 0.1 }}
              >
                <MoneyFigure parts={figure} isHidden={isHidden} mutedClassName="text-hero-muted" />
              </motion.div>
            </AnimatePresence>
          </div>
          <p className="type-body-sm text-hero-muted">
            {amount === 0n
              ? pocket === "kash"
                ? "Add money to get started"
                : "Move Kash here to pay bills and transfer"
              : isHidden
                ? "Balance hidden"
                : reference}
          </p>
        </motion.div>
      </AnimatePresence>
      <ul className="grid grid-cols-4 gap-2">
        {ACTIONS[pocket].map((action) => (
          <li key={action.label}>
            <HeroActionButton action={action} />
          </li>
        ))}
      </ul>
      <CurrencySheet
        isOpen={isPickingCurrency}
        onOpenChange={setIsPickingCurrency}
        value={currency}
        onChange={setCurrency}
        {...(pocket === "spendable"
          ? {
              codes: SPENDABLE_CURRENCIES,
              title: "Show Spend in",
              description: "Dollars by default. Switch to naira or another local currency.",
            }
          : {
              codes: KASH_VALUE_CURRENCIES,
              title: "Show Kash's value in",
              description: "Your balance stays in Kash. This picks the currency shown under it.",
            })}
      />
    </section>
  );
}

function BackTab({
  pocket,
  balances,
  onSwap,
}: {
  pocket: Pocket;
  balances: Balances;
  onSwap: () => void;
}) {
  const { isHidden } = useHiddenBalances();
  const { currency: chosen } = usePocketCurrency(pocket);
  const { currency, rate } = priced(balances, chosen);
  const amount = pocket === "kash" ? balances.kash : balances.spendable;

  return (
    <button
      type="button"
      onClick={onSwap}
      aria-label={`Show ${LABEL[pocket]} balance`}
      className="press -mt-7 flex h-23 w-full cursor-pointer items-end justify-between rounded-b-dialog bg-surface-default px-6 pb-4 text-left transition-[scale,background-color] hover:bg-surface-hover"
    >
      <span className="flex items-baseline gap-1 type-label text-fg-secondary">
        <PocketName pocket={pocket} />
      </span>
      <span className="flex items-center gap-1 type-body text-fg">
        <Amount
          parts={
            pocket === "kash" ? kashParts(amount) : moneyParts(currency, kashToMinor(amount, rate))
          }
          isHidden={isHidden}
        />
        <ChevronRightIcon aria-hidden className="size-glyph-sm text-fg-muted" />
      </span>
    </button>
  );
}

function MoveButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label="Move between Kash ESP and Spend"
      onClick={onClick}
      className="press absolute bottom-16 left-1/2 z-2 grid size-10 -translate-x-1/2 translate-y-1/2 cursor-pointer place-items-center rounded-pill bg-surface-elevated text-fg shadow-raised transition-[scale]"
    >
      <ArrowsDownUpIcon aria-hidden className="size-glyph-sm" />
    </button>
  );
}

function StackLoading() {
  return (
    <div role="status" className="flex flex-col">
      <span className="sr-only">Loading your balances</span>
      <Skeleton className="h-76 rounded-dialog" />
      <Skeleton className="-mt-7 h-23 rounded-b-dialog opacity-dim" />
    </div>
  );
}

function StackError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-dialog bg-surface-default p-6"
    >
      <p className="type-heading-4">We couldn&apos;t load your balances</p>
      <p className="type-body-sm text-fg-muted">
        {message} Your money is safe; only this view failed.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="press mt-1 h-control-sm cursor-pointer rounded-pill bg-surface-hover px-4 type-label transition-[scale,background-color] hover:bg-surface-strong"
      >
        Try again
      </button>
    </div>
  );
}

export function BalanceStack() {
  const { data, status, error, refetch } = useBalances();
  const [front, setFront] = useState<Pocket>("kash");
  const [isMoving, setIsMoving] = useState(false);
  const back: Pocket = front === "kash" ? "spendable" : "kash";

  return (
    <div className="px-gutter md:px-0">
      {status === "pending" && <StackLoading />}
      {status === "error" && <StackError message={error.message} onRetry={() => void refetch()} />}
      {status === "success" && (
        <div className="relative flex flex-col">
          <Hero pocket={front} balances={data} />
          <BackTab pocket={back} balances={data} onSwap={() => setFront(back)} />
          <MoveButton onClick={() => setIsMoving(true)} />
          <MoveSheet
            key={front}
            isOpen={isMoving}
            onOpenChange={setIsMoving}
            balances={data}
            initialFrom={front}
          />
        </div>
      )}
    </div>
  );
}

// "ESP" sits smaller and lighter than "Kash", as in the logo lockup
function PocketName({ pocket }: { pocket: Pocket }) {
  if (pocket === "spendable") return LABEL.spendable;
  return (
    <span>
      Kash<sup className="ml-0.5 fs-10 font-medium tracking-wide">ESP</sup>
    </span>
  );
}
