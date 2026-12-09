"use client";

import {
  ArrowLeftIcon,
  AtSignIcon,
  CopyIcon,
  InfoIcon,
  ShareIcon,
  WalletIcon,
} from "@worldstreet/icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/ui/user-avatar";
import { cn } from "@/lib/utils";
import { KashAddressCard } from "./kash-address-card";
import { copyText, shareText } from "./copy";
import { QrCode } from "@/components/ui/qr-code";

type Tab = "username" | "crypto";

export type Receiver = { username: string; firstName: string; avatarSeed: string };

// two ways to get paid: your @username for Kash users, an address for any other wallet
export function ReceiveScreen({ receiver, onBack }: { receiver: Receiver; onBack: () => void }) {
  const [tab, setTab] = useState<Tab>("username");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-phone flex-col bg-canvas text-fg">
      <header className="flex h-14 items-center gap-2 px-3 pt-[env(safe-area-inset-top)]">
        <Button variant="ghost" size="icon" aria-label="Back" onClick={onBack}>
          <ArrowLeftIcon aria-hidden />
        </Button>
        <h1 className="type-heading-3">Receive</h1>
      </header>

      <div className="flex flex-1 flex-col gap-5 px-6 pt-2 pb-[max(env(safe-area-inset-bottom),1.5rem)]">
        <div
          role="tablist"
          aria-label="How to get paid"
          className="grid grid-cols-2 gap-1 rounded-pill bg-surface-default p-1"
        >
          {(
            [
              ["username", "Kash username", AtSignIcon],
              ["crypto", "Kash address", WalletIcon],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn(
                "flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-pill type-label-sm transition-[background-color,color]",
                tab === id
                  ? "bg-surface-elevated text-fg shadow-raised"
                  : "text-fg-muted hover:text-fg"
              )}
            >
              <Icon aria-hidden className="size-glyph-sm" />
              {label}
            </button>
          ))}
        </div>

        {tab === "username" ? <UsernameCode receiver={receiver} /> : <CryptoAddress />}
      </div>
    </main>
  );
}

// the Finance frame's QR block: face, handle, code, share
function UsernameCode({ receiver }: { receiver: Receiver }) {
  const handle = `@${receiver.username}`;
  return (
    <div className="flex flex-col items-center gap-5 rounded-dialog bg-surface-default px-5 pt-6 pb-5">
      <div className="flex flex-col items-center gap-2">
        <UserAvatar seed={receiver.avatarSeed} className="size-16" />
        <p className="type-heading-4">{receiver.firstName}</p>
        <Button
          variant="secondary"
          size="xs"
          iconEnd={<CopyIcon aria-hidden />}
          aria-label={`Copy ${handle}`}
          onClick={() => copyText("Username", handle)}
        >
          {handle}
        </Button>
      </div>
      <QrCode value={`kash:${handle}`} label={`Kash code for ${handle}`} />
      <Button
        size="lg"
        className="w-44"
        iconStart={<ShareIcon aria-hidden />}
        onClick={() => shareText("Pay me on Kash", `Send me money on Kash: ${handle}`)}
      >
        Share
      </Button>
      <p className="flex items-start gap-1.5 text-center type-caption text-fg-muted">
        <InfoIcon aria-hidden className="mt-px size-glyph-sm shrink-0" />
        Scan to pay instantly, or find me on Kash as {handle}. Free between Kash users.
      </p>
    </div>
  );
}

function CryptoAddress() {
  return <KashAddressCard />;
}
