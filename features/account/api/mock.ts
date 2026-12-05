import { mockCall } from "@/api/mock-call";
import { account, newAccount } from "./fixtures";
import type { Account } from "./schema";

export function getAccount(): Promise<Account> {
  return mockCall(account, newAccount);
}
