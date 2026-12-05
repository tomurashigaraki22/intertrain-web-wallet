"use client";

import {
  AtSignIcon,
  BankIcon,
  ConnectWalletIcon,
  InternationalTransferIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import { ListGroup, ListRow, RowIcon } from "@/components/ui/list-group";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { UserAvatar } from "@/components/ui/user-avatar";
import { notReadyMessage } from "@/lib/not-ready";
import { useRecents } from "../hooks/use-recents";

type Way = { title: string; detail: string; icon: WorldStreetIcon };

const WAYS: Way[] = [
  { title: "Kash username", detail: "Free and instant", icon: AtSignIcon },
  { title: "Bank account", detail: "Any bank in Nigeria", icon: BankIcon },
  { title: "Abroad", detail: "Kenya, Ghana, the UK and more", icon: InternationalTransferIcon },
  { title: "Crypto wallet", detail: "They receive the token they choose", icon: ConnectWalletIcon },
];

function comingSoon(what: string) {
  const { title, description } = notReadyMessage(what);
  toast.info(title, { description });
}

function Recents() {
  const { data, status } = useRecents();
  if (status === "error" || (status === "success" && data.length === 0)) return null;

  return (
    <section aria-labelledby="recents" className="flex flex-col gap-3">
      <h2 id="recents" className="px-1 type-label text-fg-muted">
        Recent
      </h2>
      <ul className="-mx-gutter flex gap-4 overflow-x-auto px-gutter pb-1 md:mx-0 md:px-0">
        {status === "pending"
          ? Array.from({ length: 5 }, (_, index) => (
              <li key={index} className="flex w-16 shrink-0 flex-col items-center gap-2">
                <Skeleton className="size-14 rounded-pill" />
                <Skeleton className="h-3 w-10" />
              </li>
            ))
          : data.map((person) => (
              <li key={person.username} className="shrink-0">
                <button
                  type="button"
                  onClick={() => comingSoon(`Send to ${person.firstName}`)}
                  className="press flex w-16 cursor-pointer flex-col items-center gap-2 transition-[scale]"
                >
                  <UserAvatar seed={person.username} className="size-14" />
                  <span className="w-full truncate text-center type-caption">
                    {person.firstName}
                  </span>
                </button>
              </li>
            ))}
      </ul>
    </section>
  );
}

export function SendOptions() {
  return (
    <div className="flex flex-col gap-7 px-gutter pt-2 pb-stack-lg md:px-0">
      <Recents />
      <ListGroup title="Send to">
        {WAYS.map((way) => {
          const Icon = way.icon;
          return (
            <ListRow
              key={way.title}
              title={way.title}
              detail={way.detail}
              leading={
                <RowIcon>
                  <Icon aria-hidden className="size-icon-sm" />
                </RowIcon>
              }
              onSelect={() => comingSoon(`Send to a ${way.title.toLowerCase()}`)}
            />
          );
        })}
      </ListGroup>
    </div>
  );
}
