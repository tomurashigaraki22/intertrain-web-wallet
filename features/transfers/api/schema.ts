import { z } from "zod";
import { BRANDS, type BrandId } from "@/lib/brands";

const brandIds = Object.keys(BRANDS) as [BrandId, ...BrandId[]];

export const ACCOUNT_NUMBER = /^\d{10}$/;

export const bankSchema = z.object({ id: z.enum(brandIds), name: z.string().min(1) });
export type Bank = z.infer<typeof bankSchema>;

export const recipientSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  accountNumber: z.string().regex(ACCOUNT_NUMBER),
  bankId: z.enum(brandIds),
});
export type Recipient = z.infer<typeof recipientSchema>;

export const accountLookupSchema = z.object({
  accountNumber: z.string().regex(ACCOUNT_NUMBER),
  bankId: z.enum(brandIds),
});
export type AccountLookup = z.infer<typeof accountLookupSchema>;

export type ResolvedAccount = { name: string };
