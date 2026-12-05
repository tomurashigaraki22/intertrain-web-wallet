import { z } from "zod";

const cardKinds = ["virtual", "physical"] as const;
export type CardKind = (typeof cardKinds)[number];

const settingsSchema = z.object({
  online: z.boolean(),
  contactless: z.boolean(),
  atm: z.boolean(),
});
type CardSettings = z.infer<typeof settingsSchema>;
export type CardSetting = keyof CardSettings;

// what screens see; the number, expiry and CVV only come back after an approval
export const cardSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(cardKinds),
  nameOnCard: z.string().min(2).max(26),
  last4: z.string().regex(/^\d{4}$/),
  // Kash base units
  balance: z.bigint().nonnegative(),
  status: z.enum(["active", "frozen", "ordered"]),
  monthlyLimit: z.bigint().positive(),
  spentThisMonth: z.bigint().nonnegative(),
  settings: settingsSchema,
  createdAt: z.iso.datetime(),
});
export type Card = z.infer<typeof cardSchema>;

export const cardSecretsSchema = z.object({
  number: z.string().regex(/^\d{16}$/),
  expiry: z.string().regex(/^\d{2}\/\d{2}$/),
  cvv: z.string().regex(/^\d{3}$/),
});
export type CardSecrets = z.infer<typeof cardSecretsSchema>;

export const cardTransactionSchema = z.object({
  id: z.string().min(1),
  merchant: z.string().min(1),
  detail: z.string(),
  kind: z.enum(["purchase", "top_up", "refund"]),
  amount: z.bigint().positive(),
  status: z.enum(["completed", "pending", "failed"]),
  at: z.iso.datetime(),
});
export type CardTransaction = z.infer<typeof cardTransactionSchema>;

export const addressSchema = z.object({
  line: z.string().trim().min(5, "Enter the street and house number."),
  city: z.string().trim().min(2, "Enter the city."),
  state: z.string().trim().min(2, "Pick the state."),
  phone: z.string().regex(/^0\d{10}$/, "Enter an 11-digit phone number for the courier."),
});
export type Address = z.infer<typeof addressSchema>;

export const newCardSchema = z.object({
  kind: z.enum(cardKinds),
  nameOnCard: z
    .string()
    .trim()
    .min(2, "Enter the name to print on the card.")
    .max(26, "Keep it to 26 letters, as it has to fit the card.")
    .regex(/^[A-Za-z .'-]+$/, "Use letters only."),
  address: addressSchema.nullable(),
});
export type NewCard = z.infer<typeof newCardSchema>;
