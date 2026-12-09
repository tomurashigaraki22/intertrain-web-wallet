import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as CardPin from "@/lib/card-pin";

const apiCall = vi.fn();
const sealPin = vi.fn((_pin: string, _aad: string, _key: string) => "sealed");
vi.mock("@/api/http", () => ({ apiCall, newIdempotencyKey: () => "key" }));
vi.mock("@/lib/card-pin", async () => ({
  ...(await vi.importActual<typeof CardPin>("@/lib/card-pin")),
  sealPin,
}));

const { charge } = await import("./live");

describe("charge", () => {
  beforeEach(() => {
    apiCall.mockReset();
    apiCall
      .mockResolvedValueOnce({ key: "k".repeat(43) })
      .mockResolvedValueOnce({ id: "pay1", status: "approved", amount: "12.5", card: "13148820" });
  });

  it("binds the PIN to the terminal, base units, purpose and card", async () => {
    const tap = { generation: 1, p: "ab".repeat(16), c: "cd".repeat(8) };
    await charge({ tillId: "trm_9", amount: "12.5", purpose: "offering", tap, pin: "1234" });

    expect(sealPin).toHaveBeenCalledWith(
      "1234",
      `pay|trm_9|12500000|offering|${"AB".repeat(16)}`,
      "k".repeat(43)
    );
    const [path, options] = apiCall.mock.calls[1]!;
    expect(path).toBe("/kash/business/tills/trm_9/charge");
    expect(options.body).toEqual({
      amount: "12.5",
      purpose: "offering",
      ...tap,
      sealedPin: "sealed",
    });
    expect(JSON.stringify(options.body)).not.toContain("1234");
  });
});
