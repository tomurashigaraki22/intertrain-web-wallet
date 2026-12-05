import { describe, expect, it } from "vitest";
import { cablePackageSchema, internetPlanSchema } from "./schema";
import {
  getCablePackages,
  getInternetPlans,
  verifyInternetAccount,
  verifyMeter,
  verifySmartcard,
} from "./mock";

describe("electricity", () => {
  it("finds a prepaid meter with nothing owed", async () => {
    const customer = await verifyMeter({
      disco: "ikedc",
      meterType: "prepaid",
      meterNumber: "45001234567",
    });
    expect(customer.name.length).toBeGreaterThan(0);
    expect(customer.owedKobo).toBe(0n);
  });

  it("shows what a postpaid customer owes", async () => {
    const customer = await verifyMeter({
      disco: "ekedc",
      meterType: "postpaid",
      meterNumber: "45001234567",
    });
    expect(customer.owedKobo).toBeGreaterThan(0n);
  });

  it("reports an unknown meter and refuses a short number", async () => {
    await expect(
      verifyMeter({ disco: "aedc", meterType: "prepaid", meterNumber: "45001230000" })
    ).rejects.toThrow("doesn't know this meter");
    await expect(
      verifyMeter({ disco: "aedc", meterType: "prepaid", meterNumber: "123" })
    ).rejects.toThrow();
  });
});

describe("cable TV", () => {
  it("finds a smartcard and its current package", async () => {
    const customer = await verifySmartcard({ provider: "dstv", smartcard: "7023456789" });
    const packages = await getCablePackages("dstv");
    expect(packages.some((item) => item.id === customer.packageId)).toBe(true);
  });

  it("reports an unknown smartcard", async () => {
    await expect(verifySmartcard({ provider: "gotv", smartcard: "7023450000" })).rejects.toThrow(
      "couldn't find this GOtv card"
    );
  });

  it("only lists the chosen provider's valid packages", async () => {
    const packages = await getCablePackages("startimes");
    expect(packages.length).toBeGreaterThan(0);
    for (const item of packages) {
      expect(item.provider).toBe("startimes");
      expect(cablePackageSchema.safeParse(item).success).toBe(true);
    }
  });
});

describe("internet", () => {
  it("finds an account and lists that provider's plans", async () => {
    await expect(
      verifyInternetAccount({ provider: "smile", account: "SM12345" })
    ).resolves.toHaveProperty("name");
    const plans = await getInternetPlans("smile");
    for (const plan of plans) expect(internetPlanSchema.safeParse(plan).success).toBe(true);
  });

  it("reports an unknown account and refuses bad characters", async () => {
    await expect(verifyInternetAccount({ provider: "ipnx", account: "IP120000" })).rejects.toThrow(
      "doesn't recognise"
    );
    await expect(verifyInternetAccount({ provider: "ipnx", account: "a b" })).rejects.toThrow();
  });
});
