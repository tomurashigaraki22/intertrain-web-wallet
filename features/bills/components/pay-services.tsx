"use client";

import {
  AirtimeIcon,
  CableTvIcon,
  ElectricityIcon,
  InternationalTransferIcon,
  InternetIcon,
  MobileDataIcon,
  P2pTradingIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import { ListGroup, ListRow, RowIcon } from "@/components/ui/list-group";
import { toast } from "@/components/ui/toast";
import { notReadyMessage } from "@/lib/not-ready";

type Service = { title: string; detail: string; icon: WorldStreetIcon };

const GROUPS: { title: string; services: Service[] }[] = [
  {
    title: "Phone",
    services: [
      { title: "Airtime", detail: "MTN, Airtel, Glo, 9mobile", icon: AirtimeIcon },
      { title: "Data", detail: "Daily, weekly and monthly bundles", icon: MobileDataIcon },
    ],
  },
  {
    title: "Home",
    services: [
      { title: "Electricity", detail: "Ikeja, Eko, Abuja and 8 more", icon: ElectricityIcon },
      { title: "Cable TV", detail: "DStv, GOtv, StarTimes", icon: CableTvIcon },
      { title: "Internet", detail: "Spectranet, Smile, ipNX", icon: InternetIcon },
    ],
  },
  {
    title: "Money",
    services: [
      {
        title: "Send abroad",
        detail: "Kenya, Ghana, the UK and more",
        icon: InternationalTransferIcon,
      },
      { title: "P2P market", detail: "Buy and sell Kash with naira", icon: P2pTradingIcon },
    ],
  },
];

export function PayServices() {
  return (
    <div className="flex flex-col gap-6 px-gutter pt-2 pb-stack-lg md:px-0">
      <p className="px-1 type-body-sm text-fg-muted">Paid from your Spendable balance.</p>
      {GROUPS.map((group) => (
        <ListGroup key={group.title} title={group.title}>
          {group.services.map((service) => {
            const Icon = service.icon;
            return (
              <ListRow
                key={service.title}
                title={service.title}
                detail={service.detail}
                leading={
                  <RowIcon>
                    <Icon aria-hidden className="size-icon-sm" />
                  </RowIcon>
                }
                onSelect={() => {
                  const { title, description } = notReadyMessage(service.title);
                  toast.info(title, { description });
                }}
              />
            );
          })}
        </ListGroup>
      ))}
    </div>
  );
}
