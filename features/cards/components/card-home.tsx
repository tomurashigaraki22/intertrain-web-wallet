"use client";

import {
  ContactlessIcon,
  EyeIcon,
  GaugeIcon,
  GlobeIcon,
  PackageIcon,
  PlusIcon,
  SnowflakeIcon,
  SunIcon,
  TruckIcon,
  WalletIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { KashCardArt } from "@/components/ui/kash-card-art";
import { MoneyFigure } from "@/components/ui/money-figure";
import { toast } from "@/components/ui/toast";
import { useApprove } from "@/hooks/use-approve";
import { formatKash, kashToMinor, moneyParts, type MoneyParts } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Card, CardSecrets, CardSetting } from "../api/schema";
import { useRevealDetails, useSetFrozen, useSetSetting } from "../hooks/use-card";
import { CardDetailsSheet } from "./card-details-sheet";
import { CardTransactions } from "./card-transactions";
import { FreezeSheet } from "./freeze-sheet";
import { LimitsSheet } from "./limits-sheet";
import { SettingSwitch } from "./setting-switch";

// the card holds Kash, so its balance is a quantity with no currency sign
function kashParts(kash: bigint): MoneyParts {
  const parts = moneyParts("USD", kashToMinor(kash, 100n));
  return { ...parts, symbol: "", whole: parts.whole.slice(parts.symbol.length) };
}

const SETTINGS: { key: CardSetting; icon: WorldStreetIcon; title: string; detail: string }[] = [
  {
    key: "online",
    icon: GlobeIcon,
    title: "Online payments",
    detail: "Shops, apps and subscriptions",
  },
  {
    key: "contactless",
    icon: ContactlessIcon,
    title: "Tap to pay",
    detail: "Contactless in shops",
  },
  { key: "atm", icon: WalletIcon, title: "ATM withdrawals", detail: "Cash out at any ATM" },
];

