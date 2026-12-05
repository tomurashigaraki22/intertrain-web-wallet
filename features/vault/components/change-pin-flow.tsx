"use client";

import { CheckIcon } from "@worldstreet/icons";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";
import { PinPad } from "@/components/ui/pin-pad";
import { useApproveWithPin, useChangePin } from "../hooks/use-vault";
import { isWeakPin } from "./weak-pins";

type Step = "current" | "new" | "confirm" | "done";

const COPY: Record<Exclude<Step, "done">, { title: string; description: string; label: string }> = {
  current: {
    title: "Enter your current PIN",
    description: "So we know it's you.",
    label: "Current PIN",
  },
  new: {
    title: "Choose a new PIN",
    description: "Four digits that aren't easy to guess.",
    label: "New PIN",
  },
  confirm: {
    title: "Enter the new PIN again",
    description: "Just to be sure you remember it.",
    label: "Confirm new PIN",
  },
};

export function ChangePinFlow({ onExit, onDone }: { onExit: () => void; onDone: () => void }) {
  const reduced = useReducedMotion() ?? false;
  const check = useApproveWithPin();
  const change = useChangePin();
  const [step, setStep] = useState<Step>("current");
  const [current, setCurrent] = useState("");
  const [fresh, setFresh] = useState("");
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const onChange = (next: string) => {
    setError(null);
    setValue(next);
    if (next.length < 4) return;
    if (step === "current") {
      check.mutate(next, {
        onSuccess: () => {
          setCurrent(next);
          setValue("");
          setStep("new");
        },
        onError: (reason) => {
          setError(reason.message);
          setValue("");
        },
      });
      return;
    }
    if (step === "new") {
      setValue("");
      if (isWeakPin(next)) return setError("That PIN is easy to guess. Choose another.");
      if (next === current) return setError("That's your current PIN. Choose a new one.");
      setFresh(next);
      setStep("confirm");
      return;
    }
    if (next !== fresh) {
      setValue("");
      setStep("new");
      setError("The PINs didn't match. Start again.");
      return;
    }
    change.mutate(
      { current, next },
      {
        onSuccess: () => setStep("done"),
        onError: (reason) => {
          setValue("");
          setError(reason.message);
        },
      }
    );
  };

  if (step === "done") {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-phone flex-col items-center justify-center gap-6 bg-canvas px-6 text-center text-fg">
        <motion.span
          initial={reduced ? false : { scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", visualDuration: 0.45, bounce: 0.45 }}
          className="grid size-16 place-items-center rounded-pill bg-success-solid text-success-on-solid"
        >
          <CheckIcon aria-hidden className="size-icon-md" />
        </motion.span>
        <div className="flex flex-col gap-2" role="status">
          <h1 className="type-heading-2">PIN changed</h1>
          <p className="max-w-xs type-body-sm text-fg-muted">
            Use your new PIN to unlock Kash and approve payments.
          </p>
        </div>
        <Button size="xl" className="w-full" onClick={onDone}>
          Done
        </Button>
      </main>
    );
  }

  const copy = COPY[step];
  const index = step === "current" ? 1 : step === "new" ? 2 : 3;

  return (
    <FlowScreen
      step={index}
      steps={3}
      onBack={() => {
        setValue("");
        setError(null);
        if (step === "current") onExit();
        else setStep(step === "confirm" ? "new" : "current");
      }}
      title={copy.title}
      description={copy.description}
    >
      <div className="flex flex-1 items-end justify-center pb-4">
        <PinPad
          value={value}
          onChange={onChange}
          error={error}
          label={copy.label}
          isBusy={check.isPending || change.isPending}
        />
      </div>
    </FlowScreen>
  );
}
