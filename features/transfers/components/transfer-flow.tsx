"use client";

import {
  AlertCircleIcon,
  ArrowRightIcon,
  BankIcon,
  ChevronRightIcon,
  CircleCheckIcon,
  SearchIcon,
  UserPlusIcon,
} from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PartyMark } from "@/components/ui/party-mark";
import { SearchInput } from "@/components/ui/search-input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { brandIdOf } from "@/lib/brands";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Bank, Recipient } from "../api/schema";
import { useBanks, useRecipients, useResolveAccount } from "../hooks/use-transfers";

const MIN_KOBO = 10_000n;
const MAX_KOBO = 500_000_000n;
const PRESETS = [1_000, 5_000, 10_000, 20_000, 50_000, 100_000].map((naira) => ({
  label: `₦${naira.toLocaleString("en-NG")}`,
  value: String(naira),
}));

// shouldSave is honoured only after the money arrives, so a failed transfer saves nobody
type Payee = { name: string; accountNumber: string; bank: Bank; shouldSave: boolean };
type Step = "recipient" | "account" | "amount";

export type TransferOrder = Payee & { kobo: bigint; note: string };

function bankParty(id: string) {
  const brand = brandIdOf(id);
  return brand ? { type: "brand" as const, id: brand } : { type: "self" as const };
}

// banks without a logo of their own get a plain bank mark, not the generic transfer arrows
function BankMark({ id, className }: { id: string; className: string }) {
  const brand = brandIdOf(id);
  if (brand) return <PartyMark party={{ type: "brand", id: brand }} className={className} />;
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-pill bg-hero text-hero-fg",
        className
      )}
    >
      <BankIcon className="size-1/2" />
    </span>
  );
}

const mask = (accountNumber: string) => `${accountNumber.slice(0, 3)}****${accountNumber.slice(7)}`;

export function TransferFlow({
  availableKobo,
  onExit,
  onReview,
}: {
  availableKobo: bigint | null;
  onExit: () => void;
  onReview: (order: TransferOrder) => void;
}) {
  const [step, setStep] = useState<Step>("recipient");
  const [payee, setPayee] = useState<Payee | null>(null);
  const [cameFrom, setCameFrom] = useState<Step>("recipient");

  if (step === "account") {
    return (
      <AccountStep
        onBack={() => setStep("recipient")}
        onNext={(next) => {
          setPayee(next);
          setCameFrom("account");
          setStep("amount");
        }}
      />
    );
  }
  if (step === "amount" && payee) {
    return (
      <AmountStep
        payee={payee}
        availableKobo={availableKobo}
        onBack={() => setStep(cameFrom)}
        onReview={onReview}
      />
    );
  }
  return (
    <RecipientStep
      onBack={onExit}
      onNew={() => setStep("account")}
      onPick={(next) => {
        setPayee(next);
        setCameFrom("recipient");
        setStep("amount");
      }}
    />
  );
}

