import { z } from "zod";
import { BRANDS, type BrandId } from "@/lib/brands";

const brandIds = Object.keys(BRANDS) as [BrandId, ...BrandId[]];

const counterpartySchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("person"), username: z.string().min(1) }),
  z.object({ type: z.literal("brand"), id: z.enum(brandIds) }),
  z.object({ type: z.literal("self") }),
]);

const activityKinds = [
  "add_money",
  "cash_out",
  "send",
  "receive",
  "move",
  "airtime",
  "data",
  "electricity",
  "cable",
  "internet",
  "transfer",
  "send_abroad",
  "card",
  "p2p",
] as const;

const activitySchema = z.object({
  id: z.string().min(1),
  kind: z.enum(activityKinds),
  title: z.string().min(1),
  detail: z.string(),
  counterparty: counterpartySchema,
  kobo: z.bigint().positive(),
  // the Kash that moved, shown first as a quantity; kobo stays for totals and statements
  kash: z.bigint().positive().optional(),
  direction: z.enum(["in", "out", "internal"]),
  status: z.enum(["success", "pending", "failed", "canceled"]),
  at: z.iso.datetime(),
  // rows kept for the receipt, such as the phone number or the electricity token
  receipt: z.array(z.tuple([z.string(), z.string()])).optional(),
});

export const activityListSchema = z.array(activitySchema);

export type Activity = z.infer<typeof activitySchema>;
