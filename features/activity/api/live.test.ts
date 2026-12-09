import { afterEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_KASH_API = "https://api.test/v1";
});

const { setSessionProvider } = await import("@/api/http");
const { getActivity } = await import("./live");

const item = (over: Record<string, unknown>) => ({
  id: "x",
  kind: "add_money",
  pocket: "kash",
  direction: "in",
  status: "success",
  at: "2026-12-05T10:00:00.000Z",
  kobo: "500000",
  micro: "3199140",
  detail: {},
  ...over,
});

describe("live activity", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("turns the backend's orders into readable rows", async () => {
    setSessionProvider(() => Promise.resolve("tok"));
    const items = [
      item({
        id: "bill:1",
        kind: "airtime",
        pocket: "spend",
        direction: "out",
        kobo: "10000",
        micro: "69000",
        detail: { biller: "MTN VTU", item: "Airtime", customer: "08031234521" },
      }),
      item({
        id: "sell:1",
        kind: "transfer",
        direction: "out",
        pocket: "spend",
        kobo: "1448143",
        detail: { accountName: "ADA OBI", accountLast4: "6789" },
      }),
      item({
        id: "sell:2",
        kind: "transfer",
        direction: "out",
        kobo: "0",
        detail: { accountName: "OLD", accountLast4: "1" },
      }),
      item({ id: "buy:1" }),
    ];
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(JSON.stringify({ success: true, data: { items } }))))
    );
    const rows = await getActivity();
    expect(rows.map((r) => r.id)).toEqual(["bill:1", "sell:1", "buy:1"]);
    expect(rows[0]).toMatchObject({
      title: "MTN VTU airtime",
      detail: "0803 *** 4521",
      counterparty: { type: "brand", id: "mtn" },
      kobo: 10_000n,
    });
    expect(rows[1]).toMatchObject({
      title: "To ADA OBI",
      detail: "Account •• 6789",
      kobo: 1_448_143n,
    });
    expect(rows[2]).toMatchObject({ kind: "add_money", direction: "in", kash: 3_199_140n });
  });

  it("shows sends, money people sent, and crypto deposits, and drops a row with no naira value", async () => {
    setSessionProvider(() => Promise.resolve("tok"));
    const items = [
      item({
        id: "recv:p2",
        kind: "receive",
        micro: "2000000",
        kobo: "290600",
        detail: { to: "person", username: "tolu", firstName: "Tolu" },
      }),
      item({
        id: "pay:p4",
        kind: "send",
        direction: "out",
        status: "pending",
        kobo: "2906000",
        micro: "20000000",
        detail: {
          to: "wallet",
          network: "Base",
          token: "USDC",
          receive: "19.98 USDC",
          reference: "KSH1234567890",
        },
      }),
      item({ id: "buy:dx-1", detail: { via: "crypto", network: "tron", token: "USDT" } }),
      item({
        id: "buy:dx-2",
        detail: { via: "crypto", network: "base", token: "USDC", held: "true" },
      }),
      item({ id: "old", kind: "send", kobo: "0", detail: { to: "person", username: "x" } }),
    ];
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(JSON.stringify({ success: true, data: { items } }))))
    );
    const rows = await getActivity();
    expect(rows.map((r) => r.id)).toEqual(["recv:p2", "pay:p4", "buy:dx-1", "buy:dx-2"]);
    expect(rows[0]).toMatchObject({
      kind: "receive",
      title: "Tolu",
      direction: "in",
      kash: 2_000_000n,
      counterparty: { type: "person", username: "tolu" },
    });
    expect(rows[1]).toMatchObject({
      kind: "send",
      title: "USDC wallet",
      detail: "On Base",
      direction: "out",
    });
    expect(rows[1]?.receipt).toEqual([
      ["Reference", "KSH1234567890"],
      ["They get", "19.98 USDC"],
      ["Network", "Base"],
    ]);
    expect(rows[2]).toMatchObject({ title: "Added money", detail: "From USDT" });
    expect(rows[3]).toMatchObject({ title: "Deposit on hold" });
  });
});
