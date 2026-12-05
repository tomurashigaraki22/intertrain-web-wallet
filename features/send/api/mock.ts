import { mockCall } from "@/api/mock-call";
import { recents } from "./fixtures";
import type { Recent } from "./schema";

export function getRecents(): Promise<Recent[]> {
  return mockCall(recents, []);
}
