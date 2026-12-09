"use client";

import { useCallback, useState } from "react";
import { useFindWallet, useRestoreWallet } from "../hooks/use-vault";
import { EmptyWalletStep } from "./empty-wallet-step";
import { NameStep, type NameDetails } from "./name-step";
import { PasskeyStep } from "./passkey-step";
import { PhraseStep } from "./phrase-step";
import { PinStep } from "./pin-step";
import { SettingUp } from "./setting-up";

type Step = "phrase" | "empty" | "name" | "passkey" | "pin" | "setup";
const STEPS = 5;
const LINES = ["Opening your Kash and Spend", "Locking it with your PIN", "Getting your balances"];

export function RestoreFlow({ onExit, onDone }: { onExit: () => void; onDone: () => void }) {
  const [step, setStep] = useState<Step>("phrase");
  const [phrase, setPhrase] = useState("");
  const [knownUsername, setKnownUsername] = useState<string | null>(null);
  const [details, setDetails] = useState<NameDetails>({ firstName: "", username: "" });
  const [hasPasskey, setHasPasskey] = useState(false);
  const [pin, setPin] = useState("");
  const find = useFindWallet();
  const { mutateAsync } = useRestoreWallet();

  const run = useCallback(
    () => mutateAsync({ phrase, ...details, pin, hasPasskey }),
    [mutateAsync, phrase, details, pin, hasPasskey]
  );

  if (step === "phrase") {
    return (
      <PhraseStep
        step={1}
        steps={STEPS}
        initial={phrase}
        isChecking={find.isPending}
        failure={find.error?.message ?? null}
        onBack={onExit}
        onNext={(words) => {
          setPhrase(words);
          find.mutate(words, {
            onSuccess: (found) => {
              setKnownUsername(found.username);
              setStep(found.isEmpty ? "empty" : "name");
            },
          });
        }}
      />
    );
  }
  if (step === "empty") {
    return (
      <EmptyWalletStep onCheckWords={() => setStep("phrase")} onContinue={() => setStep("name")} />
    );
  }
  if (step === "name") {
    return (
      <NameStep
        step={2}
        steps={STEPS}
        initial={details}
        knownUsername={knownUsername}
        onBack={() => setStep("phrase")}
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
        step={3}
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
        step={4}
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
