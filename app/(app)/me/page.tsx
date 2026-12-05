import { ProfileSummary } from "@/features/account";
import { SettingsList } from "@/features/settings";

export default function MePage() {
  return (
    <div className="flex flex-col gap-8 px-gutter pt-2 pb-stack-lg md:px-0">
      <ProfileSummary />
      <SettingsList />
    </div>
  );
}
