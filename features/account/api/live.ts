import { z } from "zod";
import { apiCall } from "@/api/http";
import { accountSchema, profileUpdateSchema, type Account, type ProfileUpdate } from "./schema";

const meSchema = z.object({
  username: z.string().nullable(),
  profile: z
    .object({ firstName: z.string(), lastName: z.string(), avatarSeed: z.string() })
    .nullable(),
  unreadNotifications: z.number().int().min(0),
});

function toAccount(raw: unknown): Account {
  const me = meSchema.parse(raw);
  if (!me.username || !me.profile) {
    throw new Error("Your profile isn't set up yet. Lock Kash and unlock it again.");
  }
  // verification is not live yet, so no tier is claimed
  return accountSchema.parse({
    firstName: me.profile.firstName,
    lastName: me.profile.lastName,
    username: me.username,
    avatarUrl: null,
    avatarSeed: me.profile.avatarSeed || me.username,
    tier: 0,
    unreadNotifications: me.unreadNotifications,
  });
}

export async function getAccount(): Promise<Account> {
  return toAccount(await apiCall("/kash/me"));
}

export async function updateProfile(input: ProfileUpdate): Promise<Account> {
  const body = profileUpdateSchema.parse(input);
  return toAccount(await apiCall("/kash/me", { method: "PUT", body }));
}
