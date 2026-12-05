"use client";

import {
  ArrowRightIcon,
  BankIcon,
  CheckIcon,
  ClockIcon,
  ConnectWalletIcon,
  CopyIcon,
  InfoIcon,
  ShareIcon,
  WalletIcon,
} from "@worldstreet/icons";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatKashDollars, formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type {
  DepositAccount,
  DepositNetwork,
  DepositToken,
  OnrampQuote,
  PendingDeposit,
} from "../api/schema";
import { useDepositAccount, useOnrampQuote, useReportBankTransfer } from "../hooks/use-deposits";
import { AddressCard } from "./address-card";
import { copyText, shareText } from "./copy";
import { NetworkList, TokenTabs } from "./network-picker";

type Step = "method" | "amount" | "account" | "pending" | "network" | "address";

const MIN_KOBO = 100_000n;
const MAX_KOBO = 500_000_000n;
const PRESETS = [5_000, 10_000, 20_000, 50_000, 100_000, 200_000].map((naira) => ({
  label: `₦${naira.toLocaleString("en-NG")}`,
  value: String(naira),
}));

// naira by bank transfer (Onswitch) or stablecoins from another wallet; nothing here asks for approval
export function AddMoneyFlow({ onExit, onDone }: { onExit: () => void; onDone: () => void }) {
  const [step, setStep] = useState<Step>("method");
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState<OnrampQuote | null>(null);
  const [pending, setPending] = useState<PendingDeposit | null>(null);
  const [token, setToken] = useState<DepositToken>("USDT");
  const [network, setNetwork] = useState<DepositNetwork | null>(null);
  const kobo = value ? BigInt(value) * 100n : 0n;
  const quote = useOnrampQuote(step === "amount" ? kobo : 0n);
  const account = useDepositAccount(step === "account");
  const report = useReportBankTransfer();

  if (step === "method") {
    return (
      <FlowScreen
        onBack={onExit}
        title="Add money"
        description="It arrives as Kash, your digital dollars. 1 Kash is always $1."
      >
        <div className="flex flex-col gap-3">
          <MethodCard
            icon={<BankIcon aria-hidden className="size-icon-sm" />}
            title="Bank transfer"
            detail="Send naira from any Nigerian bank or app. Lands as Kash in minutes."
            badge="Recommended"
            facts={["₦1,553 ≈ $1", "1% fee", "Any amount"]}
            onPick={() => setStep("amount")}
          />
          <MethodCard
            icon={<ConnectWalletIcon aria-hidden className="size-icon-sm" />}
            title="From a crypto wallet"
            detail="Send USDT or USDC from an exchange or another wallet."
            facts={["1 USDT = 1 Kash", "No Kash fee"]}
            onPick={() => setStep("network")}
          />
        </div>
      </FlowScreen>
    );
  }

  if (step === "amount") {
    const submit = () => {
      if (kobo < MIN_KOBO) return setError(`Add at least ${formatMoney("NGN", MIN_KOBO)}.`);
      if (kobo > MAX_KOBO) return setError(`The most at once is ${formatMoney("NGN", MAX_KOBO)}.`);
      if (!quote.data || quote.data.kobo !== kobo) return;
      setLocked(quote.data);
      setStep("account");
    };
    return (
      <FlowScreen
        step={1}
        steps={3}
        onBack={() => setStep("method")}
        title="How much naira?"
        footer={
          <Button
            size="xl"
            className="w-full"
            isLoading={kobo > 0n && quote.isFetching && quote.data?.kobo !== kobo}
            iconEnd={<ArrowRightIcon aria-hidden />}
            onClick={submit}
          >
            Get account details
          </Button>
        }
      >
        <AmountPad
          symbol="₦"
          value={value}
          decimals={0}
          maxDigits={9}
          onChange={(next) => {
            setValue(next);
            setError(null);
          }}
          presets={PRESETS}
          error={error}
          hint={
            kobo === 0n ? (
              <span className="text-fg-muted">From any Nigerian bank or app</span>
            ) : quote.data ? (
              <span className="flex flex-col items-center gap-0.5">
                <span className="text-fg-secondary">
                  You get{" "}
                  <span className="font-semibold text-fg tabular-nums">
                    ≈ {formatKashDollars(quote.data.kash)}
                  </span>{" "}
                  Kash
                </span>
                <span className="type-caption text-fg-muted tabular-nums">
                  Fee {formatMoney("NGN", quote.data.fee)} · ₦
                  {(Number(quote.data.rate) / 100).toLocaleString("en-NG")} = $1
                </span>
              </span>
            ) : quote.isError ? (
              <span className="text-error-text">Rates didn&apos;t load. Keep typing to retry.</span>
            ) : (
              <Skeleton className="mx-auto h-4 w-40" />
            )
          }
        />
      </FlowScreen>
    );
  }

  if (step === "account" && locked) {
    return (
      <FlowScreen
        step={2}
        steps={3}
        onBack={() => setStep("amount")}
        title="Send it to this account"
        description="It's yours alone. Save it to add money any time."
        footer={
          <Button
            variant="inverse"
            size="xl"
            className="w-full"
            isLoading={report.isPending}
            iconStart={<CheckIcon aria-hidden />}
            onClick={() =>
              report.mutate(locked, {
                onSuccess: (sent) => {
                  setPending(sent);
                  setStep("pending");
                },
              })
            }
          >
            I&apos;ve sent the money
          </Button>
        }
      >
        <div className="-mt-2 flex flex-col items-center gap-1 text-center">
          <span className="type-caption text-fg-muted">Transfer exactly</span>
          <span className="font-sans text-40 font-light tracking-tighter tabular-nums">
            {formatMoney("NGN", locked.kobo)}
          </span>
          <Badge tone="success" variant="subtle" size="sm">
            You get ≈ {formatKashDollars(locked.kash)} Kash
          </Badge>
        </div>
        {account.isPending ? (
          <Skeleton className="h-72 rounded-dialog" />
        ) : account.isError ? (
          <div className="flex flex-col items-center gap-3 rounded-dialog bg-surface-default px-5 py-10 text-center">
            <p className="type-body-sm text-fg-muted">Your account details didn&apos;t load.</p>
            <Button variant="secondary" size="sm" onClick={() => void account.refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <AccountCard account={account.data} kobo={locked.kobo} />
        )}
        {report.isError && (
          <p role="alert" className="text-center type-body-sm text-error-text">
            {report.error.message}
          </p>
        )}
      </FlowScreen>
    );
  }

  if (step === "pending" && locked && pending) {
    return <Pending quote={locked} pending={pending} onDone={onDone} />;
  }

  if (step === "network") {
    return (
      <FlowScreen
        step={1}
        steps={2}
        onBack={() => setStep("method")}
        title="Which token are you sending?"
        description="Pick the token and the network your wallet or exchange will use."
      >
        <TokenTabs value={token} onChange={setToken} />
        <NetworkList
          token={token}
          onPick={(picked) => {
            setNetwork(picked);
            setStep("address");
          }}
        />
      </FlowScreen>
    );
  }

  if (step === "address" && network) {
    return (
      <FlowScreen
        step={2}
        steps={2}
        onBack={() => setStep("network")}
        title={`Your ${token} address`}
        description="Kash lands in your wallet as soon as the network confirms it."
        footer={
          <Button size="xl" className="w-full" onClick={onDone}>
            Done
          </Button>
        }
      >
        <AddressCard token={token} network={network} />
      </FlowScreen>
    );
  }

  return null;
}

function MethodCard({
  icon,
  title,
  detail,
  badge,
  facts,
  onPick,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  badge?: string;
  facts: string[];
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPick}
      className={cn(
        "press flex w-full cursor-pointer flex-col gap-4 rounded-dialog bg-surface-default p-5 text-left transition-[background-color,scale] hover:bg-surface-hover",
        badge && "ring-1 ring-brand-border ring-inset"
      )}
    >
      <span className="flex items-start justify-between gap-3">
        <span className="grid size-12 place-items-center rounded-pill bg-surface-elevated text-fg shadow-raised">
          {icon}
        </span>
        {badge && (
          <Badge tone="brand" variant="filled" size="sm">
            {badge}
          </Badge>
        )}
      </span>
      <span className="flex flex-col gap-1">
        <span className="type-heading-4">{title}</span>
        <span className="type-body-sm text-fg-muted">{detail}</span>
      </span>
      <span className="flex flex-wrap gap-1.5">
        {facts.map((fact) => (
          <Badge key={fact} variant="subtle" size="sm">
            {fact}
          </Badge>
        ))}
      </span>
    </button>
  );
}

