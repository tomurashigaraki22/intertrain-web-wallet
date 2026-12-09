"use client";

import {
  AirtimeIcon,
  ArrowDownLeftIcon,
  BankTransferIcon,
  CableTvIcon,
  ChevronRightIcon,
  ElectricityIcon,
  InternationalTransferIcon,
  InternetIcon,
  MobileDataIcon,
  P2pTradingIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Stagger, StaggerItem } from "@/components/ui/stagger";
import type { CurrencyCode } from "@/lib/currency";
import { formatMoney } from "@/lib/money";
import { hasInternet } from "../api";

type Service = {
  title: string;
  detail: string;
  icon: WorldStreetIcon;
  href: string;
  badge?: ReactNode;
  soon?: boolean;
};

const GROUPS: { title: string; services: Service[] }[] = [
  {
    title: "Send money",
    services: [
      {
        title: "Bank transfer",
        detail: "Any bank or fintech in Nigeria",
        icon: BankTransferIcon,
        href: "/pay/transfer/",
      },
      {
        title: "Send abroad",
        detail: "Ghana, Kenya, South Africa and the UK",
        icon: InternationalTransferIcon,
        href: "/pay/send-abroad/",
        soon: true,
      },
    ],
  },
  {
    title: "Phone",
    services: [
      {
        title: "Airtime",
        detail: "MTN, Airtel, Glo and 9mobile",
        icon: AirtimeIcon,
        href: "/pay/airtime/",
      },
      {
        title: "Data",
        detail: "Daily, weekly and monthly plans",
        icon: MobileDataIcon,
        href: "/pay/data/",
      },
    ],
  },
  {
    title: "Home",
    services: [
      {
        title: "Electricity",
        detail: "Prepaid tokens in seconds",
        icon: ElectricityIcon,
        href: "/pay/electricity/",
      },
      {
        title: "Cable TV",
        detail: "DStv, GOtv and StarTimes",
        icon: CableTvIcon,
        href: "/pay/cable/",
      },
      ...(hasInternet
        ? [
            {
              title: "Internet",
              detail: "Spectranet, Smile and ipNX",
              icon: InternetIcon,
              href: "/pay/internet/",
            },
          ]
        : []),
    ],
  },
  {
    title: "Trade",
    services: [
      {
        title: "P2P market",
        detail: "Buy and sell Kash with naira, escrow protected",
        icon: P2pTradingIcon,
        href: "/p2p/",
        soon: true,
      },
    ],
  },
];

// the Pay tab: what you can spend, then everything you can pay, by group
export function PayServices({
  spendable,
}: {
  spendable: { minor: bigint; oldMinor?: bigint; currency: CurrencyCode } | null;
}) {
  return (
    <Stagger className="flex flex-col gap-7 px-gutter pt-2 pb-stack-lg md:px-0">
      <StaggerItem>
        <section
          aria-label="Spend balance"
          className="hero-surface flex items-center justify-between gap-3 rounded-dialog px-5 py-4 text-hero-fg"
        >
          <div className="flex flex-col gap-1">
            <span className="type-caption text-hero-muted">Spend</span>
            {spendable === null ? (
              <Skeleton className="h-7 w-28 bg-hero-tile" />
            ) : (
              <span className="font-sans text-24 font-semibold tracking-tight tabular-nums">
                {formatMoney(spendable.currency, spendable.minor)}
              </span>
            )}
            {spendable && (spendable.oldMinor ?? 0n) > 0n && (
              <Link
                href="/"
                className="type-caption text-hero-muted underline-offset-2 hover:underline"
              >
                + {formatMoney(spendable.currency, spendable.oldMinor ?? 0n)} in old Spend. Move it
                in from Home
              </Link>
            )}
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="bg-hero-tile text-hero-fg ring-hero-fg/20 hover:bg-hero-fg/20"
            iconStart={<ArrowDownLeftIcon aria-hidden />}
            asChild
          >
            <Link href="/cash-out/">Top up</Link>
          </Button>
        </section>
      </StaggerItem>

      {GROUPS.map((group) => (
        <StaggerItem key={group.title}>
          <section aria-labelledby={`pay-${group.title}`} className="flex flex-col gap-2">
            <h2 id={`pay-${group.title}`} className="px-1 type-label text-fg-muted">
              {group.title}
            </h2>
            <ul className="flex flex-col rounded-dialog bg-surface-default p-1.5">
              {group.services.map((service) => (
                <li key={service.title}>
                  <ServiceRow service={service} />
                </li>
              ))}
            </ul>
          </section>
        </StaggerItem>
      ))}
    </Stagger>
  );
}

function ServiceRow({ service }: { service: Service }) {
  const Icon = service.icon;
  const body = (
    <>
      <span className="grid size-11 shrink-0 place-items-center rounded-control bg-surface-elevated text-fg">
        <Icon aria-hidden className="size-icon-sm" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-2 type-body font-medium">
          {service.title}
          {service.soon ? (
            <Badge tone="neutral" variant="subtle" size="xs">
              Coming soon
            </Badge>
          ) : (
            service.badge
          )}
        </span>
        <span className="truncate type-caption text-fg-muted">{service.detail}</span>
      </span>
      <ChevronRightIcon aria-hidden className="size-glyph-sm shrink-0 text-fg-muted" />
    </>
  );
  const className =
    "press flex w-full cursor-pointer items-center gap-3 rounded-card px-2.5 py-3 text-left transition-[background-color,scale] hover:bg-surface-hover";

  if (service.soon) {
    return (
      <div aria-disabled className={`${className} cursor-not-allowed opacity-50`}>
        {body}
      </div>
    );
  }
  return (
    <Link href={service.href} className={className}>
      {body}
    </Link>
  );
}
