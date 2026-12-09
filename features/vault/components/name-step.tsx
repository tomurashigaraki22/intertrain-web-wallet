"use client";

import { ArrowRightIcon, CheckIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUsernameCheck } from "../hooks/use-vault";

export type NameDetails = { firstName: string; username: string };

function clean(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 20);
}

export function NameStep({
  initial,
  knownUsername = null,
  onBack,
  onNext,
  step,
  steps,
}: {
  initial: NameDetails;
  // a restored wallet's username from the registry: shown, not changed
  knownUsername?: string | null;
  onBack: () => void;
  onNext: (details: NameDetails) => void;
  step: number;
  steps: number;
}) {
  const [firstName, setFirstName] = useState(initial.firstName);
  const [typed, setTyped] = useState(initial.username);
  const username = knownUsername ?? typed;
  const [hasTried, setHasTried] = useState(false);
  const check = useUsernameCheck(knownUsername ? "" : username);
  const isUsernameReady =
    knownUsername !== null ||
    (check.isWellFormed && check.isSettled && check.data?.isAvailable === true);
  const isReady = firstName.trim().length > 0 && isUsernameReady;

  const status = knownUsername
    ? { tone: "ok", text: `@${knownUsername} is still yours.` }
    : !username
      ? { tone: "muted", text: "3 to 20 letters, numbers or underscores." }
      : !check.isWellFormed
        ? {
            tone: "error",
            text: "Start with a letter, then 2 to 19 letters, numbers or underscores.",
          }
        : !check.isSettled || check.isFetching
          ? { tone: "muted", text: "Checking…" }
          : check.isError
            ? { tone: "error", text: "We couldn't check that name. Try again in a moment." }
            : check.data?.isAvailable
              ? { tone: "ok", text: `@${username} is yours if you want it.` }
              : { tone: "error", text: `@${username} is taken.` };

  const nameError = hasTried && !firstName.trim() ? "Enter your first name." : null;

  return (
    <FlowScreen
      step={step}
      steps={steps}
      onBack={onBack}
      title={knownUsername ? "Welcome back" : "What should we call you?"}
      description={
        knownUsername
          ? "We found your username. Add your first name so people know it's you."
          : "Your username is how people send you money. You can't change it later."
      }
      footer={
        <Button
          size="xl"
          className="w-full"
          iconEnd={<ArrowRightIcon aria-hidden />}
          onClick={() => {
            setHasTried(true);
            if (isReady) onNext({ firstName: firstName.trim(), username });
          }}
        >
          Continue
        </Button>
      }
    >
      <div className="flex flex-col gap-6">
        <label className="flex flex-col gap-2">
          <span className="type-label text-fg-secondary">First name</span>
          <Input
            name="given-name"
            autoComplete="given-name"
            placeholder="Adaeze"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            aria-invalid={nameError ? true : undefined}
            className="h-control-lg"
          />
          {nameError && <span className="type-body-sm text-error-text">{nameError}</span>}
        </label>

        <label className="flex flex-col gap-2">
          <span className="type-label text-fg-secondary">Username</span>
          <span className="relative block">
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-control-x flex items-center text-fg-muted"
            >
              @
            </span>
            <Input
              name="username"
              autoComplete="username"
              placeholder="adaeze"
              autoCapitalize="none"
              spellCheck={false}
              value={username}
              readOnly={knownUsername !== null}
              onChange={(event) => setTyped(clean(event.target.value))}
              aria-invalid={hasTried && status.tone === "error" ? true : undefined}
              aria-describedby="username-status"
              className="h-control-lg pl-9"
            />
          </span>
          <span
            id="username-status"
            aria-live="polite"
            className={
              status.tone === "ok"
                ? "flex items-center gap-1.5 type-body-sm text-gain-text"
                : status.tone === "error" && username
                  ? "type-body-sm text-error-text"
                  : "type-body-sm text-fg-muted"
            }
          >
            {status.tone === "ok" && <CheckIcon aria-hidden className="size-glyph-sm" />}
            {status.text}
          </span>
          {check.data && !check.data.isAvailable && check.isSettled && (
            <span className="flex flex-wrap gap-2 pt-1">
              {check.data.suggestions.map((suggestion) => (
                <Button
                  key={suggestion}
                  variant="secondary"
                  size="sm"
                  onClick={() => setTyped(suggestion)}
                >
                  @{suggestion}
                </Button>
              ))}
            </span>
          )}
        </label>
      </div>
    </FlowScreen>
  );
}
