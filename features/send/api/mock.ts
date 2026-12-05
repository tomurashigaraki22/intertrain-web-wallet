import { mockCall } from "@/api/mock-call";
import { NETWORKS, type Network, type Token } from "./chains";
import { PRICES, SWAP_SPREAD, people, recents } from "./fixtures";
import type { Person, Recent, WalletQuote } from "./schema";

export function getRecents(): Promise<Recent[]> {
  return mockCall(recents, []);
}

// matches the start of a username or either name, like the live directory will
export function findPeople(query: string): Promise<Person[]> {
  const needle = query.trim().replace(/^@/, "").toLowerCase();
  if (!needle) return mockCall([]);
  const found = people.filter(
    (person) =>
      person.username.startsWith(needle) ||
      person.firstName.toLowerCase().startsWith(needle) ||
      person.lastName.toLowerCase().startsWith(needle)
  );
  return mockCall(found.slice(0, 8), []);
}

export function getWalletQuote(
  token: Token["symbol"],
  network: Network["id"]
): Promise<WalletQuote> {
  const spread = token === "USDT" || token === "USDC" ? 0 : SWAP_SPREAD;
  const perKash = (1 - spread) / PRICES[token];
  const chain = NETWORKS.find((option) => option.id === network);
  if (!chain) return Promise.reject(new Error("Kash can't send on that network yet."));
  return mockCall({ perKash, networkCost: chain.typicalCost, minutes: chain.minutes });
}
