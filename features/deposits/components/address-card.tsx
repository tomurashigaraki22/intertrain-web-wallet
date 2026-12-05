"use client";

import { AlertTriangleIcon, CopyIcon, ShareIcon } from "@worldstreet/icons";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { DepositNetwork, DepositToken } from "../api/schema";
import { useDepositAddress } from "../hooks/use-deposits";
import { copyText, shareText } from "./copy";
import { QrCode } from "./qr-code";
import { TokenMark } from "./token-mark";

function grouped(address: string) {
  return address.match(/.{1,4}/g)?.join(" ") ?? address;
}

// where another wallet sends stablecoins, with the one warning that matters
export function AddressCard({ token, network }: { token: DepositToken; network: DepositNetwork }) {
  const deposit = useDepositAddress(token, network.id);

  if (deposit.isPending) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-dialog bg-surface-default p-6">
        <Skeleton className="size-56 rounded-card" />
        <Skeleton className="h-5 w-56" />
        <Skeleton className="h-12 w-full rounded-pill" />
      </div>
    );
  }
  if (deposit.isError) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-dialog bg-surface-default px-5 py-10 text-center">
        <p className="type-body-sm text-fg-muted">{deposit.error.message}</p>
        <Button variant="secondary" size="sm" onClick={() => void deposit.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const { address, minimum, confirmations } = deposit.data;
  const facts: [string, ReactNode][] = [
    ["Smallest deposit", `${minimum} Kash`],
    ["Arrives", `About ${network.minutes} min, after ${confirmations} confirmations`],
    [
      "You get",
      <Badge key="rate" tone="success" variant="subtle" size="sm">
        1 {token} = 1 Kash
      </Badge>,
    ],
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-5 rounded-dialog bg-surface-default p-5">
        <div className="flex items-center gap-2">
          <TokenMark token={token} className="size-7 text-14" />
          <span className="type-label">
            {token} on {network.name}
          </span>
        </div>
        <QrCode value={address} label={`Address for ${token} on ${network.name}`} />
        <button
          type="button"
          onClick={() => copyText("Address", address)}
          className="press flex w-full cursor-pointer items-center gap-3 rounded-card bg-surface-elevated px-4 py-3 text-left transition-[scale]"
        >
          <span className="min-w-0 flex-1 font-mono type-body-sm leading-relaxed break-all">
            {grouped(address)}
          </span>
          <CopyIcon aria-hidden className="size-glyph-sm shrink-0 text-fg-muted" />
          <span className="sr-only">Copy address</span>
        </button>
        <div className="grid w-full grid-cols-2 gap-2">
          <Button iconStart={<CopyIcon aria-hidden />} onClick={() => copyText("Address", address)}>
            Copy
          </Button>
          <Button
            variant="secondary"
            iconStart={<ShareIcon aria-hidden />}
            onClick={() =>
              shareText(`My ${token} address`, `${token} on ${network.name}: ${address}`)
            }
          >
            Share
          </Button>
        </div>
      </div>

      <div className="flex gap-3 rounded-dialog bg-warning-bg-subtle p-4">
        <AlertTriangleIcon
          aria-hidden
          className="mt-0.5 size-glyph-sm shrink-0 text-warning-text"
        />
        <p className="type-body-sm text-fg-secondary">
          Only send <strong className="font-semibold text-fg">{token}</strong> on{" "}
          <strong className="font-semibold text-fg">{network.name}</strong>. Another token, or the
          same token on another network, can be lost for good.
        </p>
      </div>

      <dl className="flex flex-col rounded-dialog bg-surface-default px-4 py-1">
        {facts.map(([label, value]) => (
          <div
            key={label}
            className="flex items-center justify-between gap-4 border-b border-line-subtle py-3 last:border-b-0"
          >
            <dt className="type-body-sm text-fg-muted">{label}</dt>
            <dd className="text-right type-body-sm font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
