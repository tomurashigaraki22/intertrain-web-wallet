"use client";

import { CopyIcon, QrCodeIcon, ScanQrCodeIcon } from "@worldstreet/icons";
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
import { toast } from "@/components/ui/toast";
import { notReadyMessage } from "@/lib/not-ready";

type View = "choose" | "my-code";

function qrSvg(text: string) {
  const code = qrcode(0, "M");
  code.addData(text);
  code.make();
  return code.createSvgTag({ cellSize: 6, margin: 0, scalable: true });
}

export function ScanSheet({
  isOpen,
  onOpenChange,
  username,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  username: string;
}) {
  const [view, setView] = useState<View>("choose");
  const handle = `@${username}`;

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
            <SheetHeader className="p-0 text-left">
              <SheetTitle className="type-heading-3">Your code</SheetTitle>
              <SheetDescription className="type-body-sm text-fg-muted">
                Anyone with Kash can scan this to send you money.
              </SheetDescription>
            </SheetHeader>
            <div className="mt-6 flex flex-col items-center gap-4">
              <div
                role="img"
                aria-label={`QR code for ${handle}`}
                className="size-56 rounded-card bg-white p-4 shadow-raised [&_svg]:size-full"
                dangerouslySetInnerHTML={{ __html: qrSvg(`kash:${handle}`) }}
              />
              <p className="type-heading-4">{handle}</p>
              <div className="flex w-full gap-3">
                <Button variant="secondary" className="flex-1" onClick={() => setView("choose")}>
                  Back
                </Button>
                <Button
                  variant="secondary"
                  className="flex-1"
                  onClick={() =>
                    navigator.clipboard
                      .writeText(handle)
                      .then(() => toast.success("Username copied"))
                      .catch(() => toast.error("Couldn't copy. Long-press the name instead."))
                  }
                >
                  <CopyIcon aria-hidden />
                  Copy username
                </Button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
