"use client";

import { CheckIcon, ShieldCheckIcon } from "@worldstreet/icons";
import { useMemo, useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { StatefulButton } from "@/components/ui/stateful-button";
import { cn } from "@/lib/utils";
import { useConfirmBackup } from "../hooks/use-vault";

const ASK = [2, 6, 10];

// four choices per question, picked by position so the order is stable between renders
function choicesFor(words: string[], index: number) {
  const others = words.filter((_, position) => position !== index);
  const picks = [
    others[(index * 3) % others.length],
    others[(index * 5 + 1) % others.length],
    others[(index * 7 + 2) % others.length],
  ];
  const options = [...new Set([words[index], ...picks])].filter((word): word is string =>
    Boolean(word)
  );
  const shift = index % options.length;
  return [...options.slice(shift), ...options.slice(0, shift)];
}

export function BackupCheck({
  words,
  onBack,
  onDone,
}: {
  words: string[];
  onBack: () => void;
  onDone: () => void;
}) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const confirm = useConfirmBackup();
  const questions = useMemo(
    () => ASK.map((index) => ({ index, options: choicesFor(words, index) })),
    [words]
  );

  const submit = () => {
    const wrong = questions.find(({ index }) => answers[index] !== words[index]);
    if (wrong) {
      setError(
        answers[wrong.index]
          ? `That's not word ${wrong.index + 1}. Check your paper and try again.`
          : `Pick word ${wrong.index + 1}.`
      );
      return;
    }
    confirm.mutate(undefined, { onSuccess: () => setTimeout(onDone, 700) });
  };

  return (
    <FlowScreen
      step={3}
      steps={3}
      onBack={onBack}
      title="Check your words"
      description="Pick the right word for each number, using what you wrote down."
      footer={
        <StatefulButton
          size="xl"
          className="w-full"
          onClick={submit}
          state={
            confirm.isPending
              ? "loading"
              : confirm.isSuccess
                ? "success"
                : confirm.isError
                  ? "error"
                  : "idle"
          }
          loadingText="Saving your backup"
          successText="Backed up"
          iconStart={<ShieldCheckIcon aria-hidden />}
        >
          Finish backup
        </StatefulButton>
      }
    >
      <div className="flex flex-col gap-7">
        {questions.map(({ index, options }) => (
          <fieldset key={index} className="flex flex-col gap-3">
            <legend className="mb-3 type-label text-fg-secondary">Word {index + 1}</legend>
            <div className="grid grid-cols-2 gap-2">
              {options.map((option) => {
                const isChosen = answers[index] === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={isChosen}
                    onClick={() => {
                      setAnswers((current) => ({ ...current, [index]: option }));
                      setError(null);
                    }}
                    className={cn(
                      "press flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-control font-mono type-body transition-[background-color,color,scale]",
                      isChosen
                        ? "bg-brand-bg-subtle text-brand-text ring-1 ring-brand-border ring-inset"
                        : "bg-surface-default hover:bg-surface-hover"
                    )}
                  >
                    {isChosen && <CheckIcon aria-hidden className="size-glyph-sm" />}
                    {option}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
        <p aria-live="polite" className="min-h-5 type-body-sm text-error-text">
          {error ?? (confirm.isError ? confirm.error.message : null)}
        </p>
      </div>
    </FlowScreen>
  );
}
