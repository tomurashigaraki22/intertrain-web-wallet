import type { Activity } from "../api/schema";
import { didMove } from "./amount";

export type Period = "all" | "today" | "7d" | "month" | "last-month" | "custom";
export type Category =
  "transfers" | "kash" | "add-money" | "cash-out" | "phone" | "utilities" | "cards";
export type Direction = "all" | "in" | "out";
export type StatusFilter = Activity["status"];

export type Filters = {
  period: Period;
  // yyyy-mm-dd, only used when period is custom
  from: string;
  to: string;
  categories: Category[];
  direction: Direction;
  statuses: StatusFilter[];
};

export const NO_FILTERS: Filters = {
  period: "all",
  from: "",
  to: "",
  categories: [],
  direction: "all",
  statuses: [],
};

export const PERIODS: { id: Period; label: string }[] = [
  { id: "all", label: "All time" },
  { id: "today", label: "Today" },
  { id: "7d", label: "7 days" },
  { id: "month", label: "This month" },
  { id: "last-month", label: "Last month" },
  { id: "custom", label: "Pick dates" },
];

export const CATEGORIES: { id: Category; label: string; kinds: Activity["kind"][] }[] = [
  { id: "transfers", label: "Bank transfers", kinds: ["transfer", "send_abroad"] },
  { id: "kash", label: "Kash sent and received", kinds: ["send", "receive", "p2p"] },
  { id: "add-money", label: "Added money", kinds: ["add_money"] },
  { id: "cash-out", label: "Cash out and moves", kinds: ["cash_out", "move"] },
  { id: "phone", label: "Airtime and data", kinds: ["airtime", "data"] },
  {
    id: "utilities",
    label: "Electricity, TV, internet",
    kinds: ["electricity", "cable", "internet"],
  },
  { id: "cards", label: "Kash Card", kinds: ["card"] },
];

export const STATUSES: { id: StatusFilter; label: string }[] = [
  { id: "success", label: "Completed" },
  { id: "pending", label: "Pending" },
  { id: "failed", label: "Failed" },
  { id: "canceled", label: "Canceled" },
];

const DAY = 86_400_000;

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// the window a period covers, as [from, to) in ms; null means no limit
export function periodRange(filters: Filters, now = new Date()): [number | null, number | null] {
  const today = startOfDay(now).getTime();
  switch (filters.period) {
    case "today":
      return [today, today + DAY];
    case "7d":
      return [today - 6 * DAY, today + DAY];
    case "month":
      return [new Date(now.getFullYear(), now.getMonth(), 1).getTime(), null];
    case "last-month":
      return [
        new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime(),
        new Date(now.getFullYear(), now.getMonth(), 1).getTime(),
      ];
    case "custom": {
      const from = filters.from ? new Date(`${filters.from}T00:00:00`).getTime() : null;
      const to = filters.to ? new Date(`${filters.to}T00:00:00`).getTime() + DAY : null;
      return [from, to];
    }
    default:
      return [null, null];
  }
}

// how many filters beyond the period are on, for the badge on the Filters button
export function activeCount(filters: Filters) {
  return (
    filters.categories.length + filters.statuses.length + (filters.direction === "all" ? 0 : 1)
  );
}

// search looks at what people remember: who, what, and the receipt details
export function filterActivity(
  items: Activity[],
  filters: Filters,
  query: string,
  now = new Date()
) {
  const [from, to] = periodRange(filters, now);
  const kinds = new Set(
    CATEGORIES.filter((category) => filters.categories.includes(category.id)).flatMap(
      (category) => category.kinds
    )
  );
  const needle = query.trim().toLowerCase();
  return items.filter((item) => {
    const at = new Date(item.at).getTime();
    if (from !== null && at < from) return false;
    if (to !== null && at >= to) return false;
    if (kinds.size > 0 && !kinds.has(item.kind)) return false;
    if (filters.direction !== "all" && item.direction !== filters.direction) return false;
    if (filters.statuses.length > 0 && !filters.statuses.includes(item.status)) return false;
    if (!needle) return true;
    const haystack = [item.title, item.detail, ...(item.receipt ?? []).flat()]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });
}

// money in and out across what is shown, in naira
export function totals(items: Activity[]) {
  let moneyIn = 0n;
  let moneyOut = 0n;
  for (const item of items) {
    if (!didMove(item)) continue;
    if (item.direction === "in") moneyIn += item.kobo;
    if (item.direction === "out") moneyOut += item.kobo;
  }
  return { moneyIn, moneyOut };
}
