"use client";

import { useCallback, useState } from "react";
import { useRestoreWallet } from "../hooks/use-vault";
import { PasskeyStep } from "./passkey-step";
import { PhraseStep } from "./phrase-step";
import { PinStep } from "./pin-step";
import { SettingUp } from "./setting-up";

type Step = "phrase" | "passkey" | "pin" | "setup";
const STEPS = 4;
const LINES = ["Finding your wallet", "Locking it with your PIN", "Getting your balances"];

export function RestoreFlow({ onExit, onDone }: { onExit: () => void; onDone: () => void }) {
  const [step, setStep] = useState<Step>("phrase");
  const [phrase, setPhrase] = useState("");
  const [hasPasskey, setHasPasskey] = useState(false);
  const [pin, setPin] = useState("");
  const { mutateAsync } = useRestoreWallet();

  const run = useCallback(
    () => mutateAsync({ phrase, pin, hasPasskey }),
    [mutateAsync, phrase, pin, hasPasskey]
  );

  if (step === "phrase") {
    return (
      <PhraseStep
        step={1}
        steps={STEPS}
        onBack={onExit}
        onNext={(words) => {
          setPhrase(words);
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
        onBack={() => setStep("phrase")}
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
