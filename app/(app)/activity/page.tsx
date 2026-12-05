"use client";

import { useAccount } from "@/features/account";
import { ActivityScreen } from "@/features/activity";

export default function ActivityPage() {
  const { data: account } = useAccount();
  const holder = {
    name: account ? `${account.firstName} ${account.lastName}`.trim() : "",
    username: account?.username ?? "",
  };
  return <ActivityScreen holder={holder} />;
}
