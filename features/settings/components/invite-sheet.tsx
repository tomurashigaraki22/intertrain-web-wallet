"use client";

import { CopyIcon, GiftIcon, ShareIcon } from "@worldstreet/icons";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { SettingsSheet } from "./settings-sheet";

const STEPS = [
  "Share your link with a friend",
  "They sign up and add money",
  "You both see each other in Send, ready to pay in seconds",
];

export function InviteSheet({
  username,
  isOpen,
  onOpenChange,
}: {
  username: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}) {
  const link = `https://kash.app/@${username}`;
  const copy = () =>
    navigator.clipboard
      .writeText(link)
      .then(() => toast.success("Invite link copied", { icon: CopyIcon }))
      .catch(() => toast.error("Couldn't copy. Press and hold the link instead."));
  const share = () => {
    if (!navigator.share) return void copy();
    navigator
      .share({
        title: "Join me on Kash",
        text: "Pay me and get paid in seconds on Kash.",
        url: link,
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        void copy();
      });
  };

  return (
    <SettingsSheet
      title="Invite friends"
      description="Money moves faster when your people are on Kash too."
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      <div className="hero-surface flex flex-col items-center gap-3 rounded-dialog px-5 py-6 text-center text-hero-fg">
        <span className="grid size-12 place-items-center rounded-pill bg-brand-solid text-brand-on-solid">
          <GiftIcon aria-hidden className="size-icon-md" />
        </span>
        <p className="type-heading-3">Bring your circle</p>
        <button
          type="button"
          onClick={copy}
          className="press flex cursor-pointer items-center gap-2 rounded-pill bg-hero-tile px-4 py-2 font-mono type-body-sm transition-[scale]"
        >
          kash.app/@{username}
          <CopyIcon aria-hidden className="size-glyph-sm text-hero-muted" />
        </button>
      </div>
      <ol className="flex flex-col gap-4">
        {STEPS.map((step, index) => (
          <li key={step} className="flex items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-pill bg-surface-default type-label-sm tabular-nums">
              {index + 1}
            </span>
            <span className="type-body-sm text-fg-secondary">{step}</span>
          </li>
        ))}
      </ol>
      <Button size="xl" className="w-full" iconStart={<ShareIcon aria-hidden />} onClick={share}>
        Share invite
      </Button>
    </SettingsSheet>
  );
}
