import { notConnected } from "@/api/not-connected";
import type { Account, ProfileUpdate } from "./schema";

export function getAccount(): Promise<Account> {
  return notConnected("Your profile");
}

export function updateProfile(_input: ProfileUpdate): Promise<Account> {
  return notConnected("Editing your profile");
}
