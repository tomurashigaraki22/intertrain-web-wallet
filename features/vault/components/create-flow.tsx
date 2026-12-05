"use client";

import { useCallback, useState } from "react";
import { useCreateWallet } from "../hooks/use-vault";
import { NameStep, type NameDetails } from "./name-step";
import { PasskeyStep } from "./passkey-step";
import { PinStep } from "./pin-step";
import { SettingUp } from "./setting-up";

type Step = "name" | "passkey" | "pin" | "setup";
const STEPS = 4;
const LINES = [
  "Creating your keys on this phone",
  "Locking them with your PIN",
  "Reserving your username",
];

export function CreateFlow({ onExit, onDone }: { onExit: () => void; onDone: () => void }) {
  const [step, setStep] = useState<Step>("name");
  const [details, setDetails] = useState<NameDetails>({ firstName: "", username: "" });
  const [hasPasskey, setHasPasskey] = useState(false);
  const [pin, setPin] = useState("");
  const create = useCreateWallet();
  const { mutateAsync } = create;

  const run = useCallback(
    () => mutateAsync({ ...details, pin, hasPasskey }),
    [mutateAsync, details, pin, hasPasskey]
  );

  if (step === "name") {
    return (
      <NameStep
        step={1}
        steps={STEPS}
        initial={details}
        onBack={onExit}
        onNext={(next) => {
          setDetails(next);
          setStep("passkey");
        }}
      />
    );
  }
  if (step === "passkey") {
    return (
      <PasskeyStep
        step={2}
        steps={STEPS}
        onBack={() => setStep("name")}
        onDone={(isOn) => {
          setHasPasskey(isOn);
          setStep("pin");
        }}
      />
    );
  }
  if (step === "pin") {
    return (
      <PinStep
        step={3}
        steps={STEPS}
        onBack={() => setStep("passkey")}
        onDone={(chosen) => {
          setPin(chosen);
          setStep("setup");
        }}
      />
    );
  }
  return <SettingUp lines={LINES} run={run} onDone={onDone} />;
}
