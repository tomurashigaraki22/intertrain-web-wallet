"use client";

import { ChevronRightIcon, CloseIcon } from "@worldstreet/icons";
import Link from "next/link";
import { KashCardArt } from "@/components/ui/kash-card-art";
import { useStoredFlag } from "@/hooks/use-stored-flag";

export function CardPromo() {
  const { isOn: isDismissed, setOn: setDismissed } = useStoredFlag("kash.promo.card.dismissed");
  if (isDismissed) return null;

  return (
    <div className="px-gutter md:px-0">
      <section
        aria-labelledby="card-promo"
        className="relative flex h-36 overflow-hidden rounded-card bg-surface-default"
      >
        <div className="relative z-1 flex w-1/2 flex-col justify-center gap-1.5 py-5 pl-5">
          <h2 id="card-promo" className="type-heading-4">
            Kash Card
          </h2>
          <p className="type-body-sm text-fg-muted">Spend your dollars online and in stores.</p>
          <Link
            href="/cards/"
            className="mt-1 inline-flex items-center gap-0.5 type-label text-fg hover:underline"
          >
            Get yours
            <ChevronRightIcon aria-hidden className="size-glyph-sm" />
          </Link>
        </div>
        <KashCardArt className="absolute top-9 -right-16 w-48 rotate-[-12deg]" kind="Physical" />
        <button
          type="button"
          aria-label="Dismiss"
          onClick={() => setDismissed(true)}
          className="press absolute top-2 right-2 z-2 grid size-8 cursor-pointer place-items-center rounded-pill bg-surface-elevated/80 text-fg-muted backdrop-blur-sm transition-[scale,color] hover:text-fg"
        >
          <CloseIcon className="size-glyph-sm" />
        </button>
      </section>
    </div>
  );
}
