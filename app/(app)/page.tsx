import { ActivitySection } from "@/features/activity";
import { BalanceStack } from "@/features/balances";
import { BillsGrid } from "@/features/bills";
import { CardPromo } from "@/features/cards";
import { BackupReminder } from "@/features/vault";

export default function HomePage() {
  return (
    <div className="flex flex-col gap-8 pt-2 pb-stack-lg">
      <BalanceStack />
      <BackupReminder />
      <BillsGrid />
      <CardPromo />
      <ActivitySection isPreview />
    </div>
  );
}
