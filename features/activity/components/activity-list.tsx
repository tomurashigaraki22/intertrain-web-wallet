import { ArrowsDownUpIcon, ClockIcon } from "@worldstreet/icons";
import { Amount } from "@/components/ui/amount";
import { UserAvatar } from "@/components/ui/user-avatar";
import { BRANDS } from "@/lib/brands";
import { nairaParts } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Activity } from "../api/schema";

const STATUS_LABEL: Record<Activity["status"], string | null> = {
  success: null,
  pending: "Pending",
  failed: "Failed",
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

function Mark({ counterparty }: { counterparty: Activity["counterparty"] }) {
  if (counterparty.type === "person") {
    return <UserAvatar seed={counterparty.username} className="size-11" />;
  }
  if (counterparty.type === "brand") {
    const brand = BRANDS[counterparty.id];
    return (
      <span
        aria-hidden
        className="grid size-11 place-items-center rounded-pill text-12 font-semibold tracking-tight"
        style={{ backgroundColor: brand.background, color: brand.color }}
      >
        {brand.label}
      </span>
    );
  }
  return (
    <span aria-hidden className="grid size-11 place-items-center rounded-pill bg-hero text-hero-fg">
      <ArrowsDownUpIcon className="size-glyph-sm" />
    </span>
  );
}

function ActivityRow({
  item,
  isHidden,
  showDay,
}: {
  item: Activity;
  isHidden: boolean;
  showDay: boolean;
}) {
  const status = STATUS_LABEL[item.status];
  const sign = item.direction === "in" ? "+" : item.direction === "out" ? "−" : "";
  const when = new Date(item.at);

  return (
    <li className="flex items-center gap-3 py-3">
      <span className="relative shrink-0">
        <Mark counterparty={item.counterparty} />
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
            item.status === "failed" && "text-fg-muted line-through"
          )}
        >
          <span className="sr-only">
            {item.direction === "in" ? "Received " : item.direction === "out" ? "Paid " : "Moved "}
          </span>
          {!isHidden && <span aria-hidden>{sign}</span>}
          <Amount
            parts={nairaParts(item.kobo)}
            isHidden={isHidden}
            fractionClassName="text-inherit"
          />
        </span>
        {status && (
          <span
            className={cn(
              "type-caption",
              item.status === "failed" ? "text-error-text" : "text-warning-text"
            )}
          >
            {status}
          </span>
        )}
      </div>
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
}: {
  items: Activity[];
  isHidden?: boolean;
  isGrouped?: boolean;
}) {
  if (!isGrouped) {
    return (
      <ul className="flex flex-col rounded-card bg-surface-default px-4 py-1">
        {items.map((item) => (
          <ActivityRow key={item.id} item={item} isHidden={isHidden} showDay />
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
              <ActivityRow key={item.id} item={item} isHidden={isHidden} showDay={false} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
