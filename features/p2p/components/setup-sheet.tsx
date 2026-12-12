"use client";

import { BankIcon, CheckIcon, WalletIcon } from "@worldstreet/icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/search-input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { espeesWalletSchema, type Bank, type P2pProfile } from "../api/schema";
import { useBanks, useSaveBank, useSaveEspeesWallet } from "../hooks/use-p2p";

// asked once, before the first trade: where Espees land, and for sellers where naira lands
export function SetupSheet({
  profile,
  needsBank,
  isOpen,
  onOpenChange,
  onReady,
}: {
  profile: P2pProfile;
  needsBank: boolean;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onReady: () => void;
}) {
  const askWallet = !profile.espeesWallet;
  const askBank = needsBank && !profile.bank;
  const [wallet, setWallet] = useState("");
  const [query, setQuery] = useState("");
  const [bank, setBank] = useState<Bank | null>(null);
  const [accountNumber, setAccountNumber] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const banks = useBanks(isOpen && askBank);
  const saveWallet = useSaveEspeesWallet();
  const saveBank = useSaveBank();
  const isSaving = saveWallet.isPending || saveBank.isPending;
  const needle = query.trim().toLowerCase();
  const shown = (banks.data ?? []).filter((item) => item.name.toLowerCase().includes(needle));

  const submit = async () => {
    setProblem(null);
    const parsed = espeesWalletSchema.safeParse(wallet);
    if (askWallet && !parsed.success) return setProblem(parsed.error.issues[0]?.message ?? null);
    if (askBank && !bank) return setProblem("Choose the bank you want to be paid into.");
    if (askBank && !/^\d{10}$/.test(accountNumber))
      return setProblem("Enter your 10-digit account number.");
    try {
      if (askWallet && parsed.success) await saveWallet.mutateAsync(parsed.data);
      if (askBank && bank)
        await saveBank.mutateAsync({ bankCode: bank.code, bankName: bank.name, accountNumber });
      onReady();
    } catch (failure) {
      setProblem(failure instanceof Error ? failure.message : "That didn't save. Try again.");
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        <SheetHeader className="p-0 text-left">
          <SheetTitle className="type-heading-3">Before your first trade</SheetTitle>
          <SheetDescription className="type-body-sm text-fg-muted">
            {askBank
              ? "Where your Espees come back to if a trade is canceled, and where buyers pay you."
              : "Where the Espees you buy are sent."}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-5 flex flex-col gap-5">
          {askWallet && (
            <label className="flex flex-col gap-2">
              <span className="flex items-center gap-2 type-label text-fg-secondary">
                <WalletIcon aria-hidden className="size-glyph-sm" />
                Your Espees wallet address
              </span>
              <Input
                value={wallet}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="Paste it from your Espees app"
                onChange={(event) => setWallet(event.target.value)}
                className="h-control-lg"
              />
              <span className="type-caption text-fg-muted">
                Open the Espees app, tap Receive, and copy the address shown.
              </span>
            </label>
          )}

          {askBank && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 flex items-center gap-2 type-label text-fg-secondary">
                <BankIcon aria-hidden className="size-glyph-sm" />
                The bank buyers pay into
              </legend>
              <SearchInput
                placeholder="Search banks"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {banks.isError ? (
                <div className="flex items-center justify-between gap-3 py-2">
                  <p className="type-body-sm text-fg-muted">The bank list didn&apos;t load.</p>
                  <Button variant="secondary" size="sm" onClick={() => void banks.refetch()}>
                    Try again
                  </Button>
                </div>
              ) : banks.isPending ? (
                <div role="status" className="flex flex-col gap-2">
                  <span className="sr-only">Loading banks</span>
                  {[0, 1, 2].map((row) => (
                    <Skeleton key={row} className="h-11 rounded-card" />
                  ))}
                </div>
              ) : shown.length === 0 ? (
                <p className="py-3 type-body-sm text-fg-muted">No bank matches that.</p>
              ) : (
                <ul
                  role="radiogroup"
                  aria-label="Bank"
                  className="flex max-h-52 flex-col overflow-y-auto rounded-card bg-surface-default"
                >
                  {shown.map((item) => (
                    <li key={item.code}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={bank?.code === item.code}
                        onClick={() => setBank(item)}
                        className={cn(
                          "flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 px-3 text-left type-body-sm transition-[background-color]",
                          bank?.code === item.code
                            ? "bg-surface-hover font-medium"
                            : "hover:bg-surface-hover"
                        )}
                      >
                        <span className="truncate">{item.name}</span>
                        {bank?.code === item.code && (
                          <CheckIcon
                            aria-hidden
                            className="size-glyph-sm shrink-0 text-brand-text"
                          />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <Input
                inputMode="numeric"
                maxLength={10}
                placeholder="10-digit account number"
                aria-label="Account number"
                value={accountNumber}
                onChange={(event) => setAccountNumber(event.target.value.replace(/\D/g, ""))}
                className="h-control-lg tabular-nums"
              />
              <span className="type-caption text-fg-muted">
                We check the name on the account, and show it to buyers so they pay the right
                person.
              </span>
            </fieldset>
          )}

          {problem && (
            <p role="alert" className="type-body-sm text-error-text">
              {problem}
            </p>
          )}

          <Button size="xl" className="w-full" isLoading={isSaving} onClick={() => void submit()}>
            Save and continue
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
