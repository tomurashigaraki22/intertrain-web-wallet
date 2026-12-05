"use client";

import { CheckIcon, PlusIcon, TruckIcon } from "@worldstreet/icons";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { KashCardArt } from "@/components/ui/kash-card-art";
import type { Card } from "../api/schema";

export function CardReady({
  card,
  onDone,
  onFund,
}: {
  card: Card;
  onDone: () => void;
  onFund: () => void;
}) {
  const reduced = useReducedMotion() ?? false;
  const isOrdered = card.status === "ordered";

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-phone flex-col bg-canvas px-6 pt-[max(env(safe-area-inset-top),3rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)] text-fg">
      <div className="flex flex-1 flex-col items-center justify-center gap-8 text-center">
        <motion.div
          className="relative w-full max-w-80"
          initial={reduced ? false : { y: 30, rotate: -6, opacity: 0 }}
          animate={{ y: 0, rotate: 0, opacity: 1 }}
          transition={{ type: "spring", visualDuration: 0.6, bounce: 0.35 }}
        >
          <KashCardArt
            kind={card.kind === "virtual" ? "Virtual" : "Physical"}
            last4={card.last4}
            holder={card.nameOnCard}
            className="shadow-modal"
          />
          <motion.span
            initial={reduced ? false : { scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", visualDuration: 0.4, bounce: 0.5, delay: 0.35 }}
            className="absolute -top-3 -right-3 grid size-11 place-items-center rounded-pill bg-success-solid text-success-on-solid ring-4 ring-canvas"
          >
            {isOrdered ? (
              <TruckIcon aria-hidden className="size-icon-sm" />
            ) : (
              <CheckIcon aria-hidden className="size-icon-sm" />
            )}
          </motion.span>
        </motion.div>
        <div className="flex flex-col gap-2">
          <h1 className="type-heading-1" role="status">
            {isOrdered ? "Your card is on its way" : "Your card is ready"}
          </h1>
          <p className="max-w-xs type-body text-fg-muted">
            {isOrdered
              ? "We'll let you know when it ships. Top it up now so it's ready when it lands."
              : "Top it up from Kash ESP, then use it anywhere online. Your details are in the card screen."}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Button size="xl" className="w-full" iconStart={<PlusIcon aria-hidden />} onClick={onFund}>
          Fund my card
        </Button>
        <Button variant="ghost" size="lg" className="w-full" onClick={onDone}>
          Not now
        </Button>
      </div>
    </main>
  );
}
