import { describe, expect, it } from "vitest";
import { verifyInternetAccount, verifyMeter, verifySmartcard } from "./mock";
import { cableCustomerSchema, internetCustomerSchema, meterCustomerSchema } from "./schema";

describe("utility lookups match the contract", () => {
  it("returns valid customers", async () => {
    const meter = await verifyMeter({
      disco: "eedc",
      meterType: "postpaid",
      meterNumber: "12345678901",
    });
    const card = await verifySmartcard({ provider: "startimes", smartcard: "1234567890" });
    const account = await verifyInternetAccount({ provider: "spectranet", account: "SPX4421" });
    expect(meterCustomerSchema.safeParse(meter).success).toBe(true);
    expect(cableCustomerSchema.safeParse(card).success).toBe(true);
    expect(internetCustomerSchema.safeParse(account).success).toBe(true);
  });
});
