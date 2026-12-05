"use client";

import { useState } from "react";
import { Stagger, StaggerItem } from "@/components/ui/stagger";
import { ProfileSummary } from "@/features/account";
import { SettingsList } from "@/features/settings";
import { useVault } from "@/features/vault";

export default function MePage() {
  const { data: vault } = useVault();
  const [isEditing, setIsEditing] = useState(false);
  return (
    <Stagger className="flex flex-col gap-7 px-gutter pt-2 pb-stack-lg md:px-0">
      <StaggerItem>
        <ProfileSummary isEditing={isEditing} onEditingChange={setIsEditing} />
      </StaggerItem>
      <StaggerItem>
        <SettingsList
          username={vault?.username ?? ""}
          isBackedUp={vault?.isBackedUp ?? false}
          hasPasskey={vault?.hasPasskey ?? false}
          onEditProfile={() => setIsEditing(true)}
        />
      </StaggerItem>
    </Stagger>
  );
}
