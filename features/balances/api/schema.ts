import { z } from "zod";
import { CURRENCIES } from "@/lib/currency";

const codes = CURRENCIES.map((currency) => currency.code) as [
  (typeof CURRENCIES)[number]["code"],
  ...(typeof CURRENCIES)[number]["code"][],
];

export const balancesSchema = z.object({
  kash: z.bigint().nonnegative(),
  spendable: z.bigint().nonnegative(),
  rates: z.record(z.enum(codes), z.bigint().positive()),
  updatedAt: z.iso.datetime(),
});

export type Balances = z.infer<typeof balancesSchema>;

const pockets = ["kash", "spendable"] as const;
export type Pocket = (typeof pockets)[number];

export const moveSchema = z.object({
  from: z.enum(pockets),
  amount: z.bigint().positive(),
});

export type MoveInput = z.infer<typeof moveSchema>;
