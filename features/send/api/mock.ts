import { mockCall } from "@/api/mock-call";
import { people, recents, walletNetworks, walletPrices } from "./fixtures";
import type { Person, Recent, Tag, WalletNetworks, WalletPrice } from "./schema";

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

const tags: Tag[] = [];

export function getTags(): Promise<Tag[]> {
  return mockCall([...tags], []);
}

export function addTag(input: Tag): Promise<Tag> {
  const tag = { tag: input.tag.trim().toLowerCase().replace(/^@/, ""), label: input.label.trim() };
  if (tags.some((t) => t.tag === tag.tag)) return Promise.reject(new Error("That tag is taken."));
  tags.push(tag);
  return mockCall(tag);
}

export function removeTag(tag: string): Promise<void> {
  const at = tags.findIndex((t) => t.tag === tag);
  if (at >= 0) tags.splice(at, 1);
  return mockCall(undefined);
}

export function getWalletNetworks(): Promise<WalletNetworks> {
  return mockCall(walletNetworks, { ...walletNetworks, networks: [] });
}

export function getWalletPrice(chainId: number, token: string): Promise<WalletPrice> {
  const price = walletPrices[token];
  if (!price) return Promise.reject(new Error("We couldn't price this send right now."));
  return mockCall(chainId === 42161 ? { perKash: 1, networkCost: 0, minutes: 1 } : price);
}
