import { describe, expect, it } from "vitest";
import { merchants, offers } from "./fixtures";
import { maxKashFor, merchantSchema, offerSchema } from "./schema";

describe("p2p fixtures match the contract", () => {
  it("has valid merchants", () => {
    for (const merchant of merchants) expect(merchantSchema.safeParse(merchant).success).toBe(true);
  });

  it("has valid offers on both sides, each within its own limits", () => {
    for (const offer of offers) {
      expect(offerSchema.safeParse(offer).success).toBe(true);
      expect(offer.minKash < offer.maxKash).toBe(true);
    }
    expect(new Set(offers.map((offer) => offer.side))).toEqual(new Set(["buy", "sell"]));
  });

  it("caps an offer at what the merchant still holds", () => {
    expect(maxKashFor({ maxKash: 1_000n, availableKash: 640n })).toBe(640n);
    expect(maxKashFor({ maxKash: 500n, availableKash: 1_500n })).toBe(500n);
  });
});
