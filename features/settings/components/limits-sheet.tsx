"use client";

import {
  BankTransferIcon,
  CardIcon,
  ReceiptIcon,
  SendIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import { SettingsSheet } from "./settings-sheet";

// mock limits in minor units (kobo, or hundredths of a Kash) until a provider sets them
const LIMITS: {
  label: string;
  icon: WorldStreetIcon;
  used: number;
  limit: number;
  per: "today" | "this month";
  unit: "NGN" | "KASH";
}[] = [
  {
    label: "Bank transfers",
    icon: BankTransferIcon,
    used: 4_500_000,
    limit: 500_000_000,
    per: "today",
    unit: "NGN",
  },
  {
    label: "Bills and airtime",
    icon: ReceiptIcon,
    used: 350_000,
    limit: 50_000_000,
    per: "today",
    unit: "NGN",
  },
  {
    label: "Sending Kash",
    icon: SendIcon,
    used: 2_500,
    limit: 1_000_000,
    per: "today",
    unit: "KASH",
  },
  {
    label: "Card spending",
    icon: CardIcon,
    used: 0,
    limit: 500_000,
    per: "this month",
    unit: "KASH",
  },
];

function money(minor: number, unit: "NGN" | "KASH") {
  const amount = (minor / 100).toLocaleString("en-NG");
  return unit === "KASH" ? `${amount} Kash` : `₦${amount}`;
}

// leads with what is left, since that is the question people bring here
export function LimitsSheet({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}) {
  return (
    <SettingsSheet
      title="Your limits"
      description="How much can leave your wallet. Daily limits reset at midnight, Lagos time."
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      <ul className="flex flex-col divide-y divide-line-subtle rounded-dialog bg-surface-default px-4">
        {LIMITS.map(({ label, icon: Icon, used, limit, per, unit }) => {
          const share = Math.min(100, (used / limit) * 100);
          return (
            <li key={label} className="flex flex-col gap-3 py-4">
              <div className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-control bg-surface-elevated text-fg">
                  <Icon aria-hidden className="size-icon-sm" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="type-body font-medium">{label}</span>
                  <span className="type-caption text-fg-muted tabular-nums">
                    {money(limit, unit)} {per === "today" ? "a day" : "a month"}
                  </span>
                </span>
                <span className="flex flex-col items-end">
                  <span className="type-body font-semibold tabular-nums">
                    {money(limit - used, unit)}
                  </span>
                  <span className="type-caption text-fg-muted">left</span>
                </span>
              </div>
              <div
                role="meter"
                aria-label={`${label}: ${money(used, unit)} used of ${money(limit, unit)}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(share)}
                className="h-1.5 overflow-hidden rounded-pill bg-surface-strong"
              >
                <span
                  className="block h-full rounded-pill bg-brand-solid"
                  style={{ width: `${share}%` }}
                />
              </div>
              <span className="type-caption text-fg-muted tabular-nums">
                {used === 0 ? `Nothing used ${per}` : `${money(used, unit)} used ${per}`}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="rounded-card bg-surface-default p-4 type-body-sm text-fg-secondary">
        Need more? Higher limits open when a payment partner verifies you. We&apos;ll ask inside
        that flow, only when you need it.
      </p>
    </SettingsSheet>
  );
}
