import { describe, expect, it } from "vitest";
import { activity } from "../api/fixtures";
import { statementCsv } from "./statement";

describe("statement spreadsheet", () => {
  it("has a header and one line per transaction", () => {
    const lines = statementCsv(activity).split("\n");
    expect(lines[0]).toBe(
      "Date,Time,Description,Details,Type,Status,Direction,Amount (NGN),Reference"
    );
    expect(lines).toHaveLength(activity.length + 1);
  });

  it("signs money out and quotes values with commas or quotes", () => {
    const [item] = activity;
    const csv = statementCsv([
      { ...item!, title: 'Ade, "the plug"', direction: "out", kobo: 150_000n },
    ]);
    expect(csv).toContain('"Ade, ""the plug"""');
    expect(csv).toContain(",-1500.00,");
  });
});
