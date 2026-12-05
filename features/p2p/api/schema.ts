import { z } from "zod";

// Phoenix MFB is the only bank Kash pays into and out of, so every trade settles by bank transfer there
export const methods = ["bank"] as const;
export type PayMethod = (typeof methods)[number];

// the side is the person's: "buy" offers sell Kash to them, "sell" offers buy it from them
export type Side = "buy" | "sell";

export const merchantSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  username: z.string().min(1),
  isVerified: z.boolean(),
  completionRate: z.number().min(0).max(100),
  trades: z.number().int().nonnegative(),
  releaseMinutes: z.number().int().positive(),
  // how fast they send naira when they are the buyer
  payMinutes: z.number().int().positive(),
  positiveRate: z.number().min(0).max(100),
  isOnline: z.boolean(),
  lastSeen: z.string().nullable(),
  since: z.string().min(1),
  reviews: z.array(
    z.object({ author: z.string(), text: z.string(), isPositive: z.boolean(), when: z.string() })
  ),
});
export type Merchant = z.infer<typeof merchantSchema>;

export const offerSchema = z.object({
  id: z.string().min(1),
  side: z.enum(["buy", "sell"]),
  merchant: merchantSchema,
  // kobo per 1 Kash
  rate: z.bigint().positive(),
  // Kash base units
  minKash: z.bigint().positive(),
  maxKash: z.bigint().positive(),
  // what the merchant still has to trade on this offer
  availableKash: z.bigint().positive(),
  methods: z.array(z.enum(methods)).min(1),
  terms: z.string(),
});
export type Offer = z.infer<typeof offerSchema>;

type OrderStatus =
  "awaiting-payment" | "paid" | "payment-sent" | "completed" | "disputed" | "canceled";

type LogEntry = { at: string; from: "system" | "merchant" | "you"; text: string };

export type BankDetails = { bank: string; accountNumber: string; accountName: string };

export type Order = {
  id: string;
  reference: string;
  side: Side;
  offerId: string;
  merchant: Merchant;
  rate: bigint;
  kash: bigint;
  kobo: bigint;
  method: PayMethod;
  status: OrderStatus;
  createdAt: string;
  expiresAt: string;
  // when the person said they paid, or when the buyer did on a sale
  paidAt: string | null;
  // where the person pays on a buy, or receives on a sale
  bank: BankDetails;
  log: LogEntry[];
  rating: "good" | "bad" | null;
};

export const orderInputSchema = z.object({
  offerId: z.string().min(1),
  kash: z.bigint().positive(),
  method: z.enum(methods),
});
export type OrderInput = z.infer<typeof orderInputSchema>;

// an offer can't sell more than the merchant still holds, whatever its stated limit
export function maxKashFor(offer: Pick<Offer, "maxKash" | "availableKash">) {
  return offer.availableKash < offer.maxKash ? offer.availableKash : offer.maxKash;
}

export type Rating = NonNullable<Order["rating"]>;
