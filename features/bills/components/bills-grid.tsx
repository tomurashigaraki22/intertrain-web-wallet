"use client";

import {
  AirtimeIcon,
  BankTransferIcon,
  CableTvIcon,
  ElectricityIcon,
  InternationalTransferIcon,
  InternetIcon,
  MobileDataIcon,
  MoreIcon,
  P2pTradingIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import Link from "next/link";
import { hasInternet } from "../api";

type Service = { label: string; icon: WorldStreetIcon; href: string; soon?: boolean };

const SERVICES: Service[] = [
  { label: "Airtime", icon: AirtimeIcon, href: "/pay/airtime/" },
  { label: "Data", icon: MobileDataIcon, href: "/pay/data/" },
  { label: "Electricity", icon: ElectricityIcon, href: "/pay/electricity/" },
  { label: "Cable TV", icon: CableTvIcon, href: "/pay/cable/" },
  hasInternet
    ? { label: "Internet", icon: InternetIcon, href: "/pay/internet/" }
    : { label: "Transfer", icon: BankTransferIcon, href: "/pay/transfer/" },
  { label: "Send abroad", icon: InternationalTransferIcon, href: "/pay/send-abroad/", soon: true },
  { label: "P2P market", icon: P2pTradingIcon, href: "/p2p/", soon: true },
  { label: "More", icon: MoreIcon, href: "/pay/" },
];

const tile =
  "press group flex w-full cursor-pointer flex-col items-center gap-2 transition-[scale]";

function ServiceTile({ service }: { service: Service }) {
  const Icon = service.icon;
  const body = (
    <>
      <span className="grid size-12 place-items-center rounded-panel bg-surface-elevated text-fg transition-colors group-hover:bg-canvas">
        <Icon aria-hidden className="size-icon-md" />
      </span>
      <span className="type-caption text-center text-fg">{service.label}</span>
      {service.soon && <span className="type-caption text-fg-muted">Coming soon</span>}
    </>
  );

  if (service.soon) {
    return (
      <div aria-disabled className={`${tile} cursor-not-allowed opacity-50`}>
        {body}
      </div>
    );
  }
  return (
    <Link href={service.href} className={tile}>
      {body}
    </Link>
  );
}

export function BillsGrid() {
  return (
    <section aria-labelledby="pay-bills" className="flex flex-col gap-3 px-gutter md:px-0">
      <div className="flex items-baseline justify-between">
        <h2 id="pay-bills" className="type-heading-4">
          Pay bills
        </h2>
        <Link href="/pay/" className="type-label-sm text-fg-muted hover:text-fg">
          See all
        </Link>
      </div>
      <ul className="grid grid-cols-4 gap-x-2 gap-y-5 rounded-card bg-surface-default px-3 py-5">
        {SERVICES.map((service) => (
          <li key={service.label}>
            <ServiceTile service={service} />
          </li>
        ))}
      </ul>
    </section>
  );
}
