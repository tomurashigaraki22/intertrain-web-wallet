"use client";

import { AlertTriangleIcon, CopyIcon, ShareIcon } from "@worldstreet/icons";
import { useState } from "react";
import { pocketAddress } from "@/api/signer";
import { Button } from "@/components/ui/button";
import { addressRows } from "../lib/address";
import { copyText, shareText } from "./copy";
import { QrCode } from "@/components/ui/qr-code";

function readAddress(): { address: string } | { error: string } {
  try {
    return { address: pocketAddress("kash") };
  } catch {
    return { error: "Unlock Kash to see your wallet address." };
  }
}

// the Kash wallet itself: anyone on Intertrain can send Kash (WSK) here
export function KashAddressCard() {
  const [read] = useState(readAddress);
  if ("error" in read) {
    return (
      <p className="rounded-dialog bg-surface-default px-5 py-10 text-center type-body-sm text-fg-muted">
        {read.error}
      </p>
    );
  }
  const { address } = read;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-5 rounded-dialog bg-surface-default p-5">
        <span className="type-label">Kash (WSK) on Intertrain</span>
        <QrCode value={address} label="Your Kash wallet address" />
        <button
          type="button"
          onClick={() => copyText("Address", address)}
          className="press flex w-full cursor-pointer justify-center rounded-card bg-surface-elevated px-4 py-3 transition-[scale]"
        >
          <span className="flex min-w-0 flex-col items-center font-mono type-body-sm leading-relaxed">
            {addressRows(address).map((row) => (
              <span key={row.join("")} className="flex flex-wrap justify-center gap-x-2">
                {row.map((group, index) => (
                  <span key={index}>{group}</span>
                ))}
              </span>
            ))}
          </span>
          <span className="sr-only">Copy address</span>
        </button>
        <div className="grid w-full grid-cols-2 gap-2">
          <Button iconStart={<CopyIcon aria-hidden />} onClick={() => copyText("Address", address)}>
            Copy
          </Button>
          <Button
            variant="secondary"
            iconStart={<ShareIcon aria-hidden />}
            onClick={() => shareText("My Kash address", `Kash (WSK) on Intertrain: ${address}`)}
          >
            Share
          </Button>
        </div>
      </div>
      <div className="flex gap-3 rounded-dialog bg-warning-bg-subtle p-4">
        <AlertTriangleIcon
          aria-hidden
          className="mt-0.5 size-glyph-sm shrink-0 text-warning-text"
        />
        <p className="type-body-sm text-fg-secondary">
          Only send <strong className="font-semibold text-fg">Kash (WSK)</strong> on{" "}
          <strong className="font-semibold text-fg">Intertrain</strong>. It lands in Kash ESP
          straight away.
        </p>
      </div>
    </div>
  );
}
