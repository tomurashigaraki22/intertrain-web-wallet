import { describe, expect, it } from "vitest";
import { addressFamily, networksFor, shortAddress, tokensOn } from "./chains";
import { findPeople, getWalletQuote } from "./mock";
import { personSchema } from "./schema";

describe("finding people to pay", () => {
  it("matches the start of a username or a name, with or without @", async () => {
    expect((await findPeople("@tun")).map((person) => person.username)).toEqual(["tundeb"]);
    expect((await findPeople("okafor")).map((person) => person.username)).toEqual(["emeka"]);
  });

  it("returns nobody for an unknown name and for an empty search", async () => {
    expect(await findPeople("zzzz")).toEqual([]);
    expect(await findPeople("  ")).toEqual([]);
  });

  it("returns people in the shape the live directory must use", async () => {
    for (const person of await findPeople("a"))
      expect(personSchema.safeParse(person).success).toBe(true);
  });
});

describe("reading a wallet address", () => {
  it("knows each kind of wallet", () => {
    expect(addressFamily("0x52908400098527886E0F7030069857D2E4169EE7")).toBe("evm");
    expect(addressFamily("TJCnKsPa7y5okkXvQAidZBzqx3QyQ6sxMW")).toBe("tron");
    expect(addressFamily("bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq")).toBe("bitcoin");
    expect(addressFamily("7EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLtV")).toBe("solana");
  });

  it("rejects typos and half-pasted addresses", () => {
    expect(addressFamily("0x52908400098527886E0F7030069857D2E4169EE")).toBeNull();
    expect(addressFamily("hello")).toBeNull();
    expect(addressFamily("")).toBeNull();
  });

  it("offers only the networks and tokens that fit", () => {
    expect(networksFor("tron").map((network) => network.id)).toEqual(["tron"]);
    expect(tokensOn("bitcoin").map((token) => token.symbol)).toEqual(["BTC"]);
    expect(tokensOn("base").map((token) => token.symbol)).toContain("ETH");
  });

  it("shortens long addresses for display", () => {
    expect(shortAddress("0x52908400098527886E0F7030069857D2E4169EE7")).toBe("0x5290…9EE7");
  });
});

describe("pricing a wallet send", () => {
  it("gives dollar tokens one for one and takes a spread on the rest", async () => {
    expect((await getWalletQuote("USDT", "tron")).perKash).toBe(1);
    const eth = await getWalletQuote("ETH", "base");
    expect(eth.perKash).toBeLessThan(1 / 3_580);
    expect(eth.networkCost).toBe(0.02);
  });
});
