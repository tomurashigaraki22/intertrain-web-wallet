"use client";

import {
  ArrowLeftIcon,
  CopyIcon,
  InfoIcon,
  QrCodeIcon,
  ScanQrCodeIcon,
  ShareIcon,
} from "@worldstreet/icons";
import qrcode from "qrcode-generator";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { KashMark } from "@/components/ui/kash-mark";
import { toast } from "@/components/ui/toast";
import { UserAvatar } from "@/components/ui/user-avatar";
import { notReadyMessage } from "@/lib/not-ready";

type View = "choose" | "my-code";

function qrSvg(text: string) {
  const code = qrcode(0, "H");
  code.addData(text);
  code.make();
  return code.createSvgTag({ cellSize: 6, margin: 0, scalable: true });
}

export function ScanSheet({
  isOpen,
  onOpenChange,
  username,
  avatarSeed,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  username: string;
  avatarSeed: string;
}) {
  const [view, setView] = useState<View>("choose");
  const handle = `@${username}`;

  const copy = () =>
    navigator.clipboard
      .writeText(handle)
      .then(() => toast.success("Username copied"))
      .catch(() => toast.error("Couldn't copy. Long-press the name instead."));

  // the phone's share sheet where there is one, copying where there isn't
  const share = () => {
    if (!navigator.share) return copy();
    navigator
      .share({ title: "Pay me on Kash", text: `Send me money on Kash: ${handle}` })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        toast.error("Couldn't open sharing. Your username is copied instead.");
        void copy();
      });
  };

  const close = (open: boolean) => {
    onOpenChange(open);
    if (!open) setView("choose");
  };

  return (
    <Sheet open={isOpen} onOpenChange={close}>
      <SheetContent
        side="bottom"
        className="overscroll-contain rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        {view === "choose" ? (
          <>
            <SheetHeader className="p-0 text-left">
              <SheetTitle className="type-heading-3">Scan</SheetTitle>
              <SheetDescription className="type-body-sm text-fg-muted">
                Pay someone by scanning their code, or show yours to get paid.
              </SheetDescription>
            </SheetHeader>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  const { title, description } = notReadyMessage("Scan to send");
                  toast.info(title, { description });
                }}
                className="press flex cursor-pointer flex-col items-start gap-6 rounded-card bg-surface-default p-4 text-left transition-[scale,background-color] hover:bg-surface-hover"
              >
                <span className="grid size-11 place-items-center rounded-pill bg-surface-elevated shadow-raised">
                  <ScanQrCodeIcon aria-hidden className="size-icon-md" />
                </span>
                <span className="flex flex-col">
                  <span className="type-body font-medium">Scan to send</span>
                  <span className="type-caption text-fg-muted">Use your camera</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setView("my-code")}
                className="press flex cursor-pointer flex-col items-start gap-6 rounded-card bg-surface-default p-4 text-left transition-[scale,background-color] hover:bg-surface-hover"
              >
                <span className="grid size-11 place-items-center rounded-pill bg-surface-elevated shadow-raised">
                  <QrCodeIcon aria-hidden className="size-icon-md" />
                </span>
                <span className="flex flex-col">
                  <span className="type-body font-medium">Show my code</span>
                  <span className="type-caption text-fg-muted">To receive money</span>
                </span>
              </button>
            </div>
          </>
        ) : (
          <>
            <SheetHeader className="flex-row items-center gap-2 p-0 text-left">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Back"
                className="-ml-2"
                onClick={() => setView("choose")}
              >
                <ArrowLeftIcon aria-hidden />
              </Button>
              <SheetTitle className="type-heading-3">Receive</SheetTitle>
              <SheetDescription className="sr-only">
                Anyone with Kash can scan this code to send you money.
              </SheetDescription>
            </SheetHeader>
            <div className="mt-4 flex flex-col items-center gap-5 rounded-dialog bg-surface-default px-5 pt-6 pb-5">
              <div className="flex flex-col items-center gap-2">
                <UserAvatar seed={avatarSeed} className="size-14" />
                <p className="type-heading-4">{handle}</p>
                <Button
                  variant="secondary"
                  size="xs"
                  iconEnd={<CopyIcon aria-hidden />}
                  onClick={copy}
                  aria-label={`Copy ${handle}`}
                >
                  {handle}
                </Button>
              </div>
              <div className="relative rounded-card bg-white p-3.5 shadow-raised">
                <div
                  role="img"
                  aria-label={`QR code for ${handle}`}
                  className="size-48 [&_svg]:size-full"
                  dangerouslySetInnerHTML={{ __html: qrSvg(`kash:${handle}`) }}
                />
                <span className="absolute inset-0 m-auto grid size-11 place-items-center rounded-control bg-brand-solid text-brand-on-solid ring-4 ring-white">
                  <KashMark className="size-7" />
                </span>
              </div>
              <Button
                size="lg"
                className="w-40"
                iconStart={<ShareIcon aria-hidden />}
                onClick={share}
              >
                Share
              </Button>
              <p className="flex items-start gap-1.5 text-center type-caption text-fg-muted">
                <InfoIcon aria-hidden className="mt-px size-glyph-sm shrink-0" />
                Scan to send instantly, or find me on Kash as {handle}.
              </p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
