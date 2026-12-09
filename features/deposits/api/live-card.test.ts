import { afterEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_KASH_API = "https://api.test/v1";
});

const { setSessionProvider } = await import("@/api/http");
const { getCardDeposit, getCardQuote, startCardCharge, submitCardOtp } = await import("./live");

type Seen = { path: string; body: unknown };

function stub(data: unknown, seen: Seen[] = []) {
  setSessionProvider(() => Promise.resolve("tok"));
  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      seen.push({
        path: new URL(String(input)).pathname,
        body: init?.body ? JSON.parse(String(init.body)) : null,
      });
      return Promise.resolve(new Response(JSON.stringify({ success: true, data })));
    })
  );
  return seen;
}

const card = { number: "5531886652142950", expiryMonth: "09", expiryYear: "32", cvv: "564" };
const deposit = (state: string) => ({
  depositId: "dep-1",
  pocket: "spend",
  brand: "Mastercard",
  last4: "2950",
  kobo: "507500",
  feeKobo: "7500",
  landsKobo: "500000",
  state,
});

describe("live card deposits", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reads the card fee on top of the amount", async () => {
    stub({ kobo: "500000", feeKobo: "7500", totalKobo: "507500" });
    expect(await getCardQuote(500_000n)).toEqual({
      kobo: 500_000n,
      fee: 7_500n,
      total: 507_500n,
    });
  });

  it("sends the card once with the amount and reads the PIN step", async () => {
    const seen = stub({ next: "pin", depositId: "dep-1" });
    const step = await startCardCharge({
      pocket: "spend",
      quote: { kobo: 500_000n, fee: 7_500n, total: 507_500n },
      card,
    });
    expect(step).toEqual({ next: "pin", depositId: "dep-1" });
    expect(seen).toEqual([
      { path: "/v1/kash/deposits/card", body: { pocket: "spend", amountNgn: "5000.00", card } },
    ]);
  });

  it("maps a finished charge into a Spend deposit", async () => {
    stub({ next: "done", deposit: deposit("credited") });
    expect(await submitCardOtp("dep-1", "12345")).toEqual({
      next: "done",
      deposit: {
        depositId: "dep-1",
        pocket: "spend",
        brand: "Mastercard",
        last4: "2950",
        kobo: 507_500n,
        fee: 7_500n,
        lands: 500_000n,
        state: "delivered",
        isCharged: true,
      },
    });
  });

  it("refuses a 3D Secure page that is not https", async () => {
    stub({ next: "redirect", depositId: "dep-1", url: "http://bank.test/3ds" });
    await expect(submitCardOtp("dep-1", "12345")).rejects.toThrow();
  });

  it.each([
    ["pending", "charging"],
    ["buying", "charging"],
    ["credited", "delivered"],
    ["failed", "failed"],
    ["disputed", "review"],
  ])("reads %s as %s", async (state, expected) => {
    stub(deposit(state));
    expect((await getCardDeposit("dep-1")).state).toBe(expected);
  });
});
