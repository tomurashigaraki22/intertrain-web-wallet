import { notConnected } from "@/api/not-connected";
import type { DataPlan, Network, RecentNumber } from "./schema";

export const getRecentNumbers = (): Promise<RecentNumber[]> => notConnected("Recent numbers");
export const getDataPlans = (_network: Network): Promise<DataPlan[]> => notConnected("Data plans");
