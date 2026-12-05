"use client";

import { motion, useReducedMotion } from "motion/react";
import { PartyMark, type Party } from "@/components/ui/party-mark";

const ONGOING: Record<string, string> = {
  Pay: "Paying",
  Send: "Sending",
  Fund: "Funding",
  "Cash out": "Cashing out",
};

// the recipient's mark inside a turning ring while the payment goes through
export function Processing({ party, title, verb }: { party: Party; title: string; verb: string }) {
  const reduced = useReducedMotion() ?? false;
  return (
    <main
      aria-busy
      className="mx-auto flex min-h-dvh w-full max-w-phone flex-col items-center justify-center gap-8 bg-canvas px-6 text-center text-fg"
    >
      <div className="relative grid size-36 place-items-center">
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-pill"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg, var(--ws-brand-solid) 300deg, transparent 360deg)",
            mask: "radial-gradient(farthest-side, transparent calc(100% - 4px), black calc(100% - 3px))",
            WebkitMask:
              "radial-gradient(farthest-side, transparent calc(100% - 4px), black calc(100% - 3px))",
          }}
          animate={reduced ? undefined : { rotate: 360 }}
          transition={{ duration: 1.1, repeat: Infinity, ease: "linear" }}
        />
        <span aria-hidden className="absolute inset-2 rounded-pill bg-surface-default" />
        <PartyMark party={party} className="relative size-20" />
      </div>
      <div className="flex flex-col gap-2" role="status">
        <h1 className="type-heading-2">
          {ONGOING[verb] ?? "Sending"} {title}
        </h1>
        <p className="type-body-sm text-fg-muted">This takes a few seconds. Keep Kash open.</p>
      </div>
    </main>
  );
}
