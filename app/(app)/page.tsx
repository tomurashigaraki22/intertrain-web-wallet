"use client";

import { PromoRow } from "@/components/ui/promo-row";
import { Stagger, StaggerItem } from "@/components/ui/stagger";
import { ActivitySection } from "@/features/activity";
import { BalanceStack, useSpendShownIn } from "@/features/balances";
import { BillsGrid } from "@/features/bills";
import { CardPromo } from "@/features/cards";
import { BackupReminder } from "@/features/vault";

export default function HomePage() {
  const shownIn = useSpendShownIn();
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
        <PromoRow label="Offers">
          <CardPromo />
        </PromoRow>
      </StaggerItem>
      <StaggerItem>
        <ActivitySection isPreview shownIn={shownIn} />
      </StaggerItem>
    </Stagger>
  );
}
