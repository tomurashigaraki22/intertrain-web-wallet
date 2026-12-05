"use client";

import { FaceIdIcon, LockIcon, ShieldCheckIcon } from "@worldstreet/icons";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { PinPad } from "@/components/ui/pin-pad";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ApproveContextProvider, type Approval, type ApprovalRequest } from "@/hooks/use-approve";
import { useApproveWithPasskey, useApproveWithPin, useVault } from "../hooks/use-vault";

type Pending = { request: ApprovalRequest; resolve: (approval: Approval | null) => void };

// one sheet for every payment: passkey when it's on, the PIN otherwise; closing it cancels
export function ApproveProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const settled = useRef(false);

  const approve = useCallback(
    (request: ApprovalRequest) =>
      new Promise<Approval | null>((resolve) => {
        settled.current = false;
        setPending({ request, resolve });
      }),
    []
  );

  const finish = (approval: Approval | null) => {
    if (!pending || settled.current) return;
    settled.current = true;
    pending.resolve(approval);
    setPending(null);
  };

  return (
    <ApproveContextProvider value={approve}>
      {children}
      <Sheet open={pending !== null} onOpenChange={(open) => !open && finish(null)}>
        <SheetContent
          side="bottom"
          onOpenAutoFocus={(event) => event.preventDefault()}
          className="max-h-[94dvh] overflow-y-auto overscroll-contain rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.25rem)]"
        >
          {pending && <ApproveBody request={pending.request} onApproved={finish} />}
        </SheetContent>
      </Sheet>
    </ApproveContextProvider>
  );
}

function ApproveBody({
  request,
  onApproved,
}: {
  request: ApprovalRequest;
  onApproved: (approval: Approval) => void;
}) {
  const { data: vault } = useVault();
  const pin = useApproveWithPin();
  const passkey = useApproveWithPasskey();
  const [value, setValue] = useState("");
  const [usePin, setUsePin] = useState(!vault?.hasPasskey);

  const startPasskey = () => {
    if (!passkey.isPending) passkey.mutate(undefined, { onSuccess: onApproved });
  };

  const onChange = (next: string) => {
    pin.reset();
    setValue(next);
    if (next.length === 4) {
      pin.mutate(next, { onSuccess: onApproved, onError: () => setValue("") });
    }
  };

  return (
    <div className="flex flex-col items-center gap-6">
      <SheetHeader className="items-center gap-3 p-0 text-center">
        <span className="grid size-12 place-items-center rounded-pill bg-brand-bg-subtle text-brand-text">
          <ShieldCheckIcon aria-hidden className="size-icon-md" />
        </span>
        <div className="flex flex-col items-center gap-1">
          <SheetTitle className="type-body-sm font-normal text-fg-muted">
            {request.title}
          </SheetTitle>
          <p className="font-sans text-32 font-semibold tracking-tight tabular-nums">
            {request.amount}
          </p>
        </div>
        <SheetDescription className="type-body-sm text-fg-secondary">
          {usePin ? "Enter your PIN to approve" : "Use your passkey to approve"}
        </SheetDescription>
      </SheetHeader>

      {usePin ? (
        <>
          <PinPad
            value={value}
            onChange={onChange}
            label="PIN"
            isBusy={pin.isPending || passkey.isPending}
            error={pin.isError ? pin.error.message : passkey.isError ? passkey.error.message : null}
            extraKey={
              vault?.hasPasskey ? (
                <button
                  type="button"
                  aria-label="Approve with passkey"
                  onClick={startPasskey}
                  className="press grid size-16 cursor-pointer place-items-center rounded-pill text-brand-text transition-[background-color,scale] hover:bg-surface-hover"
                >
                  <FaceIdIcon aria-hidden className="size-icon-lg" />
                </button>
              ) : null
            }
          />
        </>
      ) : (
        <div className="flex w-full flex-col gap-2 pt-2">
          {passkey.isError && (
            <p role="alert" className="pb-1 text-center type-body-sm text-error-text">
              {passkey.error.message}
            </p>
          )}
          <Button
            size="xl"
            className="w-full"
            isLoading={passkey.isPending}
            iconStart={<FaceIdIcon aria-hidden />}
            onClick={startPasskey}
          >
            {passkey.isPending ? "Waiting for your phone…" : "Approve with passkey"}
          </Button>
          <Button
            variant="ghost"
            size="lg"
            className="w-full"
            iconStart={<LockIcon aria-hidden />}
            onClick={() => {
              passkey.reset();
              setUsePin(true);
            }}
          >
            Use PIN instead
          </Button>
        </div>
      )}
    </div>
  );
}
