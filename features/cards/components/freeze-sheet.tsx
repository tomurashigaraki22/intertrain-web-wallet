"use client";

import { SnowflakeIcon, SunIcon } from "@worldstreet/icons";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

export function FreezeSheet({
  isOpen,
  isFrozen,
  isBusy,
  error,
  onOpenChange,
  onConfirm,
}: {
  isOpen: boolean;
  isFrozen: boolean;
  isBusy: boolean;
  error: string | null;
  onOpenChange: (isOpen: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        <div className="flex flex-col items-center gap-5 text-center">
          <span className="grid size-14 place-items-center rounded-pill bg-info-bg-subtle text-info-text">
            {isFrozen ? (
              <SunIcon aria-hidden className="size-icon-md" />
            ) : (
              <SnowflakeIcon aria-hidden className="size-icon-md" />
            )}
          </span>
          <SheetHeader className="items-center gap-1.5 p-0 text-center">
            <SheetTitle className="type-heading-3">
              {isFrozen ? "Unfreeze your card?" : "Freeze your card?"}
            </SheetTitle>
            <SheetDescription className="max-w-xs type-body-sm text-fg-muted">
              {isFrozen
                ? "Payments and ATM withdrawals will work again straight away."
                : "Every payment will be declined until you unfreeze it. Subscriptions on the card will fail too. Your balance stays safe."}
            </SheetDescription>
          </SheetHeader>
          {error && (
            <p role="alert" className="type-body-sm text-error-text">
              {error}
            </p>
          )}
          <div className="flex w-full flex-col gap-2">
            <Button
              size="xl"
              className="w-full"
              isLoading={isBusy}
              iconStart={isFrozen ? <SunIcon aria-hidden /> : <SnowflakeIcon aria-hidden />}
              onClick={onConfirm}
            >
              {isFrozen ? "Unfreeze card" : "Freeze card"}
            </Button>
            <Button
              variant="ghost"
              size="lg"
              className="w-full"
              onClick={() => onOpenChange(false)}
            >
              Keep it {isFrozen ? "frozen" : "on"}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
