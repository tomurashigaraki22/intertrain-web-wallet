"use client";

import { CheckIcon } from "@worldstreet/icons";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { CURRENCIES, type CurrencyCode } from "@/lib/currency";
import { cn } from "@/lib/utils";

type CurrencySheetProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  value: CurrencyCode;
  onChange: (code: CurrencyCode) => void;
  // a subset to choose from, with its own heading
  codes?: CurrencyCode[];
  // shown greyed with Coming soon, not choosable
  soon?: CurrencyCode[];
  title?: string;
  description?: string;
};

export function CurrencySheet({
  isOpen,
  onOpenChange,
  value,
  onChange,
  codes,
  soon = [],
  title = "Display currency",
  description = "Your balance stays in Kash. This only changes the currency its value is shown in.",
}: CurrencySheetProps) {
  const shown = codes ? CURRENCIES.filter((currency) => codes.includes(currency.code)) : CURRENCIES;
  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[85dvh] overscroll-contain rounded-t-dialog pb-[max(env(safe-area-inset-bottom),1rem)]"
      >
        <SheetHeader className="px-6 pt-6 pb-2 text-left">
          <SheetTitle className="type-heading-3">{title}</SheetTitle>
          <SheetDescription className="type-body-sm text-fg-muted">{description}</SheetDescription>
        </SheetHeader>
        <ul aria-label={title} className="flex flex-col overflow-y-auto px-3 pb-2">
          {shown.map((currency) => {
            const isSelected = currency.code === value;
            return (
              <li key={currency.code}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    onChange(currency.code);
                    onOpenChange(false);
                  }}
                  className={cn(
                    "press flex w-full cursor-pointer items-center gap-3 rounded-card px-3 py-3 text-left transition-[scale,background-color]",
                    isSelected ? "bg-surface-default" : "hover:bg-surface-hover"
                  )}
                >
                  <span
                    aria-hidden
                    className="grid size-10 shrink-0 place-items-center rounded-pill bg-surface-hover text-20"
                  >
                    {currency.flag}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="type-body font-medium">{currency.name}</span>
                    <span className="type-caption text-fg-muted">{currency.code}</span>
                  </span>
                  {isSelected && <CheckIcon aria-hidden className="size-icon-sm text-fg" />}
                </button>
              </li>
            );
          })}
          {CURRENCIES.filter((currency) => soon.includes(currency.code)).map((currency) => (
            <li key={currency.code}>
              <div
                aria-disabled
                className="flex w-full items-center gap-3 rounded-card px-3 py-3 opacity-disabled"
              >
                <span
                  aria-hidden
                  className="grid size-10 shrink-0 place-items-center rounded-pill bg-surface-hover text-20"
                >
                  {currency.flag}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="type-body font-medium">{currency.name}</span>
                  <span className="type-caption text-fg-muted">{currency.code}</span>
                </span>
                <Badge tone="neutral" variant="subtle" size="xs">
                  Coming soon
                </Badge>
              </div>
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