function CopyRow({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line-subtle py-3.5 last:border-b-0">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="type-caption text-fg-muted">{label}</span>
        {children}
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Copy ${label.toLowerCase()}`}
        onClick={() => copyText(label, value)}
      >
        <CopyIcon aria-hidden />
      </Button>
    </div>
  );
}

// the Finance frame's bank account card: number first and biggest, every line copyable
function AccountCard({ account, kobo }: { account: DepositAccount; kobo: bigint }) {
  const details = `${account.bankName}\n${account.accountNumber}\n${account.accountName}`;
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-dialog bg-surface-default px-4 py-1">
        <div className="flex items-center justify-between gap-3 border-b border-line-subtle py-4">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="flex items-center gap-2 type-caption text-fg-muted">
              Account number
              <Badge variant="outline" size="xs">
                🇳🇬 NGN
              </Badge>
            </span>
            <span className="font-sans text-32 font-normal tracking-wide tabular-nums">
              {account.accountNumber}
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Copy account number"
            onClick={() => copyText("Account number", account.accountNumber)}
          >
            <CopyIcon aria-hidden />
          </Button>
        </div>
        <CopyRow label="Account name" value={account.accountName}>
          <span className="truncate type-body font-medium">{account.accountName}</span>
        </CopyRow>
        <div className="flex items-center gap-3 py-3.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-pill bg-brand-bg-subtle text-brand-text">
            <BankIcon aria-hidden className="size-glyph-sm" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="type-caption text-fg-muted">Bank</span>
            <span className="type-body font-medium">{account.bankName}</span>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          size="lg"
          className="flex-1"
          iconStart={<CopyIcon aria-hidden />}
          onClick={() => copyText("Account details", details)}
        >
          Copy details
        </Button>
        <Button
          variant="secondary"
          size="icon-lg"
          aria-label="Share account details"
          onClick={() =>
            shareText("My Kash account", `Send ${formatMoney("NGN", kobo)} to:\n${details}`)
          }
        >
          <ShareIcon aria-hidden />
        </Button>
      </div>

      <p className="flex items-start gap-1.5 px-1 type-caption text-fg-muted">
        <InfoIcon aria-hidden className="mt-px size-glyph-sm shrink-0" />
        Send exactly {formatMoney("NGN", kobo)} from an account in your name. A different amount
        still arrives, at the rate when it lands.
      </p>
    </div>
  );
}

const STEPS = ["Transfer sent", "Bank confirms it", "Kash lands in your wallet"];

function Pending({
  quote,
  pending,
  onDone,
}: {
  quote: OnrampQuote;
  pending: PendingDeposit;
  onDone: () => void;
}) {
  const reduced = useReducedMotion() ?? false;
  const by = new Intl.DateTimeFormat("en-NG", { hour: "2-digit", minute: "2-digit" }).format(
    new Date(pending.expectedBy)
  );
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-phone flex-col bg-canvas px-6 pt-[max(env(safe-area-inset-top),2.5rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)] text-fg">
      <div className="flex flex-col items-center gap-4 pt-6 text-center">
        <div className="relative grid size-24 place-items-center">
          {!reduced && (
            <motion.span
              aria-hidden
              className="absolute inset-0 rounded-pill bg-warning-bg-subtle"
              animate={{ scale: [1, 1.18, 1], opacity: [0.9, 0.4, 0.9] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            />
          )}
          <span className="relative grid size-16 place-items-center rounded-pill bg-warning-solid text-warning-on-solid">
            <ClockIcon aria-hidden className="size-icon-md" />
          </span>
        </div>
        <h1 className="type-heading-2" role="status">
          We&apos;re watching for your transfer
        </h1>
        <p className="max-w-xs type-body-sm text-fg-muted">
          {formatMoney("NGN", quote.kobo)} becomes ≈ {formatKashDollars(quote.kash)} Kash. Most land
          by {by}. We&apos;ll tell you when it does.
        </p>
      </div>

      <ol className="mt-8 flex flex-col rounded-dialog bg-surface-default px-4 py-2">
        {STEPS.map((label, index) => (
          <li key={label} className="flex items-center gap-3 py-3">
            <span
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-pill",
                index === 0
                  ? "bg-success-solid text-success-on-solid"
                  : index === 1
                    ? "bg-warning-bg-subtle text-warning-text"
                    : "bg-surface-hover text-fg-muted"
              )}
            >
              {index === 0 ? (
                <CheckIcon aria-hidden className="size-glyph-sm" />
              ) : index === 1 ? (
                <ClockIcon aria-hidden className="size-glyph-sm" />
              ) : (
                <WalletIcon aria-hidden className="size-glyph-sm" />
              )}
            </span>
            <span className={cn("flex-1 type-body", index === 2 && "text-fg-muted")}>{label}</span>
            {index === 1 && (
              <Badge status="processing" size="xs" variant="subtle" motion="processing" />
            )}
          </li>
        ))}
      </ol>

      <p className="mt-3 px-1 type-caption text-fg-muted">
        Reference <span className="font-mono">{pending.reference}</span>
      </p>

      <div className="mt-auto flex flex-col gap-2 pt-8">
        <Button size="xl" className="w-full" onClick={onDone}>
          Done
        </Button>
        <Button variant="secondary" size="lg" className="w-full" asChild>
          <Link href="/activity/">View activity</Link>
        </Button>
      </div>
    </main>
  );
}
