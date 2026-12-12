import { z } from "zod";

// naira moves straight from the buyer's bank to the seller's; Kash only holds the Espees in escrow
export const methods = ["bank"] as const;
export type PayMethod = (typeof methods)[number];

// the side is the person's: "buy" offers sell Espees to them, "sell" offers buy Espees from them
export type Side = "buy" | "sell";

export const merchantSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  username: z.string().min(1),
  isVerified: z.boolean(),
  // null until the trader has finished a trade, been rated or been timed
  completionRate: z.number().min(0).max(100).nullable(),
  trades: z.number().int().nonnegative(),
  releaseMinutes: z.number().int().positive().nullable(),
  // how fast they send naira when they are the buyer
  payMinutes: z.number().int().positive().nullable(),
  positiveRate: z.number().min(0).max(100).nullable(),
  isOnline: z.boolean(),
  lastSeenAt: z.string().nullable(),
  since: z.string().nullable(),
  reviews: z.array(
    z.object({ author: z.string(), text: z.string(), isPositive: z.boolean(), when: z.string() })
  ),
});
export type Merchant = z.infer<typeof merchantSchema>;

export const offerSchema = z.object({
  id: z.string().min(1),
  side: z.enum(["buy", "sell"]),
  merchant: merchantSchema,
  // kobo per 1 Espee
  rate: z.bigint().positive(),
  // Espees in hundredths
  minEspees: z.bigint().positive(),
  maxEspees: z.bigint().positive(),
  // what the merchant still has to trade on this offer
  availableEspees: z.bigint().positive(),
  methods: z.array(z.enum(methods)).min(1),
  terms: z.string(),
  payWindowMinutes: z.number().int().positive(),
});
export type Offer = z.infer<typeof offerSchema>;

export const orderStatuses = [
  "awaiting-escrow",
  "awaiting-payment",
  "paid",
  "payment-sent",
  "completed",
  "disputed",
  "canceled",
  "refunded",
] as const;
type OrderStatus = (typeof orderStatuses)[number];

type LogEntry = { at: string; from: "system" | "merchant" | "you"; text: string };

export type BankDetails = { bank: string; accountNumber: string; accountName: string };

export type Order = {
  id: string;
  reference: string;
  side: Side;
  offerId: string;
  merchant: Merchant;
  rate: bigint;
  espees: bigint;
  kobo: bigint;
  method: PayMethod;
  status: OrderStatus;
  createdAt: string;
  // the escrow deadline while the seller locks Espees, then the payment deadline
  expiresAt: string;
  // when the person said they paid, or when the buyer did on a sale
  paidAt: string | null;
  // the seller's account: where the person pays on a buy, or receives on a sale; hidden once it is over
  bank: BankDetails | null;
  // the Espees payment page that locks a seller's Espees, only shown to the seller
  payUrl: string | null;
  log: LogEntry[];
  rating: "good" | "bad" | null;
};

export const orderInputSchema = z.object({
  offerId: z.string().min(1),
  espees: z.bigint().positive(),
});
export type OrderInput = z.infer<typeof orderInputSchema>;

// where naira lands when the person sells, and where Espees land when they buy
export type P2pProfile = { bank: BankDetails | null; espeesWallet: string | null };

export type Bank = { code: string; name: string };
export type BankInput = { bankCode: string; bankName: string; accountNumber: string };

export const espeesWalletSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9._@:-]{3,120}$/, "Enter the wallet address from your Espees app.");

// an offer can't sell more than the merchant still holds, whatever its stated limit
export function maxEspeesFor(offer: Pick<Offer, "maxEspees" | "availableEspees">) {
  return offer.availableEspees < offer.maxEspees ? offer.availableEspees : offer.maxEspees;
}

export type Rating = NonNullable<Order["rating"]>;
