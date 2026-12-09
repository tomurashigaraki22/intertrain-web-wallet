import { afterEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_KASH_API = "https://api.test/v1";
});

const { setSessionProvider } = await import("@/api/http");
const { setSigner } = await import("@/api/signer");
const { getQuote, pay } = await import("./live");

const request = {
  kind: "transfer" as const,
  pocket: "spendable" as const,
  title: "ADA OBI",
  detail: "GTBank · 012****789",
  party: { type: "self" as const },
  amount: { unit: "kobo" as const, value: 300_000n },
  rows: [] as [string, string][],
  target: { kind: "bank_transfer" as const, bankCode: "058", accountNumber: "0123456789" },
};

const ok = (data: unknown) =>
  Promise.resolve(new Response(JSON.stringify({ success: true, data })));
const payment = (state: string, funding?: unknown) => ({
  paymentId: "11111111-2222-3333-4444-555555555555",
  state,
  funding,
  extra: {},
  createdAt: "2026-12-05T10:00:00.000Z",
});

describe("live payments", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("quotes from the target and pays the fee, then burns, then follows the order", async () => {
    setSessionProvider(() => Promise.resolve("tok"));
    const sent: string[] = [];
    setSigner({
      address: () => "wsk1spend",
      send: async (pocket, to, amount, memo) => {
        sent.push(`send ${pocket} ${to} ${amount} ${memo}`);
        return "fee-hash";
      },
      burn: async (pocket, amount, payout) => {
        sent.push(`burn ${pocket} ${amount} ${payout}`);
        return "a".repeat(64);
      },
    });
    const posted: Array<{ path: string; body: unknown }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const path = new URL(String(input)).pathname.replace("/v1", "");
        posted.push({ path, body: init?.body ? JSON.parse(String(init.body)) : null });
        if (path === "/kash/quotes")
          return ok({
            quoteId: "q1",
            amountKobo: "300000",
            feeKobo: "1000",
            debitMicro: "2071622",
            feeMicro: "6906",
            rateKobo: "144814",
            expiresAt: "2026-12-05T10:00:30.000Z",
          });
        if (path === "/kash/payments")
          return ok(
            payment("awaiting_fee", {
              type: "transfer",
              pocket: "spend",
              to: "wsk1fees",
              amountMicro: "6906",
              memo: "fee:p",
            })
          );
        if (path.endsWith("/fee"))
          return ok(
            payment("awaiting_funding", {
              type: "burn",
              pocket: "spend",
              payout: "0xdeposit",
              amountMicro: "2071622",
            })
          );
        if (path.endsWith("/funded")) return ok(payment("processing"));
        return ok(payment("delivered"));
      })
    );
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const quote = await getQuote(request);
    expect(quote).toMatchObject({
      quoteId: "q1",
      fee: 1_000n,
      total: 301_000n,
      debitKash: 2_078_528n,
    });
    expect(posted[0]?.body).toEqual({
      kind: "bank_transfer",
      bankCode: "058",
      accountNumber: "0123456789",
      amountNgn: "3000.00",
    });
    const result = await pay(request, quote, { method: "pin", approvedAt: Date.now() });
    vi.useRealTimers();
    expect(sent).toEqual(["send spend wsk1fees 6906 fee:p", "burn spend 2071622 0xdeposit"]);
    expect(posted.map((p) => p.path).slice(1)).toEqual([
      "/kash/payments",
      "/kash/payments/11111111-2222-3333-4444-555555555555/fee",
      "/kash/payments/11111111-2222-3333-4444-555555555555/funded",
      "/kash/payments/11111111-2222-3333-4444-555555555555",
    ]);
    expect(result).toMatchObject({ status: "success", reference: "11111111" });
  });

  it("shows a bill still at the biller as pending after about 15 seconds, not a minute", async () => {
    setSessionProvider(() => Promise.resolve("tok"));
    setSigner({ address: () => "wsk1spend", send: async () => "bill-hash", burn: async () => "x" });
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const path = new URL(String(input)).pathname.replace("/v1", "");
        if (path === "/kash/payments")
          return ok(
            payment("awaiting_funding", {
              type: "transfer",
              pocket: "spend",
              to: "wsk1bills",
              amountMicro: "130000",
              memo: "bill:o",
            })
          );
        return ok(payment("processing"));
      })
    );
    vi.useFakeTimers();
    const quote = {
      quoteId: "q",
      fee: 0n,
      total: 20_000n,
      debitKash: 130_000n,
      rate: 1n,
      expiresAt: 0,
    };
    const airtime = {
      ...request,
      kind: "airtime" as const,
      target: {
        kind: "bill" as const,
        category: "airtime" as const,
        billerCode: "BIL099",
        itemCode: "AT099",
        customer: "08109046326",
      },
    };
    let result: Awaited<ReturnType<typeof pay>> | undefined;
    void pay(airtime, quote, { method: "pin", approvedAt: Date.now() }).then((r) => (result = r));
    await vi.advanceTimersByTimeAsync(16_000);
    vi.useRealTimers();
    expect(result).toMatchObject({ status: "pending" });
  });

  it("refuses to pay without a fresh approval, and a request with no live target", async () => {
    setSessionProvider(() => Promise.resolve("tok"));
    const quote = {
      quoteId: "q",
      fee: 0n,
      total: 1n,
      debitKash: 1n,
      rate: 1n,
      expiresAt: Date.now(),
    };
    await expect(pay(request, quote, null)).rejects.toThrow("wasn't approved");
    await expect(getQuote({ ...request, target: undefined })).rejects.toThrow(
      "can't be paid from the live service yet"
    );
  });

  it("sends to a username from Kash: free, one transfer to them, shown with its KSH reference", async () => {
    setSessionProvider(() => Promise.resolve("tok"));
    const sent: string[] = [];
    setSigner({
      address: () => "wsk1kash",
      send: async (pocket, to, amount, memo) => {
        sent.push(`send ${pocket} ${to} ${amount} ${memo}`);
        return "send-hash";
      },
      burn: async () => "unused",
    });
    const posted: Array<{ path: string; body: unknown }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const path = new URL(String(input)).pathname.replace("/v1", "");
        posted.push({ path, body: init?.body ? JSON.parse(String(init.body)) : null });
        if (path === "/kash/quotes")
          return ok({
            quoteId: "q2",
            amountKobo: "726500",
            feeKobo: "0",
            debitMicro: "5000000",
            feeMicro: "0",
            rateKobo: "145300",
            expiresAt: "2026-12-05T10:00:30.000Z",
          });
        if (path === "/kash/payments")
          return ok({
            ...payment("awaiting_funding", {
              type: "transfer",
              pocket: "kash",
              to: "wsk1tolu",
              amountMicro: "5000000",
              memo: "send:p",
            }),
            reference: "KSH1234567890",
          });
        return ok({ ...payment("delivered"), reference: "KSH1234567890" });
      })
    );
    const send = {
      kind: "send" as const,
      pocket: "kash" as const,
      title: "Tolu",
      detail: "@tolu",
      party: { type: "person" as const, username: "tolu" },
      amount: { unit: "kash" as const, value: 5_000_000n },
      rows: [] as [string, string][],
      target: { kind: "person" as const, username: "tolu" },
    };
    const quote = await getQuote(send);
    expect(quote).toMatchObject({ fee: 0n, total: 5_000_000n, debitKash: 5_000_000n });
    expect(posted[0]?.body).toEqual({ kind: "person", username: "tolu", amountMicro: "5000000" });
    const result = await pay(send, quote, { method: "pin", approvedAt: Date.now() });
    expect(sent).toEqual(["send kash wsk1tolu 5000000 send:p"]);
    expect(posted.at(-1)).toMatchObject({ body: { reference: "send-hash" } });
    expect(result).toMatchObject({ status: "success", reference: "KSH1234567890" });
  });

  it("prices a wallet send with its fee in Kash, and refuses a send from the wrong pocket", async () => {
    setSessionProvider(() => Promise.resolve("tok"));
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        ok({
          quoteId: "q3",
          amountKobo: "2906000",
          feeKobo: "0",
          debitMicro: "20000000",
          feeMicro: "300000",
          rateKobo: "145300",
          expiresAt: "2026-12-05T10:00:30.000Z",
          recipient: {
            address: "0x11087F05d3925105a0ddE238Bb31A2686cd46aD3",
            network: "Base",
            token: "USDC",
            receive: "19.94 USDC",
            minutes: "2",
          },
        })
      )
    );
    const wallet = {
      kind: "send" as const,
      pocket: "kash" as const,
      title: "USDC wallet",
      detail: "0x1108…6aD3",
      party: { type: "self" as const },
      amount: { unit: "kash" as const, value: 20_000_000n },
      rows: [] as [string, string][],
      target: {
        kind: "wallet" as const,
        chainId: 8453,
        token: "USDC",
        address: "0x11087F05d3925105a0ddE238Bb31A2686cd46aD3",
      },
    };
    const quote = await getQuote(wallet);
    expect(quote).toMatchObject({
      fee: 300_000n,
      total: 20_300_000n,
      arrives: { receive: "19.94 USDC", minutes: 2 },
    });
    expect(quote.toAddress).toBeUndefined();
    await expect(getQuote({ ...wallet, pocket: "spendable" })).rejects.toThrow(
      "can't be paid from the live service yet"
    );
  });
});
