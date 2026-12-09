"use client";

import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  DownloadIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  XIcon,
} from "@worldstreet/icons";
import { useDeferredValue, useMemo, useState } from "react";
import { Amount } from "@/components/ui/amount";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { useHiddenBalances } from "@/hooks/use-hidden-balances";
import { cn } from "@/lib/utils";
import { useActivity } from "../hooks/use-activity";
import { ActivityList } from "./activity-list";
import { nairaShown, type ShownIn } from "./amount";
import {
  CATEGORIES,
  NO_FILTERS,
  PERIODS,
  STATUSES,
  activeCount,
  filterActivity,
  totals as sum,
  type Filters,
} from "./filters";
import { FiltersSheet } from "./filters-sheet";
import { StatementSheet } from "./statement-sheet";

const shortDate = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short" });

const QUICK = PERIODS.filter((period) => period.id !== "custom");

function periodLabel(filters: Filters) {
  if (filters.period === "custom" && !filters.from && !filters.to) return "All time";
  if (filters.period !== "custom") return PERIODS.find((p) => p.id === filters.period)?.label ?? "";
  const from = filters.from ? shortDate.format(new Date(`${filters.from}T00:00:00`)) : "Start";
  const to = filters.to ? shortDate.format(new Date(`${filters.to}T00:00:00`)) : "today";
  return `${from} to ${to}`;
}

