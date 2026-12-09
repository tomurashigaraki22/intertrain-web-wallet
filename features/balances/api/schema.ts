import { z } from "zod";
import { CURRENCIES } from "@/lib/currency";

const codes = CURRENCIES.map((currency) => currency.code) as [
  (typeof CURRENCIES)[number]["code"],
  ...(typeof CURRENCIES)[number]["code"][],
];

export const balancesSchema = z.object({
  kash: z.bigint().nonnegative(),
  spendable: z.bigint().nonnegative(),
  // Kash still in the old on-chain Spend pocket, moved into Spend with one tap
  oldSpend: z.bigint().nonnegative().optional(),
  // false while Spend lives on the server and paying out to Kash is off
  spendToKash: z.boolean().optional(),
  // dollars and naira always; other currencies only when there is a rate for them
  rates: z
    .partialRecord(z.enum(codes), z.bigint().positive())
    .and(z.object({ NGN: z.bigint().positive(), USD: z.bigint().positive() })),
  // kobo per Kash that Spend credits a move in at; under the NGN rate, and the gap is the move fee
  moveInRate: z.bigint().positive().optional(),
  updatedAt: z.iso.datetime(),
});

export type Balances = z.infer<typeof balancesSchema>;

const pockets = ["kash", "spendable"] as const;
export type Pocket = (typeof pockets)[number];

export const moveSchema = z.object({
  from: z.enum([...pockets, "oldSpend"]),
  amount: z.bigint().positive(),
});

export type MoveInput = z.infer<typeof moveSchema>;
