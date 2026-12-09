import { z } from "zod";
import { apiCall, newIdempotencyKey } from "@/api/http";
import { baseUnits, sealPin } from "@/lib/card-pin";
import type { CardTap } from "@/lib/card-tap";
import {
  businessesSchema,
  businessSchema,
  chargeSchema,
  newTillSchema,
  pairCodeSchema,
  pairedSchema,
  type BusinessChange,
  type TillChange,
} from "./schema";

const idSchema = z.object({ id: z.string() });
const pinKeySchema = z.object({ key: z.string().min(40) });
const till = (id: string) => `/kash/business/tills/${encodeURIComponent(id)}`;
const business = (id: string) => `/kash/business/${encodeURIComponent(id)}`;

export async function getBusinesses() {
  return businessesSchema.parse(await apiCall("/kash/business"));
}

export async function registerBusiness(input: { name: string; purposes: string[] }) {
  const body = await apiCall("/kash/business", {
    method: "POST",
    body: input,
    idempotencyKey: newIdempotencyKey(),
  });
  return idSchema.parse(body).id;
}

export async function getBusiness(id: string) {
  return businessSchema.parse(await apiCall(business(id)));
}

export async function updateBusiness(id: string, change: BusinessChange) {
  await apiCall(business(id), { method: "PATCH", body: change });
}

export async function addTill(id: string, label: string) {
  return newTillSchema.parse(
    await apiCall(`${business(id)}/tills`, { method: "POST", body: { label } })
  );
}

export async function newPairCode(tillId: string) {
  return pairCodeSchema.parse(await apiCall(`${till(tillId)}/code`, { method: "POST" }));
}

export async function updateTill(tillId: string, change: TillChange) {
  await apiCall(till(tillId), { method: "PATCH", body: change });
}

export async function withdrawBusiness(id: string, amount: string) {
  await apiCall(`${business(id)}/withdraw`, {
    method: "POST",
    body: { amount },
    idempotencyKey: newIdempotencyKey(),
  });
}

export async function pairTill(code: string) {
  return pairedSchema.parse(
    await apiCall("/kash/business/pair", { method: "POST", body: { code } })
  );
}

// the PIN is sealed to Freedom on this phone; the backend only forwards the sealed value
export async function charge(input: {
  tillId: string;
  amount: string;
  purpose: string;
  tap: CardTap;
  pin: string;
}) {
  const key = pinKeySchema.parse(await apiCall("/kash/card/pin-key")).key;
  const aad = `pay|${input.tillId}|${baseUnits(input.amount)}|${input.purpose}|${input.tap.p.toUpperCase()}`;
  const body = await apiCall(`${till(input.tillId)}/charge`, {
    method: "POST",
    body: {
      amount: input.amount,
      purpose: input.purpose,
      ...input.tap,
      sealedPin: sealPin(input.pin, aad, key),
    },
    idempotencyKey: newIdempotencyKey(),
  });
  return chargeSchema.parse(body);
}