export function ActivityScreen({
  holder,
  shownIn = null,
}: {
  holder: { name: string; username: string };
  shownIn?: ShownIn;
}) {
  const { data, status, error, refetch } = useActivity();
  const { isHidden } = useHiddenBalances();
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [isFiltering, setIsFiltering] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const shown = useMemo(
    () => (data ? filterActivity(data, filters, deferred) : []),
    [data, filters, deferred]
  );
  const totals = useMemo(() => (data ? sum(shown) : null), [data, shown]);
  const extra = activeCount(filters);
  const hasDates = filters.period !== "custom" || Boolean(filters.from || filters.to);
  const isFiltered = extra > 0 || (filters.period !== "all" && hasDates) || deferred.trim() !== "";
  const active: { label: string; clear: () => void }[] = [
    ...(filters.period === "custom" && (filters.from || filters.to)
      ? [
          {
            label: periodLabel(filters),
            clear: () => setFilters({ ...filters, period: "all" as const }),
          },
        ]
      : []),
    ...filters.categories.map((id) => ({
      label: CATEGORIES.find((category) => category.id === id)?.label ?? id,
      clear: () =>
        setFilters({ ...filters, categories: filters.categories.filter((c) => c !== id) }),
    })),
    ...(filters.direction !== "all"
      ? [
          {
            label: filters.direction === "in" ? "Money in" : "Money out",
            clear: () => setFilters({ ...filters, direction: "all" as const }),
          },
        ]
      : []),
    ...filters.statuses.map((id) => ({
      label: STATUSES.find((status) => status.id === id)?.label ?? id,
      clear: () => setFilters({ ...filters, statuses: filters.statuses.filter((s) => s !== id) }),
    })),
  ];

  return (
    <div className="flex flex-col gap-5 px-gutter pt-2 pb-stack-lg md:px-0">
      <section
        aria-label="Totals"
        className="flex flex-col gap-4 rounded-dialog bg-surface-default p-4"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="type-label text-fg-secondary">
            {isFiltered ? `${periodLabel(filters)} · ${shown.length} shown` : "All time"}
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="-my-1"
            iconStart={<DownloadIcon aria-hidden />}
            disabled={status !== "success"}
            onClick={() => setIsExporting(true)}
          >
            Statement
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Total
            label="Money in"
            icon={<ArrowDownLeftIcon aria-hidden className="size-glyph-sm" />}
            tone="in"
            kobo={totals?.moneyIn ?? null}
            isHidden={isHidden}
            shownIn={shownIn}
          />
          <Total
            label="Money out"
            icon={<ArrowUpRightIcon aria-hidden className="size-glyph-sm" />}
            tone="out"
            kobo={totals?.moneyOut ?? null}
            isHidden={isHidden}
            shownIn={shownIn}
          />
        </div>
      </section>

      <div className="flex flex-col gap-3">
        <SearchInput
          aria-label="Search activity"
          placeholder="Search names, numbers, meters"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="-mx-gutter flex items-center gap-2 overflow-x-auto px-gutter md:mx-0 md:px-0">
          <Button
            variant="secondary"
            size="sm"
            className="shrink-0"
            iconStart={<SlidersHorizontalIcon aria-hidden />}
            aria-label={extra > 0 ? `Filters, ${extra} on` : "Filters"}
            onClick={() => setIsFiltering(true)}
          >
            Filters
            {extra > 0 && (
              <Badge tone="brand" variant="filled" size="xs" className="-mr-1 min-w-5 px-1.5">
                {extra}
              </Badge>
            )}
          </Button>
          <span aria-hidden className="h-6 w-px shrink-0 bg-line" />
          <div role="toolbar" aria-label="When" className="flex gap-2">
            {QUICK.map((period) => (
              <button
                key={period.id}
                type="button"
                aria-pressed={period.id === filters.period || (period.id === "all" && !hasDates)}
                onClick={() => setFilters({ ...filters, period: period.id })}
                className={cn(
                  "press h-9 shrink-0 cursor-pointer rounded-pill px-4 type-label-sm transition-[background-color,color,scale]",
                  period.id === filters.period || (period.id === "all" && !hasDates)
                    ? "bg-inverse-solid text-inverse-on-solid"
                    : "bg-surface-hover text-fg hover:bg-surface-strong"
                )}
              >
                {period.label}
              </button>
            ))}
          </div>
        </div>
        {active.length > 0 && (
          <ul
            aria-label="Active filters"
            className="-mx-gutter flex items-center gap-2 overflow-x-auto px-gutter md:mx-0 md:px-0"
          >
            {active.map((item) => (
              <li key={item.label} className="shrink-0">
                <button
                  type="button"
                  onClick={item.clear}
                  aria-label={`Remove ${item.label}`}
                  className="press flex h-8 cursor-pointer items-center gap-1.5 rounded-pill bg-surface-default pr-2 pl-3 type-caption font-medium text-fg-secondary ring-1 ring-line-subtle ring-inset transition-[background-color,scale] hover:bg-surface-hover"
                >
                  {item.label}
                  <XIcon aria-hidden className="size-glyph-xs text-fg-muted" />
                </button>
              </li>
            ))}
            <li className="shrink-0">
              <button
                type="button"
                onClick={() => setFilters(NO_FILTERS)}
                className="h-8 cursor-pointer px-2 type-caption font-medium text-brand-text hover:underline"
              >
                Clear all
              </button>
            </li>
          </ul>
        )}
      </div>

      {status === "pending" && (
        <div role="status" className="flex flex-col gap-3">
          <span className="sr-only">Loading your activity</span>
          {Array.from({ length: 6 }, (_, row) => (
            <span key={row} className="flex items-center gap-3">
              <Skeleton className="size-11 rounded-pill" />
              <span className="flex flex-1 flex-col gap-1.5">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </span>
              <Skeleton className="h-4 w-16" />
            </span>
          ))}
        </div>
      )}
      {status === "error" && (
        <div role="alert" className="flex flex-col items-center gap-3 py-10 text-center">
          <p className="type-body font-medium">We couldn&apos;t load your activity</p>
          <p className="type-body-sm text-fg-muted">{error.message}</p>
          <Button variant="secondary" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      )}
      {status === "success" &&
        (shown.length > 0 ? (
          <ActivityList items={shown} isHidden={isHidden} shownIn={shownIn} isGrouped />
        ) : (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="grid size-14 place-items-center rounded-pill bg-surface-default text-fg-muted">
              <SearchIcon aria-hidden className="size-icon-md" />
            </span>
            <p className="type-body font-medium">
              {data.length === 0 ? "No transactions yet" : "Nothing matches"}
            </p>
            <p className="max-w-xs type-body-sm text-fg-muted">
              {data.length === 0
                ? "Money you add, send and spend shows up here."
                : "Try another word, or show everything."}
            </p>
            {data.length > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setFilters(NO_FILTERS);
                  setQuery("");
                }}
              >
                Show everything
              </Button>
            )}
          </div>
        ))}
      <StatementSheet
        isOpen={isExporting}
        onOpenChange={setIsExporting}
        items={data ?? []}
        shown={shown}
        shownLabel={isFiltered ? periodLabel(filters) : "All time"}
        holder={holder}
      />
      <FiltersSheet
        isOpen={isFiltering}
        onOpenChange={setIsFiltering}
        value={filters}
        onApply={setFilters}
        items={data ?? []}
        query={deferred}
      />
    </div>
  );
}

function Total({
  label,
  icon,
  tone,
  kobo,
  isHidden,
  shownIn,
}: {
  label: string;
  icon: React.ReactNode;
  tone: "in" | "out";
  kobo: bigint | null;
  isHidden: boolean;
  shownIn: ShownIn;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-card bg-surface-elevated p-3">
      <span className="flex items-center gap-2 type-caption text-fg-muted">
        <span
          className={cn(
            "grid size-6 place-items-center rounded-pill",
            tone === "in" ? "bg-gain-bg-subtle text-gain-text" : "bg-surface-hover text-fg"
          )}
        >
          {icon}
        </span>
        {label}
      </span>
      {kobo === null ? (
        <Skeleton className="h-6 w-24" />
      ) : (
        <span className="type-heading-4 tabular-nums">
          <Amount parts={nairaShown(kobo, shownIn)} isHidden={isHidden} />
        </span>
      )}
    </div>
  );
}
