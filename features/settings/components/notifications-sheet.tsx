"use client";

import { Switch } from "@/components/ui/switch";
import { useStoredFlag } from "@/hooks/use-stored-flag";
import { SettingsSheet } from "./settings-sheet";

// stored as "off" flags, so everything is on until the person turns it off
function Preference({ id, title, detail }: { id: string; title: string; detail: string }) {
  const { isOn: isOff, setOn: setOff } = useStoredFlag(`kash.notify.${id}.off`);
  return (
    <label className="flex cursor-pointer items-center gap-4 py-3">
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="type-body font-medium">{title}</span>
        <span className="type-caption text-fg-muted">{detail}</span>
      </span>
      <Switch checked={!isOff} onCheckedChange={(checked) => setOff(!checked)} />
    </label>
  );
}

export function NotificationsSheet({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}) {
  return (
    <SettingsSheet
      title="Notifications"
      description="Choose what Kash tells you about."
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      <div className="flex flex-col divide-y divide-line-subtle">
        <Preference
          id="money-in"
          title="Money in"
          detail="When someone pays you or a deposit lands"
        />
        <Preference
          id="payments"
          title="Payments"
          detail="Receipts for bills, transfers and cards"
        />
        <Preference id="card" title="Card spending" detail="Every time your Kash Card is used" />
        <Preference id="news" title="Tips and offers" detail="New features and the odd promotion" />
        <div className="flex items-center gap-4 py-3">
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="type-body font-medium">Security</span>
            <span className="type-caption text-fg-muted">
              New sign-ins and PIN changes. Always on, to keep you safe.
            </span>
          </span>
          <Switch checked disabled aria-label="Security alerts are always on" />
        </div>
      </div>
    </SettingsSheet>
  );
}
