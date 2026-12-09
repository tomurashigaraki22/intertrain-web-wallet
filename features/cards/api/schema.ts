import type { CardTap } from "@/lib/card-tap";
import { z } from "zod";

const wsk = z.string().regex(/^\d+(\.\d{1,6})?$/);

const cardSchema = z.object({
  id: z.string(),
  displayNumber: z.string(),
  state: z.enum(["active", "frozen", "retired"]).or(z.string()),
  linkedAt: z.string(),
  lastUsedAt: z.string().nullable(),
});

const cardPaymentSchema = z.object({
  id: z.string(),
  status: z.string(),
  declineCode: z.string().nullable(),
  amount: wsk,
  purpose: z.string(),
  merchant: z.string().nullable(),
  card: z.string().nullable(),
  at: z.string(),
});

export const cardAccountSchema = z.discriminatedUnion("enabled", [
  z.object({ enabled: z.literal(false) }),
  z.object({
    enabled: z.literal(true),
    address: z.string(),
    cardholderId: z.string(),
    pinSet: z.boolean(),
    available: wsk,
    spentToday: wsk,
    limits: z.object({ perPayment: wsk.nullable(), daily: wsk.nullable() }),
    fundingAddress: z.string().nullable(),
    cards: z.array(cardSchema),
    payments: z.array(cardPaymentSchema),
  }),
]);

export type CardAccount = z.infer<typeof cardAccountSchema>;
export type LiveCardAccount = Extract<CardAccount, { enabled: true }>;
export type KashCard = z.infer<typeof cardSchema>;

export type CardAction =
  | { type: "link"; tap: CardTap; pin: string }
  | { type: "freeze" | "unfreeze" | "retire"; cardId: string }
  | { type: "withdraw"; amount: string; pin: string };
