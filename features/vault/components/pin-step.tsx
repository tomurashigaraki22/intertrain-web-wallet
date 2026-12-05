"use client";

import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { PinPad } from "@/components/ui/pin-pad";

const PIN_LENGTH = 4;
const WEAK = [
  "1234",
  "4321",
  "0000",
  "1111",
  "2222",
  "3333",
  "4444",
  "5555",
  "6666",
  "7777",
  "8888",
  "9999",
  "1212",
  "2580",
];

// choose a PIN, then type it again; both screens move on by themselves once four digits are in
export function PinStep({
  onBack,
  onDone,
  step,
  steps,
}: {
  onBack: () => void;
  onDone: (pin: string) => void;
  step: number;
  steps: number;
}) {
  const [first, setFirst] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const isConfirming = first !== null;

  const onChange = (next: string) => {
    setError(null);
    setValue(next);
    if (next.length < PIN_LENGTH) return;
    if (!isConfirming) {
      if (WEAK.includes(next)) {
        setError("That PIN is easy to guess. Choose another.");
        setValue("");
        return;
      }
      setFirst(next);
      setValue("");
      return;
    }
    if (next !== first) {
      setError("The PINs didn't match. Start again.");
      setFirst(null);
      setValue("");
      return;
    }
    onDone(next);
  };

  return (
    <FlowScreen
      step={isConfirming ? step + 1 : step}
      steps={steps}
      onBack={() => {
        if (isConfirming) {
          setFirst(null);
          setValue("");
        } else onBack();
      }}
      title={isConfirming ? "Enter your PIN again" : "Create a 4-digit PIN"}
      description={
        isConfirming
          ? "Just to be sure you remember it."
          : "You'll use it to approve payments and to open Kash if your passkey isn't available."
      }
    >
      <div className="flex flex-1 items-end justify-center pb-4">
        <PinPad
          length={PIN_LENGTH}
          value={value}
          onChange={onChange}
          error={error}
          label={isConfirming ? "Confirm PIN" : "New PIN"}
        />
      </div>
    </FlowScreen>
  );
}
