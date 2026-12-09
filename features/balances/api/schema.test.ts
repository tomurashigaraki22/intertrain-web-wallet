import { describe, expect, it } from "vitest";
import { balances, emptyBalances } from "./fixtures";
import { priced } from "../lib/priced";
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
  it("require naira and dollars, and allow other currencies to be missing", () => {
    const { rates, ...rest } = balances();
    const core = { NGN: rates.NGN, USD: 100n };
    expect(() => balancesSchema.parse({ ...rest, rates: core })).not.toThrow();
    expect(() => balancesSchema.parse({ ...rest, rates: { NGN: rates.NGN } })).toThrow();
    expect(() => balancesSchema.parse({ ...rest, rates: { USD: 100n } })).toThrow();
  });

  it("show a currency without a rate in dollars, labelled as dollars", () => {
    const core = balancesSchema.parse({ ...balances(), rates: { NGN: 154_520n, USD: 100n } });
    expect(priced(core, "KES")).toEqual({ currency: "USD", rate: 100n });
    expect(priced(balances(), "KES")).toEqual({ currency: "KES", rate: 12_945n });
  });
});
