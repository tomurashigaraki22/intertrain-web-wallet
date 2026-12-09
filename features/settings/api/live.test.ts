import { afterEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_KASH_API = "https://api.test/v1";
});

const { setSessionProvider } = await import("@/api/http");
const { getLimits } = await import("./live");

describe("live limits", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reads today's limits with amounts as base units", async () => {
    setSessionProvider(() => Promise.resolve("tok"));
    const data = {
      resetsAt: "2026-12-05T23:00:00.000Z",
      limits: [
        {
          kind: "bank_transfer",
          unit: "kobo",
          on: true,
          daily: "50000000",
          used: "4500000",
          remaining: "45500000",
        },
        {
          kind: "wallet",
          unit: "micro",
          on: false,
          daily: "2000000000",
          used: "0",
          remaining: "2000000000",
        },
      ],
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(JSON.stringify({ success: true, data }))))
    );
    const limits = await getLimits();
    expect(limits.limits[0]).toMatchObject({ kind: "bank_transfer", remaining: 45_500_000n });
    expect(limits.limits[1]).toMatchObject({ on: false, daily: 2_000_000_000n });
  });
});
