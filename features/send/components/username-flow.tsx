"use client";

import {
  ArrowRightIcon,
  CopyIcon,
  NoteIcon,
  SearchIcon,
  ShareIcon,
  XIcon,
} from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { AmountPad } from "@/components/ui/amount-pad";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { UserAvatar } from "@/components/ui/user-avatar";
import { amountToKash, formatKash, formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Person } from "../api/schema";
import { useRecents } from "../hooks/use-recents";
import { usePeopleSearch } from "../hooks/use-send";

const PRESETS = [5, 10, 20, 50, 100, 200].map((amount) => ({
  label: `${amount} Kash`,
  value: String(amount),
}));
const MIN_KASH = amountToKash(0.5);

// Kash goes on chain to their wallet; Spend is naira, moved on our ledger to their Spend
export type UsernameOrder = {
  person: Person;
  kash: bigint;
  note: string;
  from?: "kash" | "spend";
  kobo?: bigint;
};

const NAIRA_PRESETS = [
  { label: "₦1,000", value: "1000" },
  { label: "₦5,000", value: "5000" },
  { label: "₦10,000", value: "10000" },
];

// a recent tap or a ?to= link only knows the username and first name
type Picked = Pick<Person, "username" | "firstName"> & { lastName?: string };

function fullName(person: Picked) {
  return `${person.firstName} ${person.lastName ?? ""}`.trim();
}

function PersonRow({ person, onPick }: { person: Picked; onPick: () => void }) {
  return (
    <button
      type="button"
      onClick={onPick}
      className="press flex w-full cursor-pointer items-center gap-3 rounded-card px-2 py-2.5 text-left transition-[background-color,scale] hover:bg-surface-hover"
    >
      <UserAvatar seed={person.username} className="size-11" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate type-body font-medium">{fullName(person)}</span>
        <span className="truncate type-caption text-fg-muted">@{person.username}</span>
      </span>
      <ArrowRightIcon aria-hidden className="size-glyph-sm text-fg-muted" />
    </button>
  );
}

