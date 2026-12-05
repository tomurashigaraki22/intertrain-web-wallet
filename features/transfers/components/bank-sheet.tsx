"use client";

import { CheckIcon, SearchIcon } from "@worldstreet/icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PartyMark } from "@/components/ui/party-mark";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { Bank } from "../api/schema";
import { useBanks } from "../hooks/use-transfers";

export function BankSheet({
  isOpen,
  onOpenChange,
  value,
  onPick,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  value: Bank["id"] | null;
  onPick: (bank: Bank) => void;
}) {
  const banks = useBanks();
  const [query, setQuery] = useState("");
  const shown = (banks.data ?? []).filter((bank) =>
    bank.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        onOpenChange(open);
        if (!open) setQuery("");
      }}
    >
      <SheetContent
        side="bottom"
        className="flex max-h-[85dvh] flex-col overscroll-contain rounded-t-dialog pb-[max(env(safe-area-inset-bottom),1rem)]"
      >
        <SheetHeader className="gap-3 px-6 pt-6 pb-3 text-left">
          <SheetTitle className="type-heading-3">Choose a bank</SheetTitle>
          <SheetDescription className="sr-only">Search banks and pick one.</SheetDescription>
          <label className="relative block">
            <span className="sr-only">Search banks</span>
            <SearchIcon
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-control-x my-auto size-glyph-sm text-fg-muted"
            />
            <Input
              type="search"
              autoComplete="off"
              placeholder="Search banks"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-control-lg pl-10"
            />
          </label>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-3 pb-2">
          {banks.isPending ? (
            <div className="flex flex-col gap-2 px-3">
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="h-12" />
              ))}
            </div>
          ) : banks.isError ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <p className="type-body-sm text-fg-muted">Banks didn&apos;t load.</p>
              <Button variant="secondary" size="sm" onClick={() => void banks.refetch()}>
                Try again
              </Button>
            </div>
          ) : shown.length === 0 ? (
            <p className="py-8 text-center type-body-sm text-fg-muted">
              No bank matches &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <ul aria-label="Banks" className="flex flex-col">
              {shown.map((bank) => {
                const isChosen = bank.id === value;
                return (
                  <li key={bank.id}>
                    <button
                      type="button"
                      aria-pressed={isChosen}
                      onClick={() => {
                        onPick(bank);
                        onOpenChange(false);
                        setQuery("");
                      }}
                      className={cn(
                        "press flex w-full cursor-pointer items-center gap-3 rounded-card px-3 py-2.5 text-left transition-[background-color,scale]",
                        isChosen ? "bg-surface-default" : "hover:bg-surface-hover"
                      )}
                    >
                      <PartyMark party={{ type: "brand", id: bank.id }} className="size-10" />
                      <span className="flex-1 type-body font-medium">{bank.name}</span>
                      {isChosen && (
                        <CheckIcon aria-hidden className="size-glyph-sm text-brand-text" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
