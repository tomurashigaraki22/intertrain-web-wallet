"use client";

import { AlertCircleIcon, CheckIcon, CircleCheckIcon } from "@worldstreet/icons";
import type { ReactNode } from "react";
import { PartyMark } from "@/components/ui/party-mark";
import { Skeleton } from "@/components/ui/skeleton";
import type { BrandId } from "@/lib/brands";
import { cn } from "@/lib/utils";

type Option<T extends BrandId> = { id: T; name: string; note?: string };

// brand tiles for picking who to pay; the chosen one gets the brand tint and a check
export function ProviderGrid<T extends BrandId>({
  label,
  options,
  value,
  onChange,
  columns = 3,
  hasError,
}: {
  label: string;
  options: Option<T>[];
  value: T | null;
  onChange: (id: T) => void;
  columns?: 3 | 4;
  hasError?: boolean;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 type-label text-fg-secondary">{label}</legend>
      <div className={cn("grid gap-2", columns === 4 ? "grid-cols-4" : "grid-cols-3")}>
        {options.map((option) => {
          const isChosen = option.id === value;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isChosen}
              onClick={() => onChange(option.id)}
              className={cn(
                "press relative flex cursor-pointer flex-col items-center gap-1.5 rounded-card px-1 py-3 text-center transition-[background-color,scale,box-shadow]",
                isChosen
                  ? "bg-brand-bg-subtle ring-1 ring-brand-border ring-inset"
                  : "bg-surface-default hover:bg-surface-hover",
                hasError && !value && "ring-1 ring-error-border ring-inset"
              )}
            >
              <PartyMark party={{ type: "brand", id: option.id }} className="size-9" />
              <span className="type-caption leading-tight font-medium">{option.name}</span>
              {isChosen && (
                <span className="absolute top-1.5 right-1.5 grid size-4 place-items-center rounded-pill bg-brand-solid text-brand-on-solid">
                  <CheckIcon aria-hidden className="size-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

// the result of checking a meter, smartcard or account number before paying
export function CustomerCheck({
  id,
  isChecking,
  error,
  name,
  lines = [],
  hint,
}: {
  id: string;
  isChecking: boolean;
  error: string | null;
  name: string | null;
  lines?: ReactNode[];
  hint: string;
}) {
  return (
    <div id={id} aria-live="polite">
      {isChecking ? (
        <div className="flex items-center gap-3 rounded-card bg-surface-default p-3">
          <Skeleton className="size-9 rounded-pill" />
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-28" />
          </div>
        </div>
      ) : error ? (
        <p className="flex items-start gap-2 type-body-sm text-error-text">
          <AlertCircleIcon aria-hidden className="mt-0.5 size-glyph-sm shrink-0" />
          {error}
        </p>
      ) : name ? (
        <div className="flex items-start gap-3 rounded-card bg-success-bg-subtle p-3 text-success-text">
          <CircleCheckIcon aria-hidden className="mt-0.5 size-icon-sm shrink-0" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate type-body font-semibold text-fg">{name}</span>
            {lines.map((line, index) => (
              <span key={index} className="type-caption text-fg-secondary">
                {line}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <p className="type-body-sm text-fg-muted">{hint}</p>
      )}
    </div>
  );
}

// the chip at the top of a later step that says who is being paid, and goes back to change it
export function PayeeChip({
  brand,
  label,
  onChange,
}: {
  brand: BrandId;
  label: string;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      className="press mx-auto -mt-4 flex max-w-full cursor-pointer items-center gap-2 rounded-pill bg-surface-default py-1.5 pr-3.5 pl-1.5 transition-[background-color,scale] hover:bg-surface-hover"
    >
      <PartyMark party={{ type: "brand", id: brand }} className="size-7" />
      <span className="truncate type-label-sm tabular-nums">{label}</span>
      <span className="type-label-sm text-brand-text">Change</span>
    </button>
  );
}
