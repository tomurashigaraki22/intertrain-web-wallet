import { ClockIcon } from "@worldstreet/icons";
import Link from "next/link";
import { Amount } from "@/components/ui/amount";
import { Badge } from "@/components/ui/badge";
import { PartyMark } from "@/components/ui/party-mark";
import type { TransactionStatus } from "@/lib/transaction-states";
import { cn } from "@/lib/utils";
import type { Activity } from "../api/schema";
import { amountParts, amountUnit, didMove, type ShownIn } from "./amount";

const STATUS: Record<Activity["status"], TransactionStatus | null> = {
  success: null,
  pending: "pending",
  failed: "failed",
  canceled: "canceled",
};

const LAGOS = "Africa/Lagos";
const time = new Intl.DateTimeFormat("en-NG", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: LAGOS,
});
const day = new Intl.DateTimeFormat("en-NG", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: LAGOS,
});
const shortDay = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  timeZone: LAGOS,
});

function ActivityRow({
  item,
  isHidden,
  showDay,
  shownIn,
}: {
  item: Activity;
  isHidden: boolean;
  showDay: boolean;
  shownIn: ShownIn;
}) {
  const status = STATUS[item.status];
  const sign = item.direction === "in" ? "+" : item.direction === "out" ? "−" : "";
  const when = new Date(item.at);

  return (
    <li>
      <Link
        href={`/activity/detail/?id=${encodeURIComponent(item.id)}`}
        className="press -mx-2 flex items-center gap-3 rounded-card px-2 py-3 transition-[background-color,scale] hover:bg-surface-hover"
      >
        <span className="relative shrink-0">
          <PartyMark party={item.counterparty} />
          {item.status === "pending" && (
            <span className="absolute -right-0.5 -bottom-0.5 grid size-4.5 place-items-center rounded-pill bg-surface-default">
              <ClockIcon aria-hidden className="size-3.5 text-warning-text" />
            </span>
          )}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate type-body font-medium">{item.title}</span>
          <span className="truncate type-caption text-fg-muted">
            <time dateTime={item.at}>
              {showDay ? `${shortDay.format(when)}, ${time.format(when)}` : time.format(when)}
            </time>
            {item.detail && ` · ${item.detail}`}
          </span>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-0.5">
          <span
            className={cn(
              "type-body font-medium tabular-nums",
              item.direction === "in" && "text-gain-text",
              !didMove(item) && "text-fg-muted line-through"
            )}
          >
            <span className="sr-only">
              {item.direction === "in"
                ? "Received "
                : item.direction === "out"
                  ? "Paid "
                  : "Moved "}
            </span>
            {!isHidden && <span aria-hidden>{sign}</span>}
            <Amount
              parts={amountParts(item, shownIn)}
              unit={amountUnit(item)}
              isHidden={isHidden}
              fractionClassName="text-inherit"
            />
          </span>
          {status && <Badge status={status} size="xs" variant="subtle" />}
        </div>
      </Link>
    </li>
  );
}

function groupByDay(items: Activity[]) {
  const groups: { label: string; items: Activity[] }[] = [];
  for (const item of items) {
    const label = day.format(new Date(item.at));
    const last = groups.at(-1);
    if (last?.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}

export function ActivityList({
  items,
  isHidden = false,
  isGrouped = false,
  shownIn = null,
}: {
  items: Activity[];
  isHidden?: boolean;
  isGrouped?: boolean;
  shownIn?: ShownIn;
}) {
  if (!isGrouped) {
    return (
      <ul className="flex flex-col rounded-card bg-surface-default px-4 py-1">
        {items.map((item) => (
          <ActivityRow key={item.id} item={item} isHidden={isHidden} shownIn={shownIn} showDay />
        ))}
      </ul>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      {groupByDay(items).map((group) => (
        <section key={group.label} aria-label={group.label} className="flex flex-col gap-2">
          <h3 className="px-1 type-label text-fg-muted">{group.label}</h3>
          <ul className="flex flex-col rounded-card bg-surface-default px-4 py-1">
            {group.items.map((item) => (
              <ActivityRow
                key={item.id}
                item={item}
                isHidden={isHidden}
                shownIn={shownIn}
                showDay={false}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
