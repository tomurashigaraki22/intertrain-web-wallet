import { Stagger, StaggerItem } from "@/components/ui/stagger";
import { ActivitySection } from "@/features/activity";
import { BalanceStack } from "@/features/balances";
import { BillsGrid } from "@/features/bills";
import { CardPromo } from "@/features/cards";
import { BackupReminder } from "@/features/vault";

export default function HomePage() {
  return (
    <Stagger className="flex flex-col gap-8 pt-2 pb-stack-lg">
      <StaggerItem>
        <BalanceStack />
      </StaggerItem>
      <BackupReminder />
      <StaggerItem>
        <BillsGrid />
      </StaggerItem>
      <StaggerItem>
        <CardPromo />
      </StaggerItem>
      <StaggerItem>
        <ActivitySection isPreview />
      </StaggerItem>
    </Stagger>
  );
}
