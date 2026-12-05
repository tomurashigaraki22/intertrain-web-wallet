import { notConnected } from "@/api/not-connected";
import type { Activity } from "./schema";

export function getActivity(): Promise<Activity[]> {
  return notConnected("Your activity");
}

export function getActivityItem(_id: string): Promise<Activity | null> {
  return notConnected("This transaction");
}
