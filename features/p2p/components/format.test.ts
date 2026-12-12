import { describe, expect, it } from "vitest";
import {
  appealOpensAt,
  clock,
  lastSeenText,
  minutesText,
  percentText,
  secondsLeft,
  sinceText,
} from "./format";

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

describe("trader figures", () => {
  it("says New instead of zero for a trader with no history", () => {
    expect(minutesText(null)).toBe("New");
    expect(minutesText(4)).toBe("~4 min");
    expect(percentText(null)).toBe("New");
    expect(percentText(98)).toBe("98%");
  });

  it("shows when a trader was last around, and the year they started", () => {
    const now = Date.parse("2026-12-05T10:00:00Z");
    expect(lastSeenText({ lastSeenAt: "2026-12-05T09:55:00Z" }, now)).toBe("5 min ago");
    expect(lastSeenText({ lastSeenAt: "2026-12-05T08:00:00Z" }, now)).toBe("2 h ago");
    expect(lastSeenText({ lastSeenAt: null }, now)).toBe("a while ago");
    expect(sinceText("2022-01-01T00:00:00.000Z")).toBe("2022");
    expect(sinceText(null)).toBeNull();
  });
});
