import { z } from "zod";

export const depositAccountSchema = z.object({
  accountNumber: z.string().regex(/^\d{10}$/),
  accountName: z.string().min(1),
  bankName: z.string().min(1),
});
export type DepositAccount = z.infer<typeof depositAccountSchema>;

export type OnrampQuote = {
  // what the bank transfer must be, what we keep, and the Kash that lands
  kobo: bigint;
  fee: bigint;
  kash: bigint;
  // kobo per 1 Kash
  rate: bigint;
  expiresAt: number;
};

export type PendingDeposit = { reference: string; expectedBy: string };

export const DEPOSIT_TOKENS = ["USDT", "USDC"] as const;
export type DepositToken = (typeof DEPOSIT_TOKENS)[number];

export type DepositNetwork = {
  id: "base" | "arbitrum" | "polygon" | "ethereum" | "tron";
  name: string;
  tokens: DepositToken[];
  minutes: number;
};

export const DEPOSIT_NETWORKS: DepositNetwork[] = [
  { id: "base", name: "Base", tokens: ["USDT", "USDC"], minutes: 1 },
  { id: "arbitrum", name: "Arbitrum", tokens: ["USDT", "USDC"], minutes: 1 },
  { id: "polygon", name: "Polygon", tokens: ["USDT", "USDC"], minutes: 2 },
  { id: "tron", name: "Tron", tokens: ["USDT"], minutes: 2 },
  { id: "ethereum", name: "Ethereum", tokens: ["USDT", "USDC"], minutes: 3 },
];

export type DepositAddress = {
  address: string;
  // the smallest deposit we credit, in dollars
  minimum: number;
  confirmations: number;
};
