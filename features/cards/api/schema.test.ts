import { describe, expect, it } from "vitest";
import { cardSchema, cardSecretsSchema, cardTransactionSchema } from "./schema";

describe("card contract", () => {
  it("accepts a well-formed card and rejects a bad last4", () => {
    const card = {
      id: "card-1",
      kind: "virtual",
      nameOnCard: "Adaeze Obi",
      last4: "4821",
      balance: 0n,
      status: "active",
      monthlyLimit: 1_000_000_000n,
      spentThisMonth: 0n,
      settings: { online: true, contactless: true, atm: false },
      createdAt: new Date().toISOString(),
    };
    expect(cardSchema.safeParse(card).success).toBe(true);
    expect(cardSchema.safeParse({ ...card, last4: "48" }).success).toBe(false);
  });

  it("only accepts full card secrets", () => {
    expect(
      cardSecretsSchema.safeParse({ number: "5399123412344821", expiry: "12/29", cvv: "123" })
        .success
    ).toBe(true);
    expect(
      cardSecretsSchema.safeParse({ number: "5399", expiry: "12/29", cvv: "123" }).success
    ).toBe(false);
  });

  it("validates card transactions", () => {
    const tx = {
      id: "ct-1",
      merchant: "Netflix",
      detail: "Subscription",
      kind: "purchase",
      amount: 999_000n,
      status: "completed",
      at: new Date().toISOString(),
    };
    expect(cardTransactionSchema.safeParse(tx).success).toBe(true);
  });
});
