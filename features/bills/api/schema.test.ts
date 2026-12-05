import { describe, expect, it } from "vitest";
import { dataPlans, recentNumbers } from "./fixtures";
import { dataPlanSchema, recentNumberSchema } from "./schema";

describe("bills fixtures match the contract", () => {
  it("has valid recent numbers", () => {
    for (const recent of recentNumbers)
      expect(recentNumberSchema.safeParse(recent).success).toBe(true);
  });

  it("has valid data plans for every network", () => {
    for (const plan of dataPlans) expect(dataPlanSchema.safeParse(plan).success).toBe(true);
    expect(new Set(dataPlans.map((plan) => plan.network)).size).toBe(4);
  });
});
