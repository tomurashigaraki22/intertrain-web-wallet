"use client";

import {
  AlertTriangleIcon,
  CheckIcon,
  FaceIdIcon,
  KeyIcon,
  LockIcon,
  ShieldCheckIcon,
  TimerIcon,
  Trash2Icon,
} from "@worldstreet/icons";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Badge } from "@/components/ui/badge";
import { ListGroup, ListRow, RowIcon } from "@/components/ui/list-group";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { useApprove } from "@/hooks/use-approve";
import { cn } from "@/lib/utils";
import { useEnablePasskey, useLock, useSetPasskey, useVault } from "../hooks/use-vault";
import { RemoveWalletSheet } from "./remove-wallet-sheet";

export function SecurityScreen({ onBack }: { onBack: () => void }) {
  const router = useRouter();
  const { data: vault } = useVault();
  const approve = useApprove();
  const enable = useEnablePasskey();
  const setPasskey = useSetPasskey();
  const lock = useLock();
  const [isRemoving, setIsRemoving] = useState(false);
  const hasPasskey = vault?.hasPasskey ?? false;
  const isBackedUp = vault?.isBackedUp ?? false;
  const isSwitching = enable.isPending || setPasskey.isPending;

  const checks = [
    { label: "PIN set", isOn: true },
    { label: hasPasskey ? "Passkey on" : "Passkey off", isOn: hasPasskey },
    { label: "Wallet backed up", isOn: isBackedUp },
  ];
  const onCount = checks.filter((check) => check.isOn).length;

  const togglePasskey = async (next: boolean) => {
    if (next) {
      enable.mutate(undefined, {
        onSuccess: () =>
          setPasskey.mutate(true, { onSuccess: () => toast.success("Passkey turned on") }),
        onError: (error) => toast.error(error.message),
      });
      return;
    }
    // turning protection off needs the person's say-so, like a payment
    const approval = await approve({ title: "Turn off passkey", amount: "Use PIN only" });
    if (!approval) return;
    setPasskey.mutate(false, { onSuccess: () => toast.success("Passkey turned off") });
  };

  return (
    <FlowScreen onBack={onBack} title="Security" description="Keep your wallet yours.">
      <section
        aria-label="How protected your wallet is"
        className="flex flex-col gap-4 rounded-dialog bg-surface-default p-5"
      >
        <div className="flex items-center gap-4">
          <span
            className={cn(
              "grid size-14 shrink-0 place-items-center rounded-pill",
              onCount === checks.length
                ? "bg-success-solid text-success-on-solid"
                : "bg-warning-bg-subtle text-warning-text"
            )}
          >
            <ShieldCheckIcon aria-hidden className="size-icon-md" />
          </span>
          <div className="flex flex-col gap-0.5">
            <p className="type-heading-4">
              {onCount === checks.length ? "Well protected" : "A step left"}
            </p>
            <p className="type-body-sm text-fg-muted">
              {onCount} of {checks.length} protections on
            </p>
          </div>
        </div>
        <ul className="flex flex-col gap-2">
          {checks.map((check) => (
            <li key={check.label} className="flex items-center gap-2 type-body-sm">
              <span
                className={cn(
                  "grid size-5 place-items-center rounded-pill",
                  check.isOn
                    ? "bg-success-bg-subtle text-success-text"
                    : "bg-warning-bg-subtle text-warning-text"
                )}
              >
                {check.isOn ? (
                  <CheckIcon aria-hidden className="size-3" />
                ) : (
                  <AlertTriangleIcon aria-hidden className="size-3" />
                )}
              </span>
              <span className={check.isOn ? "text-fg" : "text-fg-secondary"}>{check.label}</span>
            </li>
          ))}
        </ul>
      </section>

      <ListGroup title="Unlock and approve">
        <li>
          <div className="flex items-center gap-3 rounded-panel px-3 py-3">
            <RowIcon>
              <FaceIdIcon aria-hidden className="size-icon-sm" />
            </RowIcon>
            <label
              htmlFor="passkey-switch"
              className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5"
            >
              <span className="type-body font-medium">Passkey</span>
              <span className="type-caption text-fg-muted">
                Face ID or fingerprint to unlock and approve
              </span>
            </label>
            <Switch
              id="passkey-switch"
              checked={hasPasskey}
              disabled={isSwitching || !vault}
              onCheckedChange={(next) => void togglePasskey(next)}
            />
          </div>
        </li>
        <ListRow
          title="Change PIN"
          detail="Your 4-digit PIN for payments"
          leading={
            <RowIcon>
              <KeyIcon aria-hidden className="size-icon-sm" />
            </RowIcon>
          }
          href="/security/pin/"
        />
        <StaticRow
          icon={<TimerIcon aria-hidden className="size-icon-sm" />}
          title="Auto-lock"
          detail="After 5 minutes without use, or 5 minutes in the background"
          trailing={
            <Badge size="sm" variant="subtle">
              5 min
            </Badge>
          }
        />
      </ListGroup>

      <ListGroup title="This phone">
        <ListRow
          title="Lock now"
          detail="Ask for your passkey or PIN next time"
          leading={
            <RowIcon>
              <LockIcon aria-hidden className="size-icon-sm" />
            </RowIcon>
          }
          onSelect={() =>
            lock.mutate(undefined, {
              onSuccess: () => router.replace("/unlock/?next=%2Fsecurity%2F"),
            })
          }
        />
        <li>
          <button
            type="button"
            onClick={() => setIsRemoving(true)}
            className="press flex w-full cursor-pointer items-center gap-3 rounded-panel px-3 py-3 text-left transition-[scale,background-color] hover:bg-error-bg-subtle"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-control bg-error-bg-subtle text-error-text">
              <Trash2Icon aria-hidden className="size-icon-sm" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="type-body font-medium text-error-text">
                Remove wallet from this phone
              </span>
              <span className="type-caption text-fg-muted">
                You can restore it with your 12 words
              </span>
            </span>
          </button>
        </li>
      </ListGroup>

      <RemoveWalletSheet isOpen={isRemoving} onOpenChange={setIsRemoving} isBackedUp={isBackedUp} />
    </FlowScreen>
  );
}

function StaticRow({
  icon,
  title,
  detail,
  trailing,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  trailing: ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 rounded-panel px-3 py-3">
      <RowIcon>{icon}</RowIcon>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="type-body font-medium">{title}</span>
        <span className="type-caption text-fg-muted">{detail}</span>
      </span>
      {trailing}
    </li>
  );
}
