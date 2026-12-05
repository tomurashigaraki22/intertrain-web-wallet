import { beforeEach, describe, expect, it } from "vitest";
import { ledgerEntries } from "@/api/mock-ledger";
import { clearDevice } from "@/api/mock-device";
import { getQuote, pay } from "./mock";
import type { PaymentRequest } from "./schema";

const airtime: PaymentRequest = {
  kind: "airtime",
  pocket: "spendable",
  title: "MTN airtime",
  detail: "0803 *** 4521",
  party: { type: "brand", id: "mtn" },
  amount: { unit: "kobo", value: 150_000n },
  rows: [["Phone number", "0803 123 4521"]],
};

describe("paying", () => {
  beforeEach(() => clearDevice("kash.mock.ledger.v1"));

  it("refuses to pay without an approval", async () => {
    const quote = await getQuote(airtime);
    await expect(pay(airtime, quote, null)).rejects.toThrow("wasn't approved");
    expect(ledgerEntries()).toHaveLength(0);
  });

  it("refuses an approval that has gone stale", async () => {
    const quote = await getQuote(airtime);
    const stale = { method: "pin" as const, approvedAt: Date.now() - 10 * 60_000 };
    await expect(pay(airtime, quote, stale)).rejects.toThrow("wasn't approved");
  });

  it("records an approved payment so balances and Activity see it", async () => {
    const quote = await getQuote(airtime);
    const result = await pay(airtime, quote, { method: "pin", approvedAt: Date.now() });
    expect(result.status).toBe("success");
    expect(ledgerEntries()[0]).toMatchObject({
      title: "MTN airtime",
      kobo: 150_000n,
      pocket: "spendable",
    });
  });
});
