import { describe, expect, it } from "vitest";
import { getBalances, moveBalance } from "./mock";

describe("moving money between Kash and Spendable", () => {
  it("takes from one balance and adds to the other", async () => {
    const before = await getBalances();
    const after = await moveBalance({ from: "kash", amount: 10_000_000n });
    expect(after.kash).toBe(before.kash - 10_000_000n);
    expect(after.spendable).toBe(before.spendable + 10_000_000n);
  });

  it("refuses to move more than is there", async () => {
    const before = await getBalances();
    await expect(moveBalance({ from: "spendable", amount: before.spendable + 1n })).rejects.toThrow(
      /only have/
    );
  });
});
