"use client";

import { CheckIcon, RefreshCwIcon } from "@worldstreet/icons";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { KashMark } from "@/components/ui/kash-mark";
import { ease } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

const STEP_MS = 650;

// runs the real work once, and walks the person through what is happening while it does
export function SettingUp({
  lines,
  run,
  onDone,
}: {
  lines: string[];
  run: () => Promise<unknown>;
  onDone: () => void;
}) {
  const reduced = useReducedMotion() ?? false;
  const [done, setDone] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const work = useRef<{ attempt: number; promise: Promise<unknown> } | null>(null);
  const latest = useRef({ run, onDone });
  useEffect(() => {
    latest.current = { run, onDone };
  });

  // the work starts once per attempt, even when React runs this effect twice
  useEffect(() => {
    if (work.current?.attempt !== attempt) {
      work.current = { attempt, promise: latest.current.run() };
    }
    const promise = work.current.promise;
    let cancelled = false;
    const timers = lines.map((_, index) =>
      setTimeout(
        () => !cancelled && setDone((count) => Math.max(count, index + 1)),
        STEP_MS * (index + 1)
      )
    );
    Promise.all([
      promise,
      new Promise((resolve) => setTimeout(resolve, STEP_MS * lines.length + 250)),
    ])
      .then(() => !cancelled && latest.current.onDone())
      .catch((reason: unknown) => {
        if (cancelled) return;
        setError(reason instanceof Error ? reason.message : "Something went wrong.");
        timers.forEach(clearTimeout);
      });
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [attempt, lines]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-phone flex-col items-center justify-center gap-10 bg-canvas px-6 text-fg">
      <motion.div
        animate={reduced || error ? undefined : { scale: [1, 1.06, 1] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
      >
        <KashMark className="size-16 text-fg" />
      </motion.div>
      <div className="flex w-full max-w-xs flex-col gap-4" aria-live="polite">
        <h1 className="text-center type-heading-2">
          {error ? "We couldn't finish" : "Setting up your wallet"}
        </h1>
        <ul className="flex flex-col gap-3">
          {lines.map((line, index) => {
            const isDone = index < done;
            return (
              <motion.li
                key={line}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.12, duration: 0.3, ease: ease.standard }}
                className="flex items-center gap-3"
              >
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
              </motion.li>
            );
          })}
        </ul>
        {error && (
          <div className="flex flex-col gap-3 pt-2">
            <p role="alert" className="type-body-sm text-error-text">
              {error}
            </p>
            <Button
              size="xl"
              className="w-full"
              iconStart={<RefreshCwIcon aria-hidden />}
              onClick={() => {
                setError(null);
                setDone(0);
                setAttempt((count) => count + 1);
              }}
            >
              Try again
            </Button>
          </div>
        )}
      </div>
    </main>
  );
}
