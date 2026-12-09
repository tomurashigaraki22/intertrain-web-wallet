"use client";

import { ArrowRightIcon, CopyIcon, ShareIcon } from "@worldstreet/icons";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { KashMark } from "@/components/ui/kash-mark";
import { Skeleton } from "@/components/ui/skeleton";
import { copyText, shareText } from "./copy";
import { QrCode } from "@/components/ui/qr-code";

const noSubscribe = () => () => {};

// the page's own address, so the code always opens this site's give page; unknown while prerendering
function useGiveUrl() {
  return useSyncExternalStore(
    noSubscribe,
    () => `${window.location.origin}/give/`,
    () => null
  );
}

export function GiveQrScreen() {
  const url = useGiveUrl();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-phone flex-col items-center bg-canvas px-6 pt-[max(env(safe-area-inset-top),2.5rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)] text-fg md:max-w-xl">
      <div className="flex items-center gap-2 text-fg">
        <KashMark className="size-7" />
        <span className="font-display text-20 font-semibold tracking-tight">Kash</span>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-6 py-8 text-center">
        <div className="flex flex-col items-center gap-2">
          <h1 className="type-heading-1 text-balance">Scan to give an offering</h1>
          <p className="max-w-xs type-body text-fg-muted">
            Point your phone camera at the code. Give from any Nigerian bank app.
          </p>
        </div>
        {url ? (
          <QrCode value={url} label="Code that opens the offering page" size="lg" />
        ) : (
          <Skeleton className="size-76 rounded-dialog md:size-112" />
        )}
        {url && (
          <p className="font-mono type-caption text-fg-muted">{url.replace(/^https?:\/\//, "")}</p>
        )}
      </div>

      {url && (
        <div className="flex w-full flex-col gap-2">
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="lg"
              className="flex-1"
              iconStart={<CopyIcon aria-hidden />}
              onClick={() => copyText("Link", url)}
            >
              Copy link
            </Button>
            <Button
              variant="secondary"
              size="icon-lg"
              aria-label="Share the offering link"
              onClick={() => shareText("Give an offering", `Give an offering on Kash: ${url}`)}
            >
              <ShareIcon aria-hidden />
            </Button>
          </div>
          <Button size="xl" className="w-full" iconEnd={<ArrowRightIcon aria-hidden />} asChild>
            <Link href="/give/">Give from this phone</Link>
          </Button>
        </div>
      )}
    </main>
  );
}
