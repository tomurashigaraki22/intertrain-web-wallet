import { z } from "zod";

const recentSchema = z.object({
  username: z.string().min(1),
  firstName: z.string().min(1),
});

export const recentsSchema = z.array(recentSchema);

export type Recent = z.infer<typeof recentSchema>;

export const personSchema = z.object({
  username: z.string().min(1),
  firstName: z.string().min(1),
  lastName: z.string(),
});

export type Person = z.infer<typeof personSchema>;

// a church or business name people pay, alongside the username
export const tagSchema = z.object({ tag: z.string(), label: z.string() });
export type Tag = z.infer<typeof tagSchema>;

export const walletNetworkSchema = z.object({
  chainId: z.number().int().positive(),
  name: z.string().min(1),
  family: z.enum(["evm", "solana", "tron"]),
  tokens: z
    .array(z.object({ symbol: z.string().min(2), name: z.string().min(1), native: z.boolean() }))
    .min(1),
});

export type WalletNetwork = z.infer<typeof walletNetworkSchema>;
export type WalletToken = WalletNetwork["tokens"][number];

// where a crypto wallet send can go, and the smallest send; there is no largest
export const walletNetworksSchema = z.object({
  minKash: z.bigint().positive(),
  networks: z.array(walletNetworkSchema),
});

export type WalletNetworks = z.infer<typeof walletNetworksSchema>;

// a wallet send priced per 1 Kash, for the live "they get about" line before the real quote
export const walletPriceSchema = z.object({
  perKash: z.number().positive(),
  networkCost: z.number().nonnegative(),
  minutes: z.number().positive(),
});

export type WalletPrice = z.infer<typeof walletPriceSchema>;
