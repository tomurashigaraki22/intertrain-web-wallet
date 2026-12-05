import { mockCall } from "@/api/mock-call";
import { activity } from "./fixtures";
import type { Activity } from "./schema";

export function getActivity(): Promise<Activity[]> {
  return mockCall(activity, []);
}