function SearchStep({ onExit, onPick }: { onExit: () => void; onPick: (person: Picked) => void }) {
  const [query, setQuery] = useState("");
  const search = usePeopleSearch(query);
  const recents = useRecents();
  const hasQuery = search.term.length > 0;

  const invite = () => {
    const text = "Pay me on Kash. It's free between Kash users and lands instantly.";
    if (!navigator.share) {
      navigator.clipboard
        .writeText(text)
        .then(() => toast.success("Invite copied", { icon: CopyIcon }))
        .catch(() => toast.error("Couldn't copy the invite."));
      return;
    }
    navigator.share({ title: "Join me on Kash", text }).catch(() => undefined);
  };

  return (
    <FlowScreen
      step={1}
      steps={3}
      onBack={onExit}
      title="Who are you paying?"
      description="Kash to Kash is free and lands instantly."
    >
      <label className="relative block">
        <span className="sr-only">Name or username</span>
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-4 size-glyph-sm -translate-y-1/2 text-fg-muted"
        />
        <Input
          type="search"
          autoFocus
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          placeholder="Name or @username"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-control-lg rounded-pill pr-11 pl-11"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setQuery("")}
            className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-pill text-fg-muted hover:bg-surface-hover hover:text-fg"
          >
            <XIcon aria-hidden className="size-glyph-sm" />
          </button>
        )}
      </label>

      <section aria-live="polite" className="flex flex-col gap-2">
        {hasQuery ? (
          <>
            <h2 className="px-1 type-label text-fg-secondary">On Kash</h2>
            {search.isPending || !search.isSettled ? (
              <div className="flex flex-col gap-2">
                <Skeleton className="h-15" />
                <Skeleton className="h-15" />
              </div>
            ) : search.isError ? (
              <div className="flex flex-col items-start gap-3 rounded-dialog bg-surface-default p-4">
                <p className="type-body-sm text-fg-muted">We couldn&apos;t search right now.</p>
                <Button variant="secondary" size="sm" onClick={() => void search.refetch()}>
                  Try again
                </Button>
              </div>
            ) : search.data.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-dialog bg-surface-default px-5 py-8 text-center">
                <p className="type-body font-medium">No one called “{search.term}” yet</p>
                <p className="max-w-xs type-body-sm text-fg-muted">
                  Check the spelling, or invite them. Sending to them is free once they join.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  iconStart={<ShareIcon aria-hidden />}
                  onClick={invite}
                >
                  Invite to Kash
                </Button>
              </div>
            ) : (
              <ul className="flex flex-col rounded-dialog bg-surface-default px-2 py-1">
                {search.data.map((person) => (
                  <li key={person.username}>
                    <PersonRow person={person} onPick={() => onPick(person)} />
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <>
            <h2 className="px-1 type-label text-fg-secondary">Recent</h2>
            {recents.isPending ? (
              <div className="flex flex-col gap-2">
                <Skeleton className="h-15" />
                <Skeleton className="h-15" />
                <Skeleton className="h-15" />
              </div>
            ) : recents.isError || recents.data.length === 0 ? (
              <p className="px-1 type-body-sm text-fg-muted">
                Search for someone by name or @username.
              </p>
            ) : (
              <ul className="flex flex-col rounded-dialog bg-surface-default px-2 py-1">
                {recents.data.map((person) => (
                  <li key={person.username}>
                    <PersonRow person={person} onPick={() => onPick(person)} />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </FlowScreen>
  );
}

export function UsernameFlow({
  initialUsername,
  availableKash,
  availableSpendKobo = null,
  onExit,
  onReview,
}: {
  initialUsername: Picked | null;
  availableKash: bigint | null;
  availableSpendKobo?: bigint | null;
  onExit: () => void;
  onReview: (order: UsernameOrder) => void;
}) {
  const [person, setPerson] = useState<Picked | null>(initialUsername);
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [from, setFrom] = useState<"kash" | "spend">("kash");

  if (!person) return <SearchStep onExit={onExit} onPick={setPerson} />;

  const kash = value ? amountToKash(Number(value)) : 0n;
  const kobo = value ? BigInt(Math.round(Number(value) * 100)) : 0n;
  const submit = () => {
    if (from === "spend") {
      if (kobo < 100n) return setError("Send at least ₦1.");
      if (availableSpendKobo !== null && kobo > availableSpendKobo) {
        return setError("That's more than you have in Spend.");
      }
      return onReview({
        person: {
          username: person.username,
          firstName: person.firstName,
          lastName: person.lastName ?? "",
        },
        kash: 0n,
        kobo,
        from,
        note: note.trim(),
      });
    }
    if (kash < MIN_KASH) return setError(`Send at least ${formatKash(MIN_KASH)}.`);
    if (availableKash !== null && kash > availableKash) {
      return setError("That's more than you have in Kash ESP.");
    }
    onReview({
      person: {
        username: person.username,
        firstName: person.firstName,
        lastName: person.lastName ?? "",
      },
      kash,
      note: note.trim(),
    });
  };

  return (
    <FlowScreen
      step={2}
      steps={3}
      onBack={() => (initialUsername ? onExit() : setPerson(null))}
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
      <div className="-mt-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setPerson(null)}
          className="press flex min-w-0 cursor-pointer items-center gap-2 rounded-pill bg-surface-default py-1.5 pr-3.5 pl-1.5 transition-[background-color,scale] hover:bg-surface-hover"
        >
          <UserAvatar seed={person.username} className="size-7" />
          <span className="truncate type-label-sm">@{person.username}</span>
          <span className="type-label-sm text-brand-text">Change</span>
        </button>
        <Badge tone="success" variant="subtle" size="sm">
          Free · instant
        </Badge>
      </div>

      <div
        role="radiogroup"
        aria-label="Pay from"
        className="grid grid-cols-2 gap-1 rounded-pill bg-surface-default p-1"
      >
        {(
          [
            ["kash", "Kash ESP"],
            ["spend", "Spend"],
          ] as const
        ).map(([pocket, label]) => (
          <button
            key={pocket}
            type="button"
            role="radio"
            aria-checked={from === pocket}
            onClick={() => {
              setFrom(pocket);
              setValue("");
              setError(null);
            }}
            className={cn(
              "h-11 cursor-pointer rounded-pill type-label transition-[background-color,color]",
              from === pocket
                ? "bg-surface-elevated text-fg shadow-raised"
                : "text-fg-muted hover:text-fg"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <AmountPad
        symbol={from === "spend" ? "₦" : ""}
        unit={from === "spend" ? undefined : "Kash"}
        value={value}
        onChange={(next) => {
          setValue(next);
          setError(null);
        }}
        maxDigits={from === "spend" ? 9 : 7}
        presets={from === "spend" ? NAIRA_PRESETS : PRESETS}
        error={error}
        hint={
          from === "spend" ? (
            availableSpendKobo === null ? null : (
              <span className="text-fg-muted">
                Spend{" "}
                <span className="font-medium text-fg tabular-nums">
                  {formatMoney("NGN", availableSpendKobo)}
                </span>
              </span>
            )
          ) : availableKash === null ? null : (
            <span className="text-fg-muted">
              Kash ESP{" "}
              <span className="font-medium text-fg tabular-nums">{formatKash(availableKash)}</span>
            </span>
          )
        }
      />

      {isNoteOpen ? (
        <label className="flex flex-col gap-2">
          <span className="sr-only">Note for {person.firstName}</span>
          <Input
            autoFocus
            maxLength={80}
            placeholder={`What's it for? ${person.firstName} sees this`}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className="h-control-lg"
          />
        </label>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          className="self-center text-fg-secondary"
          iconStart={<NoteIcon aria-hidden />}
          onClick={() => setIsNoteOpen(true)}
        >
          Add a note
        </Button>
      )}
    </FlowScreen>
  );
}

export function usernameRequest(order: UsernameOrder) {
  const handle = `@${order.person.username}`;
  // a ?to= link only knows the handle, so it shows once instead of as name and detail
  const name = fullName(order.person);
  const isNameKnown = name !== handle;
  const rows: [string, string][] = [
    ["To", isNameKnown ? `${name} · ${handle}` : handle],
    ["Arrives", "Instantly"],
  ];
  if (order.note) rows.push(["Note", order.note]);
  const isSpend = order.from === "spend";
  return {
    kind: "send" as const,
    pocket: isSpend ? ("spendable" as const) : ("kash" as const),
    title: name,
    detail: isNameKnown ? handle : "",
    party: { type: "person" as const, username: order.person.username },
    amount: isSpend
      ? { unit: "kobo" as const, value: order.kobo ?? 0n }
      : { unit: "kash" as const, value: order.kash },
    rows,
    target: { kind: "person" as const, username: order.person.username },
  };
}
