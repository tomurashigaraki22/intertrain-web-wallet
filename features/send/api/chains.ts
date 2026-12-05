// the networks and tokens a Kash send can reach through Dextopus

export type Family = "evm" | "tron" | "solana" | "bitcoin";

export type Network = {
  id: "ethereum" | "base" | "arbitrum" | "polygon" | "bnb" | "tron" | "solana" | "bitcoin";
  name: string;
  family: Family;
  // what the network usually charges, in dollars, and how long it usually takes
  typicalCost: number;
  minutes: number;
};

export const NETWORKS: Network[] = [
  { id: "polygon", name: "Polygon", family: "evm", typicalCost: 0.01, minutes: 2 },
  { id: "base", name: "Base", family: "evm", typicalCost: 0.02, minutes: 1 },
  { id: "arbitrum", name: "Arbitrum", family: "evm", typicalCost: 0.05, minutes: 1 },
  { id: "bnb", name: "BNB Chain", family: "evm", typicalCost: 0.08, minutes: 1 },
  { id: "ethereum", name: "Ethereum", family: "evm", typicalCost: 1.2, minutes: 3 },
  { id: "tron", name: "Tron", family: "tron", typicalCost: 1, minutes: 2 },
  { id: "solana", name: "Solana", family: "solana", typicalCost: 0.01, minutes: 1 },
  { id: "bitcoin", name: "Bitcoin", family: "bitcoin", typicalCost: 2.4, minutes: 30 },
];

export type Token = {
  symbol: "USDT" | "USDC" | "ETH" | "BTC" | "SOL" | "BNB";
  name: string;
  isDollar: boolean;
  networks: Network["id"][];
};

const TOKENS: Token[] = [
  {
    symbol: "USDT",
    name: "Tether",
    isDollar: true,
    networks: ["tron", "ethereum", "base", "arbitrum", "polygon", "bnb", "solana"],
  },
  {
    symbol: "USDC",
    name: "USD Coin",
    isDollar: true,
    networks: ["base", "ethereum", "arbitrum", "polygon", "solana"],
  },
  { symbol: "ETH", name: "Ether", isDollar: false, networks: ["ethereum", "base", "arbitrum"] },
  { symbol: "BTC", name: "Bitcoin", isDollar: false, networks: ["bitcoin"] },
  { symbol: "SOL", name: "Solana", isDollar: false, networks: ["solana"] },
  { symbol: "BNB", name: "BNB", isDollar: false, networks: ["bnb"] },
];

const PATTERNS: Record<Family, RegExp> = {
  evm: /^0x[0-9a-fA-F]{40}$/,
  tron: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
  bitcoin: /^(bc1[02-9ac-hj-np-z]{25,87}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/,
  solana: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,
};

// which kind of wallet an address belongs to; Tron and Bitcoin are checked before Solana,
// because their base58 shapes would also pass the looser Solana check
export function addressFamily(address: string): Family | null {
  const value = address.trim();
  const order: Family[] = ["evm", "tron", "bitcoin", "solana"];
  return order.find((family) => PATTERNS[family].test(value)) ?? null;
}

// cheapest first
export function networksFor(family: Family) {
  return NETWORKS.filter((network) => network.family === family).sort(
    (a, b) => a.typicalCost - b.typicalCost
  );
}

export function tokensOn(network: Network["id"]) {
  return TOKENS.filter((token) => token.networks.includes(network));
}

export function shortAddress(address: string) {
  const value = address.trim();
  return value.length <= 14 ? value : `${value.slice(0, 6)}…${value.slice(-4)}`;
}
