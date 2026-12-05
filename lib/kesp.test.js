import { describe, expect, it } from "vitest";
import { instructionRows } from "./kesp";

describe("instructionRows", () => {
  it("turns provider bank details into readable label and value rows", () => {
    const rows = instructionRows({
      id: "skip-me",
      bank_name: "Wema Bank",
      accountNumber: 1234567890,
      details: { accountName: "Kash Wallet" },
    });
    expect(rows).toEqual([
      ["Bank name", "Wema Bank"],
      ["Account number", "1234567890"],
      ["Account name", "Kash Wallet"],
    ]);
  });

  it("returns nothing for empty input", () => {
    expect(instructionRows(null)).toEqual([]);
  });
});
