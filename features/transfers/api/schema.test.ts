import { describe, expect, it } from "vitest";
import { banks, savedRecipients } from "./fixtures";
import { bankSchema, recipientSchema } from "./schema";

describe("transfer fixtures match the contract", () => {
  it("has valid banks and saved recipients", () => {
    for (const bank of banks) expect(bankSchema.safeParse(bank).success).toBe(true);
    for (const recipient of savedRecipients) {
      expect(recipientSchema.safeParse(recipient).success).toBe(true);
    }
  });
});
