import { z } from "zod";

export const notificationSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(["money_in", "payment", "security", "promo"]),
  title: z.string().min(1),
  body: z.string(),
  at: z.iso.datetime(),
  // where tapping it goes
  href: z.string().startsWith("/"),
  isRead: z.boolean(),
});

export type Notification = z.infer<typeof notificationSchema>;
