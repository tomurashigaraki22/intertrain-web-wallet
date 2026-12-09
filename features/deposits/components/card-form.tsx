"use client";

import { ArrowRightIcon, CardIcon, LockIcon, PlusIcon, Trash2Icon } from "@worldstreet/icons";
import { useState, type ReactNode } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { CardDetails } from "../api/schema";
import {
  cardBrand,
  cardDigits,
  checkCard,
  formatCardNumber,
  formatExpiry,
  parseExpiry,
  type CardProblem,
} from "../lib/card";
import type { SavedCard } from "../lib/saved-cards";

export type CardChoice =
  { kind: "new"; card: CardDetails; save: boolean } | { kind: "saved"; id: string; cvv: string };

// a typed card lives only in this screen's state; it goes once to onSubmit and the CVV is dropped on send
export function CardForm({
  amount,
  total,
  pocketLabel,
  isPaying,
  failure,
  saved,
  onRemoveSaved,
  onBack,
  onSubmit,
}: {
  amount: string;
  // the amount plus the card fee
  total: string;
  pocketLabel: string;
  isPaying: boolean;
  failure: string | null;
  saved: SavedCard[];
  onRemoveSaved: (id: string) => void;
  onBack: () => void;
  onSubmit: (choice: CardChoice) => void;
}) {
  const [picked, setPicked] = useState<string | null>(saved[0]?.id ?? null);
  const chosen = saved.find((c) => c.id === picked) ?? null;
  const [save, setSave] = useState(true);
  const [number, setNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [problems, setProblems] = useState<CardProblem[]>([]);
  const brand = cardBrand(number);
  const problem = (field: CardProblem["field"]) => problems.find((p) => p.field === field);

  const submit = () => {
    if (chosen) {
      const found = /^\d{3,4}$/.test(cvv)
        ? []
        : [{ field: "cvv" as const, message: "Enter the 3 or 4 digits on the back." }];
      setProblems(found);
      if (found.length > 0) return;
      onSubmit({ kind: "saved", id: chosen.id, cvv });
      setCvv("");
      return;
    }
    const found = checkCard({ number, expiry, cvv });
    setProblems(found);
    const date = parseExpiry(expiry);
    if (found.length > 0 || !date) return;
    onSubmit({
      kind: "new",
      card: { number, expiryMonth: date.month, expiryYear: date.year, cvv },
      save,
    });
    setCvv("");
  };

  const cvvField = (
    <Field label="CVV" error={problem("cvv")?.message}>
      <Input
        name="cvc"
        type="password"
        autoComplete="cc-csc"
        inputMode="numeric"
        placeholder="123"
        maxLength={4}
        value={cvv}
        onChange={(event) => setCvv(event.target.value.replace(/\D/g, "").slice(0, 4))}
        aria-invalid={problem("cvv") ? true : undefined}
        className="h-control-lg tabular-nums"
      />
    </Field>
  );

  return (
    <FlowScreen
      step={2}
      steps={3}
      onBack={onBack}
      title={saved.length > 0 ? "Pay with" : "Card details"}
      description={`${amount} into ${pocketLabel}. Visa, Mastercard and Verve debit cards.`}
      footer={
        <Button
          size="xl"
          className="w-full"
          isLoading={isPaying}
          iconEnd={<ArrowRightIcon aria-hidden />}
          onClick={submit}
        >
          Pay {total}
        </Button>
      }
    >
      <form
        className="flex flex-col gap-5"
        autoComplete="on"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {saved.length > 0 && (
          <SavedCards
            cards={saved}
            picked={picked}
            onPick={(id) => {
              setPicked(id);
              setProblems([]);
            }}
            onRemove={(id) => {
              onRemoveSaved(id);
              if (picked === id) setPicked(null);
            }}
          />
        )}
        {chosen ? (
          <div className="w-1/2">{cvvField}</div>
        ) : (
          <>
            <Field label="Card number" error={problem("number")?.message}>
              <div className="relative">
                <Input
                  name="cardnumber"
                  autoComplete="cc-number"
                  inputMode="numeric"
                  placeholder="0000 0000 0000 0000"
                  value={formatCardNumber(number)}
                  onChange={(event) => setNumber(cardDigits(event.target.value))}
                  aria-invalid={problem("number") ? true : undefined}
                  className="h-control-lg pr-28 font-mono tabular-nums"
                />
                {number.length >= 2 && brand !== "Card" && (
                  <span className="pointer-events-none absolute inset-y-0 right-control-x flex items-center type-label text-fg-muted">
                    {brand}
                  </span>
                )}
              </div>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Expiry" error={problem("expiry")?.message}>
                <Input
                  name="cc-exp"
                  autoComplete="cc-exp"
                  inputMode="numeric"
                  placeholder="MM/YY"
                  value={expiry}
                  onChange={(event) => setExpiry(formatExpiry(event.target.value))}
                  aria-invalid={problem("expiry") ? true : undefined}
                  className="h-control-lg tabular-nums"
                />
              </Field>
              {cvvField}
            </div>
            <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
              <span className="flex flex-col">
                <span className="type-label">Save this card for next time</span>
                <span className="type-caption text-fg-muted">
                  Kept on this phone, locked. Never the CVV.
                </span>
              </span>
              <Switch
                checked={save}
                onCheckedChange={setSave}
                aria-label="Save this card for next time"
              />
            </label>
          </>
        )}
        {failure && (
          <p role="alert" className="type-body-sm text-error-text">
            {failure}
          </p>
        )}
        <p className="flex items-start gap-2 type-caption text-fg-muted">
          <LockIcon aria-hidden className="mt-0.5 size-glyph-sm shrink-0" />
          {chosen
            ? "Your card is sent securely to charge it. Kash never keeps your CVV or PIN."
            : save
              ? "Your card is sent securely to charge it. A saved card stays on this phone only."
              : "Your card is sent securely to charge it once. Kash never keeps your card details."}
        </p>
        <button type="submit" hidden aria-hidden tabIndex={-1} />
      </form>
    </FlowScreen>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="type-label text-fg-secondary">{label}</span>
      {children}
      {error && <span className="type-body-sm text-error-text">{error}</span>}
    </label>
  );
}

function SavedCards({
  cards,
  picked,
  onPick,
  onRemove,
}: {
  cards: SavedCard[];
  picked: string | null;
  onPick: (id: string | null) => void;
  onRemove: (id: string) => void;
}) {
  const [confirming, setConfirming] = useState<string | null>(null);
  const row = "flex min-h-14 items-center gap-3 rounded-card px-4 transition-[background-color]";

  return (
    <div role="radiogroup" aria-label="Saved cards" className="flex flex-col gap-2">
      {cards.map((card) =>
        confirming === card.id ? (
          <div key={card.id} className={cn(row, "bg-surface-default")}>
            <span className="flex-1 type-body-sm">
              Remove {card.brand} •••• {card.last4}?
            </span>
            <Button size="sm" variant="secondary" onClick={() => setConfirming(null)}>
              Keep
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => {
                setConfirming(null);
                onRemove(card.id);
              }}
            >
              Remove
            </Button>
          </div>
        ) : (
          <div
            key={card.id}
            className={cn(row, picked === card.id ? "bg-brand-bg-subtle" : "bg-surface-default")}
          >
            <button
              type="button"
              role="radio"
              aria-checked={picked === card.id}
              onClick={() => onPick(card.id)}
              className="flex min-h-14 flex-1 cursor-pointer items-center gap-3 text-left"
            >
              <CardIcon aria-hidden className="size-icon-sm text-fg-muted" />
              <span className="flex flex-col">
                <span className="type-label tabular-nums">
                  {card.brand} •••• {card.last4}
                </span>
                <span className="type-caption text-fg-muted tabular-nums">
                  Expires {card.expiryMonth}/{card.expiryYear}
                </span>
              </span>
            </button>
            <button
              type="button"
              aria-label={`Remove ${card.brand} ending ${card.last4}`}
              onClick={() => setConfirming(card.id)}
              className="press grid size-11 cursor-pointer place-items-center rounded-pill text-fg-muted transition-[background-color,scale] hover:bg-surface-hover"
            >
              <Trash2Icon aria-hidden className="size-icon-sm" />
            </button>
          </div>
        )
      )}
      <button
        type="button"
        role="radio"
        aria-checked={picked === null}
        onClick={() => onPick(null)}
        className={cn(
          row,
          "cursor-pointer text-left",
          picked === null ? "bg-brand-bg-subtle" : "bg-surface-default"
        )}
      >
        <PlusIcon aria-hidden className="size-icon-sm text-fg-muted" />
        <span className="type-label">Use a new card</span>
      </button>
    </div>
  );
}
