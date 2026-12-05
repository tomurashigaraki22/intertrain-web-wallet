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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Stagger, StaggerItem } from "@/components/ui/stagger";
import { toast } from "@/components/ui/toast";
import { formatMoney } from "@/lib/money";
import { notReadyMessage } from "@/lib/not-ready";

type Quick = { label: string; icon: WorldStreetIcon; href: string };

const QUICK: Quick[] = [
  { label: "Airtime", icon: AirtimeIcon, href: "/pay/airtime/" },
  { label: "Data", icon: MobileDataIcon, href: "/pay/data/" },
  { label: "Electricity", icon: ElectricityIcon, href: "/pay/electricity/" },
  { label: "Cable TV", icon: CableTvIcon, href: "/pay/cable/" },
];

type Service = {
  title: string;
  detail: string;
  icon: WorldStreetIcon;
  href?: string;
  badge?: ReactNode;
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
        detail: "Kenya, Ghana, the UK and more",
        icon: InternationalTransferIcon,
        href: "/pay/send-abroad/",
        badge: (
          <Badge tone="info" size="xs" variant="subtle">
            Soon
          </Badge>
        ),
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
        detail: "Daily, weekly and monthly plans on every network",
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
        detail: "Ikeja, Eko, Abuja and more. Token in seconds",
        icon: ElectricityIcon,
        href: "/pay/electricity/",
      },
      {
        title: "Cable TV",
        detail: "DStv, GOtv and StarTimes",
        icon: CableTvIcon,
        href: "/pay/cable/",
      },
      {
        title: "Internet",
        detail: "Spectranet, Smile and ipNX",
        icon: InternetIcon,
        href: "/pay/internet/",
      },
    ],
  },
  {
    title: "Trade",
    services: [
      {
        title: "P2P market",
        detail: "Buy and sell Kash with naira",
        icon: P2pTradingIcon,
        badge: (
          <Badge tone="info" size="xs" variant="subtle">
            Soon
          </Badge>
        ),
      },
    ],
  },
];

// the Pay tab: what you can spend, the four things people pay most, then everything by group
export function PayServices({ spendableKobo }: { spendableKobo: bigint | null }) {
  return (
    <Stagger className="flex flex-col gap-7 px-gutter pt-2 pb-stack-lg md:px-0">
      <StaggerItem>
        <section
          aria-label="Spendable balance"
          className="hero-surface flex items-center justify-between gap-3 rounded-dialog px-5 py-4 text-hero-fg"
        >
          <div className="flex flex-col gap-1">
            <span className="type-caption text-hero-muted">Spendable</span>
            {spendableKobo === null ? (
              <Skeleton className="h-7 w-28 bg-hero-tile" />
            ) : (
              <span className="font-sans text-24 font-semibold tracking-tight tabular-nums">
                {formatMoney("NGN", spendableKobo)}
              </span>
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

      <Stagger as="ul" className="grid grid-cols-4 gap-3">
        {QUICK.map(({ label, icon: Icon, href }) => (
          <StaggerItem as="li" key={label}>
            <Link
              href={href}
              className="press group flex flex-col items-center gap-2 rounded-card py-1 text-center transition-[scale]"
            >
              <span className="grid size-14 place-items-center rounded-card bg-brand-bg-subtle text-brand-text ring-1 ring-brand-border ring-inset transition-[box-shadow] group-hover:ring-brand-solid">
                <Icon aria-hidden className="size-icon-md" />
              </span>
              <span className="type-caption font-medium">{label}</span>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>

      {GROUPS.map((group) => (
        <StaggerItem key={group.title}>
          <section aria-labelledby={`pay-${group.title}`} className="flex flex-col gap-2">
            <h2 id={`pay-${group.title}`} className="px-1 type-label text-fg-secondary">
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
          {service.badge}
        </span>
        <span className="truncate type-caption text-fg-muted">{service.detail}</span>
      </span>
      <ChevronRightIcon aria-hidden className="size-glyph-sm shrink-0 text-fg-muted" />
    </>
  );
  const className =
    "press flex w-full cursor-pointer items-center gap-3 rounded-card px-2.5 py-3 text-left transition-[background-color,scale] hover:bg-surface-hover";

  return service.href ? (
    <Link href={service.href} className={className}>
      {body}
    </Link>
  ) : (
    <button
      type="button"
      className={className}
      onClick={() => {
        const { title, description } = notReadyMessage(service.title);
        toast.info(title, { description });
      }}
    >
      {body}
    </button>
  );
}
