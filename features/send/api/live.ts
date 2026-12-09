import { z } from "zod";
import { apiCall } from "@/api/http";
import {
  personSchema,
  recentsSchema,
  tagSchema,
  type Person,
  type Recent,
  type Tag,
  walletNetworkSchema,
  walletPriceSchema,
  type WalletNetworks,
  type WalletPrice,
} from "./schema";

const peopleSchema = z.object({ people: z.array(personSchema.extend({ firstName: z.string() })) });

// people this wallet sent to through Kash, newest first
export async function getRecents(): Promise<Recent[]> {
  const body = z.object({ recents: recentsSchema }).parse(await apiCall("/kash/recents"));
  return body.recents;
}

export async function findPeople(query: string): Promise<Person[]> {
  const { people } = peopleSchema.parse(
    await apiCall(`/kash/people?q=${encodeURIComponent(query)}`)
  );
  return people.map((person) => ({
    ...person,
    firstName: person.firstName || `@${person.username}`,
  }));
}

export async function getTags(): Promise<Tag[]> {
  return z.object({ items: z.array(tagSchema) }).parse(await apiCall("/kash/tags")).items;
}

export async function addTag(input: Tag): Promise<Tag> {
  return tagSchema.parse(await apiCall("/kash/tags", { method: "POST", body: input }));
}

export async function removeTag(tag: string): Promise<void> {
  await apiCall(`/kash/tags/${encodeURIComponent(tag)}`, { method: "DELETE" });
}

const kashText = z
  .string()
  .regex(/^\d+(\.\d{1,6})?$/)
  .transform((text) => {
    const [whole = "0", fraction = ""] = text.split(".");
    return BigInt(whole) * 1_000_000n + BigInt(fraction.padEnd(6, "0"));
  });

export async function getWalletNetworks(): Promise<WalletNetworks> {
  const wire = z.object({ minKash: kashText, networks: z.array(walletNetworkSchema) });
  return wire.parse(await apiCall("/kash/send/wallet/networks"));
}

export async function getWalletPrice(chainId: number, token: string): Promise<WalletPrice> {
  const query = new URLSearchParams({ chainId: String(chainId), token });
  return walletPriceSchema.parse(await apiCall(`/kash/send/wallet/quote?${query}`));
}
