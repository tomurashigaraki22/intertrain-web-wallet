import { describe, expect, it } from "vitest";
import type { Activity } from "../api/schema";
import { amountParts, amountUnit } from "./amount";
import { totals } from "./filters";

const base: Activity = {
  id: "x",
  kind: "p2p",
  title: "Bought Kash from Ngozi",
  detail: "P2P",
  counterparty: { type: "person", username: "ngozi" },
  kobo: 7_755_000n,
  direction: "in",
  status: "success",
  at: "2026-12-05T10:00:00.000Z",
};

describe("activity amounts", () => {
  it("shows Kash moves as a quantity of Kash and naira payments in naira", () => {
    expect(amountParts({ ...base, kash: 50_000_000n })).toMatchObject({
      whole: "50",
      fraction: ".00",
    });
    expect(amountUnit({ ...base, kash: 50_000_000n })).toBe("Kash");
    expect(amountParts(base)).toMatchObject({ whole: "₦77,550", fraction: ".00" });
  });

  it("shows naira payments in the currency Spend is shown in, and Kash moves still in Kash", () => {
    const usd = { currency: "USD" as const, minorPerKash: 100n, koboPerKash: 155_100n };
    expect(amountParts(base, usd)).toMatchObject({ whole: "$50", fraction: ".00" });
    expect(amountParts({ ...base, kash: 50_000_000n }, usd)).toMatchObject({ whole: "50" });
    expect(amountParts(base, { ...usd, currency: "NGN" })).toMatchObject({ whole: "₦77,550" });
  });

  it("leaves canceled and failed items out of the totals", () => {
    const items = [
      base,
      { ...base, id: "y", direction: "out" as const, status: "canceled" as const },
      { ...base, id: "z", direction: "out" as const, status: "failed" as const },
    ];
    expect(totals(items)).toEqual({ moneyIn: 7_755_000n, moneyOut: 0n });
  });
});
