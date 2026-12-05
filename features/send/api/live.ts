import { notConnected } from "@/api/not-connected";
import type { Recent } from "./schema";

export function getRecents(): Promise<Recent[]> {
  return notConnected("Your recent people");
}
