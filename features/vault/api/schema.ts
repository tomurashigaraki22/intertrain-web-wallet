import { z } from "zod";

export const USERNAME_RULE = /^[a-z0-9](?:[a-z0-9._]{1,18}[a-z0-9])$/;

export const vaultStateSchema = z.object({
  status: z.enum(["none", "locked", "unlocked"]),
  firstName: z.string().nullable(),
  username: z.string().nullable(),
  avatarSeed: z.string().nullable(),
  hasPasskey: z.boolean(),
  isBackedUp: z.boolean(),
});

export type VaultState = z.infer<typeof vaultStateSchema>;

export const usernameCheckSchema = z.object({
  isAvailable: z.boolean(),
  suggestions: z.array(z.string()),
});

export type UsernameCheck = z.infer<typeof usernameCheckSchema>;

export type NewWallet = { firstName: string; username: string; pin: string; hasPasskey: boolean };
export type RestoredWallet = { phrase: string; pin: string; hasPasskey: boolean };

// proof the person said yes to one payment; the live vault will sign with it, never store it
export type Approval = { method: "pin" | "passkey"; approvedAt: number };
