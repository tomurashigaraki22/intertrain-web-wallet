import { z } from "zod";

export const accountSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string(),
  username: z.string().min(1),
  avatarUrl: z.string().url().nullable(),
  avatarSeed: z.string().min(1),
  tier: z.number().int().min(0).max(3),
  unreadNotifications: z.number().int().min(0),
});

export type Account = z.infer<typeof accountSchema>;

export const profileUpdateSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "Enter your first name.")
    .max(30, "Keep it under 30 letters."),
  lastName: z.string().trim().max(30, "Keep it under 30 letters."),
  avatarSeed: z.string().min(1),
});

export type ProfileUpdate = z.infer<typeof profileUpdateSchema>;
