"use client";

import Link from "next/link";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Doc = "terms" | "privacy";
type Section = { title: string; body: string[] };

const UPDATED = "Last updated 5 December 2026";

const TERMS: Section[] = [
  {
    title: "Your wallet",
    body: [
      "Kash Wallet lets you hold Kash, top up with naira or Espees, send to other people, pay bills and use the Kash Card.",
      "Your wallet's keys are created and kept on your phone, protected by your PIN or passkey. Kash never sees them, so keep your 12-word recovery phrase somewhere safe. Without it, nobody can bring your wallet back.",
    ],
  },
  {
    title: "Using Kash",
    body: [
      "You need to be 18 or older and use your own details. One person, one wallet.",
      "Do not use Kash for anything illegal, or to receive money you know came from fraud. We may pause an account to protect you or other people while we check something.",
    ],
  },
  {
    title: "Payments",
    body: [
      "Before any money leaves, Kash shows the amount, the fee and the rate, and asks for your PIN or passkey. Once you approve, a payment usually can't be reversed, so check the details first.",
      "Bank transfers and cash outs go to Phoenix Microfinance Bank accounts. Bills, airtime and data are delivered by each provider; if a provider doesn't confirm, you aren't charged.",
    ],
  },
  {
    title: "P2P trades",
    body: [
      "On the P2P market, Kash holds the seller's Kash in escrow until both sides confirm. Only pay the account shown in the order, and never mark an order as paid before you have paid.",
      "If something goes wrong, open an appeal from the order and our team will review the chat and the payment proof.",
    ],
  },
  {
    title: "Fees and limits",
    body: [
      "Fees are always shown before you approve. Your daily and monthly limits are in Me, under Limits.",
    ],
  },
  {
    title: "Changes and contact",
    body: [
      "When these terms change in a way that matters, we tell you in the app before the change takes effect.",
      "Questions? Talk to us from Help. We reply to every message.",
    ],
  },
];

const PRIVACY: Section[] = [
  {
    title: "What stays on your phone",
    body: [
      "Your recovery phrase, keys and PIN never leave your phone. We cannot see them, and we will never ask for them. Anyone who does is not Kash.",
    ],
  },
  {
    title: "What we keep",
    body: [
      "Your name, username, profile picture and the payments you make, so we can show your Activity, receipts and statements.",
      "Device details and approximate location at sign-in, so we can spot sign-ins that aren't you.",
    ],
  },
  {
    title: "Who we share it with",
    body: [
      "Only the partners a payment needs: the bank or provider that receives it, and, for P2P, the person you trade with (your name and the order, never your balance).",
      "We never sell your data, and we don't share it for advertising.",
    ],
  },
  {
    title: "Your choices",
    body: [
      "Change your name and picture in Me, choose what we notify you about in Notifications, and download your statements from Activity.",
      "You can remove the wallet from this phone at any time. Ask us from Help to see or delete the details we hold about you.",
    ],
  },
];

// plain-language terms and privacy, so people know what they agree to without a lawyer
export function LegalScreen({ onBack, initial = "terms" }: { onBack: () => void; initial?: Doc }) {
  const [doc, setDoc] = useState<Doc>(initial);
  const sections = doc === "terms" ? TERMS : PRIVACY;

  return (
    <FlowScreen
      onBack={onBack}
      title="Terms and privacy"
      description="The short version of how Kash works and what happens to your data."
      footer={
        <Button variant="secondary" size="xl" className="w-full" asChild>
          <Link href="/help/">Ask us a question</Link>
        </Button>
      }
    >
      <div
        role="tablist"
        aria-label="Document"
        className="grid grid-cols-2 gap-1 rounded-pill bg-surface-default p-1"
      >
        {(["terms", "privacy"] as const).map((option) => (
          <button
            key={option}
            role="tab"
            type="button"
            aria-selected={option === doc}
            aria-controls="legal-panel"
            onClick={() => setDoc(option)}
            className={cn(
              "h-10 cursor-pointer rounded-pill type-label-sm transition-[background-color,color]",
              option === doc
                ? "bg-surface-elevated text-fg shadow-raised"
                : "text-fg-muted hover:text-fg"
            )}
          >
            {option === "terms" ? "Terms of use" : "Privacy"}
          </button>
        ))}
      </div>

      <article id="legal-panel" role="tabpanel" className="flex flex-col gap-3">
        <p className="px-1 type-caption text-fg-muted">{UPDATED}</p>
        <ol className="flex flex-col gap-3">
          {sections.map((section, index) => (
            <li key={section.title} className="rounded-dialog bg-surface-default px-5 py-4">
              <h2 className="flex items-baseline gap-2 type-body font-semibold">
                <span className="type-caption text-fg-muted tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {section.title}
              </h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="mt-2 type-body-sm text-fg-secondary">
                  {paragraph}
                </p>
              ))}
            </li>
          ))}
        </ol>
      </article>
    </FlowScreen>
  );
}
