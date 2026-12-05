"use client";

import { ArrowRightIcon, ClockIcon } from "@worldstreet/icons";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  DEPOSIT_NETWORKS,
  DEPOSIT_TOKENS,
  type DepositNetwork,
  type DepositToken,
} from "../api/schema";
import { TokenMark } from "./token-mark";

export function TokenTabs({
  value,
  onChange,
}: {
  value: DepositToken;
  onChange: (token: DepositToken) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Token"
      className="grid grid-cols-2 gap-1 rounded-pill bg-surface-default p-1"
    >
      {DEPOSIT_TOKENS.map((token) => (
        <button
          key={token}
          role="tab"
          type="button"
          aria-selected={token === value}
          onClick={() => onChange(token)}
          className={cn(
            "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-pill type-label transition-[background-color,color]",
            token === value
              ? "bg-surface-elevated text-fg shadow-raised"
              : "text-fg-muted hover:text-fg"
          )}
        >
          <TokenMark token={token} className="size-5 text-12" />
          {token}
        </button>
      ))}
    </div>
  );
}

export function networksCarrying(token: DepositToken) {
  return DEPOSIT_NETWORKS.filter((network) => network.tokens.includes(token));
}

export function NetworkList({
  token,
  onPick,
}: {
  token: DepositToken;
  onPick: (network: DepositNetwork) => void;
}) {
  return (
    <ul className="flex flex-col gap-2">
      {networksCarrying(token).map((network, index) => (
        <li key={network.id}>
          <button
            type="button"
            onClick={() => onPick(network)}
            className="press flex w-full cursor-pointer items-center gap-3 rounded-dialog bg-surface-default px-4 py-3.5 text-left transition-[background-color,scale] hover:bg-surface-hover"
          >
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center rounded-control bg-surface-hover type-label text-fg-secondary"
            >
              {network.name.slice(0, 2)}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="type-body font-medium">{network.name}</span>
              <span className="flex items-center gap-1 type-caption text-fg-muted">
                <ClockIcon aria-hidden className="size-glyph-xs" />
                About {network.minutes} min
              </span>
            </span>
            {index === 0 && (
              <Badge tone="brand" variant="subtle" size="xs">
                Fastest
              </Badge>
            )}
            <ArrowRightIcon aria-hidden className="size-glyph-sm text-fg-muted" />
          </button>
        </li>
      ))}
    </ul>
  );
}
