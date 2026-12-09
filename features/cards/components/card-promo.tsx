"use client";

import { ChevronRightIcon } from "@worldstreet/icons";
import Link from "next/link";
import { KashCardArt } from "@/components/ui/kash-card-art";
import { DismissButton } from "@/components/ui/promo-row";
import { useStoredFlag } from "@/hooks/use-stored-flag";

export function CardPromo() {
  const { isOn: isDismissed, setOn: setDismissed } = useStoredFlag("kash.promo.card.dismissed");
  if (isDismissed) return null;

  return (
    <section
      aria-labelledby="card-promo"
      className="relative flex h-36 overflow-hidden rounded-card bg-surface-default"
    >
      <div className="relative z-1 flex w-1/2 flex-col justify-center gap-1.5 py-5 pl-5">
        <h2 id="card-promo" className="type-heading-4">
          Kash Card
        </h2>
        <p className="type-body-sm text-fg-muted">Spend your Kash online and in stores.</p>
        <Link
          href="/cards/"
          className="mt-1 inline-flex items-center gap-0.5 type-label text-fg hover:underline"
        >
          Get yours
          <ChevronRightIcon aria-hidden className="size-glyph-sm" />
        </Link>
      </div>
      <KashCardArt className="absolute top-9 -right-16 w-48 rotate-[-12deg]" kind="Physical" />
      <DismissButton onDismiss={() => setDismissed(true)} />
    </section>
  );
}
