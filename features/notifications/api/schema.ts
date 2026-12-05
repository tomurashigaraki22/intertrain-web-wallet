import { z } from "zod";
import { BRANDS, type BrandId } from "@/lib/brands";

const brandIds = Object.keys(BRANDS) as [BrandId, ...BrandId[]];

export const notificationSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(["money_in", "payment", "security", "promo"]),
  title: z.string().min(1),
  body: z.string(),
  at: z.iso.datetime(),
  // where tapping it goes
  href: z.string().startsWith("/"),
  isRead: z.boolean(),
  // who it is about, so the row shows their face or logo instead of a generic icon
  party: z
    .discriminatedUnion("type", [
      z.object({ type: z.literal("person"), username: z.string().min(1) }),
      z.object({ type: z.literal("brand"), id: z.enum(brandIds) }),
    ])
    .optional(),
});

export type Notification = z.infer<typeof notificationSchema>;
