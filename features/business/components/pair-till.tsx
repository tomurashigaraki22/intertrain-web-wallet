"use client";

import { CheckIcon } from "@worldstreet/icons";
import { useEffect, useRef, useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePairTill } from "../hooks/use-business";

export function PairTill({
  initialCode,
  onBack,
  onPaired,
}: {
  initialCode: string;
  onBack: () => void;
  onPaired: (tillId: string) => void;
}) {
  const pair = usePairTill();
  const [code, setCode] = useState(initialCode.toUpperCase());
  const tried = useRef(false);
  const submit = (value: string) => pair.mutate(value.trim());

  // a scanned pairing link arrives with its code, so pair straight away, once
  useEffect(() => {
    if (initialCode && !tried.current) {
      tried.current = true;
      pair.mutate(initialCode.trim());
    }
  }, [initialCode, pair]);

  if (pair.isSuccess) {
    return (
      <FlowScreen
        title="Phone paired"
        description={`This phone takes payments for ${pair.data.merchantName} as ${pair.data.label}.`}
        onBack={onBack}
        footer={
          <Button size="xl" onClick={() => onPaired(pair.data.terminalId)}>
            Take a payment
          </Button>
        }
      >
        <span className="grid size-16 place-items-center self-center rounded-pill bg-success-bg-subtle text-success-text">
          <CheckIcon aria-hidden className="size-icon-md" />
        </span>
      </FlowScreen>
    );
  }

  return (
    <FlowScreen
      title="Pair this phone"
      description="Type the code the business owner shows you, or scan their QR code with your camera."
      onBack={onBack}
      footer={
        <>
          {pair.isError && <p className="type-body-sm text-error-text">{pair.error.message}</p>}
          <Button
            size="xl"
            disabled={code.trim().length < 6}
            isLoading={pair.isPending}
            onClick={() => submit(code)}
          >
            Pair phone
          </Button>
        </>
      }
    >
      <Input
        aria-label="Pairing code"
        value={code}
        maxLength={20}
        autoCapitalize="characters"
        autoComplete="one-time-code"
        placeholder="ABCD123XYZ"
        className="text-center tracking-widest"
        onChange={(e) => setCode(e.target.value.toUpperCase())}
      />
    </FlowScreen>
  );
}
