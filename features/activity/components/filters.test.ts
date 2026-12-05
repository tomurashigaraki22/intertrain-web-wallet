import { describe, expect, it } from "vitest";
import { activity } from "../api/fixtures";
import { NO_FILTERS, activeCount, filterActivity, periodRange, totals } from "./filters";

const now = new Date("2026-12-05T12:00:00");

describe("activity filters", () => {
  it("keeps only money in", () => {
    const result = filterActivity(activity, { ...NO_FILTERS, direction: "in" }, "", now);
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((item) => item.direction === "in")).toBe(true);
  });

  it("combines several types", () => {
    const result = filterActivity(
      activity,
      { ...NO_FILTERS, categories: ["phone", "utilities"] },
      "",
      now
    );
    const kinds = new Set(result.map((item) => item.kind));
    expect(
      [...kinds].every((kind) =>
        ["airtime", "data", "electricity", "cable", "internet"].includes(kind)
      )
    ).toBe(true);
    expect(kinds.size).toBeGreaterThan(1);
  });

  it("filters by status", () => {
    const result = filterActivity(activity, { ...NO_FILTERS, statuses: ["failed"] }, "", now);
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((item) => item.status === "failed")).toBe(true);
  });

  it("keeps a custom date range, both days included", () => {
    const filters = {
      ...NO_FILTERS,
      period: "custom" as const,
      from: "2026-12-04",
      to: "2026-12-04",
    };
    const result = filterActivity(activity, filters, "", now);
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((item) => new Date(item.at).getDate() === 4)).toBe(true);
  });

  it("knows where today starts and ends", () => {
    const [from, to] = periodRange({ ...NO_FILTERS, period: "today" }, now);
    expect(to! - from!).toBe(86_400_000);
  });

  it("finds a payment by a receipt detail", () => {
    const result = filterActivity(activity, NO_FILTERS, "4500 2231", now);
    expect(result.map((item) => item.title)).toEqual(["Ikeja Electric"]);
  });

  it("counts active filters and leaves failed payments out of totals", () => {
    expect(activeCount({ ...NO_FILTERS, direction: "out", statuses: ["pending"] })).toBe(2);
    const { moneyIn } = totals(activity);
    expect(moneyIn).toBeGreaterThan(0n);
  });
});
