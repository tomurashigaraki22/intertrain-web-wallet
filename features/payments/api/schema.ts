import { z } from "zod";
import { BRANDS, type BrandId } from "@/lib/brands";

const brandIds = Object.keys(BRANDS) as [BrandId, ...BrandId[]];

const partySchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("person"), username: z.string().min(1) }),
  z.object({ type: z.literal("brand"), id: z.enum(brandIds) }),
  z.object({ type: z.literal("self") }),
]);

const paymentKinds = [
  "airtime",
  "data",
  "electricity",
  "cable",
  "internet",
  "transfer",
  "send",
  "cash_out",
  "send_abroad",
  "card",
] as const;

export const paymentRequestSchema = z.object({
  kind: z.enum(paymentKinds),
  pocket: z.enum(["kash", "spendable"]),
  // who it goes to, as Activity and the receipt show it
  title: z.string().min(1),
  detail: z.string(),
  party: partySchema,
  // naira flows count kobo, Kash flows count Kash base units
  amount: z.object({ unit: z.enum(["kobo", "kash"]), value: z.bigint().positive() }),
  // extra rows for review and the receipt, such as the phone number or meter
  rows: z.array(z.tuple([z.string(), z.string()])),
});

export type PaymentRequest = z.infer<typeof paymentRequestSchema>;

export type Quote = {
  fee: bigint;
  total: bigint;
  // what leaves the pocket in Kash base units
  debitKash: bigint;
  // kobo per 1 Kash, the rate the quote is locked at
  rate: bigint;
  expiresAt: number;
};

export type PaymentResult = {
  id: string;
  reference: string;
  status: "success" | "pending" | "failed";
  at: string;
  message: string | null;
  // rows only known after paying, such as an electricity token
  extra: [string, string][];
};
