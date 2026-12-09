import { z } from "zod";

export const ACCOUNT_NUMBER = /^\d{10}$/;

// the id is the bank code the payout provider uses; a few have a logo in lib/brands
export const bankSchema = z.object({ id: z.string().min(1), name: z.string().min(1) });
export type Bank = z.infer<typeof bankSchema>;

export const recipientSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  accountNumber: z.string().regex(ACCOUNT_NUMBER),
  bankId: z.string().min(1),
});
export type Recipient = z.infer<typeof recipientSchema>;

export const accountLookupSchema = z.object({
  accountNumber: z.string().regex(ACCOUNT_NUMBER),
  bankId: z.string().min(1),
});
export type AccountLookup = z.infer<typeof accountLookupSchema>;

export type ResolvedAccount = { name: string };
