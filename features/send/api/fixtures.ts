import type { Person, Recent, WalletNetworks, WalletPrice } from "./schema";

export const recents: Recent[] = [
  { username: "tundeb", firstName: "Tunde" },
  { username: "chioma.n", firstName: "Chioma" },
  { username: "emeka", firstName: "Emeka" },
  { username: "zainab.a", firstName: "Zainab" },
  { username: "femi", firstName: "Femi" },
];

export const people: Person[] = [
  { username: "tundeb", firstName: "Tunde", lastName: "Bakare" },
  { username: "chioma.n", firstName: "Chioma", lastName: "Nwosu" },
  { username: "emeka", firstName: "Emeka", lastName: "Okafor" },
  { username: "zainab.a", firstName: "Zainab", lastName: "Abubakar" },
  { username: "femi", firstName: "Femi", lastName: "Adeyemi" },
  { username: "ada", firstName: "Ada", lastName: "Eze" },
  { username: "adebayo", firstName: "Adebayo", lastName: "Ogunleye" },
  { username: "amaka", firstName: "Amaka", lastName: "Obi" },
  { username: "bisi", firstName: "Bisi", lastName: "Lawal" },
  { username: "kelechi", firstName: "Kelechi", lastName: "Iwu" },
  { username: "ngozi.o", firstName: "Ngozi", lastName: "Okonkwo" },
  { username: "seun", firstName: "Seun", lastName: "Alade" },
  { username: "yemi.k", firstName: "Yemi", lastName: "Kuti" },
];

const usdc = { symbol: "USDC", name: "USD Coin", native: false };
const usdt = { symbol: "USDT", name: "Tether USD", native: false };

export const walletNetworks: WalletNetworks = {
  minKash: 5_000_000n,
  networks: [
    {
      chainId: 728126428,
      name: "Tron",
      family: "tron",
      tokens: [usdt, { symbol: "TRX", name: "Tron", native: true }],
    },
    {
      chainId: 8453,
      name: "Base",
      family: "evm",
      tokens: [usdc, { symbol: "ETH", name: "Ether", native: true }],
    },
    { chainId: 137, name: "Polygon", family: "evm", tokens: [usdc, usdt] },
    {
      chainId: 56,
      name: "BNB Chain",
      family: "evm",
      tokens: [usdt, usdc, { symbol: "BNB", name: "BNB", native: true }],
    },
    {
      chainId: 792703809,
      name: "Solana",
      family: "solana",
      tokens: [usdc, usdt, { symbol: "SOL", name: "Solana", native: true }],
    },
    {
      chainId: 1,
      name: "Ethereum",
      family: "evm",
      tokens: [usdc, usdt, { symbol: "ETH", name: "Ether", native: true }],
    },
    { chainId: 42161, name: "Arbitrum", family: "evm", tokens: [usdc] },
  ],
};

// what 1 Kash buys of each token, and the network's fixed cost in Kash
export const walletPrices: Record<string, WalletPrice> = {
  USDC: { perKash: 0.999, networkCost: 0.05, minutes: 2 },
  USDT: { perKash: 0.998, networkCost: 0.9, minutes: 2 },
  ETH: { perKash: 0.00031, networkCost: 0.1, minutes: 2 },
  BNB: { perKash: 0.0016, networkCost: 0.05, minutes: 2 },
  SOL: { perKash: 0.0068, networkCost: 0.02, minutes: 2 },
  TRX: { perKash: 3.9, networkCost: 0.9, minutes: 2 },
};
