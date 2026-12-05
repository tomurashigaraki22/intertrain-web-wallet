import { notConnected } from "@/api/not-connected";
import type { Account } from "./schema";

export function getAccount(): Promise<Account> {
  return notConnected("Your profile");
}
