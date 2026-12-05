"use client";

import {
  CheckIcon,
  EyeIcon,
  KeyIcon,
  LockIcon,
  ShieldCheckIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import { useState } from "react";
import { Spoiler } from "@/components/kokonutui/spoiler-text";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useRecoveryPhrase } from "../hooks/use-vault";
import { BackupCheck } from "./backup-check";

type Step = "intro" | "words" | "check";

const RULES: { icon: WorldStreetIcon; text: string }[] = [
  {
    icon: KeyIcon,
    text: "These words are the only way back into your wallet if you lose this phone.",
  },
  {
    icon: LockIcon,
    text: "Write them on paper, in order, and keep it somewhere only you can reach.",
  },
  {
    icon: ShieldCheckIcon,
    text: "Never share them or type them into a website. Kash will never ask for them.",
  },
];

export function BackupFlow({ onExit, onDone }: { onExit: () => void; onDone: () => void }) {
  const [step, setStep] = useState<Step>("intro");
  const [isRevealed, setIsRevealed] = useState(false);
  const phrase = useRecoveryPhrase(step !== "intro");

  if (step === "intro") {
    return (
      <FlowScreen
        step={1}
        steps={3}
        onBack={onExit}
        title="Back up your wallet"
        description="It takes two minutes. Find a pen and somewhere private first."
        footer={
          <Button
            size="xl"
            className="w-full"
            iconStart={<EyeIcon aria-hidden />}
            onClick={() => setStep("words")}
          >
            Show my 12 words
          </Button>
        }
      >
        <ul className="flex flex-col gap-5">
          {RULES.map(({ icon: Icon, text }) => (
            <li key={text} className="flex gap-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-control bg-surface-default">
                <Icon aria-hidden className="size-icon-sm" />
              </span>
              <p className="pt-2 type-body text-fg-secondary">{text}</p>
            </li>
          ))}
        </ul>
      </FlowScreen>
    );
  }

  if (step === "words") {
    return (
      <FlowScreen
        step={2}
        steps={3}
        onBack={() => setStep("intro")}
        title="Your 12 words"
        description="Write them down in this order. Don't take a screenshot."
        footer={
          <Button
            size="xl"
            className="w-full"
            iconStart={isRevealed ? <CheckIcon aria-hidden /> : <EyeIcon aria-hidden />}
            onClick={() => (isRevealed ? setStep("check") : setIsRevealed(true))}
          >
            {isRevealed ? "I've written them down" : "Reveal words"}
          </Button>
        }
      >
        <ol className="grid grid-cols-2 gap-2">
          {phrase.status === "success"
            ? phrase.data.map((word, index) => (
                <li
                  key={index}
                  className="flex items-center gap-3 rounded-control bg-surface-default px-3 py-3"
                >
                  <span className="w-5 text-right type-caption text-fg-muted tabular-nums">
                    {index + 1}
                  </span>
                  <Spoiler
                    revealed={isRevealed}
                    onRevealedChange={(next) => next && setIsRevealed(true)}
                    label={`Word ${index + 1}, hidden. Tap to reveal all words.`}
                    className="bg-transparent font-mono type-body hover:bg-transparent dark:bg-transparent dark:hover:bg-transparent"
                  >
                    {word}
                  </Spoiler>
                </li>
              ))
            : Array.from({ length: 12 }, (_, index) => <Skeleton key={index} className="h-12" />)}
        </ol>
        {!isRevealed && phrase.status === "success" && (
          <p className="text-center type-body-sm text-fg-muted">
            Make sure nobody can see your screen, then tap a word.
          </p>
        )}
        {phrase.isError && (
          <p role="alert" className="type-body-sm text-error-text">
            {phrase.error.message}
          </p>
        )}
      </FlowScreen>
    );
  }

  return phrase.status === "success" ? (
    <BackupCheck words={phrase.data} onBack={() => setStep("words")} onDone={onDone} />
  ) : null;
}
