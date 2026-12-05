"use client";

import { ArrowLeftIcon, ArrowRightIcon, KeyIcon } from "@worldstreet/icons";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ease } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";
import { CardArt, EspeesArt, GlobalArt } from "./step-art";
import { OceanWaves } from "@/components/patterns/ocean-waves";

type Step = { lead: string; accent: string; body: string; visual: ReactNode };

const STEPS: Step[] = [
  {
    lead: "Kash, with",
    accent: "Espees built in",
    body: "Hold your money as Kash in one simple wallet. Top up with naira or Espees (ESP), and pay wherever ESP is accepted.",
    visual: <EspeesArt />,
  },
  {
    lead: "The currency of",
    accent: "the new economy",
    body: "Kash moves across borders in seconds. Pay, get paid and spend Kash anywhere in the world.",
    visual: <GlobalArt />,
  },
  {
    lead: "One card,",
    accent: "everywhere",
    body: "Your Kash Card works online and in stores, wherever cards are accepted.",
    visual: <CardArt />,
  },
];

const LAST = STEPS.length - 1;
const SWIPE = 60;

type OnboardingProps = {
  onGetStarted: () => void;
  onHaveAccount?: () => void;
  getStartedLabel?: string;
  // 1-based, so a returning visitor lands where they left, such as back from Create on the last step
  startAt?: number;
};

export function Onboarding({
  onGetStarted,
  onHaveAccount,
  getStartedLabel = "Get started",
  startAt = 1,
}: OnboardingProps) {
  const reduced = useReducedMotion() ?? false;
  const [[step, direction], setStep] = useState<[number, number]>(() => [
    Math.min(Math.max(Math.round(startAt) - 1, 0), LAST),
    1,
  ]);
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
    <main className="dark onboarding-surface fixed inset-x-0 top-0 flex h-dvh flex-col overflow-hidden text-hero-fg">
      <OceanWaves />
      <div className="relative mx-auto flex size-full max-w-phone flex-col px-6 pt-[max(env(safe-area-inset-top),1.25rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)]">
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
          <Button
            variant="ghost"
            size="sm"
            onClick={() => go(LAST)}
            className={cn("text-fg-secondary", step === LAST && "pointer-events-none opacity-0")}
            tabIndex={step === LAST ? -1 : 0}
          >
            Skip
          </Button>
        </header>

        <motion.div
          className="flex min-h-0 flex-1 cursor-grab touch-pan-y flex-col active:cursor-grabbing"
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.18}
          onDragEnd={onDragEnd}
        >
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={step}
              custom={direction}
              className="flex min-h-0 flex-1 flex-col"
              initial={{ opacity: 0, x: direction * slide }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -direction * slide }}
              transition={{ duration: 0.35, ease: ease.standard }}
            >
              <div className="relative -mx-6 my-4 min-h-24 flex-1">{current.visual}</div>
              <h1 className="type-display text-balance">
                {current.lead}
                <br />
                <span className="text-brand-solid">{current.accent}</span>
              </h1>
              <p className="mt-3 max-w-sm type-body text-hero-muted">{current.body}</p>
            </motion.div>
          </AnimatePresence>
        </motion.div>

        <footer className="mt-6 flex shrink-0 flex-col gap-3">
          {step < LAST ? (
            <div className="flex items-center gap-3">
              {step > 0 && (
                <Button
                  variant="secondary"
                  size="icon-xl"
                  aria-label="Previous step"
                  onClick={() => go(step - 1)}
                >
                  <ArrowLeftIcon aria-hidden />
                </Button>
              )}
              <Button
                size="xl"
                className="flex-1"
                iconEnd={<ArrowRightIcon aria-hidden />}
                onClick={() => go(step + 1)}
              >
                Next
              </Button>
            </div>
          ) : (
            <>
              <Button
                size="xl"
                className="w-full"
                iconEnd={<ArrowRightIcon aria-hidden />}
                onClick={onGetStarted}
              >
                {getStartedLabel}
              </Button>
              {onHaveAccount && (
                <Button
                  variant="ghost"
                  size="xl"
                  className="w-full"
                  iconStart={<KeyIcon aria-hidden />}
                  onClick={onHaveAccount}
                >
                  I already have an account
                </Button>
              )}
            </>
          )}
        </footer>
      </div>
    </main>
  );
}
