"use client";

import {
  AirtimeIcon,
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
import { toast } from "@/components/ui/toast";
import { notReadyMessage } from "@/lib/not-ready";

type Service = { label: string; icon: WorldStreetIcon; href?: string };

const SERVICES: Service[] = [
  { label: "Airtime", icon: AirtimeIcon, href: "/pay/airtime/" },
  { label: "Data", icon: MobileDataIcon, href: "/pay/data/" },
  { label: "Electricity", icon: ElectricityIcon, href: "/pay/electricity/" },
  { label: "Cable TV", icon: CableTvIcon, href: "/pay/cable/" },
  { label: "Internet", icon: InternetIcon, href: "/pay/internet/" },
  { label: "Send abroad", icon: InternationalTransferIcon, href: "/pay/send-abroad/" },
  { label: "P2P market", icon: P2pTradingIcon, href: "/p2p/" },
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
    </>
  );

  if (service.href) {
    return (
      <Link href={service.href} className={tile}>
        {body}
      </Link>
    );
  }
  const { title, description } = notReadyMessage(service.label);
  return (
    <button type="button" className={tile} onClick={() => toast.info(title, { description })}>
      {body}
    </button>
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
