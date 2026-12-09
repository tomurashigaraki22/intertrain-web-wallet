"use client";

import { useAccount } from "@/features/account";
import { ActivityScreen } from "@/features/activity";
import { useSpendShownIn } from "@/features/balances";

export default function ActivityPage() {
  const { data: account } = useAccount();
  const shownIn = useSpendShownIn();
  const holder = {
    name: account ? `${account.firstName} ${account.lastName}`.trim() : "",
    username: account?.username ?? "",
  };
  return <ActivityScreen holder={holder} shownIn={shownIn} />;
}
