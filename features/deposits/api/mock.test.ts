import { beforeEach, describe, expect, it } from "vitest";
import { clearDevice } from "@/api/mock-device";
import { ledgerEntries, ledgerSpent } from "@/api/mock-ledger";
import { feeFor, getDepositAddress, getOnrampQuote, reportBankTransfer } from "./mock";
import { depositAccountSchema } from "./schema";
import { getDepositAccount } from "./mock";

describe("adding money by bank transfer", () => {
  beforeEach(() => clearDevice("kash.mock.ledger.v1"));

  it("charges 1%, never under ₦100 or over ₦2,000", () => {
    expect(feeFor(100_000n)).toBe(10_000n);
    expect(feeFor(5_000_000n)).toBe(50_000n);
    expect(feeFor(500_000_000n)).toBe(200_000n);
  });

  it("turns naira into Kash at the buy rate, after the fee", async () => {
    const quote = await getOnrampQuote(2_000_000n);
    expect(quote.fee).toBe(20_000n);
    expect(quote.kash).toBe((1_980_000n * 1_000_000n) / 155_300n);
    expect(quote.expiresAt).toBeGreaterThan(Date.now());
  });

  it("refuses an empty amount", async () => {
    await expect(getOnrampQuote(0n)).rejects.toThrow("Enter an amount");
  });

  it("shows a reported transfer as pending without crediting it yet", async () => {
    await reportBankTransfer(await getOnrampQuote(2_000_000n));
    expect(ledgerEntries()[0]).toMatchObject({
      kind: "add_money",
      status: "pending",
      direction: "in",
    });
    expect(ledgerSpent("kash")).toBe(0n);
  });

  it("gives a valid account to pay into", async () => {
    expect(depositAccountSchema.safeParse(await getDepositAccount()).success).toBe(true);
  });
});

describe("adding money from another wallet", () => {
  it("gives an address for a supported token and network", async () => {
    expect((await getDepositAddress("USDT", "tron")).address).toMatch(/^T/);
    expect((await getDepositAddress("USDC", "base")).address).toMatch(/^0x/);
  });

  it("refuses a token the network doesn't carry", async () => {
    await expect(getDepositAddress("USDC", "tron")).rejects.toThrow("USDC can't be added on Tron");
  });
});
