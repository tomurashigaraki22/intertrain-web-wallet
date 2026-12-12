import { z } from "zod";
import { apiCall } from "@/api/http";
import {
  merchantSchema,
  methods,
  orderStatuses,
  type Bank,
  type BankDetails,
  type BankInput,
  type Offer,
  type Order,
  type OrderInput,
  type P2pProfile,
  type Rating,
  type Side,
} from "./schema";

const units = z
  .string()
  .regex(/^\d+$/)
  .transform((text) => BigInt(text));
const bankSchema = z.object({
  bank: z.string(),
  accountNumber: z.string(),
  accountName: z.string(),
});

const offerWire = z.object({
  id: z.string(),
  side: z.enum(["buy", "sell"]),
  merchant: merchantSchema,
  rate: units,
  minEspees: units,
  maxEspees: units,
  availableEspees: units,
  methods: z.array(z.enum(methods)),
  terms: z.string(),
  payWindowMinutes: z.number().int().positive(),
});

const orderWire = z.object({
  id: z.string(),
  reference: z.string(),
  side: z.enum(["buy", "sell"]),
  offerId: z.string(),
  merchant: merchantSchema,
  rate: units,
  espees: units,
  kobo: units,
  method: z.enum(methods),
  status: z.enum(orderStatuses),
  createdAt: z.string(),
  expiresAt: z.string(),
  paidAt: z.string().nullable(),
  bank: bankSchema.nullable(),
  payUrl: z.string().url().nullable(),
  log: z.array(
    z.object({ at: z.string(), from: z.enum(["system", "merchant", "you"]), text: z.string() })
  ),
  rating: z.enum(["good", "bad"]).nullable(),
});

const profileWire = z.object({ bank: bankSchema.nullable(), espeesWallet: z.string().nullable() });

const order = async (path: string, body: unknown = {}): Promise<Order> =>
  orderWire.parse(await apiCall(path, { method: "POST", body }));

export async function getOffers(side: Side): Promise<Offer[]> {
  const body = await apiCall(`/kash/p2p/offers?side=${side}`);
  return z.object({ offers: z.array(offerWire) }).parse(body).offers;
}

export async function getOrders(): Promise<Order[]> {
  return z.object({ orders: z.array(orderWire) }).parse(await apiCall("/kash/p2p/orders")).orders;
}

export async function getOrder(id: string): Promise<Order> {
  return orderWire.parse(await apiCall(`/kash/p2p/orders/${encodeURIComponent(id)}`));
}

export async function createOrder(input: OrderInput): Promise<Order> {
  return order("/kash/p2p/orders", { offerId: input.offerId, espees: String(input.espees) });
}

const step = (id: string, action: string, body?: unknown) =>
  order(`/kash/p2p/orders/${encodeURIComponent(id)}/${action}`, body);

// asks Espees whether the seller's payment landed; the order moves on once it has
export const checkDeposit = (id: string) => step(id, "deposit");
export const newPayLink = (id: string) => step(id, "pay-link");
export const markPaid = (id: string) => step(id, "paid");
export const release = (id: string) => step(id, "release");
export const cancelOrder = (id: string, reason: string) => step(id, "cancel", { text: reason });
export const openDispute = (id: string, reason: string) => step(id, "dispute", { text: reason });
export const sendMessage = (id: string, text: string) => step(id, "message", { text });
export const rateOrder = (id: string, rating: Rating) => step(id, "rate", { rating });

export async function getProfile(): Promise<P2pProfile> {
  return profileWire.parse(await apiCall("/kash/p2p/me"));
}

export async function saveEspeesWallet(wallet: string): Promise<P2pProfile> {
  await apiCall("/kash/p2p/me/espees", { method: "PUT", body: { wallet } });
  return getProfile();
}

export async function saveBank(input: BankInput): Promise<BankDetails> {
  const body = await apiCall("/kash/p2p/me/bank", { method: "PUT", body: input });
  return z.object({ bank: bankSchema }).parse(body).bank;
}

export async function getBanks(): Promise<Bank[]> {
  const body = await apiCall("/kash/p2p/banks");
  return z.object({ banks: z.array(z.object({ code: z.string(), name: z.string() })) }).parse(body)
    .banks;
}
