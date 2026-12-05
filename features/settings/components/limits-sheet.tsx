"use client";

import { SettingsSheet } from "./settings-sheet";

// mock limits until a provider sets them; the bar shows what is left today
const LIMITS = [
  { label: "Bank transfers", used: 4_500_000, limit: 500_000_000, per: "a day" },
  { label: "Bills and airtime", used: 350_000, limit: 50_000_000, per: "a day" },
  { label: "Sending Kash", used: 0, limit: 10_000_000_000, per: "a day", isDollars: true },
  { label: "Card spending", used: 0, limit: 200_000_000, per: "a month", isDollars: true },
];

function money(minor: number, isDollars?: boolean) {
  return `${isDollars ? "$" : "₦"}${(minor / 100).toLocaleString("en-NG")}`;
}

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
      description="How much can leave your wallet. They reset at midnight, Lagos time."
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      <ul className="flex flex-col gap-5">
        {LIMITS.map((limit) => {
          const share = Math.min(100, (limit.used / limit.limit) * 100);
          return (
            <li key={limit.label} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <span className="type-body font-medium">{limit.label}</span>
                <span className="type-caption text-fg-muted tabular-nums">
                  {money(limit.limit, limit.isDollars)} {limit.per}
                </span>
              </div>
              <div
                role="meter"
                aria-label={`${limit.label} used`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(share)}
                className="h-2 overflow-hidden rounded-pill bg-surface-hover"
              >
                <span
                  className="block h-full rounded-pill bg-brand-solid"
                  style={{ width: `${Math.max(share, 1.5)}%` }}
                />
              </div>
              <span className="type-caption text-fg-muted tabular-nums">
                {money(limit.limit - limit.used, limit.isDollars)} left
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
