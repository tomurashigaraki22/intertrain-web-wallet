import {
  BankTransferIcon,
  ReceiptIcon,
  RefreshCwIcon,
  SendIcon,
  WalletIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatKashWhole, formatMoneyWhole } from "@/lib/money";
import type { Limit } from "../api/schema";
import { useLimits } from "../hooks/use-limits";
import { SettingsSheet } from "./settings-sheet";

const KINDS: Record<Limit["kind"], { label: string; icon: WorldStreetIcon }> = {
  bank_transfer: { label: "Bank transfers", icon: BankTransferIcon },
  bill: { label: "Bills and airtime", icon: ReceiptIcon },
  person: { label: "Sends to people", icon: SendIcon },
  wallet: { label: "Sends to wallets", icon: WalletIcon },
};

const money = (amount: bigint, unit: Limit["unit"]) =>
  unit === "kobo" ? formatMoneyWhole("NGN", amount) : formatKashWhole(amount);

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
      <LimitList isOpen={isOpen} />
      <p className="rounded-card bg-surface-default p-4 type-body-sm text-fg-secondary">
        Need more? Higher limits open when a payment partner verifies you. We&apos;ll ask inside
        that flow, only when you need it.
      </p>
    </SettingsSheet>
  );
}

function LimitList({ isOpen }: { isOpen: boolean }) {
  const limits = useLimits(isOpen);
  if (limits.isPending) {
    return (
      <div className="flex flex-col gap-3 rounded-dialog bg-surface-default p-4">
        {[0, 1, 2, 3].map((row) => (
          <Skeleton key={row} className="h-16 w-full" />
        ))}
      </div>
    );
  }
  if (limits.isError) {
    return (
      <div className="flex flex-col gap-3">
        <p role="alert" className="text-center type-body-sm text-error-text">
          {limits.error.message}
        </p>
        <Button
          size="lg"
          variant="secondary"
          iconStart={<RefreshCwIcon aria-hidden />}
          onClick={() => void limits.refetch()}
        >
          Try again
        </Button>
      </div>
    );
  }
  return (
    <ul className="flex flex-col divide-y divide-line-subtle rounded-dialog bg-surface-default px-4">
      {limits.data.limits.map((limit) => (
        <LimitRow key={limit.kind} limit={limit} />
      ))}
    </ul>
  );
}

function LimitRow({ limit }: { limit: Limit }) {
  const { label, icon: Icon } = KINDS[limit.kind];
  const { unit, daily, used, remaining } = limit;
  const share = daily > 0n ? Math.min(100, Number((used * 100n) / daily)) : 100;
  return (
    <li className="flex flex-col gap-3 py-4">
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-control bg-surface-elevated text-fg">
          <Icon aria-hidden className="size-icon-sm" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="type-body font-medium">{label}</span>
          <span className="type-caption text-fg-muted tabular-nums">
            {money(daily, unit)} a day
          </span>
        </span>
        {limit.on ? (
          <span className="flex flex-col items-end">
            <span className="type-body font-semibold tabular-nums">{money(remaining, unit)}</span>
            <span className="type-caption text-fg-muted">left</span>
          </span>
        ) : (
          <span className="type-body-sm text-fg-muted">Paused for now</span>
        )}
      </div>
      <div
        role="meter"
        aria-label={`${label}: ${money(used, unit)} used of ${money(daily, unit)}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={share}
        className="h-1.5 overflow-hidden rounded-pill bg-surface-strong"
      >
        <span className="block h-full rounded-pill bg-brand-solid" style={{ width: `${share}%` }} />
      </div>
      <span className="type-caption text-fg-muted tabular-nums">
        {used === 0n ? "Nothing used today" : `${money(used, unit)} used today`}
      </span>
    </li>
  );
}
