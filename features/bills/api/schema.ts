import { z } from "zod";

export const networks = ["mtn", "airtel", "glo", "9mobile"] as const;
export type Network = (typeof networks)[number];

export const recentNumberSchema = z.object({
  phone: z.string().regex(/^0\d{10}$/),
  name: z.string(),
  network: z.enum(networks),
});
export type RecentNumber = z.infer<typeof recentNumberSchema>;

// the biller and plan the live service pays; the catalog gives both
export const billCodeSchema = z.object({
  billerCode: z.string().min(1),
  itemCode: z.string().min(1),
});
export type BillCode = z.infer<typeof billCodeSchema>;

export const dataPlanSchema = z.object({
  id: z.string(),
  network: z.enum(networks),
  size: z.string(),
  // Other is longer than a month, or a plan the provider gives no length for
  validity: z.enum(["Daily", "Weekly", "Monthly", "Other"]),
  days: z.number().int().positive().nullable(),
  kobo: z.bigint().positive(),
  isPopular: z.boolean(),
  bill: billCodeSchema,
});
export type DataPlan = z.infer<typeof dataPlanSchema>;