function RecipientStep({
  onBack,
  onNew,
  onPick,
}: {
  onBack: () => void;
  onNew: () => void;
  onPick: (payee: Payee) => void;
}) {
  const recipients = useRecipients();
  const banks = useBanks();
  const [query, setQuery] = useState("");
  const bankOf = (id: Recipient["bankId"]) => banks.data?.find((bank) => bank.id === id);
  const needle = query.trim().toLowerCase();
  const shown = (recipients.data ?? []).filter(
    (recipient) =>
      recipient.name.toLowerCase().includes(needle) || recipient.accountNumber.includes(needle)
  );

  return (
    <FlowScreen
      step={1}
      steps={3}
      onBack={onBack}
      title="Send to a bank"
      description="To any Nigerian bank account, from your Spend balance."
    >
      <Button
        variant="secondary"
        size="xl"
        className="w-full justify-start"
        iconStart={<UserPlusIcon aria-hidden />}
        onClick={onNew}
      >
        New recipient
      </Button>

      <section aria-labelledby="saved" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 id="saved" className="type-label text-fg-secondary">
            Saved recipients
          </h2>
        </div>
        <label className="relative block">
          <span className="sr-only">Search saved recipients</span>
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-control-x my-auto size-glyph-sm text-fg-muted"
          />
          <Input
            type="search"
            autoComplete="off"
            placeholder="Name or account number"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-10"
          />
        </label>
        {recipients.isPending ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        ) : recipients.isError ? (
          <div className="flex flex-col items-center gap-3 rounded-dialog bg-surface-default py-8 text-center">
            <p className="type-body-sm text-fg-muted">Saved recipients didn&apos;t load.</p>
            <Button variant="secondary" size="sm" onClick={() => void recipients.refetch()}>
              Try again
            </Button>
          </div>
        ) : shown.length === 0 ? (
          <p className="rounded-dialog bg-surface-default px-4 py-6 text-center type-body-sm text-fg-muted">
            {needle
              ? `No saved recipient matches "${query}".`
              : "People you send to will show here, so next time is one tap."}
          </p>
        ) : (
          <ul className="flex flex-col rounded-dialog bg-surface-default px-2 py-1">
            {shown.map((recipient) => {
              const bank = bankOf(recipient.bankId);
              return (
                <li key={recipient.id}>
                  <button
                    type="button"
                    disabled={!bank}
                    onClick={() =>
                      bank &&
                      onPick({
                        name: recipient.name,
                        accountNumber: recipient.accountNumber,
                        bank,
                        shouldSave: false,
                      })
                    }
                    className="press flex w-full cursor-pointer items-center gap-3 rounded-card px-2 py-2.5 text-left transition-[background-color,scale] hover:bg-surface-hover disabled:cursor-default"
                  >
                    <BankMark id={recipient.bankId} className="size-11" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate type-body font-medium">{recipient.name}</span>
                      <span className="truncate type-caption text-fg-muted tabular-nums">
                        {bank?.name ?? "Bank"} · {mask(recipient.accountNumber)}
                      </span>
                    </span>
                    <ArrowRightIcon aria-hidden className="size-glyph-sm text-fg-muted" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </FlowScreen>
  );
}

function AccountStep({ onBack, onNext }: { onBack: () => void; onNext: (payee: Payee) => void }) {
  const banks = useBanks();
  const [bank, setBank] = useState<Bank | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const [accountNumber, setAccountNumber] = useState("");
  const [shouldSave, setShouldSave] = useState(true);
  const [hasTried, setHasTried] = useState(false);
  const resolved = useResolveAccount(accountNumber, bank?.id ?? null);
  const isComplete = accountNumber.length === 10;

  const error = !hasTried
    ? null
    : !bank
      ? "Choose the bank first."
      : !isComplete
        ? "Account numbers have 10 digits."
        : resolved.isError
          ? resolved.error.message
          : null;

  const next = () => {
    setHasTried(true);
    if (!bank || !resolved.data) return;
    const payee = { name: resolved.data.name, accountNumber, bank, shouldSave };
    onNext(payee);
  };

  return (
    <FlowScreen
      step={2}
      steps={3}
      onBack={onBack}
      title="Who are you sending to?"
      description="We'll check the name on the account before any money moves."
      footer={
        <Button
          size="xl"
          className="w-full"
          iconEnd={<ArrowRightIcon aria-hidden />}
          isLoading={resolved.isFetching}
          onClick={next}
        >
          Continue
        </Button>
      }
    >
      <div className="flex flex-col gap-5">
        <button
          type="button"
          onClick={() => setIsPicking(true)}
          className="press flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-card bg-surface-default px-4 py-3 text-left transition-[background-color,scale] hover:bg-surface-hover"
        >
          {bank && <BankMark id={bank.id} className="size-10" />}
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="type-caption text-fg-muted">Bank</span>
            <span className={cn("truncate type-body font-medium", !bank && "text-fg-muted")}>
              {bank?.name ??
                (banks.isError ? "Banks didn't load. Tap to try again." : "Choose a bank")}
            </span>
          </span>
          <ChevronRightIcon aria-hidden className="size-glyph-sm text-fg-muted" />
        </button>
        <BankSheet
          isOpen={isPicking}
          onOpenChange={setIsPicking}
          banks={banks.data ?? null}
          isError={banks.isError}
          onRetry={() => void banks.refetch()}
          onPick={(picked) => {
            setBank(picked);
            setIsPicking(false);
            setHasTried(false);
          }}
        />

        <label className="flex flex-col gap-2">
          <span className="type-label text-fg-secondary">Account number</span>
          <Input
            inputMode="numeric"
            autoComplete="off"
            placeholder="10 digits"
            value={accountNumber}
            onChange={(event) => {
              setAccountNumber(event.target.value.replace(/\D/g, "").slice(0, 10));
              setHasTried(false);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby="account-hint"
            className="h-control-lg font-sans fs-18 tracking-widest tabular-nums"
          />
        </label>

        <div id="account-hint" aria-live="polite">
          {resolved.isFetching ? (
            <div className="flex items-center gap-3 rounded-card bg-surface-default p-3">
              <Skeleton className="size-9 rounded-pill" />
              <div className="flex flex-col gap-1.5">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          ) : resolved.data && bank && isComplete ? (
            <div className="flex items-center gap-3 rounded-card bg-success-bg-subtle p-3 text-success-text">
              <CircleCheckIcon aria-hidden className="size-icon-sm shrink-0" />
              <div className="flex min-w-0 flex-col">
                <span className="truncate type-body font-semibold text-fg">
                  {resolved.data.name}
                </span>
                <span className="type-caption">Name confirmed with {bank.name}</span>
              </div>
            </div>
          ) : error || resolved.isError ? (
            <p className="flex items-start gap-2 type-body-sm text-error-text">
              <AlertCircleIcon aria-hidden className="mt-0.5 size-glyph-sm shrink-0" />
              {error ?? resolved.error?.message}
            </p>
          ) : (
            <p className="type-body-sm text-fg-muted">
              The name shows here once the account number is complete.
            </p>
          )}
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={shouldSave}
          onClick={() => setShouldSave((value) => !value)}
          className="flex cursor-pointer items-center justify-between gap-4 rounded-card bg-surface-default px-4 py-3 text-left"
        >
          <span className="flex flex-col">
            <span className="type-body font-medium">Save this recipient</span>
            <span className="type-caption text-fg-muted">Send again in one tap next time</span>
          </span>
          <span
            aria-hidden
            className={cn(
              "relative h-7 w-12 shrink-0 rounded-pill transition-colors duration-fast",
              shouldSave ? "bg-brand-solid" : "bg-surface-strong"
            )}
          >
            <span
              className={cn(
                "absolute top-1 left-1 size-5 rounded-pill bg-surface-elevated shadow-raised transition-transform duration-fast",
                shouldSave && "translate-x-5"
              )}
            />
          </span>
        </button>
      </div>
    </FlowScreen>
  );
}

function AmountStep({
  payee,
  availableKobo,
  onBack,
  onReview,
}: {
  payee: Payee;
  availableKobo: bigint | null;
  onBack: () => void;
  onReview: (order: TransferOrder) => void;
}) {
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const kobo = value ? BigInt(Math.round(Number(value) * 100)) : 0n;

  const submit = () => {
    if (kobo < MIN_KOBO)
      return setError(`The smallest transfer is ${formatMoney("NGN", MIN_KOBO)}.`);
    if (kobo > MAX_KOBO) return setError(`The most at once is ${formatMoney("NGN", MAX_KOBO)}.`);
    if (availableKobo !== null && kobo > availableKobo) {
      return setError("That's more than your Spend balance.");
    }
    onReview({ ...payee, kobo, note: note.trim() });
  };

  return (
    <FlowScreen
      step={3}
      steps={3}
      onBack={onBack}
      title="How much?"
      footer={
        <>
          <label className="block">
            <span className="sr-only">Note for the recipient</span>
            <Input
              maxLength={60}
              placeholder="Add a note (optional)"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
          <Button
            size="xl"
            className="w-full"
            iconEnd={<ArrowRightIcon aria-hidden />}
            onClick={submit}
          >
            Review
          </Button>
        </>
      }
    >
      <button
        type="button"
        onClick={onBack}
        className="press mx-auto -mt-4 flex max-w-full cursor-pointer items-center gap-2 rounded-pill bg-surface-default py-1.5 pr-3.5 pl-1.5 transition-[background-color,scale] hover:bg-surface-hover"
      >
        <BankMark id={payee.bank.id} className="size-7" />
        <span className="truncate type-label-sm">
          {payee.name} · {payee.bank.name}
        </span>
        <span className="type-label-sm text-brand-text">Change</span>
      </button>
      <AmountPad
        symbol="₦"
        value={value}
        decimals={2}
        maxDigits={7}
        onChange={(next) => {
          setValue(next);
          setError(null);
        }}
        presets={PRESETS}
        error={error}
        hint={
          availableKobo === null ? null : (
            <span className="text-fg-muted">
              Spend balance{" "}
              <span className="font-medium text-fg tabular-nums">
                {formatMoney("NGN", availableKobo)}
              </span>
            </span>
          )
        }
      />
    </FlowScreen>
  );
}

export function transferRequest(order: TransferOrder) {
  return {
    kind: "transfer" as const,
    pocket: "spendable" as const,
    title: order.name,
    detail: `${order.bank.name} · ${mask(order.accountNumber)}`,
    party: bankParty(order.bank.id),
    target: {
      kind: "bank_transfer" as const,
      bankCode: order.bank.id,
      accountNumber: order.accountNumber,
    },
    amount: { unit: "kobo" as const, value: order.kobo },
    rows: [
      ["Account name", order.name],
      ["Bank", order.bank.name],
      ["Account number", order.accountNumber],
      ...(order.note ? [["Note", order.note] as [string, string]] : []),
    ] as [string, string][],
  };
}

function BankSheet({
  isOpen,
  onOpenChange,
  banks,
  isError,
  onRetry,
  onPick,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  banks: Bank[] | null;
  isError: boolean;
  onRetry: () => void;
  onPick: (bank: Bank) => void;
}) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = (banks ?? []).filter((bank) => bank.name.toLowerCase().includes(needle));
  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[85dvh] overflow-y-auto overscroll-contain rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        <SheetHeader className="p-0 text-left">
          <SheetTitle className="type-heading-3">Choose a bank</SheetTitle>
          <SheetDescription className="type-body-sm text-fg-muted">
            Any Nigerian bank or app.
          </SheetDescription>
        </SheetHeader>
        <div className="mt-4 flex flex-col gap-3">
          <SearchInput
            placeholder="Search banks"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {isError ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <p className="type-body-sm text-fg-muted">The bank list didn&apos;t load.</p>
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Try again
              </Button>
            </div>
          ) : !banks ? (
            <div className="flex flex-col gap-2">
              {[0, 1, 2, 3].map((row) => (
                <Skeleton key={row} className="h-12 rounded-card" />
              ))}
            </div>
          ) : shown.length === 0 ? (
            <p className="py-8 text-center type-body-sm text-fg-muted">No bank matches that.</p>
          ) : (
            <ul className="flex flex-col">
              {shown.map((bank) => (
                <li key={bank.id}>
                  <button
                    type="button"
                    onClick={() => onPick(bank)}
                    className="press flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-card px-2 py-2 text-left transition-[background-color,scale] hover:bg-surface-hover"
                  >
                    <BankMark id={bank.id} className="size-9" />
                    <span className="truncate type-body">{bank.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
