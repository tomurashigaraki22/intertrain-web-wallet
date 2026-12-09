import { z } from "zod";

const wsk = z.string().regex(/^\d+(\.\d{1,6})?$/);
const purposeSchema = z.object({ slug: z.string(), label: z.string() });

export const businessesSchema = z.object({
  enabled: z.boolean(),
  businesses: z.array(z.object({ id: z.string(), name: z.string() })),
  tills: z.array(
    z.object({
      terminalId: z.string(),
      label: z.string(),
      merchantName: z.string(),
      purposes: z.array(purposeSchema),
    })
  ),
});

export const businessSchema = z.object({
  id: z.string(),
  name: z.string(),
  active: z.boolean(),
  purposes: z.array(purposeSchema),
  available: wsk,
  withdrawalAddress: z.string().nullable(),
  today: z.object({
    count: z.number(),
    amount: wsk,
    byPurpose: z.array(z.object({ label: z.string(), count: z.number(), amount: wsk })),
  }),
  payments: z.array(
    z.object({
      id: z.string(),
      status: z.string(),
      amount: wsk,
      purpose: z.string(),
      card: z.string().nullable(),
      till: z.string().nullable(),
      at: z.string(),
    })
  ),
  tills: z.array(
    z.object({ id: z.string(), label: z.string(), active: z.boolean(), paired: z.boolean() })
  ),
});

export const pairCodeSchema = z.object({ pairCode: z.string(), expiresAt: z.string() });
export const newTillSchema = pairCodeSchema.extend({ id: z.string() });
export const pairedSchema = z.object({
  terminalId: z.string(),
  label: z.string(),
  merchantName: z.string(),
});
export const chargeSchema = z.object({
  id: z.string(),
  status: z.string(),
  amount: wsk,
  card: z.string().nullable(),
});

export type Businesses = z.infer<typeof businessesSchema>;
export type Business = z.infer<typeof businessSchema>;
export type PairCode = z.infer<typeof pairCodeSchema>;
export type Paired = z.infer<typeof pairedSchema>;
export type Charge = z.infer<typeof chargeSchema>;
export type BusinessChange = { name?: string; purposes?: string[]; active?: boolean };
export type TillChange = { label?: string; active?: boolean; unpair?: boolean };
