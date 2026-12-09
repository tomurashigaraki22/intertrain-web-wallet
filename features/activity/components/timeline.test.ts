import { describe, expect, it } from "vitest";
import { activity } from "../api/fixtures";
import { timelineSteps } from "./timeline";

const bill = activity.find((item) => item.kind === "airtime")!;

describe("activity timeline", () => {
  it("shows a pending bill as plain Pending, with no provider wording", () => {
    const steps = timelineSteps({ ...bill, status: "pending" }, "5 Dec 2026");
    expect(steps[1]).toMatchObject({ label: "Pending", state: "current" });
    expect(steps.map((s) => `${s.label} ${s.detail ?? ""}`).join(" ")).not.toMatch(/provider/i);
  });

  it("shows a finished bill as Settled", () => {
    const steps = timelineSteps({ ...bill, status: "success" }, "5 Dec 2026");
    expect(steps[1]).toMatchObject({ label: "Settled", state: "done" });
    expect(steps.map((s) => `${s.label} ${s.detail ?? ""}`).join(" ")).not.toMatch(/provider/i);
  });
});
