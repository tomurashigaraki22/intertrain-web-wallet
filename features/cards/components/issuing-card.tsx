"use client";

import { CheckIcon, RefreshCwIcon } from "@worldstreet/icons";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { KashCardArt } from "@/components/ui/kash-card-art";
import { cn } from "@/lib/utils";
import type { Card, NewCard } from "../api/schema";
import { useIssueCard } from "../hooks/use-card";

const LINES = ["Checking your details", "Creating your card number", "Adding it to Kash"];
const STEP_MS = 600;

// issues the card once, while the card turns over and the steps tick off
export function IssuingCard({
  order,
  onIssued,
  onBack,
}: {
  order: NewCard;
  onIssued: (card: Card) => void;
  onBack: () => void;
}) {
  const reduced = useReducedMotion() ?? false;
  const issue = useIssueCard();
  const [done, setDone] = useState(0);
  const started = useRef<Promise<Card> | null>(null);
  const latest = useRef(onIssued);
  useEffect(() => {
    latest.current = onIssued;
  });

  useEffect(() => {
    started.current ??= issue.mutateAsync(order);
    const timers = LINES.map((_, index) =>
      setTimeout(() => setDone((count) => Math.max(count, index + 1)), STEP_MS * (index + 1))
    );
    let cancelled = false;
    started.current.then((card) => !cancelled && latest.current(card)).catch(() => undefined);
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [issue, order]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-phone flex-col items-center justify-center gap-10 bg-canvas px-6 text-fg">
      <motion.div
        className="w-full max-w-72 [perspective:900px]"
        initial={reduced ? false : { rotateY: 180, scale: 0.85 }}
        animate={issue.isError ? { rotateY: 0 } : { rotateY: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 60, damping: 14 }}
      >
        <div className="relative overflow-hidden rounded-card">
          <KashCardArt
            kind={order.kind === "virtual" ? "Virtual" : "Physical"}
            holder={order.nameOnCard.toUpperCase()}
            className="shadow-modal"
          />
          {!reduced && !issue.isError && (
            <motion.span
              aria-hidden
              className="absolute inset-y-0 w-1/3 bg-linear-to-r from-transparent via-hero-fg/25 to-transparent"
              initial={{ x: "-120%" }}
              animate={{ x: "320%" }}
              transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut", repeatDelay: 0.3 }}
            />
          )}
        </div>
      </motion.div>

      <div className="flex w-full max-w-xs flex-col gap-4" aria-live="polite">
        <h1 className="text-center type-heading-2">
          {issue.isError ? "We couldn't create your card" : "Creating your card"}
        </h1>
        {issue.isError ? (
          <div className="flex flex-col gap-3">
            <p role="alert" className="text-center type-body-sm text-error-text">
              {issue.error.message}
            </p>
            <Button
              size="xl"
              className="w-full"
              iconStart={<RefreshCwIcon aria-hidden />}
              onClick={() => {
                started.current = issue.mutateAsync(order);
                started.current.then(onIssued).catch(() => undefined);
              }}
            >
              Try again
            </Button>
            <Button variant="ghost" size="lg" className="w-full" onClick={onBack}>
              Go back
            </Button>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {LINES.map((line, index) => {
              const isDone = index < done;
              return (
                <li key={line} className="flex items-center gap-3">
                  <span
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-pill transition-colors duration-standard",
                      isDone ? "bg-hero text-hero-fg" : "bg-surface-hover"
                    )}
                  >
                    {isDone && <CheckIcon aria-hidden className="size-3.5" />}
                  </span>
                  <span className={cn("type-body", isDone ? "text-fg" : "text-fg-muted")}>
                    {line}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
