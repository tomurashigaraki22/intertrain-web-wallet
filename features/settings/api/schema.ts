import { z } from "zod";

const LIMIT_KINDS = ["bank_transfer", "bill", "wallet", "person"] as const;
const units = z.string().regex(/^\d+$/).transform(BigInt);

// daily amounts in kobo or Kash base units, as the unit says
export const limitsSchema = z.object({
  resetsAt: z.iso.datetime(),
  limits: z.array(
    z.object({
      kind: z.enum(LIMIT_KINDS),
      unit: z.enum(["kobo", "micro"]),
      on: z.boolean(),
      daily: units,
      used: units,
      remaining: units,
    })
  ),
});

export type Limits = z.infer<typeof limitsSchema>;
export type Limit = Limits["limits"][number];
