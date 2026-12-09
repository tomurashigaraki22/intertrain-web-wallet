import { afterEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_KASH_API = "https://api.test/v1";
});

const { setSessionProvider } = await import("@/api/http");
const { createGift, markGiftPaid } = await import("./live");

type Seen = { url: string; body: unknown; auth: string | null };

function stub(data: unknown, seen: Seen[]) {
  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      seen.push({
        url: String(input),
        body: init?.body ? JSON.parse(String(init.body)) : null,
        auth: headers.get("authorization"),
      });
      return Promise.resolve(new Response(JSON.stringify({ success: true, data })));
    })
  );
}

describe("live offerings", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    setSessionProvider(null);
  });

  it("asks for a gift without signing in and returns its account", async () => {
    const seen: Seen[] = [];
    stub(
      {
        giftId: "11111111-1111-4111-8111-111111111111",
        kobo: "250000",
        paymentInstructions: {
          accountNumber: "0123456789",
          accountName: "Kash Offering",
          bankName: "Wema Bank",
        },
        expiresAt: "2026-12-06T10:30:00.000Z",
      },
      seen
    );
    const gift = await createGift({ kobo: 250_000n, name: "Ada", note: "" });
    expect(gift).toEqual({
      giftId: "11111111-1111-4111-8111-111111111111",
      kobo: 250_000n,
      account: { accountNumber: "0123456789", accountName: "Kash Offering", bankName: "Wema Bank" },
      expiresAt: "2026-12-06T10:30:00.000Z",
    });
    expect(seen).toEqual([
      {
        url: "https://api.test/v1/kash/offerings",
        body: { amountNgn: "2500.00", name: "Ada" },
        auth: null,
      },
    ]);
  });

  it("records 'I've paid' without signing in", async () => {
    const seen: Seen[] = [];
    stub({ giftId: "11111111-1111-4111-8111-111111111111" }, seen);
    await markGiftPaid("11111111-1111-4111-8111-111111111111");
    expect(seen).toEqual([
      {
        url: "https://api.test/v1/kash/offerings/11111111-1111-4111-8111-111111111111/paid",
        body: null,
        auth: null,
      },
    ]);
  });
});
