"use client";

import {
  AlertCircleIcon,
  ArrowRightIcon,
  BankIcon,
  ChevronRightIcon,
  ClockIcon,
  LockIcon,
  ReceiptIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
} from "@worldstreet/icons";
import { useDeferredValue, useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Stagger, StaggerItem } from "@/components/ui/stagger";
import { formatMoney, formatMoneyWhole } from "@/lib/money";
import { cn } from "@/lib/utils";
import type {
  AbroadQuote,
  AbroadRecipient,
  Corridor,
  MethodId,
  NewAbroadRecipient,
} from "../api/schema";
import { methodLabel, recipientProblems, type RecipientField } from "../api/validate";
import {
  useAbroadQuote,
  useAbroadRecipients,
  useCorridors,
  useRates,
} from "../hooks/use-remittance";

const MIN_KOBO = 100_000n;
const MAX_KOBO = 500_000_000n;
const PRESETS = [20_000, 50_000, 100_000].map((naira) => ({
  label: `₦${naira.toLocaleString("en-NG")}`,
  value: String(naira),
}));

type Step = "country" | "recipient" | "amount";
type Payee = NewAbroadRecipient & { shouldSave: boolean };

export type RemittanceOrder = {
  corridor: Corridor;
  recipient: Payee;
  quote: AbroadQuote;
};

const lastFour = (account: string) => `•••• ${account.slice(-4)}`;

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function where(corridor: Corridor, payee: NewAbroadRecipient) {
  return payee.provider ?? methodLabel(corridor, payee.method);
}

// a person abroad: their initials, with the country's flag on the corner
function PersonMark({
  name,
  flag,
  isCompact = false,
  className,
}: {
  name: string;
  flag: string;
  isCompact?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("relative grid size-12 shrink-0 place-items-center", className)}>
      <span
        className={cn(
          "grid size-full place-items-center rounded-pill bg-brand-bg-subtle text-brand-text",
          isCompact ? "text-12 font-semibold" : "type-label"
        )}
      >
        {initials(name)}
      </span>
      {isCompact ? null : (
        <span
          aria-hidden
          className="absolute -right-0.5 -bottom-0.5 grid size-5 place-items-center rounded-pill bg-canvas text-12 leading-none"
        >
          {flag}
        </span>
      )}
    </span>
  );
}

export function SendAbroadFlow({
  availableKobo,
  onExit,
  onReview,
}: {
  availableKobo: bigint | null;
  onExit: () => void;
  onReview: (order: RemittanceOrder) => void;
}) {
  const [step, setStep] = useState<Step>("country");
  const [corridor, setCorridor] = useState<Corridor | null>(null);
  const [payee, setPayee] = useState<Payee | null>(null);
  const [cameFrom, setCameFrom] = useState<Step>("country");

  if (step === "recipient" && corridor) {
    return (
      <RecipientStep
        corridor={corridor}
        initial={payee?.corridor === corridor.id ? payee : null}
        onBack={() => setStep("country")}
        onNext={(next) => {
          setPayee(next);
          setCameFrom("recipient");
          setStep("amount");
        }}
      />
    );
  }
  if (step === "amount" && corridor && payee) {
    return (
      <AmountStep
        corridor={corridor}
        payee={payee}
        availableKobo={availableKobo}
        onBack={() => setStep(cameFrom)}
        onReview={(quote) => onReview({ corridor, recipient: payee, quote })}
      />
    );
  }
  return (
    <CountryStep
      onBack={onExit}
      onPickCountry={(next) => {
        setCorridor(next);
        setStep("recipient");
      }}
      onPickSaved={(next, recipient) => {
        setCorridor(next);
        setPayee({ ...recipient, shouldSave: false });
        setCameFrom("country");
        setStep("amount");
      }}
    />
  );
}

// what ₦100,000 becomes: a figure people compare at a glance, unlike "1 GHS = ₦105"
const SAMPLE_KOBO = 10_000_000n;

function shortArrival(arrives: string) {
  return arrives
    .replace(/^In about an hour$/, "~1 hr")
    .replace(/^In about (\d+) minutes$/, "~$1 min");
}

