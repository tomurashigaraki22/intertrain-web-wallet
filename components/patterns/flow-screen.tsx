"use client";

import { ArrowLeftIcon } from "@worldstreet/icons";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { ease } from "@/lib/motion-tokens";

type FlowScreenProps = {
  title: string;
  description?: ReactNode;
  step?: number;
  steps?: number;
  onBack?: () => void;
  children?: ReactNode;
  footer?: ReactNode;
};

// one step of a full-screen flow: back and progress on top, the action pinned to the bottom
export function FlowScreen({
  title,
  description,
  step,
  steps,
  onBack,
  children,
  footer,
}: FlowScreenProps) {
  const reduced = useReducedMotion() ?? false;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-phone flex-col bg-canvas text-fg">
      <header className="box-content flex h-14 items-center gap-3 px-3 pt-[max(env(safe-area-inset-top),0.5rem)]">
        {onBack ? (
          <button
            type="button"
            aria-label="Back"
            onClick={onBack}
            className="press grid size-11 cursor-pointer place-items-center rounded-pill transition-[background-color,scale] hover:bg-surface-hover"
          >
            <ArrowLeftIcon aria-hidden className="size-icon-md" />
          </button>
        ) : (
          <span className="size-11" />
        )}
        {step !== undefined && steps !== undefined && (
          <div
            role="progressbar"
            aria-label="Progress"
            aria-valuemin={1}
            aria-valuemax={steps}
            aria-valuenow={step}
            className="mr-14 h-1 flex-1 overflow-hidden rounded-pill bg-surface-hover"
          >
            <motion.span
              className="block h-full rounded-pill bg-fg"
              initial={false}
              animate={{ width: `${(step / steps) * 100}%` }}
              transition={{ duration: 0.4, ease: ease.standard }}
            />
          </div>
        )}
      </header>

      <motion.div
        key={title}
        className="flex flex-1 flex-col gap-8 px-6 pt-4 pb-6"
        initial={reduced ? { opacity: 0 } : { opacity: 0, x: 28 }}
        animate={{ opacity: 1, x: 0 }}
        transition={
          reduced ? { duration: 0.15 } : { type: "spring", visualDuration: 0.4, bounce: 0.12 }
        }
      >
        <div className="flex flex-col gap-2">
          <h1 className="type-heading-1 text-balance">{title}</h1>
          {description && <p className="type-body text-fg-muted text-pretty">{description}</p>}
        </div>
        {children}
      </motion.div>

      {footer && (
        <motion.footer
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: ease.standard, delay: 0.08 }}
          className="sticky bottom-0 flex flex-col gap-2 bg-canvas px-6 pt-3 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
        >
          {footer}
        </motion.footer>
      )}
    </main>
  );
}
