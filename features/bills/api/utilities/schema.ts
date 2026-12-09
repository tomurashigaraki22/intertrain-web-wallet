import { z } from "zod";
import { billCodeSchema } from "../schema";

export const discos = [
  "ikedc",
  "ekedc",
  "aedc",
  "ibedc",
  "phed",
  "kedco",
  "eedc",
  "kaedco",
  "bedc",
] as const;
export const cableProviders = ["dstv", "gotv", "startimes"] as const;
export const internetProviders = ["smile", "spectranet", "ipnx"] as const;

export type Disco = (typeof discos)[number];
export type CableProvider = (typeof cableProviders)[number];
export type InternetProvider = (typeof internetProviders)[number];
export type MeterType = "prepaid" | "postpaid";

export const METER_NUMBER = /^\d{11,13}$/;
export const SMARTCARD_NUMBER = /^\d{10,12}$/;
export const INTERNET_ACCOUNT = /^[A-Za-z0-9]{6,12}$/;

export const meterLookupSchema = z.object({
  disco: z.enum(discos),
  meterType: z.enum(["prepaid", "postpaid"]),
  meterNumber: z.string().regex(METER_NUMBER),
});
export type MeterLookup = z.infer<typeof meterLookupSchema>;

export const meterCustomerSchema = z.object({
  name: z.string().min(1),
  address: z.string().min(1),
  // what a postpaid customer owes, in kobo
  owedKobo: z.bigint().nonnegative(),
  bill: billCodeSchema,
});
export type MeterCustomer = z.infer<typeof meterCustomerSchema>;

export const cableLookupSchema = z.object({
  provider: z.enum(cableProviders),
  smartcard: z.string().regex(SMARTCARD_NUMBER),
});
export type CableLookup = z.infer<typeof cableLookupSchema>;

export const cableCustomerSchema = z.object({
  name: z.string().min(1),
  packageId: z.string().nullable(),
  renewsOn: z.string().nullable(),
});
export type CableCustomer = z.infer<typeof cableCustomerSchema>;

export const cablePackageSchema = z.object({
  id: z.string().min(1),
  provider: z.enum(cableProviders),
  name: z.string().min(1),
  channels: z.number().int().positive().nullable(),
  days: z.number().int().positive().nullable(),
  kobo: z.bigint().positive(),
  isPopular: z.boolean(),
  bill: billCodeSchema,
});
export type CablePackage = z.infer<typeof cablePackageSchema>;

export const internetLookupSchema = z.object({
  provider: z.enum(internetProviders),
  account: z.string().regex(INTERNET_ACCOUNT),
});
export type InternetLookup = z.infer<typeof internetLookupSchema>;

export const internetCustomerSchema = z.object({ name: z.string().min(1) });
export type InternetCustomer = z.infer<typeof internetCustomerSchema>;

export const internetPlanSchema = z.object({
  id: z.string().min(1),
  provider: z.enum(internetProviders),
  size: z.string().min(1),
  days: z.number().int().positive(),
  kobo: z.bigint().positive(),
  isPopular: z.boolean(),
});
export type InternetPlan = z.infer<typeof internetPlanSchema>;
