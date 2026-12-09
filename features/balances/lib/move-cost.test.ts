import { describe, expect, it } from "vitest";
import type { Balances } from "../api/schema";
import { moveCost, moveMax } from "./move-cost";

const balances: Balances = {
  kash: 10_000_000n,
  spendable: 0n,
  rates: { USD: 100n, NGN: 146_292n },
  moveInRate: 144_814n,
  updatedAt: "2026-12-06T10:00:00.000Z",
};

describe("moving Kash into Spend", () => {
  it("sends enough Kash that the whole amount lands", () => {
    const { send, fee } = moveCost(balances, "kash", 2_000_000n);
    expect(send).toBe(2_020_413n);
    expect(fee).toBe(20_413n);
    expect((send * 144_814n) / 1_000_000n).toBeGreaterThanOrEqual(292_584n);
  });

  it("charges nothing extra when there is no Spend rate or the money goes out of Spend", () => {
    const noRate: Balances = { ...balances, moveInRate: undefined };
    expect(moveCost(noRate, "kash", 2_000_000n)).toEqual({ send: 2_000_000n, fee: 0n });
    expect(moveCost(balances, "spendable", 2_000_000n)).toEqual({ send: 2_000_000n, fee: 0n });
  });

  it("keeps the maximum within the balance once the fee is added", () => {
    const max = moveMax(balances, "kash", 10_000_000n);
    expect(moveCost(balances, "kash", max).send).toBeLessThanOrEqual(10_000_000n);
    expect(moveCost(balances, "kash", max + 1n).send).toBeGreaterThan(10_000_000n);
  });
});
