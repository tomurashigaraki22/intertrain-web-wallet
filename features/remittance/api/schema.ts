import { z } from "zod";

const corridorIds = ["GH", "KE", "ZA", "GB"] as const;
export type CorridorId = (typeof corridorIds)[number];

const methodIds = ["bank", "mobile_money"] as const;
export type MethodId = (typeof methodIds)[number];

export type Corridor = {
  id: CorridorId;
  country: string;
  flag: string;
  currency: "GHS" | "KES" | "ZAR" | "GBP";
  currencyName: string;
  methods: MethodId[];
  // what the person picks for each method: banks, or the mobile money networks
  providers: Partial<Record<MethodId, string[]>>;
  arrives: string;
};

export const recipientSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(3),
  corridor: z.enum(corridorIds),
  method: z.enum(methodIds),
  provider: z.string().nullable(),
  account: z.string().min(6),
  sortCode: z.string().optional(),
});

export type AbroadRecipient = z.infer<typeof recipientSchema>;
export type NewAbroadRecipient = Omit<AbroadRecipient, "id">;

export const quoteInputSchema = z.object({
  corridor: z.enum(corridorIds),
  kobo: z.bigint().positive(),
});

export type AbroadQuote = {
  sendKobo: bigint;
  feeKobo: bigint;
  totalKobo: bigint;
  // minor units of the recipient's currency
  receiveMinor: bigint;
  // kobo per 1 unit of the recipient's currency
  rate: bigint;
  arrives: string;
};
