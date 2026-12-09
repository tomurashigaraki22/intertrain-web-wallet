"use client";

import { CheckIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PinPad } from "@/components/ui/pin-pad";

// the card PIN goes to the bank through our backend once and is never kept
export function CardPinStep({
  isBusy,
  failure,
  onBack,
  onSubmit,
}: {
  isBusy: boolean;
  failure: string | null;
  onBack: () => void;
  onSubmit: (pin: string) => void;
}) {
  const [pin, setPin] = useState("");
  return (
    <FlowScreen
      step={3}
      steps={3}
      onBack={onBack}
      title="Enter your card PIN"
      description="Your bank needs your card's 4-digit PIN to approve this payment."
    >
      <PinPad
        label="Card PIN"
        length={4}
        value={pin}
        isBusy={isBusy}
        error={failure}
        onChange={(next) => {
          setPin(next);
          if (next.length === 4) {
            onSubmit(next);
            setPin("");
          }
        }}
      />
    </FlowScreen>
  );
}

export function CardOtpStep({
  message,
  isBusy,
  failure,
  onBack,
  onSubmit,
}: {
  message: string;
  isBusy: boolean;
  failure: string | null;
  onBack: () => void;
  onSubmit: (otp: string) => void;
}) {
  const [otp, setOtp] = useState("");
  const isReady = otp.length >= 4;
  return (
    <FlowScreen
      step={3}
      steps={3}
      onBack={onBack}
      title="Enter the code"
      description={message}
      footer={
        <Button
          size="xl"
          className="w-full"
          disabled={!isReady}
          isLoading={isBusy}
          iconStart={<CheckIcon aria-hidden />}
          onClick={() => onSubmit(otp)}
        >
          Confirm
        </Button>
      }
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (isReady) onSubmit(otp);
        }}
      >
        <label className="flex flex-col gap-2">
          <span className="type-label text-fg-secondary">Code from your bank</span>
          <Input
            name="one-time-code"
            autoComplete="one-time-code"
            inputMode="numeric"
            autoFocus
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 8))}
            aria-invalid={failure ? true : undefined}
            className="h-control-lg text-center font-mono tracking-widest tabular-nums"
          />
          {failure && (
            <span role="alert" className="type-body-sm text-error-text">
              {failure}
            </span>
          )}
        </label>
      </form>
    </FlowScreen>
  );
}
