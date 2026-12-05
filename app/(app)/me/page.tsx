"use client";

import { ProfileSummary } from "@/features/account";
import { SettingsList } from "@/features/settings";
import { useVault } from "@/features/vault";

export default function MePage() {
  const isBackedUp = useVault().data?.isBackedUp ?? false;
  return (
    <div className="flex flex-col gap-8 px-gutter pt-2 pb-stack-lg md:px-0">
      <ProfileSummary />
      <SettingsList isBackedUp={isBackedUp} />
    </div>
  );
}
