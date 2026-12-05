import { notConnected } from "@/api/not-connected";
import type { Activity } from "./schema";

export function getActivity(): Promise<Activity[]> {
  return notConnected("Your activity");
}
