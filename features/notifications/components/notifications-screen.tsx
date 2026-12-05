"use client";

import {
  ArrowDownLeftIcon,
  BellIcon,
  CheckCheckIcon,
  GiftIcon,
  ReceiptIcon,
  ShieldAlertIcon,
} from "@worldstreet/icons";
import { PartyMark } from "@/components/ui/party-mark";
import { useRouter } from "next/navigation";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { Notification } from "../api/schema";
import { useMarkAllRead, useMarkRead, useNotifications } from "../hooks/use-notifications";

const KIND = {
  money_in: { icon: ArrowDownLeftIcon, tile: "bg-gain-bg-subtle text-gain-text" },
  payment: { icon: ReceiptIcon, tile: "bg-surface-hover text-fg" },
  security: { icon: ShieldAlertIcon, tile: "bg-warning-bg-subtle text-warning-text" },
  promo: { icon: GiftIcon, tile: "bg-brand-bg-subtle text-brand-text" },
} as const;

function ago(at: string) {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(at).getTime()) / 60_000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

function isToday(at: string) {
  return new Date(at).toDateString() === new Date().toDateString();
}

export function NotificationsScreen({ onBack }: { onBack: () => void }) {
  const router = useRouter();
  const { data, status, error, refetch } = useNotifications();
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const unread = data?.filter((item) => !item.isRead).length ?? 0;
  const groups = data
    ? [
        { label: "Today", items: data.filter((item) => isToday(item.at)) },
        { label: "Earlier", items: data.filter((item) => !isToday(item.at)) },
      ].filter((group) => group.items.length > 0)
    : [];

  const open = (item: Notification) => {
    if (!item.isRead) markRead.mutate(item.id);
    router.push(item.href);
  };

  return (
    <FlowScreen
      onBack={onBack}
      title="Notifications"
      description={
        status === "success" ? (unread > 0 ? `${unread} new` : "You're all caught up.") : undefined
      }
    >
      {status === "success" && unread > 0 && (
        <Button
          variant="secondary"
          size="sm"
          className="-mt-4 w-fit"
          iconStart={<CheckCheckIcon aria-hidden />}
          isLoading={markAll.isPending}
          onClick={() => markAll.mutate()}
        >
          Mark all as read
        </Button>
      )}

      {status === "pending" && (
        <div role="status" className="flex flex-col gap-4">
          <span className="sr-only">Loading notifications</span>
          {Array.from({ length: 5 }, (_, row) => (
            <span key={row} className="flex gap-3">
              <Skeleton className="size-10 rounded-pill" />
              <span className="flex flex-1 flex-col gap-1.5">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-4/5" />
              </span>
            </span>
          ))}
        </div>
      )}

      {status === "error" && (
        <div role="alert" className="flex flex-col items-center gap-3 py-10 text-center">
          <p className="type-body font-medium">We couldn&apos;t load your notifications</p>
          <p className="type-body-sm text-fg-muted">{error.message}</p>
          <Button variant="secondary" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      )}

      {status === "success" && data.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <span className="grid size-16 place-items-center rounded-pill bg-surface-default text-fg-muted">
            <BellIcon aria-hidden className="size-icon-lg" />
          </span>
          <p className="type-body font-medium">Nothing yet</p>
          <p className="max-w-xs type-body-sm text-fg-muted">
            Money in, payments and security alerts will show up here.
          </p>
        </div>
      )}

      {groups.map((group) => (
        <section key={group.label} aria-label={group.label} className="flex flex-col gap-2">
          <h2 className="px-1 type-label text-fg-muted">{group.label}</h2>
          <ul className="flex flex-col rounded-dialog bg-surface-default p-1">
            {group.items.map((item) => {
              const { icon: Icon, tile } = KIND[item.kind];
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => open(item)}
                    className="press flex w-full cursor-pointer gap-3 rounded-card px-3 py-3 text-left transition-[background-color,scale] hover:bg-surface-hover"
                  >
                    {item.party ? (
                      <PartyMark party={item.party} className="size-10" />
                    ) : (
                      <span
                        className={cn(
                          "grid size-10 shrink-0 place-items-center rounded-pill",
                          tile
                        )}
                      >
                        <Icon aria-hidden className="size-icon-sm" />
                      </span>
                    )}
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex items-start justify-between gap-2">
                        <span
                          className={cn(
                            "type-body-sm",
                            item.isRead ? "font-normal text-fg-secondary" : "font-semibold text-fg"
                          )}
                        >
                          {item.title}
                        </span>
                        <span className="shrink-0 pt-0.5 type-caption text-fg-muted">
                          {ago(item.at)}
                        </span>
                      </span>
                      <span className="type-caption text-fg-muted">{item.body}</span>
                    </span>
                    {!item.isRead && (
                      <span className="mt-1.5 size-2 shrink-0 rounded-pill bg-brand-solid">
                        <span className="sr-only">Unread</span>
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </FlowScreen>
  );
}
