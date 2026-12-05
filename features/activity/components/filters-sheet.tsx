"use client";

import { CheckIcon, RotateCcwIcon } from "@worldstreet/icons";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { Activity } from "../api/schema";
import {
  CATEGORIES,
  NO_FILTERS,
  PERIODS,
  STATUSES,
  filterActivity,
  type Category,
  type Direction,
  type Filters,
  type StatusFilter,
} from "./filters";

function Chip({
  isOn,
  onClick,
  children,
}: {
  isOn: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={onClick}
      className={cn(
        "press flex h-10 cursor-pointer items-center gap-1.5 rounded-pill px-4 type-label-sm transition-[background-color,color,scale,box-shadow]",
        isOn
          ? "bg-brand-bg-subtle text-brand-text ring-1 ring-brand-border ring-inset"
          : "bg-surface-hover text-fg hover:bg-surface-strong"
      )}
    >
      {isOn && <CheckIcon aria-hidden className="size-glyph-sm" />}
      {children}
    </button>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 type-label text-fg-secondary">{title}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

// a draft the person edits; nothing changes on the list until they press Show
export function FiltersSheet({
  isOpen,
  onOpenChange,
  value,
  onApply,
  items,
  query,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  value: Filters;
  onApply: (filters: Filters) => void;
  items: Activity[];
  query: string;
}) {
  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="flex max-h-[92dvh] flex-col overscroll-contain rounded-t-dialog p-0"
      >
        {isOpen && (
          <Draft
            initial={value}
            items={items}
            query={query}
            onApply={(next) => {
              onApply(next);
              onOpenChange(false);
            }}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function Draft({
  initial,
  items,
  query,
  onApply,
}: {
  initial: Filters;
  items: Activity[];
  query: string;
  onApply: (filters: Filters) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const count = filterActivity(items, draft, query).length;
  const set = (patch: Partial<Filters>) => setDraft((current) => ({ ...current, ...patch }));

  return (
    <>
      <SheetHeader className="px-6 pt-6 pb-2 text-left">
        <SheetTitle className="type-heading-3">Filter activity</SheetTitle>
        <SheetDescription className="type-body-sm text-fg-muted">
          Narrow it down by date, type and status.
        </SheetDescription>
      </SheetHeader>

      <div className="flex flex-1 flex-col gap-7 overflow-y-auto px-6 py-4">
        <Group title="Date">
          {PERIODS.map((period) => (
            <Chip
              key={period.id}
              isOn={draft.period === period.id}
              onClick={() => set({ period: period.id })}
            >
              {period.label}
            </Chip>
          ))}
          {draft.period === "custom" && (
            <div className="grid w-full grid-cols-2 gap-3 pt-1">
              {!draft.from && !draft.to && (
                <p className="col-span-2 type-caption text-fg-muted">
                  Choose a start date, an end date, or both.
                </p>
              )}
              <label className="flex flex-col gap-1.5">
                <span className="type-caption text-fg-muted">From</span>
                <Input
                  type="date"
                  value={draft.from}
                  max={draft.to || undefined}
                  onChange={(event) => set({ from: event.target.value })}
                  className="h-control-lg"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="type-caption text-fg-muted">To</span>
                <Input
                  type="date"
                  value={draft.to}
                  min={draft.from || undefined}
                  onChange={(event) => set({ to: event.target.value })}
                  className="h-control-lg"
                />
              </label>
            </div>
          )}
        </Group>

        <Group title="Type">
          {CATEGORIES.map((category) => (
            <Chip
              key={category.id}
              isOn={draft.categories.includes(category.id)}
              onClick={() => set({ categories: toggle<Category>(draft.categories, category.id) })}
            >
              {category.label}
            </Chip>
          ))}
        </Group>

        <Group title="Money">
          {(
            [
              ["all", "In and out"],
              ["in", "Money in"],
              ["out", "Money out"],
            ] as [Direction, string][]
          ).map(([id, label]) => (
            <Chip key={id} isOn={draft.direction === id} onClick={() => set({ direction: id })}>
              {label}
            </Chip>
          ))}
        </Group>

        <Group title="Status">
          {STATUSES.map((status) => (
            <Chip
              key={status.id}
              isOn={draft.statuses.includes(status.id)}
              onClick={() => set({ statuses: toggle<StatusFilter>(draft.statuses, status.id) })}
            >
              {status.label}
            </Chip>
          ))}
        </Group>
      </div>

      <footer className="grid grid-cols-[auto_1fr] gap-3 border-t border-line-subtle px-6 pt-3 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
        <Button
          variant="ghost"
          size="xl"
          iconStart={<RotateCcwIcon aria-hidden />}
          onClick={() => setDraft(NO_FILTERS)}
        >
          Reset
        </Button>
        <Button size="xl" onClick={() => onApply(draft)} disabled={count === 0}>
          {count === 0 ? "No results" : `Show ${count} ${count === 1 ? "result" : "results"}`}
        </Button>
      </footer>
    </>
  );
}
