"use client";

import { CheckIcon } from "@worldstreet/icons";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

// the moment a request goes through: a tick, the headline, and what happens next
export function SuccessPanel({
  title,
  detail,
  steps,
  children,
}: {
  title: string;
  detail: ReactNode;
  steps: string[];
  children?: ReactNode;
}) {
  const reduced = useReducedMotion() ?? false;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-3 pt-2 text-center">
        <motion.span
          initial={reduced ? false : { scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", visualDuration: 0.45, bounce: 0.45 }}
          className="grid size-16 place-items-center rounded-pill bg-success-solid text-success-on-solid"
        >
          <CheckIcon aria-hidden className="size-icon-md" />
        </motion.span>
        <h2 className="type-heading-2 text-balance">{title}</h2>
        <p className="max-w-xs type-body text-fg-muted text-pretty">{detail}</p>
        {children}
      </div>
      <section aria-labelledby="next-steps" className="flex flex-col gap-2">
        <h3 id="next-steps" className="px-1 type-label text-fg-secondary">
          What happens next
        </h3>
        <ol className="flex flex-col gap-4 rounded-dialog bg-surface-default px-4 py-4">
          {steps.map((step, index) => (
            <li key={step} className="flex items-start gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-pill bg-surface-elevated type-label-sm text-fg">
                {index + 1}
              </span>
              <span className="type-body-sm text-fg-secondary">{step}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
