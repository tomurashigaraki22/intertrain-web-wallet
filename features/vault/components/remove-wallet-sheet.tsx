"use client";

import { CheckIcon, KeyIcon, Trash2Icon, TriangleAlertIcon } from "@worldstreet/icons";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { HoldButton } from "@/components/ui/hold-button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useApprove } from "@/hooks/use-approve";
import { cn } from "@/lib/utils";
import { useForgetWallet } from "../hooks/use-vault";

// removing is safe only when the 12 words are saved; otherwise it would lose the money
export function RemoveWalletSheet({
  isOpen,
  onOpenChange,
  isBackedUp,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  isBackedUp: boolean;
}) {
  const router = useRouter();
  const approve = useApprove();
  const forget = useForgetWallet();
  const [hasWords, setHasWords] = useState(false);

  const remove = async () => {
    const approval = await approve({
      title: "Remove wallet from this phone",
      amount: "Kash Wallet",
    });
    if (!approval) return;
    forget.mutate(undefined, { onSuccess: () => router.replace("/welcome/") });
  };

  return (
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        onOpenChange(open);
        if (!open) setHasWords(false);
      }}
    >
      <SheetContent
        side="bottom"
        className="max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        <SheetHeader className="items-center gap-3 p-0 text-center">
          <span
            className={cn(
              "grid size-14 place-items-center rounded-pill",
              isBackedUp
                ? "bg-error-bg-subtle text-error-text"
                : "bg-warning-bg-subtle text-warning-text"
            )}
          >
            {isBackedUp ? (
              <Trash2Icon aria-hidden className="size-icon-md" />
            ) : (
              <TriangleAlertIcon aria-hidden className="size-icon-md" />
            )}
          </span>
          <SheetTitle className="type-heading-3">
            {isBackedUp ? "Remove this wallet?" : "Back up before you remove it"}
          </SheetTitle>
          <SheetDescription className="max-w-xs type-body-sm text-fg-muted">
            {isBackedUp
              ? "Kash will forget this wallet on this phone. Your money stays safe and comes back when you restore with your 12 words."
              : "You haven't saved your 12 words yet. Without them, removing the wallet would lose your money for good."}
          </SheetDescription>
        </SheetHeader>

        {isBackedUp ? (
          <div className="mt-6 flex flex-col gap-4">
            <button
              type="button"
              role="checkbox"
              aria-checked={hasWords}
              onClick={() => setHasWords((value) => !value)}
              className={cn(
                "press flex cursor-pointer items-start gap-3 rounded-card p-4 text-left transition-[background-color,scale]",
                hasWords
                  ? "bg-brand-bg-subtle ring-1 ring-brand-border ring-inset"
                  : "bg-surface-default"
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "mt-0.5 grid size-5 shrink-0 place-items-center rounded-sm ring-2 ring-inset",
                  hasWords ? "bg-brand-solid text-brand-on-solid ring-brand-solid" : "ring-line"
                )}
              >
                {hasWords && <CheckIcon className="size-3.5" />}
              </span>
              <span className="type-body-sm">
                I have my 12 words written down and I know where they are.
              </span>
            </button>
            {forget.isError && (
              <p role="alert" className="text-center type-body-sm text-error-text">
                {forget.error.message}
              </p>
            )}
            {hasWords && !forget.isPending ? (
              <HoldButton icon={<Trash2Icon aria-hidden />} onConfirm={() => void remove()}>
                Hold to remove wallet
              </HoldButton>
            ) : (
              <Button
                variant="destructive"
                size="xl"
                className="w-full"
                disabled={!hasWords}
                isLoading={forget.isPending}
                iconStart={<Trash2Icon aria-hidden />}
              >
                {forget.isPending ? "Removing…" : "Remove wallet"}
              </Button>
            )}
            <Button
              variant="ghost"
              size="lg"
              className="w-full"
              onClick={() => onOpenChange(false)}
            >
              Keep it
            </Button>
          </div>
        ) : (
          <div className="mt-6 flex flex-col gap-2">
            <Button
              size="xl"
              className="w-full"
              iconStart={<KeyIcon aria-hidden />}
              onClick={() => router.push("/backup/")}
            >
              Back up now
            </Button>
            <Button
              variant="ghost"
              size="lg"
              className="w-full"
              onClick={() => onOpenChange(false)}
            >
              Not now
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