export function CardHome({ card }: { card: Card }) {
  const reduced = useReducedMotion() ?? false;
  const approve = useApprove();
  const reveal = useRevealDetails();
  const freeze = useSetFrozen();
  const setting = useSetSetting();
  const [secrets, setSecrets] = useState<CardSecrets | null>(null);
  const [isFreezing, setIsFreezing] = useState(false);
  const [isLimiting, setIsLimiting] = useState(false);
  const isFrozen = card.status === "frozen";
  const isOrdered = card.status === "ordered";
  const closeDetails = useCallback(() => setSecrets(null), []);

  const showDetails = async () => {
    const approval = await approve({
      title: "Show your card details",
      amount: `•••• ${card.last4}`,
    });
    if (!approval) return;
    reveal.mutate(approval, {
      onSuccess: setSecrets,
      onError: (error) => toast.error(error.message),
    });
  };

  const used =
    card.monthlyLimit === 0n ? 0 : Number((card.spentThisMonth * 1000n) / card.monthlyLimit) / 10;

  return (
    <div className="flex flex-col gap-7 px-gutter pt-2 pb-stack-lg md:px-0">
      <div className="flex flex-col gap-5">
        <motion.div
          initial={reduced ? false : { y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", visualDuration: 0.45, bounce: 0.25 }}
          className="relative mx-auto w-full max-w-80"
        >
          <KashCardArt
            kind={card.kind === "virtual" ? "Virtual" : "Physical"}
            last4={card.last4}
            holder={card.nameOnCard}
            className={cn(
              "shadow-modal transition-[filter] duration-standard",
              isFrozen && "saturate-50"
            )}
          />
          <AnimatePresence>
            {isFrozen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 grid place-items-center rounded-card bg-info-bg-subtle/40 backdrop-blur-xs"
              >
                <Badge tone="info" variant="filled" size="lg" icon={<SnowflakeIcon aria-hidden />}>
                  Frozen
                </Badge>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <div className="flex flex-col gap-1 px-1">
          <div className="flex items-center justify-between gap-3">
            <span className="type-label text-fg-muted">Card balance</span>
            {isOrdered ? (
              <Badge tone="warning" icon={<TruckIcon aria-hidden />}>
                On its way
              </Badge>
            ) : isFrozen ? (
              <Badge tone="info" icon={<SnowflakeIcon aria-hidden />}>
                Frozen
              </Badge>
            ) : (
              <Badge
                status="completed"
                icon={<span className="size-1.5 rounded-pill bg-current" />}
              >
                Active
              </Badge>
            )}
          </div>
          <div className="flex items-end gap-2">
            <MoneyFigure parts={kashParts(card.balance)} className="text-fg" />
            <span className="pb-1 type-label text-fg-muted">Kash</span>
          </div>
        </div>

        <ul className="grid grid-cols-4 gap-2">
          <Tile icon={PlusIcon} label="Fund" href="/cards/fund/" isPrimary />
          <Tile
            icon={EyeIcon}
            label="Details"
            onPress={() => void showDetails()}
            isBusy={reveal.isPending}
            isDisabled={isOrdered}
          />
          <Tile
            icon={isFrozen ? SunIcon : SnowflakeIcon}
            label={isFrozen ? "Unfreeze" : "Freeze"}
            onPress={() => {
              freeze.reset();
              setIsFreezing(true);
            }}
            isDisabled={isOrdered}
          />
          <Tile icon={GaugeIcon} label="Limits" onPress={() => setIsLimiting(true)} />
        </ul>
      </div>

      {isOrdered && <Delivery createdAt={card.createdAt} />}

      <section
        aria-labelledby="card-limit"
        className="flex flex-col gap-3 rounded-dialog bg-surface-default p-4"
      >
        <div className="flex items-baseline justify-between">
          <h2 id="card-limit" className="type-label">
            Spent this month
          </h2>
          <span className="type-caption text-fg-muted tabular-nums">
            {formatKash(card.spentThisMonth)} of {formatKash(card.monthlyLimit)}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Monthly limit used"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(used)}
          className="h-2 overflow-hidden rounded-pill bg-surface-hover"
        >
          <motion.span
            className={cn("block h-full rounded-pill", used >= 90 ? "bg-warning-solid" : "bg-hero")}
            initial={reduced ? false : { width: 0 }}
            animate={{ width: `${Math.min(used, 100)}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        </div>
        <button
          type="button"
          onClick={() => setIsLimiting(true)}
          className="w-fit cursor-pointer type-label-sm text-brand-text hover:underline"
        >
          Change limit
        </button>
      </section>

      <section aria-labelledby="card-settings" className="flex flex-col gap-3">
        <h2 id="card-settings" className="px-1 type-heading-4">
          Card settings
        </h2>
        <ul className="flex flex-col rounded-dialog bg-surface-default p-1">
          {SETTINGS.filter((item) => card.kind === "physical" || item.key === "online").map(
            (item) => {
              const Icon = item.icon;
              return (
                <SettingSwitch
                  key={item.key}
                  icon={<Icon aria-hidden className="size-glyph-sm" />}
                  title={item.title}
                  detail={item.detail}
                  isOn={card.settings[item.key]}
                  isBusy={setting.isPending && setting.variables?.setting === item.key}
                  onChange={(isOn) =>
                    setting.mutate(
                      { setting: item.key, isOn },
                      { onError: (error) => toast.error(error.message) }
                    )
                  }
                />
              );
            }
          )}
        </ul>
      </section>

      <CardTransactions />

      <CardDetailsSheet secrets={secrets} nameOnCard={card.nameOnCard} onClose={closeDetails} />
      <FreezeSheet
        isOpen={isFreezing}
        isFrozen={isFrozen}
        isBusy={freeze.isPending}
        error={freeze.isError ? freeze.error.message : null}
        onOpenChange={setIsFreezing}
        onConfirm={() =>
          freeze.mutate(!isFrozen, {
            onSuccess: (next) => {
              setIsFreezing(false);
              toast.success(next.status === "frozen" ? "Card frozen" : "Card unfrozen");
            },
          })
        }
      />
      <LimitsSheet card={card} isOpen={isLimiting} onOpenChange={setIsLimiting} />
    </div>
  );
}

function Tile({
  icon: Icon,
  label,
  href,
  onPress,
  isPrimary,
  isBusy,
  isDisabled,
}: {
  icon: WorldStreetIcon;
  label: string;
  href?: string;
  onPress?: () => void;
  isPrimary?: boolean;
  isBusy?: boolean;
  isDisabled?: boolean;
}) {
  const body: ReactNode = (
    <>
      <span
        className={cn(
          "grid size-13 place-items-center rounded-pill transition-[background-color]",
          isPrimary
            ? "edge-solid bg-brand-solid text-brand-on-solid"
            : "bg-surface-default text-fg group-hover:bg-surface-hover",
          isBusy && "motion-safe:animate-pulse"
        )}
      >
        <Icon aria-hidden className="size-icon-sm" />
      </span>
      <span className="type-caption font-medium">{label}</span>
    </>
  );
  const className =
    "press group flex w-full cursor-pointer flex-col items-center gap-2 transition-[scale] disabled:cursor-default disabled:opacity-disabled";
  return (
    <li>
      {href ? (
        <Link href={href} className={className}>
          {body}
        </Link>
      ) : (
        <button
          type="button"
          onClick={onPress}
          disabled={isDisabled || isBusy}
          className={className}
        >
          {body}
        </button>
      )}
    </li>
  );
}

const STEPS = ["Ordered", "Printed", "Out for delivery", "Delivered"];

function Delivery({ createdAt }: { createdAt: string }) {
  // read once when shown; the steps don't need to tick over while the screen is open
  const [now] = useState(() => Date.now());
  const days = Math.floor((now - new Date(createdAt).getTime()) / 86_400_000);
  const reached = days >= 3 ? 2 : days >= 1 ? 1 : 0;
  return (
    <section
      aria-labelledby="delivery"
      className="flex flex-col gap-4 rounded-dialog bg-surface-default p-4"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-pill bg-warning-bg-subtle text-warning-text">
          <PackageIcon aria-hidden className="size-icon-sm" />
        </span>
        <div className="flex flex-col">
          <h2 id="delivery" className="type-body font-medium">
            Your card is on its way
          </h2>
          <p className="type-caption text-fg-muted">
            Usually 5 to 7 days. Use it online once it arrives.
          </p>
        </div>
      </div>
      <ol className="grid grid-cols-4 gap-2">
        {STEPS.map((step, index) => (
          <li key={step} className="flex flex-col gap-1.5">
            <span
              className={cn(
                "h-1 rounded-pill",
                index <= reached ? "bg-warning-solid" : "bg-surface-hover"
              )}
            />
            <span className={cn("type-caption", index <= reached ? "text-fg" : "text-fg-muted")}>
              {step}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
