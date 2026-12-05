import { describe, expect, it } from "vitest";
import { appealOpensAt, clock, secondsLeft } from "./format";

describe("order timing", () => {
  it("opens the appeal ten minutes after a buyer pays", () => {
    const paidAt = "2026-12-05T10:00:00.000Z";
    expect(appealOpensAt({ side: "buy", status: "paid", paidAt })).toBe("2026-12-05T10:10:00.000Z");
    expect(appealOpensAt({ side: "sell", status: "paid", paidAt })).toBeNull();
    expect(appealOpensAt({ side: "buy", status: "awaiting-payment", paidAt: null })).toBeNull();
  });

  it("counts down in whole seconds and stops at zero", () => {
    const deadline = "2026-12-05T10:15:00.000Z";
    expect(secondsLeft(deadline, Date.parse("2026-12-05T10:00:00.500Z"))).toBe(900);
    expect(secondsLeft(deadline, Date.parse("2026-12-05T10:20:00Z"))).toBe(0);
    expect(clock(905)).toBe("15:05");
    expect(clock(9)).toBe("0:09");
  });
});
