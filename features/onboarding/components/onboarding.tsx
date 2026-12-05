"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "@worldstreet/icons";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ease } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";
import { BillsArt, CardArt, DollarsArt } from "./step-art";

type Step = { lead: string; accent: string; body: string; visual: ReactNode };

const STEPS: Step[] = [
  {
    lead: "Dollars that",
    accent: "stay dollars",
    body: "Kash is always worth $1. Add naira, hold dollars and spend whenever you like.",
    visual: <DollarsArt />,
  },
  {
    lead: "Pay bills",
    accent: "in seconds",
    body: "Airtime, data, electricity and TV, paid from your Spendable balance.",
    visual: <BillsArt />,
  },
  {
    lead: "One card,",
    accent: "everywhere",
    body: "Your Kash Card works online and in stores, on the Freedom network.",
    visual: <CardArt />,
  },
];

const LAST = STEPS.length - 1;
const SWIPE = 60;

export function Onboarding({ onFinish }: { onFinish: () => void }) {
  const reduced = useReducedMotion() ?? false;
  const [[step, direction], setStep] = useState<[number, number]>([0, 1]);
  const current = STEPS[step] ?? STEPS[0];
  const go = (next: number) => {
    if (next < 0 || next > LAST || next === step) return;
    setStep([next, next > step ? 1 : -1]);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") setStep(([s]) => (s < LAST ? [s + 1, 1] : [s, 1]));
      if (event.key === "ArrowLeft") setStep(([s]) => (s > 0 ? [s - 1, -1] : [s, -1]));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -SWIPE) go(step + 1);
    else if (info.offset.x > SWIPE) go(step - 1);
  };

  const slide = reduced ? 0 : 48;

  return (
    <main className="dark onboarding-surface fixed inset-0 flex flex-col text-hero-fg">
      <div className="mx-auto flex size-full max-w-reading flex-col px-6 pt-[max(env(safe-area-inset-top),1.25rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)]">
        <header className="flex h-12 items-center gap-4">
          <span className="type-label tabular-nums text-hero-muted">
            0{step + 1} / 0{STEPS.length}
          </span>
          <ol aria-label={`Step ${step + 1} of ${STEPS.length}`} className="flex flex-1 gap-1.5">
            {STEPS.map((_, index) => (
              <li key={index} className="h-1 flex-1 overflow-hidden rounded-pill bg-hero-tile">
                <motion.span
                  className="block h-full rounded-pill bg-hero-fg"
                  initial={false}
                  animate={{ width: index <= step ? "100%" : "0%" }}
                  transition={{ duration: reduced ? 0 : 0.45, ease: ease.standard }}
                />
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => go(LAST)}
            className={cn(
              "press h-10 cursor-pointer rounded-pill px-3 type-label text-hero-muted transition-[color,scale,opacity] hover:text-hero-fg",
              step === LAST && "pointer-events-none opacity-0"
            )}
            tabIndex={step === LAST ? -1 : 0}
          >
            Skip
          </button>
        </header>

        <motion.div
          className="flex flex-1 cursor-grab touch-pan-y flex-col active:cursor-grabbing"
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.18}
          onDragEnd={onDragEnd}
        >
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={step}
              custom={direction}
              className="flex flex-1 flex-col"
              initial={{ opacity: 0, x: direction * slide }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -direction * slide }}
              transition={{ duration: 0.35, ease: ease.standard }}
            >
              <div className="-mx-6 flex flex-1 items-center justify-center py-6">
                {current.visual}
              </div>
              <h1 className="type-display text-balance">
                {current.lead}
                <br />
                <span className="text-brand-solid">{current.accent}</span>
              </h1>
              <p className="mt-3 max-w-sm type-body text-hero-muted">{current.body}</p>
            </motion.div>
          </AnimatePresence>
        </motion.div>

        <footer className="mt-8 flex flex-col gap-3">
          {step < LAST ? (
            <div className="flex items-center gap-3">
              {step > 0 && (
                <button
                  type="button"
                  aria-label="Previous step"
                  onClick={() => go(step - 1)}
                  className="press grid size-14 shrink-0 cursor-pointer place-items-center rounded-pill bg-hero-tile text-hero-fg transition-[scale]"
                >
                  <ArrowLeftIcon aria-hidden className="size-icon-sm" />
                </button>
              )}
              <button
                type="button"
                onClick={() => go(step + 1)}
                className="press flex h-14 flex-1 cursor-pointer items-center justify-center gap-2 rounded-pill bg-hero-fg type-label text-hero transition-[scale]"
              >
                Next
                <ArrowRightIcon aria-hidden className="size-icon-sm" />
              </button>
            </div>
          ) : (
            <>
              <Button size="lg" className="h-14 w-full" onClick={onFinish}>
                Get started
                <ArrowRightIcon aria-hidden />
              </Button>
              <button
                type="button"
                onClick={onFinish}
                className="press h-12 cursor-pointer type-label text-hero-muted transition-[color,scale] hover:text-hero-fg"
              >
                I already have an account
              </button>
            </>
          )}
        </footer>
      </div>
    </main>
  );
}
