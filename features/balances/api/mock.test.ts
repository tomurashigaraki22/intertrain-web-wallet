import { describe, expect, it } from "vitest";
import { addLedgerEntry } from "@/api/mock-ledger";
import { moveCost } from "../lib/move-cost";
import { getBalances, moveBalance } from "./mock";

describe("moving money between Kash and Spend", () => {
  it("lands the whole amount in Spend and takes the fee from Kash", async () => {
    const before = await getBalances();
    const after = await moveBalance({ from: "kash", amount: 10_000_000n });
    expect(after.spendable).toBe(before.spendable + 10_000_000n);
    expect(after.kash).toBe(before.kash - moveCost(before, "kash", 10_000_000n).send);
    expect(after.kash).toBeLessThan(before.kash - 10_000_000n);
  });

  it("returns the same balances the next read shows", async () => {
    addLedgerEntry({
      id: "in-test",
      kind: "add_money",
      title: "Added money",
      detail: "Test card",
      counterparty: { type: "self" },
      pocket: "spendable",
      debitKash: 5_000_000n,
      kobo: 500_000n,
      direction: "in",
      status: "success",
      at: new Date().toISOString(),
      receipt: [],
    });
    const after = await moveBalance({ from: "kash", amount: 1_000_000n });
    const read = await getBalances();
    expect({ kash: after.kash, spendable: after.spendable }).toEqual({
      kash: read.kash,
      spendable: read.spendable,
    });
  });

  it("refuses to move more than is there", async () => {
    const before = await getBalances();
    await expect(moveBalance({ from: "spendable", amount: before.spendable + 1n })).rejects.toThrow(
      /only have/
    );
  });
});
