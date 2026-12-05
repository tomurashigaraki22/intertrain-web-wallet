"use client";

import { ArrowRightIcon, ContactlessIcon, GlobeIcon, MapPinIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KashCardArt } from "@/components/ui/kash-card-art";
import { formatKashDollars } from "@/lib/money";
import { cn } from "@/lib/utils";
import { ISSUE_FEE, STATES } from "../constants";
import {
  addressSchema,
  newCardSchema,
  type Address,
  type CardKind,
  type NewCard,
} from "../api/schema";

type Step = "kind" | "name" | "address";

const EMPTY_ADDRESS: Address = { line: "", city: "", state: "", phone: "" };

// the details for a new card; the page takes it from here to payment and issuing
export function NewCardFlow({
  initialKind,
  suggestedName,
  onExit,
  onReview,
}: {
  initialKind: CardKind;
  suggestedName: string;
  onExit: () => void;
  onReview: (order: NewCard) => void;
}) {
  const [step, setStep] = useState<Step>("kind");
  const [kind, setKind] = useState<CardKind>(initialKind);
  const [name, setName] = useState(suggestedName);
  const [nameError, setNameError] = useState<string | null>(null);
  const [address, setAddress] = useState<Address>(EMPTY_ADDRESS);
  const [addressErrors, setAddressErrors] = useState<Partial<Record<keyof Address, string>>>({});
  const steps = kind === "physical" ? 4 : 3;

  if (step === "kind") {
    return (
      <FlowScreen
        step={1}
        steps={steps}
        onBack={onExit}
        title="Which card?"
        description="You can add the other one later."
        footer={
          <Button
            size="xl"
            className="w-full"
            iconEnd={<ArrowRightIcon aria-hidden />}
            onClick={() => setStep("name")}
          >
            Continue
          </Button>
        }
      >
        <div role="radiogroup" aria-label="Card type" className="flex flex-col gap-3">
          {(["virtual", "physical"] as const).map((option) => {
            const isChosen = option === kind;
            const fee = ISSUE_FEE[option];
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={isChosen}
                onClick={() => setKind(option)}
                className={cn(
                  "press flex cursor-pointer items-center gap-4 rounded-card p-4 text-left transition-[background-color,scale,box-shadow]",
                  isChosen
                    ? "bg-brand-bg-subtle ring-1 ring-brand-border ring-inset"
                    : "bg-surface-default hover:bg-surface-hover"
                )}
              >
                <KashCardArt
                  kind={option === "virtual" ? "Virtual" : "Physical"}
                  className="w-24 shrink-0 rounded-control"
                />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-center gap-2 type-body font-medium">
                    {option === "virtual" ? (
                      <GlobeIcon aria-hidden className="size-glyph-sm" />
                    ) : (
                      <ContactlessIcon aria-hidden className="size-glyph-sm" />
                    )}
                    {option === "virtual" ? "Virtual" : "Physical"}
                  </span>
                  <span className="type-caption text-fg-muted">
                    {option === "virtual"
                      ? "Online and in-app payments, ready now."
                      : "Shops, tap to pay and ATMs. 5 to 7 days."}
                  </span>
                </span>
                {fee === 0n ? (
                  <Badge tone="success" variant="subtle" size="sm">
                    Free
                  </Badge>
                ) : (
                  <Badge size="sm" variant="subtle">
                    {formatKashDollars(fee)}
                  </Badge>
                )}
              </button>
            );
          })}
        </div>
      </FlowScreen>
    );
  }

  if (step === "name") {
    const next = () => {
      const parsed = newCardSchema.shape.nameOnCard.safeParse(name);
      if (!parsed.success)
        return setNameError(parsed.error.issues[0]?.message ?? "Check the name.");
      if (kind === "physical") return setStep("address");
      onReview({ kind, nameOnCard: parsed.data, address: null });
    };
    return (
      <FlowScreen
        step={2}
        steps={steps}
        onBack={() => setStep("kind")}
        title="Name on the card"
        description="Shops may check it against your ID, so use your real name."
        footer={
          <Button
            size="xl"
            className="w-full"
            iconEnd={<ArrowRightIcon aria-hidden />}
            onClick={next}
          >
            {kind === "physical" ? "Continue" : "Review"}
          </Button>
        }
      >
        <KashCardArt
          kind={kind === "virtual" ? "Virtual" : "Physical"}
          holder={name.trim() ? name.trim().toUpperCase() : "YOUR NAME"}
          className="mx-auto w-full max-w-80 shadow-modal"
        />
        <label className="flex flex-col gap-2">
          <span className="type-label text-fg-secondary">Full name</span>
          <Input
            name="cc-name"
            autoComplete="cc-name"
            placeholder="As you want it on the card"
            value={name}
            maxLength={26}
            onChange={(event) => {
              setName(event.target.value);
              setNameError(null);
            }}
            aria-invalid={nameError ? true : undefined}
            aria-describedby="name-hint"
            className="h-control-lg"
          />
          <span
            id="name-hint"
            className={nameError ? "type-body-sm text-error-text" : "type-body-sm text-fg-muted"}
          >
            {nameError ?? `${26 - name.length} letters left`}
          </span>
        </label>
      </FlowScreen>
    );
  }

  const field = (key: keyof Address) => ({
    value: address[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      const value =
        key === "phone" ? event.target.value.replace(/\D/g, "").slice(0, 11) : event.target.value;
      setAddress((current) => ({ ...current, [key]: value }));
      setAddressErrors((current) => ({ ...current, [key]: undefined }));
    },
    "aria-invalid": addressErrors[key] ? true : undefined,
    className: "h-control-lg",
  });

  const submit = () => {
    const parsed = addressSchema.safeParse(address);
    if (!parsed.success) {
      const fields = parsed.error.flatten().fieldErrors;
      setAddressErrors({
        line: fields.line?.[0],
        city: fields.city?.[0],
        state: fields.state?.[0],
        phone: fields.phone?.[0],
      });
      return;
    }
    onReview({ kind, nameOnCard: name.trim(), address: parsed.data });
  };

  return (
    <FlowScreen
      step={3}
      steps={steps}
      onBack={() => setStep("name")}
      title="Where should we send it?"
      description="A courier brings it in 5 to 7 days and calls before they arrive."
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
      <div className="flex flex-col gap-4">
        <Field label="Street address" error={addressErrors.line}>
          <Input
            name="street-address"
            autoComplete="street-address"
            placeholder="12 Admiralty Way"
            {...field("line")}
          />
        </Field>
        <Field label="City or area" error={addressErrors.city}>
          <Input
            name="address-level2"
            autoComplete="address-level2"
            placeholder="Lekki Phase 1"
            {...field("city")}
          />
        </Field>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 flex items-center gap-1.5 type-label text-fg-secondary">
            <MapPinIcon aria-hidden className="size-glyph-sm" />
            State
          </legend>
          <div className="flex flex-wrap gap-2">
            {STATES.map((state) => (
              <Button
                key={state}
                type="button"
                variant="secondary"
                size="sm"
                className={cn(
                  address.state === state &&
                    "bg-brand-bg-subtle text-brand-text ring-brand-border hover:bg-brand-bg-subtle"
                )}
                aria-pressed={address.state === state}
                onClick={() => {
                  setAddress((current) => ({ ...current, state }));
                  setAddressErrors((current) => ({ ...current, state: undefined }));
                }}
              >
                {state}
              </Button>
            ))}
          </div>
          {addressErrors.state && (
            <span className="type-body-sm text-error-text">{addressErrors.state}</span>
          )}
        </fieldset>
        <Field label="Phone for the courier" error={addressErrors.phone}>
          <Input
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="0803 123 4567"
            {...field("phone")}
          />
        </Field>
      </div>
    </FlowScreen>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="type-label text-fg-secondary">{label}</span>
      {children}
      {error && <span className="type-body-sm text-error-text">{error}</span>}
    </label>
  );
}
