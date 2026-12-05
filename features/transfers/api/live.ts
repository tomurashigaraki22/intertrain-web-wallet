import { notConnected } from "@/api/not-connected";
import type { AccountLookup, Bank, Recipient, ResolvedAccount } from "./schema";

export const getBanks = (): Promise<Bank[]> => notConnected("Banks");
export const getRecipients = (): Promise<Recipient[]> => notConnected("Saved recipients");
export const resolveAccount = (_input: AccountLookup): Promise<ResolvedAccount> =>
  notConnected("Account lookup");
export const saveRecipient = (_input: Omit<Recipient, "id">): Promise<Recipient[]> =>
  notConnected("Saving recipients");
