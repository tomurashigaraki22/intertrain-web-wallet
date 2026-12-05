import { describe, expect, it } from "vitest";
import { AUTO_LOCK_MS, WARN_MS, idleDecision } from "./idle";

describe("locking after inactivity", () => {
  it("does nothing while the person is active", () => {
    expect(idleDecision(60_000)).toEqual({ action: "ok" });
  });

  it("warns in the last 30 seconds, counting down", () => {
    expect(idleDecision(AUTO_LOCK_MS - WARN_MS)).toEqual({ action: "warn", secondsLeft: 30 });
    expect(idleDecision(AUTO_LOCK_MS - 1_000)).toEqual({ action: "warn", secondsLeft: 1 });
  });

  it("locks at five minutes", () => {
    expect(idleDecision(AUTO_LOCK_MS)).toEqual({ action: "lock" });
  });
});
