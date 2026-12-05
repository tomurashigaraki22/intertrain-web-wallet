import { z } from "zod";

const recentSchema = z.object({
  username: z.string().min(1),
  firstName: z.string().min(1),
});

export const recentsSchema = z.array(recentSchema);

export type Recent = z.infer<typeof recentSchema>;

export const personSchema = z.object({
  username: z.string().min(1),
  firstName: z.string().min(1),
  lastName: z.string(),
});

export type Person = z.infer<typeof personSchema>;

// what a crypto wallet send needs, priced per 1 Kash ($1)
export type WalletQuote = {
  // units of the token they get for 1 Kash
  perKash: number;
  // what the network charges, in dollars, taken from what they receive
  networkCost: number;
  // minutes until it usually lands
  minutes: number;
};
