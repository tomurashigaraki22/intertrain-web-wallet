import { z } from "zod";

// the username registry's rule: it refuses anything else, so the app does too
export const USERNAME_RULE = /^[a-z][a-z0-9_]{2,19}$/;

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
export type RestoredWallet = {
  phrase: string;
  firstName: string;
  username: string;
  pin: string;
  hasPasskey: boolean;
};

// what a phrase opens, looked up before anything is saved on this phone
export type FoundWallet = { username: string | null; isEmpty: boolean };

// proof the person said yes to one payment; the live vault will sign with it, never store it
export type Approval = { method: "pin" | "passkey"; approvedAt: number };
