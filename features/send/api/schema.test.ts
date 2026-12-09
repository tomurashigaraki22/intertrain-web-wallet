import { describe, expect, it } from "vitest";
import { recents, walletNetworks, walletPrices } from "./fixtures";
import { recentsSchema, walletNetworksSchema, walletPriceSchema } from "./schema";

describe("recent people fixtures", () => {
  it("match the shape the live service must return", () => {
    expect(() => recentsSchema.parse(recents)).not.toThrow();
  });
});

describe("wallet send fixtures", () => {
  it("match the shape the live service must return", () => {
    expect(() => walletNetworksSchema.parse(walletNetworks)).not.toThrow();
    for (const price of Object.values(walletPrices)) {
      expect(() => walletPriceSchema.parse(price)).not.toThrow();
    }
  });

  it("price every token the networks offer", () => {
    for (const network of walletNetworks.networks) {
      for (const token of network.tokens) expect(walletPrices[token.symbol]).toBeDefined();
    }
  });
});
