import { describe, expect, it } from "vitest";
import { balances, emptyBalances } from "./fixtures";
import { balancesSchema } from "./schema";

describe("balances fixtures", () => {
  it("match the shape the live service must return", () => {
    expect(() => balancesSchema.parse(balances())).not.toThrow();
    expect(() => balancesSchema.parse(emptyBalances())).not.toThrow();
  });

  it("reject a negative balance", () => {
    expect(() => balancesSchema.parse({ ...balances(), kash: -1n })).toThrow();
  });
});

describe("balances rates", () => {
  it("require a rate for every currency the picker offers", () => {
    const { rates, ...rest } = balances();
    const missingKes = Object.fromEntries(Object.entries(rates).filter(([code]) => code !== "KES"));
    expect(() => balancesSchema.parse({ ...rest, rates: missingKes })).toThrow();
  });
});
