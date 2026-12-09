"use client";

import {
  ArrowRightIcon,
  AtSignIcon,
  BankIcon,
  GiftIcon,
  InternationalTransferIcon,
  ScanQrCodeIcon,
  WalletIcon,
  SearchIcon,
  ZapIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useRecents } from "../hooks/use-recents";

type Way = {
  title: string;
  detail: string;
  icon: WorldStreetIcon;
  href: string;
  badge?: string;
  soon?: boolean;
};

const WAYS: Way[] = [
  {
    title: "Kash username",
    detail: "Arrives instantly",
    icon: AtSignIcon,
    href: "/send/username/",
    badge: "Free",
  },
  { title: "Bank account", detail: "Any bank in Nigeria", icon: BankIcon, href: "/pay/transfer/" },
  {
    title: "Give an Offering",
    detail: "Scan or type your church's tag",
    icon: GiftIcon,
    href: "/send/offering/",
    badge: "Free",
  },
  {
    title: "Abroad",
    detail: "Kenya, Ghana, the UK",
    icon: InternationalTransferIcon,
    href: "/pay/send-abroad/",
    soon: true,
  },
  {
    title: "Crypto wallet",
    detail: "Any network, the token they want",
    icon: WalletIcon,
    href: "/send/wallet/",
  },
];

function WayLink({ way, children }: { way: Way; children: ReactNode }) {
  const shape = "relative flex h-full flex-col gap-6 rounded-dialog bg-surface-default p-4";
  if (way.soon) {
    return (
      <div aria-disabled className={`${shape} cursor-not-allowed opacity-50`}>
        {children}
      </div>
    );
  }
  return (
    <Link
      href={way.href}
      className={`press group ${shape} transition-[background-color,scale] hover:bg-surface-hover`}
    >
      {children}
    </Link>
  );
}

function Recents() {
  const { data, status, refetch } = useRecents();

  return (
    <section aria-labelledby="send-recents" className="flex flex-col gap-3">
      <div className="flex items-center justify-between px-1">
        <h2 id="send-recents" className="type-label text-fg-secondary">
          Send again
        </h2>
        <Link href="/send/username/" className="type-label-sm text-fg-muted hover:text-fg">
          Find someone
        </Link>
      </div>
      {status === "error" ? (
        <button
          type="button"
          onClick={() => void refetch()}
          className="cursor-pointer rounded-dialog bg-surface-default px-4 py-5 text-left type-body-sm text-fg-muted"
        >
          Your recent people didn&apos;t load. Tap to try again.
        </button>
      ) : status === "success" && data.length === 0 ? (
        <p className="rounded-dialog bg-surface-default px-4 py-5 type-body-sm text-fg-muted">
          People you send to will show here, one tap from paying them again.
        </p>
      ) : (
        <ul className="-mx-gutter flex gap-3 overflow-x-auto px-gutter pb-1 md:mx-0 md:px-0">
          {status === "pending"
            ? Array.from({ length: 5 }, (_, index) => (
                <li key={index} className="flex w-18 shrink-0 flex-col items-center gap-2">
                  <Skeleton className="size-15 rounded-pill" />
                  <Skeleton className="h-3 w-10" />
                </li>
              ))
            : data.map((person) => (
                <li key={person.username} className="shrink-0">
                  <Link
                    href={`/send/username/?to=${encodeURIComponent(person.username)}`}
                    className="press flex w-18 flex-col items-center gap-2 transition-[scale]"
                  >
                    <span className="rounded-pill p-0.5 ring-1 ring-line">
                      <UserAvatar seed={person.username} className="size-14" />
                    </span>
                    <span className="w-full truncate text-center type-caption font-medium">
                      {person.firstName}
                    </span>
                  </Link>
                </li>
              ))}
        </ul>
      )}
    </section>
  );
}

// where every send starts: search a person, pay someone recent, or pick how the money leaves
export function SendHub() {
  return (
    <div className="flex flex-col gap-7 px-gutter pt-2 pb-stack-lg md:px-0">
      <div className="flex gap-2">
        <Link
          href="/send/username/"
          className="press flex h-control-lg flex-1 items-center gap-2.5 rounded-pill bg-surface-default px-4 text-fg-muted ring-1 ring-line-subtle transition-[background-color,scale] ring-inset hover:bg-surface-hover"
        >
          <SearchIcon aria-hidden className="size-glyph-sm" />
          <span className="type-body">Name or @username</span>
        </Link>
        <Link
          href="/send/scan/"
          aria-label="Scan a code to pay"
          className="press grid size-control-lg shrink-0 place-items-center rounded-pill bg-inverse-solid text-inverse-on-solid transition-[scale]"
        >
          <ScanQrCodeIcon aria-hidden className="size-icon-sm" />
        </Link>
      </div>

      <Recents />

      <section aria-labelledby="send-ways" className="flex flex-col gap-3">
        <h2 id="send-ways" className="px-1 type-label text-fg-secondary">
          Send to
        </h2>
        <ul className="grid grid-cols-2 gap-3">
          {WAYS.map((way) => {
            const Icon = way.icon;
            return (
              <li key={way.title}>
                <WayLink way={way}>
                  <span className="flex items-start justify-between">
                    <span className="grid size-11 place-items-center rounded-pill bg-surface-elevated text-fg shadow-raised">
                      <Icon aria-hidden className="size-icon-sm" />
                    </span>
                    {way.soon ? (
                      <Badge tone="neutral" variant="subtle" size="xs">
                        Coming soon
                      </Badge>
                    ) : (
                      way.badge && (
                        <Badge tone="success" variant="subtle" size="xs">
                          {way.badge}
                        </Badge>
                      )
                    )}
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="type-body font-medium">{way.title}</span>
                    <span className="type-caption text-fg-muted">{way.detail}</span>
                  </span>
                </WayLink>
              </li>
            );
          })}
        </ul>
      </section>

      <Link
        href="/send/username/"
        className="press flex items-center gap-3 rounded-dialog hero-surface px-4 py-4 text-hero-fg transition-[scale]"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-pill bg-hero-tile text-brand-solid">
          <ZapIcon aria-hidden className="size-icon-sm" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="type-body font-medium">Kash to Kash is always free</span>
          <span className="type-caption text-hero-muted">
            Send to any @username in seconds, no fees, any amount.
          </span>
        </span>
        <ArrowRightIcon aria-hidden className="size-glyph-sm shrink-0 text-hero-muted" />
      </Link>
    </div>
  );
}
