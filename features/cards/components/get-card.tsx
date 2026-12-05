"use client";

import {
  ArrowRightIcon,
  CheckIcon,
  ContactlessIcon,
  GlobeIcon,
  ShieldCheckIcon,
  SnowflakeIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { KashCardArt } from "@/components/ui/kash-card-art";
import { formatKashDollars } from "@/lib/money";
import { cn } from "@/lib/utils";
import { ISSUE_FEE } from "../constants";
import type { CardKind } from "../api/schema";

const KINDS: { kind: CardKind; name: string; detail: string; perks: string[] }[] = [
  {
    kind: "virtual",
    name: "Virtual card",
    detail: "Ready in seconds",
    perks: ["Netflix, Spotify, Amazon and any online store", "Add it to Apple Pay or Google Pay"],
  },
  {
    kind: "physical",
    name: "Physical card",
    detail: "Delivered in 5 to 7 days",
    perks: ["Tap to pay in shops", "Cash at ATMs, worldwide"],
  },
];

const PROMISES: { icon: WorldStreetIcon; text: string }[] = [
  { icon: GlobeIcon, text: "Pay in dollars anywhere the Freedom network is accepted" },
  { icon: SnowflakeIcon, text: "Freeze it in a tap if it goes missing" },
  { icon: ShieldCheckIcon, text: "Card details only show after your passkey or PIN" },
];

export function GetCard() {
  const [kind, setKind] = useState<CardKind>("virtual");
  const reduced = useReducedMotion() ?? false;

  return (
    <div className="flex flex-col gap-7 px-gutter pt-2 pb-stack-lg md:px-0">
      <div className="flex flex-col items-center gap-5 pt-2">
        <motion.div
          key={kind}
          initial={reduced ? false : { rotateY: -14, y: 8, opacity: 0.6 }}
          animate={{ rotateY: 0, y: 0, opacity: 1 }}
          transition={{ type: "spring", visualDuration: 0.5, bounce: 0.3 }}
          className="w-full max-w-80 [perspective:900px]"
        >
          <KashCardArt
            kind={kind === "virtual" ? "Virtual" : "Physical"}
            className="shadow-modal"
          />
        </motion.div>
        <div className="flex flex-col items-center gap-1.5 text-center">
          <h2 className="type-heading-2">Your Kash, on a card</h2>
          <p className="max-w-xs type-body-sm text-fg-muted">
            Spend your dollars online and in shops. Top it up from Kash ESP whenever you like.
          </p>
        </div>
      </div>

      <div role="radiogroup" aria-label="Card type" className="grid grid-cols-2 gap-3">
        {KINDS.map((option) => {
          const isChosen = option.kind === kind;
          const fee = ISSUE_FEE[option.kind];
          return (
            <button
              key={option.kind}
              type="button"
              role="radio"
              aria-checked={isChosen}
              onClick={() => setKind(option.kind)}
              className={cn(
                "press relative flex cursor-pointer flex-col items-start gap-3 rounded-card p-4 text-left transition-[scale,background-color,box-shadow]",
                isChosen
                  ? "bg-brand-bg-subtle ring-1 ring-brand-border ring-inset"
                  : "bg-surface-default hover:bg-surface-hover"
              )}
            >
              <span className="flex w-full items-center justify-between">
                <span
                  className={cn(
                    "grid size-9 place-items-center rounded-control",
                    isChosen ? "bg-brand-solid text-brand-on-solid" : "bg-surface-hover text-fg"
                  )}
                >
                  {option.kind === "virtual" ? (
                    <GlobeIcon aria-hidden className="size-icon-sm" />
                  ) : (
                    <ContactlessIcon aria-hidden className="size-icon-sm" />
                  )}
                </span>
                {fee === 0n ? (
                  <Badge tone="success" variant="subtle" size="xs">
                    Free
                  </Badge>
                ) : (
                  <Badge size="xs" variant="subtle">
                    {formatKashDollars(fee)}
                  </Badge>
                )}
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="type-body font-medium">{option.name}</span>
                <span className="type-caption text-fg-muted">{option.detail}</span>
              </span>
              <ul className="flex flex-col gap-1.5">
                {option.perks.map((perk) => (
                  <li key={perk} className="flex gap-1.5 type-caption text-fg-secondary">
                    <CheckIcon
                      aria-hidden
                      className="mt-0.5 size-glyph-xs shrink-0 text-success-text"
                    />
                    {perk}
                  </li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>

      <ul className="flex flex-col gap-4 rounded-dialog bg-surface-default p-4">
        {PROMISES.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-pill bg-surface-elevated text-fg">
              <Icon aria-hidden className="size-glyph-sm" />
            </span>
            <span className="type-body-sm text-fg-secondary">{text}</span>
          </li>
        ))}
      </ul>

      <Button size="xl" className="w-full" asChild>
        <Link href={`/cards/new/?kind=${kind}`}>
          {kind === "virtual" ? "Get a virtual card" : "Order a physical card"}
          <ArrowRightIcon aria-hidden />
        </Link>
      </Button>
    </div>
  );
}
