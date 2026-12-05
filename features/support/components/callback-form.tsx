"use client";

import {
  PhoneCallIcon,
  SunIcon,
  SunriseIcon,
  SunsetIcon,
  XIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { WINDOW_LABEL } from "../api/replies";
import {
  callbackInputSchema,
  callbackReasons,
  callbackWindows,
  type CallbackReason,
  type CallbackRequest,
  type CallbackWindow,
} from "../api/schema";
import { useCallbackRequest, useCancelCallback, useRequestCallback } from "../hooks/use-support";
import { ChoiceChip } from "./choice-chip";
import { Field } from "./field";
import { SuccessPanel } from "./success-panel";

const WINDOWS: Record<CallbackWindow, { label: string; hours: string; icon: WorldStreetIcon }> = {
  morning: { label: "Morning", hours: "8am to 12pm", icon: SunriseIcon },
  afternoon: { label: "Afternoon", hours: "12pm to 4pm", icon: SunIcon },
  evening: { label: "Evening", hours: "4pm to 8pm", icon: SunsetIcon },
};

const REASON_LABEL: Record<CallbackReason, string> = {
  payment: "A payment",
  card: "My Kash Card",
  account: "My account",
  other: "Something else",
};

// how the confirmation names the topic, keeping brand names as they are
const REASON_PHRASE: Record<CallbackReason, string> = {
  payment: "a payment",
  card: "your Kash Card",
  account: "your account",
  other: "your question",
};

type Errors = Partial<Record<"phone" | "window" | "reason", string>>;

const masked = (phone: string) => `${phone.slice(0, 4)} *** ${phone.slice(7)}`;
const spaced = (digits: string) =>
  [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7, 11)].filter(Boolean).join(" ");

function Booked({ request, onDone }: { request: CallbackRequest; onDone: () => void }) {
  const cancel = useCancelCallback();
  return (
    <FlowScreen
      onBack={onDone}
      title="Call back"
      footer={
        <>
          <Button size="xl" className="w-full" onClick={onDone}>
            Done
          </Button>
          <Button
            variant="ghost"
            size="lg"
            className="w-full text-fg-secondary"
            isLoading={cancel.isPending}
            iconStart={<XIcon aria-hidden />}
            onClick={() =>
              cancel.mutate(undefined, {
                onSuccess: () => toast.success("Call back canceled"),
                onError: (error) => toast.error("Couldn't cancel", { description: error.message }),
              })
            }
          >
            Cancel the call back
          </Button>
        </>
      }
    >
      <SuccessPanel
        title={`We'll call you ${WINDOW_LABEL[request.window]}`}
        detail={`On ${masked(request.phone)}, about ${REASON_PHRASE[request.reason]}.`}
        steps={[
          "Keep your phone close. The call shows as Kash Support.",
          "We'll confirm your name and the payment, never your PIN, passkey or recovery words.",
          "Missed it? We try once more, then send you a message in the app.",
        ]}
      />
    </FlowScreen>
  );
}

export function CallbackForm({ onBack }: { onBack: () => void }) {
  const current = useCallbackRequest();
  const book = useRequestCallback();
  const [phone, setPhone] = useState("");
  const [slot, setSlot] = useState<CallbackWindow | null>(null);
  const [reason, setReason] = useState<CallbackReason | null>(null);
  const [errors, setErrors] = useState<Errors>({});

  if (current.data) return <Booked request={current.data} onDone={onBack} />;

  const submit = () => {
    const parsed = callbackInputSchema.safeParse({
      phone,
      window: slot ?? undefined,
      reason: reason ?? undefined,
    });
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Errors;
        next[key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    book.mutate(parsed.data, {
      onError: (error) => toast.error("Couldn't book the call", { description: error.message }),
    });
  };

  return (
    <FlowScreen
      onBack={onBack}
      title="Get a call back"
      description="Pick a time and a support person will call you. Weekdays, 8am to 8pm."
      footer={
        <Button
          size="xl"
          className="w-full"
          disabled={current.isPending}
          isLoading={book.isPending}
          iconStart={<PhoneCallIcon aria-hidden />}
          onClick={submit}
        >
          {book.isPending ? "Booking…" : "Request a call back"}
        </Button>
      }
    >
      {current.isPending ? (
        <div className="flex flex-col gap-4" aria-label="Loading">
          <Skeleton className="h-control-lg w-full rounded-control" />
          <Skeleton className="h-24 w-full rounded-dialog" />
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <Field label="Your phone number" error={errors.phone}>
            <Input
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="0803 123 4567"
              value={spaced(phone)}
              onChange={(event) => {
                setPhone(event.target.value.replace(/\D/g, "").slice(0, 11));
                setErrors((now) => ({ ...now, phone: undefined }));
              }}
              aria-invalid={errors.phone ? true : undefined}
              className="h-control-lg font-sans fs-18 tracking-wide tabular-nums"
            />
          </Field>

          <Field label="When suits you?" error={errors.window}>
            <div role="radiogroup" aria-label="Time" className="grid grid-cols-3 gap-2">
              {callbackWindows.map((option) => {
                const { label, hours, icon: Icon } = WINDOWS[option];
                const isOn = slot === option;
                return (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={isOn}
                    onClick={() => {
                      setSlot(option);
                      setErrors((now) => ({ ...now, window: undefined }));
                    }}
                    className={cn(
                      "press flex cursor-pointer flex-col items-center gap-1 rounded-card px-2 py-3 text-center transition-[background-color,scale,box-shadow]",
                      isOn
                        ? "bg-brand-bg-subtle text-brand-text ring-1 ring-brand-border ring-inset"
                        : "bg-surface-default text-fg hover:bg-surface-hover"
                    )}
                  >
                    <Icon aria-hidden className="size-icon-sm" />
                    <span className="type-label-sm">{label}</span>
                    <span className="type-caption text-fg-muted">{hours}</span>
                  </button>
                );
              })}
            </div>
          </Field>

          <Field label="What's it about?" error={errors.reason}>
            <div role="radiogroup" aria-label="Reason" className="flex flex-wrap gap-2">
              {callbackReasons.map((option) => (
                <ChoiceChip
                  key={option}
                  isOn={reason === option}
                  onClick={() => {
                    setReason(option);
                    setErrors((now) => ({ ...now, reason: undefined }));
                  }}
                >
                  {REASON_LABEL[option]}
                </ChoiceChip>
              ))}
            </div>
          </Field>
        </div>
      )}
    </FlowScreen>
  );
}
