import { mockCall } from "@/api/mock-call";
import { dataPlans, recentNumbers } from "./fixtures";
import type { DataPlan, Network, RecentNumber } from "./schema";

export function getRecentNumbers(): Promise<RecentNumber[]> {
  return mockCall(recentNumbers, []);
}

export function getDataPlans(network: Network): Promise<DataPlan[]> {
  return mockCall(dataPlans.filter((plan) => plan.network === network));
}
