import { z } from "zod";

export const networks = ["mtn", "airtel", "glo", "9mobile"] as const;
export type Network = (typeof networks)[number];

export const recentNumberSchema = z.object({
  phone: z.string().regex(/^0\d{10}$/),
  name: z.string(),
  network: z.enum(networks),
});
export type RecentNumber = z.infer<typeof recentNumberSchema>;

export const dataPlanSchema = z.object({
  id: z.string(),
  network: z.enum(networks),
  size: z.string(),
  validity: z.enum(["Daily", "Weekly", "Monthly"]),
  days: z.number().int().positive(),
  kobo: z.bigint().positive(),
  isPopular: z.boolean(),
});
export type DataPlan = z.infer<typeof dataPlanSchema>;
