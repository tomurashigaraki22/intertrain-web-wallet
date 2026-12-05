import { z } from "zod";

export const accountSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  username: z.string().min(1),
  avatarUrl: z.string().url().nullable(),
  tier: z.number().int().min(0).max(3),
  unreadNotifications: z.number().int().min(0),
});

export type Account = z.infer<typeof accountSchema>;
