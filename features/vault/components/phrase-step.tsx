"use client";

import { ClipboardPasteIcon, KeyIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";
import { isValidPhrase } from "../hooks/use-vault";

function normalise(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function PhraseStep({
  initial,
  isChecking,
  failure,
  onBack,
  onNext,
  step,
  steps,
}: {
  initial: string;
  isChecking: boolean;
  // why the last lookup failed; shown until the words change
  failure: string | null;
  onBack: () => void;
  onNext: (phrase: string) => void;
  step: number;
  steps: number;
}) {
  const [text, setText] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const words = normalise(text);
  const shownError = error ?? (submitted === words.join(" ") ? failure : null);

  const submit = () => {
    if (words.length !== 12 && words.length !== 24) {
      setError(`Your phrase has 12 or 24 words. You've entered ${words.length}.`);
      return;
    }
    if (!isValidPhrase(words.join(" "))) {
      setError("That phrase isn't valid. Check each word is spelled right and in order.");
      return;
    }
    setSubmitted(words.join(" "));
    onNext(words.join(" "));
  };

  return (
    <FlowScreen
      step={step}
      steps={steps}
      onBack={onBack}
      title="Enter your recovery phrase"
      description="The 12 or 24 words you saved when you backed up. Coming from Intertrain? Your old phrase works here too."
      footer={
        <Button
          size="xl"
          className="w-full"
          isLoading={isChecking}
          iconStart={<KeyIcon aria-hidden />}
          onClick={submit}
        >
          {isChecking ? "Finding your wallet…" : "Restore wallet"}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-2">
          <span className="flex items-center justify-between">
            <span className="type-label text-fg-secondary">Recovery phrase</span>
            <span className="type-caption text-fg-muted tabular-nums">{words.length} words</span>
          </span>
          <textarea
            name="recovery-phrase"
            rows={5}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={text}
            placeholder="ocean timber velvet…"
            onChange={(event) => {
              setText(event.target.value);
              setError(null);
            }}
            aria-invalid={shownError ? true : undefined}
            aria-describedby="phrase-hint"
            className="w-full resize-none rounded-control bg-surface-hover px-4 py-3 font-mono type-body text-fg placeholder:text-fg-muted aria-invalid:rounded-b-none aria-invalid:border-b-2 aria-invalid:border-error-default aria-invalid:bg-error-bg-subtle"
          />
        </label>
        <p
          id="phrase-hint"
          aria-live="polite"
          className={shownError ? "type-body-sm text-error-text" : "type-body-sm text-fg-muted"}
        >
          {shownError ??
            "Type the words with a space between each. Nobody at Kash will ever ask for them."}
        </p>
        <Button
          variant="secondary"
          size="sm"
          className="w-fit"
          onClick={() =>
            navigator.clipboard
              .readText()
              .then((pasted) => {
                setText(pasted);
                setError(null);
              })
              .catch(() => setError("We couldn't read your clipboard. Paste into the box instead."))
          }
        >
          <ClipboardPasteIcon aria-hidden />
          Paste
        </Button>
      </div>
    </FlowScreen>
  );
}