// whole units read faster, but a small figure like £4.79 keeps its pence
function theyGet(corridor: Corridor, rate: bigint) {
  const minor = (SAMPLE_KOBO * 100n) / rate;
  return minor < 10_000n
    ? formatMoney(corridor.currency, minor)
    : formatMoneyWhole(corridor.currency, minor);
}

// short enough for one line on a 360px phone; MoMo is what Ghana calls mobile money
function shortMethods(corridor: Corridor) {
  return corridor.methods
    .map((method) =>
      methodLabel(corridor, method)
        .replace(/ account$/, "")
        .replace(/^Mobile money$/, "MoMo")
    )
    .join(" · ");
}

const PROMISES = [
  { icon: LockIcon, text: "Rate locked at review" },
  { icon: ReceiptIcon, text: "Fee shown first" },
  { icon: ShieldCheckIcon, text: "You approve with PIN" },
];

function CountryStep({
  onBack,
  onPickCountry,
  onPickSaved,
}: {
  onBack: () => void;
  onPickCountry: (corridor: Corridor) => void;
  onPickSaved: (corridor: Corridor, recipient: AbroadRecipient) => void;
}) {
  const corridors = useCorridors();
  const rates = useRates();
  const recipients = useAbroadRecipients();
  const byId = (id: string) => corridors.data?.find((corridor) => corridor.id === id);
  const saved = (recipients.data ?? []).filter((recipient) => byId(recipient.corridor));

  return (
    <FlowScreen
      step={1}
      steps={3}
      onBack={onBack}
      title="Send money abroad"
      description="Family, school fees or suppliers, paid in their own currency from your Spend balance."
    >
      {(recipients.isPending || saved.length > 0) && (
        <section aria-labelledby="send-again" className="flex flex-col gap-3">
          <h2 id="send-again" className="px-1 type-label text-fg-secondary">
            Send again
          </h2>
          <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1">
            {recipients.isPending || corridors.isPending
              ? [0, 1].map((index) => (
                  <Skeleton key={index} className="h-16 w-40 shrink-0 rounded-dialog" />
                ))
              : saved.map((recipient) => {
                  const corridor = byId(recipient.corridor);
                  if (!corridor) return null;
                  return (
                    <button
                      key={recipient.id}
                      type="button"
                      onClick={() => onPickSaved(corridor, recipient)}
                      aria-label={`Send again to ${recipient.name} in ${corridor.country}`}
                      className="press flex shrink-0 cursor-pointer items-center gap-3 rounded-dialog bg-surface-default py-2.5 pr-4 pl-2.5 text-left transition-[background-color,scale] hover:bg-surface-hover"
                    >
                      <PersonMark name={recipient.name} flag={corridor.flag} className="size-11" />
                      <span className="flex flex-col">
                        <span className="type-label-sm whitespace-nowrap">
                          {recipient.name.split(" ")[0]}
                        </span>
                        <span className="type-caption whitespace-nowrap text-fg-muted">
                          {corridor.country}
                        </span>
                      </span>
                    </button>
                  );
                })}
          </div>
        </section>
      )}

      <section aria-labelledby="where-to" className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5 px-1">
          <h2 id="where-to" className="type-label text-fg-secondary">
            Where are you sending to?
          </h2>
          <p className="type-caption text-fg-muted">Amounts show what ₦100,000 gets them today.</p>
        </div>
        {corridors.isError ? (
          <div className="flex flex-col items-start gap-3 rounded-dialog bg-surface-default p-4">
            <p className="flex items-start gap-2 type-body-sm text-fg-secondary">
              <AlertCircleIcon aria-hidden className="mt-0.5 size-glyph-sm shrink-0" />
              {corridors.error.message}
            </p>
            <Button
              variant="secondary"
              size="sm"
              iconStart={<RotateCcwIcon aria-hidden />}
              onClick={() => void corridors.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : corridors.isPending ? (
          <div className="flex flex-col gap-2">
            {[0, 1, 2, 3].map((index) => (
              <Skeleton key={index} className="h-18 rounded-dialog" />
            ))}
          </div>
        ) : (
          <Stagger as="ul" className="flex flex-col rounded-dialog bg-surface-default p-1.5">
            {corridors.data.map((corridor) => {
              const rate = rates.data?.[corridor.id];
              return (
                <StaggerItem as="li" key={corridor.id}>
                  <button
                    type="button"
                    onClick={() => onPickCountry(corridor)}
                    className="press flex w-full cursor-pointer items-center gap-3 rounded-card px-2.5 py-3 text-left transition-[background-color,scale] hover:bg-surface-hover"
                  >
                    <span
                      aria-hidden
                      className="grid size-11 shrink-0 place-items-center rounded-pill bg-surface-elevated text-24 leading-none"
                    >
                      {corridor.flag}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate type-body font-medium">{corridor.country}</span>
                      <span className="truncate type-caption text-fg-muted">
                        <span className="font-semibold text-fg-secondary">{corridor.currency}</span>
                        {" · "}
                        {shortMethods(corridor)}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-0.5">
                      {rate === undefined ? (
                        <Skeleton className="h-4 w-16" />
                      ) : (
                        <span className="type-label-sm text-fg tabular-nums">
                          {theyGet(corridor, rate)}
                        </span>
                      )}
                      <span className="flex items-center gap-1 type-caption text-fg-muted">
                        <ClockIcon aria-hidden className="size-glyph-xs" />
                        {shortArrival(corridor.arrives)}
                      </span>
                    </span>
                    <ChevronRightIcon
                      aria-hidden
                      className="size-glyph-sm shrink-0 text-fg-muted"
                    />
                  </button>
                </StaggerItem>
              );
            })}
          </Stagger>
        )}
      </section>

      <ul className="grid grid-cols-3 gap-2">
        {PROMISES.map(({ icon: Icon, text }) => (
          <li
            key={text}
            className="flex flex-col items-center gap-1.5 rounded-card bg-surface-default px-2 py-3 text-center"
          >
            <Icon aria-hidden className="size-icon-sm text-brand-text" />
            <span className="type-caption text-fg-secondary">{text}</span>
          </li>
        ))}
      </ul>
    </FlowScreen>
  );
}

const ACCOUNT_COPY: Record<string, { label: string; placeholder: string; max: number }> = {
  "GH:mobile_money": { label: "Mobile money number", placeholder: "024 123 4567", max: 10 },
  "GH:bank": { label: "Account number", placeholder: "10 to 16 digits", max: 16 },
  "KE:mobile_money": { label: "M-Pesa number", placeholder: "0712 345 678", max: 10 },
  "KE:bank": { label: "Account number", placeholder: "10 to 14 digits", max: 14 },
  "ZA:bank": { label: "Account number", placeholder: "9 to 11 digits", max: 11 },
  "GB:bank": { label: "Account number", placeholder: "8 digits", max: 8 },
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <span className="flex items-start gap-1.5 type-body-sm text-error-text">
      <AlertCircleIcon aria-hidden className="mt-0.5 size-glyph-sm shrink-0" />
      {message}
    </span>
  );
}

function RecipientStep({
  corridor,
  initial,
  onBack,
  onNext,
}: {
  corridor: Corridor;
  initial: Payee | null;
  onBack: () => void;
  onNext: (payee: Payee) => void;
}) {
  const [method, setMethod] = useState<MethodId>(initial?.method ?? corridor.methods[0] ?? "bank");
  const [name, setName] = useState(initial?.name ?? "");
  const [provider, setProvider] = useState<string | null>(initial?.provider ?? null);
  const [account, setAccount] = useState(initial?.account ?? "");
  const [sortCode, setSortCode] = useState(initial?.sortCode ?? "");
  const [shouldSave, setShouldSave] = useState(initial?.shouldSave ?? true);
  const [hasTried, setHasTried] = useState(false);

  const providers = corridor.providers[method] ?? [];
  const copy = ACCOUNT_COPY[`${corridor.id}:${method}`] ?? ACCOUNT_COPY["GB:bank"]!;
  const input = {
    name,
    method,
    provider: providers.length ? provider : null,
    account,
    ...(corridor.id === "GB" ? { sortCode } : {}),
  };
  const problems: Partial<Record<RecipientField, string>> = hasTried
    ? recipientProblems(corridor, input)
    : {};

  const next = () => {
    setHasTried(true);
    if (Object.keys(recipientProblems(corridor, input)).length > 0) return;
    onNext({ ...input, name: name.trim(), corridor: corridor.id, shouldSave });
  };

  return (
    <FlowScreen
      step={2}
      steps={3}
      onBack={onBack}
      title="Who's getting it?"
      description="Use the details on their account. If anything doesn't match, the money comes back to you."
      footer={
        <Button
          size="xl"
          className="w-full"
          iconEnd={<ArrowRightIcon aria-hidden />}
          onClick={next}
        >
          Continue
        </Button>
      }
    >
      <button
        type="button"
        onClick={onBack}
        className="press -mt-2 flex w-fit cursor-pointer items-center gap-2 rounded-pill bg-surface-default py-1.5 pr-3.5 pl-2 transition-[background-color,scale] hover:bg-surface-hover"
      >
        <span aria-hidden className="text-20 leading-none">
          {corridor.flag}
        </span>
        <span className="type-label-sm">
          {corridor.country} · {corridor.currency}
        </span>
        <span className="type-label-sm text-brand-text">Change</span>
      </button>

      <div className="flex flex-col gap-5">
        {corridor.methods.length > 1 && (
          <div
            role="radiogroup"
            aria-label="How they get paid"
            className="grid grid-cols-2 gap-1 rounded-pill bg-surface-default p-1"
          >
            {corridor.methods.map((option) => (
              <button
                key={option}
                role="radio"
                type="button"
                aria-checked={option === method}
                onClick={() => {
                  setMethod(option);
                  setProvider(null);
                  setAccount("");
                }}
                className={cn(
                  "flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-pill type-label-sm transition-[background-color,color]",
                  option === method
                    ? "bg-surface-elevated text-fg shadow-raised"
                    : "text-fg-muted hover:text-fg"
                )}
              >
                {option === "bank" ? (
                  <BankIcon aria-hidden className="size-glyph-sm" />
                ) : (
                  <SmartphoneIcon aria-hidden className="size-glyph-sm" />
                )}
                {methodLabel(corridor, option)}
              </button>
            ))}
          </div>
        )}

        <label className="flex flex-col gap-2">
          <span className="type-label text-fg-secondary">Full name</span>
          <Input
            autoComplete="off"
            placeholder="As it shows on their account"
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={problems.name ? true : undefined}
            className="h-control-lg"
          />
          <FieldError message={problems.name} />
        </label>

        {providers.length > 0 && (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 type-label text-fg-secondary">
              {method === "bank" ? "Their bank" : "Their network"}
            </legend>
            <div className="flex flex-wrap gap-2">
              {providers.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={option === provider}
                  onClick={() => setProvider(option)}
                  className={cn(
                    "press h-10 cursor-pointer rounded-pill px-4 type-label-sm transition-[background-color,color,scale,box-shadow]",
                    option === provider
                      ? "bg-brand-bg-subtle text-brand-text ring-1 ring-brand-border ring-inset"
                      : "bg-surface-hover text-fg hover:bg-surface-strong"
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
            <FieldError message={problems.provider} />
          </fieldset>
        )}

        {corridor.id === "GB" && (
          <label className="flex flex-col gap-2">
            <span className="type-label text-fg-secondary">Sort code</span>
            <Input
              inputMode="numeric"
              autoComplete="off"
              placeholder="20-00-00"
              value={sortCode.replace(/(\d{2})(?=\d)/g, "$1-")}
              onChange={(event) => setSortCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              aria-invalid={problems.sortCode ? true : undefined}
              className="h-control-lg font-sans fs-18 tracking-widest tabular-nums"
            />
            <FieldError message={problems.sortCode} />
          </label>
        )}

        <label className="flex flex-col gap-2">
          <span className="type-label text-fg-secondary">{copy.label}</span>
          <Input
            inputMode="numeric"
            autoComplete="off"
            placeholder={copy.placeholder}
            value={account}
            onChange={(event) =>
              setAccount(event.target.value.replace(/\D/g, "").slice(0, copy.max))
            }
            aria-invalid={problems.account ? true : undefined}
            className="h-control-lg font-sans fs-18 tracking-widest tabular-nums"
          />
          <FieldError message={problems.account} />
        </label>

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

function toKobo(value: string) {
  if (!value) return 0n;
  const [whole = "0", fraction = ""] = value.split(".");
  return BigInt(whole || "0") * 100n + BigInt((fraction + "00").slice(0, 2));
}

function AmountStep({
  corridor,
  payee,
  availableKobo,
  onBack,
  onReview,
}: {
  corridor: Corridor;
  payee: Payee;
  availableKobo: bigint | null;
  onBack: () => void;
  onReview: (quote: AbroadQuote) => void;
}) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const kobo = toKobo(value);
  const quote = useAbroadQuote(corridor.id, useDeferredValue(kobo));
  const shown = kobo > 0n ? quote.data : undefined;

  const submit = () => {
    if (kobo < MIN_KOBO) return setError(`Send at least ${formatMoney("NGN", MIN_KOBO)}.`);
    if (kobo > MAX_KOBO) return setError(`Send at most ${formatMoney("NGN", MAX_KOBO)} at a time.`);
    if (!quote.data || quote.data.sendKobo !== kobo)
      return setError("Getting the rate. Try again in a second.");
    if (availableKobo !== null && quote.data.totalKobo > availableKobo)
      return setError("That's more than your Spend balance, with the fee.");
    onReview(quote.data);
  };

  return (
    <FlowScreen
      step={3}
      steps={3}
      onBack={onBack}
      title="How much?"
      footer={
        <Button
          size="xl"
          className="w-full"
          iconEnd={<ArrowRightIcon aria-hidden />}
          onClick={submit}
        >
          Review
        </Button>
      }
    >
      <button
        type="button"
        onClick={onBack}
        className="press mx-auto -mt-4 flex max-w-full cursor-pointer items-center gap-2 rounded-pill bg-surface-default py-1.5 pr-3.5 pl-1.5 transition-[background-color,scale] hover:bg-surface-hover"
      >
        <PersonMark name={payee.name} flag={corridor.flag} isCompact className="size-7" />
        <span className="truncate type-label-sm">
          {payee.name} · {where(corridor, payee)}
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
          // what they get sits right under the figure being typed, so the eye never leaves it
          <span aria-live="polite" className="flex flex-col items-center gap-1">
            <span className="flex items-center gap-1.5 text-fg-secondary">
              <span aria-hidden className="leading-none">
                {corridor.flag}
              </span>
              {payee.name.split(" ")[0]} gets{" "}
              {kobo === 0n ? (
                <span className="text-fg-muted">their own currency</span>
              ) : quote.isError ? (
                <span className="text-error-text">the rate didn&apos;t load</span>
              ) : shown ? (
                <span
                  className={cn(
                    "font-semibold text-fg tabular-nums transition-opacity",
                    quote.isFetching && "opacity-60"
                  )}
                >
                  {formatMoney(corridor.currency, shown.receiveMinor)}
                </span>
              ) : (
                <Skeleton className="h-4 w-20" />
              )}
            </span>
            <span className="type-caption text-fg-muted tabular-nums">
              {shown && kobo > 0n
                ? `1 ${corridor.currency} = ${formatMoney("NGN", shown.rate)} · Fee ${formatMoney("NGN", shown.feeKobo)}`
                : availableKobo === null
                  ? "\u00a0"
                  : `Spend balance ${formatMoney("NGN", availableKobo)}`}
            </span>
          </span>
        }
      />
    </FlowScreen>
  );
}

export function remittanceRequest(order: RemittanceOrder) {
  const { corridor, recipient, quote } = order;
  const method = methodLabel(corridor, recipient.method);
  return {
    kind: "send_abroad" as const,
    pocket: "spendable" as const,
    title: `Send to ${recipient.name}`,
    detail: `${corridor.country} · ${method}`,
    party: { type: "self" as const },
    amount: { unit: "kobo" as const, value: quote.sendKobo },
    rows: [
      ["Country", `${corridor.flag} ${corridor.country}`],
      ["Recipient", recipient.name],
      ["Method", recipient.provider ? `${method} · ${recipient.provider}` : method],
      [
        "Account",
        recipient.sortCode
          ? `${recipient.sortCode.replace(/(\d{2})(?=\d)/g, "$1-")} · ${lastFour(recipient.account)}`
          : lastFour(recipient.account),
      ],
      ["They get", formatMoney(corridor.currency, quote.receiveMinor)],
      ["Rate", `1 ${corridor.currency} = ${formatMoney("NGN", quote.rate)}`],
      ["Arrives", quote.arrives],
    ] as [string, string][],
  };
}
